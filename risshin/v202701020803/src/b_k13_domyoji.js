// ======================================================================
// 徳川編 13　道明寺の戦い（慶長二十年＝元和元年 1615・五月六日・夏）　大坂夏の陣の野戦
// 筋書きの正：docs/chapter3_tokugawa.md の「13. 道明寺」。史実の手本：docs/battle_refs/k13_domyoji.md
// 大和口の徳川方（三万四千ほど。先鋒の大将 水野勝成・本多忠政・伊達政宗と先手の片倉重綱）が国分の隘路を抜けて河内へ出る。
// 豊臣方の後藤又兵衛（約二千八百）は、後続を待たず石川を渡って小松山へ先に出た。薄田兼相・真田信繁・毛利勝永は霧で遅れ、
// 又兵衛は十倍を越える敵に孤立して討死（必ず）。誉田から出た薄田兼相も道明寺で討死。
// 昼に着いた信繁・勝永（一万二千ほど）は誉田で伊達勢と鉄砲を撃ち合って押し戻し、夕方、信繁が殿をして大坂へ退いた。徳川方は疲れて追わなかった。
// 主人公は東軍の水野勝成の先手に付く。大和口の総大将 松平忠輝は後ろの陣、伊達政宗は伊達勢の後ろ（前で討てる所に総大将を置かない。kaito 11/3 AR3・AT3）。
// 見せかけの軍勢（軽い作りの大軍・奥の乱戦・段の敵の後ろの控え）は置かない。見える兵は全部本物（kaito 11/3 AA・AF・AQ6）。
// 段：①小松山の斜面の鉄砲組を破る ②頂の後藤又兵衛を討つ ③道明寺の野で薄田兼相の手を討つ ④誉田で真田・毛利の寄せを伊達勢と受け止める ⑤真田のしんがりの逆襲を退ける
// 目標は本人が果たすまで残す。見えない刻限だけで失敗にしない（kaito の物差し・短い版）。
// 向き：東（奈良の側）が +x、西（大坂の側）が -x、北が -z。小松山は中ほど、石川は山の西を北へ流れて大和川（北）に入る。
//   道明寺の野は石川の西、誉田（誉田八幡・誉田陵）はその南西（史実の地図どおり。docs/battle_refs/k13_domyoji.md の「布陣図の目標」）。
// 流れ（史実の刻）：寅の刻（午前四時）松倉重政・奥田忠次の先手が小松山の後藤勢に崩され奥田が討死→水野勝成・堀直寄らが助け、十倍で山を囲む
//   →昼前に又兵衛討死→薄田兼相・山川賢信・明石全登が着いて道明寺で破れる→真田・毛利が誉田に着き伊達勢と撃ち合う→未の刻（十四時半）八尾・若江の敗報→申の刻（十六時）退く
// 地形：手書きの小山と野（国土地理院の標高はまだ混ぜない）。大きさは常識の低い丘（AT8）。
// ======================================================================
import * as THREE from 'three';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { wideOf } from './field_wide.js';
const WD = wideOf('k13_domyoji');   // K834 共通の倍（field_wide.js）
import { nobori, jinmaku, kagaribi, hut, dou, bridgeWoodMaterial, solidCircle } from './props.js';
import { revealName } from './battle_intel.js';
import { RANKS } from './state.js';
import { STAGES } from './stages.js';
import { sfx } from './audio.js';
import { allyGroup, nm, prewarmSteps } from './bhelp.js';
import { distToPolyline } from './world.js';
import * as DP from './b_depth.js';
import { GENERALS } from './units_data.js';
import { KACCHU } from './kacchu_data.js';

// 慶長二十年の名乗りは片倉重綱（「重長」へ改めたのは将軍家綱の諱を避けた晩年）。顔と具足は重長の物を使う
if (GENERALS['片倉重長'] && !GENERALS['片倉重綱']) GENERALS['片倉重綱'] = GENERALS['片倉重長'];
if (KACCHU['片倉重長'] && !KACCHU['片倉重綱']) KACCHU['片倉重綱'] = KACCHU['片倉重長'];
import { depthStart, depthTick, depthBot, depthJump } from './b_depth.js';
import { timeslipField } from './timeslip_field.js';
import { buildHorse, horseStyleFor } from './units.js';
import { goalsTick } from './hud_goals.js';
import { fujinRealN } from './fujin_layout.js';
import { isTouch } from './touch.js';
import { takatoMemCap } from './takato/memcap.js';
import * as jin13 from './k13/jindate.js';
import { DEPTH13 } from './k13/depth.js';   // 陣立ての表（army_depth.js）   // 陣立ての厚み・「真田隊、来ます！」・誉田の鉄砲戦・騎馬・徳川の損害（11/8）
import { isEn, addEn } from './i18n.js';
// K516 英語の時だけ訳の表を読む（日本語の時は読まない・重さ0）
if (isEn()) { try { addEn((await import('./i18n_k13_domyoji.js')).default); } catch (e) {} }

// ---- 場所（ゲームの座標） ----
const START = { x: 96 * WD, z: 4 * WD };           // 国分を抜けた水野勢の寄せ口（小松山の麓の近く。長く歩かせない。AT10）
const SLOPE = { x: 40 * WD, z: 2 * WD };           // 小松山の東の斜面（後藤勢の鉄砲組）
const TOP = { x: 4 * WD, z: 0 };              // 小松山の頂（後藤又兵衛）
const ISHI_X = -52 * WD;                      // 石川（小松山の西の裾を北へ流れる浅い川）
const NOGAWA = { x: -80 * WD, z: -6 * WD };        // 道明寺の野（薄田兼相）。道明寺は石川の西・大和川との合流の南
const HONDA = { x: -116 * WD, z: 26 * WD };        // 誉田（誉田八幡・誉田陵。道明寺の南西。真田・毛利が着く所）
// 12/12 06:30 UTC クラウド k13_domyoji の持ち主：③の間に石川の東へ取り残された待つ備の新手を道明寺の野の二線へ（?k1212k13r=0 で前）
const K1225BS = !/[?&]k1225k13bs=0/.test(globalThis.location?.search || '');   // ①②の遊ぶ頭が斜面の上手の敵へ登る（botSteer）
// 12/25 23:10 UTC クラウド k13_domyoji の持ち主（act bot --mobile 描かず POSLOG_X 2301：①の三組 5・6・6人は七十五秒に生き 1・5・4（残り六＞締めの三・六）なのに、
//   備えと槍組が士気三十（動揺）から組ごと崩れて逃げ、共通の「組が全部崩れた」で①が七十九秒・本人の討2で締まった＝①の速い締めの根は組の崩れ（K1497 易しすぎない）。
//   ①の間（上限百十秒まで）、本人の①の討が五に届くまでは、後藤の組は崩れず（崩れたら立て直す）、残りが三人以上の間は締めない。
//   12/26 04:20 UTC：傷一割半の手は gate の95%を +14〜19% 重くしたので外し、崩れ止めと締め止めだけにした。数と本人への強さは同じ。?k1225k13r=0 で前
const K1225R = !/[?&]k1225k13r=0/.test(globalThis.location?.search || '');
const K1212R_OFF = /[?&]k1212k13r=0/.test(globalThis.location?.search || '');
const YAMATO_Z = -118 * WD;                   // 大和川（北の端を西へ流れる。石川はここに入る）
// 小松山（玉手山の丘陵の北の高み）の麓からの高さ（m）
// 12/30 クラウド v1（K1756-126「小松山の斜面も頂も分からない」）：横だけ 1.6 倍に広げて（K834）高さは 18m のままで、坂が 0.45 から 0.28 へ寝て野に見えた。
//   高さも同じ倍にして元の坂へ戻す（?v1tan=0 で前）
const HILL = 18 * (typeof location !== 'undefined' && /[?&]v1tan=0\b/.test(location.search) ? 1 : WD);
const REAR = { x: 178 * WD, z: -6 * WD };          // 松平忠輝の陣（後ろ）
// 誉田陵（応神天皇陵）：誉田の野の南。北が方形の前、南が円い後ろの前方後円の古墳（史実は長さ四百メートルを越える。ゲームは十分の一）。
//   周りに空堀と外の土手。墳丘は木に覆われる。誉田八幡はその南（後円部の裾）。真田の鉄砲はこの堀と土の高まりに伏せた
const KOFUN = { x: -128 * WD, z: 64 * WD };
const HACHIMAN = { x: -128 * WD, z: 100 * WD };
// 誉田の村の民家（夕方、豊臣方が退きながら火を放つ）
const HOUSES = [[-172, 10, 0.1], [-181, 22, -0.2], [-170, -6, 0.3], [-186, 2, 0]].map(([x, z, r]) => [x + HONDA.x + 116, z + HONDA.z - 26, r]);   // K834 広い戦場：家の大きさは変えず誉田（HONDA）の持ち場へ寄せる
const LIMIT = [120, 0, 0, 88];
const K1223M = !(typeof location !== 'undefined' && /[?&]k1223k13m=0\b/.test(location.search));   // 12/23 行軍の道と①の松倉の刃（下の marchIn・update）
const K1223K = !(typeof location !== 'undefined' && /[?&]k1223k13k=0\b/.test(location.search));   // 12/23 ③の薄田兼相の手が野から流れたら戻す
const K1223KB = !(typeof location !== 'undefined' && /[?&]k1223k13b=0\b/.test(location.search));   // 12/24 ③の兼相の手が野から百二十m 外へ流れたら歩いて戻す
// 12/23 05:30 UTC クラウド k13_domyoji の持ち主：act bot 0505 の三本のうち二本で②の百秒ほど本人の二十五m 内に敵0・印も無し（段2 討0〜1）。
//   ②の敵の組の名『後藤又兵衛の旗本』の「旗本」で、共通の居場所の伏せ（battle_intel の concealed：本陣・旗本・馬廻は敵の本陣を知るまで伏せる）に掛かり、
//   赤い印が②の間ずっと消えていた（任務で名を挙げた又兵衛の組なのに）。組の名を『後藤又兵衛の手』に（?k1223k13n=0 で前）
const MATA_G = /[?&]k1223k13n=0\b/.test(globalThis.location?.search || '') ? '後藤又兵衛の旗本' : '後藤又兵衛の手';
const K1223W = !(typeof location !== 'undefined' && /[?&]k1223k13w=0\b/.test(location.search));   // 12/23 ①で本人が斜面の四十m 外の間は敵を守り槍組を待たせる
const k13Far = (rt, r) => { const P = rt.player?.u; return !!(P?.alive && Math.hypot(P.pos.x - SLOPE.x, P.pos.z - SLOPE.z) > r); };
// 12/26 11:45 UTC クラウド k13_domyoji の持ち主（K1497 易しすぎない・act bot --mobile 1125＝討34・命は八割六分より下がらず（POSLOG の五秒ごと）・『ちょっと簡単』）：
//   命が七割より上の間、倍の無い敵の組の刃を本人へ0.6倍にそろえていたのを0.75倍に（命半分の下の0.4倍・三割五分の床・弾・数と味方への強さは同じ・?k1226k13p=0 で前）
const K13PM = /[?&]k1226k13p=0\b/.test(globalThis.location?.search || '') ? 0.6 : 0.75;
const K13Q = !/[?&]k1226k13q=0\b/.test(globalThis.location?.search || '');   // 12/26 段の敵（dmg 0.6）も命七割より上は本人へ0.7倍（上の huntPlayer）
const K13MF = !/[?&]k1226k13mf=0\b/.test(globalThis.location?.search || '');   // 12/26 ②は又兵衛の手を先に本人へ（下の huntPlayer）
const K1223G = !(typeof location !== 'undefined' && /[?&]k1223k13g=0\b/.test(location.search));   // 12/23 ①②の段の敵は本人でない者の傷を三割に（下の update）
const FOES = ['後藤又兵衛', '薄田兼相', '明石全登', '山川賢信', '毛利勝永', '真田信繁'];
// 目標の言葉（右上の並び・段の目標・負けの札で同じ字。途中で言い替えない。kaito 十1）
// 11/18 クラウド kaito2（K365・cloud-07 の照らし直し）：874×402 の右上の札は二行で、長い文は「…寄せ…」と切れていた。十六字までに
//   後ろに討った数（ 7/25）が付くので、文は十二字まで
const GOALS = ['斜面の後藤の鉄砲組を破れ', '頂の後藤又兵衛を討て', '石川を渡り薄田兼相を討て',
  '誉田で真田・毛利を止めよ', '真田の殿を押し返せ'];
// 誉田では各隊の幅を空ける。共通の寄せ直しや守備の集合先を一点にすると、六隊が本人の前で重なる。
// 後列も守備の判定（三十二歩）の内へ置く。外へ広げると、伊達勢を失った後の交代が成立しない。
const HONDA_LINE = [['mizuno', 10, -20], ['honda', 10, 20], ['tadaaki', 18, 24],
  ['matsukura', 18, -24], ['date', 6, 8], ['katakura', 6, -8]];
// 左右へ広げた後列は中央の空地（南北四十歩）の外にも出る。
// 持ち場の周囲も枝と三人称のカメラの分だけ空け、古墳の林は残す。
const clearHondaLine = (x, z) => HONDA_LINE.some(([, dx, dz]) =>
  Math.hypot(x - HONDA.x - dx, z - HONDA.z - dz) < 14);
function spreadHondaLine(rt) {
  const F = rt.flags;
  if (F.ending || rt.over || !F.dp?.on || F.k652m || F.dp.i < 5) return;
  for (const [key, dx, dz] of HONDA_LINE) {
    const g = F[key];
    if (!g?.count || g.routed || (g.order !== 'attack' && g.order !== 'hold') ||
        g.focus || g.onArrive || !g.anchor ||
        (key === 'katakura' && rt.t < (F.pushedUntil || 0)) ||
        Math.hypot(g.anchor.x - HONDA.x, g.anchor.z - HONDA.z) > 40) continue;
    // 兵の位置には触らず、通常の移動で各隊の持ち場へ広げる。
    g.anchor.x = HONDA.x + dx; g.anchor.z = HONDA.z + dz;
  }
}
// 誉田陵の墳丘の縁からの距離（内は負）。円い後ろ（南）と方形の前（北）を合わせた形
function kofunDist(x, z) {
  const kx = x - KOFUN.x, kz = z - KOFUN.z;
  return Math.min(Math.hypot(kx, kz - 8) - 13, Math.max(Math.abs(kx) - 11, Math.abs(kz + 6) - 10));
}

const ROUTE = [[236 * WD, 6 * WD], [START.x, START.z], [SLOPE.x, SLOPE.z], [TOP.x, TOP.z], [-30 * WD, 0], [ISHI_X, -2], [NOGAWA.x, NOGAWA.z], [-98 * WD, 10 * WD], [HONDA.x, HONDA.z], [-230 * WD, 40 * WD]];

const TOYO = { armor: 0x2e2a26, flag: 'toyotomi' };
const SANADA = { armor: 0x8e1f16, lace: 0xb8342a, flag: 'sanada' };
const TOKU = { flag: 'tokugawa' };
const DATE = { armor: 0x24221f, lace: 0x3a3a3a, flag: 'date' };
const MIZU = { flag: 'mizuno' };
const HONDA_K = { flag: 'honda' };
const dress = (list, lk) => list.map((s) => ({ ...s, o: { ...lk, ...(s.o || {}) } }));
const uS = (n) => ({ type: 'samurai', n }), uA = (n) => ({ type: 'ashigaru', n }), uG = (n) => ({ type: 'gun', n }), uB = (n) => ({ type: 'bow', n });
const sstep = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };

// ---- 地形：国分の隘路（南北の山）・小松山・石川・西の野 ----
const height = (x, z) => height0(x / WD, z / WD) + kofunH(x, z);   // K834 広い戦場：地形の土台は前の座標で測って引き伸ばし、古墳は広げた持ち場のまま
function height0(x, z) {
  let h = 2 + 0.012 * Math.max(0, x - 100);
  // 国分の隘路：東の入口の南北が山で、まん中が谷
  const pass = sstep((x - 90) / 30) * (1 - sstep((x - 250) / 40));
  h += 22 * pass * sstep((Math.abs(z) - 26) / 34);
  // 小松山：南北に長い丘（玉手山の丘陵の北の高み。BH4）。頂は狭い平ら、東は国分からの長い登り、西は石川へ急な下り。
  //   斜めは歩いて登れる強さまで（東 0.45・西 0.55 ほど）
  const dx = x - TOP.x / WD;
  const ew = dx > 0 ? 1 - sstep((dx - 10) / 60) : 1 - sstep((-dx - 8) / 48);
  const ns = 1 - sstep((Math.abs(z) - 46) / 54);
  h += HILL * ew * ns + 2.2 * ew * ns * Math.sin(z * 0.06 + 1.1) * Math.max(0, 1 - Math.abs(dx) / 40);
  // 石川の河原はわずかに低く
  h -= 0.9 * Math.exp(-((x - ISHI_X / WD) * (x - ISHI_X / WD)) / 160);
  h += 0.35 * Math.sin(x * 0.05 + 0.4) * Math.cos(z * 0.05) + 0.2 * Math.sin(z * 0.08 - x * 0.03);
  return h;
}
function kofunH(x, z) {
  let h = 0;
  // 誉田陵：墳丘（後ろの円が高く 7m・前の方形 5.5m）・空堀（深さ 1.3m）・外の土手
  const kd = kofunDist(x, z);
  if (kd < 0) { const kz = z - KOFUN.z; h += sstep(-kd / 5) * (5.5 + 1.5 * sstep((kz + 2) / 8)); }
  else if (kd < 6) h -= 1.3 * Math.sin(Math.PI * kd / 6);
  else if (kd < 9) h += 0.7 * Math.sin(Math.PI * (kd - 6) / 3);
  return h;
}

// ---- 旗と陣 ----
function flags(...a) { return drainSteps(flagsK(...a)); }
function* flagsK(rt) {
  const W = rt.world;
  // 水野勝成の旗は隊が背負って進む（空の陣所に旗だけを残さない。BH1）。家康・秀忠はこの場にいない（河内路）
  // 松平忠輝の陣（後ろ）。陣幕の内に忠輝と旗本が本当にいる（BH1）
  rt.scene.add(jinmaku(W, REAR.x, REAR.z, 12, 9, 4, { mon: 'tokugawa' }));
  for (const [x, z] of [[REAR.x - 6, REAR.z - 10], [REAR.x - 6, REAR.z + 10]]) rt.scene.add(nobori(W, x, z, 'tokugawa', 6));
  rt.scene.add(kagaribi(W, REAR.x - 4, REAR.z + 2));
  // 小松山の頂の後藤勢の旗（浪人衆は豊臣の旗の下）。頂の平らに輪に立て、どこが頂か遠くから分かるように
  for (const [x, z] of [[8 * WD, -10 * WD], [-2 * WD, 8 * WD], [14 * WD, 6 * WD], [0, -4 * WD], [10 * WD, -2 * WD], [-4 * WD, -12 * WD]]) rt.scene.add(nobori(W, x, z, 'toyotomi', 6));
  // 誉田八幡（誉田陵の南の裾。薄田兼相が陣を張った境内）：社殿と白木の鳥居、薄田の旗
  yield 1; rt.scene.add(dou(W, HACHIMAN.x, HACHIMAN.z + 4, 7, 5, 0, { h: 2.6 }));
  {
    const wood = bridgeWoodMaterial(), tz = HACHIMAN.z - 3, y = W.heightAt(HACHIMAN.x, tz), T = new THREE.Group();
    for (const sx of [-1, 1]) { yield 1; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 3.8, 10), wood); p.position.set(sx * 1.6, 1.9, 0); T.add(p); solidCircle(HACHIMAN.x + sx * 1.6, tz, 0.24); }
    for (const [w, yy, d, hh] of [[4.7, 3.9, 0.38, 0.28], [4.2, 3.65, 0.3, 0.2], [3.9, 2.9, 0.16, 0.18]]) { yield 1; const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), wood); b.position.y = yy; T.add(b); }
    T.position.set(HACHIMAN.x, y, tz); T.traverse((o) => { o.castShadow = true; }); rt.scene.add(T);
  }
  for (const [x, z] of [[HACHIMAN.x - 7, HACHIMAN.z - 4], [HACHIMAN.x + 7, HACHIMAN.z - 4]]) rt.scene.add(nobori(W, x, z, 'toyotomi', 6));
  // 誉田の村の民家（板の壁・茅葺き。夕方に火を放たれる）
  for (const [x, z, r] of HOUSES) rt.scene.add(hut(W, x, z, 7, 5, r, { groundedHome: true }));
}

// 芦毛（灰白の毛）は描くと真っ白な置物の馬に見える（kaito 十5）。この戦の馬は鹿毛・黒鹿毛にそろえる（半秒ごとに乗った馬を見る）
const GRAY = 0x74716b;
function recoat(rt) {
  for (const u of rt.army.units) {
    if (!u.alive || !u.mounted || !u.horse || u.isPlayer || u._coatHorse === u.horse) continue;
    const st = u.horse.userData && u.horse.userData.style;
    if (!st) continue;
    // 確認済みの印は乗り手ではなく馬に結ぶ。控えの馬へ乗り直した時も色を確かめる。
    u._coatHorse = u.horse;
    if (st.coat !== GRAY && ((st.coat >> 16) & 255) + ((st.coat >> 8) & 255) + (st.coat & 255) < 300) continue;
    rt.army.setMounted(u, false);
    rt.army.setMounted(u, true, buildHorse({ ...st, coat: 0x2e1f16, mane: 0x0e0b09, points: 1 }));
    u._coatHorse = u.horse;
  }
}

