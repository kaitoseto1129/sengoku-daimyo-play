// 近くの本物の兵へ替える範囲（m）。以前の adaptive_quality.js は段が一度も進まず常に 60 だった（10/21 に消した）
// 長篠編 一戦目　長篠城籠城（天正三年五月十四日〜十六日）
// 寒狭川と宇連川の合わさる崖の上の城。北の大手から武田の大軍が寄せ、奥平信昌の五百が塀の内で守る。
// 流れ：①大手門と北の塀への寄せ ②兵糧蔵に火矢 ③夕暮れ、鳥居強右衛門を川まで送り出す ④二日後、強右衛門の知らせ ⑤最後の寄せを後詰の旗まで凌ぐ
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { distToPolyline, nearHideRequest, ARMY_REAL_P, ARMY_REAL_R, ARMY_REAL_NEAR } from './world.js';
import { LIGHT_HIDE_R } from './world_army_shader.js';
import { stumps, nobori, hut, kabukimon, tawara, jinCamp, village, tobiraLeaf, bobosaku, takataba, tateNarabi, yagura, solidRect, makeSimpleBatch, pushSimpleBatch, finalizeSimpleBatch } from './props.js';
import { woodTex } from './nature.js';
import { flagTexture } from './textures.js';
import { horseStyleFor } from './units_model.js';
import { rockShape, groundRocks } from './rock_shape.js';
import { rockFill } from './world_vegetation.js';
const F51ROCK = typeof location !== 'undefined' && !/[?&]f51rock=0(&|$)/.test(location.search);   // 12/12 F51：崖の岩の黒い楔（下の ROCK_MAT）
import { sfx } from './audio.js';
import { moraleWord } from './hud.js';
import { timeSkipGoal } from './center_call.js';
import { gauss, nm, centerOf, unitPos, wallLine, samaTs, guardRecover, hpBarSystem, strengthBanner, prewarmLooks, k712March } from './bhelp.js';
import { k830WaveSpot, seenSpot, inFrameSpot } from './spawn_sight.js';
import { isTouch } from './touch.js';
import { fujinRealN } from './fujin_layout.js';
import { K, S as SETTINGS, MEM_TIGHT } from './settings.js';
import { camp } from './b_mid.js';
import { carryLadder, startClimb, updateLadders, resetLadders, ladderAlive } from './siege_ladder.js';
import { spearReach } from './weapon_reality.js';
import { monomi } from './castle_parts.js';
import { nakaPrepare } from './naka.js';
import { tabaGeo, tabaMat } from './taketaba.js';
import { reset as flReset } from './floors.js';
import { depth as nagaDepth } from './nagashinojo/depth.js';
import { runnerWay as nagaRunnerWay } from './nagashinojo/runner.js';
import { missionTarget } from './mission_pin_target.js';
const K1211NG = !(typeof location !== 'undefined' && /[?&]k1211ng=0/.test(location.search));   // 12/11 クラウドわ：強右衛門を送る段のピン
const SUNE_MK = 'suneGuide';
const K1224LP_OFF = typeof location !== 'undefined' && /[?&]k1224lp=0/.test(location.search);
let nagaWavePop = false;
let nagaRunFar = 0;   // 12/24 23:30 信長で出陣の逆寄せ：着いた後も本人から十八m より遠い波の兵は駆ける（k780RunFar）
const K1224RF_OFF = typeof location !== 'undefined' && /[?&]k1224rf=0(&|$)/.test(location.search);
const K1225RK_OFF = typeof location !== 'undefined' && /[?&]k1225rk=0(&|$)/.test(location.search);
const K1225RO_OFF = typeof location !== 'undefined' && /[?&]k1225ro=0(&|$)/.test(location.search);
const K1224FM_OFF = typeof location !== 'undefined' && /[?&]k1224fm=0(&|$)/.test(location.search);
const K1225KW_OFF = typeof location !== 'undefined' && /[?&]k1225kw=0(&|$)/.test(location.search);
const K1224WA_OFF = typeof location !== 'undefined' && /[?&]k1224wa=0(&|$)/.test(location.search);
const K1225KL_OFF = typeof location !== 'undefined' && /[?&]k1225kl=0(&|$)/.test(location.search);   // 12/25 04:15 籠城の逆寄せの波が本人の前の塀に梯子を二丁掛けて登る
const K1225RR_OFF = typeof location !== 'undefined' && /[?&]k1225rr=0(&|$)/.test(location.search);   // 12/25 23:45 籠城の逆寄せも本人から十八m より遠い波の兵は駆ける（k780RunFar）
const K1225KA_OFF = typeof location !== 'undefined' && /[?&]k1225ka=0(&|$)/.test(location.search);   // 12/25 03:55 籠城の逆寄せも本人が城の中の間は城攻め（破れ目・門から入る）
const K0102HT_OFF = typeof location !== 'undefined' && /[?&]k0102ht=0(&|$)/.test(location.search);   // 01/02 梯子の足もとで順を待つ寄せ手も、待つ間は目の前の塀を打つ（wallPoke）
// 01/02 06:20 UTC クラウド 長篠城の一時間の持ち主：兵糧蔵の火を一の寄せの五十五秒→百秒に（?k0102fw=0 で前・紙 docs/specs/nagashinojo_fw_0102.md）
const K0102FW_OFF = typeof location !== 'undefined' && /[?&]k0102fw=0(&|$)/.test(location.search);
// 01/02 11:20 UTC クラウド 長篠城の一時間の持ち主：総がかりの本人の前の梯子の寄せを、報せの段（強右衛門・三十二秒）の間に竹束の陰で作って待たせる（?k0102pl=0 で前・紙 docs/specs/nagashinojo_pl_0102.md）
const K0102PL_OFF = typeof location !== 'undefined' && /[?&]k0102pl=0(&|$)/.test(location.search);
// 01/02 15:05 UTC クラウド 長篠城の一時間の持ち主：一の寄せの本人の前の梯子の寄せ（二十八・六十二秒）を、城主の話の間に竹束の陰で作って待たせる（?k0102lw=0 で前・紙 docs/specs/nagashinojo_lw_0102.md）
const K0102LW_OFF = typeof location !== 'undefined' && /[?&]k0102lw=0(&|$)/.test(location.search);
const K0102PW_OFF = typeof location !== 'undefined' && /[?&]k0102pw=0(&|$)/.test(location.search);   // 01/02 待たせた梯子の組は本人でない者の刃を四割だけ受ける
// 01/02 12:40 UTC クラウド 長篠城の一時間の持ち主：一の寄せの引き鉦・退けた時に、塀の外に残った本人の前の梯子の寄せも坂の下へ退かせる（?k0102lb=0 で前・紙 docs/specs/nagashinojo_lb_0102.md）
const K0102LB_OFF = typeof location !== 'undefined' && /[?&]k0102lb=0(&|$)/.test(location.search);
const K0102LB2_OFF = typeof location !== 'undefined' && /[?&]k0102lb2=0(&|$)/.test(location.search);
const K0102MV_OFF = typeof location !== 'undefined' && /[?&]k0102mv=0(&|$)/.test(location.search);   // 01/02 前の波の残りの号令 move を本人の八m 内で攻めへ
const K0102BK_OFF = typeof location !== 'undefined' && /[?&]k0102bk=0(&|$)/.test(location.search);   // 01/02 脇差の無い弓・鉄砲が塀ごしに本人へ張り付いたら塀の外十二m へ退く
const K1224NB_OFF = typeof location !== 'undefined' && /[?&]k1224nb=0(&|$)/.test(location.search);   // 12/24 22:05 城攻めの波の兵が本人の三・五m 内で狙いを保つ
const K1224WX_OFF = typeof location !== 'undefined' && /[?&]k1224wx=0(&|$)/.test(location.search);
const K1225WI_OFF = typeof location !== 'undefined' && /[?&]k1225wi=0(&|$)/.test(location.search);   // 12/25 信長で出陣の逆寄せの出所が城の中の時は塀の北の外へ
const K1225HK_OFF = typeof location !== 'undefined' && /[?&]k1225hk=0(&|$)/.test(location.search);   // 12/25 本人が本丸の時の逆寄せは南の外から搦手の口を抜けて
const K1224WO_OFF = typeof location !== 'undefined' && /[?&]k1224wo=0(&|$)/.test(location.search);
const K1225WN_OFF = typeof location !== 'undefined' && /[?&]k1225wn=0(&|$)/.test(location.search);   // 12/25 14:40 信長で出陣：本人が城の外の時の逆寄せの出所を近い輪（65m）から
const K1225LN_OFF = typeof location !== 'undefined' && /[?&]k1225ln=0(&|$)/.test(location.search);   // 12/25 09:30 信長で出陣：城の中の本人へ、別の曲輪の出所を捨て北の坂から寄せ梯子で登る
import { NB, NB_WORLD, NB_AREA, nbRiver } from './nagashinojo/wide.js';   // 12/09 クラウドし K834：城と北の坂・川筋は絵図のまま、外の陣と原だけ伸ばす写し
import { SH, shSide, allyGroup, enemyGroup, shPos, shGhostTick } from './nagashinojo/side.js';   // K661：両軍の側（元の戦と武田編 d10 が同じ setup・update を使う）
import { sideGuard } from './guard_refill.js';   // 深手で囲まれたら近くの味方の組が横へ（設楽原・長久手と同じ共通の形）
import { isEn, addEn } from './i18n.js';
import { tedoMemCap } from './tedorigawa/yasumi.js';
import { MEM_BUDGET, realCapOf } from './device_tier.js';   // K564：記憶4GB 以下の携帯で本物の兵を記憶の予算（205）に収める共通の手
// K516 英語の時だけ長篠城の字の表を読む（日本語の時は読まない・重さ0）
if (isEn()) import('./i18n_nagashinojo.js').then((m) => addEn(m.default)).catch(() => {});

// 共通の道具は、桶狭間だけの支度でも長篠城の定義を伴わない場所へ分ける。
import { ARMOR, farHost, backOf, backTick, markRecyclable, honjin, farVillage, carrion, freeRoom, KIT } from './battle_army_kit.js';
export { ARMOR, farHost, backOf, backTick, markRecyclable, honjin, farVillage, carrion, freeRoom, KIT } from './battle_army_kit.js';

// 一斉射（kaito 0929）：味方の鉄砲の組に「引きつけよ」で撃つのを待たせ、wait 秒の後に「放て」で揃えて撃たせる。
// 撃った後、鉄砲の組から r の内にいる敵の隊は気勢（morale）が hit 下がる。C（clash）があれば軽い大軍も一斉に撃つ。
export function volley(rt, guns, o = {}) {
  const live = () => (guns || []).filter((g) => g && g.count > 0 && !g.routed);
  if (!live().length) return false;
  const who = o.who || '鉄砲頭';
  for (const g of live()) g.holdFire = true;
  if (o.waitLine !== '') rt.say(who, o.waitLine || 'まだじゃ……まだ撃つな。引きつけよ', 2.2);
  rt.after(o.wait ?? 2.4, () => {
    const gs = live();
    for (const g of gs) { g.holdFire = false; g.fire = true; }
    if (o.banner) rt.banner(o.banner[0], o.banner[1] || '');
    rt.say(who, o.line || '放てぇっ！', 1.8);
    if (gs[0]) rt.army.play('gun', gs[0].center(), 1.3);
    if (o.C) o.C.volley(o.side || 'A');
    rt.after(1.2, () => {
      const cs = gs.filter((g) => g.count > 0).map((g) => g.center());
      for (const e of rt.army.groups) {
        if (e.team === (o.self ?? 0) || e.routed || !(e.count > 0)) continue;
        const c = e.center();
        if (!cs.some((q) => Math.hypot(c.x - q.x, c.z - q.z) < (o.r ?? 55))) continue;
        e.morale = Math.max(o.floor ?? 6, (e.morale ?? 60) - (o.hit ?? 24));
      }
      if (o.done) o.done(rt, gs);
    });
  });
  return true;
}

// ---------------- 城の形 ----------------
// 北が -z。城は台地の上（高さ 14）。南と西は崖で、その下を川が流れる
const N_Z = -24, S_Z = 40, W_X = -38, E_X = 32;   // 外の塀（二の丸と本丸をまとめて囲む）
const IN_Z = 10;                                   // 二の丸（北）と本丸（南）の境の塀
const K1212WP_OFF = /[?&]k1212wp=0/.test(globalThis.location?.search || '');   // 塀の根の寄せ手の塀越しの突き（wallPokeAllies）を止める旗
const K1219WD_OFF = /[?&]k1219wd=0/.test(globalThis.location?.search || '');   // 12/19 クラウド 長篠城の持ち主：塀の内の城兵の槍の塀越しの突き下ろし（wallPokeDefenders）を止める旗
const LQ = !/[?&]k1212lq=0/.test(globalThis.location?.search || '');   // 梯子の寄せの足軽の残りを一コマ二人ずつ作る（前は一コマで全部）
const GRQ = !/[?&]k1212grq=0/.test(globalThis.location?.search || '');   // 総がかりの大手の後ろ備えの足軽を一コマ二人ずつ作る（前は一コマで全部）
const GRS = !/[?&]k1219grs=0/.test(globalThis.location?.search || '');   // 後ろ備えの組頭の侍も足軽と同じ列で、錨を大手の内へ移した後に作る（前は侍だけその場で作り本丸の南へずれて止まった）
const GATE = { x: -3, z: N_Z };                    // 大手門（幅6）
const GATE_HITTERS = 6;                            // 一度に大手門を打てる寄せ手の数
const GATE2 = { x: -5, z: IN_Z };                  // 本丸の門（戸はない）
const KARA = { x: 21, z: S_Z };                    // 搦手の口
const HALL = { x: -14, z: 27 };                    // 本丸の館
const KURA = { x: 18, z: -5 };                     // 兵糧蔵
const MID = { x: -3, z: 8 };
const TOP = 14;                                    // 台地の高さ
// 川：寒狭川（西を北から南へ）・宇連川（南を東から西へ）。城の南西で合わさって豊川になる
const KANSA = [[-72, -180], [-63, -110], [-57, -40], [-56, 20], [-58, 62]];
const URE = [[180, 80], [110, 73], [60, 66], [0, 64], [-58, 62]];
const TOYO = [[-58, 62], [-78, 105], [-92, 180]];
// 大手道と、搦手から崖を下りて川べりへ出る細道（強右衛門の道）
const OTE = [[-3, -24], [-4, -52], [-8, -82], [-12, -125]];
const SUNE_PATH = [[21, 36], [21, 43], [33, 44], [41, 47], [48, 51], [55, 55], [58, 58.5]];

// 12/09 クラウドし K834：医王寺山の勝頼の陣（陣幕・柵・竹束・楯・旗・物見）は形を崩さず一つの塊のまま、陣の中心（−30,−162）が写しで動く分だけ北へずらす
const KZ = NB.wz(-162) + 162;
const nbRow = (r) => [...NB.fp(r), ...r.slice(2)];   // [x, z, …] の頭の二つだけを写しで
const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const plateau = (x, z) => sm(52, 47, z) * sm(-47, -42, x) * sm(-76, -36, z) * sm(74, 40, x);
function baseH(x, z) {
  let h = 0.9 * Math.sin(x * 0.03 + 0.4) * Math.cos(z * 0.026) + 0.5 * Math.sin(z * 0.07 + x * 0.02);
  // 北の医王寺山（勝頼の陣）・北東の丘・東の台・対岸の鳶ヶ巣山・西の山
  h += 16 * gauss(x, z, -30, -155, 2600) + 11 * gauss(x, z, 95, -120, 2400) + 9 * gauss(x, z, 150, -10, 3000);
  h += 22 * gauss(x, z, 35, 150, 3400) + 14 * gauss(x, z, -130, 140, 3000) + 17 * gauss(x, z, -140, -40, 3200);
  return h;
}
const heightFn = (x, z) => { const p = plateau(x, z); return TOP * p + baseH(x, z) * (1 - p * 0.85); };
const insideCastle = (x, z, m = 0) => x > W_X - m && x < E_X + m && z > N_Z - m && z < S_Z + m;
// 寄せ手の控えは塀から離れた所で待つ（塀の内の者から 60m ほど離して置く）
const inCastle = (g) => () => { const c = g.center(); return insideCastle(c.x, c.z, 45); };

// ---------------- 小道具（この戦だけで使う形） ----------------
const WOOD = new THREE.MeshStandardMaterial({ vertexColors: true, map: woodTex(), roughness: 0.9, metalness: 0 });
function paint(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function mesh(parts) {
  const m = new THREE.Mesh(mergeGeometries(parts), WOOD);
  m.castShadow = true; m.receiveShadow = true; m.userData.camBlock = true;
  return m;
}
// 12/05 04:58 UTC クラウド 長篠城の持ち主（物差し⑥ 写真 t76：火矢で燃える蔵のまわりに水の支度が一つも無く、「水桶を持て」の台詞と絵が合わない）：
//   籠城の常の備え＝蔵の裏に水溜めの大桶二つと、蓋の上に手桶を三つ積む。当たりは蔵の当たり（半径三・二m）の縁に収まり、通り道を塞がない
function mizuOke(world, x, z) {
  const parts = [], y = world.heightAt(x, z);
  const cyl = (rt, rb, h, px, py, pz, col, seg = 12) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1); g.translate(px, py, pz); parts.push(paint(g, col)); };
  for (const sx of [-0.55, 0.55]) {
    cyl(0.44, 0.4, 0.86, sx, 0.43, 0, 0x6e4f31);
    for (const hy of [0.16, 0.7]) cyl(0.455, 0.45, 0.06, sx, hy, 0, 0x3b2f22);
    cyl(0.4, 0.4, 0.05, sx, 0.84, 0, 0x2a3a40);   // 水の面
  }
  for (const [px, py] of [[-0.24, 0.98], [0.24, 0.98], [0, 1.24]]) {
    cyl(0.17, 0.14, 0.24, -0.55 + px, py, 0, 0x8a6a45, 10);
    cyl(0.175, 0.175, 0.035, -0.55 + px, py + 0.07, 0, 0x3b2f22, 10);
  }
  const m = mesh(parts); parts.forEach(g => g.dispose());
  m.position.set(x, y, z);
  return m;
}
// 磔の柱（宇連川の対岸・二日後の段）：キの字の柱。人は後から縛り付ける（K358 初めての目：対岸に人の塊だけで磔が見えない）
const CLOTH = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
function haritsuke(world, x, z) {
  const grp = new THREE.Group(), wood = [], man = [];
  const box = (arr, w, h, d, px, py, pz, hex, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); g.translate(px, py, pz); arr.push(paint(g, hex)); };
  box(wood, .26, 6.2, .26, 0, 3.1, 0, 0x6a5238);          // 柱
  box(wood, 2.5, .2, .2, 0, 5.0, 0, 0x6a5238);            // 上の横木（両腕）
  box(wood, 1.4, .2, .2, 0, 2.5, 0, 0x6a5238);            // 下の横木（両足）
  box(wood, .9, .3, .9, 0, .15, 0, 0x5a4630);             // 根の土留め
  const wm = mesh(wood); grp.add(wm);
  box(man, .5, .75, .3, 0, 4.45, .2, 0xd9d2bf);           // 白い小袖の胴
  box(man, .5, .6, .3, 0, 3.75, .2, 0xcfc7b2);            // 腰
  box(man, .26, .3, .26, 0, 5.05, .22, 0xb98f68);         // 頭
  box(man, .3, .12, .3, 0, 5.24, .22, 0x1d1712);          // 髷
  box(man, 2.0, .16, .18, 0, 4.82, .2, 0xd9d2bf);         // 両腕を横木へ
  box(man, .16, 1.3, .18, -.36, 3.0, .2, 0xcfc7b2, .32);  // 足は開いて下の横木へ
  box(man, .16, 1.3, .18, .36, 3.0, .2, 0xcfc7b2, -.32);
  const body = new THREE.Mesh(mergeGeometries(man), CLOTH);
  body.castShadow = true; body.visible = false; grp.add(body);
  grp.position.set(x, world.heightAt(x, z), z);
  grp.rotation.y = Math.PI;   // 城（北）へ向ける
  grp.scale.setScalar(1.25);  // 川越し四十m からも柱と人が読める
  return { grp, body };
}
// 宇連川の鳴子の綱（11/18 クラウド 長篠城の持ち主・本物らしさ）：武田は城の者が川を抜けて出ないよう、
//   川に縄を張り鳴子を下げていた（強右衛門はその下を潜って抜けたと伝わる）。両岸に杭、たるんだ縄に板の鳴子を下げる。
//   形は一つにまとめ（一回の描き）、当たりは持たない。強右衛門の道の先（川べりの印）から見える所に置く。
function narukoRope(world, a, b) {
  const parts = [];
  const ha = world.heightAt(a[0], a[1]), hb = world.heightAt(b[0], b[1]);
  const post = (x, z, h) => { const g = new THREE.BoxGeometry(.16, 1.7, .16); g.translate(x, h + .85, z); parts.push(paint(g, 0x5b4630)); };
  post(a[0], a[1], ha); post(b[0], b[1], hb);
  const top = [ha + 1.55, hb + 1.55], low = Math.min(ha, hb) + .55;   // 真ん中は水の少し上までたるむ
  const pt = (t) => { const y = top[0] + (top[1] - top[0]) * t; const sag = 4 * t * (1 - t); return new THREE.Vector3(a[0] + (b[0] - a[0]) * t, y + (low - Math.min(top[0], top[1]) ) * sag, a[1] + (b[1] - a[1]) * t); };
  const N = 14;
  for (let i = 0; i < N; i++) {
    const p0 = pt(i / N), p1 = pt((i + 1) / N), len = p0.distanceTo(p1);
    const g = new THREE.BoxGeometry(.1, .1, len);   // 二十m 先からも読める太さ（細いと川面に消えた）
    const m = new THREE.Matrix4().lookAt(p0, p1, new THREE.Vector3(0, 1, 0));
    g.applyMatrix4(m); g.translate((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2);
    parts.push(paint(g, 0xc4ae7c));
    if (i > 0 && i < N - 1 && i % 2 === 1) {
      // 鳴子：小さな板に竹の管を二、三本（縄から短い紐で下げる）
      const q = pt((i + .5) / N);
      const board = new THREE.BoxGeometry(.42, .26, .05); board.translate(q.x, q.y - .34, q.z); parts.push(paint(board, 0xb39d6a));
      const cord = new THREE.BoxGeometry(.02, .2, .02); cord.translate(q.x, q.y - .12, q.z); parts.push(paint(cord, 0x6e5e44));
      for (const dx of [-.1, 0, .1]) { const c = new THREE.CylinderGeometry(.04, .04, .32, 5); c.translate(q.x + dx, q.y - .55, q.z); parts.push(paint(c, 0x7d8a4a)); }
    }
  }
  const m = new THREE.Mesh(mergeGeometries(parts), CLOTH);
  m.castShadow = true;
  return m;
}
// 武田の金掘りの穴（11/18 クラウド 長篠城の持ち主・本物らしさ）：勝頼は甲斐の金掘り衆に塀の下を掘らせたと伝わる。
//   北東の角の外の斜面に、坑口の木枠・黒い口・掘り出した土の山・もっこを置く。見た目だけ（当たり・兵は持たない）。
function kanahoriPit(world, x, z, rot) {
  const parts = [], dark = [];
  const c = Math.cos(rot), s = Math.sin(rot);
  const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const put = (arr, g, lx, ly, lz, hex) => { const [px, pz] = at(lx, lz); g.rotateY(rot); g.translate(px, world.heightAt(px, pz) + ly, pz); arr.push(hex == null ? g : paint(g, hex)); };
  // 坑口の木枠（二本の柱と梁）
  put(parts, new THREE.BoxGeometry(.18, 1.7, .18), -.75, .85, 0, 0x5d4a32);
  put(parts, new THREE.BoxGeometry(.18, 1.7, .18), .75, .85, 0, 0x5d4a32);
  put(parts, new THREE.BoxGeometry(1.9, .2, .22), 0, 1.72, 0, 0x5d4a32);
  // 坑口の闇
  put(parts, new THREE.BoxGeometry(1.32, 1.5, .5), 0, .72, .22, 0x0d0b09);
  // 掘り出した土の山（三つ）と、もっこ二つ
  for (const [lx, lz, r, h] of [[-2.6, -1.6, 1.5, .9], [2.4, -2.2, 1.9, 1.1], [.2, -3.6, 1.3, .7]]) {
    const g = new THREE.ConeGeometry(r, h, 9); put(parts, g, lx, h / 2 - .05, lz, 0x6b5233);
  }
  for (const [lx, lz] of [[-1.3, -1.2], [1.1, -1.0]]) put(parts, new THREE.CylinderGeometry(.34, .26, .3, 8), lx, .15, lz, 0x8a7a52);
  // 担い棒（もっこを運ぶ天秤）を一本、土の山に立て掛ける
  { const g = new THREE.BoxGeometry(.07, .07, 2.2); g.rotateX(.6); put(parts, g, 1.9, .55, -1.4, 0x7a6444); }
  const m = new THREE.Mesh(mergeGeometries(parts), CLOTH);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
// この城の館と蔵だけを高床にする。共通の小屋や兵舎の土間は変えない。
function raisedCastleHut(world, x, z, w, d, rot, o) {
  const root = hut(world, x, z, w, d, rot, o);
  const lift = .65, parts = [], unit = new THREE.BoxGeometry(1, 1, 1);
  const box = (bw, bh, bd, px, py, pz, col, yaw = 0) => {
    const g = unit.clone(); g.scale(bw, bh, bd); g.rotateY(yaw); g.translate(px, py, pz);
    parts.push(paint(g, col));
  };
  // 写真の床下の影と束柱。小屋本体と戸口を同じ分だけ上げる。
  for (const child of root.children) child.position.y += lift;
  const count = Math.ceil(w / 1.8), c = Math.cos(rot), s = Math.sin(rot);
  for (const sz of [-1, 1]) {
    const pz = sz * (d / 2 - .14);
    box(w, .16, .2, 0, lift - .04, pz, 0x584b3b);
    for (let i = 0; i <= count; i++) {
      const px = -w / 2 + .14 + (w - .28) * i / count;
      const ground = world.heightAt(x + px * c + pz * s, z - px * s + pz * c) - root.position.y;
      box(.2, lift - ground + .12, .2, px, (ground + lift) / 2 - .06, pz, 0x625440);
    }
  }
  box(w, .14, d, 0, lift + .02, 0, 0x796a52);
  // 戸口前の踏板と三段の木階。縁は軒下に収め、守兵の通り道へ張り出さない。
  box(w - .2, .12, .38, 0, lift + .07, d / 2 + .16, 0x88765b);
  for (let i = 0; i < 3; i++) {
    const pz = d / 2 + .38 + i * .22, top = lift * (3 - i) / 3;
    const ground = world.heightAt(x + pz * s, z + pz * c) - root.position.y;
    const bottom = Math.min(ground, top - .08);
    box(1.35, top - bottom, .23, 0, (top + bottom) / 2, pz, i % 2 ? 0x78664e : 0x8a775a);
  }
  // 本の館・蔵のように軒下へ小さな格子窓を収める。閉じた内戸を背に置き、
  // 柱間の中央に枠と格子をまとめる。既存の壁・当たり・戸口は動かさない。
  const H = o.h || 2.6;
  const window = (px, pz, yaw) => {
    const cy = lift + H * .72, c = Math.cos(yaw), s = Math.sin(yaw);
    const piece = (bw, bh, bd, lx, ly, lz, col) =>
      box(bw, bh, bd, px + lx * c + lz * s, cy + ly, pz - lx * s + lz * c, col, yaw);
    piece(.66, .76, .045, 0, 0, 0, 0x383328);
    for (const sx of [-1, 1]) piece(.075, .86, .12, sx * .37, 0, .035, 0x72634d);
    for (const sy of [-1, 1]) piece(.82, .075, .15, 0, sy * .42, .045, 0x817057);
    for (let i = 0; i < 4; i++) piece(.035, .76, .08, (i - 1.5) * .16, 0, .045, i % 2 ? 0x76654e : 0x8b795e);
  };
  const bays = Math.max(1, Math.round(w / 1.8));
  // 両端から二つ目の柱間。狭い蔵は両端の柱間を使い、中央の戸を避ける。
  const offset = w / 2 - w / bays * (bays > 4 ? 1.5 : .5);
  for (const side of [-1, 1]) {
    for (const px of [-offset, offset]) window(px, side * (d / 2 + .12), side > 0 ? 0 : Math.PI);
    window(side * (w / 2 + .12), 0, side * Math.PI / 2);
  }
  root.add(mesh(parts));
  parts.forEach(g => g.dispose()); unit.dispose();
  return root;
}
// 板塀：板を張った塀に、柱・押縁・狭間（鉄砲や弓を出す穴）と、板葺きの小さな屋根
function hei(world, seg, o = {}) {
  const [ax, az, bx, bz] = seg;
  const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az);
  const mx = (ax + bx) / 2, mz = (az + bz) / 2;
  const y = Math.min(world.heightAt(ax, az), world.heightAt(bx, bz), world.heightAt(mx, mz));
  const H = 1.9, parts = [];
  // 11/18 クラウド35（cloud-19 の見つけ）：昼の日は北寄り（-z）から差すので、北の塀の内（城の側）の面は逆光で、木の絵と暗い板の色が掛け合わさり真っ黒な一枚の板に見えた。
  //   内の面の板だけ空の照り返しの分だけ明るくする（外の面・柱・屋根は今のまま）。内は城の真ん中の側
  const inSd = Math.sign(Math.cos(ang) * ((W_X + E_X) / 2 - mx) - Math.sin(ang) * ((N_Z + S_Z) / 2 - mz)) || 1;   // 胸ほどの高さ：塀越しに寄せ手の大軍が見える
  const box = (w, h, d, x, yy, z, hex) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, yy, z); parts.push(paint(g, hex)); return g; };
  const high = true;
  const holes = samaTs(len, o.samaStep || 1.8).map(t => -len / 2 + t * len);
  if (high) {
    // 写真の縦板と横桟。狭間は黒い印でなく板を分けた開口にする。
    box(.16, 1.66, len + .04, 0, .33, 0, 0x756048);
    box(.16, .5, len + .04, 0, 1.65, 0, 0x756048);
    let edge = -len / 2;
    for (const z of [...holes, len / 2 + .12]) {
      const end = z - .12;
      if (end > edge) box(.16, .24, end - edge, 0, 1.28, (edge + end) / 2, 0x756048);
      edge = z + .12;
    }
    // 写真の古板は灰褐色が混ざり、地際ほど泥で暗い。継ぎ目用の面を板の表へ
    // 置き換え、一枚二三角・同じ材質の頂点色で描く。開口を塞がない上下だけに張る。
    const boards = Math.max(1, Math.ceil(len / .28)), step = len / boards;
    const tones = [0x88775f, 0x756955, 0x968069, 0x706858, 0x806c53];
    const mud = new THREE.Color(0x514635), tint = new THREE.Color();
    for (let i = 0; i < boards; i++) {
      const z = -len / 2 + (i + .5) * step;
      const base = new THREE.Color(tones[(i + Math.abs(Math.round(mx + mz))) % tones.length]);
      for (const [h, yy] of [[1.66, .33], [.5, 1.65]]) for (const sd of [-1, 1]) {
        const g = paint(new THREE.PlaneGeometry(step - .012, h), 0xffffff);
        g.rotateY(sd * Math.PI / 2); g.translate(sd * .095, yy, z);   // 11/18 クラウド35：箱の面（±.08）と1mm では遠くで箱の面が勝ち、板の色が出なかった
        const p = g.attributes.position, colors = g.attributes.color;
        for (let j = 0; j < p.count; j++) {
          tint.copy(base).lerp(mud, Math.max(0, 1 - p.getY(j) / 1.16) * .65);
          if (sd === inSd) { tint.multiplyScalar(1.3); tint.r = Math.min(1, tint.r); tint.g = Math.min(1, tint.g); tint.b = Math.min(1, tint.b); }
          colors.setXYZ(j, tint.r, tint.g, tint.b);
        }
        parts.push(g);
      }
    }
  } else box(0.16, H + 0.5, len + 0.04, 0, (H + 0.5) / 2 - 0.5, 0, 0x6a5540);
  for (const hy of [0.45, H - 0.35]) box(0.22, 0.09, len, 0, hy, 0, 0x4a3a2a);
  const posts = Math.max(1, Math.round(len / 2));
  for (let i = 0; i <= posts; i++) box(0.24, H + 0.2, 0.24, 0, (H + 0.2) / 2 - 0.2, -len / 2 + (i / posts) * len, 0x4e3c2a);
  // 狭間：城兵が立って撃つ所と同じ割り方（bhelp の samaTs）。鉄砲を構えた筒の高さ（1.3m ほど）に三角と四角を交互に
  if (!high) samaTs(len, o.samaStep || 1.8).forEach((t, i) => {
    const z = -len / 2 + t * len;
    if (i % 2) box(0.2, 0.22, 0.24, 0, 1.28, z, 0x14110e);
    else { const g = new THREE.CylinderGeometry(0.16, 0.16, 0.2, 3); g.rotateZ(Math.PI / 2); g.rotateX(Math.PI / 2); g.translate(0, 1.27, z); parts.push(paint(g, 0x14110e)); }
  });
  for (const sd of [1, -1]) {
    const g = new THREE.BoxGeometry(0.62, 0.06, len + 0.3);
    g.rotateZ(sd * 0.5); g.translate(sd * 0.24, H + 0.1, 0);
    parts.push(paint(g, high ? (sd === inSd ? 0x7a654e : 0x65513d) : 0x2f2a25));
    if (high) {
      // 写真の板葺き。薄い面を重ねて継ぎ目と褪色を出し、側面の三角形は増やさない。
      const n = Math.max(1, Math.round((len + .3) / .38)), step = (len + .3) / n;
      const tones = [0x79644d, 0x6b5946, 0x826d53, 0x62523f, 0x736451];
      for (let i = 0; i < n; i++) {
        const board = new THREE.PlaneGeometry(.62, step - .012);
        board.rotateX(-Math.PI / 2); board.translate(0, .032, 0); board.rotateZ(sd * .5);
        board.translate(sd * .24, H + .1, -(len + .3) / 2 + (i + .5) * step);
        // 11/18 クラウド35：始めの眺め（櫓ほどの高さから見下ろす）では内の屋根が一番大きく見え、日陰で黒い帯になった。内の屋根の板も明るく
        const tone = tones[(i + (sd > 0 ? 0 : 2)) % tones.length];
        parts.push(paint(board, sd === inSd ? new THREE.Color(tone).multiplyScalar(1.25).getHex() : tone));
      }
    }
  }
  box(0.12, 0.1, len + 0.3, 0, H + 0.26, 0, high ? 0x554331 : 0x26211c);
  // 12/23 クラウド 長篠城の一時間の持ち主（重さの帳：描く回数）：壊れない塀（東・西・南・本丸と二の丸の境の四十余の区画）は区画ごとに一つの形で、
  //   区画の数だけ描いていた（iPhone の真似で一コマの描く回数の二割余り）。形を世界の座標へ置いて一つの束（BatchedMesh）に積み、一度で描く。
  //   見た目・当たり・狭間は同じ。壊れる北の塀は今のまま（?k1223hb=0 で前）
  if (o.batch) {
    const g = mergeGeometries(parts);
    g.rotateY(ang); g.translate(mx, y, mz);
    return pushSimpleBatch(o.batch, g, WOOD);
  }
  const m = mesh(parts);
  m.position.set(mx, y, mz);
  m.rotation.y = ang;
  return m;
}
// 大手門の扉（二枚。破られると内へ倒れる）
function gateDoors(world, x, z, w) {
  const grp = new THREE.Group();
  grp.userData.leaves = [];
  for (const sd of [-1, 1]) {
    const pv = new THREE.Group();
    pv.position.set(sd * w / 4, 0, 0);
    pv.add(tobiraLeaf(w / 2 - 0.06, 3.1, sd));   // 板と乳金物・内の貫と筋交いの扉（props.js）
    grp.add(pv);
    grp.userData.leaves.push(pv);
  }
  grp.position.set(x, world.heightAt(x, z), z);
  // 12/05 クラウド 長篠城の持ち主（物差し⑥）：城の外は北（-z）。扉の作り（props.js）は外を +z に置くので、半回りさせて貫と筋交いを城の内へ向ける
  grp.rotation.y = Math.PI;
  return grp;
}

// ---------------- 塀の外の眺め（寄せ手の竹束と旗の列・崖の岩） ----------------
// 竹束は一つの InstancedMesh で（当たりは一つずつ）
// 11/18 19:45 UTC 持ち主：二十面の平たい岩は、近くで灰色の大きな板（三角の面）に見えた→割れと苔の色を持つ共用の岩の形（rock_shape.js・八十面）にし、
//   傾けすぎ（前は 0〜3 rad の転がり＝削った頂が横を向いて板に見えた）をやめ、根の陰と草で地に据える
let ROCK_GEO = null, ROCK_MAT = null;
function siegeLayers(rt) {
  const W = rt.world, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const rr = (k) => { const t = Math.sin(k * 12.9898) * 43758.5453; return t - Math.floor(t); };
  // 竹束は塀の外の坂の肩（塀から十数メートル）に、二つ組みで間を空けて二列。寄せ手は間を抜けて塀へ上る
  const pts = [];
  // 11/18 07:58 UTC 持ち主（act bot 258秒 final：破れ目への寄せの遠い兵が (-36,-42) で行き先を持ったまま二十秒立つ・201秒 梯子の寄せが (27,-42) で重なる）：
  //   二列目を三・二m ずらすと一列目の間をちょうど塞ぎ、真っすぐ抜ける道が無く、井楼の脇で詰まった。ずらしを半分にして、二列を貫く一・八m の通り道を残す
  for (const [z0, off] of [[-37, 0], [-41.5, 1.6]]) {
    for (let x = W_X - 2 + off; x < E_X + 2; x += 6.4) {
      for (const dx of [0, 2]) {
        const xx = x + dx;
        if (Math.abs(xx - GATE.x) < 7) continue;   // 大手道は空ける
        // 11/18 17:48 UTC 持ち主（act bot 239秒 final：北の塀（西）への寄せ二人が二列目の西の端の竹束 (-36.4,-41.5) の当たりの中で
        //   行き先 (-17,-28) を持ったまま二十秒立つ★★、07:58 と同じ所）：西の端（井楼の脇）の二列目は置かず、寄せの通り道にする
        if (z0 < -40 && xx < -35) continue;
        // 12/19 06:58 UTC クラウド 長篠城の持ち主（act bot --mobile 0652 籠城 w1 136秒：北の塀への寄せ五人が二列目の竹束 (-32〜-30,-41.5) の前 (-31,-42) で
        //   一点に重なり止まった★★・遠くの軽い考えの兵は竹束を回り込めない）：西の端の二列目の空きを x-29 まで広げる（竹束二つ減る・一列目はそのまま）。?k1219tb=0 で前
        if (z0 < -40 && xx < -29 && !/[?&]k1219tb=0/.test(globalThis.location?.search || '')) continue;
        // 11/29 03:30 クラウド 長篠城の持ち主（act bot --mobile 信長で出陣 360秒 final：赤備えの寄せの騎馬が二列目の東の竹束 (25.6〜27.6,-41.5) に当たり
        //   (27,-42) で行き先を持ったまま二十秒立つ★。11/18 201秒の梯子の寄せの重なりと同じ所）。西の端と同じく東の端（東の井楼の脇）の二列目も置かず、赤備えの通り道にする
        if (z0 < -40 && xx > 23) continue;
        // 11/28 14:50 クラウド 長篠城の持ち主（act bot --mobile d10 2本とも w1 125秒に (7,-42) で前へ進めない★★：二列目の大手道の東の竹束 (6.4〜8.4,-41.5) に当たり、
        //   一列目との抜け道が〇・九m しかなかった）。二列目の大手道の脇（道から十二m の内）は置かず、大手道の口を広げる（一列目の楯は今まで通り）
        if (z0 < -40 && Math.abs(xx - GATE.x) < 12) continue;
        // 11/28 17:35 クラウド 長篠城の持ち主（act bot --mobile 籠城 w1 126秒：北の塀への寄せ九人が二列目の竹束 (-25.6,-41.5) の前 (-26,-41) で
        //   一点に重なり止まった★★。遠くの軽い考えの兵は竹束を回り込めない）。西の梯子（x-22）へ上る筋の二列目は置かず、一列目の間から真っすぐ梯子へ
        if (z0 < -40 && Math.abs(xx + 22) < 4) continue;
        // 11/29 02:30 クラウド 長篠城の持ち主（act bot --mobile 籠城 w1 131秒：北の塀への寄せ七人が (-23,-37) で一点に重なり止まった★★）：
        //   梯子の寄せの集まる所 (-22,-38) のすぐ脇に一列目の竹束 (-20.8,-37) があり、梯子の筋の口が二・五m しかなかった。梯子の筋の一列目も一つ抜き、四・五m の口にする
        if (Math.abs(xx + 22) < 2) continue;
        pts.push([xx, z0 + (rr(xx * 3.1 + z0) - 0.5) * 0.8, (rr(xx + z0 * 7) - 0.5) * 0.3]);
      }
    }
  }
  const taba = new THREE.InstancedMesh(tabaGeo(false, false, false, false, false), tabaMat(), pts.length);
  pts.forEach(([x, z, r], i) => {
    e.set(0, r + Math.PI, 0); q.setFromEuler(e);
    taba.setMatrixAt(i, m4.compose(v.set(x, W.heightAt(x, z), z), q, sc.set(1, 1, 1)));
    Object.assign(solidRect(x, z, 1.9, 0.6, r), { missileH: 1.7, missileType: 'wood' });
  });
  taba.castShadow = true; taba.receiveShadow = true;
  rt.scene.add(taba);
  // 12/12 クラウド 長篠城の持ち主（重さ・kaito 12/12 最優先）：iPhone 874×402・高・60秒の描く数え（draw_probe）で、竹束（一つ 4308 三角）が
  //   二十六見えて 11.2万三角（場面の四分の一）。携帯は十六m より先の束を軽い形（tabaGeo の lite・天王寺 K073・設楽原 F17 と同じ）の
  //   別の束へ移す（〇・五秒ごとに分け直す・置き場と当たりは同じ・近くの見た目は前のまま）。?k1212taba=0 で前
  if (isTouch && !/[?&]k1212taba=0/.test(globalThis.location?.search || '')) {
    const lite = new THREE.InstancedMesh(tabaGeo(false, false, false, false, false, true), tabaMat(), pts.length);
    lite.castShadow = true; lite.receiveShadow = true; lite.count = 0; lite.userData.noMerge = taba.userData.noMerge = true;
    rt.scene.add(lite);
    rt.flags._tabaLod = { full: taba, lite, mats: pts.map((_, i) => { const mm = new THREE.Matrix4(); taba.getMatrixAt(i, mm); return mm; }), t: 0 };
  }
  // 竹束の後ろに寄せ手の旗の列（花菱・風林火山・赤備え）。塀越しに旗の頭が並んで見える
  const kinds = ['takeda', 'furin', 'takeda', 'akazonae'];
  let n = 0;
  for (let x = W_X + 1; x <= E_X; x += 4) {
    if (Math.abs(x - GATE.x) < 6) continue;
    rt.scene.add(nobori(W, x + (rr(x) - 0.5) * 1.5, -46 - rr(x + 5) * 3, kinds[n++ % kinds.length], 8));
  }
  // 崖：西の寒狭川へ、北の坂へ落ちる急な所に岩を出す（足もとの落ち込みが分かるように）
  const rocks = [];
  for (let k = 0; k < 900 && rocks.length < 90; k++) {
    const x = -75 + rr(k * 1.7) * 150, z = -80 + rr(k * 2.3 + 9) * 150;
    if (insideCastle(x, z, 4) || nagaKaraLane(x, z, 0)) continue;   // 12/27 ?k1227kp：搦手の口の前の踏み道は空ける
    const sl = Math.abs(W.heightAt(x + 1.5, z) - W.heightAt(x - 1.5, z)) + Math.abs(W.heightAt(x, z + 1.5) - W.heightAt(x, z - 1.5));
    if (sl < 3.2 || Math.abs(x + 4) < 9 && z < -24) continue;   // 大手道の筋は空ける
    // 11/18 19:40 UTC 持ち主（17:58 の残り「川べり (55,55) の黒い平たい板」）：強右衛門の細道の上に大岩が四つ
    //   （(44.5,49.9) は道の真ん中 0.8m・幅 4.5m）載り、本人と強右衛門が岩の中を抜け、カメラが岩に埋まって黒い板に写った。細道は岩の大きさ＋1.5m 空ける
    const s = 0.8 + rr(k * 5.1) * 1.8;
    //   19:50 UTC：1.5m では細道の脇の岩に後ろのカメラ（本人の後ろ 2〜3m）が 1.2m まで寄り、陰の面が黒い板に写った→カメラの分も空けて 3.5m
    if (distToPolyline(x, z, SUNE_PATH) < s * 1.4 + 3.5) continue;
    rocks.push([x, z, s, k]);
  }
  if (!ROCK_GEO) { ROCK_GEO = rockShape(1, false, 1); ROCK_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x9a9284, roughness: 1, metalness: 0 }); }
  // 12/12 クラウド F51（1.11 黒い三角・近く〜中）：この崖の岩（頂点の色×0x9a9284）は野の岩と同じく日の当たらない面が空の明かりしか受けず、
  //   本丸の台の縁（寒狭川の上）に真っ黒の楔が並んで見えた（120 秒・本人のカメラ 8.6m・画面の 3.7%）。野の岩の直し（world_vegetation.js rockFill＝F54）を
  //   この戦の岩の材質にも掛ける（底の明るさを足すだけ・形・数・影は同じ）。?f51rock=1 で入（既定 切）
  //   12/13 司令塔：岩は 12/06 の決まりの外なので色の値も直してよい→材質の色の掛け（灰 0x9a9284＝明るさ 6 割）を野の岩（world_vegetation.js・白×頂点の色＋rockFill）と同じ白に。
  //   頂点の色（灰茶 0x61594d・苔・土）はそのままなので、岩の明るさは野の岩と同じ幅（周りの地面の暗い所と同じくらい）になる
  if (F51ROCK && !ROCK_MAT.userData.f51rock) { ROCK_MAT.userData.f51rock = true; ROCK_MAT.color.setHex(0xffffff); rockFill(ROCK_MAT); }
  const rk = new THREE.InstancedMesh(ROCK_GEO, ROCK_MAT, rocks.length);
  rocks.forEach(([x, z, s, k], i) => {
    e.set((rr(k + 1) - 0.5) * 0.5, rr(k + 2) * 6, (rr(k + 3) - 0.5) * 0.5); q.setFromEuler(e);
    rk.setMatrixAt(i, m4.compose(v.set(x, W.heightAt(x, z) - s * 0.2, z), q, sc.set(s * 1.3, s * (0.75 + rr(k + 4) * 0.5), s)));
  });
  rk.castShadow = true; rk.receiveShadow = true;
  try { groundRocks(W, rk); } catch (err) { console.warn(err); }
  rt.scene.add(rk);
}

// ---------------- 塀の破れ目と寄せ手の動き ----------------
// 塀の区画の外向き（城の中心から離れる向き）
function outward(s) {
  const mx = (s.seg[0] + s.seg[2]) / 2, mz = (s.seg[1] + s.seg[3]) / 2;
  const dx = s.seg[2] - s.seg[0], dz = s.seg[3] - s.seg[1], L = Math.hypot(dx, dz) || 1;
  let nx = -dz / L, nz = dx / L;
  if (nx * (mx - MID.x) + nz * (mz - MID.z) < 0) { nx = -nx; nz = -nz; }
  return { mx, mz, nx, nz };
}
// side：'gate'（大手門）・'w'（北の塀の西）・'e'（北の塀の東）
// 12/24 16:50 UTC クラウド 長篠城の持ち主（act bot --mobile 1540 信長で出陣 621秒 end★「すぐそばの敵が6秒以上なにもしない」＝逆寄せの新手（号令 attack）が
//   城の中の本人の一m 先で塀の外に押し当たったまま（塀1・押1））：本人が城の中にいる間だけ、逆寄せの波を寄せ手と同じ城攻め（assault）にする＝
//   塀の外の兵は大手門・破れ目から入り（目の前の塀は打ち破る）、城に入った兵は館でなく本人の所へ（本丸と二の丸を分ける本丸の門は抜ける）。
//   本人が城を出れば元の attack に戻す。数・強さ・出所は同じ。信長で出陣だけ・?k1224wa=0 で前
// 出所 q から本人 P までの道の途中（端を除く）が城（外の塀の内・二m の幅）を通るか
// 12/28 16:00 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 1549・1552：逆寄せの波の出所『長(x,-74)』は本人から五十二m の映らない所なのに、
//   出た一コマ目に波の十四人が皆 z −146 前後（本人から百二十五m）に居て、着くまで四十五秒・一波に討2〜3）：根は今日入った共通の K1228 ①（bhelp.js enemyGroupK・
//   開戦の後に本人の八十m 内か画面の枠の中に組む敵は、抜け道〈fixed〉に関わらず百二十m 先の見えない所へ移して歩かせる＝kaito「目の前に湧かせない」）。
//   その決まりは守ったまま、戦が選んだ出所が八十m 内か枠の中の時は、本人から同じ向きの八十二〜百十m で、枠の外・歩ける・城の外・（本人が城の外なら）城を挟まない所へ出し直す
//   （共通の決まりが百二十m 先へ移す手前で止まる）。数・強さ・刃・兵の出し入れは同じ・?k1228ff=0 で前・紙 docs/specs/nagashinojo_ff_1228.md
const K1228MC_OFF = typeof location !== 'undefined' && /[?&]k1228mc=0(&|$)/.test(location.search);
const K1228FF_OFF = typeof location !== 'undefined' && /[?&]k1228ff=0(&|$)/.test(location.search);
function nagaFarFit(rt, P, q) {
  if (K1228FF_OFF || !q || !P || !rt.camera) return q;
  const d0 = Math.hypot(q.x - P.x, q.z - P.z);
  if (d0 >= 81 && !inFrameSpot(rt, q.x, q.z, 14)) return q;
  const lim = Math.min(rt.def?.moveLim || 1e9, (rt.world?.half || 1e9) - 4) - 6;
  const a0 = Math.atan2(q.x - P.x, q.z - P.z), out = !insideCastle(P.x, P.z, 0);
  for (const k of [83, 90, 100, 110]) for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4]) {
    const c = { x: P.x + Math.sin(a0 + da) * k, z: P.z + Math.cos(a0 + da) * k };
    if (Math.abs(c.x) > lim || Math.abs(c.z) > lim) continue;
    if (rt.world?.walkable?.(c.x, c.z) === false || insideCastle(c.x, c.z, 6)) continue;
    if (out && nagaCrossCastle(c, P)) continue;
    if (inFrameSpot(rt, c.x, c.z, 14)) continue;
    return c;
  }
  return q;
}
function nagaCrossCastle(q, P) {
  for (let j = 0; j < 12; j++) { const x = q.x + (P.x - q.x) * j / 12, z = q.z + (P.z - q.z) * j / 12; if (insideCastle(x, z, 2)) return true; }
  return false;
}
// 本人が城の外にいる時の逆寄せの出所：本人の 95〜40m の輪で、歩ける・道の途中も歩ける・城を挟まない・塀を挟まない・画面に見えない所（遠い方から）
function nagaWaveSpotOut(rt, P, near) {
  const cam = rt.camera, lim = Math.min(rt.def?.moveLim || 1e9, (rt.world?.half || 1e9) - 4) - 6;
  const a0 = cam ? Math.atan2(P.z - cam.position.z, P.x - cam.position.x) + Math.PI : 0;
  for (const k of near ? [65, 52, 80, 95, 40] : [95, 80, 65, 52, 40]) for (let i = 0; i < 16; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8;
    const q = { x: P.x + Math.cos(a) * k, z: P.z + Math.sin(a) * k };
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || rt.world?.walkable?.(q.x, q.z) === false || nagaCrossCastle(q, P)) continue;
    let walk = true;
    for (let j = 1; j < 12 && walk; j++) if (rt.world?.walkable?.(q.x + (P.x - q.x) * j / 12, q.z + (P.z - q.z) * j / 12) === false) walk = false;
    if (!walk) continue;
    try { if (rt.army?.wallBetween?.(q, -1, P)) continue; } catch (e) { continue; }
    if (cam && seenSpot(rt, q.x, q.z)) continue;
    return q;
  }
  return null;
}
// 本人が城の中の時の逆寄せの出所（信長で出陣）：北の坂（外の塀の北 二十〜六十m）の歩けて画面に見えない所（遠い方から）
// 12/25 16:05 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 1501 信長で出陣：六波の出所が城の中 (23,0)＝北の坂の五つの輪が全部画面に映り、
//   共通の置き方の城の中の出所に戻った。波の十五人は本人の二〜四m で四十五秒 数十五のまま討0）：北の坂で見つからない時は、もっと奥（七十五・九十m）の坂を
//   城の幅を越えて左右四十二m まで、映らない所を探す（城の中に戻らない）。数・強さは同じ・?k1225nw=0 で前
const K1226LF_OFF = typeof location !== 'undefined' && /[?&]k1226lf=0(&|$)/.test(location.search);
const K1226W1_OFF = typeof location !== 'undefined' && /[?&]k1226w1=0(&|$)/.test(location.search);
const K1226NF_OFF = typeof location !== 'undefined' && /[?&]k1226nf=0(&|$)/.test(location.search);
const K1226NN_OFF = typeof location !== 'undefined' && /[?&]k1226nn=0(&|$)/.test(location.search);
const K1226TP_OFF = typeof location !== 'undefined' && /[?&]k1226tp=0(&|$)/.test(location.search);   // 12/26 13:40 逆寄せの波の兵は本人の八m 内なら本人を先に狙う
const K1226OT_OFF = typeof location !== 'undefined' && /[?&]k1226ot=0(&|$)/.test(location.search);   // 12/26 16:55 命三割未満で本人から外す波の兵は待たせず本人のそばの城兵へ（docs/specs/nagashinojo_nbcap_1226.md）
const K1227ST_OFF = typeof location !== 'undefined' && /[?&]k1227st=0(&|$)/.test(location.search);   // 12/27 01:56 本人の八m 内で行き先に塞がれ三秒動けない波の兵も k1226cl の向け先へ（docs/specs/nagashinojo_st_1227.md）
const NAGA_ST = new WeakMap();   // 波の兵ごとの前の位置と止まり回数（u._ の字を増やさない）
const K1226CL_OFF = typeof location !== 'undefined' && /[?&]k1226cl=0(&|$)/.test(location.search);   // 12/26 18:10 本人の八m 内で狙いも行き先も無い波の兵を、上限を越えてもそばの城兵か本人へ向ける（立たせない）（docs/specs/nagashinojo_crowdlim_1226.md）
const K1226SG_OFF = typeof location !== 'undefined' && /[?&]k1226sg=0(&|$)/.test(location.search);   // 12/26 20:40 下限が傷を呑んだら本人がよろめく（docs/specs/nagashinojo_sg_1226.md）
const K1226JV_OFF = typeof location !== 'undefined' && /[?&]k1226jv=0(&|$)/.test(location.search);   // 12/26 21:40 城の中の本人に塀越しの新手のピンを塀の内の越えて来る所へ
const K1227FK_OFF = typeof location !== 'undefined' && /[?&]k1227fk=0(&|$)/.test(location.search);   // 12/27 12:50 総がかりの締めは本人が八人討つまで延ばす（最長九十秒・docs/specs/nagashinojo_fk_1227.md）
const K1228FL_OFF = typeof location !== 'undefined' && /[?&]k1228fl=0(&|$)/.test(location.search);
const K1228FE_OFF = typeof location !== 'undefined' && /[?&]k1228fe=0(&|$)/.test(location.search);   // 12/28 総がかりの延ばしの初めの梯子を締めの二十秒前に掛ける（docs/specs/nagashinojo_fe_1228.md）   // 12/28 総がかりの延ばしの梯子の寄せは崩れず塀まで来る（docs/specs/nagashinojo_fl_1228.md）
const K1226WE_OFF = typeof location !== 'undefined' && /[?&]k1226we=0(&|$)/.test(location.search);   // 12/26 23:10 逆寄せの段（end）にも塀の根の寄せ手に塀を打たせ・本人が塀の内四・五m までなら槍の者も（docs/specs/nagashinojo_we_1226.md）
const JV = { x: 0, z: 0, r: 3, unit: null, route: true, follow: false, fire: false, gate: false, defend: false, footRing: false, treatment: false, waiting: false, arrived: false, area: false, y: undefined, doorFrame: null, turn: false, passage: false };
const K1226DP_OFF = typeof location !== 'undefined' && /[?&]k1226dp=0(&|$)/.test(location.search);   // 12/26 15:45 籠城の逆寄せの波の兵が本人へ当てる刃は六割（docs/specs/nagashinojo_dp_1226.md）
const K1225NW_OFF = typeof location !== 'undefined' && /[?&]k1225nw=0/.test(location.search);
function nagaWaveSpotNorth(rt, P) {
  const lim = Math.min(rt.def?.moveLim || 1e9, (rt.world?.half || 1e9) - 4) - 6;
  // 12/26 05:00 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 0200 信長で出陣：本人が二の丸の南の端 (-28,9) の時、五波の出所が北の坂の一番遠い輪 (-26,-84)＝本人から九十三m。
  //   波は 122→108→61→29m と四十五秒かけて寄り、その間本人の討0）：北の坂の輪は、本人から五十五m に近い順に試す（映らない所だけ・数・強さは同じ）。?k1226nn=0 で前
  const dzs = K1225NW_OFF ? [60, 50, 40, 30, 22] : K1226NN_OFF ? [60, 50, 40, 30, 22, 75, 90] : [22, 30, 40, 50, 60].sort((a, b) => Math.abs(P.z - N_Z + a - 55) - Math.abs(P.z - N_Z + b - 55)).concat([75, 90]);
  // 12/26 05:55 UTC 同じ持ち主（act bot --mobile 0545 籠城：本人が二の丸 (11,-5) の時、北の坂の近い輪が全部映り、二波の出所が奥の輪 (51,-99)＝本人から百三m。
  //   波は六十秒で 103→49m しか寄れず討0〜3）：奥の輪（七十五・九十m）で見つけても、城の東・南・西の外（塀から二十五〜六十m・映らない所）の方が本人に近ければそちらを使う。
  //   数・強さ・城攻めは同じ・?k1226nf=0 で前
  let far;
  outer: for (const dz of dzs) for (let i = 0; i < (K1225NW_OFF || dz < 75 ? 9 : 13); i++) {
    const ox = P.x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 7;
    const q = { x: dz < 75 ? Math.max(W_X + 4, Math.min(E_X - 4, ox)) : Math.max(-lim, Math.min(lim, ox)), z: N_Z - dz };
    if (Math.abs(q.z) > lim) continue;
    if (rt.world?.walkable?.(q.x, q.z) === false) continue;
    if (rt.camera && seenSpot(rt, q.x, q.z)) continue;
    if (dz >= 75 && !K1225NW_OFF && !K1226NF_OFF) { far = q; break outer; }
    return q;
  }
  if (far === undefined) far = null;
  if (far) { far.d = Math.hypot(far.x - P.x, far.z - P.z); }
  // 12/25 16:15 UTC 同じ持ち主（1603 の act bot：本丸にいる本人の目が北を向き、北の坂が全部映って五波の出所が本丸の中 (13,36) に戻った）：
  //   北で見つからなければ、城の東・南・西の外（塀から二十五〜六十m・歩ける所・映らない所）を本人に近い順に探す
  if (K1225NW_OFF) return null;
  let best = far, bd = far ? far.d : 1e9;
  for (const d of [25, 40, 60]) for (let t = -1; t <= 1.001; t += 0.25) {
    const cs = [{ x: E_X + d, z: (N_Z + S_Z) / 2 + t * (S_Z - N_Z) / 2 }, { x: W_X - d, z: (N_Z + S_Z) / 2 + t * (S_Z - N_Z) / 2 }, { x: (W_X + E_X) / 2 + t * (E_X - W_X) / 2, z: S_Z + d }];
    for (const q of cs) {
      if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || rt.world?.walkable?.(q.x, q.z) === false) continue;
      const dd = Math.hypot(q.x - P.x, q.z - P.z); if (dd >= bd) continue;
      if (rt.camera && seenSpot(rt, q.x, q.z)) continue;
      best = q; bd = dd;
    }
  }
  return best;
}
// 12/25 17:40 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 1616 信長で出陣：本人が本丸の東 (28,11) にいる時、五・六波の出所が北の坂 (28,-84)＝本人から九十五m。
//   波は北の大手門を打ち、二の丸を抜け、本丸の門を抜けるまで九十秒余り 95→36m で寄り切らず、本人は四十一秒手を止めた＝締め 討3）：
//   本人が本丸にいる時は、波を城の南の外（搦手の口の前・塀から二十〜四十五m・歩ける・映らない所）から出し、搦手の口を抜けて本丸の本人へ寄せる。数・強さは同じ・?k1225hk=0 で前
const KARA_OUT = { x: KARA.x, z: S_Z + 6 };
function nagaHon(P) { return !!P && insideCastle(P.x, P.z, -0.4) && P.z > IN_Z + 0.8; }
// 12/26 07:08 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 0656 籠城：本人が本丸の北西の隅 (-37,10.x) に背を付けると nagaHon が二の丸と見なし、
//   五・六波を北の坂から出して二の丸・本丸の門を回らせ、本人に着くまで六十秒余り討0）：逆寄せの出所と外の兵の回り道は、本丸の門の口の外では塀の線（IN_Z）で本丸かを見る。?k1226hp=0 で前
const K1226HP_OFF = typeof location !== 'undefined' && /[?&]k1226hp=0(&|$)/.test(location.search);
function nagaHonW(P) { return !!P && insideCastle(P.x, P.z, -0.4) && (!K1226HP_OFF && Math.abs(P.x - GATE2.x) > 3 ? P.z > IN_Z : P.z > IN_Z + 0.8); }
function nagaWaveSpotHon(rt, P) {
  const lim = Math.min(rt.def?.moveLim || 1e9, (rt.world?.half || 1e9) - 4) - 6;
  for (const dz of [22, 30, 38, 46]) for (let i = 0; i < 11; i++) {
    const q = { x: KARA.x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 6, z: S_Z + dz };
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || rt.world?.walkable?.(q.x, q.z) === false) continue;
    let walk = true;
    for (let j = 1; j < 10 && walk; j++) if (rt.world?.walkable?.(q.x + (KARA_OUT.x - q.x) * j / 10, q.z + (KARA_OUT.z - q.z) * j / 10) === false) walk = false;
    if (!walk) continue;
    if (rt.camera && seenSpot(rt, q.x, q.z)) continue;
    return q;
  }
  return null;
}
// 本丸の本人へ寄せる塀の外の兵の行き先：東・西・北の外にいれば城の南の角の外を回り、搦手の口の前から口を抜ける
// 12/25 22:45 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 2203 籠城：搦手の前 (21,62) から出た四〜八波が本人の四〜十二m で二十人のまま討0）：
//   口をくぐる途中（塀の線の外一・五m の内）の兵を口の前 (21,45) へ戻していたので、口の外 z=41.5 の所で行き来して入れなかった
//   → 口の幅の内（口の真ん中から二・二m）なら、そのまま口の内 (21,36) へ抜けさせる（?k1225kg=0 で前）
const K1226WG_OFF = typeof location !== 'undefined' && /[?&]k1226wg=0(&|$)/.test(location.search);
const K1226PH_OFF = typeof location !== 'undefined' && /[?&]k1226ph=0(&|$)/.test(location.search);
const K1225KG_OFF = typeof location !== 'undefined' && /[?&]k1225kg=0(&|$)/.test(location.search);
// 12/27 01:05 UTC クラウド 長篠城の一時間の持ち主（台帳 17693 ①・act bot --mobile 2351 628秒★：取って返す新手が搦手の口の前 (17,50)(14,49) で
//   野の岩と木の当たりに塞がれ 態[遠止箱] で二十秒）：口の前の南へ十八m の漏斗には岩・木・草を置かず、幅二・五m を踏み道の土に（紙 docs/specs/nagashinojo_kp_1227.md・?k1227kp=0 で前）
const K1227KP_OFF = typeof location !== 'undefined' && /[?&]k1227kp=0(&|$)/.test(location.search);
function nagaKaraLane(x, z, road) {
  if (K1227KP_OFF) return false;
  const dz = z - S_Z;
  if (dz < 0 || dz > 18) return false;
  return road ? Math.abs(x - KARA.x) < 1.25 + dz * 0.04 : Math.abs(x - KARA.x) < 6 + dz * 0.5;
}
function nagaToKara(u) {
  const x = u.pos.x, z = u.pos.z;
  if (!K1225KG_OFF && Math.abs(x - KARA.x) < 2.2 && z > S_Z - 6 && z < S_Z + 7.5) return { x: KARA.x, z: S_Z - 4 };
  if (z < S_Z + 1.5) {
    if (x > KARA.x - 4 && x < E_X + 3 && z > S_Z - 6) return { x: KARA.x, z: S_Z + 5 };
    return x > (W_X + E_X) / 2 ? { x: E_X + 7, z: S_Z + 7 } : { x: W_X - 7, z: S_Z + 7 };
  }
  if (Math.abs(x - KARA.x) > 2.2 || z > S_Z + 7.5) return { x: KARA.x + (u.id % 3 - 1) * 0.8, z: S_Z + 4.5 };
  return { x: KARA.x, z: S_Z - 4 };
}
function nagaMarchTo(P) { return !K1225HK_OFF && nagaHon(P) ? { x: KARA_OUT.x, z: KARA_OUT.z } : { x: P.x, z: P.z }; }
// 本人が城の外の時の波の兵の行き先：外の兵は本人へ。城の中の兵は、二の丸なら北の塀の破れ目から、本丸（または破れ目の無い二の丸）なら搦手の口から外へ
function nagaWaveOut(rt, u, P) {
  const x = u.pos.x, z = u.pos.z;
  if (!insideCastle(x, z, -0.4)) return { x: P.x, z: P.z };
  if (z < IN_Z + 0.8) {
    let gap = null, gd = 1e9;
    for (const s of rt.flags.north || []) { if (s.alive) continue; const o = outward(s), d = Math.hypot(x - o.mx, z - o.mz); if (d < gd) { gd = d; gap = o; } }
    if (gap) {
      const out = (x - gap.mx) * gap.nx + (z - gap.mz) * gap.nz, lat = Math.abs((x - gap.mx) * gap.nz - (z - gap.mz) * gap.nx);
      if (out > -3 && lat < 2) return { x: gap.mx + gap.nx * 6, z: gap.mz + gap.nz * 6 };
      return { x: gap.mx - gap.nx * 2.5, z: gap.mz - gap.nz * 2.5 };
    }
    return Math.abs(x - GATE2.x) < 2.2 && z > IN_Z - 3 ? { x: GATE2.x, z: IN_Z + 5 } : { x: GATE2.x, z: IN_Z - 2.5 };
  }
  return Math.abs(x - KARA.x) < 2.2 && z > S_Z - 4 ? { x: KARA.x, z: S_Z + 6 } : { x: KARA.x, z: S_Z - 2.5 };
}
// 12/27 ?k1227sf：共通の城攻めは行き先に一人ずつの散らし（army_think.js と同じ式）を足す。散らした先が塀の向こうになると兵はそこに着いて立つ→その向きを裏返して本人の側に残す（docs/specs/nagashinojo_mw_1227.md）
// 12/27 ?k1227nb：本人の三・五m 内で立つ波の兵を狙いに入れる決まり（k1224nb）を、号令 attack の前の波の残りにも（0312 626秒★ 脇差の弓が押されて距離3m で六秒）
const K1227NB_OFF = typeof location !== 'undefined' && /[?&]k1227nb=0(&|$)/.test(location.search);
const K1227SF_OFF = typeof location !== 'undefined' && /[?&]k1227sf=0(&|$)/.test(location.search);
function nagaSameSide(u, x, z, hon) {
  if (K1227SF_OFF) return { x, z };
  const m = Math.max(0, u.slot || 0) + 1, a = m * 2.39996, r = 1.1 * Math.sqrt(m), ox = Math.sin(a) * r, oz = Math.cos(a) * r;
  const fx = x + ox, fz = z + oz;
  if (fx < W_X + 0.8 || fx > E_X - 0.8) x -= 2 * ox;
  if (fz < N_Z + 0.8 || fz > S_Z - 0.8 || Math.abs(x + ox - GATE2.x) > 3 && (hon ? fz < IN_Z + 0.8 : fz > IN_Z - 0.8)) z -= 2 * oz;
  return { x, z };
}
// 12/27 ?k1227mw：逆寄せの段で城の中の本人が塀の向こうの的へ真っ直ぐ歩いて止まる→塀の内の寄せる点・本丸の門を通す（遊び手の歩き・道の帯・手を離した歩きが通る moveWay の一か所）
const K1227MW_OFF = typeof location !== 'undefined' && /[?&]k1227mw=0(&|$)/.test(location.search);
const MW = { x: 0, z: 0, botRadius: 1 };
function nagaMoveWay(army, u, want) {
  if (!u.isPlayer || !army._nagaEnd) return nagaRunnerWay(army, u, want);
  const P = u.pos;
  if (!insideCastle(P.x, P.z, 0)) return want;
  try { if (!army.wallBetween(P, -1, want)) return want; } catch (e) { return want; }
  const out = !insideCastle(want.x, want.z, -0.3);
  let tx = out ? Math.max(W_X + 2.5, Math.min(E_X - 2.5, want.x)) : want.x, tz = out ? Math.max(N_Z + 2.5, Math.min(S_Z - 2.5, want.z)) : want.z;
  const meHon = P.z > IN_Z;
  if (meHon !== tz > IN_Z) {
    const atGate = Math.abs(P.x - GATE2.x) < 1.8 && Math.abs(P.z - IN_Z) < 3.2;
    tx = GATE2.x; tz = IN_Z + (meHon ? 1 : -1) * (atGate ? -3 : 2);
  }
  MW.x = tx; MW.z = tz;
  return MW;
}
function waveAssaultFn(rt) {
  const base = assaultFn(rt, 'gate');
  return (u) => {
    const P = rt.player?.u?.pos;
    // 12/24 19:50 UTC クラウド 長篠城の持ち主（18:45 の持ち主の申し送り：本人が城を出た後、城の中に残った波の兵は attack に戻って塀の内から本人へ押し当たる）：
    //   本人が城の外の間は、城の中の兵は破れ目（大手門を含む）か搦手の口から外へ出し、外の兵は本人へ寄せる。全員が城を出たら元の attack に戻す。?k1224wx=0 で前
    if (P && !K1224WX_OFF && !insideCastle(P.x, P.z, -0.4)) return nagaWaveOut(rt, u, P);
    // 01/02 03:40 UTC クラウド 長篠城の一時間の持ち主（12/28 act bot 1610 籠城 522秒★「すぐそばの敵が6秒以上なにもしない」＝取って返す新手の弓・脇差0・
    //   本人の3.2m で塀ごし〈塀1・見0〉）：脇差の無い弓・鉄砲は寄せの行き先（本人のまわり・梯子の足もと）へ押され、塀に張り付いて撃てず斬れずに立っていた。
    //   本人が城の中で、その者が城の外の北・東・西にいて、本人の六m 内に塀を挟んで着いたら、十五秒はその塀の外十二m（竹束の陰の撃ち場・K1818）へ退かせる。
    //   数・強さ・出所・兵の出し入れは同じ・南（川の崖）は触らない・?k0102bk=0 で前
    if (P && !K0102BK_OFF && (u.type === 'bow' || u.type === 'gun') && !u.sidearm && insideCastle(P.x, P.z, -0.4) && !insideCastle(u.pos.x, u.pos.z, -0.4)) {
      const A = rt.army, t = A?.time || 0;
      if (u._nagaBkT > t) return u._nagaBk;
      if (A && (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2 < 36 && A.wallBetween?.(u.pos, u.team, P)) {
        const q = u.pos.z < N_Z + 0.5 ? { x: Math.max(W_X + 2, Math.min(E_X - 2, u.pos.x)), z: N_Z - 12 }
          : u.pos.x < W_X + 0.5 ? { x: W_X - 12, z: Math.max(N_Z + 2, Math.min(S_Z - 2, u.pos.z)) }
          : u.pos.x > E_X - 0.5 ? { x: E_X + 12, z: Math.max(N_Z + 2, Math.min(S_Z - 2, u.pos.z)) } : null;
        if (q) { u._nagaBk = q; u._nagaBkT = t + 15; return q; }
      }
    }
    // 12/25 04:15 UTC クラウド 長篠城の一時間の持ち主：籠城の波が本人の前の塀に梯子を掛けた間は、塀の外の兵はその梯子の足もとへ（?k1225kl=0 で前）
    const L = rt.flags._kaLad;
    if (P && L && u.group === L.g && !insideCastle(u.pos.x, u.pos.z, -0.4)) {
      const js = L.jobs.filter((j) => j.phase !== 'lost' && (!j.ladder || ladderAlive(j.ladder)));
      if (js.length) { const j = js[u.id % js.length]; return { x: j.to.foot.x + (u.id % 3 - 1) * 0.6, z: N_Z - 1.8 }; }
    }
    //   城の南の半分の外にいる兵は、本人が二の丸にいても搦手の口から本丸へ入り、本丸の門を抜ける（北の大手へ城を大回りしない）
    if (P && !K1225HK_OFF && (nagaHonW(P) || insideCastle(P.x, P.z, -0.4) && u.pos.z > IN_Z) && !insideCastle(u.pos.x, u.pos.z, -0.4)) return nagaToKara(u);
    if (!P || !insideCastle(u.pos.x, u.pos.z, -0.4)) return base(u);
    // 12/26 02:10 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 0151：本人が本丸の側から境の塀に背を付けて立つ (-37,10.x)(30,10.x) と
    //   z が IN_Z+0.8 に届かず二の丸と見なされ、本丸に入った波の兵は本丸の門へ戻され、二の丸の兵は塀ごしに本人へ押し当たった＝波十三〜十六人が城の中にいて本人の六m 内は塀ごし・討0）：
    //   本丸の門の口（門の真ん中から三m）の外では、塀の線そのもの（IN_Z）でどちらの側かを見る。?k1226ph=0 で前
    const hon = (q) => !K1226PH_OFF && Math.abs(q.x - GATE2.x) > 3 ? q.z > IN_Z : q.z > IN_Z + 0.8;
    const uHon = hon(u.pos), pHon = hon(P);
    // 12/26 07:00 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 0635 籠城：本人が本丸の北西の隅 (-37,10.x)＝西の塀と境の塀に背を付けて立つと、
    //   本丸に入った波の兵十一〜十二人が本人の七〜八m (-29,11)(-23,11) で止まり、本人は九十二秒立ったまま討0（376〜500秒）。0631 の北東の隅 (31,12) も同じ形）：
    //   塀ぎわの本人へは、塀の線から一・八m 内へ寄せた所（本人の側）を行き先にする（塀の線の上の点を目指して塀に当たり止まらない）。数・強さは同じ・?k1226wg=0 で前
    if (uHon === pHon) {
      if (K1226WG_OFF) return { x: P.x, z: P.z };
      const m = 1.8, offGate = Math.abs(P.x - GATE2.x) > 3;
      let tz = Math.max(N_Z + m, Math.min(S_Z - m, P.z));
      if (offGate && Math.abs(tz - IN_Z) < m) tz = pHon ? IN_Z + m : IN_Z - m;
      return nagaSameSide(u, Math.max(W_X + m, Math.min(E_X - m, P.x)), tz, pHon);
    }
    if (!uHon) return Math.abs(u.pos.x - GATE2.x) < 2.2 && u.pos.z > IN_Z - 3 ? { x: GATE2.x, z: IN_Z + 5 } : { x: GATE2.x, z: IN_Z - 2.5 };
    return Math.abs(u.pos.x - GATE2.x) < 2.2 && u.pos.z < IN_Z + 3 ? { x: GATE2.x, z: IN_Z - 5 } : { x: GATE2.x, z: IN_Z + 2.5 };
  };
}
function assaultFn(rt, side) {
  return (u) => {
    const F = rt.flags;
    const x = u.pos.x, z = u.pos.z;
    if (insideCastle(x, z, -0.4)) {
      // 本丸に入ったら館へ。二の丸なら本丸の門を抜ける
      if (z > IN_Z + 0.8) return F.hall.alive ? F.hall : null;
      if (Math.abs(x - GATE2.x) < 2.2 && z > IN_Z - 3) return { x: GATE2.x, z: IN_Z + 5 };
      return { x: GATE2.x, z: IN_Z - 2.5 };
    }
    // 破れ目（門を含む）があれば、そこから入る
    let gap = null, gd = 45;
    for (const s of F.north) {
      if (s.alive) continue;
      const o = outward(s);
      const d = Math.hypot(x - o.mx, z - o.mz);
      if (d < gd) { gd = d; gap = o; }
    }
    if (gap) {
      const out = (x - gap.mx) * gap.nx + (z - gap.mz) * gap.nz;
      const lat = Math.abs((x - gap.mx) * gap.nz - (z - gap.mz) * gap.nx);
      if (out < 3 && lat < 2) return { x: gap.mx - gap.nx * 6, z: gap.mz - gap.nz * 6 };
      return { x: gap.mx + gap.nx * 2.5, z: gap.mz + gap.nz * 2.5 };
    }
    if (side === 'gate' && F.gate.alive) {
      // 横から扉へ直進すると、塀の当たりに押されて門の脇で止まる。
      // 押し出された門打ちの者も、塀の外の正面へ回ってから取り付く。
      if (Math.abs(x - GATE.x) > 3 || z < N_Z - 12) {
        return { x: GATE.x + (u.id % 3 - 1) * 1.3, z: N_Z - 5 };
      }
      // 門の幅は6m。一度に門を打てるのは前の6人まで。前の者が倒れたら入れ替わる
      const hit = F.gateHit = (F.gateHit || []).filter((q) => q.alive && q.group && !q.group.routed);
      if (hit.includes(u)) return F.gate;
      if (hit.length < GATE_HITTERS) { hit.push(u); return F.gate; }
      // あぶれた者は門のすぐ脇の塀（大手の槍の組の前）を打つ。そこも尽きていれば門の前で控える
      const beside = F.north.filter((q) => q.alive && q !== F.gate && Math.abs((q.seg[0] + q.seg[2]) / 2 - GATE.x) < 9);
      if (beside.length) return beside[u.id % beside.length];
      const k = (u.id % 7) - 3;
      return { x: GATE.x + k * 1.3, z: N_Z - 5 - (u.id % 3) * 1.3 };
    }
    if (!u.segTarget || !u.segTarget.alive) {
      const cands = F.north.filter((s) => s.alive && s !== F.gate && (side === 'w' ? s.seg[0] < GATE.x : side === 'e' ? s.seg[0] > GATE.x : true));
      let best = null, bd = Infinity;
      for (const s of cands.length ? cands : F.north.filter((q) => q.alive)) {
        const o = outward(s);
        const d = Math.hypot(x - o.mx, z - o.mz) + Math.random() * 14;
        if (d < bd) { bd = d; best = s; }
      }
      u.segTarget = best;
    }
    return u.segTarget;
  };
}

// 寄せ手の一隊
// 11/18 16:50 UTC 持ち主（act bot 3回「歯ごたえがない・十九〜二十五人を無傷で討った」＝塀の内で一度も傷を受けない）：
//   井楼（塀より高い物見の櫓）の上の武田の鉄砲は、城の内を見下ろして撃ち込むための物（城攻めの常の手）なのに、一発も撃っていなかった。
//   寄せの段（w1・final）に、本人から18〜80歩の井楼の鉄砲が一、二挺、七〜十秒おきに本人を狙って撃つ（数・強さは変えない。
//   命が七割五分を切ったら撃たない＝傷を負って斬り合いから退かせない。道明寺の hondaFire と同じ形）
function seiroFire(rt, F, dt) {
  const P = rt.player?.u;
  if (F._seiroXZ && !F._seiroOpen && rt.army?.solids?.length) {
    F._seiroOpen = true;
    for (const o of rt.army.solids) {
      const ox = o.x ?? (o.ax != null ? (o.ax + o.bx) / 2 : null), oz = o.z ?? (o.az != null ? (o.az + o.bz) / 2 : null);
      if (ox == null || !F._seiroXZ.some(([x, z]) => Math.hypot(ox - x, oz - z) < 4.5)) continue;
      o.noMissile = true; o.missileH = undefined; o.naka = undefined;
    }
  }
  if (SH.flip) return;   // K661：井楼から城兵の本人を狙う所（d10 の本人は寄せ手）
  if (!F.seiro || (rt.phase !== 'w1' && rt.phase !== 'final') || F.won) return;
  if ((F._sfT = (F._sfT ?? 8) - dt) > 0) return;
  F._sfT = 7 + Math.random() * 3;
  if (!P?.alive || P.hp < P.maxHp * 0.75) return;
  const ready = [];
  for (const g of F.seiro) for (const u of g.units) {
    if (!u.alive || u.reload || u.fleeing || u.downed) continue;
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    if (d > 18 && d < 80) ready.push([d + Math.random() * 10, u]);
  }
  ready.sort((a, c) => a[0] - c[0]);
  // 11/18 20:45 UTC 持ち主（act bot「歯ごたえがない・十六〜十九人を無傷で討った」が続く）：井楼は北の坂の下（塀より低い台）に立ち、
  //   その鉄砲の弾は塀に当たって本人へ届かなかった。寄せ手の弓は塀越しに曲射で射込む（城攻めの常の手）→近い弓三人が本人へ一矢ずつ
  //   （shoot は遠い的に空へ射上げて上から落とす。数・強さは変えない。七割五分を切ったら射ない）
  //   描かずの確かめ（330秒）：本人へ矢26・弾16が飛ぶが当たり0（曲射は散り、当たっても具足で十二→一ほど）。二人を三人に（一回に一、二本当たる見込み）
  const bows = [];
  for (const g of F.enemies) if (g.units) for (const u of g.units) {
    if (u.type !== 'bow' || !u.alive || u.fleeing || u.downed || u.climb) continue;
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    if (d > 16 && d < 70) bows.push([d, u]);
  }
  bows.sort((a, c) => a[0] - c[0]);
  bows.slice(0, 3).forEach(([, bow], k) => rt.after(0.5 + k * 0.4, () => {
    if (!bow.alive || !P.alive || P.hp < P.maxHp * 0.75) return;
    bow.heading = Math.atan2(P.pos.x - bow.pos.x, P.pos.z - bow.pos.z);
    bow.arrowAmmo = Math.max(bow.arrowAmmo ?? 24, 1);
    // 11/18 21:50 UTC 持ち主（act bot 籠城 333秒「二十人を無傷で討った」・止めて立つ本人も五分で二度しか傷を受けない）：曲射は散りが三m あり、
    //   三十本射ても当たり0だった。狙って射込む三人だけ散りを三分の一に（本人の頭上へ降る。七割五分を切ったら射ないのは同じ）
    //   描かずの確かめ：散りを縮めても三十本とも本人の一・五m 奥（射手から見て向こう）の地面に落ちた（胸の高さを狙った矢が足元まで降りる分と、
    //   上から降る矢が筒の半径 0.3m に入らない分）→ 狙いを射手の側へ一・六m 手前に置く（〇・八m では一m 奥へ落ちた）
    bow.lobAim = 0.35;
    const dd = Math.hypot(P.pos.x - bow.pos.x, P.pos.z - bow.pos.z) || 1;
    rt.army.shoot(bow, P, null, { x: P.pos.x - (P.pos.x - bow.pos.x) / dd * 1.6, y: P.pos.y, z: P.pos.z - (P.pos.z - bow.pos.z) / dd * 1.6 });
    bow.lobAim = 0;
  }));
  ready.slice(0, 1 + (Math.random() < 0.4 ? 1 : 0)).forEach(([, u], k) => rt.after(k * 0.3, () => {
    if (!u.alive || !P.alive || P.hp < P.maxHp * 0.75) return;
    const fl = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) / 160, v = P.vel || { x: 0, z: 0 };
    const aim = { x: P.pos.x + v.x * fl, y: P.pos.y, z: P.pos.z + v.z * fl };
    u.gunAmmo = Math.max(u.gunAmmo ?? 20, 1);
    u.heading = Math.atan2(aim.x - u.pos.x, aim.z - u.pos.z);
    if (u.mesh) u.mesh.rotation.y = u.heading;
    if (rt.army.fireGun(u, P, null, aim)) rt.army.startReload(u);
  }));
}

// 11/18 16:30 UTC 持ち主（act bot 信長で出陣 271秒 final：名の無い鉄砲六人の組が号令 attack のまま二の丸 (27,5) で一点に重なる★★）：
//   本人の小さい鉄砲の組（十二人以下）は塀の内に据える手から漏れ、付いて回るうちに共通の「一緒に突っ込む」で『かかれ』になり、
//   城の内で敵を追って固まった。小さい鉄砲の組も北の塀の東の内（大きい組と槍の組の間）に据え、撃ち続けさせる（本人の号令で外れる）
function smallGun(rt) {
  if (SH.flip) return;   // K661：城兵の本人の組だけ（d10 の本人は寄せ手）
  for (const g of rt.army.groups) if (g.isPlayerSquad && g.count <= 12 && g.order === 'follow' && g.units.some((u) => u.alive && u.type === 'gun') && g.units.filter((u) => u.alive && u.type === 'gun').length >= g.count * 0.6) {
    g.order = 'hold'; g.anchor = { x: 18, z: N_Z + 4 }; g.facing = Math.PI; g.formation = 'line'; g.width = Math.max(g.width || 0, 10); g._heldByCmd = rt.t;
  }
}

function takedaGroup(rt, side, o, list) {
  const F = rt.flags;
  // 最後の大きな寄せは数で押す分、一人一人の突きは少し弱める（最初の戦なので、初めての人が倒れすぎないように）
  const g = enemyGroup(rt, { faction: 'takeda', facing: 0, order: 'assault', fleeDir: { x: 0, z: -1 }, width: 10, aggro: 8, morale: 100, dmgMult: rt.phase === 'final' ? 0.45 : 1, dmgMultPlayer: 1, ...o }, list);
  // 11/18 21:55 UTC 持ち主：K360⑦（kaito 11/17「全ての戦に敵の手加減外して」）。総がかりの〇・四五は味方の城兵へだけ（城兵が崩れ過ぎない）、本人へは一
  //   （act bot 二戦とも「十六〜二十四人を無傷で討った」）
  g.assault = assaultFn(rt, side);
  g.bornT = rt.t;
  F.enemies.push(g);
  return g;
}

// K564・K582：組の頭（侍）を作った後、足軽と弓を一コマ二人ずつ足す（queueSpawn）。記憶の細い携帯は共通の八割（scaleTight と同じ）
function queuedFoot(rt, g, list) {
  const l = MEM_TIGHT ? list.map((e) => (e.n > 2 ? { ...e, n: Math.max(2, Math.round(e.n * 0.8)) } : e)) : list;
  if (rt.army.queueSpawn) rt.army.queueSpawn(g, l); else rt.army.spawn(g, l);
  return g;
}

// 破れた塀と門を繕う
function repairWalls(rt) {
  const F = rt.flags;
  let n = 0;
  for (const s of F.north) {
    if (s.alive) continue;
    s.alive = true; s.hp = s.maxHp; s.mesh.visible = true;
    if (s.stumps) { rt.scene.remove(s.stumps); s.stumps = null; }
    if (s === F.gate) for (const lv of s.mesh.userData.leaves) { lv.rotation.x = 0; lv.position.y = 0; }
    n++;
  }
  return n;
}

const gone = (g) => !g || g.count === 0 || g.routed;

// 始めの眺め：城主が「見よ」と言う間（一の寄せの前）だけ、持ち場の真上の櫓ほどの高さから塀越しに見下ろす。
// 胸の高さの塀と台地の肩の陰にならず、坂の竹束・北の原の寄せ手の大軍・左手の崖の下の寒狭川が一つの画面に入る。
// 共通の「大事な所を見せる」視点（cine）の間だけ。本人が視点を触る・動く・動きを減らす設定なら、いつもの肩越しへ戻す。
const OPEN_END = 14, OPEN_EYE = new THREE.Vector3(), OPEN_LOOK = new THREE.Vector3();
function nagaOpening(rt, pos, look) {
  const F = rt.flags, P = rt.player, u = P && P.u, t = rt.t;
  if (F.openOff || t > OPEN_END || rt.over || !u) return;
  const sp = nagashinojo.spawn;
  if (!F.openCine) {
    if (t < 0.5) return;
    F.openCine = true;
    if (SETTINGS.reduceMotion || P.lock) { F.openOff = true; return; }
    P.cine = { x: -40, z: -76, t: OPEN_END - t, vista: true, encounter: true };
  }
  if (!P.cine?.vista || Math.hypot(u.pos.x - sp.x, u.pos.z - sp.z) > 2.5) { F.openOff = true; if (P.cine?.vista) P.cine = null; return; }
  const sm3 = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
  const s = sm3((t - 0.6) / 1.8) * (1 - sm3((t - (OPEN_END - 3)) / 3));
  // 寄せ手の大軍は霧（九十メートルほど）の手前に置いてあるので、持ち場の少し後ろの上（十三メートル）から見る
  const W = rt.world, gy = W.heightAt(sp.x, sp.z);
  OPEN_EYE.set(sp.x + 2, gy + 13, sp.z + 4);
  OPEN_LOOK.set(-40, 3, -76);
  // 見下ろす間だけ霞を遠くへ（共通の霧の式は一コマごとに戻す。小数の部分は雲の影の濃さなので残す）
  const fog = W.scene && W.scene.fog, far = 90 + 150 * s;
  if (fog && fog.far < far) { fog.far = far + (fog.far % 1); if (W.mountU) W.mountU.vis.value = Math.max(W.mountU.vis.value, far); }
  pos.lerp(OPEN_EYE, s); look.lerp(OPEN_LOOK, s);
}

// ======================================================================
const NAGA_DEPTH_FLIP = { ...nagaDepth, A: { ...nagaDepth.A, team: 1 }, B: { ...nagaDepth.B, team: 0 } };   // K661：武田編 d10
let wallLift = 0;   // 塀ぎわの肩越しの持ち上げ（camLift の値。毎コマ update で寄せる）

// ---------------- K651：戦場を建てる所（地形の上の塀・門・館・蔵・櫓・竹束・陣・村） ----------------
// 籠城の遊び（兵・組・台詞・段・旗）は作らない。ほかの家の同じ戦（武田編 d10 長篠城攻め）は nagaField(rt, 1) 一つを呼び、
//   遊ぶ側・備・行き先・勝ち負けだけ入れ替える（docs/k651_howto.md）。team は城の側（籠城の本人＝0・寄せ手の本人＝1）
export const NAGA_FIELD = {
  look(rt, team = 0) {
    const W = rt.world;
    const high = true;
    // ----- 塀と門 -----
    // 塀は厚い板塀（鉄砲の狭間の所は槍が届かないので、一の寄せで破れすぎないよう強めに）
    const wopt = { team, hp: 800, segLen: 6, name: '塀', mesh: hei, sama: 1.8 };
    const north = [
      ...wallLine(rt, [[W_X, N_Z + 4], [W_X + 4, N_Z], [GATE.x - 3, N_Z]], wopt),
      ...wallLine(rt, [[GATE.x + 3, N_Z], [E_X - 4, N_Z], [E_X, N_Z + 4]], wopt),
    ];
    const gate = rt.army.addStruct({ seg: [GATE.x - 3, N_Z, GATE.x + 3, N_Z], hp: 2200, maxHp: 2200, armor: 0.3, team, name: '大手門' });
    gate.mesh = gateDoors(W, GATE.x, N_Z, 6);
    rt.scene.add(gate.mesh);
    // 12/05 クラウド 長篠城の持ち主（物差し⑥ 初めての目）：冠木門は外を +z に作る（控柱は内）。北の大手と本丸の門は外が北なので半回りさせ、控柱を寄せ手の側に立てない
    rt.scene.add(kabukimon(W, GATE.x, N_Z, 6.4, Math.PI, { doors: false }));
    north.push(gate);
    const heiB = /[?&]k1223hb=0/.test(globalThis.location?.search || '') ? null : makeSimpleBatch();   // 12/23：壊れない塀を一つの束で描く（hei の上の書き置き）
    // 12/23 二回目：一括描画の拡張（WEBGL_multi_draw）の無い機種は、束でも区画ごとに一回ずつ描かれ回数が増えた（重さの帳 gate 旧151→新163）。
    //   その機種だけ六十四m の升ごとの一つの形へ混ぜる（finalizeSimpleBatch の mergeFence の道・拡張のある機種は束のまま）
    // 12/23 三回目（09:58 UTC）：升ごとに混ぜた形は見えない区画まで一度に描き三角が +12%（gate ✕）。混ぜるのはやめ、束のままにする（?k1223hb=0 で前）
    const rest = { team, hp: 99999, segLen: 6, name: '塀', mesh: hei, sama: 1.8, ...(heiB ? { meshOpt: { batch: heiB } } : {}) };
    wallLine(rt, [[E_X, N_Z + 4], [E_X, S_Z - 5], [E_X - 5, S_Z], [KARA.x + 3, S_Z]], rest);
    wallLine(rt, [[KARA.x - 3, S_Z], [W_X + 5, S_Z], [W_X, S_Z - 5], [W_X, N_Z + 4]], rest);
    rt.scene.add(kabukimon(W, KARA.x, S_Z, 5.4));
    // 本丸と二の丸の境
    wallLine(rt, [[W_X, IN_Z], [GATE2.x - 3, IN_Z]], rest);
    wallLine(rt, [[GATE2.x + 3, IN_Z], [E_X, IN_Z]], rest);
    rt.scene.add(kabukimon(W, GATE2.x, IN_Z, 6, Math.PI));
    if (heiB) finalizeSimpleBatch(rt, heiB);
    // ----- 館・蔵・櫓・幟 -----
    const hall = rt.army.addStruct({ x: HALL.x, z: HALL.z, r: 5, solidR: 4.8, hp: 2600, maxHp: 2600, armor: 0.35, team, name: '本丸の館' });
    // 写真の館・蔵の薄い板葺き。高画質だけ石置きを外し、押さえ木と褪色を残す。
    const castleRoof = high ? { ita: true, boardRoof: true, weatheredBoards: true } : {};
    hall.mesh = raisedCastleHut(W, HALL.x, HALL.z, 11, 7, Math.PI, { h: 3.1, wall: 0x6e5a44, ...castleRoof });
    rt.scene.add(hall.mesh);
    rt.army.addStruct({ x: KURA.x, z: KURA.z, r: 3, solidR: 3.2, hp: 1e9, maxHp: 1e9, team, name: '兵糧蔵' });
    rt.scene.add(raisedCastleHut(W, KURA.x, KURA.z, 6.5, 5, Math.PI, { h: 2.9, wall: high ? 0x99876b : 0xcfc6b0, ...castleRoof }));
    // 11/18 17:10 UTC 持ち主（act bot 122秒 lull：蔵の東 (22,-7) で前へ進めない★★）：俵の山が蔵の当たり（半径三・二m）と一m ほどの隙間で
    //   挟み、本人が角に挟まった→俵の山を蔵から二m 余り離し、間を人が抜けられる広さにする
    rt.scene.add(tawara(W, KURA.x + 6.6, KURA.z - 1.2, 0.3, 6), tawara(W, KURA.x - 6.2, KURA.z + 1, -0.4, 5));
    rt.scene.add(mizuOke(W, KURA.x, KURA.z + 3.05));   // 蔵の裏（南）の水溜め
    rt.scene.add(hut(W, 14, 26, 6, 4, Math.PI / 2, { roof: 0x6a5c44, ...castleRoof }));
    // 櫓：梯子で登れる形にする（monomi。床の層はもうある。kaito 10/2）。大手に近い二つには鉄砲を上げ、高さの分だけ遠くへ届かせる
    const towers = [[-13, N_Z + 4], [7, N_Z + 4], [E_X - 5, N_Z + 5], [W_X + 5, N_Z + 5], [E_X - 5, S_Z - 5], [W_X + 5, S_Z - 6]]
      .map(([x, z], i) => {
        // 高さは従来の八・八メートル。床・梯子・守兵を動かさず、先細りの骨組みを直す。
        const t = monomi(rt, x, z, { name: '櫓', ...(high ? { logFrame: true, height: 8.8, boarded: i < 2, mon: 'okudaira', team } : {}) });
        rt.scene.add(t.mesh); return t;
      });
    for (const [x, z, k] of [[-8, N_Z + 3, 'okudaira'], [2, N_Z + 3, 'okudaira'], [-24, -8, 'tokugawa'], [18, 4, 'okudaira'], [-20, 20, 'okudaira'], [-8, 20, 'tokugawa'], [GATE2.x - 4, IN_Z + 2, 'okudaira'], [GATE2.x + 4, IN_Z + 2, 'okudaira']]) rt.scene.add(nobori(W, x, z, k, 5.5));
    return { north, gate, hall, towers };
  },
  scenery(rt) {
    const W = rt.world;
    const high = true;
    siegeLayers(rt);
    // 竹束の後ろの井楼（上の鉄砲の寄せ手は籠城の遊びの側に残す）
    for (const [x, z] of [[-34, -44], [27, -44]]) {
      rt.scene.add(yagura(W, x, z, { height: 7.4, kind: 'seiro', boarded: false, fieldFrame: true, mon: 'takeda', team: SH.tak }));
      rt.scene.add(nobori(W, x + 1.4, z - 0.6, 'takeda', 7.4 + 5));
    }
    if (high) {
      // 天正三年の山上の寄せ陣。設楽原の三重柵を城前へ移さず、陣の左右を守る。
      // 大手への道、出撃する組、本陣の正面の口は空ける。兵数と備の密度はそのまま。
      for (const x of [-48, -12]) {
        // 線の右側が柵の外。西側だけ始終点を反転し、横木と乱杭を外、控えを陣内へ。
        rt.scene.add(bobosaku(W, x < -30 ? [x, -157 + KZ, x, -173 + KZ] : [x, -173 + KZ, x, -157 + KZ]));
        // 写真の細竹を詰めた四束。近くのみ十九本、四十五メートル以遠は七本へ戻す共有形。
        for (const z of [-165 + KZ, -161 + KZ]) rt.scene.add(takataba(W, x + (x < -30 ? 2 : -2), z, x < -30 ? -Math.PI / 2 : Math.PI / 2, { fieldBundle: true }));
      }
      // 写真の無紋の板二枚楯。表を城側（南）、控え棒を陣側へ向ける。
      // 写真のように二枚ずつ寄せ、組の間を空ける。九メートルに六組、組間は約四十三センチ。
      // 空いた所は当たりも抜き、中央の通り口と兵の並びは保つ。
      // 八巡目：写真の黄褐色の木地と地際の泥。二枚の板色を違え、黒帯と控え棒は保つ。
      const shields = { fieldPairs: true, fieldTimber: true };
      rt.scene.add(tateNarabi(W, -34, -152 + KZ, -43, -152 + KZ, shields),
        tateNarabi(W, -17, -152 + KZ, -26, -152 + KZ, shields));
      // 陣幕の後ろに花菱の旗を等間隔に立て、軍勢の背後にも同じ家の旗列を置く。
      for (let i = 0; i < 5; i++) {
        rt.scene.add(nobori(W, -38 + i * 4, -172 + KZ, 'takeda', 5.5));
        rt.scene.add(nobori(W, 11 + i * 12, -126, 'takeda', 5.5));
      }
      // 写真の物見は上の楯囲いの下に張り出し床と手すりがある。
      // 八巡目：横桟だけだった手すりに縦格子を入れ、上段の明るい板楯を裏桟へ縄で留める。
      // 既存の共有形へ結合し、八十五メートル先では格子・縄・床の継ぎ目を省く。
      // 井楼と見張りは戦場の端（176m）の内へ五m寄せる（見張りが戦場の外に数えられていた 11/18 見回り）
      rt.scene.add(yagura(W, -53, -172 + KZ, { height: 8.8, boarded: false, fieldFrame: true, fieldGallery: true,
        fieldDetail: true, fieldLashings: true, barkPosts: true, mon: 'takeda', team: SH.tak }));
    }
    // 北東の角の外の斜面に、武田の金掘りの穴（坑は城の方＝南西へ掘り進み、口と土の山は外＝北東）
    rt.scene.add(kanahoriPit(W, 40, -34, -0.8));
    // 宇連川の鳴子の綱（強右衛門が抜けた所の川上と川下に二筋）
    rt.scene.add(narukoRope(W, [62, 60.5], [64.5, 72.5]), narukoRope(W, [30, 58.5], [31, 70.5]));
    // 遠景の村（寒狭川の向こうの山すそ）
    farVillage(rt, NB.wx(-104), NB.wz(100), { rot: -Math.PI / 2, n: 6, fields: 8, seed: 12 });
  },
  haritsuke(rt, x, z) { const c = haritsuke(rt.world, x, z); rt.scene.add(c.grp); return c; },
};
// 12/27 クラウド 長篠城の一時間の持ち主（物差し⑥・初めての人の目）：城の平場の土一面に黒い点の網（40秒 本丸の門の脇）。
//   根は岐阜城（b_k03_gifu.js の gifuFloorRelief・12/24）と同じ＝地面のシェーダーの細かな凹凸（trodHeight）が明るい平場で一画素ずつ陰を落とす。
//   城の平場（castleCover）だけ粒の凹凸を二割まで弱め、斜面の雨溝（slopeRelief）は残す。色・絵の読み・面・描く回数は同じ（?k1227gd=0 で前）
const K1228GR = !(typeof location !== 'undefined' && /[?&]k1228gr=0\b/.test(location.search));
const K1227GD = !(typeof location !== 'undefined' && /[?&]k1227gd=0\b/.test(location.search));
function nagaFloorRelief(W) {
  const mat = W?.terrain?.material;
  if (!K1227GD || !mat || mat.isMeshLambertMaterial || !mat.onBeforeCompile) return;
  const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = function (sh, r) {
    compile.call(this, sh, r);
    // 12/28 クラウド 長篠城の一時間の持ち主：長篠城は縄張りの絵（setCastleMask）を描かないので castleCover は常に0＝上の一行は効いていなかった
    //   （act bot --mobile 描いて 0832 の開戦 18秒・山場で城の内の土一面に黒い短い線と白い窪み）。外の塀の四角（W_X〜E_X・N_Z〜S_Z）の内を三m でぼかして同じに弱める（?k1228gr=0 で前）
    const rect = K1228GR ? `max(castleCover, 1.0 - smoothstep(0.0, 3.0, max(max(${W_X.toFixed(1)} - vWP.x, vWP.x - ${E_X.toFixed(1)}), max(${N_Z.toFixed(1)} - vWP.z, vWP.z - ${S_Z.toFixed(1)}))))` : 'castleCover';
    sh.fragmentShader = sh.fragmentShader.replace(/(soilViewDistance\)\) \+ slopeRelief;)/, `$1\n            trodHeight = mix(trodHeight, slopeRelief, ${rect} * 0.8);`);
  };
  mat.customProgramCacheKey = () => key + '|nagaFloorRelief' + (K1228GR ? 'R' : '');
  mat.needsUpdate = true;
}
export function nagaField(rt, team = 1) {
  const r = NAGA_FIELD.look(rt, team);
  NAGA_FIELD.scenery(rt);
  return r;
}
// 戦場の物差し（城の塀の四方・大手門・搦手・館・蔵・川筋・崖の細道・鳴子）
// K667：二日後の段の持ち場への運び。本人が塀の外（強右衛門を送った崖道）なら、崖道の一番近い所から搦手の口へ逆に辿ってから、
//   塀の内の持ち場へ。一コマの動きは六m 未満（audit の pjump に掛からない）。運ぶ間は「塀の外へ出るな」の数えを止める
function nagaGlideHome(rt, x, z, done) {
  const u = rt.player?.u, F = rt.flags; if (!u) return;
  const pts = [];
  if (!insideCastle(u.pos.x, u.pos.z)) {
    let bi = 0, bd = Infinity;
    for (let i = 0; i < SUNE_PATH.length; i++) { const d = Math.hypot(SUNE_PATH[i][0] - u.pos.x, SUNE_PATH[i][1] - u.pos.z); if (d < bd) { bd = d; bi = i; } }
    for (let i = bi; i >= 0; i--) pts.push(SUNE_PATH[i]);
  }
  pts.push([x, z]);
  let len = 0, px = u.pos.x, pz = u.pos.z;
  for (const [qx, qz] of pts) { len += Math.hypot(qx - px, qz - pz); px = qx; pz = qz; }
  if (len <= 6) { u.pos.x = x; u.pos.z = z; done(); return; }
  F._nGlide = { pts: [[u.pos.x, u.pos.z], ...pts], len, t: 0, dur: Math.min(5, Math.max(1.5, len / 12)), done };
}
// 12/12 竹束の近い・遠いの分け直し（siegeLayers の _tabaLod・携帯だけ）
function nagaTabaLod(rt, dt) {
  const L = rt.flags._tabaLod, c = rt.camera?.position; if (!L || !c) return;
  if ((L.t -= dt) > 0) return;
  L.t = 0.5;
  let nf = 0, nl = 0;
  for (const mm of L.mats) {
    const e = mm.elements, dx = e[12] - c.x, dz = e[14] - c.z;
    if (dx * dx + dz * dz < 256) L.full.setMatrixAt(nf++, mm); else L.lite.setMatrixAt(nl++, mm);
  }
  if (nf !== L.full.count || nl !== L.lite.count || nf) { L.full.count = nf; L.lite.count = nl; L.full.instanceMatrix.needsUpdate = true; L.lite.instanceMatrix.needsUpdate = true; L.full.boundingSphere = null; L.lite.boundingSphere = null; }
}
function nagaGlideTick(rt, dt) {
  const F = rt.flags, G = F._nGlide, u = rt.player?.u; if (!G || !u) return;
  if (!u.alive || rt.over) { F._nGlide = null; return; }
  G.t += dt; F.outT = 0;
  const k0 = Math.min(1, G.t / G.dur), k = k0 * k0 * (3 - 2 * k0);
  let want = k * G.len, i = 1, x = G.pts[0][0], z = G.pts[0][1];
  for (; i < G.pts.length; i++) {
    const [ax, az] = G.pts[i - 1], [bx, bz] = G.pts[i], L = Math.hypot(bx - ax, bz - az);
    if (want <= L || i === G.pts.length - 1) { const f = L > 0 ? Math.min(1, want / L) : 1; x = ax + (bx - ax) * f; z = az + (bz - az) * f; if (want > 0.01 || i > 1) u.heading = Math.atan2(bx - ax, bz - az); break; }
    want -= L;
  }
  u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z);
  u.mesh?.position.copy(u.pos); u.moveTo = null; if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
  if (k0 >= 1) { F._nGlide = null; G.done(); }
}
export const NAGA_AT = { N_Z, S_Z, W_X, E_X, IN_Z, GATE, GATE2, KARA, HALL, KURA, KANSA, URE, TOYO, OTE, SUNE_PATH, naruko: [[62, 60.5, 64.5, 72.5], [30, 58.5, 31, 70.5]], kanahori: { x: 40, z: -34 }, honjin: NB.fw(-30, -162) };

export const nagashinojo = {
  // K564（11/22 クラウド 長篠城の持ち主）：記憶4GB 以下の携帯は、布陣の表と厚みの備が予算（205）いっぱいまで立った上に大手・北の塀の寄せ（四十人ほど・上限を見ずに立つ）が足され 30〜60秒 218〜231 に越えた。
  //   その携帯だけ表と厚みの備の上限を予算より四十手前に（寄せ・名のある将・城の兵は同じ）。記憶の多い携帯は250・パソコンは今まで通り
  realCap: isTouch ? (MEM_BUDGET.real ? MEM_BUDGET.real - 40 : 250) : 250 + fujinRealN('nagashinojo'),   // 11/20 クラウド17（kaito_now ③）：パソコンは布陣の表の分を足す
  // 始めの持ち場は北の塀の西の端、塀のすぐ内。塀から離れると塀の陰で坂の下が隠れる。
  // ここからなら塀越しに、坂の竹束と北の原の寄せ手の大軍、左手に西の崖の下の寒狭川が一つの画面に入る
  spawn: { x: -28, z: -20.8, heading: 3.1 },
  // 12/23 10:25 UTC：三角 +12% の元を分けるため、この枝では k1220mi（下の行軍の列の道）を既定で外す（?k1220mi=1 で入れる）
  // 12/20 クラウド 長篠城の一時間の持ち主（act bot 2315 信長で出陣 30秒 w1★★：行軍の列十八人が境の塀 (-1,10) で一点に重なる。12/12 05:40 の 50秒と同じ所）：
  //   marchIn が無く、共通の marchAuto が本丸の南 (10,20) から二の丸 (-24,-16) へ真っすぐ道を引き、境の塀を本丸の門 GATE2 (x-5・幅六) でなく東 (x1) で越えていた
  //   （描かずの探り prototype/tools/_naga_march_probe.mjs：列は (3〜9,13〜19) で塀に当たり五秒から動かず）。本丸の門を通る道をここに書く（?k1220mi=0 で前）
  marchIn: !/[?&]k1220mi=1/.test(globalThis.location?.search || '') ? undefined : { road: [[4, 27], [-5, 17], [-5, 3], [-14, -7], [-23, -15]], facing: Math.PI },
  // 物差し⑥ 初めての目（11/18 クラウド）：侍大将の位で出ると、本人だけ馬に乗ったまま塀の内（幅六十m の台地の城）を駆けていた。
  //   籠城の五百は塀の狭間と梯子の口で戦い、搦手の崖の細道も馬では下りられない。本人も徒歩で持ち場に立つ（城の中に馬は出さない）
  noHorse: true,
  // 11/19 09:00 UTC 持ち主（描かずの流し・立つだけの本人：二日後の段の333〜363秒に本人が南の塀の外 (18.7,49.8) へ歩き出て「戻れ！塀の外へ出るな」と叱られた）：
  //   三十秒手を離した本人は行き先のピンへ歩く（player.js autoLead）。二日後の段のピンは宇連川の向こうの磔の場で、城の外だった。
  //   強右衛門を送る段（sune）のほかは、行き先が塀の外なら塀の内の一番近い所（南の塀ぎわなら対岸の磔が見える所）までにする
  // 11/21 持ち主（act bot 信長で出陣 3回に1回、総がかりの段 281秒に本丸 (0,13) で小山田の後ろ二組に囲まれ足軽の槍 60 を二度受けて倒れた）：
  //   信長で出陣の総がかりの段だけ受ける傷を八割（K360⑦ の下限・高遠や山中と同じ。敵の数・強さは同じ）
  takenMult(rt) { return rt.G?.lord && rt.phase === 'final' ? 0.8 : 1; },
  // 12/19 09:20 UTC クラウド 長篠城の持ち主（act bot --mobile 0656 信長で出陣 225秒 sune：崖の下で川べりの見張りの一太刀が二十五〜三十七のまま続き倒れた★★・12/12 と同じ所）：
  //   見張りの本人だけの倍 0.35 が一太刀の床で半分止まりになっていた。信長で出陣の夕暮れの段だけ床にもその倍を効かせる（見張りの数と構えは同じ）。?k1219sf=0 で前
  floorGmMin: (rt) => (rt.G?.lord && rt.phase === 'sune' && !/[?&]k1219sf=0/.test(globalThis.location?.search || '') ? 0.35 : 0.5),
  // K564（11/22 09:50 UTC 持ち主）：信長で出陣では旗本の鉄砲百人が幅六十m の城の中へ湧き、一コマ約24ms（籠城の版 約7ms・frame_prof MOBILE=1 250秒 40コマ）。
  //   11/21 18:50 に足した供の数の決まりが main から消えていたので戻す（森部・本能寺と同じく供を二十四挺に）
  lordHata: { gun: 24 },
  // 12/24 クラウド 長篠城の持ち主：信長で出陣でも締めの前に全戦共通の逆寄せ（k780_jikan）を出す（籠城と同じ十二〜十三分・本人の手で進む）。?k1224lw=0 で前
  k780Lord: () => !/[?&]k1224lw=0/.test(globalThis.location?.search || ''),
  // 12/24 11:30 UTC クラウド 長篠城の持ち主（act bot 1043：信長で出陣の逆寄せの一の波 14人が出所 52m なのに組の中心が 117m で九十秒寄らず「歯ごたえがない」★）：
  //   出所（k830WaveSpot＝画面に映らない 40〜95m）が六十m より近いと、共通の最後の関所（spawn_hide.js lastGate の 60m 内）が一人ずつ武田の陣へ移し、
  //   百m 余り先から寄せていた。信長で出陣の時だけ、その映らない出所を戦が選んだ出所として渡し（k780PlacePop＝その場に組む）、本人へ行軍させる。数・強さは同じ。?k1224lp=0 で前
  k780WavePlace(rt, P) {
    nagaWavePop = false;
    // 12/25 21:45 UTC クラウド 長篠城の一時間の持ち主（19:15 の［未］籠城の逆寄せ：act bot 1902 の籠城で本人が城の外へ出た三波から、出所が共通の置き方の 95m に戻り、
    //   四波は 171m まで離れて本人の討0）：籠城でも本人が城の外の時は、信長で出陣と同じく城を挟まない映らない所を近い輪（65→52→80→95→40m）から探し、
    //   八秒ごとに本人の今の所へ行軍し直す（下の k780WaveTick）。本人が城の中の時は前のまま（共通の置き方・城攻め・梯子）。数・強さは同じ・?k1225ro=0 で前
    if (!rt.G?.lord) {
      const P1 = rt.player?.u?.pos;
      if (K1225RO_OFF || SH.flip || !P1) return null;
      // 12/25 22:10 UTC 同じ持ち主（act bot 2146 籠城：本人が城の中の時、三・四波（504・574秒）が共通の 95m から六十秒寄って五十〜六十m・討0 のまま次の波へ）：
      //   本人が城の中の時も、信長で出陣と同じく北の坂の映らない所（塀の外二十二〜六十m）から、本丸なら搦手の前から出す（城攻め・梯子は前のまま）。?k1225rk=0 で前
      const inC = insideCastle(P1.x, P1.z, 0);
      if (inC && K1225RK_OFF) return null;
      const q1 = inC ? (!K1225HK_OFF && nagaHonW(P1) && nagaWaveSpotHon(rt, P1)) || nagaWaveSpotNorth(rt, P1) : nagaWaveSpotOut(rt, P1, true);
      const q1f = q1 ? nagaFarFit(rt, P1, q1) : q1;   // ?k1228ff（上の nagaFarFit）
      if (q1f) { nagaWavePop = true; (rt._k780j?.log || []).push?.(`${rt.t | 0}:籠(${q1f.x | 0},${q1f.z | 0})`); }
      return q1f;
    }
    if (K1224LP_OFF) return null;
    let q = k830WaveSpot(rt, true);
    // 12/24 18:20 UTC クラウド 長篠城の持ち主（act bot --mobile 1801 信長で出陣 658秒：五波の出所が城の本丸の中 (-30,28)、本人は城の外。
    //   波は塀の内から本人の八〜九m 先まで寄って塀に止まり、本人も塀を越えられず四十五秒 討0・止60）：本人が城の外にいる時は、
    //   城の中の出所・本人との間に城を挟む出所を捨て、城の外の見えない所を同じ輪（95〜40m）で探し直す。数・強さは同じ・?k1224wo=0 で前
    const P0 = rt.player?.u?.pos;
    if (q && P0 && !K1224WO_OFF && !insideCastle(P0.x, P0.z, 0) && nagaCrossCastle(q, P0)) q = nagaWaveSpotOut(rt, P0);
    // 12/25 14:40 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 1008 信長で出陣 680秒 end★「任務札『大手門の前で門を守れ』のまま46秒・57秒なにも起きない」：
    //   本人が城の外の時、六波 (137,11)・七波 (-49,-157)・八波 (183,80) の出所が共通の置き方の一番遠い輪（95m）で、七波は 96→88→98→80m と四十五秒寄り切らなかった）：
    //   本人が城の外の時は、城を挟まない映らない所を近い輪（65→52→80→95→40m）から探す（映らない所だけ・兵の数・強さは同じ）。?k1225wn=0 で前
    if (P0 && !K1225WN_OFF && !insideCastle(P0.x, P0.z, 0)) q = nagaWaveSpotOut(rt, P0, true) || q;
    // 12/25 09:30 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 0534 信長で出陣 780秒：逆寄せ八波の出所が本丸の中 (31,16)(3,31) など、本人は二の丸（大手門の前）。
    //   波は本丸の門（幅の無い一つ口）へ回り、本丸の守りの組に溶けて本人の十〜四十m に留まり、各波十三〜十七人のまま本人の討0）：
    //   本人が城の中の時は、本人と違う曲輪の出所を捨て、北の坂の見えない所から寄せる（籠城と同じく城攻め＋本人の前の塀に梯子）。数・強さは同じ・?k1225ln=0 で前
    if (q && P0 && !K1225LN_OFF && insideCastle(P0.x, P0.z, -0.4) && insideCastle(q.x, q.z, 0) && (q.z > IN_Z + 0.8) !== (P0.z > IN_Z + 0.8)) q = nagaWaveSpotNorth(rt, P0) || q;
    // 12/25 09:55 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 0941 信長で出陣：逆寄せ八波のうち四波の出所が城の中＝本丸 (-7,39)(-8,38)(-12,35)・二の丸 (-27,-16)。
    //   守っている城の本丸に武田の十八人が湧き、本人の二十〜五十m 後ろから寄せていた＝本物らしくない。06:08 の見立て「城の中の兵が門へ回される」は外れ
    //   （城の中の兵は同じ曲輪なら本人へ向かっていた・k780 の跡 P(…) で確かめた）：出所が城の中（塀の外六m まで）の時は、塀の北の外（大手の前の寄せ手の側）の見えない所を探し直す（09:30 の ?k1225ln＝別の曲輪の時だけ、の残り＝同じ曲輪の出所・出所無し）。数・強さは同じ・?k1225wi=0 で前
    //   出所が見つからず共通の置き方に任せた波（0941 の六・七波）も城の中 (23,-1) に湧いたので、本人が城の中の時はそれも同じく北の外から
    if (P0 && !K1225WI_OFF && (q ? insideCastle(q.x, q.z, 6) : insideCastle(P0.x, P0.z, 0))) q = nagaWaveSpotNorth(rt, P0) || q;
    // 12/26 11:35 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 0844 信長で出陣：本人が二の丸 (-8,-7)(-1,-15)(-12,-19) の時、四・六・七波の出所が共通の置き方の一番遠い輪
    //   (-30,-98)(-68,-82)(-21,-113)＝本人から九十五m・城の外なので上の直しに掛からず、寄るのに三十〜四十五秒討0）：本人が城の中で出所が七十m より遠い時は、
    //   北の坂（本人から五十五m に近い輪）・城の東南西の外の映らない所の方が近ければそちらを使う。数・強さ・城攻めは同じ・?k1226lf=0 で前
    if (q && P0 && !K1226LF_OFF && insideCastle(P0.x, P0.z, -0.4) && Math.hypot(q.x - P0.x, q.z - P0.z) > 70) { const q2 = nagaWaveSpotNorth(rt, P0); if (q2 && Math.hypot(q2.x - P0.x, q2.z - P0.z) < Math.hypot(q.x - P0.x, q.z - P0.z)) q = q2; }
    if (P0 && !K1225HK_OFF && nagaHon(P0)) q = nagaWaveSpotHon(rt, P0) || q;   // 12/25 17:40 本人が本丸なら南の外から搦手の口へ
    if (q && P0) q = nagaFarFit(rt, P0, q);   // ?k1228ff（上の nagaFarFit）
    if (q) { nagaWavePop = true; (rt._k780j?.log || []).push?.(`${rt.t | 0}:長(${q.x | 0},${q.z | 0})`); }
    return q;
  },
  get k780PlacePop() { return nagaWavePop; },
  // 12/26 11 UTC クラウド 長篠城の一時間の持ち主：選んだ映らない出所の波を共通の guardSpawn でずらさない（k780_jikan.js・?k1226ng=0 で前）
  k780PlaceNoGuard: true,
  get k780RunFar() { return nagaRunFar; },
  k780WaveTick(rt, W, dt) {
    // 12/24 23:30 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 2317・2204 信長で出陣の逆寄せ八波：波の中心が本人の七〜三十m で四十五秒うろつき、
    //   一波も本人の手で崩れず「討0」のまま着いて四十五秒の打ち切りで次の波へ＝締めの段が四百二十秒「侍大将を討て」のまま何も起きない）：
    //   信貴山・根来・上田と同じ共通の口（k780RunFar）で、着いた後も本人から十八m より遠い波の兵は駆けて寄せる。数・刃・強さ・刻は同じ・信長で出陣だけ・?k1224rf=0 で前
    // 12/25 23:45 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 2335 籠城：六の波の出所が見つからず百七十m 先の武田の陣から号令 move で歩き、
    //   百六十八→七十m に六十秒かかる間、本人は本丸の隅で六十二秒止まった＝締めの段の間延び）：籠城でも信長で出陣と同じく、本人から十八m より遠い波の兵は駆ける。
    //   数・刃・強さ・出所は同じ・?k1225rr=0 で前
    nagaRunFar = !SH.flip && (rt.G?.lord ? !K1224RF_OFF : !K1225RR_OFF) ? 18 : 0;
    // 01/02 16:30 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 1510 籠城 685秒 end★「すぐそばの敵が6秒以上なにもしない」＝取って返す新手の足軽・号令 move・行2m・aiT0）：
    //   前の波の残り（名は同じ『取って返す新手』）は、退き（k780 ikiEnd）の後に hold へ戻り、共通の総がかり（all_out.js sendFront）が前線の行き先へ号令 move で歩かせる。
    //   move の兵は手の届く敵を三・五m 内でしか探さず、本人への寄せの数の縛り（crowdOk）で外れたまま、着かない行き先（動く組の真ん中）へ二m で足踏みしていた。
    //   → 本人の八m 内に塀を挟まず兵の居る『取って返す新手』の組が号令 move の間は、攻め（attack）に替えて本人の所を持ち場にする（着いた時の sendFront の onArrive と同じ形）。
    //   攻めに替えた後は k1224nb（attack も見る）が三・五m 内の兵に本人を狙わせる。数・強さ・刃・出所・兵の出し入れは同じ・半秒に一度・?k0102mv=0 で前
    if (!K0102MV_OFF && !SH.flip && rt.army && rt.player?.u?.alive && (W._nagaMvT = (W._nagaMvT || 0) - (dt || 0)) <= 0) {
      W._nagaMvT = 0.5; const PU = rt.player.u, P = PU.pos;
      for (const g of rt.army.groups) {
        if (!g || g.routed || g.order !== 'move' || g.team === PU.team || g.name !== '取って返す新手' || !g.units || !(g.count > 0)) continue;
        let near = false;
        for (const v of g.units) if (v.alive && !v.gone && !v.fleeing && Math.abs(v.pos.x - P.x) < 8 && Math.abs(v.pos.z - P.z) < 8 && Math.abs(v.pos.y - P.y) < 2.5 && !rt.army.wallBetween?.(v.pos, v.team, P)) { near = true; break; }
        if (!near) continue;
        (rt._k780j?.log || []).push?.(`${rt.t | 0}:移攻${g._allOut ? '総' : '-'}`);
        g.onArrive = null; g.dest = null; g.order = 'attack'; g.anchor = { x: P.x, z: P.z }; g.seekRange = Math.max(g.seekRange || 0, 45); g.aggro = Math.max(g.aggro || 0, 20);
        for (const v of g.units) if (v.alive && !v.fleeing) v.aiT = Math.min(v.aiT ?? 0, 0.2);
      }
    }
    // 12/28 00:20 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 描かず POSLOG 0001 二本：締めの逆寄せ（end・422→766秒＝一戦の四割）の間、印が一つも無く、
    //   任務の札は「武田軍の侍大将を討て」「新手を退けよ」なのに行き先が画面に無い。一本は本人が城を出て西へ百八十m (-183,-8) まで歩いた）：
    //   今の波の侍大将（生きて逃げていない間）に赤いピン『侍大将』、居ない間は波の兵の真ん中に『新手』。波が崩れ・尽きたら消える（印は一つ・名は字だけ・任務の札と済の印は足さない K1497・
    //   数・刃・出所・兵の出し入れは同じ・group は渡さない〈battle_intel の伏せで消えない様に〉・?k1228wp=0 で前・紙 docs/specs/nagashinojo_wp_1228.md）
    if (!K1228WP_OFF && !rt.markers.some((m) => m.id === 'k780w')) {
      const cur = () => { const S = rt._k780j, w = S && S.wave; return w && w.g && !w.g.routed && w.g.count > 0 ? w : null; };
      const lead = (w) => (w && w.lead && w.lead.alive && !w.lead.gone && !w.lead.fleeing ? w.lead : null);
      //   照らし 0009 の★★（415秒 本人は北の塀の内 (-4,-24)・ピンは塀の外の侍大将 (-10,-95) で塀に当たって進めない）：本人が城の中で、的が城の外の二十m より遠い間は出さない
      //   （波は城攻めで門・破れ目から入って来る。本人を塀の外へ誘わない・11/18 の w1 の印と同じ考え）
      const vis = (q) => { const P = rt.player?.u?.pos; return !P || !insideCastle(P.x, P.z, -0.3) || insideCastle(q.x, q.z, -0.3) || Math.hypot(q.x - P.x, q.z - P.z) < 20 ? q : null; };
      // 12/28 16:15 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 1603-2 籠城 464秒 end★★：本人 (-12,-21) が塀の内、ピン『新手』が塀の外二m (-11,-26) で、本人が塀に当たって進めない）：
      //   本人が城の中で的が塀の外の二十m 内の時は、ピンを塀の内一・五m（的の向かい）に置く（塀越しに突く所・本人を塀の外へ誘わない）。的・印の数・字は同じ・?k1228mc=0 で前
      const vis0 = vis;
      const visC = K1228MC_OFF ? vis0 : (q) => { const r = vis0(q); const P = rt.player?.u?.pos; if (!r || !P || !insideCastle(P.x, P.z, -0.3) || insideCastle(r.x, r.z, -0.3)) return r; return { x: Math.max(W_X + 1.5, Math.min(E_X - 1.5, r.x)), z: Math.max(N_Z + 1.5, Math.min(S_Z - 1.5, r.z)) }; };
      rt.marker('k780w', () => { const w = cur(), l = lead(w); if (l) return visC({ x: l.pos.x, z: l.pos.z }); const c = w && w.g.center ? w.g.center() : null; return c ? visC({ x: c.x, z: c.z }) : null; },
        () => { const w = cur(); return w ? (lead(w) ? '侍大将' : '新手') : ''; }, { red: true });
    }
    // 12/27 09:10 UTC クラウド 長篠城の持ち主（act bot --mobile 0903 籠城：494秒の後の波が本人から六十五m に出た五〜十秒で「了本」＝本人が前の波の残りを討った数が今の波の討に数えられ、
    //   二十波の上限に十二分より前（687秒）に届いて締まった）：今の波の兵でない者を本人が討った分は、今の波の討に数えない（戦の側で W.k0 を上げる）。数・強さ・出所・兵の出し入れは同じ・?k1227wk=0 で前
    if (!K1227WK_OFF) {
      const kn = rt.stats?.kills || 0, seen = W._nwSeen || (W._nwSeen = new WeakSet());
      let dd = 0; for (const u of W.g.units) if (!u.alive && !seen.has(u)) { seen.add(u); dd++; }
      if (W._nwK != null) { const dk = kn - W._nwK; if (dk > dd) W.k0 += dk - dd; }
      W._nwK = kn;
    }
    // 12/27 15:05 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 1237 信長で出陣：逆寄せ八波のうち五波が『了着』で討0〜1＝本人は城の中 (-10,-21)、
    //   波は塀の外十四〜二十四m に着き、梯子を掛けて登るのに二十〜三十秒かかる間に「着いて四十五秒」が尽き、塀を越えた兵（中3〜7）が本人と斬り合う前に次の波へ替わった）：
    //   本人が城の中で、波の兵が一人も塀の内へ入らず本人の六m 内にも居ない間は、着いた時刻（W.arr）を待たせる（一波に多くて三十秒。出て百十秒の打ち切りは共通のまま）。
    //   数・強さ・刃・出所・兵の出し入れは同じ・?k1227ad=0 で前・紙 docs/specs/nagashinojo_ad_1227.md
    if (!K1227AD_OFF && !SH.flip && W.arr != null && W.g?.units && (W._nagaAd || 0) < 30) {
      const P = rt.player?.u?.pos;
      if (P && insideCastle(P.x, P.z, -0.3)) {
        let inn = false;
        for (const v of W.g.units) { if (!v.alive || v.fleeing) continue; if (insideCastle(v.pos.x, v.pos.z, -0.3) || Math.hypot(v.pos.x - P.x, v.pos.z - P.z) < 6) { inn = true; break; } }
        if (!inn) { const d = dt || 0; W.arr += d; W._nagaAd = (W._nagaAd || 0) + d; }
      }
    }
    // 12/26 15:45 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 1525 籠城：逆寄せ 411→421秒に近3 狙4 で本人の命 99%→22%、554→569秒 89%→26%・
    //   後は命二割六分の下限に張り付き構えに回り、締めの段 430秒で討4）：籠城の時だけ波の兵が本人へ当てる刃を六割に（共通の g.dmgMultPlayer・城兵への刃・数・出所は同じ・?k1226dp=0 で前）
    if (!SH.flip && !rt.G?.lord && !K1226DP_OFF && W.g && W.g.dmgMultPlayer == null) W.g.dmgMultPlayer = 0.6 * (W.g.dmgMult ?? 1);
    // 12/26 02:00 UTC 照らしの印：十五秒ごとに 本人の所・波の兵のうち城の中の数・本人の六m 内の数・塀を挟む数（記録だけ）
    if ((W._nagaDg = (W._nagaDg || 0) - (dt || 0)) <= 0 && W.g?.count && rt.player?.u) {
      W._nagaDg = 15; const P = rt.player.u.pos, A = rt.army; let ic = 0, nr = 0, wb = 0;
      let mu = null, md = 1e9, fl = 0, tp = 0, to = 0; const PU = rt.player.u;
      //   12/26 12:50 UTC：本人を狙う波の兵の数（狙）・本人の外を狙う数（他）・本人の命の割合（命）も（記録だけ・act bot 1235 で近8なのに本人の討0 の当て）
      for (const v of W.g.units) { if (!v.alive || v.gone) continue; if (v.fleeing) fl++; if (v.target === PU) tp++; else if (v.target) to++; const dd = Math.hypot(v.pos.x - P.x, v.pos.z - P.z); if (dd < md) { md = dd; mu = v; } if (insideCastle(v.pos.x, v.pos.z, -0.4)) ic++; if (dd < 6) { nr++; if (A?.wallBetween?.(v.pos, v.team, P)) wb++; } }
      //   12/26 06:50 UTC：一番近い波の兵の所・組の号令・逃げる数も（記録だけ）
      (rt._k780j?.log || []).push?.(`${rt.t | 0}:人(${P.x | 0},${P.z | 0},${P.y.toFixed(1)})中${ic}近${nr}塀${wb}${mu ? `最(${mu.pos.x | 0},${mu.pos.z | 0})${W.g.order || '-'}逃${fl}` : ''}狙${tp}他${to}命${PU.maxHp ? Math.round(PU.hp / PU.maxHp * 100) : '-'}`);
    }
    // 12/24 12:50 UTC クラウド 長篠城の持ち主（act bot --mobile 1259 信長で出陣：一・二・五〜八波の十四人が本人の二十五m 先で十五〜二十五秒のうちに旗本に討ち尽くされ各波の本人の討0／
    //   三波は出所 95m から寄らず百十秒 118〜125m に居た）：天王寺・越前と同じく波の兵は味方からの傷を一割二分に（本人の刃は同じ）、
    //   本人から五十五m より遠い間は八秒ごとに本人の今の所へ行軍し直す。数・強さ・出所は同じ・信長で出陣だけ・?k1224fm=0 で前
    // 12/25 03:55 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 0256 籠城 825秒：逆寄せ七波の二十二人が塀の外二十〜八十m に留まり、各波の数が二十二のまま減らず本人の討0〜4）：
    //   籠城の波も号令 attack のまま塀の内の本人へ押し当たっていた → 信長で出陣と同じく、本人が城の中の間は城攻め（assault）にし、大手門・破れ目から入って本人の所へ。
    //   数・強さ・出所は同じ・?k1225ka=0 で前
    const kaOn = rt.G?.lord ? !K1224WA_OFF : !K1225KA_OFF;
    if (!SH.flip && kaOn && W.g?.count && !W.g._k712Walk) {
      const P = rt.player?.u?.pos, inC = !!P && insideCastle(P.x, P.z, -0.4);
      if (inC && W.g.order === 'attack') { W.g.order = 'assault'; W.g.assault = W._nagaAs || (W._nagaAs = waveAssaultFn(rt)); W._nagaAsOn = true; }
      else if (!inC && W._nagaAsOn && W.g.order === 'assault' && (K1224WX_OFF || !W.g.units.some((v) => v.alive && !v.gone && insideCastle(v.pos.x, v.pos.z, -0.4)))) { W.g.order = 'attack'; W.g.assault = null; W._nagaAsOn = false; }
      // 12/24 22:05 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 2147 信長で出陣 713秒 end★「すぐそばの敵が6秒以上なにもしない」＝取って返す新手 号令 assault・行2m・塀0）：
      //   城攻めの下知の波の兵は、考えのたびに本人の所への寄せ（行き先＝本人のまわり二m）に戻され、共通の engageNear が付けた狙い（本人）を外していた →
      //   本人の三・五m 内で塀を挟まず狙いも振りも無い波の兵は、半秒ごとに本人を狙いに入れ、二秒は狙いを保つ（keepTgtUntil）。数・強さは同じ・?k1224nb=0 で前
      const A = rt.army;
      //   前の波の残り（名は同じ『取って返す新手』・W.g から外れた組）も同じに見る（2158 の 578秒の★は前の波の兵だった）
      if (P && A && !K1224NB_OFF && (W._nagaNbT = (W._nagaNbT || 0) - (dt || 0)) <= 0) {
        W._nagaNbT = 0.5; const PU = rt.player.u;
        if (PU.alive && !PU.noTarget) for (const g of A.groups) if (g && !g.routed && (g.order === 'assault' || !K1227NB_OFF && g.order === 'attack') && g.team !== PU.team && (g === W.g || g.name === '取って返す新手') && g.units) for (const v of g.units) {
          if (!v.alive || v.gone || v.fleeing || v.target || v.atk || v.woundOut || v.downed || v.climb || v.perch || (v.type === 'gun' || v.type === 'bow') && !v.sidearm) continue;
          if (Math.abs(v.pos.x - P.x) > 3.5 || Math.abs(v.pos.z - P.z) > 3.5 || Math.abs(v.pos.y - P.y) > 1.8) continue;
          if (A.wallBetween?.(v.pos, v.team, P)) continue;
          v.target = PU; v.moveTo = null; v.watch = null; v.keepTgtUntil = A.time + 2; v.aiT = Math.max(v.aiT || 0, 1);
        }
      }
    }
    // 12/26 13:40 UTC クラウド 長篠城の一時間の持ち主（12:55 の［未］：act bot --mobile 1235・1255 の逆寄せで本人の六m 内に波の兵が四〜八人いても十五秒の討0。
    //   照らしの印で 狙（本人を狙う兵）より 他（城兵・旗本を狙う兵）が多かった＝399秒 狙3他6・414秒 狙3他9・504秒 狙0他4）：
    //   本人の八m 内で塀を挟まず、振りの最中でない波の兵は、本人を狙う兵が四人に満たない間だけ一秒ごとに本人へ狙いを移す（二秒保つ）。
    //   数・強さ・出所・出し入れは同じ・信長で出陣と籠城・?k1226tp=0 で前
    if (!SH.flip && !K1226TP_OFF && W.g?.count && rt.army && (W._nagaTpT = (W._nagaTpT || 0) - (dt || 0)) <= 0) {
      W._nagaTpT = 1; const PU = rt.player?.u, A = rt.army;
      if (PU?.alive && !PU.noTarget) {
        const P = PU.pos; let m = 0; const cand = [], onP = [];
        // 12/26 14:40 UTC：本人の命が三割を切った間は、本人を狙う波の兵を三人までに絞る（遠い者から狙いを外して構えて待たせる・数は同じ・14:30 の bot 1354 で狙10〜14 に命が張り付いた）
        const low = PU.maxHp && PU.hp < PU.maxHp * 0.3, cap = low ? 3 : 4;
        for (const v of W.g.units) {
          if (!v.alive || v.gone || v.fleeing) continue;
          if (v.target === PU) { m++; if (low) onP.push(v); continue; }
          if (v.atk || v.woundOut || v.downed || v.climb || v.perch || (v.type === 'gun' || v.type === 'bow') && !v.sidearm) continue;
          const dx = v.pos.x - P.x, dz = v.pos.z - P.z, d2 = dx * dx + dz * dz;
          if (d2 > 64 || Math.abs(v.pos.y - P.y) > 1.8) continue;
          cand.push([d2, v]);
          //   12/27 01:56：行き先はあるのに押されて三秒（見回り三回）0.4m も動けない兵に印（0148 534秒★ 矢0・脇差の弓が本人の3.1m で行15m・押1 のまま六秒・?k1227st=0 で前）
          if (!K1227ST_OFF) { let q = NAGA_ST.get(v); if (!q) NAGA_ST.set(v, q = { x: v.pos.x, z: v.pos.z, n: 0 }); else if (v.moveTo && !v.target && (v.pos.x - q.x) ** 2 + (v.pos.z - q.z) ** 2 < 0.16) q.n++; else { q.n = 0; q.x = v.pos.x; q.z = v.pos.z; } }
        }
        if (low && m > cap) {
          const sq = (v) => (v.pos.x - P.x) ** 2 + (v.pos.z - P.z) ** 2;
          onP.sort((a, b) => sq(a) - sq(b));
          //   12/26 16:55：外す兵は待たせず（立ち尽くしの★を生む）、その兵の六m 内の城兵（本人の外）へ狙いを回す。城兵が居なければ本人を狙ったまま（?k1226ot=0 で前）
          let fr = null;
          if (!K1226OT_OFF) { fr = []; for (const g of A.groups) if (g && !g.routed && g.team === PU.team && g.units) for (const u of g.units) if (u !== PU && u.alive && !u.gone && !u.downed && Math.abs(u.pos.x - P.x) < 12 && Math.abs(u.pos.z - P.z) < 12) fr.push(u); }
          for (let i = cap; i < onP.length; i++) {
            const v = onP[i]; if (v.atk) continue;
            if (fr) {
              let bu = null, bd = 36;
              for (const u of fr) { const d2 = (u.pos.x - v.pos.x) ** 2 + (u.pos.z - v.pos.z) ** 2; if (d2 < bd && !A.wallBetween?.(v.pos, v.team, u.pos)) { bd = d2; bu = u; } }
              if (!bu) continue;
              v.target = bu; v.watch = null; v.keepTgtUntil = A.time + 2; v.aiT = Math.max(v.aiT || 0, 1); m--; continue;
            }
            v.target = null; v.keepTgtUntil = 0; v.watch = PU; v.aiT = Math.max(v.aiT || 0, 1.5); m--;
          }
        }
        // 12/26 18:10：本人の八m 内で狙いも行き先も無い手の空いた波の兵（1751 619秒★ 侍大将 行無・見0）は、上限を越えても、そばの城兵か本人へ向ける（立たせない・?k1226cl=0 で前）
        if (!K1226CL_OFF && m >= cap && cand.length) {
          let fr2 = null;
          for (const [, v] of cand) {
            if (v.target || v.watch || v.moveTo && !(!K1227ST_OFF && NAGA_ST.get(v)?.n >= 3)) continue;
            if (!fr2) { fr2 = []; for (const g of A.groups) if (g && !g.routed && g.team === PU.team && g.units) for (const u of g.units) if (u !== PU && u.alive && !u.gone && !u.downed && Math.abs(u.pos.x - P.x) < 14 && Math.abs(u.pos.z - P.z) < 14) fr2.push(u); }
            let bu = null, bd = 100;
            for (const u of fr2) { const d2 = (u.pos.x - v.pos.x) ** 2 + (u.pos.z - v.pos.z) ** 2; if (d2 < bd && !A.wallBetween?.(v.pos, v.team, u.pos)) { bd = d2; bu = u; } }
            if (!bu && A.wallBetween?.(v.pos, v.team, P)) continue;
            v.target = bu || PU; v.watch = null; v.keepTgtUntil = A.time + 2; v.aiT = Math.max(v.aiT || 0, 1);
            const sq3 = NAGA_ST.get(v); if (sq3?.n >= 3) { v.moveTo = null; sq3.n = 0; }
          }
        }
        if (m < cap && cand.length) {
          cand.sort((a, b) => a[0] - b[0]);
          for (const [, v] of cand) {
            if (m >= cap) break;
            if (A.wallBetween?.(v.pos, v.team, P)) continue;
            v.target = PU; v.moveTo = null; v.watch = null; v.keepTgtUntil = A.time + 2; v.aiT = Math.max(v.aiT || 0, 1); m++;
          }
        }
      }
    }
    // 12/25 02:55 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 0250 籠城 813秒：逆寄せ七波の十九人が本人の十〜三十m で城兵に溶け、各波 十九→四人で本人の討0〜2・締め 討5）：
    //   信長で出陣と同じく、籠城でも波の兵は味方からの傷を一割二分に（本人の刃・数・強さ・出所は同じ・?k1225kw=0 で前）
    if (!rt.G?.lord && !SH.flip && !K1225KW_OFF && W.g?.count && W._nagaHard !== W.g) {
      W._nagaHard = W.g; for (const v of W.g.units) if (v.takeNonPlayer == null || v.takeNonPlayer === 0.35) v.takeNonPlayer = 0.12;
    }
    // 12/25 04:15 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 0352 籠城 794秒：城攻めにした後も、大手門が破られずに残る締めでは
    //   六・七・八波の十九人が門と塀の外五〜二十m に留まり、各波の数が十九のまま本人の討0）：本人が北の塀ぎわ（内十六m）にいて六m 内に破れ目が無ければ（0413 では破れ目へ回る兵が本人の四m 先で塀に押し当たった）、
    //   波が本人の三十五m 内に寄った時、本人の前の塀に梯子を二丁掛け（一の寄せの梯子の寄せと同じ作り）、塀の外の兵はその足もとへ寄って登る。数・強さ・出所は同じ・?k1225kl=0 で前
    if ((rt.G?.lord ? !K1225LN_OFF && !K1224WA_OFF : !K1225KA_OFF) && !SH.flip && !K1225KL_OFF && W.g?.count && W._nagaLad !== W.g && W.g.order === 'assault') {
      const F = rt.flags, P = rt.player?.u?.pos, c = W.g.center?.();
      if (P && c && insideCastle(P.x, P.z, -0.4) && P.z < N_Z + 16 && Math.hypot(c.x - P.x, c.z - P.z) < 35
        && !(F.north || []).some((s) => !s.alive && Math.abs((s.seg[0] + s.seg[2]) / 2 - P.x) < 6)) {
        W._nagaLad = W.g;
        let x = Math.max(-33, Math.min(27, P.x));
        if (Math.abs(x - GATE.x) < 7) x = GATE.x + (x < GATE.x ? -7 : 7);
        if (Math.abs(x + 22) < 5) x = -22 + (x < -22 ? -5 : 5);
        let x2 = x + (x > 20 ? -3.5 : 3.5);
        if (Math.abs(x2 - GATE.x) < 7 || Math.abs(x2 + 22) < 5) x2 = x - (x2 - x);
        const n0 = (F.ladders || []).length;
        this.ladderAssault(rt, W.g, x); this.ladderAssault(rt, W.g, x2);
        F._kaLad = { g: W.g, jobs: (F.ladders || []).slice(n0) };
        (rt._k780j?.log || []).push?.(`${rt.t | 0}:梯(${x | 0})`);
      }
    }
    if (!rt.G?.lord && !K1225RO_OFF && !SH.flip && W.g?.count && W._nagaMarch && (W._nagaRe = (W._nagaRe || 0) - (dt || 0)) <= 0) {
      W._nagaRe = 8; const P = rt.player?.u?.pos, c = W.g.center?.();
      const inC = !!P && insideCastle(P.x, P.z, 0);
      if (P && c && (!inC || !K1225RK_OFF) && Math.hypot(c.x - P.x, c.z - P.z) > 55 && !(nagaHon(P) && !K1225HK_OFF && Math.hypot(c.x - KARA_OUT.x, c.z - KARA_OUT.z) < 12)) k712March(rt, W.g, nagaMarchTo(P));
    }
    if (rt.G?.lord && !K1224FM_OFF && W.g?.count) {
      if (W._nagaHard !== W.g) { W._nagaHard = W.g; for (const v of W.g.units) if (v.takeNonPlayer == null || v.takeNonPlayer === 0.35) v.takeNonPlayer = 0.12; }
      if (W._nagaMarch && (W._nagaRe = (W._nagaRe || 0) - (dt || 0)) <= 0) {
        W._nagaRe = 8; const P = rt.player?.u?.pos, c = W.g.center?.();
        if (P && c && Math.hypot(c.x - P.x, c.z - P.z) > 55 && !(nagaHon(P) && !K1225HK_OFF && Math.hypot(c.x - KARA_OUT.x, c.z - KARA_OUT.z) < 12)) k712March(rt, W.g, nagaMarchTo(P));
      }
    }
    if (!nagaWavePop || W._nagaMarch || !W.g?.count) return;
    W._nagaMarch = true; W._nagaRe = 8; const P = rt.player?.u?.pos;
    if (P) k712March(rt, W.g, nagaMarchTo(P));
  },
  // 12/24 12:50 UTC クラウド 長篠城の持ち主（11:30 の残り：信長で出陣の逆寄せの波を、本人の手でなく手前の旗本が先に崩し、各波の本人の討0〜1）：
  //   天王寺・高遠と同じ共通の口で、波が本人の五十m 内に着いた後、本人が波の四分の一を討つまでは寄せる的を本人に
  //   （本人の五m 内に波の兵が五人より多い間・本人を狙う兵が四人に達した間は外す＝残りは手前の味方と斬り合う）。数・強さ・出所は同じ。信長で出陣だけ・?k1224fm=0 で前
  // 12/24 13:20 UTC 同じ持ち主（act bot --mobile 1305 信長で出陣：上の傷の和らげで波の十五人が本人の十五〜二十m に残るようになり、550秒に命二割の『退』で締め＝十二分に届かず）：
  //   天王寺と同じく十二分（720秒）までは組頭が退かせない＝逆寄せの間の命の下限を二割六分に。信長で出陣だけ・?k1224fm=0 で前
  k780HoldTick(rt) {
    // 12/25 04:25 UTC 同じ形を籠城にも（act bot --mobile 0409 籠城：梯子の波が本人に届くようになり、553秒に命二割の『退』で締め＝十二分に届かず）・?k1225kl=0 で前
    if ((rt.G?.lord ? K1224FM_OFF : (SH.flip || K1225KL_OFF)) || (rt.t || 0) >= 720) return;
    const mu = rt.player?.u; if (mu?.alive && mu.hp < mu.maxHp * 0.26) {
      mu.hp = mu.maxHp * 0.26;
      // 12/26 20:40 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 1946 籠城：命が十九回とも26％ちょうど・狙8〜18でも痛み無く「簡単すぎる」）：
      //   下限が傷を呑んだ時だけ本人が0.6秒よろめく（振りが取り消され足が鈍る・2.2秒に一度まで）。数・強さ・出所は同じ・?k1226sg=0 で前
      const pc = rt.player, t = rt.t || 0;
      if (!K1226SG_OFF && pc && !(t < (pc._nagaSgT || 0))) { pc._nagaSgT = t + 2.2; pc.staggerT = Math.max(pc.staggerT || 0, 0.6); }
    }
  },
  k780FocusMe(rt, W) {
    if ((rt.G?.lord ? K1224FM_OFF : (SH.flip || K1225KW_OFF)) || W.arr == null || (rt.stats?.kills || 0) - W.k0 >= Math.max(3, Math.ceil(W.n * 0.25))) return false;
    const me = rt.player.u, P = me.pos; let n = 0, m = 0;
    for (const v of W.g.units) {
      if (!v.alive || v.fleeing) continue;
      if (Math.abs(v.pos.x - P.x) < 5 && Math.abs(v.pos.z - P.z) < 5 && ++n > 5) return false;
      if (v.target === me && ++m >= 4) return false;
    }
    return true;
  },
  // 12/26 21:40 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 2045 信長で出陣 357秒 end★★「前へ進もうとしても進めない」＝本人 (-8,-24) は城の中、
  //   逆寄せのピン（jikanPin＝波の侍大将）は塀の外 (-11,-46)。本人はピンへ真っ直ぐ歩いて外の塀に当たり、梯子が掛かるまで止まった）：
  //   本人が城の中で、新手との間に塀がある間は、ピンを塀の内の一番近い所（新手が越えて来る所）へ。本丸と二の丸が違えば先に本丸の門へ。塀が破れていれば今の通り（?k1226jv=0 で前）
  jikanPinVia(rt, jp) {
    if (K1226JV_OFF || SH.flip) return null;
    const P = rt.player?.u?.pos; if (!P || !insideCastle(P.x, P.z, -0.3)) return null;
    const out = !insideCastle(jp.x, jp.z, -0.3);
    if (out) { try { if (!rt.army?.wallBetween?.(P, -1, jp)) return null; } catch (e) { return null; } }
    let tx = out ? Math.max(W_X + 2.5, Math.min(E_X - 2.5, jp.x)) : jp.x, tz = out ? Math.max(N_Z + 2.5, Math.min(S_Z - 2.5, jp.z)) : jp.z;
    const meHon = P.z > IN_Z, tHon = tz > IN_Z;
    if (meHon !== tHon && Math.abs(P.x - GATE2.x) > 2.5) { tx = GATE2.x; tz = meHon ? IN_Z + 1.5 : IN_Z - 1.5; }
    else if (!out) return null;
    JV.x = tx; JV.z = tz;
    return JV;
  },
  autoLeadTarget(rt) {
    if (rt.phase === 'sune' || rt.phase === 'brief' || rt.phase === 'end') return null;
    let q = null; try { q = missionTarget(rt); } catch (e) { return null; }
    if (rt.phase === 'news' && !q) q = { x: 16, z: 77 };
    if (!q || !Number.isFinite(q.x) || !Number.isFinite(q.z) || insideCastle(q.x, q.z)) return null;
    return { x: Math.max(W_X + 3, Math.min(E_X - 3, q.x)), z: Math.max(N_Z + 3, Math.min(S_Z - 3, q.z)), r: 3 };
  },
  // 11/19 02:50 UTC 持ち主（物差し⑥ 40秒の写真：北の塀の内に立つと、塀（二・三m）が坂の寄せ手を隠し、見えるのは井楼と幟だけ）：
  //   塀ぎわ（内六m）に立つ間は、肩越しの目を一・八m 上げて塀の上から坂を見下ろす（石打棚に上がった城兵の目の高さ）。離れれば戻す
  get camLift() { return wallLift; },
  quietArmyCalls: true,   // K358（検品 11/17）：守る戦・忍ぶ戦で備ひとつの崩れに「味方が追撃に移った」の字が浮いた
  frameCamera: nagaOpening,
  depth: (rt) => (SH.flip ? NAGA_DEPTH_FLIP : nagaDepth),   // K661：d10（武田の側）は陣立ての側も入れ替える   // 城を囲む武田の備（docs/fujin/nagashinojo.md）
  // 11/18 クラウド長篠城の持ち主（K285「本物の兵しか映したらいけない」・描かずに数えた見せかけの兵 0秒 11520人・90秒 6256人）：絵だけの兵を作らない。
  //   遠景の寄せ手の大軍（addDistantArmy・farHost）・寄せの控え（backOf）は空の入れ物になり、近い所から本物の備に替わる（depth_real.js）
  noWake: true,   // 籠城なので、遠くの寄せ手の軽い兵は本物に替えない（KIT の wake）
  tutorialHold: 30,   // 初めての手ほどきの間は、一の寄せを30秒まで遅らせてよい（battle.js）
  world: {
    // 12/05 21:05 UTC クラウド 長篠城の持ち主（物差し⑥ 籠城 100秒の写真：燃える兵糧蔵の炎が平たい橙の縦板に見えた）：本能寺・高遠と同じ丸い舌の炎に
    roundedFire: true,
    // 12/05 17:50 UTC クラウド 長篠城の持ち主（物差し⑥・強右衛門の段 240秒の崖道の写真）：急な崖の岩（siegeLayers）は芯を坂の中ほどに置き、
    //   下手の半分が宙に突き出して陰の黒い三角の鰭が崖一面に並んで見えた。共通の岩の据え（rock_shape.js groundRocks・稲葉山と同じ三つ）で、
    //   厚みを坂の外へ向け、腹と下の縁を土に埋めて崖の露岩にする（岩の数・当たり・兵は同じ）
    groundedSlopeRocks: true, slopeRockFaces: true, rockSlopeContact: true,
    noFake: true,   // K285：上の印の訳
    // 12/05 19:45 UTC クラウド 長篠城の持ち主（物差し⑥・18:15 の行：信長で出陣 330秒 大手の内の奥の兵が白く抜けて幽霊に見えた）：
    //   塀ぎわの鉄砲の硝煙の名残（world_haze.js gunSmoke・一つ十三〜二十一m・三十秒余り）が狭い曲輪の中に溜まり、奥の兵へ白く掛かった。
    //   設楽原・野田福島と同じく名残だけを小さく短く（筒先の白煙・撃つ数・兵は同じ）
    gunHazeScale: 0.6,
    clearAir: true,   // 11/21 クラウド17（司令塔：携帯の写真で北の坂の寄せ手が霧の白に消えた）：霧の端を空気の見通しへ（設楽原・姉川と同じ）。兵を描く遠さ・数・敵の見通しは同じ
    runnerWay: nagaRunnerWay,
    moveWay: nagaMoveWay,
    // 退く武田兵は、北の原の大軍の列の手前で消す
    fleeOut: (x, z, team) => team === SH.tak && z < -104,   // K661：武田の側（d10 では team 0）
    seed: 75,
    // 城内の井楼だけ、写真の垂直な通し柱と交互に積んだ横木を使う。
    lookoutLogFrame: true,
    muddy: 0.2,
    time: 'day',
    // 11/21 クラウドす（kaito_now ③・iMac 03:55 の手放し）：携帯では霧の端が六十m 余りで、北の原の寄せ手の列（塀から五十〜六十m）が霧に溶けて大軍に見えなかった。
    //   天王寺岡山・関ヶ原と同じ晴れた五月の空気に（world_update.js clearAir・霧の数字だけ。兵を描く遠さ・数・敵の見通しは同じ）
    clearAir: true,
    paths: [],
    ...NB_WORLD,   // 12/09 クラウドし K834：広げる時の地面の広さ・動ける端・格子の数（nagashinojo/wide.js）
    // 12/09 クラウドし K834：地形・色・木の式は広げる前の物差しのまま書き、箱の外は写し（NB）で前の座標に戻して引く
    height: NB.k > 1 ? (x, z) => heightFn(NB.ux(x), NB.uz(z)) : heightFn,
    tint(x, z, h, c) {
      x = NB.ux(x); z = NB.uz(z);
      const n = Math.sin(x * 0.37) * Math.cos(z * 0.29) * 0.04;
      // 崖：急な所は岩肌
      const sl = Math.abs(heightFn(x + 1.5, z) - heightFn(x - 1.5, z)) + Math.abs(heightFn(x, z + 1.5) - heightFn(x, z - 1.5));
      if (sl > 2.2) { const k = Math.min(1, (sl - 2.2) / 2.5); c.lerp(new THREE.Color(0.35 + n, 0.32 + n, 0.28 + n), k); }
      // 城の中は踏み固められた土
      if (insideCastle(x, z, 1)) c.setRGB(0.40 + n, 0.35 + n, 0.26 + n);
      // 大手道と、崖の細道
      const pd = Math.min(distToPolyline(x, z, OTE) - 1.2, distToPolyline(x, z, SUNE_PATH) - 0.2);
      if (pd < 1.6) c.setRGB(0.39 + n, 0.33 + n, 0.23);
      // 12/27 ?k1227kp：搦手の口から南へ出る踏み道
      if (nagaKaraLane(x, z, 1)) c.setRGB(0.39 + n, 0.33 + n, 0.23);
      // 川原：石まじりの砂
      const rd = Math.min(distToPolyline(x, z, KANSA), distToPolyline(x, z, URE), distToPolyline(x, z, TOYO));
      if (rd < 12 && rd > 7) c.lerp(new THREE.Color(0.46, 0.44, 0.39), 0.7);
    },
    clear: (x, z) => (x = NB.ux(x), z = NB.uz(z), 0) || insideCastle(x, z, 6) || nagaKaraLane(x, z, 0) || (Math.abs(x + 4) < 40 && z < -24 && z > -105) || Math.hypot(x + 114, z - 100) < 40,   // 最後は西の村
    streams: [{ pts: nbRiver(KANSA), w: 7, depth: 3.4 }, { pts: nbRiver(URE), w: 7, depth: 3.4 }, { pts: nbRiver(TOYO), w: 8, depth: 3.6 }],
    trees: Math.round(440 * NB_AREA),   // 12/09 K834：広げた面積の分だけ（森の濃さは同じ）
    tufts: Math.round(3600 * NB_AREA),
    treeDensity: (x, z) => (x = NB.ux(x), z = NB.uz(z), Math.abs(x) < 70 && z > -110 && z < 55 ? 0.25 : 1),
    groves: [{ x: 35, z: 118, r: 22, n: 40 }, { x: -120, z: -40, r: 18, n: 30 }, { x: 70, z: -60, r: 12, n: 16 }, { x: -85, z: 120, r: 16, n: 24 }].map((g) => ({ ...g, ...NB.fw(g.x, g.z) })),
  },

  setup(rt) {
    const W = rt.world;
    const F = rt.flags;
    try { nagaFloorRelief(W); } catch (e) { console.warn(e); }
    const high = true;
    shSide(!!this.sideFlip);   // K661：武田編 d10（sideFlip）は側を入れ替える（setup の頭で決める）
    F.enemies = [];
    // 12/24 クラウド 長篠城の一時間の持ち主（12/23 15:20 の［未］「兵が一息で飛んだ」・出所は 20:15 に army_groups.js の tidyFar と掴んだ）：
    //   共通の直しの枝 claude/naga-tidyfar-1223 は八戦の重さの帳が一時間の箱で通し切れず main に入らない → この戦の兵の入れ物だけ tidyFar を差し替える
    //   （据える先＝持ち場もカメラから百八十m 外の時だけ据える・slotPos の返った点を使う。他の戦は今のまま。?k1224tf=0 で前）
    if (rt.army && !/[?&]k1224tf=0(&|$)/.test(globalThis.location?.search || '')) {
      rt.army.tidyFar = function (g) {
        const Wd = this.world;
        if (!Wd || !Wd.heightAt) return;
        const q = g._slotProbe || (g._slotProbe = { x: 0, z: 0 }), cam = this.impCam;
        for (const u of g.units) {
          if (!u.alive || u.isPlayer || u.fleeing || u.target || u.atk || u.name || u._crouch || u.woundOut || u.downed || u.climb || u.perch || u.wkClash || !(u.camD > 180)) continue;
          const r = g.slotPos(u.slot, g.initial, q);
          if (!r) continue;
          if (r !== q) { q.x = r.x; q.z = r.z; }
          if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < 2.5) continue;
          if (cam && Math.hypot(q.x - cam.x, q.z - cam.z) <= 180) continue;   // 描く遠さの内へ突然湧かせない（近い持ち場へは歩かせる）
          const y = Wd.heightAt(q.x, q.z);
          if (Wd.walkable && !Wd.walkable(q.x, q.z, y)) continue;
          u.pos.x = q.x; u.pos.z = q.z; u.pos.y = y; u.moveTo = null; u.heading = g._face ?? g.facing; u.warpedOnce = true;
          if (u.mesh) u.mesh.position.copy(u.pos);
        }
      };
    }
    // 11/29 クラウド 長篠城の持ち主（K564・K582）：spawn_scan（携帯の見なし）で総がかりの小山田昌行の一人目の作りが 48ms（291秒 102ms）。
    //   読み込みの間に同じ見た目を一度作って消す（鳶ヶ巣・長久手と同じ prewarmLooks）。側は SH.tak（d10 では入れ替わる）
    // 12/12 クラウド 長篠城の持ち主（重さ・全アカウント最優先）：_f19_hikkakari（描かず・iPhone の見なし）で一番長いコマが二日後の段の入り 160.8秒 78ms
    //   （捕らわれの強右衛門 一人の作りに 40ms）→同じ姿（名・笠無し・旗無しの足軽）も読み込みの間に一度作って消す
    prewarmLooks(rt, [{ team: SH.tak, o: { faction: 'takeda' }, list: [{ type: 'busho', n: 1, o: { name: '小山田昌行' } }, { type: 'samurai', n: 1 }] },
      { team: SH.oda, o: { faction: 'tokugawa', width: 1 }, list: [{ type: 'ashigaru', n: 1, o: { name: '鳥居強右衛門', flag: null, hat: 'none' } }] },
      // 同じく総がかりの 216秒「赤備えの寄せ」の侍と騎馬の一人目の作り 38ms（74ms のコマ）も先に
      { team: SH.tak, o: { faction: 'akazonae' }, list: [{ type: 'samurai', n: 1 }, { type: 'cavalry', n: 1 }] },
      // 12/12 07:40 UTC 同じ持ち主：籠城 spike_probe で総がかり六十秒後の「新手」（武田の馬上の侍と騎馬）の一人目の作り A.spawn 36ms（261.9秒 71ms のコマ）→先に（?k1212nw=0 で前）
      ...(/[?&]k1212nw=0/.test(globalThis.location?.search || '') ? [] : [{ team: SH.tak, o: { faction: 'takeda' }, list: [{ type: 'samurai', n: 1, o: { horse: true } }, { type: 'cavalry', n: 1 }] }])]);
    // 12/12 23:40 UTC クラウド 長篠城の持ち主（重さ・全アカウント最優先）：上の作って消すだけでは、携帯の形の置き場（32MB）から追い出され、
    //   総がかりの小山田昌行の一人の作りが戦の中で 19〜35ms のまま（22:50 の残り）。この将だけは共通の作り置き
    //   （army_reserve.js・真田丸の大助と同じ道）に一組残し、出る時にそれを渡す（姿・数・強さは同じ。持つのは一人分だけ）。?k1212nres=0 で前
    if (!/[?&]k1212nres=0/.test(globalThis.location?.search || '') && typeof window !== 'undefined') {
      const ap = window.__apx || (window.__apx = {}), o0 = ap.f41pwres; ap.f41pwres = 1;
      try {
        // 12/19 クラウド 長篠城の持ち主：信長で出陣の「寄せの侍大将」（武将表に無い名）も作り置く。顔と衣は 12/14 から名で決まり（units.js lid）、
        //   残る近くの顔の番号は作り置きの鍵から外した（army_reserve.js keyRep）ので当たる。信長で出陣の時だけ（籠城では出ない）。?k1219boss=0 で前
        const bossRes = rt.G?.lord && !SH.flip && !/[?&]k1219boss=0/.test(globalThis.location?.search || '');
        prewarmLooks(rt, [{ team: SH.tak, o: { faction: 'takeda' }, list: [{ type: 'busho', n: 1, o: { name: '小山田昌行' } }, ...(bossRes ? [{ type: 'busho', n: 1, o: { name: '寄せの侍大将' } }] : [])] }]);
      } catch (e) { /* 出る時に作る */ } finally { if (o0 === undefined) delete ap.f41pwres; else ap.f41pwres = o0; }
    }
    F.mor = 60;   // 城兵の士気
    resetLadders();
    flReset();
    F.ladders = [];
    if (K.hpBars !== false) F.hpBars = hpBarSystem(rt);
    // K651：塀・門・館・蔵・櫓（武田の d10 と同じ所から建てる）
    const { north: _n, gate: _g, hall: _h, towers } = NAGA_FIELD.look(rt, SH.oda);
    F.north = _n; F.gate = _g; F.hall = _h;
    F.yagura = towers;
    [towers[0], towers[1]].forEach((t) => {
      const grp = allyGroup(rt, { faction: 'tokugawa', name: '櫓の鉄砲', anchor: { x: t.x, z: t.z }, facing: Math.PI, width: 1, aggro: 9, noRout: true },
        [{ type: 'gun', n: 1, o: { flag: 'okudaira', x: t.x, z: t.z, range: 140 } }]);
      grp.units[0].pos.y = t.topY;
    });

    // ----- 味方：奥平信昌と城兵 -----
    // 本丸の門を守る護衛。遠い寄せ手への攻撃に切り替えず、近づいた敵だけを迎え撃って持ち場へ戻る。
    const oku = allyGroup(rt, { faction: 'tokugawa', name: '奥平信昌', anchor: { x: GATE2.x, z: 2 }, facing: Math.PI, noRout: true, aggro: 4, width: 5, guard: true, guardSight: 14, guardLeash: 4, seekRange: 14 },
      [{ type: 'busho', n: 1, o: { name: '奥平信昌', invuln: true, flag: 'okudaira' } }, { type: 'samurai', n: 4, o: { flag: 'okudaira', invuln: true } }]);
    F.oku = oku.units[0];
    const flagOf = (i) => (i % 3 === 2 ? 'tokugawa' : 'okudaira');
    F.allies = [];
    // 槍の組は塀にぴったり付いて立つ（塀から 1.5m より離れると、塀越しに槍が届かない：units.js の wallBetween）
    // 大手の脇と、北の塀の東西の端を受け持つ。鉄砲の組とは持ち場を分ける（同じ所に並ぶと押し合って、どちらも塀から離れる）
    // 塀際で迎え撃つ守備隊。寄せ手を追う攻撃や、鉄砲隊の前へ出る判断で塀に詰まらせない。
    [[GATE.x, 14, 10], [-31, 12, 7], [25, 12, 7]].forEach(([x, n, w], i) => {
      F.allies.push(allyGroup(rt, { faction: 'tokugawa', name: '槍の組', anchor: { x, z: N_Z + 1.2 }, facing: Math.PI, width: w, spacing: 1.45, aggro: 7, noRout: true, guard: true, wallGuard: true, guardSight: 14, guardLeash: 1, seekRange: 14 },
        [{ type: 'samurai', n: 1, o: { flag: flagOf(i) } }, { type: 'ashigaru', n, o: { flag: flagOf(i) } }]));
    });
    // 鉄砲の組は北の塀の狭間の真後ろに一人ずつ（狭間は 1.8m ごと。槍の組の間に、塀に付いて立つ）
    // 隊の自動判断で狭間から離れ、本丸の塀に阻まれないよう持ち場を保つ。兵ごとの射撃と装填は続ける。
    // 狭間は一人一穴。既定の二段交代で、後列の持ち場と狭間への移動を競合させない。
    for (const [x, i] of [[-18, 0], [12, 1]]) {
      F.allies.push(allyGroup(rt, { faction: 'tokugawa', name: '鉄砲の組', anchor: { x, z: N_Z + 0.7 }, facing: Math.PI, width: 9, spacing: 1.8, ranks: 1, aggro: 6, noRout: true, noAI: true },
        [{ type: 'gun', n: 9, o: { flag: flagOf(i) } }]));
    }
    // 本丸を守る控えは遠い寄せ手を追わず、近づいた敵を迎え撃って館の前へ戻る。
    F.guard = allyGroup(rt, { faction: 'tokugawa', name: '本丸の守り', anchor: { x: HALL.x, z: HALL.z - 7 }, facing: Math.PI, width: 6, aggro: 9, noRout: true, guard: true, guardSight: 14, guardLeash: 4, seekRange: 14 },
      [{ type: 'samurai', n: 1, o: { flag: 'okudaira' } }, { type: 'ashigaru', n: 8, o: { flag: 'okudaira' } }]);
    F.allies.push(F.guard);
    // 12/12 クラウド 長篠城の持ち主（天王寺の関所 点57：本人の百m 内の味方 65・天王寺 245）：城兵は史実で五百ほど。北の塀の内（二の丸）の
    //   東西に後詰の槍の組を一つずつ置き、梯子を越えて降りた寄せ手を塀ぎわで迎える（guard・持ち場へ戻る）。?k1212gj=0 で前
    if (!/[?&]k1212gj=0/.test(globalThis.location?.search || '')) {
      [[-22, 0], [16, 1]].forEach(([x, i]) => F.allies.push(allyGroup(rt, { faction: 'tokugawa', name: '二の丸の後詰', anchor: { x, z: N_Z + 6 }, facing: Math.PI, width: 8, spacing: 1.4, aggro: 8, noRout: true, guard: true, guardSight: 12, guardLeash: 4, seekRange: 12 },
        [{ type: 'samurai', n: 1, o: { flag: flagOf(i) } }, { type: 'ashigaru', n: 15, o: { flag: flagOf(i) } }])));
    }

    // ----- 武田の大軍（遠景） -----
    // この戦の高画質の槍隊だけ、写真の斜めにそろう長槍と旗指物の列を使う。
    // 風林火山の大旗は本陣に残し、足軽の指物は武田の花菱にそろえる。
    // 兵数・隊の広さ・遠近の形は変えず、共通の軍勢への指定は増やさない。
    const DA = (x, z, w, d, count, facing, armor, flag, seed, kind) => high && kind === 'spear'
      ? W.addDistantArmy({ x, z, w, d, count, facing, armor, flagTex: flagTexture('takeda'), mon: 'takeda', seed, kind, fieldRanks: true })
      : farHost(rt, x, z, w, d, count, facing, armor, flag, seed, kind);
    const face = (x, z) => Math.atan2(MID.x - x, MID.z - z);
    const TD = ARMOR.takeda, AK = ARMOR.akazonae;
    // 北の原：城を囲む寄せ手の列（前に鉄砲と槍の備）
    // 霧（約九十メートル）の手前に置き、塀際から坂の下の寄せ手の列が見えるようにする
    // 後詰め扱い（host）の軽い兵は、カメラから七十メートルの内では本物の兵に替わる前提で間引かれる。
    // 籠城は本物に替えない（noWake）ので、この二つは host にせず、塀の内から見える距離でも描く
    F.siege = [W.addDistantArmy({ x: -40, z: -99, w: 70, d: 12, count: 380, facing: 0, armor: TD, flagTex: flagTexture('takeda'), mon: 'takeda', seed: 71, kind: 'mixed', host: false }),
      W.addDistantArmy({ x: 35, z: -97, w: 70, d: 12, count: 360, facing: 0, armor: TD, flagTex: flagTexture('takeda'), mon: 'takeda', seed: 72, kind: 'spear', fieldRanks: true, host: false })];
    NAGA_FIELD.scenery(rt);   // K651：竹束・井楼・寄せ陣の柵と楯・金掘りの穴・鳴子・村（武田の d10 と同じ所から建てる）
    // 検品 11/17（iMac n-kwatch）：開戦と寄せの合間に、塀の内から寄せ手が一人も見えない（北の坂は塀より二〜十m 下で、塀に隠れる）。
    //   城攻めの常の手の井楼（丸太を井桁に組んだ物見の櫓）を、竹束の後ろの台の上に大手道を避けて左右二つ組み、上に鉄砲の寄せ手を三人ずつ。
    //   塀より高い所に武田の兵と旗が立ち、城の内から寄せ手が見える（小谷の井楼の場面 docs/books/sengoku_manga.md を手本に推した）
    for (const [x, z] of [[-34, -44], [27, -44]]) {
      // 11/18 クラウド17（act bot「歯ごたえがない・無傷」：井楼の鉄砲の弾が百二十秒で九発とも撃ち手の手元の井楼の柱（置き物 s）に当たって止まり、本人へ届かなかった）：
      //   板を張らない丸太組みの井楼の当たりは弾を止めない（柱の間から撃つ）。歩く当たりはそのまま
      F._seiroXZ = (F._seiroXZ || []).concat([[x, z]]);
      const top = { x, z, y: W.heightAt(x, z) + 7.4 * .68 + .05 };
      const g = enemyGroup(rt, { faction: 'takeda', name: '井楼の鉄砲', anchor: top, facing: 0, width: 2, aggro: 0, noAI: true, noRout: true, holdFire: true },
        [-0.7, 0, 0.7].map((dx) => ({ type: 'gun', n: 1, o: { flag: 'takeda', x: x + dx, z: top.z } })));
      (F.seiro = F.seiro || []).push(g);
      // 井楼の上の者は塀の内の鉄砲に初めの三十秒で撃ち落とされ、寄せの間に一発も撃てなかった→的にしない（撃ち込む役。数は増やさない）
      for (const u of g.units) u.noTarget = true;
      g.units.forEach((u, k) => { const at = { x: x + (k - 1) * 0.7, z: top.z, y: top.y }; u.perch = at; u.pos.set(at.x, at.y, at.z); u.mesh.position.copy(u.pos); });
    }
    // 11/18 22:55 UTC 持ち主（K281 の物差し：描かずの通しで九十秒に本人から三十〜六十m の敵の本物の兵が十八人だけ。北の坂は塀に隠れ、
    //   寄せの合間は塀の外に武田が居ない城に見える）：城攻めの常の手の仕寄り＝竹束の二列の陰に、武田の鉄砲の寄せ手を大手道の左右に六人ずつ据え、
    //   籠城の間ずっと塀へ撃ちかける（動かない・攻めの波には入れない。塀の内の鉄砲の的にはなる）
    F.shiyori = [-20, 14].map((x) => enemyGroup(rt, { faction: 'takeda', name: '竹束の鉄砲', fixed: true, anchor: { x, z: -45 }, facing: 0, order: 'hold', aggro: 0, noRout: true, width: 5 },
      [{ type: 'samurai', n: 1 }, { type: 'gun', n: 5 }]));
    // 医王寺山の勝頼の本陣と、その前と脇の備（赤備えの騎馬は赤）
    // 見に行けば勝頼と旗本がいる（籠城で wake は止めてあるので、本物の兵で置く。後ろの控えは軽い兵）
    F.kCamp = camp(rt, { x: -30, z: -162 + KZ, facing: 0, team: SH.tak, faction: 'takeda', mon: 'takeda', armor: TD, general: { name: '武田勝頼' }, noUma: high, tate: !high, contour: high, depth: true, guard: 15, reserve: 260, runTo: { x: -30, z: -125 } });
    // 旗本は別隊で十五人いる。一人用の本陣へ供回りを重ねて足し、陣幕の奥で詰まらせない。
    if (F.kCamp.general) F.kCamp.general.group.noRetinue = true;
    [[-30, -136, 'takeda', 'spear'], [-62, -140, 'furin', 'cavalry'], [6, -146, 'akazonae', 'cavalry']].map(nbRow).forEach(([x, z, f, kind], i) => DA(x, z, 22, 14, kind === 'cavalry' ? 150 : 240, face(x, z), f === 'akazonae' ? AK : TD, f, 73 + i, kind));
    // 北東・東の台地、宇連川の向こう（鳶ヶ巣山）、寒狭川の向こう
    [[92, -100, 'takeda', 'spear'], [128, -20, 'furin', 'mixed'], [120, 40, 'takeda', 'spear'], [20, 112, 'takeda', 'gun'], [70, 118, 'furin', 'spear'], [-112, -30, 'takeda', 'mixed'], [-118, 30, 'akazonae', 'cavalry']].map(nbRow).forEach(([x, z, f, kind], i) =>
      DA(x, z, 24, kind === 'gun' ? 6 : 16, kind === 'cavalry' ? 140 : 220, face(x, z), f === 'akazonae' ? AK : TD, f, 80 + i, kind));
    for (const [x, z, k] of [[-44, -150, 'furin'], [-50, -132, 'furin'], [8, -134, 'akazonae'], [60, -104, 'takeda']].map(nbRow)) rt.scene.add(nobori(W, x, z, k, 6.5));
    if (high) {
      // 張り出し床の南東に見張りを一人。梯子口を空け、武田の旗指物で所属をそろえる。
      // 既存の兵の形と持ち場固定を使い、城へ寄せる乱戦の人数には手を加えない。
      const watch = { x: -52.16, z: -170.5 + KZ, y: W.heightAt(-53, -172 + KZ) + 8.8 * .68 + .05 };
      const lookout = enemyGroup(rt, { faction: 'takeda', name: '井楼の見張り', anchor: watch,
        facing: 0, width: 1, aggro: 0, noAI: true, noRout: true, holdFire: true },
      [{ type: 'ashigaru', n: 1, o: { flag: 'takeda', x: watch.x, z: watch.z } }]);
      for (const u of lookout.units) {
        u.perch = watch; u.pos.set(watch.x, watch.y, watch.z); u.mesh.position.copy(u.pos);
      }
    }
    // 寄せの波ごとに、北の原から後続の隊が坂の下まで押し出す（見た目だけ）
    F.far = [];
    for (const [x, f, kind] of [[-26, 'takeda', 'spear'], [18, 'furin', 'spear'], [-8, 'akazonae', 'cavalry'], [36, 'takeda', 'mixed']]) {
      const m = DA(x, NB.wz(-150), 18, 10, 110, 0, f === 'akazonae' ? AK : TD, f, 90 + F.far.length, kind);
      m.visible = false;
      F.far.push({ m, x, v: 0 });
    }

    // ----- 任務と下知 -----
    rt.world.setTime('day');
    rt.setPhase('brief');
    // 11/18 クラウド 長篠城の持ち主：本人の大きな鉄砲の組（八十余人）は既定の二段だと横四十三人・幅七十m になり、
    //   城の内（東西七十m）に収まらず西の塀の外まで並びが伸び、塀に当たった者が本人の足もとへ寄って重なる。
    //   段を増やして横幅を三十五m ほどに詰め、塀の内に収める（数は減らさない）
    const fitSquad = () => { for (const g of rt.army.groups) if (g.isPlayerSquad && g.count > 12) {
      if (g.isGun) { g.ranks = Math.max(g.ranks || 2, Math.ceil(g.count / 22)); g.rankSpacing = Math.max(g.rankSpacing || 1, 1.5); } else g.width = Math.min(g.width || 22, 22);
      // 11/18 14:55 UTC 持ち主（act bot 信長で出陣：城主の話の十六秒に鉄砲の組が本人に付いて並び、塀の外 (z-26) の持ち場へ大手から出て、
      //   一の寄せで塀の外 z-42 まで寄せ手と撃ち合った）：籠城の鉄砲は始めから北の塀の内に据える（wave1 と同じ持ち場・本人の号令で外れる）
      if (g.isGun && g.order === 'follow') { g.order = 'hold'; g.anchor = { x: -8, z: N_Z + 9 }; g.facing = Math.PI; g.formation = 'line'; g.width = Math.min(Math.max(g.width || 0, 22), 34); g._heldByCmd = rt.t; }
    } smallGun(rt); };
    if (!SH.flip) { fitSquad(); rt.after(0.2, fitSquad); }   // K661：城の内に並べるのは城兵の本人の組だけ
    const hiR = !rt.G.lord && (rt.G.rank || 0) >= 3;   // 足軽大将ほどの者は、大手の塀の一手を預かる
    rt.flags.holdText = hiR ? '大手の塀の一手を預かり、長篠城を守り抜け（本丸の館を守る）' : '長篠城を守り抜け（本丸の館を守る）';
    rt.obj('hold', rt.flags.holdText, 'main');
    rt.obj('stay', '城を出ず、塀の内で守れ', 'order');
    rt.obj('gate', '大手門を破らせるな', 'side');
    // 兵力の差を数で見せる（kaito 10/2：味方は少なく、敵は途切れず押し寄せる圧を感じたい。共通の関数は bhelp.js の strengthBanner）
    strengthBanner(rt, 500, 15000);
    rt.marker('oku', unitPos(F.oku), '奥平信昌', { h: 3.2 });
    rt.after(12, () => rt.unmark('oku'));
    rt.say('奥平信昌', `${nm(rt)}、見よ。北の原も、川向こうの山も、みな武田の旗じゃ`, 4.5);
    rt.say('奥平信昌', '寄せ手は一万五千、我らは五百。じゃが南と西は崖、攻め口は北の大手しかない', 5);
    rt.say('奥平信昌', '塀に取り付く者を、狭間から鉄砲で撃ち、槍で突き落とせ。門を破らせるな', 4.5);
    if (hiR) rt.say('奥平信昌', 'その方には大手の脇の塀を預ける。槍と鉄砲の組を指図し、門の脇を固めよ', 4.5);
    // 手ほどきの文は、城主の話が済んでから（字幕が溜まって飛ばされないように）
    rt.after(12, () => rt.bark('狭間や塀の上から、槍で突ける。塀の外へは出るな'));
    F.wave = 0;
    rt.after(16, () => this.wave1(rt));   // 寄せ手は坂の中ほどから（着くまでの空白を短く）
    // ?k0102lw：一の寄せの本人の前の梯子の寄せ二つを、城主の話の間に作って竹束の陰（塀の外二十m）で待たせる（13:55 の［未］：二十八秒に作ると
    //   guardSpawn が坂の下 z-105 へずらし、塀の外に着くのが百四秒＝一の寄せの本人の討 0〜3）。出る所は共通の見えない所のまま・数と姿は同じ
    //   信長で出陣・三十人を超す本人の鉄砲の組の時は外す（1455：待つ組が二十秒から百の鉄砲に撃たれ、一の寄せの本人の討 3→1。元の竹束の陰 N_Z-8 の手のまま）
    if (!SH.flip && !K0102LW_OFF) rt.after(1, () => { if (rt.phase !== 'brief' || rt.over || rt.G?.lord || rt.army.groups.some((g) => g.isPlayerSquad && g.isGun && g.count > 30)) return; F.preLad1 = []; this.playerLadder(rt, 0, 0, true, 1); this.playerLadder(rt, 0, -3, true, 1); });
    // 固定物は兵のように受けたり押し返したりしない。構造物の stagger は時間で減らない。
    // 門・塀への命中と破壊はそのまま通し、兵専用の座標を読む受け判定だけを止める。
    for (const s of rt.army.structs) s.stagger = Infinity;
  },

  // ① 大手門と北の塀への寄せ
  wave1(rt) {
    const F = rt.flags;
    if (F.wave) return;
    F.wave = 1;
    rt.setPhase('w1');
    // 11/18 cloud-04 の見回り（76秒・本人の組八十余人が号令 follow のまま北の塀の内 (-16,-21) で一点に重なり20秒動かない、が三回とも）：
    //   籠城の寄せが来たら、大きな組は本人に付いて回らず、北の塀の内に横へ広く並んで構える
    for (const g of rt.army.groups) if (!SH.flip && g.isPlayerSquad && g.order === 'follow' && g.count > 12) {
      g.order = 'hold'; g.anchor = { x: -8, z: N_Z + 9 }; g.facing = Math.PI; g.formation = 'line'; g.width = Math.min(Math.max(g.width || 0, 22), 34);
      // 11/18 持ち主：四段の段の間（既定 0.8 間）だと w1 に塀の内で前後の者が重なって立つ→段の間を一・五倍に
      if (g.isGun) { g.ranks = Math.max(g.ranks || 2, Math.ceil(g.count / 22)); g.rankSpacing = Math.max(g.rankSpacing || 1, 1.5); }
      // 11/18 08:45 UTC 持ち主（act bot 信長で出陣 286秒 final：本人の鉄砲の組70人が号令 attack のまま二の丸 (16,-10) で一点に重なる★★）：
      //   脇差を抜いた者が出ると共通の「一緒に突っ込む」（ally_charge.js）が鉄砲の組まで『かかれ』にし、七十人が城の内で敵を追って固まった。
      //   籠城の鉄砲の組は塀の内の並びで撃ち続ける（本人の「待て」と同じ印。本人が別の号令を出せば外れる）
      if (g.isGun) g._heldByCmd = rt.t;
    }
    smallGun(rt);
    // 11/29 06:40 UTC クラウド 長篠城の持ち主（K564・K582）：spawn_scan（携帯の見なし）で 17秒 166ms（この組 22人 51ms＋西の寄せ 19人＋共通の後詰 25人 を一コマ）。
    //   侍二人（組の頭・印・持ち場）だけその場で作り、足軽と弓は一コマ二人ずつ（queueSpawn・数は同じ。記憶の細い携帯の八割も同じ）
    const w1Gate = queuedFoot(rt, takedaGroup(rt, 'gate', { name: '大手への寄せ', anchor: { x: GATE.x, z: -74 } }, [{ type: 'samurai', n: 2 }]),
      [{ type: 'ashigaru', n: 22 }, { type: 'bow', n: 3 }]);
    F.w1 = [
      w1Gate,
      // 06:47 UTC：大手を直した後の spawn_scan で 17秒 124ms（この組 19人 29ms＋共通の後詰 12人 29ms）→この組も侍だけ先に
      queuedFoot(rt, takedaGroup(rt, 'w', { name: '北の塀への寄せ', faction: 'takeda', anchor: { x: -24, z: -78 } }, [{ type: 'samurai', n: 1 }]),
        [{ type: 'ashigaru', n: 20 }, { type: 'bow', n: 3 }]),
    ];
    this.farPush(rt, 2);
    // 寄せ手の後ろに、同じ旗の後続が続く
    backOf(rt, F.w1[0], { flag: 'takeda', armor: ARMOR.takeda, kind: 'spear', w: 16, depth: 10, count: 110, seed: 95, stop: inCastle(F.w1[0]) });
    backOf(rt, F.w1[1], { flag: 'takeda', armor: ARMOR.takeda, kind: 'spear', w: 14, depth: 8, count: 80, seed: 96, stop: inCastle(F.w1[1]) });
    rt.after(6, () => this.ladderAssault(rt, F.w1[1], -22));
    rt.after(24, () => { if (rt.phase === 'w1' && !F.won) rt.say('奥平信昌', '北東の角の外で、武田の金掘りが土を掘っておる。塀の下を崩す気じゃ。角の守りを緩めるな', 4); });
    // 11/18 持ち主（物差し③・act bot 毎回『斬り合う相手が少なくて退屈』7分で討ち取り2〜7）：塀の内で本人の前に寄せ手が来ない。
    //   四十秒で、本人の立つ北の塀の前（大手の口と西の梯子は外す）にもう一つ梯子を掛け、七人の一手が登って来る（兵の総数は寄せの波の内で軽い）
    rt.after(28, () => this.playerLadder(rt, 1));   // 12/05 持ち主：四十秒→二十八秒（運んで掛けるまで三十秒かかるので、寄せ手が塀に着く頃に本人の前へ降りる）
    // 11/18 22:30 UTC 持ち主（act bot 信長で出陣 2回：一の寄せの五十余秒で討ち取り0）：三十人を超す本人の鉄砲の組が寄せ手を坂で撃ち崩し、
    //   一の寄せは四十秒の梯子より先に済む→その時だけ十四秒にも本人の前へ梯子を掛ける（竹束と塀の間から十三人）
    if (rt.G?.lord || rt.army.groups.some((g) => g.isPlayerSquad && g.isGun && g.count > 30)) rt.after(14, () => this.playerLadder(rt, 1, -4));   // 12/05 持ち主：信長で出陣の旗本の鉄砲も同じ
    // 11/18 03:30 持ち主（act bot 2戦とも『斬り合う相手が少なくて退屈』7分で討ち取り3・5）：一の寄せは百六十秒続くのに、
    //   本人の前の梯子は四十秒の一つだけ。八十五秒と百二十五秒にも、本人の前の塀の少し脇へ梯子と七人の一手を掛ける
    rt.after(85, () => this.playerLadder(rt, 1, 5));
    rt.after(125, () => this.playerLadder(rt, 1, -5));
    // 12/05 03:40 UTC クラウド 長篠城の持ち主（act bot --mobile 籠城・信長で出陣とも一の寄せ百十八秒・八十一秒で本人の討ち取り0。
    //   描かずの位置の記録：大手の寄せ手は槍の届く間（塀の外三〜四m）で門を打ち、塀の内の本人の刀は届かない。梯子の一手は四十秒に起こしても
    //   運んで掛けるまで三十秒かかり、本人の前に最初の一人が降りるのは五十余秒・その後の四十五秒は空いていた）：
    //   六十秒にも本人の前の塀の脇へ梯子と七人の一手を掛ける（兵の総数は寄せの波の内で軽い・梯子の作りは同じ）
    rt.after(62, () => this.playerLadder(rt, 1, -3));
    this._wave1Rest(rt);
  },

  // 延ばしで掛けた一番新しい梯子の寄せを崩れず（noRout）・本人でない者の刃四割の帳へ（?k1228fl・?k1228fe）
  fkFlTag(rt) {
    const F = rt.flags, gs = rt.army.groups;
    for (let i = gs.length - 1; i >= 0; i--) { const g = gs[i]; if (g && g.name === '梯子の寄せ' && g.team === SH.tak) { if (!g._fkFl) { g._fkFl = true; g.noRout = true; (F._fkFl || (F._fkFl = [])).push(g); } break; } }
  },
  // 本人の立つ北の塀の前（大手の口と西の梯子を外す）に梯子を一つ掛け、七人の一手を登らせる（斬り合う相手を本人の前に）
  playerLadder(rt, wave, dx = 0, pre = false, pre1 = 0) {
    const F = rt.flags;
    {
      if (F.wave !== wave || rt.over) return;
      // ?k0102lw：一の寄せで、城主の話の間に作って待たせた組があれば、それを本人の前の塀へ掛けに出す（新しく作らない・掛ける所は今の本人の前）
      if (!pre && wave === 1 && rt.phase === 'w1' && F.preLad1 && F.preLad1.length) {
        const pg = F.preLad1.shift();
        if (pg && pg.units.some((u) => u.alive)) {
          const p = shPos(rt);
          let x = Math.max(-33, Math.min(27, (p.z < N_Z + 20 ? p.x : 10) + dx));
          if (Math.abs(x - GATE.x) < 7) x = GATE.x + (x < GATE.x ? -7 : 7);
          if (Math.abs(x + 22) < 5) x = -22 + (x < -22 ? -5 : 5);
          if (x < -33) x = -16;
          pg.order = 'assault'; pg.anchor = { x, z: pg._plAnchor.z }; pg.bornT = rt.t;
          this.ladderAssault(rt, pg, x);
          if (rt.G?.lord) { let x2 = x + (x > 20 ? -3.5 : 3.5); if (Math.abs(x2 - GATE.x) < 7 || Math.abs(x2 + 22) < 5) x2 = x - (x2 - x); this.ladderAssault(rt, pg, x2); }
          return;
        }
      }
      // ?k0102pl：総がかりで、報せの段に作って竹束の陰で待たせた組があれば、それを掛けに出す（新しく作らない・数と姿は同じ）
      if (!pre && rt.phase === 'final' && F.preLad && F.preLad.length) {
        const pg = F.preLad.shift();
        if (pg && pg.units.some((u) => u.alive)) {
          pg.order = 'assault'; pg.anchor = { ...pg._plAnchor }; pg.bornT = rt.t;
          this.ladderAssault(rt, pg, pg._plX);
          if (pg.units.some((u) => u.type === 'busho')) rt.flags.finBossJob = F.ladders[F.ladders.length - 1] || null;
          let x2 = pg._plX + (pg._plX > 20 ? -3.5 : 3.5);
          if (Math.abs(x2 - GATE.x) < 7 || Math.abs(x2 + 22) < 5) x2 = pg._plX - (x2 - pg._plX);
          this.ladderAssault(rt, pg, x2);
          return;
        }
      }
      if (!pre && wave === 1 && rt.phase !== 'w1' && rt.phase !== 'final') return;   // 一の寄せが退いた後（火・強右衛門の段）には掛けない（総がかりは掛ける）
      const p = shPos(rt);   // K661：d10 では元の本人（城兵）の持ち場の前
      let x = Math.max(-33, Math.min(27, (p.z < N_Z + 20 ? p.x : 10) + dx));
      if (Math.abs(x - GATE.x) < 7) x = GATE.x + (x < GATE.x ? -7 : 7);
      if (Math.abs(x + 22) < 5) x = -22 + (x < -22 ? -5 : 5);
      if (x < -33) x = -16;
      // 11/18 20:00 UTC 持ち主（act bot 信長で出陣 326秒：討ち取り4・「斬り合う相手が少ない」）：本人が三十人を超す鉄砲の組を持つ時は、
      //   梯子の寄せ七人が塀に着く前に撃ち倒され、本人の前まで来なかった→その時だけ梯子の寄せを十三人に厚くする（竹束の陰から寄る数）
      // 12/05 10:45 UTC クラウド 長篠城の持ち主：信長で出陣の旗本の鉄砲百人は本人の組でない別の組で、ここに入らず、梯子の寄せは坂 (z-63) で撃ち崩され塀まで来なかった（描かずの数え）→信長で出陣も同じ扱い
      const bigGun = !!rt.G?.lord || rt.army.groups.some((g) => g.isPlayerSquad && g.isGun && g.count > 30);
      // 11/18 20:30 UTC 持ち主（act bot 信長で出陣 314秒：十三人に厚くしても総がかりの百二十五秒で討ち取り3）：坂の上 (N_Z-16) から
      //   出ると、三十人を超す本人の鉄砲の組に塀へ着く前に撃ち倒される→その時だけ竹束と塀の間（塀の外八m）の陰から出す
      // 11/18 23:00 UTC 持ち主（act bot 侍の出陣 414秒：総がかりで十四人を討ち、全部で二十一人を無傷で討った★）：総がかりの梯子の一手は
      //   侍を二人に（足軽は斬り合いで本人に傷を負わせられず登るそばから突き落とされた。数は減らさず、打ち返す者を足す）
      // 12/05 09:30 UTC クラウド 長篠城の持ち主（act bot --mobile 信長で出陣 2本：討ち取り24・21、総がかりで刀と槍の傷0・鉄砲の傷だけ
      //   「ちょっと簡単すぎる。もっと強い奴と斬り合いたい」）：信長で出陣の総がかりの最初の梯子だけ、組の頭を侍大将（命と打ちの重い将）にする。
      //   兵の数は同じ（侍一人を将に替える）。城兵の受ける傷・寄せの総数は変えない
      const fin = (pre && !pre1) || rt.phase === 'final';
      const boss = fin && rt.G?.lord && !SH.flip && !rt.flags.finBoss;
      if (boss) rt.flags.finBoss = true;
      const head = boss ? [{ type: 'busho', n: 1, o: { name: '寄せの侍大将' } }, { type: 'samurai', n: 1 }] : [{ type: 'samurai', n: bigGun || fin ? 2 : 1 }];
      // 12/12 22:45 UTC クラウド 長篠城の持ち主（重さ・全アカウント最優先）：携帯の見なし spike_probe（信長で出陣 200秒から九百コマ）で 224.5秒 62ms（A.addUnit 33ms）＝
      //   この梯子の寄せ十三〜十四人を一コマで作っていた → 頭と、二丁目の梯子を運ぶ足軽二人まではその場で（運び手は前と同じ者）、残りの足軽は一コマ二人ずつ（数は同じ・?k1212lq=0 で前）
      const nLA = bigGun ? 11 : 6;
      const anc = { x, z: bigGun ? N_Z - 8 : N_Z - 16 };
      // ?k0102pl：報せの段に作る組は、竹束の二列目の陰（塀の外二十m）で構えて待つ（出る所は共通の guardSpawn の見えない所のまま・総がかりの〇・四五も同じ）
      const lg = takedaGroup(rt, 'w', pre ? { name: '梯子の寄せ', anchor: { x, z: N_Z - 20 }, width: bigGun ? 6 : 4, order: 'hold', dmgMult: 0.45 } : { name: '梯子の寄せ', anchor: anc, width: bigGun ? 6 : 4 }, [...head, { type: 'ashigaru', n: LQ && rt.army.queueSpawn ? 2 : nLA }]);
      if (LQ && rt.army.queueSpawn) rt.army.queueSpawn(lg, [{ type: 'ashigaru', n: nLA - 2 }]);
      // ?k0102pw：待つ間、本人でない者（城の鉄砲）の刃は四割だけ受ける（一の寄せの梯子の寄せ ?k1226w1・延ばしの ?k1228fl と同じ共通の takeNonPlayer。1127 籠城で待つ組が十三→三人に削られ総がかりの頭が薄かった）
      if (pre && !K0102PW_OFF) { const tag = () => { for (const u of lg.units) if (u.alive && u.takeNonPlayer == null) u.takeNonPlayer = 0.4; if ((pre1 ? lg.order === 'hold' : rt.phase === 'news') && !rt.over) rt.after(1, tag); }; tag(); }
      if (pre1) { lg._plAnchor = anc; lg._plX = x; F.preLad1.push(lg); return; }
      if (pre) { lg._plAnchor = anc; lg._plX = x; (F.preLad || (F.preLad = [])).push(lg); if (boss) { lg.noLone = true; rt.flags.finBossU = lg.units.find((u) => u.type === 'busho') || null; } return; }
      this.ladderAssault(rt, lg, x);
      if (boss) { lg.noLone = true; rt.flags.finBossU = lg.units.find((u) => u.type === 'busho') || null; rt.flags.finBossJob = rt.flags.ladders[rt.flags.ladders.length - 1] || null; }
      // 11/19 00:50 UTC 持ち主（act bot 籠城 310秒：十四人を討って傷0・信長で出陣 319秒：二十人を討って傷0）：梯子は一丁に一人ずつしか登れず、塀の上へ一人ずつ着いて
      //   一人ずつ突き落とされた。総がかりは梯子を二丁並べて掛ける（城攻めの常の手）→ 二人が同時に着き、本人が二方から打たれる（兵の数は同じ）
      // 12/05 11:00 UTC クラウド 長篠城の持ち主（act bot --mobile 信長で出陣：梯子の寄せが本人まで来ても一人ずつ着き、刃の傷0・受け流し1〜6回）：信長で出陣は一の寄せも二丁並べる
      if (rt.phase === 'final' || rt.G?.lord) {
        let x2 = x + (x > 20 ? -3.5 : 3.5);
        if (Math.abs(x2 - GATE.x) < 7 || Math.abs(x2 + 22) < 5) x2 = x - (x2 - x);
        this.ladderAssault(rt, lg, x2);
      }
    }
  },
  // 寄せの一番の合図と印（wave1 の続き）
  _wave1Rest(rt) {
    const F = rt.flags;
    sfx('taiko', 1);
    rt.after(0.6, () => sfx('horagai', 0.8));
    rt.banner('武田勢、寄せ来る', '大手門と北の塀へ');
    rt.army.play('eshout', { x: GATE.x, z: -60 }, 2);
    rt.say('足軽', '来たぞ！　武田の寄せじゃ！', 2.5);
    rt.say('奥平信昌', '引きつけて撃て！　塀に取り付いた者から突け！', 3.5);
    // 11/18 03:40 持ち主（act bot 三回とも『大手への寄せ』の印へ百八十秒歩けず、最も近くて54m）：寄せ手が塀の外の坂にいる間は、
    //   印を出さない（塀ぎわに置くと、着いても敵が来ず二十秒何も起きない）。塀から二十m に寄せたら寄せ手の上に出す（本人を塀の外へ誘わない）
    // 11/19 04:30 UTC 持ち主（act bot 2戦：印『北の塀への寄せ・崩れかけ』へ百八十秒歩けず最も近くて17〜22m・印へ歩けた18/44）：
    //   鉄砲で崩れかけた組は塀へ寄らず塀の外四〜二十m に留まる。塀の内から届かないので、崩れかけて塀の外にいる間は印を伏せる（立て直して寄せれば又出す）
    const atWall = (g) => () => { const c = g.center(); return c.z < N_Z - 20 || (g.morale < 30 && c.z < N_Z - 4) ? null : { x: c.x, z: c.z }; };
    rt.marker('w1a', atWall(F.w1[0]), () => `大手への寄せ・${moraleWord(F.w1[0].morale)}`, { red: true, group: F.w1[0] });
    rt.marker('w1b', atWall(F.w1[1]), () => `北の塀への寄せ・${moraleWord(F.w1[1].morale)}`, { red: true, group: F.w1[1] });
  },

  // 遠くの後続が坂の下まで押し出す
  farPush(rt, n) {
    const fin = rt.phase === 'final';
    for (const fc of rt.flags.far.filter((q) => !q.v).slice(0, n)) {
      fc.v = 1; fc.m.reform(); fc.m.visible = true;
      fc.m.advance(70, fin ? 9 : 12, { charge: fin });
      fc.backAt = rt.t + (fin ? 9 : 12) + 18;
    }
  },

  // 梯子（束23）：寄せ手の二人が北の塀へ梯子を担いで運び、掛けて登る（長篠城でも見える手。kaito 10/2）
  ladderAssault(rt, group, x) {
    const F = rt.flags;
    if (!group || !group.units || !group.units.some((u) => u.alive)) return;
    const topY = rt.world.heightAt(x, N_Z) + 2.3;
    const job = carryLadder(rt, {
      team: SH.tak, group, from: { x, z: N_Z - 14 },
      // 11/19 01:40 UTC 持ち主（act bot 籠城 343秒：二十人を討って受けた傷は足軽から0・421秒：二十人を討って刃の傷0）：登り手は塀の頂（本人より二m余り上）に
      //   立ったまま突き落とされ、一太刀も本人に届かなかった→頂に着いたら塀の内二m へ飛び降りて斬り込む（乗り込み。数と強さは変えない）
      to: { foot: { x, z: N_Z - 0.6 }, topY, topX: x, topZ: N_Z + 0.6, landing: { x, z: N_Z + 2.2, y: rt.world.heightAt(x, N_Z + 2.2) },
        // 11/19 02:40 UTC 持ち主（act bot 籠城：降りた足軽が本人へ振れたのは一戦に一太刀。登りの無防備の名残り stagger 0.5 のまま降り、
        //   構える前に討たれていた）：降りた者は飛び降りた勢いのまま、近くの本人へすぐ打ち掛かる（鬨の声つき。数と強さは変えない）
        onLand: (u) => this.ladderLanded(rt, u) },
      autoKnock: true, hp: 46,
    });
    if (job) F.ladders.push(job);
  },

  // 梯子から塀の内へ降りた寄せ手：無防備の名残りを解き、六m の内の本人へすぐ打ち掛かる
  ladderLanded(rt, u) {
    if (!u || !u.alive) return;
    u.stagger = 0; u.inside = true;
    u.cd = Math.min(u.cd ?? 0, 0.1); u.guarding = 0;
    const me = SH.flip ? null : rt.player?.u;   // K661：d10 の本人は寄せ手の側
    // 打ち掛かるには相手へ向いている要る（army_think.js：向きの差〇・六の内）。飛び降りた時は城の内を向いているので、本人へ向き直る
    // 12/05 10:35 UTC クラウド 長篠城の持ち主（act bot --mobile 信長で出陣 3本のうち2本「無傷で15人・43人を討った」。描かずの数え＝一の寄せの間、本人の受けた傷の呼び出し0回）：
    //   信長で出陣の本人は大手門の内 (-1〜-6,-23) に立ち、本人の前の梯子は門から七m 外へ掛かる→降りた者は六m の内に本人がおらず、近くの城兵ばかり打った。
    //   信長で出陣の時だけ、十一m の内の本人へ打ち掛かり、考え直しを三秒半待たせる（数と強さは同じ）
    const lordR = rt.G?.lord ? 11 : 6;
    if (me && me.alive && !u.group?.routed && Math.hypot(me.pos.x - u.pos.x, me.pos.z - u.pos.z) < lordR) {
      u.target = me; u.aiT = Math.max(u.aiT || 0, rt.G?.lord ? 3.5 : 2.2); u.heading = Math.atan2(me.pos.x - u.pos.x, me.pos.z - u.pos.z);   // 考え直しを二秒余り待たせる（すぐ考えると近い城兵へ狙いを移した）
      // 12/05 15:50 UTC クラウド 長篠城の持ち主（act bot --mobile 信長で出陣・籠城とも刀と槍の傷0「簡単すぎる」。描かずの流しで、本人へ向かった降り手は
      //   降りて〇・二〜〇・七秒で塀ぎわの味方の槍の組に突き伏せられ、本人の二m 内へ来られなかった）：信長で出陣の時だけ、本人へ向かう降り手は
      //   降りて四秒、味方の城兵の打ちを柄で受けて八割五分を流す（本人の突きはそのまま通る。数・命・打ちの強さは同じ）
      // 12/05 20:50 UTC クラウド 長篠城の持ち主（act bot --mobile 籠城 351秒：三十四人を討って受けた傷は鉄砲35だけ・刀と槍の傷0「簡単すぎる」）：
      //   籠城（侍の出陣）でも同じく、本人へ向かう降り手を降りて四秒、味方の城兵の打ちから守る（数・命・打ちの強さは同じ）
      u.pdT = rt.army.time + 4; this._landGuard(rt);
    }
    rt.army.play?.('eshout', u.pos, 1.1);
    const F = rt.flags;
    if (rt.t - (F.landSaid ?? -99) > 12) { F.landSaid = rt.t; rt.bark('敵が塀を乗り越えてきた！', true); }
  },

  // 信長で出陣：本人へ向かう降り手（pdT の内）へ味方の城兵が打つ傷を一割五分に（一戦に一度だけ army.damage を包む）
  _landGuard(rt) {
    const A = rt.army;
    if (!A || A.__nagaLandGuard) return;
    A.__nagaLandGuard = true;
    const dm = A.damage;
    A.damage = function (t, a, src, ...r) {
      if (t && t.pdT > this.time && src && !src.isPlayer && !src.isStruct && src.team !== t.team && a > 0) {
        if (src.type === 'gun' || src.type === 'bow') return;   // 味方の弾・矢は塀ぎわの乱戦で外れる（本人と打ち合う間を作る）
        a *= 0.15;
        const P = this.playerUnit;
        if (P && P.alive && !t.fleeing && !t.group?.routed) t.target = P;   // 打たれても狙いを本人から移さない
      }
      return dm.call(this, t, a, src, ...r);
    };
  },

  // ② 兵糧蔵に火矢
  startFire(rt) {
    const F = rt.flags;
    if (F.fire && F.fire !== 'soon') return;
    F.fire = 'active';
    F.fireEnd = rt.t + 60;
    const W = rt.world;
    // 北東の坂から火矢を射かける弓の隊
    F.fireBows = enemyGroup(rt, { faction: 'takeda', name: '火矢の隊', anchor: { x: 30, z: -54 }, facing: -0.3, order: 'hold', aggro: 34, fleeDir: { x: 0.3, z: -1 }, width: 6 },
      [{ type: 'samurai', n: 1 }, { type: 'bow', n: 7 }]);
    F.enemies.push(F.fireBows);
    // 蔵の西・東・北の壁に火がつく（壁の外側から軒へ燃え上がる）
    // 12/19 15:20 UTC クラウド 長篠城の持ち主（物差し⑥ 籠城 100秒の写真：蔵の北の炎が壁から一・三m 離れた宙に、燃える物も無く浮いていた）：
    //   蔵は幅6.5・奥5（北の壁は KURA.z-2.5）。北の火は戸口の階段の前の宙だった→北の壁の面（戸口の脇）へ寄せる（数と大きさは同じ・?k1219kf=0 で前）
    const KF = !/[?&]k1219kf=0/.test(globalThis.location?.search || '');
    const spots = [[KURA.x - 3.6, KURA.z - 1], [KURA.x + 3.6, KURA.z + 0.6], KF ? [KURA.x + 2.2, KURA.z - 2.65] : [KURA.x + 1, KURA.z - 3.8]];
    F.fires = spots.map(([x, z], i) => {
      // 軒から屋根へ燃え上がる炎（いくつも重ねて、昼でも見えるように）
      // 12/05 21:05 UTC 持ち主：大きさは作る時に渡す（後から size を書き換えても板の大きさは1.3のままで、四枚が縦一列の細い板に積まれていた。作る時に2以上なら脇の炎も付く）
      const flames = [W.addFire(x, z, { h: 0.2, size: 2.1 }), W.addFire(x + 0.3, z - 0.3, { h: 1.0, size: 2.1 }), W.addFire(x - 0.3, z + 0.3, { h: 1.8, size: 1.8 }), W.addFire(x, z, { h: 2.6, size: 1.4 })];
      return { x, z, flames, out: false };
    });
    rt.army.play('arrow', { x: KURA.x, z: KURA.z }, 1.2);
    rt.army.scriptArrows?.(1, KURA, 5);   // 11/18 cloud-31：音だけだった。武田の弓兵が蔵へ火矢を射込む（飛ぶ火矢）
    rt.banner('火矢', '兵糧蔵が燃えている');
    rt.say('足軽', '火矢じゃ！　兵糧蔵に火がついたぞ！', 3);
    rt.say('奥平信昌', `${nm(rt)}！　水桶を持て、蔵の火を消せ！　兵糧を焼かれては籠城できぬ`, 4);
    rt.obj('fire', isTouch ? '兵糧蔵の火を消せ（蔵のそばで「取る」を長押し）' : `兵糧蔵の火を消せ（蔵のそばで ${K('use')} 長押し）`, 'side');
    rt.marker('kura', { x: KURA.x, z: KURA.z }, '兵糧蔵（火）', { h: 6 });
    F.fires.forEach((f, i) => {
      rt.addInteract('fire' + i, { x: f.x, z: f.z + (i === 1 ? 0 : 0) }, '水を掛けて火を消す', () => this.douse(rt, i), { r: 2.8, hold: 1.6 });
    });
  },

  douse(rt, i) {
    const F = rt.flags;
    const f = F.fires[i];
    if (!f || f.out) return;
    f.out = true;
    rt.uninteract('fire' + i);
    for (const fl of f.flames) rt.world.removeFire(fl);
    rt.army.smoke(f.x, rt.world.heightAt(f.x, f.z) + 2.4, f.z, 0, 0);
    sfx('ui');
    const left = F.fires.filter((q) => !q.out).length;
    if (left) rt.bark(`火をひとつ消した（残り ${left} か所）`);
    else {
      F.fire = 'done';
      rt.objDone('fire'); rt.objProgress('fire', ''); rt.unmark('kura');
      rt.award((t) => t.side.push('兵糧蔵の火を消した'), '副任務：兵糧蔵の火を消した');
      rt.say('奥平信昌', 'ようやった！　兵糧は守られた', 3);
      F.mor = Math.min(100, F.mor + 8);
    }
  },

  fireFail(rt) {
    const F = rt.flags;
    F.fire = 'fail';
    rt.objFail('fire'); rt.objProgress('fire', ''); rt.unmark('kura');
    for (let i = 0; i < F.fires.length; i++) {
      rt.uninteract('fire' + i);
      if (!F.fires[i].out) for (const fl of F.fires[i].flames) rt.world.removeFire(fl);
    }
    F.mor = Math.max(10, F.mor - 25);
    rt.banner('兵糧蔵が焼け落ちた', '城兵の士気が下がる');
    rt.say('足軽', '蔵が……兵糧が焼けてしもうた', 3);
    rt.say('奥平信昌', 'うろたえるな！　残りの米を分けて食え。まだ戦える', 3.5);
  },

  // ③ 夕暮れ：鳥居強右衛門を川まで送り出す
  startSune(rt) {
    const F = rt.flags;
    rt.setPhase('sune');
    rt.world.setTime('dusk');
    const W = rt.world;
    for (const [x, z] of [[GATE.x - 3.4, N_Z + 0.6], [GATE.x + 3.4, N_Z + 0.6], [KARA.x - 3, S_Z - 0.6], [HALL.x + 5, HALL.z - 4.5]]) W.addFire(x, z, { torch: true, h: 1.5 });
    rt.banner('夕暮れ', '武田勢はいったん兵を引いた');
    // 11/18 07:35 UTC 持ち主（act bot 201秒 sune：本人の前の梯子の寄せ5人が F.w1 に入らず引き鉦で退かず、塀の外 (27,-42) で一点に重なる）：
    //   夕暮れには、塀へ寄せたまま残った組（assault）も坂の下へ引かせる
    for (const g of rt.army.groups) if (g.team !== SH.oda && g.order === 'assault' && g.count > 0 && !g.routed) { g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true; }
    // 11/21 17:30 UTC 持ち主（act bot 籠城 215秒 sune→news：夕暮れに兵を引いたはずの火矢の隊が坂に残り、九〜十三mから本人を射続けて倒した）：火矢の隊も夕暮れに坂の上へ引かせる
    if (F.fireBows && !gone(F.fireBows)) { const g = F.fireBows; g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; g.fleeDir = { x: 0.3, z: -1 }; g.fleeSet = true; }
    // 12/05 14:50 UTC クラウド 長篠城の持ち主（act bot 信長で出陣 146→306秒 sune・ピンへ歩けた 11/50／描かずの流し：段の始めの十五秒で
    //   強右衛門が搦手の口 (21,36) から一人で崖の下 (28,60) まで下り、共通の隊の考え（待つ味方の隊を起こす・見張りへ打って出る）で
    //   号令 attack に替わって見張りと斬り合い、本人が着いて細道を下り始めると path の一つ目 (21,36) まで登り直してから下った＝四十秒余りの無駄）：
    //   本人が来るまで搦手の口で待つ（stay・noAI。共通の隊の考えに起こされない）。下り始めは今いる所から一番近い曲がりから
    const sg = allyGroup(rt, { faction: 'tokugawa', name: '強右衛門', anchor: { x: SUNE_PATH[0][0], z: SUNE_PATH[0][1] }, facing: 0, noRout: true, aggro: 2, speed: 2.3, width: 1, stay: true, noAI: true, seekRange: 3 },
      [{ type: 'ashigaru', n: 1, o: { name: '鳥居強右衛門', flag: null, hat: 'none' } }]);
    const s = sg.units[0];
    s.hp = s.maxHp = 140;
    // 12/12 クラウド 長篠城の持ち主（天王寺の関所 指物無し 1）：強右衛門は夜に忍んで川を潜って出た使者で、指物を背負わない（史実）。
    //   関所の「指物の無い兵」から外す印（_shinobi・tennoji_gate.mjs）。見た目と動きは変えない
    s._shinobi = true;
    sg.path = SUNE_PATH.map((p) => [...p]);
    F.sune = s; F.suneG = sg;
    F.suneAt = rt.t;
    // 川べりの見張り
    // 11/18 03:50 持ち主（act bot 信長の出陣で4回に2回、崖の細道の下で見張り五人に囲まれ一突き約五十の傷が続き倒れる）：本人への刃だけ半分に（見張りの数と構えは同じ）
    F.watch = enemyGroup(rt, { faction: 'takeda', name: '川べりの見張り', fixed: true, anchor: { x: 45, z: 53 }, facing: Math.PI - 0.5, order: 'hold', aggro: 8, fleeDir: { x: 1, z: 0.3 }, width: 3, morale: 90, dmgMultPlayer: 0.35 },
      [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }]);
    F.enemies.push(F.watch);
    // 11/18 07:40 UTC 持ち主（act bot 信長で出陣・200秒 sune：崖の下で見張り五人に一人で囲まれ、二十秒で倒れた。討ち取り2で「斬り合う相手が少ない」も）：
    //   搦手の足軽三人が本人のすぐ後ろについて細道を下り、見張りが気づいたら一緒に斬りかかる（本人一人に五人の刃が集まらない）
    F.escort = allyGroup(rt, { faction: 'tokugawa', name: '搦手の足軽', anchor: { x: SUNE_PATH[0][0] - 2, z: SUNE_PATH[0][1] - 3 }, facing: 0, order: 'hold', aggro: 6, noRout: true, width: 3, spacing: 1.6, speed: 2.8 },
      [{ type: 'ashigaru', n: 3 }]);
    rt.say('奥平信昌', `${nm(rt)}、これへ。強右衛門が今宵、岡崎へ後詰を願いに出る`, 5);
    rt.say('鳥居強右衛門', '川に潜って下れば、武田の目もごまかせましょう。崖の下までお頼み申す', 4.5);
    rt.say('奥平信昌', '搦手から崖の細道を下りよ。川べりには武田の見張りがおる。強右衛門を守り、川まで送り届けよ', 5);
    rt.obj('sune', '鳥居強右衛門を搦手から川まで送り出せ', 'side');
    // 12/05 20:45 UTC クラウド 長篠城の持ち主（act bot --mobile 160秒 sune：右上の任務の札が二行に折れ、下の右上の地図（#jk-map）と重なり読めない★×3）：一行に収まる短さに（十字まで）
    rt.obj('hold', '強右衛門を川まで送れ', 'main');   // K358：右上の一行も今の段の事に
    rt.obj('stay', '強右衛門と搦手を出て、見張りを討て', 'order');
    // 12/11 クラウドわ（kaito_play_1211 の19・43・描かずの初めての人の通し：この段の144〜320秒、行き先のピンが一度も出ず本人は塀の内で百七十秒立ち、
    //   強右衛門が「もう待てぬ」と一人で出た）＝印 'sune' は同じ名の副任務 'sune' に結ばれ、今の任務（order「強右衛門と搦手を出て…」）と違うので案内から外れ、
    //   川の印は名が一字で札の字と照らせなかった→強右衛門の印は副任務と別の名にし、案内の先（本人について歩く人）にする（?k1211ng=0 で前）
    //   本人が二の丸（境の塀の北）にいる間は、塀に押し当たらないよう先に本丸の門を示す（寄せ手の assaultFn と同じ抜け方）
    const sunePin = () => {
      const u = rt.player.u.pos;
      if (inNi()) return Math.hypot(u.x - GATE2.x, u.z - (IN_Z - 2.5)) < 4.5 || Math.abs(u.x - GATE2.x) < 2.2 && u.z > IN_Z - 3 ? { x: GATE2.x, z: IN_Z + 5 } : { x: GATE2.x, z: IN_Z - 2.5 };
      return F.sune?.alive ? F.sune.pos : null;
    };
    const inNi = () => { const u = rt.player.u.pos; return u.z < IN_Z + 1 && insideCastle(u.x, u.z, -0.4); };
    rt.marker(K1211NG ? SUNE_MK : 'sune', K1211NG ? sunePin : unitPos(s), K1211NG ? () => (inNi() ? '本丸の門' : '鳥居強右衛門') : '鳥居強右衛門', K1211NG ? { h: 2.8, guidePriority: 50 } : { h: 2.8 });
    rt.marker('river', { x: SUNE_PATH[SUNE_PATH.length - 1][0], z: SUNE_PATH[SUNE_PATH.length - 1][1] }, '川（宇連川）', { h: 1.5 });
    rt.marker('watch', centerOf(F.watch), () => `武田の見張り・${moraleWord(F.watch.morale)}`, { red: true, group: F.watch });
  },

  suneUpdate(rt, dt) {
    const F = rt.flags;
    const p = shPos(rt);   // K661：d10 では元の本人（城兵）が強右衛門に付いて歩いた所
    const sayS = (t, d) => { F.suneTalkT = rt.t; rt.say('鳥居強右衛門', t, d); };
    const s = F.sune, g = F.suneG;
    if (F.suneState) return;
    if (!s.alive) {
      F.suneState = 'fail';
      rt.objFail('sune'); rt.unmark('sune'); rt.unmark(SUNE_MK); rt.unmark('river'); rt.unmark('watch');
      rt.banner('強右衛門が討たれた');
      rt.say('奥平信昌', '……強右衛門が。いや、まだ望みは捨てぬ。別の者を出す', 4);
      rt.after(6, () => this.startNews(rt));
      return;
    }
    // 印の「着いた」（十m）より少し広く取る。九mでは印の縁で立ち止まると何も起きなかった（11/18 見回り）
    const near = Math.hypot(p.x - s.pos.x, p.z - s.pos.z) < 11;
    const foe = rt.army.nearestEnemy(s, 13);
    // 11/18 cloud-04 の見回り（255秒・印に着いても何も起きない、が一回）：見張り以外の敵が十三歩にいて、ずっと待っていた。そばで二十秒待てば下る
    // 11/18 持ち主（act bot 2回・229/249秒に印で二十秒なにも変わらない）：道をふさぐのは見張りの組の者だけ。ほかの敵なら待たず、待つのも十秒まで
    // 11/18 持ち主（act bot 242・249秒に印で何も変わらない）：待ち十秒で go になると waitT が0に戻り、次のコマにまた待ちへ戻って
    //   path と hold を行き来し一歩も下りなかった。一度下り始めたら（F.suneGo）そばにいる限り見張りがいても下り続ける
    const go = near && (F.suneGo || !foe || foe.group !== F.watch || rt.t - F.suneAt > 120 || (F.waitT || 0) > 8);  // 120秒を過ぎたら見張りがいても細道を下る（止まりきらない）
    if (go && near) F.suneGo = true;
    if (go && g.order !== 'path') {
      let bi = g.pathIdx || 0, bd = 1e9;
      for (let i = bi; i < g.path.length; i++) { const d = Math.hypot(g.path[i][0] - s.pos.x, g.path[i][1] - s.pos.z); if (d < bd) { bd = d; bi = i; } }
      g.pathIdx = bi; g.anchor = { x: s.pos.x, z: s.pos.z }; g.order = 'path'; F.waitSaid = false;   // 持ち場も今いる所へ（搦手の口へ歩き戻らない）
    }
    // K358：見張りが道をふさぐ間、着いても何も起きない事が無いよう、見張りの方から気づいて寄せて来る
    // 搦手の足軽三人は本人の二〜三m 後ろを一秒ごとに追う。見張りが気づいたら斬りかかる
    const E = F.escort;
    if (E && E.count > 0 && rt.t >= (F.escortT || 0)) {
      F.escortT = rt.t + 1;
      const yaw = SH.flip ? Math.PI : (rt.player.yaw || 0);
      if (F.watchAlert && !gone(F.watch)) { E.order = 'attack'; E.aggro = 24; }
      else { E.order = 'hold'; E.anchor = { x: p.x - Math.sin(yaw) * 2.5, z: p.z - Math.cos(yaw) * 2.5 }; E.facing = yaw; }
    }
    if (near && foe && !F.watchAlert && !gone(F.watch)) {
      F.watchAlert = true;
      if (E && E.count > 0) rt.say('搦手の足軽', '我らもお供いたす！　見張りを囲め！', 2.5);
      F.watch.fixed = false; F.watch.order = 'attack'; F.watch.aggro = 30;
      rt.say('武田の見張り', '誰じゃ！　城の者が崖を下りて来るぞ！', 2.5);
    }
    if (near && !F.suneNearSaid) { F.suneNearSaid = true; sayS(foe ? '見張りがおりまする。まず片付けてくだされ' : `${nm(rt)}殿、参りましょう。細道を下りまする`, 3); }
    // 11/18 クラウド 長篠城の持ち主（act bot 3回のうち2回、153秒・217秒に印へ着いても6秒なにも起きない）：
    //   はじめの一言は一度きりで、離れてまた着いた時は黙っていた。着き直すたびに（8秒に一度まで）強右衛門が一言返す
    if (near && !F.suneWasNear && F.suneNearSaid && !(F.suneAgainT > rt.t)) {
      F.suneAgainT = rt.t + 8;
      sayS(foe ? '見張りが道におりまする。先に片付けてくだされ' : `${nm(rt)}殿、離れずについて来てくだされ`, 2.5);
    }
    F.suneWasNear = near;
    if (!go && g.order === 'path') { g.order = 'hold'; g.anchor = { x: s.pos.x, z: s.pos.z }; }
    if (!go) {
      F.waitT = (F.waitT || 0) + dt;
      // 11/18 持ち主（act bot 223・243秒に印で6秒なにも変わらない）：待ちの一言を六秒目でなく三秒目に、待ちは八秒まで
      if (F.waitT > 3 && !F.waitSaid) {
        F.waitSaid = true;
        sayS(foe ? '見張りがおる……先に片付けてくだされ' : `${nm(rt)}殿、ついて来てくだされ`, 3);
      }
    } else F.waitT = 0;
    // 11/18 持ち主：見張りでない敵が十三歩にいる時も『見張りが道をふさいでいる』のままで、着いて下り始めても札が変わらなかった。ふさぐのは見張りで待つ間だけ
    rt.objProgress('sune', foe && !go && foe.group === F.watch ? (near ? '見張りを討って道を開け' : '見張りが道をふさいでいる') : near ? '崖の細道を下りている' : '強右衛門のそばへ');
    // K358：細道を一つ下りるごとに、強右衛門が一言（着いても何も起きない間を作らない）
    // 11/18 持ち主（act bot 233・244・251秒に印で6秒なにも変わらない）：一つおきの曲がりでは間が六秒を越えた。曲がるたびに一言
    const SL = { 1: '静かに……崖の縁を伝って参る', 2: '足元に気をつけなされ。崖の石が崩れまする', 3: '武田の篝火が見えまする。身を低う', 4: '川の音が近うなった……もう少しじゃ', 5: '岩の陰へ。見張りの目が切れる所じゃ', 6: 'あの流れじゃ。武田の鳴子の綱が張ってある……下を潜って参る' };
    if ((g.pathIdx || 0) > (F.suneIdx || 0)) { F.suneIdx = g.pathIdx; if (SL[g.pathIdx]) sayS(SL[g.pathIdx], 3); }
    if (near && !foe && !go) { F.idleT = (F.idleT || 0) + dt; if (F.idleT > 5) { F.idleT = -8; sayS(`${nm(rt)}殿、道は空いた。下りまするぞ`, 2.5); } }
    if (gone(F.watch) && !F.watchDone) { F.watchDone = true; rt.unmark('watch'); rt.bark('見張りを片付けた'); }
    // 11/18 クラウド 長篠城の持ち主（act bot 144秒 sune：印に着いても6秒なにも起きない、がまた一回）：そばにいて五秒黙っていたら、
    //   今の様子に合わせて強右衛門が一言（同じ言葉を続けない）
    if (near && rt.t - (F.suneTalkT || 0) > 5 && !(F.suneKeepT > rt.t)) {
      F.suneKeepT = rt.t + 5; F.suneKeepN = (F.suneKeepN || 0) + 1;
      // 11/18 23:40 UTC 持ち主：戦の声は同じ言葉を二十秒に一度しか鳴らさない（heardRecently）。二〜三通りを五秒ごとでは二巡目から黙り、
      //   着いても六秒なにも起きない（241秒 sune）が残っていた。六通りにして、一巡を三十秒にする
      const KL = foe && foe.group === F.watch && !go
        ? ['見張りがこちらを見ておる。槍で払うてくだされ', '見張りを討てば道が開きまする', '見張りは五人。囲まれぬよう岩を背に', '声を立てられては厄介じゃ。早う討ってくだされ', '篝火の向こうにも武田がおる。急がねば', 'あの侍が見張りの頭じゃ。あれを討てば崩れまする']
        : ['この先は崖じゃ。足を滑らすな', '川はすぐそこ。急ぎまするぞ', '武田の篝火を避けて参る', '岩の根に足を掛けなされ', '城の灯が遠うなった……もう戻れませぬな', '流れの音で足音は消えまする。今のうちに'];
      sayS(KL[F.suneKeepN % KL.length], 2.5);
    }
    // 川に着いた
    if (g.pathIdx >= g.path.length) {
      F.suneState = 'done';
      rt.objDone('sune'); rt.objProgress('sune', ''); rt.unmark('sune'); rt.unmark(SUNE_MK); rt.unmark('river'); rt.unmark('watch');
      rt.award((t) => t.side.push('強右衛門を送り出した'), '副任務：強右衛門を送り出した');
      rt.say('鳥居強右衛門', 'かたじけない。必ず後詰を連れて戻りまする', 3.5);
      rt.banner('強右衛門、川へ', '鳴子の綱の下を潜り、流れを下っていった');
      rt.after(2, () => { rt.army.despawn(s); rt.world.puff(s.pos.x, s.pos.z, 4); });
      rt.after(8, () => this.startNews(rt));
      return;
    }
    // 送り出せずに長く経った
    if (rt.t - F.suneAt > 170) {
      F.suneState = 'fail';
      rt.objFail('sune'); rt.unmark('sune'); rt.unmark(SUNE_MK); rt.unmark('river'); rt.unmark('watch');
      rt.say('鳥居強右衛門', 'もう待てぬ。ひとりで参る！', 3);
      rt.after(1.5, () => rt.army.despawn(s));
      rt.after(6, () => this.startNews(rt));
    }
  },

  // ④ 二日後：強右衛門の知らせ
  startNews(rt) {
    const F = rt.flags;
    if (rt.phase === 'news') return;
    rt.setPhase('news');
    rt.world.setTime('day');
    // 二日後の段：搦手の足軽三人は城の内へ戻った（崖の下に立たせたままにしない）
    if (F.escort) { for (const u of F.escort.units) if (u.alive) rt.army.despawn(u); F.escort = null; }
    for (const g of F.enemies) if (!gone(g)) { g.noRout = false; g.morale = 0; }
    // 夜のうちに塀と門を繕い、傷の手当てをした
    const n = repairWalls(rt);
    for (const sg of F.north) if (sg !== F.gate) { sg.maxHp = 900; sg.hp = 900; }
    // 破られずに残った大手門も、夜のうちに閂と板を繕う（8割までは戻す）
    if (F.gate.alive) F.gate.hp = Math.max(F.gate.hp, F.gate.maxHp * 0.8);
    if (!SH.flip) {   // K661：城兵の本人だけ二日後の持ち場へ（d10 の本人は動かさない・K667）
      // 11/28 クラウド 長篠城の持ち主（K667 kaito 11/25「ワープは全部禁止」・act bot --mobile 239秒 news：本人が搦手の崖道 (37,49) から一コマで (6,35) へ 35m 飛んだ）：
      //   一コマで置かず、強右衛門と下りた崖道を逆に辿り、搦手の口から塀の内の持ち場へ数秒かけて運ぶ（信貴山の sgGlide と同じ手・塀は抜けない）
      const u = rt.player.u;
      u.hp = u.maxHp;
      nagaGlideHome(rt, 6, S_Z - 5, () => { rt.player.yaw = 0.15; rt.player.camInit = false; });
    }
    // 討たれた城兵の穴を控えで埋める
    const lost = F.allies.reduce((a, g) => a + g.units.filter((q) => !q.alive).length, 0);
    if (lost > 3) {
      F.allies.push(allyGroup(rt, { faction: 'tokugawa', name: '城兵（控え）', anchor: { x: GATE.x, z: N_Z + 9 }, facing: Math.PI, width: 10, aggro: 8, noRout: true },
        [{ type: 'ashigaru', n: Math.min(18, lost), o: { flag: 'okudaira' } }]));
    }
    F.newsDay = true;
    rt.objRemove('sune');
    if (F.holdText) rt.obj('hold', F.holdText, 'main');
    rt.obj('stay', '城を出ず、塀の内で守れ', 'order');
    rt.banner('――二日後', '五月十六日　朝');
    timeSkipGoal(rt, 3.5);   // 時が飛んだので、真ん中に次の目標を短く（K183）
    rt.say('', n ? '――夜のうちに、破られた塀と門を繕った' : '――囲みは解けぬまま、二日が過ぎた', 3.5);
    // 対岸に引き出された強右衛門
    // 11/19 04:55 UTC 持ち主（K285 見せかけの兵は使わない・K281 の数え：二日後の段の百五十秒に本人から三十〜六十m の敵の本物が7人）：
    //   対岸の磔の場を遠い絵の四十人でなく、本物の武田の兵で囲む（磔の柱の左右と後ろに槍の二列・侍二人・鉄砲四。動かず撃たず・的にしない。総がかりで陣へ下がる）
    {
      const list = [];
      for (let i = 0; i < 8; i++) for (let r = 0; r < 2; r++) { const x = 16 + (i < 4 ? -4.5 - i * 1.3 : 4.5 + (i - 4) * 1.3), z = 78.2 + r * 1.4 + Math.abs(i % 4) * 0.15; list.push({ type: 'ashigaru', n: 1, o: { flag: 'takeda', x, z } }); }
      for (let i = 0; i < 6; i++) list.push({ type: 'ashigaru', n: 1, o: { flag: 'takeda', x: 12 + i * 1.6, z: 81.6 } });
      list.push({ type: 'samurai', n: 1, o: { flag: 'takeda', x: 13.4, z: 77.6 } }, { type: 'samurai', n: 1, o: { flag: 'takeda', x: 18.6, z: 77.6 } });
      for (let i = 0; i < 4; i++) list.push({ type: 'gun', n: 1, o: { flag: 'takeda', x: 10 + i * 4, z: 83.2 } });
      F.acrossG = enemyGroup(rt, { faction: 'takeda', name: '磔の場の武田勢', fixed: true, anchor: { x: 16, z: 80 }, facing: Math.PI, order: 'hold', width: 12, aggro: 0, noAI: true, noRout: true, holdFire: true }, list);
      for (const q of F.acrossG.units) { q.noTarget = true; q.heading = Math.PI; }
    }
    // 12/05 06:30 UTC クラウド 長篠城の持ち主（物差し⑥ 初めての人の目：二日後の段の三・五秒〜二十三秒、台詞は「引き立てられて……あれは強右衛門殿じゃ」
    //   「後詰は来るぞ！」と進むのに、対岸には空の磔の柱しか無く、叫ぶ当人が画面のどこにも居なかった）：
    //   磔にされるまでの間、柱の前（城の側）に強右衛門の本物の兵を一人、左右の侍に挟まれて立たせ、磔の時に柱の上の姿と入れ替える
    if (!F.suneBound) {
      const bg = allyGroup(rt, { faction: 'tokugawa', name: '捕らわれの強右衛門', fixed: true, anchor: { x: 16, z: 77.4 }, facing: Math.PI, order: 'hold', width: 1, aggro: 0, noAI: true, noRout: true, holdFire: true },
        [{ type: 'ashigaru', n: 1, o: { name: '鳥居強右衛門', flag: null, hat: 'none', x: 16, z: 77.4 } }]);
      for (const q of bg.units) { q.noTarget = true; q.heading = Math.PI; q.hp = q.maxHp = 9999; q._shinobi = true; }
      F.suneBound = bg;
    }
    if (!F.cross) { F.cross = haritsuke(rt.world, 16, 76.5); rt.scene.add(F.cross.grp); }
    F.cross.grp.visible = true;
    rt.after(23, () => {
      if (F.suneBound) { for (const q of F.suneBound.units) if (q.alive) rt.army.despawn(q); F.suneBound = null; }
      if (F.cross && rt.phase === 'news') { F.cross.body.visible = true; rt.player.cine = { x: 16, z: 77, t: 3 }; }
    });
    rt.after(3.5, () => {
      rt.player.cine = { x: 16, z: 80, t: 3 };
      rt.say('足軽', '宇連川の向こうをご覧あれ！　武田の者に引き立てられて……あれは強右衛門殿じゃ！', 4.5);
      rt.say('奥平信昌', '岡崎まで走り抜き、殿と信長公に会うて戻る途中で、捕らえられたか', 4.5);
      rt.say('', '――「援軍は来ぬ」と城へ告げれば命は助ける。武田方はそう言い含めて、強右衛門を川べりに立たせたという', 6);
      rt.say('鳥居強右衛門', '皆の衆、後詰は来るぞ！　あと二、三日、城を守り抜け！', 5);
      rt.say('', '――強右衛門は、その場で磔にされた', 4);
      rt.say('奥平信昌', '……聞いたな。強右衛門の声を無にするな。後詰が来るまで守るぞ！', 5);
      rt.say('城兵', 'おおおーっ！', 2.5);
    });
    rt.after(26, () => {
      F.mor = Math.min(100, F.mor + 45);
      rt.banner('城兵の士気、大いに上がる', '強右衛門の声が、城を奮い立たせた');
      for (const g of F.allies) g.morale = 100;
      rt.army.celebrate(0);
      sfx('taiko', 0.8);
    });
    // ?k0102pl：総がかりの本人の前の梯子の寄せ（信長で出陣は侍大将の組と二つ）を、ここで作って竹束の陰で待たせる（08:55 の［未］：総がかりで作ると
    //   見える所に湧かせない guardSpawn が坂の下 z-104〜-129 へずらし、塀に着くのが四十〜五十五秒後＝段の頭の五十〜六十秒 本人の前の敵0）
    if (!SH.flip && !K0102PL_OFF) rt.after(4, () => { if (rt.phase !== 'news' || rt.over) return; F.preLad = []; if (rt.G?.lord) this.playerLadder(rt, F.wave, 3, true); this.playerLadder(rt, F.wave, 0, true); });
    rt.after(32, () => this.startFinal(rt));
  },

  // ⑤ 最後の大きな寄せ
  startFinal(rt) {
    const F = rt.flags;
    if (rt.phase === 'final') return;
    rt.setPhase('final');
    F.finalAt = rt.t;
    F.finK0 = rt.stats?.kills || 0;   // 12/27 K1227FK：総がかりで本人が討った数の起こり
    // 12/05 F24（一戦 4〜7 分・d10 の描かずの通し 539・546 秒）：二百五十秒では一戦が九分になった。武田方は百秒（寄せの数・強さは同じ・?d10fast=0 で前）
    F.holdEnd = rt.t + (SH.flip ? (typeof location !== 'undefined' && /[?&]d10fast=0/.test(location.search) ? 250 : 100) : 125);   // K656 K658：d10（武田が寄せる側）は約6分で短い→総がかりを二百五十秒にして後の二つの寄せを足す
    if (F.across) F.across.visible = false;
    if (F.acrossG) { for (const q of F.acrossG.units) if (q.alive) rt.army.despawn(q); F.acrossG = null; }
    if (F.cross) F.cross.grp.visible = false;
    // 西の塀と大手へ先に寄せ、赤備えは少し遅れて東の塀へ
    F.fin = [
      // 11/29 クラウド 長篠城の持ち主（K564・K582）：spawn_scan（携帯の見なし）で 257秒 93ms（この組 23人 48ms＋西の寄せ 19人 18ms を一コマで作る）。
      //   将（小山田昌行）だけその場で作り、兵は一コマ二人ずつ（queue 'rest'・数と並びは同じ）
      takedaGroup(rt, 'gate', { name: '大手への総がかり', anchor: { x: GATE.x, z: -80 }, queue: 'rest' },
        [{ type: 'busho', n: 1, o: { name: '小山田昌行' } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 22 }, { type: 'bow', n: 2 }]),
      // 11/19 持ち主：大手の総がかりの将は大通寺山の陣の小山田昌行（信豊・馬場と同じ山に陣取ったと伝わる。docs/fujin/nagashinojo.md）
      // 11/29 06:45 UTC クラウド 長篠城の持ち主（K564）：大手を一コマ二人にした後の spawn_scan で 227秒 112ms（この組 19人 58ms）。
      //   一の寄せの大手と同じく、侍二人だけその場で作り、足軽と弓は一コマ二人ずつ（数は同じ）
      queuedFoot(rt, takedaGroup(rt, 'w', { name: '北の塀（西）への寄せ', anchor: { x: -26, z: -78 } }, [{ type: 'samurai', n: 2 }]),
        [{ type: 'ashigaru', n: 20 }, { type: 'bow', n: 1 }]),
    ];
    F.masa = F.fin[0].units.find((u) => u.name === '小山田昌行') || null;
    // 11/21 03:50 UTC 持ち主（kaito_now ③「主人公が一人にならない」・描かずの数え：城の本物の味方が始め88 → 二日後43 → 総がかり30〜35 → 勝ちの時26。
    //   大手の内で本人が槍の組の数人とだけ立ち、千を超す寄せ手に対し城兵が見えない）：
    //   史実の城兵は五百。総がかりでは二の丸・本丸の手すきの者が大手へ集まった。生きた城兵が七十に満たなければ、
    //   足りない分（三十まで）を大手の内の二列（門の内七〜九m・幅十二m）に足す。塀の外へは出ず、門を破った寄せ手と斬り合う
    //   （初めの流しで足した二十人が十五秒で皆討たれ、持ち場から十五m 西へ引かれていた → 追う幅を縮め、受ける傷を二・二分の一に）
    {
      const alive = F.allies.reduce((a, g) => a + g.units.filter((q) => q.alive).length, 0);
      const add = Math.min(30, 70 - alive);
      if (add >= 6) {
        F.gateRes = allyGroup(rt, { faction: 'tokugawa', name: '大手の後ろ備え', anchor: { x: GATE2.x, z: IN_Z - 4 }, facing: Math.PI, width: 12, spacing: 1.2, aggro: 8, noRout: true, guard: true, guardSight: 10, guardLeash: 2, seekRange: 10, defMult: 2.2 },
          GRQ ? (GRS ? [] : [{ type: 'samurai', n: 1, o: { flag: 'okudaira' } }]) : [{ type: 'samurai', n: 1, o: { flag: 'okudaira' } }, { type: 'ashigaru', n: add - 1, o: { flag: 'okudaira' } }]);
        // 12/19 23:10 UTC クラウド 長篠城の一時間の持ち主（22:15 の［未］・描かずの探り gr_probe_2207：組頭の侍だけがその場で作られ、本人の目の前に湧かせない guardSpawn で
        //   本丸の南 (5,33) へずらされ、境の塀の本丸の門 GATE2 の東の角 (-1,10) で 306〜349秒止まった。足軽は錨を大手の内へ移した後に一コマ二人ずつ作られ、皆そろって着く）
        //   → 侍も足軽と同じ列の頭に入れ、錨を移した後に大手の内の側で作る（数・姿・持ち場は同じ・?k1219grs=0 で前）
        // 12/12 22:30 UTC クラウド 長篠城の持ち主（重さ・全アカウント最優先）：携帯の見なし spike_probe（籠城 240秒から千二百コマ）で総がかりの始め 256.3秒 74ms（A.addUnit 19ms）。
        //   後ろ備えの足軽（二十余人）を一コマで作っていた → 侍だけその場で、足軽は一コマ二人ずつ（数・並び・持ち場は同じ・?k1212grq=0 で前）
        if (GRQ && rt.army.queueSpawn) rt.army.queueSpawn(F.gateRes, [...(GRS ? [{ type: 'samurai', n: 1, o: { flag: 'okudaira' } }] : []), { type: 'ashigaru', n: add - 1, o: { flag: 'okudaira' } }]);
        else if (GRQ) rt.army.spawn(F.gateRes, [...(GRS ? [{ type: 'samurai', n: 1, o: { flag: 'okudaira' } }] : []), { type: 'ashigaru', n: add - 1, o: { flag: 'okudaira' } }]);
        F.allies.push(F.gateRes);
        F.gateRes.anchor = { x: GATE.x, z: N_Z + 8 };   // 本丸の門の内から出て、大手の内へ駆け付ける（その場に湧かせない）
        rt.say('奥平信昌', '本丸の手すきの者も大手へ回れ！', 3);
      }
    }
    rt.after(24, () => {
      if (rt.phase !== 'final' || F.won) return;
      // 11/29 07:40 UTC クラウド 長篠城の持ち主（K564）：spawn_scan 308秒 120ms（後の組 17〜24人を一コマで作る）→侍と騎馬だけ先に、足軽と鉄砲は一コマ二人ずつ（数は同じ・赤備えの騎馬一は前の馬の割合の分）
      F.fin.push(queuedFoot(rt, takedaGroup(rt, 'e', { name: '赤備えの寄せ', faction: 'akazonae', anchor: { x: 20, z: -80 } }, [{ type: 'samurai', n: 1 }, { type: 'cavalry', n: 1 }]),
        [{ type: 'ashigaru', n: 20 }, { type: 'gun', n: 2 }]));
      backOf(rt, F.fin[2], { flag: 'akazonae', armor: ARMOR.akazonae, kind: 'spear', w: 14, depth: 10, count: 100, seed: 98, stop: inCastle(F.fin[2]) });
      rt.marker('f2', centerOf(F.fin[2]), () => `赤備え・${moraleWord(F.fin[2].morale)}`, { red: true, group: F.fin[2] });
      rt.say('足軽', '東からも来るぞ！　赤備えじゃ！', 2.5);
    });
    this.farPush(rt, 4);
    // 11/29 07:55 UTC クラウド 長篠城の持ち主（K564）：spawn_scan 199秒 172ms（総がかりの始めの一コマに兵の作り35ms と後ろの束・騎馬の塊の作りが重なる）
    //   →後ろの束と騎馬の塊は〇・四秒・〇・八秒後に作る（形・数・置き場は同じ）
    rt.after(0.4, () => { if (rt.phase === 'final' && !F.won) backOf(rt, F.fin[0], { flag: 'takeda', armor: ARMOR.takeda, kind: 'spear', w: 16, depth: 10, count: 110, seed: 97, stop: inCastle(F.fin[0]) }); });
    rt.after(5, () => this.ladderAssault(rt, F.fin[1], -22));
    rt.after(F.preLad && F.preLad.length ? 16 : 28, () => this.playerLadder(rt, F.wave));   // 総がかりでも本人の前の塀へ一つ（?k0102pl：竹束の陰で待たせた組は塀まで六m なので十六秒）
    // 12/05 クラウド 長篠城の持ち主（描かずの流し：二十八秒の梯子の侍大将は運んで掛けて一人ずつ登るので、降りたのは総がかりの百十七秒＝締めの九秒前）：
    //   信長で出陣の時だけ、侍大将の梯子を八秒に本人の前へ掛ける（梯子の一手が一つ増える。城兵の側の数・強さは同じ）
    if (rt.G?.lord && !SH.flip) rt.after(8, () => { if (rt.phase === 'final' && !F.won) this.playerLadder(rt, F.wave, 3); });
    // 11/18 09:40 UTC 持ち主（act bot 4戦とも総がかり百二十五秒の本人の討ち取り 1〜5・一の寄せは 2〜15）：
    //   一の寄せと同じく、本人の前の塀へ間を置いて梯子を重ねる（大将の締めの段で斬り合いが途切れない）
    rt.after(55, () => { if (rt.phase === 'final' && !F.won) this.playerLadder(rt, F.wave, 5); });
    rt.after(85, () => { if (rt.phase === 'final' && !F.won) this.playerLadder(rt, F.wave, -5); });
    rt.after(16, () => this.ladderAssault(rt, F.fin[0], 14));
    // 武田の騎馬の大きな塊：坂の下の原へ押し出し、城を囲む（軽い作り。kaito 0929）
    [[58, -118, 'akazonae', 131], [-60, -124, 'takeda', 132]].forEach(([x, z, f, sd], i) => rt.after(0.8 + i * 0.4, () => { if (rt.phase === 'final' && !F.won) farHost(rt, x, z, 34, 20, 240, Math.atan2(-x, -z), f === 'akazonae' ? ARMOR.akazonae : ARMOR.takeda, f, sd, 'cavalry').advance(14, 10); }));
    rt.after(10, () => { if (rt.phase === 'final' && !F.won) rt.say('奥平信昌', '寄せ手は大手の坂で足が鈍る。坂の中ほどまで引きつけ、狭間から揃えて撃て', 4); });
    // 11/18 クラウド 長篠城の持ち主（act bot 3回とも「斬り合う相手が少なくて退屈」：7〜8分で討ち取り1〜5）：
    //   史実でも総がかりで外郭（瓢曲輪）の塀が破られ、城兵は内で押し返した。塀がまだ一つも破れていなければ、
    //   四十秒で西の梯子の脇の塀を一区画破らせ、寄せ手を塀の内へ入れて槍で斬り合う場を作る（門は残す）
    rt.after(40, () => {
      if (rt.phase !== 'final' || F.won || F.north.some((s) => !s.alive)) return;
      let s = null, bd = Infinity;
      for (const q of F.north) { if (q === F.gate || !q.seg) continue; const d = Math.abs((q.seg[0] + q.seg[2]) / 2 + 17); if (d < bd) { bd = d; s = q; } }
      if (!s) return;
      const mx = (s.seg[0] + s.seg[2]) / 2;
      s.hp = 0; s.alive = false; s.hitFrom = { x: mx, z: N_Z - 4 };
      try { rt.army.structFall(s); } catch (e) { /* 倒す形が無くても進む */ }
      this.onStructDestroyed(rt, s);
      rt.banner('北の塀が破られた', '破れ目で寄せ手を食い止めよ');
      const ws = F.allies && F.allies[1];
      if (ws && ws.count > 0) { ws.anchor = { x: mx, z: N_Z + 5 }; ws.facing = Math.PI; ws.formation = 'line'; ws.width = 6; ws.spacing = 1.5; ws.guardLeash = 4; }
      // 破れ目のすぐ外に控えていた一隊がなだれ込む（遠い寄せ手は鉄砲に削られて破れ目まで来ない事が多い）
      // 11/18 08:05 UTC 持ち主：N_Z-12 は竹束の一列目の上で、置かれた者が竹束を避けて西の井楼の脇 (-36,-42) へ押し出され、行き先を持ったまま立った。竹束と塀の間（塀の外七m）に置く
      const bg = queuedFoot(rt, takedaGroup(rt, 'w', { name: '破れ目への寄せ', anchor: { x: mx, z: N_Z - 7 } }, [{ type: 'samurai', n: 1 }]), [{ type: 'ashigaru', n: 12 }]);
      F.fin.push(bg);
      rt.marker('f1', centerOf(bg), () => `破れ目への寄せ・${moraleWord(bg.morale)}`, { red: true, group: bg });
      rt.army.play('eshout', { x: mx, z: N_Z - 8 }, 1.6);
      rt.say('奥平信昌', '破れ目へ寄せ手がなだれ込むぞ！　槍で押し返せ！', 3.5);
    });
    rt.after(60, () => {
      if (rt.phase !== 'final' || F.won) return;
      F.fin.push(queuedFoot(rt, takedaGroup(rt, 'gate', { name: '新手', anchor: { x: 6, z: -80 } }, [{ type: 'samurai', n: 1, o: { horse: true } }, { type: 'cavalry', n: 4 }]), [{ type: 'ashigaru', n: 16 }]));
      rt.banner('新手', '武田の後続が大手へ');
      rt.say('足軽', '新手じゃ！　大手へ押し寄せてくる！', 2.5);
      for (const fc of F.far) if (fc.v === 2) fc.v = 0;
      this.farPush(rt, 2);
    });
    if (SH.flip) {
      for (const [at, nm, ax, az, nA] of [[105, '二の矢', 24, -92, 16], [170, '三の矢', -30, -92, 18]]) {
        rt.after(at, () => {
          if (rt.phase !== 'final' || F.won) return;
          const g = takedaGroup(rt, 'gate', { name: nm, anchor: { x: ax, z: az } }, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: nA }, { type: 'bow', n: 2 }]);
          F.fin.push(g);
          rt.banner(nm, '武田の寄せは止まらぬ');
          rt.say('武田信豊', '手を緩めるな！　大手の門を破れ！', 3);
          this.farPush(rt, 2);
        });
      }
    }
    sfx('taiko', 1);
    rt.after(0.5, () => sfx('horagai', 1));
    rt.banner('武田の総がかり', '大手門の前で、寄せ手を討ち続けて門を守れ');
    rt.army.play('eshout', { x: GATE.x, z: -60 }, 2.2);
    rt.say('奥平信昌', '武田が総がかりに来るぞ！　後詰の旗が見えるまで、一歩も退くな！', 4);
    F.holdK0 = rt.stats?.kills || 0;
    rt.obj('hold', '大手門の前で門を守れ', 'main');   // 12/05 20:45 UTC 持ち主：札が二行に折れて地図と重なる→一行に（帯の字はそのまま）
    rt.marker('f0', centerOf(F.fin[0]), () => `大手への総がかり・${moraleWord(F.fin[0].morale)}`, { red: true, group: F.fin[0] });
    // 12/12 08:00 UTC クラウド 長篠城の持ち主（描かずの数え・信長で出陣の総がかり 297〜319秒：寄せ手の印 f0〜f2 が一つも出ない間（寄せ手が坂の下で見えない・崩れた）、
    //   ピンが無く、本人は本丸 (9〜21,26〜33) を歩き回り、大手の梯子から降りた寄せ手は本人の六十m 先で城兵に討たれていた）：
    //   寄せ手の印が一つも出ていない間だけ、大手門の内にピンを出す（十m 内に来たら消す・?k1212fg=0 で前）
    if (!SH.flip && !/[?&]k1212fg=0/.test(globalThis.location?.search || '')) {
      const FG = { x: GATE.x, z: N_Z + 5 };
      rt.marker('fg', () => {
        if (F.won || rt.phase !== 'final') return null;
        const me = rt.player?.u;
        if (!me || Math.hypot(me.pos.x - FG.x, me.pos.z - FG.z) < 10) return null;
        for (const m of rt.markers) if ((m.id === 'f0' || m.id === 'f1' || m.id === 'f2') && m.pos()) return null;
        // 本丸（境の塀の南）に居る時は、先に本丸の門へ（塀越しのピンへ真っ直ぐ歩くと境の塀に当たって止まった）
        return me.pos.z > IN_Z + 0.5 && Math.abs(me.pos.x - GATE2.x) > 2.5 ? { x: GATE2.x, z: IN_Z - 1 } : FG;
      }, '大手門の内');
    }
  },

  win(rt) {
    const F = rt.flags;
    if (F.won) return;
    F.won = true;
    // K1497（kaito 12/06）：総がかりの門の守りで本人の討0なら、後詰が来ても勝ちにしない（立つだけの本人が 567秒で勝っていた）。武田の写し（d10）は別。?k1497ng=0 で前
    if (!SH.flip && F.holdK0 != null && (rt.stats?.kills || 0) <= F.holdK0 && !/[?&]k1497ng=0(&|$)/.test(globalThis.location?.search || '')) {
      const text = '持ち場で一人も討たず、味方の備が崩れた';
      rt.objFail('hold'); rt.tracker.main = false;
      rt.banner(text, '');
      rt.finish({ failureReason: text, scriptedEnd: true }, 6);
      return;
    }
    rt.setPhase('end');
    // 11/28 22:50 UTC 持ち主（act bot --mobile 信長で出陣 372秒 end：「山県昌景の備 一・二」が締めの十一秒の間に取っておきの列（fujin_place.js _fjPend）から有海原へ立ち、
    //   すぐ携帯の上限で片付けられて「小勢に一方的に削られた」と数えられた）：囲みを解いて退く締めの段では、新しい布陣の備を立てない（立てて消すだけのコマの山も無くす）
    F._fjPend = []; F._fjNext = [];
    rt.unmark('f0'); rt.unmark('f1'); rt.unmark('f2'); rt.unmark('fg');
    const W = rt.world;
    // 西の山に織田・徳川の後詰の旗
    const DA = (x, z, flag, armor, seed, kind) => farHost(rt, x, z, 30, 14, kind === 'cavalry' ? 150 : 260, Math.atan2(-x, -z), armor, flag, seed, kind).advance(16, 14);
    // 11/29 08:40 UTC 持ち主（spawn_scan 携帯の見なし 364秒 123ms＝締めの一コマに後詰の遠景四つを一度に作る）：一つ目だけその場で、残りは〇・三秒ずつ後に（形・数・置き場は同じ）
    // 12/09 クラウドし K834：西の山の後詰は広げた戦場の所へ（写し NB）
    DA(NB.wx(-135), -70, 'oda', ARMOR.oda, 111, 'spear');
    rt.after(0.3, () => rt.world && DA(NB.wx(-140), -100, 'eiraku', ARMOR.oda, 112, 'cavalry'));
    rt.after(0.6, () => rt.world && DA(NB.wx(-128), -40, 'tokugawa', ARMOR.tokugawa, 113, 'mixed'));
    rt.after(0.9, () => rt.world && DA(NB.wx(-150), -15, 'onri', ARMOR.tokugawa, 114, 'spear'));
    rt.player.cine = { x: NB.wx(-135), z: -60, t: 3 };
    sfx('horagai', 1);
    rt.banner('織田・徳川の後詰の旗が見える！', '西の山に、永楽銭と葵の旗');
    rt.say('足軽', '旗じゃ！　西の山に後詰の旗が見えるぞ！', 3);
    rt.say('奥平信昌', '持ちこたえたぞ！　強右衛門、聞こえるか。後詰は来たぞ！', 4);
    rt.say('', '――武田勢は囲みを解き、設楽原の方へ兵を向けはじめた', 4.5);
    for (const g of F.enemies) { g.noRout = false; g.morale = 0; }
    // 12/24 05:50 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 籠城 643秒 471秒 end★：「梯子の寄せ」五人＝遠い兵・号令 move のまま
    //   武田の陣の裏 (-17,-146) の一つの行き先で一点に重なった）：士気0にしても、歩く号令（move・keepMoveOrder）の組は崩れず同じ行き先へ集まり続けた。
    //   囲みが解けた締めでは、まだ崩れていない武田の組を全部その場で背を向けさせ、組ごとに少しずつ違う向きで北へ散らせる（?k1224end=0 で前）
    if (!/[?&]k1224end=0/.test(globalThis.location?.search || '')) {
      let k = 0;
      for (const g of rt.army.groups) {
        if (g.team !== SH.tak || g.routed || g.isPlayerSquad || !(g.count > 0) || !g.units || g.order === 'flee' || g.order === 'retreat') continue;
        const sx = ((k++ * 0.37) % 1) * 0.9 - 0.45;
        g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; g.fleeDir = { x: sx, z: -1 }; g.fleeSet = true;
        g.dest = null; g.path = null; g.onArrive = null; g.keepMoveOrder = false; g._fjMoving = false;
        for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.atk = null; }
      }
    }
    // 12/05 04:45 UTC クラウド 長篠城の持ち主（act bot --mobile 籠城 366秒 end★★：味方の「遠くの備」五人（号令 attack）が本丸の門の内 (-3,16) で一点に重なり止まる）：
    //   囲みが解けた締めでは城兵は追い討ちに出ない（史実：城の内で後詰を待つ）。かかれのままの城の側の遠くの備は、今いる所で持ち場に就かせる
    for (const g of rt.army.groups) if (g._far && g.team === SH.oda && !g.routed && g.order === 'attack' && g.units) {
      const c = g.center(); if (!c) continue;
      g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.path = null;
      for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.atk = null; }
    }
    for (const fc of F.far) if (fc.v === 1) fc.backAt = rt.t;
    // 北の原の寄せ手も囲みを解いて、背を向けて退く
    F.siege.forEach((m, i) => rt.after(4 + i * 3, () => m.retreat(40, 36)));
    rt.objDone('hold'); rt.objProgress('hold', '');
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; t.special = { label: '長篠城を守り抜いた', pts: 25 }; }, '任務達成・長篠城を守り抜いた');
    if (!F.gateBroken) { rt.objDone('gate'); rt.award((t) => t.side.push('大手門を守った'), '副任務：大手門を守った'); }
    if (!F.outWarned) rt.objDone('stay');
    rt.finish({}, 11);
  },

  update(rt, dt) {
    const F = rt.flags;
    // K564（11/29 09:50 UTC クラウド 長篠城の持ち主）：spawn_scan（iPhone 見なし）で 9秒に 185ms＝本人が北の塀の櫓（-13,-20）に
    //   十八m まで寄った時に櫓の中（床・梯子の間）を組んでいた。北の二つの櫓（本人が登る鉄砲の櫓）は題の札の出ている一コマ目に組んでおく
    if (!F._nakaPre) {
      F._nakaPre = true;
      for (const [x, z] of [[-13, N_Z + 4], [7, N_Z + 4]]) try { nakaPrepare({ __proto__: rt, player: { u: { pos: { x, z } } } }); } catch (e) { console.error(e); }
    }
    nagaGlideTick(rt, dt);
    nagaTabaLod(rt, dt);
    // 01/02 13:25 UTC クラウド 長篠城の一時間の持ち主（1249 信長で出陣：退けた時 w1Done に、組の一人が塀の内（u.inside）か登りの途中だった『梯子の寄せ』は
    //   w1LadBack で外され、残りの四人が塀の外 (20,-34) に order move のまま凪の間立った）：退けた後の九十秒、三秒に一度 w1LadBack をやり直す
    //   （塀の内の者が討たれるか登り終えれば、その組も引く下知に。組を一なめするだけ・数・強さ・出し入れは同じ・?k0102lb2=0 で前）
    if (F.w1Done && !K0102LB2_OFF && rt.t < (F.w1DoneT || 0) + 90 && !(F._lbT > rt.t)) { F._lbT = rt.t + 3; this.w1LadBack(rt); }
    // 12/12 クラウド 長篠城の持ち主（act bot --mobile 籠城 473秒 ★★「馬に乗ろうとしても乗れなかった」6回・押した時 将の馬・距1.4m）：
    //   この戦は徒の籠城（noHorse）だが、共通の空馬（army_combat の K433）は地形の def の noHorse しか見ず、討たれた武田の将の馬が
    //   「乗る」の札を出したまま塀の外に留まった。一秒ごとに、留まる空馬を駆け去る馬に戻す（乗れない馬に札を出さない・?k1212horse=0 で前）
    if (!/[?&]k1212horse=0/.test(globalThis.location?.search || '') && (F._looseT = (F._looseT || 0) - dt) <= 0) {
      F._looseT = 1;
      for (const o of rt.army.looseHorses || []) if (!o.kept && (o.lord || o.tame || o.calm)) {
        o.lord = o.tame = o.calm = undefined; o.stay = 0; o.spd = Math.max(o.spd || 0, 4);
        if (o.h?.userData.horse) o.h.userData.horse.spook = 1;
      }
    }
    if (SH.flip) shGhostTick(rt, dt, this.ghostPin?.(rt), 5);   // K661：d10 は元の本人（城兵）の代わりが持ち場を歩く
    // K564（11/22 12:10 UTC クラウド 長篠城の持ち主）：mem=4 の描かずの数え（携帯の見なし）で 30秒 218・45秒 227・60秒 217 と予算205を越えた（布陣の厚みの備が始めに立った上に大手・北の塀の寄せが足される）。
    //   手取川・関ヶ原と同じく、三秒ごとに本人とカメラから百m 外で待つだけの組の名の無い兵を遠い組から外す。城の中の兵・寄せの前線・名のある将は減らさない。記憶の多い端末とパソコンは今まで通り
    // 11/30 stall_kick 係 Mac（K659）：記憶の量を返さない iPhone の Safari では MEM_BUDGET.real が無く、上の手が一度も効かず mem_budget --mobile の山 264〜287（大河内・小谷と同じ）→ realCapOf の 250 を渡す
    tedoMemCap(rt, dt, realCapOf(rt.def));
    // 12/12 クラウド 長篠城の持ち主（重さ・全アカウント最優先）：携帯の見なし peak_frame で本物の兵の山 305〜307（44〜56秒・上限250）。
    //   囲みの備（布陣の表 ngN0〜N4・keepReal・一組12〜19人）は上の刈り込みが外せず、大手・梯子の寄せが来ると越えたまま残った→
    //   携帯で上限を越えた時だけ、一秒に一度、本人とカメラから九十m 外で画面の外（カメラの後ろか offscreen）の名の無い兵を一組六人まで外す（見ている前では消さない・旗と将は残す）
    if (isTouch && !SH.flip && !(F._ngCapT > rt.t) && !/[?&]k1212ng=0/.test(globalThis.location?.search || '')) {
      F._ngCapT = rt.t + 1;
      let over = -realCapOf(rt.def); for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
      const me = rt.player?.u?.pos, cam = rt.camera?.position;
      if (over > 0 && me) {
        const fx = cam ? me.x - cam.x : 0, fz = cam ? me.z - cam.z : 0;
        for (const g of rt.army.groups) {
          if (over <= 0) break;
          if (!g._fujinRow || g.team === SH.oda || !g.units) continue;
          let n = 0; for (const u of g.units) if (u.alive && !u.gone) n++;
          for (const u of g.units) {
            if (over <= 0 || n <= 6) break;
            if (!u.alive || u.gone || u.name || u.isPlayer || u.mounted || u.stdHeld || u.isStandard || u.type === 'busho' || u.leader || u.isLeader || u.atk || (u.target && u.target.alive)) continue;
            if (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 90 || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 90)) continue;
            if (!(u.offscreen || (cam && (u.pos.x - cam.x) * fx + (u.pos.z - cam.z) * fz < 0))) continue;
            try { rt.army.despawn(u); n--; over--; } catch (e) { /* そのまま */ }
          }
        }
      }
    }
    // 11/21 クラウド17（司令塔）：act bot 305秒・最後の段（final）で大手の外の遠くの備の鉄砲と寄せ手に囲まれて倒れた。深手で三人以上に囲まれたら、近くの味方の組が本人の横へ寄る（敵は弱めない・兵は足さない）
    // 11/21 続き（司令塔：敵は弱めない）：final は深手の手前（命の六割）から、十五秒おきに近くの味方の組を本人の横へ
    if (SH.flip) { /* K661：城兵の本人を助ける所（d10 の本人は寄せ手） */ } else if (rt.phase === 'final') sideGuard(rt, { hp: 0.6, cd: 15 }); else if (rt.phase === 'news') sideGuard(rt);
    // 11/20 クラウド17（kaito_now ③「主人公が一人にならない」・874×402 の写真：大手門の両脇の櫓の下に入ると、肩越しのカメラが櫓の柱と床の中へ
    //   めり込み、柱と天井しか写らなかった）：カメラか本人が櫓の足もと（三・五m 内）で櫓の上の床より低い間は、その櫓を描かない（カメラの形は変えない）
    if (F.yagura && rt.camera) {
      const c = rt.camera.position, q = rt.player?.u?.pos;
      for (const t of F.yagura) {
        if (!t?.mesh) continue;
        const inC = Math.hypot(c.x - t.x, c.z - t.z) < 3.5 && c.y < (t.topY ?? 9) + 0.6;
        const inP = q && Math.hypot(q.x - t.x, q.z - t.z) < 3.5 && q.y < (t.topY ?? 9) - 1;
        const v = !(inC || inP);
        if (t.mesh.visible !== v) t.mesh.visible = v;
      }
    }
    // 12/05 クラウド 長篠城の持ち主（物差し⑥・07:35 の行の次の手）：総がかりで大手の内に立つと、門の外の寄せ手は塀に隠れ、門は打たれても
    //   びくともせず、門の内からは何も起きていない絵だった。門が打たれて命が減った分だけ、扉の上が内へ撓んで戻る（掛矢・丸太で打つ揺れ）
    //   と、本人が四十m 内なら木を打つ音を一秒半に一度まで。形・兵は足さない（扉二枚の傾きだけ）
    if (F.gate && F.gate.alive && F.gate.mesh) {
      const hp = F.gate.hp, prev = F._gateHp ?? hp;
      F._gateHp = hp;
      F._gateSnd = (F._gateSnd || 0) - dt;
      if (hp < prev) {
        F._gateKick = Math.min(1, (F._gateKick || 0) + (prev - hp) / 40);
        const q = rt.player?.u?.pos;
        if (q && F._gateSnd <= 0 && Math.hypot(q.x - GATE.x, q.z - N_Z) < 40) { F._gateSnd = 1.5; sfx('wood', 0.5); }
      }
      const k = F._gateKick || 0;
      if (k > 0.001 || F._gateLean) {
        F._gateKick = Math.max(0, k - dt * 2.5);
        F._gateT = (F._gateT || 0) + dt;
        const lean = k * 0.06 * Math.abs(Math.sin(F._gateT * 9));
        F._gateLean = lean > 0.0005;
        const ls = F.gate.mesh.userData.leaves;
        for (let i = 0; i < ls.length; i++) ls[i].rotation.x = F._gateLean ? -lean * (i ? 0.8 : 1) : 0;   // 12/05 扉は半回りしてあるので、外から叩かれて内へ揺れるのは負の向き
      }
    }
    {
      const q = rt.player.u.pos, at = !rt.over && q.z > N_Z && q.z < N_Z + 6 && q.x > W_X && q.x < E_X && Math.abs(q.x - GATE.x) > 4.6 && !rt.player.cine;   // 大手門の下と脇では上げない（250秒の写真：門の屋根の上から見下ろし、本人が屋根に隠れた）
      // 11/19 06:45 UTC 持ち主（物差し⑥ 215秒 sune の写真 874×402：始めの持ち場に立ったままだと、画面の真ん中が塀の板一面で坂も寄せ手も見えない）：強右衛門の段でも塀ぎわでは上げる（見せ場のカメラ cine の間だけ上げない）
      // 12/05 18:00 UTC クラウド 長篠城の持ち主（物差し⑥・強右衛門の段 240秒の写真 874×402）：搦手から川べりへの崖の細道 (33,44)〜(55,55) では、
      //   後ろの目が崖の肌に寄り、画面の三分の二が崖の土で、行く先の道も川も見えなかった。崖の細道の上（二・五m 内）に居る間は目を一・六m 上げ、道と川を見下ろす
      // 12/05 18:58 UTC クラウド 長篠城の持ち主（物差し⑥ 総がかり 250秒の写真 874×402：大手門の東の脇 (2,-23) では上げず、画面が塀と門の板一面で寄せ手が一人も見えない）：
      //   上げない幅を門の口から八m → 屋根の端（冠木門の幅六・四m の半ばと軒）の四・六m に縮める。門の口と屋根の下では今まで通り上げない
      const cliff = !rt.over && !rt.player.cine && q.z > 41 && distToPolyline(q.x, q.z, SUNE_PATH.slice(1)) < 2.5;
      wallLift += ((at ? 1.8 : cliff ? 1.6 : 0) - wallLift) * Math.min(1, dt * 1.5);
    }
    if (!rt.over && !F.hall.alive && rt.canFailMission()) { this.onStructDestroyed(rt, F.hall); return; }
    // 11/19 07:50 UTC 持ち主：大手の寄せの将（小山田昌行）は門の前で撃たれると手負いで坂の下へ退く（army_think の深手の下がり）。
    //   将が退けば寄せは鈍る：一度だけ、寄せの気を二十落とし、城兵が見て叫ぶ（討たずとも門の前から将を追い返した手応え）
    if (F.masa && !F.masaBack && rt.phase === 'final' && !F.won && !rt.over && F.masa.alive && F.masa.hp < F.masa.maxHp * 0.3) {
      F.masaBack = true;
      const g = F.fin && F.fin[0];
      if (g && g.count > 0) g.morale = Math.max(0, (g.morale || 100) - 20);
      rt.say('足軽', '寄せ手の大将が手負いで退くぞ！　大手の寄せが鈍った！', 3);
    }
    // 12/26 23:10 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 2155 信長で出陣 487秒 end★「武田信豊の備の足軽が塀ごし 塀1・押1 で六秒立つ」）：
    //   十二分まで続く逆寄せの段（end）では塀の根の見張り（wallPoke）が回らず、塀の外の寄せ手が本人の前で立っていた→ end でも回す（?k1226we=0 で前）
    rt.army._nagaEnd = !SH.flip && !K1227MW_OFF && rt.phase === 'end' && !rt.over;
    if ((rt.phase === 'w1' || rt.phase === 'final' || rt.phase === 'end' && !K1226WE_OFF && !rt.over) && (F.pokeT = (F.pokeT || 0) - dt) <= 0) { F.pokeT = 0.4; this.wallPoke(rt); if (!K1212WP_OFF) this.wallPokeAllies(rt); }
    // 12/19 クラウド 長篠城の持ち主：城兵の突き下ろしは、塀の根に寄せ手が取り付く段（一の寄せ・強右衛門の段の寄せ・二日後・総がかり）の全部で
    if (!K1219WD_OFF && (/^(w1|sune|news|final)$/.test(rt.phase) || rt.phase === 'end' && !K1226WE_OFF && !rt.over) && (F.wdT = (F.wdT || 0) - dt) <= 0) { F.wdT = 0.4; this.wallPokeDefenders(rt); }
    const p = shPos(rt);   // K661：d10 では元の本人（城兵）の持ち場
    // 11/19 08:40 UTC 持ち主（act bot 333秒：本人が東の塀の内 (27,0) で「武田信豊の備」に討たれた）：囲みの備（depth.js・hold）に立てた本物の兵（depth_real・_far）は、
    //   十八m に敵が来ると待ちを解いて追い掛ける（depth_reserve engageNear）。大通寺山 (34,-140) から城の内まで百四十m 追って来ていた。
    //   囲みの備は自分からは寄せない（史実：寄せは大手・搦手の手の者）＝陣から五十m より先・塀の内へは追わず、陣へ戻して待たせる
    // 11/21 22:40 UTC 持ち主（K582 携帯の act bot 籠城 148秒 w1：本人が二の丸 (9,-7) で「真田信綱の備 二」の侍60・「武田信豊の備 二」の弓に囲まれ倒れた）：
    //   一秒ごとの引き戻しの間に、共通の engageNear（一・五秒ごと・十八m）が備を又起こし、塀の内へ入った者が本人へ打ち掛かっていた→
    //   〇・四秒ごとに見て、塀の六m 手前から内は引き戻す（起こされた備は、塀の外に敵がいない限り待ちへ戻す）
    if (!(F._farLeashT > rt.t)) {
      F._farLeashT = rt.t + 0.4;
      // 11/28 持ち主（act bot 足軽 87秒 w1 で本人が二の丸 (3,9) で「真田信綱の備 二」に討たれた・2回に1回）：布陣の表の囲みの塊（fujin_layout.js nagashinojo の ngN0〜N4・_fujinRow）は
      //   _far の印が無く、段で起こされ（fujin_wake.js K457「かかれ」）百二十秒には真田・馬場・信豊の塊 百人余りが塀の内に入っていた。
      //   起きて寄せるのは残し（K457）、塀の六m 手前から内へは入れない＝持ち場を塀の外へ出し、内へ入った者は塀の外へ戻す（寄せは梯子と大手の組だけ・docs/fujin/nagashinojo.md）
      for (const g of rt.army.groups) {
        if (g._fujinRow && !g._far && g.team !== SH.oda && !g.routed && g.units) {
          const out = (x, z) => { const dN = z - (N_Z - 12), dS = (S_Z + 12) - z, dW = x - (W_X - 12), dE = (E_X + 12) - x, m = Math.min(dN, dS, dW, dE);
            return m === dN ? { x, z: N_Z - 12 } : m === dS ? { x, z: S_Z + 12 } : m === dW ? { x: W_X - 12, z } : { x: E_X + 12, z }; };
          if (g.anchor && insideCastle(g.anchor.x, g.anchor.z, 6)) { const q = out(g.anchor.x, g.anchor.z); g.anchor.x = q.x; g.anchor.z = q.z; g.dest = null; g.path = null; }
          for (const u of g.units) if (u.alive && !u.gone && insideCastle(u.pos.x, u.pos.z, 6)) { u.target = null; u.atk = null; u.moveTo = out(u.pos.x, u.pos.z); u.aiT = 4; }
          continue;
        }
        // 11/29 08:30 UTC 持ち主（act bot --mobile 籠城 201秒★★：味方の「遠くの備」五人（hold）が本丸の館の西 (-20,29) で一点に重なり止まる）：
        //   共通の待つ備・前を埋める備の持ち場が館（半径四・八m）・蔵（三・二m）の当たりに掛かると、並びの者が当たりの縁に押し付けられて固まる→
        //   城の側の _far の備は、持ち場を館から九m・蔵から七m の外へ出す（数・向きは同じ）
        if (g._far && g.team === SH.oda && !g.routed && g.anchor && g.units) {
          // 12/05 07:50 UTC クラウド 長篠城の持ち主：act bot --mobile 籠城 206秒（sune）で同じ★★が館の西 (-20,29)（館から六・三m）でまた出た。持ち場は九m に出ても並びの両端が館の縁に掛かる→館は十二m に
          for (const [S0, rr] of [[HALL, 12], [KURA, 7]]) {
            const dx = g.anchor.x - S0.x, dz = g.anchor.z - S0.z, d = Math.hypot(dx, dz);
            if (d >= rr) continue;
            const k = d > 0.1 ? rr / d : 0, nx = d > 0.1 ? S0.x + dx * k : S0.x - rr, nz = d > 0.1 ? S0.z + dz * k : S0.z;
            const ox = nx - g.anchor.x, oz = nz - g.anchor.z; g.anchor.x = nx; g.anchor.z = nz; if (g.dest) { g.dest.x += ox; g.dest.z += oz; }
            for (const u of g.units) if (u.alive && !u.gone && u.moveTo) { u.moveTo.x += ox; u.moveTo.z += oz; }
          }
          // 12/05 05:40 UTC クラウド 長篠城の持ち主（act bot --mobile 籠城 216〜276秒：味方の「遠くの備」五人が号令 attack のまま本丸 (-5,27) で六十秒立ち尽くす・着いて待つ）：
          //   かかれのまま八秒動かない城の側の遠くの備は、総がかりなら大手の内（門の内十m）の持ち場へ回し、ほかの段は今いる所で持ち場に就かせる（数は同じ）
          if (g.order === 'attack') {
            const c = g.center();
            if (c) {
              if (!g._nsP || Math.hypot(c.x - g._nsP.x, c.z - g._nsP.z) > 1.5) { g._nsP = { x: c.x, z: c.z }; g._nsT = rt.t; }
              else if (rt.t - g._nsT > 8) {
                const toOte = rt.phase === 'final' && !F.won;
                const a = toOte ? { x: GATE.x + ((g.id || 0) % 5 - 2) * 3, z: N_Z + 10 } : { x: c.x, z: c.z };
                g.order = 'hold'; g.anchor = a; g.dest = null; g.path = null; g._nsP = null;
                for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.atk = null; }
              }
            }
          }
          continue;
        }
        if (!g._far || g.team === SH.oda || g.routed || !g.anchor || !g.units) continue;
        let back = false;
        for (const u of g.units) {
          if (!u.alive || u.gone) continue;
          const inWall = u.pos.x > W_X - 6 && u.pos.x < E_X + 6 && u.pos.z > N_Z - 6 && u.pos.z < S_Z + 6;
          if (inWall || Math.hypot(u.pos.x - g.anchor.x, u.pos.z - g.anchor.z) > 50) { back = true; u.target = null; u.atk = null; u.moveTo = { x: g.anchor.x, z: g.anchor.z }; u.aiT = 4; }
        }
        if (!back && !g.stay) {   // 起こされた備：起こした敵が皆塀の内（塀ぎわの城兵）なら待ちへ戻す
          const c = g.center(); let out = false;
          if (c) for (const e of rt.army.units) { if (!e.alive || e.gone || e.team !== SH.oda || e.civ || e.isStruct || insideCastle(e.pos.x, e.pos.z, 6)) continue; if (Math.abs(e.pos.x - c.x) < 20 && Math.abs(e.pos.z - c.z) < 20) { out = true; break; } }
          if (!out) back = true;
        }
        if (back && !g.stay) { g.stay = true; g.order = 'hold'; g.aggro = 15; g.seekRange = 16; g.dest = null; g.path = null; }
      }
    }
    // 11/21 22:50 UTC 持ち主（携帯の act bot 信長で出陣 306秒 final★★：「行軍の列」十八人が号令 attack のまま二の丸 (18,-10) で一点に重なった）：
    //   進軍の飾りの列（march_open.js・狙われず斬り合わない）が総がかりの「かかれ」に拾われ、斬れない相手へ寄って固まった→
    //   着いた後は持ち場で待たせ続ける。寄せが来てからは、列の誰もが本人の七十m の外なら外す（関ヶ原・真田丸と同じ手。携帯の数の枠を空ける）
    // 11/22 08:40 UTC 持ち主（携帯の act bot 信長で出陣 221秒 sune★★：本人の鉄砲の組七十一人が号令 follow に戻り、本人に付いて搦手の崖の細道を下り (30,33) で一点に重なった）：
    //   夕暮れ〜二日後の段は、大きな組は本人に付いて城の外へ出ず、北の塀の内の並びで待つ（w1 と同じ持ち場）
    if (!SH.flip && (rt.phase === 'sune' || rt.phase === 'news') && !(F._sqHoldT > rt.t)) {
      F._sqHoldT = rt.t + 1;
      for (const g of rt.army.groups) if (g.isPlayerSquad && g.order === 'follow' && g.count > 12) {
        g.order = 'hold'; g.anchor = { x: -8, z: N_Z + 9 }; g.facing = Math.PI; g.formation = 'line'; g.width = Math.min(Math.max(g.width || 0, 22), 34);
        if (g.isGun) { g.ranks = Math.max(g.ranks || 2, Math.ceil(g.count / 22)); g.rankSpacing = Math.max(g.rankSpacing || 1, 1.5); g._heldByCmd = rt.t; }
      }
    }
    const mg = F.marchG;
    if (mg && !F._mgOff && rt.phase !== 'intro' && (F._mgT = (F._mgT || 0) - dt) <= 0) {
      F._mgT = 1;
      const us = (mg.units || []).filter((u) => u.alive && !u.gone);
      if (!us.length) F._mgOff = true;
      else if (F.wave && !us.some((u) => Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 70)) { for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } F._mgOff = true; }
      // 11/22 08:30 UTC 持ち主（携帯の act bot 信長で出陣 271秒 news★★：列が道の終わりに着かぬまま九十秒の掛け直しが切れ、
      //   着いた印が無いので attack を拾い (10,-4) で十八人が一点に重なった）→九十秒を過ぎたら、着いていなくてもその場で槍の並びに止める
      else if ((mg._marchDone || rt.t > 90) && mg.order !== 'hold') {
        if (!mg._marchDone) { const c = mg.center?.(); if (c && mg.anchor) { mg.anchor.x = c.x; mg.anchor.z = c.z; } mg._marchDone = true; mg.formation = 'yari'; mg.yariRanks = 3; }
        mg.order = 'hold'; mg.dest = null; mg.path = null; for (const u of us) { u.target = null; u.atk = null; } }
      // 12/12 05:40 UTC クラウド 長篠城の持ち主（act bot --mobile 信長で出陣 50秒 w1★★：行軍の列五人が号令 path のまま城の内 (-1,10) で
      //   一点に重なり止まった・行き先24m・遠い兵）：道の途中で列の真ん中が四秒続けて〇・六m も動かなければ、その場を持ち場に槍の並びで止める
      //   （九十秒を待たない。重なりは下の _gunSepT の輪で持ち場へほどく。?k1212mg=0 で前）
      else if (mg.order === 'path' && !mg._marchDone && rt.t > 15 && !/[?&]k1212mg=0/.test(globalThis.location?.search || '')) {
        const c = mg.center?.(), lc = F._mgLC;
        // 12/20 クラウド 長篠城の一時間の持ち主：城主の話（brief）の間は兵の時（army.time）が止まり列も歩かない。それを「止まった」と数え、
        //   十九秒に本丸の南で歩き出す前に槍の並びで止めていた（描かずの探り _naga_march_probe.mjs）。兵の時が進んだ秒だけ数える（?k1220mi=0 で前）
        const aT = rt.army.time, frozen = /[?&]k1220mi=1/.test(globalThis.location?.search || '') && !(aT > (F._mgAT ?? -1) + 0.5);
        F._mgAT = aT;
        if (c && !frozen) {
          F._mgStuck = lc && Math.hypot(c.x - lc.x, c.z - lc.z) < 0.6 ? (F._mgStuck || 0) + 1 : 0; F._mgLC = { x: c.x, z: c.z };
          if (F._mgStuck >= 4) {
            if (mg.anchor) { mg.anchor.x = c.x; mg.anchor.z = c.z; }
            mg._marchDone = true; mg.formation = 'yari'; mg.yariRanks = 3; mg.order = 'hold'; mg.dest = null; mg.path = null;
            for (const u of us) { u.target = null; u.atk = null; u.moveTo = null; }
          }
        }
      }
    }
    // 12/20 クラウド 長篠城の一時間の持ち主（描かずの探り _naga_march_probe.mjs：本丸の門を通る道にした後も、寄せが来て列の多くが外された後の
    //   遅れた二人が、錨が門を越えた所で持ち場へ真っすぐ向かい、境の塀の南の面 (-9〜-11,11) に押し当たって止まった）：
    //   列の錨が塀の北にあり、兵が塀の南の面に付いて門の外れにいる間は、一秒に一度、門の方へ横に一・二m ずつ寄せ、門の幅に入ったら塀の北へ抜く（見えている近くの兵は動かさない・?k1220mi=0 で前）
    if (mg && !F._mgOff && mg.anchor && mg.anchor.z < IN_Z - 2 && !(F._mgGateT > rt.t) && /[?&]k1220mi=1/.test(globalThis.location?.search || '')) {
      F._mgGateT = rt.t + 1;
      for (const u of mg.units) {
        if (!u.alive || u.gone || u.pos.z < IN_Z - 0.5 || u.pos.z > IN_Z + 2.5) continue;
        const dm = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
        if (dm < 30 || !(u.offscreen || dm > 45)) continue;
        // 門の外れなら門の方へ横に、門の幅の内に入ったら塀の北へ抜ける
        const inGate = Math.abs(u.pos.x - GATE2.x) < 2;
        const nx = inGate ? u.pos.x : u.pos.x + Math.sign(GATE2.x - u.pos.x) * Math.min(1.2, Math.abs(GATE2.x - u.pos.x)), nz = inGate ? IN_Z - 1.5 : u.pos.z;
        if (rt.world.walkable?.(nx, nz) === false) continue;
        u.pos.x = nx; u.pos.z = nz; u.pos.y = rt.world.heightAt(nx, nz); u.mesh?.position.copy(u.pos); u.moveTo = null;
      }
    }
    seiroFire(rt, F, dt);
    // 11/18 14:58 UTC 持ち主（act bot 信長で出陣 66秒・156秒：本人の鉄砲の組七十余人が塀の内 (-13〜-16,-15) で重なり三十余組・
    //   遠くの軽い兵（qualityAbstract）で行き先無し）：本人から見えない所（三十歩より遠く、画面の外か四十五歩より遠く）で
    //   〇・四五m 内に仲間が重なった鉄砲は、一秒に一度、組の並びの持ち場（塀の内に限る）の方へ二・五m ずつ寄せる
    if (!(F._gunSepT > rt.t)) {
      F._gunSepT = rt.t + 1;
      for (const g of rt.army.groups) {
        // 11/18 15:58 UTC 持ち主（act bot final 356秒：塀に付いて守る東の槍の組5人＝皆遠い兵が塀ぎわ (23,-24) で重なる★★）：塀に付く組（wallGuard）も同じに寄せる
        // 12/12 クラウド 長篠城の持ち主（act bot --mobile 籠城 106秒 w1★：「行軍の列」十八人（皆遠くの軽い兵 qualityAbstract）が槍の並びで待つ所 (-6,9) で一点に重なり二十九組）：
        //   着いて待つ行軍の列も同じに寄せる（見えている近くの兵は動かさない・一度に二・五m まで）。列の持ち場は塀の外にもあるので塀の線では切らない（?k1212mg=0 で前）
        const isMg = !SH.flip && g === F.marchG && g._marchDone && !/[?&]k1212mg=0/.test(globalThis.location?.search || '');
        // 12/12 06:58 UTC クラウド 長篠城の持ち主（act bot --mobile 籠城 301秒 final★★：奥平信昌の本陣十四人（遠い兵 qualityAbstract8）が (-5,3) で重なり十組）：
        //   本陣（F.oku）も同じに寄せる（見えている近くの兵は動かさない・一度に二・五m まで・?k1212oku=0 で前）
        //   信長で出陣 316秒 final★★（大手の後ろ備え 十五人・qualityAbstract6 が (-4,1) で重なり十二組）も同じ守りの備（guard）なので、城の内の本陣と後ろ備えを入れる
        const isOku = !SH.flip && (g === F.oku?.group || g.name === '奥平信昌' || g === F.gateRes) && !/[?&]k1212oku=0/.test(globalThis.location?.search || '');
        // 12/19 12:40 UTC クラウド 長篠城の持ち主（act bot --mobile 0920 籠城 166秒 sune★★：本人の組「槍の組」五人〔組頭1・足軽3・弓1・皆遠い兵 qualityAbstract〕が
        //   号令 hold のまま北の塀ぎわ (24,-24) で一点に重なった。本人の組は共通の散らし〔depth_reserve.js holdUnstack〕から外れ、ここも鉄砲の組だけだった）：
        //   本人が強右衛門と搦手へ行っている間に塀ぎわで待つ本人の組（鉄砲でない小さな組）も同じに寄せる。持ち場が塀の外なら塀の内で横へ一m ずつほどく（?k1219ps=0 で前）
        const isPs = !SH.flip && g.isPlayerSquad && !g.isGun && !/[?&]k1219ps=0/.test(globalThis.location?.search || '');
        if (!(!SH.flip && g.isPlayerSquad && g.isGun || g.wallGuard || isMg || isOku || isPs) || g.order !== 'hold' || !g.slotPos) continue;
        const zMin = isMg ? -1e9 : g.wallGuard || isPs ? N_Z + 1 : N_Z + 2;
        const us = g.units.filter((u) => u.alive && !u.fleeing && !u.atk && !u.climb);
        for (let i = 0; i < us.length; i++) {
          const u = us[i];
          const dm = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
          if (dm < 30 || !(u.offscreen || dm > 45)) continue;
          let hit = false;
          for (let j = 0; j < us.length && !hit; j++) if (j !== i && Math.abs(us[j].pos.x - u.pos.x) < 0.45 && Math.hypot(us[j].pos.x - u.pos.x, us[j].pos.z - u.pos.z) < 0.45) hit = true;
          if (!hit) continue;
          let q = g.slotPos(u.slot, g.initial);
          if (isPs && (!q || q.z < zMin || Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < 0.5)) q = { x: u.pos.x + (i % 2 ? 1 : -1) * (1 + (i >> 1) * 0.5), z: Math.max(u.pos.z, zMin + 0.3) };
          if (!q || q.z < zMin || Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < 0.5 || rt.world.walkable?.(q.x, q.z) === false) continue;
          // 一度に二・五m まで（一息で飛ばさない。kizugawa と同じ）
          const dq = Math.hypot(q.x - u.pos.x, q.z - u.pos.z), k = Math.min(1, 2.5 / dq);
          const nx = u.pos.x + (q.x - u.pos.x) * k, nz = u.pos.z + (q.z - u.pos.z) * k;
          if (nz < zMin || rt.world.walkable?.(nx, nz) === false) continue;
          u.pos.x = nx; u.pos.z = nz; u.pos.y = rt.world.heightAt(nx, nz);
          if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
        }
      }
      // 12/12 09:20 UTC クラウド 長篠城の持ち主（act bot --mobile 信長で出陣 186秒 sune★★：布陣の表の「小山田昌行の総がかりの後ろ 一」十五人
      //   （皆遠い兵 qualityAbstract・号令 attack）が閉じた大手の前 (-4,-25) で塀に押し付けられ一点に重なり二十組）：
      //   寄せ手の布陣の組（_fujinRow）で、外の塀の外側六m 内に押し付けられて仲間と〇・四五m 内に重なった遠い兵（本人から見えない）だけ、
      //   塀に沿って横へ散らし一m 坂下へ戻す（一度に二・五m まで・塀や柵を越えない・数と行き先は変えない・?k1212fs=0 で前）
      if (!SH.flip && !/[?&]k1212fs=0/.test(globalThis.location?.search || '')) {
        const A = rt.army;
        // 12/23 16:20 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 籠城 211秒 sune★★：布陣の表の「一条信龍の備 二」六人〔皆遠い兵 qualityAbstract・号令 attack・行き先無〕が
        //   塀の外九m の竹束の陰 (-12,-33) で一点に重なり四組）：塀の外六m までだった帯を十二m（竹束の一列目の後ろ）まで広げる（坂下へ戻すのも十二m まで・?k1223fs=0 で前）
        const FSD = /[?&]k1223fs=0/.test(globalThis.location?.search || '') ? 6 : 12;
        for (const g of A.groups) {
          if (!g._fujinRow || g.team === SH.oda || !g.units) continue;
          const us = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.atk && !u.climb && !u.perch && u.pos.z > N_Z - FSD && u.pos.z < N_Z + 0.5);
          for (let i = 0; i < us.length; i++) {
            const u = us[i];
            const dm = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
            if (dm < 30 || !(u.offscreen || dm > 45)) continue;
            let hit = false;
            for (let j = 0; j < us.length && !hit; j++) if (j !== i && Math.abs(us[j].pos.x - u.pos.x) < 0.45 && Math.hypot(us[j].pos.x - u.pos.x, us[j].pos.z - u.pos.z) < 0.45) hit = true;
            if (!hit) continue;
            const nx = Math.max(W_X - 6, Math.min(E_X + 6, u.pos.x + ((u.id % 7) - 3) * 0.8)), nz = Math.max(N_Z - FSD, u.pos.z - 1);
            if (rt.world.walkable?.(nx, nz) === false) continue;
            const q = { x: nx, z: nz };
            if (A.wallBetween && A.wallBetween(u.pos, -1, q)) continue;
            u.pos.x = nx; u.pos.z = nz; u.pos.y = rt.world.heightAt(nx, nz);
            if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
            if (u.mv) { u.mv.x = 0; u.mv.z = 0; }
            u._cpx = nx; u._cpz = nz;
          }
        }
      }
    }
    // 一斉射：総がかりの先手が大手の坂の中ほど（塀から十八間ほど）まで来たら、狭間の鉄砲が揃えて放つ（kaito 0929）
    if (rt.phase === 'final' && !F.finVol && F.fin && F.fin[0] && !gone(F.fin[0]) && F.fin[0].center().z > N_Z - 34) {
      F.finVol = true;
      volley(rt, F.allies.filter((g) => g.isGun || g.units.some((u) => u.type === 'gun')), { self: SH.oda, who: '奥平信昌', wait: 2.6, line: '狭間の鉄砲、放てぇっ！', banner: ['一斉射', '狭間の鉄砲が、坂を上る寄せ手へ揃えて放つ'], r: 70, hit: 24 });
    }
    // 遠くの後続：坂の下まで押し出し、しばらく留まってから背を向けて引く
    for (const fc of F.far) {
      if (fc.v === 1 && rt.t > fc.backAt) { fc.v = -1; fc.m.retreat(70, 18); fc.hideAt = rt.t + 18; }
      else if (fc.v === -1 && rt.t > fc.hideAt) { fc.v = 2; fc.m.visible = false; }
    }
    backTick(rt);
    // 梯子（束23）：運び→掛け→登りを進め、足もとに着いた寄せ手を登らせる
    updateLadders(rt.army, dt);
    for (const job of F.ladders) {
      const l = job.ladder;
      if (!l || !ladderAlive(l)) continue;
      // 12/05 クラウド 長篠城の持ち主（描かずの流し：降りた侍大将が塀の内二m (8,-22) から同じ梯子の足もと二・四m に入り、内から登り直して外へ戻った）：降りた者（inside）は登らせない
      // 12/05 12:40 UTC クラウド 長篠城の持ち主（描かずの流し 信長で出陣：強右衛門の段 120〜210秒に囲みの備（布陣の塊 _fujinRow・真田・馬場・一条・信豊）の兵が
      //   塀の六m 手前の引き戻しの前に梯子の足もと二・四m へ入り、百人余りが梯子で塀の内へ降り続けた＝寄せは梯子と大手の組だけ（docs/fujin/nagashinojo.md）に背く）：囲みの備は登らせない
      rt.army.forNear(l.x, l.z, 2.4, (u) => { if (u.alive && u.team === SH.tak && !u.climb && !u.inside && !u.isStruct && !u.isPlayer && !(u.group && (u.group._fujinRow || u.group._far))) startClimb(u, l); });
    }
    // 12/05 クラウド 長篠城の持ち主（描かずの流し：信長で出陣の総がかりの侍大将は塀の下 (-10,-25) まで来て、梯子を登らずに坂へ戻った。
    //   名のある将は列の外を歩くので梯子の足もと二・四m に入らない）：梯子が掛かったら、塀の外三十m の内にいる侍大将を足もとへ歩かせる
    {
      const bu = F.finBossU, l = F.finBossJob?.ladder;
      //   降りた後は組が討たれても坂の味方の後ろへ戻らず（noLone）、二十五m の内の本人へ打ち掛かり続ける（一騎打ちは army_think の十六歩の挑み）
      const me = rt.player?.u;
      // 12/05 13:40 UTC クラウド 長篠城の持ち主（act bot 信長で出陣 279秒 final：「崩れた部隊が、また戦っている（梯子の寄せ・号令 flee）」2回）：
      //   梯子の寄せが崩れて背を向けるまでの間（routStep の routIn）も、ここが毎コマ侍大将の相手を本人へ付け直していた→組が崩れたら付け直さず、一緒に退かせる
      if (bu && (!bu.alive || bu.fleeing || bu.group?.routed && !bu.lastStand)) F.finBossU = null;
      else if (bu && bu.inside) { if (me && me.alive && bu.target !== me && !bu.climb && Math.hypot(me.pos.x - bu.pos.x, me.pos.z - bu.pos.z) < 25) { bu.target = me; bu.aiT = Math.max(bu.aiT || 0, 1); } }
      else if (bu && !bu.climb && l && ladderAlive(l) && !bu.fleeing) {
        const dx = l.x - bu.pos.x, dz = l.z - bu.pos.z, d = Math.hypot(dx, dz);
        if (d < 30 && d > 1.6) { const sp = (bu.speed || 2.3) * dt; bu.pos.x += dx / d * sp; bu.pos.z += dz / d * sp; bu.pos.y = rt.world.heightAt(bu.pos.x, bu.pos.z); bu.heading = Math.atan2(dx, dz); if (bu.mv) { bu.mv.x = 0; bu.mv.z = 0; } }
      }
    }
    // 大将は深手で退いたら、持ち場の奥で手当てを続ける。
    guardRecover(rt, F.oku, dt, {
      line: ['奥平信昌', '……退くぞ。手当てをする間、持ちこたえよ'],
      backLine: ['奥平信昌', 'もう良い、前へ出る'],
    });
    // 11/21 持ち主 K564：命の棒へ渡す並びを毎コマ new しない（使い回す）
    if (F.hpBars) { const hl = F._hpList || (F._hpList = []); hl.length = 0; for (const g of F.allies) hl.push(g); for (const g of F.enemies) hl.push(g); F.hpBars.update(hl); }
    // 城兵の士気：強さに効く
    for (const g of F.allies) g.dmgMult = 0.8 + F.mor / 200;
    const hallPct = Math.round(F.hall.hp / F.hall.maxHp * 100);
    const gatePct = Math.round(F.gate.hp / F.gate.maxHp * 100);
    // 12/12 クラウド 長篠城の持ち主（重さ・全アカウント最優先）：任務の下の字を毎コマ組んで objProgress（正規表現七つ）へ渡していた→
    //   字が変わった時と一秒ごとだけ渡す（同じ字なら同じ表示。字は前と同じ）
    const progOnce = (id, str) => { const c = F._progC || (F._progC = {}), e = c[id]; if (e && e.s === str && rt.t - e.t < 1) return; c[id] = { s: str, t: rt.t }; rt.objProgress(id, str); };
    const status = `城兵の士気 ${moraleWord(F.mor)}・大手門 ${F.gate.alive ? gatePct + '%' : '破られた'}・館 ${hallPct}%`;
    if (rt.phase === 'final' && !F.won) {
      const left = Math.max(0, Math.ceil(F.holdEnd - rt.t));
      const fkNeed = 8 - ((rt.stats?.kills || 0) - (F.finK0 || 0));
      progOnce('hold', F.fkT0 != null && fkNeed > 0 ? `寄せ手をあと ${fkNeed} 人・${status}` : `残り ${left}秒・${status}`);
      // 寄せ手が早く崩れたら：時が残っていれば三の手、残り少なければ後詰の旗を早める（何もない待ちを作らない）
      if (F.fin.length >= 3 && F.fin.every(gone) && !F.lastPush) {
        F.lastPush = true;
        if (left > 50) {
          F.pushPending = true;
          rt.after(6, () => {
            F.pushPending = false;
            if (F.won) return;
            // 11/29 06:50 UTC クラウド 長篠城の持ち主（K564）：spawn_scan 271秒 117ms（この組 17人 70ms を一コマ）→侍だけ先に、足軽と弓は一コマ二人ずつ
            const g = queuedFoot(rt, takedaGroup(rt, 'w', { name: '三の手', anchor: { x: -14, z: -96 } }, [{ type: 'samurai', n: 1 }]), [{ type: 'ashigaru', n: 15 }, { type: 'bow', n: 1 }]);
            F.fin.push(g);
            rt.banner('三の手', '武田はなおも寄せてくる');
            rt.say('奥平信昌', 'まだ来るか……！　槍を立てよ、あと一息じゃ！', 3);
            this.farPush(rt, 2);
          });
        }
      } else if (F.lastPush && !F.pushPending && F.fin.every(gone) && left > 15 && !F.shortened) {
        F.shortened = true;
        F.holdEnd = rt.t + 15;
        rt.say('足軽', '武田が引いていく……？　西の山を見よ！', 3);
      }
      // 12/27 12:50 UTC クラウド 長篠城の一時間の持ち主（K1497・kaito 12/06「任務は本人がやらないと進まない」）：act bot 八本で総がかりの百二十五秒に
      //   本人の討 1〜26（1116 籠城は 討1）でも、時が尽きれば「門を守れ」が済になっていた（帯は「寄せ手を討ち続けて門を守れ」）。
      //   本人が総がかりで八人討つまでは締めず、十五秒ずつ延ばして本人の前の塀へ梯子の寄せを掛ける。延ばすのは最長九十秒（詰まって終わらない事を作らない）。
      //   d10（武田の本人）は別。?k1227fk=0 で前（docs/specs/nagashinojo_fk_1227.md）
      // 12/28 10:50 UTC クラウド 長篠城の一時間の持ち主（?k1228fl の後の act bot 1006・1014・1019 の五遊び：延ばしを使ったのは四つ・三十〜九十秒。
      //   梯子は掛けてから本人の前の塀に着くまで三十秒ほどかかり、延ばしの初めの十五秒は本人の前に敵が来ない）：本人が八人に届いていない時だけ、
      //   延ばしの初めの梯子を締めの二十秒前に掛ける（数・強さ・最長九十秒・本人の刃は同じ。崩れず・刃四割は ?k1228fl と同じ）。?k1228fe=0 で前
      if (!K1228FE_OFF && !F.fkPre && left > 0 && left <= 20 && !SH.flip && !K1227FK_OFF && fkNeed > 0 && F.fkT0 == null) {
        F.fkPre = true;
        this.playerLadder(rt, F.wave, -4);
        if (!K1228FL_OFF) this.fkFlTag(rt);
      }
      if (left <= 0) {
        if (!SH.flip && !K1227FK_OFF && fkNeed > 0 && rt.t - (F.fkT0 ?? rt.t) < 90) {
          if (F.fkT0 == null) { F.fkT0 = rt.t; rt.say('奥平信昌', 'まだ寄せ手が塀に取り付いておる！　討ち払うまで門を離れるな！', 3.5); }
          F.holdEnd = rt.t + 15;
          F.fkN = (F.fkN || 0) + 1;
          this.playerLadder(rt, F.wave, F.fkN % 2 ? 4 : -4);
          // 12/28 10:05 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 0945・0956 の六遊びのうち三つで、延ばしの九十秒を使い切っても本人の討5〜7＝八人に届かず時で締まった。
          //   POSLOG 0956：延ばしの間、本人の二十五m 内の『梯子の寄せ』は flee（逃）が多く、敵1〜3人）：延ばしで掛けた梯子の寄せは崩れず（noRout）、本人でない者の刃は四割だけ受ける
          //   （一の寄せの ?k1226w1 と同じ共通の takeNonPlayer）。数・強さ・本人の刃・最長九十秒は同じ・?k1228fl=0 で前
          if (!K1228FL_OFF) this.fkFlTag(rt);
        } else this.win(rt);
      }
      if (F._fkFl && rt.t >= (F._fkFlT || 0)) { F._fkFlT = rt.t + 1; for (const g of F._fkFl) for (const u of g.units || []) if (u.alive && u.takeNonPlayer == null) u.takeNonPlayer = 0.4; }
    } else if (!F.won) progOnce('hold', status);
    if (hallPct < 50 && !F.hallWarn) { F.hallWarn = true; rt.bark('本丸の館が危ない！　中に入った敵を討て', true); }
    // 寄せが長引いたら、残った者は退く（どこかで詰まらないように）
    for (const g of F.enemies) {
      if (gone(g) || g === F.watch) continue;
      const age = rt.t - (g.bornT || 0);
      // 12/12 クラウド 長篠城の持ち主（重さ・kaito 12/12 最優先）：毎コマ寄せの組ごとに filter で配列を作っていたのを、一度の輪で数えるだけに（中身の判じ方は同じ）
      let nLive = 0, allShoot = true, allLow = true;
      for (const u of g.units) { if (!u.alive) continue; nLive++; if (u.type !== 'bow' && u.type !== 'gun') allShoot = false; if (!(u.pos.z < N_Z - 35)) allLow = false; }
      if ((age > 110 && nLive <= 4) || (age > 80 && allShoot) || age > 190) { g.noRout = false; g.morale = 0; }
      // 11/19 08:00 UTC 持ち主（描かずの測り：総がかりの80秒目から、将の退いた大手の寄せ九〜十四人が坂の下 (−4,−98) に留まり、
      //   崩れも寄せもせず、本人の二十m 内に敵が一人もいない四十秒が続いた。崩れていないので三の手も後詰の旗も早まらなかった）：
      //   総がかりの寄せで、生きた者が皆塀から三十五m より下にいる時が十秒続けば崩れたとみなす（三の手・後詰の旗の早めへ渡す）
      if (rt.phase === 'final' && (F.fin || []).includes(g) && age > 50 && nLive && allLow) {
        // 頭（侍・将）が生きている組は士気だけでは崩れない（army_groups）。一の寄せの引き鉦と同じく、引く下知として崩れに替える
        if ((g._farT = (g._farT || 0) + dt) > 10) { g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true; }
      } else g._farT = 0;
    }
    // 城の外へ出たか（強右衛門を送る間は別）
    if (!SH.flip && rt.phase !== 'sune' && !F.won && !insideCastle(p.x, p.z, 3)) {   // K661：塀の外へ出るなの掟は城兵の本人だけ
      F.outT = (F.outT || 0) + dt;
      if (F.outT > 4 && !F.outWarned) {
        F.outWarned = true;
        rt.violation('下知なく城の外へ出た', ['奥平信昌', '戻れ！　塀の外へ出るなと申したはずじゃ！']);
        rt.objFail('stay');
      }
    } else F.outT = 0;
    if (rt.phase === 'w1') this.w1Update(rt);
    if (F.fire === 'active') {
      const left = Math.ceil(F.fireEnd - rt.t);
      let nFire = 0; for (const q of F.fires) if (!q.out) nFire++;
      progOnce('fire', `残り ${nFire} か所・${Math.max(0, left)}秒`);
      if ((F.smokeT = (F.smokeT || 0) - dt) <= 0) {
        F.smokeT = 0.7;
        for (const f of F.fires) if (!f.out) rt.army.smoke(f.x + (Math.random() - 0.5), rt.world.heightAt(f.x, f.z) + 3.4, f.z, 0.1, 0.05);
      }
      if (left <= 25 && !F.fireWarn) { F.fireWarn = true; rt.bark('蔵の火が広がっている！　急げ', true); }
      if (left <= 0) this.fireFail(rt);
    }
    if (rt.phase === 'sune') this.suneUpdate(rt, dt);
  },

  // 11/19 04:40 UTC 持ち主（act bot 2戦：塀ぎわで二十人を突き伏せ、受けた刃の傷は足軽・侍とも0）：本人は塀越しに突けるが、
  //   寄せ手の槍は塀に遮られて一度も突き返さなかった。塀の下に取り付いた寄せ手の槍は、塀ぎわに立つ本人へ塀越しに突き上げる
  //   （城攻めの常。塀の外一・八m 内の槍と、塀の内一・八m 内の本人の間だけ。二・五秒に一度・数と強さは変えない）
  wallPoke(rt) {
    if (SH.flip) return;   // K661：塀越しに城兵の本人を突く寄せ手（d10 の本人は寄せ手）
    const me = rt.player?.u;
    // 12/26 23:10（2155 487秒★ 本人は塀の内三〜四m (-9,-20)・塀の外の槍の足軽が六m で立つ）：本人が塀の内四・五m までなら、六m 内の手の空いた寄せ手（槍も）に目の前の塀を打たせる。突きは前のまま一・八m 内だけ（?k1226we=0 で前）
    const weOn = !K1226WE_OFF;
    if (!me || !me.alive || rt.over || !insideCastle(me.pos.x, me.pos.z) || me.pos.z > N_Z + (weOn ? 4.5 : 1.8)) return;
    // 11/19 08:50 UTC 持ち主（act bot 394秒 final「すぐそばの敵の侍が六秒なにもしない」）：塀のすぐ外（二・五m 内）で本人の三・五m 内に立つ刀の寄せ手は、
    //   塀越しに本人へ届かず（高さの差）、狙いも振りも無いまま立っていた。二度続けて見つけたら（〇・八秒）目の前の塀（門の前なら門）を打たせる＝塀を破りに掛かる
    const wr = weOn ? 6 : 3.5;
    rt.army.forNearIn(me.pos.x, me.pos.z, wr, wr, (o) => {
      if (o.team !== SH.tak || !o.alive || o.fleeing || o.target || o.atk || o.swing || o.downed || o.isStruct || o.inside || o.climb || o.type === 'gun' || o.type === 'bow' || o.type === 'busho') { if (o.team === SH.tak) o._wallIdle = 0; return; }
      if (o.pos.z > N_Z - 0.2 || o.pos.z < N_Z - (weOn ? 4.8 : 2.5) || !weOn && (o.wpnKind || o.lookWeapon || o.weapon) === 'spear') return;
      // 01/02 立身の係（0332 664秒★「足軽・行0m・塀1」＝梯子の足もとで順を待つ者）：行き先が今いる所（一m 内）の者は着いて待っている＝歩きの途中と見ない。
      //   待つ間は目の前の塀を打つ（順が来れば siege_ladder の begin が的を外して登らせる）。数・強さ・出し入れは同じ・?k0102ht=0 で前
      if (weOn && (o.watch || o.moveTo && (K0102HT_OFF || (o.moveTo.x - o.pos.x) ** 2 + (o.moveTo.z - o.pos.z) ** 2 > 1))) return;
      if ((o._wallIdle = (o._wallIdle || 0) + 1) < 2) return;
      o._wallIdle = 0;
      let seg = null, sd = 1e9;
      for (const s of rt.flags.north) { if (!s.alive || !s.seg) continue; const d = Math.abs((s.seg[0] + s.seg[2]) / 2 - o.pos.x) - (s === rt.flags.gate ? 2 : 0); if (d < sd) { sd = d; seg = s; } }
      if (seg) { o.target = seg; o.moveTo = null; o.aiT = 3; }
    });
    if (me.pos.z > N_Z + 1.8) return;   // 12/26 23:10：塀を打たせるのは四・五m まで・詰めと突きは前のまま一・八m 内
    // 12/05 04:40 UTC クラウド 長篠城の持ち主（03:55 の残り：大手と北の塀を打つ寄せ手の槍は、槍の届く間＝塀の外三〜四m から打ち、
    //   塀ぎわの本人の突きが届かなかった）：本人の六m 内で塀や門を打つ寄せ手は、塀の下（外一・六m）まで詰めさせる（〇・四秒に〇・三五m ずつ）。
    //   城攻めの常＝塀の根に取り付いて打ち破る。数・強さは変えず、詰めた槍は下の塀越しの突き上げ（外一・八m 内）にも入る
    rt.army.forNearIn(me.pos.x, me.pos.z, 6, 6, (o) => {
      if (o.team !== SH.tak || !o.alive || o.fleeing || o.downed || o.isStruct || o.inside || o.climb || o.type === 'gun' || o.type === 'bow') return;
      const t = o.target;
      if (!t?.isStruct || !t.alive || !rt.flags.north.includes(t)) return;
      if (o.pos.z > N_Z - 1.9 || o.pos.z < N_Z - 4.8 || o.pos.x < W_X + 0.6 || o.pos.x > E_X - 0.6) return;
      o.pos.z = Math.min(N_Z - 1.6, o.pos.z + 0.35);
    });
    if (Math.abs(me.pos.x - GATE.x) < 3.5 && rt.flags.gate.alive) return;   // 大手門の扉越しには突かない
    let best = null, bd = 9;
    rt.army.forNearIn(me.pos.x, me.pos.z, 3.4, 3.4, (o) => {
      if (o.team !== SH.tak || !o.alive || o.fleeing || o.swing || o.downed || o.stagger > 0 || o.inside || o.isStruct) return;
      if ((o.wpnKind || o.lookWeapon || o.weapon) !== 'spear' || o.pos.z > N_Z - 0.2 || o.pos.z < N_Z - 1.8 || (o.pokeAt || 0) > rt.t) return;
      const d = (o.pos.x - me.pos.x) ** 2 + (o.pos.z - me.pos.z) ** 2;
      if (d < bd) { bd = d; best = o; }
    });
    if (!best) return;
    best.pokeAt = rt.t + 2.5 + Math.random();
    best.heading = Math.atan2(me.pos.x - best.pos.x, me.pos.z - best.pos.z);
    rt.army.startSwing(best, 'thrust', me);
    if (best.swing) best.swing.overWall = true;
  },

  // 12/12 18:55 UTC クラウド 長篠城の持ち主（天王寺の関所 斬4・天王寺 16：描かずの数えで一の寄せの間、塀の内の槍の組・後詰は塀の外の寄せ手を
  //   二〜四m に捉えて突くのに、塀の外の寄せ手は塀（構え物）だけを打ち、塀越しに一度も城兵を突き返さなかった＝片側だけの斬り合い）：
  //   塀の根（外二・六m 内）に取り付いた寄せ手の槍は、穂先の届く塀の内の城兵へ塀越しに突き上げる（城攻めの常の手。設楽原の柵越しの突き H6 と同じ overWall）。
  //   一人ごとに二〜三秒に一突き。本人へは上の wallPoke のまま。兵の数・命・打ちの強さは変えない。?k1212wp=0 で前
  wallPokeAllies(rt) {
    if (SH.flip || rt.over) return;
    const A = rt.army;
    if (!A?.startSwing || !A.forNearIn) return;
    for (const g of A.groups) {
      if (g.team !== SH.tak || g.routed || g.order === 'retreat' || g.order === 'flee' || g.isPlayerSquad || !g.units) continue;
      for (const u of g.units) {
        if (!u.alive || u.gone || u.fleeing || u.inside || u.climb || u.perch || u.mounted || u.swing || u.atk || u.downed || u.stagger > 0 || u.isPlayer) continue;
        if ((u.wpnKind || u.lookWeapon || u.weapon) !== 'spear' || u.pos.z > N_Z - 0.2 || u.pos.z < N_Z - 2.6 || u.pos.x < W_X + 0.6 || u.pos.x > E_X - 0.6 || (u._wpT || 0) > rt.t) continue;
        const R = spearReach(u, 'thrust') + 0.25; let bd = R * R, foe = null;
        A.forNearIn(u.pos.x, u.pos.z, R, R, (o) => {
          if (o.team === SH.tak || !o.alive || o.gone || o.isPlayer || o.isStruct || o.fleeing || o.downed || o.noTarget || o.climb || o.perch || o.type === 'dummy' || o.pos.z < N_Z + 0.2 || Math.abs(o.pos.y - u.pos.y) > 1.8) return;
          const d = (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2;
          if (d < bd) { bd = d; foe = o; }
        });
        u._wpT = rt.t + 2 + Math.random();
        if (!foe) continue;
        u.heading = Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
        try { A.startSwing(u, 'thrust', foe); } catch (e) { continue; }
        if (u.swing) { u.swing.overWall = true; u.target = foe; u.moveTo = null; u.aiT = Math.max(u.aiT || 0, 1.2); u._wpUntil = A.time + 1.2; rt.flags.wpN = (rt.flags.wpN || 0) + 1; this._wpGuard(rt); }
      }
    }
  },

  // 12/19 15:40 UTC クラウド 長篠城の持ち主（天王寺の関所 斬9・天王寺 24／12/12 22:40 の②：塀の内四m に城兵が四十〜五十五人いるのに、
  //   狙いは四m より先の者ばかりで、塀の根に取り付いた寄せ手を一度も突かない）：上の wallPokeAllies の向かい側。塀の内（内へ四m まで）に立つ
  //   城兵の槍は、穂先の届く塀の外の寄せ手（外三m 内）へ塀越しに突き下ろす（城攻めの常＝塀に取り付く寄せ手を塀の上から突き落とす）。
  //   一人ごとに二〜三秒に一突き。傷は塀越しなので一割半（_wpGuard・寄せ手の減りを前とほぼ同じに）。兵の数・命・打ちの強さ・持ち場は変えない。?k1219wd=0 で前
  wallPokeDefenders(rt) {
    if (SH.flip || rt.over) return;
    const A = rt.army;
    if (!A?.startSwing || !A.forNearIn) return;
    for (const g of A.groups) {
      if (g.team === SH.tak || g.routed || g.order === 'retreat' || g.order === 'flee' || g.isPlayerSquad || !g.units) continue;
      for (const u of g.units) {
        if (!u.alive || u.gone || u.fleeing || u.climb || u.perch || u.mounted || u.swing || u.atk || u.downed || u.stagger > 0 || u.isPlayer || u.reload) continue;
        if ((u.wpnKind || u.lookWeapon || u.weapon) !== 'spear' || u.pos.z < N_Z + 0.2 || u.pos.z > N_Z + 4 || u.pos.x < W_X + 0.6 || u.pos.x > E_X - 0.6 || (u._wdT || 0) > rt.t) continue;
        const t = u.target;
        if (t?.alive && !t.isStruct && Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z) < 3) continue;   // 目の前の相手と斬り合っている者はそのまま
        const R = spearReach(u, 'thrust') + 0.25; let bd = R * R, foe = null;
        A.forNearIn(u.pos.x, u.pos.z, R, R, (o) => {
          if (o.team !== SH.tak || !o.alive || o.gone || o.isStruct || o.fleeing || o.downed || o.noTarget || o.climb || o.perch || o.type === 'dummy' || o.pos.z > N_Z - 0.2 || o.pos.z < N_Z - 3 || Math.abs(o.pos.y - u.pos.y) > 2.2) return;
          const d = (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2;
          if (d < bd) { bd = d; foe = o; }
        });
        u._wdT = rt.t + 2 + Math.random();
        if (!foe) continue;
        u.heading = Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
        try { A.startSwing(u, 'thrust', foe); } catch (e) { continue; }
        if (u.swing) { u.swing.overWall = true; u.target = foe; u.moveTo = null; u.aiT = Math.max(u.aiT || 0, 1.2); u._wpUntil = A.time + 1.2; rt.flags.wdN = (rt.flags.wdN || 0) + 1; this._wpGuard(rt); }
      }
    }
  },

  // 塀越しの突き上げは塀に阻まれて浅い：塀の内の城兵へ当たる傷を三割に（一戦に一度だけ army.damage を包む。描かずの数えで、
  //   そのままの強さでは一の寄せの間に城兵 93 が 65 まで減った。塀を挟まない斬り合い・本人への傷は変えない）
  _wpGuard(rt) {
    const A = rt.army;
    if (!A || A.__nagaWpGuard) return;
    A.__nagaWpGuard = true;
    const dm = A.damage;
    A.damage = function (t, a, src, ...r) {
      if (t && src && src._wpUntil > this.time && !t.isPlayer && !t.isStruct && src.team !== t.team && a > 0 && t.pos && (t.pos.z > N_Z) === (src.team === SH.tak)) a *= src.team === SH.tak ? 0.3 : 0.15;   // 12/19：城兵の突き下ろし（塀の外の寄せ手へ）は一割半（寄せ手の減りと段の長さを前と同じほどに）
      return dm.call(this, t, a, src, ...r);
    };
  },

  w1Update(rt) {
    const F = rt.flags;
    // 12/26 12:45 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 1222 信長で出陣：一の寄せが 18→71秒の五十三秒で旗本の鉄砲百挺に撃ち尽くされ本人の討0、
    //   火・強右衛門の段まで合わせて始めの三分で討3＝籠城（一の寄せ百十八秒・討7）より薄い。「斬り合う相手が少なくて退屈」）：
    //   信長で出陣の時だけ、一の寄せの兵（大手・北の塀・梯子の寄せ）は本人でない者の刃を四割だけ受ける（共通の takeNonPlayer）。
    //   数・強さ・本人の刃・引き鉦（百二十秒）は同じ・?k1226w1=0 で前
    if (rt.G?.lord && !SH.flip && !K1226W1_OFF && rt.t >= (F._w1TnT || 0)) {
      F._w1TnT = rt.t + 1;
      for (const g of rt.army.groups) if (g && g.team === SH.tak && g.units && (F.w1.includes(g) || g.name === '梯子の寄せ')) for (const u of g.units) if (u.alive && u.takeNonPlayer == null) u.takeNonPlayer = 0.4;
    }
    // 01/02 06:20 UTC クラウド 長篠城の一時間の持ち主（act bot 四遊びとも一の寄せで本人の討0〜1：五十五秒の火の印で本人が塀を離れ、梯子の一手が降りる頃に蔵にいた）：火を百秒に（数・強さ・火の長さは同じ）
    if (!F.fire && (rt.pt > (K0102FW_OFF ? 55 : 100) || F.w1.every(gone))) { F.fire = 'soon'; rt.after(3, () => this.startFire(rt)); }
    if (F.w1.every(gone)) { rt.unmark('w1a'); rt.unmark('w1b'); }
    else { if (gone(F.w1[0])) rt.unmark('w1a'); if (gone(F.w1[1])) rt.unmark('w1b'); }
    // 11/18 03:30 持ち主（act bot：印『大手への寄せ・崩れかけ』へ百八十秒歩けず、最も近くて56m）：鉄砲で崩れかけて坂の中ほどに
    //   留まる寄せ手は、塀の内から行けない所にいる。塀から二十五m より外で崩れかけた組の印は消す（本人を塀の外へ誘わない）
    F.w1.forEach((g, i) => { if (!gone(g) && g.morale < 30 && g.center().z < N_Z - 25) rt.unmark(i ? 'w1b' : 'w1a'); });
    const fireOver = F.fire === 'done' || F.fire === 'fail';
    // 11/10 クラウド長篠城：寄せ手が塀の外に残ると、一の寄せが千秒終わらなかった（act・侍の出陣）。
    //   火の段が済んで寄せが百六十秒を過ぎたら、残りの寄せ手は引き鉦で坂の下へ退く（城攻めは一日で落ちず、寄せては引いた）。
    // 12/05 07:45 UTC クラウド 長篠城の持ち主：act bot --mobile 籠城の一本が 458秒（一の寄せが 150秒の引き鉦まで続いた・ほかの二本は 82〜95秒で済み 347〜349秒）。一つの戦は 4〜7分なので、引き鉦を 120秒に（寄せ手の数・強さは同じ）
    if (fireOver && rt.pt > 120 && !F.w1Back && !F.w1.every(gone)) {
      F.w1Back = true;
      // 頭（侍）が生きている組は士気だけでは崩れない（army_groups）。引く下知として崩れに替える。
      for (const g of F.w1) if (!gone(g)) { g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true; }
      this.w1LadBack(rt);
      sfx('kane', 0.8);
      rt.say('足軽', '寄せ手が引いていくぞ！', 2.5);
    }
    if (F.w1.every(gone) && fireOver && !F.w1Done) {
      F.w1Done = true; F.w1DoneT = rt.t;
      this.w1LadBack(rt);
      rt.setPhase('lull');
      if (F.fireBows && !gone(F.fireBows)) { F.fireBows.noRout = false; F.fireBows.morale = 0; }
      rt.award((t) => t.side.push('一の寄せを退けた'), '一の寄せを退けた');
      rt.say('奥平信昌', 'よう凌いだ。……じゃが、武田は明日もまた来る。兵糧も心許ない', 4);
      rt.after(10, () => this.startSune(rt));
      F.suneSoon = rt.t + 10;
    }
  },

  // ?k0102lb：一の寄せの本人の前の梯子の寄せ（playerLadder・名『梯子の寄せ』）は F.w1 に入らず、引き鉦でも退かずに、梯子を失った残りが
  //   塀の外 (22,-35)・(15,-43) に order move のまま百秒立っていた（0815・0820 の POSLOG b200〜290）。引き鉦と退けた時に、塀の外に居て
  //   登る者・塀の内の者の無い組だけ、F.w1 と同じ引く下知（崩れ・北へ）にする（運ぶ最中の梯子は下ろして捨てる）。塀の内で本人と斬り合う組は触らない（数・強さ・出し入れは同じ）
  w1LadBack(rt) {
    if (K0102LB_OFF || SH.flip) return;
    const F = rt.flags;
    for (const g of rt.army.groups) {
      if (!g || g.team !== SH.tak || g.name !== '梯子の寄せ' || g.routed || gone(g) || g._fkFl || (F.preLad || []).includes(g)) continue;
      if (g.center().z > N_Z - 2) continue;
      if (g.units.some((u) => u.alive && (u.climb || u.inside))) continue;
      // 運ぶ最中の梯子は、その場に下ろして捨てる（運び手を外し・形は肩の高さから地へ下ろして残す＝消さない）。1232 籠城で運ぶ者の居る組を外したら一組も退かず、塀の外に百秒立った
      for (const j of F.ladders || []) if (j && j.group === g && j.phase !== 'done' && j.phase !== 'lost') { for (const c of j.carriers || []) if (c) c._carry = null; j.phase = 'lost'; if (j.mesh) j.mesh.position.y -= 0.8; }
      g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true;
      F.w1LadBackN = (F.w1LadBackN || 0) + 1;
    }
  },

  onKill(rt, v, k) {
    if (v.team === SH.tak && !v.isPlayer) rt.flags.ek = (rt.flags.ek || 0) + 1; else if (v.team !== SH.tak && !v.isPlayer) rt.flags.ak = (rt.flags.ak || 0) + 1;
    carrion(rt, v);
    // 11/19 持ち主：大手の総がかりの将が討たれたら、その寄せは怯む（手柄は本人の手で討った時だけ）
    if (v.name === '小山田昌行') {
      const F = rt.flags, g = F.fin && F.fin[0];
      if (g && g.count > 0) g.morale = Math.max(0, (g.morale || 100) - 35);
      if (k && k.isPlayer) rt.award((t) => t.side.push('小山田昌行を討ち取った'), '小山田昌行を討ち取った');
      // 11/19 07:50 UTC 持ち主（描かずの測り：昌行は207秒に大手門の前で撃たれ、手負いで坂の下 (-4,-102) へ退き、
      //   勝った後の312秒に深手で倒れた。誰もいない坂の下で倒れたのに「討ち取ったり」と叫んでいた）：
      //   総がかりの間に、城兵の手（討った者）がある時だけ叫ぶ
      if (k && !F.won && !rt.over && rt.phase === 'final') rt.say(k.isPlayer ? '奥平信昌' : '足軽', '小山田昌行、討ち取ったり！　大手の寄せが怯んだぞ！', 3);
    }
  },
  onRout(rt, g) {
    const F = rt.flags;
    if (g === F.watch) rt.unmark('watch');
    if ((F.fin || []).includes(g)) rt.say('足軽', `${g.name}が崩れたぞ！`, 2.5);
  },
  onStructHit(rt, s) {
    const F = rt.flags;
    if ((F.hitWarn || -99) + 12 > rt.t) return;
    F.hitWarn = rt.t;
    if (s === F.hall) { rt.bark('本丸の館が攻められている！', true); return; }
    if (s === F.gate) { rt.bark('大手門が打ち破られそうじゃ！', true); return; }
    if (!s.seg) return;
    const x = (s.seg[0] + s.seg[2]) / 2;
    rt.bark(`${x < GATE.x ? '北の塀の西' : '北の塀の東'}に取り付かれている！`, true);
  },
  onStructDestroyed(rt, s) {
    const F = rt.flags;
    if (s === F.hall) {
      if (!rt.canFailMission()) return;
      rt.banner('本丸の館が破られた', '長篠城、落ちる');
      rt.say('奥平信昌', '無念……ここまでか', 3.5);
      rt.tracker.main = false;
      rt.objFail('hold');
      rt.finish({}, 7);
      return;
    }
    if (s === F.gate) {
      F.gateBroken = true;
      rt.objFail('gate');
      s.mesh.visible = true;
      for (const lv of s.mesh.userData.leaves) { lv.rotation.x = -1.4 - Math.random() * 0.12; lv.position.y = 0.1; }   // 半回りした扉なので、内（+z）へ倒すのは負の向き
      rt.banner('大手門が破られた', '二の丸へなだれ込んでくる');
      rt.say('奥平信昌', '門が破られた！　門の内で食い止めよ！　本丸へは入れるな！', 3.5);
      // 11/18 長篠城の持ち主（act bot 351秒：大手の槍の組6人が破れた門の口 (-4,-24) の一点に重なって止まる）：
      //   門の口へ詰め寄らず、門の内五m に口より広く横に開いて槍衾で受ける
      const gs = F.allies && F.allies[0];
      if (gs && gs.alive !== false && gs.count > 0) {
        gs.anchor = { x: GATE.x, z: N_Z + 5 }; gs.facing = Math.PI; gs.formation = 'line';
        gs.width = Math.max(4, Math.min(10, Math.ceil(gs.count / 2))); gs.spacing = 1.6; gs.guardLeash = 3;
      }
      sfx('wood', 1.2);
      return;
    }
    s.stumps = stumps(rt.world, s.seg);
    rt.scene.add(s.stumps);
    rt.say('奥平信昌', '塀が破られたぞ！　破れ目を槍で塞げ！', 3);
    sfx('wood', 1);
  },
  onFinish(rt) {
    const R = rt.G.rel.okudaira;
    if (!R) return;
    if (rt.tracker.main) { R.trust += 8; R.like += 6; }
    if (rt.flags.suneState === 'done') R.like += 4;
  },
};

// 両軍の総勢（城兵 五百、武田 一万五千）
nagashinojo.kit = KIT;   // battles.js の戦も使う
nagashinojo.force = (rt) => {
  const F = rt.flags;
  return { a: Math.max(100, 500 - (F.ak || 0) * 3), a0: 500, b: 15000 - (F.ek || 0) * 18, b0: 15000 };
};
nagashinojo.sides = { a: { name: '徳川方・奥平勢', mon: 'okudaira' }, b: { name: '武田軍', mon: 'takeda' } };
nagashinojo.date = (rt) => {
  const w = rt.world;
  const time = { day: '昼', dusk: '夕暮れ', after: '昼下がり', storm: '昼' }[w.timeKey] || '昼';
  return rt.flags.newsDay ? `天正三年五月十六日　夏・晴・${w.timeKey === 'day' ? '朝' : time}` : `天正三年五月十四日　夏・晴・${time}`;
};
nagashinojo.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '武田の寄せまで待つ' : rt.phase === 'lull' ? '夕暮れまで待つ' : '');
nagashinojo.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
nagashinojo.history = '天正三年五月、武田勝頼はおよそ一万五千の兵で長篠城を囲んだ。城主の奥平信昌（この頃の名は貞昌）はわずか五百ほどの兵で守り、兵糧蔵を焼かれて追い詰められたと伝わる。鳥居強右衛門は夜のうちに城を抜け出して川を下り、岡崎で家康と信長に後詰を願った。城へ戻る途中で武田方に捕らえられ、「援軍は来ない」と告げるよう命じられたが、城に向かって「援軍はすぐに来る」と叫び、磔にされたと伝わる。五月十八日、織田・徳川の後詰は設楽原に着き、二十一日の決戦へと続いた。';

// 素直な遊び手：火が出れば消しに行き、夕暮れは強右衛門について見張りを討ち、ほかは塀の内で寄せ手を突く
// 城の中の塀は、本丸の門と搦手の口を通って越える
function navTo(p, inp, x, z, r, goTo) {
  const u = p.u, px = u.pos.x, pz = u.pos.z;
  const inP = insideCastle(px, pz), inT = insideCastle(x, z);
  // 口の手前に寄ってから、まっすぐ抜ける
  const via = (gx, gz) => {
    if (Math.abs(px - gx) > 1.2) { goTo(p, inp, gx, gz, 0.6); return true; }
    return false;
  };
  // 本丸と二の丸をまたぐ
  const sideOf = (zz) => (zz > IN_Z ? 1 : -1);
  if (inP && (inT || z > S_Z) && sideOf(pz) !== sideOf(z)) {
    const s = sideOf(pz);
    // 12/19 クラウド 長篠城の持ち主（act bot --mobile 信長で出陣 375秒 final★★「(-1,10) で進めない」）：本丸と二の丸の境の塀に貼り付いたまま
    //   口の手前へ横に向かうと、塀の端（本丸の門の脇 x=-2）の角に当たって止まる → 塀から一・五m の内なら、まず塀から離れてから口へ（遊び手の脳だけ・?k1219nv=0 で前）
    if (Math.abs(pz - IN_Z) < 1.5 && Math.abs(px - GATE2.x) > 1.2 && !/[?&]k1219nv=0/.test(globalThis.location?.search || '')) { goTo(p, inp, px, IN_Z + s * 2.6, 0.4); return; }
    if (!via(GATE2.x, IN_Z + s * 2.5)) goTo(p, inp, GATE2.x, IN_Z - s * 3, 0.5);
    return;
  }
  // 搦手から出る・入る
  if (inP && !inT && z > S_Z) {
    if (!via(KARA.x, S_Z - 2.5)) goTo(p, inp, KARA.x, S_Z + 3, 0.5);
    return;
  }
  if (!inP && inT && pz > S_Z - 1) {
    if (!via(KARA.x, S_Z + 3)) goTo(p, inp, KARA.x, S_Z - 3, 0.5);
    return;
  }
  goTo(p, inp, x, z, r);
}
// 12/27 04:40 UTC クラウド 長篠城の一時間の持ち主（act bot --mobile 描かず 0428 信長で出陣：427秒の後の六波で命が下限の二割六分に張り付き、
//   本人の八m 内に波の兵が六〜十人・狙12〜15 のまま、試しの遊び手が共通の survive（三割五分を割ると構えて退く）で構えに回り各波の討0・止45 で打ち切り）：
//   逆寄せの波の間に命の下限が掛かっている時は、試しの遊び手は退かず受けて立つ（信貴山・天王寺と同じ playbot の botDuel の口。
//   試しの遊び手の頭だけ・人の遊び・敵の数と強さ・出所・兵の出し入れは同じ・?k1227bd=0 で前）
const K1227AD_OFF = typeof location !== 'undefined' && /[?&]k1227ad=0(&|$)/.test(location.search);
const K1227WK_OFF = typeof location !== 'undefined' && /[?&]k1227wk=0(&|$)/.test(location.search);
const K1228WP_OFF = typeof location !== 'undefined' && /[?&]k1228wp=0(&|$)/.test(location.search);
const K1227BD_OFF = typeof location !== 'undefined' && /[?&]k1227bd=0(&|$)/.test(location.search);
// 12/27 08:55 UTC クラウド 長篠城の持ち主（0721：波が本人の四人の討で十〜十五秒で替わり、共通の二十波の上限に十二分より前に届いて締まった・K1497 易しすぎとも同じ根）：
//   次の波へ移るのは本人が波の四割を討った時に（共通の def.k780DoneRate・有岡・越前と同じ）。数・強さ・出所・兵の出し入れは同じ・紙 docs/specs/nagashinojo_doneRate_1227.md・?k1227ndr=0 で前
if (!/[?&]k1227ndr=0(&|$)/.test(globalThis.location?.search || '')) nagashinojo.k780DoneRate = 0.4;
// 12/27 11:10 UTC クラウド 長篠城の一時間の持ち主（K1497・act bot --mobile 描かず 1023・1026＝両遊び達成・突き264/当たり258・討163・ひとこと「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」）：
//   逆寄せの波の侍を二割→三割五分に（十五人なら侍三人→五人・足軽を同じ数だけ減らす。波の数・人数・出所・兵の出し入れ・重さは同じ。
//   太田・須年・木津と同じ共通の k780_jikan の def.k780SamRate）。紙 docs/specs/nagashinojo_sr_1227.md・?k1227sr=0 で前
if (!/[?&]k1227sr=0(&|$)/.test(globalThis.location?.search || '')) nagashinojo.k780SamRate = 0.35;
nagashinojo.botDuel = (b) => (!K1227BD_OFF && b._k780j?.wave && !b._k780j.done && (b.player?.u?.hpFloor || 0) > 0 ? 'hard' : null);
nagashinojo.botBrain = (b, inp, { goTo }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.k.delete('KeyW'); inp.k.delete('KeyE');
  inp.guardHold = false;
  if (!u.alive) return;
  const fight = (e) => {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 塀の外の敵は、塀のすぐ内で待って突く（塀越しに突けるのは、塀から 1.5m の内だけ）
    const overWall = insideCastle(u.pos.x, u.pos.z) && e.pos.z < N_Z && (b.flags.gate.alive || Math.abs(e.pos.x - GATE.x) > 3.5);
    if (overWall) goTo(p, inp, Math.max(W_X + 2, Math.min(E_X - 2, e.pos.x)), N_Z + 1.1, 0.4);   // 塀から 1.5m の内でないと槍が越えない
    else if (d > 2.4) navTo(p, inp, e.pos.x, e.pos.z, 2.2, goTo);
    if (d < 4 && !(overWall && inp.k.has('KeyW'))) p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d < 3.2 && Math.random() < 0.5) inp.leftPressed = true;
    inp.guardHold = (b.army.threats || []).length > 0 && Math.random() < 0.6;
  };
  // 火消し
  if (F.fire === 'active') {
    let it = null, bd = Infinity;
    for (const x of b.interacts) if (x.id.startsWith('fire')) { const d = Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z); if (d < bd) { bd = d; it = x; } }
    if (it) {
      const foe = b.army.nearestEnemy(u, 2.6);
      if (foe) { fight(foe); return; }
      if (bd > 1.6) navTo(p, inp, it.pos.x, it.pos.z, 1.2, goTo); else inp.k.add('KeyE');
      return;
    }
  }
  // 強右衛門の送り出し
  if (b.phase === 'sune' && F.sune && F.sune.alive && !F.suneState) {
    const s = F.sune;
    const foe = b.army.nearestEnemy(s, 16) || b.army.nearestEnemy(u, 5);
    if (foe) { fight(foe); return; }
    navTo(p, inp, s.pos.x, s.pos.z, 4, goTo);
    return;
  }
  // 本丸に入った敵が最優先
  const inHon = b.army.nearestEnemy(u, 90, (o) => insideCastle(o.pos.x, o.pos.z) && o.pos.z > IN_Z);
  if (inHon) { fight(inHon); return; }
  // 深手なら、二の丸の奥で息を整える
  if (u.hp < u.maxHp * 0.5) F.botRest = true;
  if (u.hp > u.maxHp * 0.85) F.botRest = false;
  //   12/27 05:00 UTC：逆寄せの波の間に命の下限（二割六分）が掛かっていると命は八割五分へ戻らず、一戦の残りずっと息を整えに下がり、
  //   二・八m 内の敵しか突かなかった（0449 籠城 520〜550秒 狙13・近4・最1m で討0・突き45）。波の間は下がらず受けて立つ（botDuel と同じ・?k1227bd=0 で前）
  if (nagashinojo.botDuel(b)) F.botRest = false;
  if (F.botRest) {
    const foe = b.army.nearestEnemy(u, 2.8);
    if (foe) { fight(foe); return; }
    navTo(p, inp, GATE2.x + 6, IN_Z - 4, 1.5, goTo);
    return;
  }
  // 大手門に取り付いた敵（門が打たれている間は、門の内から先に突く）
  if (F.gate.alive && F.gate.hp < F.gate.maxHp * 0.98) {
    const g = b.army.nearestEnemy(u, 60, (o) => Math.abs(o.pos.x - GATE.x) < 6 && o.pos.z < N_Z && o.pos.z > N_Z - 6);
    if (g) { fight(g); return; }
  }
  // 城の内か、塀のすぐ外の敵
  const e = b.army.nearestEnemy(u, 24, (o) => o.pos.z > N_Z - 3 && o.pos.x > W_X - 1 && o.pos.x < E_X + 1 && o.pos.z < S_Z);
  if (e) { fight(e); return; }
  // 寄せ手のいる所の塀へ
  // 11/18 クラウド k365-cloud-17（質の照らし：総がかりの200秒に bot が東の塀ぎわへ寄り、画面が塀と空の本丸だけ）：最後の段は任務の通り大手門の内に構える
  if (b.phase === 'final') { navTo(p, inp, GATE.x, N_Z + 10, 3, goTo); return; }
  const far = b.army.nearestEnemy(u, 200, (o) => o.pos.z < N_Z + 40 && o.pos.z > -130);
  if (far) navTo(p, inp, Math.max(W_X + 4, Math.min(E_X - 4, far.pos.x)), N_Z + 2.5, 2, goTo);
  else navTo(p, inp, GATE.x, N_Z + 8, 3, goTo);
};
// K651：戦場の地形と見た目の決まり（高さ・川・崖・道）。ほかの家の同じ戦（武田編 d10）は同じ地面を使う
export const NAGA_WORLD = nagashinojo.world;

// 12/19 F44（K564 落ちない・?f44ckpt=1 の時だけ）：段の記録を持たない戦を「段0」の形で続けると（battle_checkpoint.js F44CKPT）、flags の印（fire＝'active' など）だけが戻り、
//   火の場所の並び（F.fires）は作られないまま毎コマの判定が回って止まった（F.fires is not iterable）。物の無い印は戻さず、条件から起こし直させる
if (typeof location !== 'undefined' && /[?&]f44ckpt=1(&|$)/.test(location.search)) {
  nagashinojo.afterResume = function (rt) { const F = rt.flags; if (F.fire && !Array.isArray(F.fires)) F.fire = null; };
}
