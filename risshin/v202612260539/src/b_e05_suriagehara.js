// 伊達家編 一戦目「摺上原の戦い」（天正十七年〔1589〕六月五日）。軽い型（light_battle.js）。紙は docs/house_date.md ①②④・docs/fujin/e05_suriagehara.md
//   史実：伊達政宗（二十三歳）は猪苗代盛国を寝返らせて猪苗代城に入り、磐梯山の南の摺上原で蘆名義広と戦った。
//   はじめ西風が強く、砂塵が伊達の顔を打って押された。やがて風が東へ変わると伊達が押し返し、蘆名は崩れて日橋川（摺上川）で多くが溺れた。
//   政宗は黒川城（会津）へ入った。出所：『伊達治家記録』（B）・磐梯町の解説（C）。伊達約2万・蘆名約1万6千は通説の中間。風の変わりは逸話（B）
// この家だけの仕組み「馬印の勢い」（house_date.md ①）：本人は政宗の馬印の近侍。本人が前へ出ると、味方の備が勢いづいて付いてくる。
//   出すぎて後ろの備から離れると、勢いが落ち、味方は鈍る。勢いは旗のはためき（風の強さ）で見せる。字・札・釦は足さない
import { lightBattle, uS, uA, uB, uG, busho } from './light_battle.js';
import { wideOf, wideCfg } from './field_wide.js';

// 12/08 K834 クラウドせ：共通の倍（field_wide.js）。段・味方・敵の座標は wideCfg、川・湖・丘・道・林と地の広さ（groundHalf・moveLim）はここで通す。?k824=0 で前
const W = wideOf('e05_suriagehara');
const WP = (L) => L.map(([x, z]) => [x * W, z * W]);

const DATE = { flag: 'date', armor: 0x1c1a18 };     // 伊達の黒漆の具足と竪三引両
const ASHINA = { flag: 'ashina', armor: 0x4a3a2c };  // 蘆名の丸に三つ引両
// 地形：x は東が＋。伊達は東（猪苗代の側）から、蘆名は西（摺上川・会津の側）に構える
const SPAWN = { x: 150, z: 0 };
const RIVER = [[-150, -220], [-140, -100], [-150, 0], [-136, 110], [-146, 220]];   // 摺上川（日橋川）
const FRONT = { x: 92, z: 6 };        // 向かい風の中、蘆名の先手を受ける所
const HILL = { x: 30, z: -8 };        // 台地の縁。馬印を押し出す所
const HONTAI = { x: -36, z: 10 };     // 蘆名の本隊
const KAWA = { x: -108, z: 0 };       // 摺上川の手前（蘆名義広の旗本）
const KAESHI = { x: -70, z: 24 };     // 取って返す蘆名の旗本を受ける所（K652②）
const HASHI = { x: -126, z: -22 };    // 落とされた日橋川の橋の袂（K652②）
const W_IN = [1, 0.12], W_OUT = [-1, -0.1];   // はじめは西風（伊達の顔へ）。変わって東風（蘆名の顔へ）