// 11/18 クラウド kaito2（道明寺の持ち主）：act bot 470秒 達成・24人を討って本人へ刃が一度も来なかった（受けた傷の記録が空）。
//   味方の大勢が先に組み合い、段の敵は本人の前を素通りする。戦う段（斜面・頂・道明寺の野・誉田）で、本人から二十歩内の
//   隊の的の無い敵の組を一つだけ本人へ向ける（木津川口の huntPlayer と同じ形）。敵の数・強さは変えない。
//   本人の命が六割を切ったら・塀を挟んだら・組が崩れたら放す。
// K661（11/29 stall_kick 係 iMac・六の型）：徳川方の大和口の布陣（水野の先手・本多・松倉と奥田・松平忠明・忠輝の旗本と陣幕の床几）を関数に出す。
//   徳川編の setup はこれを前と同じ所で呼ぶ（元の遊びは変えない）。伊達編 e10 は同じ徳川方＝側の入れ替え無しで、手勢（本人の手）を除いて呼ぶ
function* tokuForces(rt, { mine = true } = {}) {
  const F = rt.flags;
  // ---- 東軍：水野勝成の先手（勝成は自ら前で戦った）・自分の手勢・本多忠政の隊 ----
  // 勝成は先手と共に戦う。共通の大将護衛で狙いを外し、列の後ろに留めない。
  yield 1; F.mizuno = yield* allyGroupK(rt, { faction: 'tokugawa', name: '水野勝成の先手', fixed: true, anchor: { x: START.x - 14, z: START.z - 4 }, facing: -Math.PI / 2, width: 12, aggro: 12, speed: 4.2, noRout: true, formation: 'yari', dmgMult: 0.8 },
    dress([{ type: 'busho', n: 1, o: { name: '水野勝成', invuln: true, horse: true, keep: true } }, uS(8), uA(22), uG(8), uB(2)], MIZU));
  yield 1; if (mine) F.mine = allyGroup(rt, { faction: 'tokugawa', name: '手勢', fixed: true, anchor: { x: START.x - 8, z: START.z + 8 }, facing: -Math.PI / 2, width: 10, aggro: 10, speed: 4.2, noRout: true, formation: 'yari', dmgMult: 0.8 },
    dress([uS(3), uA(12), uG(4), uB(2)], MIZU));
  yield 1; F.honda = allyGroup(rt, { faction: 'tokugawa', name: '本多忠政の隊', fixed: true, anchor: { x: START.x - 6, z: START.z - 16 }, facing: -Math.PI / 2, width: 10, aggro: 10, speed: 4.2, noRout: true, formation: 'yari', dmgMult: 0.8 },
    dress([{ type: 'busho', n: 1, o: { name: '本多忠政', invuln: true, horse: true } }, uS(5), uA(16), uG(6)], HONDA_K));
  // 先に小松山へ取り付いた松倉重政・奥田忠次の先手（寅の刻に後藤勢に崩され、奥田は討死。勝成らが助けに出る）
  yield 1; F.matsukura = allyGroup(rt, { faction: 'tokugawa', name: '松倉重政・奥田忠次の先手', fixed: true, anchor: { x: SLOPE.x + 10, z: SLOPE.z + 14 }, facing: -Math.PI / 2, width: 10, aggro: 12, speed: 4.2, noRout: true, order: 'attack', seekRange: 30, dmgMult: 0.7 },
    dress([{ type: 'busho', n: 1, o: { name: '松倉重政', invuln: true, horse: true } }, { type: 'busho', n: 1, o: { name: '奥田忠次', horse: true } }, uS(3), uA(10), uG(4)], TOKU));
  // 松平忠明の隊（大和口の先鋒の一つ。水野・本多と並んで山へ寄せる）
  yield 1; F.tadaaki = allyGroup(rt, { faction: 'tokugawa', name: '松平忠明の隊', fixed: true, anchor: { x: START.x - 2, z: START.z + 20 }, facing: -Math.PI / 2, width: 10, aggro: 10, speed: 4.2, noRout: true, formation: 'yari', dmgMult: 0.8 },
    dress([{ type: 'busho', n: 1, o: { name: '松平忠明', invuln: true, horse: true } }, uS(4), uA(10), uG(4)], TOKU));
  // 大和口の総大将 松平忠輝は後ろの陣幕の内に留まる（史実で戦に間に合っていない）。陣幕の内と口を旗本が固める（BH1・AV18）
  yield 1; F.tadateru = allyGroup(rt, { faction: 'tokugawa', name: '松平忠輝の旗本', fixed: true, anchor: { x: REAR.x, z: REAR.z }, facing: -Math.PI / 2, width: 10, aggro: 6, seekRange: 12, order: 'hold', noRout: true, fullStrength: true },
    dress([{ type: 'busho', n: 1, o: { name: '松平忠輝', invuln: true, horse: false, hat: 'kabuto_w' } }, uS(14), uA(8), uG(4)], TOKU));
  // 総大将は陣幕の内の床几に腰を下ろす（kaito AV7「本陣の総大将は座っている」）
  yield 1; const tdt = F.tadateru.units.find((v) => v.name === '松平忠輝');
  yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
  if (tdt) tdt._crouch = true;
  yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
  F.tadateru.noFrontline = true;
}
function huntPlayer(rt, F) {
  const P = rt.player.u, D = F.dp;
  // 11/22 07:20 UTC クラウド k13_domyoji の持ち主：act bot（--mobile 描かず）5本中2本が③の209秒で倒れた（石川を渡った所で
  //   薄田の手・豊臣の後詰に囲まれ、命100→0 が四〜十秒。同時に打つのは既定の四人、名乗りの薄田の手は focusMeRange で命が減っても本人を放さない）。
  //   本人の命が半分を切ったら、同時に打ち込むのは三人まで（共通の下限）・薄田の手の「本人だけを狙え」を解く（兼相本人の斬り込みは残す）。七割に戻れば元へ。
  //   K368（kaito 12/23）：「三人まで」は外した（共通の既定の四人）。薄田の手の解きは残す。
  // 11/22 12:20 UTC クラウド k13_domyoji の持ち主：act bot --mobile 3本中1本が段4の335秒で倒れた（布陣の表の「豊臣の後詰 3・5」の足軽が
  //   本人へ一突き33・十七秒で命76→0）。段の敵（keep）は本人への傷を0.6〜0.75倍にしているが、布陣の表の後詰の備は倍が無く素の重さだった。
  //   後詰の備も本人に当たる時だけ0.6倍にそろえる（味方の兵への強さ・数は変えない）。一秒ごとに新しく立った備へ付ける。
  //   12:25 直した後の3本でも1本が327秒で倒れた（後詰 2 の足軽20・倍の無い毛利勝永の手の侍24 に囲まれた）→倍の無い敵の組（段の毛利・薄田・山川明石も）を全部0.6倍へ
  // 11/22 14:20 UTC クラウド k13_domyoji の持ち主：act bot --mobile 3本中1本が③の234秒、薄田兼相の手の鉄砲に十二〜十五歩で一発35を三つ受けて倒れた。
  //   弾（takeBullet）は組の本人への倍（dmgMultPlayer）を見ず、刃だけ0.6倍・弾は素のままだった。この戦だけ、敵の弾にも本人への倍を掛ける（下限0.4・味方への弾は変えない）
  if (rt.player && !F._k13gun) {
    F._k13gun = 1;
    const tb = rt.player.takeBullet.bind(rt.player);
    // 11/28 05:00 UTC クラウド k13_domyoji の持ち主：続きの段（tokugawa_more の竹林の鉄砲組 G8・堤の鉄砲組 G7）は組の倍が0.18で本人への倍が無く、
    //   弾の重さの床（takeBullet の k は0.2より下がらない）で一発が命の一割八分（頭は二割六分）のまま＝関所の bot が520秒で撃ち倒された。
    //   本人への倍の無い組で倍が0.6より低い物は、弾だけ0.6倍にそろえる（刃・味方への弾・数は変えない。命半分の下の0.4倍は今まで通り）
    // 11/28 20:05 UTC クラウド k13_domyoji の持ち主：act bot --mobile 3本に1本、⑤（大坂へ退く）の369〜378秒に「真田の殿」（keep の dmg 0.6＝組の倍がちょうど0.6）の弾が
    //   一発35・10・13 で命60→0。下の一秒ごとの0.6倍は倍が0.6より上の組だけ・ここは0.6より下の組だけで、ちょうど0.6の組の弾は素のままだった＝境目を0.6も含める
    // 12/05 21:30 UTC 同じ持ち主（act bot --mobile 5本に1本が587秒、続きの段の竹林の鉄砲組〔組の倍0.18〕に命七割から一発12・9・18・14で撃ち倒された）：
    //   倍の無い組の弾の0.6倍が、命半分の下でも0.4へ下がらなかった（倍のある組は下の low で0.4に下がる）。命半分の下は0.4にそろえる（刃・味方への弾・数は変えない）
    rt.player.takeBullet = (amount, src) => { const t = tb(amount, src); const g = src?.group; const pu = rt.player.u; const m = g?.team === 1 ? g.dmgMultPlayer ?? ((g.dmgMult ?? 1) <= 0.6 ? (pu && pu.hp < pu.maxHp * 0.5 ? 0.4 : 0.6) : null) : null; return m != null && m < 1 ? t * Math.max(0.4, m) : t; };
  }
  if (rt.t >= (F._ksT || 0)) {
    F._ksT = rt.t + 1;
    for (const g of rt.army.groups) if (g.team === 1 && g.dmgMultPlayer == null && (g.dmgMult ?? 1) > K13PM) g.dmgMultPlayer = K13PM;
    // 12/26 12:50 UTC クラウド k13_domyoji の持ち主（K1497 易しすぎない・act bot --mobile 1234・1239＝討23・43 の二本とも一度も倒れず命は八割八分より下がらず『ちょっと簡単すぎるかも』）：
    //   段の敵（keep の dmg 0.6＝又兵衛の手・薄田の手・毛利の手など）は上の0.75倍の外で、本人へは素の0.6倍のままだった。命が七割より上の間だけ本人へ0.7倍にそろえる
    //   （命半分の下の0.4倍・弾の下限・数と味方への強さは同じ・?k1226k13q=0 で前）
    if (K13Q) for (const g of rt.army.groups) if (g.team === 1 && g.dmgMultPlayer == null && (g.dmgMult ?? 1) >= 0.5 && (g.dmgMult ?? 1) < 0.7 && P?.alive && P.hp >= P.maxHp * 0.7) g.dmgMultPlayer = 0.7;
    // 12/05 19:20 UTC クラウド k13_domyoji の持ち主：直した後の POSLOG_X で、④の間に布陣の表の『豊臣の後詰 3・5』（道明寺の北の備・探す距離 百十歩）が
    //   持ち場を本人へ寄せながら石川の西の道（-60,0）へ出て、本人は誉田へ着けず六十秒そこで斬り合い命100→43。史実の誉田は伊達勢と真田・毛利の撃ち合いで、
    //   道明寺の北の後詰は動かず八尾・若江の敗報で退いた。④の前の息継ぎから⑤の前までは、本人の二十二歩より遠い後詰の備は着いた所に据え置く
    //   （旗の林は残し、兵の数と強さは変えない。⑤の始めには今まで通り大坂へ退く）
    if (D?.on && D.i >= 4 && D.i <= 6 && P?.alive) {
      const c3 = { x: 0, y: 0, z: 0 }, HM = F._k13hold || (F._k13hold = new Map());
      for (const g of rt.army.groups) {
        if (g.team !== 1 || !g.count || g.routed || g._k13toH || g.order === 'retreat' || g.order === 'flee' || !/^豊臣の後詰/.test(g.name || '')) continue;
        g.center(c3);
        //   12/05 21:10 UTC 同じ持ち主（act bot --mobile 5本に1本が328秒で倒れた：③で命二割四分まで受け、④の間に小松山の頂（3,0）へ退く所を
        //   二十二歩内の『豊臣の後詰 2・4』の足軽に囲まれ一突き15が四つ）：命が四割を切って誉田から五十歩より遠くへ退く間は、二十二歩内の後詰も据え置いて追わせない（数と強さは変えない）
        if (Math.hypot(c3.x - P.pos.x, c3.z - P.pos.z) < 22 && !(P.hp < P.maxHp * 0.4 && Math.hypot(P.pos.x - HONDA.x, P.pos.z - HONDA.z) > 50)) continue;
        if (!HM.has(g)) HM.set(g, { x: c3.x, z: c3.z });
        const A = HM.get(g);
        g.calm = false; g.order = 'hold'; g.anchor = { x: A.x, z: A.z }; g.dest = null; g.seekRange = 16;
        if (g.focus === P) { g.focus = null; g.focusMeFirst = false; for (const v of g.units) if (v.target === P) { v.target = null; v.aiT = 0; } }
        if (F._hunter === g) F._hunter = null;
        if (F._hunter2 === g) F._hunter2 = null;
      }
    }
    // 12/12 06:30 UTC クラウド k13_domyoji の持ち主：act bot（描かず --mobile）3本に1本で③が305秒（上限88秒）。POSLOG で、①②の間に小松山の東（x 40 前後）へ
    //   置かれた待つ備の『新手』（十〜三十人）が③の二十秒目に放たれて頂の本人を囲み、本人は百二十秒そこで斬り合って石川の西の薄田へ向かえなかった
    //   （③の待つ備の置き場は石川の西だけ＝reserveOk。①②の残りが東に取り残されていた）。史実でも後藤勢の残りは石川を渡って薄田の手へ退いた。
    //   息継ぎと③の間、石川の東に残る敵の『新手』で本人の十四歩より遠い組は、道明寺の野の二線（薄田の手の後ろ）へ歩かせ、着いたらそこで待つ備に戻す（数と強さは変えない・?k1212k13r=0 で前）
    if (D?.on && (D.i === 2 || D.i === 3) && P?.alive && !K1212R_OFF && rt.t >= (F._k13rT || 0)) {
      F._k13rT = rt.t + 1;
      const c4 = { x: 0, y: 0, z: 0 }, SE = rt.flags._dr?.E;
      let k = 0;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || g.name !== '新手' || !g.count || g.routed || g._k13toH || g.order === 'retreat' || g.order === 'flee') continue;
        g.center(c4);
        if (c4.x < ISHI_X - 4 || Math.hypot(c4.x - P.pos.x, c4.z - P.pos.z) < 14) continue;
        if (SE) { const j = SE.indexOf(g); if (j >= 0) SE.splice(j, 1); }
        const T = { x: NOGAWA.x - 18 * WD, z: NOGAWA.z + ((k++ % 3) - 1) * 14 };
        g._k13toH = T; g.stay = false; g.onArrive = (h) => { h.order = 'hold'; h.anchor = { ...T }; h.dest = null; h.keepMoveOrder = false; h.stay = true; h._rsv = true; h.onArrive = null; };
        (F._k13toH ||= []).push(g);
      }
    }
    // 12/12 22:15 UTC クラウド k13_domyoji の持ち主（★斬り合う相手が少ない 5本に5本）：POSLOG で②の頂は本人の四十m 内に味方 76〜132・敵 24〜49、
    //   敵は味方の槍に先に討たれ（味方の討ち取り約三百・本人 0〜1）、本人は味方の背に塞がれて届かなかった。②③の間、本人の三十五m 内の敵の組は
    //   本人でない者の刃に二倍固く（波・設楽原の defMultNpc と同じ口。本人の太刀・数・本人への刃は同じ・?k1212k13n=0 で前）
    if (D?.on && P?.alive && !/[?&]k1212k13n=0/.test(globalThis.location?.search || '')) {
      const on2 = D.i === 1 || D.i === 3, c5 = { x: 0, y: 0, z: 0 };
      for (const g of rt.army.groups) {
        if (g.team !== 1) continue;
        const near = on2 && g.count && !g.routed && (g.center(c5), Math.hypot(c5.x - P.pos.x, c5.z - P.pos.z) < 35);
        if (near) { if (g._k13dn === undefined) g._k13dn = g.defMultNpc ?? null; g.defMultNpc = Math.max(2, g._k13dn ?? 1); }
        else if (g._k13dn !== undefined) { if (g._k13dn == null) delete g.defMultNpc; else g.defMultNpc = g._k13dn; delete g._k13dn; }
      }
    }
    // 誉田へ退く組（dateToHonda）が途中で attack へ戻ったら歩みを出し直す。誉田の二十歩内に着いたか、⑤（番 7）の後は放す
    if (F._k13toH?.length) {
      const c2 = { x: 0, y: 0, z: 0 };
      F._k13toH = F._k13toH.filter((g) => {
        const T = g._k13toH;
        if (!T || g.routed || !g.count || g.order === 'retreat' || g.order === 'flee' || !D?.on || D.i >= 7) { g._k13toH = null; return false; }
        g.center(c2);
        if (Math.hypot(c2.x - T.x, c2.z - T.z) < 20) { g._k13toH = null; if (g.onArrive) g.onArrive(g); return false; }
        if (g.order !== 'move') { g.calm = false; g.order = 'move'; g.keepMoveOrder = true; g.dest = { ...T }; g.anchor = { ...T }; }
        if (g.focus === P) { g.focus = null; g.focusMeFirst = false; for (const v of g.units) if (v.target === P) { v.target = null; v.aiT = 0; } }
        if (F._hunter === g) F._hunter = null;
        if (F._hunter2 === g) F._hunter2 = null;
        return true;
      });
    }
    // 11/22 14:00 UTC クラウド k13_domyoji の持ち主：13:50 の act bot --mobile 3本中1本が段4の343秒で倒れた（退く所を豊臣の後詰 3 の足軽に囲まれ、
    //   一突き20が九秒に六つ・命100→0）。本人の命が半分を切ったら、上で0.6倍にした組だけ本人へ0.4倍に下げる（七割に戻れば0.6へ。数と味方への強さは変えない）
    const low = P?.alive && P.hp < P.maxHp * 0.5, back = P?.alive && P.hp >= P.maxHp * 0.7;
    //   14:05 直した後も3本中1本が519秒で「遠くの備」（組の倍が初めから0.6以下で上の0.6倍の外）の足軽16に退く所を囲まれ倒れた→命が半分を切ったら敵の組を全部0.4倍まで（元の倍を覚えて七割で戻す）
    //   14:10 0.4倍の後も3本中1本が294秒で後詰 3 の足軽・侍に囲まれ倒れた（同時に打つ数は共通の下限三人で絞れない）→半分を切った時に三割五分も切っていれば0.3倍
    // 12/26 08:15 UTC クラウド k13_domyoji の持ち主（K1497 易しすぎない・act bot 0757＝討31・一度も倒れず『簡単すぎるかも』）：命三割五分の下は
    //   上の takeDamage の半分（kaito 十二3）と重ねて0.3倍＝素の一割五分まで落ちていた。三割五分の下も0.4倍のまま（半分と重ねて二割）にし、退く所の重さを残す（?k1226k13lo=0 で前）
    if (low) { const lm = P.hp < P.maxHp * 0.35 && /[?&]k1226k13lo=0\b/.test(globalThis.location?.search || '') ? 0.3 : 0.4; for (const g of rt.army.groups) if (g.team === 1) { if (g._k13lo === undefined && Math.min(g.dmgMult ?? 1, g.dmgMultPlayer ?? 9) > lm) g._k13lo = g.dmgMultPlayer ?? null; if (g._k13lo !== undefined) g.dmgMultPlayer = Math.min(lm, g._k13lo ?? 9, g.dmgMult ?? 1); } }
    else if (back) { for (const g of rt.army.groups) if (g._k13lo !== undefined) { g.dmgMultPlayer = g._k13lo; delete g._k13lo; } }
    if (rt.def) rt.def.floorGmMin = 0.3;   // 一突きの床（命の半分×組の倍・下限0.5）も0.3倍まで下げてよい（0.6倍の組の床は今まで通り）
    // 11/28 06:55 UTC クラウド k13_domyoji の持ち主：関所の bot が続きの段の635秒（小松山の裾の道）で倍0.18の組の足軽に横から突かれて倒れた。
    //   倍0.18の組でも一突きの床は命の一割五分（半分×0.3）で、命が半分を切っても変わらなかった。続きの段で命が半分を切った間だけ床の下限を0.25（一割二分半）へ
    if (rt.def && F.k652m && low) rt.def.floorGmMin = 0.25;
  }
  // 12/23 04:50 UTC クラウド k13_domyoji の持ち主：act bot 0440 の③が五百四十六秒。薄田兼相の手の組が道明寺の野から二百m 余り西（x −413）へ流れ、
  //   本人が届かなかった（四本に一本）。③の間、組の中が野から九十m より離れ本人からも六十m より遠い時は、持ち場を野へ戻し探す幅を四十m に（?k1223k13k=0 で前）
  // 12/23 05:40 UTC クラウド k13_domyoji の持ち主：上の名の直しの後の act bot 0520・0524（POSLOG_X）で、②の又兵衛の組は頂でなく
  //   共通の『途中の新しい組は自陣の奥の端から歩く』（spawn_hide・12/14）で石川の向こう（x −122）に組まれ、頂へ歩く途中で水野・本多と斬り合い、
  //   本人（頂の西の縁）の三十〜八十m 西に留まった（②の百秒 本人の討ち0）。布陣図（docs/fujin/k13_domyoji.md：後藤は小松山の頂）の通り、
  //   ①が始まった時に又兵衛の組を頂に置いて待たせ（共通の preFoes）、②で起こす（?k1223k13n=0 で前）
  if (MATA_G === '後藤又兵衛の手' && D?.on && D.i === 0 && !F._mataPre && !F.k652m) {
    F._mataPre = true;
    let sp = null; try { sp = D.steps[1]?._o?.foes?.(rt, {})?.[0] || null; } catch (e) { sp = null; }
    if (sp && sp.name === MATA_G && D.ctx) {
      // 組ごと置くと①の間の兵の数の空け（見えない所の待つ組から外す）で又兵衛と二〜三人まで削られた（0527 の三本）。
      //   頂には又兵衛一人を置き、残りは②で同じ所に本物にする（共通の組頭だけ置く形 _preRest）
      const g = DP.preFoes(rt, D.ctx, TOP, { ...sp, list: [{ ...sp.list[0], n: 1 }], scale: 1 });
      if (g) { g.popOk = true; g._preRest = { sp, first: sp.list[0] }; (F._dpPre || (F._dpPre = new Map())).set(sp.name, g); }
    }
  }
  if (K1223K && P?.alive && D?.on && D.i === 3 && rt.t >= (F._kaneBackT || 0)) {
    F._kaneBackT = rt.t + 2;
    const kg = rt.army.groups.find((g) => g.team === 1 && g.name === '薄田兼相の手' && g.count && !g.routed);
    if (kg) {
      const c = kg.center(F._kbC || (F._kbC = { x: 0, y: 0, z: 0 }));
      const dN = Math.hypot(c.x - NOGAWA.x, c.z - NOGAWA.z);
      // 12/24 00:40 UTC クラウド k13_domyoji の持ち主：act bot 1525 で兼相の手が野から二〜三百m 西（x −270〜−410）へ流れ三百秒留まった（持ち場を替えるだけでは
      //   近い敵と斬り合ったまま戻らない）。野から八十m より離れたら斬り合いを解いて野へ歩かせ（0025 の bot で百m 余りに留まり百二十m では掛からなかった）、着けば attack へ戻す（数と強さは同じ・?k1223k13b=0 で前）
      if (K1223KB && dN > 80 && kg.order !== 'move') {
        kg.order = 'move'; kg.dest = { x: NOGAWA.x, z: NOGAWA.z }; kg.march = false; kg.path = null; kg.focus = null; kg.stay = false;
        kg.anchor = { x: NOGAWA.x, z: NOGAWA.z }; kg.seekRange = 40;
        kg.onArrive = (q) => { q.order = 'attack'; q.seekRange = 40; q.onArrive = null; };
        for (const v of kg.units) if (v.alive && v.target && !v.target.isPlayer) { v.target = null; v.aiT = 0; }
      } else if (K1223KB && kg.order === 'move' && dN < 45) {
        kg.order = 'attack'; kg.seekRange = 40; kg.onArrive = null;
      } else if (dN > 90 && kg.order !== 'move' && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 60) {
        kg.anchor = { x: NOGAWA.x, z: NOGAWA.z }; kg.seekRange = 40; kg.order = 'attack'; kg.stay = false;
        for (const v of kg.units) if (v.alive && v.target && !v.target.isPlayer && Math.hypot(v.pos.x - NOGAWA.x, v.pos.z - NOGAWA.z) > 90) { v.target = null; v.aiT = 0; }
      }
    }
  }
  if (P?.alive && D?.on && D.i === 3) {
    const kg = F._kaneG?.count ? F._kaneG : (F._kaneG = rt.army.groups.find((g) => g.team === 1 && g.name === '薄田兼相の手' && g.count) || null);
    if (kg && !kg.routed) {
      if (kg.focus === P && P.hp < P.maxHp * 0.5) {
        kg.focus = null; kg.focusMeFirst = false; kg._k13low = true;
        for (const v of kg.units) if (v.alive && v.target === P && v.name !== '薄田兼相') { v.target = null; v.aiT = 0; }
      } else if (kg._k13low && P.hp >= P.maxHp * 0.7) { kg.focus = P; kg.focusMeFirst = true; kg._k13low = false; }
    }
  }
  // 11/19 02:10 UTC クラウド kaito2（持ち主）：act bot 3回とも兼相は本人の四十歩前後で筋書きの討死（本人0）。POSLOG で、名乗り・手負いの後も
  //   兼相は本人の二十二〜二十九歩先で、近い味方の兵と斬り結び続けた（必死さの「近い敵へ」が本人への的を毎回上書き）。
  //   死に物狂い（lastStand）の兼相は、本人が六十歩内なら半秒ごとに本人だけを的にして馬を寄せる（史実の名乗っての斬り込み。数と強さは変えない）
  if (P?.alive && D?.on && D.i === 3 && rt.t >= (F._kaneT || 0)) {
    F._kaneT = rt.t + 0.5;
    const v = F._kane?.alive ? F._kane : (F._kane = rt.army.units.find((u) => u.name === '薄田兼相' && u.alive) || null);
    // 12/05 15:10 UTC クラウド k13_domyoji の持ち主：③が137〜151秒（上限88秒）。深手（lastStand）の兼相が馬を倒されると、
    //   共通の落馬の床（army_combat.fallFloor・名のある将は命四分の一）で命が55→160へ戻り、本人の一太刀を待って三十秒余り延びた。
    //   死に物狂いになった後の兼相の命は戻さない（一番低かった所に留める。数と強さは変えない）
    if (v?.lastStand) { if (v._kMinHp === undefined || v.hp < v._kMinHp) v._kMinHp = v.hp; else if (v.hp > v._kMinHp + 1) v.hp = v._kMinHp; }
    // 上限後は囲む味方との戦いを妨げない。手負いの本人も追い続けない。
    // 12/25 17:40 UTC クラウド k13_domyoji の持ち主（14:14 の【未】：act bot 1409 で死に物狂いの兼相が、名のある将から退く本人を追って野（x −128）から
    //   三百m 東の x 178 まで流れ、③が四百十秒）：死に物狂いの兼相も野から百十m より外へは追わない。外に出たら本人への的を解き野へ馬を返す（本人が付いて来れば野で斬り合う。
    //   数と強さは同じ・?k1225k13kf=0 で前）
    const kOut = v?.lastStand && !/[?&]k1225k13kf=0\b/.test(globalThis.location?.search || '') && Math.hypot(v.pos.x - NOGAWA.x, v.pos.z - NOGAWA.z) > 110;
    if (kOut && !v.atk && !v.swing && !v.downed) { if (v.target === P) v.target = null; v.watch = null; v.moveTo = { x: NOGAWA.x, z: NOGAWA.z }; v.aiT = Math.max(v.aiT || 0, 1.2); }
    if (!kOut && v?.lastStand && !F.dp.cur?.kaneFoc && P.hp >= P.maxHp * 0.5 && !v.fleeing && !v.downed) {
      const d = Math.hypot(P.pos.x - v.pos.x, P.pos.z - v.pos.z);
      // 的だけでは持ち場の縛りで動かなかった（02:05 の POSLOG：本人の二十八〜三十七歩で止まったまま）→七歩より遠ければ本人の二歩手前へ歩みを置く
      if (d > 7 && d < 60 && !v.atk && !v.swing) { v.target = null; v.watch = null; v.moveTo = { x: P.pos.x - (P.pos.x - v.pos.x) / d * 2, z: P.pos.z - (P.pos.z - v.pos.z) / d * 2 }; v.aiT = Math.max(v.aiT || 0, 0.6); }
      else if (d <= 7 && v.target !== P && !v.atk && !v.swing) { v.target = P; v.watch = null; v.moveTo = null; v.aiT = Math.max(v.aiT || 0, 0.6); }
    }
    // 12/24 00:45 UTC クラウド k13_domyoji の持ち主：act bot 0025・0030 の二本とも兼相を本人の二十六〜二十八m で味方が討った（名 本人0）。0030 は手勢が本人へ寄せ
    //   本人は手勢と斬り合ったが、死に物狂いになる前の兼相は本人の二十m 先で味方と斬り結んだまま。又兵衛（?k1223k13d）と同じく、本人が三十五m 内・命四割より多い間は
    //   兼相が本人へ向かい、本人が四十五m 内の間は本人でない者の傷で命三割五分より下へ削らない（数と強さは同じ・?k1224k13f=0 で前）
    // 12/24 10:40 UTC 同じ持ち主：act bot 1028 で死に物狂い（四十五秒の手負い）の後の兼相を本人の十二m で味方が討った（名 本人1／味方1・③の本人の討0）。
    //   削らない守りは死に物狂いの後も続ける（本人へ向かう的の上書きは前のまま死に物狂いの前だけ・?k1224k13ls=0 で前）
    const K13LS = !/[?&]k1224k13ls=0\b/.test(globalThis.location?.search || '');
    if (v && (!v.lastStand || K13LS) && !F.dp.cur?.kaneFoc && !/[?&]k1224k13f=0\b/.test(globalThis.location?.search || '')) {
      const d = Math.hypot(P.pos.x - v.pos.x, P.pos.z - v.pos.z);
      if (!v.lastStand && !v.fleeing && !v.downed && P.hp >= P.maxHp * 0.4 && d < 35 && v.target !== P && !v.atk && !v.swing) { v.target = P; v.watch = null; v.aiT = Math.max(v.aiT || 0, 0.6); }
      if ((v.hp < v.maxHp * 0.35 || v.lastStand) && d < 45) { if (v.takeNonPlayer !== 0) { v._k13tnp = v.takeNonPlayer; v.takeNonPlayer = 0; } }
      else if (v.takeNonPlayer === 0 && v._k13tnp !== undefined) { v.takeNonPlayer = v._k13tnp; v._k13tnp = undefined; }
    } else if (v && v.takeNonPlayer === 0 && v._k13tnp !== undefined) { v.takeNonPlayer = v._k13tnp; v._k13tnp = undefined; }
  }
  // 12/24 03:50 UTC クラウド k13_domyoji の持ち主：act bot --mobile 0316 の POSLOG で③の二百八十四〜三百七十秒、本人は石川の東の岸（x −45〜−60）で
  //   二十五m 内に薄田・山川・明石の手が十二〜二十八人いるのに、十m 内の味方が0人で八十秒行きつ戻りつし（人は味方より先に敵の塊へ踏み込まない）、討ち取り0のまま。
  //   水野・本多・松平の組は頂の東に残っていた。③で本人が薄田の手の六十m 内にいて、十二m 内の味方が三人より少ない間は、
  //   四秒ごとに味方の大将の組（二人以上）を本人の前（薄田の手の側へ六m）へ寄せて共に掛かる（兵の数と強さは変えない・?k1224k13g=0 で前）
  if (P?.alive && D?.on && D.i === 3 && rt.t >= (F._k13gT || 0) && !/[?&]k1224k13g=0\b/.test(globalThis.location?.search || '')) {
    F._k13gT = rt.t + 4;
    const kg = (F._kane?.alive && F._kane.group) || rt.army.groups.find((g) => g.team !== P.team && g.name === '薄田兼相の手' && g.count && !g.routed);
    if (kg && kg.count) {
      const kc = kg.center(), dk = Math.hypot(kc.x - P.pos.x, kc.z - P.pos.z);
      let al = 0;
      for (const o of rt.army.units) if (o.alive && o !== P && o.team === P.team && !o.fleeing && Math.abs(o.pos.x - P.pos.x) < 12 && Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z) < 12) al++;
      if (dk < 60 && dk > 4 && al < 3 && D.ctx?.friends) {
        const fr = D.ctx.friends(rt).filter((g) => g && g.count >= 2 && !g.routed && g.order !== 'retreat' && g.order !== 'flee');
        const ux = (kc.x - P.pos.x) / dk, uz = (kc.z - P.pos.z) / dk;
        fr.forEach((g, i) => { const k = i - (fr.length - 1) / 2; g.calm = false; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 40); g.anchor = { x: P.pos.x + ux * 6 - uz * k * 5, z: P.pos.z + uz * 6 + ux * k * 5 }; });
      }
    }
  }
  const on = P?.alive && D?.on && [0, 1, 3, 5, 6].includes(D.i) && P.hp >= P.maxHp * 0.6;
  const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
  // 11/18 15:55 UTC クラウド kaito2（持ち主）：act bot「7分で6人」・段1と誉田（段4）で本人の討ち取り0。誉田の毛利・真田の手は
  //   本人から四十歩先で伊達の列と撃ち合い、二十歩内に入らないので本人へ向く組が無かった。斜面は三十歩・誉田は四十五歩まで探す（数・強さは変えない）
  //   16:20 同じ回：その後の3回でも頂（段2）・道明寺の野（段3）で討0〜1 の回が残った（七分で3人・7人）→頂と野も三十歩まで探す
  const reach = D?.i >= 5 ? 45 : 30;
  const ok = (g) => {
    if (!on || g.routed || !g.count || g.order !== 'attack' || g._k13toH) return false;
    g.center(c); c.y = rt.world.heightAt(c.x, c.z);
    return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < reach && !rt.army.wallBetween(c, g.team, P.pos);
  };
  // 11/18 05:55 夜50-46：act bot 3回のうち2回が「斬り合う相手が少ない（七分で2〜4人・段1と段2で討0）」。
  //   本人の命が八割以上の間は、二つ目の組も本人へ向ける（数・強さは変えない。命が減れば一組に戻る）。
  for (const key of ['_hunter', '_hunter2']) {
    let cur = F[key];
    if (cur && (cur.focus !== P || !ok(cur) || key === '_hunter2' && P.hp < P.maxHp * 0.8)) {
      // 17:20 持ち主：名乗って本人へ斬り込む薄田の手（focusMeRange）は、三十歩を離れても放さない（act bot で兼相が持ち場へ戻り四十歩先で討死した）
      if (cur.focus === P && !cur.focusMeRange) { cur.focus = null; for (const v of cur.units) if (v.target === P) { v.target = null; v.aiT = 0; } }
      if (cur._k13fmf) { cur.focusMeFirst = false; cur._k13fmf = false; }
      cur = F[key] = null;
    }
    if (cur || !on || key === '_hunter2' && (!F._hunter || P.hp < P.maxHp * 0.8)) continue;
    // 11/19 03:00 UTC クラウド kaito2（持ち主）：act bot 七分で本人の命が百のまま（頂・野で討0、本人の二〜八歩に本人を狙う組）。
    //   共通の「三歩半内の敵へ先に応戦」で、組の者は本人の横の味方の足軽へ斬りかかり本人に届かなかった→本人を狙う組は八歩内なら本人を先に打つ（数・強さは変えない）
    // 12/26 12:00 UTC クラウド k13_domyoji の持ち主（act bot --mobile POSLOG_X 1149）：②の八十〜百十五秒、又兵衛の手（十三人）は本人の三十m 内で味方の組を的にしたまま（focus）で、
    //   ここは的の無い組だけを選ぶので向かず、本人を狙う者0〜2・命百のまま。②の間は又兵衛の手を先に選び、味方を的にしていても本人へ向ける（数と強さは同じ・?k1226k13mf=0 で前）
    const mg = K13MF && D?.i === 1 ? rt.army.groups.find((g) => g.team === 1 && g.name === MATA_G && g.focus !== P && F._hunter !== g && F._hunter2 !== g && ok(g)) : null;
    if (mg) { mg.focus = P; F[key] = mg; if (!mg.focusMeFirst) { mg.focusMeFirst = true; mg._k13fmf = true; } continue; }
    for (const g of rt.army.groups) if (g.team === 1 && !g.focus && !g.isPlayerSquad && ok(g)) { g.focus = P; F[key] = g; if (!g.focusMeFirst) { g.focusMeFirst = true; g._k13fmf = true; } break; }
  }
  // 11/18 07:55 クラウド kaito2（持ち主）：act bot「19人を無傷で討った」。測ると段1の後藤の鉄砲組は12発のうち本人へ1発だけ
  //   （「山の上から撃ち下ろしてくる」と言うのに、弾は味方の大勢へ行く）。段1の間、本人が五十五歩内なら鉄砲組の的を本人にする。
  //   数・強さは変えない。本人の命が六割を切ったら・組が崩れたら放す。
  const gun = F._volley === false ? null : F._volley || (F._volley = rt.army.groups.find((x) => x.team === 1 && x.name === '後藤勢の鉄砲組') || null);
  if (gun) {
    let want = false;
    if (P?.alive && D?.on && D.i === 0 && P.hp >= P.maxHp * 0.6 && !gun.routed && gun.count && (!gun.focus || gun.focus === P)) {
      gun.center(c); want = Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 55;
    }
    // 11/18 cloud-31：三十歩まで引きつける決まり（K291）では、駆け上がる本人へ斜面から一度しか撃てなかった（段1の六十秒で敵の発砲3）。
    //   段1の間だけ、斜面の鉄砲組は五十歩から撃ち下ろす。
    gun.longShot = D?.on && D.i === 0 && !gun.routed ? 50 : 0;
    //   攻めの号令のままだと鉄砲兵が団子で寄り、前の者が後ろの者の射線を塞いだ（待ちの七割）。本人が十二歩より遠い間は、
    //   斜面に横一列で据えて段撃ち（前の段が放ち、後ろと入れ替わる）。寄られたら攻めに戻す。
    if (gun.longShot && P?.alive && gun.count >= 4) {
      gun.center(c); const dP = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
      if (dP > 12 && dP < 70) {
        if (gun.order !== 'hold') { gun.order = 'hold'; gun.formation = 'line'; gun.anchor = { x: c.x, z: c.z }; gun.facing = Math.atan2(P.pos.x - c.x, P.pos.z - c.z); }
      } else if (gun.order === 'hold') gun.order = 'attack';
    } else if (gun.order === 'hold' && !gun.routed) gun.order = 'attack';
    if (want && gun.focus !== P) gun.focus = P;
    else if (!want && gun.focus === P && F._hunter !== gun && F._hunter2 !== gun) { gun.focus = null; for (const v of gun.units) if (v.target === P) { v.target = null; v.aiT = 0; } }
    if (D?.on && D.i > 0 && gun.focus !== P) F._volley = false;   // 段1を過ぎたら探し直さない
  }
}

// 11/18 21:55 UTC クラウド kaito2（持ち主）：段1（斜面）の本人の討ち取りが 0・1・1（act bot）。POSLOG で、本人が国分の寄せ口から
//   五十六歩を登る間（五十秒余り）に味方の大勢が斜面の二十三人のうち十三人を討ち、本人は二十五歩内に敵0のまま段2へ移っていた。
//   段1の間、本人が斜面の敵の組から二十五歩より遠い時だけ、本人の組でない味方の刃を四割に（三木の出城と同じ形・敵の数と強さは変えない）。
//   本人が着けば元へ戻す。段1を過ぎたら必ず戻す。
function slopeHold(rt, F) {
  const P = rt.player?.u, D = F.dp;
  if (F._slopeDone) return;
  const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
  let far = false;
  if (P?.alive && D?.on && D.i === 0) {
    far = true;
    for (const g of rt.army.groups) {
      if (g.team !== 1 || g.routed || !g.count || !D.cur?.groups?.includes(g)) continue;
      g.center(c);
      if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 25) { far = false; break; }
    }
  }
  const mates = F._slopeMates || (F._slopeMates = new Map());
  for (const g of rt.army.groups) {
    if (g.team !== P?.team || g.isPlayerSquad) continue;
    if (far && !mates.has(g)) { mates.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * 0.4; }
  }
  // 12/05 09:30 UTC クラウド k13_domyoji の持ち主：POSLOG で本人が国分から百歩を三十七秒で駆け、斜面に着いた（44秒）時には二十三人のうち八人が倒れ、
  //   着いた途端に味方の刃が元へ戻って二十秒で残りが崩れ、段1 の本人の討ち取り0（act bot 4本とも0〜1）。着いてから十五秒は味方の刃を四割のまま（数と強さは変えない）
  // 12/05 14:05 UTC クラウド k13_domyoji の持ち主：act bot（描かず --mobile）2本とも段1の本人の討ち取り0。POSLOG で本人は斜面の二十五歩内に着いても
  //   前に立つ味方（寄4〜6）の背に詰まって速さ0のまま、十五秒の四割の間も敵へ届かず、刃が戻ると味方が残りを討った。
  //   着いたら後藤勢の槍組（斜面の打ち手）が本人へ斬り込み（focusMeFirst・十四歩）、本人が段1で二人討つか二十五秒まで味方の刃を四割のまま（数と強さは変えない）
  if (!far && P?.alive && D?.on && D.i === 0 && mates.size) {
    if (F._slopeAt == null) {
      F._slopeAt = rt.t; F._slopeK0 = rt.stats?.kills ?? 0;
      F._slopeFoc = [];
      for (const g of D.cur?.groups || []) {
        if (g.team !== 1 || g.routed || !g.count || g.focus || !/槍組|備え/.test(g.name || '')) continue;
        g.focus = P; g.focusMeFirst = true; g.focusMeRange = 14; F._slopeFoc.push(g);
      }
    }
    const got = (rt.stats?.kills ?? 0) - (F._slopeK0 ?? 0);
    if (rt.t - F._slopeAt < 25 && got < 2) return;
  }
  if (!far) {
    for (const [g, m] of mates) g.dmgMult = m;
    mates.clear();
    if (D?.on && D.i > 0) {
      F._slopeDone = true;
      for (const g of F._slopeFoc || []) if (g.focus === P) { g.focus = null; g.focusMeFirst = false; g.focusMeRange = undefined; }
    }
  }
}

// 11/18 14:50 UTC クラウド kaito2（持ち主）：act bot「15人を無傷で討った（歯ごたえがない）」。誉田の段（④⑤）は
//   「伊達勢と真田・毛利が鉄砲を撃ち合う」のに、真田・毛利の鉄砲は伊達の列へだけ撃ち、本人は一度も撃たれない。
//   ④⑤の間、25〜70歩の真田・毛利の鉄砲が二、三挺そろえて本人を間を置いて撃つ（数・強さは変えない。命が七割五分を切ったら撃たない
//   ＝傷を負って斬り合いから退かせない。小田原の sogamaeFire と同じ形）。
// 12/05 11:15 UTC クラウド k13_domyoji の持ち主：11/21 に④と⑤の間へ四秒の息継ぎ（DP.rest）を足してから、⑤（大坂へ退く）の段の番は 6 でなく 7。
//   ⑤の「本人が遠ければ寄せの時計を回し、持ち場を本人へ寄せる」（checkedStep）と真田の鉄砲（hondaFire）が i 6（息継ぎ）を見て⑤で効かず、
//   act bot 1本で⑤が百七十秒止まり、殿の鉄砲と後詰に囲まれ568秒で倒れた。⑤の番を一か所にまとめる（数と強さは変えない）
const K13_ST5 = 7;
const SANADA_GUNS = ['毛利勝永の手', '真田信繁の手', '真田の殿', '薄田兼相の手', '山川賢信・明石全登の手'];   // 15:25 ③の薄田・明石の鉄砲も（act bot 351秒で「17人を無傷」がまだ一回）
function hondaFire(rt, F, dt) {
  const D = F.dp, P = rt.player?.u;
  if (!D?.on || (D.i !== 3 && D.i !== 5 && D.i !== K13_ST5)) return;
  if ((F._hfT = (F._hfT ?? 5) - dt) > 0) return;
  F._hfT = 5 + Math.random() * 3;
  // 12/05 12:10 UTC クラウド k13_domyoji の持ち主（act bot --mobile 4本に1本：⑤の十五秒、命76で狙いの二挺（20・21）を受けた直後に後詰の足軽に斬られ三秒で倒れた）：
  //   狙いの一斉は、本人が五秒の内に傷を受けていない時だけ（斬り合いの最中に重ねない。挺の数と強さは変えない）
  const fresh = () => (P.lastHitT ?? 99) < 5;
  if (!P?.alive || P.hp < P.maxHp * 0.75 || fresh()) return;
  const ready = [];
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.routed || g.order === 'retreat' || g.order === 'flee' || !SANADA_GUNS.includes(g.name)) continue;
    for (const u of g.units) {
      if (!u.alive || u.type !== 'gun' || u.reload || u.fleeing || u.downed || u.mounted) continue;
      const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
      if (d > 18 && d < 70 && Math.abs(u.pos.y - P.pos.y) < 6 && !rt.army.wallBetween(u.pos, 1, P.pos)) ready.push([d + Math.random() * 12, u]);
    }
  }
  ready.sort((a, c) => a[0] - c[0]);
  ready.slice(0, 2 + (Math.random() < 0.5 ? 1 : 0)).forEach(([, u], k) => rt.after(k * 0.25, () => {
    if (!u.alive || u.fleeing || u.group?.routed || u.group?.order === 'retreat' || u.group?.order === 'flee' || !P.alive || P.hp < P.maxHp * 0.75 || (k > 0 && fresh())) return;
    const fl = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) / 160, v = P.vel || { x: 0, z: 0 };
    const aim = { x: P.pos.x + v.x * fl, y: P.pos.y, z: P.pos.z + v.z * fl };
    u.gunAmmo = Math.max(u.gunAmmo ?? 20, 1);
    u.heading = Math.atan2(aim.x - u.pos.x, aim.z - u.pos.z);
    if (u.mesh) u.mesh.rotation.y = u.heading;
    if (rt.army.fireGun(u, P, null, aim)) rt.army.startReload(u);
  }));
}

// 12/24 07:40 UTC クラウド k13_domyoji の持ち主（act bot --mobile 描かず POSLOG 0721：④の毛利勝永の手は二十三人の書きが九人、⑤の真田の殿は十九人が二人・殿の槍は十人が四人しか出ず
//   （本物の兵の上限で削られた）、④⑤の本人の討ち取りが2・2）：④の毛利・真田・真田の槍と⑤の殿・殿の槍は、共通の capKeep（b_depth の spec.capKeep・一度きり）で書いた数の六〜八割まで出す。?k1224k13ck=0 で前
const ck13 = (n) => (/[?&]k1224k13ck=0\b/.test(globalThis.location?.search || '') ? undefined : n);
const keep = (name, at, list, o = {}) => ({ name, from: { x: at.x + (o.dx || 0), z: at.z + (o.dz || 0) }, width: o.width || 10, list, seek: o.seek || 55, ...o });

