// ======================================================================
// 忍城攻め　始めの段「力攻め」（0〜3分）と「丸墓山へ退く」　docs/toyo15_plan_1108.md の 13
// 史実：六月の初め、三成はまず力で城の口へ寄せたが、沼と深田に足を取られ、土手一本の道で上から撃たれて進めなかった。
//   秀吉の下知もあり、水攻め（石田堤）に切り替える。
// 遊び：浅瀬の土手を石田勢の先手と進み、城の外の柵に取り付く。柵の守りを崩しても城から新手が次々来て、
//   佐間口の塀の鉄砲が土手を撃ちすくめる。三成の使番が「退け」を伝え、丸墓山の本陣へ退く。本陣で水攻めが決まり、その夜の普請へ。
//   同じ時、北の長野口でも寄せ手が押し返されている（軽い作りの乱戦）。湖の向こうの岸には寄せ手の別の陣（軽い大軍）。
// 入れ方：b_t10_oshi.js の setup が start(rt, C) を、update が tick(rt, dt, C) を呼ぶ。C は本体の座標と道具。
// ======================================================================
import { allyGroup, enemyGroup, nm } from '../bhelp.js';
import { koshisaku, nobori } from '../props.js';
import { clash } from '../b_sekigahara.js';
import { flagTexture } from '../textures.js';
import { sfx } from '../audio.js';
import { takatabaRow } from '../castle_parts.js';
import { shootersNear } from '../k745_shooter.js';
import { inViewSpot } from '../spawn_sight.js';   // K1225SN：先手の遅れ者の移しの見え判定

const LIMIT = 175;
// 城の鉄砲は当たれば痛いが、一発では倒れない強さに（b_sekigahara.js の soften と同じ）
const soften = (g) => { for (const u of g.units) if (u.type === 'gun') u.dmg *= 0.4; return g; };   // 柵の段の長さの限り（秒）。過ぎたら使番が退けを伝える
// 12/05 クラウド 忍城の持ち主（台帳 11/19 08:35 の①）：柵の守りが line の升目のまま討たれ、亡骸が土手に二列に揃って並んだ。
//   持ち場を三人ほどの塊ごとに前後左右へずらし（b_iga.js の loosen と同じ型）、倒れる所をばらす。?oshiloose=0 で切る
const loosen = (g) => {
  if (!g || g._oshiLoose || typeof g.slotPos !== 'function' || (typeof location !== 'undefined' && /[?&]oshiloose=0/.test(location.search))) return g;
  g._oshiLoose = true;
  const base = g.slotPos;
  g.slotPos = function (i, n, out) {
    const o = base.call(this, i, n, out);
    if (!o || this.formation === 'ring' || this.formation === 'march') return o;
    const c = Math.floor(i / 3), J = (k) => this.slotJit(i, 40 + k), Q = (k) => this.slotJit(c * 7 + 5, 50 + k);
    const r = J(0) * 0.5 + Q(0) * 0.6, bk = J(1) * 0.7 + Q(1) * 1.1 + (i % 2 ? 0.25 : -0.15);
    const h = this._face ?? this.facing, fx = Math.sin(h), fz = Math.cos(h);
    o.x += fz * r - fx * bk; o.z += -fx * r - fz * bk;
    return o;
  };
  return g;
};

// 浅瀬の土手の向き（浅瀬の手前→城の口）と、城の外の柵の位置
function geom(C) {
  const dx = C.GATE.x - C.FORD.x, dz = C.GATE.z - C.FORD.z, L = Math.hypot(dx, dz);
  const d = { x: dx / L, z: dz / L }, p = { x: -d.z, z: d.x };
  const saku = { x: C.FORD.x + d.x * 22, z: C.FORD.z + d.z * 22 };
  return { d, p, saku };
}