import { umaTick as umaT } from './date_uma.js';
import * as THREE from 'three';
import { WIND_STATE } from './world.js';
import { deepDef } from './house_deep_rt.js';   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）
// 11/27 クラウドす K718/K655：その戦と分かる物。北の空に磐梯山（1888年の噴火の前で、会津富士と呼ばれた円い円錐の峰・推）、
//   南東に猪苗代湖の水面、野には西風が巻き上げる砂塵（風が東に変われば蘆名の側へ流れる＝WIND_STATE の向きに乗る）。
//   出所：磐梯町の解説（C）・『伊達治家記録』の「砂塵」（B）。磐梯山の高さは遠景の一番奥の層で 170m ほどに見せる（実の比は詰めた）
const BANDAI_A = Math.PI + 0.12, BANDAI_W = 0.62;   // 北（−z）の少し西。a=0 が +z
function bandaiProfile(a, layer) {
  let d = a - BANDAI_A; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
  const t = Math.abs(d) / (layer === 2 ? BANDAI_W : BANDAI_W * 0.75);
  if (t >= 1) return undefined;
  // 裾は長く反る円錐。頂は少し平ら。東の肩に櫛ヶ峰の低い峰（推）。手前の層は裾だけ
  const cone = (layer === 2 ? 170 : layer === 1 ? 74 : 30) * Math.pow(1 - Math.min(1, Math.max(0, t - 0.025) / 0.975), 2);
  const kushi = layer === 2 && d > 0 ? 96 * Math.max(0, 1 - Math.abs(d - 0.2) / 0.1) ** 1.5 : 0;
  return (layer === 2 ? 40 : layer === 1 ? 26 : 14) + Math.max(cone, kushi);
}
const LAKE = [[70, 262], [200, 258], [330, 250]];   // 猪苗代湖の北の岸（南東・伊達の来た側）
let dustTex = null;
function dustSetup(rt) {
  if (!dustTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(150,124,86,0.85)'); gr.addColorStop(0.45, 'rgba(146,120,84,0.42)'); gr.addColorStop(1, 'rgba(140,116,82,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); dustTex = new THREE.CanvasTexture(c);
  }
  // 11/27 クラウドす（K718③ 風向きの変化を絵で）：前は丸い粒が薄く散るだけで、止めた絵では風の向きが読めなかった。
  //   砂の煙を「地から巻き上がる濃い頭＋風下へ薄く広がる尾」の四つ一組（26組・本人の回り90m）にし、風が変われば尾の向きが逆へ回る
  const OP = [0.85, 0.62, 0.42, 0.24], SZ = [1, 1.45, 2, 2.7];
  const mats = OP.map((o) => new THREE.SpriteMaterial({ map: dustTex, transparent: true, depthWrite: false, opacity: o, color: 0xb09070, fog: false }));   // 近い砂の煙は霞に溶かさない（霞に溶けて一つも見えなかった）
  const g = new THREE.Group(), list = [];
  for (let i = 0; i < 26; i++) {
    const s = 2.6 + ((i * 37) % 5) * 0.7, puffs = [];
    for (let j = 0; j < 4; j++) { const sp = new THREE.Sprite(mats[j]); sp.scale.set(s * SZ[j] * 2.2, s * SZ[j] * 0.85, 1); g.add(sp); puffs.push(sp); }
    list.push({ puffs, ox: ((i * 53) % 90) - 45, oz: ((i * 29) % 90) - 45, s, ph: i * 1.7 });
  }
  rt.scene.add(g);
  rt.flags.e05Dust = { g, list, mats };
  dustTick(rt, 0);   // 始めから本人の回りの野に置く
}
function dustTick(rt, dt) {
  const D = rt.flags.e05Dust, P = rt.player?.u?.pos; if (!D || !P) return;
  const sp = (6 + 9 * (WIND_STATE.gust || 0.6)) * dt, dx = WIND_STATE.dirX ?? 1, dz = WIND_STATE.dirZ ?? 0;
  const H = rt.world?.heightAt, t = rt.t || 0;
  // 尾の筋を画面の上で風下へ傾ける（四つの材質の rotation を一つの角で）：本人の足元と風下 10m を画面へ写した向き
  const cam = rt.camera;
  if (cam && (D._rt = (D._rt || 0) - dt) <= 0) {
    D._rt = 0.1; const a = D._a || (D._a = new THREE.Vector3()), b = D._b || (D._b = new THREE.Vector3());
    a.set(P.x, P.y + 1, P.z).project(cam); b.set(P.x + dx * 10, P.y + 1, P.z + dz * 10).project(cam);
    let ang = Math.atan2((b.y - a.y) * 0.5, (b.x - a.x) * (cam.aspect || 1.8) * 0.5);
    if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;   // 横長の筋は向きの裏表が同じ
    const lean = Math.max(-0.5, Math.min(0.5, ang));
    for (const m of D.mats) m.rotation = lean;
  }
  for (const u of D.list) {
    u.ox += dx * sp; u.oz += dz * sp;
    if (u.ox > 45) u.ox -= 90; if (u.ox < -45) u.ox += 90; if (u.oz > 45) u.oz -= 90; if (u.oz < -45) u.oz += 90;
    const wob = Math.sin(t * 0.9 + u.ph) * 0.6;
    for (let j = 0; j < 4; j++) {
      const k = j * u.s * 1.9, x = P.x + u.ox + dx * k - dz * wob * j, z = P.z + u.oz + dz * k + dx * wob * j;
      u.puffs[j].position.set(x, (H ? H.call(rt.world, x, z) : 0) + 0.5 + j * 0.55 * u.s * 0.45, z);
    }
  }
}
function scene(rt) {
  try { dustSetup(rt); } catch (e) { /* 砂塵が無くても戦は続ける */ }
}
const E05OLD = typeof location !== 'undefined' && /[?&]e05old=1\b/.test(location.search);
// 12/08 K823 クラウド長K828（描かずの通し：本隊の段で本人が前へ出ると、後ろの備が勢いの低いまま十歩後ろで「待て」のまま留まり、
//   本人一人が本隊の先手に囲まれて十二秒で倒れ、二百秒で負けていた）：風が東へ変わって押し出す段（本隊）と、取って返す蘆名を受ける段の間は、味方の勢いを六割五分より下げない
//   （『伊達治家記録』の「風が変わり伊達勢が一斉に押し出した」）。味方は本人に付いて斬りかかる。?e05old=1 で前
// 12/08 K823 クラウド長K828（長の頼み・act bot：川・橋のたもとの段で、本人が東の台地（x 0〜40）に残った布陣の表の蘆名の備を追って持ち場から六十〜九十m 離れ、
//   K780 の「本人がしていない」で負けた）：本隊が崩れた後（段5〜）は、本人から七十五m より遠く、今の段の行き先からも五十m より遠い蘆名の組（布陣の表の備・前の段の取り残し）を崩れた扱いにして退かせる
//   （『会津四家合考』：本隊が崩れて蘆名勢は総崩れ・川で多く討たれた）。段の敵（取って返す旗本・川の旗本・橋の殿）は表の行でないので残る。?e05old=1 で前
function e05Rout(rt) {
  const F = rt.flags, P = rt.player?.u?.pos;
  if (E05OLD || !P || (rt.flags.step || 0) < 5 || (F._e05RoutT || 0) > rt.t) return;
  F._e05RoutT = rt.t + 2;
  for (const g of rt.army.groups) {
    if (g.team === rt.player.u.team || g.routed || !g.count || g.isStruct) continue;
    const c = g.center?.(); if (!c || Math.hypot(c.x - P.x, c.z - P.z) < 75) continue;
    // 今の段の敵（段の行き先の五十m 内）は残す。前の段の取り残し（向かい風の野の弓など）と表の備は退かせる
    const at = F.dp?.cur?.at; if (at && Math.hypot(c.x - at.x, c.z - at.z) < 50) continue;
    g.routed = true; g.order = 'flee'; g.focus = null; g.assault = null;
  }
}
// 12/19 kaito2 毎時二（K835・天王寺の関所 点27〜44：本人の百m 内の敵 30・斬り合い 4。描かずの探りで、布陣の表の伊達の外の手（四十四人の四組）は本人の回りへ寄るのに、
//   蘆名の北と南の手は野を広げた後の百二十〜百五十m 先で「待て」のまま立ち、味方二百に敵三十だった）：布陣図（docs/fujin/e05_suriagehara.md）の
//   「台地の北と南の野で、伊達の外の手が蘆名の手と戦の初めから打ち合う」どおり、本隊が崩れるまで（始めの二秒の後〜段4・駆け足）、待つだけの蘆名の表の備を二組まで
//   今の任務の場の二十八m 手前へ駆けて寄せ、着いたら斬りかからせる（本人の百m 内の敵が味方の六分を越える間は新しく寄せず、敵が味方より多くなれば歩く組を止める）。兵は足さない・強さも同じ。?k1219sg=0 で前
const K1219SG = !(typeof location !== 'undefined' && /[?&]k1219sg=0\b/.test(location.search));
function e05Wings(rt, dt) {
  const F = rt.flags, P = rt.player?.u?.pos, st = F.step || 0;
  if (!K1219SG || E05OLD || !P || !rt.army || (rt.t || 0) < 2 || st > 4 || rt.over) return;
  if ((F._e05WT = (F._e05WT || 0) - dt) > 0) return;
  F._e05WT = 3;
  const my = rt.player.u.team ?? 0;
  // 本人の百m 内の味方と敵の数（敵が味方の六分を越える間は、新しい組を寄せない＝本人が先へ出た時に敵だけが満ちない）
  let a1 = 0, e1 = 0;
  for (const u of rt.army.units) { if (!u.alive || u.isPlayer || u.isStruct || !u.pos) continue; const ux = u.pos.x - P.x, uz = u.pos.z - P.z; if (ux * ux + uz * uz > 10000) continue; if (u.team === my) a1++; else e1++; }
  // 段が西へ進んだ後（弓の段の後〜本隊）は、今の任務の場より四十五m より東（後ろ）に残った蘆名の組を崩して退かせる（風が変わり蘆名が崩れ始める）
  //   （切のままの act bot・描かずの探り：台地の縁の持ち場 (16,19) の段で、後ろ (98〜120,-18) に残った蘆名の手に釣られて四十秒戻り、守り 21秒で「持ち場の務めを果たせず」。
  //    if06・if07・if09・if15 と同じ手。数・強さは変えない）
  const at0 = F.dp?.cur?.at;
  if (st >= 2 && at0) {
    const east = at0.x + 45;
    for (const g of rt.army.groups) {
      if (!g || g.team === my || g.routed || g.isStruct || !(g.count > 0)) continue;
      const c = g.center?.(); if (!c || c.x < east || Math.hypot(c.x - at0.x, c.z - at0.z) < 50) continue;
      g.noRout = false; g.morale = 0; g._e05Out = true;   // 号令は上書きせず、気を挫いて崩れさせる（b_depth.js routAll と同じ。崩れた組が斬り合い続けない）
    }
  }
  const sent = (F._e05W || []).filter((g) => g && !g.routed && !g._e05Out && (g.count || 0) >= 6);
  if (sent.length < 1 && e1 < a1 * 0.45) {
    const cand = [];
    for (const g of rt.army.groups) {
      if (!g || g.team === my || g.routed || g.isStruct || !g._fjR || g._fjR.far || (g.count || 0) < 8 || g.order !== 'hold' || g._e05Out || sent.includes(g)) continue;
      const c = g.center?.(); if (!c) continue;
      const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < 55 || d > 230) continue;
      if (st >= 2 && c.x > P.x + 20) continue;   // 進んだ後は、後ろ（東）の組を呼ばない
      cand.push([d, g]);
    }
    cand.sort((x, y) => x[0] - y[0]);
    if (cand.length) sent.push(cand[0][1]);   // 三秒に一組ずつ
  }
  F._e05W = sent;
  // 寄せる先＝今の任務の場（持ち場・行き先。本人から八十m より遠ければ本人）の二十八m 手前。任務の場の外へ本人を誘い出さない
  //   （K780「持ち場の四十四m 内で戦う」。遠い外の手の所で打ち合わせると、act bot が持ち場を離れて「持ち場の務めを果たせず」で負けた）
  const hands = rt.army.groups.filter((g) => g && g.team === my && g._fjR && !g.routed && (g.count || 0) >= 6 && g.center?.());
  const T = at0 && Math.hypot(at0.x - P.x, at0.z - P.z) < 80 ? at0 : P, gap = 28;
  for (const g of sent) {
    const c = g.center?.(); if (!c) continue;
    // 敵が味方より多くなったら、まだ歩いている遠い組はその場で止める（斬り合っている組はそのまま）
    if (e1 > a1 * 1.1 && g.order === 'move' && Math.hypot(c.x - P.x, c.z - P.z) > 60) { g.order = 'hold'; g.dest = null; g.anchor = { x: c.x, z: c.z }; g._fjMoving = false; continue; }
    if (e1 > a1 * 1.1 && g.order === 'hold') continue;
    // 寄せた組の三十五m 内に居る伊達の外の手は、待たずに槍を合わせる（待ての備は十五m まで動かない）
    for (const h of hands) { if (h.order !== 'hold') continue; const hc = h.center(); if (Math.hypot(hc.x - c.x, hc.z - c.z) < 35) { h.order = 'attack'; h.seekRange = Math.max(h.seekRange || 0, 30); } }
    const dx = c.x - T.x, dz = c.z - T.z, d = Math.hypot(dx, dz);
    if (d < gap + 8) { if (g.order !== 'attack') { g.order = 'attack'; g.dest = null; g._fjMoving = false; g.seekRange = 30; g.aggro = 24; } continue; }
    const to = { x: T.x + dx / d * gap, z: T.z + dz / d * gap };
    g.order = 'move'; g.dest = to; g.anchor = { ...to }; g._fjMoving = true; g.focus = null; g.speed = Math.max(g.speed || 0, 4.4);
    g.onArrive = (q) => { q.order = 'attack'; q.dest = null; q._fjMoving = false; q.seekRange = 30; q.aggro = 24; };
  }
}
// 12/24 クラウドし（K718 摺上原 要件書 7 の③と⑦「伊達側の射撃が乱れる」「風が変わると鉄砲隊が前進」）：伊達の鉄砲衆は風の前も後も本人の後ろに付いて歩くだけで、
//   風の変わりで鉄砲の動きが何も変わらなかった→向かい風のうちは煙が顔へ返って弾が散る（散り二・六倍）、風が東へ変わったら本人の前（敵の側）十四m へ駆け出し、
//   横一列で蘆名へ筒を向けて撃つ（散りは八割＝煙は蘆名の顔へ流れる）。蘆名の本隊が崩れるまで（段6まで）。?e05teppo=0 で前
const E05TP = !(typeof location !== 'undefined' && /[?&]e05teppo=0\b/.test(location.search));
function e05Teppo(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!E05TP || E05OLD || !P || F.ending) return;
  const g = F._e05G || (F._e05G = (F.allies || []).find((q) => q && q.name === '鉄砲衆'));
  if (!g || !g.count || g.routed) return;
  if (!F.windT) { g.gunSpread = 2.6; return; }
  g.gunSpread = 0.8;
  if ((F.step || 0) > 6) return;
  const at = F.dp?.cur?.at || HONTAI;
  let dx = at.x - P.pos.x, dz = at.z - P.pos.z, d = Math.hypot(dx, dz);
  if (d < 4) { dx = -1; dz = 0; d = 1; }
  const k = Math.min(14, Math.max(6, d - 6)), to = { x: P.pos.x + dx / d * k, z: P.pos.z + dz / d * k };
  // 持ち場の五m より遠ければ駆けて寄り（move）、着いたら待ての構えで撃つ（馬印の勢いの付いてくる場所は毎コマ上書きする）
  const c = g.center?.(), far = !c || Math.hypot(c.x - to.x, c.z - to.z) > 5;
  g.anchor = to; g.facing = Math.atan2(dx, dz); g.calm = false; g.aggro = Math.max(g.aggro || 0, 60);
  if (far) { g.order = 'move'; g.dest = { ...to }; g._fjMoving = true; g.speed = Math.max(g.speed || 0, 4.6); }
  else { g.order = 'hold'; g.dest = null; g._fjMoving = false; }
}
const umaTick = (rt, dt) => { if (!E05OLD && rt.flags.step >= 4 && rt.flags.step <= 6) rt.flags.mo = Math.max(rt.flags.mo || 0, 0.66); umaT(rt, dt, { wIn: W_IN, wOut: W_OUT, windStep: E05OLD ? 1 : 2 }); dustTick(rt, dt); e05Rout(rt); e05Wings(rt, dt); e05Teppo(rt); };   // 摺上原：向かい風→東風・砂塵は風に乗る