// 11/27 クラウド21：討死を待つ将。又兵衛は討死の印（matabei）が立った後は待たない。
//   K708（筋書きの倒しは本物の当たりで）で matabeiDown の倒しが九十秒で切れ、又兵衛が生きたまま頂の段が 275〜340秒止まった（act bot・徳川編の通しで道明寺が千八十秒の時切れ）。
//   印の後も生きていれば六秒ごとに倒しを頼み直す（伊達の鉄砲の本物の一撃で倒れる）。段は印で締める
// 戦場から既に外れた将は攻撃できないため、生存表示だけで段を止めない。
// 段の終了時には従来どおり兼相の討死を処理する。
// 12/25 14:00 UTC クラウド k13_domyoji の持ち主：act bot --mobile POSLOG 1350 で、本人が兼相の一m で斬り合ううち兼相が一太刀で転び（downed＝二〜四秒で起きる）、
//   その間に③が締まり onEnd の筋書きの倒し（撃ち手無し）が K708 で止められ、兼相は生きたまま④へ持ち越された（1232 は誰の手でもなく果て名 本人1/他0）。
//   転んでいる間（downed）も将は果てるまで待つ（起き上がれば斬り合える・数と強さは同じ・?k1225k13dn=0 で前）
const K13DN = !/[?&]k1225k13dn=0\b/.test(globalThis.location?.search || '');
// K835 の19番（任務と中身の不一致・12/27）：討つと決めた印（matabei）の後も、又兵衛が息のあるうちは②の札を済にしない（生きたまま「又兵衛は討った」と出ていた）。?k835t=0 で前
const K835T = !/[?&]k835t=0(&|$)/.test(globalThis.location?.search || '');
const lead = (rt, u) => !u.gone && !u.woundOut && (K13DN || !u.downed) && !u.rearWound && !u.noTarget &&
  (u.name === '薄田兼相' || (u.name === '後藤又兵衛' && (K835T ? u.alive : !rt.flags.matabei)));
// K835 の19番の元：又兵衛の手が供回りばかりになると「将は隊の真ん中の後ろ七m」（officer.js）が残りの足軽一人の後ろを指し、二人で西へ歩き続けて
//   二百m 先まで行った（act bot の実測。遊び手は頂に残り、鉄砲も届かない）。②の間、頂から三十m より離れて本人も三十五m より遠ければ頂へ戻らせる（数と強さは同じ）
function matabeiHome(rt) {
  const F = rt.flags, v = F._mataU, P = rt.player?.u;
  if (!v?.alive || !P) return;
  const far = rt.flags.dp?.i === 1 && Math.hypot(v.pos.x - TOP.x, v.pos.z - TOP.z) > (v.officerHold?.k835 ? 8 : 30) &&
    Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z) >= 35;
  if (far) { if (!v.officerHold) v.officerHold = { k835: true, to: { x: TOP.x, z: TOP.z } }; }
  else if (v.officerHold?.k835) v.officerHold = null;
}
function matabeiAgain(rt) {
  const F = rt.flags;
  if (!F.matabei || rt.t < (F.mbAgainAt || 0)) return;
  F.mbAgainAt = rt.t + 6;
  for (const u of rt.army.units) if (u.alive && u.name === '後藤又兵衛') { u.group && (u.group.noRout = false, u.group.morale = 0); rt.army.kill(u); }
}

// 放置や時間切れで目標を飛ばさず、本人が持ち場へ着いてから済ませる。
function checkedStep(step) {
  const ranged = (u) => !u.mounted && !u.sidearm &&
    (u.type === 'gun' ? (u.gunAmmo ?? 20) > 0 : u.type === 'bow' && (u.arrowAmmo ?? 24) > 0);   // 11/18 kaito2：兵の得物は u.type（u.weapon は無く、射手を一人も数えていなかった）
  step.idleAdvance = false;
  if (step.kind !== 'fight' && step.kind !== 'hold') return step;
  // 共通の四分・七分の救済でも未達成の目標を飛ばさない。
  step.noHardCap = true;
  // 段固有の刻限も共通側では強制終了に使われるため、達成判定は下の処理に任せる。
  step.limit = Infinity;
  if (step.kind === 'hold') {
    const start = step.start;
    step.start = (rt, C, m, ctx) => {
      start(rt, C, m, ctx);
      rt.unzone('dp'); // 持ち場は頭上の▼で示し、共通の守備範囲の輪を地面に残さない。
    };
  }
  const tick = step.tick, maxFight = step.max, holdDuration = step.kind === 'hold' ? step.max - 35 : 0;
  const holdTime = holdDuration * 0.45;
  step.max = Infinity;
  step.tick = (rt, C, m, ctx, el, dt) => {
    const p = rt.player.u.pos;
    matabeiAgain(rt);
    if (K835T) { if (!rt.flags._mataU && rt.flags.dp?.i === 1) rt.flags._mataU = rt.army.units.find((u) => u.alive && u.name === '後藤又兵衛') || null; matabeiHome(rt); }
    // 守備は共通の判定（十六歩＋三十歩）とそろえ、前へ出て受けた間も止めない。
    // 11/28 クラウド21：③で本人が薄田の手と石川の東（持ち場から五十歩）で打ち合う間も現地と数えなかった（foughtAt 0 のまま・薄田の討死の後も段が締まらず③が280秒・一戦が千八十秒の時切れ）。
    //   斜面・頂・野では、敵の鉄砲に届く距離で味方と戦う間も参加を数える。
    const near = rt.player.u.alive && (Math.hypot(p.x - C.at.x, p.z - C.at.z) < (holdTime ? 46 : 32) ||
      (!holdTime && C.groups.some((g) => g.units.some((u) => u.alive && !u.fleeing && !u.woundOut && !u.gone && !u.downed && !u.rearWound && !u.noTarget && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 32))));
    if (near && C.arrivedAt == null) C.arrivedAt = rt.t;
    if (near && !holdTime) {
      C.foughtAt = (C.foughtAt || 0) + dt;
      if (Math.hypot(p.x - C.at.x, p.z - C.at.z) < 32) C.presentAt = (C.presentAt || 0) + dt;
    }
    // 寄せの開始は本人と味方の列がそろってから。列を離れた時間は守備に含めない。
    if (holdTime) {
      let friends = 0, available = 0;
      const line = rt.flags.dp?.i === 5 ? [rt.flags.date, rt.flags.katakura] : ctx.friends?.(rt) || [];
      if (near) for (const g of line) {
        if (!g || g.routed || g.order === 'retreat' || g.order === 'flee') continue;
        for (const u of g.units) if (u.alive && !u.isPlayer && !u.fleeing && !u.woundOut &&
          !u.gone && !u.rearWound && !u.downed && !u.noTarget) {
          available++;
          if (Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) < 32) friends++;
        }
      }
      // 伊達勢の到着を待っても列がそろわなければ、水野・本多らが持ち場を引き継ぐ。
      // 生存者が遠くに三人いるだけで、現地の味方を数えず待ち続けない。
      // 引き継いだ後も本人と味方三人の到着・実際の交戦は必要。
      if (near && friends < 3) C.lineWait = (C.lineWait || 0) + dt;
      const relief = available < 3 || (C.lineWait || 0) >= 24;
      if (near && rt.flags.dp?.i === 5 && relief) for (const g of ctx.friends?.(rt) || []) {
        if (!g || line.includes(g) || g.routed || g.order === 'retreat' || g.order === 'flee') continue;
        for (const u of g.units) if (u.alive && !u.isPlayer && !u.fleeing && !u.woundOut &&
          !u.gone && !u.rearWound && !u.downed && !u.noTarget &&
          Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) < 32) friends++;
      }
      // 生存していても列が遠いままなら、八秒ごとに持ち場へ寄せ直す。
      if (near && friends < 3 && !C.metAttack && rt.t >= (C.rallyAt || 0)) {
        C.rallyAt = rt.t + 8;
        const rally = relief ? ctx.friends?.(rt) || [] : line;
        for (const g of rally) {
          if (!g || g.routed || g.order === 'retreat' || g.order === 'flee' ||
              (g === rt.flags.katakura && rt.t < (rt.flags.pushedUntil || 0))) continue;
          g.calm = false; g.order = 'hold'; g.focus = null; g.onArrive = null; g.dest = null;
          // 寄せ直す時も隊の間隔を保つ。全隊を同じ一点へ集めてから広げ直さない。
          const place = HONDA_LINE.find(([key]) => rt.flags[key] === g);
          g.anchor = { x: C.at.x + (place ? place[1] : 14), z: C.at.z + (place ? place[2] : 0) }; g.seekRange = 24;
        }
      }
      // 一度そろった列は、交戦前の被弾や押し戻しで未到着へ戻さない。
      // 波を出す時計まで止めると、次の敵が来ず交戦待ちから抜けられない。
      // 達成には、この後の実際の交戦と全ての寄せを受ける条件も必要。
      // 11/19 05:55 UTC クラウド kaito2（持ち主）：POSLOG で④の八十四秒、本人は石川の西（-46〜-60）で残兵と斬り合い誉田の野から七十歩のまま、
      //   寄せの時計が止まって毛利・真田が一度も出ず（waves 3 のまま）、上限で段が切れていた。史実の誉田の撃ち合いは本人を待たない：
      //   十二秒過ぎて本人が遠ければ、寄せの時計だけ回して伊達の列と毛利・真田を撃ち合わせる（真田の槍は本人へ来る）。守った刻は数えない。
      if (!near) {
        if ((rt.flags.dp?.i === 5 || rt.flags.dp?.i === K13_ST5) && el >= 12 && C.waves.length) {
          C.farEl = Math.max(C.farEl || 0, C.holdElapsed || 0) + dt;
          C.waveElapsed = C.farEl;
          tick(rt, C, m, ctx, C.farEl, dt);
        }
        //   四十秒過ぎてもまだ遠ければ、真田の一斉射撃に押し戻された伊達の列ごと持ち場を本人から誉田へ三十歩の所へ下げる（史実の押し戻し・数と強さは変えない）
        // 一度下げた後も、敵を追って離れれば列ごと寄せ直す。近くの敵が先に倒れると
        // 以前は二度目の移動ができず、守った刻が進まないまま残っていた。
        if ((rt.flags.dp?.i === 5 || rt.flags.dp?.i === K13_ST5) && el >= 40 && rt.t >= (C.shiftAt || 0) && rt.player.u.alive) {
          C.atShifted = true; C.shiftAt = rt.t + 30;
          const dx = C.at.x - p.x, dz = C.at.z - p.z, d = Math.hypot(dx, dz) || 1;
          C.at = { x: p.x + dx / d * 30, z: p.z + dz / d * 30 }; C.goal = C.at; C.rallyAt = 0;
          rt.marker('dp', C.at, '誉田の野', { h: 3 });
        }
        return false;
      }
      // 味方が倒れるか遠くで足止めされても、本人が持ち場で待ち続ければ寄せは始まる。
      // 守り切る条件と敵の強さはそのままにする。
      if (friends >= 3 || (C.lineWait || 0) >= 24) C.lineReady = true;
      // 列の一部が先に受けた交戦も記録する。三人を数える前に敵が崩れると、
      // 寄せを退けたのに交戦待ちのまま止まってしまう。
      // 敵が近いだけでは済ませず、列との白兵戦か射線の通る弓・鉄砲戦を確かめる。
      if (!C.metAttack && rt.t >= (C.attackScanAt || 0)) {
        C.attackScanAt = rt.t + 0.25;
        C.metAttack = C.groups.some((g) => !g.routed &&
          g.order !== 'retreat' && g.order !== 'flee' && g.units.some((u) =>
          u.alive && !u.fleeing && !u.woundOut && !u.gone && !u.downed && !u.noTarget &&
          !u.rearWound && !u.isStruct && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) < 60 &&
          rt.army.nearestEnemy(u, 42, (v) => v.alive && !v.fleeing && !v.woundOut &&
            !v.gone && !v.downed && !v.noTarget && !v.rearWound && !v.isStruct &&
            // 本人は持ち場の四十六歩内で守れるが、三十二歩の外で斬り合うと
            // 交戦が記録されず、殿を受け続けても段が終わらなかった。
            Math.hypot(v.pos.x - C.at.x, v.pos.z - C.at.z) < (v === rt.player.u ? 46 : 32) &&
            (Math.hypot(u.pos.x - v.pos.x, u.pos.z - v.pos.z) <= 6 ||
              (ranged(u) &&
                rt.army.coverBetween(u.pos, v.pos, u.team) > 0 && !rt.army.shotBlocked(u, v.pos) &&
                !rt.army.allyInLine(u, v, Math.hypot(u.pos.x - v.pos.x, u.pos.z - v.pos.z))) ||
              (ranged(v) &&
                rt.army.coverBetween(v.pos, u.pos, v.team) > 0 && !rt.army.shotBlocked(v, u.pos) &&
                !rt.army.allyInLine(v, u, Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z)))))));
      }
      // 本人が着く前に味方が寄せを崩した場合、交戦相手が残らず判定できない。
      // 実際に敵が倒れた寄せだけを交戦済みとして扱う。
      if (!C.metAttack && C.groups.some((g) => g.units.some((u) => !u.alive))) C.metAttack = true;
      // 寄せが討死者を出さずに敗走した時も、持ち場に着いて退けた事を数える。
      if (!C.metAttack && !C.waves.length && C.groups.length &&
          C.groups.every((g) => g.routed || g.order === 'retreat' || g.order === 'flee' || !g.count)) C.metAttack = true;
      // 負傷して戦線を離れた兵だけが残った組も、寄せを退けたものとする。
      if (!C.metAttack && !C.waves.length && C.groups.some((g) => g.units.length) &&
          C.groups.every((g) => g.units.every((u) => !u.alive || u.fleeing || u.woundOut || u.gone || u.downed || u.rearWound))) C.metAttack = true;
      // 兵の上限で寄せが一人も出なかった場合も、持ち場で待った後に空の寄せを待ち続けない。
      // 戦える敵が一人でもいれば従来どおり交戦が必要。
      if (!C.metAttack && C.lineReady && !C.waves.length && !C.pend?.length && (C.holdElapsed || 0) >= holdDuration &&
          !C.groups.some((g) => !g.routed && g.order !== 'retreat' && g.order !== 'flee' &&
            g.units.some((u) => u.alive && !u.fleeing && !u.woundOut && !u.gone && !u.downed && !u.rearWound && !u.noTarget))) C.metAttack = true;
      // 寄せが岩陰や古い持ち場で止まると、交戦を数えられず守備が終わらない。
      // 本人が持ち場に着いても交戦が始まらなければ、残る寄せを列へ向け直す。
      if (!C.metAttack && C.lineReady && (C.holdElapsed || 0) >= 20 && rt.t >= (C.foeRallyAt || 0)) {
        C.foeRallyAt = rt.t + 8;
        for (const g of C.groups) if (g.count && !g.routed && g.order !== 'retreat' && g.order !== 'flee') {
          g.calm = false; g.focus = rt.player.u; g.seekRange = 60;
          const c = g.center();
          if (Math.hypot(c.x - p.x, c.z - p.z) > 35) {
            // 進んでいる寄せの行軍を途中で組み直さない。止まった時だけ目的地を入れ直す。
            const dist = Math.hypot(c.x - p.x, c.z - p.z);
            if (g.order === 'move' && g.onArrive && g.dest && Math.hypot(g.dest.x - p.x, g.dest.z - p.z) < 20) {
              if (dist < (g._k13marchDist ?? Infinity) - 2) {
                g._k13marchDist = dist; g._k13marchUntil = rt.t + 16;
              }
              if (rt.t < (g._k13marchUntil || 0)) continue;
            }
            g._k13marchDist = dist; g._k13marchUntil = rt.t + 16;
            g.order = 'move'; g.dest = { x: p.x, z: p.z }; g.anchor = { x: c.x, z: c.z };
            g.onArrive = (q) => { q.onArrive = null; if (q.routed || q.order === 'retreat' || q.order === 'flee') return; q.order = 'attack'; q.dest = null; };
          } else {
            g.order = 'attack'; g.onArrive = null; g.dest = null; g.anchor = { x: p.x, z: p.z };
          }
        }
      }
      // 移動中の寄せが味方と出会っても、隊の中心が目的地に着くまで攻撃に移れないことがある。
      if (rt.t >= (C.holdContactAt || 0)) {
        C.holdContactAt = rt.t + 0.25;
        for (const g of C.groups) if (g.order === 'move' && g.onArrive && g.units.some((u) =>
          u.alive && rt.army.nearestEnemy(u, 9, (v) => v.alive && !v.fleeing && !v.woundOut))) {
          const arrive = g.onArrive; g.onArrive = null; arrive(g);
        }
      }
      if (!C.lineReady && !C.metAttack) return false;
      C.holdElapsed = (C.holdElapsed || 0) + dt;
      // 離れている間に進んだ寄せの時計を、到着時に巻き戻さない。
      // 守った時間は別に数え、残る寄せと実際の交戦は省かない。
      C.waveElapsed = Math.max(C.farEl || 0, C.holdElapsed);
    }
    // 兼相が既に討たれた後は、生存時だけの斬り込みを待たない。
    // 山川・明石の後詰など、兼相の生死に関わらない出来事は残す。
    if (rt.flags.dp?.i === 3 && C.later.length &&
        !C.groups.some((g) => g.units.some((u) => u.alive && u.name === '薄田兼相'))) {
      for (let i = C.later.length - 1; i >= 0; i--) {
        if (C.later[i].if) C.later.splice(i, 1);
      }
    }
    let done = tick(rt, C, m, ctx, holdTime ? C.holdElapsed : el, dt);
    if (K1225R && rt.flags.dp?.i === 0 && !holdTime) {
      if (C._k13k0 == null) C._k13k0 = rt.stats?.kills || 0;
      const keep = C._k13keep = el < 110 && (rt.stats?.kills || 0) - C._k13k0 < 5 && rt.player.u.alive;
      for (const g of C.groups) {
        if (!g.count) continue;
        if (!keep || !g.units.some((u) => u.alive && !u.gone) || g.order === 'retreat') continue;
        g.noRout = true; g.morale = Math.max(g.morale || 0, 50);
        if (g.routed || g.order === 'flee') {
          g.routed = false; g.order = 'attack'; g.focus = null; g.onArrive = null; g.dest = null; g.anchor = { x: C.at.x, z: C.at.z };
          for (const u of g.units) if (u.alive && !u.gone) { u.fleeing = false; u.routIn = undefined; u.target = null; u.aiT = 0; }
          done = false;
        }
      }
      let act = 0;
      if (keep && done) for (const g of C.groups) for (const u of g.units) if (u.alive && !u.fleeing && !u.gone && !u.woundOut && !u.noTarget && !u.rearWound) act++;
      if (act >= 3) done = false;
    }
    // 持ち場に着いた後、残った敵が離れて立ち止まると参加の刻が足りず、刻限も効かない。
    // 段を飛ばさず、残る敵を本人へ寄せて戦いを続ける。
    if (!holdTime && C.arrivedAt != null && (C.foughtAt || 0) < 10 && el >= 30 && rt.t >= (C.fightRallyAt || 0)) {
      C.fightRallyAt = rt.t + 8;
      for (const g of C.groups) if (g.count && !g.routed && g.order !== 'retreat' && g.order !== 'flee') {
        g.calm = false; g.focus = rt.player.u; g.seekRange = 60;
        const c = g.center();
        if (Math.hypot(c.x - p.x, c.z - p.z) > 35) {
          // 行軍を続けられる間は到着処理と目的地を保つ。
          if (g.order === 'move' && g.onArrive && g.dest && Math.hypot(g.dest.x - p.x, g.dest.z - p.z) < 20 && rt.t < (g._k13marchUntil || 0)) continue;
          g._k13marchUntil = rt.t + 16;
          g.order = 'move'; g.dest = { x: p.x, z: p.z }; g.anchor = { x: c.x, z: c.z };
          g.onArrive = (q) => { q.onArrive = null; if (q.routed || q.order === 'retreat' || q.order === 'flee') return; q.order = 'attack'; q.dest = null; };
        } else {
          g.order = 'attack'; g.dest = null; g.onArrive = null; g.anchor = { x: p.x, z: p.z };
        }
      }
    }
    if (!holdTime && rt.t >= (C.fightContactAt || 0)) {
      C.fightContactAt = rt.t + 0.25;
      for (const g of C.groups) if (g.order === 'move' && g.onArrive && g.units.some((u) =>
        u.alive && rt.army.nearestEnemy(u, 9, (v) => v.alive && !v.fleeing && !v.woundOut))) {
        const arrive = g.onArrive; g.onArrive = null; arrive(g);
      }
    }
    // 討つべき将が先に敗走すると、生存判定だけが残って段が終わらない。
    // 退いた隊をその場で立て直し、本人や味方が戦える状態へ戻す。
    if (!holdTime) for (const g of C.groups) if ((g.routed || g.order === 'flee' || g.order === 'retreat') &&
      g.units.some((u) => u.alive && !u.gone && lead(rt, u))) {
      g.routed = false; g.order = 'attack'; g.noRout = true; g.morale = 60;
      g.focus = null; g.onArrive = null; g.dest = null; g.anchor = { x: C.at.x, z: C.at.z };
      for (const u of g.units) if (u.alive && !u.gone) { u.fleeing = false; u.routIn = undefined; u.target = null; u.aiT = 0; }
    }
    // 共通の激突は残り三人で敗走を許すが、兼相が逃げると討死待ちの段が終わらない。
    // 討つべき将が生きている組は、最後の一人まで持ち場で戦う。
    for (const g of C.groups) if (!g.routed && g.order !== 'retreat' && g.order !== 'flee' && g.units.some((u) => u.alive &&
      lead(rt, u))) {
      g.noRout = true;
      g.morale = Math.max(g.morale, 60);
      // 本人を狙っていても持ち場に留まる将は、参加の刻を十秒数えた後も追い直す。
      // 将が離れたままでは、討死を待つ段の終わりまで進めない。
      if (!holdTime && el >= 45 && g.focus === rt.player.u && rt.t >= (C.leaderPursueAt || 0)) {
        C.leaderPursueAt = rt.t + 8;
        const c = g.center(), dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
        if (d > 12) {
          const k = Math.min(1, 20 / d);
          g.calm = false; g.order = 'attack'; g.anchor = { x: c.x + dx * k, z: c.z + dz * k };
          g.seekRange = Math.max(g.seekRange || 0, 60);
        }
      }
      // 将の組が追撃で持ち場を離れると、追った本人も現地の判定から外れる。
      // 瞬間移動させず、頂・道明寺へ戻って戦わせる。
      if (!holdTime && el >= 45 && g.focus !== rt.player.u && rt.t >= (C.leaderRallyAt || 0)) {
        C.leaderRallyAt = rt.t + 8;
        g.calm = false; g.order = 'attack'; g.focus = null; g.onArrive = null; g.dest = null;
        g.anchor = { x: C.at.x, z: C.at.z }; g.seekRange = 24;
      }
    }
    // 誉田は本人だけが近くにいれば済む待機にしない。味方の列と共に受けた刻だけ数える。
    if (holdTime && C.metAttack) C.lineTime = (C.lineTime || 0) + dt;
    // 列で実際に寄せを受け、全ての波を守り切ったら残兵は大坂へ退く。
    // 不死の将や岩陰の一人を全滅するまで追わせない。
    if (holdTime && C.metAttack && !C.waves.length && !C.pend?.length && C.holdElapsed >= holdDuration &&
        (C.lineTime || 0) >= holdTime) {
      for (const g of C.groups) if (!g.routed && g.order !== 'flee' && g.order !== 'retreat' && g.count) {
        g.noRout = false; g.calm = false; g.focus = null; g.onArrive = null;
        g.order = 'retreat'; g.dest = { x: -240 * WD, z: 40 * WD }; g.aggro = 0;
      }
      done = true;
    }
    // 斜面・頂・道明寺でも、主力が崩れた後の残兵だけで無期限に止めない。
    // 又兵衛・兼相の討死と、本人の現地への到着は引き続き必要。
    if (!holdTime && !C.later.length && !C.pend?.length) {
      let remaining = 0;
      for (const g of C.groups) {
        if (g.routed || g.order === 'retreat' || g.order === 'flee') continue;
        for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut &&
          !u.gone && !u.downed && !u.noTarget && !u.rearWound) remaining++;
      }
      const leaderAlive = C.groups.some((g) => g.units.some((u) => u.alive &&
        lead(rt, u)));
      // 主力の八割が崩れ、討つ将も倒れたら、上限まで空待ちさせない。
      // 上限に達した時も、討死を果たした段は残兵の追い回しを終える。
      // 11/22 13:20 UTC クラウド k13_domyoji の持ち主：act bot --mobile で薄田が③の98秒で討死した後、残る新手を本人が追い回して
      //   段が二分（264→384秒）延び、一戦が500秒（七分越え）・⑤で倒れた。史実も兼相の討死で薄田の手は誉田へ崩れた。
      //   討つ将のいた段は、将が倒れて十五秒で締める（残兵は下の退きで大坂へ）
      if (leaderAlive) C.hadLeader = true; else if (C.hadLeader && C.leaderDeadAt == null) C.leaderDeadAt = el;
      if (!leaderAlive && (remaining <= Math.max(2, (C.nTot || 0) * 0.2) && !(K1225R && C._k13keep && remaining >= 3) || el >= maxFight || (C.leaderDeadAt != null && el - C.leaderDeadAt >= 10))) {
        done = true;
        // 残兵を追って持ち場から離れた人には、段を締める場所を示す。
        C.goal = C.at;
      }
      // 現地で段の上限まで戦った後は残兵を退かせる。
      // 射撃の成立待ちにさらに百五十秒を足すと、頂だけで六分近く掛かる。
      // 敵を追って持ち場の外へ出ても、現地で戦い始めて十秒経てば上限を適用する。
      // 現地で十秒過ごした後に敵が散ると、接敵時間が五秒未満のまま将の討死処理が動かず止まる。
      // 現地に実際にいた時間も参加として数え、離れたまま待つだけでは進めない。
      const joinedFight = (C.foughtAt || 0) >= 10 || (C.presentAt || 0) >= 10;
      // 12/23 13:30 UTC クラウド k13_domyoji の持ち主：act bot 1310・1316 の二本とも兼相が味方に討たれた（名 味方1）。1310 は本人が頂から野へ五十秒歩いて
      //   着いたのが③の五十秒目、四十秒戦った所で上限（段の始めから八十八秒）が来て味方の組が兼相へ向けられた。③の上限は野に着いてから数える
      //   （本人が八十八秒戦える・数と強さは同じ・?k1223k13a=0 で前）
      const elCap = rt.flags.dp?.i === 3 && C.arrivedAt != null && !/[?&]k1223k13a=0\b/.test(globalThis.location?.search || '')
        ? Math.min(el, rt.t - C.arrivedAt) : el;
      if (elCap >= maxFight && joinedFight) {
        for (const g of C.groups) if (!g.routed && g.order !== 'flee' && g.order !== 'retreat' && g.count && !g.units.some((u) => u.alive && lead(rt, u))) { g.noRout = false; g.order = 'retreat'; g.dest = { x: -240 * WD, z: 40 * WD }; g.aggro = 0; }
        if (rt.flags.dp?.i === 1) matabeiDown(rt, true);
        // 兼相の組だけは上の退却から除かれるため、将が離れると討死待ちが続いた。
        // 現地で上限の刻まで戦った後は、又兵衛と同じく史実の討死で締める。
        // 12/05 09:10 UTC クラウド k13_domyoji の持ち主：POSLOG で上限（88秒）の後も兼相が本人の十歩先で命一割五分の床に立ち、
        //   「名のある将のとどめは本人に」の待ち（本人が四十歩内なら百八十秒・army_combat heroFinishCap）で味方の刃が効かず、
        //   手負いの本人は退いて斬らず、③が百七十五秒まで空回りした（一戦 786秒）。しかも倒しの頼みを毎コマ出し直していた。
        //   上限の後は本人に十秒だけ残し、その後は囲む味方の本物の一太刀で討たれる（史実：大勢に囲まれて討死）。頼みは六秒ごとに一度
        if (rt.flags.dp?.i === 3 && rt.t >= (C.kaneKillAt || 0)) {
          C.kaneKillAt = rt.t + 6;
          for (const g of C.groups) for (const u of g.units) if (u.alive && u.name === '薄田兼相') {
            // 12/05 16:10 UTC クラウド k13_domyoji の持ち主：POSLOG（act bot 描かず --mobile 6本）で兼相が上限の後に命一割二分のまま
            //   本人を追って駆け、とどめ待ちの十秒が味方の初めの一太刀から数え始まり、囲む味方も三歩内に0人で、③が115〜204秒（上限88秒）。
            //   上限の後は本人の待ちを終え（本人は八十八秒戦った）、四十歩内の味方の組を二つまで兼相へ向ける（本物の刃で討つ。数と強さは変えない）
            {
              // 深手の兼相が本人を追い続けると、寄せた味方が追いつけず決着しない。
              // 一度だけ本人への執着を解き、その場で味方と戦えるようにする。
              if (!C.kaneFoc && u.group && u.group.focus === rt.player.u) {
                u.group.focus = null;
                u.group.anchor = { x: u.pos.x, z: u.pos.z };
              }
              C.kaneFoc = true;
              u.heroWaitT = rt.army.time - 999; u.heroWaitS = 10;
              // 六秒ごとに本人の狙いや歩みを消すと、兼相が戦い直す前に
              // また足を止め、囲んだ味方との決着が遅れる。
              if (u.group) u.group.focusMeFirst = false;
              const tm = rt.player.u?.team ?? 0, near = [];
              for (const g of rt.army.groups) if (g.team === tm && !g.isPlayerSquad && !g.routed && g.count && g.order !== 'flee' && g.order !== 'retreat') {
                const a = g.units.find((v) => v.alive && !v.fleeing); if (!a) continue;
                const dd = Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z); near.push([dd, g]);
              }
              near.sort((a, b) => a[0] - b[0]);
              for (const [, g] of near.slice(0, 2)) { g.calm = false; g.focus = u; g.order = 'attack'; g.anchor = { x: u.pos.x, z: u.pos.z }; g.seekRange = 60; }
            }
            u.lastStand = true; u.hp = Math.min(u.hp, Math.max(1, Math.round(u.maxHp * 0.12)));   // 深手のまま（上限の後に命が戻って床の上で立ち続けた・POSLOG 55→159）
          }
        }
        done = true;
      }
    }
    // 11/19 06:25 UTC クラウド kaito2（持ち主）：POSLOG で①②とも残り一〜二人になった後、本人が東へ百歩（135,18）離れ、段が四十秒ほど空回りして八分を越えた。
    //   斜面・頂・野で現地で十秒以上戦った後は、離れていても段を締める（守りの段④⑤は今まで通り）
    // 敵を追って現地の外で接触し、味方が最後の敵を倒すと近接の時計が止まる。
    // 一度参加した後に寄せが終わった場合は、敵が消えた場所へ戻らせない。
    // 主力を崩し将も討った後、離れた残兵を追う間に現地での参加時間が
    // 十秒に満たなかった場合も、現地到着から十秒経っていれば締める。
    let activeFoes = 0, activeLeader = false;
    if (!holdTime && C.arrivedAt != null && !C.later.length && !C.pend?.length) for (const g of C.groups) {
      if (g.routed || g.order === 'retreat' || g.order === 'flee') continue;
      for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut && !u.gone && !u.downed && !u.noTarget && !u.rearWound) {
        activeFoes++;
        if (lead(rt, u)) activeLeader = true;
      }
    }
    const foughtAway = !holdTime && C.arrivedAt != null && rt.t - C.arrivedAt >= 10 && !C.later.length && !C.pend?.length &&
      !activeLeader && activeFoes <= Math.max(2, (C.nTot || 0) * 0.2);
    const joinedFight = (C.foughtAt || 0) >= 10 || (C.presentAt || 0) >= 10;
    if (!done || (!near && (holdTime || !(joinedFight || foughtAway))) || (holdTime && (C.lineTime || 0) < holdTime)) return false;
    // 残り二人や敗走でも共通の段は済むが、又兵衛と兼相は討死まで待つ。
    if (C.groups.some((g) => g.units.some((u) => u.alive && lead(rt, u)))) return false;
    // 持ち場から離れて段を終えた場合も、残兵を次の段まで追わせない。
    if (!holdTime) for (const g of C.groups) if (!g.routed && g.order !== 'flee' && g.order !== 'retreat' && g.count) {
      g.noRout = false; g.calm = false; g.focus = null; g.onArrive = null;
      g.order = 'retreat'; g.dest = { x: -240 * WD, z: 40 * WD }; g.aggro = 0;
    }
    return true;
  };
  return step;
}

// 11/19 06:30 UTC クラウド kaito2（持ち主）：⑤の殿は誉田の西四十歩（本人から百歩）に出て、三十五秒の段で本人に届かず⑤の討ち取りが三回とも0。
//   持ち場が本人の方へ寄った時（誉田から二十歩より離れた時）は、殿を持ち場の西（大坂の側）に出す。数と強さは変えない
function rearAt(rt) {
  const at = rt.flags.dp?.cur?.at;
  return at && Math.hypot(at.x - HONDA.x, at.z - HONDA.z) > 20 ? at : HONDA;
}