const K1212Q = !(typeof location !== 'undefined' && /[?&]k1212q=0\b/.test(location.search));
const K1212AQ = !(typeof location !== 'undefined' && /[?&]k1212aq=0\b/.test(location.search));
const K1212TW = !(typeof location !== 'undefined' && /[?&]k1212tw=0\b/.test(location.search));
// 12/24 19 UTC クラウド 忍城の持ち主（天王寺の関所 ✕ 点11・本人の百m の敵 29／天王寺 138・斬り合う 0）：柵の口の城兵が先手と控えに比べて薄く、斬り合う相手が少なかった→
//   柵の守りの足軽を十→十四、城から出た新手の足軽を九→十三に（本物の兵・強さは同じ）。?k1224fb=0 で前
const K1224FB = !(typeof location !== 'undefined' && /[?&]k1224fb=0\b/.test(location.search));
// 12/12 10:00 UTC クラウド 忍城の持ち主（act bot 4戦とも段1の本人の討 0〜1：守りが打って出るのは本人が柵の十二歩内の時だけで、土手の上の本人と刃を交えなかった）：
//   柵へ寄せた本人が柵の三十二歩内なら、木戸の口の守りの足軽が三人まで打って出る。?k1212out=0 で前（十二歩）
// 12/12 22時 UTC クラウド 忍城の持ち主（act bot --mobile 2152 の三戦で段1の本人の討 5・2・1：始めの寄せの道が七十秒、柵で斬り合える間が四十秒ほどで、新手の二十六秒で一斉射撃→退きになる）
//   新手の一斉射撃は、本人が柵で二人討つか新手から四十五秒まで待つ（命四割を切った時・新手の六割が崩れた時・段の上限は前と同じ）。?k1212v=0 で前
const K1212V = !(typeof location !== 'undefined' && /[?&]k1212v=0\b/.test(location.search));
const K1212OUT = !(typeof location !== 'undefined' && /[?&]k1212out=0\b/.test(location.search));
const K1211_17 = !(typeof location !== 'undefined' && /[?&]k1211_17=0\b/.test(location.search));
// 12/12 23:45 UTC クラウド 忍城の持ち主（act bot 描かず POSLOG：本人は始めの所から柵まで百歩余りを六十秒余り歩き、柵に着いた時には守りの半ばが先手と大谷の備に討たれ、段1の本人の討 0〜2）：
//   柵の段に入った時、本人が柵の六十歩より遠ければ、先手の後ろの浅瀬の口へ移るボタンを出す（K667 と同じ・押さなければ歩く）。?k1212cw=0 で前
const K1212CW = !(typeof location !== 'undefined' && /[?&]k1212cw=0\b/.test(location.search));
// 12/19 クラウド 忍城の持ち主（天王寺の関所 ✕ 点45・柵の段の斬り合いの中央 0：先手は本人が三十二歩内へ寄せるまで竹束の陰で待ち、
//   本人が堤から土手を歩く三十秒余り、柵の口は静かなまま＝寄せの見えない攻め）：先手は着いたらすぐ木戸の口で柵越しに斬り合う。
//   ただし柵の守りと新手は本人でない者の刃に六倍・矢玉に三倍固く（共通の defMultNpc・missileCover）、先手だけで柵を崩さない（kaito_play_1211 の16・17 は保つ）。?k1219a=0 で前
const K1225SN = !(typeof location !== 'undefined' && /[?&]k1225sn=0\b/.test(location.search));   // 柵の段：丸墓山の脇から遅れて歩く先手を竹束の陰へ
const K1219A = !(typeof location !== 'undefined' && /[?&]k1219a=0\b/.test(location.search));
// 12/25 クラウド 忍城の持ち主 K1225OI：退く段に柵の口から深田へ追い討つ城兵（本物の十人）。?k1225oi=0 で前
const K1225OI = !(typeof location !== 'undefined' && /[?&]k1225oi=0\b/.test(location.search));
const npcHard = (g) => { if (K1219A && g) { g.defMultNpc = 6; g.missileCover = 3; } return g; };
export function start(rt, C) {
  const F = rt.flags, W = rt.world;
  if (F.step >= 1) return;
  F.step = 1; F.stepT = rt.t;
  rt.setPhase('chikara');
  rt.obj('main', C.MISSIONS[0], 'main');
  if (K1212CW && rt.player?.u?.alive) { const g0 = geom(C), P0 = rt.player.u.pos;
    if (Math.hypot(P0.x - g0.saku.x, P0.z - g0.saku.z) > 60) C.warp(rt, C.RAIDAT.x - 1.5, C.RAIDAT.z + 1.5, Math.atan2(C.FORD.x - C.RAIDAT.x, C.FORD.z - C.RAIDAT.z), '浅瀬の土手へ移る'); }
  const { d, p, saku } = geom(C);
  const K = F.chi = { saku, d, p, t0: rt.t };
  // 共通の近接判断より先に持ち場へ戻す。狙いを消すだけでは次の判断で追手に戻る。
  W.def.combatSpace = (_army, u) => {
    if (F.step !== 2 || !u.oshiGuardPost) return null;
    const P = rt.player.u;
    if (Math.hypot(P.pos.x - saku.x, P.pos.z - saku.z) > 6 ||
        Math.hypot(u.pos.x - saku.x, u.pos.z - saku.z) > 8) return u.oshiGuardPost;
    return null;
  };
  // 力攻めでも竹束で矢玉を避けられるよう、土手の両脇へ置く。中央の通り道は空ける。
  //   12/05 クラウド 忍城の持ち主（台帳 11/19 08:35 の②）：柵の八歩手前の束が土手の上（中から2.4歩）に立ち、本人の真ん前で柵の口の斬り合いを隠した→土手の肩（3.4〜5.0歩）へ寄せる
  for (const back of [8, 18]) for (const side of [-1, 1]) {
    const pts = [3.4, 5.0].map((offset) => [saku.x - d.x * back + p.x * side * offset, saku.z - d.z * back + p.z * side * offset]);
    takatabaRow(rt, pts, { spacing: 2, side: -side });
  }
  // 城の外の柵：土手を横切る杭の柵。真ん中に木戸の口を空ける
  for (const s of [-1, 1]) {
    const a = { x: saku.x + p.x * s * 1.5, z: saku.z + p.z * s * 1.5 }, b = { x: saku.x + p.x * s * 7, z: saku.z + p.z * s * 7 };
    const seg = [a.x, a.z, b.x, b.z];
    const st = rt.army.addStruct({ seg, nx: -d.x, nz: -d.z, hp: 99999, maxHp: 99999, team: 1, name: '柵' });
    st.mesh = koshisaku(W, seg, { h: 1.5 }); rt.scene.add(st.mesh);
  }
  rt.scene.add(nobori(W, saku.x + d.x * 3 + p.x * 4, saku.z + d.z * 3 + p.z * 4, 'narita', 4.5));
  // 柵の守り（城の口の外に出た成田の兵）
  // 12/12 クラウド 忍城の持ち主（天王寺の関所 斬り合い0）：守りは柵の三歩奥に立ち、柵の口へ寄せた先手と五〜十歩離れて刃が届かなかった→柵のすぐ内（一歩半）に並べ、柵越しに槍を合わせる。?k1212tw=0 で前
  const BK = K1212TW ? 1.6 : 3;
  const back = { x: saku.x + d.x * BK, z: saku.z + d.z * BK };
  K.foe = enemyGroup(rt, { faction: 'narita', name: '城の外の柵の守り', anchor: back, facing: Math.atan2(-d.x, -d.z), fleeDir: { x: d.x, z: d.z }, width: 6, noRout: true, formation: 'line', morale: 85,
    order: 'hold', aggro: 9, seekRange: 10, dmgMult: 0.14, queue: K1212Q ? (g) => { K.n0 = g.units.length; soften(g); loosen(g); npcHard(g); } : undefined },
  C.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: K1224FB ? 14 : 10 }, { type: 'gun', n: 3 }, { type: 'bow', n: 2 }], C.HOJO));
  // 12/12 クラウド 忍城の持ち主（重さ・perf_1211）：柵の段に入るコマで竹束と柵と兵三十余りを一度に作り一歩 94〜128ms の山（描かずの一歩の山の調べ）→
  //   柵の守りと塀の鉄砲は一コマ二人ずつ組む（queue・数と並びは同じ。城の口の外・本人から四十歩余り先）。そろうまで「半ば討った」の数えは起こさない（n0＝∞）。?k1212q=0 で前
  if (K1212Q) K.n0 = Infinity; else { K.n0 = K.foe.units.length; soften(K.foe); loosen(K.foe); }
  npcHard(K.foe);
  // 佐間口の塀の鉄砲：土手を寄せる者を上から撃つ（当たりは軽く、煙と音で）
  const ya = Math.atan2(C.GATE.z - C.NI.z, C.GATE.x - C.NI.x);
  K.shot = [ya + 0.45, ya - 0.45].map((wa) => enemyGroup(rt, { faction: 'narita', name: '佐間口の塀の鉄砲', anchor: { x: C.NI.x + Math.cos(wa) * (C.NI.r - 6), z: C.NI.z + Math.sin(wa) * (C.NI.r - 6) },
    facing: Math.PI * 0.25, width: 4, noRout: true, order: 'hold', aggro: 40, fixed: true, dmgMult: 0.06, queue: K1212Q || undefined }, C.dress([{ type: 'gun', n: 3 }, { type: 'bow', n: 1 }], C.HOJO)));
  // 石田勢の先手：主人公と並んで土手を進む（深田の泥で足が遅い）
  const to = { x: saku.x - d.x * 5, z: saku.z - d.z * 5 };
  K.ally = allyGroup(rt, { faction: 'ishida', name: '石田勢の先手', fullStrength: true, anchor: { x: C.RAIDAT.x + 2, z: C.RAIDAT.z + 2 }, facing: Math.atan2(d.x, d.z), width: 6, aggro: 8, noRout: true,
    order: 'move', dest: to, speed: 3.3, dmgMult: 0.55, defMult: 2.5, queue: K1212AQ ? () => { K.allyReady = true; allyBack(); } : undefined },   // 泥で遅いが、主人公一人を先に柵へ着かせない
  // 12/05 06:10 UTC クラウド 忍城の持ち主（台帳 05:40 の【未】）：柵の斬り合いで先手十七人のうち十三人が討たれ、退く段は本人の傍に四人だけだった→受ける刃を二倍半浅く（defMult）。寄せて押し返される重みを退きまで残す
  C.dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 12 }, { type: 'gun', n: 3 }], C.ISHI));
  K.ally.ai = false;
  // 12/11 kaito_play_1211 の16・17（本人が浅瀬の口で動かない描かずの300秒：先手と起きた大谷の備が柵の守り十六人を150秒で二人まで討ち、新手も出て討たれた＝本人がやらずに済む）：
  //   先手は柵の五歩手前で構えて待ち、本人が柵の三十二歩内へ寄せてから木戸の口へ打ち掛かる（下の tick）。?k1211_17=0 で前（着けばすぐ打ち掛かる）
  K.ally.onArrive = (q) => { q.onArrive = null;
    if (K1219A && K1212TW && !K.allyGo) { K.allyGo = true;   // 上の K1219A：待たずに木戸の口の一歩半手前へ寄せ、柵越しに斬り合う（下の tick の「かかれ」と同じ寄せ）
      q.order = 'move'; q.dest = { x: K.saku.x - K.d.x * 1.5, z: K.saku.z - K.d.z * 1.5 }; q.stay = true; q.directOrders = true; q.seekRange = 9; q.aggro = 9;
      q.onArrive = (g) => { g.onArrive = null; g.order = 'hold'; };
      for (const u of q.units) { u.oshiCover = null; u.oshiWait = null; u.noTarget = false; u.moveTo = null; u.aiT = 0; }
      return; }
    if (K1211_17 && !K.allyGo) { q.order = 'hold'; q.stay = true; q.seekRange = 4; q.aggro = 4; if (K1212TW) waitBehind(q); return; } q.order = 'attack'; q.seekRange = 14; q.aggro = 14; };
  // 12/12 10:30 UTC クラウド 忍城の持ち主（天王寺の関所 ✕ 点40・斬り合い0）：先手は柵の五歩手前の土手の上（遮る物の無い所）で本人を待つ間に、
  //   柵の守りと塀の鉄砲に一人ずつ撃たれ、本人が柵に着く六十秒過ぎには十六人が二〜三人に減っていた＝柵の口で斬り合う味方がおらず、本人一人の攻めに見えた。
  //   待つ間は土手の両脇の竹束の陰（柵の九〜十二歩手前・竹束は弾を止める）にしゃがんで構え、本人が寄せたら木戸の口へ打ち掛かる。?k1212tw=0 で前
  function waitBehind(q) {
    let k = 0;
    for (const u of q.units) { if (!u.alive || u.gone) continue;
      const side = k % 2 ? 1 : -1, row = Math.floor(k / 2); k++;
      u.oshiWait = { x: K.saku.x - K.d.x * (9.5 + (row % 3) * 1.2) + K.p.x * side * (3.6 + Math.floor(row / 3) * 1.1), z: K.saku.z - K.d.z * (9.5 + (row % 3) * 1.2) + K.p.z * side * (3.6 + Math.floor(row / 3) * 1.1) };
      u.target = null; u.atk = null; u.moveTo = u.oshiWait; u.aiT = 0; u.noTarget = true; }
    //   竹束が弾を止めるのは撃つ線が束に掛かる時だけで、柵の守りと塀の裏の鉄砲（K826）は斜めから当て続けた（描かずの調べ：竹束の陰でも六十秒で十六人→六人）。
    //   陰にしゃがむ間は狙われない（noTarget）。打ち掛かる時に外す
  }
  // 12/12 クラウド 忍城の持ち主（重さ・perf_1211 その六）：先手十七人も同じコマで作り 9ms→一コマ二人ずつ組む（queue・数と並びは同じ・丸墓山の脇の見えない所から）。
  //   控え（backOf）は人数0の隊だと崩れたと見なされるので、そろってから付ける。そろうまで「十一人まで減った」の数えは起こさない。?k1212aq=0 で前
  function allyBack() { C.KIT.backOf(rt, K.ally, { flag: 'ishida', armor: C.ISHI.armor, kind: 'spear', w: 12, depth: 8, count: 120, gap: 4, seed: 10907 }); }
  if (!K1212AQ) { K.allyReady = true; allyBack(); }
  // 湖の向こうの岸の寄せ手の陣（寄せ手二万三千のうち、長束・中江・北関東の衆）。遠くの軽い作り
  if (W.addDistantArmy) {
    W.addDistantArmy({ x: -170, z: -40, w: 26, d: 12, count: 220, facing: Math.PI * 0.6, armor: C.ISHI.armor, flagTex: flagTexture('ishida'), kind: 'mixed', host: false, seed: 10911 });
    W.addDistantArmy({ x: 30, z: -170, w: 30, d: 12, count: 240, facing: -Math.PI * 0.6, armor: C.ISHI.armor, flagTex: flagTexture('asano'), kind: 'mixed', host: false, seed: 10912 });
  }
  // 北の長野口でも、同じ時に寄せ手が押し返されている（軽い作りの乱戦。寄っても本物に替えない）
  K.clash = clash(rt, { x: -150, z: -150, facing: Math.PI * 0.25, w: 22, gap0: 0, seed: 10913, host: false, noRout: true, killRate: 0.015, maxDrift: 2,
    A: { flag: 'ishida', armor: C.ISHI.armor, count: 60, flagRate: 0.25 }, B: { flag: 'narita', armor: C.HOJO.armor, count: 40, flagRate: 0.2, guns: true } });
  K.clash?.go?.();
  K.clash?.push?.('B', 0.4);
  rt.army.play('shout', C.RAIDAT, 1.1);
  rt.say('石田勢の侍', 'かかれ！　土手を伝って、城の外の柵へ寄せよ！', 3);
}

