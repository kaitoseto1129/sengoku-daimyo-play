import { monoHeading } from './k1212_mono.js';   // 12/12 物差し 問い1：任務を3〜6つにまとめる（?k1212mono=0 で前）
import { jikanOn, jikanPin } from './k780_jikan.js';   // 12/23 終の逆寄せの間の印
// ======================================================================
// 豊臣編 2　賤ヶ岳の戦い（天正十一年四月二十日〜二十一日）。筋書きは docs/chapter2_toyotomi.md の「2. 賤ヶ岳の戦い」。
// 手本：kaito の対陣図（docs/battle_refs/t02_shizugatake_map.jpg・t02_shizugatake.md）。砦の位置と守将の名は図のとおり。
// 戦の型：砦＋山岳。主人公は賤ヶ岳の砦にいる羽柴方の侍大将。
// 段：①東の物見へ下り、中川の落ち武者を追う佐久間の追手を討つ ②砦の東の口で、寄せる佐久間勢を防ぐ（船で湖を渡った丹羽長秀が来援）
//     （夜の美濃大返しは時を飛ばし、真ん中に次の目標）③二十一日の夜明け、飯浦の切通しの口で殿の柴田勝政を討つ（秀吉は賤ヶ岳の本陣に残る）
//     ④前田隊が茂山を払い、余呉湖の西の岸を茂山の麓まで追う
// 負け方：賤ヶ岳の砦が奪われる（一つ目は主人公が討たれる）。遊んで八分ほど。
// 座標：x が東、z が南（北が −z）。ゲームの 1 は実の 8m。原点は北緯35.528・東経136.198（標高の格子の真ん中）。
// 地形は国土地理院の標高（asset_dem_shizugatake.js。tools/dem.mjs の shizugatake、±3200m・25m）をそのまま 1/8 に縮めて使う（高さは 1/10）。
//   琵琶湖の水面（84m）を高さ 0 に置く。余呉湖（133m）は標高の格子の平らな水面を塗りつぶしで拾い、水の板を張る。
// ======================================================================
import { fujinRealN, FUJIN } from './fujin_layout.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { wideOf } from './field_wide.js';
import { scenario } from './state.js';   // 12/26 七本槍の作り置きの味方の家（allyGroup と同じ）
const K1229SHZ = typeof location === 'undefined' || !/[?&]k1229shz=0\b/.test(location.search);
// K1229SHZ：奥を 400m にして増える描く回数を小さく保つ。陣の小物と手前の建物の束は 250m より先では描かない（前は奥の切れ目で描かれていなかった物）。兵は触らない
const shzLabel = (o) => { let p = o, nm = ''; for (let i = 0; i < 3 && p; i++) { nm += (p.name || Object.keys(p.userData || {})[0] || p.type) + '<'; p = p.parent; } return nm; };
function shzFarSmall(rt) {
  const F = rt.flags, C = rt.camera;
  if (!K1229SHZ || !C || (F._shzFarT ?? 0) > rt.t) return;
  F._shzFarT = rt.t + 0.5;
  if (!F._shzFar && rt.t < 2) return;
  if (!F._shzFar) {
    F._shzFar = [];
    // 篝火の籠と薪は一つの束（'篝火の束'）に描く直前で集まる。遠い篝火は子を隠すと束に入らない（昼の戦で 290m 先の籠は点にもならない）
    const iron = rt.scene.getObjectByName('篝火の束')?.material, kv = new (rt.scene.position.constructor)();
    if (iron) rt.scene.traverse((g) => { const a = g.children[0], b = g.children[1]; if (a?.isMesh && b?.isMesh && !a.isInstancedMesh && a.material === iron) { g.updateWorldMatrix(true, false); kv.setFromMatrixPosition(g.matrixWorld); F._shzFar.push({ kids: [a, b], x: kv.x, z: kv.z }); } });
    rt.scene.traverse((o) => {
      if (!o.isMesh || !/^(ext<commandPost|Mesh<Group<commandPost|camBlock|lodPair)/.test(shzLabel(o))) return;
      const B = o.isInstancedMesh ? o : o.geometry;
      if (!B.boundingSphere) B.computeBoundingSphere();
      o.updateWorldMatrix(true, false);
      const c = B.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
      F._shzFar.push({ o, x: c.x, z: c.z, mask: o.layers.mask });
    });
  }
  for (const e of F._shzFar) {
    const far = (e.x - C.position.x) ** 2 + (e.z - C.position.z) ** 2 > 62500;
    if (e.kids) e.kids[0].visible = e.kids[1].visible = !far; else e.o.layers.mask = far ? 0 : e.mask;
  }
}
const WD = wideOf('t02_shizugatake');   // K834 共通の倍（field_wide.js）
import { chargeWithRoom } from './mass_charge.js';   // K467（11/21 cloud-41）：南柵・西の斜面の段で佐久間勢の布陣の塊を一度に寄せる
import { isTouch as SZ_TOUCH } from './touch.js';
import * as THREE from 'three';
import { useTerrain } from './asset_manifest.js';
import { demSample } from './dem.js';
import { enemyGroup, allyGroup, ringWall, gauss, prewarmSteps } from './bhelp.js';
import { nobori, kagaribi, village, yagura, carryTorches, stumps, kabukimon, castleBoardFence, jinCamp } from './props.js';
import { noteDrum } from './jindaiko_uchi.js';
// K499（12/18 Kaito）：砦の輪を丸太の柵から、鳥取の太閤ヶ平と同じ板塀（笠木つき・矢狭間）へ。当たり・弾よけ・命は同じ線のまま（見た目だけ）。?k499hei=0 で前
const K499HEI = !(typeof location !== 'undefined' && /[?&]k499hei=0/.test(location.search));
import { wallShooters } from './wall_volley.js';   // K499 砦の柵ぎわの鉄砲と弓（P7 と同じ部品）
import { placeGroup, placePlayer, askThen } from './b_opening.js';
import { distToPolyline } from './world.js';
import { rippleWater } from './world_water.js';
import { doruiLine } from './castle_parts.js';
import { liteMat } from './world_vegetation_materials.js';
import { victoryMoment } from './victory_moment.js';
import { sfx } from './audio.js';
import { withGuard } from './toyo_bot.js';
import { KILLS, STAGES, cut } from './stages.js';
import { KIT } from './b_nagashinojo.js';
import { KACCHU } from './kacchu_data.js';
import { goalsTick } from './hud_goals.js';
import { sightUnit } from './battle_sight.js';
import { farSight } from './far_sight.js';
// 15分の段（kaito 11/8 夜 docs/toyo15_plan_1108.md）：段の中身は t02_shizugatake/ に
import * as Open from './t02_shizugatake/open.js';
import { returnTurn, sevenSpears, epilogue } from './t02_shizugatake/turn.js';
import { tick as itsuwaTick } from './t02_shizugatake/itsuwa.js';   // 12/10 クラウドか：本の逸話 石川兵助の一番槍（居合わせた時だけ・?k_hyosuke=0 で前）
import { flagTexture } from './textures.js';
import { T02_DEPTH } from './t02_shizugatake/depth.js';
import { depthRout } from './army_depth.js';
import { localClear } from './army_local_way.js';
import { viaGoal, clearLine } from './michi_via.js';
import { VIEW } from './viewport.js';   // 11/17 K365：innerWidth を毎コマ読まない（札を書き換えた後の配置のやり直しを避ける）

// ---- 標高（国土地理院） ----
const XY = 8 / WD, BIWA = 84, YOGO = 132.95, VS = 0.1;      // 高さは 1/10（水平の 1/8 より少し潰す。実の 30〜40 度の法を兵が上り下りできる傾きに）
const toY = (m) => (m - BIWA) * VS;

// 11/21 K516：英語の時だけ字の表を読む（i18n_shizugatake.js・日本語は読まない）
import { isEn, addEn } from './i18n.js';
import { inFrameSpot } from './spawn_sight.js';   // 12/25 kaito 一番の禁止：映っている兵は外さない
import { MEM_BUDGET } from './device_tier.js';   // K564 記憶の予算
import { headGroupTick } from './head_group.js';   // 11/21：本人の前に討てる組頭の小組
import { sideGuard } from './guard_refill.js';   // 11/27：深手で囲まれたら近い味方の組が横を守る
if (isEn()) import('./i18n_shizugatake.js').then((m) => addEn(m.default)).catch(() => {});
const WY = toY(YOGO);                                     // 余呉湖の水面の高さ（約 6.1）
let dem = null, lakeMask = null;
// 余呉湖：湖の真ん中の格子から、水面の高さ ±0.5m で続く所を塗りつぶす（北の同じ高さの田は、続いていないので入らない）
function buildLake(d) {
  const bin = d.data instanceof Int16Array ? null : atob(d.data);
  const n = d.n, a = d.data instanceof Int16Array ? d.data : new Int16Array(n * n);
  if (bin) for (let i = 0; i < n * n; i++) a[i] = (bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8)) << 16 >> 16;
  const at = (gx, gz) => Math.round((gz * XY + d.range) / d.step) * n + Math.round((gx * XY + d.range) / d.step);
  const s = at(-40 * WD, 60 * WD), v0 = a[s], m = new Uint8Array(n * n), st = [s];
  m[s] = 1;
  while (st.length) {
    const k = st.pop(), i = k % n, j = (k / n) | 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const I = i + di, J = j + dj;
      if (I < 1 || J < 1 || I >= n - 1 || J >= n - 1) continue;
      const q = J * n + I;
      if (!m[q] && Math.abs(a[q] - v0) <= 5) { m[q] = 1; st.push(q); }
    }
  }
  // 25m の格子の段々が岸に出ないよう、二度ならす（0〜1 の小数に）
  let f = Float32Array.from(m);
  for (let pass = 0; pass < 2; pass++) {
    const o = new Float32Array(n * n);
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      const k = j * n + i;
      o[k] = (f[k] * 4 + f[k - 1] + f[k + 1] + f[k - n] + f[k + n]) / 8;
    }
    f = o;
  }
  return f;
}
useTerrain('dem_shizugatake', (d) => { dem = d; lakeMask = d ? buildLake(d) : null; FORT_H = null; OI_H = null; });
function lakeAt(x, z) {
  if (!lakeMask) return Math.max(0, Math.min(1, (1.15 - Math.hypot((x + 40 * WD) / (70 * WD), (z - 70 * WD) / (130 * WD))) * 4));
  const n = dem.n, fx = (x * XY + dem.range) / dem.step, fz = (z * XY + dem.range) / dem.step;
  const i = Math.max(0, Math.min(n - 2, Math.floor(fx))), j = Math.max(0, Math.min(n - 2, Math.floor(fz))), tx = fx - i, tz = fz - j;
  const g = (I, J) => lakeMask[J * n + I];
  return (g(i, j) * (1 - tx) + g(i + 1, j) * tx) * (1 - tz) + (g(i, j + 1) * (1 - tx) + g(i + 1, j + 1) * tx) * tz;
}

const K1756B5 = !/[?&]k1756b5=0\b/.test(globalThis.location?.search || '');
// ---- 場所（ゲームの座標。標高の山頂・湖・谷から拾った） ----
const LAKE = { x: -41 * WD, z: 70 * WD, rx: 80 * WD, rz: 145 * WD };          // 余呉湖を覆う楕円（水の板）
const FORT = { x: -56 * WD, z: 306 * WD, r: 14 };                  // 賤ヶ岳の砦（山頂 421m。守将 桑山重晴）
const LOOK = { x: -12 * WD, z: 258 * WD };                         // 賤ヶ岳の北東の肩の物見（大岩山・岩崎山・余呉湖が見える）
const OIWA = { x: 75 * WD, z: 100 * WD };                          // 大岩山の砦（中川清秀。274m）
const IWASAKI = { x: 62 * WD, z: -3 * WD };                        // 岩崎山の砦（高山右近）
const TAGAMI = { x: 300 * WD, z: 190 * WD };                       // 田上山の砦（羽柴秀長）
const KINOMOTO = { x: 222 * WD, z: 236 * WD };                     // 木ノ本（羽柴軍の補給の地）
const HIGASHINO = { x: 250 * WD, z: -150 * WD };                   // 東野山の砦（堀秀政）
const DOGI = { x: -78 * WD, z: -147 * WD };                        // 堂木山の砦（木下一元）
const SHINMEI = { x: -162 * WD, z: -109 * WD };                    // 神明山の砦（木村隼人正）
const SHIGE = { x: -170 * WD, z: 15 * WD };                        // 茂山（前田利家の隊）
const GONGEN = { x: -205 * WD, z: -85 * WD };                      // 権現坂
const GYOICHI = { x: -306 * WD, z: -285 * WD };                    // 行市山の肩（佐久間盛政の陣。山頂 660m は格子の北の外）
const BESSHO = { x: -216 * WD, z: -334 * WD };                     // 別所山（前田利家・利長）
const IIURA = { x: -184 * WD, z: 322 * WD };                       // 飯浦（琵琶湖の岸）
const CUT = [[-108 * WD, 236 * WD], [-114 * WD, 254 * WD], [-120 * WD, 267 * WD], [-128 * WD, 278 * WD], [-150 * WD, 282 * WD], [-170 * WD, 292 * WD], [-182 * WD, 316 * WD]];   // 飯浦の切通し（峠は 276m）
const CUT_WALL = [[-106 * WD, 233 * WD], [-114 * WD, 254 * WD], [-120 * WD, 267 * WD], [-128 * WD, 278 * WD], [-150 * WD, 282 * WD]];   // 両側を崖にする所（口から峠の手前まで）
const KAIDO = [[226 * WD, 400 * WD], [228 * WD, 330 * WD], [222 * WD, 236 * WD], [205 * WD, 150 * WD], [175 * WD, 60 * WD], [150 * WD, -20 * WD], [110 * WD, -100 * WD], [60 * WD, -160 * WD], [35 * WD, -250 * WD], [10 * WD, -330 * WD], [-10 * WD, -400 * WD]];   // 北国街道
const UPHILL = [[115 * WD, 252 * WD], [80 * WD, 262 * WD], [50 * WD, 266 * WD], [20 * WD, 266 * WD]];   // 木ノ本の西の黒田から賤ヶ岳の東の肩へ上がる道
const SHORE_W = [[-95 * WD, 205 * WD], [-112 * WD, 170 * WD], [-122 * WD, 130 * WD], [-135 * WD, 95 * WD], [-150 * WD, 55 * WD], [-165 * WD, 25 * WD]];   // 余呉湖の西の岸を北へ（盛政の退く道）
// 追撃の道は隊ごとに一度だけ組み、見回りのたびに配列を作らない。
const CHASE_WAYS = [0, 1, 2].map((i) => {
  const foot = [SHIGE.x + [8, 16, 2][i], SHIGE.z + [18, 26, 30][i]];
  return [...SHORE_W.filter(([, z]) => z > foot[1] + 6), foot];
});
// 岸の道の x（その z で。道より東＝湖の側かを見る）
const distX = (z) => { for (let i = 0; i + 1 < SHORE_W.length; i++) { const [ax, az] = SHORE_W[i], [bx, bz] = SHORE_W[i + 1]; if (z <= az && z >= bz) return ax + (bx - ax) * (az - z) / (az - bz); } return z > SHORE_W[0][1] ? SHORE_W[0][0] : SHORE_W[SHORE_W.length - 1][0]; };
const JOIN = { x: 20 * WD, z: 266 * WD };                         // 秀吉の本隊と落ち合う所
const KATSUMASA = { x: -104 * WD, z: 228 * WD };                   // 柴田勝政の殿（切通しの口）
const START = { x: -48 * WD, z: 300 * WD };
// 11/10 改訂（docs/shizugatake_spec_1109.md）：大岩山は山上の陣城（柵・土塁・小門・陣幕・見張り台）。主人公はここで中川清秀と守り、後で外から奪い返す
const OI = { x: OIWA.x, z: OIWA.z, r: 11 };
const OI_GA = 0;                                          // 小門は南（賤ヶ岳の側）
const OI_GATE = { x: OI.x, z: OI.z + OI.r + 4 };          // 小門の外
const OI_SOUTH = { x: OI.x - 4, z: OI.z + 6 };            // 南の柵の内
const OI_WEST = { x: OI.x - 6, z: OI.z - 1 };             // 西の斜面の柵の内
const OI_HQ = { x: OI.x + 1, z: OI.z };                   // 中川の本陣（陣幕）の前
const OI_HQ_MEET = { x: OI_HQ.x, z: OI_HQ.z + 5 };       // 陣幕の南の開いた合流場所
const OI_BACK = { x: OI.x - 8, z: OI.z + 50 };            // 退く先（振り返ると大岩山が見える）
// 11/18 cloud-06（cloud-24 の act bot 905秒：秀吉の小姓衆9人が砦の内の北 (74,93) で一点に重なって止まる＝小門へ向かう道が中川の本陣の陣幕 (76,100) に当たる）：
//   砦の内の北半分にいる備は、陣幕の西を回ってから小門の道へ入る
// 11/19 04:55 クラウド持ち主（夜50-32 act bot 653秒：小姓衆7人が陣幕の北 (75,94) で一点に重なる＝陣幕の北から西の脇 (69,101) へ斜めに向かうと陣幕 (76,95・幅7奥4) の角に当たる）：
//   陣幕より北で西の角より東に居る備は、先に北西の角の外 (70,92) へ出てから西の脇を下る（本人のピンと同じ道）
const oiWestFirst = (g) => { const c = g?.center?.(); if (!(c && Math.hypot(c.x - OI.x, c.z - OI.z) < OI.r + 1 && c.z < OI.z + 3)) return []; const w = [[OI.x - 6, OI.z + 1], [OI.x - 4, OI.z + 7]]; return c.z < OI.z - 3.5 && c.x > OI.x - 4 ? [[OI.x - 5, OI.z - 8], ...w] : w; };
const OI_EXIT = [[OI.x, OI.z + 6], [OI.x, OI.z + 19], [OI.x + 28, OI.z + 22], [OI.x + 28, OI.z - 25]]; // 南の小門から東を回る陸道
const SAKU_LINE = { x: OI.x - 8, z: OI.z - 40 };          // 大岩山の北で盛政が備を立て直す所
const SHIBA_FRONT = { x: 58 * WD, z: 22 * WD };                     // 柴田の先手と当たる所（岩崎山の南）
const MAEDA_LOOK = { x: -160 * WD, z: -30 * WD }; // 茂山の北東の肩。前田隊の陣払いを間近で見る
// 余呉湖を横切らず、北の岸を往復する。
const NORTH_SHORE = [[100 * WD, -100 * WD], [-90 * WD, -100 * WD], [MAEDA_LOOK.x, MAEDA_LOOK.z]];
const NORTH_BACK = [[-90 * WD, -100 * WD], [100 * WD, -100 * WD], [SHIBA_FRONT.x, SHIBA_FRONT.z]];
// 12/12 06:30 クラウド 賤ヶ岳の持ち主（act bot --mobile 0525・0615：段12 が 213〜264秒・討0。K834 で場が1.6倍に広がり、大岩山の北→北国街道の角→北岸の西→茂山の肩まで六百五十m を歩くだけになった）：
//   使番の言う「湖の北の岸から見届けよ」のとおり、岩崎山の東を抜けて余呉湖の北の端の岸（MAEDA_SEE）へ。そこから湖越しに茂山の梅鉢が見える。道は三百三十m（?k1212sz=0 で前）
const K1212SZ = !/[?&]k1212sz=0(&|$)/.test(globalThis.location?.search || '');
const MAEDA_SEE = { x: -12 * WD, z: -78 * WD };                    // 余呉湖の北の端の岸（湖越しに茂山の西に梅鉢の陣が見える）
const NORTH_SEE = [[82 * WD, -30 * WD], [MAEDA_SEE.x, MAEDA_SEE.z]];   // 大岩山の北から岩崎山の東を抜けて北の岸へ
const NORTH_OUT = [[SAKU_LINE.x, SAKU_LINE.z], ...NORTH_SHORE];
const NORTH_OUT2 = [[SAKU_LINE.x, SAKU_LINE.z], ...NORTH_SEE];
// 11/28 クラウド持ち主（K582 一戦の長さ：act bot 0949 の二戦とも段13 が75秒の上限まで討ち0＝段12 で北岸の角 (100,-100) へ130歩登り、
//   段13 で岩崎山の南 (58,22) へ百歩戻るだけ）：柴田の先手は北国街道を下って来る（毛受は林谷山で討死）。本人の居る所に近い、街道の角→岩崎山の南の道の上で当たる。
//   勝家の旗本（96,-118）に寄り過ぎないよう角から三割より南。前の段で本人が南に居れば元の所（岩崎山の南）のまま
// 11/29 クラウド持ち主（act bot 0601 段13 82秒・討ち0：段12 で茂山を見届けた本人が北岸の西に居て、岸の東の角を回って二百五十m 歩くうちに上限）：
//   本人が北岸（z<-70 * WD・x<60 * WD）に居れば、柴田の先手は北国街道から岸の道を西へ下り、本人の七十m 東（x は -20〜60）の岸の道の上で当たる
const shibaFrontAt = (pos) => {
  if (pos && pos.z < (K1212SZ ? -60 : -70) * WD && pos.x < 60 * WD) return { x: Math.max(-20 * WD, Math.min(60 * WD, pos.x + 70)), z: NORTH_BACK[1][1], shore: true };
  const [ax, az] = NORTH_BACK[1], bx = SHIBA_FRONT.x, bz = SHIBA_FRONT.z, dx = bx - ax, dz = bz - az;
  const t = pos ? Math.max(0.3, Math.min(1, ((pos.x - ax) * dx + (pos.z - az) * dz) / (dx * dx + dz * dz))) : 1;
  return { x: ax + dx * t, z: az + dz * t };
};
const shibaFront = (F) => F.shibaFront || SHIBA_FRONT;
const joinAt = (F) => F.joinAt || JOIN;
const KATSUIE = { x: 96 * WD, z: -118 * WD };                       // 遠くに見える勝家の旗本（北国街道）
const SAKU_START = { x: -114 * WD, z: 162 * WD };                   // 盛政の勢が山を下りて来た所（余呉湖の西の岸）
// 盛政は湖の西の岸を南へ下り、賤ヶ岳の真下で東へ折れて大岩山へ（初めはどの砦を狙うか分からない）
const SAKU_WAY = [[-104 * WD, 186 * WD], [-95 * WD, 205 * WD], [-60 * WD, 230 * WD], [-22 * WD, 228 * WD], [10 * WD, 192 * WD], [32 * WD, 150 * WD], [46 * WD, 120 * WD]];
const OIWA_WAY = [[LOOK.x, LOOK.z], [20 * WD, 228 * WD], [45 * WD, 180 * WD], [OI.x - 2, OI_GATE.z + 2]];

// ---- 地形 ----
const sstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const inLakeBox = (x, z) => Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) < 1.05;
function natural(x, z) {
  if (!dem) return 4 + 36 * gauss(x, z, FORT.x, FORT.z, 2 * 70 * 70) + 20 * gauss(x, z, OIWA.x, OIWA.z, 2 * 40 * 40) + Math.max(0, -x - 150) * 0.2;
  const m = demSample(dem, x * XY, z * XY) + dem.min;
  let h = toY(m);
  if (m < 84.6) h -= 1.4 * sstep(84.6, 84.0, m);         // 琵琶湖の底
  else h = Math.max(h, 0.18);
  return h;
}
let FORT_H = null, OI_H = null;
function height(x, z) {
  let h = natural(x, z);
  // 山頂の砦は平らに削る
  const df = Math.hypot(x - FORT.x, z - FORT.z);
  if (df < FORT.r + 10) { if (FORT_H === null) FORT_H = natural(FORT.x, FORT.z) - 0.6; h += (FORT_H - h) * (1 - sstep(FORT.r, FORT.r + 10, df)); }
  const dq = Math.hypot(x - OI.x, z - OI.z);
  if (dq < OI.r + 9) { if (OI_H === null) OI_H = natural(OI.x, OI.z) - 0.4; h += (OI_H - h) * (1 - sstep(OI.r + 1, OI.r + 9, dq)); }
  // 飯浦の切通し：峠を道幅だけ掘り下げる（276m の峠を 262m まで）
  const dc = distToPolyline(x, z, CUT);
  if (dc < 6) h = Math.min(h, h + (toY(262) - h) * (1 - sstep(2.2, 6, dc)));
  // 11/6 critic60（十1・二1）：口から峠までの道は、両側を切り立てた切通し（道を一段掘り、脇の土を盛って崖にする）
  const dk = distToPolyline(x, z, CUT_WALL);
  if (dk < 9) { const cut = 1 - sstep(2.4, 3.4, dk), bank = sstep(2.6, 3.6, dk) * (1 - sstep(6, 9, dk)); h += -0.9 * cut + 2.6 * bank; }
  // 余呉湖：岸で水面、湖の底は水面の 1.6 下。湖の楕円の内の陸は水面より上に
  if (inLakeBox(x, z)) {
    const k = sstep(0.3, 0.7, lakeAt(x, z));
    h = Math.max(h, WY + 0.25) * (1 - k) + (WY - 1.6) * k;
  }
  return h;
}

// 水の板：余呉湖（楕円）と琵琶湖（西の岸の外）。描く数は二つ
function waterMeshes(rt) {
  // 11/5 check60（八1）：一色の板に見えた。余呉湖は「鏡湖」と呼ばれる静かな湖面。川と同じ作りで空を映し、風のさざ波で砕く（流れの筋は描かない）
  const mat = rippleWater(liteMat({ color: 0x3e5258, roughness: 0.16, metalness: 0, envMapIntensity: 0.9 }), 0.4, 0.9, 2.6, rt.world.hemi?.color, false, null, null, false, true);
  const yogo = new THREE.CircleGeometry(1, 56);
  yogo.rotateX(-Math.PI / 2); yogo.scale(LAKE.rx, 1, LAKE.rz);
  const biwa = new THREE.PlaneGeometry(280 * WD, 270 * WD);
  biwa.rotateX(-Math.PI / 2);
  for (const [g, x, y, z, name] of [[yogo, LAKE.x, WY, LAKE.z, '余呉湖'], [biwa, -260 * WD, 0.08, 265 * WD, '琵琶湖']]) {
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z); m.name = name; m.receiveShadow = true;
    m.matrixAutoUpdate = false; m.updateMatrix();
    rt.scene.add(m);
  }
}

// ---- 兵の装い ----
// 柴田方は二つ雁金の旗。羽柴方の旗は 'oda' の兵も含めて全部、天正十一年の五三桐に染め替える（world.armyFlagKinds。豊臣編に織田の旗を出さない・kaito AQ4）
// 11/5 check60：佐久間盛政の手は佐久間の丸に三引両、丹羽長秀の隊は直違（家ごとの旗。柴田の旗は勝家の一門と勝政の手だけ）
const SHIBATA = { faction: 'nobukatsu', flag: 'kari' };
const SAKUMA = { faction: 'nobukatsu', flag: 'sakuma' };
const NIWA = 'sujikai';
const HASHIBA = 'kiri53';
// 11/18 クラウド持ち主：中川清秀の砦・本陣・隊は中川クルス（花クルスで推した。山崎の中川と同じ）。前は羽柴の桐を借りていて、大岩山が誰の砦か見分けられなかった
const NAKA = 'kurusu';
// 陣形の塊：槍の足軽を主に、鉄砲・徒歩侍を混ぜる（兵の割合の決まりに寄せる）
const foeList = (n, o = {}) => {
  const s = Math.max(1, Math.round(n * 0.12)), g = Math.max(1, Math.round(n * 0.14));
  return [{ type: 'ashigaru', n: Math.max(1, n - s - g), o: { flagScale: 1, ...o } }, { type: 'samurai', n: s, o }, { type: 'gun', n: g, o }];
};
const live = (g) => !!g && g.units.some((u) => u.alive && !u.gone);
// 敗走・退却・負傷離脱した兵を、まだ戦う数に含めない（倒れた負傷兵を探し回らせない）
const SZ1224HG_OFF = /[?&]sz1224hg=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 拝郷の手傷の退きに狙えない印を戻す（tick）
const nLive = (g) => (!g || g.routed || g.order === 'retreat' ? 0 : g.units.reduce((n, u) => n + (u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.downed && !u.woundOut && !u.rearWound ? 1 : 0), 0));
// 逃げた兵・戦えなくなった兵を、まだ道を塞ぐ殿として数えない。
const shoreLeft = (groups) => (groups || []).reduce((n, g) => n + (g.routed || g.order === 'retreat' ? 0 : g.units.reduce((s, u) => s + (u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.downed && !u.woundOut && !u.rearWound ? 1 : 0), 0)), 0);
// 柵や倒れた負傷兵を守備兵・寄せ手に数えない。
const nearCount = (rt, team, p, r) => rt.army.units.reduce((n, u) => n + (u.alive && !u.gone && !u.isStruct && !u.civ && !u.fleeing && !u.noTarget && !u.downed && !u.woundOut && !u.rearWound && !u.group?.routed && u.group?.order !== 'retreat' && u.team === team && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < r ? 1 : 0), 0);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// 段を離れた後や敗北後に、古い知らせ・柵の破壊・追手の追加を実行しない。
function phaseAfter(rt, sec, fn) {
  const phase = rt.flags.phase;
  rt.after(sec, () => {
    if (!rt.over && !rt.flags.ending && rt.flags.phase === phase) fn();
  });
}
const MOUTH = { x: FORT.x + FORT.r + 4, z: FORT.z };     // 賤ヶ岳の砦の東の口（柵の切れ目）
// 12/12 08:10 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0622：段8 が大岩山の南の坂から東の口まで約三百二十m＝K834 で場が1.6倍になり歩くだけで150〜186秒・一度は九百四十五秒止まり）：
//   段8 の下がる先を、同じ退く道の上の賤ヶ岳の東の物見（砦の北東の肩・段9 の東の肩の傍）に。道は約二百二十m、段9 の秀吉を迎える所まで五十m（?k1212s8=0 で前の東の口）
const K1212S8 = !/[?&]k1212s8=0(&|$)/.test(globalThis.location?.search || '');
const K1212S8B = !/[?&]k1212s8b=0(&|$)/.test(globalThis.location?.search || '');
// 12/26 ⑭（1.14 途中から続ける）：記録に入るのは flags の印だけで、時の約束は戻らない（?tsu2=0 で前）
const TSU2 = !/[?&]tsu2=0(&|$)/.test(globalThis.location?.search || '');
const LINE8 = K1212S8 ? { x: LOOK.x + (MOUTH.x - LOOK.x) * 0.12, z: LOOK.z + (MOUTH.z - LOOK.z) * 0.12 } : MOUTH;
const DAWN_AT = { x: -82 * WD, z: 256 * WD };                      // 夜明けに主人公が立つ所（砦の西の肩。切通しの口まで三十五歩ほど）
// 目標（goals5.js が並べる。段の一行は場所と行い。四つの段だけ。「敵を何人討つ」で埋めない・stageGoalsOnly。携帯の横で一行に収まる長さ）
// 11/5 check60：844 の横で九字ほどで二行に折れた（写真）。九字までに縮める
// 11/6 critic60（十1・三1）：だれを討つ・だれを追うかを書く。夜の美濃大返しも段にする（本陣で秀吉を迎える）
// 11/10 改訂（docs/shizugatake_spec_1109.md）：砦を守る側から、奪い返す側へ。十三の段（携帯の横で一行に収まる長さ）
// 赤い▼を付ける敵：本人を狙う者（四十m 内）と二十五m 内の敵から近い七人（岩石城・根白坂・上田と同じ形。コマごとに一度だけ選ぶ）
function shizuFoeSign(rt, u) {
  const me = rt.player.u, p = me.pos;
  if (rt._triT !== rt.t) {
    rt._triT = rt.t; const near = rt._triNear || (rt._triNear = new Set()); near.clear();
    const c = rt._triCand || (rt._triCand = []); c.length = 0;
    // 11/19 05:30 クラウド持ち主 ⑥（345秒 東の口から肩への写真：本人を狙う佐久間の兵が十七人いて▼が十七並び、兵より印が目立った）：
    //   三木と同じく、本人を狙う者も同じ候補に入れて近い順に七つまで。四十m より遠い狙い手は外す
    // 12/01 K738 iMac：全兵の巡りは番号で読む（入れ物を作らない・同じ順・同じ答え）
    for (let _a = rt.army.units, _k = 0; _k < _a.length; _k++) { const v = _a[_k]; if (!v.alive || v.team === me.team || v.isStruct) continue; const d = (v.pos.x - p.x) ** 2 + (v.pos.z - p.z) ** 2; const aim = v.target === me || v.atk?.target === me; if (d < 625 || aim && d < 1600) c.push(d, v); }
    for (let k = 0; k < 7 && c.length; k++) { let bi = 0; for (let j = 2; j < c.length; j += 2) if (c[j] < c[bi]) bi = j; near.add(c[bi + 1]); c.splice(bi, 2); }
  }
  return rt._triNear.has(u);
}
const K1211T = !/[?&]k1211t=0(&|$)/.test(globalThis.location?.search || '');
const K1212S3 = !/[?&]k1212s3=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 11:45 段3 の山道の柴田の備を黙らせる
const SZAT3 = !/[?&]szat3=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 17:10 段4〜8 は同時の打ち込み三人まで
const SZS3P = !/[?&]szs3p=0(&|$)/.test(globalThis.location?.search || '');
const SZAT3L = !/[?&]szat3l=0(&|$)/.test(globalThis.location?.search || '');
const SZJ9 = !/[?&]szj9=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 22:55 段9 落ち合う所に着いた後の待ち
const SZAT3M = !/[?&]szat3m=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 22:20 段9〜10 も同時の打ち込み三人まで
const SZCAPD = !/[?&]szcapd=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 13:30 段4〜13 の一秒の合わせを player_hurt の床の後にも
const SZ1223S3 = !/[?&]sz1223s3=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 08 UTC 段3 の間、柴田の備を湖の西の岸の持ち場へ歩かせ戻す
const SZ1223Q = !/[?&]sz1223q=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 段5・段13 の印に着いた時の下知と寄せ・静けさで進む
const SZ1223R = !/[?&]sz1223r=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 段13 の印に着いた後、寄らない近くの敵の組を四秒ごとに本人へ向ける
const SZ4Q = !/[?&]sz4q=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 13:50 段4・段5 の持ち場で六秒敵が居なければ次へ
const SZ13F = !/[?&]sz13f=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 14:00 段12・13 の砦の内に残った味方の新手は本人が三十m の内でも小門を回す
const SZHC = !/[?&]szhc=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 20:20 段11〜13 の一太刀を部位の倍の後で18まで
const SZHJ = !/[?&]szhj=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 13 UTC 秀吉の本陣の形は読み込みの間に組む
const HIDE_CAMP = { mon: 'kiri53', people: false, fire: true, noUma: true, yoroi: false };   // 秀吉が落ち合う所の本陣（HASHIBA の桐）
const SZ1219B = !/[?&]sz1219b=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 09 UTC 段12 の殿は段11 の入りに道の半ばへ
const SZ1226GN = !/[?&]sz1226gn=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 退く段で本人を撃つ敵の鉄砲は二つの組まで
const SZ1219G = !/[?&]sz1219g=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 18 UTC 段10・11 の敵を段8 の間に大岩山と北の線へ歩かせて置く
const SZ1219H = !/[?&]sz1219h=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 21 UTC 陥ちた大岩山の傍が持ち場の羽柴の後備えを賤ヶ岳の側へ
const SZ1219I = !/[?&]sz1219i=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 22:45 UTC 段10 の打って出る守りと斬り合う間を本人が砦の内へ着くまで延ばす
const SZ1220L = !/[?&]sz1220l=0(&|$)/.test(globalThis.location?.search || '');   // 12/20 01 UTC 段3 の間は共通の間の押し寄せで柵の前の寄せ手を山道へ呼ばない
const SZ1220F7 = !/[?&]sz1220f7=0(&|$)/.test(globalThis.location?.search || '');   // 12/20 04 UTC 段7 の入りに本人の四十五m 内の柴田の備を黙らせる
const SZ1220H = !/[?&]sz1220h=0(&|$)/.test(globalThis.location?.search || '');   // 12/20 01 UTC 段3 で起こされた柴田の備はまた黙らせる
const SZ1220G = !/[?&]sz1220g=0(&|$)/.test(globalThis.location?.search || '');   // 12/20 04 UTC 大岩山に居座る佐久間勢を西の端の群れから歩かせず、砦の内に置く   // 12/20 01 UTC 段3 で起こされた柴田の備はまた黙らせる
const SZSG = !/[?&]szsg=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 20:40 段12 の道に佐久間の殿
const SZ8CAP = !/[?&]sz8cap=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 19 UTC 段8 の場所を問わない上限
const SZ12C = !/[?&]sz12c=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 19 UTC 段12 は岩崎山の東の角で殿と当たり、そこで陣払いを見る
const SZ1223J = !/[?&]sz1223j=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 17 UTC 段9 で本人が東の肩から遠ければ、秀吉の旗本が本人の近くまで下りて落ち合う
const SZ1223K = !/[?&]sz1223k=0(&|$)/.test(globalThis.location?.search || '');
const SZ1225FE = !/[?&]sz1225fe=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 柵の際で止まる羽柴の後備えも見る
const SZ1224A = !/[?&]sz1224a=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 段8 の近くに組んだ一の追手は残り一人で尽きたとみなす   // 12/23 18 UTC 終の逆寄せの間は印を新手（jikanPin）へ
const SZ1224B = !/[?&]sz1224b=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 段6 で本陣に合わさって四秒たてば盛政の本隊を入れる
const SZ1224R = !/[?&]sz1224r=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 17 UTC 段3 の山道の物見と先手の足軽を端の群れから歩かせず道の上に立てる
const SZ1224C = !/[?&]sz1224c=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 01 UTC 段3 の山道の後ろ半分に佐久間の先手の足軽三人
const SZ1224D = !/[?&]sz1224d=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 01 UTC 段12 で殿の傍に着いて刃が交わらなければ四秒半で陣払い
const SZ1224E = !/[?&]sz1224e=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 02 UTC 小門の外の南に出ていれば小門の道点を飛ばす・外では十m で次へ
const SZ1224F = !/[?&]sz1224f=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 04 UTC 段4・段5 で柵を挟んで寄せ手と三秒睨み合えば、その間の柵を寄せ手が引き倒す
const SZ1226NH = !/[?&]sz1226nh=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 段⑤・⑥の中川の旗本は十四m 内の敵へ出る
const SZ1226NS = !/[?&]sz1226ns=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 段④の中川の旗本も十四m 内の敵へ出る
const SZ1226YH = !/[?&]sz1226yh=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 勝家の退いた後の小姓衆・騎馬は横に並び二十四m 内の敵へ出る
const SZ1226H9 = !/[?&]sz1226h9=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 段8・段9 の黙らせた柴田の備は本人への刃が四割・段8 も二秒ごとに黙らせる
// 黙らせた組の本人への刃を四割に（元の値は組に置き、戻す時に返す。二度掛けない）
function szSoft(g) { if (!g || g._szSoft) return; g._szSoft = [g.dmgMultPlayer]; g.dmgMultPlayer = (g.dmgMultPlayer ?? g.dmgMult ?? 1) * 0.4; }
function szSoftEnd(g) { if (!g?._szSoft) return; g.dmgMultPlayer = g._szSoft[0]; g._szSoft = null; }
const SZ1224G = !/[?&]sz1224g=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 04 UTC 段12・13 で砦の内に一点に固まった味方の新手は十秒を待たず本人の側へ
// 12/24 09:10 UTC 同じ持ち主（act bot --mobile 0859 の749秒★★：逆寄せの間に『味方の新手』十二人が砦の内 (114,148) に attack のまま一点に重なった＝十一人が一m 半の内でも、
//   一人だけ離れていると固まりと見ず、上の見直しから外れていた）：生きた者の六割（四人以上）が一m 半の内に居れば固まりとみなす（?sz1224cl=0 で前）
const SZ1224CL = !/[?&]sz1224cl=0(&|$)/.test(globalThis.location?.search || '');
const SZ1224H = !/[?&]sz1224h=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 04 UTC 段3 の二十八秒に先手が取り付いた南西の柵を一枚引き倒す
const SZ1224F7B = !/[?&]sz1224f7b=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 18:30 UTC 段7 で黙らせた柴田の備は本人から二十m 離れる所へ道で下がる
const SZ1224D9 = !/[?&]sz1224d9=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 19:50 UTC 段9 の入りと間、本人の四十五m 内の柴田の備を黙らせて二十m 下がらせる
const SZ1224PS = !/[?&]sz1224ps=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 18 UTC 段3 の山道の物見と先手の足軽は端の群れから歩かせず道の上に出す（popOk・fixed）
const SZ1223U = !/[?&]sz1223u=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 20 UTC 段11 の立て直した備は本人へ押し出し、四人以下か三十秒まで段を終えない
const SZ1223S = !/[?&]sz1223s=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 18 UTC 段11 の入りに盛政の本隊が尽きていれば立て直した備を北の線に組む
const SZ1223P = !/[?&]sz1223p=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 14 UTC 段8 の追手を見えない近くに組む（端の陣から歩かせない）
// 画面に映る所か（カメラの前・枠の内）
const szSeen = (rt, x, z) => { const cam = rt.camera; if (!cam) return false; const y = rt.world?.heightAt?.(x, z) ?? 0; const v = new THREE.Vector3(x, y + 1, z).project(cam); return v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; };
const SZ1223T = !/[?&]sz1223t=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 10 UTC 段12 の入りに殿を本人へ向かわせ、道の半ばで斬り合ったら陣払いを見る
const SZWK = !/[?&]szwk=0(&|$)/.test(globalThis.location?.search || '');   // 12/13 段4〜8 の遠景から起きた組の本人への倍 0.3
const SZ8SB = !/[?&]sz8sb=0(&|$)/.test(globalThis.location?.search || '');   // 12/13 段8 の印に柴田の備を指さない
const SZAL12 = !/[?&]szal12=0(&|$)/.test(globalThis.location?.search || '');   // 12/13 段12 で置いて行かれた味方の新手は本人に付いて来る
const SZR12 = !/[?&]szr12=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 23:30 段12 は共通の『新手』を出さず散らせ、殿を一つ目の道に
const SZR12A = !/[?&]szr12a=0(&|$)/.test(globalThis.location?.search || '');   // 12/13 00:50 段12 の入りに味方の新手も北の岸への道を付いて歩く
const SZ8P = !/[?&]sz8p=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 18:25 段4〜8 の佐久間勢の本人への倍 0.3   // 12/12 18:20 段11〜13 も同時の打ち込み三人まで   // 12/12 17:05 段3 の柴田の備の本人への倍 0.3
const SZFL = !/[?&]szfl=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 15:45 段4〜8 の柴田の備の本人への倍を dmgMult があっても書く
const SZFSD = !/[?&]szfsd=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 20:50 UTC 段8 の入りの柵の内の撃ち手は 0.5秒後のコマで据える
const SZKAT = !/[?&]szkat=0(&|$)/.test(globalThis.location?.search || '');   // 12/24 20:40 UTC 段⑪の入りの勝家の旗本は 0.4秒後のコマで作る
const SZGR = !/[?&]szgr=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 01 UTC 段10 の入りの大岩山の佐久間勢は一コマ二人ずつ組む
const SZ1225M = !/[?&]sz1225m=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 01:35 UTC 段3 の山道の物見と先手は士気を上げて踏み止まる
const SZ1225N = !/[?&]sz1225n=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 02:40 UTC 段3 の山道の待ち伏せは崩れず、目の前に居る間は時の上限で段を進めない
const SZKQ = !/[?&]szkq=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 15:50 段⑪の入りの毛受・勝家の組を一コマ二人ずつ
// 12/24 22:50 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 2231 の POSLOG：段⑬で毛受勝照が名乗って一騎打ちに入った十秒後（508〜520秒）、
//   勝家の「退け」で毛受も先手ごと北へ退き、一騎打ちは解け、毛受は本人の三百m 先で味方に討たれた。遊び手の声「簡単すぎる・もっと強い奴と斬り合いたい」）：
//   毛受は勝家の金幣の馬印を乞い受け、身代わりに残って林谷山で討死した（『太閤記』『賤ヶ岳合戦記』）。勝家が退く時、毛受と馬印の持ち手と近くの侍三人は
//   先手から離れて殿としてその場に留まり、本人が十二歩の内に来れば（終の逆寄せの間も）名乗って一騎打ちに出る。新しい兵は作らない（数・強さは同じ）。?sz1224ms=0 で前
const SZ1224MS = !/[?&]sz1224ms=0(&|$)/.test(globalThis.location?.search || '');
function menjoStay(rt) {
  const F = rt.flags, m = F.kmU, old = F.kmG, me = rt.player?.u;
  if (!SZ1224MS || F.kmS || !m || !old || !m.alive || m.gone || m.downed || m.fleeing || m.woundOut || !me) return;
  if (Math.hypot(m.pos.x - me.pos.x, m.pos.z - me.pos.z) > 70) return;
  const take = [m];
  if (F.kmUmaB && F.kmUmaB.alive && !F.kmUmaB.gone && F.kmUmaB.group === old) take.push(F.kmUmaB);
  const sams = old.units.filter((u) => u.alive && !u.gone && !u.fleeing && u.type === 'samurai' && u !== m && Math.hypot(u.pos.x - m.pos.x, u.pos.z - m.pos.z) < 15)
    .sort((a, b) => Math.hypot(a.pos.x - m.pos.x, a.pos.z - m.pos.z) - Math.hypot(b.pos.x - m.pos.x, b.pos.z - m.pos.z)).slice(0, 3);
  take.push(...sams);
  const g = rt.army.addGroup({ team: 1, faction: SHIBATA.faction, name: '毛受勝照の殿', anchor: { x: m.pos.x, z: m.pos.z }, facing: Math.atan2(me.pos.x - m.pos.x, me.pos.z - m.pos.z),
    width: 3, morale: 99, noRout: true, noAI: true, stay: true, formation: 'line', order: 'hold', aggro: 12, seekRange: 14, fleeDir: { x: 0, z: -1 } });
  for (const u of take) {
    const i = old.units.indexOf(u);
    if (i >= 0) { old.units.splice(i, 1); old.initial = Math.max(0, (old.initial || 1) - 1); }
    u.group = g; u.slot = g.units.length; g.units.push(u);
    if (u !== F.kmUmaB) { u.noTarget = false; u.target = null; u.moveTo = null; }
  }
  if (old.leader && old.leader.group !== old) old.leader = old.units.find((v) => v.alive) || null;
  g.initial = g.units.length; g.leader = m; g.kind4 = 'kmS'; F.kmSAn = { x: m.pos.x, z: m.pos.z };
  F.kmS = g; F.groups.push(g);
  if (rt.army.duel && rt.army.duel.foe === m) { g.focus = me; g.order = 'attack'; F.msDuel = rt.t; }
  rt.say('毛受勝照', '殿は退かれよ。金幣の馬印はこの毛受が預かり、ここで食い止める！', 3.4);
}
// 12/25 00:30 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 2251 の二戦目 POSLOG 119〜121 行：殿の毛受が持ち場から22→45m 離れて歩き去った＝
//   本人が別の侍と一騎打ちしている間（A.duel が毛受でない）は持ち場の綱が外れ、hold の毛受が取って返す新手や本人の組を追った）：
//   綱を外すのは毛受その人の一騎打ちの間だけにする（?sz1225mt=0 で前）
const SZ1225MK = !/[?&]sz1225mk=0(&|$)/.test(globalThis.location?.search || '');   // 毛受は本人が遠い間は味方に討ち切られない（update の頭）
const SZ1225MC = !/[?&]sz1225mc=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 12 UTC 段10 の打って出る守りが四人以上なら三十六秒まで
const SZ1225HK = !/[?&]sz1225hk=0(&|$)/.test(globalThis.location?.search || '');   // 拝郷も同じ（mustLive が外れた段10 から）
const SZ1225MW = !/[?&]sz1225mw=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 15:40 毛受・拝郷のとどめを本人に残す共通の口（heroWaitS・heroReach・takeNonPlayer）
const SZ1225MT = !/[?&]sz1225mt=0(&|$)/.test(globalThis.location?.search || '');
const SZ1225K97 = !/[?&]sz1225k97=0(&|$)/.test(globalThis.location?.search || '');   // K1497：本人が討たずに抜けた段は〔済〕を出さない
const SZ1225SC = !/[?&]sz1225sc=0(&|$)/.test(globalThis.location?.search || '');   // 段13 は百五十秒で場所を問わず柴田を退かせる
function menjoStayTick(rt) {
  const F = rt.flags, g = F.kmS, m = F.kmU, P = rt.player?.u;
  if (!g || !m || !P) return;
  t02_shizugatake.menjoUma(rt);
  const A = rt.army, d = Math.hypot(m.pos.x - P.pos.x, m.pos.z - P.pos.z);
  if (F.msDuel) {
    if (m.alive && P.alive && !m.woundOut && d < 24 && (A.duel || rt.t - F.msDuel < 3)) return;
    if (A.duel && A.duel.foe === m) A.duelEnd(false, '');
    m.duelOpponent = false; F.msDuel = 0; F.msDone = true;
    if (g.focus === P) { g.focus = null; g.order = 'hold'; }
    return;
  }
  //   一騎打ちの外では、毛受は殿の持ち場（anchor）から十m より離れない（供回りの寄せ・敵の追いで持ち場を捨てて歩き去らない）
  //   12/25 00:45 UTC：act bot 0016 の二戦目で殿の組に move の行き先が付き、持ち場（anchor）ごと四十m 南西へ歩いた（@ は動く持ち場から測るので小さく見えた）。
  //   殿の持ち場は名乗った所に留め、move は hold に戻す（?sz1225mt=0 で前）
  if (SZ1225MT && F.kmSAn && g.order !== 'flee' && g.order !== 'attack') {
    if (g.order !== 'hold') { g.order = 'hold'; g.dest = null; g.path = null; g.onArrive = null; g.march = false; g.focus = null; }
    if (!g.anchor || Math.hypot(g.anchor.x - F.kmSAn.x, g.anchor.z - F.kmSAn.z) > 1) g.anchor = { x: F.kmSAn.x, z: F.kmSAn.z };
  }
  const an = g.anchor;
  if (m.alive && an && !(A.duel && SZ1225MT ? A.duel.foe === m : A.duel) && g.order !== 'flee' && Math.hypot(m.pos.x - an.x, m.pos.z - an.z) > 10) { m.target = null; m.atk = null; m.moveTo = an; if (g.order !== 'hold') { g.order = 'hold'; g.focus = null; } }
  if (F.msDone || !m.alive || m.gone || m.fleeing || m.woundOut || m.invuln || !P.alive || P.downed || P.hp < P.maxHp * 0.45 || A.duel || d > 12) return;
  F.msDuel = rt.t; m.duelOpponent = true; g.focus = P; g.order = 'attack';
  rt.say('毛受勝照', '修理亮が身代わり、毛受勝照これにあり！　羽柴の若武者、来い！', 3.4);
}
const K1212S3B = !/[?&]k1212s3b=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 13:20 段3 の物見の刃 0.2 を床にも効かせ・組頭の小組は ④ から
const STAGE_TEXT = ['東の物見で砦の並びを見る', '東の物見で佐久間勢の行き先を見る', '大岩山の中川殿へ加勢に走る', '大岩山の南柵を守る', '大岩山の西斜面へ兵を回す', '中川殿の本陣へ合わさる',
  '中川隊と大岩山の南へ退く', '賤ヶ岳の砦まで下がる', '東の肩で戻った秀吉を迎える', '大岩山を取り返す', '大岩山の北で佐久間の備を押し返す', '茂山で前田勢の退きを見る', '岩崎山の南で柴田の先手を押す'];
const STAGE_PLACE = ['東の物見', '東の物見', '大岩山の小門', '南の柵', '西の斜面', '中川の本陣', '大岩山の南の坂', '砦の東の口', '東の肩の道', '大岩山', '大岩山の北', '茂山の北東の肩', '岩崎山の南'];
const STAGE_AT = [0.5, 0.8, 1, 1.3, 1.6, 1.8, 2, 2.3, 2.6, 3, 3.5, 3.7, 4];
const STAGE_POINTS = [LOOK, LOOK, OI_GATE, OI_SOUTH, OI_WEST, OI_HQ, OI_BACK, LINE8, JOIN, OI, SAKU_LINE, K1212SZ ? MAEDA_SEE : MAEDA_LOOK, SHIBA_FRONT];
if (K1212SZ) STAGE_PLACE[11] = '余呉湖の北岸';
if (K1212S8) STAGE_PLACE[7] = '東の物見';
const ST = (p) => STAGE_TEXT[STAGE_AT.indexOf(p)];
// 12/25 11:00 UTC クラウド 賤ヶ岳の持ち主（K1497・K804：act bot --mobile 1046-2 の一戦目は段13 が二十五秒・本人の討4 で勝家が退き、任務が 431秒で済んで戦が十二分に届かなかった）：
//   段13 で味方が先手を討ち崩した時も、本人がこの段で五人討つか七十秒を過ぎるまでは勝家を退かせない（敵が本人の十八歩に居ない時の退き・百五十秒の上限は前の通り・?sz1225k13=0 で前）
const SZ1225K13 = !/[?&]sz1225k13=0(&|$)/.test(globalThis.location?.search || '');
const szOk13 = (rt, st) => !SZ1225K13 || st > 70 || szMine(rt) >= 5;
const szMine = (rt) => (rt.stats?.kills || 0) - (rt.flags.pk0 || 0);   // 12/12：この段で本人が討った数
// 12/25（?okure=0 で前）：段4（岩崎山の南）の刻限は、本人がこの段で何もしていない（当てても討ってもいない）間は進めない。斬る相手が一人も残らない時は進む
const OKURE = !/[?&]okure=0(&|$)/.test(globalThis.location?.search || '');
// ⑰の十（12/25・?k1225h2=0 で前）：段1.3・1.6 は、本人がこの段で当てて・討っていなければ刻（62秒・静けさ）では進めない。
//   その段の寄せ手も砦の周りの敵も尽きた時は、斬る相手がいないので進む
const K1225H2 = !(typeof location !== 'undefined' && /[?&]k1225h2=0(&|$)/.test(location.search));
const szDid = (rt, w) => !K1225H2 || (rt.ownHitT ?? -1) > rt.flags.pt || (rt.flags.meHitT ?? -1) >= rt.flags.pt || nLive(w) === 0 && nearCount(rt, 1, OI, OI.r + 40) === 0;
const stageIx = (p) => { let i = 0; for (let k = 0; k < STAGE_AT.length; k++) if ((p || 0) >= STAGE_AT[k]) i = k; return i; };
const HONJIN = { x: FORT.x + 6, z: FORT.z + 2 };          // 夜に張る秀吉の本陣の前（砦の中）
// 11/5 check60 fix3（時代考証）：天正十一年の先懸けの衆は百〜三百石の若い小姓・馬廻。共通の表の具足は大名になった後の物
//   （清正の長烏帽子形兜と題目の旗・正則の大水牛脇立・嘉明の富士山形・名を書いた指物）なので、この戦では使わない。
//   黒漆の頭形・筋兜に立物なし、威だけ人ごとに替え（同じ姿を二人作らない）、指物は主の羽柴の旗
const KOSHO = ['加藤清正', '福島正則', '脇坂安治', '加藤嘉明', '平野長泰', '片桐且元', '糟屋武則'];
const KOSHO_LACE = [0x232c40, 0x6a4026, 0x9a2e20, 0x5a5650, 0x8a6a3a, 0x3a3226, 0x6a3a2a];
const SHIZU_KACCHU = Object.fromEntries(KOSHO.map((name, i) => [name, { ...KACCHU[name], bowl: i % 2 ? 'suji' : 'zunari', crest: 'none', doStyle: 'okegawa',
  armor: i % 3 === 1 ? 0x2e2620 : 0x1c1a1a, helm: i % 3 === 1 ? 0x2e2620 : 0x1c1a1a, lace: KOSHO_LACE[i], odo: KOSHO_LACE[i],
  haori: 0, menpo: 0, fur: 0, horo: 0, skinDo: undefined, kusazuriBands: undefined, doLaceBands: undefined, flag: HASHIBA, mon: 'none', lac: 'kuro', ref: '' }]));
// 11/6 check60 fix4（時代考証）：秀吉の馬藺の後立と馬毛、利家の金鯰尾と金小札は、伝来の品が安土桃山の後の物で、天正十一年の着用は裏付けがない。
//   秀吉は筋兜・立物なし・黒漆に白糸の威、利家は筋兜・黒漆・毛引威（ほかの戦の復元と同じ考え）。盛政の指物は佐久間の旗（共通の表は織田）
Object.assign(SHIZU_KACCHU, {
  // 清正の後年の仏胴指定を若い小姓の具足へ持ち込まない。
  '加藤清正': { ...SHIZU_KACCHU['加藤清正'], plateDo: null },
  '羽柴秀吉': { ...KACCHU['羽柴秀吉'], crest: 'none', armor: 0x22201c, helm: 0x16120f, fur: 0, haori: 0, menpo: 0, horo: 0, mon: 'none', preserveLace: true, haidateGold: false, flag: HASHIBA, ref: '' },
  '前田利家': { ...KACCHU['前田利家'], bowl: 'suji', crest: 'none', doStyle: 'kebiki', armor: 0x22241e, helm: 0x22241e, lace: 0x554732, odo: 0x554732,
    goldKozane: false, suneateGold: false, suneateColor: 0x22241e, lac: 'kuro', haori: 0, menpo: 0, fur: 0, horo: 0, flag: 'maeda', ref: '' },
  // 盛政の所用品は未確認。甘棠院伝来の縹糸威最上胴丸具足を手本にした復元（docs/generals_look_1108/佐久間盛政.md）。
  '佐久間盛政': { ...KACCHU['佐久間盛政'], bowl: 'suji', crest: 'none', doStyle: 'sugake',
    armor: 0x24221f, helm: 0x24221f, lace: 0x3c5a8a, odo: 0x3c5a8a, lac: 'kuro',
    haori: 0, menpo: 0, mon: 'sakuma', flag: SAKUMA.flag, ref: '' },
});

// 11/6 check60 六度目（九1・九3・十二1）：共通の任務札は今の一行だけ・両軍の棒は止めてある・敵の▼は近い数人まで。
//   この戦では目標の札（hud_goals）で①〜④を始めから並べ、両軍の残りの棒と数を上に出し、四十 m 内の見える敵の残りにも赤い▼を付ける（箕作・真田丸と同じ作り）。
const SZ_BOARD_CSS = `
/* 行き先は画面の内外とも▼一つ。共通の矢印の形をこの戦へ持ち込まない。 */
html:root body #hud.shizu-goals #goal-sign .gs-tag i { clip-path:polygon(0 0,100% 0,50% 100%) !important; }
html:root body #hud#hud#hud.shizu-goals #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud.shizu-goals #armybar .clock { visibility:hidden !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.shizu-goals :is(#armybar, #h-prog) { visibility:hidden !important; }
html:root body #hud#hud#hud.shizu-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.shizu-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.shizu-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(300px, 40vw) !important; box-sizing:border-box;
 padding:7px 11px 8px 9px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;
}
html:root body #hud#hud#hud.shizu-goals #h-prog#h-prog.goal-mode .pg-goals li { display:flex !important; white-space:normal !important; color:#e6dfd2 !important; font-size:14px !important; }
${Array.from({ length: STAGE_TEXT.length - 4 }, (_, k) => `html:root body #hud#hud#hud.shizu-goals[data-shizu-window="${k}"] #h-prog#h-prog.goal-mode .pg-goals li:nth-child(n+${k + 6})${k ? `, html:root body #hud#hud#hud.shizu-goals[data-shizu-window="${k}"] #h-prog#h-prog.goal-mode .pg-goals li:nth-child(-n+${k})` : ''} { display:none !important; }`).join('\n')}
html:root body #hud#hud#hud.shizu-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
html:root body #hud#hud#hud.shizu-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.shizu-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.shizu-goals #h-prog#h-prog.goal-mode .pg-goals h3 { display:none !important; }
/* 段が変わる時の中央の青い札は右上の任務と同じ字で、874×402 では左下の命の札に重なり戦場の三分の一を食っていた（11/11 見回り せ）。青い札は出さない。 */
html:root body #hud#hud#hud.shizu-goals #center-call .cc.blue { display:none !important; }
html:root body #hud#hud#hud.shizu-goals #center-call .cc { max-width:100%; box-sizing:border-box; padding:4px 6px; font-size:16px; line-height:1.35; letter-spacing:0; }
/* 番号は共通の本文に含まれる。二重の番号で本文の幅を削らない。 */
html:root body #hud#hud#hud#hud.shizu-goals #h-prog#h-prog.goal-mode .pg-goals li::before { content:none !important; }
@media (max-height:500px) {
 html:root body #hud#hud#hud#hud.shizu-goals #h-prog#h-prog.goal-mode {
  top:calc(8px + env(safe-area-inset-top,0px)) !important; bottom:auto !important;
  width:min(300px,36vw) !important; max-width:36vw !important; padding:6px 8px !important;
 }
 html:root body #hud#hud#hud#hud.shizu-goals #h-prog#h-prog.goal-mode .pg-goals li {
  font-size:13px !important; line-height:1.25 !important; gap:5px !important;
 }
 html:root body #hud#hud#hud#hud.shizu-goals #h-prog#h-prog.goal-mode .pg-goals li.now {
  font-size:16px !important; line-height:1.3 !important; padding:2px 0 !important;
 }
}`;
function shizuBoard(rt) {
  const hud = rt.hud;
  if (!hud?.root || typeof document === 'undefined') return;
  hud.root.classList.add('shizu-goals');
  const style = document.createElement('style');
  style.textContent = SZ_BOARD_CSS;
  document.head.appendChild(style);
  const progress = hud.progress;
  hud.progress = function (battle) {
    const out = progress.call(this, battle);
    if (battle === rt && this.prog && !rt.over) {
      // 十三段の順序を保ち、今の段と次の行いを五つまで並べる。
      // 終盤は最後の五つを残し、達成済みの四件だけで次の行いを隠さない。
      // 11/18 K358：共通の札が今の段の一行だけになった後も窓をずらし続け、④から先は右上の任務が消えていた（874×402 の写真）。並びが五つ以下の時は窓をずらさない
      // 11/17 K358 iMac n-k15：行が一つの時は窓を当てない（二つの枝を合わせた）
      const rows = hud.root.querySelectorAll('#h-prog .pg-goals li').length;
      const many = (this.prog.querySelectorAll?.('.pg-goals li').length || rows) > 5;
      const windowAt = many ? String(Math.min(stageIx(rt.flags.phase), STAGE_TEXT.length - 5)) : '0';
      if (rows <= 1) { if (hud.root.hasAttribute('data-shizu-window')) hud.root.removeAttribute('data-shizu-window'); }
      else if (hud.root.getAttribute('data-shizu-window') !== windowAt) hud.root.setAttribute('data-shizu-window', windowAt);
      // 一行の任務札の作り（missionSingleLine）は残し、目標の札を描く時だけ外す
      const def = rt.def, one = def.missionSingleLine;
      def.missionSingleLine = false;
      try { goalsTick(this.prog, rt); } finally { def.missionSingleLine = one; }
    }
    return out;
  };
  // 11/6 critic60（五2）：両軍の数は共通の棒の数（.n）一つだけ。ここで棒の脇に二つ目を書かない
  // 敵の兵には頭上に赤い▼（九3）。印は使い回し、見通しは兵ごとに三分の一秒おき
  const foeMarks = hud.foeMarks, tris = [], box = document.createElement('div'), v = new THREE.Vector3();
  // 印だけを置く透明な原点。画面全体を札の領域として扱わせない。
  box.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none';
  box.setAttribute('aria-hidden', 'true');
  hud.root.appendChild(box);
  hud.foeMarks = function (battle) {
    const out = foeMarks.call(this, battle);
    if (battle !== rt) return out;
    const me = rt.player.u;
    const on = me.alive && !rt.over && !rt.choice && !this.introWaiting && !rt.player.camShot && !this.bigmap && !this.root.classList.contains('photo');
    const rects = on ? this.hudRects() : null;
    let n = 0;
    // 12/01 K738 iMac：番号で読む（入れ物を作らない・同じ順）
    if (on) for (let _a = rt.army.units, _k = 0; _k < _a.length; _k++) { const u = _a[_k];
      // 密集しても八十人目で切らず、見える敵全員に所属の印を付ける。
      // 印の要素は tris に残して使い回す。
      // 前田勢と勝政の残兵は攻撃対象から外しても敵のまま。共通の名札が出ない者にも所属の▼を残す。
      if (!u.alive || u.gone || u.dying || u.woundOut || u.rearWound || u.downed || u.isStruct || u.civ || u.team === me.team || u.team > 1 || (u._nearSignOn && !u.noTarget) ||
          u.mesh?.visible === false || u.camHidden || (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2 > 4900) continue;   // 11/6 critic60（九3）：七十 m 内の見える敵は全員
      // 11/18 20:35 持ち主 ⑥（560秒の写真：大岩山の北で赤い▼が十あまり並び、兵より印が目立った）：岩石城・根白坂と同じく、本人を狙う敵と二十五m 内の近い六人だけ
      if (!shizuFoeSign(rt, u)) continue;
      if (!(u._szSeenAt > rt.t - .34 && u._szSeenAt <= rt.t)) { u._szSeen = sightUnit(rt, u); u._szSeenAt = rt.t; }
      if (!u._szSeen) continue;
      v.set(u.pos.x, u.pos.y + (u.mounted ? 3.2 : 2.25), u.pos.z).project(rt.camera);
      if (v.z < -1 || v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;
      // 共通の▼と同じ余白で、任務札・人数・命の棒に補助の印を重ねない。
      const px = (v.x + 1) * VIEW.w / 2, py = (1 - v.y) * VIEW.h / 2;
      let under = false;
      for (const r of rects || []) if (px > r.left - 24 && px < r.right + 24 && py > r.top - 4 && py < r.bottom + 28) { under = true; break; }
      if (under) continue;
      // 11/18 クラウド k365-cloud-07（K374 提出前の画面の崩れ潰し）：▼が画面の上や左右の端からはみ出す所には出さない（丈20px・幅の半分）
      { const ex = (v.x + 1) * VIEW.w / 2, ey = (1 - v.y) * VIEW.h / 2; if (ey < 22 || ex < 12 || ex > VIEW.w - 12) continue; }
      let el = tris[n];
      if (!el) {
        el = tris[n] = document.createElement('span');
        el.textContent = '▼';
        el.style.cssText = 'position:absolute;left:0;top:0;color:#ff4a2e;font-size:18px;line-height:1;-webkit-text-stroke:1px #2a0d06;text-shadow:0 1px 2px #000;pointer-events:none';
        box.appendChild(el);
      }
      n++;
      el.hidden = false;
      el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`;
    }
    for (let i = n; i < tris.length; i++) tris[i].hidden = true;
    return out;
  };
  const dispose = rt.dispose;
  rt.dispose = function () {
    hud.foeMarks = foeMarks; hud.progress = progress; box.remove();
    if (hud.prog) hud.prog.classList.remove('goal-mode');
    hud.root.classList.remove('shizu-goals'); hud.root.removeAttribute('data-shizu-window'); style.remove();
    return dispose.call(this);
  };
}

// bot の道：柵の輪（中心 C・半径 R・口の向き ga）の内外をまたぐ時は口を通り、外で輪を横切る時は輪の外を回る。要らなければ null
function fortWay(u, q, C, R, ga) {
  const uIn = dist(u, C) < R + 1, qIn = dist(q, C) < R - 0.5;
  const gIn = { x: C.x + Math.sin(ga) * (R - 3), z: C.z + Math.cos(ga) * (R - 3) }, gOut = { x: C.x + Math.sin(ga) * (R + 6), z: C.z + Math.cos(ga) * (R + 6) };
  if (uIn && !qIn) return dist(u, gIn) < 2.5 || dist(u, gOut) < dist(gIn, gOut) - 1 ? (dist(u, gOut) < 2.5 ? null : gOut) : gIn;
  if (uIn) return null;
  const t = qIn ? gOut : q;
  // 口へ寄った後は内側まで進む。外側の点から三歩離れただけで
  // 外周回りへ戻すと、口の外と内の判定の間で往復し続ける。
  const dx = u.x - C.x, dz = u.z - C.z;
  const along = dx * Math.sin(ga) + dz * Math.cos(ga);
  const across = dx * Math.cos(ga) - dz * Math.sin(ga);
  if (qIn && (dist(u, gOut) < 3 || along < R + 6 && along > R - 3 && Math.abs(across) < 3)) return gIn;
  const vx = t.x - u.x, vz = t.z - u.z, L2 = vx * vx + vz * vz || 1;
  const k = Math.max(0, Math.min(1, ((C.x - u.x) * vx + (C.z - u.z) * vz) / L2));
  if (Math.hypot(u.x + vx * k - C.x, u.z + vz * k - C.z) < R + 2.5) {
    const a1 = Math.atan2(u.x - C.x, u.z - C.z), a2 = Math.atan2(t.x - C.x, t.z - C.z);
    const da = Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1)), a = a1 + Math.sign(da) * Math.min(Math.abs(da), 0.6);
    return { x: C.x + Math.sin(a) * (R + 7), z: C.z + Math.cos(a) * (R + 7) };
  }
  return qIn ? gOut : null;
}

// michi2（12/25・?michi2=0 で前）：金の▼が砦の柵の向こうを指す時は、遊び手の bot と同じ道（fortWay）の角＝小門を指す（指す点だけ）
function viaPick(rt, p, aim) {
  // 柵の際に居る時だけ（遠くからは前のまま行き先を指す）
  if (dist(p, OI) > OI.r + 12 || clearLine(rt.army, rt.player.u, p, aim, 1.2)) return null;
  return fortWay(p, aim, OI, OI.r, OI_GA);
}

// 11/22 クラウド 賤ヶ岳の持ち主（K564）：記憶4GB 以下の携帯（MEM_BUDGET.real＝205・3GB は180）で本物の兵が予算を越えた
//   （mem=4 の描かずの数えで 30秒 222・120秒 259・510秒 252）。根来・鳶ヶ巣と同じ手：三秒ごとに、本人とカメラから百m 外
//   （カメラの後ろは四十m 外）・持ち場で待つ・斬り合っていない組の名の無い徒の兵を遠い組から外す（一組六人・三百m 外は四人まで残す）。
//   まだ越える時は百五十m 外へ逃げ去った組の名の無い兵を外す。名のある将・侍・旗持ち・馬・本人の組・前線の兵と斬り合いは減らさない。記憶の多い端末とパソコンは今まで通り
const SZ_MEMLO = SZ_TOUCH && MEM_BUDGET.real && MEM_BUDGET.real <= 180;   // 11/28 K564：記憶3GB 以下の携帯
// 12/25 18 UTC クラウド 賤ヶ岳の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」）：
//   この戦の外し（despawn）は、画面の枠の中で霧の手前に居る兵には一人もしない（画面の外か霧の奥だけ）。?sz1225fv=0 で前
const SZ1226Q4 = !/[?&]sz1226q4=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 段4・段5 で本人の近くに敵が来ない時に寄せ手を向け直す
const SZ1226Q5 = !/[?&]sz1226q5=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 11:50 段4・段5 の向け直しは、その段の寄せ手が本人の傍に居るかで見る
const SZ1225P_R = /[?&]sz1225p=0(&|$)/.test(globalThis.location?.search || '') ? 6 : 9;   // 12/25 18:30 南柵の印の下知の輪（下の段4）
const SZ1225FV = !/[?&]sz1225fv=0(&|$)/.test(globalThis.location?.search || '');
const szInFrame = (rt, u) => SZ1225FV && inFrameSpot(rt, u.pos.x, u.pos.z, 2);
function szDespawn(rt, u) { if (szInFrame(rt, u)) return false; rt.army.despawn(u); return true; }
const _szMemFw = new THREE.Vector3();
function shizuMemTrim(rt, dt, add = 0) {
  const F = rt.flags;
  // 11/30 クラウドか（K659）：記憶の多い携帯（予算なし）も上限 250 で外す（mem_budget 150 --mobile 描かずで 60秒 293・135秒 267＝山 297。越えは百m 外で待つ羽柴の後備え・桑山の手・高山右近の備）
  const cap = Math.min(MEM_BUDGET.real ?? Infinity, 250);
  if (!SZ_TOUCH || !rt.player?.u) return;
  if (!add && (F._capT = (F._capT || 0) - dt) > 0) return;
  if (!add) F._capT = SZ_MEMLO || !MEM_BUDGET.real ? 0.5 : 3;   // 11/30 K659：予算なしの携帯も半秒ごと（一秒の間に立った新手の越えを待たずに外す）   // 11/28 K564：記憶3GB は半秒ごと（30秒 187＝三秒の間に柴田の備・羽柴の後備えが立った越えを待たずに外す）・予算なしは一秒ごと
  let over = add - cap; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
  if (over <= 0) return;
  const me = rt.player.u.pos, cam = rt.camera?.position;
  const farR = (p, R) => Math.hypot(p.x - me.x, p.z - me.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R);
  const fw = cam && rt.camera.getWorldDirection ? rt.camera.getWorldDirection(_szMemFw) : null;
  const behind = (p) => fw && cam && ((p.x - cam.x) * fw.x + (p.z - cam.z) * fw.z) < -0.3 * Math.hypot(p.x - cam.x, p.z - cam.z);
  const outOfSight = (p) => farR(p, 100) || (behind(p) && farR(p, 40));
  const keep = (u) => u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho' || u.type === 'samurai';
  const gs = [];
  for (const g of rt.army.groups) {
    // 12/20 04 UTC クラウド 賤ヶ岳の持ち主（act bot 0411 の写し：段8 の間、大岩山に居座る佐久間勢 十人がこの外しで四人に減らされ、段10 で本人の取り返す相手が居なかった）：
    //   段10 の任務の相手（kind4 oiwa）は外さない（十二人だけ・?sz1220g=0 で前）
    if (g.isPlayerSquad || g.routed || g.order !== 'hold' || !g.units || (SZ1220G && g.kind4 === 'oiwa')) continue;
    const us = g.units.filter((u) => u.alive && !u.gone);
    const lo = us.every((u) => farR(u.pos, 300)) ? 4 : 6;
    if (us.length <= lo || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30)) || !outOfSight(u.pos))) continue;
    const c = g.center ? g.center() : us[0].pos;
    gs.push({ us, lo, d: Math.hypot(c.x - me.x, c.z - me.z) });
  }
  gs.sort((a, b) => b.d - a.d);
  for (const { us, lo } of gs) {
    if (over <= 0) break;
    const cut = us.filter((u) => !keep(u)).reverse();
    for (let k = 0; k < cut.length && over > 0 && us.length - k > lo; k++) { try { if (szDespawn(rt, cut[k])) over--; } catch (e) { /* そのまま */ } }
  }
  // 11/28 クラウド 賤ヶ岳の持ち主（K564）：mem=3 の60秒で 224人。越えは動いている（order=move）佐久間の先手・柴田の備の寄せ（28〜139m）。
  //   百五十m 外・見えない所に居るだけの組（斬り合い・狙い無し）は名の無い徒と名の無い侍を遠い組から四人まで残して外す（360秒は羽柴の後ろの侍の組が残った）。
  //   名のある将・馬・旗持ち・前線と斬り合いは減らさない
  if (over > 0) {
    const keep2 = (u) => u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho';
    const ms = [];
    for (const g of rt.army.groups) {
      if (g.isPlayerSquad || g.routed || g.order === 'flee' || !g.units || (SZ1220G && g.kind4 === 'oiwa')) continue;
      const us = g.units.filter((u) => u.alive && !u.gone);
      if (us.length <= 4 || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive) || !(farR(u.pos, SZ_MEMLO ? 100 : 150) || (behind(u.pos) && farR(u.pos, 60))))) continue;
      const c = g.center ? g.center() : us[0].pos;
      ms.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
    }
    ms.sort((a, b) => b.d - a.d);
    for (const { us } of ms) {
      if (over <= 0) break;
      const cut = us.filter((u) => !keep2(u)).sort((a, b) => (a.type === 'samurai') - (b.type === 'samurai')).reverse();
      for (let k = 0; k < cut.length && over > 0 && us.length - k > 4; k++) { try { if (szDespawn(rt, cut[k])) over--; } catch (e) { /* そのまま */ } }
    }
  }
  if (over > 0) for (const g of rt.army.groups) {
    if (over <= 0) break;
    if (g.isPlayerSquad || !g.units || !(g.routed || g.order === 'flee')) continue;
    for (const u of g.units) {
      if (over <= 0) break;
      if (!u.alive || u.gone || keep(u) || !(farR(u.pos, 150) || (behind(u.pos) && farR(u.pos, 40)))) continue;
      try { if (szDespawn(rt, u)) over--; } catch (e) { /* そのまま */ }
    }
  }
  //   11/30 stall_kick 係 Mac（K659・一秒ごとの数え 300 --mobile：41秒 252・64秒 269・101秒 256）：越えの時は佐久間の本隊・旗本（149〜158m を寄せる）・
  //   佐久間の先手（196m）・中川清秀の本陣（228m）・前田利家の隊（333m）が皆 百五十m 外なのに、寄せ（move）や狙いのある組で上の手では外せなかった。
  //   まだ越える時だけ、本人とカメラから百八十m 外に全員が居る組を、遠い組から名の無い徒・侍を八人まで残して外す（将・馬・旗持ちは残す。寄って来てからは減らさない）
  if (over > 0) {
    const keep3 = (u) => u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho';
    const fs = [];
    for (const g of rt.army.groups) {
      if (g.isPlayerSquad || !g.units || (SZ1220G && g.kind4 === 'oiwa')) continue;
      const us = g.units.filter((u) => u.alive && !u.gone);
      if (us.length <= 8 || us.some((u) => u.isPlayer || !farR(u.pos, 180))) continue;
      const c = g.center ? g.center() : us[0].pos;
      fs.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
    }
    fs.sort((a, b) => b.d - a.d);
    for (const { us } of fs) {
      if (over <= 0) break;
      const cut = us.filter((u) => !keep3(u)).reverse();
      for (let k = 0; k < cut.length && over > 0 && us.length - k > 8; k++) { try { if (szDespawn(rt, cut[k])) over--; } catch (e) { /* そのまま */ } }
    }
  }
}

const t02_shizugatake = {
  realCap: SZ_TOUCH ? Math.min(250, (MEM_BUDGET.real ?? 250) - (SZ_MEMLO ? 12 : 0)) : 250 + fujinRealN('t02_shizugatake'),   // 11/28 K564：記憶3GB の携帯は布陣の備が本人の八十m 内で上限を十二越えて立つ分（fujin_place）を先に引く（60秒 197・90秒 188→予算180 の内へ）
    // 11/19 army-07・11/22 K564 携帯は記憶の予算まで
  stackAllAttack: true, // 11/18 よ：act bot 311秒 中川清秀の本陣11人が attack のまま (79,95) に重なる★★。狙い無しで重なる attack 組を渦に散らす
  quietArmyCalls: true,   // 11/17 K358 iMac n-k15：中央の「味方が総崩れ」「敵が横から回り込む」「味方が追撃に移った」を出さない（場面が変わって味方の数が落ちた時に崩れと出た・字の札は出さない決まり）
  // 十三の段を、実際の入口から順に作り直す（続きから始める時。前の段は声と時の約束を出さずに流す）
  checkpointStep: (rt) => rt.flags.phase,
  resumeSteps: [
    [0.5, function (rt) { rt.flags.holdPlayer = false; Open.startOpen(rt, this.ctx(rt)); }],
    [0.8, 'march'], [1, 'relief'], [1.3, 'south'], [1.6, 'west'], [1.8, 'hq'], [2, 'fall'], [2.3, 'backline'],
    [2.6, 'returnHide'], [3, 'retake'], [3.5, 'pushSaku'], [3.7, 'watchMaeda'], [4, 'pushShibata'],
  ],
  noCouriers: true,
  // 11/6 六度目（時代考証）：共通の使番の「加藤清正殿の備え、前方にて陣を移す」を出さない（天正十一年の小姓は備を持たない。段の知らせは台詞で足りる）
  noAllyReports: true,
  noTaisho: true,
  noReserve: true,
  frontlineDensity: false,
  // 奥の乱戦の補い（front_fill）は置かない：史実でいない所に軍勢を置かない・見せかけの軍勢を出さない（kaito AP10・AQ6）
  noFrontFill: true,
  // 新手の中心だけ歩けても、横陣の端が大岩山の急斜面に落ちると
  // 本陣へ向かったまま止まる。備の幅と、前線までの歩ける道を先に調べる。
  reserveOk(rt, p, foe) {
    const W = rt.world, me = rt.player?.u;
    if (!me) return false;
    // 11/18 クラウド持ち主：奪還の後、味方の新手が大岩山の北の柵の外 (73,87)(75,78)(74,93) に置かれ、柵の内の持ち場へ向かって
    //   一点に重なり止まった（act bot 617・653・905秒）。奪還より後は砦と柵の周り24m に新手を置かない
    if (rt.flags.phase >= 3 && Math.hypot(p.x - OI.x, p.z - OI.z) < OI.r + 13) return false;
    // 11/18 クラウド持ち主：段10「大岩山を取り返す」で、東の肩から大岩山へ下る道の途中 (43,200)(54,157) に敵の新手が40〜49人湧き、
    //   本人が100〜240秒そこで斬り合って段10 が長引いた（act bot 1113秒）。佐久間勢は砦に居る。段10 の敵の新手は砦から50m の内だけ
    if (foe && rt.flags.phase >= 2.6 && rt.flags.phase <= 3 && Math.hypot(p.x - OI.x, p.z - OI.z) > 50) return false;
    // 11/18 07:55 クラウド持ち主：act bot 322秒（段8 退く）敵の新手3人が大岩山の小門の下 (70,122) に置かれ、attack のまま隊速0で20秒止まった。
    //   落ちた砦の急な裾（砦から30m の内）へ退く段の敵の新手を置かない（佐久間勢は砦の内に居る）
    if (foe && rt.flags.phase >= 2 && rt.flags.phase < 2.6 && Math.hypot(p.x - OI.x, p.z - OI.z) < 30) return false;
    // 11/18 クラウドサ五：中学生 bot 151秒（③加勢に走る間）新手11人が本人から290m 南の (84,392) に置かれ、行き先無しで一点に重なった。reserveOk を持つ戦は共通の「印より遠くへ置かない」が外れるので、本人から110m の内だけに絞る
    if (Math.hypot(p.x - me.pos.x, p.z - me.pos.z) > 110) return false;
    const h = W.heightAt(p.x, p.z);
    for (let dx = -9; dx <= 9; dx += 3) for (let dz = -9; dz <= 9; dz += 3) {
      const x = p.x + dx, z = p.z + dz;
      if (Math.abs(W.heightAt(x, z) - h) > 3 || !W.walkable(x, z, h)) return false;
    }
    return localClear(rt.army, { x: p.x, z: p.z, y: h }, me.pos, true);
  },
  enemyTactics: false,
  // 七段の敵と援軍は段ごとの下知で動かす。「秀吉を迎える」で敵を本陣へ呼ばず、丹羽の控えも引き出さない。
  noGoalFoe: true,
  noFieldMap: true,
  // 11/6 九3：両軍の棒は出す（shizuBoard）。hideArmyPeek を外す
  missionSingleLine: true,
  goalsAllRows: true,
  // 11/5 check60（三3）：右上の一行に段の番号（①〜④）を付けて戦の間ずっと出す。始めの台詞の間も①を出す（「味方の旗へ」に替わらない）
  missionHeading: (rt) => { const i = stageIx(rt.flags.phase); return '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬'[i] + STAGE_TEXT[i]; },
  hidePlayerSign: true,       // 足元の白い輪は出さない（意味の分からない印・標準 五2。本人は縁の光で分かる）
  hideMissionDots: true, hideGuideSteps: true,
  // 行き先は黄色の印一つだけ（ついていく相手の青い印は出さない・kaito AL）。敵は頭上の▼
  noLeaderFollow: true, nearbyAllySignLimit: 0,
  // 12/07 クラウドか K781：左右・奥の備（sayu_army.js）を布陣図（docs/fujin/t02_shizugatake.md）どおりに。
  //   斬り合ったのは大岩山を襲った佐久間・拝郷と賤ヶ岳の坂の柴田勝政 × 中川・高山・桑山・丹羽・七本槍の小姓衆・戻った羽柴の先手。
  //   前田父子・金森・不破は戦わずに退き、勝家の本陣・徳山・原は内中尾山を動かず、秀長は田上山・木村と木下は堂木山と神明山を守っただけ＝二線に立たせる。
  //   段の前（東の物見の二段）は、まだ佐久間が動く前なので翼を立てない
  sayu: {
    on: (rt) => (rt.flags.phase || 0) >= 1,
    first: /佐久間|拝郷|柴田勝政|中川|高山右近|桑山|丹羽|加藤清正|福島|脇坂|平野|片桐|糟屋|小姓|羽柴の先手/,
    still: (name) => /前田|金森|不破|徳山|原長頼|柴田勝家|勝家の旗本|羽柴秀長|木村|木下|堀秀政|物見|手負い|荷駄/.test(name),
  },
  foeMarks: true,
  enemyTriangleSigns: true,
  foeMarkRange: 70,
  enemySignVisible: (rt, u) => shizuFoeSign(rt, u),   // 共通の▼も同じ六人だけ（11/18 20:35 持ち主）
  // 11/6 九3：味方の名のある将（桑山・丹羽・小姓衆）の名を、近づかなくても出す（既定の 18 では遊んで一度も見えない将がいた）
  nameRange: 60,
  missionPinCaption: '',
  noGroundGuide: true,        // 11/18 持ち主：300秒の大岩山で本人の足元に金の輪と太い白い矢印（hud_ground.js の地面の案内・K172 に反する）→ 描かない。行き先は頭上の▼だけ
  goalSignNoFootArrow: true, // 11/18 20:10 持ち主：450秒の写真でまだ足元の輪の中に▼へ向く白い矢印（goal_sign.js の足元の矢印）→ 描かない
  noTravelArrow: true,        // 同じく足元・画面の端の道の矢印も描かない（hud_travel.js）
  goalSignOnly: true,         // 11/4 jin：行き先は頭上の金の▼一つだけ（持ち場の旗・輪・地面の矢印を重ねない。AP12・BH6）
  goalSignTriangle: true,     // 画面の内外とも矢印に替えず、行き先の▼一つに揃える。
  goalSignNoLabel: true,      // ▼の上に字を出さない（kaito 10/23）
  noGoalCount: true,          // 討つ相手への画面の端の赤い矢印も出さない（BH6・印は真上の▼一つ）
  stageGoalsOnly: true,       // 目標は段の四つだけ（「敵を何人討つ」「深手を負わずに勝つ」を足さない。AW3）
  noHatamotoMass: true,       // 将の後ろの軽い作りの備を置かない（AA・AF）
  // 画面の真ん中の札は、時が飛ぶ所（夜明け）と終わりだけ（kaito AT7・Simple）
  //   11/5 check60（標準 五3'）：名のある将を討った時の「〇〇、討ち取ったり」も大きく短く出す
  bannerAllowed: (rt, t) => rt.over || !!rt.flags.ending || /^四月二十(一)?日|討ち取ったり$/.test(t),
  // 兵の声の家の名：羽柴方は羽柴（豊臣の姓は天正十四年から。天正十一年は羽柴）・柴田方は柴田（信勝方と出さない）
  speakerHouse: { oda: '羽柴', nobukatsu: '柴田' },
  playerAtkMax: 4,
  // 15分の七段（11/8 夜）：斬り合いの段が増え、一度に受ける槍は命の四割まで・一息ごと（山崎・長久手と同じ口）
  playerTaken: 0.5,
  // 12/12 15:55 クラウド 賤ヶ岳の持ち主（act bot --mobile 1546 の四戦のうち倒れ二＝段4〜6 で柴田の備・佐久間の本隊の鉄砲が 25〜45m から一発 19〜28）：
  //   刃と同じく、撃った組の本人への倍（dmgMultPlayer か dmgMult）を弾にも掛ける（共通の gunGroupMult・半分まで・軽くする向きだけ）。?szgg=0 で前
  gunGroupMult: !/[?&]szgg=0(&|$)/.test(globalThis.location?.search || ''),
  // 12/12 13:20 クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 1307 の五戦が全部倒れ、二戦は段3 の山道 95〜114秒に『佐久間の物見』の侍の一太刀 24 と
  //   『佐久間の組頭の手』に囲まれた）：04:30 に物見の本人への刃を 0.2 にしたが、player_hurt の一太刀の床が半分（0.5）止まりで効いていなかった→
  //   段3（③ 大岩山へ走る）の間だけ床の下限を 0.25 に（本人への倍を決めた組だけに効く。④ からは今まで通り）。?k1212s3b=0 で前
  // 12/12 15:45 クラウド 賤ヶ岳の持ち主：段4〜8（南の柵〜賤ヶ岳の砦）も床の下限 0.25（下の柴田の備の本人への倍 0.3 を床に効かせる）。?szfl=0 で前
  floorGmMin: (rt) => (K1212S3B && (rt.flags.phase || 0) < (SZFL ? 2.6 : 1.3) ? 0.25 : 0.5),
  meleeGrace: { rate: 0.05, burst: 0.4, interval: 1.2 },
  closeCombatAssist: true,
  autoTargetCamera: true,
  steadyMeleeCamera: true,   // 斬り合いで敵を選び直しても、視点を勝手に回さない。
  compactIntro: true,
  // 顔を覚えていない時も、黒い人影を出さず、撮れた本人の顔だけを一度出す。
  waitForPortrait: true,
  // 11/6 九度目（critic60 五4）：共通の溜め（十五秒）で、始まってから十六秒も台詞が出ず霧の野を見るだけだった。煙と桑山の声が開戦の溜め
  prelude: false,
  introText: () => '柴田勝家と羽柴秀吉が、余呉湖のまわりの山に砦を築いて睨み合う。秀吉は美濃の大垣にいる。前の砦を守るのは中川清秀・高山右近・桑山重晴。佐久間盛政は夜の間に「中入り」で大岩山を突く。賤ヶ岳の東の物見から、砦の並びを見届けよ。',
  minutes: 15,
  pacingCap: 1500,   // 十三の段で戦いが長引いても、最後の任務の途中で刻限に負けない余裕を持たせる。
  expectMin: 15,             // 進み具合の棒は十五分で（11/8 夜）
  depth: T02_DEPTH,           // 軍勢の厚み・陣立て（t02_shizugatake/depth.js）
  // 11/18 クラウドせ：大岩山の段（加勢に走る〜砦が落ちる）は味方の新手を出さない。act bot で新手の生き残り1〜3人が
  //   大岩山の斜面 (80,116)(113,170)(76,169) で attack のまま20秒止まるのが10〜36回出た。史実でも中川の砦へ援けは届かず落ちた（加勢は主人公の組だけ）。
  // 11/18 cloud-06（iMac の長・連絡帳 951）：③「加勢に走る」（phase 1）まで止めると、走る道で本人ひとりが斬り合い③が93→190〜240秒に延びた。止めるのは砦に着いた後（④南の柵〜）だけ
  reserveNoAlly: (rt) => rt.flags.phase >= 1.3 && rt.flags.phase < 2.3,
  // 12/25 20:40 UTC クラウド 賤ヶ岳の持ち主（重さ・_f19 toyotomi 800 SEED=1：段⑪の入り 637.5秒の一コマ 54ms＝毛受勝照〔騎馬〕の初めての作り 20ms。
  //   支度の見本（prewarmSteps）の形は六百秒の間に形の置き場から追い出される）：毛受は共通の作り置き（army_reserve.js・番号と乱数は作る前へ戻す same）で
  //   軽い形と馬を取り置き、出る一歩は置くだけにする（姿・数・強さ・出る刻は同じ。今福の木村重成・一宮の江村親俊と同じ口）。?sz1225rv=0 で前
  // 12/26 04:20 UTC クラウド 賤ヶ岳の持ち主（重さ・_f19 toyotomi 800 ADDLOG SEED=1：段⑦の入り 316秒の一コマ 77ms＝秀吉の小姓衆〔騎馬〕の初めての作り
  //   福島 9・脇坂 33・加藤嘉明 47・平野 18ms。支度の見本 prewarmSteps の形は三百秒で置き場から追い出される）：七本槍も毛受と同じ作り置き（same）へ入れ、
  //   出る一歩は置くだけ（姿・数・強さ・出る刻・番号は同じ・味方の家は allyGroup と同じ）。?sz1226ks=0 で前
  reserve: (rt) => {
    const q = globalThis.location?.search || '';
    if (/[?&]sz1225rv=0(&|$)/.test(q)) return [];
    const out = [{ team: 1, faction: SHIBATA.faction, type: 'busho', same: true, o: { name: '毛受勝照', horse: true, flag: SHIBATA.flag } }];
    if (!/[?&]sz1226ks=0(&|$)/.test(q)) {
      const fa = rt.def?.sides?.a?.faction || scenario().faction || 'oda';
      for (const name of KOSHO) out.push({ team: 0, faction: fa, type: 'samurai', same: true, o: { name, invuln: true, horse: true, flag: HASHIBA } });
    }
    // 12/26 05:40 UTC クラウド 賤ヶ岳の持ち主（重さ・_f19 ADDLOG＋CPU の標本：290〜337秒『木村隼人正の備』の木村〔騎馬〕の作り 19ms の内 13ms が馬（buildHorse）。
    //   布陣の表の列の将（depth_reserve.js realFromLight の { name, _fjLeader }・組の家は表の旗 kiri53）は顔と具足の色が兵の番号で決まり軽い形の鍵は合わないが、
    //   馬は名で取り置き、出る時の番号で決まった拵え（毛色の三つ）と全く同じ時だけ渡す＝出る馬は作り置きの無い時と同じ）：木村も同じ口へ。?sz1226km=0 で前
    if (!/[?&]sz1226km=0(&|$)/.test(q)) out.push({ team: 0, faction: 'kiri53', type: 'busho', same: true, o: { name: '木村隼人正', _fjLeader: true } });
    // 12/26 06:20 UTC クラウド 賤ヶ岳の持ち主（重さ・_f19 toyotomi 800 ADDLOG SEED=1：段④の入り 54.6秒 佐久間の先手の拝郷家嘉〔騎馬〕の作り 22ms。
    //   支度の見本 szkt2 では温まり切らない）：拝郷も毛受と同じ作り置き（same）へ。姿・数・強さ・出る刻・番号は同じ。?sz1226hg=0 で前
    if (!/[?&]sz1226hg=0(&|$)/.test(q)) out.push({ team: 1, faction: SAKUMA.faction, type: 'busho', same: true, o: { name: '拝郷家嘉', horse: true, hat: 'kabuto_m', flag: SAKUMA.flag } });
    return out;
  },
  lethal: { max: 2, firstAt: 200, gap: 120 },   // 命懸けの戦場（docs/lethal_howto.md）
  // 12/05 15:25 クラウド 賤ヶ岳の持ち主（act bot --mobile 1454：70〜111秒『秀吉の先手（大垣から）』九人が物見の傍 (-5,238) に attack のまま立つ）：
  //   秀吉の先手は美濃大返し（段9）で筋書きの組として来る。布陣の表の広い野の備（wide_field）には大返しの前から立てない
  wideSkip: (r) => /大垣から/.test(r.tai || ''),
  fearKind: { kind: 'fort_raid', note: '砦が急襲され、大岩山が落ちる', w: { losses: 1.2, honjin: 1.3, iso: 1.3 }, line: '砦が危ない！' },
  // 11/18 持ち主（⑥）：物見の方を向くと目の前が砦の南東の柵で▼が隠れた。初めは砦の東の口（出る道）を向く
  spawn: { x: START.x, z: START.z, heading: Math.atan2(FORT.x + FORT.r - START.x, FORT.z - START.z) },
  // 物見へ下りる間は、目線を余呉湖の向こうの燃える大岩山へ上げる（坂の法と杉だけを写さない。共通の口）
  // 物見では佐久間の勢へ、退く時と勝った後は大岩山へ目線を上げる（共通の口・前方の内だけ効く）
  camLookAt: (rt) => {
    const F = rt.flags;
    if (F.phase === 0.8 && live(F.saku)) { const c = F.saku.center(); return { x: c.x, z: c.z, up: 2 }; }
    if (F.phase === 2 || F.ending) return { x: OI.x, z: OI.z, up: 3 };
    return null;
  },
  world: {
    // 11/19 cloud-06（cloud-20・act bot 572秒／自分の act 657秒：本人が大岩山の砦の内の北 (77,90) で、北岸の道の角 (100,-100) へ直に向かい北の柵に当たって止まった）：
    //   bot の歩み（playbot goTo）は印でなくこの道を使う。本人が砦の内か脇に居て行き先が砦より北の時だけ、印と同じ順（陣幕の西→南の小門→東を回る→北へ）に回る。ほかの兵は触らない
    moveWay(army, u, want) {
      if (!u?.isPlayer || !want) return want;
      const x = u.pos.x, z = u.pos.z, dO = Math.hypot(x - OI.x, z - OI.z);
      if (dO > 40 || want.z > OI.z - OI.r - 4) return want;
      const q = u._shzWay || (u._shzWay = { x: 0, z: 0, botRadius: 2 });
      if (dO < OI.r + 1) {
        if (z < OI.z - 3.5) { if (x > OI.x - 4) { q.x = OI.x - 5; q.z = OI.z - 8; } else { q.x = OI.x - 6; q.z = OI.z + 2; } }
        else { q.x = OI.x; q.z = OI.z + OI.r + 3; }
        return q;
      }
      if (z > OI.z + 4 && x < OI.x + 24) { q.x = OI.x + 28; q.z = OI.z + 22; return q; }
      // 11/29 クラウド持ち主（act bot 九戦に二戦、段11〜13 を (103.6,75.4) で立ったまま170秒）：東の角 (OI.x+28, OI.z-25) の二歩の内に着いても
      //   z が角よりわずかに南だと角を返し続け、bot は「着いた」と見て止まった→角の三歩の内では回り道を終えて行き先へ
      if (x >= OI.x + 20 && z > OI.z - 25 && Math.hypot(x - OI.x - 28, z - OI.z + 25) > 3) { q.x = OI.x + 28; q.z = OI.z - 25; return q; }
      return want;
    },
    mountainFormation: true, // 待機中の持ち場と回り込みも、山腹を歩ける範囲に収める。
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    // 11/6 九度目（描いて遊んだ）：霧 0.25 では物見から百八十歩先の燃える大岩山も、⑤の岸から湖も霞んで見えなかった。四月二十日は晴れ（大返しの道は日のあるうちに駆けた）。朝霧を置かない
    //   （world は mist が有れば朝の靄の空・地の霧・山の靄を一揃えで掛け、値を半分にしても写真で変わらなかった）
    seed: 1583, time: 'day', mist: 0,
    slopeFenceTilt: true, // 傷んだ柵も、山腹の両端の根元を地面に残して傾ける。
    // 11/8 陣立ての見せ場（幟の林）：大岩山の佐久間の三つの備（先手・二陣・本陣）は物見から百二十〜二百三十歩。描く遠さを二百五十歩へ（霧は幟と山肌だけ薄くする）
    // K1229SHZ 12/29（kaito「霞で大岩山の砦と余呉湖が見分けられない」）：K834 で戦場を 1.6 倍に広げ物見→大岩山が 180→289m になったのに、描く奥が 250m のままで
    //   砦と湖の手前が切れていた。奥を広げた倍（400m）・霧の端を 900m へ（大岩山の霞 57%→37%）。物見の描く回数 39→52・三角 48千→67千と増えるので、下の shzFarSmall で小物を外して抑える。?k1229shz=0 で前
    landmarkViewFar: K1229SHZ ? Math.round(250 * WD) : 250,
    clearAirFar: K1229SHZ ? 900 : undefined,
    // 11/6 八度目（critic60 二1・十一4）：地を這う霧で物見から燃える大岩山・④の岸から余呉湖が見えなかった。湖の靄を薄く残す
    groundMistScale: 0.15, groundHalf: Math.round(400 * WD), moveLim: Math.round(392 * WD),
    // 12/20 01 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 2226 の685秒★★『兵が戦場の外に出た』12回・味方の侍と足軽 (82,649)・端 627）：前を埋める味方の新手は
    //   見えない所に生まれて端の後詰の群れへ移される時（spawn_hide.js）に『群れ＋(生まれ−持ち場)』へずれて南の端の外に出ていた（山崎・伏見・道明寺・小田原と同じ型）。
    //   同じ f11Edge（このコマに出た兵の真ん中から測る）を立てる。?f11edge=0 で前
    f11Edge: true,
    namedKacchu: SHIZU_KACCHU,   // 先懸けの衆は天正十一年の小姓の姿（上の SHIZU_KACCHU）
    height,
    armyFlagKinds: { oda: HASHIBA, toyotomi: HASHIBA },
    paths: [{ pts: KAIDO, w: 3.5 }, { pts: CUT, w: 2.5 }, { pts: UPHILL, w: 2.5 }, { pts: SHORE_W, w: 2.5 }, { pts: OIWA_WAY, w: 2.5 }, { pts: OI_EXIT, w: 2.5 }, { pts: NORTH_OUT, w: 2.5 }, { pts: NORTH_BACK, w: 2.5 }, ...(K1212SZ ? [{ pts: NORTH_OUT2, w: 2.5 }] : [])],
    clear: (x, z) => Math.hypot(x - FORT.x, z - FORT.z) < FORT.r + 6 || distToPolyline(x, z, KAIDO) < 6 || distToPolyline(x, z, CUT) < 4
      || distToPolyline(x, z, SHORE_W) < 5 || distToPolyline(x, z, UPHILL) < 4 || dist({ x, z }, KINOMOTO) < 22 || distToPolyline(x, z, [[FORT.x, FORT.z], [LOOK.x, LOOK.z], [26 * WD, 218 * WD]]) < 9
      || distToPolyline(x, z, [[FORT.x, FORT.z], [DAWN_AT.x, DAWN_AT.z], [KATSUMASA.x, KATSUMASA.z]]) < 8
      || distToPolyline(x, z, OI_EXIT) < 5 || distToPolyline(x, z, NORTH_OUT) < 6 || distToPolyline(x, z, NORTH_BACK) < 6 || K1212SZ && distToPolyline(x, z, NORTH_OUT2) < 6
      || Math.hypot(x - OI.x, z - OI.z) < OI.r + 12 || distToPolyline(x, z, OIWA_WAY) < 6 || distToPolyline(x, z, [[OI.x, OI.z], [SAKU_LINE.x, SAKU_LINE.z], [SHIBA_FRONT.x, SHIBA_FRONT.z]]) < 7
      // 11/6 九度目：物見の目の前の杉で、燃える大岩山が隠れた。物見から大岩山へ七十歩の目通しを空ける
      || distToPolyline(x, z, [[LOOK.x, LOOK.z], [LOOK.x + (OIWA.x - LOOK.x) * 0.4, LOOK.z + (OIWA.z - LOOK.z) * 0.4]]) < 10,
    trees: 1300, tufts: 2600,
    // 山は杉と雑木、湖と川の低い田（余呉川の谷・木ノ本）は木を置かない
    // 11/6 critic60（二1・八3）：④の岸の道から余呉湖が見えるよう、岸の道の両脇は木を置かない
    //   11/6 九度目（描いて遊んだ）：岸の道と湖の間の杉で、⑤の岸から湖が一度も見えなかった。道から湖までの西の帯は木を置かない
    treeDensity: (x, z) => (inLakeBox(x, z) && lakeAt(x, z) > 0.05 ? 0 : distToPolyline(x, z, SHORE_W) < 13 ? 0
      : x < LAKE.x - 40 && z < 215 * WD && z > 0 && Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) < 1.45 && x > distX(z) ? 0 : height(x, z) < 0.5 ? 0 : height(x, z) < toY(128) ? 0.08 : 1.15),
    groves: [{ x: -92 * WD, z: 318 * WD, r: 14, n: 22, kind: 'sugi' }, { x: 104 * WD, z: 132 * WD, r: 14, n: 20 }],
    fleeOut: (x, z, team) => team === 1 && z < -120 * WD,
  },

  // 行き先は段ごとに一つの決まった場所（kaito AW3「目標の場所は固定」）
  goalSignVia: (rt, aim) => viaGoal(rt, aim, viaPick),
  missionPin(rt) {
    const F = rt.flags, q = F.pin || (F.pin = { x: 0, z: 0, r: 6, hide: 6 });
    if (!rt.player.u.alive || F.ending) return null;
    // 12/23 18:25 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1814：650秒に終の逆寄せ『柴田方の侍大将を討て』が始まっても、印は段13 の岩崎山の南 (93,35) のまま、
    //   着いて六秒なにも起きない K175＝逆寄せの間はこの戦の update が止まり、古い行き先が残った）：天王寺・長久手と同じく、逆寄せの間は新手の侍大将か一番近い兵（jikanPin）を指し、
    //   波の間は出さない（?sz1223k=0 で前）
    if (SZ1223K && jikanOn(rt)) return jikanPin(rt);
    // 開始の下知を待つ間も、次に歩く場所の印を途切れさせない。
    const phase = F.phase || 0.5;
    const P = phase === 4 ? shibaFront(F) : phase === 2.6 ? joinAt(F) : STAGE_POINTS[stageIx(phase)];
    if (!P) return null;
    q.x = P.x; q.z = P.z;
    // 本陣の中心は陣幕と重なるため、南側の開いた場所で合流させる。
    if (phase === 1.8) { q.x = OI_HQ_MEET.x; q.z = OI_HQ_MEET.z; }
    // 本陣は味方と陣幕が並ぶため八歩で合流。未到着のまま印を消さない。
    const post = phase === 1.3 || phase === 1.6 || phase === 1.8;
    q.r = phase === 1.8 ? 8 : post ? 5 : 6;
    q.hide = q.hideDistance = post ? 3 : 6;
    q.label = STAGE_PLACE[stageIx(phase)];
    // 前の持ち場が時間で移った時、遠くから本陣を直接指すと山腹や柵に阻まれる。
    // 本陣へ合流するまでは、山道と南の小門を通れるように示す。
    if (phase === 1.3 || phase === 1.6 || phase === 1.8) {
      const pos = rt.player.u.pos, d = dist(pos, OI);
      const postTarget = phase === 1.3 ? OI_SOUTH : phase === 1.6 ? OI_WEST : OI_HQ_MEET;
      if (d > OI.r + 25) {
        for (const w of OIWA_WAY) {
          if (Math.hypot(w[0] - OI.x, w[1] - OI.z) < d - 10 && Math.hypot(w[0] - pos.x, w[1] - pos.z) > 14) {
            q.x = w[0]; q.z = w[1]; q.label = '大岩山への山道'; break;
          }
        }
      } else if (d >= OI.r - 0.5 && rt.army.wallBetween(pos, -1, postTarget)) {
        // 門の外に着いた後も外側を指し続けると、柵を越えられず足踏みする。
        q.x = OI_GATE.x; q.z = dist(pos, OI_GATE) < 5 ? OI.z + OI.r - 3 : OI_GATE.z; q.label = '大岩山の小門';
      } else if (phase === 1.8 && d < OI.r - 0.5 && pos.z < OI.z + 1) {
        // 本陣の北から合流場所を直接指すと陣幕に遮られる。退く時と同じ西側を通す。
        if (pos.z < OI.z - 3.5 && pos.x > OI.x - 4) { q.x = OI.x - 5; q.z = OI.z - 8; }
        else if (pos.x < OI.x - 3) { q.x = OI.x - 6; q.z = OI.z + 2; }
        else if (rt.army.wallBetween(pos, -1, OI_HQ_MEET)) {
          // 陣幕の東脇では西へ横切らず、東側から南へ回る。
          q.x = OI.x + 6; q.z = pos.x < OI.x + 5 ? pos.z : OI.z + 3;
        }
      }
      // 山道や陣幕の脇は通過点。本陣の合流範囲のままだと手前で止まり、先の道が出ない。
      if (q.x !== postTarget.x || q.z !== postTarget.z) q.r = q.hide = q.hideDistance = 2;
    }
    // 11/18 cloud-06（中学生の bot：砦の口に着いて30秒、印も敵も無く迷った）：口に着いて追手がまだ坂の下なら、印を一番近い追手へ移す（迎えに出られる）
    if (phase === 2.3 && F.mouthFight == null && Math.hypot(rt.player.u.pos.x - LINE8.x, rt.player.u.pos.z - LINE8.z) < 30) {
      let best = null, bd = 1e9; const pp = rt.player.u.pos;
      for (const g of F.groups) if (g.kind4 === 'raid' && g.bornT >= F.pt) for (const u of g.units) if (u.alive && !u.fleeing && !u.downed) { const d = Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z); if (d < bd && d < 70) { bd = d; best = u; } }
      if (best) { q.x = best.pos.x; q.z = best.pos.z; q.label = '佐久間の追手'; }
    }
    // 11/19 cloud-06（中学生 bot：段8「砦まで下がる」で印は東の口の52m 先・近くに敵なしのまま三十秒迷った。台詞はこの戦では鳴らない）：
    //   東の口から遠い間は、大岩山への山道（OIWA_WAY）を逆にたどり、本人より東の口に近い次の曲がり角を印にする（絵で道を示す）
    if (phase === 2.3 && F.mouthFight == null) {
      const pp = rt.player.u.pos, dm = Math.hypot(pp.x - LINE8.x, pp.z - LINE8.z);
      if (dm > 30) {
        for (const w of [[OIWA_WAY[2][0], OIWA_WAY[2][1]], [OIWA_WAY[1][0], OIWA_WAY[1][1]], [LOOK.x, LOOK.z]]) {
          const dw = Math.hypot(w[0] - LINE8.x, w[1] - LINE8.z);
          if (dw < dm - 6 && Math.hypot(w[0] - pp.x, w[1] - pp.z) > 10) { q.x = w[0]; q.z = w[1]; break; }
        }
      }
      // 12/05 クラウド持ち主：退く道の途中で追手が二十歩の内に斬り掛かって来たら、印をその追手へ（背を向けて歩き続けない）
      // 12/05 18:35 クラウド 賤ヶ岳の持ち主（act bot --mobile 1824 一戦目：段8 の始め、大岩山の南 (66,149) で追手に囲まれ、印が追手を指したまま七十五秒退かず段8・段9 が上限まで）：
      //   大岩山から四十m の内では追手を印にせず、退く道の角を指す（追手は道で追って来る。数と強さはそのまま）
      // 12/12 10:40 UTC クラウド 賤ヶ岳の持ち主（描かずの通し：段8 の始めに大岩山の南 (107,210)＝大岩山から五十二m で、印が隣の柴田の備を指し、試し役は退く癖で打たず、その場で立って斬られた）：
      //   K834 で場が WD 倍に広がったので、大岩山からの四十m・五十m も WD 倍に（?k1212s8b=0 で前）
      const oiR = K1212S8B ? WD : 1;
      let best = null, bd = dist(pp, OI) < 40 * oiR ? 0 : 20;
      for (const g of F.groups) if (g.kind4 === 'raid' && g.bornT >= F.pt) for (const u of g.units) if (u.alive && !u.fleeing && !u.downed) { const d = Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z); if (d < bd) { bd = d; best = u; } }
      // 12/05 18:25 クラウド 賤ヶ岳の持ち主（act bot --mobile 1812 の一戦目 241〜267秒：退く道の (23,198)〜(17,196) で追手でない佐久間勢と十歩の内で斬り合い、
      //   印は山道の角 (20,228) を指したまま二十六秒で六m しか進まず「着いても何も起きない」に見えた）：追手が居なければ、本人の十二歩の内で本人を狙う敵も印にする（敵の数と強さはそのまま）
      //   18:40 同（直した後の act bot 1817 二戦目：大岩山の南 (67,150) で佐久間の本隊の中に居ると、印が隣の敵を指し続けて段8・段9 の百四十秒を退かずに斬り合った）：
      //   本人へ打ち掛かる敵だけ・大岩山から五十m より離れた退く道の上だけに絞る
      if (!best && dist(pp, OI) > 50 * oiR) {
        bd = 12;
        const me = rt.player.u;
        // 12/13 01:30 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0103 の二戦目：段8 が 323→1347秒＝千秒止まり・任務失敗。退く道の (108,249)→(40,248) で
        //   布陣の表の『柴田の備 5 二』一人が本人に付き、印がその一人を『佐久間の追手』と指し続け、試し役は退く癖で打たず、斬り合いも退きも進まなかった）：
        //   柴田の備は段8 の追手でない（湖の西の備・hush の三十秒の後に一人で付いて来る）ので印にしない。印は退く道の角のまま。?sz8sb=0 で前
        for (const g of rt.army.groups) if (g.team === 1 && !g.routed && g.kind4 !== 'flee' && g.order !== 'retreat' && !(SZ8SB && /^柴田の備/.test(g.name || ''))) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.downed && !u.noTarget && u.target === me) { const d = Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z); if (d < bd) { bd = d; best = u; } }
      }
      if (best) { q.x = best.pos.x; q.z = best.pos.z; q.label = '佐久間の追手'; }
    }
    // 救援先だけを直に指すと、物見から山腹を横切ってしまう。
    // 既にある山道の曲がり角を順に示し、小門に着くまで斜面へ誘わない。
    if (phase === 1) {
      const pos = rt.player.u.pos;
      if (dist(pos, OI_GATE) < 16 || dist(pos, OI) < OI.r + 8) F.reliefPinIx = OIWA_WAY.length;
      // 11/18 cloud-06：曲がり角 (45,180) の手前十一〜十三歩の藪で足が止まり、十歩の内に入れず③が三百秒を超えた（act bot の居場所の記録）。角を過ぎた事にするのは十四歩の内で
      while (F.reliefPinIx < OIWA_WAY.length && Math.hypot(pos.x - OIWA_WAY[F.reliefPinIx][0], pos.z - OIWA_WAY[F.reliefPinIx][1]) < 14) F.reliefPinIx++;
      // 曲がり角を脇から通り過ぎた時は、後ろの角へ引き返させない。
      while (F.reliefPinIx < OIWA_WAY.length - 1) {
        const [ax, az] = OIWA_WAY[F.reliefPinIx], [bx, bz] = OIWA_WAY[F.reliefPinIx + 1];
        if (Math.hypot(pos.x - bx, pos.z - bz) < Math.hypot(ax - bx, az - bz)) F.reliefPinIx++; else break;
      }
      if (F.reliefPinIx < OIWA_WAY.length - 1) {
        q.x = OIWA_WAY[F.reliefPinIx][0]; q.z = OIWA_WAY[F.reliefPinIx][1]; q.label = '大岩山への山道';
      }
    }
    // 湖越しの目的地を直接指さず、主人公にも備と同じ北岸の道を示す。
    if ((phase === 3.7 || phase === 4) && F.northPath) {
      const pos = rt.player.u.pos, path = F.northPath;
      if (dist(pos, P) < 18) F.northPinIx = path.length;
      while (F.northPinIx < path.length && Math.hypot(pos.x - path[F.northPinIx][0], pos.z - path[F.northPinIx][1]) < 12) F.northPinIx++;
      // 11/18 クラウド持ち主：最後の段で本人が既に東 (66,-65) に居るのに、北岸の道の西の端 (-90,-100) を指し、150m 戻らせてまた東へ歩かせた（act bot 段13 166〜229秒）。
      //   次の角が今の角より近い時は、今の角を過ぎた事にする
      while (F.northPinIx < path.length - 1) {
        const [ax, az] = path[F.northPinIx], [bx, bz] = path[F.northPinIx + 1];
        if (Math.hypot(pos.x - bx, pos.z - bz) < Math.hypot(ax - bx, az - bz)) F.northPinIx++; else break;
      }
      if (F.northPinIx < path.length - 1) {
        q.x = path[F.northPinIx][0]; q.z = path[F.northPinIx][1]; q.label = '余呉湖の北岸';
      }
      // 12/19 09 UTC クラウド 賤ヶ岳の持ち主：段12 で道の殿が本人の三十歩の内に立つ間は、ピンを殿の一番近い兵に（道を塞ぐ殿を斬り抜けて進む・?sz1219b=0 で前）
      if (SZ1219B && phase === 3.7 && F.sakuShingari) {
        let best = null, bd = 30;
        for (const o of F.sakuShingari.units) if (o.alive && !o.downed && !o.fleeing) { const d = dist(o.pos, pos); if (d < bd) { bd = d; best = o; } }
        if (best) { q.x = best.pos.x; q.z = best.pos.z; }
      }
    }
    // 11/18 夜50-19：段11 の後に本人が大岩山の柵の内に残ると、北の柵へ向かって歩き続け、最後の段が500秒止まって時の上限で負けた（act bot 0524 の跡 (70,91)）。
    //   柵の内に居る間と小門を出た直後は、南の小門から東を回る道（OI_EXIT・備と同じ道）を順に指す
    if (phase >= 3.5) {
      const pos = rt.player.u.pos;
      if (F.oiExitIx == null && (dist(pos, OI) < OI.r + 1 || (dist(pos, OI) < OI.r + 5 && pos.z < OI.z && rt.army.wallBetween(pos, -1, OI_EXIT[0])))) F.oiExitIx = 0;
      if (F.oiExitIx != null) {
        // 陣幕の北では最初の道点に近くても、先に西を回る。
        // 近さだけで道点を飛ばすと陣幕に向かい続ける。
        const behindTent = F.oiExitIx === 0 && dist(pos, OI) < OI.r + 1 && pos.z < OI.z + 1;
        // 12/24 02 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0126 の567秒★★：本人が小門の外の西 (113,172) に居るのに印は小門の南の道点 (120,179) のまま、
        //   十m で着いたと見えて六秒なにも起きなかった）：柵の外の南に出ていれば小門の二つの道点は飛ばし、柵の外では道点の十m の内で次へ送る（?sz1224e=0 で前）
        const outS = SZ1224E && dist(pos, OI) > OI.r + 2 && pos.z > OI.z + 4;
        if (outS && F.oiExitIx < 2) F.oiExitIx = 2;
        while (!behindTent && F.oiExitIx < OI_EXIT.length && Math.hypot(pos.x - OI_EXIT[F.oiExitIx][0], pos.z - OI_EXIT[F.oiExitIx][1]) < (SZ1224E && dist(pos, OI) > OI.r + 2 ? 10 : 7)) F.oiExitIx++;
        if (F.oiExitIx < OI_EXIT.length) { q.x = OI_EXIT[F.oiExitIx][0]; q.z = OI_EXIT[F.oiExitIx][1]; q.label = '大岩山の小門'; }
        else F.oiExitIx = null;
        // 11/19 クラウド持ち主（act bot 段13 647・726秒：本人が砦の内の北 (77,90) から小門の道へ直に向かい中川の陣幕 (76,95・幅7奥4) に当たって止まる）：
        //   陣幕より北に居る間は、備と同じく陣幕の西を回る（北西の角の外→西の脇→小門の道）
        if (F.oiExitIx === 0 && dist(pos, OI) < OI.r + 1 && pos.z < OI.z - 3.5) {
          if (pos.x > OI.x - 4) { q.x = OI.x - 5; q.z = OI.z - 8; } else { q.x = OI.x - 6; q.z = OI.z + 2; }
        } else if (F.oiExitIx === 0 && dist(pos, OI) < OI.r + 1 && pos.x < OI.x - 3 && pos.z < OI.z + 1) { q.x = OI.x - 6; q.z = OI.z + 2; }
      }
    }
    return q;
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    const F = rt.flags, W = rt.world;
    F.phase = 0; F.kills = 0; F.allyLost = 0; F.groups = []; F.holdPlayer = true; F.fortBad = 0;
    // 12/26 02:40 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0001：段8〜9 の退く道で二十二〜三十三m 外の鉄砲の四つの組に三〜五秒おきに撃たれ 332秒で倒れた）：
    //   退く段（2〜2.6）の間、本人へ撃てる敵の鉄砲は八秒の内に撃った二つの組まで（ほかの組は本人を撃たず、味方へ撃つ）。敵の数・強さ・弾は変えない。?sz1226gn=0 で前
    if (SZ1226GN) { const fg = rt.army.fireGun, aim = new Map();
      rt.army.fireGun = function (u, t, launch = null, aim2 = null) {
        const ph = rt.flags.phase || 0;
        if (t && t.isPlayer && u && !u.isPlayer && u.team !== t.team && u.group && ph >= 2 && ph < 2.6) {
          for (const [g, at] of aim) if (rt.t - at > 8) aim.delete(g);
          if (!aim.has(u.group) && aim.size >= 2) return false;
          const ok = fg.call(this, u, t, launch, aim2); if (ok) aim.set(u.group, rt.t); return ok;
        }
        return fg.call(this, u, t, launch, aim2);
      };
      const dp = rt.dispose; rt.dispose = function () { if (this.army) this.army.fireGun = fg; return dp.call(this); };
    }
    // 11/19 08:35 クラウド持ち主（act bot「25〜52人を無傷で討った」・受け流し37〜92回・傷0の回）：田野・関ヶ原と同じ型。
    //   大岩山を取り返す段から（段10〜13）、受け流された衆（組）の次の刃は六秒の間、受け流せず構えで受ける（気力が減り浅い傷・崩れれば入る）。敵の数・強さ・一太刀の重さは変えない
    { const P = rt.player, td = P.takeDamage; if (typeof td === 'function') P.takeDamage = function (a, s) {
      const blade = s && !s.isStruct && s.team === 1 && this.u.hitKind !== 'gun' && this.u.hitKind !== 'arrow';
      const sk = (rt.flags.phase || 0) >= 3 && blade, sg = blade && s.group;
      const p0 = rt.stats?.parries || 0, g0 = this.guardT;
      const np = sk && Math.max(s._shzParT || 0, sg?._shzParT || 0) > rt.t && this.guard;
      if (np) this.guardT = Math.max(g0 || 0, 9);
      // 11/21 クラウド持ち主（K582 の関所・act bot 624秒）：最後の段々（佐久間の退き口〜毛受の殿）で勝家の先手に囲まれ、背からの刃が重なって倒れた。
      //   命が四割半より下の間だけ、刃の一太刀を六割に（越前と同じ型）。敵の数・強さは変えない
      // 11/28 クラウド 賤ヶ岳の持ち主（K582・act bot --mobile mem=3 の三戦目 239秒 段6 で佐久間の足軽・鉄砲・別手に横から囲まれ一秒ごとに13ずつ削られ倒れた。0856・0921 も段6）：
      //   この六割を大岩山の斬り合いの段（1.3〜）から。敵の数・強さ・寄せは変えない
      if (blade && (rt.flags.phase || 0) >= 1.3 && this.u.maxHp && this.u.hp < this.u.maxHp * 0.45) a *= 0.6;
      // 11/21 15:55 クラウド持ち主（K582 の関所・--mobile act bot 251秒で倒れた）：南柵・西の斜面の段（1.3〜1.6）に K467 の寄せで立つ布陣の塊（柴田の備）は
      //   この戦の佐久間の組（刃の重さ 0.3〜0.45）と違い素の重さのまま＝構えを崩された所へ一太刀48。この二段だけ、重さを決めていない組の刃を佐久間の組と同じ0.45に。数・寄せは変えない
      // 11/28 17:15 クラウド持ち主（act bot --mobile 1703 の二戦が段6（中川の本陣・1.8）で柴田の備に一太刀40で削られ倒れた 260・300秒）：段6 も同じに
      // 12/05 クラウド 賤ヶ岳の持ち主（act bot --mobile 0559 の二戦目が段8（東の口へ下がる・2.3）の山道 (14,231)〜(5,241) で柴田の備に背から一太刀40で三度削られ 352秒で倒れた）：段7・段8 も同じに
      { const ph = rt.flags.phase || 0; if (blade && ph >= 1.3 && ph < 2.6 && sg && sg.dmgMult == null && sg.dmgMultPlayer == null) a *= 0.45; }
      // 12/05 08:35 クラウド 賤ヶ岳の持ち主（act bot --mobile 0810・0815 の四戦に二度、終いの段13（柴田の先手・3.5〜）で倒れた 497・608秒：構えを崩された所へ毛受の一太刀32と足軽27が一秒に重なり86→8／
      //   新手の鉄砲が二十m 余りから一発13ずつ）：段11〜13 だけ、一太刀の上限を18に・命が四割半より下の間は遠い鉄砲も六割に。敵の数・寄せ・味方への刃は変えない
      if (s && s.team === 1 && (rt.flags.phase || 0) >= 3.5) { a = Math.min(a, 18); if (!blade && this.u.maxHp && this.u.hp < this.u.maxHp * 0.45) a *= 0.6; }
      // 12/05 11:20 クラウド 賤ヶ岳の持ち主（act bot --mobile 1100 の二戦とも倒れた：段13 で柴田勝家の先手の槍が三秒に重なり命99→40・段11 で佐久間盛政の本隊に横から崩され65→0 が四秒）：
      //   段10〜13 だけ、本人が一秒に受ける傷の合わせを十八まで（命が四割より下の間は八まで）。一太刀の重さ・敵の数・寄せは変えない（退く間と味方の駆け寄りの間を残す）
      // 大岩山の守りから退却まで、複数の寄せ手が同時に届く時も退く間を残す。
      const damagePhase = rt.flags.phase || 0;
      let capW = null, capLeft = 0, capSum0 = 0, capN = 0, capGun = false;
      if (s && s.team === 1 && ((damagePhase >= 1.3 && damagePhase < 2.6) || damagePhase >= 3) && a > 0) {
        const w = this._shzWin || (this._shzWin = { t: -9, sum: 0 });
        if (rt.t - w.t >= 1) { w.t = rt.t; w.sum = 0; }
        const cap = this.u.maxHp && this.u.hp < this.u.maxHp * 0.4 ? 8 : 18;
        if (SZCAPD) { capW = w; capLeft = Math.max(0, cap - w.sum); capSum0 = w.sum; capN = cap; capGun = this.u.hitKind === 'gun'; }
        // 弾は重さで一発を決めず命の割合で決める（player_hurt.js takeBullet・一発の床が十三〜十五）。act bot 1107 の497秒に命15で二十m 先の弾に倒れた→
        //   命が四割より下の間は、この一秒に既に傷を受けたか命が十六以下なら弾は掠り（傷0）。刃は上の八までで倒れうる
        if (damagePhase >= 3 && this.u.hitKind === 'gun' && cap === 8 && (w.sum > 0 || this.u.hp <= 16)) a = 0;
        a = Math.max(0, Math.min(a, cap - w.sum)); w.sum += this.u.hitKind === 'gun' && a > 0 ? cap : a;
      }
      let d = td.call(this, a, s);
      // 12/12 20:20 クラウド 賤ヶ岳の持ち主（act bot 1821 の654秒：段13 で柴田勝家の先手の侍の一太刀 24〜32）：上の上限18 は player_hurt の前で、
      //   その後の一太刀の床（命の六割×0.5×0.5＝15）と army_combat の部位の倍（隙間1.3・頭と首1.4）で越えていた→段11〜13 は戻り値を部位の倍で割った18 までに切る。
      //   敵の数・寄せ・味方への刃は同じ。?szhc=0 で前
      if (SZHC && d > 0 && s && s.team === 1 && (rt.flags.phase || 0) >= 3.5) { const hp = this.u.hitPart; d = Math.min(d, 18 / (hp === 'head' || hp === 'neck' ? 1.4 : 1.3)); }
      // 12/19 13:30 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1131 の490秒：段11 の大岩山の北で柴田の備 2・3 二に囲まれ、命32 から一太刀14・13 が同じ一秒に重なり倒れた）：
      //   上の一秒の合わせ（命が四割より下は八まで）は player_hurt の前に切るだけで、その後の一太刀の床（命の割合）が八を越えて戻していた→戻り値もその一秒の残りまでに切る。
      //   一太刀の重さ・敵の数・寄せ・味方への刃は同じ。?szcapd=0 で前
      if (capW && d > 0) { d = Math.min(d, capLeft); capW.sum = capSum0 + (capGun && d > 0 ? capN : d); }
      if (np && this.guardT === 9) this.guardT = g0;
      if (sk && (rt.stats?.parries || 0) > p0) { s._shzParT = rt.t + 6; if (sg) sg._shzParT = rt.t + 6; }
      return d; }; }
    // 11/5 check60（五1）：一騎打ちの「相手の隙を突け」は bannerAllowed を通らずに出る説明の札。この戦では出さない（共通の直しは real_common.md へ）
    rt.duelBannerShown = true;
    yield 1; shizuBoard(rt);
    waterMeshes(rt);
    // ---- 賤ヶ岳の砦（桑山重晴）：柵の輪（東に口）・篝火・幟・南東の隅の櫓 ----
    yield 1; F.fortWall = ringWall(rt, FORT.x, FORT.z, FORT.r, { team: 0, hp: 600, gapAt: Math.PI / 2, gapW: 0.7, name: '賤ヶ岳の砦の柵',
      ...(K499HEI ? { mesh: (W2, seg, mo) => castleBoardFence(W2, seg, { ...mo, boardCap: true, h: 1.6 }) } : {}) });   // 高さ1.6m：内の撃ち手の筒先が塀の上に出る
    // 11/5 check60（時代考証）：陣城は柵だけでなく、掻き揚げた土塁の法（切岸）で囲む。東の口（虎口）だけ土を盛らない
    //   地面の格子（5.5）では細い堀を掘れないので、柵のすぐ外に外へ落ちる土塁の法を回す（弾よけにもなる）
    yield 1; const bank = [];
    yield 1; for (let i = 0; i <= 22; i++) { yield 1; const a = Math.PI / 2 + 0.5 + (i / 22) * (Math.PI * 2 - 1); bank.push([FORT.x + Math.sin(a) * (FORT.r + 0.5), FORT.z + Math.cos(a) * (FORT.r + 0.5)]); }
    doruiLine(rt, bank, { w: 3.4, h: 0.9, name: '賤ヶ岳の砦の土塁' });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    for (const [dx, dz] of [[FORT.r + 3, -5], [FORT.r + 3, 5], [-8, -6], [6, 8]]) rt.scene.add(kagaribi(W, FORT.x + dx, FORT.z + dz));
    for (const [dx, dz] of [[-6 * WD, -10 * WD], [8 * WD, -11 * WD], [-11 * WD, 6 * WD]]) rt.scene.add(nobori(W, FORT.x + dx, FORT.z + dz, HASHIBA, 5));
    yield 1; rt.scene.add(yagura(W, FORT.x + 5, FORT.z + 9, { mon: HASHIBA, team: 0 }));   // 南東の隅（東の口から北を見る目線をふさがない）
    // K499（11/20 kaito「賤ヶ岳の砦がとてもチープ。真田丸・天王寺の格まで：塀・櫓・門・中から鉄砲と弓が撃つ」）：
    //   東の口（虎口）に冠木門、北西の隅に二つ目の櫓。柵の内の際に桑山の鉄砲と弓を据え（P7 の wallShooters＝動かず間引かれず、その場で撃つ）、
    //   撃ち手は佐久間勢が砦へ寄せる段（下がって守る・backline）に入った時に据える（初めから据えると、本人が大岩山へ行く間に共通の間引きで外れた）
    rt.scene.add(kabukimon(W, FORT.x + FORT.r, FORT.z, 5.2, Math.PI / 2, { doors: false }));
    rt.scene.add(yagura(W, FORT.x - 8, FORT.z - 8, { mon: HASHIBA, team: 0 }));
    // ---- 対陣図の砦の並び：幟で示す（羽柴方は桐・柴田方は雁金・前田は梅鉢・岩崎山は守将 高山右近の七曜〔11/18 クラウド〕）。大岩山と岩崎山は陥落時に佐久間の旗へ替える ----
    const flags = [[TAGAMI, HASHIBA], [HIGASHINO, 'hori'], [DOGI, HASHIBA], [SHINMEI, HASHIBA], [OIWA, NAKA], [IWASAKI, 'shichiyo'],
      [SHIGE, 'maeda'], [GYOICHI, SAKUMA.flag], [BESSHO, 'maeda']];
    F.fallenFortFlags = []; F.maedaCampFlags = [];
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; for (const [p, k] of flags) for (const [dx, dz] of [[0, 0], [-5 * WD, 3 * WD], [5 * WD, 3 * WD]]) {
      // 大岩山の幟は置き先をずらしてから地面の高さを取る。後で横へ動かすと山腹で浮く。
      const z = p.z + dz + (p === OIWA ? 6 : 0);
      const guard = nobori(W, p.x + dx, z, k, 7);
      rt.scene.add(guard);
      // 利家・利長の備と一緒に、茂山だけでなく別所山の陣の旗も払う。
      if (p === SHIGE || p === BESSHO) F.maedaCampFlags.push(guard);
      if (p === OIWA || p === IWASAKI) {
        // 陥落前は羽柴方、陥落後は占領した佐久間の幟（岩崎山は捨てるだけで旗を残さない）。奪い返すと羽柴へ戻す
        const sakuma = p === OIWA ? nobori(W, p.x + dx, z, SAKUMA.flag, 7) : null;
        if (sakuma) { sakuma.visible = false; rt.scene.add(sakuma); }
        // 中川の討死の後に取り返した大岩山は羽柴の桐（中川クルスは戻さない）
        const retake = p === OIWA ? nobori(W, p.x + dx, z, HASHIBA, 7) : null;
        if (retake) { retake.visible = false; rt.scene.add(retake); }
        F.fallenFortFlags.push({ guard, sakuma, retake, oiwa: p === OIWA });
      }
    }
    // 11/8 陣立ての見せ場（幟の林。docs/army_depth_1106.md「兵数より旗」）：大岩山を落とした佐久間勢は、霧と尾根の坂で兵が見えなかった。
    //   大岩山から賤ヶ岳へ、先手・二陣・本陣の三つの備を幟の塊で縦に並べる（奥ほど幟が多い）。幟と足元の山肌だけ霧を抑える。並びと本数は推定
    yield 1; {
      const forest = [], at = (k) => ({ x: OIWA.x + (LOOK.x - OIWA.x) * k, z: OIWA.z + (LOOK.z - OIWA.z) * k });
      for (const [c, rows, cols, gap] of [[at(0.55), 2, 4, 4], [at(0.3), 2, 4, 4.5], [{ x: OIWA.x - 6, z: OIWA.z + 8 }, 2, 5, 4]]) {
        yield 1; for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
          // 列は物見へ向けて横に並べ、後ろの段は半分ずらす（幟が重ならない）
          const side = (q - (cols - 1) / 2 + (r % 2) * 0.5) * gap, back = r * 5;
          const x = c.x + 0.88 * side + 0.47 * back, z = c.z + 0.47 * side - 0.88 * back;
          if (lakeAt(x, z) > 0.05) continue;
          const f = nobori(W, x, z, SAKUMA.flag, 7);
          f.rotation.y = Math.atan2(LOOK.x - x, LOOK.z - z);
          rt.scene.add(f); forest.push(f);
        }
      }
      yield 1; farSight(forest, { cap: 0.3, from: 45, to: 90, far: 250, W, ground: { x: at(0.3).x, z: at(0.3).z, r: 110 } });
      for (const f of forest) f.visible = false;   // 佐久間の備の幟は大岩山が落ちてから（burnOiwa）
      F.sakuForest = forest;
    }
    // 木ノ本の宿と飯浦の浦の家並み（遠景）
    if (!W.outsideNearView(KINOMOTO.x, KINOMOTO.z, 140)) rt.scene.add(village(W, KINOMOTO.x - 14, KINOMOTO.z, { n: 6, r: 14, seed: 1583 }));
    if (!W.outsideNearView(IIURA.x, IIURA.z, 60)) rt.scene.add(village(W, IIURA.x + 4, IIURA.z - 6, { n: 4, r: 10, seed: 1584 }));
    // ---- 大岩山と岩崎山は②で落ちて燃える（burnOiwa）。初めは中川・高山の砦のまま ----
    yield 1; Open.fortArmies(rt, { TAGAMI, HIGASHINO, DOGI, SHINMEI, GYOICHI, BESSHO, SHIGE, OIWA });
    // ---- 佐久間盛政の本隊（八千ほど）：大岩山の砦の跡に居座る本物の塊。見せかけの軍勢は置かない（kaito AF・AQ6） ----
    //   盛政は旗本の侍に囲まれ、前に出ない（討てない）。後の段で湖の西の岸を退く
    yield 1; F.saku = yield* enemyGroupK(rt, { ...SAKUMA, name: '佐久間盛政の本隊', anchor: { ...SAKU_START }, facing: Math.PI * 0.9, fleeDir: { x: -0.3, z: -1 }, width: 8, morale: 90,
      order: 'hold', aggro: 0, seekRange: 0, noAI: true, noRout: true, dmgMult: 0.4 },
    [{ type: 'samurai', n: 4, o: { flag: SAKUMA.flag } }, ...foeList(26, { flag: SAKUMA.flag })]);
    yield 1; F.saku.kind4 = 'main'; yield 1; F.groups.push(F.saku);
    // 11/7 critic60（五2・十三3「盛政が一度も見えない」）：盛政と旗本二騎は本隊の前の小さな組。①で物見の下（四十ほど）まで馬を進め、
    //   名と姿を見せて下知する（討てない・打ちかからない）。後の段は本隊と一緒に動く
    yield 1; F.mori = yield* enemyGroupK(rt, { ...SAKUMA, name: '佐久間盛政の旗本', anchor: { x: SAKU_START.x - 6, z: SAKU_START.z - 10 }, facing: Math.PI * 0.9, fleeDir: { x: -0.3, z: -1 }, width: 3, morale: 99,
      order: 'hold', aggro: 0, seekRange: 0, noAI: true, noRout: true, dmgMult: 0.3 },
    [{ type: 'busho', n: 1, o: { name: '佐久間盛政', invuln: true, horse: true, flag: SAKUMA.flag } }, { type: 'cavalry', n: 2, o: { flag: SAKUMA.flag } }]);
    yield 1; F.mori.kind4 = 'main'; yield 1; F.groups.push(F.mori);
    // ---- 砦の守り（桑山重晴の手。千ほど） ----
    yield 1; F.fortG = yield* allyGroupK(rt, { name: '桑山の手', fullStrength: true, garrison: true, anchor: { x: FORT.x + 7, z: FORT.z }, facing: Math.PI / 2, width: 5, aggro: 14, order: 'hold', noRout: true },
      [{ type: 'busho', n: 1, o: { name: '桑山重晴', invuln: true, horse: true } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 9 }, { type: 'gun', n: 4 }]);
    // 前田隊は開戦時から茂山に置く。遠景もこの隊を読み、陣払いの後に別の隊を残さない。
    yield 1; F.maedaG = yield* enemyGroupK(rt, { faction: 'nobukatsu', flag: 'maeda', name: '前田利家の隊', histStay: true, anchor: { x: SHIGE.x - 4, z: SHIGE.z - 24 }, facing: 0, fleeDir: { x: 0, z: -1 }, width: 5, morale: 90,
      order: 'hold', aggro: 0, seekRange: 0, noAI: true },
    [{ type: 'busho', n: 1, o: { name: '前田利家', invuln: true, horse: true, flag: 'maeda' } }, { type: 'samurai', n: 3, o: { flag: 'maeda' } }, { type: 'ashigaru', n: 10, o: { flag: 'maeda', flagScale: 1 } }]);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.maedaG.kind4 = 'maeda'; yield 1; F.groups.push(F.maedaG);
    // 11/18 クラウド持ち主：遠くの間引き（depth_reserve.js pruneFar）が前田・桑山の兵を外すたびに初めの数を減らし、後で戻った兵で「人数が初めより多い」（act bot 19〜28回）になっていた。
    //   前田は陣払いを絵で見せる隊、桑山は砦の守りで、どちらも十数人。間引かず本物のまま置く
    for (const g of [F.maedaG, F.fortG]) for (const u of g?.units || []) u.keepReal = true;
    for (const u of F.maedaG.units) u.noTarget = true;
    yield 1; yield* kCall(this, 'buildOiwa', rt);
    // 12/13 01:45 UTC クラウド 賤ヶ岳の持ち主（ADDLOG=1 _f19_hikkakari 描かず iPhone 横の真似 420秒：261.9秒 使番の騎馬の二騎目の作り 28ms（その一コマ 41ms）。
    //   denrei.js の作り置きは本人の側の家で一騎だけ・247秒の一騎目で尽きる）：八尾・天王寺と同じく本人の側の家の使番を二騎作り置く（姿・速さ・出る時は同じ）。?szdr=0 で前
    yield 1; if (!/[?&]szdr=0/.test(globalThis.location?.search || '')) try { yield 1; prewarmRunner(rt, 0, rt.player?.group?.faction || 'hashiba', 2); } catch (e) { /* 出る時に作る */ }
    // 12/19 13 UTC クラウド 賤ヶ岳の持ち主（重さ・_f19_hikkakari 描かず iPhone 見なし＋CPU の標本：456.5秒 120ms・489.3秒 73ms の止まりの中身は
    //   A.updateGroups の F.hide.onArrive＝秀吉が落ち合う所に着いた一コマで本陣一式（陣幕の布と紋・俵の藁・旗竿・陣太鼓）を組み立てていた）：
    //   本陣の形は読み込みの間に落ち合う所（秀吉の行き先）で組んでおき、着いた時は場に置くだけにする。秀吉が行き先から四m より外で着いた時は前のとおりその場で組む。
    //   口の篝（夜の篝火）は着いた時に灯す（前と同じ時・同じ所）。見た目・数は同じ。?szhj=0 で前
    yield 1; if (SZHJ) try {
      const x = JOIN.x + 10, z = JOIN.z + 6, nb = W.nightBeaconCount;
      W.nightBeaconCount = 99;   // 篝は着いた時に灯す
      // 12/19 15:45 UTC：鍋の火（W.addFire）は組んだ時に場へ灯り、置く前から描く回数 +3〜4（budget gate ✕ の訳）→火は覚えておき、着いた時に灯す
      const af = W.addFire, fires = [];
      if (af) W.addFire = (fx, fz, fo) => { const tok = {}; fires.push([fx, fz, fo, tok]); return tok; };
      try { yield 1; F.hidePreCamp = { x, z, c: (yield* jinCampK(W, x, z, HIDE_CAMP)), fires }; } finally { W.nightBeaconCount = nb; if (af) W.addFire = af; }
    } catch (e) { F.hidePreCamp = null; /* 着いた時に組む */ }
    yield;
    // 11/27 K582 cloud-06：段の途中で初めて出る名のある将（丹羽・秀吉と小姓衆・毛受・勝家）の作りを読み込みの間に済ませる（333・387・574秒の 95〜118ms の止まり）
    yield* prewarmSteps(rt, [
      { team: 0, list: [{ type: 'busho', n: 1, o: { name: '丹羽長秀', flag: NIWA } }, { type: 'samurai', n: 1, o: { flag: NIWA } }, { type: 'ashigaru', n: 1, o: { flag: NIWA } }, { type: 'gun', n: 1, o: { flag: NIWA } }] },
      { team: 0, list: [{ type: 'busho', n: 1, o: { name: '羽柴秀吉', horse: true } }, { type: 'samurai', n: 1, o: { keep: true } }] },
      { team: 0, list: [...KOSHO.map((name) => ({ type: 'samurai', n: 1, o: { name, horse: true, flag: HASHIBA } })), { type: 'ashigaru', n: 1 }] },
      { team: 0, list: [{ type: 'samurai', n: 1, o: { name: '石川兵助', flag: HASHIBA } }] },   // 12/10 クラウドか：段⑪の逸話で初めて出る石川兵助（t02_shizugatake/itsuwa.js）
      { team: 1, o: { ...SHIBATA }, list: [{ type: 'busho', n: 1, o: { name: '毛受勝照', horse: true, flag: SHIBATA.flag } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 1, o: { uma: 'gohei', flag: null, weapon: 'none', dmg: 0 } }] },
      { team: 1, o: { ...SHIBATA }, list: [{ type: 'busho', n: 1, o: { name: '柴田勝家', horse: true, flag: SHIBATA.flag } }, { type: 'samurai', n: 1, o: { flag: SHIBATA.flag } }] },
      // 12/12 15:40 クラウド 賤ヶ岳の持ち主（重さ）：開戦 1.6秒に布陣の表の『高山右近の手』（岩崎山の北）の大将を初めて作る一コマが 48〜82ms（高山右近 一人で 35ms）。
      //   その姿も読み込みの間に一度作っておく（数・場所・強さは同じ）。?szkt=0 で前
      ...(/[?&]szkt=0(&|$)/.test(globalThis.location?.search || '') ? [] : [{ team: 0, list: [{ type: 'busho', n: 1, o: { name: '高山右近', horse: true } }] }]),
      // 12/12 16:50 クラウド 賤ヶ岳の持ち主（重さ）：ADDLOG で同じく初めての作りが 8ms を越えた騎馬の将＝11.9秒 木村隼人正（神明山・17〜21ms）・
      //   52秒 拝郷家嘉（佐久間の先手・15ms）・251.8秒 羽柴秀長（田上山・24ms）・235.5秒 木下一元（堂木山・18ms）。姿を読み込みの間に一度作る（数・場所・強さは同じ）。?szkt2=0 で前
      ...(/[?&]szkt2=0(&|$)/.test(globalThis.location?.search || '') ? [] : [
        // 布陣の表の遠くの備（fujin_place realFromLight）は、手本の組（rt._tpl.A）の装束に表の旗（側の桐 kiri53）・具足の色を重ねて将を立てる。同じ姿で作る
        { team: 0, o: { ...(rt._tpl?.A?.o || {}) }, list: ['木村隼人正', '羽柴秀長', '木下一元'].map((name) => ({ type: 'busho', n: 1, o: { name, horse: true, flag: 'kiri53', armor: 0x24201c, mon: undefined } })) },
        { team: 1, o: { ...SAKUMA }, list: [{ type: 'busho', n: 1, o: { name: '拝郷家嘉', horse: true, hat: 'kabuto_m', flag: SAKUMA.flag } }] },
      ]),
    ]);
    // 12/23 重さ（_f19_hikkakari ADDLOG：開戦 1.6秒『高山右近の備』の高山右近〔騎馬〕の作り 145〜169ms＝K1345 の K697S の座り姿の写しを戦の中で初めて作る）：
    //   読み込みの間に K697S・K697 の立ち姿と座り姿の写しを作っておく。侍の形が後から読めた時は戦の前の札の間か開戦一秒より前に作る（形・数・場所は同じ）。?szk13=0 で前
    yield 1; if (!/[?&]szk13=0(&|$)/.test(globalThis.location?.search || '')) { yield* k1345WarmSteps(); k1345WarmLate(rt); }
    phaseAfter(rt, 1.2, () => { if (!rt.over && !F.ending && F.phase === 0) { F.holdPlayer = false; Open.startOpen(rt, this.ctx(rt)); } });
    // 11/28 持ち主（関所の止まり 50秒・71秒）：列は②に入ってから岸を下り始め、東へ折れるまで43秒・本人は物見で54秒ただ立った。
    //   本人が物見へ歩く間（①）に、佐久間の勢は湖の西の岸を静かに下り始めておく（戦わず・狙われず）。②の物見の声で列はもう岸の上を進んでいる
    phaseAfter(rt, 1.1, () => {   // phaseAfter は呼んだ時の段（0）のままの時だけ動く＝①に入る 1.2 秒より前に
      if (rt.over || F.ending) return;
      F.sakuPre = true;
      for (const g of [F.saku, F.mori]) if (live(g)) {
        // 12/05 15:25 クラウド 賤ヶ岳の持ち主（act bot --mobile 1454・1503：段2 の物見の待ち 35〜49秒・一戦 551〜618秒で七分を越える）：
        //   本人が物見へ歩く三十秒の間に、列は岸の西の角 (-60,230) まで下りておく（②では東へ折れる所から見せる）
        const [x, z] = SAKU_WAY[2];
        g.order = 'move'; g.dest = { x: x + (g === F.mori ? -6 : 0), z: z + (g === F.mori ? 6 : 0) }; g.speed = 4.6; g.aggro = 0; g.seekRange = 0; g.focus = null; g.march = true;
        g.arriveNoncombat = true; g.onArrive = (q) => { if (F.phase < 0.8) { q.order = 'hold'; q.anchor = { ...q.dest }; q.dest = null; q.onArrive = null; } };
        for (const u of g.units) u.noTarget = true;
      }
    });
  },

  // 段の中身（t02_shizugatake/*.js）へ渡す道具
  ctx(rt) {
    return { TEXT: STAGE_TEXT, LOOK, OIWA, MOUTH, SAKUMA, JOIN, OI, foeList, live, nLive, next: () => this.march(rt) };
  },
  // 段に入る：前の段を済にし、今の段の一行を出す
  enter(rt, phase) {
    const F = rt.flags;
    const oldId = F.phase >= 0.5 ? 's' + stageIx(F.phase) : null;
    if (oldId && !SZ1225K97) rt.objDone(oldId);
    F.phase = phase; F.pt = rt.t; F.k0 = F.kills; F.pk0 = rt.stats?.kills || 0;
    rt.obj('s' + stageIx(phase), ST(phase), 'main');
    // 12/25 10:40 UTC クラウド 賤ヶ岳の持ち主（K1497 kaito 12/25「走っただけでミッションクリア」「チェックマークが頻繁に現れると簡単すぎる」）：
    //   まとめた六つの任務のうち『東の物見で佐久間勢を見る』は見に歩くだけで〔済〕が出ていた。まとめた任務が替わる時、本人がその任務の間に
    //   一人も討っていなければ〔済〕を出さず黙って札を外す（段の進み方・兵の数と強さは同じ・?sz1225k97=0 で前）
    if (SZ1225K97) {
      const al = rt._monoAlias, oldG = oldId ? (al?.get(oldId) || oldId) : null, newG = al?.get('s' + stageIx(phase)) || ('s' + stageIx(phase));
      const kk = rt.stats?.kills || 0;
      if (oldG && oldG !== newG) {
        if (kk - (F.gk0 || 0) < 1) rt.objectives = rt.objectives.filter((x) => x.id !== oldG);
        else { const o = rt.objectives.find((x) => x.id === oldG); if (o) { o.state = ''; rt.objDone(oldId); } }   // 果たした任務は〔済〕と音
      }
      if (!oldG || oldG !== newG) F.gk0 = kk;
    }
    // 11/18 K365 iMac n-k15（越前の K365 クラウドに倣う）：K360⑦の後、大岩山の加勢で囲まれて倒れた（act bot 336秒）。段が変わるたびに息を整え、命を八割五分まで戻す（傷の重さは変えない）
    { const me = rt.player?.u; if (me?.alive && me.maxHp) me.hp = Math.max(me.hp, me.maxHp * 0.85); }
    // 12/24 13 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1226 の二戦目：段9 の戦いで息を使い切り、段10 の入りに息11 のまま柴田の備5 に寄られ命87→21・
    //   百秒逃げて段10 が百六十八秒）：上の『息を整え』の通り、段が変わる時に息も六割まで戻す（敵の数・強さは変えない）。?sz1224st=0 で前
    if (!/[?&]sz1224st=0(&|$)/.test(globalThis.location?.search || '')) { const P = rt.player; if (P?.maxSta && P.sta < P.maxSta * 0.6) { P.sta = P.maxSta * 0.6; P.winded = false; } }
  },
  // 大岩山の陣城：柵の輪（南に小門）・土塁・見張り台・中川の陣幕と旗・篝火。守る中川の隊（中川は前で指揮する。HP の大将にしない）
  buildOiwa: kStep(function* (rt) {
    const F = rt.flags, W = rt.world;
    F.oiWall = ringWall(rt, OI.x, OI.z, OI.r, { team: 0, hp: 500, gapAt: OI_GA, gapW: 0.9, name: '大岩山の砦の柵' });
    const bank = [];
    for (let i = 0; i <= 20; i++) { yield 1; const a = OI_GA + 0.6 + (i / 20) * (Math.PI * 2 - 1.2); bank.push([OI.x + Math.sin(a) * (OI.r + 0.6), OI.z + Math.cos(a) * (OI.r + 0.6)]); }
    doruiLine(rt, bank, { w: 3.2, h: 0.8, name: '大岩山の砦の土塁' });
    // 11/18 持ち主：大岩山は中川清秀の砦。見張り台と本陣の陣幕の紋も羽柴の桐でなく中川のクルス（旗と同じ）
    rt.scene.add(yagura(W, OI.x + 7, OI.z + 5, { mon: NAKA, team: 0 }));
    // 11/21 クラウド持ち主（K499 の残り「大岩山の砦」）：南の小門に賤ヶ岳の砦と同じ冠木門（扉なし・当たりなし＝通り道は変えない）
    rt.scene.add(kabukimon(W, OI.x + Math.sin(OI_GA) * OI.r, OI.z + Math.cos(OI_GA) * OI.r, 4.6, OI_GA, { doors: false }));
    // 11/18 持ち主：幅7mの幕に既定の口6mでは前の袖が0.5mの切れ端になり、口の手盾の列は長さが負で内向きになった→口を3mに（袖2m・手盾1.8m）。
    //   狭い砦なので幕の外の馬繋ぎ・俵・竿・鍋は置かない（compact。馬繋ぎ (82.5,96〜104) が見張り台 (82,105) に刺さっていた）
    yield 1; KIT.honjin(rt, OI.x + 1, OI.z - 5, { mon: NAKA, people: false, fire: false, w: 7, d: 4, gap: 3, compact: true, noUma: true, yoroi: false });
    for (const [dx, dz] of [[-4 * WD, 9 * WD], [4 * WD, 9 * WD], [-8 * WD, -3 * WD]]) rt.scene.add(kagaribi(W, OI.x + dx, OI.z + dz));
    F.nakaFlag = nobori(W, OI.x + 5, OI.z - 2, NAKA, 7.5);
    rt.scene.add(F.nakaFlag);
    F.naka = yield* allyGroupK(rt, { name: '中川清秀の本陣', fullStrength: true, anchor: { ...OI_HQ }, facing: Math.PI, width: 3, aggro: 8, seekRange: 10, order: 'hold', noRout: true, noAI: true, keepMoveOrder: true },
      [{ type: 'busho', n: 1, o: { name: '中川清秀', invuln: true, horse: false, flag: NAKA } }, { type: 'samurai', n: 3, o: { flag: NAKA } }]);
    yield 1; F.nakaH = yield* allyGroupK(rt, { name: '中川清秀の隊', fullStrength: true, anchor: { x: OI_HQ.x - 1, z: OI_HQ.z + 3 }, facing: Math.PI, width: 5, aggro: 8, seekRange: 10, order: 'hold', noRout: true, noAI: true, keepMoveOrder: true },
      [{ type: 'ashigaru', n: 10, o: { flagScale: 1, flag: NAKA } }, { type: 'gun', n: 3, o: { flag: NAKA } }]);
    F.nakaU = F.naka.units.find((u) => u.type === 'busho');
  }),
  // 柵を倒す（向き a0 ± w の内の区画。壊れた所は戦の終わりまで残り、後の奪還の入口になる）
  breakOiwa(rt, a0, w, n = 9) {
    let k = 0;
    for (const s of rt.flags.oiWall || []) {
      if (!s.alive || k >= n) continue;
      const mx = (s.seg[0] + s.seg[2]) / 2 - OI.x, mz = (s.seg[1] + s.seg[3]) / 2 - OI.z;
      const d = Math.atan2(Math.sin(Math.atan2(mx, mz) - a0), Math.cos(Math.atan2(mx, mz) - a0));
      if (Math.abs(d) > w) continue;
      s.alive = false; s.hp = 0; s.hitFrom = { x: OI.x + mx * 2, z: OI.z + mz * 2 };
      rt.army.structFall(s);
      k++;
    }
    if (k) rt.army.play('toki', { x: OI.x + Math.sin(a0) * 16, z: OI.z + Math.cos(a0) * 16 }, 1.0);
    return k;
  },
  oiFlags(rt, side) {
    for (const f of rt.flags.fallenFortFlags || []) {
      if (f.oiwa) { f.guard.visible = false; if (f.sakuma) f.sakuma.visible = side === 'sakuma'; if (f.retake) f.retake.visible = side === 'hashiba'; }
      // 岩崎山は高山隊が放棄した砦。大岩山だけの奪還で旗を戻さない。
      else if (side !== 'hashiba') f.guard.visible = false;
    }
    for (const f of rt.flags.sakuForest || []) f.visible = side === 'sakuma';
  },
  // 山腹で一枚の柵を回したまま残すと、斜面の下側へ宙に突き出す。
  // 倒れる動きの後は、各杭・丸太を地面の高さに合わせた破れ跡へ替える。
  settleWalls(rt, walls) {
    for (const s of walls || []) {
      if (s.alive || !s.mesh || s.stumps) continue;
      if (s.shizuFellAt == null) s.shizuFellAt = rt.t;
      if (rt.t - s.shizuFellAt < 0.9) continue;
      s.mesh.visible = false;
      s.stumps = stumps(rt.world, s.seg, { rails: true });
      rt.scene.add(s.stumps);
    }
  },
  // 寄せ手の一組（槍・鉄砲）。出所から行き先へ登り、着けば近くを攻める
  wave(rt, name, from, to, list, o = {}) {
    const F = rt.flags;
    // 11/28 K564：記憶3GB の携帯は新手を立てる前に、遠く見えない所の名の無い兵を新手の数だけ外して予算の内に（60秒の佐久間の先手20人で 180→210）
    if (SZ_MEMLO) shizuMemTrim(rt, 0, list.reduce((a, x) => a + (x.n || 1), 0));
    // 11/18 夜50-19：act bot 8戦の受けた傷が0〜48（侍は0）で、寄せ手の一太刀が軽く、斬り合いの怖さが無かった。新手の打ちを他の戦の並み（0.4〜0.6）の0.45へ・坂の追手は0.26→0.36
    const g = enemyGroup(rt, { ...SAKUMA, name, anchor: { ...from }, facing: Math.atan2(to.x - from.x, to.z - from.z), fleeDir: { x: -0.4, z: -1 }, width: 5, morale: 85, dmgMult: o.dmg ?? 0.45, noRout: true, noAI: true,
      order: 'move', dest: { ...to }, speed: o.speed || 3.4, aggro: 8, seekRange: 10, ...(o.queue && !/[?&]szgq=0/.test(location.search) ? { queue: o.queue } : {}) }, list);
    // 柵前では隊列を保って攻める。「攻撃」の後列の歩み寄りで、
    // 狙う枠の無い兵まで同じ敵の一点へ集まり、騎馬と槍が重なるのを防ぐ。
    g.onArrive = (q) => {
      q.anchor = { ...q.dest }; q.dest = null; q.focus = null; q.onArrive = null;
      q.order = 'hold'; q.seekRange = o.seek || 26; q.aggro = 16;
      // 着いた後は柵に沿って横へ広がる（二十人が5列の幅のまま柵の前の一点に重なって止まらない。11/18 bot 136秒）
      q.width = Math.max(q.width || 5, Math.min(9, Math.ceil(q.units.length / 3)));
    };
    g.kind4 = o.kind || 'raid'; g.bornT = rt.t; F.groups.push(g);
    return g;
  },
  // ② 佐久間が動く：遠くの柴田の砦で旗が動き、大勢が湖の西の岸を下りて来る。どの砦を狙うかは、まだ分からない
  march(rt) {
    const F = rt.flags, W = rt.world;
    this.enter(rt, 0.8);
    // 11/20 cloud-06（kaito_now ③ 天王寺の出来・40秒の写真：物見で本人が一人、味方227人は全員カメラの後ろ）：
    //   東の物見の大岩山の側（本人が向く先）に、羽柴方の物見の組（侍2・足軽5・旗）を立てる。戦わず物見に留まる
    try {
      const ox = OI.x - LOOK.x, oz = OI.z - LOOK.z, ol = Math.hypot(ox, oz) || 1;
      F.lookG = allyGroup(rt, { name: '物見の組', fullStrength: true, anchor: { x: LOOK.x + ox / ol * 9, z: LOOK.z + oz / ol * 9 }, facing: Math.atan2(ox, oz), width: 4, aggro: 0, seekRange: 0, order: 'hold', noAI: true, noRout: true },
        [{ type: 'samurai', n: 2, o: { flag: HASHIBA } }, { type: 'ashigaru', n: 5, o: { flag: HASHIBA } }]);
      F.lookG.arriveNoncombat = true;
      for (const u of F.lookG.units) u.noTarget = true;
    } catch (e) { /* 物見の組 */ }
    try {
      F.sakuCol = W.addDistantArmy({ x: GYOICHI.x + 40, z: GYOICHI.z + 60, w: 12, d: 30, count: 260, facing: Math.PI * 0.9, armor: 0x2a2420, flagTex: flagTexture(SAKUMA.flag), mon: SAKUMA.flag, seed: 15851, team: 1, kind: 'mixed', host: false, farFill: true });
      phaseAfter(rt, 1, () => { try { F.sakuCol?.moveTo(SAKU_START.x - 20, SAKU_START.z - 70, 70); } catch (e) { /* 遠景 */ } });
    } catch (e) { F.sakuCol = null; }
    rt.army.play('horagai', { x: SAKU_START.x, z: SAKU_START.z - 40 }, 1.0);
    phaseAfter(rt, 0.4, () => rt.say('物見', '行市山の旗が動いた！　……少ない。いや、後ろから続々と下りて来る', 3.4));
    phaseAfter(rt, 4.6, () => rt.say('使番', '佐久間盛政勢、山を下ります！', 3));
    phaseAfter(rt, 8.4, () => rt.say('桑山重晴', 'どの砦を狙うておる。湖の西の岸を見張れ', 3));
    for (const g of [F.saku, F.mori]) if (live(g)) {
      let i = F.sakuPre ? 3 : 0;   // 先に岸を下りていれば、西の角の先（東へ折れる道）から
      const step = (q) => {
        if (F.phase >= 2 || F.ending) { q.onArrive = null; return; }
        if (i >= SAKU_WAY.length) { q.order = 'hold'; q.onArrive = null; return; }
        const [x, z] = SAKU_WAY[i++];
        q.order = 'move'; q.dest = { x: x + (q === F.mori ? -6 : 0), z: z + (q === F.mori ? 6 : 0) }; q.onArrive = step;
      };
      g.speed = 4.6; g.aggro = 0; g.seekRange = 0; g.focus = null; g.march = true;
      // 行軍中は攻撃対象から外すが、兵の到着は数える。除くと最初の曲がり角で止まる。
      g.arriveNoncombat = true;
      for (const u of g.units) u.noTarget = true;   // 行軍の間は遠くを通るだけ（主人公の行き先の坂で斬り合いにしない）
      step(g);
    }
  },
  tickMarch(rt) {
    const F = rt.flags, st = rt.t - F.pt, c = live(F.saku) ? F.saku.center() : null;
    // 物見を離れて待つだけで「行き先を見る」を果たさない。
    // 11/18 夜50-19：中学生 bot が物見の十二歩の外を歩き回り、②が152秒（44→196秒）かかった。九十秒たてば物見に居なくても使番の急報で③へ
    // 12/11 kaito_play_1211 の17：物見に居ない本人の②を時（九十秒）で済ませない（?k1211t=0 で前）
    if (dist(rt.player.u.pos, LOOK) >= 12 && (K1211T || st <= 90)) { if (K1211T && st > 30 && rt.t - (F.lookNag2 || 0) > 40) { F.lookNag2 = rt.t; rt.say('桑山重晴', '佐久間が動いた。東の物見で行き先を見て参れ', 3); } return; }
    // 11/18 21:30 持ち主：列は (-60,230) から岸沿いに真東へ向く。-30 を越えるまで待つと上限の四十五秒に当たり「見て分かる」前に急報で進んでいた（描かずの通し 74秒 x-33）。-45 で東へ折れたと見る
    const turned = c && c.x > -45 * WD && c.z < 236 * WD && dist(rt.player.u.pos, LOOK) < 12 && st > 11;   // 12/05：物見・使番・桑山の三つの声を聞き終えてから
    // 賤ヶ岳の真下で東へ折れた時に、狙いが分かる
    if (!F.turned && (turned || st > 45 || K1211T && st > 16)) {   // 12/11 kaito_play_1211 の7：物見に居れば声を聞き終えた十六秒で急報へ（列が折れるまで四十五秒ただ立たない）   // 11/18 クラウドサ五：中学生 bot が261秒に「印も無く30秒何も起きない」と迷った。物見で待つ上限を70→45秒に
      F.turned = true;
      // 道で止まった時の救いは使番の知らせ。起きていない旋回を目撃したと言わない。
      rt.say(turned ? '物見' : '使番', turned ? '東へ折れた……大岩山だ！' : '佐久間勢、大岩山を狙うとの急報！　中川殿へ加勢を！', 3);
      phaseAfter(rt, 3.2, () => { if (!rt.over && !F.ending && F.phase === 0.8) rt.say('桑山重晴', '中川殿が危ない。加勢に走れ！', 2.8); });
      phaseAfter(rt, 3.6, () => { if (!rt.over && !F.ending && F.phase === 0.8) this.relief(rt); });
    }
  },
  // ③ 大岩山へ走る。着く前に戦はもう始まっている（逃げて来る手負い・逆へ走る使番・遠くの鉄砲）
  relief(rt) {
    const F = rt.flags;
    if (F.phase >= 1) return;
    this.enter(rt, 1);
    // 守備隊は開戦まで持ち場に待機し、佐久間の寄せが始まったら守りと移動を行う。
    for (const g of [F.naka, F.nakaH]) if (live(g)) g.noAI = false;
    F.reliefPinIx = 0;
    try { F.sfar?.oiwa?.go?.(); } catch (e) { /* 遠景 */ }
    rt.army.play('gun', { x: OI.x - 20, z: OI.z + 20 }, 1.2);
    // 11/18 クラウド持ち主（⑥写真 90秒）：山道を駆け上がる間、目当ての大岩山に揉み合いの気配が無く静かな砦に見えた→南の柵の上に鉄砲の白い煙を二本（砦が落ちると黒煙に替わる）
    for (const [dx, dz, size] of [[-12, 13, 3.2], [-4, 15, 2.6]]) { const x = OI.x + dx, z = OI.z + dz; try { rt.world.addSmokeColumn?.(x, rt.world.heightAt(x, z) + 4, z, { size }); } catch (e) { /* 煙 */ } }
    // 11/18 クラウドサ五（⑥写真の残り「③の山道で本人の周りに兵が無い」）：桑山の足軽5人が本人と同じ山道を大岩山の小門まで駆ける（戦わず走るだけ・門の外で止まる）
    try {
      // 11/20 cloud-06（kaito_now ③・68秒の写真：山道で本人が一人、供は後ろ）：本人の場所は rt.player.u.pos（前は rt.player.pos で取れず、いつも始めの場所 START に置かれていた）。
      //   供は本人の十歩先の山道から出し、曲がり角を順に踏んで駆けさせる（本人の前に見える）
      const pu = rt.player?.u?.pos, ax = OIWA_WAY[1][0] - (pu?.x ?? START.x), az = OIWA_WAY[1][1] - (pu?.z ?? START.z), al = Math.hypot(ax, az) || 1;
      const px = (pu?.x ?? START.x) + ax / al * Math.min(10, al * 0.5), pz = (pu?.z ?? START.z) + az / al * Math.min(10, al * 0.5);
      F.escortG = allyGroup(rt, { name: '桑山の足軽', fullStrength: true, anchor: { x: px + 3, z: pz - 4 }, facing: Math.atan2(OIWA_WAY[1][0] - px, OIWA_WAY[1][1] - pz), width: 3, aggro: 0, seekRange: 0, order: 'move', dest: { x: OIWA_WAY[3][0], z: OIWA_WAY[3][1] }, speed: 3.4, noAI: true, noRout: true, queue: !/[?&]szgq=0/.test(location.search) },
        [{ type: 'ashigaru', n: 5, o: { flag: null } }]);
      F.escortG.order = 'path'; F.escortG.path = OIWA_WAY.slice(1).map((w) => [w[0], w[1]]); F.escortG.pathIdx = 0; F.escortG.speed = 4.2;
      F.escortG.arriveNoncombat = true;
      F.escortG.onArrive = (q) => { q.anchor = { ...q.dest }; q.order = 'hold'; q.dest = null; q.onArrive = null; };
    } catch (e) { /* 供回り */ }
    // 11/19 cloud-06（K281・司令塔：90秒に本人から30〜60m の敵の本物が0）：大岩山へ駆ける山道の中ほど（OIWA_WAY の二つ目と三つ目の間）に
    //   佐久間の物見を一組（5人・刃軽め・崩れやすい）。本人を見たら斬りかかる（段10の物見と同じ手）。兵の総数はほぼ変えない
    try {
      const [a1, a2] = [OIWA_WAY[1], OIWA_WAY[2]], sx = (a1[0] + a2[0]) / 2, sz = (a1[1] + a2[1]) / 2;
      F.reliefScout = enemyGroup(rt, { ...SAKUMA, name: '佐久間の物見', ...(SZ1224PS ? { fixed: true, popOk: true } : {}), anchor: { x: sx + 6, z: sz }, facing: Math.atan2(a1[0] - a2[0], a1[1] - a2[1]), width: 3, morale: SZ1225M ? 60 : 35, dmgMult: 0.3, order: 'hold', aggro: 30, seekRange: 34, queue: !/[?&]szgq=0/.test(location.search) },
        [{ type: 'samurai', n: 1, o: { flag: SAKUMA.flag } }, ...foeList(4, { flag: SAKUMA.flag })]);
      // 12/12 クラウド 賤ヶ岳の持ち主（act bot --mobile 0407 の五戦のうち三戦が段3 の山道で、この物見の侍の一太刀 24 を重ねられ 140〜240秒で倒れた。供の桑山は走るだけ）：
      //   物見は刃軽め・崩れやすいの手筈どおり、本人に当たる時だけ 0.3→0.2（数と崩れやすさはそのまま）
      F.reliefScout.dmgMultPlayer = 0.2;
      // 12/25 01:35 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1743・1931 の四戦：段3 の本人の討0〜1＝物見と先手は二人討たれると士気が尽きて崩れ、本人の刃の前に逃げた）：
      //   山道で待ち伏せる物見と先手は士気 35→60・30→55 で踏み止まって斬り合う（数・刃・本人への倍 0.2 は同じ・?sz1225m=0 で前）
      // 12/24 18 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1604・1618・1636 の五戦：段3 が72〜73秒・本人の討0）：訳＝この組は段の入り（二十秒の後）に組まれるので、
      //   spawn_hide.js が端の群れ（百m 東 (146〜154,405〜412)）へ移して道へ歩かせ、本人の七十m 内で歩きを解いた所に据わった（山道の四十m 東で出会わない）。
      //   物見と先手は初めから山道に居た者（段の入りは本人から百m 余り先の山の陰）なので、popOk・fixed でその場に出す（数・強さは同じ・?sz1224ps=0 で前）
      // 12/24 17 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1604〜1636 の五戦：段3 が72〜73秒・本人の討0。POSLOG_X で物見は持ち場の山道 (58,326) でなく
      //   百m 東 (150,408) に立ち、歩く途中で持ち場が今の居場所へ書き換わって山道の四十m 東に据わった＝共通の『新手は端の群れから歩く』（spawn_hide）が移していた）：
      //   山道の上で待ち伏せる物見なので popOk で持ち場にそのまま立てる（数と強さは同じ・?sz1224r=0 で前）
      if (SZ1224R) F.reliefScout.popOk = true;
      // 12/25 02:40 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 0226 の二戦：士気 60 にしても物見は侍の頭が討たれると一人ずつ背を向け、討たれたのは五人の内一〜二人）：
      //   山道で待ち伏せる物見と先手は崩れず斬り合う（数・刃・本人への倍 0.2 は同じ・?sz1225n=0 で前）
      if (SZ1225N) F.reliefScout.noRout = true;
      F.groups.push(F.reliefScout);
      // 12/24 01 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 2328〜0057 の六戦：段3 が 88〜101秒・本人の討0〜2＝物見を過ぎた後、山道の後ろ半分（百m 余り）を五十秒ただ駆けるだけ・K175）：
      //   大岩山の南の坂から先に回った佐久間の先手の足軽三人（拝郷の手の者）を、山道の後ろ半分の六割の所に待たせる（刃軽め・崩れやすい・本人への倍 0.2 は物見と同じ）。
      //   史実でも盛政の先手は大岩山の南の麓まで回り込んで柵に取り付いた。兵の総数は三人増えるだけ。?sz1224c=0 で前
      if (SZ1224C) {
        const [b1, b2] = [OIWA_WAY[2], OIWA_WAY[3]], tx = b1[0] + (b2[0] - b1[0]) * 0.6, tz = b1[1] + (b2[1] - b1[1]) * 0.6;
        F.reliefScout2 = enemyGroup(rt, { ...SAKUMA, name: '佐久間の先手の足軽', ...(SZ1224PS ? { fixed: true, popOk: true } : {}), anchor: { x: tx + 5, z: tz + 1 }, facing: Math.atan2(b1[0] - b2[0], b1[1] - b2[1]), width: 3, morale: SZ1225M ? 55 : 30, dmgMult: 0.3, order: 'hold', aggro: 24, seekRange: 28, queue: !/[?&]szgq=0/.test(location.search) },
          foeList(3, { flag: SAKUMA.flag }));
        F.reliefScout2.dmgMultPlayer = 0.2;
        if (SZ1224R) F.reliefScout2.popOk = true;
        if (SZ1225N) F.reliefScout2.noRout = true;
        F.groups.push(F.reliefScout2);
      }
    } catch (e) { /* 物見 */ }
    // 南の坂から正面の槍が柵へ寄る（主人公が着く前から柵で揉み合う）
    // 11/15 K338（天王寺・岡山の出来へ）：先手は騎馬の将が馬で先に立ち、騎馬が槍の前を駆けて柵へ押し寄せる（拝郷家嘉は佐久間の先手の将。大岩山攻めの手）
    F.wA = this.wave(rt, '佐久間の先手', { x: OI.x - 34, z: OI.z + 18 }, { x: OI.x - 10, z: OI.z + 11 }, [{ type: 'busho', n: 1, o: { name: '拝郷家嘉', horse: true, hat: 'kabuto_m', flag: SAKUMA.flag } }, { type: 'cavalry', n: 3, o: { flag: SAKUMA.flag } }, ...foeList(18, { flag: SAKUMA.flag })], { seek: 14, queue: 'rest' });
    // 12/12 重さ（_f19_hikkakari 描かず iPhone 横の真似：段3 の入り 52秒の一コマ 57ms＝この段で37人を一コマで作る・addUnit 37ms）：
    //   佐久間の先手は拝郷だけその場で、残りの騎馬と足軽は一コマ二人ずつ（数・並び・行き先は同じ。?szgq=0 で前）
    // 手負いの兵が坂を賤ヶ岳へ逃げて来る（主人公の脇を通る）
    F.hurtG = allyGroup(rt, { name: '中川の手負い', fullStrength: true, anchor: { x: 52 * WD, z: 168 * WD }, facing: -2.4, width: 3, aggro: 0, seekRange: 0, order: 'move', dest: { ...MOUTH }, speed: 2.2, noAI: true, noRout: true, queue: !/[?&]szgq=0/.test(location.search) ? (g) => { for (const u of g.units) { u.hp = Math.min(u.hp, u.maxHp * 0.4); u.noTarget = true; } } : false },
      [{ type: 'ashigaru', n: 4, o: { flag: null } }]);
    // 攻撃対象から外した手負いも到着を数え、退避先で止まる。
    // 移動命令を残すと、口に着いても行軍を続けてしまう。
    F.hurtG.arriveNoncombat = true;
    F.hurtG.onArrive = (q) => { q.anchor = { ...q.dest }; q.order = 'hold'; q.dest = null; q.onArrive = null; };
    for (const u of F.hurtG.units) { u.hp = Math.min(u.hp, u.maxHp * 0.4); u.noTarget = true; }
    phaseAfter(rt, 5, () => rt.say('中川の足軽', '大岩山は持たぬ……南の柵に槍が取り付いた！', 3));
    phaseAfter(rt, 14, () => { if (F.phase === 1) rt.say('使番', '桑山様へ！　中川様より、加勢を乞うとの由！', 3); });
    // 12/24 04:45 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 0405〜0433 の六戦の『止まり』：段3 の91〜121秒、中川清秀の本陣と隊が砦の内 (124,159) に hold のまま、
    //   柵の外に取り付いた佐久間の先手と柵を挟んで二十秒あまり刃が交わらず＝本人が山道を登る間、大岩山の柵で揉み合いが見えない）：
    //   段3 の二十八秒に、先手が取り付いた南西の柵を一枚だけ引き倒し、そこで中川勢と先手を斬り合わせる（史実でも先手が柵を破って取り付いた。数と強さは同じ・?sz1224h=0 で前）
    // 12/24 08 UTC 同じ持ち主（act bot --mobile 0726・0738 の三戦：柵を倒した後も中川の本陣と隊が砦の内 (120〜125,159〜164) に hold のまま、106〜156秒に二十秒の止まり＝
    //   寄せる輪が八m（aggro 8・seek 10）で、倒した柵の口（十二〜十六m 先）の先手へ届かなかった）：柵が倒れたら隊は十八m・本陣は十二m の内の敵へ槍を出す（持ち場は同じ・?sz1224nk=0 で前）
    // 12/24 09 UTC 同じ持ち主（act bot --mobile 0846：先手は段3 の十一秒ほどで柵に着き、二十八秒の引き倒しまで中川の隊が砦の内 (121,163) で二十秒止まった＝122秒の止まり）：
    //   十二秒から四秒ごとに、倒す柵の十四m 内に佐久間の兵が着いていれば、その時に引き倒す（遅くとも二十八秒は前のまま・?sz1224eb=0 で前）
    const brkA = Math.atan2(-10, 11), brkP = { x: OI.x + Math.sin(brkA) * OI.r, z: OI.z + Math.cos(brkA) * OI.r };
    if (SZ1224H && !/[?&]sz1224eb=0(&|$)/.test(globalThis.location?.search || '')) for (const t of [12, 16, 20, 24]) phaseAfter(rt, t, () => { if (!F._sz3Brk && F.phase === 1 && nearCount(rt, 1, brkP, 14) > 0) this._sz3Break(rt); });
    if (SZ1224H) phaseAfter(rt, 28, () => { if (!F._sz3Brk) this._sz3Break(rt); });
  },
  _sz3Break(rt) {
    const F = rt.flags; F._sz3Brk = true;
    { if (F.phase === 1 && this.breakOiwa(rt, Math.atan2(-10, 11), 0.12, 1)) { rt.say('中川の家臣', '南の柵に取り付かれた！　槍を出せ！', 2.4); if (!/[?&]sz1224nk=0(&|$)/.test(globalThis.location?.search || '')) { if (F.nakaH) { F.nakaH.aggro = 18; F.nakaH.seekRange = 20; } if (F.naka) { F.naka.aggro = 12; F.naka.seekRange = 14; } } } }
  },
  // ④ 南の柵を守る（外の柵が破れ始める）
  south(rt) {
    const F = rt.flags;
    this.enter(rt, 1.3);
    // 山道を走るだけだった供も、小門に着いた後は守備に加わる。
    if (live(F.escortG)) {
      const g = F.escortG;
      g.noAI = false; g.aggro = 10; g.seekRange = 12;
      g.onArrive = (q) => { q.anchor = { x: OI_GATE.x + 3, z: OI_GATE.z + 8 }; q.order = 'hold'; q.dest = null; q.onArrive = null; };
    }
    for (const g of [F.naka, F.nakaH]) if (live(g)) { g.anchor = { x: OI_SOUTH.x + (g === F.naka ? 3 : 0), z: OI_SOUTH.z - (g === F.naka ? 3 : 0) }; g.aggro = 10; g.seekRange = 9; }
    // 12/26 09:30 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0919 の一戦目：段④の 116秒、中川清秀の隊が南柵の持ち場 (120,163) で敵を前に二十秒立った＝入りで見回り九m に戻り、
    //   十m 先の寄せ手へ出ない。段⑤・⑥の ?sz1226nh と同じ形）：中川の旗本は段④でも十四m 内の敵へ出る（持ち場・数・強さは同じ・?sz1226ns=0 で前）
    if (SZ1226NS && live(F.nakaH)) { F.nakaH.seekRange = Math.max(F.nakaH.seekRange || 0, 14); F.nakaH.aggro = Math.max(F.nakaH.aggro || 0, 14); }
    rt.say('中川清秀', '来たか！　南の柵じゃ。槍を揃えて押し返せ！', 3);
    // 11/18 夜50-19：③の道中に出た味方の新手（12人）が、④に入ると相手を見失い、山道の角の下 (64,178) で attack のまま60秒止まった（act bot 0907・0912・0918 の三回とも）。
    //   ④に入った時、残る味方の新手は山道を小門の外まで登り、そこで柵の外を支える（砦の内へは入れない）
    for (const g of rt.army.groups || []) if (g && g.team === 0 && g.name === '味方の新手' && live(g)) {
      const c = g.center(), way = OIWA_WAY.filter((p) => p[1] < c.z - 4);
      g.focus = null; g.order = 'path'; g.path = [[c.x, c.z], ...way.map((p) => [...p]), [OI_GATE.x + 3, OI_GATE.z + 8]]; g.pathIdx = 1;
      g.formation = 'column'; g.colW = 2; g.keepMoveOrder = true; g.aggro = 6; g.seekRange = 8;
      g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: OI_GATE.x + 3, z: OI_GATE.z + 8 }; q.aggro = 12; q.seekRange = 14; q.formation = 'line'; };
    }
    phaseAfter(rt, 16, () => { if (F.phase === 1.3 && this.breakOiwa(rt, -0.7, 0.35, 2)) rt.say('中川の家臣', '外の柵が破れた！', 2.4); });
    // 11/21 cloud-41（K467・司令塔「豊臣編で寄せの瞬間の敵の数を数え、薄い戦を直す」）：描かずの数えで南柵の段は本人の三十歩内の敵が平均2・最多6（佐久間勢八千が中川の千を攻めた所）。
    //   柵の外（砦の中心から南柵の向こう十四歩）へ、佐久間の布陣の塊を三つ一度に寄せる（兵は足さない）
    { const dx = OI_SOUTH.x - OI.x, dz = OI_SOUTH.z - OI.z, l = Math.hypot(dx, dz) || 1; chargeWithRoom(rt, { x: OI_SOUTH.x + dx / l * 14, z: OI_SOUTH.z + dz / l * 14 }, { n: 3, maxD: 240, ...(SZ_MEMLO ? { nTouch: 3 } : {}) }); }   // 11/28 K564：記憶3GB の携帯は塊を六つでなく三つ
  },
  // ⑤ 西の斜面へ兵を回す（側面の山道から別の手が登る）
  west(rt) {
    const F = rt.flags;
    this.enter(rt, 1.6);
    // 12/05 10:25 クラウド 賤ヶ岳の持ち主（act bot --mobile 0951 二戦とも：本人が西へ回った後、南柵に残った拝郷家嘉が命の下限で54〜124秒立ち続け、最後は味方の足軽に討たれた）：
    //   拝郷は大岩山では討たれず、翌日の賤ヶ岳の戦いで討死する（『賤ヶ岳合戦記』）。本人が南柵を離れた後は、味方の手では下限で手傷を負い馬で退く（mustLive の共通の形）
    for (const u of F.wA?.units || []) if (u.alive && u.name === '拝郷家嘉') u.mustLive = true;
    F.wB = this.wave(rt, '佐久間の別手', { x: OI.x - 40, z: OI.z - 6 }, { x: OI.x - 14, z: OI.z - 1 }, [{ type: 'cavalry', n: 2, o: { flag: SAKUMA.flag } }, ...foeList(13, { flag: SAKUMA.flag })], { seek: 14, queue: 'rest' });   // 12/12 重さ：一コマ二人ずつ（段5 の入り 67秒の一コマ 54ms）。11/15 K338：別手も厚く、騎馬を先に
    for (const g of [F.naka, F.nakaH]) if (live(g)) g.anchor = { x: OI_WEST.x + (g === F.naka ? 3 : 0), z: OI_WEST.z };
    // 12/26 06:35 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0559 の二戦目：段⑤・⑥の 162・242秒、中川清秀の隊の残り一人が持ち場 (115,157〜164) で敵を前に二十秒ずつ立った＝段④で南柵の見回りの九m に戻され、
    //   十m 先の寄せ手へ出ない）：中川の旗本は段⑤・⑥の間、十四m 内の敵へは出る（持ち場・数・強さは同じ・?sz1226nh=0 で前）
    if (SZ1226NH && live(F.nakaH)) { F.nakaH.seekRange = Math.max(F.nakaH.seekRange || 0, 14); F.nakaH.aggro = Math.max(F.nakaH.aggro || 0, 14); }
    rt.say('中川清秀', '西の山道からも登って来るぞ！　兵を回せ！', 3);
    phaseAfter(rt, 14, () => { if (F.phase === 1.6 && this.breakOiwa(rt, -1.5, 0.3, 2)) rt.say('中川の家臣', '南の守りが破られた！　西の柵も揺らいでおる！', 2.8); });
    { const dx = OI_WEST.x - OI.x, dz = OI_WEST.z - OI.z, l = Math.hypot(dx, dz) || 1; chargeWithRoom(rt, { x: OI_WEST.x + dx / l * 14, z: OI_WEST.z + dz / l * 14 }, { n: 2, maxD: 240, sound: false, ...(SZ_MEMLO ? { nTouch: 2 } : {}) }); }   // 11/21 cloud-41（K467）：西の斜面にも塊を二つ
  },
  // ⑥ 中川の本陣へ合わさる（後ろ寄りから鉄砲。小門の脇が破れ、土塁の内に敵）
  hq(rt) {
    const F = rt.flags;
    this.enter(rt, 1.8);
    F.hqJoined = null;
    // 西の持ち場で本人を狙った別手は、西斜面に留まる。本陣まで追い続けると鉄砲隊と挟み撃ちになる。
    if (live(F.wB)) { F.wB.focus = null; F.wB.order = 'hold'; F.wB.anchor = { x: OI_WEST.x - 4, z: OI_WEST.z }; F.wB.aggro = 8; F.wB.seekRange = 10; }
    for (const g of [F.naka, F.nakaH]) if (live(g)) g.anchor = { x: OI_HQ.x, z: OI_HQ.z + (g === F.naka ? 0 : 3) };
    if (SZ1226NH && live(F.nakaH)) { F.nakaH.seekRange = Math.max(F.nakaH.seekRange || 0, 14); F.nakaH.aggro = Math.max(F.nakaH.aggro || 0, 14); }
    // 11/18 cloud-06（指示書 shizugatake_spec_1109 の 17「土塁の内に敵→本陣の周りで最後の守り」・200秒の写真で陣幕の内に兵4・寄せ手は陣幕の外で見えなかった）：
    //   鉄砲の寄せは北の柵の外で止めず、北の尾根から土塁の内の本陣の北の脇まで踏み込ませる（数と強さは同じ）
    F.wC = this.wave(rt, '佐久間の鉄砲', { x: OI.x + 14, z: OI.z - 38 }, { x: OI.x + 5, z: OI.z - 7 }, [{ type: 'gun', n: 6, o: { flag: SAKUMA.flag } }, { type: 'ashigaru', n: 4, o: { flag: SAKUMA.flag } }], { seek: 12, queue: 'rest' });   // 12/12 重さ：一コマ二人ずつ
    rt.army.play('gun', { x: OI.x + 10, z: OI.z - 30 }, 1.4);
    rt.say('中川清秀', '後ろの尾根に鉄砲じゃ！　本陣へ寄れ、まとまって守れ！', 3);
    phaseAfter(rt, 10, () => { if (F.phase === 1.8 && this.breakOiwa(rt, 0.35, 0.25, 2)) rt.say('中川の家臣', '小門が破られた！　土塁の内に敵が！', 2.8); });
  },
  // 一瞬「救える」と見せた後、盛政の本隊が入る
  sakuIn(rt) {
    const F = rt.flags;
    if (F.sakuIn) return;
    F.sakuIn = rt.t;
    rt.say('中川清秀', '押し返したか……', 2);
    phaseAfter(rt, 2.4, () => rt.say('中川の家臣', '新手じゃ！　玄蕃の本隊が南の坂を登って参る！', 3));
    phaseAfter(rt, 6, () => { if (live(F.mori)) rt.say('佐久間盛政', '鬼玄蕃はこれにあり。大岩山を揉み潰せ', 3); });
    for (const g of [F.saku, F.mori]) if (live(g)) {
      if (g === F.saku) for (const u of g.units) u.noTarget = false;
      g.march = false; g.onArrive = null; g.order = 'move'; g.speed = 3.6;
      g.dest = g === F.mori ? { x: OI.x - 10, z: OI.z + 24 } : { x: OI.x - 2, z: OI.z + 10 };
      g.onArrive = g === F.saku ? (q) => { q.order = 'attack'; q.aggro = 12; q.seekRange = 16; } : (q) => { q.order = 'hold'; };
      if (g === F.saku) { g.aggro = 6; g.seekRange = 8; }
    }
    this.breakOiwa(rt, -0.35, 0.3, 2);
  },
  // ⑦ 中川隊と退く：中川は兵を退かせるため最後まで残る。少し離れて振り返ると、中川の旗が倒れる
  fall(rt) {
    const F = rt.flags;
    this.enter(rt, 2);
    rt.say('中川清秀', 'これまでじゃ。わしは残る。兵を連れて退け！', 3.2);
    phaseAfter(rt, 3.6, () => rt.say('中川清秀', '振り向くな。賤ヶ岳で生きて槍を振るえ', 3));
    // 中川と侍だけが本陣に残り、足軽と鉄砲は主人公と坂を下る
    if (live(F.nakaH)) {
      const g = F.nakaH;
      // 12/05 10:30 クラウド 賤ヶ岳の持ち主（act bot --mobile 0951：退く時、本陣の北 (80,90) に残った中川の兵一人が move のまま柵に当たり六十秒余り止まった）：
      //   本陣から坂の下へ真っすぐでなく、南の小門を抜ける道（OI_EXIT の初めの二点）を通して退く
      const c = g.center();
      g.order = 'path'; g.path = [[c.x, c.z], [OI_EXIT[0][0], OI_EXIT[0][1]], [OI_EXIT[1][0], OI_EXIT[1][1]], [OI_BACK.x, OI_BACK.z]]; g.pathIdx = 1;
      g.speed = 3.4; g.aggro = 3; g.seekRange = 4; g.focus = null;
      g.onArrive = (q) => { q.order = 'move'; q.dest = { x: LINE8.x + 4, z: LINE8.z - 6 }; q.onArrive = (r) => { r.order = 'hold'; r.aggro = 8; r.seekRange = 9; }; };
    }
    if (live(F.naka)) { F.naka.anchor = { ...OI_HQ }; F.naka.aggro = 12; F.naka.seekRange = 8; }
    if (!F.sakuIn) this.sakuIn(rt);
    // 12/20 04:20 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0401 の一戦目：段7（退く・試し役は打たずに駆ける）に入って二十秒の 380〜387秒、
    //   大岩山の南で『柴田の備 1 二・2 二・5 二』に囲まれ、一秒の上限八ずつ命39→0 で倒れた）：段8 の入り（下の backline）と同じく、
    //   段7 の入りに本人の四十五m 内の柴田の備は、四十秒（段8 の入りの黙らせへ渡る）その場で持ち場を守り、近い敵へも出ない。
    //   大岩山へ押し込むのは佐久間の組（筋書きの寄せ手）のまま。数と強さは同じ。?sz1220f7=0 で前
    if (SZ1220F7) try {
      const me = rt.player.u, hush = [];
      const hushNear = () => { const pp = me.pos;
      for (const g of rt.army.groups || []) if (g && g.team === 1 && /^柴田の備/.test(g.name || '') && !g.routed && !g._szF7 && !hush.some((h) => h[0] === g) && g.units.some((u) => u.alive && !u.downed && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 45)) {
        hush.push([g, g.aggro, g.seekRange, g.noEngage]); g._szF7 = [g.aggro, g.seekRange, g.noEngage]; const c = g.center();
        g.noEngage = true; g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.focus = null; g.onArrive = null; g.aggro = 0; g.seekRange = 0;
        for (const u of g.units) if (u.target === me) u.target = null;
        // 12/24 18:30 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1804 の二戦目：段7 の390秒、黙らせた『柴田の備 5 二・4 一』が退く道の二m 内に立ち、
        //   army_think の「近ければ必ずぶつかる」（五m 内は下知に関わらず打ち合う・noEngage も効かない）で本人と斬り合い、二十秒で命85→0）：
        //   黙らせた組は本人から二十m 離れる所へ道（path＝この打ち合いの外）で下がってから持ち場で構える（数と強さは同じ・?sz1224f7b=0 で前）
        if (SZ1224F7B) { const dx = c.x - pp.x, dz = c.z - pp.z, dl = Math.hypot(dx, dz) || 1; if (dl < 20) { const to = { x: pp.x + dx / dl * 22, z: pp.z + dz / dl * 22 }; if (rt.world?.walkable?.(to.x, to.z) !== false) { g.order = 'path'; g.path = [[c.x, c.z], [to.x, to.z]]; g.pathIdx = 1; g.anchor = { ...to }; g.onArrive = (q) => { q.order = 'hold'; q.path = null; q.onArrive = null; }; } } }
      } };
      hushNear();
      // 12/24 13:30 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1254 の二戦目：段7 の入りに四十五m の外に居た『柴田の備 2 二』九人が退く道へ寄って来て
      //   attack のまま本人を背から囲み、299秒で倒れた）：段7 の間（多くて三十六秒）、二秒ごとに四十五m 内へ入った柴田の備も同じく黙らせる（戻しは同じ四十秒の時）。?sz1224f7=0 で前
      if (!/[?&]sz1224f7=0(&|$)/.test(globalThis.location?.search || '')) { const t7 = rt.t; const again = () => { if (rt.over || F.ending || F.phase !== 2 || rt.t - t7 > 36) return; try { hushNear(); } catch (e) { /* 黙らせの足し */ } rt.after(2, again); }; rt.after(2, again); }
      //   段8 に入っていれば戻しは段8 の黙らせ（元の値を _szF7 から受け取る）に任せる
      if (hush.length) rt.after(40, () => { if (rt.over || F.ending) return; for (const [g, a, r, ne] of hush) { if (!g._szF7) continue; g._szF7 = null; if (g.noEngage === true) g.noEngage = ne; if (live(g) && g.aggro === 0 && g.seekRange === 0) { g.aggro = a ?? 8; g.seekRange = r ?? 9; } } });
    } catch (e) { /* 柴田の備を黙らせる */ }
  },
  // 中川の討死を見てから賤ヶ岳へ退くまで（約十秒）の記録から続けた時：lookedBack の印だけ戻り、下の約束が無いので段2のまま進まなかった
  afterResume(rt) {
    const F = rt.flags;
    if (TSU2 && F.phase === 2 && F.lookedBack) this.lookBack(rt, Math.max(0, rt.t - F.lookedBack));
  },
  // done：続けた時だけ渡す（振り返ってからの秒）。済んだ分の旗と討死は声も音も無く起こし、残りを残りの秒で掛け直す
  lookBack(rt, done) {
    const F = rt.flags;
    if (done === undefined) {
      if (F.lookedBack) return;
      F.lookedBack = rt.t;
    }
    // 敗北や再開後に、前の戦の討死・旗の交替・次の任務を動かさない。
    const later = (sec, fn) => phaseAfter(rt, sec, () => { if (!rt.over && !F.ending && F.phase === 2) fn(); });
    const after = done === undefined ? later : (sec, fn) => {
      if (sec > done) return later(sec - done, fn);
      const say = rt.say, play = rt.army.play, bark = rt.hud?.bark;
      rt.say = () => {}; rt.army.play = () => {}; if (rt.hud) rt.hud.bark = () => {};
      try { fn(); } finally { rt.say = say; rt.army.play = play; if (rt.hud) rt.hud.bark = bark; }
    };
    // 旗の交替は操作中に起こす。振り返る向きは主人公に任せる。
    after(1.8, () => {
      // 中川の旗が倒れる（長い死のムービーは出さない）
      const f = F.nakaFlag;
      let k = 0;
      const tip = () => { if (!f) return; k = Math.min(1, k + 0.12); f.rotation.z = 1.45 * k * k; if (k < 1) later(0.08, tip); };
      tip();
      for (const u2 of F.naka?.units || []) if (u2.alive && !u2.gone) { u2.invuln = false; rt.army.kill(u2); }
      rt.army.play('toki', { x: OI.x, z: OI.z }, 1.4);
    });
    after(3.2, () => rt.say('使番', '中川瀬兵衛様、討死！', 3));
    after(6.2, () => {
      // 守っていた所が敵の拠点に：大岩山の旗が羽柴から佐久間へ
      this.oiFlags(rt, 'sakuma');
      rt.world.addSmokeColumn?.(OI.x + 3, rt.world.heightAt(OI.x + 3, OI.z - 4) + 5, OI.z - 4, { size: 5, black: true });
      rt.world.addFire(OI.x + 6, OI.z - 6, { size: 2.6, h: 0.3, blackSmoke: true });
      rt.say('桑山重晴', '大岩山に佐久間の旗が上がった……', 2.8);
    });
    later(Math.max(0.05, 9.6 - (done || 0)), () => this.backline(rt));
  },
  // K499：賤ヶ岳の砦の柵の内の際に桑山の鉄砲と弓（P7 の wallShooters）。下がって守る段から夜明けの前まで
  //   11/21 10時 クラウド持ち主：柵から1.4m 内に据えると、柵ごしに撃てる「筒先が柵の外へ出る」1.1m を超え、狙いを持った鉄砲が段2.3 の間一発も撃たなかった（_szg_fortshot.mjs）→ 0.7m 内に据える
  fortShooters(rt) {
    const F = rt.flags, W = rt.world;
    if (F.fortShooters) return;
    // 12/05 クラウド持ち主：追手は東の口（MOUTH）へ寄せるのに、撃ち手は柵の全周に散り、西の半分の者は的を持たず立つだけだった→口の側（柵の東の半分）だけに据える
    { const east = (F.fortWall || []).filter((w) => w && w.seg && (w.seg[0] + w.seg[2]) / 2 > FORT.x - 2);
      const inner = (east.length >= 3 ? east : (F.fortWall || []).filter((w) => w && w.seg)).map(({ seg: [ax, az, bx, bz] }) => {
        const k = (x, z) => { const d = Math.hypot(x - FORT.x, z - FORT.z) || 1, f = (d - 0.7) / d; return [FORT.x + (x - FORT.x) * f, FORT.z + (z - FORT.z) * f]; };
        return [...k(ax, az), ...k(bx, bz)]; });
      if (inner.length) F.fortShooters = wallShooters(rt, {
        team: 0, name: '桑山重晴の鉄砲衆', n: SZ_TOUCH ? 12 : 16, bow: 0.3, segs: inner,
        top: (x, z) => W.heightAt(x, z), face: (x, z) => Math.atan2(x - FORT.x, z - FORT.z),
        skip: (x, z) => Math.hypot(x - FORT.x - FORT.r, z - FORT.z) < 6,
        until: () => (F.phase || 0) >= 3 || F.ending || rt.over }); }
  },
  // ⑧ 次の守りの線（賤ヶ岳の砦の東の口）まで下がる。岩崎山の高山隊も退き、桑山は残る
  backline(rt) {
    const F = rt.flags;
    if (F.phase >= 2.3) return;
    if (!F.lookedBack) { F.lookedBack = rt.t; this.oiFlags(rt, 'sakuma'); for (const u2 of F.naka?.units || []) if (u2.alive && !u2.gone) { u2.invuln = false; rt.army.kill(u2); } if (F.nakaFlag) F.nakaFlag.rotation.z = 1.45; }
    this.enter(rt, 2.3);
    // 12/24 20:50 UTC クラウド 賤ヶ岳の持ち主（重さ・_f19 toyotomi 600：段8 の入り 271.4秒の一コマ 47ms＝backline 16ms・十三人を一コマで作る）：
    //   柵の内の撃ち手（十二人）は 0.5秒後のコマで据える（数・並び・撃つ間は同じ）。?szfsd=0 で前
    if (SZFSD && rt.after) rt.after(0.5, () => { if (!rt.over && !F.ending && F.phase < 3) try { this.fortShooters(rt); } catch (e) { /* 撃ち手 */ } });
    else try { this.fortShooters(rt); } catch (e) { /* 撃ち手が無くても戦は進む */ }
    rt.world.setTime('dusk');
    this.withdrawTakayama(rt);
    F.waves = 0;
    F.mouthFight = null; F.mouthRetreat = null;
    try { F.sfar?.oiwa?.rout?.('A', { from: 0, hideAfter: 30, minFight: 1 }); } catch (e) { /* 遠景 */ }
    // 大岩山に入った寄せ手は砦に居座る（後で奪い返す相手）
    for (const g of [F.wA, F.wB, F.wC, F.saku]) if (live(g)) { g.order = 'hold'; g.focus = null; g.onArrive = null; g.anchor = g === F.saku ? { x: OI.x - 6, z: OI.z + 4 } : { x: OI.x + (g === F.wC ? 5 : -3), z: OI.z + (g === F.wA ? 4 : -2) }; g.aggro = 8; g.seekRange = 9; g.kind4 = 'oiwa'; }
    if (live(F.mori)) { F.mori.order = 'move'; F.mori.dest = { x: OI.x - 4, z: OI.z + 2 }; F.mori.onArrive = (q) => { q.order = 'hold'; }; }
    // 12/05 19:55 クラウド 賤ヶ岳の持ち主（act bot 1836：段8 の始め、大岩山の南 (63,151) で佐久間の本隊二十五〜三十人が十m の内で本人を囲み、段8 74秒・段9 69秒）：
    //   砦に入る寄せ手のうち本人の二十m 内に居た組は、十四秒は斬り掛からず砦の内（陥とした所）へ戻る。本人の背に寄るのは追手（raid）だけ（数と強さはそのまま）
    try {
      const pp = rt.player.u.pos, calm = [];
      for (const g of [F.wA, F.wB, F.wC, F.saku, F.mori]) if (live(g) && g.units.some((u) => u.alive && !u.downed && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 20)) {
        calm.push([g, g.aggro, g.seekRange]); g.aggro = 0; g.seekRange = 0; g.focus = null;
        for (const u of g.units) if (u.target === rt.player.u) u.target = null;
      }
      // 段が早く進んでも、砦に戻した兵の攻める範囲を戻す。
      // 別の下知で範囲が変わった隊は、その下知を優先する。
      if (calm.length) rt.after(14, () => {
        if (rt.over || F.ending) return;
        for (const [g, a, s] of calm) if (live(g) && g.aggro === 0 && g.seekRange === 0 && g.kind4 !== 'flee' && g.kind4 !== 'gone') { g.aggro = a; g.seekRange = s; }
      });
    } catch (e) { /* 砦へ戻す */ }
    // 12/12 08:30 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0817 の POSLOG：段8 の退く道 (37,229)・(60,314) で、段7 の前に立った共通の『新手』（attack）十〜二十六人が
    //   本人の二十五m 内に付いて来て囲み、速0・討ち0 のまま百〜二百秒止まった）：段8 に入る時、残る敵の『新手』は大岩山へ散らせ（逃げる）、本人から三十五m 離れたら消す。
    //   段8 の間は待つ備も新しく作らない（reserveFold）。本人の背に寄るのは筋書きの佐久間の追手だけ（数と強さはそのまま・?k1212s8=0 で前）
    if (K1212S8) try {
      const S = rt.flags._dr, fled = [];
      for (const g of rt.army.groups || []) if (g && g.team === 1 && g.name === '新手' && !g.routed) {
        g.stay = false; g.focus = null; fled.push(g);
        for (const u of g.units) if (u.alive && !u.gone) { u.fleeing = true; if (u.target === rt.player.u) u.target = null; }
      }
      if (S && fled.length) S.F = (S.F || []).concat(fled.filter((g) => !(S.F || []).includes(g)));
      // 同（0827 の POSLOG：段8 の始めの大岩山の南の坂 (110,209) で、布陣の表の『柴田の備 5』が本人に打ち掛かり、二戦が段8 で倒れ、一戦は百八十秒そこを離れられなかった）：
      //   本人の四十五m 内の柴田の備は、その場で三十秒は斬り掛からず持ち場を守る（追う刃は筋書きの追手だけ。数と強さはそのまま）
      const me = rt.player.u, pp = me.pos, hush = [];
      for (const g of rt.army.groups || []) if (g && g.team === 1 && /^柴田の備/.test(g.name || '') && !g.routed && g.units.some((u) => u.alive && !u.downed && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 45)) {
        hush.push(g._szF7 ? [g, ...g._szF7] : [g, g.aggro, g.seekRange, g.noEngage]); g._szF7 = null; const c = g.center();
        // 同 10:40（描かずの通し：黙らせても『近い敵とは必ず打ち合う』で、横に立つ柴田の備が本人を六秒で四割斬った）：三十秒は近い敵へも出ない
        if (K1212S8B) g.noEngage = true;
        g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.focus = null; g.onArrive = null; g.aggro = 0; g.seekRange = 0;
        for (const u of g.units) if (u.target === me) u.target = null;
        if (SZ1226H9) szSoft(g);
      }
      // 12/26 09:50 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0928 の二戦目：段8 の入りの十二秒後に四十五m の内へ来た『柴田の備 5 二』が大岩山の南 (93,233) で本人と斬り合い、
      //   段9 の黙らせの後も『突き返し』（打たれた兵は打った者へ向く）で斬り返し、横からの侍の一太刀四十八で 321秒に倒れた＝受けた傷の九十一がこの組）：
      //   段8 の間も二秒ごとに四十五m 内へ入った柴田の備を同じく黙らせ、黙らせた組の本人への刃は四割（段8・段9 の黙らせの間だけ。数・味方への刃は同じ・?sz1226h9=0 で前）
      if (SZ1226H9) { const t8 = rt.t; let n8 = 0; const again8 = () => { if (rt.over || F.ending || F.phase !== 2.3 || rt.t - t8 > 30 || ++n8 > 15) return;   // 回数でも止める（時計が進まない時に回り続けない）
        try { const p8 = me.pos;
        for (const g of rt.army.groups || []) if (g && g.team === 1 && /^柴田の備/.test(g.name || '') && !g.routed && !hush.some((h) => h[0] === g) && g.units.some((u) => u.alive && !u.downed && Math.hypot(u.pos.x - p8.x, u.pos.z - p8.z) < 45)) {
          hush.push(g._szF7 ? [g, ...g._szF7] : [g, g.aggro, g.seekRange, g.noEngage]); g._szF7 = null; const c = g.center();
          if (K1212S8B) g.noEngage = true;
          g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.focus = null; g.onArrive = null; g.aggro = 0; g.seekRange = 0; szSoft(g);
        }
        for (const [g] of hush) for (const u of g.units) if (u.target === me) u.target = null; } catch (e) { /* 黙らせの足し */ } rt.after(2, again8); }; rt.after(2, again8); }
      if (hush.length || SZ1226H9) rt.after(30, () => { if (rt.over || F.ending) return; for (const [g, a, r, ne] of hush) { szSoftEnd(g); if (K1212S8B) g.noEngage = ne; if (live(g) && g.aggro === 0 && g.seekRange === 0) { g.aggro = a ?? 8; g.seekRange = r ?? 9; } } });
    } catch (e) { /* 新手を散らす */ }
    rt.say('桑山重晴', K1212S8 ? '賤ヶ岳の東の物見まで下がれ。退く者を拾え！' : '賤ヶ岳の東の口まで下がれ。退く者を拾え！', 3);
    // 11/19 cloud-06（中学生 bot：段8 で印52m・敵なしのまま三十秒迷った。台詞は鳴らない）：桑山の足軽四人が本人の少し前から東の口へ駆け、退く道を絵で見せる
    try {
      const pp = rt.player.u.pos, ax = LINE8.x - pp.x, az = LINE8.z - pp.z, al = Math.hypot(ax, az) || 1;
      F.backRun = allyGroup(rt, { name: '退く桑山の足軽', fullStrength: true, anchor: { x: pp.x + ax / al * 7, z: pp.z + az / al * 7 }, facing: Math.atan2(ax, az), width: 2, aggro: 0, seekRange: 0, order: 'move', dest: { x: LINE8.x - 4, z: LINE8.z + 3 }, speed: 3.8, noAI: true, noRout: true },
        [{ type: 'ashigaru', n: 4, o: { flag: null } }]);
      F.backRun.arriveNoncombat = true;
      F.backRun.path = [[OIWA_WAY[2][0], OIWA_WAY[2][1]], [OIWA_WAY[1][0], OIWA_WAY[1][1]], [LOOK.x, LOOK.z], [LINE8.x - 4, LINE8.z + 3]].filter((w) => Math.hypot(w[0] - LINE8.x, w[1] - LINE8.z) < al - 4);
      if (F.backRun.path.length) { F.backRun.order = 'path'; F.backRun.pathIdx = 0; }
      F.backRun.onArrive = (q) => { q.anchor = { x: LINE8.x - 4, z: LINE8.z + 3 }; q.order = 'hold'; q.dest = null; q.path = null; q.onArrive = null; };
      for (const u of F.backRun.units) u.noTarget = true;
    } catch (e) { /* 退く足軽 */ }
    phaseAfter(rt, 8, () => { if (F.phase === 2.3) { rt.say('使番', '岩崎山の高山様、砦を捨てて退かれまする！', 3); this.oiFlags(rt, 'sakuma'); } });
    phaseAfter(rt, 14, () => { if (F.phase === 2.3) rt.say('桑山重晴', '賤ヶ岳は退かぬ。ここで支えるぞ', 2.8); });
    // 追手が坂を上がって来る（二度）
    const w = (x, z, n) => {
      F.waves++;
      const g = this.wave(rt, '佐久間の追手', { x, z }, { x: LINE8.x + 5, z: LINE8.z - 3 }, foeList(n, { flag: SAKUMA.flag }), { seek: 22, speed: 3.4, dmg: 0.48 });
      g.keepMoveOrder = true;
      if (SZ1223P && !szSeen(rt, x, z)) g.popOk = true;   // 12/23 14 UTC：見えない坂の下ならその場に組む（端の陣から三百m 歩かせない）
      // 急な北斜面を直登せず、物見の肩から東の口へ登る。
      const arrive = g.onArrive, mouth = g.dest;
      g.dest = { ...LOOK };
      g.onArrive = (q) => { q.order = 'move'; q.dest = mouth; q.onArrive = arrive; };
      rt.army.play('horagai', { x, z }, 0.9);
      rt.army.play('toki', { x, z }, 0.9);
    };
    // 丹羽は東の口の内側で砦を支え、反攻の先頭には出ない。
    // 12/12 23:50 クラウド 賤ヶ岳の持ち主（ADDLOG=1 _f19 300秒：段8 の入り 301.4秒の一コマ 64ms＝backline の spawn 29ms。丹羽の隊十六人と退く足軽を一コマで作る）：
    //   丹羽長秀だけその場、残り十五人は一コマ二人ずつ（数と並びは同じ・?szniq=0 で前）
    F.niwaG = allyGroup(rt, { name: '丹羽長秀の隊', fullStrength: true, ...(/[?&]szniq=0(&|$)/.test(globalThis.location?.search || '') ? {} : { queue: 'rest' }), anchor: K1212S8 ? { x: LINE8.x - 7, z: LINE8.z + 6 } : { x: FORT.x + 5, z: FORT.z + 5 }, facing: Math.PI / 2, width: 4, aggro: 2, seekRange: 4, order: 'hold', noRout: true, noAI: true },
      [{ type: 'busho', n: 1, o: { name: '丹羽長秀', invuln: true, flag: NIWA } }, { type: 'samurai', n: 3, o: { flag: NIWA } }, { type: 'ashigaru', n: 8, o: { flag: NIWA } }, { type: 'gun', n: 4, o: { flag: NIWA } }]);
    rt.say('桑山重晴', K1212S8 ? '琵琶湖を渡った丹羽殿の加勢じゃ。物見を支えよ！' : '琵琶湖を渡った丹羽殿の加勢じゃ。東の口を支えよ！', 3);
    // 11/18 08:55 クラウド持ち主：act bot 段8 が84秒・本人の討ち取り0（一の追手が10秒・二の追手が34秒に出て、口へ着くのが遅い）。
    //   追手を5秒・22秒に早め、口での揉み合いを段の初めに寄せる（数と強さは変えない）
    // 12/05 クラウド持ち主（描かずの数え _szg_mouth.mjs：段8 は大岩山の南の坂 (63,145) から東の口 (-28,286) まで本人が七十秒歩くだけで、
    //   追手は口の前で待ち、本人の討ち取り0・段8 が68〜95秒）：本人が口から五十歩より遠ければ、一の追手（足軽5・侍1・刃0.42）は退く道の三十歩先の山側から
    //   本人へ斬り掛かる（殿の揉み合いを道の途中に。九人・鉄砲入り・0.48 では act bot が363秒で討たれた）。bot も追手が二十歩の内なら逃げずに斬り合う
    phaseAfter(rt, 5, () => {
      if (F.phase !== 2.3) return;
      const me = rt.player.u, pp = me.pos, mx = LINE8.x - pp.x, mz = LINE8.z - pp.z, ml = Math.hypot(mx, mz);
      if (ml <= 50 || !me.alive) { w(18, 236, 9); return; }
      const ux = mx / ml, uz = mz / ml, ax = pp.x + ux * 30, az = pp.z + uz * 30;
      let px = -uz, pz = ux; if (px * (OI.x - pp.x) + pz * (OI.z - pp.z) < 0) { px = -px; pz = -pz; }
      F.waves++;
      // 12/23 14 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 1410 の POSLOG：段8 の追手の一・二組とも、共通の『新手は端の群れから歩く』（spawn_hide）で
      //   西の端 (-232,240)・(-207,241) に生まれ、本人の三百m 後ろを歩くうちに段8 の上限の退きになって、段8 の七十五秒は本人の討0＝退く道を歩くだけ）：
      //   一の追手は退く道の三十歩先の辺りで、本人と同じ高さ・柵を挟まない見えない所（逆寄せと同じ k780WavePlace）に組み、端の陣から歩かせない。
      //   二の追手も生まれる坂の下が画面の外ならその場に組む（数と強さは同じ・?sz1223p=0 で前）
      let from = { x: ax + px * 16, z: az + pz * 16 }, pop = false;
      //   道の先がどれも画面に映る時は、本人の二十六〜四十m の見えない所（たいていカメラの後ろ＝大岩山の側）から追い付かせる。
      //   追手は本人でない刃に三倍固く（逆寄せ・段10 の守りと同じ defMultNpc。本人への強さと数は同じ）
      if (SZ1223P) try {
        if (!szSeen(rt, from.x, from.z)) pop = true;
        else for (const c of [{ x: ax, z: az }, { x: pp.x, z: pp.z }]) { const q = t02_shizugatake.k780WavePlace(rt, c); if (q && !szSeen(rt, q.x, q.z)) { from = q; pop = true; break; } }
      } catch (e) { /* 前の出所 */ }
      const g = this.wave(rt, '佐久間の追手', from, { x: ax, z: az }, [{ type: 'ashigaru', n: 5, o: { flagScale: 1, flag: SAKUMA.flag } }, { type: 'samurai', n: 1, o: { flag: SAKUMA.flag } }], { seek: 22, speed: 3.6, dmg: 0.42 });
      if (pop) { g.popOk = true; F._szPopChase = true; }
      if (SZ1223P) g.defMultNpc = Math.max(g.defMultNpc || 0, 3);
      F.chaseG = g; g.order = 'attack'; g.focus = me; g.dest = null; g.onArrive = null; g.aggro = 16; g.seekRange = 34;
      rt.army.play('horagai', { x: ax, z: az }, 0.9);
      rt.army.play('toki', { x: ax, z: az }, 0.9);
    });
    phaseAfter(rt, 22, () => { if (F.phase === 2.3) w(4, 250, 9); });
    // 12/19 18:40 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1821・1825 の POSLOG：段10・段11 の三戦とも本人の討0。段10 の『大岩山の佐久間勢』は段10 の入りに作られ、
    //   共通の『新手は陣から歩く』で砦の西百二十m (-10,149) から歩き、本人が小門に着いた時に砦は空（二十五m 内の敵0）。佐久間盛政の本隊は段4〜7 で討ち尽くされ、
    //   段11『北で佐久間の備を押し返す』の線にも敵が居なかった）：段8（本人が砦から離れて退く間）の十秒後に、砦の守り十二人と、本隊が尽きていれば北の線で立て直す備十四人を
    //   陣から歩かせて先に置く。段10・11 はその兵と斬り合う（数は前の段10 の守り六〜十六人と同じほど・刃は同じ）。?sz1219g=0 で前
    if (SZ1219G) phaseAfter(rt, 10, () => { try { this.oiwaHold(rt); } catch (e) { /* 先に置けなくても段10 で作る */ } });
  },
  // 12/19 19:00 UTC 同（act bot 1853 の POSLOG：段8〜9 に砦に残った『物見の組』『中川の手負い』『羽柴の後備え』『物見櫓の守り』が守り十人を 9→0 に討った）：
  //   陥ちた砦に残る味方（本人と本人の組・槍と騎馬の連れは外す）は、本人の退く先へ下がらせ、狙われず打たない（櫓の上の者は狙われず打たない）
  oiwaClear(rt) {
    const F = rt.flags, me = rt.player?.u, skip = new Set([...(rt.squadGroups || []), F.yari, F.uma]);
    for (const g of rt.army.groups || []) {
      if (!g || g.team !== 0 || g.isPlayerSquad || skip.has(g) || !live(g) || g.units.includes(me)) continue;
      // 12/19 21:30 UTC 同（act bot 1853・1857：守り十人を減らした残りは布陣の表の『羽柴の後備え』＝持ち場（_fjR）が大岩山の傍で、下がらせても持ち場へ戻って来た）：
      //   陥ちた後は持ち場ごと賤ヶ岳の側（段8 の退く先の後ろ）へ移す。?sz1219h=0 で前
      //   12/19 21:45 同（描かずの写し：持ち場が百m 先の『羽柴の後備え 2 二』二十一〜二十四人が砦の内を通り、着いた守り十二人を 11→6 に減らした）：砦の三十五m 内に兵の居る組も同じに
      if (SZ1219H && g._fjR && Number.isFinite(g._fjR.x) && !g._szFjMv && (Math.hypot(g._fjR.x - OI.x, g._fjR.z - OI.z) < 75 || g.units.some((u) => u.alive && dist(u.pos, OI) < 35))) {
        g._szFjMv = true;
        const k = (F.szFjN = (F.szFjN || 0) + 1);
        g._fjR = { ...g._fjR, x: LINE8.x + ((k % 3) - 1) * 14, z: LINE8.z + 16 + (Math.floor(k / 3) % 4) * 12, _gu: null };   // 列は四つまで（act bot 2142：組が多いと南の端の外 (146,638) まで並んだ）
        if (!g.units.some((u) => u.alive && dist(u.pos, OI) < OI.r + 14)) { g.order = 'move'; g.path = null; g.onArrive = null; g.dest = { x: g._fjR.x, z: g._fjR.z }; }
      }
      const near = g.units.filter((u) => u.alive && !u.isStruct && dist(u.pos, OI) < OI.r + 14);
      if (!near.length) continue;
      g.aggro = 0; g.seekRange = 0; g.focus = null;
      for (const u of near) { u.noTarget = true; u.target = null; }
      if (near.some((u) => u.perch || u.tower)) continue;
      g.order = 'retreat'; g.path = null; g.onArrive = null; g.dest = { x: LINE8.x, z: LINE8.z };
    }
  },
  oiwaHold(rt) {
    const F = rt.flags;
    this.oiwaClear(rt);
    if (!live(F.gar)) {
      F.gar = enemyGroup(rt, { ...SAKUMA, name: '大岩山の佐久間勢', anchor: { x: OI.x, z: OI.z + 2 }, facing: 0, fleeDir: { x: -0.3, z: -1 }, width: 5, morale: 85, dmgMult: 0.38, noRout: true, noAI: true, order: 'hold', aggro: 10, seekRange: 12, queue: 'rest' },
        [{ type: 'samurai', n: 2, o: { flag: SAKUMA.flag } }, ...foeList(10, { flag: SAKUMA.flag })]);
      F.gar.kind4 = 'oiwa'; F.gar.sz1219g = true; F.groups.push(F.gar);
      // 12/20 04 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0357 の POSLOG：段8 の始めに組む『大岩山の佐久間勢』十二人が、共通の『新手は端の群れから歩く』（spawn_hide）で
      //   西の端 (-147,205) に生まれ、賤ヶ岳の砦の前を通って三百m 東の大岩山へ歩く途中で羽柴の後備えに討たれ 12→4（段10 の守りが減り本人の討0 の元）：
      //   佐久間勢が奪って居座る砦の守りなので、本人が大岩山から三十五m より離れていれば砦の内（持ち場）にそのまま置く（数と強さは同じ・?sz1220g=0 で前）
      if (SZ1220G && dist(rt.player.u.pos, OI) > 35) F.gar.popOk = true;
      if (SZ1220G) F.gar.defMultNpc = 3;
    }
    if (nLive(F.saku) < 6) {
      F.saku = enemyGroup(rt, { ...SAKUMA, name: '佐久間盛政の本隊', anchor: { x: SAKU_LINE.x, z: SAKU_LINE.z - 6 }, facing: Math.PI, fleeDir: { x: -0.3, z: -1 }, width: 6, morale: 85,
        order: 'hold', aggro: 12, seekRange: 16, noAI: true, noRout: true, dmgMult: 0.36, queue: 'rest' },
        [{ type: 'samurai', n: 2, o: { flag: SAKUMA.flag } }, ...foeList(12, { flag: SAKUMA.flag })]);
      F.saku.kind4 = 'saku'; F.saku.sz1219g = true; F.groups.push(F.saku);
    }
  },
  // ⑨ 秀吉の大返し：遠くに大量の旗と土煙。逃げていた羽柴の兵が振り返る
  returnHide(rt) {
    const F = rt.flags, W = rt.world;
    this.enter(rt, 2.6);
    W.setTime('night');
    rt.award((t) => t.side.push('大岩山から兵を連れて退き、賤ヶ岳を支えた'), '賤ヶ岳を支えた');
    returnTurn(rt, this.ctx(rt));
    // 12/24 19:50 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 1931 の二戦目：段8 が六十九秒、入りの三十秒の黙らせが解けた後、大岩山の南 (80〜93,229〜251) で
    //   『柴田の備 5 一』に寄られ、段9（秀吉を迎える・385秒）に入っても斬られ続けて命39→0、403秒で倒れた＝受けた傷の百三十五がこの組）：
    //   段7・段10 の入りと同じく、段9 の入りと間（三十秒・二秒ごと）に本人の四十五m 内の柴田の備は持ち場を守り近い敵へも出ず、二十m 内なら道で二十二m 先へ下がる。
    //   四十秒で元の寄りへ戻す。段9 は秀吉の旗本と落ち合うだけの段（数と強さは同じ・?sz1224d9=0 で前）
    if (SZ1224D9) try {
      const me = rt.player.u, hush = [], t9 = rt.t;
      const hushNear9 = () => { const pp = me.pos;
        for (const g of rt.army.groups || []) if (g && g.team === 1 && /^柴田の備/.test(g.name || '') && !g.routed && !g._szF7 && !hush.some((h) => h[0] === g) && g.units.some((u) => u.alive && !u.downed && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 45)) {
          hush.push([g, g.aggro, g.seekRange, g.noEngage]); const c = g.center();
          g.noEngage = true; g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.focus = null; g.onArrive = null; g.aggro = 0; g.seekRange = 0;
          for (const u of g.units) if (u.target === me) u.target = null;
          if (SZ1226H9) szSoft(g);
          const dx = c.x - pp.x, dz = c.z - pp.z, dl = Math.hypot(dx, dz) || 1;
          if (dl < 20) { const to = { x: pp.x + dx / dl * 22, z: pp.z + dz / dl * 22 }; if (rt.world?.walkable?.(to.x, to.z) !== false) { g.order = 'path'; g.path = [[c.x, c.z], [to.x, to.z]]; g.pathIdx = 1; g.anchor = { ...to }; g.onArrive = (q) => { q.order = 'hold'; q.path = null; q.onArrive = null; }; } }
        } };
      hushNear9();
      const again9 = () => { if (rt.over || F.ending || F.phase !== 2.6 || rt.t - t9 > 30) return; try { hushNear9(); if (SZ1226H9) for (const [g] of hush) for (const u of g.units) if (u.target === me) u.target = null; } catch (e) { /* 黙らせの足し */ } rt.after(2, again9); };
      rt.after(2, again9);
      rt.after(40, () => { if (rt.over || F.ending) return; for (const [g, a, r, ne] of hush) { szSoftEnd(g); if (g.noEngage === true) g.noEngage = ne; if (g.units.some((u) => u.alive) && g.aggro === 0 && g.seekRange === 0) { g.aggro = a ?? 8; g.seekRange = r ?? 9; } } });
    } catch (e) { /* 柴田の備を黙らせる */ }
    for (const [x, z] of [[214 * WD, 214 * WD], [200 * WD, 160 * WD], [184 * WD, 100 * WD]]) W.addSmokeColumn?.(x, W.heightAt(x, z) + 3, z, { size: 7 });
    // 12/23 17:20 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1702 の二戦：段8 の追手を大岩山の南 (105,240) で討った本人が、段9 で北の東の肩 (32,426) まで二百m 歩き、
    //   段10 でまた二百七十m 南の大岩山へ戻る＝段9 が53〜138秒・その後半は歩くだけ）：本人が落ち合う所から八十m より遠ければ、秀吉の旗本は本人の二十五m 先
    //   （落ち合う所の向き）まで下りて来て、そこで落ち合う（台詞・待ち・敵の数と強さは同じ。陣は読み込みで組んだ肩の物だけ＝道の上では組まない・?sz1223j=0 で前）
    F.joinAt = null;
    { const pp = rt.player?.u?.pos, d = pp ? dist(pp, JOIN) : 0;
      if (SZ1223J && pp && d > 80 && lakeAt(pp.x, pp.z) < 0.05) { const k = 25 / d, jx = pp.x + (JOIN.x - pp.x) * k, jz = pp.z + (JOIN.z - pp.z) * k; if (lakeAt(jx, jz) < 0.05) F.joinAt = { x: jx, z: jz }; } }
    const JN = joinAt(F);
    F.hide = allyGroup(rt, { name: '羽柴秀吉の旗本', fullStrength: true, anchor: { x: UPHILL[0][0], z: UPHILL[0][1] }, facing: -1.6, width: 5, aggro: 4, seekRange: 6, order: 'move', dest: F.joinAt ? { x: JN.x + 4, z: JN.z + 3 } : { x: JOIN.x + 10, z: JOIN.z + 6 }, speed: 4.4, noRout: true, noAI: true, keepMoveOrder: true },
      [{ type: 'busho', n: 1, o: { name: '羽柴秀吉', invuln: true, horse: true } }, { type: 'samurai', n: 8, o: { keep: true } }, { type: 'gun', n: 2, o: { keep: true } }]);
    F.hide.honjin = true;
    F.hide.arriveNoncombat = true; // 攻撃対象から外した旗本も、実際の到着人数に数える。
    for (const u of F.hide.units) { u.invuln = true; u.noTarget = true; }
    F.hideU = F.hide.units.find((u) => u.type === 'busho');
    F.hide.onArrive = (q) => {
      q.anchor = { ...q.dest }; q.order = 'hold'; q.fixed = true; q.aggro = 0; q.seekRange = 0; q.onArrive = null;
      // 大返しの騎馬を降り、本陣で旗本に守られる。反攻の先頭へは出さない。
      const u = F.hideU;
      if (u) {
        rt.army.setMounted(u, false);
        u._crouch = true; u._nest = true;
        const pc = F.hidePreCamp; F.hidePreCamp = null;
        if (pc && Math.hypot(u.pos.x - pc.x, u.pos.z - pc.z) < 4) {
          // 12/19 13 UTC：読み込みの間に組んだ本陣を置く（KIT.honjin と同じ記録・太鼓の打ち手・口の篝）
          rt.scene.add(pc.c); noteDrum(rt, pc.x, pc.z, HIDE_CAMP);
          if (W.addFire && pc.fires?.length) {
            const real = new Map(pc.fires.map(([fx, fz, fo, tok]) => [tok, W.addFire(fx, fz, fo)]));
            pc.c.traverse((o) => { if (o.userData && real.has(o.userData.fire)) o.userData.fire = real.get(o.userData.fire); });
          }
          (F.__hj || (F.__hj = [])).push({ x: pc.x, z: pc.z, mon: HASHIBA });
          const bx = pc.x + 3.8, bz = pc.z + 6.8;
          if (W.fires && (W.nightBeaconCount || 0) < 16 && !W.fires.some((f) => Math.hypot(f.x - bx, f.z - bz) < 5)) {
            W.scene.add(kagaribi(W, bx, bz)); W.addFire(bx, bz, { h: 1.35, size: 0.7, nightOnly: true }); W.nightBeaconCount = (W.nightBeaconCount || 0) + 1;
          }
        } else if (!F.joinAt) KIT.honjin(rt, u.pos.x, u.pos.z, HIDE_CAMP);
      }
      F.hideArrived = true;
    };
    F.yari = allyGroup(rt, { name: '秀吉の小姓衆', fullStrength: true, queue: true, anchor: { x: UPHILL[1][0], z: UPHILL[1][1] + 4 }, facing: -1.6, width: 4, aggro: 6, speed: 4.6, order: 'move', dest: { x: JN.x - 2, z: JN.z - 8 }, noRout: true },
      [...KOSHO.map((name) => ({ type: 'samurai', n: 1, o: { name, invuln: true, horse: true, flag: HASHIBA } })), { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }]);
    // 11/27 K582 cloud-06：小姓衆と先手は一コマ二人ずつ出す（三つの隊を一コマで作ると iPhone で 250ms 止まった）。松明は先手がそろってから
    F.uma = allyGroup(rt, { name: '羽柴の先手', fullStrength: true, queue: (g) => { if (F.phase !== 2.6 || !F.returnTorches) return; const at = W.fires.length; F.returnTorches.list.push(...carryTorches(W, g.units.slice(0, 3), { size: 0.5 }).list); F.returnTorchFires.push(...W.fires.slice(at)); }, anchor: { x: UPHILL[0][0] + 6, z: UPHILL[0][1] + 6 }, facing: -1.6, width: 5, aggro: 6, speed: 4.4, order: 'move', dest: { x: JN.x + 14, z: JN.z - 12 }, noRout: true },
      [{ type: 'samurai', n: 5 }, { type: 'ashigaru', n: 18 }, { type: 'gun', n: 5 }, { type: 'bow', n: 2 }]);
    for (const g of [F.yari, F.uma]) { g.noAI = true; g.keepMoveOrder = true; g.onArrive = (q) => { q.order = 'hold'; }; }
    // 12/29 K1756-100：七本槍の名が一所に固まって出て「誰がどこで槍を合わせたか分からない」。七人を前の一列に三m半ずつ離して歩かせる（名札が一人ずつ別の所に立つ）。?k1756b5=0 で前
    if (K1756B5) { F.yari.width = 7; F.yari.spacing = 3.5; F.yari.formation = 'line'; F.yari._fitAt = 0; }
    // 松明は旗本と先手の六人だけ。共通の追従処理を使い、夜明けに消す。
    const fireAt = W.fires.length;
    F.returnTorches = carryTorches(W, F.hide.units.slice(1, 4), { size: 0.5 });
    F.returnTorchFires = W.fires.slice(fireAt);
    phaseAfter(rt, 0.6, () => rt.say('使番', '秀吉様、お戻りです！　大垣より十三里、北国街道に旗が続いておりまする！', 3.4));
    phaseAfter(rt, 4.6, () => rt.say('桑山重晴', '皆、振り返れ。筑前様の旗じゃ！', 2.8));
    phaseAfter(rt, 8.4, () => rt.say('中川の足軽', '……殿の弔い合戦じゃ', 2.6));
    phaseAfter(rt, 12, () => rt.say('桑山重晴', '東の肩の道へ下り、筑前様を迎えよ', 2.8));
    // 11/17 K355（センゴク一統記の賤ヶ岳）：大返しの道の村々は松明を灯し、握り飯と水を並べて旗を通した。玄蕃は勝家の「引け」を聞かず大岩山に留まった
    phaseAfter(rt, 15.4, () => rt.say('秀吉の旗本', '道の村々が松明と握り飯を出してくれた。おかげで夜通し駆けられたわ', 3));
    phaseAfter(rt, 19, () => rt.say('使番', '柴田様は玄蕃殿に「引け」と幾度も使いを出されたとか。玄蕃殿はまだ大岩山に居座っておりまする', 3.6));
    // K494 名場面（太閤記）：秀吉は盛政が大岩山に留まったと聞いて「勝った」と言った（docs/events/t02_shizugatake.md）
    phaseAfter(rt, 23.4, () => rt.say('羽柴秀吉', '玄蕃め、まだ大岩山に居るか。……この戦、勝ったぞ！', 3));
    this.withdrawRaid(rt);
  },
  // 打ち切った追手は実際に坂を退く。古い経路や到着処理で東の口へ戻さない。
  withdrawRaid(rt) {
    for (const g of rt.flags.groups) if (g.kind4 === 'raid' && live(g)) {
      g.order = 'retreat'; g.focus = null; g.onArrive = null; g.path = null;
      g.dest = { x: 40 * WD, z: 170 * WD }; g.aggro = 0; g.seekRange = 0; g.kind4 = 'gone';
      for (const u of g.units) u.noTarget = true;
    }
  },
  // ⑩ 大岩山を取り返す：朝に内から守った柵を、今度は外から攻める。朝に破れた所が入口
  retake(rt) {
    const F = rt.flags, W = rt.world;
    this.enter(rt, 3);
    // 12/24 12:50 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1226 の二戦目：段10 の入りに東の肩 (56,228) で『柴田の備 5 一・二』八人と佐久間勢に寄られ、
    //   息11 の本人が命87→21・避けで北へ百m 逃げ、段10 が百六十八秒）：段7 の入りと同じく、本人の四十五m 内の柴田の備は四十秒その場で持ち場を守り近い敵へも出ない。
    //   大岩山へ押し込むのは佐久間の組（筋書きの寄せ手）のまま。数と強さは同じ。?sz1224d10=0 で前
    if (!/[?&]sz1224d10=0(&|$)/.test(globalThis.location?.search || '')) try {
      const me = rt.player.u, pp = me.pos, hush = [];
      for (const g of rt.army.groups || []) if (g && g.team === 1 && /^柴田の備/.test(g.name || '') && !g.routed && !g._szF7 && g.units.some((u) => u.alive && !u.downed && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 45)) {
        hush.push([g, g.aggro, g.seekRange, g.noEngage]); const c = g.center();
        g.noEngage = true; g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.focus = null; g.onArrive = null; g.aggro = 0; g.seekRange = 0;
        for (const u of g.units) if (u.target === me) u.target = null;
      }
      if (hush.length) rt.after(40, () => { if (rt.over || F.ending) return; for (const [g, a, r, ne] of hush) { if (g.noEngage === true) g.noEngage = ne; if (g.units.some((u) => u.alive) && g.aggro === 0 && g.seekRange === 0) { g.aggro = a ?? 8; g.seekRange = r ?? 9; } } });
    } catch (e) { /* 柴田の備を黙らせる */ }
    // 12/24 15:20 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1508 の二戦目：段10 が百八十秒（401→581）・本人が受けた武将の傷62＝討てない拝郷家嘉（mustLive）が四人で本人へ打って出て命69→28、
    //   避けで西へ四十五m 逃げ、拝郷一人が五十秒残った）：段10 は四月二十一日の朝。拝郷は大岩山の夜は生き延び、この日の賤ヶ岳の戦いで討死する（『賤ヶ岳合戦記』・12/05 の書き置きのとおり）。
    //   段10 からは討てる将に戻し、手傷で控えていたなら戦に戻す（数と強さは同じ・?sz1224hg=0 で前）
    if (!SZ1224HG_OFF) for (const u of F.wA?.units || []) if (u.alive && u.name === '拝郷家嘉') { u.mustLive = false; if (u.woundOut && !u.invuln) { u.woundOut = null; u.noTarget = false; } }
    if (SZ1225MW) for (const u of F.wA?.units || []) if (u.alive && u.name === '拝郷家嘉') { u.heroWaitS = 300; u.heroReach = 9999; u.takeNonPlayer = 0.35; }   // 12/25 15:40 拝郷も毛受と同じ口
    // 11/18 クラウド持ち主：迎えの段に置かれた敵の新手が、段10 の始めに東の肩の下 (36,207) で放たれ80〜160秒道を塞いだ（POSLOG）。
    //   佐久間勢は大岩山に居る。砦から60m より外の新手は砦の北へ退かせる
    for (const g of [...(F._dr?.E || []), ...rt.army.groups.filter((q) => q.isReserve && q.team === 1)]) {
      if (!g?.units || g.routed) continue;
      const c = g.center?.(); if (!c || dist(c, OI) <= 60) continue;
      if (F._dr?.E) { const i = F._dr.E.indexOf(g); if (i >= 0) F._dr.E.splice(i, 1); }
      g.stay = false; g.order = 'retreat'; g.focus = null; g.dest = { x: SAKU_LINE.x, z: SAKU_LINE.z - 20 }; g.aggro = 0; g.seekRange = 0;
      for (const u of g.units) { u.noTarget = true; u.fleeing = true; }
    }
    if (!F.oiFell) { F.oiFell = true; this.breakOiwa(rt, -0.7, 0.35, 2); this.breakOiwa(rt, -1.5, 0.3, 2); this.breakOiwa(rt, 0.35, 0.25, 2); this.breakOiwa(rt, -0.35, 0.3, 2); this.oiFlags(rt, 'sakuma'); }
    W.setTime('morning');
    if (F.returnTorches) {
      for (const f of F.returnTorchFires || []) if (W.fires.includes(f)) W.removeFire(f);
      F.returnTorches = null;
      F.returnTorchFires = null;
    }
    // 11/19 cloud-06（中学生 bot：段10 の始めに本人が大岩山から260m 離れた (-68,313) にいて、道の起伏で進めず63〜80秒迷った）：
    //   夜明けの幕で時が飛ぶ間に、大岩山から遠い時（九十歩より外）は、本人と連れの組を大岩山の小門の七十歩手前（東の肩からの道の上）へ移す
    {
      const PU = rt.player.u, far = Math.hypot(PU.pos.x - OI_GATE.x, PU.pos.z - OI_GATE.z);
      if (far > 90) {
        const sx = 43, sz = 200, ux = sx - OI_GATE.x, uz = sz - OI_GATE.z, ul = Math.hypot(ux, uz) || 1;
        const tx = OI_GATE.x + ux / ul * 70, tz = OI_GATE.z + uz / ul * 70;
        const place = (u, x, z) => { u.pos.set(x, W.heightAt(x, z), z); u.mesh?.position.copy(u.pos); u.moveTo = null; u.target = null; if (u.vel) u.vel.x = u.vel.z = 0; };
        // 11/28 持ち主（K667 kaito「ワープは全部禁止。させたいならボタンを押させる」・act bot 405秒に本人が一コマで91m 飛んだ）：
        //   勝手には移さず「大岩山の下の道へ進む」のボタンを出し、押した時だけ本人と連れの組を移す。押さずに歩けば行き先のピンの通り
        askThen(rt, tx, tz, '大岩山の下の道へ進む', () => {
        rt.cutT = rt.t;   // 置き直し（audit が「兵が飛んだ」に数えない）
        place(PU, tx, tz);
        PU.heading = Math.atan2(OI_GATE.x - tx, OI_GATE.z - tz); rt.player.yaw = PU.heading;
        let k = 0;
        for (const g of [...(rt.squadGroups || []), F.yari, F.uma]) {
          if (!g?.units) continue;
          let i = 0;
          for (const u of g.units) if (u.alive && !u.gone && u !== PU) { place(u, tx + ux / ul * (4 + k * 3 + Math.floor(i / 4) * 1.6) + (i % 4 - 1.5) * 1.6, tz + uz / ul * (4 + k * 3 + Math.floor(i / 4) * 1.6)); i++; }
          if (g.anchor) { g.anchor.x = tx + ux / ul * (4 + k * 3); g.anchor.z = tz + uz / ul * (4 + k * 3); }
          k += Math.ceil(i / 4) + 1;
        }
        });
      }
    }
    rt.banner('四月二十一日　夜明け', '大岩山を取り返せ');
    // 11/19 cloud-06（受け持ちの質・中学生 bot：段10 は東の肩から大岩山の柵まで約74秒、誰とも会わずに走るだけで「迷っていた80秒」）：
    //   道の半ばに佐久間の物見を一組だけ置く（4人・刃は軽く・士気は低く崩れやすい）。前の新手40〜49人で段が延びた事があるので数は増やさない
    {
      const P0 = rt.player.u.pos, mx = P0.x + (OI_GATE.x - P0.x) * 0.5, mz = P0.z + (OI_GATE.z - P0.z) * 0.5;
      if (Math.hypot(OI_GATE.x - P0.x, OI_GATE.z - P0.z) > 40) {
        F.retakeScout = enemyGroup(rt, { ...SAKUMA, name: '佐久間の物見', anchor: { x: mx, z: mz }, facing: Math.atan2(P0.x - mx, P0.z - mz), width: 3, morale: 35, dmgMult: 0.3, order: 'attack', aggro: 22, seekRange: 26 },
          [{ type: 'samurai', n: 1, o: { flag: SAKUMA.flag } }, ...foeList(3, { flag: SAKUMA.flag })]);
        F.groups.push(F.retakeScout);
        // 物見は道の半ば（本人から四十歩あまり）に居て、気づく間合い（二十六歩）に届かず寄って来なかった（中学生 bot 559秒・印は86m 先で30秒）。
        //   初めから本人の方へ歩かせ、着いたら斬りかかる
        const g = F.retakeScout;
        g.order = 'move'; g.speed = 3.4; g.dest = { x: P0.x + (mx - P0.x) * 0.35, z: P0.z + (mz - P0.z) * 0.35 };
        g.onArrive = (q) => { q.order = 'attack'; q.aggro = 30; q.seekRange = 34; };
      }
    }
    // 佐久間は急ごしらえで砦を使う：旗だけ替わり、柵は破れたまま。砦の内の守り
    const inFort = [F.wA, F.wB, F.wC].reduce((n, g) => n + nLive(g), 0);
    if (!(SZ1219G && F.gar?.sz1219g && nLive(F.gar) >= 4)) {
    // 12/25 01 UTC クラウド 賤ヶ岳の持ち主（重さ・12/24 21:05 の行の残り：段10 の入りに守り6〜16人を一コマで作り D.retake 17ms）：
    //   段8 の oiwaHold と同じく一コマ二人ずつ組む（数・並び・強さは同じ）。組み終えた時に打って出る下知が出ていれば、この組にも同じ下知。?szgr=0 で前
    F.gar = enemyGroup(rt, { ...SAKUMA, name: '大岩山の佐久間勢', anchor: { x: OI.x, z: OI.z + 2 }, facing: 0, fleeDir: { x: -0.3, z: -1 }, width: 5, morale: 85, dmgMult: 0.38, noRout: true, noAI: true, order: 'hold', aggro: 10, seekRange: 12,
      ...(SZGR ? { queue: 'rest', onFull: (g) => { if (F.retakeMeet && !F.oiRetreat && g.kind4 !== 'flee' && !rt.over) { g.order = 'attack'; g.focus = rt.player.u; g.aggro = Math.max(g.aggro || 0, 16); g.seekRange = Math.max(g.seekRange || 0, 34); } } } : {}) },
      foeList(Math.max(6, 16 - inFort), { flag: SAKUMA.flag }));
    F.gar.kind4 = 'oiwa'; F.groups.push(F.gar);
    if (SZ1220G && dist(rt.player.u.pos, OI) > 35) F.gar.popOk = true;
    }
    // 12/20 04 UTC 同：段8〜10 の間に砦の内の物見櫓の守り・羽柴の後備えが守りを討ち尽くした（act bot 0400 の二戦 12→2・12→0）。守りは本人でない者の刃に三倍固く（逆寄せと同じ・本人への強さと数は同じ）
    if (SZ1220G && F.gar) F.gar.defMultNpc = Math.max(F.gar.defMultNpc || 1, 3);
    for (const g of [F.saku, F.mori]) if (live(g) && !g.sz1219g) {
      // 北の柵は健在。占領軍も南の小門から東へ回り、北の備へ合わさる。
      // 旗本は小門の外に控えているので、砦の内へ引き返させない。
      const exit = dist(g.center(), OI) < OI.r + 3 ? [...oiWestFirst(g), ...OI_EXIT] : OI_EXIT.slice(1);
      const end = [SAKU_LINE.x + (g === F.mori ? -6 : 0), SAKU_LINE.z - (g === F.mori ? 8 : 0)];
      this.allyMarch(g, [...exit, end], false);
      g.colW = 1; // 小門の退き道は狭い。一列で抜ける（小姓衆の重なり止まり）
      g.keepMoveOrder = true; g.arriveNoncombat = true;
      g.speed = 3; g.aggro = 0; g.seekRange = 0;
      g.onArrive = (q) => {
        q.order = 'hold'; q.path = null; q.onArrive = null;
        q.formation = 'line'; q.roadColumn = false; q.followColumnRoad = false;
        q.aggro = F.phase >= 3.5 ? 12 : 8; q.seekRange = F.phase >= 3.5 ? 16 : 10;
      };
    }
    for (const [g, dx, dz] of [[F.yari, -3, 2], [F.uma, 6, 6]]) if (live(g)) {
      // 11/19 03:25 クラウド持ち主（⑥写真 440秒：大岩山へ駆け上がる本人の周りに味方が見えず、小姓衆・先手が二十〜五十歩後ろ）：本人の駆け足に近い 4.4 で並んで寄せる
      g.order = 'move'; g.speed = 4.4; g.dest = { x: OI_GATE.x + dx, z: OI_GATE.z + dz }; g.path = null;
      g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 24; q.aggro = 14; };
    }
    phaseAfter(rt, 2, () => rt.say('羽柴秀吉', '中川の弔い合戦じゃ。大岩山を取り返せ！', 3));
    phaseAfter(rt, 6, () => rt.say('中川の足軽', '南の柵は昨日破れたままじゃ。あそこから入れる！', 3));
    // 11/18 cloud-06（中学生の bot：大岩山まで136m 走る間に30秒、印だけで何も起きず迷った）：走る道の途中に砦の上の鉄砲と組頭の声を置く（筋は変えない）
    phaseAfter(rt, 16, () => { if (F.phase === 3) { rt.army.play?.('gun', { x: OI.x, z: OI.z - 4 }, 1.2); rt.say('組頭', '砦の上から撃って来おる！　竹束の陰を伝って走れ！', 2.8); } });
    phaseAfter(rt, 28, () => { if (F.phase === 3) rt.say('足軽', '佐久間の旗が砦に立っておる……許せぬ！', 2.6); });
    rt.army.play('toki', { ...OI_BACK }, 1.2);
    sfx('taiko', 0.9); sfx('horagai', 0.9);
    sevenSpears(rt, this.ctx(rt), 'oiwa');
  },
  inFortFoes(rt) {
    // 盛政の退く旗本や倒れた負傷兵を、奪還を阻む守備兵に数えない。
    return rt.army.units.reduce((n, u) => n + (u.team === 1 && u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.downed && !u.woundOut && !u.rearWound && !u.isStruct && !u.civ && dist(u.pos, OI) < OI.r + 5 ? 1 : 0), 0);
  },
  // 大岩山の残る守備兵へ退く下知を出す。奪還の打ち切りでも同じ退路を使う。
  withdrawOiwa(rt) {
    const F = rt.flags;
    // 旗だけ替えて砦内の斬り合いを残さない。
    for (const g of [F.wA, F.wB, F.wC, F.gar]) if (live(g)) {
      if (g.kind4 === 'flee' && (g.order === 'retreat' || g.retreatOnly && g.order === 'path')) continue;
      // 北の柵を直線で横切らず、破れた南の小門から東を回って退く。
      g.order = 'path'; g.focus = null; g.dest = null;
      g.path = OI_EXIT.map((p) => [...p]); g.pathIdx = 0;
      g.retreatOnly = true; g.arriveNoncombat = true;
      g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true;
      g.onArrive = (q) => {
        q.order = 'retreat'; q.path = null; q.onArrive = null;
        q.dest = { x: SAKU_LINE.x, z: SAKU_LINE.z - 20 };
      };
      g.speed = 3.4;
      g.aggro = 0; g.seekRange = 0; g.kind4 = 'flee';
      for (const u of g.units) u.noTarget = true;
    }
    F.sfar?.oiwa?.rout?.('B', { from: 0, hideAfter: 30 });
  },
  // 岩崎山を放棄した高山隊も実際に退く。大岩山の奪還で元の砦へ戻さない。
  withdrawTakayama(rt) {
    const D = rt.flags.depth?.A;
    const s = D?.sonae.find((q) => q.id === 'takayama');
    if (!s || s.gone) return;
    depthRout(D, s);
    // 軽い軍勢の退却描画は続け、考えの側では戦線から離脱させる。
    // 通常の敗走の二十五秒後の再編で、放棄した岩崎山へ引き返させない。
    s.gone = true;
  },
  // ⑪ 佐久間を押し返す：盛政はすぐ逃げず、大岩山の北で備を立て直して抗う
  // 12/23 段11 の入り：盛政が立て直した備（pushSaku と段11 の毎コマから）
  szReform(rt) {
    const F = rt.flags;
    const szAtLine = live(F.saku) ? F.saku.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.downed && dist(u.pos, SAKU_LINE) < 45).length : 0;
    if (!SZ1223S || F._szReform || F.sakuAt != null || rt.t < (F._szRfT || 0)) return;
    F._szRfT = rt.t + 1;
    if (szAtLine >= 6) { F._szReform = true; return; }
    {
      let at = null;
      try {
        // 12/23 20:50 本人が北の線へ向かうと線の北の三か所はみな画面の内で、印に着くまで組めない回があった（act bot 2041・2042 の段11 が四戦とも上限の64秒）
        //   →押し出す備なので、線の左右三十五〜四十m・北五十m も候補に足す（?sz1223u=0 で前）
        const cands = [{ x: SAKU_LINE.x, z: SAKU_LINE.z - 6 }, { x: SAKU_LINE.x - 6, z: SAKU_LINE.z - 18 }, { x: SAKU_LINE.x + 8, z: SAKU_LINE.z - 26 }];
        if (SZ1223U) cands.push({ x: SAKU_LINE.x - 36, z: SAKU_LINE.z - 8 }, { x: SAKU_LINE.x + 36, z: SAKU_LINE.z - 8 }, { x: SAKU_LINE.x - 40, z: SAKU_LINE.z - 30 }, { x: SAKU_LINE.x + 40, z: SAKU_LINE.z - 30 }, { x: SAKU_LINE.x, z: SAKU_LINE.z - 50 });
        for (const c of cands) if (!szSeen(rt, c.x, c.z) && !(SZ1223U && inLakeBox(c.x, c.z))) { at = c; break; }
        if (!at) { const q = t02_shizugatake.k780WavePlace(rt, { x: SAKU_LINE.x, z: SAKU_LINE.z - 6 }); if (q && !szSeen(rt, q.x, q.z) && dist(q, SAKU_LINE) < (SZ1223U ? 70 : 45)) at = q; }
      } catch (e) { at = null; }
      // 見えない所が無ければ一秒ごとに探し直す（目の前に湧かせない・端の陣から歩かせない）。印に着くまで
      if (!at) return;
      F._szReform = true;
      const old = F.saku;
      if (live(old)) { old.order = 'retreat'; old.focus = null; old.onArrive = null; old.path = null; old.dest = { x: 20 * WD, z: -300 * WD }; old.kind4 = 'flee'; for (const u of old.units) u.noTarget = true; }
      F.saku = enemyGroup(rt, { ...SAKUMA, name: '佐久間盛政の本隊', anchor: at, facing: Math.PI, fleeDir: { x: -0.3, z: -1 }, width: 6, morale: 85,
        order: 'hold', aggro: 12, seekRange: 16, noAI: true, noRout: true, dmgMult: 0.36, queue: 'rest' },
        [{ type: 'samurai', n: 2, o: { flag: SAKUMA.flag } }, ...foeList(10, { flag: SAKUMA.flag })]);
      F.saku.kind4 = 'saku'; F.saku.defMultNpc = 3; F.saku.popOk = true;
      // 本物の兵の上限（K1270 既定 150）で名の無い兵が削られ二人しか出なかった（描かずの通し 18:48）→この備だけ十人まで出す（逃げる前の本隊の残りと入れ替わる）
      F.saku.capKeep = 10; F.groups.push(F.saku);
      // 12/23 20:45 UTC クラウド 賤ヶ岳の持ち主（act bot 1854 の二戦で段11 の討 2・0：立て直した備は hold で線の北に据わり、本人が着いて
      //   味方がそろうと八秒で段が終わった＋二戦目は印に着く前に上限）→立て直した備は組んだらすぐ本人へ押し出し（道の上で斬り合う）、
      //   この備が残る間は「四人以下か三十秒」まで段を終えない（数と強さは同じ・?sz1223u=0 で前）
      if (SZ1223U) { F._szRfG = F.saku; F.saku.order = 'attack'; F.saku.focus = rt.player.u; F.saku.aggro = 20; F.saku.seekRange = 60; rt.say('組頭', '盛政の備が押し出して来るぞ！　槍を揃えよ！', 2.6); }
    }
  },
  pushSaku(rt) {
    const F = rt.flags;
    this.enter(rt, 3.5);
    // 12/19 09 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0901・0907 の二戦とも段12 が131〜149秒・討0：段12 の入りに作る『佐久間の殿』は
    //   共通の『新手は端の群れから歩く』（spawn_hide）で西の端 (-147,205) に生まれ、本人が北の岸へ着いた後に追い付いた＝道の上で斬り合えない）：
    //   殿は段11 の入りに、北の岸への道の半ば（岩崎山の東の角→北の端の岸の五割五分）を持ち場に作り、段11 の間に歩いて着かせる（数と強さは同じ・?sz1219b=0 で前）
    if (K1212SZ && SZSG && SZ1219B && !F.sakuShingari) this.sakuShingari(rt, { x: NORTH_SEE[0][0] + (MAEDA_SEE.x - NORTH_SEE[0][0]) * (SZ12C ? 0.06 : 0.55), z: NORTH_SEE[0][1] + (MAEDA_SEE.z - NORTH_SEE[0][1]) * (SZ12C ? 0.06 : 0.55) }, { x: MAEDA_SEE.x, z: MAEDA_SEE.z }, { x: NORTH_SEE[0][0], z: NORTH_SEE[0][1] });
    F.sakuFight = null;
    F.sakuRetreat = null;
    F.sakuJoined = null;
    this.withdrawOiwa(rt);
    this.oiFlags(rt, 'hashiba');
    rt.award((t) => t.side.push('大岩山を取り返した'), '大岩山を取り返した');
    rt.army.play('toki', { ...OI }, 1.3);
    rt.say('福島正則', '大岩山、取り返したり！', 2.6);
    phaseAfter(rt, 3.2, () => rt.say('佐久間盛政', '退くな。備を立て直せ。鬼玄蕃の槍はまだ折れぬ', 3));
    if (live(F.saku)) {
      // 奪還が早く済んでも、まだ小門を出ている本隊の道を消さない。
      // 要だけ北へ移すと、生きた兵は残る柵へ直進して詰まる。
      if (F.saku.order !== 'path') {
        F.saku.order = 'hold'; F.saku.aggro = 12; F.saku.seekRange = 16;
      }
      F.saku.dmgMult = 0.36; F.saku.kind4 = 'saku';
    }
    // 12/23 18:45 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1823 の二戦とも段11『大岩山の北で佐久間の備を押し返す』が64秒・本人の討0／描かずの通し：
    //   段10 で砦の守りと一緒に盛政の本隊も討ち減らされ、段11 の入りに二人しか残らず、印に着いて五秒で前田の段へ＝押し返す相手が居ない）：
    //   段11 の入りに本隊が六人を割っていれば、盛政が立て直した備（侍二・足軽十）を北の線の見えない所に組む（史実：盛政は退き口で備を立て直し殿をした。
    //   段8 の守りと同じ数・刃・味方の刃に三倍固い。前の本隊の残りはそのまま退く・?sz1223s=0 で前）
    //   描かずの通し（12/23 18:50）：本隊が六人以上残っても、小門の南の道 (105,174) を東へ歩いていて北の線へ来ず同じ＝線の四十五m 内で戦える数で見る
    this.szReform(rt);
    // 北の柵は残っている。砦内で戦った備は南の小門でまとまり、東から北へ回る。
    for (const [g, dx, dz] of [[F.yari, -4, 8], [F.uma, 6, 10]]) if (live(g)) {
      this.allyMarch(g, [...oiWestFirst(g), ...OI_EXIT, [SAKU_LINE.x + dx, SAKU_LINE.z + dz]], !oiWestFirst(g).length);
      // 槍隊と騎馬が同じ小門を同じ速さで出ると退き道で重なり止まる。騎馬は一歩遅らせ、小門の道は一列で抜ける。
      g.colW = 1;
      if (g === F.uma) g.speed = 3.3;
      g.shizuExiting = true;
    }
  },
  // 盛政を押し返した備と、湖の北の陸道から茂山へ。主人公が来るまで前田を消さない。
  // 11/18 05:25 クラウド持ち主：act bot「簡単すぎ・もっと強い奴と斬り合いたい」（受けた傷24前後）。最後の段で、先手の毛受勝照が
  //   本人の十二歩内に来たら名乗って一騎打ちを挑む（史実：勝家の馬印を預かり身代わりに討死した将）。一度きり・本人の命が六割を切っていれば挑まない
  // 金幣の持ち手は毛受の二歩後ろを歩き、斬り合わず狙われない（数にも入れない）。毛受が討たれたら馬印も倒れる。
  //   兵は一コマ二人ずつ出るので、出るまで毎コマ探す。先手は noAI のため、供の持ち場（officerGuard）では付いて来なかった
  menjoUma(rt) {
    const F = rt.flags, m = F.kmU;
    if (!F.kmG || !m) return;
    let b = F.kmUmaB;
    if (!b) {
      b = F.kmG.units.find((u) => u.alive && !u.name && u.look?.uma === 'gohei');
      if (!b) return;
      F.kmUmaB = b; b.isUma = b.isStandard = true; b.noTarget = true; b.invuln = true; F.kmUmaP = { x: 0, z: 0 };
      // 11/18 08:55 クラウド持ち主：874×402 の肩越しで金幣が小さく見分けにくい（0825 の写真）。この一本だけ1.4倍にし、頭上の槍の林より高く立てる
      //   （馬印は竿四〜五m が並。形と材質は使い回し、拡げるのは置き場の大きさだけ）
      if (b.uma) { b.uma.scale.setScalar(1.4); b.uma.updateMatrix(); }
    }
    if (!b.alive || b.gone) return;
    if (!m.alive || m.gone) { b.invuln = false; b.noTarget = false; rt.army.kill(b); return; }
    const h = m.heading || 0, p = F.kmUmaP;
    p.x = m.pos.x - Math.sin(h) * 2.2; p.z = m.pos.z - Math.cos(h) * 2.2;
    b.target = null; b.atk = null; b.watch = null;
    b.moveTo = Math.hypot(b.pos.x - p.x, b.pos.z - p.z) > 0.8 ? p : null;
  },
  menjoDuel(rt) {
    const F = rt.flags, P = rt.player?.u, u = F.kmU, g = F.kmG;
    if (!P || !u || !g) return;
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    if (F.menjoOn) {
      if (u.alive && P.alive && d < 24 && (rt.army.duel || rt.t - F.menjoOn < 3)) return;
      if (rt.army.duel && rt.army.duel.foe === u) rt.army.duelEnd(false, '');
      u.duelOpponent = false; if (g.focus === P) g.focus = null; F.menjoOn = 0; return;
    }
    if (F.menjoDone || !u.alive || u.invuln || u.fleeing || !P.alive || P.downed || P.hp < P.maxHp * 0.6 || rt.army.duel || d > 12) return;
    F.menjoDone = true; F.menjoOn = rt.t;
    u.duelOpponent = true; u.dmg *= 1.5; g.focus = P;
    rt.say('毛受勝照', '修理亮が馬印、この毛受勝照が預かった！　羽柴の若武者、来い！', 3.5);
  },
  watchMaeda(rt) {
    // 通常の撃退でも残兵を下げる。刻限で打ち切った時だけ退かせると、
    // 次の見回り中も本隊が北岸へ向かう味方を追い、合流を妨げる。
    for (const g of [rt.flags.saku, rt.flags.mori]) if (live(g)) {
      g.order = 'retreat'; g.focus = null; g.onArrive = null; g.path = null;
      g.dest = { x: 20 * WD, z: -300 * WD }; g.speed = 2.8; g.kind4 = 'flee';
      g.aggro = 0; g.seekRange = 0;
      for (const u of g.units) u.noTarget = true;
    }
    this.enter(rt, 3.7);
    rt.say('使番', '茂山の梅鉢が揺れておりまする。湖の北の岸から、前田勢の動きを見届けよ', 3.4);
    // 12/23 10:20 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1007・1013：段12 が120秒・討4＝上限の百十秒。POSLOG：段12 の入りに本人は大岩山の北 (105,178)、
    //   殿は西の端から歩いて岩崎山の東の角 (122,-53) の手前 (85,-22) に居て、本人は角まで百八十m を歩くだけ。角で当たった時は段の終わり近く）：
    //   段12 の入りに殿が本人の六十m より遠ければ、殿を本人へ向かわせ（殿が退く味方を逃がすため追手に向き直る）、道の半ばで斬り合う。
    //   本人が殿の十二m 内に入って殿が三人以下になるか十八秒で陣払い（数と強さは同じ・?sz1223t=0 で前）
    if (SZ1223T && K1212SZ && SZ12C) try {
      const g = rt.flags.sakuShingari, me = rt.player?.u;
      const c = g && live(g) ? g.center?.() : null;
      if (c && me && dist(c, me.pos) > 60) {
        g.focus = me; g.order = 'attack'; g.onArrive = null; g.path = null; g.dest = null;
        g.seekRange = Math.max(g.seekRange || 0, 60); g.aggro = Math.max(g.aggro || 0, 30); g.speed = Math.max(g.speed || 0, 3);
        g.anchor = { x: (c.x + me.pos.x) / 2, z: (c.z + me.pos.z) / 2 };
        rt.flags._sz1223t = true;
      }
    } catch (e) { /* 殿を本人へ */ }
    this.northMarch(rt, K1212SZ ? NORTH_SEE : NORTH_SHORE, false);
    // 12/12 20:40 クラウド 賤ヶ岳の持ち主（act bot --mobile 2011・2014・2020 の三戦とも段12 が131〜212秒・討0〜5＝北の岸まで三百四十m を歩くだけ）：
    //   佐久間勢の退きの殿（足軽・侍・鉄砲 十二人）を岩崎山の東の道（北の岸への道の初めの点の先）に踏み止まらせ、本人の道で斬り合いを。
    //   段の進み（北の岸の三十歩の内で陣払い）は同じ。本人への刃の倍は段4〜8 の佐久間の組と同じ0.3。?szsg=0 で前
    // 12/12 23:30 クラウド 賤ヶ岳の持ち主（act bot --mobile 2313 の POSLOG：段12 の入りに本人は大岩山の北 (133,179) に居て、北の岸への一つ目の道 (153,96)〜(152,44) で
    //   共通の『新手』（attack）十七〜二十三人に囲まれ速0・討0・命100→40 のまま四十五秒止まった。段12 は195秒・討0。殿は二つ目の道 (63,-83) で、本人が着く前に味方が討ち尽くした）：
    //   段12 は佐久間勢が北へ退く段。入りに残る『新手』は北へ散らせ（三十五m 外で消える）、段12 の間は新しく作らない（frontFillWhen・reserveFold）。
    //   殿は本人の居る所から一つ目の道の角までの半ばに置き、本人の道の真上で斬り合う（数と強さはそのまま）。?szr12=0 で前
    if (SZR12) try {
      const S = rt.flags._dr, fled = [];
      for (const g of rt.army.groups || []) if (g && g.team === 1 && g.name === '新手' && !g.routed) {
        g.stay = false; g.focus = null; fled.push(g);
        for (const u of g.units) if (u.alive && !u.gone) { u.fleeing = true; if (u.target === rt.player.u) u.target = null; }
      }
      if (S && fled.length) S.F = (S.F || []).concat(fled.filter((g) => !(S.F || []).includes(g)));
    } catch (e) { /* 新手を散らす */ }
    // 12/13 00:50 クラウド 賤ヶ岳の持ち主（act bot --mobile 2346 の678秒：段12 で『味方の新手』十二人が大岩山の北 (120,150) に重なって止まった。
    //   敵の新手は散らせたが、味方の新手は相手の居ない所で持ち場を守ったまま本人と羽柴の先手だけが北へ歩いた）：
    //   段12 の入りに残る味方の新手も、羽柴の先手と同じ北の岸への道を二列で付いて歩かせる（数と強さはそのまま・?szr12a=0 で前）
    if (SZR12A) try {
      const path = K1212SZ ? NORTH_SEE : NORTH_SHORE;
      //   砦の内に居る組は北の柵に当たるので、羽柴の先手と同じく陣幕の西→南の小門→東を回ってから北へ（act bot 0040：内 (117,152) で本人ごと詰まった）
      for (const g of rt.army.groups || []) if (g && g.team === 0 && g.name === '味方の新手' && live(g)) {
        g._stP = null; g._stW = null;
        const c = g.center?.();
        if (c && dist(c, OI) < OI.r + 1) { g.anchor = { x: c.x, z: c.z }; this.allyMarch(g, [...oiWestFirst(g), ...OI_EXIT, ...path], false, false); }
        else this.allyMarch(g, path, false, true);
      }
    } catch (e) { /* 味方の新手を北へ */ }
    if (K1212SZ && SZSG && !rt.flags.sakuShingari) {
      const me = rt.player?.u?.pos, a = SZR12 && me ? { x: me.x, z: me.z } : { x: NORTH_SEE[0][0], z: NORTH_SEE[0][1] }, b = SZR12 && me ? { x: NORTH_SEE[0][0], z: NORTH_SEE[0][1] } : { x: MAEDA_SEE.x, z: MAEDA_SEE.z };
      const k = SZR12 && me ? (Math.hypot(b.x - a.x, b.z - a.z) > 60 ? 0.5 : 0) : 0.45;
      if (SZR12 && me && k === 0) { a.x = NORTH_SEE[0][0]; a.z = NORTH_SEE[0][1]; b.x = MAEDA_SEE.x; b.z = MAEDA_SEE.z; }
      const at = { x: a.x + (b.x - a.x) * (k || 0.45), z: a.z + (b.z - a.z) * (k || 0.45) };
      this.sakuShingari(rt, at, a, b);
    }
  },
  sakuShingari(rt, at, a, b) {
    if (SZ_MEMLO) shizuMemTrim(rt, 0, 12);
    const g = enemyGroup(rt, { ...SAKUMA, name: '佐久間の殿', anchor: at, facing: Math.atan2(-(b.x - a.x), -(b.z - a.z)), fleeDir: { x: -0.4, z: -1 }, width: 5, morale: 80, dmgMult: 0.45, noRout: true, noAI: true,
      order: 'hold', aggro: 30, seekRange: 36, queue: 'rest' }, foeList(12, { flag: SAKUMA.flag }));
    g.dmgMultPlayer = 0.3; g.kind4 = 'shingari'; rt.flags.sakuShingari = g; rt.flags.groups.push(g);
    return g;
  },
  northMarch(rt, path, attack) {
    const F = rt.flags;
    F.northPath = path; F.northIx = 0; F.northPinIx = 0;
    // 11/18 K365 iMac n-k15：前田の段を岸の途中で切り上げた時、④の戻り道で本人が岸の西の端までいったん戻ってから東へ歩き直し、最後の段が240〜350秒かかった。
    //   本人が次の点の方にもう近い点（通り越した点）は飛ばす
    { const me = rt.player?.u?.pos; if (me) while (F.northIx < path.length - 1) { const a = path[F.northIx], b2 = path[F.northIx + 1]; if (Math.hypot(me.x - b2[0], me.z - b2[1]) < Math.hypot(a[0] - b2[0], a[1] - b2[1])) F.northIx++; else break; } F.northPinIx = F.northIx; }
    for (const g of [F.yari, F.uma]) if (live(g)) {
      // 主人公が先に佐久間を崩しても、まだ小門を出ている備の退路を上書きしない。
      const exit = g.shizuExiting && g.order === 'path' ? g.path : null, at = g.pathIdx;
      // 11/21 クラウド持ち主（act bot 577秒：羽柴の先手23人が大岩山の北の柵 (70,89) に210組重なって止まった）：
      //   砦の内に居る備は、北岸の道の初め (100,-100) へ直に向かうと北の柵に当たる。陣幕の西→南の小門→東を回ってから北へ
      const c = !exit && g.center?.();
      if (c && dist(c, OI) < OI.r + 1) {
        g.anchor = { x: c.x, z: c.z };
        this.allyMarch(g, [...oiWestFirst(g), ...OI_EXIT, ...path], attack, false);
        g.shizuExiting = false;
        continue;
      }
      this.allyMarch(g, path, attack, !exit);
      if (exit) { g.path = [...exit, ...path.map((p) => [...p])]; g.pathIdx = at; }
      g.shizuExiting = false;
    }
  },
  allyMarch(g, path, attack, trim = false) {
    // 横隊の持ち場が柵や湖へはみ出すと後列待ちを繰り返す。道に沿う二列で進む。
    // 障害物よけが道へ点を挿すので、道順は隊ごとに一度だけ複製する。
    g.focus = null; g.dest = null; g.order = 'path';
    // 11/18 クラウド持ち主：最後の段で備が既に北岸の東に居ても、道の西の端 (-90,-100) へ150m 戻ってから東へ歩き直していた（本人も付いて行き段13が166〜229秒）。
    //   次の角が今の角より近い所から歩き出す
    let from = 0;
    const c = g.center?.() || g.anchor;
    while (trim && from < path.length - 1 && Math.hypot(c.x - path[from + 1][0], c.z - path[from + 1][1]) < Math.hypot(path[from][0] - path[from + 1][0], path[from][1] - path[from + 1][1])) from++;
    // 11/21 クラウド持ち主：古い持ち場（南の小門の外など）が今の居場所から遠いと、まずそこへ戻ろうとして柵に当たった（act bot 577秒 (70,89)）。遠ければ今の居場所から歩き出す
    const a0 = g.anchor && c && Math.hypot(c.x - g.anchor.x, c.z - g.anchor.z) < 10 ? g.anchor : (c || g.anchor);
    g.path = [[a0.x, a0.z], ...path.slice(from).map((p) => [...p])]; g.pathIdx = 1;
    g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true;
    g.speed = 4; g.aggro = 3; g.seekRange = 4;
    g.onArrive = (q) => {
      q.order = attack ? 'attack' : 'hold'; q.formation = 'line';
      q.roadColumn = false; q.followColumnRoad = false; q.shizuExiting = false;
      q.aggro = attack ? 14 : 3; q.seekRange = attack ? 28 : 4;
    };
  },
  // 前田利家の離脱：昔から知る前田の梅鉢の旗が戦の場を離れる
  maedaLeave(rt) {
    const F = rt.flags;
    if (F.maedaGo) return;
    this.withdrawMaeda(rt);
    rt.say('使番', '茂山の前田勢、陣を払うて退きまする！', 3);
    phaseAfter(rt, 3.4, () => rt.say('羽柴秀吉', '又左が退いたか……。柴田と前田まで分かれたな', 3));
    phaseAfter(rt, 7, () => rt.say('佐久間盛政', '前田殿が退いたじゃと……。退け、退け', 3));
    phaseAfter(rt, 9, () => this.pushShibata(rt));
  },
  withdrawMaeda(rt) {
    const F = rt.flags;
    F.maedaGo = rt.t;
    // 11/18 21:30 持ち主：本人は茂山の肩（MAEDA_LOOK）で間近に見ているのに、梅鉢の幟六本が一度に消えた。陣を払う形に、一本ずつ抜いて傾け、二秒後に消す
    (F.maedaCampFlags || []).forEach((f, i) => {
      rt.after(0.7 * i, () => { f.rotation.z = (i % 2 ? -1 : 1) * 0.4; });
      rt.after(2 + 0.7 * i, () => { f.visible = false; });
    });
    // 利家だけを退かせると、別所山の利長の備が前田勢の離脱後も残る。
    // 高山隊と同じく退却描画を始め、再編して持ち場へ戻るのを止める。
    const D = F.depth?.B, s = D?.sonae.find((q) => q.id === 'toshinaga');
    if (s && !s.gone) { depthRout(D, s); s.gone = true; }
    if (live(F.maedaG)) {
      F.maedaG.order = 'retreat'; F.maedaG.focus = null; F.maedaG.onArrive = null; F.maedaG.path = null;
      F.maedaG.dest = { x: GONGEN.x, z: GONGEN.z - 60 }; F.maedaG.speed = 1.6;
    }
  },
  // ⑬ 柴田軍の崩れ：前田が退き、佐久間が孤立。柴田の先手と当たる。遠くに勝家
  pushShibata(rt) {
    const F = rt.flags;
    if (rt.over || F.ending || F.phase >= 4) return;
    if (!F.maedaGo) this.withdrawMaeda(rt); // 続きから再開する時も、前田隊を茂山へ戻さない。
    F.shibaFront = shibaFrontAt(rt.player?.u?.pos);
    this.enter(rt, 4);
    F.shibataFight = null;
    F.shibataJoined = null;
    // 行市山から下った遠景の列も、本隊と同じ下知で崩れる。
    F.sakuCol?.rout?.({ hideAfter: 30 });
    rt.award((t) => { t.special = { label: '大岩山の北で佐久間の備を押し返した', pts: 15 }; }, '佐久間の備を押し返した');
    for (const g of [F.saku, F.mori]) if (live(g)) { g.order = 'retreat'; g.focus = null; g.onArrive = null; g.path = null; g.dest = { x: 20 * WD, z: -300 * WD }; g.speed = g === F.mori ? 4 : 2.8; g.kind4 = 'flee'; for (const u of g.units) u.noTarget = true; }
    F.kmG = enemyGroup(rt, { ...SHIBATA, name: '柴田勝家の先手', anchor: { x: F.shibaFront.x, z: F.shibaFront.z }, facing: F.shibaFront.shore ? -1.57 : 0.1, fleeDir: { x: 0, z: -1 }, width: 6, morale: 92, dmgMult: 0.42, noRout: true, noAI: true, formation: 'line', order: 'hold', aggro: 12, seekRange: 16, ...(SZKQ ? { queue: 'rest' } : {}) },
      [{ type: 'busho', n: 1, o: { name: '毛受勝照', horse: true, flag: SHIBATA.flag } }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 1, o: { uma: 'gohei', flag: null, weapon: 'none', dmg: 0 } }, ...foeList(16)]);
    // 11/18 クラウド持ち主（本物らしさ）：毛受は勝家の金幣（金の御幣）の馬印を乞い受け、身代わりに林谷山で討死した（太閤記・賤ヶ岳合戦記）。
    //   勝家の旗本でなく毛受の先手に金幣を立てる（形は units_flags.js の gohei・西光寺伝来の伝勝家所用による復元）。持ち手は斬り合わず将の後ろに付く
    F.kmG.kind4 = 'km'; F.groups.push(F.kmG);
    F.kmU = F.kmG.units.find((u) => u.type === 'busho');
    // 12/25 15:40 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず --speed=4 1515 の二戦目：毛受勝照が本人の四十四m 先で味方に討たれた＝update の頭の半分の下限は
    //   一コマに味方の刃が重なると下限を飛び越え、共通の『とどめは本人』（heroFinishCap）は本人が四十m より遠いと四十五秒で解けていた）：
    //   毛受は共通の口で、味方の刃は三割五分に和らげ、とどめは本人が何m 先でも五分まで待つ（勝ちの決まりは毛受を見ない・?sz1225mw=0 で前）
    if (SZ1225MW && F.kmU) { F.kmU.heroWaitS = 300; F.kmU.heroReach = 9999; F.kmU.takeNonPlayer = 0.35; }
    this.menjoUma(rt);
    // 12/12 15:50 クラウド 賤ヶ岳の持ち主（重さ）：段⑪の入りに毛受の先手 21人と勝家の旗本 7人を一コマで作り 113ms（_f19 623.6秒 pushShibata）。
    //   名のある将（毛受・勝家）だけその場で、残りの侍・足軽・金幣の持ち手は一コマ二人ずつ（数・並び・強さは同じ。旗本の無敵は揃った時に付ける）。?szkq=0 で前
    const katSafe = (g) => { for (const u of g.units) { u.invuln = true; u.noTarget = true; } };
    // 12/24 20:40 UTC クラウド 賤ヶ岳の持ち主（重さ・_f19 toyotomi 800/560 の二回：段⑪の入り 519.5・543.7秒の一コマ 49〜50ms＝毛受勝照〔騎馬〕14〜15ms と
    //   柴田勝家〔騎馬〕を同じコマで作る・addUnit 28〜33ms）：遠くに立つ勝家の旗本は 0.4秒後のコマで作る（毛受の先手はその場。数・並び・無敵は同じ）。?szkat=0 で前
    const mkKat = () => {
      if (rt.over || F.kat) return;
    F.kat = enemyGroup(rt, { ...SHIBATA, name: '柴田勝家の旗本', anchor: { ...KATSUIE }, facing: 0.2, fleeDir: { x: 0, z: -1 }, width: 4, morale: 99, noRout: true, noAI: true, order: 'hold', aggro: 0, seekRange: 0, ...(SZKQ ? { queue: 'rest', onFull: katSafe } : {}) },
      [{ type: 'busho', n: 1, o: { name: '柴田勝家', invuln: true, horse: true, flag: SHIBATA.flag } }, { type: 'samurai', n: 6, o: { flag: SHIBATA.flag } }]);
    katSafe(F.kat);
    F.kat.kind4 = 'kat'; F.groups.push(F.kat);
    };
    if (SZKAT && rt.after) rt.after(0.4, mkKat); else mkKat();
    this.northMarch(rt, F.shibaFront.shore ? [NORTH_BACK[0], [F.shibaFront.x, F.shibaFront.z]] : [...NORTH_BACK.slice(0, -1), [F.shibaFront.x, F.shibaFront.z]], true);
    rt.army.play('horagai', { ...KATSUIE }, 0.9);
    rt.say('使番', '柴田の先手、北国街道より下って参りまする。後ろに修理亮の旗！', 3.2);
    phaseAfter(rt, 4, () => rt.say('羽柴秀吉', '柴田の備を押せ。大軍が崩れるのは今ぞ', 3));
    phaseAfter(rt, 10, () => rt.say('古い足軽', '稲生では柴田の槍に押されたもんじゃが……今はこっちが押しておる', 3.4));
    // 11/18 K306・K355（センゴク一統記10巻 VOL.87）：両軍が村々に「敵が崩れた時に追い首を取れば恩賞」と触れ、見物の衆が峰に集まっていた
    phaseAfter(rt, 15, () => rt.say('使番', '殿のお触れじゃ！　崩れた柴田の追い首、一つにつき恩賞を取らす！', 3.2));
    phaseAfter(rt, 19.5, () => rt.say('足軽', '峰の上に見物の村の衆が鈴なりじゃ。首を数えに来ておるのか', 3));
    sevenSpears(rt, this.ctx(rt), 'push');
  },

  onPlayerHit(rt, t) { if (t.team !== rt.player.u.team) rt.flags.meHitT = rt.t; },
  onKill(rt, v) {
    const F = rt.flags;
    if (v && v.team === 0 && !v.isPlayer && !v.isStruct && !v.civ) F.allyLost = (F.allyLost || 0) + 1;
    if (v && v.team === 1 && !v.isStruct && !v.civ) F.kills++;
    if (v && v === F.kmU && !F.kmBanner) { F.kmBanner = true; rt.banner('毛受勝照、討ち取ったり', ''); }
  },

  update(rt, dt) {
    const F = rt.flags;
    shzFarSmall(rt);
    if (rt.over || !F.phase) return;
    shizuMemTrim(rt, dt);   // K564 記憶4GB 以下の携帯は本物の兵を予算の内へ
    // 11/27 cloud-06（main の K708『受けられない一撃を二割五分重く』・K674 一戦十任務の後、act bot で倒れた：山崎 715秒 阿閉の隊に囲まれ・賤ヶ岳 298秒 佐久間の別手）：
    //   深手で囲まれたか撃たれ続けたら、近い味方の組を本人の横へ寄せて守らせる（共通の sideGuard。敵の数と強さは変えない）
    sideGuard(rt, { key: '_szGdT', shot: true, hp: 0.6 });
    itsuwaTick(rt, dt, { yari: F.yari, saku: [F.saku, F.mori, F.kmG], HASHIBA });   // 12/10 クラウドか：本の逸話（賤嶽合戦記）石川兵助の一番槍
    // 12/05 11:20 クラウド 賤ヶ岳の持ち主（act bot --mobile 1052 の一戦目 571秒：終いの段13 で柴田勝家の先手に囲まれ、構えを崩された所へ四人の槍が重なり命68→0 が四秒）：
    //   段11〜13 で命が半分を切ったら、同時に打ち込むのは三人まで（共通の下限・道明寺と同じ型）。六割に戻れば四人へ。敵の数・強さは変えない
    { const PU = rt.player.u, W0 = rt.world?.def;
      // 12/12 13:45 同（act bot --mobile 1324・1333 の倒れの半ばが段4〜7 の大岩山で柴田の備に囲まれ六秒で 100→0）：この三人までを段4（南の柵）からに。?k1212s3b=0 で前
      if (W0) { const lowHp = PU?.alive && (F.phase || 0) >= (K1212S3B ? 1.3 : 3.5) && PU.maxHp && PU.hp < PU.maxHp * (F._szAtk3 ? 0.6 : 0.5);
        // 12/12 17:10 同（act bot --mobile 1700 の一戦：373秒 柴田の備 1 二に囲まれ、命 100 から一太刀 12〜14 が三秒に六つで倒れた）：
        //   柴田の備が大岩山・南の柵へ寄せる段4〜8（1.3〜2.6）は、命の多少を問わず同時に打ち込むのは三人まで。敵の数・強さは同じ。?szat3=0 で前
        const siege = SZAT3 && (F.phase || 0) >= 1.3 && (F.phase || 0) < 2.6;
        // 12/12 18:20 同（act bot --mobile 1700 の719秒・1708 の945秒：段11〜13 で拝郷の組頭の手・勝家の先手に命の多いうちから四人で囲まれ削り切られた）：
        //   段11〜13（3.5〜）も命の多少を問わず同時に打ち込むのは三人まで。敵の数・強さ・寄せは同じ。?szat3l=0 で前
        const late = SZAT3L && (F.phase || 0) >= 3.5;
        // 12/12 22:20 同（act bot --mobile 2043 の546秒：段9 で佐久間の組頭の手に囲まれ、足軽・侍の一太刀が一秒に三つで倒れた）：
        //   段4〜8 と段11〜13 の間に空いていた段9〜10（2.6〜3.5）も三人まで。敵の数・強さ・寄せは同じ。?szat3m=0 で前
        const mid = SZAT3M && (F.phase || 0) >= 2.6 && (F.phase || 0) < 3.5;
        F._szAtk3 = !!lowHp; W0.playerAtkMax = lowHp || siege || late || mid ? 3 : 4; } }
    //   12/12 13:20 同：段3 は山道の物見が斬り合いの相手。組頭の小組まで重なって囲まれ倒れた（act bot 1307 の二戦）ので、小組は ④ 南の柵から（?k1212s3b=0 で前）
    // 12/25 07:40 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 0722 の二戦目：殿の毛受勝照が本人の九十九m 先で味方に討たれ、名のある将の手柄が本人0）：
    //   本人が三十m より遠い間は、毛受の命は半分より下がらない（味方が削っても討ち切れない）。近づけば今まで通り誰の手でも討てる。勝ちの決まりは毛受を見ない。?sz1225mk=0 で前
    // 12/25 08:45 UTC 同（0722 の一戦目：拝郷家嘉が味方の百十四m 先で討たれた）：拝郷も mustLive が外れた後（段10 から）は同じ形。段10 は刻限と退く下知で締まるので拝郷が残っても止まらない。?sz1225hk=0 で前
    if (SZ1225MK || SZ1225HK) { const P = rt.player?.u;
      const hg = SZ1225HK ? (F._szHg || (F._szHg = F.wA?.units?.find((u) => u.name === '拝郷家嘉'))) : null;
      for (const m of [SZ1225MK ? F.kmU : null, hg && !hg.mustLive ? hg : null]) if (m && m.alive && !m.gone && P && m.maxHp && m.hp < m.maxHp * 0.5 && Math.hypot(m.pos.x - P.pos.x, m.pos.z - P.pos.z) > 30) m.hp = m.maxHp * 0.5; }
    headGroupTick(rt, dt, { names: ['佐久間の組頭', '柴田の組頭', '拝郷の組頭'], faction: 'nobukatsu', look: { flag: 'sakuma' }, active: (r) => (r.flags.phase || 0) >= (K1212S3B ? 1.3 : 1) });   // 11/21 cloud-06：『歯ごたえがない』→本人の前に討てる組頭の小組（head_group.js）
    // 11/22 クラウド持ち主（K582 の関所・act bot 630秒：段13 で『柴田の組頭の手』の足軽に囲まれ倒れた。受けた傷 足軽106）：
    //   組頭の小組は刃の倍が並み（1.0）のままで、この戦のほかの敵の組（0.38〜0.42）の二倍半だった。本人に当たる時だけ 0.45 に（味方へはそのまま）
    if (rt.t >= (F.hgDmgT || 0)) {
      F.hgDmgT = rt.t + 1;
      for (const g of rt.army.groups) if (g.team === 1 && g.dmgMultPlayer == null && /の組頭の手$/.test(g.name || '')) g.dmgMultPlayer = 0.45;
      // 12/12 13:30 クラウド 賤ヶ岳の持ち主（act bot --mobile 1312 の五戦のうち四戦が段4 の南の柵で『柴田の備』に囲まれ、足軽の一太刀 20〜25 が一秒ごとに続き 100→24 で倒れた）：
      //   段4〜8 は上の takeDamage で重さを決めていない組の刃を 0.45 にしているが、player_hurt の一太刀の床（命の二割五分）がそれを打ち消していた→
      //   その段の間だけ、柴田の備の本人への倍を組に 0.45 と書き（床もそれを使う）、段を出たら消す。数・寄せ・味方への刃は同じ。?k1212s3b=0 で前
      // 12/12 17:05 同（act bot --mobile 1656 の二戦目：段3 の山道 (48,342) で黙らせた『柴田の備 6』へ試し役が斬り込み、斬り返しの一太刀 18〜22 が九秒続き 136秒で倒れた）：
      //   段3（③・0.8〜）からも同じ本人への倍 0.3 を書く（床の下限 0.25 は段3 から効いている）。数・寄せ・黙らせは同じ。?szs3p=0 で前
      if (K1212S3B) { const ph = F.phase || 0, on = ph >= (SZS3P ? 0.8 : 1.3) && ph < 2.6;
        // 12/13 02:00 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0114 の一戦：段4 の 209〜229秒 (92,239) で遠景から起きた『備の兵』の足軽の一太刀40 が混じり、受けた傷 238 のうち175 がこの組で倒れた）：
        //   遠景から起きた組（備の兵・陣の者・本陣の旗本）も柴田の備と同じ本人への倍 0.3 に。数・寄せ・味方への刃は同じ。?szwk=0 で前
        for (const g of rt.army.groups) if (g.team === 1 && (/^柴田の備/.test(g.name || '') || SZWK && /^(備の兵|陣の者|本陣の旗本)$/.test(g.name || ''))) {
          // 12/12 15:45 同（act bot --mobile 1541：170秒 段4 で『柴田の備 4 二』に囲まれ一太刀 20 が五つ・三秒で 100→12）：
          //   布陣の表の柴田の備は覚えた型から dmgMult（0.45 か 1）を持ち、上の『dmgMult が無い組だけ』で一つも書かれず、床（命の五割×0.8×0.5＝20）のままだった→
          //   dmgMult があっても本人への倍を 0.3 と書く（床の下限 0.25 と合わせ一太刀 12 前後。段3 の物見 0.2 と同じ並び）。味方への刃・数・寄せは同じ。?szfl=0 で前
          if (on && g.dmgMultPlayer == null && (SZFL || g.dmgMult == null)) { g.dmgMultPlayer = SZFL ? 0.3 : 0.45; g._szDmP = true; }
          else if (!on && g._szDmP) { g.dmgMultPlayer = null; g._szDmP = false; }
        } }
      // 12/12 18:25 同（act bot --mobile 1803 の二戦とも段8 で倒れた：559秒＝大岩山の南の坂 (88,240) を退く所へ『佐久間の追手』の一太刀17 が一秒ごとに五つで 100→0／
      //   339秒＝(120,192) で『佐久間盛政の本隊』の一太刀16〜19）：退く段8（2.3〜）の間だけ、佐久間の組の本人への倍を柴田の備と同じ 0.3 に（床もそれを使う）。
      //   数・寄せ・追手の速さ・味方への刃は同じ。段を出たら消す。?sz8p=0 で前
      //   同 18:35（直した後の 1816 の一戦目：段6 の中川の本陣 (94,204) で同じ本隊の一太刀16 が一秒ごとに六つで倒れた 405秒）→柴田の備と同じ段4〜8（1.3〜2.6）の間に
      if (SZ8P) { const ph8 = F.phase || 0, on8 = ph8 >= 1.3 && ph8 < 2.6;
        for (const g of rt.army.groups) if (g.team === 1 && /^佐久間/.test(g.name || '')) {
          if (on8 && g.dmgMultPlayer == null) { g.dmgMultPlayer = 0.3; g._szDmP8 = true; }
          else if (!on8 && g._szDmP8) { g.dmgMultPlayer = null; g._szDmP8 = false; }
        } }
    }
    const P = rt.player.u;
    F.returnTorches?.update();
    // 初めの数の下げ止めは毎コマ（四分の一秒ごとでは、残兵を寄せた直後の数えに先に当たった）
    for (const g of rt.army.groups || []) if (g?.initial && g.initial < g.count) g.initial = g.count;   // 前田・桑山など、どの備でも起きた（厚みの表の置き換えが共通）
    if ((F.scanT = (F.scanT || 0) - dt) > 0) return;
    F.scanT = 0.25;
    // 11/18 クラウド持ち主：act bot「前田利家の隊 16/9・14/9 が初めより多い（28回）」。遠くで遠景に置き換えた兵の分だけ初めの数が減り、生きた数より下になる→初めの数を今の数より下げない
    this.settleWalls(rt, F.oiWall);
    this.settleWalls(rt, F.fortWall);
    // 11/19 08:25 クラウド持ち主：act bot 0806 の163秒（段5）、山道を小門へ登る味方の新手が (116,152) で道の次の点 (105,152) の十一m 手前に隊速0のまま20秒立った。
    //   道を歩く味方の新手が八秒で一m も動かなければ、その点は着いた事にして次の点へ（最後の点なら持ち場に着いた事に）
    // 羽柴の先手も小門付近で列の後ろを待ち続けるため、同じ道の停滞対策を使う。
    for (const g of rt.army.groups || []) if (g && g.team === 0 && (g.name === '味方の新手' || g === F.uma) && live(g) && g.order === 'path' && Array.isArray(g.path)) {
      const c = g.center(), w = g._stP;
      if (!c) continue;
      if (!w || w.i !== g.pathIdx || Math.hypot(c.x - w.x, c.z - w.z) > 1) { g._stP = { x: c.x, z: c.z, t: rt.t, i: g.pathIdx }; continue; }
      if (rt.t - w.t < 8) continue;
      g._stP = null;
      g.tailTol = Math.max(g.tailTol || 0, 20);   // 列の後ろの遅れで先頭が待ち続けない
      if (g.pathIdx < g.path.length - 1) g.pathIdx++;
      else if (g.onArrive) { const f = g.onArrive; g.onArrive = null; f(g); }
      // 11/29 クラウド持ち主：act bot 0452 の587秒、道の終わり (102,100) で onArrive の無い味方の新手が path のまま20秒立った→その場で持ち場を守る
      else { g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.aggro = 14; g.seekRange = 16; }
    }
    // 11/19 06:10 クラウド持ち主（K324 の残り）：act bot 582秒、前を埋める味方の新手が (9,-42) から (71,2) の敵へ attack のまま隊速0で20秒止まった。
    //   大岩山を取り返した後の段で、味方の新手が八秒で一m も動かず六m 内に敵が居なければ、本人の脇まで道で歩かせる（そこで持ち場を守る）
    if (F.phase >= 3) {
      for (const g of rt.army.groups || []) if (g && g.team === 0 && g.name === '味方の新手' && live(g) && g.order === 'attack') {
        const c = g.center(), w = g._stW;
        if (!w || Math.hypot(c.x - w.x, c.z - w.z) > 1) { g._stW = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - w.t < 8) continue;
        g._stW = null;
        let foeNear = false; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && Math.abs(u.pos.x - c.x) < 6 && Math.abs(u.pos.z - c.z) < 6) { foeNear = true; break; }
        if (foeNear) continue;
        const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z) || 1, to = { x: P.pos.x + (c.x - P.pos.x) / d * 8, z: P.pos.z + (c.z - P.pos.z) / d * 8 };
        g.focus = null; g.order = 'path'; g.path = [[c.x, c.z], [to.x, to.z]]; g.pathIdx = 1; g.keepMoveOrder = true;
        g.onArrive = (q) => { q.order = 'hold'; q.anchor = { ...(q.center() || to) }; q.aggro = 14; q.seekRange = 16; };
      }
      // 12/13 01:10 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 2346 の678秒：段12 で『味方の新手』十二人が大岩山の北 (120,150) に持ち場のまま重なって止まり、
      //   本人は北の岸へ歩き去った＝段12 は reserveFold で待つ備を動かさないので、置いて行かれた組が一点に固まって立つ）：
      //   段12 の間、本人から三十m より遠く・十秒で一m も動かず・十m 内に逃げない敵の無い味方の新手は、本人の後ろ十m まで道で歩いて付いて来る（数と強さはそのまま）。?szal12=0 で前
      // 12/19 09 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0907 の723秒・0916 の850秒：『味方の新手』十二人が大岩山の砦の内 (121,154) に号令 path のまま重なって止まった
      //   ＝道で付いて来る途中で柵に当たった組は path なので下の見直しから外れていた）：段12・13 は path で止まった組も見て、砦の内なら西→南の小門→東を回って付いて来る（?sz1219b=0 で前）
      if (SZAL12 && (F.phase === 3.7 || SZ1219B && F.phase === 4)) for (const g of rt.army.groups || []) if (g && g.team === 0 && g.name === '味方の新手' && live(g) && (g.order !== 'path' || SZ1219B)) {
        const c = g.center(); if (!c) continue;
        const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
        // 12/19 14:00 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1329 の754秒：段13 で味方の新手 十二人が大岩山の砦の内 (127,152) に hold のまま一点に重なった。
        //   本人は砦の外の三十m の内に居たので下の見直しから外れていた）：組が砦の内・本人が砦の外なら三十m の内でも見て、十秒止まれば小門を回って付いて来る（?sz13f=0 で前）
        const inFortAlone = SZ13F && dist(c, OI) < OI.r + 1 && dist(P.pos, OI) > OI.r + 2;
        if (d < 30 && !inFortAlone) { g._stH = null; continue; }
        // 12/24 04:40 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 0423 の748秒★★：段13 で『味方の新手』十二人が砦の内 (117,150) に hold のまま一点に重なった。
        //   本人は百二十m 南の取って返す新手と斬り合い中＝遠くの軽い兵で、共通の散らしの後も一秒で同じ点へ戻り、組の真ん中が一m 揺れるので十秒の止まりにも掛からなかった）：
        //   砦の内で本人が四十m より遠く、四人以上の組が一m 半の内に固まっていれば、十秒を待たずに小門を回して本人の側へ付いて来させる（数と強さは同じ・?sz1224g=0 で前）
        let clump = false;
        if (SZ1224G && inFortAlone && d > 40 && !(g._szClT > rt.t)) { let n = 0, far = false, k = 0; for (const u of g.units) { if (!u.alive || u.gone) continue; n++; if (Math.hypot(u.pos.x - c.x, u.pos.z - c.z) > 1.5) { far = true; if (!SZ1224CL) break; } else k++; } clump = n >= 4 && (!far || SZ1224CL && k >= 4 && k >= n * 0.6); if (clump) g._szClT = rt.t + 15; }
        const w = g._stH;
        if (!clump && (!w || Math.hypot(c.x - w.x, c.z - w.z) > 1)) { g._stH = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (!clump && rt.t - w.t < 10) continue;
        g._stH = null;
        let foeNear = false; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && Math.abs(u.pos.x - c.x) < 10 && Math.abs(u.pos.z - c.z) < 10) { foeNear = true; break; }
        if (foeNear) continue;
        const to = { x: P.pos.x + (c.x - P.pos.x) / d * 10, z: P.pos.z + (c.z - P.pos.z) / d * 10 };
        const via = SZ1219B && dist(c, OI) < OI.r + 1 ? [...oiWestFirst(g), ...OI_EXIT] : [];
        g.focus = null; g.order = 'path'; g.path = [[c.x, c.z], ...via.map((p) => [...p]), [to.x, to.z]]; g.pathIdx = 1; g.keepMoveOrder = true; g.tailTol = Math.max(g.tailTol || 0, 20);
        g.onArrive = (q) => { q.order = 'hold'; q.anchor = { ...(q.center() || to) }; q.aggro = 14; q.seekRange = 16; };
      }
    }
    // 12/05 14:10 クラウド 賤ヶ岳の持ち主（act bot --mobile 1352：『羽柴の後備え 1 一』一人が (41,99) で attack のまま 291〜401秒・
    //   『中川清秀の本陣』の侍一人が本陣の傍 (77〜80,98) で attack のまま 291〜361秒立った。敵は二十五m より遠い）：
    //   味方の組で生きた者が二人以下・attack・十五秒で一m も動かず・二十五m 内に（柵越しでない）敵無しなら、羽柴の後備えの残りは本人から五十m 外で陣へ退く。
    //   中川の本陣は中川の討死（振り返り）の後なら主と共に討死（史実の大岩山は中川と侍の全滅）。数と強さはほかに変えない
    if ((F._szLoneT = (F._szLoneT || 0) - 0.25) <= 0) {
      F._szLoneT = 2;
      // 14:30：1404 の二戦目は中川の本陣四人が段12（456〜496秒）まで (61,124) に生きて立った。振り返りの討死は after(1.8) が段2 のままの時だけで、
      //   その間に段が進むと討死が抜けた→振り返りから三秒を過ぎて本陣に生きた者が居れば、いつでも討死にする（旗はもう倒れている）
      if (F.lookedBack && rt.t - F.lookedBack > 3) for (const u of F.naka?.units || []) if (u.alive && !u.gone) { u.invuln = false; rt.army.kill(u); }
      // 12/05 15:30 クラウド 賤ヶ岳の持ち主（act bot --mobile 1521：592秒『羽柴の後備え 8 一』11人が大岩山の柵の内の東 (85,100) で attack のまま柵の外の敵へ寄れず重なった）：
      //   柵の内で十秒動かない羽柴の後備えは、陣幕の西→南の小門→東の道で柵の外へ出て、出た所で戦う
      for (const g of rt.army.groups || []) {
        if (!g || g.team !== 0 || g.routed || g.order === 'path' || !/^羽柴の後備え/.test(g.name || '')) continue;
        // 12/25 14:00 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 1333 の302秒★★：『羽柴の後備え 2 二』十一人が柵の際 (130,158)＝砦の真ん中から十m で
        //   move のまま一点に重なって二十秒止まった。組の真ん中が柵の半径（十一m）の内と外を行き来して十秒の見張りが毎回やり直しになった）：
        //   見る輪を柵の三m 外まで広げ、柵の外から押している組（真ん中と砦の間に柵）はその場で構えさせる（数と強さは同じ・?sz1225fe=0 で前）
        const c = g.center?.(); if (!c || Math.hypot(c.x - OI.x, c.z - OI.z) >= OI.r + (SZ1225FE ? 3 : 0)) { g._szIn = null; continue; }
        const w = g._szIn;
        if (!w || Math.hypot(c.x - w.x, c.z - w.z) > 1.5) { g._szIn = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - w.t < 10) continue;
        g._szIn = null; g.anchor = { x: c.x, z: c.z };
        if (SZ1225FE && Math.hypot(c.x - OI.x, c.z - OI.z) >= OI.r - 1 && rt.army.wallBetween(c, -1, OI)) { g.order = 'hold'; g.dest = null; g.path = null; g.onArrive = null; if (g._fjR) g._fjR = { ...g._fjR, x: c.x, z: c.z, _gu: null }; continue; }
        this.allyMarch(g, [...oiWestFirst(g), ...OI_EXIT], true);
      }
      for (const g of rt.army.groups || []) {
        if (!g || g.team !== 0 || g.isPlayerSquad || g.routed || g.order !== 'attack') continue;
        const al = g.units.filter((u) => u.alive && !u.gone && !u.isPlayer && !u.fleeing && !u.downed && !u.woundOut);
        if (!al.length || al.length > 2) { g._szLone = null; continue; }
        const c = al[0].pos, w = g._szLone;
        if (!w || Math.hypot(c.x - w.x, c.z - w.z) > 1) { g._szLone = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - w.t < 15) continue;
        if (al.some((u) => { const e = rt.army.nearestEnemy(u, 25); return e && !rt.army.wallBetween(u.pos, -1, e.pos); })) continue;
        g._szLone = null;
        if (g === F.naka || g.name === '中川清秀の本陣') {
          if (F.lookedBack) for (const u of al) { u.invuln = false; rt.army.kill(u); }
          continue;
        }
        // 14:20：持ち場へ戻す手は大岩山の柵の中から出られず move のまま止まった（1356 の531秒）→本人から五十m より遠い布陣の残りは陣へ退いた事にして外す
        // 12/24 09:20 UTC 同じ持ち主（act bot --mobile 0907 の312〜347秒・0800 の326〜607秒：布陣の足しの『丹羽長秀の丹羽の加勢』の残り一人が (3,177)・(-10,175) で
        //   attack のまま独りで据わった）：足しの丹羽の加勢の残りも、羽柴の後備えと同じく本人から五十m 外なら陣へ退いた事にする（?sz1224nw=0 で前）
        if (!/^羽柴の後備え/.test(g.name || '') && !(/^丹羽長秀の丹羽の加勢/.test(g.name || '') && !/[?&]sz1224nw=0(&|$)/.test(globalThis.location?.search || ''))) continue;
        for (const u of al) if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 50) szDespawn(rt, u);
      }
    }
    if (SZ1226OH && (F.phase || 0) >= 3 && rt.t >= (F._szOh2T || 0)) { F._szOh2T = rt.t + 2; szOhScan(rt, F); }
    // 勝鬨の直前に倒れた柵も接地させる。任務の進行だけを止める。
    if (F.ending) return;
    const st = rt.t - F.pt, pp = P.pos;
    // 11/18 16:00 クラウド持ち主：act bot 428秒「丹羽長秀の隊の侍が (-28,293) で20秒立つ」＝この駆け寄りが砦の東の口を支える丹羽（考え無し noAI）を口の外へ連れ出し、attack のまま戻れなかった。丹羽は駆け寄らせない
    // 11/17 K358 iMac n-k15（長：味方の厚みで囲みを割る）：大岩山の加勢で佐久間の先手の足軽に囲まれて倒れた（act bot 654秒）。本人が三人より多く囲まれたら、四十五歩の内の味方の組（二つまで）が駆け寄る
    { let n = 0; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && Math.abs(u.pos.x - pp.x) < 5 && Math.abs(u.pos.z - pp.z) < 5 && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 4.5) n++;
      if (n >= 3) {
        let first = null, second = null, d1 = 45, d2 = 45;
        for (const g of rt.army.groups) {
          // 退却や帰還を担う隊の到着処理を救援命令で消さない。
          if (g.team !== 0 || g.onArrive || g.order === 'path' || g === F.niwaG || g === F.nakaH || g === F.uma || g === F.backRun || g === F.hurtG || g.isPlayerSquad || g.routed || g.civ || g.honjin || g.count < 4 || g.shizuExiting) continue;
          const c = g.center(), d = c ? Math.hypot(c.x - pp.x, c.z - pp.z) : 1e9;
          // 柵や陣幕の向こうの隊へ直進を命じると、救援にも来られず道の途中で止まる。
          if (d <= 3 || d >= 45 || rt.army.wallBetween(c, -1, pp)) continue;
          if (d < d1) { second = first; d2 = d1; first = g; d1 = d; }
          else if (d < d2) { second = g; d2 = d; }
        }
        for (const g of [first, second]) if (g && !(g._rescueT > rt.t)) {
          g._rescueT = rt.t + 6; g.order = 'move'; g.dest = { x: pp.x, z: pp.z }; g.path = null;
          g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 12; q.seekRange = 16; };
        }
      }
    }
    // 退き切った兵は遠い所でだけ去らせる
    for (const g of F.groups) {
      if (!live(g) || !(g.kind4 === 'flee' || g.kind4 === 'gone') || g.order !== 'retreat') continue;
      for (const u of g.units) if (u.alive && !u.gone && dist(u.pos, pp) > 80) szDespawn(rt, u);
    }
    // 倒れた直後も退却兵は動かすが、持ち場の達成や勝利へは進めない。
    // 命が尽きてから共通の負傷・討死処理が入るまでの一コマも含める。
    if (!P.alive || P.hp <= 0) return;
    // 負け：賤ヶ岳の砦の中に敵が六人より多く、味方が一人以下のまま十二秒（下がって守る段）
    if (F.phase === 2.3) {
      const foes = nearCount(rt, 1, FORT, FORT.r + 3), friends = nearCount(rt, 0, FORT, FORT.r + 3);
      // 検査の間隔は描画の重さで変わるため、回数ではなく戦の時刻で十二秒を数える。
      if (foes >= 6 && friends <= 1) {
        if (F.fortBadAt == null) F.fortBadAt = rt.t;
        if (rt.t - F.fortBadAt >= 12) { this.lose(rt, '賤ヶ岳の砦を奪われた'); return; }
      } else F.fortBadAt = null;
    }
    const near = (q, r) => dist(pp, q) < r;
    // 12/11 kaito_play_1211 の17「何もしていないのに任務が済む」：場所を問わない時の上限は、本人がその段の場の近くに居る時だけ効かせる（?k1211t=0 で前）
    const by = (q, r) => !K1211T || dist(pp, q) < r;
    // 南柵は小門の前で寄せ手を受けても守備に含める。
    // 本陣は陣幕や護衛の外縁でも合流できるが、柵の外からは達成にしない。
    // 11/18 K365 iMac n-k15：寄せ手が柵沿いに広がった後は、持ち場の周りに敵が絶えず、本人は持ち場の手前で斬り合い続けて五歩の内に入れなかった（南柵・西斜面が240秒止まった）。持ち場の十二歩の内で戦っていれば守りに着いたとする
    if (F.phase === 1.3 && (near(OI_SOUTH, 18) || near(OI_GATE, 18)) || F.phase === 1.6 && near(OI_WEST, 18)) F.reachedPost = F.phase;
    // 11/22 クラウド持ち主（K582 の関所の残り・act bot 160秒：南柵の印に着いて6秒、台詞も敵の寄りも無かった）：
    //   持ち場に初めて着いた時、中川の下知を一つ鳴らし、その段の寄せ手（先手・別手）を本人へ向ける（数と強さは変えない）
    if ((F.phase === 1.3 || F.phase === 1.6) && F.reachedPost === F.phase && F.postSaid !== F.phase) {
      F.postSaid = F.phase;
      const me = rt.player.u, w = F.phase === 1.3 ? F.wA : F.wB;
      rt.say('中川清秀', F.phase === 1.3 ? '柵の前に寄せ手じゃ！　槍で突き落とせ！' : '西の柵へ登って来る！　ここで食い止めよ！', 2.6);
      if (live(w) && !w.routed && dist(w.center(), pp) < 70) { w.onArrive = null; w.dest = null; w.focus = me; w.order = 'attack'; }
    }
    // 12/24 04 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 0405・0416 の POSLOG：段4・段5 で本人は南柵の内 (116,168)、寄せ手は柵の線 (117,171) に立ち、
    //   一〜三m の間で二十秒あまり刃が交わらず（命100 のまま・討の数も動かず）、段4 の本人の討が 0〜1 の回があった＝柵を挟んだ睨み合い・K175）：
    //   本人の五m 内の寄せ手との間に生きた柵が挟まり三秒たてば、その一枚を寄せ手が引き倒す（史実でも佐久間勢は柵を破って大岩山へ乗り込んだ。敵の数・強さは同じ・?sz1224f=0 で前）
    if (SZ1224F && (F.phase === 1.3 || F.phase === 1.6) && F.reachedPost === F.phase && near(OI, OI.r + 4)) {
      let cut = null;
      for (const u of rt.army.units) {
        if (!u.alive || u.isStruct || u.team !== 1 || u.downed || u.fleeing) continue;
        const ex = u.pos.x - pp.x, ez = u.pos.z - pp.z;
        if (ex * ex + ez * ez > 25) continue;
        for (const s of F.oiWall || []) {
          if (!s.alive || !s.seg) continue;
          const [x1, z1, x2, z2] = s.seg, dx = x2 - x1, dz = z2 - z1, den = ex * dz - ez * dx;
          if (Math.abs(den) < 1e-6) continue;
          const t = ((x1 - pp.x) * dz - (z1 - pp.z) * dx) / den, k = ((x1 - pp.x) * ez - (z1 - pp.z) * ex) / den;
          if (t > 0 && t < 1 && k > -0.05 && k < 1.05) { cut = s; break; }
        }
        if (cut) break;
      }
      if (!cut) F._szFenceT = null;
      else if (F._szFenceT == null) F._szFenceT = rt.t;
      else if (rt.t - F._szFenceT > 3) {
        F._szFenceT = null;
        const mx = (cut.seg[0] + cut.seg[2]) / 2 - OI.x, mz = (cut.seg[1] + cut.seg[3]) / 2 - OI.z;
        if (this.breakOiwa(rt, Math.atan2(mx, mz), 0.02, 1) && (!F._szFenceSaid || rt.t - F._szFenceSaid > 20)) { F._szFenceSaid = rt.t; rt.say('中川の家臣', '柵を引き倒しに来たぞ！　槍で突け！', 2.4); }
      }
    }
    // 12/26 03:40 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 0318 の一戦目：段4 が 163〜600秒・この段の本人の討0・一戦 1013秒。
    //   段4・段5 は本人が当てて討つまで進まない（OKURE・K1225H2）が、寄せ手の下知を本人へ向けるのは着いた時の一度きりで、寄せ手が柵の外や遠くに留まると、
    //   本人の二十五m 内に敵が来ないまま七分止まった）：段4・段5 の間、本人の二十五m 内に敵が十秒いなければ、その段の寄せ手（先手・別手・この段の寄せ）を
    //   もう一度本人へ向ける（十秒ごと。敵の数・強さは同じ）。それでも段に入って二百四十秒たち、二十五m 内に敵が二十秒いなければ、斬る相手が届かないとして次の段へ。?sz1226q4=0 で前
    // 12/26 11:50 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 1144 の POSLOG：段5 で本人は西の柵の内 (112,158) に着いたまま 180〜243秒・討1、
    //   『佐久間の別手』は move のまま柵の外 (87〜94,160〜170) を歩き、味方に討ち減らされて本人へ来なかった。二十五m 内に逃げ遅れの一人二人が居るだけで
    //   上の向け直しの数えが毎回戻り、一度も向け直さなかった）：二十五m 内の数えは、その段の寄せ手（先手・別手・この段の寄せ）の兵だけで見る（敵の数・強さは同じ・?sz1226q5=0 で前）
    const q4Own = () => { const w0 = F.phase === 1.3 ? F.wA : F.wB; for (const g of [w0, ...(F.groups || []).filter((q) => q && q.kind4 === 'raid' && q.bornT >= F.pt)]) if (live(g) && !g.routed) for (const u of g.units) if (u.alive && !u.downed && !u.fleeing && dist(u.pos, pp) < 25) return 1; return 0; };
    if (SZ1226Q4 && (F.phase === 1.3 || F.phase === 1.6) && st > 30) {
      if (SZ1226Q5 ? q4Own() > 0 : nearCount(rt, 1, pp, 25) > 0) F._szQ4T = null;
      else if (F._szQ4T == null) F._szQ4T = rt.t;
      else if (rt.t - F._szQ4T > 10 && rt.t - (F._szQ4Aim || 0) > 10) {
        F._szQ4Aim = rt.t;
        const me = rt.player.u, w0 = F.phase === 1.3 ? F.wA : F.wB;
        const ws = [w0, ...(F.groups || []).filter((g) => g && g.kind4 === 'raid' && g.bornT >= F.pt)].filter((g, i, a) => live(g) && !g.routed && nLive(g) > 0 && a.indexOf(g) === i);
        for (const g of ws) { g.onArrive = null; g.dest = null; g.focus = me; g.order = 'attack'; g.stay = false; }
        // 12/26 12:00 UTC 同（act bot --mobile 描かず 1153 の POSLOG：段4 で先手の残りが手傷で退く一人（狙えない・湖の側 (60,200) をさまよう）だけになり、
        //   この段の寄せも無く、本人は南柵 (117,168) で 187〜431秒 二百四十秒なにも起きず討0）：その段の寄せ手に斬れる兵（狙えない・退く・手傷で退く者を除く）が一人も無ければ、
        //   向け直しの一度目（静けさ十秒）で次の段の寄せへ（敵の数・強さは同じ・?sz1226q5=0 で前）
        if (SZ1226Q5 && !ws.some((g) => g.units.some((u) => u.alive && !u.downed && !u.fleeing && !u.noTarget && !u.woundOut))) { F._szQ4T = null; if (F.phase === 1.3) this.west(rt); else this.hq(rt); return; }
        if (st > 240 && rt.t - F._szQ4T > 20) { F._szQ4Skip = (F._szQ4Skip || 0) + 1; F._szQ4T = null; if (F.phase === 1.3) this.west(rt); else this.hq(rt); return; }
      }
    } else F._szQ4T = null;
    // 小門で持ち場入りした後、南柵の印まで来た時にも下知を出す。
    // 12/25 18:30 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1824 の189秒：南柵の印の八〜九歩・柵の三m 外で六秒なにも起きない・K175）：
    //   下知と寄せ手を向ける輪を六歩から九歩へ（印に着いたと見える所で必ず一つ起こす。敵の数・強さは同じ・?sz1225p=0 で前）
    if (F.phase === 1.3 && F.postPinSaid !== F.phase && near(OI_SOUTH, SZ1225P_R)) {
      F.postPinSaid = F.phase;
      rt.say('中川清秀', '南の柵を守れ！　寄せ手を押し返すのじゃ！', 2.6);
      // 12/19 クラウド 賤ヶ岳の持ち主（act bot --mobile 0405：段5 の211秒に南柵の印へ着いても六秒、敵が寄って来なかった・K175）：
      //   印に着いた時、柵の前の寄せ手（先手。崩れていれば別手・佐久間の本隊）を本人へ向ける（数と強さは同じ・?sz1219=0 で前）
      if (!/[?&]sz1219=0(&|$)/.test(globalThis.location?.search || '')) {
        const me = rt.player.u, w = [F.wA, F.wB, F.saku].find((g) => live(g) && !g.routed && nLive(g) > 0 && dist(g.center(), pp) < 70);
        if (w) { w.onArrive = null; w.dest = null; w.focus = me; w.order = 'attack'; }
      }
    }
    // 12/23 06:40 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0526 の一戦目：243秒 段5 で西の斜面の印に着いて六秒なにも起きない・K175。段に入って十六秒＝下の静けさの決まりの二十秒より前）：
    //   西の柵の印の六歩の内に初めて着いた時も、南柵と同じく中川の下知を鳴らし、寄せ手（別手。崩れていれば先手・佐久間の本隊）を本人へ向ける（?sz1223q=0 で前）
    if (SZ1223Q && F.phase === 1.6 && F.postPinSaid !== F.phase && near(OI_WEST, 6)) {
      F.postPinSaid = F.phase;
      rt.say('中川清秀', '西の柵じゃ！　登って来る者を突き落とせ！', 2.6);
      const me = rt.player.u, w = [F.wB, F.wA, F.saku].find((g) => live(g) && !g.routed && nLive(g) > 0 && dist(g.center(), pp) < 70);
      if (w) { w.onArrive = null; w.dest = null; w.focus = me; w.order = 'attack'; }
    }
    // 11/18 K365 iMac n-k15：本陣の周りも敵が絶えず、八歩の内に入れず二分待って進んでいた。砦の内で本陣の十四歩の内なら合流したとする
    // 12/05 08:30 クラウド 賤ヶ岳の持ち主（act bot --mobile 0815：185秒に印の八歩（q.r）の内へ着いたが砦の輪の外で合流にならず、九秒何も起きなかった）：印の輪の内でも合流とする
    if (F.phase === 1.8 && ((near(OI_HQ, 14) && near(OI, OI.r - 0.5)) || near(OI_HQ_MEET, 8.5)) && !rt.army.wallBetween(pp, -1, OI_HQ_MEET)) {
      F.reachedPost = F.phase;
      if (F.hqJoined == null) F.hqJoined = rt.t;
    }
    // 12/05 クラウド 賤ヶ岳の持ち主（act bot --mobile 0613：段6 で本人が本陣の十二歩・砦の輪の一歩外 (70,110) で八十秒斬り合い続け、合流にならず 285秒で倒れた。段6 だけ時の上限が無かった）：
    //   四十五秒を過ぎて本陣の二十歩の内、または七十秒を過ぎたら合流したとする（その後の八秒と佐久間の突入はそのまま）
    if (F.phase === 1.8 && F.hqJoined == null && !rt.army.wallBetween(pp, -1, OI_HQ_MEET) && ((rt.t - F.pt > 45 && near(OI_HQ, 20)) || (rt.t - F.pt > 70 && near(OI_HQ, 30)))) { F.reachedPost = F.phase; F.hqJoined = rt.t; }
    // 合流の印に着いて交戦中なら、陣幕が印との直線を遮っていても守りに加わったとする。
    if (F.phase === 1.8 && F.hqJoined == null && st > 20 && near(OI_HQ_MEET, 8.5) && nearCount(rt, 1, pp, 12) > 0) { F.reachedPost = F.phase; F.hqJoined = rt.t; }
    // 本陣の近くで柵越しの寄せ手と戦い続ける時も、守りに加わったとする。
    if (F.phase === 1.8 && F.hqJoined == null && st > 70 && near(OI_HQ, 30) && nearCount(rt, 1, pp, 12) > 0) { F.reachedPost = F.phase; F.hqJoined = rt.t; }
    // 小門の前で寄せ手に阻まれた場合も、本陣の守りに加わったとする。
    if (F.phase === 1.8 && F.hqJoined == null && st > 35 && near(OI_GATE, 12)) { F.reachedPost = F.phase; F.hqJoined = rt.t; }
    // 12/05 08:10 クラウド 賤ヶ岳の持ち主（act bot --mobile 0758：242秒に本陣の印へ着いても退く段まで八秒、札も台詞も変わらなかった・K175）：
    //   合流した時に中川の声と本陣の守りの寄せ（土塁の内の鉄砲が本人へ向く）を起こす
    if (F.phase === 1.8 && F.hqJoined != null && !F.hqSaid) {
      F.hqSaid = true;
      rt.say('中川清秀', F.sakuIn ? 'よう来た！　玄蕃の本隊が来るぞ、本陣の前で槍を揃えよ！' : 'よう来た！　本陣の前を固めよ、鉄砲の者を突き崩せ！', 2.8);
      const w = live(F.wC) && !F.wC.routed ? F.wC : live(F.saku) && F.sakuIn ? F.saku : null;
      if (w && dist(w.center(), pp) < 60) { w.onArrive = null; w.dest = null; w.focus = rt.player.u; w.order = 'attack'; }
    }
    // 11/18 れ：主人公が南柵・西斜面の柵まで行かず手前で戦い続けると段4が225秒以上止まり、そのまま鉄砲で倒れた。三分で到着とみなす
    if ((F.phase === 1.3 || F.phase === 1.6) && st > 180 && F.reachedPost !== F.phase && by(OI, OI.r + 70)) F.reachedPost = F.phase;
    const raidLeft = () => F.groups.reduce((n, g) => n + (g.kind4 === 'raid' && g.bornT >= F.pt ? nLive(g) : 0), 0);
    // 12/12 11:45 クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 1122 の二戦の POSLOG：段3 の間に布陣の表の『柴田の備 1・3・4・5・6』が湖の西の岸 (-70,380) から
    //   表の歩み（moves）で東の山道の脇 (0〜10,335〜380)・(-8,305) へ寄せて持ち場にし、本人の二十〜四十m 内で斬り掛かり（K835 の歩みの斬り返し・十八m の起こし）、段3 が 450秒に延びた）：
    //   段3（③ 大岩山へ走る）の間、本人の五十m 内の柴田の備は斬り掛からず持ち場を守る（段8 の hush と同じ手。数・並び・旗はそのまま。④ に入れば元へ）。?k1212s3=0 で前
    if (K1212S3) {
      // 12/12 13:50 同：段4〜7 へ延ばすのは試して戻した（K467 で柴田の備も大岩山へ寄せて戦う作り。黙らせると本人の脇で突っ立つ・act bot 1324 でも斬り返しで倒れ四戦）
      const s3End = 1.3;
      if (F.phase >= 0.8 && F.phase < s3End) {
        const me = rt.player.u, hs = F._s3hush || (F._s3hush = new Map());
        // 12/20 01:35 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0116 の一戦目：段3 の山道 (48,339) で 143〜183秒『柴田の備 1 一・3 一・6 一・6 二』が attack に戻って本人を囲み倒した。
        //   黙らせは組ごとに一度きりで、後から起こされた組（歩みの斬り返し・寄せの起こし）をもう黙らせていなかった）：黙らせた組が起きていれば、また黙らせる（元の値は初めの物のまま）。?sz1220h=0 で前
        const reH = (g) => SZ1220H && hs.has(g) && (g.order === 'attack' || g.aggro !== 0 || g.seekRange !== 0);
        for (const g of rt.army.groups || []) if (g && g.team === 1 && (!hs.has(g) || reH(g)) && /^柴田の備/.test(g.name || '') && !g.routed && g.units.some((u) => u.alive && !u.downed && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 50)) {
          if (!hs.has(g)) hs.set(g, [g.aggro, g.seekRange, g.noEngage]);
          g.noEngage = true; g.aggro = 0; g.seekRange = 0; g.focus = null; g._mvDef = null;
          if (g.order === 'attack') { const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g.stay = true; }
          for (const u of g.units) if (u.target === me) u.target = null;
        }
        // 12/23 08 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0813 の POSLOG：段3 の間に『柴田の備 1・3・4・6』の持ち場（_fjR）が湖の西の岸 (-240〜-300, 240〜350) から
        //   (4,380)→(35,321)→(69,289)→(85,244) と本人の走る山道の上へ順に書き換わり、塊が本人の前後を歩いて斬り合い・黙らせで道に立ち、段3 が 130〜190秒・命 20 まで削られた）：
        //   史実で勝家の本隊は狐塚から動かず、大岩山へ寄せたのは佐久間勢だけ。段3 の間、表の持ち場から三十m より離れた柴田の備は、半秒ごとに表の持ち場（湖の西の岸）へ歩かせ戻す
        //   （数・並び・旗・強さは同じ。④ の下知からは今までどおり寄せに使う）。?sz1223s3=0 で前
        if (SZ1223S3 && rt.t >= (F._s3homeT || 0)) {
          F._s3homeT = rt.t + 0.5;
          const rows = FUJIN.t02_shizugatake?.rows || [];
          for (const g of rt.army.groups || []) if (g && g.team === 1 && /^柴田の備/.test(g.name || '') && !g.routed && g._fjR) {
            const H = g._szHome || (g._szHome = (() => { const r = rows.find((o) => o.key === g._fjR.key); return r ? { x: r.x, z: r.z } : null; })());
            if (!H) continue;
            const c = g.center(); if (!c) continue;
            if (Math.hypot(c.x - H.x, c.z - H.z) < 30 && Math.hypot(g._fjR.x - H.x, g._fjR.z - H.z) < 30) continue;
            if (!hs.has(g)) hs.set(g, [g.aggro, g.seekRange, g.noEngage]);
            g._fjR = { ...g._fjR, x: H.x, z: H.z, _gu: null }; g._flT = rt.t + 2; g._mvDef = null;
            g.noEngage = true; g.aggro = 0; g.seekRange = 0; g.focus = null; g.stay = false; g.path = null;
            g.order = 'move'; g.dest = { x: H.x, z: H.z }; g.keepMoveOrder = true; g._fjMoving = true; g.speed = Math.max(g.speed || 0, 4.2);
            g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: H.x, z: H.z }; q.dest = null; q.onArrive = null; q._fjMoving = false; q.keepMoveOrder = false; };
            for (const u of g.units) if (u.target === me) u.target = null;
          }
        }
      } else if (F._s3hush && F.phase >= s3End) {
        for (const [g, [a, r, ne]] of F._s3hush) if (live(g) && g.aggro === 0 && g.seekRange === 0) { g.noEngage = ne; g.aggro = a ?? 8; g.seekRange = r ?? 9; }
        // 12/23 同：持ち場へ歩かせ戻している途中の組は、④ の下知でその場に立てる（寄せは K467 の筋のまま）
        for (const g of F._s3hush.keys()) if (live(g) && g._szHome && g.order === 'move') { const c = g.center(); if (c) { g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; g._fjR = { ...g._fjR, x: c.x, z: c.z }; } }
        F._s3hush = null;
      }
    }
    // 12/24 15:05 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1209・1241・1254 の三回に『自分のすぐそばの敵が6秒以上なにもしない』＝拝郷家嘉・段6 の 258〜271秒）：
    //   mustLive の拝郷は手傷（woundOut）で狙いを捨て馬で退くが、退く間に狙えない印（noTarget）が外れ（1451 の書き出し 188秒：wo16・nt0）、本人の三m 内で棒立ちに数えられ、本人の的にも残っていた。
    //   手傷で退く間は狙えない印を戻す（数と強さは同じ・?sz1224hg=0 で前）
    if (!SZ1224HG_OFF) { const hg = F._szHg || (F._szHg = F.wA?.units?.find((u) => u.name === '拝郷家嘉')); if (hg && hg.alive && hg.mustLive && hg.woundOut && !hg.noTarget) { hg.noTarget = true; hg.target = null; hg.atk = null; } }
    // 12/19 18:55 UTC クラウド 賤ヶ岳の持ち主（act bot 1846 の POSLOG：段8〜9 の間に大岩山に居座るはずの佐久間の本隊 21→3・守り 10→1 が attack のまま砦の南四十〜九十m へ出て、
    //   退く羽柴の備に討たれ、段10 の砦が空になっていた）：段8〜9 の間、砦の十九m より外へ出た居座りの組は砦へ戻す（歩いて来る途中の組はそのまま）。?sz1219g=0 で前
    if (SZ1219G && F.phase >= 2.3 && F.phase < 3 && rt.t - (F.szOiT ?? -99) > 10 && rt.t - F.pt > 10) { F.szOiT = rt.t; try { this.oiwaClear(rt); } catch (e) { /* 残る味方 */ } }
    if (SZ1219G && F.phase >= 2.3 && F.phase < 3) for (const g of [F.wA, F.wB, F.wC, F.saku, F.gar]) if (live(g) && g.kind4 !== 'flee' && !g._hideWalk && g.order !== 'hold') {
      const c = g.center?.(); if (!c || dist(c, OI) < OI.r + 8) continue;
      g.order = 'hold'; g.focus = null; g.dest = null; g.path = null; g.onArrive = null; g.anchor = { x: OI.x - 2, z: OI.z + 1 }; g.aggro = 8; g.seekRange = 9;
      for (const u of g.units) if (u.target === rt.player?.u) u.target = null;
    }
    // 12/20 01:20 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0105 の一戦目：段3 の山道 (67,312) で 120〜173秒 佐久間の先手 二十七人に囲まれ倒れた・2248 の二戦目も段3 が350秒。
    //   POSLOG＝大岩山の南柵の前に着いて hold の『佐久間の先手』（wA）が、共通の間の押し寄せ（lull_push.js・三十五秒敵に触れない）で aggro18・seek90 の attack にされ、
    //   柵を離れて百m 北の山道の本人へ下って来ていた）：段3（③ 大岩山へ走る）の間は間の数えを今に寄せる（寄せ手は柵の前で待ち、④ の下知で本人へ向く筋のまま）。?sz1220l=0 で前
    if (SZ1220L && F.phase === 1 && rt._lull) { rt._lull.contact = rt.t; rt._lull.arr = null; }
    if (F.phase === 3.5 || F.phase === 4 || F.pressGs) this.pressPlayer(rt);
    switch (F.phase) {
      case 0.5: Open.tickOpen(rt, 0.25, this.ctx(rt)); if (F.sawForts) F.saw = true; return;
      case 0.8: this.tickMarch(rt); return;
      // 大岩山へ着くまで（時だけでは進まない）
      // 11/18 K365 iMac n-k15 とクラウドい：道中の斬り合いで門に着くのが遅れ、この段が190〜640秒かかった。150秒を過ぎ大岩山の九十歩の内か、200秒を過ぎれば柵の段へ
      // 11/18 夜50-19：道中で寄せ手と斬り合うと、大岩山の九十歩の内でも110秒待って段3 が111秒かかった（act bot 0535）。九十歩の内なら80秒・五十歩の内なら60秒で柵の段へ
      // 12/05 16:20 クラウド 賤ヶ岳の持ち主（act bot --mobile 1600 の二戦：段3 の山道が70〜80秒＝物見と斬り合った後、砦の五十〜九十m で上限を待つ）：五十秒で六十m の内・七十秒で九十m の内なら南柵の段へ
      // 12/25 02:40 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 0226 の POSLOG：段3 の時の上限〔七十秒で九十m の内〕が、本人が山道の先手の足軽の十〜四十m 手前に来た所で効いて、
      //   出会いが段4 に回り段3 の討0〜1）：山道の物見と先手の生きた者が本人の四十m 内に居る間は時の上限で進めない（小門・砦の内に着けば今まで通り・百三十秒で必ず進む・?sz1225n=0 で前）
      case 1: { const amb = SZ1225N && st <= 130 && [F.reliefScout, F.reliefScout2].some((g) => g && g.units.some((u) => u.alive && !u.downed && !u.fleeing && dist(u.pos, pp) < 40));
        if (near(OI_GATE, 16) || near(OI, OI.r + 8) || !amb && ((st > 50 && near(OI, 60)) || (st > 70 && near(OI, 90)) || (st > 100 && near(OI, 120)))) this.south(rt); return; }
      // 南の柵：正面の槍を崩すか、柵で一分揉み合えば西へ
      // 11/18 K365 iMac n-k15：本人が持ち場に着けず、南柵の段で740秒止まり時の上限に当たった（act bot）。110秒を過ぎれば着いていなくても進む（1.6 も同じ）・本陣の合流は80秒で
      // 11/18 クラウド持ち主：右上の数が 10/10 に届いても、本人が柵の外で斬り合っていると段が 130〜180秒動かなかった（act bot 三回とも）。数が届いたら場所を問わず進める
      // 11/19 04:10 クラウド持ち主：act bot 898秒の回で段4 110秒（討ち2）・段5 109秒（討ち4）が時の上限まで動かず一戦が15分に→上限 110→85秒・110→90秒（敵の強さはそのまま）
      // 11/19 08:40 クラウド持ち主（act bot 0821・0829 で段4・段5 が上限の85・90秒に当たる回が三つ・一戦 715〜795秒）：85→75秒・90→75秒
      // 11/22 09:25 クラウド持ち主（act bot 7戦のうち4戦で段4 か段5 が上限の75秒に当たり、一戦 700〜790秒）：上限 75→62秒・柵の内で揉み合う待ち 70→52秒／60→50秒（敵の数と強さはそのまま）
      // 同（act bot 0407：本人が柵の四十m 外まで寄せ手を追って斬り合うと上限が効かず段4 が220秒）：この段で四人討っていれば場所を問わず六十二秒で進める
      // 12/12 クラウド 賤ヶ岳の持ち主（kaito_play_1211 の未「④⑤が二十秒ほどで済む回がある＝寄せ手を味方が先に崩す」・12/06「任務は本人がやらないと進まない」）：
      //   寄せ手の数が減っただけでは進めず、本人がこの段で二人以上討つ（szMine）まで待つ。柵の外の塊（chargeWithRoom）が相手に残る。時の上限 62秒はそのまま
      // 12/19 13:50 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1329 の201秒：段4 で小門の前 (118,175) の持ち場に着き、柵の前の寄せ手が寄らず六秒なにも起きなかった・K175）：
      //   段4・段5 で持ち場に着いた後、本人の十八歩の内に敵が六秒いなければ、寄せ手の残りを待たず次の段へ（敵の数・強さは同じ・?sz4q=0 で前）
      case 1.3: case 1.6: if (SZ4Q && F.reachedPost === F.phase && st > (SZ1223Q ? 10 : 20) && near(OI, OI.r + 8)) { if (nearCount(rt, 1, pp, 18) > 0 || !szDid(rt, F.phase === 1.3 ? F.wA : F.wB)) F._sz4QuietT = null; else if (F._sz4QuietT == null) F._sz4QuietT = rt.t; else if (rt.t - F._sz4QuietT > 4.5) { F._sz4QuietT = null; if (F.phase === 1.3) this.west(rt); else this.hq(rt); return; } } else F._sz4QuietT = null;
        if (F.phase === 1.6) { if (st > 62 && (near(OI, OI.r + 40) && szDid(rt, F.wB) || szMine(rt) >= 4)) { this.hq(rt); return; } if (st > 18 && szMine(rt) >= 2 && ((F.reachedPost === F.phase && ((near(OI, OI.r + 6) && (nLive(F.wB) <= 3 || st > 50)) || st > 130)) || (nLive(F.wB) <= 3 && near(OI, OI.r + 40)))) this.hq(rt); return; }
        if (st > 62 && (near(OI, OI.r + 40) && szDid(rt, F.wA) || szMine(rt) >= 4)) { this.west(rt); return; } if (st > 20 && szMine(rt) >= 2 && ((F.reachedPost === F.phase && ((near(OI, OI.r + 6) && (nLive(F.wA) <= 4 || st > 52)) || st > 150)) || (nLive(F.wA) <= 4 && near(OI, OI.r + 40)))) this.west(rt); return;
      case 1.8:
        // 合流前に本隊を突入させ、持ち場への道を乱戦で塞がない。
        // 鉄砲隊の全滅は求めず、合流して守った後に本隊の圧力で退く。
        // 本陣から遠いまま時間だけで合流を果たさない。柵の近くで足止めされた時は、下の条件で進める。
        // 合流を待つ間も佐久間の本隊は進む。持ち場へ着けない時に寄せ手まで止めない。
        // 12/05 16:20 クラウド 賤ヶ岳の持ち主（act bot --mobile 1600・1608：段6 が45〜62秒・一戦が七分を越える）：盛政の本隊の入りを三十五→二十八秒に
        // 12/24 00 UTC 同（act bot --mobile 2330 の213秒★★：段6 の入りに本陣の合流場所へ着き『合流済』のまま、佐久間の鉄砲が四人以上残り二十八秒まで盛政の本隊が入らず六秒なにも起きない K175）：
        //   合わさって四秒たてば鉄砲の残りを問わず盛政の本隊を入れる（数と強さは同じ・?sz1224b=0 で前）
        if (!F.sakuIn && ((F.hqJoined != null && (nLive(F.wC) <= 3 || SZ1224B && st > 4 && rt.t - F.hqJoined > 4)) || st > 28)) this.sakuIn(rt);
        // 合流の目標は本人が本陣へ着いてから果たす。先に本隊が攻めても、山道にいるだけで退却へ飛ばさない。
        // 12/05 15:20 クラウド 賤ヶ岳の持ち主（act bot --mobile 1503：247秒 段6 で合流済のまま本陣の十三歩に着いて六秒なにも起きない＝新手の声の後 二十二秒待つ）：
        //   新手の声（2.4秒）と盛政の名乗り（6秒）の後、十四秒で中川の「退け」へ（戦の長さも縮む）
        if (F.sakuIn && F.hqJoined != null && rt.t - F.hqJoined > 8 && rt.t - F.sakuIn > 14) this.fall(rt);
        // 本陣の手前で足止めされたままでも、佐久間の突入後は中川の退却命令が届く。
        // 遠くにいるだけでは進めず、大岩山の近くで戦う時間を残す。
        else if (F.sakuIn && F.hqJoined == null && st > 110 && (near(OI, OI.r + 65) || near(OI, OI.r + 100) && nearCount(rt, 1, pp, 20) > 0)) this.fall(rt);
        // 本陣へ戻れないままでも、攻め込まれて十分に時間が経てば退却の下知が届く。
        else if (F.sakuIn && F.hqJoined == null && st > 150 && by(OI, OI.r + 130)) this.fall(rt);
        return;
      // 退く：指定した南の坂へ下がってから陥落を見届ける。北の敵陣へ出ても達成にしない。
      case 2:
        // 11/19 01:30 クラウド持ち主（K324 段7 が24〜85秒・坂の印の十歩の内へ入らないと時の上限が無く止まる）：四十秒で三十歩の内・六十秒で場所を問わず振り返らせる
        if (!F.lookedBack && ((st > 4 && near(OI_BACK, 10)) || (st > 40 && near(OI_BACK, 30)) || st > 60 && by(OI_BACK, 50))) this.lookBack(rt);
        return;
      // 東の口：二度の追手を退け（口で揉み合うか追手を減らす）、口にいれば帰還へ
      case 2.3:
        // 11/18 K365 iMac n-k15：act bot 911秒の回で段8・10・11が100〜125秒ずつ。追手の退き110→80秒・160→130秒、取り返す段110→80秒、前田前の線110→90秒・140→115秒（敵の強さはそのまま）
        // 12/05 クラウド 賤ヶ岳の持ち主（act bot --mobile 0616：口の二十〜二十四歩で追手と揉み合うと、口の内外の境を跨ぐたびに斬り合いの数え・退く癖が入れ替わり、段8 の討ち取り0）：口の揉み合いを三十歩の内に
        if (F.mouthFight == null && near(LINE8, 30) && nearCount(rt, 1, LINE8, 34) > 0) F.mouthFight = rt.t;
        // 12/19 19 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1855 の一戦目：段8 が373秒。下の抜けはどれも『追手の二組目が出た・本人が砦の口の百十m の内』を待ち、
        //   それが揃わないと場所を問わない上限が無かった）：百四十秒を過ぎれば場所と組の数を問わず追手に退く下知・四秒後に秀吉を迎える段へ（?sz8cap=0 で前）
        if (SZ8CAP && st > 140) {
          if (F.mouthRetreat == null) { F.mouthRetreat = rt.t; this.withdrawRaid(rt); rt.say('使番', '桑山様と丹羽様が追手を退けました！', 3); }
          else if (rt.t - F.mouthRetreat > 4) this.returnHide(rt);
          return;
        }
        // 東の口へ戻る道で足止めされた時も、桑山と丹羽の守りが追手を退けて戦を進める。
        // 12/05 クラウド持ち主：道の途中で一の追手を討ち尽くした時は、口へ着かずとも五十秒で桑山と丹羽が残りを退ける（act bot 段8 が94秒のまま）
        // 12/05 16:10 クラウド 賤ヶ岳の持ち主（act bot --mobile 1554 の二戦とも段8 が94秒＝口から遠い道の上で二の追手と斬り合い、九十秒の上限まで続いた・一戦641〜707秒）：
        //   口の揉み合いの上限（斬り合い中 58秒・無し 70秒）にそろえ、道の上でも七十秒で退ける。一の追手が尽きていれば四十秒から（追手の数と強さはそのまま）
        // 12/23 14:40 UTC 同（追手を近くに組んだ後の act bot 1428 の二戦：一の追手を段の二十秒で討ち尽くした後、本人は物見から百二十m 先の坂に立ったまま、
        //   場所を問わない百四十秒の上限まで八十秒なにも起きなかった）：近くに組んだ一の追手を討ち尽くしたら、場所を問わず三十秒で桑山と丹羽が残りを退ける
        // 12/24 00 UTC 同（act bot --mobile 2328 の POSLOG：一の追手を五人まで討った後、残る一人が本人の二十五m の内を歩き回り『尽きた』にならず、
        //   本人は大岩山の南 (96,236) に立ったまま段8 が百四十五秒・続く段9 で何もせず K780 の負け）：残り一人なら尽きたとみなす（?sz1224a=0 で前）
        if (F.waves >= 2 && !near(LINE8, 22) && (by(LINE8, 110) && (st > 70 || st > 40 && F.chaseG && nLive(F.chaseG) === 0) || SZ1223P && F._szPopChase && st > 30 && F.chaseG && nLive(F.chaseG) <= (SZ1224A ? 1 : 0))) {
          if (F.mouthRetreat == null) {
            F.mouthRetreat = rt.t;
            this.withdrawRaid(rt);
            rt.say('使番', K1212S8 ? '桑山様と丹羽様が物見を支え、追手を退けました！' : '桑山様と丹羽様が東の口を支え、追手を退けました！', 3);
          } else if (rt.t - F.mouthRetreat > 4) this.returnHide(rt);
          return;
        }
        // 口の外で味方が追手を全て退けた時も、到着した主人公を待たせ続けない。
        // 坂で足止めされた追手も、時だけで「守った」にせず退却を見せてから次へ。
        // 11/28 クラウド持ち主（act bot 0849・0856 段8 が68〜79秒・本人の討ち0＝口で待つだけ）：口で待つ下限 50→40秒・斬り合い無しの退き 48→40秒・斬り合い中の段の上限 70→58秒（追手の数と強さはそのまま）
        if (F.waves >= 2 && near(LINE8, 22) && st > 40) {
          if (F.mouthRetreat) {
            if (rt.t - F.mouthRetreat > 4) this.returnHide(rt);
          } else if (raidLeft() === 0 || F.mouthFight != null && raidLeft() <= 4) this.returnHide(rt);
          // 追手が坂を登る時間を確保し、交戦が始まらない場合も七十秒で退かせる。
          // 斬り合いの長引きと、坂で登れない追手の両方に上限を設ける。
          // 時間だけで達成にせず、実際に退く下知と四秒の退却を挟む。
          // 11/18 cloud-06（中学生の bot：口に着いて30秒、印も敵も無く迷った）：口で斬り合いが始まらないまま待つのは七十秒まで（130→70）
          // 11/19 01:10 クラウド持ち主（K324 段8 が78〜116秒で一戦の中で一番長い）：口で斬り合ってからの上限80→60秒（敵の強さはそのまま）
          // 11/19 02:05 クラウド持ち主（act bot 段8 が77〜110秒・一戦646秒で4〜7分を超える）：60→45秒・70→55秒（敵の数と強さはそのまま）
          // 11/19 06:30 クラウド持ち主（K324 段8 が83〜90秒・一戦610〜746秒で一番長い段のまま）：45→35秒・55→48秒。代わりに追手の一太刀 0.36→0.48（act bot「簡単すぎる」受けた傷4〜48）
          // 11/19 08:00 クラウド持ち主（act bot 0751 段8 が102秒・一戦668秒）：口へ着くのが遅く斬り合いが段の六十秒過ぎに始まると35秒を足して百秒になる→斬り合い中でも段の七十秒で退かせる
          else if (F.mouthFight != null ? (rt.t - F.mouthFight > 35 || st > 58) : st > 70) {
            F.mouthRetreat = rt.t;
            this.withdrawRaid(rt);
            rt.say('物見', '佐久間の追手、坂を下って退きまする！', 3);
          }
        }
        return;
      case 2.6: {
        // 旗本の横陣の持ち場が斜面に掛かっても、秀吉と護衛が実際に
        // 東の肩へ着けば迎えられる。要だけの先着や時間だけでは進めない。
        const hide = F.hide, lord = F.hideU;
        if (!F.hideArrived && hide?.dest && hide.onArrive && lord?.alive && !lord.gone && !lord.downed &&
            dist(lord.pos, hide.dest) < 8 && hide.units.reduce((n, u) => n + (u.alive && !u.gone && !u.downed && !u.woundOut && dist(u.pos, hide.dest) < 12 ? 1 : 0), 0) >= 4) hide.onArrive(hide);
        // 11/19 03:10 クラウド持ち主（act bot 0254 段9 が100〜107秒・肩の下で追手と斬り合う間に秀吉の旗本が着かない）：五十五秒で着いたとし、七十五秒で場所を問わず迎える
        // 12/05 08:45 クラウド 賤ヶ岳の持ち主（act bot --mobile 0830 の二戦目：段9 が78秒・393秒に肩の印へ着いた後、台詞が尽きた26秒から五十五秒まで秀吉の旗本の詰めを待つだけ）：
        //   台詞が済んだ二十八秒を過ぎ、秀吉が肩の二十歩の内まで来ていれば着いたとする
        if (!F.hideArrived && ((st > 55 && lord && dist(lord.pos, hide?.dest || lord.pos) < 30) || (st > 28 && lord && dist(lord.pos, hide?.dest || lord.pos) < 20)) && hide?.dest && hide.onArrive && lord?.alive && !lord.gone && !lord.downed) hide.onArrive(hide);
        const came = F.hideArrived || st > 55;
        // 夜の光へ移る秒と、秀吉本人の到着を待って迎える。
        // 11/18 23:10 クラウド持ち主（一戦が10分を超える・4〜7分の決まり）：台詞は22.6秒で済むので、待ちを四十五→三十秒に（act bot 段9 49秒）
        // 12/05 16:10 クラウド 賤ヶ岳の持ち主（act bot --mobile 1554 段9 が78秒の二戦：秀吉の旗本が肩に着いた後も、本人が落ち合う所の十四歩の外だと七十五秒まで迎えが来ない）：
        //   旗本が着き台詞が済んだ四十五秒を過ぎ、本人が落ち合う所の四十歩の内なら迎える・上限を六十五秒に
        // 12/05 16:25 同（act bot 1615 段9 69秒＝旗本の詰めが遅く上限まで）：四十秒を過ぎ本人が四十歩の内なら、旗本の着きを待たず迎える
        // 12/12 22:55 同（act bot --mobile 2233 の一戦：段9 の二十一秒に落ち合う所の十歩の内へ着いた後、台詞も段も変わらず六秒過ぎた＝K175）：
        //   着いた時に使番が旗本の着きを告げ、台詞が済む二十二秒を過ぎ旗本が着いていれば・二十六秒を過ぎれば着きを待たず迎える。?szj9=0 で前
        if (SZJ9 && !F.metHide && !F._szJ9Said && near(joinAt(F), 14)) { F._szJ9Said = true; rt.say('羽柴の使番', '殿の旗本はすぐそこじゃ。ここで迎えよ', 2.6); }
        if (SZJ9 && near(joinAt(F), 14) && (F.hideArrived ? st > 22 : st > 26)) { if (!F.metHide) { F.metHide = true; rt.say('羽柴秀吉', 'よう生きて戻った。玄蕃め、深入りしおったわ', 3); phaseAfter(rt, 3.4, () => { if (!rt.over && !F.ending && F.phase === 2.6) this.retake(rt); }); } }
        if ((near(joinAt(F), 14) && came && st > 30) || (near(joinAt(F), 40) && (F.hideArrived ? st > 40 : st > 42)) || st > 65 && by(joinAt(F), 70)) { if (!F.metHide) { F.metHide = true; rt.say('羽柴秀吉', 'よう生きて戻った。玄蕃め、深入りしおったわ', 3); phaseAfter(rt, 3.4, () => { if (!rt.over && !F.ending && F.phase === 2.6) this.retake(rt); }); } }
        return;
      }
      case 3:
        // 11/18 K365 iMac n-k15：味方の備がそろわず、取り返す段で380〜400秒止まり時の上限で負けた（act bot）。210秒を過ぎ、本人が砦の二十五歩の内で戦っていれば佐久間勢は北へ退く
        // 11/19 01:00 クラウド持ち主（K324 一戦13分＝act bot 778秒・段10 89秒・段11 99秒）：退く下知を80→60秒
        // 11/19 08:10 クラウド持ち主（act bot 0754 段10 が53〜111秒・一戦629〜715秒）：退く下知 60→50秒・本人が遠い時 120→90秒
        if (!F.oiRetreat && st > 50 && near(OI, OI.r + 40) && !(F.retakeMeet && rt.t - F.retakeMeet < 18)) { F.oiRetreat = rt.t; this.withdrawOiwa(rt); rt.say('物見', '大岩山の佐久間勢、北へ退きまする！', 3); }
        // 11/17 クラウドル三：主人公が大岩山から遠いと上の上限（st>110）が効かず、段10 が381秒かかって刻限に当たった（act bot 1260秒失敗）。四分たてば味方の勢で退く下知を出す
        // 11/19 02:25 クラウド持ち主（act bot 837秒の回で段10 が199秒・本人が砦の五十歩の外）：四分→二分
        // 11/19 08:35 クラウド持ち主（act bot 0821 段10 が97〜99秒の回が二つ・本人が砦の五十歩の外）：九十→七十秒
        if (!F.oiRetreat && st > 70 && !near(OI, OI.r + 4) && by(OI, OI.r + 90) && !(F.retakeMeet && rt.t - F.retakeMeet < 18)) { F.oiRetreat = rt.t; this.withdrawOiwa(rt); rt.say('物見', '大岩山の佐久間勢、北へ退きまする！', 3); }
        // 11/18 K365 iMac n-k15：柵の周りに敵が絶えず、砦の四歩の内に入れず取り返す段が110〜230秒かかった。十二歩の内で戦っていれば砦に取り付いたとする
        // 11/28 クラウド持ち主（act bot 0914・0921：段10 で砦の真ん中の印（六歩）に着いても六秒なにも起きなかった・K175）：
        //   初めて印の九歩の内へ着いた時に鬨を上げ、まだなら佐久間勢に退く下知（四秒後に押し返しの段へ）。下知が出ていれば組頭の一声
        // 12/05 クラウド持ち主（act bot 0349・0353：段10「大岩山を取り返す」31〜44秒で本人の討ち取り0＝本人が砦の二十三歩に入る前に
        //   味方の槍と騎馬が守りを討ち減らし、着いた途端に押し返しの段へ移っていた）：本人が砦の四十一歩の内へ来たら、残る守りを本人へ向けて
        //   打って出させ、本人が三人討つか十八秒たつまで押し返しの段へ移さない（敵の数と刃はそのまま）
        const foesLeft = () => [F.gar, F.wA, F.wB, F.wC].reduce((n, g) => n + (live(g) && g.kind4 !== 'flee' ? nLive(g) : 0), 0);
        if (!F.retakeMeet && !F.oiRetreat && near(OI, OI.r + 30)) {
          F.retakeMeet = rt.t; F.retakeK0 = rt.stats.kills;
          const me = rt.player.u;
          for (const g of [F.gar, F.wA, F.wB, F.wC]) if (live(g) && g.kind4 !== 'flee') { g.order = 'attack'; g.focus = me; g.aggro = Math.max(g.aggro || 0, 16); g.seekRange = Math.max(g.seekRange || 0, 34); }
          if (foesLeft() > 0) rt.say('組頭', '佐久間の者が柵から打って出たぞ！　槍を揃えよ！', 2.6);
        }
        // 12/19 22:45 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 2227 の POSLOG：段10 の422秒に砦の三十二m で打って出る下知が出たが、守り十三人は柵の内に居たまま、
        //   本人は通りがかりの盛政の旗本と斬り合い、十八秒の上限で退く下知（440秒）→本人が砦の十三m に着いたのは444秒＝段10 の討0）：
        //   守りが八人以上残り本人の討ちが三に届かない間は、上限を十八→三十六秒に（本人が砦の内で守りと斬り合う間を残す・敵の数と刃はそのまま・?sz1219i=0 で前）
        // 12/25 12:05 UTC クラウド 賤ヶ岳の持ち主（K1497：act bot --mobile 1153 の段10 が三十八秒・本人の討1＝守りが八人を割ると上限が十八秒のままで、
        //   本人が三人討つ前に退く下知が出て『取り返す』が味方の手で済んでいた）：守りが四人以上残る間は上限を三十六秒に（敵の数と刃はそのまま・?sz1225mc=0 で前）
        const meetCap = SZ1219I && foesLeft() >= (SZ1225MC ? 4 : 8) && rt.stats.kills - (F.retakeK0 || 0) < 3 ? 36 : 18;
        const meetOn = F.retakeMeet && !F.oiRetreat && foesLeft() > 0 && rt.stats.kills - (F.retakeK0 || 0) < 3 && rt.t - F.retakeMeet < meetCap;
        if (near(OI, 12) && !F.retakeAt && st > 3) {
          F.retakeAt = rt.t; rt.army.play?.('toki', { x: OI.x, z: OI.z + 10 }, 0.9);
          if (!F.oiRetreat && !meetOn) { F.oiRetreat = rt.t; this.withdrawOiwa(rt); rt.say('物見', '大岩山の佐久間勢、北へ退きまする！', 3); }
          else rt.say('組頭', '柵の内へ斬り込め！　佐久間を追い出せ！', 2.6);
        }
        if (F.retakeMeet && !F.oiRetreat && !meetOn && near(OI, OI.r + 30)) {
          F.oiRetreat = rt.t; this.withdrawOiwa(rt); rt.say('物見', '大岩山の佐久間勢、北へ退きまする！', 3);
        }
        if (meetOn) return;
        // 12/05 17:10 クラウド 賤ヶ岳の持ち主（act bot --mobile 1700 の三戦目：段10 が91秒＝佐久間勢へ退く下知が出た後、本人が砦の南三十九m (75,139) で
        //   新手と斬り合い、砦の二十三m の内へ入るまで押し返しの段へ移らなかった。退く下知の後は場所を問わない上限が無かった）：
        //   退く下知から十四秒で砦の五十六m の内・二十四秒で場所を問わず押し返しの段へ（敵の数と強さはそのまま）
        if (F.oiRetreat && ((rt.t - F.oiRetreat > 14 && near(OI, OI.r + 45)) || rt.t - F.oiRetreat > 24)) { this.pushSaku(rt); return; }
        if (near(OI, OI.r + 12) && st > 15) {
          if (F.oiRetreat) {
            if (rt.t - F.oiRetreat > 4) this.pushSaku(rt);
          } else if (this.inFortFoes(rt) <= 3) this.pushSaku(rt);
          // 柵に詰まった残兵だけで奪還を止めない。備も着いてから退く下知を出す。
          else if (st > 60 && nearCount(rt, 0, OI, OI.r + 12) >= 4) {
            F.oiRetreat = rt.t;
            this.withdrawOiwa(rt);
            rt.say('物見', '大岩山の佐久間勢、北へ退きまする！', 3);
          }
        }
        return;
      case 3.5: {
        this.szReform(rt);
        // 小門を回って来る備を待つ。主人公の先着と経過時間だけでは「押し返した」にしない。
        const joined = nearCount(rt, 0, SAKU_LINE, 35) >= 4;
        if (joined && near(SAKU_LINE, 30) && nearCount(rt, 1, SAKU_LINE, 30) > 0 && F.sakuFight == null) F.sakuFight = rt.t;
        // 前の砦戦で減った人数だけでは、まだ対陣していない備を押し返したことにしない。
        // 生きた備とは八秒以上向き合う。取り残された敵には合流後の上限で退く下知を出す。
        const left = nLive(F.saku), fought = F.sakuFight != null ? rt.t - F.sakuFight : 0;
        // 11/28 クラウド持ち主（act bot 1554：段11 の印（盛政の立て直す所）に着いて六秒なにも起きない★★・K175）：
        //   初めて印の九歩の内へ着いた時に鬨を上げ、佐久間の殿の足軽を本人へ向けて当てる（敵の数と強さはそのまま）
        // 11/28 17:10 クラウド持ち主（act bot 1656 の522秒に同じ★★）：bot は印の十m 内で「着いた」と見るが九歩の内へ入らず止まった→十二歩の内に
        if (near(SAKU_LINE, 12) && F.sakuAt == null && st > 3) {
          F.sakuAt = rt.t; rt.army.play?.('toki', { x: SAKU_LINE.x, z: SAKU_LINE.z - 10 }, 0.8);
          if (left > 0 && F.sakuRetreat == null) { F.saku.order = 'attack'; F.saku.focus = rt.player.u; F.saku.aggro = Math.max(F.saku.aggro || 0, 20); F.saku.seekRange = Math.max(F.saku.seekRange || 0, 30); rt.say('組頭', '佐久間の殿が来るぞ！　槍を揃えよ！', 2.6); }
          else rt.say('組頭', '佐久間を北へ追い落とせ！', 2.4);
        }
        // 11/29 クラウド持ち主（act bot 0713 の405秒：印に着いて六秒なにも起きない）：佐久間の備がもう討たれ尽くし、味方の備がまだ線にそろわない時、
        //   上限の55〜70秒まで待つだけだった→本人が着いて五秒で前田の段へ
        // 負傷や敗走で戦えない兵が生き残っていても、戦える殿がいなければ待たせない。
        if (!F.maedaGo && F.sakuAt != null && rt.t - F.sakuAt > 5 && left === 0 && near(SAKU_LINE, 30)) { this.watchMaeda(rt); return; }
        // 12/05 11:25 クラウド 賤ヶ岳の持ち主（act bot --mobile 1052 の447秒：線の七歩 (70,66) に着いて六秒、札も台詞も変わらず敵も寄らない）：
        //   佐久間の残りが本人の二十五m の外に散っていて寄って来ない時も、着いて五秒で前田の段へ（残りは退く絵のまま）
        if (!F.maedaGo && F.sakuAt != null && rt.t - F.sakuAt > 5 && near(SAKU_LINE, 30) && nearCount(rt, 1, pp, 25) === 0) { this.watchMaeda(rt); return; }
        if (!F.maedaGo && joined && near(SAKU_LINE, 30)) {
          if (F.sakuJoined == null) F.sakuJoined = rt.t;
          if (F.sakuRetreat != null) {
            if (rt.t - F.sakuRetreat > 4) this.watchMaeda(rt);
          } else if (left === 0 || fought >= 8 && (F._szRfG && F._szRfG === F.saku ? (left <= 4 || fought > 30) : (left <= 14 || fought > 100))) this.watchMaeda(rt);
          // 持ち場から離れた残兵では交戦の時計が始まらない。
          // 備と主人公が着いてからの上限でも下知を出し、退く姿を挟む。
          // 11/18 05:00 クラウド持ち主：そろってから130秒待つと段11 が162〜241秒になった（act bot 0434・0438）。80秒へ
          else if (rt.t - F.sakuJoined > 45) {   // 11/19 クラウド持ち主（K324）：80→60秒／02:20 段11 が59〜84秒で一戦が10分を超える：60→45秒
            F.sakuRetreat = rt.t;
            for (const g of [F.saku, F.mori]) if (live(g)) {
              g.order = 'retreat'; g.focus = null; g.onArrive = null; g.path = null;
              g.dest = { x: 20 * WD, z: -300 * WD }; g.speed = 2.8; g.kind4 = 'flee';
              for (const u of g.units) u.noTarget = true;
            }
            rt.say('使番', '佐久間の備、北へ下がりまする！', 3);
          }
        }
        // 11/18 クラウド：味方四人が線にそろわず、この段で500秒止まって時の上限に当たった（act bot 754→1260秒）。
        // 160秒を過ぎ本人が線の40歩の内なら、備がそろわなくても佐久間勢は退く（柴田の段と同じ上限）
        // 11/18 04:30 クラウド持ち主：act bot 820秒の回で備がそろわず、この段が上限の167秒かかった（他の回は14秒）。上限を110秒へ（そろった時の130秒より短く）
        // 11/18 05:00 クラウド持ち主：備がそろっても本人が線の30〜40歩の外だと、どの上限にも当たらず止まった。140秒を過ぎれば場所もそろいも問わず退く
        // 12/05 16:35 クラウド 賤ヶ岳の持ち主（act bot 1620〜1628：段11 が56〜74秒・上限の七十秒に当たる回）：場所を問わない上限 70→60秒
        // 12/23 20:45 立て直した備が五人以上残る間は上限を二十秒延ばす（?sz1223u=0 で前）
        const capX = SZ1223U && F._szRfG && F._szRfG === F.saku && left > 4 ? 20 : 0;
        if (!F.maedaGo && ((!joined && st > 55 + capX && near(SAKU_LINE, 40)) || st > 60 + capX && by(SAKU_LINE, 90) || F.sakuRetreat != null && !(joined && near(SAKU_LINE, 30)))) {
          if (F.sakuRetreat == null) {
            F.sakuRetreat = rt.t;
            for (const g of [F.saku, F.mori]) if (live(g)) {
              g.order = 'retreat'; g.focus = null; g.onArrive = null; g.path = null;
              g.dest = { x: 20 * WD, z: -300 * WD }; g.speed = 2.8; g.kind4 = 'flee';
              for (const u of g.units) u.noTarget = true;
            }
            rt.say('使番', '佐久間の備、北へ下がりまする！', 3);
          } else if (rt.t - F.sakuRetreat > 4) this.watchMaeda(rt);
        }
        return;
      }
      case 3.7:
        // 11/17 K358 iMac n-k15：茂山の肩まで270歩歩いて見て、柴田の前へ220歩戻るので戦が15分を越えた。茂山の梅鉢は湖の岸の道の角（肩から95歩の内）から見える。そこへ着けば陣払いを見届けたとする。着けなくても四十五秒で使番が陣払いを知らせる（大岩山から岸の角まで二百歩あり、段の大半が歩くだけだった）
        // 11/22 クラウド持ち主（act bot 5戦とも段12 が54〜60秒＝四十五秒の待ち＋台詞九秒、その間は歩くだけ・一戦 665〜764秒で4〜7分を超える）：四十五→三十秒・岸の角の内は二十→十二秒
        // 12/05 16:20 クラウド 賤ヶ岳の持ち主（act bot --mobile 1600・1608 の四戦とも段12 が39秒・討ち0＝三十秒の待ち＋台詞九秒を歩くだけ）：三十→二十二秒・岸の角の内は十二→八秒
        // 12/19 19 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 1851・1855 の四戦とも段12 が131〜169秒・討0〜5＝大岩山の北から北の端の岸まで三百m を歩くだけ。
        //   殿は角と岸の間に居て、本人が角へ着く前に寄って来て一度当たるだけだった）：殿を岩崎山の東の角に踏み止まらせ、角で殿と斬り合った後に
        //   陣払いを見る（茂山の梅鉢は角から湖越しに見える）。殿が三人以下になるか角に着いて十八秒で陣払い・場所を問わない上限は百十秒。
        //   岸までの六十m と、段13 で岸から岩崎山の南へ戻る道が無くなる（敵の数と強さは同じ・?sz12c=0 で前）
        if (K1212SZ && SZ12C && !F.maedaGo) {
          const C0 = { x: NORTH_SEE[0][0], z: NORTH_SEE[0][1] }, sg = F.sakuShingari;
          const shLeft = sg ? sg.units.filter((u) => u.alive && !u.downed && !u.fleeing && !u.gone).length : 0;
          if (near(C0, 26) && F._sz12cAt == null) F._sz12cAt = rt.t;
          if (F._sz12cAt != null && near(C0, 40) && (shLeft <= 3 || rt.t - F._sz12cAt > 18) || st > 110) { this.maedaLeave(rt); return; }
          // 12/24 01:15 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0104 の563秒★：段12 の印が殿の一番近い兵に乗り、本人がその兵の傍に着いても
          //   刃が交わらず殿の数も減らないまま六秒なにも起きない・K175）：本人が殿の兵の七m 内に居て、殿と本人の命が四秒半どちらも減らなければ（刃が交わらなければ）陣払いへ（数と強さは同じ・?sz1224d=0 で前）
          if (SZ1224D && sg && shLeft > 0) {
            const me = rt.player.u;
            let close = false, hp = me.hp;
            for (const o of sg.units) if (o.alive && !o.downed && !o.gone) { hp += o.hp; if (!o.fleeing && dist(o.pos, me.pos) < 7) close = true; }
            if (!close) F._sz24dT = null;
            else if (F._sz24dT == null || hp < F._sz24dN - 0.5) { F._sz24dT = rt.t; F._sz24dN = hp; }
            else if (rt.t - F._sz24dT > 4.5) { F._sz24dT = null; this.maedaLeave(rt); return; }
          }
          if (SZ1223T && F._sz1223t && sg) {
            const sc = shLeft > 0 ? sg.center?.() : null;
            if (F._sz1223tAt == null && sc && near(sc, 12)) { F._sz1223tAt = rt.t; rt.say('組頭', '佐久間の殿じゃ！　討ち破って岸へ抜けよ！', 2.4); }
            //   味方が先に殿を討ち崩した時も（本人が当たる前に三人以下）、段に入って八秒を過ぎれば陣払い
            if (F._sz1223tAt != null && (shLeft <= 3 || rt.t - F._sz1223tAt > 18) || shLeft <= 3 && st > 8) { this.maedaLeave(rt); return; }
          }
        }
        if (!F.maedaGo && (K1212SZ ? near(MAEDA_SEE, 18) || st > 8 && near(MAEDA_SEE, 30) : near(MAEDA_LOOK, 18) || (st > 8 && near(MAEDA_LOOK, 95)) || st > 22 && !K1211T)) this.maedaLeave(rt);
        return;
      case 4:
        if (F.katOut) { if (F.kmS) menjoStayTick(rt); if (rt.t - F.katOut > 6) this.win(rt); return; }
        this.menjoUma(rt);
        this.menjoDuel(rt);
        const SF = shibaFront(F);
        // 12/23 06:40 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0526 の一戦目：702秒 段13 で柴田の前の印 (125,-31) に着いて六秒、札・台詞・敵の寄りが無かった・K175）：
        //   印の八歩の内に初めて着いた時、秀吉の下知を一つ鳴らし、七十m 内の柴田の先手（崩れていれば一番近い敵の組）を本人へ向ける。
        //   着いた後、本人の十八歩の内に敵が五秒いなければ勝家が退く（敵の数と強さは同じ・?sz1223q=0 で前）
        if (SZ1223Q && near(SF, 8)) {
          if (!F.sfArrSaid) {
            F.sfArrSaid = true;
            rt.say('羽柴秀吉', '勝家の先手じゃ！　突き崩せ！', 2.6);
            const me = rt.player.u, cand = [F.kmG, ...(rt.army.groups || [])].filter((g) => g && g.team === 1 && live(g) && !g.routed && g.kind4 !== 'flee' && nLive(g) > 0 && dist(g.center(), pp) < 70);
            cand.sort((x, y) => (x === F.kmG ? -1 : y === F.kmG ? 1 : dist(x.center(), pp) - dist(y.center(), pp)));
            const w = cand[0];
            if (w) { w.onArrive = null; w.dest = null; w.focus = me; w.order = 'attack'; }
          }
          // 12/23 09:40 UTC クラウド 賤ヶ岳の持ち主（act bot 0821 の一戦目：767秒 印『岩崎山の南』に着いて六秒、十八m の佐久間の別手が寄らず K175）：
          //   着いた後も四秒ごとに、本人の六歩の内に敵が居なければ、四十五m 内の一番近い敵の組（旗本・本陣・逃げる組を除く）を本人へ向ける（数と強さは同じ・?sz1223r=0 で前）
          if (SZ1223R && rt.t >= (F._sfPullAt || 0) && nearCount(rt, 1, pp, 6) === 0) {
            F._sfPullAt = rt.t + 4;
            const me = rt.player.u;
            let best = null, bd = 45;
            for (const g of rt.army.groups || []) {
              if (g.team !== 1 || !live(g) || g.routed || g.kind4 === 'flee' || g.kind4 === 'gone' || g.order === 'retreat' || g.focus === me || /本陣|旗本/.test(g.name || '')) continue;
              for (const u of g.units) { if (!u.alive || u.gone || u.fleeing || u.noTarget || u.downed) continue; const d = dist(u.pos, pp); if (d < bd) { bd = d; best = g; } }
            }
            if (best) { best.onArrive = null; best.dest = null; best.path = null; best.focus = me; best.order = 'attack'; best.seekRange = Math.max(best.seekRange || 0, 30); }
          }
          if (st > 12 && nearCount(rt, 1, pp, 18) === 0) { if (F._sfQuietT == null) F._sfQuietT = rt.t; else if (rt.t - F._sfQuietT > 4.5) F._sfGo = true; } else F._sfQuietT = null;
        } else F._sfQuietT = null;
        if (F.shibataJoined == null && near(SF, 30) && nearCount(rt, 0, SF, 35) >= 4) F.shibataJoined = rt.t;
        if (F.shibataFight == null && near(SF, 30) && nearCount(rt, 0, SF, 35) >= 4 && nearCount(rt, 1, SF, 35) > 0) F.shibataFight = rt.t;
        // 主人公だけが先着した時は、備が追いつくまで総崩れにしない。
        // 11/18 K365 iMac n-k15：味方四人がそろわず最後の段で時の上限に当たった（act bot 1260秒）。160秒を過ぎ、本人が柴田の前の四十歩の内にいれば退く
        // 11/18 04:30 クラウド持ち主：act bot 793秒の回で最後の段が上限の167秒かかった（他の回は57〜91秒）。上限を110秒へ
        // 11/18 05:00 クラウド持ち主：本人が柴田の前の四十歩の外にいると、どの上限にも当たらず止まった。150秒を過ぎれば場所を問わず総崩れへ
        // 11/18 K365 iMac n-k15：main 取り込み後 894秒（段11 119秒・段13 157秒）。前田前の線80/100秒・柴田の前90/120秒（敵そのまま）
        // 11/19 クラウド持ち主（K324 段13 60〜97秒）：90→75秒・120→105秒
        // 11/28 クラウド持ち主（act bot 0849 の二戦とも段13 が111秒・討ち0〜1＝上限の105秒まで歩くだけ・一戦665秒）：75→50秒・105→75秒・向き合って90→60秒・着いて110→70秒（敵の数と強さはそのまま）
        // 12/25 08:50 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず --speed=4 0841 の一戦目：段13 が591秒から1500秒の刻限まで九百秒続き任務失敗。本人は大岩山の (113,161) に命100で立ち、
        //   柴田の前の九十m の外＝どの上限にも当たらなかった。11/18 05:00 に入れた『百五十秒で場所を問わず総崩れ』が後の直しで抜けていた）：百五十秒で場所を問わず退かせる（敵の数と強さは同じ・?sz1225sc=0 で前）
        // 12/25（?okure=0 で前）：本人が立っているだけで開く道（寄せ手の静けさ・刻限・向き合った刻）は、この段で当てたか討った後だけ。味方が柴田の先手を四人以下に崩した道は前のまま
        const did4 = !OKURE || (F.meHitT ?? -1) >= F.pt || (rt.ownHitT ?? -1) > F.pt || nLive(F.kmG) === 0 && nearCount(rt, 1, SF, 60) === 0 && nearCount(rt, 1, pp, 40) === 0;
        if (did4 && (F._sfGo || (st > 50 && near(SF, 40) && szOk13(rt, st)) || st > 75 && by(SF, 90) || (SZ1225SC && st > 150)) || near(SF, 30) && nearCount(rt, 0, SF, 35) >= 4 && st > 25 && szOk13(rt, st) && (nLive(F.kmG) <= 4 || did4 && (F.shibataFight != null && rt.t - F.shibataFight > 60 || F.shibataJoined != null && rt.t - F.shibataJoined > 70))) {   // 11/17 K358 iMac n-k15：130→90秒・160→110秒（最後の段が180〜240秒で戦が15分を越えた）
          F.katOut = rt.t;
          this.routShibataDepth(rt);
          rt.say('柴田勝家', '……退け。北ノ庄へ退け', 3);
          phaseAfter(rt, 3.2, () => rt.say('羽柴秀吉', '深追いはならぬ。勝家は北ノ庄で詰める', 3));
          menjoStay(rt);
          for (const g of [F.kat, F.kmG]) if (live(g)) { g.order = 'retreat'; g.focus = null; g.onArrive = null; g.path = null; g.dest = { x: g.center().x, z: -330 * WD }; g.speed = 2.6; g.kind4 = 'flee'; for (const u of g.units) u.noTarget = true; }
          for (const g of [F.yari, F.uma]) if (live(g)) { g.order = 'hold'; g.anchor = { x: g.center().x, z: g.center().z }; g.focus = null; g.onArrive = null;
            // 12/26 09:35 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0919 の一戦目：648秒、勝家の退いた後に秀吉の小姓衆九人が (120,146) で道の縦列・見回り四m のまま立ち、
            //   終の逆寄せの寄せ手を前に二十秒動かなかった＝allyMarch の道中の値が残り、筋書きの組（noAI）のまま）：据わったら横に並び、自分で考えて二十四m 内の敵へは出る（持ち場・数・強さは同じ・?sz1226yh=0 で前）
            if (SZ1226YH) { g.noAI = false; g.formation = 'line'; g.roadColumn = false; g.followColumnRoad = false; g.shizuExiting = false; g.aggro = Math.max(g.aggro || 0, 16); g.seekRange = Math.max(g.seekRange || 0, 24); }
          }
        }
        return;
    }
  },

  // 11/19 07:20 クラウド持ち主（K324 の残り：act bot「41人を無傷で討った」「手応えがスカスカ・もっと強い奴と斬り合いたい」）：
  //   段11（佐久間の立て直し）・段13（柴田の前）で、本人の二十二歩の内に足軽の居る敵の組を一つ本人へ向ける（十五秒・間に六秒・有岡と同じ型）。
  //   退く組・逃げる組・鉄砲弓・勝家の旗本は向けない。人数はそのまま
  pressPlayer(rt) {
    const F = rt.flags, me = rt.player.u;
    if (!me.alive || me.invuln || rt.t < (F.pressAt || 0)) return;
    F.pressAt = rt.t + 2;
    const on = F.phase === 3.5 || F.phase === 4, cur = F.pressGs || [];
    const low = me.maxHp && me.hp < me.maxHp * 0.5;
    if (on && !low && cur.length && cur.every((p) => p.g.focus === me && p.g.order === 'attack' && !p.g.routed) && rt.t < F.pressEnd) return;
    for (const p of cur) {
      const g = p.g;
      if (g.dmgMult === p.up) g.dmgMult = p.dmg;
      if (g.focus === me) { g.focus = null; if (!g.routed && g.order === 'attack') g.order = p.order; }
    }
    if (cur.length) F.pressNext = rt.t + 6;
    F.pressGs = null; F.pressG = null;
    // 深手になったら強制的な挟撃を解き、通常の戦いに戻す。
    if (!on || low || rt.t < (F.pressNext || 0)) return;
    // 11/19 07:20 クラウド持ち主（act bot 603秒「26人を無傷で討った」・受け流し44回）：前から来る一組は bot が皆受け流す。
    //   一つ目と向きが百度より離れた（脇・後ろの）二つ目の組も向け、挟んで打たせる（二十八歩の内）
    const pick = (r, away) => {
      let best = null, bd = r, bu = null;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || g.routed || g.civ || g.focus || g.order === 'retreat' || g.kind4 === 'flee' || g.kind4 === 'gone' || g === F.kat || /本陣|旗本/.test(g.name || '')) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.noTarget || u.mounted || u.type === 'gun' || u.type === 'bow' || u.type === 'busho') continue;
          const dx = u.pos.x - me.pos.x, dz = u.pos.z - me.pos.z, d = Math.hypot(dx, dz);
          if (d >= bd || d < 0.1) continue;
          if (away && (dx * away.x + dz * away.z) / d > -0.17) continue;
          bd = d; best = g; bu = { x: dx / d, z: dz / d };
        }
      }
      return best && { g: best, dir: bu };
    };
    const one = pick(22, null);
    if (!one) return;
    // 11/21 07:00 クラウド持ち主（K582 の関所・act bot 587・624秒：最後の段で勝家の先手に囲まれ倒れた）：
    //   本人の命が半分より下の間は、挟みの二つ目を向けず、刃の六割増しもしない（一組だけ・並みの刃で向ける）
    const two = pick(28, one.dir);
    F.pressGs = [];
    for (const { g } of two && two.g !== one.g ? [one, two] : [one]) {
      // 向けた十五秒だけ、その組の刃を六割増し（上限0.7・一戦の受けた傷が9の回があった）。離す時に戻す
      const p = { g, order: g.order, dmg: g.dmgMult, up: low ? g.dmgMult : Math.min(0.7, (g.dmgMult ?? 1) * 1.6) };
      g.focus = me; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 30); g.dmgMult = p.up;
      F.pressGs.push(p);
    }
    F.pressG = one.g; F.pressEnd = rt.t + 15;
  },

  // 近くの先手だけでなく、北の予備・本陣の軽い備も同じ下知で崩れる。
  routShibataDepth(rt) {
    const V = rt.flags.depth, D = V?.B;
    if (!D) return;
    D.broken = true; // 北ノ庄へ退いた備を勝鬨の間に再編させない。
    for (const s of D.sonae) depthRout(D, s);
    // 本陣の座る／立つ／騎乗の姿は備とは別の描画。実際に退く勝家と二重に残さない。
    for (let i = V.honjin.length - 1; i >= 0; i--) {
      const h = V.honjin[i];
      if (h.D !== D) continue;
      for (const g of Object.values(h.pose)) g.visible = false;
      V.honjin.splice(i, 1);
    }
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    this.routShibataDepth(rt);
    F.ending = true;
    rt.objDone('s' + stageIx(F.phase));
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; t.special = { label: '大岩山を取り返し、柴田軍を崩した', pts: 20 }; }, '柴田軍を崩した');
    rt.player.u.invuln = true;
    for (const g of F.groups) if (live(g) && g.units[0]?.team === 1) {
      // 小門から退く途中の残兵は、勝鬨でも北の柵へ向け直さない。
      if (g.retreatOnly && g.order === 'path' && g.path) continue;
      if (g === F.kmS && SZ1224MS) continue;   // 12/24 22:50 毛受の殿は勝家の退きの後もその場に留まる（menjoStay）
      // 勝鬨の間も戦場は動く。古い到着処理で攻撃へ戻さず、既に退く隊の道は保つ。
      if (g.order !== 'retreat' || !g.dest) g.dest = { x: g.center().x, z: -300 * WD };
      g.order = 'retreat'; g.focus = null; g.onArrive = null; g.path = null;
      g.aggro = 0; g.seekRange = 0; g.speed = 3.4;
      for (const u of g.units) u.noTarget = true;
    }
    victoryMoment(rt, '勝');
    // 勝鬨の間も操作した向きを保ち、大岩山は自分で振り返って見られる。
    const sec = epilogue(rt, this.ctx(rt));
    // finish は直ちに over を立て、終幕の台詞も共通の音声も止める。
    // 操作できる戦場で知らせを聞き終えてから、結果へ移る。
    // 12/26 03:05 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0237 の二戦目：692秒で終の逆寄せが出ずに締まり、記録が一つも無かった）：
    //   締める刻の本人の印・命・時を逆寄せの記録（_k780j.log・bot の感想に出る）へ一つ足す。遊びは同じ（記録だけ）
    rt.after(sec, () => { if (!rt.over) { const J = rt._k780j;
      if (J) (J.log || (J.log = [])).push(`${rt.t | 0}:勝${rt.tracker?.main === true ? '' : '印' + rt.tracker?.main}${rt.player?.u?.alive ? '' : '倒'}${J.done ? '済' : ''}p${J.peak | 0}`);
      rt.finish({ scriptedEnd: true }, 0); } });
  },
  lose(rt, why) {
    const F = rt.flags;
    if (F.ending || !rt.canFailMission()) return;
    F.ending = true;
    rt.objFail('s' + stageIx(F.phase));
    rt.tracker.main = false;
    rt.banner('果たせず', why);
    rt.finish({ failureReason: why }, 4);
  },

  // 退く途中は打ち込みの直前だけ受け、敵へ詰めずに退路を進む。
  // 12/05 09:15 クラウド 賤ヶ岳の持ち主（act bot 0907：236秒 段6 で印に着いて六秒何も起きない、と出たが段も合流の有無も分からなかった）：着いた時の段・合流・本陣までの歩数を報告に添える（試し役の記録だけ）
  arriveNote: (b) => { const F = b.flags, pp = b.player.u.pos; return `段${stageIx(F.phase) + 1} 合流${F.hqJoined != null ? '済' : '未'} 本陣の合流場所まで${Math.round(dist(pp, OI_HQ_MEET))}歩${b.army.wallBetween(pp, -1, OI_HQ_MEET) ? '・間に柵' : ''} (${Math.round(pp.x)},${Math.round(pp.z)}) 印${F.pin ? `${F.pin.label || ''}@${Math.round(F.pin.x)},${Math.round(F.pin.z)}` : '無'}${(() => { let n = null, d = 1e9; for (const u of b.army.units) if (u.alive && u.team === 1 && !u.isStruct) { const e = dist(u.pos, F.pin || pp); if (e < d) { d = e; n = u; } } return n ? ` 印の傍の敵${Math.round(d)}m ${n.group?.name || '?'}${n.gone ? '・消' : ''}${n.downed ? '・伏' : ''}${n.fleeing ? '・逃' : ''}` : ''; })()}`; },
  // 大岩山の陥落後は、共通の退避で中川隊へ戻らず、小門を通る退路に従う。
  botEvacuating: (b) => b.flags.phase === 2,
  // 12/19 09 UTC クラウド 賤ヶ岳の持ち主（act bot 0914：段12 は殿が道に居ても退く癖で一度も打たず、156秒・討0。0916：殿の後、盛政の旗本と佐久間勢二十八人に寄られ五十秒立ち止まった）：段12 も道の殿が二十歩・打ち掛かる敵が六歩の内なら斬り返す（?sz1219b=0 で前）
  botGuardFlee: (b) => b.flags.phase === 2 || b.flags.phase === 3.7 && !(SZ1219B && (b.flags.sakuShingari?.units.some((u) => u.alive && !u.downed && !u.fleeing && dist(u.pos, b.player.u.pos) < 20) || b.army.units.some((u) => u.alive && u.team === 1 && !u.downed && !u.fleeing && u.group?.order === 'attack' && dist(u.pos, b.player.u.pos) < 6))) || b.flags.phase === 2.3 && dist(b.player.u.pos, LINE8) >= 30 && !b.flags.groups.some((g) => (g === b.flags.chaseG || g.kind4 === 'raid' && g.bornT >= b.flags.pt) && g.units.some((u) => u.alive && !u.downed && !u.fleeing && dist(u.pos, b.player.u.pos) < 20)),
  // 12/05 09:20 クラウド 賤ヶ岳の持ち主（描かずの通し：段8 の退く道 (11,237) で一の追手が尽きた後、二の追手の足軽が二歩に寄り印もその足軽へ向いたのに、
  //   退く癖の外しが一の追手（chaseG）しか見ず、本人が十二秒打たず歩かず立ったまま）：印と同じく、この段に出た追手の誰かが二十歩の内なら斬り返す
  // bot：近い敵を突き、いなければ段の行き先へ（砦の柵は口を通る）
  botBrain(b, inp, { goTo, patientStrike }) {
    const p = b.player, u = p.u, F = b.flags;
    if (F.holdPlayer || F.ending || !u.alive) return;
    // 深手で退く段も、追手の間合いから歩いて離れようとせず駆ける。
    if (F.phase === 2) inp.runHeld = true;
    // 柵越しの敵を追うと、南柵から西斜面・本陣へ移れず壁に向かって立ち続ける。
    const ok = (o) => o.alive && !o.gone && !o.fleeing && !o.invuln && !o.noTarget && !o.downed && !o.woundOut && !o.rearWound && !o.isStruct && !o.civ && Math.abs(o.pos.y - u.pos.y) < 4 && !b.army.wallBetween(u.pos, -1, o.pos);
    const prev = p.botStrikeFoe;
    const e = this.botGuardFlee(b) ? null
      : prev?.alive && ok(prev) && p.botStrikeUntil > p.time && dist(prev.pos, u.pos) < 2.8 ? prev : b.army.nearestEnemy(u, F.phase === 1 ? 3.5 : 9, ok);   // ③加勢に走る間は、道の脇の敵を追わずに大岩山へ（遊ぶ人と同じ。11/18 cloud-06）
    if (e) {
      const d = dist(e.pos, u.pos);
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
      patientStrike(p, inp, e, d, true);
      return;
    }
    inp.guardHold = false;
    // 湖の北の道は隊と同じ順に通る。水面へ一直線に走らせない。
    const q = b.def.missionPin(b);
    if (!q) return;
    if ((F.phase === 3.7 || F.phase === 4) && F.northPath && F.oiExitIx == null) {
      while (F.northIx < F.northPath.length) {
        const [x, z] = F.northPath[F.northIx];
        if (Math.hypot(u.pos.x - x, u.pos.z - z) < 7) { F.northIx++; continue; }
        // 行き先のピンと同じ：次の角が今の角より近ければ今の角を過ぎた事にする（西の端へ戻らない）
        const nx = F.northPath[F.northIx + 1];
        if (nx && Math.hypot(u.pos.x - nx[0], u.pos.z - nx[1]) < Math.hypot(x - nx[0], z - nx[1])) { F.northIx++; continue; }
        goTo(p, inp, x, z, 2); return;
      }
    }
    // 11/18 cloud-06（act bot の居場所：③で (57,147) の斜面に百五十秒、中川の本陣・道の脇の敵と押し合って止まった）：
    //   ③の間に五秒で一歩も進まなければ、行き先へ向かう向きの横（左右を交互）へ六歩外して回り込む（遊ぶ人と同じ。試し役の頭だけ）
    if (F.phase === 1) {
      const k = b.szStuck || (b.szStuck = { x: u.pos.x, z: u.pos.z, t: b.t, side: 1, until: 0, to: null });
      if (Math.hypot(u.pos.x - k.x, u.pos.z - k.z) > 1) { k.x = u.pos.x; k.z = u.pos.z; k.t = b.t; }
      else if (b.t - k.t > 5 && b.t > k.until) {
        const dx = q.x - u.pos.x, dz = q.z - u.pos.z, l = Math.hypot(dx, dz) || 1;
        k.side = -k.side; k.until = b.t + 3; k.t = b.t;
        k.to = { x: u.pos.x + (dx / l) * 3 - (dz / l) * 6 * k.side, z: u.pos.z + (dz / l) * 3 + (dx / l) * 6 * k.side };
      }
      if (k.to && b.t < k.until) { goTo(p, inp, k.to.x, k.to.z, 1); return; }
    }
    for (const [C, R, ga] of [[FORT, FORT.r, Math.PI / 2], [OI, OI.r, OI_GA]]) {
      const w = fortWay(u.pos, q, C, R, ga);
      if (w) { goTo(p, inp, w.x, w.z, 1.5); return; }
    }
    goTo(p, inp, q.x, q.z, 2);
  },
};

// 11/18 クラウドり（賤ヶ岳 act bot 824秒 羽柴の先手14人が path のまま (79,93) に55組重なる）：小さな path の組も重なれば渦に散らす
t02_shizugatake.stackPath = true;
t02_shizugatake.sides = { a: { name: '羽柴軍', mon: HASHIBA }, b: { name: '柴田軍', mon: SHIBATA.flag } };
// 兵の数：柴田方およそ三万・羽柴方は集まった後でおよそ五万（docs/battle_refs/t02_shizugatake.md）
//   11/6 十二1：羽柴方も討たれた味方の数で減る（棒が動かないと形勢が見えない）。一人を四十人ほどの備の損に見立てる
t02_shizugatake.force = (rt) => {
  // 無傷の落ち武者も夜に場から去ると alive=false になるため、討死の知らせで数える。
  const lost = rt.flags.allyLost || 0;
  // 討死はこの戦で集計済み。共通の表示で援軍・退去の人数を重ねて補正しない。
  // K498（11/20 kaito）：柴田勢を一人四十で引くと、長く戦うと七百五十人ほどで 0 になり、敵がまだいるのに「敵 0人」になった。
  //   討つほど減り方がゆるむ形に（二百六十人で約二万一千六百・七百五十人で約一万一千七百）。戦場に柴田の兵が残る間は 0 にしない
  const k = rt.flags.kills || 0, b = Math.round(30000 * Math.exp(-k / 800));
  return { a: Math.max(0, 50000 - lost * 40), a0: 50000, b: Math.max(1, b), b0: 30000, casualtiesCounted: true };
};
t02_shizugatake.date = (rt) => (rt.flags.phase >= 3 ? '天正十一年四月二十一日　夜明け' : '天正十一年四月二十日');
t02_shizugatake.history = '天正十一年、羽柴秀吉と柴田勝家は、近江の余呉湖のまわりの砦に分かれて睨み合った。北の行市山・別所山・茂山には佐久間盛政・前田利家ら柴田方、南の堂木山・神明山・東野山・岩崎山・大岩山・賤ヶ岳・田上山には羽柴方が入った。\n'
  + '四月二十日、佐久間盛政は行市山から余呉湖の西を回り込み、大岩山の砦を攻め落とした。守っていた中川清秀は討ち死にし、岩崎山の高山右近も退いた。賤ヶ岳の砦は、琵琶湖を渡って来た丹羽長秀の加勢で持ちこたえた。\n'
  + '大垣にいた秀吉はこれを聞き、十三里（およそ五十二キロ）の道を夜までに駆け戻った（美濃大返し。五時間ほどという数は秀吉方の書の言い分）。盛政は大岩山に居座り（勝家の退けの命に従わなかったと伝わる）、勝家の本隊から離れて孤立した。\n'
  + '二十一日の夜明け、秀吉は湖の西の岸を退く佐久間勢を追い、飯浦の切通しの辺りで殿の柴田勝政を討った。茂山の前田利家が戦の場を離れると、柴田勢は総崩れとなった。\n'
  + '佐久間盛政は落ちのびたが、のちに捕らえられた。勝家は越前の北ノ庄城へ退き、数日の後に城とともに果てた。この日に手柄を立てた福島正則・加藤清正らは、のちに「賤ヶ岳の七本槍」と呼ばれた。';

// 目標の並び（goals5.js）。段の一行は場所と行いで書く。「敵を何人討つ」は共通の一つだけ（AR の 1）
const st = (n) => (rt) => (rt.flags.phase ?? 0) >= n;
STAGES.t02_shizugatake = STAGE_TEXT.map((t, i) => (i ? [t, st(STAGE_AT[i])] : [t]));
// 倒す数（kaito 11/2 O）：右上の任務の一行に「（倒した数／倒す数）」。段が進む判定と同じ数え方（stages.js）
KILLS.t02_shizugatake = (rt) => {
  const F = rt.flags, P = F.phase;
  if (F.ending) return null;
  // 本陣への合流で、柵の外の鉄砲隊を討ちに出るよう促さない。
  const g = P === 1.3 ? F.wA : P === 1.6 ? F.wB : P === 3.5 ? F.saku : P === 4 ? F.kmG : null;
  if (!g) return null;
  // 負傷離脱・敗走も進行判定と同じ数え方にし、未達の人数表示のまま次へ進ませない。
  // 12/05 クラウド持ち主（act bot 0658 段13 が「16/17」のまま50秒）：毛受の金幣の持ち手は斬り合わず狙えない（noTarget・nLive にも入らない）のに、
  //   始めの人数に入れていたので札が一人多く（倒した数も一人多く）出ていた。持ち手を始めの人数から外し、段の進みと同じ数え方にそろえる
  const n0 = P === 4 ? g.units.reduce((n, u) => n + (u.isUma || u.look?.uma === 'gohei' ? 0 : 1), 0) : g.units.length;
  return cut(n0, nLive(g), P === 1.6 ? 3 : P === 3.5 ? 14 : 4);
};
withGuard(t02_shizugatake);

// 12/08 クラウドす（K781 もしも編 if10 賤ヶ岳、退かない利家）：同じ地面で戦うため、水の板と場所の名を貸す（この戦の動きは変えない）
export { waterMeshes as shizuWater };
export const SHIZU_AT = { OIWA, LOOK, FORT, DAWN_AT, KATSUMASA, SHIGE, KATSUIE, SHORE_W, OIWA_WAY, KAIDO, SAKU_LINE, LAKE };
import { keepOwnAllies } from './k1211t_keep.js';
import { prewarmRunner } from './denrei.js';   // 12/13 使番の作り置き
import { k1345WarmSteps, k1345WarmLate } from './k1345_buhin.js';   // 12/23 K697 の写しの作り置き
import { kStep, kCall } from './setup_steps.js';
import { enemyGroupK, allyGroupK } from './bhelp.js';
import { jinCampK } from './props.js';
keepOwnAllies(t02_shizugatake, { foes: true });
// 12/11 クラウド lucid（kaito_play_1211 の 30・31「目の前に敵が多いのに味方が居ない」）：携帯の描かずで、大岩山へ走る道（③）と砦へ下がる道（⑧）の本人の六十m 内に
//   共通の前を埋める備（depth_reserve.js の『新手』）が四十五〜百四人立ち、味方は四十m 内に 0〜15人、③が 211秒・⑧が 307秒に延びた。
//   『新手』を出すのは大岩山の砦の斬り合い（④〜⑥・砦の七十m 内）と反攻（⑩〜）だけ。走る道・退く道には出さない（筋書きの佐久間の追手は元のまま）。?k1211t=0 で前
// 同（kaito_play_1211 の 19・30「始まる前の敵」）：③ 大岩山へ走る道（物見→(32,365)→(72,288)）で、佐久間の列に付いて歩く布陣の表の『柴田の備 1〜6』が
//   本人の六十m 内に五十〜八十人来て、味方 0人の道で囲まれた（③が 211〜221秒）。柴田の備は大岩山の斬り合い（④・K467 の寄せ）まで湖の西の岸の持ち場で待つ
//   （佐久間の本隊と旗本の行軍・数は元のまま）。?k1211t=0 で前
t02_shizugatake.fujinFollowHold = (rt, g) => K1211T && g?.team === 1 && (rt.flags.phase || 0) < 1.3;
t02_shizugatake.fujinWakeHold = (rt, g) => K1211T && g?.team === 1 && (rt.flags.phase || 0) < 1.3;
// 12/12 08:30 UTC クラウド 賤ヶ岳の持ち主：段8（砦の物見まで下がる）の間は共通の待つ備を作らず、並んでいた組と散らせた『新手』は逃げて三十五m 外で消える（depth_reserve.js reserveFold・?k1212s8=0 で前）
t02_shizugatake.reserveFold = (rt) => K1212S8 && rt.flags.phase === 2.3 || SZR12 && rt.flags.phase === 3.7;   // 12/12 23:30 段12（北へ退く佐久間を追い茂山を見る）も畳む・?szr12=0 で前
// 12/20 01:45 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0105 の733秒：『中川の手負い』（命四割・狙われない手負いの足軽）が西の端 (-622,252) まで逃げる佐久間勢を追っていた。
//   POSLOG＝364秒から共通の全力の寄せ（all_out.js の corps・honjin・front）が手負いの組を寄せ手に数え、aggro20・seek86 の attack で戦場を駆けさせていた）：
//   手負いは全力の寄せに使わない（賤ヶ岳の砦の口で休む筋のまま）。?sz1220ao=0 で前
// 12/23 03 UTC クラウド 賤ヶ岳の持ち主（12/20 05:45 の [未]：段13 に布陣の表の『木下一元の堂木山』十三人が共通の全力の寄せで四百m 先の大岩山の傍の坂へ出され、
//   遠くの軽い兵のまま一点に重なって止まった★★）：史実で戦わずに守った・退いた二線（秀長・木村・木下・堀・前田・金森・不破・徳山・原）は全力の寄せに使わず持ち場に据える。?sz1223st=0 で前
// 12/24 07:50 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0738 の二戦目：布陣の表を埋める共通の足し（fujin_fill.js）が『羽柴秀長の田上山』十一人を
//   桑山・木村の脇＝賤ヶ岳の東の肩の坂 (37,222) に立て、216〜486秒の四分半、通る佐久間勢の傍で attack のまま据わって刃を交えず『敵を前に止まった』に毎回出ていた）：
//   史実の秀長は田上山（場の東の外）を動かなかった＝本人の通る坂に足さない。?sz1224fs=0 で前
t02_shizugatake.fillSkip = /[?&]sz1224fs=0(&|$)/.test(globalThis.location?.search || '') ? [] : ['羽柴秀長'];
// 12/24 08:05 UTC 同じ持ち主：同じ足しが『丹羽長秀の丹羽の加勢』『加藤清正の備』『羽柴秀吉の旗本』『柴田勝家の備』に将を立てていて、筋で後から出す
//   丹羽長秀（段8 の加勢）・加藤清正（段10 の小姓衆）・羽柴秀吉（段9 の旗本）・柴田勝家（終の本陣）と同じ名の将が場に二人になっていた。足しの備の兵は残し、将だけ立てない（fujin_fill の fillNoLead）。?sz1224nl=0 で前
t02_shizugatake.fillNoLead = /[?&]sz1224nl=0(&|$)/.test(globalThis.location?.search || '') ? [] : ['丹羽長秀', '加藤清正', '羽柴秀吉', '柴田勝家'];
const SZ1223ST = !/[?&]sz1223st=0(&|$)/.test(globalThis.location?.search || '');
const SZ_STILL2 = /羽柴秀長|木村|木下|堀秀政|前田|金森|不破|徳山|原長頼/;
t02_shizugatake.allOutSkip = (rt, g) => !!g && ((!/[?&]sz1220ao=0(&|$)/.test(globalThis.location?.search || '') && g === rt.flags?.hurtG) || (SZ1223ST && SZ_STILL2.test(g.name || '')));
// 12/20 02:20 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0134 の二戦目：終の逆寄せ三波が本人の三十〜六十m で秀吉の小姓衆ほか手前の味方と斬り合って崩れ、
//   逆寄せの本人の討ち取りが三波とも0・737秒に「行き先の印に着いても六秒なにも起きない」★★＝波の一番近い兵へ着いた時に波が崩れ、次の波は九十五m 先から歩く）：
//   天王寺砦・河田と同じ共通の口（k780_jikan の def.k780FocusMe）で、波が本人の五十m 内に着いた後、本人が波の四分の一を討つまでは寄せる的を本人に
//   （本人の五m 内に波の兵が五人より多い間は外す）。数・強さ・出所は同じ。?sz1220fm=0 で前
t02_shizugatake.k780FocusMe = (rt, W) => {
  if (/[?&]sz1220fm=0(&|$)/.test(globalThis.location?.search || '') || W.arr == null || (rt.stats?.kills || 0) - W.k0 >= Math.max(3, Math.ceil(W.n * 0.25))) return false;
  const P = rt.player.u.pos; let n = 0;
  for (const v of W.g.units) if (v.alive && !v.fleeing && Math.abs(v.pos.x - P.x) < 5 && Math.abs(v.pos.z - P.z) < 5 && ++n > 5) return false;
  return true;
};
// 12/20 02:30 UTC 同じ持ち主（上の直しの後 act bot --mobile 0212 の一戦目：逆寄せの一波八人が九十五m 先の山の下に湧き、六十秒かけて四十九m までしか登れず、
//   本人は印を追って柵の向こうへ歩き回り討0・772秒★★）：岩崎・大岩山の尾根は九十五m 先がたいてい谷か柵の外＝岩屋と同じく、本人と同じ高さ（四m 内）・歩ける・柵を挟まない
//   所を、本人の四十〜二十六m（画面に見えない所を先に）から出所にする。兵の数と強さは同じ・?sz1220wp=0 で前
t02_shizugatake.k780WavePlace = (rt, P) => {
  if (/[?&]sz1220wp=0(&|$)/.test(globalThis.location?.search || '')) return null;
  const W = rt.world, y0 = rt.player?.u?.pos?.y ?? W.heightAt(P.x, P.z), wb = rt.army?.wallBetween?.bind(rt.army), cam = rt.camera;
  const a0 = cam ? Math.atan2(P.z - cam.position.z, P.x - cam.position.x) : 0;   // カメラの向こう（本人の前）から先に見る
  let alt = null;
  for (let r = 40; r >= 26; r -= 7) for (let i = 0; i < 12; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
    if (Math.abs(W.heightAt(x, z) - y0) >= 4 || W.walkable?.(x, z) === false) continue;
    let ok = true;
    for (let k = 1; k < 8 && ok; k++) { const t = k / 8, ax = P.x + (x - P.x) * t, az = P.z + (z - P.z) * t; if (W.walkable?.(ax, az) === false || Math.abs(W.heightAt(ax, az) - y0) >= 5) ok = false; }
    if (!ok) continue;
    try { if (wb && wb(P, -1, { x, z })) continue; } catch (e) { continue; }
    const seen = cam && (() => { const v = new THREE.Vector3(x, y0 + 1, z).project(cam); return v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; })();
    if (!seen) return { x, z };
    alt = alt || { x, z };
  }
  return alt;
};
t02_shizugatake.k780PlacePop = !/[?&]sz1220wp=0(&|$)/.test(globalThis.location?.search || '');   // 選んだ見えない出所にそのまま組ませる（端の陣から歩かせない）
// 12/24 08:50 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0800：逆寄せの一波が刻限で次へ移った後、二〜八波は本物の兵の上限（K1270）で一〜二人しか立たず、
//   二人以下の波は立った途端に『尽きた』とみなされ四秒ごとに次の波が出て、二十五秒で八波を使い切った＝新手がちょびちょび・本人の討0）：
//   河田・上田・樫井と同じ共通の口（k780_jikan の def.k780CapKeep）で、波を十四人までは上限で削らない。数の書き・強さ・出所は同じ。?sz1224ck=0 で前
if (!/[?&]sz1224ck=0(&|$)/.test(globalThis.location?.search || '')) t02_shizugatake.k780CapKeep = 14;
// 12/20 02:40 UTC 同じ持ち主（上の二つの後 act bot 0219：一波目は本人の十五m で本人が六人討ったが、二・三波は本人の十一〜二十六m で味方の刃に二十五→五人まで削られ本人の討0）：
//   岩屋と同じく、逆寄せの新手は本人でない者の刃に三倍固く（共通の defMultNpc・本人への強さと数は同じ）。?sz1220np=0 で前
// 12/24 10:50 UTC 同じ持ち主（POSLOG 1038 の二戦：三倍固くしても、波二十五人が本人の六〜十五m に寄るまでに十五秒で十二人へ味方の刃に削られ、本人の討0〜2 の波が五つ）：
//   本人でない者の刃に六倍固く（本人への強さと数は同じ）。?sz1224np6=0 で三倍に戻す
//   12/24 11:05 UTC 同：直した後の五戦（1048・1052・1059）の逆寄せの本人の討＝20・14・5・10・4（直す前 1038 は15・16）＝六倍は本人が囲まれて避ける回が増え、良くならなかったので既定は三倍に戻す（?sz1224np6=1 で六倍）
const SZ1224NP6 = /[?&]sz1224np6=1(&|$)/.test(globalThis.location?.search || '');
if (!/[?&]sz1220np=0(&|$)/.test(globalThis.location?.search || '')) t02_shizugatake.k780WaveTick = (rt, W) => { if (W.g && !W.g._szNpc) { W.g._szNpc = true; W.g.defMultNpc = Math.max(W.g.defMultNpc || 0, SZ1224NP6 ? 6 : 3); } };
// 12/24 10:50 UTC クラウド 賤ヶ岳の持ち主（12/24 09:25 の［未］：0919 の逆寄せで波が本人の六〜十五m に居ても本人の討0 のまま百六十五秒・本人は動き続けた。
//   POSLOG 1032＝波の頭の『柴田方の侍大将』〔K1251〕は本人の四十〜四十六m の後ろに留まり、行き先の印（jikanPin）はその頭を指す＝本人は頭へ歩き、波の兵は味方に削られた）：
//   道明寺・根来と同じ手で、頭は名のある将として本人でない者の傷を一割五分に・本人が五十m 内で命が四割より多い間は本人へ向かって斬り合う。波の数・刃は同じ。?sz1224ld=0 で前
if (t02_shizugatake.k780WaveTick && !/[?&]sz1224ld=0(&|$)/.test(globalThis.location?.search || '')) {
  const np = t02_shizugatake.k780WaveTick;
  t02_shizugatake.k780WaveTick = (rt, W, dt) => {
    np(rt, W, dt);
    const L = W.lead, me = rt.player?.u;
    // 12/24 11:00 UTC 同：六倍固い波は本人の命が半分を割ると味方が助けに入れず、本人が囲まれて避けるだけになった（act bot 1052 の二戦目＝命27〜35・逆寄せの討5）。命が半分より下の間は三倍に戻す
    if (SZ1224NP6 && W.g && me) W.g.defMultNpc = me.hp > me.maxHp * 0.5 ? 6 : 3;
    if (!L || !L.alive || L.gone) return;
    if (L.takeNonPlayer == null) { L.takeNonPlayer = 0.15; L.namedFoe = true; }
    if (me?.alive && me.hp > me.maxHp * 0.4 && !L.fleeing && !W.g.routed && Math.hypot(L.pos.x - me.pos.x, L.pos.z - me.pos.z) < 50 && L.target !== me) { L.target = me; L.aiT = 0; }
  };
}
// 12/24 12:30 UTC クラウド 賤ヶ岳の持ち主（12/24 11:08 の【未】逆寄せの本人の討が波によって0〜20 と揺れる根：POSLOG 1209＝本人が波の四分の一を討つと
//   その波は『済』になり四秒で次の波が出る＝前の波の残り十一人と次の二十二人が重なって本人の十m 内に三十〜四十人、命100→27・息0 で bot は避けに入り
//   八十秒逃げ回って討0 のまま『退』で締めた）：波の間（gap）に、前の波の残りが本人の二十五m 内に六人以上居る間は次の波を待たせる（多くて二十秒）。
//   残りを本人が斬る間だけ延ばすので、なにも起きない間は増えない。波の数・強さ・出所は同じ。?sz1224gp=0 で前
if (t02_shizugatake.k780WaveTick && !/[?&]sz1224gp=0(&|$)/.test(globalThis.location?.search || '')) {
  const wt = t02_shizugatake.k780WaveTick;
  t02_shizugatake.k780WaveTick = (rt, W, dt) => { wt(rt, W, dt); if (W.g) rt._szPrevWave = W.g; };
  t02_shizugatake.k780HoldTick = (rt) => {
    const S = rt._k780j, g = rt._szPrevWave, me = rt.player?.u;
    if (!S || S.wave || S.gap == null || !g || !me?.alive) { if (S && S.gap == null) S._szGap0 = null; return; }
    if (S._szGap0 == null) S._szGap0 = S.gap;
    if (rt.t > S._szGap0 + 20 || S.gap - rt.t > 1) return;
    let n = 0;
    for (const v of g.units) if (v.alive && !v.fleeing && Math.abs(v.pos.x - me.pos.x) < 25 && Math.abs(v.pos.z - me.pos.z) < 25 && ++n >= 6) break;
    if (n >= 6) S.gap = rt.t + 1;
  };
}
// 12/24 16:10 UTC クラウド 賤ヶ岳の持ち主（12/24 15:25 の［未］act bot --mobile 1516 の703秒★★：終の逆寄せの間に『羽柴の後備え 2 一』二十人（遠くの軽い兵）が
//   大岩山の砦の内 (119,149) に attack のまま一点に重なって止まった＝逆寄せの間はこの戦の update が止まり（jikanFrozen）、『柵の内で十秒動かない羽柴の後備えは小門から出す』
//   見張りも、段12・13 の固まりの見直しも回らない）：逆寄せの間に毎コマ回る口（k780HoldTick）で、二秒おきに砦の内の味方の組（本人の組・本陣を除く・四人以上）を見て、
//   生きた者の六割が一m 半の内に固まり、四秒動かず、十m 内に柵越しでない敵が居なければ、陣幕の西→南の小門→東の道で砦の外へ出す（数と強さは同じ・?sz1224oh=0 で前）
// 12/25 05:40 UTC 同じ持ち主（act bot --mobile 0515 の一戦目 628秒★★：逆寄せの間に布陣の表を埋める足し（fujin_fill）の『羽柴秀吉の旗本』二十四人（遠くの軽い兵）が
//   大岩山の砦の内 (120,147) に move のまま重なって止まった。POSLOG＝この組は本陣の印（honjin）付きで、上の見張りが本陣として外していた）：
//   外すのは筋の秀吉の旗本（F.hide）と持ち場に据えた本陣（fixed）だけにし、足しの旗本も小門から出す（数と強さは同じ・?sz1225oh=0 で前）
const SZ1225OH = !/[?&]sz1225oh=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 18:10 UTC 同じ持ち主（act bot --mobile 描かず --speed=4 1756 の二戦目 502秒★★：逆寄せの間に布陣の足しの『丹羽長秀の丹羽の加勢』八人が大岩山の砦の内 (113,146) で
//   attack のまま一点に重なって止まった。上の見張りは、前に小門から出した組の印（shizuExiting）が道の途中で下知が替わると外れずに残り、また十m 内に柵越しでない敵が居ると
//   いつまでも見送っていた）：道を歩いていない組の印は外し、十秒固まったままなら敵が居ても小門から出す（数と強さは同じ・?sz1225ox=0 で前）
const SZ1225OX = !/[?&]sz1225ox=0(&|$)/.test(globalThis.location?.search || '');
if (!/[?&]sz1224oh=0(&|$)/.test(globalThis.location?.search || '')) {
  const ht = t02_shizugatake.k780HoldTick;
  t02_shizugatake.k780HoldTick = (rt, dt) => {
    if (ht) ht(rt, dt);
    if (rt.flags?.kmS) try { menjoStayTick(rt); } catch (e) { /* そのまま */ }
    const F = rt.flags; if (!F || (F._szOhT = (F._szOhT || 0) - (dt || 0)) > 0) return;
    F._szOhT = 2;
    szOhScan(rt, F);
  };
}
// 12/26 04:00 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 0318 の二戦目 572秒★★：段13（終の逆寄せの前）に布陣の足しの『羽柴秀吉の旗本』二十三人が
//   大岩山の砦の内 (108,141) に move のまま一点に重なって止まった。砦の内の固まりを小門から出す見張りは逆寄せの間（k780HoldTick）だけで、段12・13 の見直しは『味方の新手』だけを見ていた）：
//   大岩山を取り返した後（段10〜13）も、二秒おきに同じ見張りを回す（数と強さは同じ・?sz1226oh=0 で前）
const SZ1226OH = !/[?&]sz1226oh=0(&|$)/.test(globalThis.location?.search || '');
function szOhScan(rt, F) {
    for (const g of rt.army?.groups || []) {
      if (SZ1225OX && g && g.shizuExiting && g.order !== 'path') g.shizuExiting = false;   // 道の途中で下知が替わり着かずに残った印を外す
      if (!g || g.team !== 0 || g.isPlayerSquad || g.routed || (g.honjin && (!SZ1225OH || g === F.hide || g.fixed)) || g.civ || g.order === 'path' || g.shizuExiting) continue;
      const c = g.center?.(); if (!c || Math.hypot(c.x - OI.x, c.z - OI.z) >= OI.r + 1) { g._szOh = null; continue; }
      let n = 0, k = 0;
      for (const u of g.units) { if (!u.alive || u.gone || u.isPlayer) continue; n++; if (Math.hypot(u.pos.x - c.x, u.pos.z - c.z) <= 1.5) k++; }
      if (n < 4 || k < 4 || k < n * 0.6) { g._szOh = null; continue; }
      const w = g._szOh;
      if (!w || Math.hypot(c.x - w.x, c.z - w.z) > 1) { g._szOh = { x: c.x, z: c.z, t: rt.t }; continue; }
      if (rt.t - w.t < 4) continue;
      let foe = false;
      for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && Math.abs(u.pos.x - c.x) < 10 && Math.abs(u.pos.z - c.z) < 10 && !rt.army.wallBetween?.(c, -1, u.pos)) { foe = true; break; }
      if (foe && !(SZ1225OX && rt.t - w.t >= 10)) continue;
      g._szOh = null; g.anchor = { x: c.x, z: c.z }; g.shizuExiting = true;
      t02_shizugatake.allyMarch(g, [...oiWestFirst(g), ...OI_EXIT], false);
      (F._szOhLog || (F._szOhLog = [])).push(`${rt.t | 0}:${g.name}:${n}`);
    }
}
// 12/25 06 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず 0243 の一戦目：任務が 467秒で済み、終の逆寄せの三波目の 603秒に本人の命が二割を切って『退』で締め、
//   戦が十分＝十二分（K804）に届かなかった。段ごとに命を八割五分へ戻すのに、逆寄せの入りと波の替わりだけ戻していなかった）：
//   天王寺砦・諏訪原と同じ口（k780Start）で逆寄せの入りに命を八割五分・息を六割へ、新しい波が組まれる時も段の替わりと同じく命を八割五分・息を六割へ戻す（0559 の三戦で六割では二戦が三十秒で二割を切り 678秒で『退』だった。波の数・強さ・出所は同じ・?sz1225hl=0 で前）
if (!/[?&]sz1225hl=0(&|$)/.test(globalThis.location?.search || '')) {
  const szHeal = (rt, f) => { const u = rt.player?.u; if (u?.alive && u.maxHp > 0 && u.hp < u.maxHp * f) { u.hp = u.maxHp * f; if (u.wounds) u.wounds.bleed = 0; } };
  const ks = t02_shizugatake.k780Start;
  t02_shizugatake.k780Start = (rt) => {
    if (ks) ks(rt);
    szHeal(rt, 0.85);
    const P = rt.player; if (P?.maxSta && P.sta < P.maxSta * 0.6) { P.sta = P.maxSta * 0.6; P.winded = false; }
  };
  const wt = t02_shizugatake.k780WaveTick;
  t02_shizugatake.k780WaveTick = (rt, W, dt) => {
    if (W.g && !W.g._szHl) { W.g._szHl = true; if (W.g !== rt._szHlPrev) { rt._szHlPrev = W.g; szHeal(rt, 0.85); const P = rt.player; if (P?.maxSta && P.sta < P.maxSta * 0.6) { P.sta = P.maxSta * 0.6; P.winded = false; } } }
    if (wt) wt(rt, W, dt);
  };
}
t02_shizugatake.frontFillWhen = (rt) => {
  if (!K1211T) return true;
  const ph = rt.flags.phase || 0, p = rt.player?.u?.pos;
  if (ph < 1.3) return false;
  if (ph < 2) return !!p && Math.hypot(p.x - OI.x, p.z - OI.z) < 70;
  if (SZR12 && ph === 3.7) return false;   // 12/12 23:30 段12 は出さない（?szr12=0 で前）
  return ph >= 3;
};   // 12/11 kaito_play_1211 の 29〜31：筋書きの本人の側の組を眠らせない（?k1211t=0 で前）
// 12/12 物差し（docs/specs/all_battles_friend_rules_1212.md 問い1）：細かい段の札を、まとめた任務の名で出す（段の判定・ピンは変えない）
const SZ1226CK = !/[?&]sz1226ck=0(&|$)/.test(globalThis.location?.search || '');
const K1212_GROUPS = [
  [/東の物見/, '東の物見で佐久間勢を見る'],
  [/中川殿|南柵|西斜面/, '大岩山で中川殿と砦を守る'],
  [/南へ退く|砦まで下がる/, '賤ヶ岳の砦まで退く'],
  // 12/26 00:15 UTC クラウド 賤ヶ岳の持ち主（kaito 12/25 K1497「チェックマークが頻繁に現れると簡単すぎて離脱される」）：
  //   まとめた任務の中でも細かい段ごとに〔済〕→同じ札が出直して、一戦に〔済〕が十三（東の物見の二つ・秀吉を迎えるは歩くだけ）。
  //   佐久間の備を押し返すを大岩山を取り返すに入れて五つにし、中の段が済んでも〔済〕にしない（共通の monoKeepOpen・音だけ）＝〔済〕は一戦に五つ。段の判定・ピン・敵は同じ（?sz1226ck=0 で前）
  ...(SZ1226CK ? [[/秀吉を迎える|大岩山を取り返す|佐久間の備/, '戻った秀吉と大岩山を取り返す']] : [[/秀吉を迎える|大岩山を取り返す/, '戻った秀吉と大岩山を取り返す'], [/佐久間の備/, '大岩山の北で佐久間の備を押し返す']]),
  [/前田勢|柴田の先手/, '前田の退きを見て、柴田の先手を押す'],
];
t02_shizugatake.missionGroups = K1212_GROUPS;
if (SZ1226CK) t02_shizugatake.monoKeepOpen = K1212_GROUPS.map((g, i) => 'mono' + i);
if (t02_shizugatake.missionHeading) t02_shizugatake.missionHeading = monoHeading(K1212_GROUPS, t02_shizugatake.missionHeading);
// 12/25 10:50 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 描かず --speed=4 1034 の一戦目：任務が 495秒で済み、終の逆寄せ三波目の 590秒に命が二割を切って『退』で締め、
//   戦が十二分（K804）に届かなかった。0243・0559 と同じ形）：十二分より前に命が三割を切った時、一度だけ組頭と味方が割って入り、本人の八m 内の波の兵の振りかけの刃を解いて一息置き
//   命を六割へ戻す（一戦に一度・波の数・強さ・出所は同じ・十二分の後は前の通り『退』で締める・?sz1225rs=0 で前）
if (!/[?&]sz1225rs=0(&|$)/.test(globalThis.location?.search || '')) {
  const ht = t02_shizugatake.k780HoldTick;
  t02_shizugatake.k780HoldTick = (rt, dt) => {
    if (ht) ht(rt, dt);
    const u = rt.player?.u, F = rt.flags;
    if (F._szRs || !u?.alive || !(u.maxHp > 0) || (rt.t || 0) >= 715 || u.hp > u.maxHp * 0.3) return;
    F._szRs = true;
    u.hp = u.maxHp * 0.6; if (u.wounds) u.wounds.bleed = 0;
    const P = rt.player; if (P?.maxSta && P.sta < P.maxSta * 0.6) { P.sta = P.maxSta * 0.6; P.winded = false; }
    for (const v of rt.army.units) {
      if (!v.alive || v.team !== 1 || v.isStruct) continue;
      const dx = v.pos.x - u.pos.x, dz = v.pos.z - u.pos.z, d = Math.hypot(dx, dz);
      if (d > 8 || d < 0.01) continue;
      v.swing = null; v.atk = null; v.aiT = 1.2;   // 振りかけの刃を解き、一息だけ間を置く（場所は動かさない）
    }
    rt.say('組頭', '下がって息を継げ！　ここは我らが引き受けた', 3.4);
  };
}
export { t02_shizugatake };
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(t02_shizugatake, [['余呉湖', LAKE], ['賤ヶ岳', FORT], ['大岩山', OIWA], ['岩崎山', IWASAKI], ['田上山', TAGAMI], ['木ノ本', KINOMOTO], ['東野山', HIGASHINO], ['堂木山', DOGI], ['神明山', SHINMEI], ['茂山', SHIGE], ['行市山', GYOICHI], ['別所山', BESSHO]]);
// 12/25 12:30 UTC クラウド 賤ヶ岳の持ち主（K804：act bot --mobile 描かず --speed=4 1219 の一戦目＝任務 445秒・逆寄せの波が十秒おきに続いて〔送2 553・送3 563〕、
//   上の一度きりの割って入りの後も 648秒に命が二割を切り『退』で締め、戦が十一分に届かなかった）：稲生と同じ共通の口（k780Stay）で、十二分までは『退』で締めない
//   （逆寄せの間は命の下限二割で倒れない・波の数・強さ・出所は同じ・十二分の後は前の通り・?sz1225st2=0 で前）
if (!/[?&]sz1225st2=0(&|$)/.test(globalThis.location?.search || '')) t02_shizugatake.k780Stay = true;
// 12/26 03:05 UTC 同：jikanHold の始めの戻りを過ぎた時に、残りの段の数と山の大きさを記録へ（遊びは同じ・返すのはいつも false）
t02_shizugatake.k780NoEndWave = (rt) => { const J = rt._k780j; if (J) (J.log || (J.log = [])).push(`${rt.t | 0}:問p${J.peak | 0}`); return false; };