// 後藤又兵衛の討死（必ず）。鉄砲に撃たれ、麾下の兵に見取られる
function matabeiDown(rt, shot = false) {
  const F = rt.flags;
  if (F.matabei) return;
  // 12/25 04:50 UTC クラウド k13_domyoji の持ち主：act bot 0425 の二本は射撃と決まった時、本人が息のあるまま又兵衛の十四m に居たのに味方の刃が討った（名 味方1）。
  //   射撃の締めでも、本人が二十m 内で命と息が三割より多ければ、一度だけ十二秒待って本人の一太刀を待つ（その間も②の寄せで又兵衛が本人へ馬を寄せる・?k1225k13dd=0 で前）
  if (shot && !F.mbDefer && !/[?&]k1225k13dd=0\b/.test(globalThis.location?.search || '')) {
    const pu = rt.player?.u, pl = rt.player, v = rt.army.units.find((u) => u.alive && u.name === '後藤又兵衛');
    if (v && pu?.alive && pu.hp > pu.maxHp * 0.3 && (!pl.maxSta || pl.sta > pl.maxSta * 0.3) && Math.hypot(pu.pos.x - v.pos.x, pu.pos.z - v.pos.z) < 20) {
      F.mbDefer = true; rt.after(12, () => { if (!F.matabei && !rt.over) matabeiDown(rt, true); }); return;
    }
  }
  F.matabei = true;
  // 12/24 19:35 UTC 同じ持ち主：②の待ち（?k1224k13hw の heroWaitS）を残すと、討つと決めた片倉の実弾も床で止まり又兵衛が四百秒生き残った（act bot 1921）。果てると決めたら待ちを解く
  // 12/25 06:10 UTC 同じ持ち主：act bot 0029 で、片倉の「鉄砲、揃えて放て」の締めの後、又兵衛を倒したのは九m 先の味方の刃だった（army_combat.js:640・名 味方1）。
  //   K708 の撃ち手探しが近い順で刃の者を選んでいた。締めの又兵衛は、近くの伊達の鉄砲足軽を撃ち手に名指しし、十五秒の間は味方の刃・槍では床より下げない
  //   （本人の一撃は前のまま通る。十五秒を過ぎたら誰の当たりでも果てる＝段は止まらない。数と強さは同じ・?k1225k13go=0 で前）
  const K13GO = shot && !/[?&]k1225k13go=0\b/.test(globalThis.location?.search || '');
  const K13GW = !/[?&]k1225k13gw=0\b/.test(globalThis.location?.search || '');
  let gunSrc = null;
  if (K13GO) {
    const A = rt.army;
    F.mbGunUntil = A.time + 15;
    if (!A._k13go) {
      A._k13go = true;
      const base = A.heroFinishCap;
      A.heroFinishCap = function (t, amount, src) {
        // 12/25 14:05 UTC 同じ持ち主：act bot --mobile POSLOG 1356 で、射撃の締めの撃ち手が十五秒に撃てず、本人が又兵衛の二十m 余りに居るのに十六秒目に味方の刃（奥田忠次）が討った（名 味方1）。
        //   本人が二十五m 内で生きている間は、刃・槍の床をさらに十五秒延ばす（本人の一撃は前のまま通る・三十秒を過ぎたら誰の当たりでも果てる・?k1225k13gw=0 で前）
        const P = rt.player?.u, gw = () => K13GW && P?.alive && this.time < (F.mbGunUntil || 0) + 15 && Math.hypot(P.pos.x - t.pos.x, P.pos.z - t.pos.z) < 25;
        if (t?.name === '後藤又兵衛' && F.matabei && src && !src.isPlayer && src.team !== t.team && src.type !== 'gun' && amount > 0 && (this.time < (F.mbGunUntil || 0) || gw()))
          return Math.max(0, Math.min(amount, t.hp - t.maxHp * 0.15));
        return base.call(this, t, amount, src);
      };
    }
    const v0 = A.units.find((u) => u.alive && u.name === '後藤又兵衛');
    if (v0) {
      let bd = 98;
      for (const u of A.units) {
        if (!u.alive || u.gone || u.isPlayer || u.team === v0.team || u.type !== 'gun' || u.sidearm || u.mounted || u.fleeing || (u.gunAmmo ?? 20) <= 0) continue;
        const d = Math.hypot(u.pos.x - v0.pos.x, u.pos.z - v0.pos.z);
        if (d < bd && !A.allyInLine?.(u, v0, d)) { bd = d; gunSrc = u; }
      }
    }
  }
  for (const u of rt.army.units) if (u.alive && u.name === '後藤又兵衛') { if (u.heroWaitS > 1e6) { u.heroWaitS = 0; u.heroReach = undefined; } rt.army.kill(u, gunSrc || undefined); }
  rt.award((t) => { t.special = { label: '後藤又兵衛が小松山に果てた', pts: 40 }; }, '後藤又兵衛が討死した');
  // 見出しは共通の「後藤又兵衛が討たれた」の一枚だけ（二枚重ねない。五6）
  sfx('horagai', 0.7);
  // 本人や味方が先に討った時は、鉄砲と介錯で果てた事にしない。
  rt.after(1.5, () => rt.say('後藤の侍', shot
    ? '殿は鉄砲に……吉村が介錯つかまつった！　薄田殿はまだか、真田殿は！'
    : '殿が討たれた！　薄田殿はまだか、真田殿は！', 3.6));
  // 主を失った後藤勢は崩れる（頂の段を締める）
  // 11/18 クラウド kaito2（持ち主）：頂の段の共通の「新手」（後藤の名の無い組）も崩す。残ると又兵衛の討死の後も上限二百秒まで残兵待ちになった（act bot 728・787秒）
  const cur = rt.flags.dp?.i === 1 ? rt.flags.dp.cur?.groups || [] : [];
  for (const g of rt.army.groups) if (g.team === 1 && (/後藤/.test(g.name || '') || cur.includes(g)) && g.count) { g.noRout = false; g.morale = 0; }
  // 12/23 13:20 UTC クラウド k13_domyoji の持ち主：act bot 1305・1310 で又兵衛の討死（105・120秒）の後も、後藤又兵衛の手が十四人ほど残って
  //   頂の東で七十〜七十六秒斬り合い続け、任務札が〔済〕のまま段も変わらず（bot『行き先に着いても六秒なにも起きない』）。共通の K645（兵が二割を切るまで組は崩れない）で
  //   上の「主を失った後藤勢は崩れる」が効いていなかった。討死から二十秒は麾下が斬り合い、その後に背を向ける（winRout・数と強さは同じ・?k1223k13r=0 で前）
  if (!/[?&]k1223k13r=0\b/.test(globalThis.location?.search || '')) rt.after(20, () => {
    if (rt.over || rt.flags.dp?.i !== 1) return;
    for (const g of rt.army.groups) if (g.team === 1 && (/後藤/.test(g.name || '') || cur.includes(g)) && g.count && !g.routed) { g.noRout = false; g.morale = 0; g.winRout = true; }
  });
}

// 又兵衛は頂で待たず、山を西から東へ駆け下りて槍を入れる（史実：数度押し返し、最後は隊を二つに分けて突っ込んだ）
function matabeiCharge(rt) {
  // 早く又兵衛を討った時も、後に残った突撃の予約で敗走を取り消さない。
  if (rt.flags.matabei || rt.flags.ending || rt.over) return;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !/後藤/.test(g.name || '') || !g.count || g.routed ||
        g.order === 'retreat' || g.order === 'flee') continue;
    const p = rt.player.u.pos;
    // 石川へ下りた本人を追って西へ突撃せず、頂から東の斜面を押し返す。
    g.calm = false; g.order = 'attack'; g.seekRange = 35; g.aggro = 30;
    g.anchor = { x: Math.max(TOP.x, Math.min(SLOPE.x, p.x - 4)), z: Math.max(-16, Math.min(16, p.z)) };
  }
}

// 物語の射撃も実弾・硝煙・弾込めを共通の戦闘とそろえる。銃声だけでは成立させない。
function storyShot(rt, u, target) {
  if (u.reload || u.atk || u.cd > 0 || rt.army.allyInLine(u, target,
      Math.hypot(u.pos.x - target.pos.x, u.pos.z - target.pos.z))) return false;
  u.heading = Math.atan2(target.pos.x - u.pos.x, target.pos.z - u.pos.z);
  const fired = rt.army.fireGun(u, target);
  rt.army.startReload(u);
  rt.army.gunRotate(u);
  return fired;
}

// 片倉重綱の鉄砲が又兵衛を撃つ（伊達家の記録。胸を撃たれて家臣に介錯させた）。本人が先に討てばそれが手柄
function matabeiShot(rt) {
  const F = rt.flags;
  if (F.matabei || F.ending || rt.over) return;
  const v = rt.army.units.find((u) => u.alive && u.name === '後藤又兵衛');
  const p = rt.player.u.pos;
  const active = (u) => u.alive && !u.gone && !u.woundOut && !u.downed &&
    !u.noTarget && !u.fleeing && !u.rearWound;
  // 片倉本人の負傷や一組の鉄砲切れで止めず、伊達の生きた鉄砲兵が引き継ぐ。
  const groups = [F.katakura, F.date].filter((g) => g && !g.routed &&
    g.order !== 'retreat' && g.order !== 'flee');
  // 11/18 04:10 クラウド kaito2（持ち主）：射線の通る射手を待つ間に頂の段が百秒近く延びた（act bot：t78 の後も又兵衛が 255秒まで生き、本人は頂の二十歩内）。
  //   待ち始めて十二秒を過ぎたら、丘の遮りを問わず九十歩内の伊達の鉄砲で撃つ（射撃と硝煙は実弾のまま）。
  if (F.shotWaitFrom == null) F.shotWaitFrom = rt.t;
  // 12/25 00:20 UTC クラウド k13_domyoji の持ち主：act bot 2325 で又兵衛は命一割五分の床で十一秒、本人の二十二m 先に居たのに片倉の一斉射撃で果てた（名 味方1）。
  //   弱った又兵衛の三十m 内に命三割より多い本人が居る間は、射撃を三十秒まで待つ（その間に上の②の寄せで又兵衛が本人へ馬を寄せ、本人が自ら討てる。
  //   段の上限二百秒と締めは前のまま・数と強さは同じ・?k1225k13sw=0 で前）
  if (v?.alive && !/[?&]k1225k13sw=0\b/.test(globalThis.location?.search || '') && rt.player.u.alive && rt.player.u.hp > rt.player.u.maxHp * 0.3 &&
      v.hp < v.maxHp * 0.35 && Math.hypot(p.x - v.pos.x, p.z - v.pos.z) < 30) {
    if (F.k13swFrom == null) F.k13swFrom = F.k13swStart = rt.t;
    // 12/25 04:25 UTC 同じ持ち主：act bot 0413 三本とも又兵衛は待ちの三十秒の後に本人の九〜二十三m で味方に討たれた（名 味方1）。POSLOG で本人は百四十九〜百八十七秒
    //   息（sta）が二〜十一で退き（dpBack）続け、待ちの間に一太刀も入れられなかった。待ちは本人に息が三割ある秒だけ数え、息の無い間は延ばす
    //   （延ばすのは待ち始めから七十五秒まで・数と強さは同じ・?k1225k13sb=0 で前）
    const SB = !/[?&]k1225k13sb=0\b/.test(globalThis.location?.search || '');
    const pl = rt.player;
    if (SB && pl.maxSta && pl.sta < pl.maxSta * 0.3 && rt.t - F.k13swStart < 75) F.k13swFrom += 1;
    if (rt.t - F.k13swFrom < 30) { F.shotWaitFrom += 1; rt.after(1, () => matabeiShot(rt)); return; }
  }
  const relaxed = rt.t - F.shotWaitFrom >= 12;
  const ready = () => {
    if (!v?.alive || !rt.player.u.alive || Math.hypot(p.x - TOP.x, p.z - TOP.z) >= 32 ||
        Math.hypot(p.x - v.pos.x, p.z - v.pos.z) > 50) return null;
    for (const g of groups) {
      if (g.routed || g.order === 'retreat' || g.order === 'flee') continue;
      for (const u of g.units) if (active(u) && u.type === 'gun' && !u.sidearm && !u.mounted && (u.gunAmmo ?? 20) > 0 &&
          !u.reload && !u.atk && !(u.cd > 0) &&
          Math.hypot(u.pos.x - v.pos.x, u.pos.z - v.pos.z) <= (relaxed ? 90 : 60) &&
          (relaxed || (rt.army.coverBetween(u.pos, v.pos, u.team) > 0 && !rt.army.shotBlocked(u, v.pos))) &&
          !rt.army.allyInLine(u, v, Math.hypot(u.pos.x - v.pos.x, u.pos.z - v.pos.z))) return u;
    }
    return null;
  };
  // 二十八秒待っても撃てる射手がいなければ（味方が射線に並び続ける等）、本人が頂にいる時に物語の最期で締める。
  // 11/18 15:05 持ち主：本人が頂の三十二歩の外で残兵を追うと、この締めが来ずに頂の段が147秒（一戦479秒＝八分）まで延びた。四十五秒待てば本人の居場所を問わず締める。
  // 12/24 16:10 UTC クラウド k13_domyoji の持ち主：act bot 1338・1345 で又兵衛が本人の八十〜八十六m 先で果てた（名 味方1）＝四十五秒の締めが本人の居場所を問わず来ていた。
  //   四十五秒からは本人が又兵衛の五十m 内に来た時に締め、来なければ七十五秒で締める（段の上限は前のまま・?k1224k13sh=0 で前）
  const K13SH = !/[?&]k1224k13sh=0\b/.test(globalThis.location?.search || '');
  const waitT = rt.t - F.shotWaitFrom;
  const lateOk = K13SH ? (waitT >= 45 && v && Math.hypot(p.x - v.pos.x, p.z - v.pos.z) < 50) || waitT >= 75 : waitT >= 45;
  if (v?.alive && waitT >= 28 && rt.player.u.alive && (Math.hypot(p.x - TOP.x, p.z - TOP.z) < 32 || lateOk)) {
    rt.say('片倉重綱', 'あの黒の具足、又兵衛ぞ。鉄砲、揃えて放て！', 3);
    sfx('gun', 0.8);
    v.hp = 1; v.stagger = 1.2;
    rt.after(1.2, () => { if (!F.matabei && !F.ending && !rt.over) matabeiDown(rt, true); });
    return;
  }
  // 11/18 クラウド kaito2（持ち主）：射手を u.weapon で探していて一人も見つからず、片倉の一斉射撃が一度も起きなかった（頂が上限二百秒まで延びた訳）。u.type で探す。
  // 丘に射線を遮られた列を頂へ進める。姿を移さず、自分の足で登らせる。
  if (v?.alive && rt.t >= (F.shotRallyAt || 0)) {
    F.shotRallyAt = rt.t + 8;
    groups.forEach((g, i) => {
      g.calm = false; g.order = 'attack'; g.focus = null; g.seekRange = 28;
      g.anchor = { x: TOP.x + 12, z: TOP.z + (i ? 10 : -10) };
    });
  }
  // 時刻だけで見えない所の最期を済ませない。本人が頂へ寄り、片倉の隊が届くまで待つ。
  const shooter = ready();
  if (!shooter || !storyShot(rt, shooter, v)) {
    rt.after(1, () => matabeiShot(rt));
    return;
  }
  // 撃てる瞬間に実弾を放つ。下知の後に探し直すと、通常の攻撃・装填が先に始まり、
  // 射線の通る鉄砲兵がいても二秒四の待ち直しを繰り返してしまう。
  rt.say('片倉重綱', 'あの黒の具足、又兵衛ぞ。鉄砲、揃えて放て！', 3);
  if (v.alive) { v.hp = 1; v.stagger = 1.2; }
  rt.after(1.2, () => {
    if (F.matabei || F.ending || rt.over) return;
    // 射撃が成立した後は、射手の負傷や本人の一歩で着弾を取り消さない。
    matabeiDown(rt, true);
  });
}

// 伊達勢が国分を抜けて着く（片倉重綱の鉄砲隊が先手。政宗はその後ろの旗本の中）
// 12/12 13:05 UTC クラウド k13_domyoji の持ち主（K564・_k13_memcount MOBILE：②の四十六〜四十九秒に伊達の三組 五十五人が一度に着き、
//   待つ備の新手と重なって携帯の兵が 253〜258 と上限を越えた）：先手の片倉の鉄砲隊を先に、伊達勢の本隊と政宗の旗本を十秒遅れで着かせる
//   （史実も片倉が先手。数と強さは変えない。段の終わり〔onEnd・途中の保存から飛ぶ時〕は待たずに全部そろえる）
function datearrive(rt, now) {
  const F = rt.flags;
  if (!F.katakura) dateVan(rt);
  if (F.date) return;
  if (now) { dateMain(rt); return; }
  if (!F._dateMainQ) { F._dateMainQ = true; F._dateMainAt = rt.t + 10; rt.after(10, () => { if (!rt.over) dateMain(rt); }); }
}
function dateMain(rt) {
  const F = rt.flags;
  if (F.date) return;
  // 12/12 クラウド k13_domyoji の持ち主（全アカウント最優先・重さ）：三つの隊（32人・馬二頭）を一コマで作り、描かず・iPhone 横の真似で 102.6秒 のコマが 200ms
  //   （伊達勢 37・片倉 75・政宗の旗本 55ms）。名のある将だけ今のコマで立て、残りは共通の queue で一コマ二人ずつ（数・並び・立つ所は同じ）。?k1212k13=0 で前
  const q = (globalThis.window?.__apx?.k1212k13 === 0 || /[?&]k1212k13=0/.test(globalThis.location?.search || '')) ? {} : null;
  const Q = (v) => (q ? {} : { queue: v });
  F.date = allyGroup(rt, { ...Q(true), faction: 'tokugawa', name: '伊達勢', fixed: true, speed: 4.2, anchor: { x: TOP.x + 26, z: 12 }, facing: -Math.PI / 2, width: 14, aggro: 14, order: 'attack', seekRange: 90, noRout: true, dmgMult: 0.8 },
    dress([uS(5), uA(16), uG(8)], DATE));
  // 政宗は伊達勢の後ろ（前へは出ない）
  // 12/12 クラウド k13_domyoji の持ち主（重さ）：政宗の旗本は同じコマで名の将（馬つき）を二人作ると 93ms → 〇・二秒後の別のコマで立てる（?k1212k13=0 で前）
  const mkMasamune = () => {
    if (F.masamune || F.ending || rt.over) return;
    F.masamune = allyGroup(rt, { ...Q('rest'), faction: 'tokugawa', name: '伊達政宗の旗本', anchor: { x: TOP.x + 44, z: -20 }, facing: -Math.PI / 2, width: 8, aggro: 6, order: 'hold', noRout: true, fullStrength: true },
      dress([{ type: 'busho', n: 1, o: { name: '伊達政宗', invuln: true, horse: true, hat: 'kabuto', flag: 'date_hinomaru' } }, uS(7)], DATE));
    F.masamune.noFrontline = true;
    for (const u of F.masamune.units) if (u.alive && u.name && u.mounted) F.riders.push({ u, speed: u.speed, run: u.run, g: F.masamune });
  };
  if (q) mkMasamune(); else rt.after(0.2, mkMasamune);
  for (const [x, z] of [[TOP.x + 48, -28], [TOP.x + 30, 20]]) rt.scene.add(nobori(rt.world, x, z, 'date', 6));
  rt.say('伊達政宗', '片倉、前へ出よ。又兵衛を討ったなら、あとは野の戦じゃ', 3.8);
}
function dateVan(rt) {
  const F = rt.flags;
  const q = (globalThis.window?.__apx?.k1212k13 === 0 || /[?&]k1212k13=0/.test(globalThis.location?.search || '')) ? {} : null;
  F.katakura = allyGroup(rt, { ...(q ? {} : { queue: 'rest' }), faction: 'tokugawa', name: '片倉重綱の鉄砲隊', fixed: true, speed: 4.2, anchor: { x: TOP.x + 18, z: -14 }, facing: -Math.PI / 2, width: 12, aggro: 14, order: 'attack', seekRange: 90, noRout: true, dmgMult: 0.8, formation: 'line' },
    dress([{ type: 'busho', n: 1, o: { name: '片倉重綱', invuln: true, horse: true, hat: 'kabuto_m' } }, uS(3), uG(14)], DATE));
  for (const u of F.katakura.units) if (u.alive && u.name && u.mounted) F.riders.push({ u, speed: u.speed, run: u.run, g: F.katakura });
  rt.scene.add(nobori(rt.world, TOP.x + 22, -22, 'date', 6));
  rt.army.play('toki', { x: 70 * WD, z: 0 }, 1.2);
}

// 11/6 fix61（kaito 九1・九3・十1）：右上は①〜⑤（STAGES の五つ）を最初から全部並べ、済んだ物に印。両軍の兵の数の棒（徳川方 三万四千 対 豊臣方 一万八千六百・force）も上に常に出す。
//   徳川編の札（battleOrder）は今の一行だけなので、真田丸と同じく目標の札を重ねて置き換える。残りの時の字は出さない（三1）。
//   敵の▼は共通の印だけを使う。専用の字を重ねると同じ兵に二つ付いてしまう。
const BOARD_CSS = `
html:root body #hud#hud#hud.domyoji-goals #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud.domyoji-goals #armybar .clock { visibility:hidden !important; }
/* 顔が撮れるまで、隠した絵の幅だけが空の枠として残らないようにする。 */
html:root body #hud.domyoji-goals #jk-vit canvas[style*="visibility: hidden"] { display:none !important; }
/* 共通の battle-order は棒も隠すため、道明寺では両軍を左右に分けた一本だけ戻す。 */
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog #armybar#armybar .gauge.one {
 display:block !important; grid-column:1 / -1; width:100%; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.domyoji-goals :is(#armybar, #h-prog) { visibility:hidden !important; }
html:root body:has(#intro:not([hidden]) > .card) .field-names { visibility:hidden !important; }
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(340px, 38vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important; }
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog.goal-mode .pg-goals li { display:flex !important; flex-wrap:wrap; white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog.goal-mode .pg-goals li span { flex:1; min-width:0; }
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog.goal-mode .pg-goals li em:not(.tm) { display:block !important; }
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog.goal-mode .pg-goals li:not(.now) em { display:none !important; }
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog.goal-mode .pg-goals li:not(.now) { font-size:12px !important; line-height:1.3 !important; }
html:root body #hud#hud#hud.domyoji-goals #h-prog#h-prog.goal-mode .pg-goals h3 b { display:none !important; }`;
function goalBoard(rt) {
  const hud = rt.hud;
  if (!hud?.root || typeof document === 'undefined') return;
  hud.root.classList.add('domyoji-goals');
  const style = document.createElement('style');
  style.textContent = BOARD_CSS;
  document.head.appendChild(style);
  const progress = hud.progress;
  hud.progress = function (battle) {
    const out = progress.call(this, battle);
    if (battle === rt && this.prog && !rt.over) goalsTick(this.prog, rt);
    return out;
  };
  // 人数と棒は共通の updateArmy にそろえる。旧欄へも書くと人数が二重になる。
  // 戦の途中で上下に黒い帯を出さない（何もしていないのに映画の画面に替わる。九7）
  const cineFlash = hud.cineFlash, shotBars = hud.shotBars;
  hud.cineFlash = function () {}; hud.shotBars = function () {};
  const dispose = rt.dispose;
  rt.dispose = function () {
    hud.cineFlash = cineFlash; hud.shotBars = shotBars;
    hud.progress = progress;
    if (hud.prog) hud.prog.classList.remove('goal-mode');
    hud.root.classList.remove('domyoji-goals'); style.remove();
    return dispose.call(this);
  };
}