// 段の終わり：先手を下げ、柵の守りは柵の内に留める（追っては来ない）
export function retreat(rt, C) {
  const F = rt.flags, K = F.chi;
  if (F.step >= 2) return;
  F.step = 2; F.stepT = rt.t;
  K.retreatFoes = new Set([...(K.foe?.units || []), ...(K.foe2?.units || [])]);
  rt.setPhase('taikyaku');
  rt.obj('main', C.MISSIONS[1], 'main');
  // 待機でも共通の近接判断は十五歩まで寄せ直す。守兵も柵の城側へ下がり、追撃を終える。
  for (const [i, g] of [K.foe, K.foe2].entries()) if (C.live(g)) {
    g.order = 'retreat'; g.dest = { x: K.saku.x + K.d.x * (6 + i * 6), z: K.saku.z + K.d.z * (6 + i * 6) };
    g.stay = true; g.directOrders = true; g.aggro = 0; g.seekRange = 0;
    // 11/17 クラウド act bot：退く背に柵の守りの弓が当たり続け77秒で倒れた（弓67）。退く間は刃も矢も浅く
    g.dmgMult = Math.min(g.dmgMult ?? 1, 0.1);
    g.onArrive = null; g.ai = false; g.fixed = false; g.fire = false;
    // 11/18 見回り（cloud-18 act bot 81秒）：持ち場を slot%6 で決めていたため、六人目からは前の者と同じ点になり、
    //   城から出た新手の九人が (-75,-85) で二人ずつ重なって止まった。六人ずつ列を作り、二列目は城側へ一歩半下げる
    for (const u of g.units) {
      const side = (u.slot % 6 - 2.5) * 1.1, back = Math.floor(u.slot / 6) * 1.5;
      u.oshiGuardPost = { x: g.dest.x + K.p.x * side + K.d.x * back, z: g.dest.z + K.p.z * side + K.d.z * back };
      u.target = null; u.moveTo = u.oshiGuardPost; u.aiT = 0;   // 11/18 チ四：持ち場の点を個々の行き先にも（bot 106秒：新手九人が同じ点へ退いて重なった）
    }
  }
  // 二つの守りを同じ要へ集めず、それぞれの持ち場から柵を守る。
  // 柵際で深手のまま退く本人を、柵の守りの侍が八歩の内で斬り続けた（11/14 クラウドゆ act bot：退きの下知の後 67秒・73秒に背を斬られ倒れた）。
  //   守りは柵の口の三歩だけを守り、退き始めの四秒は本人に刃が届かない
  { const pu = rt.player?.u; if (pu?.alive && rt.army?.time != null) pu.graceUntil = Math.max(pu.graceUntil || 0, rt.army.time + 4); }
  // 11/9 三巡：それでも近い本人には「撃つな」の下知を越えて弓・鉄砲が撃ち、退く背に矢玉が重なって倒れた（bot 109秒・113秒）。退く間は下知を守らせる
  if (rt.world?.def) { K.strictWas = rt.world.def.strictFireOrders; rt.world.def.strictFireOrders = true; }
  // 柵の段の外の組（塀の上の鉄砲など）も、退く間は撃たない（bot 125秒：20〜28 歩先の鉄砲で倒れた）
  const me = rt.player.u.team; K.fireWas = [];
  for (const g of rt.army.groups) if (g.team !== me && g.fire !== false) { K.fireWas.push(g); g.fire = false; }
  // 狙いを外すだけでは、既に振り出した刃や構えた矢玉が退く本人へ当たる。
  for (const g of rt.army.groups) if (g.team !== me) for (const u of g.units) {
    u.atk = null; u.swing = null; u.bind = null; u.charging = false;
  }
  // 射撃停止は strictFireOrders で守る。矢玉をゼロにすると刀へ持ち替え、退く背を追う。
  if (C.live(K.ally)) {
    const g = K.ally;
    // 前衛も下知どおり丸墓山へ退く。低地の陣への直進では沼を横切り、主人公と離れてしまう。
    g.order = 'path'; g.path = [[C.FORD.x, C.FORD.z], [C.RAIDAT.x, C.RAIDAT.z], ...C.DIKE2]; g.pathIdx = 0;
    g.formation = 'column'; g.roadColumn = true; g.followColumnRoad = true; g.width = 2;
    // 到着後も共通の突撃で城へ引き返さない。
    g.stay = true; g.directOrders = true; g.retreatOnly = true; g.speed = 3.4; g.aggro = 0; g.seekRange = 0;
    g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; };
    for (const u of g.units) { u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.moveTo = null; u.aiT = 0; }
  }
  // 11/18 クラウド21（K281：退く段で60m内の敵が数人で、大軍に追い返された重みが無い）：柵の内で勝鬨をあげる城兵を、退く間だけ置く。
  //   本人へは出ない・撃たない・狙えない（退く背を斬られて倒れる回を戻さない）。本物の兵の決まり（250人ほど）の余りの内の十四人。夜の段で消す
  if (!K.toki) {
    const at = { x: K.saku.x + K.d.x * 9, z: K.saku.z + K.d.z * 9 };
    K.toki = enemyGroup(rt, { faction: 'narita', name: '柵の内で鬨をあげる城兵', anchor: at, facing: Math.atan2(-K.d.x, -K.d.z), width: 7, noRout: true, formation: 'line',
      order: 'hold', fixed: true, aggro: 0, seekRange: 0, fire: false, morale: 100, ai: false,
      // 12/12 クラウド 忍城の持ち主（重さ・perf_1211）：退く段へ移るコマで十四人を一度に作り、一歩 19〜28ms の山（描かずの一歩の山の調べ）。一コマ二人ずつ組む（数と並びは同じ）
      queue: (q) => { for (const u of q.units) { u.noTarget = true; u.invuln = true; } } },
    C.dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }], C.HOJO));
    if (K.toki) { K.toki.stay = true; K.toki.directOrders = true; }
    rt.after(1.5, () => { if (F.step === 2) rt.army.play('eshout', at, 1.2); });
  }
  // 12/25 01 UTC クラウド 忍城の持ち主 K1225OI（天王寺の関所 段2〔退き〕敵 100m 0・少ない77%：柵の内の鬨の十四人は狙えない飾りで、退く背に城方が一人も来ない）：
  //   史実でも寄せ手は深田に足を取られて押し返された。柵の口から城兵十人（侍二・足軽八）が深田へ追い討ちに出て、退く列の尻と本人へ掛かる。
  //   足は深田で遅く（2.6）、刃は浅い（一割二分・命は三割で止まる段のまま）。柵から五十m か四十五秒で柵へ引き返す。退く道を塞ぐ数には入れない。
  if (K1225OI && !K.oi) {
    const at = { x: K.saku.x + K.d.x * 3, z: K.saku.z + K.d.z * 3 };
    K.oi = enemyGroup(rt, { faction: 'narita', name: '深田へ追い討つ城兵', anchor: at, facing: Math.atan2(-K.d.x, -K.d.z), width: 5, noRout: true, formation: 'line', morale: 90,
      order: 'move', dest: { x: K.saku.x - K.d.x * 8, z: K.saku.z - K.d.z * 8 }, speed: 2.6, aggro: 8, seekRange: 8, dmgMult: 0.12, fire: false },
    C.dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }], C.HOJO));
    if (K.oi) { loosen(K.oi); npcHard(K.oi); K.oi.popOk = true; K.oi.stay = true; K.oi.directOrders = true; K.oiT = rt.t; K.oiNext = 0;
      rt.after(2.2, () => { if (F.step === 2) { rt.army.play('eshout', at, 1.3); rt.say('石田勢の足軽', '城兵が柵から出たぞ！　深田まで追うて来る！', 3); } }); }
  }
  rt.say('使番', '前衛を引け！　三成様の御下知じゃ。力攻めはならぬ、丸墓山の本陣へ戻れ！', 3.6);
  rt.after(4.2, () => rt.say(nm(rt), '土手一本では、寄せても寄せても上から撃たれる……', 3.2));
  rt.after(16, () => { if (F.step === 2) rt.say('石田勢の足軽', '深田に足を取られて、半分も戻れぬわ', 3); });
  // 11/17 K355（センゴク一統記5巻の備中高松の水攻め・忍城の失敗）：高松を見た者は、堤一つの切れで湖が寄せ手を呑むと知っていた
  rt.after(21, () => { if (F.step === 2) rt.say('石田勢の古参', '備中高松の水攻めを見た。堤が一つ切れれば、溜めた水はこちらの陣を呑むぞ', 3.4); });
  rt.after(30, () => { if (F.step === 2) rt.say('使番', '北の長野口、下忍口の寄せも退いた。どの口も土手一本じゃ', 3.4); });
  rt.after(46, () => { if (F.step === 2) rt.say(nm(rt), '丸墓山の上に、三成様の旗が見える', 2.8); });
  // K358（act bot：退く道の後半に45秒なにも起きなかった）。道中の声を足す
  rt.after(64, () => { if (F.step === 2 && !K.council) rt.say('石田勢の足軽', '振り返るな。城の者は柵から出て来ぬ', 2.8); });
  rt.after(84, () => { if (F.step === 2 && !K.council) rt.say('使番', '本陣で御評定じゃ。大谷様、長束様も丸墓山に上がられた', 3.2); });
  rt.after(104, () => { if (F.step === 2 && !K.council) rt.say(nm(rt), 'あの古い塚の上が本陣か……あと少しじゃ', 2.8); });
}