// 12/08 K823 クラウド長K828（15分設計 docs/requirements/摺上原の戦い_15分設計.md・act bot：摺上川の段の後に、東へ百七十m 戻った「向かい風の野の弓」の段が来て、
//   上限七十秒で行き着けず負けていた）：段の並びを東（伊達の陣）から西（黒川）へ一本の道に直す。中身は同じで並びだけ。
//   向かい風の受け→向かい風の野の弓→（風が変わる）台地の縁へ押し出す→台地の縁で回り込みを受ける→本隊→（立て直し）→摺上川の岸→取って返す旗本→摺上川の旗本→橋の袂の殿→黒川へ。
//   「橋のたもとで追われて戻る殿を受ける」段は15分設計の十任務に無く、川より東へ五十m 戻る所で act bot が三本とも持ち場を離れて落としたので外す（十任務）
const e05Order = (L) => (E05OLD ? L : [0, 1, 7, 2, 8, 3, 4, 9, 5, 6, 11, 12].map((i) => L[i]));
export const e05_suriagehara = lightBattle(wideCfg(W, {
  id: 'e05_suriagehara',
  date: '天正十七年（1589）六月五日　夏・西風　陸奥国 摺上原',
  intro: '伊達政宗は猪苗代城を得て、磐梯山の南の摺上原に出た。向こうには蘆名義広の軍。西からの風が強い。',
  history: '天正十七年（1589）六月、伊達政宗は猪苗代盛国を味方に付けて猪苗代城に入り、磐梯山の南の摺上原で蘆名義広と戦った。はじめは西からの強い風に砂塵を浴びて押されたが、風が東へ変わると伊達が押し返し、蘆名勢は崩れて日橋川で多くが溺れたと伝わる。義広は常陸の佐竹のもとへ落ち、政宗は会津の黒川城に入って、南奥羽の大半を手にした。政宗は二十三歳だった。',
  sides: { a: { name: '伊達政宗の軍', mon: 'date', faction: 'date' }, b: { name: '蘆名義広の軍', mon: 'ashina', faction: 'ashina' } },
  force: { a: 20000, b: 16000 },
  allyLook: DATE, foeLook: ASHINA,
  playerTaken: 0.55,
  thick: true,
  allyDmg: 0.28,
  // 12/08 K823：bot が命五割で手当てに下がると、本人の十m 後ろ（東）へ付く味方の備を追って東へ下がり続け、持ち場から六十〜百三十m 離れて段を落とした→二割五分で下がる（?e05old=1 で前）
  botTreatAt: E05OLD ? 0.5 : 0.25,
  friendsSend: 0,   // 段の始めに味方を送らない。味方は馬印（本人）に付いてくる（umaTick）
  minutes: 7,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: -Math.PI / 2 },
  world: {
    seed: 1589, time: 'day', fogFar: 440, sky: { wind: W_IN, windStrength: 0.6, mountainProfile: bandaiProfile },
    carve: [{ pts: WP(LAKE), w: 46 }], sea: [{ pts: WP(LAKE), w: 52, depth: 3, still: true, levelAt: () => -0.5 }],
    river: WP(RIVER), riverW: 16, riverDepth: 0.7,
    hills: [[60, -190, 90, 46], [20, 0, 70, 6], [200, 150, 70, 18], [-60, 180, 60, 12]].map(([x, z, r, h]) => [x * W, z * W, r * W, h]),   // 北に磐梯山の裾・真ん中に低い台地
    paths: [{ pts: WP([[150, 0], [92, 6], [30, -8], [-36, 10], [-108, 0]]), w: 3 }],
    groves: [{ x: 200, z: 150, r: 30, n: 30 }, { x: 60, z: -150, r: 40, n: 40 }].map((g) => ({ ...g, r: g.r * W })),
    ...(W > 1 ? { groundHalf: Math.round(260 * W), moveLim: Math.round(240 * W) } : {}),
    trees: 360, tufts: 2400,
  },
  allies: [
    { name: '伊達政宗の旗本', at: { x: SPAWN.x + 12, z: SPAWN.z - 10 }, fixed: true, list: [busho('伊達政宗'), uS(6), uA(8)] },
    { name: '片倉景綱の手', at: { x: SPAWN.x - 10, z: SPAWN.z - 12 }, list: [busho('片倉景綱'), uS(2), uA(12)] },
    { name: '伊達成実の手', at: { x: SPAWN.x - 10, z: SPAWN.z + 12 }, list: [busho('伊達成実'), uS(2), uA(12)] },
    { name: '鉄砲衆', at: { x: SPAWN.x + 4, z: SPAWN.z + 20 }, list: [uS(1), uG(8)] },
  ],
  stepLimit: 90,   // 12/03 kaito2 毎時二（K582・1.11）：act bot --mobile 描かず 1067秒＝長すぎ（どの段も上限まで）→上限の無い段は九十秒・九十秒を越える上限を九十秒に（寄せの数は同じ）
  steps: e05Order([
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク大乱関ヶ原5・6（同じ時代の大名の陣）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('西風の摺上原', 'はじめは西からの強い風。砂塵が伊達の顔を打つ')), dur: 12, heal: 0, say: [
      ['伊達政宗', '馬印を離すな。わしの旗は、お前と共にある', 3.4],
      ['片倉景綱', '風が悪うござる。砂が目に入る。今は受けて、時を待たれよ', 3.4]] },
    { kind: 'hold', at: FRONT, label: '向かい風', obj: '向かい風の中、蘆名の先手を受け止める', r: 16, dur: 60, limit: 90,
      title: '摺上原', sub: '西の風が砂を巻き上げる。蘆名が風に乗って寄せる',
      say: [['組頭', '目を伏せよ！　槍を下げるな！', 3], ['鉄砲頭', '風で煙が顔へ返る！　狙いが定まらぬ、撃ちが乱れるぞ！', 3.2]],
      waves: [
        { t: 6, say: ['蘆名の侍', '風はこちらに吹いておる！　押せ！'], foes: [{ name: '蘆名の先手', from: { x: FRONT.x - 40, z: FRONT.z }, list: [uS(3), uA(14)] }] },
        { t: 30, say: ['組頭', '新手じゃ！　ここで退くな！'], foes: [{ name: '蘆名の二の手', from: { x: FRONT.x - 36, z: FRONT.z + 16 }, list: [uS(2), uA(10)] }] }],
      reward: '向かい風の中で蘆名の先手を受け止めた' },
    { kind: 'move', at: HILL, label: '台地の縁', obj: '風が変わった。馬印を台地の縁へ押し出す', r: 12,
      say: [['伊達政宗', '風が変わった。今じゃ、馬印を前へ！', 3.2], ['伊達成実', '殿の旗が出たぞ！　遅れるな！', 3], ['片倉景綱', '風が味方じゃ。鉄砲衆、前へ！　煙が敵の顔へ流れるぞ！', 3.2]] },
    { kind: 'fight', at: HONTAI, limit: 90, obj: '勢いに乗って、蘆名の本隊を崩す', title: '押し出し', sub: '東の風が蘆名の顔を打つ',
      say: [['蘆名の侍', '砂で前が見えぬ！', 3]],
      // 12/08 K823 クラウド長K828（描かずの通し：段に着いた五秒で本隊の二十一人が一度に本人へ寄せ、十秒足らずで倒れて負け＝二百秒で終わっていた）：
      //   本隊を先手（八人）・二十五秒後の後ろの備（十人）・五十秒後の旗本と鉄砲（十人）の三つの波に分ける。?e05old=1 で前
      ...(E05OLD ? { foes: [{ name: '蘆名の本隊', from: { x: HONTAI.x - 6, z: HONTAI.z }, list: [uS(4), uA(20)] },
        { name: '蘆名の鉄砲', from: { x: HONTAI.x - 14, z: HONTAI.z + 16 }, list: [uS(1), uG(6)] }] } : {
        foes: [{ name: '蘆名の本隊の先手', from: { x: HONTAI.x - 12, z: HONTAI.z }, list: [uS(1), uA(7)] }],
        later: [{ t: 25, say: ['組頭', '蘆名の本隊の後ろの備が押して来るぞ！　槍を揃えよ！'], foes: [{ name: '蘆名の本隊', from: { x: HONTAI.x - 26, z: HONTAI.z - 6 }, list: [uS(2), uA(8)] }] },
          { t: 50, say: ['片倉景綱', '鉄砲の煙が蘆名へ流れる。今のうちに旗本を突け', 3.2], foes: [{ name: '蘆名の旗本', from: { x: HONTAI.x - 24, z: HONTAI.z + 14 }, list: [uS(1), uA(5), uG(4)] }] }] }),
      reward: '勢いに乗って蘆名の本隊を崩した' },
    // K652②（11/25 Sanae）：段を足して長くなった分、中ほどに立て直しを一つ（八秒・傷の手当て。act bot が後の段で倒れた）
    { kind: 'rest', dur: 8, say: [['組頭', '息を整えよ。傷を縛れ。次が来るぞ', 3]] },
    // K652②（11/25 Sanae・10分）：崩れかけた蘆名の旗本は取って返し、決死で伊達の先手を押し返した（『会津四家合考』B）
    { kind: 'hold', at: KAESHI, label: '取って返す蘆名', obj: '取って返す蘆名の旗本の決死の手を、馬印の前で受け止める', r: 16, dur: 60, limit: 90,
      title: '蘆名の意地', sub: '崩れかけた蘆名が、最後の力で取って返す',
      say: [['伊達成実', '蘆名の旗本が取って返したぞ！　ここで押し負けるな！', 3.2]],
      waves: [{ t: 6, say: ['蘆名の侍', '会津を渡すな！　取って返せ！'], foes: [{ name: '蘆名の旗本の決死の手', from: { x: KAESHI.x - 36, z: KAESHI.z }, list: [uS(3), uA(15)] }] },
        { t: 30, say: ['組頭', '横の田からも来るぞ！'], foes: [{ name: '蘆名の横の手', from: { x: KAESHI.x - 12, z: KAESHI.z + 36 }, list: [uS(2), uA(11), uG(3)] }] }],
      reward: '取って返す蘆名の旗本を受け止めた' },
    // 12/08 K823：取って返す旗本の残りと斬り合った後に川まで九十m 歩く。上限を九十→百四十秒（?e05old=1 で前）
    { kind: 'fight', at: KAWA, limit: E05OLD ? 90 : 140, obj: '摺上川へ、蘆名の旗本を追い落とす', title: '摺上川', sub: '崩れた蘆名勢が川へ逃げる',
      say: [['片倉景綱', '川まで追え。ここで会津が決まる', 3.2]],
      foes: [{ name: '蘆名義広の旗本', from: { x: KAWA.x - 4, z: KAWA.z }, list: [busho('蘆名義広', { mustLive: false, invuln: false }), uS(4), uA(14)] }],
      reward: '摺上川へ蘆名の旗本を追い落とした' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: HILL.x + 40, z: HILL.z + 10 }, obj: '向かい風の野で、矢を射る蘆名の弓を討つ', max: 100, limit: 70,
      say: [['伊達政宗', '風が敵に吹く。押せ', 3.2]],
      foes: [{ name: '蘆名の弓', from: { x: HILL.x + 52, z: HILL.z - 2 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '向かい風の野の弓を討った' },
    { kind: 'hold', at: { x: HILL.x - 20, z: HILL.z + 20 }, label: '台地の縁で、', obj: '台地の縁で、回り込む蘆名の足軽を受け止める', r: 16, dur: 45,
      // 12/19 kaito2 毎時二（K835）：「守った」の物差し（b_depth.js depthDid）は守りの長さ（共通の部品で九十五秒に伸びる）の四割五分＝四十三秒。この段は七十五秒で切れ、
      //   台地の縁から持ち場へ歩く分を引くと持ち場で戦い続けても守り 42秒で一秒足りず負けていた（描かずの探り・切のままも同じ）→ 切りを百十秒に。?k1219sg=0 で前
      limit: K1219SG ? 110 : 75,
      say: [['見張り', '蘆名が回り込む！', 3.2]],
      waves: [
        // 12/19 kaito2 毎時二（K835・切のままでも act bot が三本とも負け）：一の波が持ち場と台地の縁の間（持ち場の二十七m 東）に出て、台地の縁から来る味方とそこで斬り合い、
        //   本人は持ち場の輪の四十m 外で戦って「持ち場の務めを果たせず」だった→一の波は持ち場の西（回り込む側）から出し、持ち場で受ける。?k1219sg=0 で前
        { t: 3, foes: [{ name: '回り込む蘆名の足軽', from: K1219SG ? { x: HILL.x - 46, z: HILL.z + 26 } : { x: HILL.x - 8, z: HILL.z + 8 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '回り込む蘆名の足軽', from: { x: HILL.x - 34, z: HILL.z + 34 }, list: [uS(2), uA(7)] }] }],
      reward: '台地の縁を守った' },
    // 12/19 kaito2 毎時二：act bot（携帯）がこの段の七十秒で「持ち場の務めを果たせず」（討0）→ 切りを百秒に。?k1219sg=0 で前
    { kind: 'fight', at: { x: HILL.x - 70, z: HILL.z + 10 }, obj: '摺上川の岸で、渡って逃げる蘆名の兵を討つ', max: K1219SG ? 130 : 100, limit: K1219SG ? 100 : 70,
      say: [['組頭', '川へ追い落とせ', 3.2]],
      foes: [{ name: '逃げる蘆名の兵', from: { x: HILL.x - 58, z: HILL.z - 2 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '摺上川の岸を押さえた' },
    { kind: 'hold', at: { x: HILL.x - 90, z: HILL.z - 10 }, label: '橋のたもとで', obj: '橋のたもとで、追われて戻る蘆名の殿を受け止める', r: 16, dur: 45, limit: 75,
      say: [['見張り', '殿が返して来る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '蘆名の殿', from: { x: HILL.x - 78, z: HILL.z - 22 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '蘆名の殿', from: { x: HILL.x - 104, z: HILL.z + 4 }, list: [uS(2), uA(7)] }] }],
      reward: '橋のたもとを守った' },
    // K652②：日橋川の橋は落とされ、退く蘆名勢の多くが川で討たれ、溺れた（『会津四家合考』B）。橋の袂に残った殿を払う
    { kind: 'fight', at: HASHI, limit: 90, obj: '落とされた橋の袂で、退けずに残った蘆名の殿を払う', title: '日橋川の橋', sub: '橋が落ち、蘆名は退く道を失った',
      say: [['片倉景綱', '橋が落ちておる。蘆名の殿は背水じゃ、侮るな', 3.2]],
      foes: [{ name: '橋の袂の蘆名の殿', from: { x: HASHI.x + 8, z: HASHI.z + 6 }, list: [uS(3), uA(13)] }],
      reward: '橋の袂の蘆名の殿を払った' },
    // K718（11/26）流れ⑩：蘆名本隊を崩した後、黒川（会津）の方へ道を進む
    { kind: 'move', at: { x: E05OLD ? -196 : -180, z: 0 }, label: '黒川への道',   // 12/08 K823：x −176 より西へは歩けず（act bot が −176 で行き来）、−196 の十六m 内に入れなかった→−180
      obj: '川を越えて、黒川（会津）への街道を進む', r: 16, max: E05OLD ? 50 : 90,   // 12/08 K823：橋の袂から川を越えて七十m あまり。五十秒で着けず負けた（act bot 841秒）→九十秒
        // 12/03 kaito2 毎時二：90→50（最後の歩きが九十秒の上限まで〔失〕・小手森と同じ）
      say: [['伊達政宗', '黒川へ向かう。蘆名の城は目の前じゃ', 3.2]] },
  ]),
  setup: scene,
  update: umaTick,
  win: {
    banner: '会津へ', sub: '蘆名勢は川で崩れた。政宗は黒川城へ入る', award: '摺上原で馬印を押し出した',
    say: [['伊達成実', '蘆名義広、川を越えて落ちていきます！', 3.2], /* 12/25 K494：金上盛備の討死・蘆名の終わり */ ['片倉景綱', '蘆名の柱、金上盛備も討死。四百年続いた会津の蘆名は、今日で終わりにござる', 4.2],
      ['伊達政宗', 'よう旗を離さなんだ。会津はわしのものじゃ', 3.4]],
  },
}));
// 少し引いて、本人の右後ろの馬印（竿三・三m＋黒鳥毛の笠）が画面に入るように（def.camPull：戦ごとの引き）
e05_suriagehara.camPull = 1.6;
export default e05_suriagehara;
deepDef('e05_suriagehara', e05_suriagehara);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_date.js（布陣の表）