const k13_domyoji = {
  // 12/03 見張りの返しを止める（mem_guard.js の memGuardOff・関ヶ原の実機 rerun_1203b で返しの繰り返しが WebContent を伸ばしていた）
  memGuardOff: true,
  // 身の回りの合戦の跡（timeslip_field.js）。道明寺：五月初め（今の六月）の霧の朝。濡れた初夏の草、小松山の斜面の倒れた槍と旗
  timeslip: {
    wet: 0.4, dust: 0.2, trample: 0.3, debris: 0.45, arrows: 1, maxSlope: 0.3,
    grass: 0x7e9a4c, grassTints: [0xffffff, 0xe4ecc4, 0xc8d49c], grassH: 1.15, grassLift: 0.2, grassShape: 'blade', tallGrass: 1,
    flagColors: [0xe6dfcc, 0x24211e, 0x8e1f16],
  },
  spawn: { x: START.x - 4, z: START.z, heading: -Math.PI / 2 },
  // 12/07 クラウドわ K781（kaito「布陣図を変えるだけでなく実際の戦も変える」）：左右の翼（sayu_army.js）は、その日斬り合った後藤・薄田・明石・真田・毛利と
  //   水野・本多・松平忠明・伊達（片倉）の手を先に。国分の奥の峠の口にいて間に合わなかった松平忠輝の手と、本陣の旗本は二線に立つだけ（布陣図 docs/fujin/k13_domyoji.md）
  sayu: {
    first: /後藤|薄田|明石|真田|毛利|水野|本多|松平忠明|松倉|堀直寄|伊達|片倉/,
    still: (name) => /松平忠輝|忠輝|本陣|旗本|荷駄|伝令/.test(name),
  },
  // 12/23 02:20 UTC クラウド k13_domyoji の持ち主：K834 の広げ（×1.6）で行軍の道も百六m に延び、持ち場から斜面まで足すと二百m・六十五秒歩き通し（act bot 0208 の2本＝①の六十秒で本人は斜面の三十m 手前・敵0のまま①が締まり段1 討0）。
  //   道を始めの七十歩（広げる前の長さ）の六割に戻し、本人は下知（十四秒）の間に寄せ口へ着く。?k1223k13m=0 で前
  marchIn: { road: K1223M ? [[121 * WD, 4 * WD], [109 * WD, 4 * WD], [98 * WD, 4 * WD]] : [[164 * WD, 4 * WD], [128 * WD, 4 * WD], [98 * WD, 4 * WD]], facing: -1.5708 },   // 11/20 K474：始めを東へ七十歩下げ、西へ歩いて入る
  // 始まりの札：戦の名・年・味方対敵と両軍の数・二三行（kaito 五4）
  // 両軍の数は味方対敵の行に入れると一行に収まらず、豊臣方の数が次の行へ落ちた。本文の頭に書く
  introText: '徳川方 三万四千、豊臣方 一万八千六百。霧の朝、国分の口。小松山に先に出た後藤又兵衛を、水野勝成の先手と攻め上る。昼には誉田で、真田・毛利の寄せを伊達勢と受け止める。',
  goalEdgeArrow: false,  // 目標の人数は数え、討つ相手を指す画面の端の矢印だけ止める（五3・十八2）。
  goalSignTriangle: true, // 共通の行き先の印も、画面の端で矢印へ回さず▼のままにする。
  noGroundGuide: true,  // 守備範囲だけでなく共通画面の地面の輪も止め、行き先は頭上の▼にそろえる。
  keepBattleSigns: true, // 行き先の札を出している間も、名のある将の頭上の名を隠さない。
  // 専用の字を廃し、共通の▼を全員に一つずつ。行き先の札と重なる所だけ空ける。
  allVisibleFoeSigns: true,
  foeSignRange: 60, foeNearSignRange: 25, foeSignMinPixels: 26,
  // 11/19 クラウド kaito2（持ち主）⑥ 315秒 誉田の写真の悪い所②：石川の中の真田・毛利の手の頭上に赤い×が十数並び、兵より印が目立った。
  //   八尾・若江・三木と同じく、本人の四十m 内では本人を狙う敵と近い七人だけに印（四十m より遠い敵は旗と姿で見せる）。兵の数・斬り合いは変えない
  enemySignVisible: (rt, u) => {
    const me = rt.player.u, p = me.pos;
    const du = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
    if (du > 1600) return false;
    // 02:25 330秒の写真：本人を狙う奥の鉄砲の×がまだ十並んだ→狙う者も二十五m 内だけ（その外は近い七人に入れば出す）
    if (du < 625 && (u.target === me || u.atk?.target === me || u.swing?.target === me)) return true;
    if (rt._triT !== rt.t) {
      rt._triT = rt.t; const near = rt._triNear || (rt._triNear = new Set()); near.clear();
      const c = rt._triCand || (rt._triCand = []); c.length = 0;
      for (const v of rt.army.units) { if (!v.alive || v.team === me.team || v.team > 1 || v.isStruct || v.downed || v.woundOut) continue; const d = (v.pos.x - p.x) ** 2 + (v.pos.z - p.z) ** 2; if (d < 1600) c.push(d, v); }
      for (let k = 0; k < 7 && c.length; k++) { let bi = 0; for (let j = 2; j < c.length; j += 2) if (c[j] < c[bi]) bi = j; near.add(c[bi + 1]); c.splice(bi, 2); }
    }
    return rt._triNear.has(u);
  },
  // 通し四周目：目前の赤い印で本人と戦列を覆わない。遠くの読みやすさは残す。
  foeSignMaxPixels: 28, enemySignMaxPixels: 28,
  nameRange: 50,         // 水野・本多・片倉・又兵衛・薄田・真田の名を、組が見える所から出す（五2・九3）
  waitForPortrait: true, // 顔を覚えていない初戦でも黒い影を出さず、本人の顔が撮れてから表示する。
  // 11/19 K338（天王寺・岡山の物差し）：右上の地図を戻す。小松山・石川の河原・誉田の後続まで入る半径
  mapBack: true, mapRange: 170,
  noWake: true, noReserve: true, noTaishoRaid: true, noFarFill: true, noAheadFill: true,
  // 刃を受けた後の3秒は次の刃を通さない（三万四千の中で足軽一人に十秒で討たれない。kaito 十二3）
  meleeGrace: { rate: 1, burst: 1, interval: 3 },
  stageGoalsOnly: true,   // 目標は五つの段だけ（「敵を何人討つ」で埋めない。三1）
  goalsAllRows: true,     // 共通の札でも①〜⑤を作り、今の一つ以外も最初から並べる（九1・十1）
  goalVisibleRows: 5,     // 共通の札が実際に作る行数も五つにする（既定の一行では残りが消える）。
  nearbyAllySignLimit: 0, // 味方の頭上の白い輪は出さない（批評の五2）。敵の赤い▼と武将の名は残す。
  // 下知を待つ間も、先手が向かう小松山の斜面を示す（全戦の通し確認で開始直後の印が無かった）。
  missionPinFallback: true,
  missionPin(rt) {
    if (rt.flags.ending || rt.over) return null;
    if (!rt.flags.begun) return { x: SLOPE.x, z: SLOPE.z, r: 6, label: '小松山' };
    return undefined;
  },
  // 歩こうとした強さを覚える（動けなくなった時に抜け出す。BH8）。速さはそのまま返す
  playerVelocity(rt, vx, vz) { const F = rt.flags, q = F.pv || (F.pv = { x: 0, z: 0 }); F.want = Math.hypot(vx, vz); q.x = vx; q.z = vz; return q; },
  // 作り物の遠景の軍勢・奥の乱戦を出さない（kaito 11/3 AA・AF・AQ6）
  noDistantBattle: true, noFrontFill: true,
  // 豊臣の総大将 秀頼は大坂城、徳川の家康・秀忠は河内路。この場の総大将の討ち取りで勝ち負けを決めない
  taisho: { a: null, b: null },
  minutes: 7,
  world: {
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    seed: 1615506,
    time: 'morning',
    mist: true,
    // 濃い霧（後続が遅れた原因）：見通しは五十歩ほど。④の前に晴れる（update で fogFar・mistFar を戻す）
    fogFar: 20, mistFar: 40,
    groundHalf: Math.round(300 * WD),
    // 忠輝の本陣（東178）と大坂への退路（西240）を歩ける範囲に収め、端で旗本の列が潰れないようにする。
    moveLim: Math.round(260 * WD),
    mountainScale: 0.6,
    // 通し確認で白い丸丘に見えた山肌へ、既存の林床と土・下草の斑を使う。
    slopeForest: 0.65, patchyGround: true, stableSlopeGrain: true,
    paths: [ROUTE.slice(0, 5), ROUTE.slice(4)],
    // 石川（南から北へ）と大和川（北の端。国分の亀の瀬から西へ）。石川は大和川に入って終わる
    streams: [{ pts: [[ISHI_X + 2, 260 * WD], [ISHI_X - 4, 110 * WD], [ISHI_X, 0], [ISHI_X - 2, -80 * WD], [ISHI_X - 6, YAMATO_Z]], w: 12, depth: 0.75,
      // 12/05 07:30 UTC クラウド k13_domyoji の持ち主 ⑥：270秒の写真で石川が空を一面に映した灰色の縞の板に見えた（味方が渡る浅瀬）。
      //   初夏の澄んだ浅い川＝河原の石の透ける緑がかった茶の色・空の照り返しを弱める（八尾若江・須根と同じ形）
      waterColor: [0x6a7558, 0x33443a], waterSheen: 0.3 },
      { pts: [[70 * WD, YAMATO_Z - 14], [20 * WD, YAMATO_Z - 6], [ISHI_X - 6, YAMATO_Z], [-140 * WD, YAMATO_Z - 4], [-260 * WD, YAMATO_Z - 10]], w: 20, depth: 0.8 }],
    height,
    tint(x, z, h, c) {
      if (distToPolyline(x, z, ROUTE) < 3.4) { c.setRGB(c.r * 0.5 + 0.2, c.g * 0.5 + 0.17, c.b * 0.5 + 0.12); return; }
      // 石川の河原
      if (Math.abs(x - ISHI_X) < 10) { c.setRGB(c.r * 0.55 + 0.15, c.g * 0.55 + 0.14, c.b * 0.55 + 0.1); return; }
      // 誉田陵の空堀は湿った濃い草、墳丘は木の下の土
      { const kd = kofunDist(x, z); if (kd < 6) { const k = kd > 0 ? 0.6 : 0.75; c.setRGB(c.r * k, c.g * k + 0.02, c.b * k); return; } }
      // 河内の野は田と畑（初夏の青田）
      if (h < 4 && x < -20 * WD) { c.setRGB(c.r * 0.6 + 0.04, c.g * 0.7 + 0.14, c.b * 0.6 + 0.03); return; }
      // 小松山の斜面は土と下草（急な所ほど土の色）
      //   11/10 関所の写真：霧の中で白っぽいのっぺりした丘に見えた。明るく足すのをやめ、暗い土と下草の緑に寄せる
      if (h > 6 && x > -50 * WD && x < 80 * WD) { const k = Math.min(1, (h - 6) / 14); c.setRGB(c.r * (1 - 0.38 * k) + 0.07 * k, c.g * (1 - 0.34 * k) + 0.07 * k, c.b * (1 - 0.42 * k) + 0.025 * k); }
    },
    // 小松山の左右の裾（道から離れた所）には木を残す
    //   11/19 07:55 UTC クラウド kaito2（持ち主）⑥：120秒の写真で本人が斜面の南の縁（48,-28）で斬り合い、後ろの目と本人の間に杉の幹が三本立って画の半分を塞いだ。
    //   斜面の斬り合いは道から二十歩ほど横へ広がる→斜面の左右の林の縁を二十二歩→三十歩へ下げる（木の本数は変えない）
    clear: (x, z) => clearHondaLine(x, z) || kofunDist(x, z) > 0 && kofunDist(x, z) < 9 || HOUSES.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 7) || Math.hypot(x - HACHIMAN.x, z - HACHIMAN.z - 1) < 9 || distToPolyline(x, z, ROUTE) < 9 || (Math.abs(z) < 40 * WD && x > -160 * WD && x < 130 * WD && !(x > -40 * WD && x < 70 * WD && Math.abs(z) > 36 * WD)),
    //   12/05 クラウド持ち主 ⑥：90秒の写真で本人が斜面の南（43,-37）の林の中で斬り合い、杉の幹が画の真ん中を塞いだ→林の縁を三十→三十六歩・木立の芯を z ±42→±48 へ（本数は変えない）
    // 追加の木立も進路・川岸・持ち場を空ける。誉田の林が空地へ入り、手前の葉で列を隠していた。
    clearGroves: true,
    trees: 420,
    // 11/15 K268（mini司令塔「兵がまだ黒い塊で具足の札や色が見えない」）：天王寺（同じ大坂の陣・kaito 11/9「兵の色が暗すぎて黒い」）と同じ強さの面の補光
    unitCloudFill: 0.75,
    tufts: 2400,
    treeDensity: (x, z) => { const kd = kofunDist(x, z); if (kd > 0 && kd < 9) return 0; if (kd <= 0) return 1.4; if (distToPolyline(x, z, ROUTE) < 12) return 0; if (x > -40 * WD && x < 70 * WD && Math.abs(z) > 36 * WD) return 1.1; return Math.abs(z) > 50 * WD ? 1.1 : 0.15; },
    groves: [{ x: 90 * WD, z: -50 * WD, r: 18, n: 22, kind: 'sugi' }, { x: 80 * WD, z: 54 * WD, r: 18, n: 22, kind: 'sugi' }, { x: -110 * WD, z: 50 * WD, r: 14, n: 16 },
      // 本数は増やさず、左右の林を斜面まで寄せる。中央の登り道と頂の旗は空ける。
      { x: 16 * WD, z: -48 * WD, r: 10, n: 18 }, { x: 8 * WD, z: 48 * WD, r: 10, n: 18 }, { x: 44 * WD, z: -48 * WD, r: 8, n: 10 }, { x: -24 * WD, z: 48 * WD, r: 8, n: 10 }, { x: -6 * WD, z: -60 * WD, r: 16, n: 18 }, { x: 0, z: 62 * WD, r: 16, n: 18 }],
    fleeOut: (x, z, team) => (team === 1 ? x < -220 * WD : x > 240 * WD),
  },

  // 戦の途中の保存（battle_checkpoint.js・K363）：段の流れ（b_depth.js）の番号を段とし、飛ばした段の終わりの出来事（又兵衛の最期・伊達の着陣・薄田の最期）を音もなく起こして飛ぶ
  checkpointStep(rt) { const D = rt.flags.dp; return D && D.on ? D.i : -1; },
  resumeSteps: [1, 2, 3, 4, 5, 6].map((k) => [k, function (rt) {
    if (!rt.flags.begun) this.begin(rt);
    const D = rt.flags.dp;
    if (!D?.on) return;
    for (let j = D.i; j < k; j++) D.steps[j]?.resumeEnd?.(rt, D.mem, true);
    depthJump(rt, k);
    { const gi = [0, 1, 2, 2, 3, 3, 4][k]; rt.flags.goalI = gi; rt.obj('main', GOALS[gi], 'main'); }   // 右上の一行も今の段へ
  }]),

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; const F = rt.flags;
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    { const T = rt._tpl || (rt._tpl = {});   // 11/20 見回り④湧き出し：布陣の表の備（fujin_place）が使う装束の手本を先に置く（装束が覚えられる14秒まで備が立たず、本人の近くで急に現れた）
      T.E = T.E || { o: { team: 1, faction: 'toyotomi' }, list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }] };
      T.A = T.A || { o: { team: 0, faction: 'tokugawa' }, list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }] }; }
    F.ek = 0; F.ak = 0; F.ending = false; F.begun = false;
    // 12/23 09:15 UTC クラウド k13_domyoji の持ち主（act bot POSLOG 0849・0859・0905・0909＝本物の兵の上限150（K1303）で①の鉄砲組・備え・槍組が各二人ずつしか出ず、
    //   味方に触れると共通の『残り三人で退く』で三組とも退き、本人が斜面の三十m 手前で①が締まり段1 討0（四本とも）。今福・沢山と同じく、①②の後藤勢の一コマ二人ずつの残り（queueSpawn）は
    //   上限を越えても書いた人数まで出す（共通の capKeep・一度きり。数の書きは同じ・?k1223k13c=0 で前）
    yield 1; if (!/[?&]k1223k13c=0\b/.test(typeof location !== 'undefined' ? location.search : '')) { const A = rt.army, qs = A.queueSpawn;
      const KEEP = { '後藤勢の鉄砲組': 5, '後藤勢の鉄砲組の備え': 6, '後藤勢の槍組': 7, [MATA_G]: 8, '後藤勢の新手': 6 };   // 12/23 10:25 重さの帳 gate（+14%）で半ばへ
      if (qs && !A._k13Ck) { A._k13Ck = true; A.queueSpawn = function (g, list, done) { if (g && g.team === 1 && KEEP[g.name] && !g._k13Ck) { g._k13Ck = true; g.capKeep = KEEP[g.name]; } return qs.call(this, g, list, done); }; } }
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; yield* flagsK(rt);
    yield* tokuForces(rt);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    // 12/12 19 UTC クラウド k13_domyoji の持ち主（全アカウント最優先・重さ）：④の伊達の騎馬鉄砲（馬つきの鉄砲・伊達の旗と黒い具足）の一人目が
    //   馬上の胴と脚の形づくり（buildModel・seatLegs）で一コマ 30〜32ms。支度の間に同じ姿を一度作って形を温める（共通の prewarmSteps・姿・数・強さ・出る刻は同じ）。?apx k1212k13g で前
    if (!(typeof window !== 'undefined' && window.__apx?.k1212k13g)) yield* prewarmSteps(rt, [{ team: 0, o: { faction: 'tokugawa' }, list: [{ type: 'gun', n: 2, o: { horse: true, flag: 'date', armor: 0x24221f } }] },
      // 19:45 UTC 同じ持ち主：①の十三・八秒に出る後藤勢の鉄砲組の備えの騎馬（豊臣方）の一人目が毎回 10〜26ms。同じ家の騎馬も温める。?apx k1212k13g で前
      { team: 1, o: { faction: 'toyotomi' }, list: [{ type: 'cavalry', n: 2 }] },
      // 20:55 UTC 同じ持ち主：⑤の殿の『真田の騎馬』（赤い具足・真田の旗）を一コマで作る所 51ms（_f19 450秒・372.2秒 spawn 21ms）。同じ姿を温める。?apx k1212k13g で前
      { team: 1, o: { faction: 'toyotomi' }, list: [{ type: 'cavalry', n: 2, o: { flag: 'sanada', armor: 0x8e1f16 } }] }]);
    const n = RANKS[rt.G.rank].squad;
    yield 1; if (n) rt.makeSquad({ x: START.x - 4, z: START.z + 6 }, -Math.PI / 2, [{ kind: 'spear', n: Math.min(n, 12) }]);
    // 名のある将は馬上（BH2）。乗り手の足の速さを覚え、馬を失っても乗り直させる
    F.riders = [];
    for (const g of [F.mizuno, F.honda, F.tadaaki, F.matsukura]) for (const u of g.units) if (u.alive && u.name && u.mounted) F.riders.push({ u, speed: u.speed, run: u.run, g });
    // 始まりの札の後ろにも芦毛の白い馬を写さない（札の間は update が回らない）
    recoat(rt);
    // 使番の騎馬は setup の後に加わる（芦毛が札の後ろに白く写った）。始まりの札の間にも塗り直す
    yield 1; for (const ms of [0, 400, 1500]) rt.defer(ms, () => { if (rt.army && !rt.over) recoat(rt); });
    // 動けなくなった時に抜け出す（BH8）：歩こうとした向きを覚える
    F.want = 0; F.stillT = 0; F.goodPos = [];
    // 目標に名を挙げた敵将は、右上の目標・頭上の名で伏せない（「見えぬ敵の陣を物見する」に替えない。十1）
    for (const n of FOES) revealName(rt, n);
    rt.setPhase('brief');
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.obj('main', GOALS[0], 'main');
    goalBoard(rt);
    // 11/19 クラウド kaito2（持ち主）：写真の悪い所①＝誉田の野（守る段・広さ十六歩）のピンが、着いた後も斬り合いの真上で兵に重なる
    //   （共通は六歩まで寄らないと消えない）。誉田の野の内へ入ればピンを消し、離れれば出す（字や印は足さない）
    { const mk0 = rt.marker; rt.marker = function (id, pos, label, o = {}) { return mk0.call(this, id, pos, label, id === 'dp' && label === '誉田の野' && o.guideRadius == null ? { ...o, guideRadius: 16 } : o); }; }
    // 三万四千の味方の中で、主人公が足軽数人に囲まれて数十秒で討たれて戦が終わらない（kaito 十二3）：
    //   命が三割五分を切ったら、受ける傷を半分にする（その間に手勢と家臣が囲んで守る。keepUp）
    const P = rt.player, td = P.takeDamage;
    P.takeDamage = function (a, src) { return td.call(this, this.u.hp < this.u.maxHp * 0.35 ? a * 0.5 : a, src); };
    yield 1; rt.say('水野勝成', '松倉と奥田の先手が小松山で崩れかけておる。霧の中じゃ、すぐ助けに出る', 4.5);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.after(5, () => rt.say(nm(rt), '山の上は後藤又兵衛。ほかの隊は霧でまだ見えませぬ', 3.6));
    // 始めから味方の組が麓へ歩き出す（本人だけが丘に着いて一人に見えない）
    rt.after(2, () => {
      // 12/25 11:10 UTC クラウド k13_domyoji の持ち主（POSLOG_X 0811：①の五十〜百秒、松平忠明・本多・水野の足軽が四〜七人、本人の二・六m 内で的の無いまま詰まり、本人は速さ0で斬れなかった）：
      //   持ち場が本人の寄せ口（麓の真ん中・z≒SLOPE.z）に縦に並んでいた（-10・0・10・20）。本人の道の左右（±14・±24）へ分け、真ん中の幅二十八m を空ける（数・強さ・寄せる先は同じ・?k1225k13ln=0 で前）
      const LN = !/[?&]k1225k13ln=0\b/.test(globalThis.location?.search || '');
      const LZ = [-14, 14, -24, 24];
      [F.mizuno, F.mine, F.honda, F.tadaaki].forEach((g, i) => { if (g && g.count) { g.calm = false; g.order = 'attack'; g.seekRange = 45; g.anchor = LN ? { x: SLOPE.x + 14 + i * 3, z: SLOPE.z + LZ[i] } : { x: SLOPE.x + 14 + i * 4, z: SLOPE.z + (i - 1) * 10 }; } });
    });
    yield 1; rt.after(9, () => rt.say('水野勝成', '霧が晴れて大坂の後詰が着く前に、小松山を取る。かかれ！', 4));
    // K355（11/17 iMac n-look-face）：センゴク天正記11巻＝若い又兵衛は播磨から付いて来た者の一人（読んだ本の人の厚み。台詞は自分の言葉）
    rt.after(19, () => { if (!rt.over) rt.say('足軽', '又兵衛は播磨の出じゃ。若い頃から槍一本で名を上げた男よ。侮るな', 3.8); });
    // 11/21 クラウド kaito2（持ち主・K494 名場面）：前夜の陣で家康に「先駆けするな」と言い含められた勝成（五十二歳）が、自ら槍を取って小松山へ出た（通説・B）。前夜の言葉の受け
    rt.after(26, () => { if (!rt.over && !F.ending) rt.say('水野勝成', '大御所様は先駆けするなと仰せじゃった。……槍を持て。わしも出る！', 3.8); });
    yield 1; rt.after(13.5, () => this.begin(rt));
    jin13.install(rt, this);
  },

  begin(rt) {
    const F = rt.flags;
    if (F.begun) return;
    F.begun = true; F.t0 = rt.t;
    rt.setPhase('battle');
    sfx('horagai', 0.8);
    rt.after(1.2, () => sfx('taiko', 0.8));
    // 奥田忠次の討死（史実。後藤勢の最初の押しで）
    rt.after(16, () => {
      const o = F.matsukura && F.matsukura.units.find((v) => v.alive && v.name === '奥田忠次');
      if (o) {
        rt.army.kill(o, null);
        rt.say('松倉の足軽', '奥田殿が討たれた！　後藤の槍が下りて来る！', 3.4);
      }
    });
    const look = (list) => dress(list, TOYO);
    // fixedSpawn：段の敵は書いた所（頂・道明寺の野・誉田）から出る。見えない所を探して出すと、頂の又兵衛の組が石川の向こうに湧き、
    //   「頂で討て」の戦が川の中で起きた（11/7 描いて遊んだ写真）
    depthStart(rt, { fixedSpawn: true, faction: 'toyotomi', flag: 'toyotomi', armor: TOYO.armor,
      // 次の段へ並べ直す下知でも、退却と待ち伏せによる片倉隊の後退を取り消さない。
      // 誉田に着いた増援も守備を引き継ぐ。元の七隊が減った後に、新手が目前に
      // 三人以上いても「味方の列が来ない」と待ち続けない。本陣の旗本は動かさない。
      friends: () => [F.mizuno, F.mine, F.honda, F.tadaaki, F.matsukura, F.date, F.katakura,
        ...rt.army.groups.filter((g) => F.dp?.i >= 5 && g.team === rt.player.u.team &&
          (g.name === '新手の足軽' || g.name === '神保相茂の手' || g.name === '伊達の騎馬鉄砲'))].filter((g) =>
        g && g.count && !g.routed && g.order !== 'retreat' && g.order !== 'flee' &&
        !(g === F.katakura && rt.t < (F.pushedUntil || 0))),
      look, scale: 1.6, dmg: 0.62, botSeek: 45, mass: 0, backing: false,
      // 12/05 12:00 UTC クラウド k13_domyoji の持ち主（act bot --mobile 1本：④で毛利勝永の手の鉄砲に撃たれ続け命38のまま四秒の息継ぎ（手当て三割は傷の手当てで命は46）を経て⑤の殿の敵60の中へ入り415秒で倒れた）：
      //   立て直しの段で命を七割まで戻す（曳馬・箕輪と同じ restHp 0.7・敵の数と強さは変えない）
      restHp: 0.7,
      // 11/18 クラウド（持ち主・見回り五度「無傷で二十〜三十八人を討てる＝打ち返しが弱い」）：段の敵の攻めを 0.5 から全戦の既定 0.62 へ戻す。又兵衛の旗本 0.6 はそのまま
      // ①②は小松山の上で戦う：遊ぶ頭が逃げる後藤勢を追って西の斜面を石川まで下りない（味方から離れて一人で討たれた。11/7）
      // 12/25 08:00 UTC クラウド k13_domyoji の持ち主（act bot --mobile 描かず POSLOG 0749 二本：①の百二十秒、本人は斜面の麓（75,4）で止まり討0〜3・段は上限で締まった）：
      //   共通の遊ぶ頭（depthBot0）は高さの差が三m 内の敵しか探さず、斜面の上手に並ぶ後藤の鉄砲組・備えを見ないまま麓で待っていた（人は登って斬る）。
      //   ①②の間、三m 内に敵がいなければ、段の組の生きた兵の一番近い者（四十五m 内・高さを問わない）へ登る。遊び手の側だけ・敵の数と強さは変えない。?k1225k13bs=0 で前
      botSteer: (b, inp) => { const D = b.flags.dp, u = b.player.u; if (D && D.i <= 1 && u.pos.x < TOP.x - 16) { b.player.yaw = Math.atan2(TOP.x + 6 - u.pos.x, TOP.z - u.pos.z); inp.k.add('KeyW'); return; }
        if (K1225BS && D && D.i <= 1 && D.cur?.s.kind === 'fight' && u.alive) {
          let best = null, bd = 45, near = false;
          for (const g of D.cur.groups || []) for (const o of g.units) {
            if (!o.alive || o.fleeing || o.woundOut || o.noTarget || o.invuln || o.isStruct) continue;
            const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
            if (d < 4 && Math.abs(o.pos.y - u.pos.y) < 3) near = true;
            if (d < bd) { bd = d; best = o; }
          }
          if (!near && best && bd > 3) { b.player.yaw = Math.atan2(best.pos.x - u.pos.x, best.pos.z - u.pos.z); inp.k.add('KeyW'); }
        } } }, [
      // ① 小松山の東の斜面（撃ち下ろす鉄砲組と、駆け下りる槍）
      DP.fight({ at: SLOPE, title: '小松山', sub: '斜面に後藤勢の鉄砲組が並ぶ', obj: GOALS[0], max: LIMIT[0], noRefill: true,
        say: [['足軽', '山の上から撃ち下ろしてくる！　身を低うせよ']],
        // 11/18 cloud-31：一つの組に槍・侍・鉄砲を混ぜると、前に立つ味方の槍に射線を塞がれ（待ちの95%）、段1の六十秒で発砲3だった。
        //   鉄砲を斜面の前に並べ、槍と侍はその後ろ（上手）に置く。数は同じ
        foes: () => [keep('後藤勢の鉄砲組', SLOPE, [uG(9)], { dx: -12 }), keep('後藤勢の鉄砲組の備え', SLOPE, [uS(3), uA(8)], { dx: -22, seek: 16 })],
        later: [{ get t() { if (K1223W && k13Far(rt, 40) && rt.t < 75) return 999; const g = rt.army.groups.find((x) => x.team === 1 && x.name === '後藤勢の鉄砲組'); return g && (g.routed || g.count <= 6) ? 16 : 30; },   // 12/23 08:55 持ち主：本人が斜面の四十m 外の間は槍組を出さない（下の K1223W）
            // 11/18 05:55 持ち主：鉄砲組が三十三秒ほどで崩れ、槍の来る四十四秒まで印が消えて本人が麓へ戻った（act bot の段1 討ち取り0・敵0人の十秒）→崩れたらすぐ槍が駆け下りる
          say: ['後藤の侍', '押し返せ！　山を下りて槍を入れよ'], foes: () => [keep('後藤勢の槍組', SLOPE, [uS(3), uA(10)], { dx: -12, dz: 10, dmg: 0.75, hunt: true, noRout: 18 })] }],   // 11/18 09:05 持ち主：槍組が出て十秒ほどで味方の大勢に崩され、段1 の本人の討ち取り0（act bot 3回中2回）→十八秒は崩れずに本人と斬り合う   // 11/18 クラウド持ち主：駆け下りる槍は本人を狙う（act bot 七分で受けた傷0＝味方の大勢が先に組み合い、刃が本人へ届かなかった）
        reward: '小松山の斜面を破った' }),
      // ② 頂の後藤又兵衛（孤立しても侍衆が固く守る。必ず討たれる）
      DP.fight({ at: TOP, title: '後藤又兵衛', sub: '後続は霧で遅れ、小松山の頂は孤立している', obj: GOALS[1], max: 200, limit: 200, noRefill: true,   // 11/18 持ち主：上限200秒（又兵衛の討死の後も、本人が頂の三十二歩の外で残兵を追うと 247・305秒まで延びた）
        say: [['後藤又兵衛', '薄田も真田も遅れたか。ならば我が手で、この山を墓所とする！'], ['足軽', '黒の甲冑、又兵衛じゃ！　侍衆が固めておる！']],
        foes: () => [keep(MATA_G, TOP, [{ type: 'busho', n: 1, o: { name: '後藤又兵衛', horse: true, hat: 'kabuto' } }, uS(10), uA(8), uG(5)], { dx: -6, morale: 100, noRout: 120, dmg: 0.6 })],   // 0.8 では十秒で命が四割まで減った（11/7 の遊び。十二3）
        later: [
          // 又兵衛は頂で待たず、隊を率いて東の斜面へ駆け下りる（何度も押し返した）
          { t: 14, if: () => !F.matabei, say: ['後藤又兵衛', '下りて突き崩す！　我に続け！'], foes: () => { matabeiCharge(rt); return []; } },
          { t: 30, if: () => !F.matabei, say: ['後藤の侍', '殿をお守りせよ！　一歩も退くな！'], foes: () => [keep('後藤勢の新手', TOP, [uS(3), uA(9), uG(3)], { dx: -10, dz: 10, dmg: 0.6 })] },   // 頂の西の縁から（西の斜面の下に出すと、追った本人が石川の岸で一人になった）
          { t: 40, say: ['水野勝成', '伊達の鉄砲が着いた。撃ち込め！'], foes: () => { datearrive(rt); return []; } },
          { t: 52, foes: () => { matabeiCharge(rt); return []; } },
          // 史実：又兵衛は伊達の鉄砲に撃たれて果てた。本人が討てなくても、時が来れば物語は進む（二5）
          { t: 78, foes: () => { matabeiShot(rt); return []; } },
        ],
        // 四十秒より早く頂を破っても、誉田で並ぶ伊達勢の到着を飛ばさない。
        onEnd: (rt2) => { matabeiDown(rt2); datearrive(rt2, true); } }),
      DP.rest({ dur: 6, heal: 0.6, say: [['水野勝成', '又兵衛は討った。息を整えよ。石川の向こうに薄田の旗じゃ']] }),
      // ③ 石川を渡り、道明寺の野で薄田兼相を討つ（史実で討死）
      DP.fight({ at: NOGAWA, title: '薄田兼相', sub: '誉田八幡から出た薄田の手が、石川の西の道明寺に着く', obj: GOALS[2], max: LIMIT[3], limit: 88, noRefill: true,   // 11/19 07:12 UTC 持ち主：本人が③の四十五秒で薄田へ着くようになり（新手を石川の西へ）一戦が 428〜445秒→上限 100→88秒
        // 05:15 120→100秒（一戦が450〜463秒と七分を越えた・③が126秒）。 11/18 持ち主：上限150秒（今日の act bot で204秒・七分の上限まで残兵待ちが続いた）→04:15 120秒（一戦が451・498秒と七分を越えた。③が156秒の回あり）
        say: [['足軽', '薄田隼人の旗じゃ！　川の向こうから来るぞ！']],
        foes: () => [keep('薄田兼相の手', NOGAWA, [{ type: 'busho', n: 1, o: { name: '薄田兼相', horse: true, hat: 'kabuto_g' } }, uS(6), uA(12), uG(4)], { dx: -26, dz: -6, noRout: Infinity })],
        // 11/17 K355 クラウド k365-cloud-42（『大坂御陣覚書』ほかの伝え：冬の陣の博労淵の砦は、守将の薄田が留守の間に落ち、「橙武者」と笑われた）
        later: [{ t: 12, say: ['水野の侍', '冬の陣で砦を空けて落とされ、橙武者と笑われた薄田よ。今日は死ぬ気で来るぞ'], foes: () => [] },
          { t: 20, if: (rt2) => rt2.army.units.some((u) => u.name === '薄田兼相' && u.alive), say: ['薄田兼相', '冬の恥は、この野で雪ぐ。薄田隼人、一歩も退かぬ！'], foes: () => [] },
          { t: 35, say: ['足軽', '山川賢信と明石全登の手じゃ！　霧の中から！'], foes: () => [keep('山川賢信・明石全登の手', NOGAWA, [{ type: 'busho', n: 1, o: { name: '明石全登', invuln: true, horse: true, hat: 'kabuto_m' } }, { type: 'busho', n: 1, o: { name: '山川賢信' } }, uS(1), uA(10), uG(3)], { dx: -22, dz: 12 })] },   // 11/18 15:25 持ち主：dx-34 では本人の六十七歩先に出て着くまで二十秒余り、③が毎回上限百秒で締まり十三人が残った（描かずの通し）。霧の縁の四十八歩へ
          // 11/18 08:55 クラウド kaito2（持ち主・定時）：act bot で薄田が本人の三十歩先に立ったまま上限まで生き、onEnd で討死（本人の討ち取り0・名0）。
          //   史実の兼相は名乗って徳川の中へ斬り込んだ。名乗りの後、本人が六十歩内なら手勢ごと本人へ寄せる（数と強さは変えない）。
          { t: 24, if: (rt2) => rt2.army.units.some((u) => u.name === '薄田兼相' && u.alive), foes: () => {
            const v = rt.army.units.find((u) => u.name === '薄田兼相' && u.alive), P = rt.player.u;
            if (v?.group && !v.group.routed && P?.alive && P.hp >= P.maxHp * 0.5 && Math.hypot(P.pos.x - v.pos.x, P.pos.z - v.pos.z) < 150) {   // 手負いの本人には手勢を集中させない。
              v.group.focus = P; v.group.order = 'attack'; v.group.focusMeFirst = true; v.group.focusMeRange = 40;   // 11/18 16:55 持ち主：味方と斬り結んだまま二十歩先に百秒立ち、onEnd で討死（本人の名0・2回続けて）→味方を振り切って本人へ
              if (rt.flags._hunter && rt.flags._hunter !== v.group) { rt.flags._hunter.focus = null; rt.flags._hunter = null; }
            }
            return []; } },
          // 11/18 クラウド kaito2（持ち主）：act bot 8回とも薄田が上限百五十秒まで生き残り、③は毎回百五十秒で締まった。
          //   史実の兼相は大勢に囲まれ奮戦の末に討たれた。七十五秒で手負いにし、（11/29 10:25 UTC クラウド k13_domyoji の持ち主・K582 一戦4〜7分：act bot --mobile で③が132秒・一戦684〜721秒→手負いを六十→四十五秒、討死の後の締めを十五→十秒。③の上限 limit は checkedStep が Infinity にするので効かない＝段は兼相の討死で締まる）近い味方の組を二つまで兼相へ向ける（本人が先に討てば手柄）。
          { t: 45, if: (rt2) => rt2.army.units.some((u) => u.name === '薄田兼相' && u.alive), say: ['水野の侍', '薄田は手負いぞ！　囲んで討ち取れ！'], foes: () => {
            const v = rt.army.units.find((u) => u.name === '薄田兼相' && u.alive);
            if (v) {
              v.hp = Math.min(v.hp, Math.round(v.maxHp * 0.4)); v.lastStand = true;   // 深手でも後ろへ下がらない（army_think）
              // 11/18 04:55 クラウド kaito2（持ち主）：act bot は名のある将を本人が一度も討てなかった（薄田は本人の六歩先で味方に討たれる）。
              //   本人が三十五歩内なら、手負いの兼相は手勢ごと本人へ斬り込む（死ぬ気の突撃）。味方は向けず、本人が受けて討つ場を作る。
              const P = rt.player.u;
              if (P?.alive && P.hp >= P.maxHp * 0.5 && v.group && !v.group.routed && Math.hypot(P.pos.x - v.pos.x, P.pos.z - v.pos.z) < 90) {
                v.group.focus = P; v.group.order = 'attack'; v.group.focusMeFirst = true; v.group.focusMeRange = 40;
                if (rt.flags._hunter && rt.flags._hunter !== v.group) { rt.flags._hunter.focus = null; rt.flags._hunter = null; }
                return [];
              }
              const c = { x: 0, y: 0, z: 0 };
              const near = rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && !g.routed && g.count && g.order !== 'retreat' && g.order !== 'flee')
                .map((g) => { g.center(c); return [g, Math.hypot(c.x - v.pos.x, c.z - v.pos.z)]; }).filter((e) => e[1] < 45).sort((a, b) => a[1] - b[1]).slice(0, 2);
              for (const [g] of near) { g.calm = false; g.order = 'attack'; g.focus = v; }
            }
            return []; } },
          // 11/18 17:05 持ち主：本人を的にしても兼相の手は持ち場（anchor）に留まり、二十二歩先で百秒立って onEnd で討死（act bot 3回続けて名0）。
          //   的が本人の間は、持ち場ごと本人の方へ寄せる（十歩ごと・味方の数と強さは変えない）
          ...[32, 42, 52, 66, 76].map((t) => ({ t, if: (rt2) => rt2.army.units.some((u) => u.name === '薄田兼相' && u.alive), foes: () => {
            const v = rt.army.units.find((u) => u.name === '薄田兼相' && u.alive), P = rt.player.u, g = v?.group;
            if (g && g.anchor && !g.routed && g.focus === P && P?.alive) {
              const dx = P.pos.x - g.anchor.x, dz = P.pos.z - g.anchor.z, d = Math.hypot(dx, dz);
              if (d > 6 && d < 150) { const k = Math.min(1, (d > 60 ? 20 : 12) / d); g.anchor = { x: g.anchor.x + dx * k, z: g.anchor.z + dz * k }; }
            }
            return []; } })),
          // 11/18 19:50 UTC クラウド kaito2（持ち主）：act bot で兼相がまだ本人の二十四歩先に立ったまま上限に掛かり、onEnd で討死（筋書きの死）。
          //   上限の十四秒前、生きていて本人が六十歩内なら、深手の兼相は持ち場ごと本人の前へ出て最後の斬り込み（一太刀で倒れる深手）
          { t: 86, if: (rt2) => rt2.army.units.some((u) => u.name === '薄田兼相' && u.alive), say: ['薄田兼相', 'この首、取れるものなら取ってみよ！'], foes: () => {
            const v = rt.army.units.find((u) => u.name === '薄田兼相' && u.alive), P = rt.player.u, g = v?.group;
            if (v && g && !g.routed && P?.alive && Math.hypot(P.pos.x - v.pos.x, P.pos.z - v.pos.z) < 90) {
              v.hp = Math.min(v.hp, Math.max(1, Math.round(v.maxHp * 0.12))); v.lastStand = true;
              g.focus = P; g.order = 'attack'; g.focusMeFirst = true; g.focusMeRange = 60; g.anchor = { x: P.pos.x, z: P.pos.z };
              if (rt.flags._hunter && rt.flags._hunter !== g) { rt.flags._hunter.focus = null; rt.flags._hunter = null; }
            }
            return []; } },
          // 11/18 21:20 UTC クラウド kaito2（持ち主）：act bot で兼相が本人の十七〜二十二歩まで来たまま上限に掛かり onEnd で討死（本人の名0）。
          //   兼相が生きていて本人の六十歩内なら、上限八十八秒の前に最後の斬り込みを続ける。
          //   九十六秒では未処理の寄せが上限後の討死処理を塞ぎ、待ち時間が必ず延びる。
          { t: 80, if: (rt2) => rt2.army.units.some((u) => u.name === '薄田兼相' && u.alive), foes: () => {
            const v = rt.army.units.find((u) => u.name === '薄田兼相' && u.alive), P = rt.player.u, C = rt.flags.dp?.cur;
            if (v && C?.s && v.group && !v.group.routed && v.group.order !== 'retreat' && v.group.order !== 'flee' && P?.alive && Math.hypot(P.pos.x - v.pos.x, P.pos.z - v.pos.z) < 60) {
              v.lastStand = true; v.hp = Math.min(v.hp, Math.max(1, Math.round(v.maxHp * 0.12)));
              if (v.group) { v.group.focus = P; v.group.order = 'attack'; v.group.anchor = { x: P.pos.x, z: P.pos.z }; }
            }
            return []; } },
        ],
        // 上限で段が締まった時も、薄田は史実どおり道明寺の野で討死する（生きたまま次の段へ持ち越さない）
        // 21:30 持ち主：act bot で本人が兼相に傷を負わせ九〜二十二歩で斬り合う間に上限が来て、筋書きの死が「他」になった→本人が傷を負わせ二十五歩内なら本人の手柄
        onEnd: (rt2) => { const P = rt2.player.u; for (const u of rt2.army.units) if (u.alive && u.name === '薄田兼相') rt2.army.kill(u, (P?.alive && (u.heroDmg || 0) > 0 && Math.hypot(P.pos.x - u.pos.x, P.pos.z - u.pos.z) < 25) ? P : undefined); },
        reward: '道明寺の野で薄田兼相の手を破った' }),
      DP.rest({ dur: 6, heal: 0.3, fn: () => { rt.world.setTime?.('day'); this.dateToHonda(rt); },
        banner: ['真田信繁・毛利勝永が着く', '霧が晴れ、誉田の野に赤い旗が並ぶ'],
        say: [['伊達政宗', '真田が来た。誉田で鉄砲を並べて迎える。片倉、前へ！'], ['水野勝成', '遅れて着いたが、数は一万を越える。気を抜くな']] }),
      // ④ 誉田の鉄砲戦（伊達の片倉隊と並ぶ。真田の待ち伏せで伊達勢は一度押し戻される）
      DP.hold({ at: HONDA, dur: 60, r: 16, title: '誉田の戦い', sub: '伊達勢と真田・毛利が鉄砲を撃ち合う', label: '誉田の野', obj: GOALS[3], noRefill: true, limit: 85,   // 05:15 撃ち合い70→60秒・上限95→85秒（一戦を七分の内へ）。 11/18 持ち主：撃ち合いの70秒の後、討てない信繁・勝永の手の残りを待って197秒まで延びた→04:30 毎回上限110で締まり一戦が七分を越えたので95秒
        say: [['片倉重綱', '放て！　撃ち続けよ。弾が尽きるまで野を渡らせるな！']],
        waves: [
          // 12/24 23:30 UTC クラウド k13_domyoji の持ち主（21:05 の【未】：act bot 2020・2025 の POSLOG で④の始めの五十〜八十秒、本人は誉田へ歩くだけで
          //   毛利・真田は誉田の西で伊達の列と撃ち合い本人の前に来ず④の討1〜2）：史実の毛利勝永の手は誉田で槍を入れて押した。本人が誉田から五十歩より遠ければ、
          //   毛利の手の侍と足軽（十四人）を鉄砲・将と別の組にして、誉田の東の口から本人へ寄せる（兵の数・強さ・列は同じ・?k1224k13mh=0 で前）
          { t: 4, say: ['足軽', '毛利の手じゃ！　鉄砲を揃えて来る！'], foes: (rt2) => {
            const MB = { type: 'busho', n: 1, o: { name: '毛利勝永', invuln: true, horse: true, hat: 'kabuto_m' } };
            const P = rt.player?.u;
            if (/[?&]k1224k13mh=0\b/.test(globalThis.location?.search || '') || !P?.alive || Math.hypot(P.pos.x - HONDA.x, P.pos.z - HONDA.z) < 50)
              return [keep('毛利勝永の手', HONDA, [MB, uS(4), uA(10), uG(8)], { dx: -40, dz: 14, noRout: 30, capKeep: ck13(14) })];
            return [keep('毛利勝永の手', HONDA, [MB, uG(8)], { dx: -40, dz: 14, noRout: 30, capKeep: ck13(5) }),
              keep('毛利の槍', HONDA, [uS(4), uA(10)], { dx: 4, dz: 10, noRout: 50, hunt: true, capKeep: ck13(9) })];
          } },
          // 真田は誉田陵の堀と土手に折り敷いて伏せ、片倉の寄せを引きつけて一斉に撃つ。伊達勢は一度押し戻される
          { t: 22, say: ['真田信繁', '折り敷け。引きつけて撃て。まだじゃ……'], foes: () => { rt.after(1.5, () => this.datePushed(rt)); return [keep('真田信繁の手', HONDA, [{ type: 'busho', n: 1, o: { name: '真田信繁', invuln: true, horse: true, ...SANADA } }, ...dress([uS(5), uA(10), uG(8)], SANADA)], { dx: -18, dz: 34, noRout: 30, dmg: 0.6, capKeep: ck13(14) })]; } },
          // 11/18 22:50 UTC クラウド kaito2（持ち主）：act bot で④の討ち取りが0（真田・毛利は野の向こうから撃つだけで本人の槍が届かない）。
          //   史実：真田は一斉射撃で伊達勢を押し戻した後、槍を入れて追い崩した。一斉射撃の後、真田の槍（十人）が本人へ突き掛かる
          { t: 34, say: ['真田信繁', '今ぞ、槍を入れよ！'], foes: () => [keep('真田の槍', HONDA, dress([uS(2), uA(8)], SANADA), { dx: -18, dz: 18, dmg: 0.6, hunt: true, capKeep: ck13(10) })] },
        ],
        reward: '誉田で真田・毛利の寄せを止めた' }),
      // 11/21 08:00 UTC クラウド kaito2（持ち主・K582 関所）：携帯の act bot が 361秒（⑤）で討死（侍の傷120）。④の真田の槍で手負いのまま、
      //   息を継ぐ間なく⑤の殿（十九人＋槍十人）に入っていた。史実も誉田の撃ち合いは昼過ぎに膠着し、両軍が睨み合った後に豊臣方が退いた。
      //   ④と⑤の間に四秒の息継ぎ（手当て三割・敵の数と強さは変えない）
      DP.rest({ dur: 4, heal: 0.3 }),
      // ⑤ しんがり（信繁・勝永は討てず、大坂へ退く）
      // 11/19 03:20 UTC クラウド kaito2（持ち主）：act bot 5回に4回、終わりの札に「真田の殿を押し返せ〔失〕」。POSLOG で本人は誉田の野の七十歩手前（-69,-28）で⑤に入り、
      //   持ち場を本人へ寄せる波（t1）は列が揃って時計が回ってから＝五十秒後にしか来ず、持ち場の内の刻（inT）が五秒で〔失〕。段の始めに持ち場を決める
      DP.hold({ at: (rt) => { const P = rt.player?.u; if (!P?.alive) return HONDA; const dx = HONDA.x - P.pos.x, dz = HONDA.z - P.pos.z, d = Math.hypot(dx, dz); return d > 40 ? { x: P.pos.x + dx / d * 20, z: P.pos.z + dz / d * 20 } : HONDA; }, dur: 35, r: 16, title: '大坂へ退く', sub: '信繁の殿が、追う者を斬り払う', label: '誉田の野', obj: GOALS[4], noRefill: true, limit: 62,   // 11/18 05:50 夜50-46：80→62（act bot で毎回八十秒まで延びた・③④の05:15 の直しと合わせ 377〜405秒）。 11/18 持ち主：殿の35秒の後、列の揃い待ちで209秒まで延びた（act bot）
        say: [['足軽', '八尾・若江で木村重成殿が討たれたと！　豊臣方が退き始めた！']],
        waves: [
          // 退く豊臣方が誉田の村の民家に火を放つ（史実。夕暮れの煙の中の殿）
          { t: 1, foes: () => {
            this.burnVillage(rt);
            // 12/05 12:20 UTC クラウド k13_domyoji の持ち主（act bot --mobile 7本に2本：⑤の十五〜四十秒、布陣の表の『豊臣の後詰』の足軽（一突き20）と殿の鉄砲に囲まれ倒れた）：
            //   史実は八尾・若江の敗報で豊臣方が誉田から大坂へ一斉に退き、信繁の手だけが殿に残った。⑤の始めに後詰の備を大坂へ退かせる（兵の数は消さず、西の端で抜けるまで旗の列が退いて見える）
            for (const g of rt.army.groups) {
              if (g.team !== 1 || !g.count || g.routed || g.order === 'flee' || g.order === 'retreat' || !/^豊臣の後詰/.test(g.name || '')) continue;
              g.noRout = false; g.calm = false; g.focus = null; g.onArrive = null;
              g.order = 'retreat'; g.dest = { x: -240 * WD, z: 40 * WD }; g.aggro = 0;
              // 12/05 14:30 UTC クラウド k13_domyoji の持ち主：act bot（描かず --mobile）5本に1本、⑤の十秒で退く『豊臣の後詰 5 二』の鉄砲が十二歩から本人の背へ撃ち（21・11）、
              //   殿の鉄砲と重なって418秒で倒れた。退く備は振り返って撃たない（fire=false と focusOnly＝近間の本人への撃ち（closeShot）も止める。数は変えない）
              g.fire = false; g.focusOnly = true;
              for (const v of g.units) if (v.alive && v.target === rt.player.u) { v.target = null; v.aiT = 0; }
            }
            // 11/18 18:30 UTC クラウド kaito2（持ち主）：act bot で⑤が〔失〕3回に2回＝本人が誉田の野の四十六歩の外（道明寺の野の側）で④を終え、
            //   殿は誉田の西四十歩に出て本人と出会わず、段が上限で締まった。殿は追う者を斬り払いに来た（史実）。本人が遠ければ、持ち場（と行き先のピン）を本人から誉田へ二十歩の所へ移す
            const C = rt.flags.dp?.cur, P = rt.player?.u;
            if (C && C.at && P?.alive) {
              const dx = C.at.x - P.pos.x, dz = C.at.z - P.pos.z, d = Math.hypot(dx, dz);
              if (d > 40) { C.at = { x: P.pos.x + dx / d * 20, z: P.pos.z + dz / d * 20 }; C.goal = C.at; rt.marker('dp', C.at, '誉田の野', { h: 3 }); }
            }
            return []; } },
          { t: 4, say: ['真田信繁', '関東勢百万と候え、男は一人もなし。引け、秀頼様の城を守る'], foes: () => [keep('真田の殿', rearAt(rt), dress([uS(4), uA(10), uG(5)], SANADA), { dx: rearAt(rt) === HONDA ? -40 : -24, dz: 0, dmg: 0.6, hunt: true, capKeep: ck13(12) })] },   // 殿は追う本人を斬り払いに来る（史実の殿の逆襲）
          { t: 12, say: ['足軽', '村に火を掛けて退いて行く！　煙で前が見えぬ！'], foes: () => [] },
          // 11/18 21:20 UTC クラウド kaito2（持ち主）：act bot 4回で⑤の討ち取りが 0・0・1・1（殿の十九人は誉田の西四十歩から来て、半ばは鉄砲で撃つだけ）。
          //   殿の槍の二の手（十人）が煙の中から本人の寄った誉田の西二十歩へ斬り返して来る（信繁の殿が追う者を幾度も斬り払った）
          { t: 14, foes: () => [keep('真田の殿の槍', rearAt(rt), dress([uS(2), uA(8)], SANADA), { dx: rearAt(rt) === HONDA ? -20 : -14, dz: 6, dmg: 0.6, hunt: true, capKeep: ck13(8) })] },
        ],
        reward: '豊臣勢を大坂へ退かせた' }),
    ].map(checkedStep), (rt2) => this.win(rt2));
  },

  // ④の前：伊達勢（片倉の鉄砲が先・政宗はその後ろ）が誉田の野へ出て、西へ向いて鉄砲を並べる
  dateToHonda(rt) {
    const F = rt.flags;
    if (F.ending || rt.over) return;
    datearrive(rt, true);   // 十秒遅れの本隊がまだなら、ここでそろえる
    const put = (g, x, z, o = {}) => { if (!g || !g.count || g.routed || g.order === 'retreat' || g.order === 'flee') return; g.calm = false; g.order = o.order || 'attack'; g.seekRange = o.seek || 40; g.anchor = { x, z }; if (o.line) g.formation = 'line'; };
    put(F.katakura, HONDA.x + 6, HONDA.z - 8, { line: true });
    put(F.date, HONDA.x + 10, HONDA.z + 8, { line: true });
    put(F.masamune, HONDA.x + 34, HONDA.z - 4, { order: 'hold' });
    for (const [x, z] of [[HONDA.x + 12, HONDA.z - 16], [HONDA.x + 38, HONDA.z - 10]]) rt.scene.add(nobori(rt.world, x, z, 'date', 6));
    // 11/18 クラウド kaito2（質を一段：300秒の照らしで、誉田へ向かう本人が野に一人）：本人の五十歩内の味方を二組まで、本人の左右に付けて誉田へ連れて行く（着けば寄せと斬り合う）
    const P = rt.player?.u?.pos, c = { x: 0, y: 0, z: 0 };
    if (P) {
      const skip = new Set([F.katakura, F.date, F.masamune]);
      const near = rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && !skip.has(g) && !g.routed && g.count >= 4 && !g.fixed && g.order !== 'retreat' && g.order !== 'flee')
        .map((g) => { g.center(c); return [g, Math.hypot(c.x - P.x, c.z - P.z)]; }).filter((e) => e[1] < 50).sort((a, b) => a[1] - b[1]).slice(0, 2);
      near.forEach(([g], i) => { g.calm = false; g.order = 'move'; g.dest = { x: HONDA.x - 6 + i * 12, z: HONDA.z + 10 }; g.anchor = { ...g.dest }; g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.seekRange = 30; }; });
      // 11/18 18:00 UTC クラウド kaito2（持ち主）：act bot の POSLOG で、③の後も道明寺の野に山川・明石の手と豊臣方の新手（20〜37人）が本人の二十五歩内に残り、
      //   本人は誉田の野（七十五歩先）へ一度も行けず④⑤の討ち取り0〜2・⑤〔失〕。史実の後続（明石・山川・薄田の残兵）は誉田へ退いて真田・毛利と合わさった。
      //   本人の六十歩内に残る豊臣方の組は誉田の西の土手へ退かせ、着けばそこで向き直って戦う（数と強さは変えない）
      const foes = rt.army.groups.filter((g) => g.team === 1 && !g.routed && g.count && g.order !== 'retreat' && g.order !== 'flee' && !/真田|毛利/.test(g.name || ''))
        .map((g) => { g.center(c); return [g, Math.hypot(c.x - P.x, c.z - P.z)]; }).filter((e) => e[1] < 60);
      // 11/19 00:55 UTC クラウド kaito2（持ち主）：⑥の写真と POSLOG で、④の間も本人が石川の河原（-55,-3）で新手十五人と斬り合い、誉田の野へ着くのは④の終わり。
      //   待つ備（depth_reserve の S.E）に入った組は四秒ごとに本人の四十歩先へ置き直されて退く下知が消えていた→誉田へ退かせる組は待つ備の列から外す
      const DR = F._dr;
      foes.forEach(([g], i) => {
        if (DR?.E) { const k = DR.E.indexOf(g); if (k >= 0) { DR.E.splice(k, 1); DR.nE = Math.max(0, (DR.nE || 1) - 1); } }
        g.isReserve = false; g._rsv = false;
        //   退く組が歩いて河原に長く残ると、本人が追って誉田の段を河原で過ごした（POSLOG：新手三十六人が move のまま本人の二十五歩内に六十秒）→駆け足で退く
        const sp0 = g.speed; g.speed = Math.max(g.speed || 0, 3.6);
        const wasAi = g.ai;   // g.ai の隊は共通の頭（ai.js）が attack へ戻し、退く下知が効かなかった（POSLOG で山川・明石の手が attack のまま）
        g.calm = false; g.stay = false; g.noRout = false; g.focus = null; g.focusMeFirst = false; g.ai = false; g.keepMoveOrder = true; g.order = 'move';
        g.dest = { x: HONDA.x - 26 + (i % 3) * 7, z: HONDA.z - 10 + Math.floor(i / 3) * 9 }; g.anchor = { ...g.dest };
        // 12/05 19:10 UTC クラウド k13_domyoji の持ち主：act bot（描かず --mobile・POSLOG_X）で、誉田へ退かせた『豊臣の後詰 4 一』が途中で attack へ戻り、
        //   本人を狙う組（_hunter）に選ばれて④の間ずっと本人へ寄り、命98→6（十一人のうち九人が本人を的に）。退く組は誉田へ着くまで本人を狙う組にせず、
        //   attack へ戻されたら誉田への歩みを出し直す（数と強さは変えない。着けば今まで通りそこで向き直って戦う）
        g._k13toH = { ...g.dest }; F._k13toH = F._k13toH || []; F._k13toH.push(g);
        // 11/19 04:20 UTC クラウド kaito2（持ち主）：act bot の POSLOG で④の始めの三十秒、誉田へ駆けて退く組（新手三十五人・move）が本人の二十五歩内を通り抜け、
        //   本人はそれに掛かって石川の西の岸（-50,-30）に留まり、誉田の撃ち合いに入れなかった→退く間は振り向かない（的にならず・打たない）。着くか二十五秒で元へ
        const back = () => { for (const u of g.units) if (u._dmyRun) { u._dmyRun = false; u.noTarget = false; } };
        // 11/19 05:10 UTC クラウド kaito2（持ち主）：act bot 3回に2回、④の始めの十秒で本人の命が百→五十（POSLOG：本人は石川の西 (-60,-20)・二十五歩内は退く山川・明石の手だけ）。
        //   名のある将（山川賢信・明石全登・武将）は的のまま本人と組み合い、本人は命半分で避け続けて④⑤の討ち取り0（誉田へ着かず）→退く間は名のある将も振り向かない（着けば元へ）
        for (const u of g.units) if (u.alive && !u.noTarget) { u._dmyRun = true; u.noTarget = true; u.target = null; u.atk = null; }
        rt.after(25, back);
        g.onArrive = (q) => { q.onArrive = null; q._k13toH = null; q.speed = sp0; q.ai = wasAi; q.keepMoveOrder = false; back(); if (q.routed || q.order === 'retreat' || q.order === 'flee') return; q.order = 'attack'; q.seekRange = 30; };
      });
    }
  },
  // 真田の待ち伏せの一斉射撃で、片倉の隊が十数歩押し戻され、少しして持ち直す
  datePushed(rt, waiting = null) {
    const F = rt.flags, g = F.katakura;
    const sanada = waiting || F.dp?.cur?.groups.find((q) => q.name === '真田信繁の手');
    if (!sanada) return;
    // 待ち伏せの予約後に終戦した場合、追撃停止を移動の下知で上書きしない。
    // 次の段では元の組を探せないため、再試行へ待機中の組を引き継いで伏せを解く。
    if (F.ending || rt.over || F.dp?.i !== 5) {
      sanada.ambush = false;
      for (const u of sanada.units) u._crouch = false;
      return;
    }
    // 射撃を待つ間に退く下知が出た組を、予約の再試行で攻撃へ戻さない。
    // 伏せた姿勢も解き、大坂へ退く動きを妨げない。
    if (sanada.routed || sanada.order === 'retreat' || sanada.order === 'flee') {
      sanada.ambush = false;
      for (const u of sanada.units) u._crouch = false;
      return;
    }
    const active = (u) => u.alive && !u.fleeing && !u.gone && !u.woundOut &&
      !u.rearWound && !u.downed && !u.noTarget;
    // 鉄砲兵が倒れた後まで射撃待ちを続けると、残った槍兵も伏せたままになる。
    // 迎える伊達勢が尽きた時や退く下知が出た時も、架空の一斉射撃で押し戻さず通常の戦いへ戻す。
    // 馬上では共通の射撃処理が発砲しない。弾切れの筒も待ち伏せの射手に数えない。
    const armed = (u) => active(u) && u.type === 'gun' && !u.sidearm && !u.mounted && (u.gunAmmo ?? 20) > 0;
    if (!sanada.units.some(armed) ||
        !g || !g.count || g.routed || g.order === 'retreat' || g.order === 'flee' || !g.units.some(active)) {
      sanada.ambush = false; sanada.order = 'attack'; sanada.seekRange = 55;
      sanada.anchor = { x: HONDA.x, z: HONDA.z };
      for (const u of sanada.units) u._crouch = false;
      return;
    }
    if (!sanada._dmAmbush) {
      sanada._dmAmbush = true; sanada._dmAmbushAt = rt.t;
      sanada.ambush = true; sanada.order = 'hold'; sanada.seekRange = 0;
      const c = sanada.center(); sanada.anchor = { x: c.x, z: c.z };
      for (const u of sanada.units) if (active(u) && !u.mounted) {
        u._crouch = true; u.target = null; u.moveTo = null;
      }
    }
    // 台詞から一定時間で押し戻さず、生きた鉄砲兵へ伊達勢が寄り、射線が通るまで伏せて待つ。
    const gunner = sanada.units.find((u) => armed(u) && !u.reload && !u.atk && !(u.cd > 0) &&
      g.units.some((v) => active(v) && Math.hypot(u.pos.x - v.pos.x, u.pos.z - v.pos.z) <= 42 &&
        rt.army.coverBetween(u.pos, v.pos, u.team) > 0 && !rt.army.shotBlocked(u, v.pos) &&
        !rt.army.allyInLine(u, v, Math.hypot(u.pos.x - v.pos.x, u.pos.z - v.pos.z))));
    if (!gunner) {
      // 堀や丘で射線が通らない時は、伏せたまま待ち続けず槍と共に寄せる。
      if (rt.t - sanada._dmAmbushAt >= 20) {
        sanada.ambush = false; sanada.order = 'attack'; sanada.seekRange = 55;
        sanada.anchor = { x: HONDA.x, z: HONDA.z };
        for (const u of sanada.units) u._crouch = false;
        return;
      }
      rt.after(1, () => this.datePushed(rt, sanada)); return;
    }
    const target = g.units.find((v) => active(v) && Math.hypot(gunner.pos.x - v.pos.x, gunner.pos.z - v.pos.z) <= 42 &&
      rt.army.coverBetween(gunner.pos, v.pos, gunner.team) > 0 && !rt.army.shotBlocked(gunner, v.pos) &&
      !rt.army.allyInLine(gunner, v, Math.hypot(gunner.pos.x - v.pos.x, gunner.pos.z - v.pos.z)));
    if (!target || !storyShot(rt, gunner, target)) {
      rt.after(1, () => this.datePushed(rt, sanada)); return;
    }
    sanada.ambush = false; sanada.order = 'attack'; sanada.seekRange = 55;
    sanada.anchor = { x: HONDA.x, z: HONDA.z };
    for (const u of sanada.units) u._crouch = false;
    rt.say('真田信繁', '今じゃ、放て！', 2);
    g.order = 'move'; g.dest = { x: HONDA.x + 22, z: HONDA.z - 6 }; F.pushedUntil = rt.t + 12;
    rt.say('足軽', '誉田陵の堀から撃って来る！　伊達殿が押し戻される！', 3);
    // 待ち伏せが④の終わりに起きても、⑤の殿を迎える列へ戻す。
    // 終戦・退却の下知が出ていれば、反撃の予約で取り消さない。
    rt.after(12, () => { if (g.count && !g.routed && g.order !== 'retreat' && g.order !== 'flee' && !F.ending && !rt.over && (F.dp?.i === 5 || F.dp?.i === 6 || F.dp?.i === K13_ST5)) { g.order = 'attack'; g.seekRange = 40; g.anchor = { x: HONDA.x + 4, z: HONDA.z - 4 }; rt.say('片倉重綱', '退くな！　列を立て直して撃ち返せ！', 3); } });
  },
  // ⑤：誉田の村の民家に火（夕暮れ）
  burnVillage(rt) {
    const F = rt.flags;
    if (F.burnt || !rt.world.addFire) return;
    F.burnt = true;
    HOUSES.forEach(([x, z], i) => rt.after(i * 1.6, () => rt.world.addFire(x + 0.6, z - 0.4, { size: 2.4, h: 2 })));
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end');
    rt.objDone('main');
    rt.award((t) => { t.main = true; t.special = { label: '道明寺を制した', pts: 40 }; }, '道明寺の野を制した');
    sfx('horagai', 0.9);
    rt.banner('豊臣勢、大坂へ退く', '慶長二十年五月六日　道明寺・誉田の戦い');
    // 生き残った豊臣勢は台詞だけでなく大坂側へ退く。朝から戦った徳川勢も追撃を止める。
    for (const g of rt.army.groups) {
      if (!g.count || g.routed || g.order === 'flee' || g.order === 'retreat') continue;
      g.calm = false; g.focus = null; g.onArrive = null;
      if (g.team === 1) {
        g.order = 'retreat'; g.dest = { x: -240 * WD, z: 40 * WD }; g.speed = 4.2; g.aggro = 0;
      } else if (g.team === 0) {
        g.order = 'hold'; const c = g.center(); g.anchor = { x: c.x, z: c.z }; g.seekRange = 0;
      }
    }
    rt.player.u.invuln = true;
    // 11/21 クラウド kaito2（持ち主・K494 名場面）：史実では水野勝成が追い討ちを説き、伊達政宗が「兵は疲れ、弾も尽きた」と応じず真田は退き果せた。
    //   前は勝成が「深追いするな」と言っていて逆だった→勝成が説き、政宗が断る
    rt.after(2, () => rt.say('水野勝成', '真田が退くぞ。今こそ追い討ちじゃ！　伊達殿、兵を出されよ', 3.6));
    rt.after(6, () => rt.say('伊達政宗', '兵は朝から戦い通し、弾も尽きた。今日はこれまでじゃ', 4));
    rt.after(10.5, () => rt.say(nm(rt), '又兵衛殿は小松山に果てた。明日は大坂の城の前じゃ', 4.4));
    rt.finish({}, 16);
  },

  lose(rt, why) {
    const F = rt.flags;
    if (F.ending || !rt.canFailMission()) return;
    F.ending = true;
    rt.setPhase('end');
    rt.objFail('main');
    rt.tracker.main = false;
    rt.banner('退き太鼓', why);
    rt.say('水野勝成', '押し切れなんだ。一度国分まで退く', 4);
    rt.finish({ failureReason: why }, 6);
  },

  update(rt, dt) {
    const F = rt.flags;
    try { jin13.tick(rt, dt); } catch (e) { if (!rt.flags._jinErr) { rt.flags._jinErr = 1; console.warn("道明寺の陣立て", e); } }
    if (F.ending) return;
    // 11/29 04:00 UTC クラウド k13_domyoji の持ち主（K564・_k13_memcount MOBILE：始めの15〜45秒に生きた兵 297〜306＞携帯の上限250。道明寺には外しが無かった）：
    //   高遠・山中城と同じ takatoMemCap を cap 250 で回す（本人とカメラから見えない所の待つ組・逃げ去った組の名の無い徒の兵だけ。前線と斬り合いは減らさない）
    //   直した後の数え 15秒 287・60秒 260：残りは陣立ての『大和口の寄せ手の後備え』十二人組（寄せの号令で外れず）→高遠と同じく埋めの組として三人まで・カメラの後ろ二十m 外
    //   11/29 05:00 UTC 同じ持ち主（数え 10秒250→15秒280：後藤勢の組が着く時に三十人ほど一度に増え、三秒ごとの外しが追いつかず跳ねた）：
    //   着く前の四十秒までは上限を二百十五にして、着く分の余りを先に空けておく（外すのは今まで通り見えない所の名の無い徒の兵だけ）
    //   11/29 06:00 UTC 同じ持ち主（数え 60秒262・105秒264：後藤又兵衛の旗本・後藤勢の新手が一度に着いた直後、次の三秒の外しまで上限を越えた）：
    //   半秒ごとに数え、上限を越えたらその場で外しを回す（外す物は今まで通り）
    //   11/29 06:20 UTC 同じ持ち主（数え 100秒270〜280：②の三十秒に『後藤勢の新手』十五人が頂に着く時、前は皆斬り合いで外せる組が無かった）：
    //   ①の間と②の三十二秒までは上限を二百三十にして、着く分の余りを見えない所の待つ組から先に空けておく
    const D13 = F.dp, mainStages = D13?.on && !F.k652m, pre = mainStages && (D13.i === 0 || (D13.i === 1 && D13.cur && rt.t - D13.cur.t0 < 50) || D13.i === 2 || (D13.i === 3 && D13.cur && rt.t - D13.cur.t0 < 45) || D13.i === 4 || (D13.i === 5 && D13.cur && rt.t - D13.cur.t0 < 50) || D13.i === 6 || (D13.i === 7 && D13.cur && rt.t - D13.cur.t0 < 25));
    //   11/29 09:35 UTC 同じ持ち主（5秒刻みの数え：真田の殿 二十二人の着到の所 430〜440秒 258〜261〔崩れた真田・毛利の手が残る〕）：先空けを⑥の間と⑦の二十五秒までにも
    //   11/29 09:00 UTC 同じ持ち主（通しの数え 10秒刻み：⑤の二十一秒 270〔毛利勝永の手 二十七人〕・四十三秒 284〔真田信繁の手 二十八人〕。待つ備の『新手』が百人まで詰まって余りが無かった）：
    //   先空けと待つ備の空けを④の間と⑤の三十二秒までにも延ばす（外す物は今まで通り見えない所の名の無い徒の兵だけ）
    //   11/29 07:00 UTC 同じ持ち主（数え 5秒刻み：①の四十一秒 263〔伊達勢の着到〕・②から③へ移る所 257〔薄田兼相の手の着到〕）：上限二百三十の先空けを①の五十秒まで・②の間・③の十二秒までに延ばす
    //   11/29 09:20 UTC 同じ持ち主（通しの数え：①の四十七秒 261〔伊達勢 十四人の着到〕がまだ残る）：①の間の先空けは二百二十に
    //   11/30 stall_kick 係 Mac（K659・_k13_memcount MOBILE 10秒刻み：③の九秒 256〔薄田兼相の手 二十九人の着到〕・四十一秒 254〔山川賢信・明石全登の手 二十人〕）：
    //   ②の間の空けが二百三十では着く分の余りが足りなかった。②と③の四十五秒までの先空けを二百二十に（①を八十秒まで延ばすと①③⑤の段が長くなり⑤で止まったので延ばさない）（外す物は今まで通り見えない所の名の無い徒の兵だけ）
    //   12/05 11:30 UTC クラウド k13_domyoji の持ち主（_k13_memcount MOBILE 20秒刻み：④の二十八秒 267〔毛利勝永の手 二十七人の着到・待つ組の新手 五十四〕）：④の先空けも二百二十に（外す物は今まで通り）
    //   12/05 13:05 UTC 同じ持ち主（5秒刻み：③の三十六秒 254〔山川・明石 三十四人〕・⑤の十八秒 257〔毛利の手 四十一人〕。着く直前の数が二百十七〜二百三十二で、空けの二百二十に掛からず外しが回らなかった）：
    //   着く直前の窓（②の間・③の三十八秒まで・④の息継ぎ・⑤の二十二秒まで）は空けを二百にする（外す物は今まで通り見えない所の名の無い徒の兵だけ）
    const preHot = mainStages && (D13.i === 2 || (D13.i === 3 && D13.cur && rt.t - D13.cur.t0 < 38) || D13.i === 4 || (D13.i === 5 && D13.cur && rt.t - D13.cur.t0 < 22));
    //   12/12 13:55 UTC クラウド k13_domyoji の持ち主（K564・_k13_memcount 240秒：②の五十二秒 254＝十秒遅れの伊達勢 本隊 三十七人の着到）：
    //   本隊の着到の十秒前から着いて六秒の間は、空けを百九十五にして余りを先に作る（外す物は今まで通り見えない所の名の無い徒の兵だけ・?k1212k13=0 で前）
    const dateWin = F._dateMainAt != null && rt.t > F._dateMainAt - 10 && rt.t < F._dateMainAt + 6 && !/[?&]k1212k13=0/.test(globalThis.location?.search || '');
    const capN = Math.min(dateWin ? 195 : 999, rt.t < 40 ? 215 : preHot ? 200 : pre && (D13.i <= 3 || D13.i === 5) ? 220 : pre ? 230 : 250);
    //   11/29 08:00 UTC 同じ持ち主（数え 10秒刻み：②の四十一秒 273〔伊達勢・片倉の鉄砲・政宗の旗本・後藤勢の新手 四十五人が一度に着く〕。
    //   待つ備（depth_reserve）の新手が上限二百五十の手前まで詰め続けるので、着く分の余りが無かった）：先空けの間は携帯の待つ備の上限を二百十五にして、筋書きの着到の分を空けておく
    //   ③の三十五秒の『山川賢信・明石全登の手』二十人の着到（190秒 268）も同じなので、待つ備の空けは①から③の四十秒まで
    //   12/05 12:55 UTC クラウド k13_domyoji の持ち主（_k13_memcount MOBILE 5秒刻み：③の八秒 252〔薄田 二十七人〕・三十九秒 252〔山川・明石 三十三人〕・⑤の二十秒 261〔毛利 二十七人〕。
    //   着く直前はみな寄せの最中で外せる組が無く、空けの二百二十に届かなかった）：着く前の窓だけ待つ備の新手を二百に抑え、余りを先に作る（筋書きの組の数と強さは変えない）
    //   12/05 13:15 UTC 同じ持ち主（⑤の十九秒 261＝待つ備の敵の新手が③の後半に上限二百五十まで詰め七十人のまま⑤へ持ち越し、毛利の手 三十九人が重なった）：③の間ずっと二百に
    // 誉田の寄せは本人や味方の到着待ちで遅れる。実際に全ての寄せが出るまで待つ備の余地を保つ。
    const preArr = mainStages && ((D13.i === 2) || D13.i === 3 || D13.i === 4 || (D13.i === 5 && D13.cur && (rt.t - D13.cur.t0 < 50 || D13.cur.waves?.length)));
    if (isTouch) rt.def.reserveCap = dateWin ? 195 : preArr ? 200 : mainStages && D13.i <= 1 ? 215 : 250;
    let k13N = 0;
    if (isTouch && (F._k13CapQ = (F._k13CapQ || 0) - dt) <= 0) { F._k13CapQ = 0.5; for (const u of rt.army?.units || []) if (u.alive && !u.gone && u.type !== 'porter') k13N++; if (k13N > capN) F._tkCapT = 0; }
    try { takatoMemCap(rt, dt, { cap: capN, fill: /寄せ手の後備え/, behindR: 20 }); } catch (e) { /* そのまま */ }
    //   12/05 21:10 UTC クラウド k13_domyoji の持ち主（K564・_k13_memcount MOBILE 5秒刻み：④の三十三秒 256〔毛利勝永の手 二十七人の着到〕・四十九秒 257〔真田信繁の手 二十八人〕。
    //   その時、崩れた『薄田兼相の手』十九人が道明寺の野に残り、共通の外し〔百五十m 先・後ろ六十m 先の崩れた兵だけ〕に掛からなかった）：
    //   上限を越えた時、崩れて逃げる敵の名の無い徒の兵のうち、本人とカメラから四十五m 先の者を落ち延びたとして外す（前線と斬り合いは減らさない）
    if (isTouch && k13N > capN) {
      let over = k13N - capN;
      const me = rt.player.u.pos, cam = rt.camera?.position;
      const far = (p, R) => Math.hypot(p.x - me.x, p.z - me.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R);
      for (const g of rt.army.groups) {
        if (over <= 0) break;
        if (g.team === rt.player.u.team || g.isPlayerSquad || !g.units || !(g.routed || g.order === 'flee')) continue;
        for (const u of g.units) {
          if (over <= 0) break;
          if (!u.alive || u.gone || u.atk || u.name || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho' || !far(u.pos, 45)) continue;
          try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ }
        }
      }
    }
    // 遠い味方が移動先を失って重なった時も、歩ける所で少しずつ間を空ける。
    if (isTouch && rt.t >= (F._k13SeparateAt || 0)) {
      F._k13SeparateAt = rt.t + 0.8;
      for (const v of rt.army.units) if (v.alive && v.team === 0 && v.qualityAbstract &&
          v.group?.order === 'move' && !v.moveTo && !v.downed && !v.climb && !v.perch) rt.army.farSeparate(v, false);
    }
    // 11/29 04:10 UTC 同じ持ち主（act bot --mobile 2本で65秒に『行軍の列』十八人が号令 attack のまま (172,-5) の一点に重なり★★）：列は斬り合わない飾り（noTarget）なので、
    //   段の『近くの味方は攻めよ』に拾われても着いた所で槍を揃えて待たせる
    { const mg = F.marchG; if (mg && mg.order === 'attack' && mg.units?.some((u) => u.alive)) { const c = mg.center ? mg.center() : null; mg.order = 'hold'; mg.focus = null; mg.formation = 'yari'; mg.yariRanks = 3; if (c && mg.anchor) { mg.anchor.x = c.x; mg.anchor.z = c.z; } } }
    // 11/19 06:10 UTC クラウド kaito2（持ち主）：03:29 の取り込みで depthTick が二度呼ばれ（下にもう一つ）、④⑤の守った刻・列で受けた刻が倍速で進み
    //   ⑤の殿（三十五秒）が十七秒で締まっていた（POSLOG：el 17.5 で holdElapsed 35）。下の一つだけにした
    // 11/19 クラウド k365-26（受け持ちの濃さ）：act bot 428秒で味方の討ち取り247・本人7（突き13）、薄田と誉田の段は本人0〜1。兵の数（ほめた物）は変えず、
    //   本人の二十歩内に兵のいる敵の組だけ、味方の刃（strike）に二・五倍固く（離れれば元へ）。本人の太刀（army.damage）はそのまま
    if (!((F.k26NearT || 0) > rt.t)) {
      F.k26NearT = rt.t + 1;
      const P = rt.player.u.pos;
      for (const g of rt.army.groups) {
        if (g.team === rt.player.u.team || !g.units?.length || g.civ) continue;
        let near = false;
        for (const u of g.units) if (u.alive && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 35) { near = true; break; }   // 11/19 クラウド kaito2：二十→三十五歩（act bot 味方の討ち取り219・本人15）
        if (near && !g.k26Hard) { g.k26Hard = true; g.k26Def = g.defMult; g.defMult = Math.max(g.defMult || 1, 2.5); }
        else if (!near && g.k26Hard) { g.k26Hard = false; g.defMult = g.k26Def ?? 1; }
      }
    }
    // 11/19 クラウド kaito2（act bot 3回：討ち取り11・9・14、二回は侍と足軽の傷0）：本人へ向いた組（focus が本人）も、本人へ届く前に味方の大勢に討たれていた。
    //   その組の兵のうち本人の十四歩より外の者だけ味方の刃と玉を弾く（真田丸・樫井と同じ形）。名のある将は外す。兵の数（ほめた物）は変えない。本人の一撃は通る
    if ((F._dShT = (F._dShT || 0) - dt) <= 0) {
      F._dShT = 0.5;
      const P = rt.player.u;
      for (const u of rt.army.units) {
        const g = u.group, on = !!(P?.alive && u.alive && !u.gone && !u.fleeing && !u.name && g && g.focus === P && !g.routed && g.order !== 'flee');
        if (on && !u._dSh && u.invuln) continue;
        const want = on && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 14;
        if (want) { u._dSh = true; u.invuln = true; } else if (u._dSh) { u._dSh = false; u.invuln = false; }
      }
    }
    // 11/28 21:55 UTC クラウド k13_domyoji の持ち主：act bot 3本に1本で⑤の367秒「崩れた部隊が、また戦っている」★（真田の騎馬・真田の殿 号令 flee）。
    //   hunt の組は崩れた後も兵が本人を的に持ったまま斬りかかった。崩れた敵の組の兵は的を外して背を向けさせる（信貴山と同じ型）
    for (const g of rt.army.groups) {
      if ((!g.routed && g.order !== 'flee') || g.isPlayerSquad || g.team === rt.player.u.team || !g.units?.length) continue;
      g.focus = null; g.onArrive = null;
      for (const u of g.units) {
        if (!u.alive || u.isPlayer || (u.fleeing && !u.target && !u.atk && !u.swing)) continue;
        u.target = null; u.atk = null; u.swing = null; u.fleeing = true;
        if (!u.moraleFleeDir) u.moraleFleeDir = g.fleeDir || { x: -1, z: 0 };
      }
    }
    depthTick(rt, dt);
    // 12/25 19:35 UTC クラウド k13_domyoji の持ち主（K1497・act bot POSLOG 1915・1918＝①の鉄砲組・備えは五〜六人で、本人が八m に着くと三人を切った所で
    //   共通の段（b_depth の四人より少ない組は士気十五）が崩れさせ、①が本人の討1〜2で締まった）。①で本人が組の十五m 内・命三割より多い間は、
    //   斜面の後藤の組は崩れず最後まで本人と斬り合う（史実の後藤勢は小松山で死戦した。数・強さ・上限百二十秒は同じ・?k1225k13n1=0 で前）
    { const D1 = F.dp, P1 = rt.player?.u;
      if (D1?.on && D1.i === 0 && P1?.alive && P1.hp > P1.maxHp * 0.3 && !/[?&]k1225k13n1=0\b/.test(globalThis.location?.search || '')) {
        for (const g of D1.cur?.groups || []) {
          if (!g || g.team !== 1 || g.routed || !g.count) continue;
          const c = g.center();
          if (Math.hypot(c.x - P1.pos.x, c.z - P1.pos.z) > 15) continue;
          g.noRout = true; if (g.morale < 30) g.morale = 30;
        }
      }
    }
    // 最後の段で終戦したら、追撃停止の下知を追従処理で攻撃へ戻さない。
    if (F.ending) return;
    this.keepUp(rt, dt);
    const D = F.dp;
    // 夕暮れは六十秒かけて移ろうので、④（午後の誉田）の始めから暮れさせ、⑤の殿の時に夕日になるように（⑤の始めからでは昼のまま終わった。11/7）
    if (!F.dusk && D && D.i >= 5) { F.dusk = true; rt.world.setTime('dusk'); }
    // 右上の主の目標は今の段の言葉（休みの間も次の段の番号と言葉をそろえる。十1）
    // 11/28 クラウド k13_domyoji の持ち主：続きの段（tokugawa_more.js）は dp を作り直して段の番号が0へ戻る→右上が「斜面の後藤…」「頂の後藤…」へ巻き戻り、霧も朝へ戻り、味方が小松山へ引き返した。続きの段の間は元の段の番号を見ない
    // 12/23 02:20 UTC クラウド k13_domyoji の持ち主：①で斜面の下に先に取り付いた松倉・奥田の先手（史実は後藤勢に崩された側）が、本人の着く前に
    //   後藤の鉄砲組を斬り崩し、本人が来た時には敵0で①が締まっていた（act bot 0208 の2本＝段1 討0）。本人が斜面の四十五m 内に来るまでは松倉の刃を三割に（数・敵の強さは同じ）
    if (K1223M && F.matsukura) { const P = rt.player.u, far = D && D.on && D.i === 0 && P?.alive && Math.hypot(P.pos.x - SLOPE.x, P.pos.z - SLOPE.z) > 45; F.matsukura.dmgMult = far ? 0.2 : 0.7; }
    // 12/23 04:40 UTC 同じ持ち主：①の斜面の鉄砲組（とその備え）は本人が着く前に味方に削られ（act bot POSLOG 0422＝本人が六十m 先の間に十一→七人）、
    //   本人が十五m 前に着いた九秒後に組頭を失って崩れ、本人の討ち0のまま①が締まった。①の間だけ、本人でない者からの傷を三割に（数・強さ・弾は同じ）
    //   04:55 同じ持ち主：②（頂）の段の敵（新手十七人）も本人が四十m 下にいる間に味方に十七→二人へ削られ段2 討0（act bot 0428）→ ①②の段の敵みなに掛ける
    if (K1223G && D && (F.k13tkT = (F.k13tkT || 0) + dt) > 1) {   // 一秒ごと（後から一コマ二人ずつ出る者にも掛ける）
      F.k13tkT = 0;
      const on = D.on && D.i <= 1;
      if (on) {
        const gs = new Set((D.cur?.groups || []).filter((g) => g && g.team === 1));
        if (D.i === 0) for (const g of rt.army.groups) if (g.team === 1 && (g.name === '後藤勢の鉄砲組' || g.name === '後藤勢の鉄砲組の備え')) gs.add(g);
        // 12/23 08:55 同じ持ち主：act bot 0849＝本人が寄せ口から斜面へ歩く三十五秒の間に、二人ずつ出る鉄砲組が味方に片付き、本人が斜面の三十m 手前で①が締まり段1 討0。
        //   ①で本人が斜面の四十m 外の間は本人でない者の傷を五分に（着いたら三割に戻す・数・強さは同じ・?k1223k13w=0 で前）
        const tk = K1223W && D.i === 0 && k13Far(rt, 40) && rt.t < 75 ? 0.05 : 0.3;
        // 12/25 19:30 UTC 同じ持ち主（K1497・act bot POSLOG 1915＝①の鉄砲組五人は本人が八m に着いた三秒で味方に二人削られ、二人を切って崩れ①が七十一秒・本人の討1）：
        //   ①で本人が斜面の四十m 内に居る間も、本人でない者の傷を一割に（本人が骨を折らないと①が締まらない・数・強さ・上限百二十秒は同じ・?k1225k13n1=0 で前）
        const tk1 = tk; // 12/25 21:55 gate +34% のため傷一割は外した（noRout だけ残す）
        for (const g of gs) for (const v of g.units) if (v.takeNonPlayer == null || v._k13tk) { v.takeNonPlayer = v === F._mataLow ? 0 : tk1; if (!v._k13tk) { v._k13tk = true; (F.k13tk || (F.k13tk = [])).push(v); } }
      } else if (F.k13tk) { for (const v of F.k13tk) if (v._k13tk) { v.takeNonPlayer = null; v._k13tk = false; } F.k13tk = null; }
    }
    // 12/23 15:25 UTC クラウド k13_domyoji の持ち主：act bot 1515（POSLOG）で②の六十四〜百七十秒、又兵衛は本人の十三〜十六m に立ったまま
    //   本人は命百のまま周りの侍とだけ斬り合い、又兵衛は鉄砲の筋書きで果てた（名のある将 本人0／味方2）。史実の又兵衛は自ら槍を入れた。
    //   ②で本人が三十五m 内・命四割より多い間は、又兵衛が本人へ向かって斬り合う（徳川編の道明寺の波の頭と同じ手・数と強さは同じ・?k1223k13d=0 で前）
    const P13 = rt.player?.u;
    if (D?.on && D.i === 1 && !F.matabei && P13?.alive && !/[?&]k1223k13d=0\b/.test(globalThis.location?.search || '') && (F.k13dT = (F.k13dT || 0) - dt) <= 0) {
      F.k13dT = 0.5;
      const v = F._mataU?.alive ? F._mataU : (F._mataU = rt.army.units.find((u) => u.alive && u.name === '後藤又兵衛') || null);
      // 12/24 10:45 UTC 同じ持ち主：act bot 1028 の POSLOG で、的を本人にしても次の考えで片倉・松倉・松平へ戻り、又兵衛は本人の十m に命満ちたまま百秒（②が百三十四秒）。
      //   兼相の死に物狂いと同じく、考えを〇・六秒止めて本人へ馬を寄せる（七m より遠ければ本人の二歩手前へ歩み・数と強さは同じ・?k1224k13mv=0 で前）
      const dM = v ? Math.hypot(v.pos.x - P13.pos.x, v.pos.z - P13.pos.z) : 99;
      // 12/24 18:50 UTC 同じ持ち主：act bot 1612・1619 で又兵衛は命一割五分の床で四十五〜五十四秒待った後、本人の六十〜九十m 先で討たれた
      //   （heroFinishCap の待ち＝本人が四十m より遠いと四十五秒）。②の間は待つ間合いを百四十m・待つ秒を百二十秒にし、
      //   本人が三十五m の外へ離れても命六割より下の又兵衛は百十m 内なら本人へ馬を寄せる（史実：自ら槍を入れた・数と強さは同じ・?k1224k13hw=0 で前）
      const K13HW = v && !/[?&]k1224k13hw=0\b/.test(globalThis.location?.search || '');
      if (K13HW) { v.heroReach = 140; v.heroWaitS = 120; }
      const reach = K13HW && v.hp < v.maxHp * 0.6 ? 110 : 35;
      if (v && !v.fleeing && !v.downed && P13.hp >= P13.maxHp * 0.4 && dM < reach &&!/[?&]k1224k13mv=0\b/.test(globalThis.location?.search || '')) {
        if (!v.atk && !v.swing) {
          if (dM > 7) { v.target = null; v.watch = null; v.moveTo = { x: P13.pos.x - (P13.pos.x - v.pos.x) / dM * 2, z: P13.pos.z - (P13.pos.z - v.pos.z) / dM * 2 }; }
          else { v.target = P13; v.watch = null; v.moveTo = null; }
          v.aiT = Math.max(v.aiT || 0, 0.6);
        }
      } else if (v && !v.fleeing && !v.downed && P13.hp >= P13.maxHp * 0.4 && v.target !== P13 && dM < 35) { v.target = P13; v.aiT = 0; }
      // 12/24 00:35 UTC クラウド k13_domyoji の持ち主：act bot 0025 で又兵衛を本人の四十m で味方が討った（名 本人0／味方2）。旧大坂編の道明寺（?k1223dml2）と同じく、
      //   本人が四十五m 内の間は本人でない者の傷で命三割五分より下へ削らない（離れていれば段の三割のまま・数と強さは同じ・?k1224k13f=0 で前）
      if (v && !/[?&]k1224k13f=0\b/.test(globalThis.location?.search || '')) {
        // 12/24 16:20 UTC 同じ持ち主：act bot 1612 でも又兵衛を本人の五十九m 先で味方の刃が討った（army_combat.js:639・名 本人1／味方1）。
        //   ②の間は本人の遠近を問わず、本人でない者の刃では命五割より下へ削らない（締めは片倉の鉄砲の筋書き＝史実・数と強さは同じ・?k1224k13fa=0 で前）
        const lowNear = /[?&]k1224k13fa=0\b/.test(globalThis.location?.search || '')
          ? v.hp < v.maxHp * 0.35 && Math.hypot(v.pos.x - P13.pos.x, v.pos.z - P13.pos.z) < 45
          : v.hp < v.maxHp * 0.5;
        F._mataLow = lowNear ? v : null;   // 上の段の傷の割合（毎コマ）でも〇のまま
        if (lowNear) v.takeNonPlayer = 0; else if (v.takeNonPlayer === 0) v.takeNonPlayer = 0.3;
      }
      // 12/24 19:10 UTC 同じ持ち主：act bot 1612・1619 で又兵衛は命一割五分の床で四十五〜五十四秒待った後、本人の六十〜九十m 先で味方に討たれた
      //   （army_combat heroFinishCap：本人が四十m より遠いと四十五秒で味方が討つ。本人は次の行き先へ歩き出した後）。
      //   ②の間だけ待つ間合いを二百m・待つ秒を無しに（味方の刃では討たせず、②の上限・片倉の鉄砲の締めで果てる。act bot 1915 で百五十秒にしても①の突撃から数えた待ちが切れて本人の七十七m で味方が討った。数と強さは同じ・?k1224k13hw=0 で前）
      if (v && !/[?&]k1224k13hw=0\b/.test(globalThis.location?.search || '')) { v.heroReach = 200; v.heroWaitS = 1e9; }
      //   弱った間（命三割五分より下）は、本人が離れていれば又兵衛の方から本人へ寄せる（三十五m の外でも・数と強さは同じ）
      if (v && !v.fleeing && !v.downed && !v.atk && !v.swing && v.hp < v.maxHp * 0.35 && dM >= 35 && dM < 150 && !/[?&]k1224k13hw=0\b/.test(globalThis.location?.search || '')) {
        v.target = null; v.watch = null; v.moveTo = { x: P13.pos.x - (P13.pos.x - v.pos.x) / dM * 2, z: P13.pos.z - (P13.pos.z - v.pos.z) / dM * 2 }; v.aiT = Math.max(v.aiT || 0, 0.6);
      }
    }
    // 12/25 12:30 UTC クラウド k13_domyoji の持ち主（act bot --mobile 1154 の POSLOG_X：②の七十七〜百五十五秒、本人は又兵衛の四〜九m に八十秒居て討3のまま。
    //   又兵衛の三m 内に味方が八〜十四人詰まり、本人の太刀は前に立つ味方で止まった（enemiesInArc の stopAtAlly）。1159 は詰まりが無く十秒で本人が討った）：
    //   ②で本人が又兵衛の十m 内に居る間、本人と又兵衛を結ぶ筋（幅〇・九m）に立つ徒歩の味方を左右へ押し分ける（馬で通る時の道譲り yieldToPlayerHorse と同じ押し・
    //   味方は両脇から斬り合い続ける。数と強さは同じ・?k1225k13yl=0 で前）
    if (D?.on && D.i === 1 && !F.matabei && P13?.alive && F._mataU?.alive && !/[?&]k1225k13yl=0\b/.test(globalThis.location?.search || '')) {
      const v = F._mataU, ex = v.pos.x - P13.pos.x, ez = v.pos.z - P13.pos.z, dv = Math.hypot(ex, ez);
      if (dv > 1.2 && dv < 10) {
        const fx = ex / dv, fz = ez / dv;
        rt.army.forNear((P13.pos.x + v.pos.x) / 2, (P13.pos.z + v.pos.z) / 2, dv / 2 + 1, (o) => {
          if (!o.alive || o.isPlayer || o.mounted || o.isStruct || !o.push || o.team !== P13.team || o.gone) return;
          const rx = o.pos.x - P13.pos.x, rz = o.pos.z - P13.pos.z, al = rx * fx + rz * fz, lat = fz * rx - fx * rz;
          if (al < 0.3 || al > dv - 0.3 || Math.abs(lat) > 0.9) return;
          const sg = lat >= 0 ? 1 : -1, k = (1.1 - Math.abs(lat)) * 2.2;
          o.push.x += fz * sg * k; o.push.z += -fx * sg * k;
        });
      }
    }
    const gi = D && D.on && !F.k652m ? [0, 1, 2, 2, 3, 3, 4][D.i] : null;
    if (gi != null && F.goalI !== gi) { F.goalI = gi; rt.obj('main', GOALS[gi], 'main'); }
    // 霧：③までは濃く（五十歩ほど）、④の前の休みから二十秒ほどで晴れる（史実：霧は昼までに晴れ、真田・毛利が着いた）
    const W = rt.world.def, clear = D && (D.i >= 4 || !!F.k652m);
    if (clear && W.fogFar < 230) { W.fogFar = Math.min(230, W.fogFar + dt * 10); W.mistFar = Math.min(95, W.mistFar + dt * 3); }
  },

  // 半秒ごと：味方が自分と同じ速さで付いて来る（BH3）・攻められたら家臣が囲む（BH5）・名のある将は馬上（BH2）・
  //   死んだ馬に乗れない（BH7）・動けなくなったら抜け出す（BH8）
  keepUp(rt, dt) {
    const F = rt.flags, P = rt.player, u = P.u;
    if ((F.kuT = (F.kuT || 0) - dt) > 0) return;
    F.kuT = 0.5;
    recoat(rt);
    if (!u.alive) return;
    const sp = Math.max(4.2, Math.min(9, Math.hypot(u.vel.x, u.vel.z) * 1.05));
    const threat = rt.army.nearestEnemy(u, 9);
    // 戦側の手勢：攻められたら自分を囲んで寄せる敵に掛かる。離れたら自分の足で追いつく
    // 本人が号令する組は共通の追従に任せ、突撃先や待機の下知を半秒ごとに上書きしない。
    // 退く下知を受けた組は、近くに敵がいても追従や護衛で攻撃へ戻さない。
    const guards = [F.mine].filter((g) => g && g.count && !g.routed && g.order !== 'retreat' && g.order !== 'flee');
    guards.forEach((g, i) => {
      const c = g.center(), d = Math.hypot(c.x - u.pos.x, c.z - u.pos.z);
      if (threat) { g.calm = false; g.order = 'attack'; g.focus = threat; g.anchor = { x: u.pos.x, z: u.pos.z }; g.seekRange = 12; g.speed = Math.max(sp, 5); }
      else if (d > 10) { g.calm = false; g.order = 'move'; g.dest = { x: u.pos.x + (i % 2 ? 2.5 : -2.5), z: u.pos.z + 3 }; g.speed = sp; g.onArrive = (q) => {
        if (F.ending || rt.over || q.routed || q.order === 'retreat' || q.order === 'flee') return;
        q.order = 'attack'; q.seekRange = 16; q.anchor = { x: u.pos.x, z: u.pos.z };
      }; }
      else { g.focus = null; g.speed = sp; }
    });
    // 水野・本多・伊達の隊：自分より遅れたら、自分の速さで前へ出る（自分だけが先に敵を引き受けない）
    for (const g of [F.mizuno, F.honda, F.tadaaki, F.date, F.katakura]) {
      if (!g || !g.count || g.routed || g.order === 'retreat' || g.order === 'flee' || (g === F.katakura && rt.t < (F.pushedUntil || 0))) continue;
      const c = g.center(), lag = c.x - u.pos.x;
      g.speed = lag > 8 ? sp : 4.2;
      if (lag > 18 && F.begun) {
        g.calm = false; g.order = 'attack'; g.seekRange = 40;
        // 誉田では左右の持ち場へ追いつく。南北三十歩への丸めで後列を中央へ重ねない。
        const place = F.dp?.on && !F.k652m && F.dp.i >= 5 && Math.hypot(u.pos.x - HONDA.x, u.pos.z - HONDA.z) < 32
          ? HONDA_LINE.find(([key]) => F[key] === g) : null;
        g.anchor = place ? { x: HONDA.x + place[1], z: HONDA.z + place[2] }
          : { x: u.pos.x + 5, z: Math.max(-30 * WD, Math.min(30 * WD, (g.anchor ? g.anchor.z : u.pos.z))) };
      }
    }
    // 小松山・道明寺・誉田では、水野・本多・片倉・松倉の先手・忠明隊・神保勢の後列が古い持ち場に残らないようにする。
    // 横陣の後列は索敵が短い。八秒打ち合えなければ今の段の敵へ隊で寄せる。
    // 道明寺に残った兵から敵までは五十数歩あるため、三十二歩では寄せ直せない。
    // 頂の戦いでも松倉勢が敵の手前で止まるため、斜面と頂も寄せ直しの対象にする。
    // 続きの戦いでも、古い持ち場に残った先手を今の敵へ寄せ直す。休みの間は動かさない。
    const advanceAt = F.dp?.on && (F.k652m === 'on'
      ? (F.dp.cur?.s?.kind === 'fight' ? F.dp.cur.at : null)
      : (F.dp.i === 0 ? SLOPE : F.dp.i === 1 ? TOP :
        F.dp.i === 3 ? NOGAWA : F.dp.i >= 5 ? (F.dp.cur?.at || HONDA) : null));
    for (const advance of rt.army.groups) {
      if (advance !== F.mizuno && advance !== F.honda && advance !== F.katakura &&
          advance !== F.matsukura && advance !== F.tadaaki && advance.name !== '神保相茂の手' &&
          !(advance.isPlayerSquad && advance.team === u.team)) continue;
      // K133（11/13 クラウドわ）：討たれた・逃げた的を持ったままの隊は、的の無い隊として寄せ直す（忠明隊が死んだ毛利の兵を的にしたまま誉田で立っていた）
      const fo = advance.focus;
      if (fo && (!fo.alive || fo.gone || fo.fleeing || fo.noTarget || fo.woundOut ||
          fo.rearWound || fo.downed)) advance.focus = null;
      // 11/18 クラウド kaito2（道明寺の持ち主）：誉田で隊に的があるのに、煙で的が見えず一人が的の手前で二十秒立った（act bot 433秒・水野の侍・敵10m）。
      //   的のある隊でも、同じ一人が八秒動かず手が空いていれば、その者に一番近い見える敵を隊の的にし直す
      if (advanceAt && advance.focus && advance.count && !advance.routed && advance.order === 'attack') {
        const st = advance.units.find((v) => v.alive && !v.fleeing && !v.woundOut && !v.rearWound && !v.downed && !v.gone &&
          !v.noTarget && !v.stdHeld && !v.target?.alive && !v.atk && !v.swing && v.moving < 0.25 && v.moveTo &&
          Math.hypot(v.moveTo.x - v.pos.x, v.moveTo.z - v.pos.z) > 1.6 && (v.type === 'samurai' || v.type === 'ashigaru'));
        advance._fxIdle = st && advance._fxIdleUnit === st ? (advance._fxIdle || 0) + 0.5 : 0;
        advance._fxIdleUnit = st;
        if (advance._fxIdle >= 8) {
          const foe = rt.army.nearestEnemy(st, 20, (v) => v !== advance.focus && !v.fleeing && !v.woundOut && !v.rearWound &&
            !v.downed && !v.gone && !v.noTarget && !v.isStruct && Math.abs(v.pos.y - st.pos.y) < 3 &&
            !rt.army.wallBetween(st.pos, advance.team, v.pos));
          if (foe) { advance.focus = foe; st.aiT = 0; }
          advance._fxIdle = 0;
        }
      }
      if (!(advanceAt && advance.count && !advance.routed &&
          advance.order === 'attack' && !advance.focus && !advance.onArrive &&
          !(advance === F.katakura && rt.t < (F.pushedUntil || 0)))) {
        advance._dmIdle = 0; advance._dmIdleUnit = null;
        continue;
      }
      // 鉄砲隊に足軽・侍が残っていなくても、将だけ古い持ち場で止めない。
      // 配下が撃ち合っている間は、後ろで下知する将を停止とみなさない。
      const fighting = advance.units.some((v) => v.alive && !v.fleeing && !v.woundOut &&
        !v.rearWound && !v.downed && !v.gone && !v.noTarget && v.target?.alive);
      const idle = advance.units.find((v) => v.alive && !v.fleeing && !v.woundOut &&
        !v.rearWound && !v.downed && !v.gone && !v.noTarget && !v.stdHeld && !v.target?.alive && !v.atk && !v.swing &&
        v.moving < 0.25 && (v.type === 'samurai' || v.type === 'ashigaru' || v.type === 'busho' && !fighting));
      // K133（11/13 クラウドわ）：携帯は本人の近くの四十体より外の兵を略した動き（army_quality）にする。略された兵は一人ずつ敵を探さず、
      //   隊の的が無いと持ち場に立ったまま（誉田で敵を二十〜四十歩前に二十秒止まった）。略された兵が多い隊は、待たずに近い敵を隊の的にする
      // 本人の突撃は、前列の一人が戦っていても後列を八秒待たせない。
      // 小松山の登りでは高低差だけで的を捨てず、壁の無い斜面を通常の足運びで寄せる。
      const squadAttack = advance.isPlayerSquad && advance.team === u.team;
      if (!fighting || squadAttack) {
        const abs = squadAttack ? idle : advance.units.find((v) => v.alive && v.qualityAbstract && !v.fleeing && !v.woundOut && !v.downed && !v.gone && v.moving < 0.25);
        const foe = abs && rt.army.nearestEnemy(abs, 45, (v) => !v.fleeing && !v.woundOut &&
          !v.rearWound && !v.downed && !v.gone && !v.noTarget && !v.isStruct &&
          Math.hypot(v.pos.x - advanceAt.x, v.pos.z - advanceAt.z) < 60 &&
          (squadAttack || Math.abs(v.pos.y - abs.pos.y) < 3) && !rt.army.wallBetween(abs.pos, advance.team, v.pos));
        if (foe) {
          advance.calm = false; advance.focus = foe; advance._dmIdle = 0; advance._dmIdleUnit = null;
          if (squadAttack) for (const v of advance.units) if (v.alive && !v.fleeing &&
            !v.woundOut && !v.rearWound && !v.downed && !v.gone && !v.noTarget) v.aiT = 0;
          continue;
        }
      }
      advance._dmIdle = idle && advance._dmIdleUnit === idle ? (advance._dmIdle || 0) + 0.5 : 0;
      advance._dmIdleUnit = idle;
      if (advance._dmIdle >= 8) {
        const foe = rt.army.nearestEnemy(idle, 60, (v) => !v.fleeing && !v.woundOut &&
          !v.rearWound && !v.downed && !v.gone && !v.noTarget && !v.isStruct &&
          Math.hypot(v.pos.x - advanceAt.x, v.pos.z - advanceAt.z) < 60 &&
          Math.abs(v.pos.y - idle.pos.y) < 3 && !rt.army.wallBetween(idle.pos, advance.team, v.pos));
        if (foe) { advance.calm = false; advance.focus = foe; advance._dmIdle = 0; }
      }
    }
    spreadHondaLine(rt);
    huntPlayer(rt, F);
    slopeHold(rt, F);
    hondaFire(rt, F, 0.5);
    // 名のある将は馬上：馬を落とされても、少しして控えの馬に乗り直す
    for (const R of F.riders || []) {
      const v = R.u;
      // 倒れた将や負傷して離脱する将を、四秒後に馬上へ戻さない。
      if (!v.alive || v.mounted || v.downed || v.woundOut || v.rearWound ||
          v.gone || v.noTarget || v.fleeing) { R.t = 0; continue; }
      if (v.pinT > rt.army.time || v.hit || v.stagger > 0) continue;
      if ((R.t = (R.t || 0) + 0.5) < 4) continue;
      R.t = 0;
      rt.army.setMounted(v, true, buildHorse(horseStyleFor(v.id, 1, R.g.faction)));
      if (v.mounted) { v.speed = R.speed; v.run = R.run; v.dismounted = false; v.horseBattle = 'mounted'; }
    }
    // 死んだ馬・命の尽きた馬は空馬の列から外す（乗れない）
    const LH = rt.army.looseHorses;
    if (LH) for (let i = LH.length - 1; i >= 0; i--) { const o = LH[i], H = o.h && o.h.userData.horse; if ((H && H.dead) || (o.stats ? o.stats.hp <= 0 : o.from && o.from.hp <= 0)) LH.splice(i, 1); }
    if (P.loose && P.horse && P.horse.userData.horse && P.horse.userData.horse.dead) P.loose.mode = 'fled';
    // 動けなくなった時：歩こうとしているのに 3 秒動かなければ固まった状態を解き、5 秒なら少し前に居た所へ戻す
    const L = F.lastP, moved = L ? Math.hypot(u.pos.x - L.x, u.pos.z - L.z) : 9;
    if (moved > 0.6) {
      F.stillT = 0; F.lastP = { x: u.pos.x, z: u.pos.z };
      F.goodPos.push(F.lastP); if (F.goodPos.length > 8) F.goodPos.shift();
    } else if (F.want > 1 && !rt.army.nearestEnemy(u, 4) && !u.climb) {
      F.stillT += 0.5;
      if (F.stillT >= 3) {
        P.catching = null; P.knockT = 0; P.staggerT = 0; P.mountT = 0; u.stagger = 0; u.hit = null; u.pinT = 0;
        if (P.cancelAttack) P.cancelAttack();
      }
      if (F.stillT >= 5 && F.goodPos.length > 1) {
        const q = F.goodPos[Math.max(0, F.goodPos.length - 3)];
        u.pos.x = q.x; u.pos.z = q.z; u.pos.y = rt.world.heightAt(q.x, q.z);
        u.vel.x = u.vel.z = 0; F.stillT = 0; F.lastP = { x: q.x, z: q.z };
      }
    } else F.stillT = 0;
  },

  onKill(rt, v, killer) {
    const F = rt.flags;
    if (v.team === 1) F.ek++; else F.ak++;
    if (v.name === '後藤又兵衛') matabeiDown(rt);
    // 兼相の不退転は生きている間だけ。討死後まで無期限に残すと、残兵を追う段が長引く。
    if (v.name === '薄田兼相' && v.group) {
      v.group.noRout = false;
      v.group.morale = 0;
      v.group.fleeDir = { x: -1, z: 0 }; v.group.fleeSet = true;
      if (F.dp?.on && F.dp.i === 3) rt.say('足軽', '薄田隼人、討死！　薄田の手が崩れるぞ', 3);
    }
    // 討ち手は共通の戦功判定に従う。味方の討ち取りを本人の手柄にせず、先の大きな戦功も下げない。
    if (v.name === '薄田兼相' && killer?.isPlayer) rt.award((t) => {
      if ((t.special?.pts || 0) < 20) t.special = { label: '薄田兼相を討ち取った', pts: 20 };
    }, '薄田兼相を討ち取った');
  },
};