// 本陣に着いた：水攻めが決まる。別の口の知らせ。その夜の普請へ
function council(rt, C) {
  const F = rt.flags, K = F.chi;
  if (K.council) return;
  K.council = true;
  // 自分の足で本陣へ着いた時、途中の移動釦が評定中に残らないようにする。
  if (K.skipDike && rt._warpBtn) { rt._warpBtn.remove(); rt._warpBtn = null; }
  rt.army.play('shout', C.MARU, 1);
  const me = nm(rt);
  rt.say('石田三成', '深田と沼で、寄せる道が土手一本しか無い。力では落ちぬ', 3.4);
  rt.after(4.2, () => rt.say('使番', '小田原より。山中城は半日で落ち、殿下は小田原を囲まれた。韮山はなお抵抗との事', 3.8));
  // 絵図を見て、短く決める（docs/oshi_spec_1109.md：三成を無能にしない。地形を見て戦場を作り変える人）
  rt.after(10.5, () => rt.say('石田三成', '……水を入れる。', 2.6));
  rt.after(13.4, () => rt.say('大谷吉継', '川の水か。城のまわりの低地を、堤で囲めばよい。自然の堤と微高地を繋げば、早い', 3.8));
  rt.after(19.3, () => rt.say('長束正家', '人足は近在から米と銭で集めまする。土と俵と材木も', 3.2));
  rt.after(23.6, () => rt.say(me, 'あの沼を、堤で囲むのでござるか……', 2.8));
  rt.after(27, () => rt.say('石田三成', '今夜から普請じゃ。城は夜討ちで邪魔をしよう。人足を守れ', 3.4));
  // 11/19 k365-cloud-41：評定の七言を字数の長さどおりに離し、夜へ移るのを25.4→32秒（描かずの通しで167〜181秒に字幕が13〜14秒遅れていた）
  rt.after(32, () => {
    if (F.step !== 2) return;
    K.nightReady = true;
    C.warp(rt, C.START.x, C.START.z, Math.atan2(-1, -1), '石田堤へ移る', () => startNight(rt, C));
  });
}