// 兵の数は史実（徳川方 大和口 三万四千・豊臣方 後藤二千八百と後続を合わせて一万八千六百）。本物の兵一人がおよそ百人
// 12/05 07:20 UTC クラウド k13_domyoji の持ち主 ⑥：330秒の写真（④誉田で真田・毛利を止めよ）で右上の敵が「53人」。①〜③の討ち取り（後藤・薄田の手）が
//   一人六十人で数えられ、真田・毛利の一万二千が着く前に豊臣方が尽きて見えた（史実：後藤二千八百と薄田・明石らが崩れ、真田・毛利一万二千は無傷で誉田に着いた）。
//   ③までは一人二十五人で、後藤・薄田らの六千六百まで（残り一万二千）。④（誉田・段の番5）からの討ち取りは一人四十人で引く。兵の数と討ち取りの数そのものは変えない
k13_domyoji.force = (rt) => {
  const F = rt.flags, ek = F.ek || 0;
  if ((F.dp?.i ?? 0) >= 5 && F.ekHonda == null) F.ekHonda = ek;
  const early = F.ekHonda == null ? ek : F.ekHonda, late = F.ekHonda == null ? 0 : ek - F.ekHonda;
  return { a: Math.max(0, 34000 - (F.ak || 0) * 60), a0: 34000, b: Math.max(0, 18600 - Math.min(6600, early * 25) - late * 40), b0: 18600 };
};
// 陣立ての厚み（army_depth.js）・命懸けの戦場（lethal.js）・この戦の怖さ（霧の山の斬り合い・誉田の鉄砲戦）
k13_domyoji.depth = DEPTH13;
k13_domyoji.lethal = true;
// 12/05 10:00 クラウド k13_domyoji 持ち主（09:29 の act bot 491秒★：遠くの備 (-174,-6) が move・行き先無しで一点に重なり立った）：旧大坂編の道明寺と同じく、狙い無しで重なる move の組も共通の渦に散らす
k13_domyoji.stackMove = true;
// 11/19 08:25 UTC クラウド kaito2（持ち主）⑥：60秒の写真（874×402）で、斜面を登る水野勢の塊の中に本人が埋もれ、後ろの目の前の味方の笠と胴が画の右三分の一と本人の上半身を塞いだ。
//   手前の味方を透かす輪を 2.2→3.2、本人の少し先（一歩と四分の一）まで視線の帯を延ばす（鴫野と同じ形）。兵の数・当たりは変えない
k13_domyoji.nearAllyFadeRadius = 3.2;
k13_domyoji.nearAllyPastSelf = 1.25;
// 11/18 18:20 UTC クラウド kaito2（持ち主）：act bot の POSLOG で、誉田の段（④⑤）の間も待つ備（新手）が本人の四十六歩先＝道明寺の野と誉田の間に立ち、
//   本人が二十四歩に入るたびに出て囲み、本人は誉田の野（七十五歩先）へ着けず⑤が〔失〕（3回に2回）。誉田の段では、本人が誉田の四十五歩内に入るまで待つ備を出さない（並べて二線として見せるだけ）
k13_domyoji.reserveRelease = (rt) => {
  if ((rt.flags.dp?.i ?? 0) < 4) return true;
  const P = rt.player?.u?.pos;
  return !!P && Math.hypot(P.x - HONDA.x, P.z - HONDA.z) < 45;
};
// 11/18 20:55 UTC クラウド kaito2（持ち主）：K281 の厚み＝描かずの数え（thickness.mjs）で本人から30〜60m の敵の本物が 90秒20・200秒29人（40に届かず）。
//   本人の前60m に味方が90人を越えて立ち、共通の「前を埋める新手」が味方で埋まったと見て出なかった→小松山と道明寺の野の段（①〜③）は前を敵の本物だけで数える
k13_domyoji.frontFillFoe = (rt) => (rt.flags.dp?.i ?? 0) <= 3;
// 12/05 13:15 UTC クラウド k13_domyoji の持ち主（K564・_k13_memcount MOBILE 5秒刻み：③の始め 199→261〔前を埋める味方の新手 二十四人と薄田の手 三十九人が同じ時に〕）：
//   前を埋める新手は待つ備の上限（reserveCap）でなく本物の上限二百五十まで足すので、筋書きの組が着く直前に余りを食っていた。
//   携帯だけ、着く直前の窓（②の間・③の三十八秒まで・④の息継ぎ・⑤の二十二秒まで）は前を埋める新手を出さない（筋書きの組の数と強さは変えない）
k13_domyoji.frontFillWhen = (rt) => { if (!isTouch) return true; const D = rt.flags.dp, s = D?.cur ? rt.t - D.cur.t0 : 0; return !(D?.on && (D.i === 2 || (D.i === 3 && s < 38) || D.i === 4 || (D.i === 5 && s < 22))); };
//   本物の兵が 90秒231・200秒239 人で上限250に詰まり、新手（二十八人）を置く枠が無かった→上限を携帯270・パソコン300に（森部・天王寺と同じ形。味方の兵の多さ K266 は減らさない）
k13_domyoji.realCap = isTouch ? 250 : 300 + fujinRealN('k13_domyoji');   // 11/19 iMac army-13（kaito「天王寺レベルの軍勢」）：パソコンは布陣の表の分を足す
//   待つ備は既定の四十六歩に四組を横へ並べると端の組が六十歩の外へ出た（60〜100m に敵80人）→四十歩に
k13_domyoji.reserveDist = 40;
// 11/19 00:55 UTC クラウド kaito2（持ち主）：誉田の段（④⑤）は石川の流れと東の河原に敵の待つ備を置かない（誉田の野で戦う。史実の後続は誉田へ退いて真田・毛利と合わさった）
// 11/19 07:05 UTC クラウド kaito2（持ち主）：act bot 2回とも③の百秒で本人の討ち取り2・薄田の手へ一度も着かず（POSLOG：本人は石川の東 x -18〜16 を行き来し、
//   二十五歩内に待つ備の新手 12〜24人。四十歩先＝石川の東の岸に置かれた新手が川の手前で本人を囲み、bot は避けて東へ戻る）。③（と前の息継ぎ）は敵の新手を石川の西
//   （薄田の手の後ろ＝道明寺の野の二線）にだけ置く。数と強さは変えない
k13_domyoji.reserveOk = (rt, p, foe) => !foe || ((i) => i === 2 || i === 3 ? p.x < ISHI_X - 4 : true)(rt.flags.dp?.i ?? 0) && ((rt.flags.dp?.i ?? 0) < 4 || p.x < ISHI_X - 22 &&
  // 11/19 04:05 UTC クラウド kaito2（持ち主）：act bot の POSLOG で④の八十秒、本人が石川の西の岸（-50,-4）に立ち、本人の三十六〜四十歩先（x -86〜-90）へ置かれた新手と
  //   斬り合い続けて誉田の野（六十八歩先）へ行けなかった（討ち取りは増えるが誉田の撃ち合いに一度も入らない）。本人が誉田の四十五歩の外の間は、新手を誉田の野の四十歩内にだけ置く
  //   04:30 続き：誉田の東の縁（x -80〜-90）に置いた新手から本人（bot）が避けて東へ戻った→遠い間は誉田の西（真田・毛利の後ろ）にだけ置く
  ((Math.hypot(p.x - HONDA.x, p.z - HONDA.z) < 40 && p.x < HONDA.x - 8) || ((P) => !!P && Math.hypot(P.x - HONDA.x, P.z - HONDA.z) < 45)(rt.player?.u?.pos)));
k13_domyoji.fearKind = { kind: '鉄砲戦', note: '霧の小松山と誉田の撃ち合い', w: { losses: 1.4, ratio: 1.1 }, line: '撃たれるぞ、伏せよ！' };
k13_domyoji.sides = { a: { name: '徳川方', mon: 'tokugawa', faction: 'tokugawa' }, b: { name: '豊臣方', mon: 'toyotomi', faction: 'toyotomi' } };
k13_domyoji.date = (rt) => (rt.flags.k652m || (rt.flags.dp?.i ?? 0) >= 6 ? '慶長二十年五月六日　夕暮れ' : rt.flags.dp && rt.flags.dp.i >= 4 ? '慶長二十年五月六日　昼' : '慶長二十年五月六日　朝霧');
k13_domyoji.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '下知まで待つ' : '');
k13_domyoji.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
k13_domyoji.history = '慶長二十年（1615）五月六日、大坂夏の陣。大和路から大坂へ向かう徳川方（先鋒の大将 水野勝成・本多忠政・伊達政宗と片倉重綱ら三万四千ほど。総大将は松平忠輝）を、豊臣方は国分の隘路の出口で迎え撃つ策を立てた。後藤又兵衛（約二千八百）は薄田兼相・真田信繁・毛利勝永らの到着を待たず、霧の中を石川を渡って小松山へ先に出た。寅の刻（午前四時ごろ）、又兵衛は山へ取り付いた松倉重政・奥田忠次の先手を崩して奥田を討ったが、水野勝成・堀直寄らが助けに入り、伊達勢も加わって山を囲んだ。後続が霧で遅れたため又兵衛は孤立し、十倍を越える徳川方と昼まで戦って討死した。そのあと着いた薄田兼相・山川賢信・明石全登らも道明寺の辺りで破れ、兼相は討たれた。昼に着いた信繁・勝永は誉田で伊達勢と鉄砲を撃ち合い、待ち伏せで伊達勢を押し戻した。十四時半ごろ八尾・若江の敗報が届き、十六時ごろ信繁が殿を務めて大坂へ退いた。徳川方は兵が疲れ、追わなかった。\n両軍の数や細かい陣の動きは史料により異なり、地形は遊びのために縮めて復元した推定である。';
// kaito 12/11（kaito_play_1211.md 26・43「時代と家を考えて作る」・okashii_1000_tokugawa （道明寺の徳川方） 史実）：この戦で討ち死にしていない将が「〇〇 討ち死に」と出ていた。
//   刃で倒れず手傷で退く（hist_survive.js の survives。数・強さは変えない）
k13_domyoji.survives = [...(k13_domyoji.survives || []), '水野勝成', '本多忠政', '松倉重政', '松平忠明', '松平忠輝', '片倉重綱'];
k13_domyoji.bushou = [{ name: '後藤又兵衛', g: /後藤/ }, { name: '薄田兼相', g: /薄田/ }];
// 12/12 クラウド k13_domyoji の持ち主（全アカウント最優先・重さ）：段の途中で出る名のある将（馬つき・具足）を一コマで作る山
//   （描かず・iPhone 横の真似で 64秒 後藤又兵衛 52ms・240秒 明石全登 44ms・205秒 薄田兼相 24ms）を、支度で形を温めて取り置く
//   （army_reserve.js warmNamedLater。段を def.steps に持たない戦の口 def.namedLater）。姿の鍵は出る時と同じ（豊臣の具足の色 TOYO を重ね・真田は SANADA）。
//   姿・数・強さ・出る刻は同じ。?apx nof41busho で前
k13_domyoji.namedLater = [
  { type: 'busho', o: { ...TOYO, name: '後藤又兵衛', horse: true, hat: 'kabuto' } },
  { type: 'busho', o: { ...TOYO, name: '薄田兼相', horse: true, hat: 'kabuto_g' } },
  { type: 'busho', o: { ...TOYO, name: '明石全登', invuln: true, horse: true, hat: 'kabuto_m' } },
  { type: 'busho', o: { ...TOYO, name: '真田信繁', invuln: true, horse: true, ...SANADA } },
  // 12/12 05 UTC：伊達の着陣（約102秒）の片倉重綱 49ms・伊達政宗 61ms（馬つきの名の将の形づくり）も支度で温める（味方 team 0・伊達の具足 DATE）。?apx nof41busho で前
  { team: 0, faction: 'tokugawa', type: 'busho', o: { ...DATE, name: '片倉重綱', invuln: true, horse: true, hat: 'kabuto_m' } },
  { team: 0, faction: 'tokugawa', type: 'busho', o: { ...DATE, name: '伊達政宗', invuln: true, horse: true, hat: 'kabuto', flag: 'date_hinomaru' } },
  // 12/12 09 UTC：④の誉田で出る神保相茂（馬つき・味方）の形づくり（seatLegs の馬上の胴 bodyGeometry と馬）が一コマ 67〜107ms（_f19・291秒）。支度で温める。?apx nof41busho で前
  { team: 0, faction: 'tokugawa', type: 'busho', o: { name: '神保相茂', invuln: true, horse: true } },
  // 12/12 09 UTC：③の山川賢信（明石全登と同じ手で出る）も一コマ 31〜33ms（_f19 の SPAWNLOG・181〜220秒）。支度で温める。?apx nof41busho で前
  { type: 'busho', o: { ...TOYO, name: '山川賢信' } },
  // 12/12 17 UTC：④の毛利勝永（馬つき・毛利勝永の手の頭）の出が一コマ 23〜27ms（_f19 の SPAWNLOG・256〜313秒）。支度で温める。?apx nof41busho で前
  { type: 'busho', o: { ...TOYO, name: '毛利勝永', invuln: true, horse: true, hat: 'kabuto_m' } },
];
k13_domyoji.namedKeepMax = 9;   // 九人の取り置き（形の置き場の記憶は名の将五人分だけ増える）