function startNight(rt, C) {
  const F = rt.flags, K = F.chi;
  if (F.step !== 2 || !K.nightReady) return;
  K.nightReady = false;
  // K1226WK（b_t10_oshi.js）：画面の中の者はその場で消さず、刃を引かせて画面の外へ出てから外す
  for (const g of [K.foe, K.foe2, K.toki, K.oi, ...(K.shot || []), K.ally]) if (g) for (const u of g.units) if (u.alive && !u.gone) (C.hideOff ? C.hideOff(rt, u) : rt.army.despawn(u));
  if (K.toki && C.hideOff) K.toki = null;   // 鬨の城兵は上で始末した（night() で二度触らない）
  if (K.clash?.mesh) { if (C.hideOff && C.clashSeen?.(rt, K.clash)) F._clashHide = K.clash; else K.clash.mesh.visible = false; }   // 遠くの斬り合いの塊も、映っている間は消さない
  rt.banner('その夜　石田堤の普請', '浅瀬の口で、堤を築く者たちを守れ');
  C.def.night(rt);
}

export function tick(rt, dt, C) {
  const F = rt.flags, K = F.chi;
  if (!K) return;
  const P = rt.player.u;
  // 11/17 クラウド act bot：柵の段と退く段で六戦に三度、矢玉と刃が重なって倒れた（47〜119秒）。初めの段は深手から息を継げる（三割を切ったら毎秒少し戻る）
  if (P?.alive && F.step <= 2 && P.hp < P.maxHp * 0.3) P.hp = Math.min(P.maxHp * 0.3, P.hp + P.maxHp * 0.04 * dt);
  // 退く段（②）で一割を切ったら、背を追う刃と矢は通さない（act bot 108秒：退く背を侍に斬られ続けて倒れた）
  if (P?.alive && F.step === 2 && P.hp < P.maxHp * 0.1 && rt.army?.time != null) P.graceUntil = Math.max(P.graceUntil || 0, rt.army.time + 0.5);
  // 11/18 クラウド act bot：柵の段（力攻めは無理と知る段）の74秒、柵の守りの侍の一太刀と鉄砲で倒れて戦が終わった。
  //   柵と退きの段（①②）だけは命の三割で止める（打たれて退く段。ここで戦を終わらせない）。夜の普請から先は外す
  // 11/21 12:30 UTC クラウド持ち主（act bot 6回に2回・夜討ちの段 229秒・337秒に倒れた：命二割から夜討ちの鉄砲と侍に重ねて削られた）：
  //   夜の段は人夫を守る段（負けは人夫が討たれる時）。命は一割で止める
  if (P) P.hpFloor = F.step <= 2 ? 0.3 : F.step === 3 ? 0.1 : 0;
  // 11/28 10:40 UTC クラウド 忍城の一時間の持ち主（act bot --mobile 96秒★「城から出た新手の九人が (-75,-84) で十三組重なって止まる・行き先無」）：
  //   新手の持ち場は柵の口から十二歩で、八歩より先の者は毎コマ行き先を消され、持ち場へ着けず城の口へ流れて固まった。行き先は消さず持ち場へ戻す
  // 退く間（②）、柵の守りと城から出た新手は柵の口から八歩より先へ追わない（11/14 クラウドゆ act bot：退きの下知の後も四十秒、新手の足軽に背を突かれ138秒で倒れた）
  if (F.step === 2) for (const g of [K.foe, K.foe2]) if (g) for (const u of g.units) {
    if (!u.alive || u.gone || u.fleeing) continue;
    if (Math.hypot(u.pos.x - K.saku.x, u.pos.z - K.saku.z) > 8 || (u.target === P && Math.hypot(P.pos.x - K.saku.x, P.pos.z - K.saku.z) > 6)) { u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.moveTo = u.oshiGuardPost || null; u.aiT = 0; }
  }
  if (F.step === 1) {
    // 12/11（上の K.ally.onArrive）：本人が柵の三十二歩内へ寄せたら先手も木戸の口へ打ち掛かる
    if (K1211_17 && !K.allyGo && P?.alive && C.near(P.pos, K.saku, 32)) { K.allyGo = true; const q = K.ally; if (C.live(q) && K1212TW && !q.onArrive) {
        // 12/12 10:35 UTC（同じ関所の調べ）：「かかれ」の隊は柵の守りでなく百m 先の城方の組へ歩き出し、柵の口から離れていった→木戸の口の一歩半手前へ寄せ、柵越しに斬り合わせる
        q.order = 'move'; q.dest = { x: K.saku.x - K.d.x * 1.5, z: K.saku.z - K.d.z * 1.5 }; q.stay = true; q.directOrders = true; q.seekRange = 9; q.aggro = 9;
        q.onArrive = (g) => { g.onArrive = null; g.order = 'hold'; };
        for (const u of q.units) { u.oshiCover = null; u.oshiWait = null; u.noTarget = false; u.moveTo = null; u.aiT = 0; } }
      else if (C.live(q) && !K.allyCover && !q.onArrive) { q.order = 'attack'; q.stay = false; q.seekRange = 14; q.aggro = 14; for (const u of q.units) if (u.oshiWait) { u.oshiWait = null; u.moveTo = null; u.aiT = 0; u.noTarget = false; } } }
    // 12/25 01 UTC クラウド 忍城の持ち主 K1225SN（天王寺の関所の描かずの調べ：柵の段の41秒、先手十七人のうち侍と足軽の二人が丸墓山の脇（柵の百m 先 (-35,65)）に
    //   組まれて泥の土手を毎秒一m で歩き、柵の段の終わり（七十秒）まで木戸の口に着かず、組頭の侍が斬り合いに一度も加わらなかった）：
    //   柵の段の間、柵の四十五m より遠く画に見えない先手は、柵の十〜十三歩手前の竹束の陰の画に見えない所へ移す（数と強さは同じ・半秒ごと）。?k1225sn=0 で前
    if (K1225SN && K.ally && (K.snT || 0) <= rt.t) { K.snT = rt.t + 0.5;
      const W = rt.world, AU = K.ally.units;
      for (let i = 0, k = 0; i < AU.length; i++) { const u = AU[i];
        if (!u.alive || u.gone || Math.hypot(u.pos.x - K.saku.x, u.pos.z - K.saku.z) <= 45 || inViewSpot(rt, u.pos.x, u.pos.z, 2)) continue;
        //   竹束の陰が画に入る時（本人が柵へ向く間）は、土手を柵の十六〜四十四歩手前まで下がった所から先に、画に見えない所を選ぶ（そこから駆けて木戸の口へ）
        for (let t = 0; t < 14; t++, k++) { const side = k % 2 ? 1 : -1, back = t < 6 ? 10 + (k % 4) : 16 + (t - 6) * 4, off = t < 6 ? 3.6 + (k % 3) * 0.6 : side * 1.2;
          const x = K.saku.x - K.d.x * back + K.p.x * side * off, z = K.saku.z - K.d.z * back + K.p.z * side * off;
          if (inViewSpot(rt, x, z, 3) || (W.waterDepthAt && W.waterDepthAt(x, z) > 0.3)) continue;
          u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); if (u.mv) { u.mv.x = 0; u.mv.z = 0; } u.path = null; u.moveTo = u.oshiWait || null; u.target = null; u.aiT = 0; u.warpedOnce = true; u._cpx = undefined; k++; break; } } }
    // 竹束の陰で待つ先手（上の waitBehind）：持ち場から一歩半より離れたら戻す
    if (K1212TW && !K.allyGo && !K.allyCover && K.ally) for (const u of K.ally.units) if (u.oshiWait && u.alive && !u.gone && !u.moveTo && Math.hypot(u.pos.x - u.oshiWait.x, u.pos.z - u.oshiWait.z) > 1.5) { u.target = null; u.moveTo = u.oshiWait; }
    // 12/05 06:20 UTC クラウド 忍城の持ち主（台帳 05:40 の【未】）：柵の口で先手十七人のうち十一人が四十八秒〜五十八秒に柵からの石・傷の血・鉄砲で討たれ、
    //   退く段は本人の傍に四人だけだった。先手が十一人まで減ったら、残りは土手の両脇の竹束の陰（柵の十歩手前）へ下がって構え、命の三割で踏み止まる
    //   （刃と石の受けを八倍浅く。鉄砲は当たれば倒れる K644 のまま・竹束の陰で当たりにくい）＝退きを八〜十人の塊で本人と下がる
    if (K.allyReady && C.live(K.ally) && !K.volley) {
      let n = 0; const AU = K.ally.units;
      for (let i = 0; i < AU.length; i++) if (AU[i].alive && !AU[i].gone) n++;
      // 12/12 10:20 UTC クラウド 忍城の持ち主（天王寺の関所 ✕ 斬り合い0）：竹束の陰へ下がった先手は aggro 0 のまま柵の段の終わりまで構えるだけで、
      //   本人が柵の口に着いても斬り合う味方がいなかった→陰へ下がるのは本人が寄せる前だけ（狙われない）。本人が寄せた後に十一人を割った時は、
      //   受けを八倍浅く・命三割で踏み止まるまま木戸の口で斬り合い続ける。?k1212tw=0 で前
      if (n <= 11 && !K.allyCover && K1212TW && K.allyGo) {
        K.allyCover = true; K.ally.defMult = 8;
      } else if (n <= 11 && !K.allyCover) {
        K.allyCover = true; const g = K.ally;
        g.defMult = 8; g.order = 'hold'; g.stay = true; g.directOrders = true; g.aggro = 0; g.seekRange = 0; g.onArrive = null;
        let k = 0;
        for (let i = 0; i < AU.length; i++) { const u = AU[i]; if (!u.alive || u.gone) continue;
          const side = k % 2 ? 1 : -1, row = Math.floor(k / 2); k++;
          if (u.oshiWait) u.oshiWait = null;
          if (K1212TW) u.noTarget = true;   // 本人が寄せるまで陰で狙われない（上の waitBehind と同じ・打ち掛かる時に外す）
        u.oshiCover = { x: K.saku.x - K.d.x * (9.5 + (row % 3) * 1.2) + K.p.x * side * (3.6 + Math.floor(row / 3) * 1.1), z: K.saku.z - K.d.z * (9.5 + (row % 3) * 1.2) + K.p.z * side * (3.6 + Math.floor(row / 3) * 1.1) };
          u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.moveTo = u.oshiCover; u.aiT = 0; }
      }
      if (K.allyCover) for (let i = 0; i < AU.length; i++) { const u = AU[i]; if (!u.alive || u.gone) continue;
        if (u.hp < u.maxHp * 0.3) { u.hp = u.maxHp * 0.3; if (u.wounds) u.wounds.bleed = 0; }
        if (u.oshiCover && !u.moveTo && Math.hypot(u.pos.x - u.oshiCover.x, u.pos.z - u.oshiCover.z) > 1.5) { u.target = null; u.moveTo = u.oshiCover; } }
    }
    // 11/19 クラウド29（中学生 bot 0922 の二戦目：本人が出だしから西 (-105,63) へ離れ、柵へ一度も寄らず①のまま1080秒で失敗・四回に一回）：
    //   柵に着く前に六十秒進まなければ、土手の付け根への移動を案内する。本人が寄せるまでは退きにしない。
    if (!K.contact && P.alive) {
      const dd = Math.hypot(P.pos.x - K.saku.x, P.pos.z - K.saku.z);
      if (K.bestD == null || dd < K.bestD - 2) { K.bestD = dd; K.bestT = rt.t; }
      else if (rt.t - K.bestT > 60 && dd > 32) {   // 柵へ寄せた判定の外で止まった時も呼び戻す
        if (!K.recalled) {
          K.recalled = true; K.bestD = null;
          C.warp(rt, K.saku.x - K.d.x * 26, K.saku.z - K.d.z * 26, Math.atan2(K.d.x, K.d.z));
          rt.say('石田勢の侍', 'どこへ行く！　土手はこっちじゃ、柵へ寄せよ！', 3);
        } else { K.bestD = dd; K.bestT = rt.t; rt.say('石田勢の侍', '土手を伝って、城の外の柵へ寄せよ！', 3); }
      }
    }
    let down = 0;
    for (const u of K.foe.units) if (!u.alive || u.gone || u.fleeing) down++;
    // 11/19 07:40 UTC クラウド持ち主（act bot POSLOG：本人が柵の二十五〜三十二歩で、木戸から出た守りと斬り合い続け、十六歩内へ入らず①が205秒）：
    //   柵の三十二歩内で、この段に入ってから二人討てば、柵へ寄せた事にする（守りを土手の上で斬り伏せるのも柵の口の攻め）
    if (K.k0 == null) K.k0 = rt.stats?.kills || 0;
    // 11/28 10:45 UTC クラウド 忍城の一時間の持ち主（act bot --mobile 1107秒：①が255秒。本人が浅瀬の口（柵の二十五歩）で城から出た新手と百五十秒斬り合い、討1で寄せた事にならず退きの下知が出なかった）：
    //   新手が出て二十秒、柵の三十二歩内で斬り合っていれば寄せた事にする（新手を土手で受け止めるのも柵の口の攻め）
    // 柵の手前で守りと戦い続けても、新手と接触判定が互いを待たないようにする。
    const fighting = (g) => g && g.units.some((u) => u.alive && !u.gone && !u.fleeing && C.near(u.pos, P.pos, 8));
    const engaged = P.alive && C.near(P.pos, K.saku, 32) && (fighting(K.foe) || fighting(K.foe2));
    // 柵の手前まで寄せても守兵が土手で止まると、接触と新手が互いを待つ。
    // 本人がその場を守った時間を数える。境目を一瞬越えるたびに消すと、新手が出ずに止まる。
    if (!K.contact && P.alive && C.near(P.pos, K.saku, 32)) K.approachTime = (K.approachTime || 0) + dt;
    // 間合いが一瞬切れるたびに戦った時間を消すと、土手で戦い続けても新手が出ない。
    if (engaged && !K.contact) K.engageTime = (K.engageTime || 0) + dt;
    if (!K.contact && P.alive && (C.near(P.pos, K.saku, 16) || C.near(P.pos, K.saku, 32) && ((rt.stats?.kills || 0) - K.k0 >= 2 || K.foe2 && rt.t - K.newT > 20 || (K.engageTime || 0) >= 20))) {
      K.contact = rt.t; K.kc = rt.stats?.kills || 0;
      rt.say('石田勢の足軽', '泥が深い！　足が抜けぬ……', 2.8);
      rt.after(3, () => rt.say('石田勢の侍', '柵を越えよ！　木戸の口へ詰めよ！', 2.8));
    }
    // 柵の守りが半ば崩れると、城の口から新手が土手を来る（城は落ちない）
    // 11/18 夜50-42（描かずの通し 979秒＝15分の構成を越えた。①が153秒）：新手を待つ間を七十→五十秒、一斉射撃までを三十二→二十六秒に
    if (!K.foe2 && (down >= K.n0 * 0.5 || (K.contact && rt.t - K.contact > 50) || K.approachTime >= 60)) {
      K.newT = rt.t;
      // 12/19 クラウド 忍城の持ち主（描かずの足跡）：共通の新手の出所の部品（spawn_hide.js・12/14 の端の群れから歩かせる形）が、柵の十六歩先に立てた新手を
      //   城方の端（柵から百八十〜二百五十m）へ移し、新手は段の終わりまで柵へ着かなかった（退く段で柵から二百m の所で retreat）。
      //   城から出る新手なので、佐間口の門の二歩外（柵から四十m 余り・門の陰）に立てて土手を寄せさせ、移さない（popOk）。?k1219a=0 で前
      const at = K1219A ? { x: C.GATE.x - K.d.x * 2, z: C.GATE.z - K.d.z * 2 } : { x: K.saku.x + K.d.x * 16, z: K.saku.z + K.d.z * 16 };
      K.foe2 = enemyGroup(rt, { faction: 'narita', name: '城から出た新手', anchor: at, facing: Math.atan2(-K.d.x, -K.d.z), fleeDir: { x: K.d.x, z: K.d.z }, width: 5, noRout: true, formation: 'line', morale: 90,
        order: 'move', dest: { x: K.saku.x + K.d.x * 2, z: K.saku.z + K.d.z * 2 }, speed: 3.4, aggro: 6, dmgMult: 0.14 },
      C.dress([{ type: 'ashigaru', n: K1224FB ? 13 : 9 }, { type: 'gun', n: 2 }], C.HOJO));
      soften(K.foe2); loosen(K.foe2); npcHard(K.foe2); if (K1219A) K.foe2.popOk = true;
      K.foe2.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.seekRange = 12; q.aggro = 12; };
      rt.army.play('eshout', at, 1.2);
      rt.say('石田勢の足軽', '城から新手じゃ！　土手の先から次々来る！', 3);
      rt.after(5, () => rt.say('使番', '北の長野口も押し返されたぞ！', 2.8));
    }
    // 新手と揉み合って一息のち、佐間口の塀から一斉に撃たれ、先手が崩れる。使番が退けを伝える（11/9 三巡：五十秒待つ間に新手に囲まれて bot が倒れた（94〜119秒）。三十二秒に）
    let down2 = 0;
    if (K.foe2) for (const u of K.foe2.units) if (!u.alive || u.gone || u.fleeing) down2++;
    // 最初の守りとの戦いで深手になった時も、新手を待たず使番が退けを伝える。
    // 柵へ寄せていない本人は、命や時刻だけで次の任務へ進めない。
    // 11/19 クラウド持ち主（act bot 44秒・討0で①が終わった）：柵に着いて数秒の深手だけで退きの下知を出さない。命は三割で止まる（hpFloor）ので、十八秒は斬り合わせる
    // 11/19 06:20 UTC クラウド持ち主（act bot 描かずの足跡：土手の上で矢玉に削られ命五割で柵の十二歩手前に着き、木戸の内の守りと刃を交えず十八秒で退きの下知・①討0）：
    //   柵に着いた本人の十二歩内なら木戸の口の守りの足軽が三人まで打って出る。深手の退きの下知は、柵で二人討つか着いて四十秒まで待つ（命は三割で止まる）
    if (K.contact && !K.volley && P.alive && C.near(P.pos, K.saku, K1212OUT ? 32 : 12)) { let n = K.foe.units.filter((u) => u.alive && u.target === P).length; for (const u of K.foe.units) if (n < 3 && u.alive && !u.gone && !u.fleeing && u.type === 'ashigaru' && u.target !== P && C.near(u.pos, K.saku, 10)) { u.target = P; u.aiT = 0; n++; } }
    // 新手が先に出ていても、本人が柵へ寄せてから十八秒は戦える。
    if (!K.volley && K.contact && P.alive && (P.hp < P.maxHp * 0.4 && rt.t - K.contact > 18 && ((rt.stats?.kills || 0) - (K.kc || 0) >= 2 || rt.t - K.contact > 40) || K.foe2 && rt.t - K.contact > 18 && (rt.t - K.newT > 26 && (!K1212V || (rt.stats?.kills || 0) - (K.kc || 0) >= 2 || rt.t - K.newT > 45) || down2 >= K.foe2.units.length * 0.6 || rt.t - F.stepT > LIMIT))) {
      K.volley = rt.t;
      sfx('volley', 1); rt.army.play('volley', C.GATE, 1.4);
      // 11/18 cloud-31：音だけの一斉射だった。佐間口の塀の鉄砲衆が先手へ本当に撃つ（火・硝煙・弾。倒れる四人は下の通り）
      for (const g of rt.army.groups) if (g.team === 1 && g.count && !g.routed && C.near(g.center(), C.GATE, 60)) rt.army.scriptSalvo?.(g, [K.ally], 4);
      // 土手の先手が撃ち倒される（12/05 クラウド 忍城の持ち主：四人→二人。柵の口で既に半ば討たれ、退きの塊が三〜四人に痩せていた）
      let n = 0;
      const kmax = Math.min(2, shootersNear(rt, C.GATE.x, C.GATE.z, 1, 60, 4));   // K745：倒すのは塀の生きた鉄砲兵の数まで（いなければ倒さない）
      rt.say('石田勢の足軽', '塀の上から一斉に撃ってくる！　土手の両脇の竹束へ下がれ！', 3.2);
    }
    // 深手の本人を一斉射撃の台詞の四秒間、柵の際で待たせない。
    if (K.volley && (P.hp < P.maxHp * 0.4 || rt.t - K.volley > 4)) retreat(rt, C);
  } else if (F.step === 2) {
    if (K.nightReady && P.alive && C.near(P.pos, C.START, 6)) { startNight(rt, C); return; }
    // 柵の守りは柵の内から出ない
    // 11/9 三巡：柵の際で囲まれたまま退きが始まると、柵の守りが退く本人を突き続けて倒した（bot 119秒）。退く間は本人を狙わない
    // 11/18 クラウド act bot 64秒：退きの下知を聞かず柵の口（六歩内）に残る本人のそばで、柵の守りの足軽が六秒黙って立った。
    //   柵の口に残る本人には、三歩半の内の守りだけが突き返す（刃は一割・命の三割で止まる段。口を離れれば追わない）
    const atGate = P.alive && C.near(P.pos, K.saku, 6);
    for (const g of [K.foe, K.foe2]) if (C.live(g)) { g.order = 'retreat'; g.aggro = 0; for (const u of g.units) if (u.alive && !u.gone) {
      if (atGate && !u.fleeing && C.near(u.pos, K.saku, 9) && C.near(u.pos, P.pos, 3.5)) { if (!u.target) { u.target = P; u.aiT = 0; } continue; }
      if (u.target === P || !C.near(u.pos, K.saku, 9)) u.target = null;
      if (u.atk?.target === P) u.atk = null;
      if (u.swing?.target === P) u.swing = null;
      if (u.bind?.o === P) u.bind = null;
    } }
    // 11/18 cloud-46 の測り：退く段で本人の組の半分超が柵の際 (-45,-50) に残り、柵の守りと斬り合ったまま本人だけ堤へ戻った。
    //   本人が柵から十歩離れたら、組の兵と柵の守りの斬り合いを解き、組は本人について浅瀬を戻る
    if (P.alive && Math.hypot(P.pos.x - K.saku.x, P.pos.z - K.saku.z) > 10) {
      const foes = K.retreatFoes;
      for (const g of rt.squadGroups || []) {
        if (g.order === 'hold' || g.order === 'attack') { g.order = 'follow'; g.dest = null; g._catchUp = true; }
        g.aggro = 0;
        for (const s of g.units) if (s.alive && !s.gone && (foes.has(s.target) || C.near(s.pos, K.saku, 14))) {
          s.target = null; s.watch = null; s.atk = null; s.swing = null; s.bind = null; s.charging = false; s.moveTo = null; s.aiT = 0;
        }
      }
      for (const o of foes) if (o.alive && !o.gone && o.target && o.target !== P) { o.target = null; o.atk = null; o.swing = null; o.bind = null; }
    }
    // K1225OI：追い討つ城兵は、一秒ごとに退く側の一番柵寄りの者（本人か組・列の尻）へ行き先を置き直す。柵から五十m か四十五秒で柵へ引き返す
    if (K.oi && C.live(K.oi) && !K.oiBack && rt.t >= (K.oiNext || 0)) {
      K.oiNext = rt.t + 1; const g = K.oi;
      let best = null, bd = 1e9;
      const cand = [P, ...(K.ally?.units || [])];
      for (const sg of rt.squadGroups || []) for (const s of sg.units) cand.push(s);
      for (const o of cand) { if (!o || !o.alive || o.gone || !o.pos) continue; const d = Math.hypot(o.pos.x - K.saku.x, o.pos.z - K.saku.z); if (d < bd) { bd = d; best = o; } }
      const far = g.units.some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - K.saku.x, u.pos.z - K.saku.z) > 50);
      if (!best || far || rt.t - K.oiT > 45) {
        K.oiBack = true; g.order = 'move'; g.dest = { x: K.saku.x + K.d.x * 4, z: K.saku.z + K.d.z * 4 }; g.aggro = 0; g.seekRange = 0;
        g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; };
        for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.moveTo = null; u.aiT = 0; }
        rt.say('石田勢の侍', '城兵が引いてゆく。深田より先へは来ぬ', 2.8);
      } else { g.order = 'move'; g.dest = { x: best.pos.x, z: best.pos.z }; }
    }
    // 11/18 見回り（act bot：退く段が181秒＝八段で一番長い。浅瀬を抜けた後、堤の上を百十 m 歩くだけの間が続いた）：
    //   本人が浅瀬を抜けて石田堤の付け根（DIKE2 の初めの点）に着き、三十歩の内に敵がいなければ、暗転の間に丸墓山の下へ（軍議はそこで始まる）
    // 11/18 夜50-42（描かずの通し 1066秒の回：退く段が161秒。浅瀬の中で迷った）：段から九十秒、柵から二十歩離れ十五歩内に敵がいなければ、居所を問わず同じ暗転で丸墓山の下へ
    // 退いた城兵や高低差で戦えない城兵は、退路が塞がっている数に入れない。
    if (!K.council && !K.skipDike && P.alive && (C.near(P.pos, { x: C.DIKE2[0][0], z: C.DIKE2[0][1] }, 8) || rt.t - F.stepT > 90 && !C.near(P.pos, K.saku, 20))) {
      const radius = C.near(P.pos, { x: C.DIKE2[0][0], z: C.DIKE2[0][1] }, 8) ? 30 : 15;
      let blocked = false;
      for (const o of rt.army.units) if (o.team !== P.team && o.alive && !o.gone && !o.fleeing && !o.noTarget && !o.downed && !(K.retreatFoes.has(o) && !C.near(P.pos, K.saku, 20)) && !(K.oi && o.group === K.oi) && Math.abs(o.pos.y - P.pos.y) < 3 && C.near(o.pos, P.pos, radius)) { blocked = true; break; }
      if (!blocked) {
      K.skipDike = true;
      C.warp(rt, C.MARU.x - 10, C.MARU.z - 9, Math.atan2(10, 9), '丸墓山へ移る', () => {
        rt.say('石田勢の足軽', '着いた……丸墓山じゃ。三成様が絵図を広げておられる', 2.8);
      });
      }
    }
    // 本陣の印まで戻ってから軍議へ。遠くに残ったまま時刻だけで済ませない。
    if (!K.council && P.alive && C.near(P.pos, C.MARU, 16)) council(rt, C);
  }
}

export function pin(rt, C) {
  const F = rt.flags, K = F.chi;
  // 始まりの下知を聞く間も、任務に書いた柵を指す。浅瀬の口は後の普請の持ち場。
  if (!F.step) {
    const { saku } = geom(C);
    return { x: saku.x, z: saku.z, r: 6, label: '城の外の柵' };
  }
  if (!K) return undefined;
  if (F.step === 1) return { x: K.saku.x, z: K.saku.z, r: 6, label: '城の外の柵' };
  if (F.step === 2 && K.nightReady) return { x: C.START.x, z: C.START.z, r: 6, label: '石田堤' };
  if (F.step === 2) return { x: C.MARU.x, z: C.MARU.z, r: 16, label: '丸墓山' };   // 軍議の間も行き先を切らさない（関所 3）
  return undefined;
}

// bot：柵の前で近い敵を突く。退けが出たら浅瀬の口を経て丸墓山へ
export function bot(b, inp, T, C) {
  const p = b.player, u = p.u, F = b.flags, K = F.chi;
  if (!K || F.step > 2) return false;
  if (F.step === 1) {
    // 深手なら柵から下がって味方の後ろで息を継ぐ（11/9 見回り：柵の前で囲まれ百秒ほどで倒れる回があった）
    // この段の自然回復は三割まで。七割半を待つと、深手のまま土手で休み続ける。
    if (!b.chiRest && u.hp < u.maxHp * 0.4 && (b.chiRestAgainAt == null || b.t >= b.chiRestAgainAt)) {
      b.chiRest = true; b.chiRestUntil = b.t + 8;
    }
    if (b.chiRest && (u.hp > u.maxHp * 0.75 || b.t >= b.chiRestUntil)) {
      b.chiRest = false; b.chiRestAgainAt = b.t + 20;
    }
    // 11/19 06:30 UTC クラウド持ち主（act bot 描かずの足跡：柵の二十六歩手前の土手で城兵に四歩の内から斬られ続け、柵を狙う頭が相手にせず命三割まで削られ、
    //   息を継ぐ点がその城兵の脇だったので百秒そこに立ち①討0）：自分の五歩内の城兵は、息を継ぐ間も柵へ向かう間も先に斬る
    const near5 = b.army.nearestEnemy(u, 5, (o) => !o.fleeing && !o.invuln && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 2);
    if (b.chiRest && !near5) { inp.guardHold = false; T.goTo(p, inp, K.saku.x - K.d.x * 26, K.saku.z - K.d.z * 26, 2); return true; }
    const e = near5 || b.army.nearestEnemy(u, 14, (o) => !o.fleeing && !o.invuln && C.near(o.pos, K.saku, 12));
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > 2.2) T.goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
      T.patientStrike(p, inp, e, d, true);
      return true;
    }
    T.goTo(p, inp, K.saku.x - K.d.x * 3, K.saku.z - K.d.z * 3, 2);
    return true;
  }
  if (K.council) { if (K.nightReady) T.goTo(p, inp, C.START.x, C.START.z, 3); else inp.k.delete('KeyW'); return true; }
  // 浅瀬を戻った後も本陣へ直進せず、前衛と同じ乾いた堤の道を通る。
  const route = K.returnRoute || (K.returnRoute = [[C.FORD.x, C.FORD.z], [C.RAIDAT.x, C.RAIDAT.z], ...C.DIKE2, [C.MARU.x, C.MARU.z]]);
  let i = K.returnIdx || 0;
  while (i < route.length - 1 && Math.hypot(u.pos.x - route[i][0], u.pos.z - route[i][1]) < 5) i++;
  K.returnIdx = i;
  T.goTo(p, inp, route[i][0], route[i][1], i === route.length - 1 ? 6 : 3);
  return true;
}