// 波の間は一番近い波の兵を迎えて突く（botBrain と、逆寄せの間の退き足 botWithdraw の両方から）
const K13H = {};
function k13WaveBot(b, inp, goTo) {
  const p = b.player, u = p.u, patientStrike = K13H.ps, canStrike = K13H.cs;
  const J = b._k780j, wg = J && !J.done && J.wave?.g;
  if (wg && patientStrike && canStrike && !/[?&]k1212k13w=0/.test(globalThis.location?.search || '')) {
    let t = null, best = 45;
    for (const e of wg.units) {
      if (!e.alive || e.gone || e.fleeing || e.dying || e.noTarget || !canStrike(p, e)) continue;
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d < best) { best = d; t = e; }
    }
    if (t) {
      if (p.lock && p.lock !== t) inp.e.add('KeyQ');
      inp.guardHold = false;
      p.yaw = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
      // 12/19 08:00 UTC クラウド k13_domyoji の持ち主（11096 の続き：bot が波の一m 内でも討0〜1）：波の間の数え（act bot 0753）で、波の兵を的にした
      //   五百六十八回のうち四百三十五回は六m より遠く（歩きで寄せ切れず）、届く所は十八回だけ。太刀の bot は二・二m で足を止め、太刀の届く一・九m に入らなかった。
      //   太刀は一・五m まで詰め、八m より遠く気力が六割より多い間は走って寄る（遊び手の側だけ・波の数と強さは同じ・?k1219k13r=0 で前）
      const k13r = !/[?&]k1219k13r=0/.test(globalThis.location?.search || '');
      const stopR = k13r && p.weapon === 'sword' ? 1.5 : 2.2;
      if (best > stopR) goTo(p, inp, t.pos.x, t.pos.z, stopR); else inp.k.delete('KeyW');
      patientStrike(p, inp, t, best, true);
      // 12/19 16:25 UTC クラウド k13_domyoji の持ち主（act bot 1557 の POSLOG：波が本人の十m 内に着いた時の気力が 5〜28＝突きの下限三割五分を割り、波の中で突けず討0）。
      //   走って寄るのは波が二十m より遠く気力が八割より多い間だけにし、着いた時に突く気力を残す（遊び手の側だけ・?k1219k13t=0 で前の八m・六割）
      const k13t = !/[?&]k1219k13t=0/.test(globalThis.location?.search || '');
      if (k13r && best > (k13t ? 20 : 8) && p.sta > p.maxSta * (k13t ? 0.8 : 0.6)) inp.runHeld = true;
      // 12/13 クラウド k13_domyoji の持ち主：波の兵はみな本人を狙うので『隙を待つ』突きは一度も出なかった（逆寄せの POSLOG・波が一〜五m・討0）。
      //   命が半分より多い間は、届けば隙を待たずに突く（人の遊び手も波の中では突き続ける。敵は弱めない・?k1213k13s=0 で前）
      if (k13KeepStrike(b) && best < (p.weapon === 'sword' ? 1.9 : 2.8) && canStrike(p, t) && p.cd <= 0 && !p.pending && p.sta > p.maxSta * 0.35 &&
          (p.weapon === 'sword' || (!p.guard && p.time - (p.guardOffT ?? -9) > 0.45))) inp.leftPressed = true;
      return true;
    }
    // 12/12 20:30 UTC クラウド k13_domyoji の持ち主（19:45 の残り：★斬り合う相手が少ない 3本に3本。波が四十五m 外の時は共通の退き足へ戻り、波から 97→228m 離れた）：
    //   波の間は四十五m より遠くても、生きた波の兵の真ん中へ寄る（?k1212k13w=0 で前）
    let sx = 0, sz = 0, n = 0;
    for (const e of wg.units) if (e.alive && !e.gone && !e.fleeing && !e.dying && !e.noTarget) { sx += e.pos.x; sz += e.pos.z; n++; }
    if (n) {
      inp.guardHold = false;
      const lim = b.world?.def?.moveLim || 176;
      goTo(p, inp, Math.max(-lim, Math.min(lim, sx / n)), Math.max(-lim, Math.min(lim, sz / n)), 3);
      return true;
    }
  }
  return false;
}
// 波の間で命が半分より多ければ、共通の act の癖（本人を狙う刃が十m 内にいれば受けるだけ）に突きを消させない（playbot.js def.botKeepStrike・?k1213k13s=0 で前）
function k13KeepStrike(b) {
  if (/[?&]k1213k13s=0/.test(globalThis.location?.search || '')) return false;
  const u = b.player?.u, J = b._k780j;
  return !!(u?.alive && u.hp > u.maxHp * 0.5 && J && !J.done && J.wave?.g);
}
k13_domyoji.botKeepStrike = k13KeepStrike;
// 16:25 持ち主：逆寄せの間は戦の決着の後の退き（b.withdrawal）が立っていて、playbot は botBrain を呼ばず退き足で馬を走らせ、波から 130→283m 離れた（act bot 1618 の記録 B25/25/167/Mend）。
//   波の間だけは波を迎え、ほかは共通の退き足と同じ（殿の向こうへ四十m）
k13_domyoji.botWithdraw = (b, inp, { goTo }) => {
  if (k13WaveBot(b, inp, goTo)) return;
  const p = b.player, u = p.u, g = b.withdrawal?.guard;
  const foe = b.army.nearestEnemy(u, 40, (o) => !o.fleeing && !o.noTarget && !o.isStruct);
  const own = g && g.team === u.team, c = own ? g.center() : u.pos;
  const dx = own ? g.fleeDir.x : foe ? u.pos.x - foe.pos.x : -Math.sin(p.yaw);
  const dz = own ? g.fleeDir.z : foe ? u.pos.z - foe.pos.z : -Math.cos(p.yaw);
  const d = Math.hypot(dx, dz) || 1, lim = b.world?.def?.moveLim || 176;
  goTo(p, inp, Math.max(-lim, Math.min(lim, c.x + dx / d * 40)), Math.max(-lim, Math.min(lim, c.z + dz / d * 40)), 3);
};
// 段の間（dp.on）も bot の頭をこの戦の botBrain に通す（playbot は botBrainDepth が無いと段の間 depthBot だけを回し、逆寄せの波を迎える所へ来なかった）。
//   段の間の歩き方は下で同じ depthBot へ渡すので変わらない
k13_domyoji.botBrainDepth = true;
k13_domyoji.botBrain = (b, inp, { goTo, patientStrike, canStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  if (!u.alive) return;
  // 12/12 16:10 UTC クラウド k13_domyoji の持ち主（15:15 の未：終の逆寄せから bot の討ち取りがほぼ0）：
  //   逆寄せの間も bot は済んだ段の行き先（depthBot）へ歩き、寄って来た波を斬らなかった。樫井と同じく、波の間は一番近い波の兵を迎えて突く
  K13H.ps = patientStrike; K13H.cs = canStrike;
  if (k13WaveBot(b, inp, goTo)) return;
  if (F.dp && F.dp.on) { depthBot(b, inp, goTo); return; }
  if (F.ending) return;
  inp.k.delete('KeyW');
  goTo(p, inp, START.x - 6, START.z, 3);
};

// 12/12 22:10 UTC クラウド k13_domyoji の持ち主（★斬り合う相手が少ない 5本に5本・13分で討2〜10）：POSLOG で②の頂と③の野で本人の十五m 内に敵が九〜四十九人、
//   命は百のままなのに、共通の避け足（survive の囲まれた・一人で離れた）で退き続けて百秒余り突かず（討0）・逆寄せの間も『避』で波から離れた。
//   ②③と逆寄せの間、命が六割より多く八m 内に刃の敵が居れば退かずに受けて立つ（playbot survive の botDuel・真田丸・鳶ヶ巣山と同じ口。遊び手の側だけ・敵は弱めない・?k1212k13d=0 で前）
k13_domyoji.botDuel = (b) => {
  if (/[?&]k1212k13d=0/.test(globalThis.location?.search || '')) return false;
  const u = b.player?.u, D = b.flags.dp;
  const J = b._k780j, wave = J && !J.done && J.wave?.g;
  // 12/19 10:35 UTC クラウド k13_domyoji の持ち主（台帳 11403・act bot 1016 ★斬り合う相手が少ない『13分で8人』）：波の兵の倒れの出所を数えると
  //   四十二人のうち本人は二人、ほかは伊達・本多の将と自分の組の侍が本人の十〜二十m で討った。波が来ると四歩半に三人（ring）で bot が『避』に入り、
  //   走って味方の列へ退いて気力が六〜三十に落ち、波は味方に溶けた。逆寄せの間は命の下限（二割）があり倒れないので、
  //   命が四割五分より多い間は、囲まれても（mobbed・三人）その場で受けて斬り合う（遊び手の側だけ・波の数と強さは同じ・?k1219k13m=0 で前）
  if (wave && u?.alive && u.hp > u.maxHp * 0.45 && u.hpFloor > 0 && !/[?&]k1219k13m=0/.test(globalThis.location?.search || '') &&
      b.army.nearestEnemy(u, 8, (o) => !o.fleeing && !o.noTarget && !o.isStruct && o.type !== 'gun' && o.type !== 'bow')) return 'hard';
  if (!u?.alive || u.hp <= u.maxHp * 0.6) return false;
  if (!wave && !(D?.on && (D.i === 1 || D.i === 3))) return false;
  // 12/19 11:50 UTC クラウド k13_domyoji の持ち主（台帳 11421：波が本人の二〜四m に来ても討0・act bot 1138 の POSLOG で『避』）：
  //   波（二十五人）が着くと四歩半の内に刃の敵が三人を越え、下の『囲まれたら受けない』で共通の避け足に戻り、命百のまま波から退き続けた。
  //   逆寄せの間は命の下限（k780 の hpFloor 0.2・二割で組頭が締める）があり倒れないので、命が七割五分より多い間は囲まれても受けて立つ（12:20 一本目の後：半分では波の中で二割を切り十一分で締まる回が四本に二本 → 七割五分）
  //   （遊び手の側だけ・波の数と強さ・本人の太刀は同じ・?k1219k13s2=0 で前）
  if (wave && u.hp > u.maxHp * 0.75 && !/[?&]k1219k13s2=0/.test(globalThis.location?.search || '')) return !!b.army.nearestEnemy(u, 10, (o) => !o.fleeing && !o.noTarget && !o.isStruct);
  // 12/12 23:45 UTC 持ち主（act bot 2339：③の290秒、薄田兼相の手に囲まれ（囲）たまま受けて立ち、命75→0 が四秒＝台帳 10611 の未）：
  //   囲まれた時（mobbed・四歩半の内に刃の敵が三人）は受けて立たず、共通の避け足で味方の列へ退く（?k1212k13d=0 で前）
  if (u.mobbed) return false;
  let ring = 0;
  b.army.forNear(u.pos.x, u.pos.z, 4.5, (o) => { if (o.alive && o.team !== u.team && !o.fleeing && !o.isStruct && !o.noTarget && o.type !== 'gun' && o.type !== 'bow') ring++; });
  if (ring >= 3) return false;
  // 12/20 02:40 UTC クラウド k13_domyoji の持ち主（act bot 0229 の〔失〕：③の282秒から十三分、本人が (25,2) で味方に挟まれ、八m 内の『新手』の待つ備の一人（order move・_rsv）と
  //   受けて立ち続け、千百四十四振って当たり十四・討4 のまま薄田の手へ向かわず時間切れ）：待つ備（_rsv・isReserve）と歩みの途中の組（move）の者は受けて立つ相手に数えない（?k1220k13r=0 で前）
  const rsvOk = /[?&]k1220k13r=0/.test(globalThis.location?.search || '');
  return !!b.army.nearestEnemy(u, 8, (o) => !o.fleeing && !o.noTarget && !o.isStruct && o.type !== 'gun' && o.type !== 'bow' && (rsvOk || !(o.group?._rsv || o.group?.isReserve || o.group?.order === 'move')));
};

// 戦の進行の札：五つの目標（段の 0・1・3・5・6）
const dpAt = (k) => (rt) => (rt.flags.dp?.i ?? -1) >= k || (rt.flags.dp && !rt.flags.dp.on && rt.flags.begun);
// 立て直す間も済んだ段に印を付け、次の目標を示す（主の目標の切替と同じ境目）。
STAGES.k13_domyoji = [[GOALS[0]], [GOALS[1], dpAt(1)], [GOALS[2], dpAt(2)], [GOALS[3], dpAt(4)], [GOALS[4], dpAt(6)]];

// ======================================================================
// K651（kaito 11/25「立場を入れ替えるだけでできる戦は全部の家でそうする」）：道明寺の戦場を建てる所だけを出す。
//   伊達編 e10 は domyojiField(rt) を呼び、遊ぶ側（片倉の鉄砲騎馬隊）・備・行き先・勝ち負けだけ入れ替える（docs/k651_howto.md）。
//   中身は徳川の setup と同じ手（身の回りの場・忠輝の陣・小松山の頂の旗・誉田八幡の社と鳥居・誉田の民家）。徳川の setup は前のまま
export const DOMYOJI_WORLD = k13_domyoji.world;
export const DOMYOJI_TIMESLIP = k13_domyoji.timeslip;
export function* domyojiField(rt) {
  timeslipField(rt);
  yield;
  flags(rt);
}
// 行き先を置く物差し（手で数を写さない）。東（奈良の側）が +x、北が −z。小松山は中ほど、石川はその西
export const DOMYOJI_AT = { start: START, slope: SLOPE, top: TOP, ishiX: ISHI_X, nogawa: NOGAWA, honda: HONDA, rear: REAR, hachiman: HACHIMAN };
// K661（11/29 stall_kick 係 iMac・六の型）：道明寺の両軍の布陣を出す。伊達は徳川方＝徳川編と同じ側（側の入れ替え無し）。
//   toku＝setup が置く大和口の徳川方（手勢＝本人の手は除く）、advance＝徳川編の始めの二秒の下知（水野・本多・忠明が小松山の斜面へ寄せる）、
//   depth＝陣立ての表（徳川三万四千・豊臣一万八千の備。伊達・片倉・政宗の備は rt.flags.date／katakura／masamune に結ぶ）、realCap・lazyFrom
export const DOMYOJI_ARMY = {
  *toku(rt) { yield* tokuForces(rt, { mine: false }); },
  advance(rt) {
    const F = rt.flags;
    [F.mizuno, F.honda, F.tadaaki].forEach((g, i) => { if (g && g.count) { g.calm = false; g.order = 'attack'; g.seekRange = 45; g.anchor = { x: SLOPE.x + 14 + i * 4, z: SLOPE.z + (i - 1) * 10 }; } });
  },
  recoat,
  depth: DEPTH13,
  realCap: (id) => (isTouch ? 250 : 300 + fujinRealN(id)),
  lazyFrom: () => START,
};
export { k13_domyoji };
export default k13_domyoji;
// K652②（11/25 Sanae）：殿の後の続きの段（煙の中の殿）。tokugawa_more.js
import { moreSteps, MORE } from './tokugawa_more.js';
import { drainSteps } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { allyGroupK } from './bhelp.js';
moreSteps(k13_domyoji, MORE.k13_domyoji);
// 12/12 15:10 UTC クラウド k13_domyoji の持ち主（ikusa_rules の斬り合う数・act bot 1448 の2本とも★斬り合う相手が少ない＝13〜14分で討8・13）：
//   終の逆寄せ（k780_jikan の『取って返す新手』二十五人）が、出た時の本人の所へ歩いたまま本人の動きを追わず、本人から 234m 先まで離れたり、
//   本人の五十〜八十m 手前で伊達勢に吸われて崩れ、五つの波から本人の討ち取りが 4。→ 三秒ごとに寄せる先を本人の所へ直し、
//   波の真ん中が本人の七十m 内の間は本人でない者の刃に二・五倍固く（旧大坂編の道明寺・設楽原と同じ手。波の数・本人の太刀は同じ・?k1212k13w=0 で前）
k13_domyoji.k780WaveTick = (rt, W, dt) => {
  if (/[?&]k1212k13w=0/.test(globalThis.location?.search || '') || (W.k13T = (W.k13T || 0) - dt) > 0) return;
  W.k13T = 1;   // 12/19 15 UTC：波の的の見直しを一秒ごとに（前は三秒）
  const p = rt.player?.u?.alive && rt.player.u.pos;
  if (!p || W.g.routed) return;
  if (W.g.order === 'attack') W.g.anchor = { x: p.x, z: p.z };
  // 12/26 13:05 UTC クラウド k13_domyoji の持ち主（act bot --mobile 1234：終の逆寄せの間、勝ちの後に持ち場で待つ味方の組（水野・神保・松平・片倉・本多。hold・探す距離0）が
  //   波の兵の二十五m 内で二十秒止まる回が二十二）：波の真ん中から三十m 内の待つ味方の組だけ、探す距離を十八m に（act bot 1305 で十m では二十二→十七回）（寄って来た波の兵には槍を向ける。追っては出ない・
  //   波の固さ defMultNpc は前のまま・?k1226k13aw=0 で前）
  if (rt.flags.ending && W.g.count && !/[?&]k1226k13aw=0\b/.test(globalThis.location?.search || '')) {
    const wc = W.g.center();
    for (const g of rt.army.groups) {
      if (g.team !== 0 || !g.count || g.routed || g.order !== 'hold' || g.isPlayerSquad || (g.seekRange || 0) >= 18) continue;
      const gc = g.center();
      if (Math.hypot(gc.x - wc.x, gc.z - wc.z) < 30) g.seekRange = 18;
    }
  }
  // 16:15 持ち主：見えない所から歩かせる行軍の間（k712March の order move）は行き先が出た時の本人の所のままで、本人が段の行き先へ歩くと波が 117→153m と離れた（act bot 1559-3）→行き先も本人へ
  else if (W.g.order === 'move' && W.g._k712Walk && W.g.dest) W.g.dest = { x: p.x, z: p.z };
  const c = W.g.count && W.g.center?.();
  // 12/19 04 UTC クラウド k13_domyoji の持ち主（act bot 0401：二つ目・三つ目の波が本人の七〜十m に来て二十二→五人に減ったのに本人の討0＝周りの伊達勢・水野勢の刃が先に討った）：
  //   波の真ん中が本人の四十m 内の間は本人でない者の刃に四倍固く（信貴山の六倍・鳶ヶ巣山の三・五倍と同じ共通の口。本人の太刀と波の数・強さは同じ・?k1219k13n=0 で前）
  const dd = c ? Math.hypot(c.x - p.x, c.z - p.z) : 1e9;
  const k19 = !/[?&]k1219k13n=0/.test(globalThis.location?.search || '');
  // 12/19 13:40 UTC クラウド k13_domyoji の持ち主（act bot 1330 の逆寄せ：二つ目の波が出た所（本人の九十m）で十五秒のうちに二十五→九人に溶け、本人へ着かずに崩れた＝道中の伊達勢・水野勢に討たれた）：
  //   本人の五十m 内に着くまで（W.arr が無い間）は遠くても二・五倍の固さを掛ける（波の数・強さ・本人の太刀は同じ・?k1219k13a=0 で前）
  const far = dd < 70 || (W.arr == null && !/[?&]k1219k13a=0/.test(globalThis.location?.search || ''));
  W.g.defMultNpc = dd < 40 && k19 ? 4 : far ? 2.5 : 1;
  //   刃の固さ（defMultNpc）は伊達の騎馬鉄砲の玉には効かず、四倍にした後も波は本人の二十〜三十m で二十二→十人に溶けた（act bot 0406）。玉と矢にも同じ固さ（共通の g.missileCover）
  W.g.missileCover = k19 ? (dd < 40 ? 4 : far ? 2.5 : undefined) : undefined;
  //   （波の的を本人にする直し＝g.focus は共通の k780_jikan.js の K511 が毎コマ上書きするので、共通の部品と一緒に枝 claude/k13-domyoji-all-1219 で取り込む）
  // 12/19 22:40 UTC クラウド k13_domyoji の持ち主（act bot --mobile 七本のうち四本が逆寄せの二波目・三波目で命二割を切り『退』で 623〜675秒に締まった＝十二分に届かない。
  //   POSLOG＝波の弓六張と前の波の残りの弓・鉄砲が本人の七十m 内から撃ち続け、斬り合いの最中に命 84→46 と二十秒で削った）：
  //   本人の命が半分を切っている間は、波の弓・鉄砲は撃ち方を止めて控える（④⑤の真田の鉄砲 hondaFire の『命七割五分で撃たない』と同じ考え。
  //   斬り合いの刃・波の数と強さは同じ・命が半分を越えれば撃ち方を戻す・?k1219k13hf=0 で前）
  if (!/[?&]k1219k13hf=0/.test(globalThis.location?.search || '')) {
    const me = rt.player.u, weak = me.hp < me.maxHp * 0.5;
    if (weak && !W.k13hf) { W.k13hf = { fire: W.g.fire, hold: W.g.holdFire }; W.g.fire = false; W.g.holdFire = true; }
    else if (!weak && W.k13hf) { W.g.fire = W.k13hf.fire; W.g.holdFire = W.k13hf.hold; W.k13hf = null; }
  }
  // 12/19 23:15 UTC クラウド k13_domyoji の持ち主（22:45 の【未】：弓・鉄砲を控えさせた後も三本に一本、波の刃に囲まれ命二割を切り『退』で 584秒に締まった）：
  //   逆寄せの間は戦の update（huntPlayer）が止まるので、③④で入れた『命が半分を切ったら敵の刃は本人へ0.4倍（三割五分の下は0.3倍）・同時に打つのは三人まで・七割で戻す』が
  //   新しく出た波の組に掛からず（③④の0.6倍のそろえも）、素の重さで四人に打たれていた → 逆寄せの間もここで同じ手を掛ける（波の数・強さ・味方への刃・本人の太刀は同じ・?k1219k13lw=0 で前）
  if (!/[?&]k1219k13lw=0/.test(globalThis.location?.search || '')) {
    const me = rt.player.u, low = me.hp < me.maxHp * 0.5, back = me.hp >= me.maxHp * 0.7;
    //   23:40 POSLOG（2332 の2本とも退）：波の組『取って返す新手』は本人への倍が無いまま（素の1.0）。ほかの段の敵は huntPlayer が一秒ごとに0.6倍へそろえるが逆寄せの間は止まる → ここでも同じく0.6倍へ
    for (const g of rt.army.groups) if (g.team === 1 && g.dmgMultPlayer == null && (g.dmgMult ?? 1) > K13PM) g.dmgMultPlayer = K13PM;
    if (low) { const lm = me.hp < me.maxHp * 0.35 ? 0.3 : 0.4; for (const g of rt.army.groups) if (g.team === 1) { if (g._k13lo === undefined && Math.min(g.dmgMult ?? 1, g.dmgMultPlayer ?? 9) > lm) g._k13lo = g.dmgMultPlayer ?? null; if (g._k13lo !== undefined) g.dmgMultPlayer = Math.min(lm, g._k13lo ?? 9, g.dmgMult ?? 1); } }
    else if (back) { for (const g of rt.army.groups) if (g._k13lo !== undefined) { g.dmgMultPlayer = g._k13lo; delete g._k13lo; } }
  }
  // 12/19 09 UTC クラウド k13_domyoji の持ち主（台帳 11362・せっかちの bot 0815 ★★『何もする事が無いまま九十三秒』）：
  //   波一が本人の十m まで来て討たれ九人に減った後、残りは本人から離れて味方と斬り合い、共通の『着いて四十五秒』まで次の波が出なかった。
  //   → 本人の所まで一度来た波が四割より少なく減り、真ん中が本人の二十m より遠いまま九秒たてば、残りは退いて（崩れ）次の新手を早く呼ぶ
  //   （波の数・強さ・本人の太刀は同じ・?k1219k13f=0 で前）
  // 12/20 02:35 UTC クラウド k13_domyoji の持ち主（台帳 12283 の【未】・act bot 0215／0223 の POSLOG：退で締まった回は命が波の間に百へ戻っていて、
  //   一つの波の中で十秒ほどに 100→20・100→23 と一息に削られていた＝囲み（同時に四〜五人）の重なり）：五秒のうちに命の三割より多く削られたら、
  //   一・五秒だけ周りの刃を構え直させる（天王寺の playerCounterUntil と同じ口。同時に打つ数・波の数と強さ・本人の太刀は同じ・?k1220k13b=0 で前）
  if (!/[?&]k1220k13b=0/.test(globalThis.location?.search || '')) {
    const me = rt.player.u, A = rt.army, hs = W.k13hs || (W.k13hs = []);
    hs.push(me.hp); if (hs.length > 5) hs.shift();
    if (hs[0] - me.hp > me.maxHp * 0.3 && !(A.playerCounterUntil > A.time)) { A.playerCounterUntil = A.time + 1.5; hs.length = 0; hs.push(me.hp); }
  }
  // 12/24 22:05 UTC クラウド k13_domyoji の持ち主（台帳 21:40 の【未】・act bot 2125＝622秒で『退』：二波の騎馬の侍大将の手の踏み当たりが受けた傷の一番（騎馬 58）。
  //   踏み当たりは二・二秒ごとに当たり、本人をよろめかせて周りの刃を呼ぶ）：本人の命が半分を切っている間は、馬の胸で本人を踏まない（army_think trample の __trampleT を延ばす）。
  //   刃の斬り合い・波の数と強さ・騎馬の寄せ・本人の太刀は同じ・半分を越えれば戻る・?k1224k13tr=0 で前
  if (!/[?&]k1224k13tr=0/.test(globalThis.location?.search || '')) {
    const me = rt.player.u;
    if (me.hp < me.maxHp * 0.5) me.__trampleT = Math.max(me.__trampleT || 0, rt.army.time + 1.3);
  }
  if (/[?&]k1219k13f=0/.test(globalThis.location?.search || '') || W.g.order === 'flee' || W.g.routed) return;
  if (W.arr != null && (W.g.count || 0) <= W.n * 0.4 && dd > 20) W.k13left = (W.k13left || 0) + 1; else W.k13left = 0;
  if (W.k13left >= 9) W.g.order = 'flee';
};
// 12/20 02:40 UTC クラウド k13_domyoji の持ち主（台帳 12283 の【未】：逆寄せを十四波に延ばした後も act bot 三本に一本、波を重ねる間に命が削れ続け
//   二割を切って『退』で十二分前に締まる）：組頭が『次の新手が来るぞ。息を整えよ』と言う波の間（gap）に、本人の命を一割五分だけ戻す
//   （史実の誉田の撃ち合いの合間の息継ぎ。波の数と強さ・本人の太刀は同じ・一つの間に一度だけ・八割五分より上は足さない・?k1220k13h=0 で前）
k13_domyoji.k780HoldTick = (rt) => {
  const J = rt._k780j, u = rt.player?.u;
  if (!J || J.done || J.wave || J.gap == null || !u?.alive || J.k13hI === J.i || /[?&]k1220k13h=0/.test(globalThis.location?.search || '')) return;
  J.k13hI = J.i;
  if (u.hp < u.maxHp * 0.85) u.hp = Math.min(u.maxHp * 0.85, u.hp + u.maxHp * 0.15);
};
// 12/25 12:10 UTC クラウド k13_domyoji の持ち主（act bot --mobile 1159：終の逆寄せの二波目で命が二割二分を切り、共通の『退』で 575秒に締まった＝十二〜十八分に届かない。
//   上の息継ぎ（k780HoldTick）の後も残った回）：稲生と同じ共通の口 k780Stay＝十二分までは『退』で締めない（逆寄せの間は命の下限二割で倒れない・
//   波は本人が討たねば進まず、十七分の刻で締まる。波の数と強さ・本人の太刀は同じ・?k1225k13st=0 で前）
if (!/[?&]k1225k13st=0\b/.test(globalThis.location?.search || '')) k13_domyoji.k780Stay = true;
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k13_domyoji, [['小松山', TOP], ['道明寺', NOGAWA], ['誉田', HONDA], ['誉田八幡', HACHIMAN]]);
