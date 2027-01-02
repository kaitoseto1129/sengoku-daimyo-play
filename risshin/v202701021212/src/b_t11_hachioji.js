// ======================================================================
// 豊臣編 11　八王子城の戦い（天正十八年 1590・六月二十三日の夜明け前）　激しい山城攻め
// 筋書きの正：docs/chapter2_toyotomi.md の「11. 八王子城の戦い」
// 城主の北条氏照は小田原に籠もり、城は城代の横地監物らと数千（女や子も多い）で守る。
// 前田利家・上杉景勝らおよそ一万五千が、霧の夜明け前に大手と搦手から攻め、一日で落とした。
// 主人公は城主として前田勢と大手から攻める。
// 段：①山下曲輪で近藤出羽守の組を討つ ②曳橋で、御主殿から打って出た北条勢を迎え撃つ ③退く敵に続き冠木門へ駆け込む（付け入り。docs/kaito_refs_1103 の山中城の型）
//     ④金子丸・高丸・小宮曲輪を落とす ⑤本丸で中山勘解由を討つ。手本と布陣・兵数は docs/battle_refs/t11_hachioji.md
// 経過時間だけでは敗北にせず、本人が中山を討ち、落城の終幕まで進める。
// 向き：北が -z、東が +x。東の城山川の谷（大手）から西へ攻め入り、川の北の御主殿、そこから北西の尾根を深沢山の本丸へ登る。
// 縄張りは castle_plan.js（曲輪・虎口・塀）、段は b_depth.js。曲輪の寸法は実の半分ほどに縮め、高さも縮めた。
// 国土地理院の標高：tools/dem.mjs の hachioji（asset_dem_hachioji.js）。山の外側の起伏に混ぜる。
// ======================================================================
import { HB, HB_HALF } from './t11_hachioji/wide.js';   // 12/09 クラウドわ K834：城は絵図のまま、東の谷の下（寄せ口・後備え）だけ伸ばす（?k824=0 で前）
import { fujinRealN } from './fujin_layout.js';
import { viaGoal } from './michi_via.js';   // 12/26 金の▼を木戸・曲がり角へ（?michi2=0 で前）
import { inFrameSpot } from './spawn_sight.js';
import { pickSpot, terrainHides, FOOT, NEAR_MIN } from './t11_hachioji/unseen.js';
import { T11_PATH, routePick } from './t11_hachioji/via_nodes.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { isTouch as IMAC_TOUCH } from './touch.js';
import * as THREE from 'three';
import { useTerrain, BATTLE_ASSETS, assetsForBattle } from './asset_manifest.js';
import { demRelief } from './dem.js';
import { TOYO_MAEDA_KACCHU } from './kacchu_data.js';
import { nobori, jinmaku, kagaribi, ishigaki, kabukimon, solidSeg, farFireDots, castleStoneMat, palisade } from './props.js';
import { goten } from './castle_parts.js';
import { nakaRoomAt } from './naka.js';
import { farSight } from './far_sight.js';
import { RANKS } from './state.js';
import { STAGES } from './stages.js';
import { sfx } from './audio.js';
import { revealName } from './battle_intel.js';
import { addTaba, patchGunCover, tickTabas } from './taketaba.js';
import { makeRockTraps } from './siege_rocks.js';
import { rainVolley } from './arrow_rain.js';
import { nm, prewarmSteps } from './bhelp.js';
import { REALCAP_Q } from './device_tier.js';
import { allyGroup, enemyGroup, SH, shSide, sideDepth } from './t11_hachioji/side.js';   // K661：側の入れ替え（h08 北条編）
import { distToPolyline } from './world.js';
import { heightOf, buildCastlePlan, buildCastlePlanSteps, rectPoly } from './castle_plan.js';
import { addRamp, addWall } from './floors.js';
import * as DP from './b_depth.js';
import { depthStart, depthTick, depthBot, depthCheckpointStep, depthResumeSteps } from './b_depth.js';
import { withGuard } from './toyo_bot.js';
import { isEn, addEn } from './i18n.js';
import { askThen } from './b_opening.js';
// K516 英語の時だけ八王子の字の表を読む（日本語の時は読まない・重さ0）
if (isEn()) import('./i18n_hachioji.js').then((m) => addEn(m.default)).catch(() => {});
// 15分の構成（kaito 11/8 夜・docs/toyo15_plan_1108.md の 14）で足した段。中身は t11_hachioji/ に一段一ファイル
import * as sanroku from './t11_hachioji/sanroku.js';     // 始め：霧の谷を大手の木戸へ（伏兵・搦手の鬨・別の戦場の知らせ）
import * as sakamichi from './t11_hachioji/sakamichi.js'; // 御主殿の裏から尾根の急な坂を金子丸の下へ
import { jikanBefore } from './k780_jikan.js';
import * as rakujo from './t11_hachioji/rakujo.js';       // 終幕：本丸の最後の城兵・落城の重い余韻
import { retreat, live } from './t11_hachioji/retreat.js';
import { jikanOn as t11JikanOn, jikanPin as t11JikanPin } from './k780_jikan.js';

const HAS_DEM = false;   // asset_dem_hachioji.js は素材の枝で入れる（本体では置かない）
let dem = null;
if (HAS_DEM) {
  BATTLE_ASSETS.t11_hachioji = Object.freeze([...assetsForBattle('t11_hachioji'), 'dem_hachioji']);
  useTerrain('dem_hachioji', (data) => { dem = data; });
}

// ---- 場所（ゲームの座標） ----
const START = HB.fw(182, 55);          // 前田勢の寄せ口（城山川の谷の下）。大手と寄せ口を谷の上へ詰め、始めの25秒に曳橋・石段・御主殿が霧の中に見えるように
const OTE = { x: 120, z: 52 };            // 山下曲輪
const BRIDGE_S = { x: 82, z: 36 };        // 曳橋の南の袂
const BRIDGE_N = { x: 80, z: 19 };        // 曳橋の北の袂（石段の下）
const LANDING = { x: 80, z: 9 };          // 石段の踊り場（ここで直角に西へ折れる。発掘で戻された御主殿の虎口の形）
const KOGUCHI = { x: 63, z: 4 };          // 御主殿の虎口（石段の上）
const GOSHU = { x: 40, z: -3 };           // 御主殿
const KANEKO = { x: 72, z: -46 };         // 金子丸
const TAKA = { x: 25, z: -80 };           // 高丸
const MATSUKI = { x: -25, z: -105 };      // 小宮曲輪
const HON = { x: -81, z: -136 };          // 本丸（深沢山の頂）
const KARAMETE = { x: -70, z: -60 };      // 搦手から上杉勢が出てくる所
// 搦手の間道：北の水の手から尾根の北の脇を登り、小宮曲輪の裏（北西）へ出る。大手の道（ROUTE）とは交わらない
const KARAMETE_PATH = [[-70, -60], [-66, -78], [-56, -96], [-46, -112], [-38, -110], [-31, -108]];
// 柵の外から曲輪の中央を直接狙うと開口を外れる。搦手の隊も小宮曲輪の西口を出て、本丸の口から入る。
const KARAMETE_HON_PATH = [[-38, -110], [-44, -116], [-50, -128], [-60, -130], [-66, -134], [-76, -140]];
const K1225T11GT_OFF = typeof location !== 'undefined' && /[?&]k1225t11gt=0\b/.test(location.search || '');
// 横地監物は西の脱出口から詰城へ落ちる。柵の開口と退く道の始点をそろえる。
const YOKOCHI_PATH = [[-96, -144], [-100, -148], [-114, -156], [-124, -166], [-128, -182]];

// 大手の道：谷を西へ、曳橋で川を北へ渡り、石段を御主殿の虎口へ。そこから尾根の曲輪を一つずつ本丸へ
// 11/18 18時 クラウド持ち主：虎口 (63,4) から坂 (70,-8) へ真っすぐだと上の段の南西の角の石垣に当たり、坂の段で本人が (66,3) に三十秒止まった（描かずの通し）。石垣と御主殿の石垣の間の通り (62,-5) を挟む
const ROUTE = [
  HB.fp([230, 56]), [START.x, START.z], HB.fp([150, 52]), [133, 52], [108, 52], [101, 50], [95, 42], [BRIDGE_S.x, BRIDGE_S.z], [BRIDGE_N.x, BRIDGE_N.z],
  [LANDING.x, LANDING.z], [KOGUCHI.x, KOGUCHI.z], [62, -5], [70, -8], [72, -34], [KANEKO.x, KANEKO.z], [66, -58], [50, -68], [44, -75], [38, -76], [TAKA.x, TAKA.z],
  [18, -92], [17, -98], [4, -99], [-12, -104], [MATSUKI.x, MATSUKI.z], [-38, -110], [-52, -122], [-66, -134], [HON.x, HON.z],
];
// 尾根の背（x, z, 高さ）：曲輪の段の高さと、間の坂
const SPINE = [
  [KOGUCHI.x, KOGUCHI.z, 15], [70, -8, 20], [72, -34, 30], [72, -46, 30], [66, -58, 30], [38, -76, 42], [25, -80, 42], [18, -92, 42],
  [-12, -104, 54], [-25, -105, 54], [-38, -110, 54], [-66, -134, 66], [-81, -136, 66], [-122, -160, 62],
];
// 虎口の二つの段の縁（西への石段の南と北）
const TORA_A = (x) => 6.8 + (x - 64) * 0.25;
const TORA_B = (x) => 1.5 + (x - 64) * 0.25;
const GOSHU_ARM = [[KOGUCHI.x, KOGUCHI.z, 15], [GOSHU.x, GOSHU.z, 15], [18, -12, 16]];
// 城山川（東へ流れる）
const RIVER = [];
for (let x = -10; x <= 275; x += 15) RIVER.push(HB.fp([x, 27 + 3 * Math.sin(x * 0.035)]));   // 12/09 K834：谷の下は伸ばした所（形の式は前の物差し）

const HOJO = { armor: 0x2e2a24, lace: 0x8a7a3a, flag: 'hojo' };
// 段の並び（b_depth の段の番）。番の数を直に書かず、名で引く（段を足しても番がずれない）
const ORDER = ['sanroku', 'ote', 'bridge', 'sally', 'goshu', 'sakamichi', 'kaneko', 'taka', 'matsuki', 'hon', 'naka', 'rakujo'];
const IX = Object.fromEntries(ORDER.map((k, i) => [k, i]));
const MAEDA = { flag: 'maeda' };
const UESUGI = { flag: 'uesugi' };
const dress = (list, lk) => list.map((s) => ({ ...s, o: { ...lk, ...(s.o || {}) } }));
// 01/01 雲C6 K1756-112 の残り（文句 4・8・32）。?k1756c6=0 で前
const K1756C6 = !/[?&]k1756c6=0(&|$)/.test(globalThis.location?.search || '');
// 文句 4「先手の大道寺の手が見えない」：大道寺政繁と足軽の六人の背の旗を大道寺の家紋の揚羽蝶に（人数は同じ）
const DAIDOJI = K1756C6 ? { flag: 'ageha' } : {};
// 文句 8「籠った女や子の姿が無い」：御主殿の奥に里の女・子・年寄り（兵の名簿と当たりには入らない共通の民・近づく兵から逃げる）
const PEOPLE_BANDS = [
  { x: 25, z: 7, kinds: ['woman', 'woman', 'child', 'elder'] },
  { x: 31, z: 10, kinds: ['woman', 'child', 'child'] },
];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// 12/31 20 UTC クラウドせ K1756-112 文句9「御主殿を取った後も滝そのものが見えない」：御主殿の南の城山川に滝を置く。
//   滝口（x34）より上手の谷の底を四m 上げて岩の段にし（下手は前のまま＝水が上り坂を流れない）、落ち水の板と滝壺の泡を一つずつ置く。?k1231taki=0 で前
const TAKI = { x: 34, rise: 4 };
const TAKI_ON = !(typeof location !== 'undefined' && /[?&]k1231taki=0\b/.test(location.search));
const takiZ = (x) => 27 + 3 * Math.sin(x * 0.035);
function takiRise(x, z) {
  if (x > TAKI.x + 0.5 || z < 12 || x < 4) return 0;
  const s = clamp01((x - (TAKI.x - 2)) / 2.5);
  return TAKI.rise * (1 - s * s * (3 - 2 * s)) * clamp01((z - 12) / 6);
}

// 折れ線（高さ付き）への最も近い所：{ d, h }
const SP_OUT = { d: 0, h: 0 };
function spineAt(line, x, z) {
  let best = Infinity, bh = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az, ah] = line[i], [bx, bz, bh2] = line[i + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; bh = ah + (bh2 - ah) * t; }
  }
  SP_OUT.d = best; SP_OUT.h = bh;
  return SP_OUT;
}

// 御主殿の滝：落ち水の板（二段に反る）・滝壺の泡・滝口の岩。三つの描きで、毎コマの仕事は絵の筋をずらすだけ
function buildTaki(rt, W) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128;
  const g = cv.getContext('2d');
  let sd = 7; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  // 縦の筋だけ（地の色は塗らない＝筋の間から岩が透ける）。左右の縁は薄く（板の四角い縁を見せない）
  for (let i = 0; i < 150; i++) { const x = R() * 64, e = Math.min(1, Math.min(x, 64 - x) / 14); g.fillStyle = `rgba(232,238,236,${(0.12 + R() * 0.5) * e})`; g.fillRect(x, R() * 128, 0.6 + R() * 1.8, 10 + R() * 60); }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping;
  const zc = takiZ(TAKI.x), x0 = TAKI.x - 2.4, x1 = TAKI.x + 1.6, hw = 3.4;
  const yTop = W.heightAt(x0 - 1.5, zc) + 1.0, yBot = W.heightAt(x1 + 1.5, zc) + 1.0;
  // 板：滝口で前へ張り出し、下で滝壺へ落ちる（三列）
  const geo = new THREE.BufferGeometry(), pos = [], uv = [], idx = [];
  const rows = [[x0, yTop + 0.05, 0], [x0 + 1.1, yTop - 0.35, 0.25], [x1 - 0.2, (yTop + yBot) / 2 - 0.4, 0.6], [x1 + 0.4, yBot + 0.1, 1]];
  rows.forEach(([x, y, v], r) => { for (const k of [-1, 1]) { pos.push(x, y, zc + k * hw * (1 - 0.12 * v)); uv.push(k < 0 ? 0 : 1, 1 - v); } if (r) { const a = (r - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });   // 月と霧の明るさを受ける（夜に光る板にしない）
  const sheet = new THREE.Mesh(geo, mat); sheet.renderOrder = 2; sheet.matrixAutoUpdate = false; rt.scene.add(sheet);
  // 滝壺の泡：白い輪（同じ絵を寝かせる）
  const foam = new THREE.Mesh(new THREE.RingGeometry(0.6, 4.2, 18, 1), new THREE.MeshLambertMaterial({ map: tex, transparent: true, opacity: 0.8, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(x1 + 1.6, yBot + 0.12, zc); foam.renderOrder = 2; foam.updateMatrix(); foam.matrixAutoUpdate = false; rt.scene.add(foam);
  // 滝壺の両の岸の岩（一つの描き）。段の斜面には置かない（宙に浮いて見える）＝滝壺より下手の平らな所だけ
  const rocks = [[x1 + 2.0, -hw - 1.6, 1.6], [x1 + 2.4, hw + 1.8, 1.8], [x1 + 4.2, -hw - 0.6, 1.0], [x1 + 4.6, hw + 0.4, 0.8]];
  const rm = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), castleStoneMat(), rocks.length), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  rocks.forEach(([x, dz, r], i) => { e.set(R() * 3, R() * 3, R() * 3); q.setFromEuler(e); sc.set(r * 1.3, r, r * 1.1); ps.set(x, W.heightAt(x, zc + dz) + r * 0.25, zc + dz); rm.setMatrixAt(i, mm.compose(ps, q, sc)); });
  rm.castShadow = false; rm.receiveShadow = true; rt.scene.add(rm);
  return tex;
}

// ---- 地形：谷の底・南の山・尾根（深沢山へ）。手で描いた形に、国土地理院の起伏を外側だけ足す ----
const K1231TA = !/[?&]k1231ta=0(&|$)/.test(globalThis.location?.search || '');   // 12/31 クラウドせ 大手の谷の両脇の尾根（?k1231ta=0 で前）
const K1231HON = !/[?&]k1231hon=0(&|$)/.test(globalThis.location?.search || '');   // 12/31 16 UTC クラウドせ 本丸を狭い頂に（?k1231hon=0 で前）
function base(x, z) {
  // 谷の底は西（上流）ほど高い。南と西は山
  let h = 2 + 0.035 * Math.max(0, 230 - x);
  h += 0.45 * Math.max(0, z - 72) + 0.5 * Math.max(0, 10 - x) * clamp01((z + 10) / 20);
  // 尾根：背の高さから、横へ 8m を越えると急に落ちる
  let s = spineAt(SPINE, x, z);
  h = Math.max(h, s.h - 0.55 * Math.max(0, s.d - 8));
  s = spineAt(GOSHU_ARM, x, z);
  h = Math.max(h, s.h - 0.5 * Math.max(0, s.d - 10));
  // 御主殿の虎口：折れる石段を挟む二つの平らな段（縁は石垣で留める。bridgeAndSteps）
  if (x > 64 && x < 77 && z < 20 && z > TORA_A(x)) h = 15;
  if (x > 64 && x < 82 && z > -4 && z < TORA_B(x)) h = 17.5;
  // 12/31 16 UTC クラウドせ K1756-112 文句6「本丸が見渡すかぎりの広い平地で山の頂に見えない」：本丸の柵（30×28m）の外も、
  //   尾根の背から八m は同じ高さで、その先も一m に〇・五五m しか落ちず、頂の六十m 内に床から四m 内の平らな所が約千八百㎡あった→
  //   本丸の柵の二m 外から、尾根の道・西の脱出口（横地の落ち道）・搦手の道の六m 外だけを一m に〇・九m 下げる（頂から五十m で尽きる・最大二十m）。
  //   本丸の床・口・道は差0。?k1231hon=0 で前
  if (K1231HON) {
    const hd = Math.hypot(x - HON.x, z - HON.z);
    if (hd < 70) {
      const dr = Math.hypot(Math.max(0, -96 - x, x + 66), Math.max(0, -150 - z, z + 122));
      if (dr > 2) {
        const sd = Math.min(spineAt(SPINE, x, z).d, spineAt(YOKOCHI_PATH, x, z).d, spineAt(KARAMETE_HON_PATH, x, z).d);
        const cut = Math.min(dr - 2, sd - 6);
        if (cut > 0) h -= clamp01((70 - hd) / 20) * Math.min(20, 0.9 * cut);
      }
    }
  }
  // 本丸の西の大堀切（詰城との間で尾根を断つ。V の字の底）
  const hk = Math.abs((x + 106) * 0.86 + (z + 151) * 0.51);
  if (hk < 7 && Math.abs((x + 106) * 0.51 - (z + 151) * 0.86) < 22) h -= 7 * (1 - hk / 7);
  // 障子堀（北条の堀の作り）：堀切の底に、堀を横切る畝を六mごとに残す（幅は約 1.4m・底の浅い所だけ）
  if (hk < 3.2) {
    const u = (x + 106) * 0.51 - (z + 151) * 0.86;
    if (Math.abs(u) < 18) { const sj = Math.abs(u / 6 - Math.round(u / 6)) * 6; h += 2.2 * clamp01((1.1 - sj) / 0.5) * clamp01((3.2 - hk) / 1.2); }
  }
  // 12/31 クラウドせ K1756-112 文句3「大手の道が広い平らな草原で両側に山も谷も見えない」：城山川の谷の下（山下曲輪の東〜寄せ口）の
  //   北は川の北から真っ平らで、南も二十m 先からゆるい登りだけだった→北の川の向こう（z<18＝川の北の岸・x 88〜160）に杉の尾根を、南は z>76 から急に上げる。
  //   道・川・曳橋・山下曲輪・寄せ口の陣・谷を東から歩いて入る道（229,4→203,29）・伏兵（164,70）・南の新手の口（138,78）は差0〜1m。?k1231ta=0 で前
  if (K1231TA && x > 88 && x < 215) {
    const w = clamp01((x - 88) / 14) * clamp01((215 - x) / 20);
    const dn = Math.max(0, 18 - z), ds = Math.max(0, z - 76);
    const wn = clamp01((x - 88) / 14) * clamp01((160 - x) / 18);   // 北は前田の二陣・予備の野（x≧170・fujin_layout.js の hcM4・hcM8）の手前で尽きる
    if (dn > 0) h += wn * (Math.min(34, dn * 1.2) + 3 * clamp01(dn / 20) * Math.sin(x * 0.07 + 1.3));
    if (ds > 0) h += w * Math.min(24, ds * 0.6);
  }
  // 北の奥の山
  h += 0.3 * Math.max(0, -z - 165);
  h += 0.35 * Math.sin(x * 0.045 + 0.4) * Math.cos(z * 0.05) + 0.2 * Math.sin(z * 0.08 - x * 0.03);
  if (TAKI_ON) h += takiRise(x, z);
  if (dem) h += demRelief(dem, x, z, { xy: 1, cx: 40, cz: -40, inner: 200, fade: 60, scale: 0.06 });
  return h;
}

// ---- 縄張り：山下曲輪・御主殿（石垣）・金子丸・高丸・小宮曲輪・本丸 ----
// 御主殿は主殿と会所の館（長屋・馬屋の並ぶ二の丸の作りにしない）。山の曲輪は土の城：砂利の平場・長屋・櫓の並びを置かず、本丸も土塁に柵（11/8 critic60）
const PLAN = {
  mon: 'hojo', name: '八王子城', type: 'yama', year: 1590, gateSlope: 7, lifeNoFlags: true,
  stoneHei: 'ita',    // 12/31 K1756-112 文句15：御主殿の石垣の上の塀は漆喰と瓦でなく板塀（castle_plan.js itaHei・?k1231hei=0 で前）
  stoneSolid: true,   // 御主殿の石垣と天端の塀も、冠木門の開口以外からは通り抜けさせない。
  // 通し確認の終盤で、切岸をまたいだ逆茂木が宙に斜めに伸びていた。枝先までの足場が緩い所だけに置く。
  sakamogiMaxRise: 0.8,
  continuousEdges: true,   // 11/8 critic60（八1）：曲輪の縁の外で地面が段に落ち、盛り土の斜面が平たい大きな三角の面に見えた。縁から切岸へ続けて下ろす
  kuruwa: [
    { id: 'ote', name: '山下曲輪', level: 5.9, wall: 'saku', kind: 'san', poly: rectPoly(108, 133, 40, 64), gapAt: [[133, 52], [108, 52]], gapW: 10, floor: false },   // 11/9 見回り：木戸が六歩で味方の組が詰まり、bot が東の木戸の前で十八分止まった。十歩に
    { id: 'goshu', name: '御主殿', level: 15, wall: 'ishigaki', kind: 'yakata', dense: false, poly: rectPoly(20, 60, -20, 14), gapAt: [[60, 4]] },
    { id: 'kaneko', name: '金子丸', level: 30, wall: 'saku', kind: 'koshi', floor: false, dense: false, poly: rectPoly(60, 84, -58, -34), gapAt: [[72, -34], [66, -58]], gapW: 7.5 },
    { id: 'taka', name: '高丸', level: 42, wall: 'saku', kind: 'koshi', floor: false, dense: false, poly: rectPoly(12, 38, -92, -68), gapAt: [[38, -76], [18, -92]], gapW: 7.5 },
    { id: 'matsuki', name: '小宮曲輪', level: 54, wall: 'saku', kind: 'koshi', floor: false, dense: false, poly: rectPoly(-38, -12, -117, -93), gapAt: [[-12, -104], [-38, -110]], gapW: 7.5 },
    { id: 'hon', name: '本丸', level: 66, wall: 'saku', dorui: 1.8, kind: 'hon', floor: false, dense: false, poly: rectPoly(-96, -66, -150, -122), gapAt: [[-66, -134], YOKOCHI_PATH[0]], gapW: 7.5 },
  ],
  // 11/10 クラウド：尾根の曲輪の口（5〜5.6m）で味方と城兵が詰まり、bot が高丸の口・本丸の口の前で十二分止まった。山下曲輪の木戸と同じく口を広げる（7.5m）
  koguchi: [
    // 道探しの木戸も柵の開口と同じ位置・幅にする。古い位置だと曲輪の外を入口として扱っていた。
    { id: 'ote_e', name: '大手の木戸', from: 'out', to: 'ote', kind: 'hira', at: [133, 52], rot: Math.PI / 2, w: 10 },
    { id: 'ote_w', name: '大手の奥の木戸', from: 'ote', to: 'out', kind: 'hira', at: [108, 52], rot: -Math.PI / 2, w: 10 },
    { id: 'goshu', name: '御主殿の虎口', from: 'out', to: 'goshu', kind: 'hira', at: [60, 4], rot: Math.PI / 2, w: 5 },
    { id: 'kaneko_s', name: '金子丸の口', from: 'out', to: 'kaneko', kind: 'hira', at: [72, -34], rot: 0, w: 7.5 },
    { id: 'kaneko_n', name: '金子丸の奥の口', from: 'kaneko', to: 'out', kind: 'hira', at: [66, -58], rot: Math.PI, w: 7.5 },
    { id: 'taka_e', name: '高丸の口', from: 'out', to: 'taka', kind: 'hira', at: [38, -76], rot: Math.PI / 2, w: 7.5 },
    { id: 'taka_n', name: '高丸の奥の口', from: 'taka', to: 'out', kind: 'hira', at: [18, -92], rot: Math.PI, w: 7.5 },
    { id: 'matsuki_e', name: '小宮曲輪の口', from: 'out', to: 'matsuki', kind: 'hira', at: [-12, -104], rot: Math.PI / 2, w: 7.5 },
    { id: 'matsuki_w', name: '小宮曲輪の奥の口', from: 'matsuki', to: 'out', kind: 'hira', at: [-38, -110], rot: -Math.PI / 2, w: 7.5 },
    { id: 'hon', name: '本丸の口', from: 'out', to: 'hon', kind: 'hira', at: [-66, -134], rot: Math.PI / 2, w: 7.5 },
    { id: 'hon_w', name: '本丸の西の脱出口', from: 'hon', to: 'out', kind: 'hira', at: YOKOCHI_PATH[0], rot: -Math.PI / 2, w: 5 },
  ],
  paths: [{ id: 'ote', kind: 'ote', pts: ROUTE.slice(1) }],
};
// 利家の陣幕も南の口から出入りする。後列が幕の内へ押されると、西の幕（187,53付近）で止まっていた。
// flags の陣幕（中心 START.x + 10・幅12・奥行9・南口4）と同じ囲みを道案内にも渡す。
const WAY_FORTS = [{
  id: 'honjin', poly: rectPoly(START.x + 4, START.x + 16, START.z - 4.5, START.z + 4.5),
  gapAt: [[START.x + 10, START.z + 4.5]],
}, ...PLAN.kuruwa];
let HEIGHT_FN = null;
function height(x, z) { if (!HEIGHT_FN) HEIGHT_FN = heightOf(PLAN, HB.k > 1 ? (x, z) => base(HB.ux(x), z) : base, 3); return HEIGHT_FN(x, z); }   // 12/09 K834：谷の下の起伏は前の式を写しで読み戻す

// ---- 道を外れない動き：谷の道と尾根の道に沿って、一つ先の曲がり角へ（bot と兵の両方） ----
function routeAt(x, z, out) {
  let best = Infinity, bs = 0, bx = x, bz = z;
  // 12/01 K738 stall_kick 係 Mac（八王子 alloc_prof の上位 routeAt・30コマ 530KB）：配列の分け取りを番号読みに（同じ順・同じ値。岐阜城 3a124e2db4・佐和山と同じ手）
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const A = ROUTE[i], B = ROUTE[i + 1], ax = A[0], az = A[1], cx = B[0], cz = B[1];
    const dx = cx - ax, dz = cz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best) { best = d; bs = i + t; bx = px; bz = pz; }
  }
  out.d = best; out.s = bs; out.x = bx; out.z = bz;
  return out;
}
const RF = { d: 0, s: 0, x: 0, z: 0 }, RT = { d: 0, s: 0, x: 0, z: 0 };
// 木戸へ横から近づく兵も、柵の外の角を回る。道への寄せ直しで木戸の指定を上書きしない。
// 四隅と出発・到着の六点だけで調べ、作業用の入れ物は使い回す。
const GATE_X = new Float64Array(6), GATE_Z = new Float64Array(6);
const GATE_DIST = new Float64Array(6), GATE_FIRST = new Int8Array(6), GATE_USED = new Uint8Array(6);
function gateSegmentClear(a, b, x0, x1, z0, z1) {
    let lo = 0, hi = 1;
    for (let axis = 0; axis < 2; axis++) {
      const v = axis ? GATE_Z : GATE_X, min = (axis ? z0 : x0) - 0.5, max = (axis ? z1 : x1) + 0.5;
      const d = v[b] - v[a];
      if (Math.abs(d) < 0.0001) { if (v[a] < min || v[a] > max) return true; }
      else { const t0 = (min - v[a]) / d, t1 = (max - v[a]) / d; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1)); }
      if (lo > hi) return true;
    }
    return false;
}
function gateApproach(pos, q, x0, x1, z0, z1) {
  // 柵ぎわでは、迂回を調べる半歩の余白の内側に出発点が入り、全ての道が塞がった扱いになる。
  // 柵の外にいる兵は先に外向きへ離し、次の道探しで角から木戸へ回す。
  if (pos.x >= x0 - 0.5 && pos.x <= x1 + 0.5 && pos.z >= z0 - 0.5 && pos.z <= z1 + 0.5) {
    if (pos.x < x0) { q.x = x0 - 3; q.z = pos.z; return q; }
    if (pos.x > x1) { q.x = x1 + 3; q.z = pos.z; return q; }
    if (pos.z < z0) { q.x = pos.x; q.z = z0 - 3; return q; }
    if (pos.z > z1) { q.x = pos.x; q.z = z1 + 3; return q; }
  }
  GATE_X[0] = pos.x; GATE_Z[0] = pos.z; GATE_X[1] = q.x; GATE_Z[1] = q.z;
  for (let i = 0; i < 4; i++) { GATE_X[i + 2] = i < 2 ? x0 - 3 : x1 + 3; GATE_Z[i + 2] = i % 2 ? z1 + 3 : z0 - 3; }
  GATE_DIST.fill(Infinity); GATE_USED.fill(0); GATE_FIRST.fill(-1); GATE_DIST[0] = 0;
  for (let step = 0; step < 6; step++) {
    let a = -1;
    for (let i = 0; i < 6; i++) if (!GATE_USED[i] && (a < 0 || GATE_DIST[i] < GATE_DIST[a])) a = i;
    if (a < 0 || !Number.isFinite(GATE_DIST[a])) break;
    if (a === 1) { const i = GATE_FIRST[a]; if (i >= 0) { q.x = GATE_X[i]; q.z = GATE_Z[i]; } return q; }
    GATE_USED[a] = 1;
    for (let b = 1; b < 6; b++) if (!GATE_USED[b] && gateSegmentClear(a, b, x0, x1, z0, z1)) {
      const d = GATE_DIST[a] + Math.hypot(GATE_X[b] - GATE_X[a], GATE_Z[b] - GATE_Z[a]);
      if (d < GATE_DIST[b]) { GATE_DIST[b] = d; GATE_FIRST[b] = a === 0 ? b : GATE_FIRST[a]; }
    }
  }
  return q;
}
function hachiojiWay(army, u, want) {
  // 追う距離だけでは、組ごと木戸の外へ出てしまう。守備中の行き先は曲輪の内へ留める。
  const g = u.group, k = g?.t11Kuruwa;
  if (k && !g.routed && !u.fleeing && g.morale >= 22) {
    const q = u._t11GuardWay || (u._t11GuardWay = { x: 0, z: 0 });
    q.x = Math.max(k.poly[0][0] + 1.5, Math.min(k.poly[1][0] - 1.5, want.x));
    q.z = Math.max(k.poly[0][1] + 1.5, Math.min(k.poly[2][1] - 1.5, want.z));
    if (u.pos.x >= k.poly[0][0] && u.pos.x <= k.poly[1][0] && u.pos.z >= k.poly[0][1] && u.pos.z <= k.poly[2][1]) return q;
    want = q;
  }
  // 西へ落ちる横地の供は専用の道を使う。
  if (g?.t11Escape) return want;
  const bridgeWay = hachiojiBridgeWay(u, want);
  if (bridgeWay) return bridgeWay;
  const stairWay = hachiojiStairWay(u, want);
  if (stairWay) return stairWay;
  const gateWay = hachiojiGateWay(u, want);
  if (gateWay) return goshuSouthWay(u, want, gateWay);
  return goshuSouthWay(u, want, hachiojiRouteWay(army, u, want));
}
// 11/19 クラウド持ち主（台帳の残り「曳橋の脇の川の中を歩く」）：城山川は深さ1.2m で当たりが無く、
//   川向こうの敵・行き先へ真っすぐ歩くと橋の脇の水の中を渡っていた。橋の近くでは川を挟む行き先なら、
//   手前の袂→向こうの袂と橋の上を通す（橋の上の者は向こうの袂まで）。行き先の入れ物は兵ごとに使い回す。
const riverSide = (x, z) => z - (27 + 3 * Math.sin(x * 0.035));
function hachiojiBridgeWay(u, want) {
  const x = u.pos.x, z = u.pos.z;
  if (x < 30 || x > 140 || want.x < 20 || want.x > 150) return null;
  const su = riverSide(x, z), sw = riverSide(want.x, want.z);
  const t = (z - BRIDGE_N.z) / (BRIDGE_S.z - BRIDGE_N.z);
  const onBridge = t > -0.05 && t < 1.05 && Math.abs(x - (BRIDGE_N.x + (BRIDGE_S.x - BRIDGE_N.x) * t)) < 2.2;
  const q = u._t11BridgeWay || (u._t11BridgeWay = { x: 0, z: 0, botRadius: 1.5, noSpread: true });
  // 12/05 10時 クラウド持ち主（act bot 1011 ★ 224秒「前田の三陣 三 一」の侍が行き先 (81,16) のまま北の袂の西 (78,18) に二十秒・態[軽外・遠止箱]）：
  //   北の袂の手すりの外の横（手すりの北の端の脇）から、橋の軸の向こう側の行き先へまっすぐ向かうと手すりの北の端に掛かって止まった。
  //   先に同じ側のまま手すりの端の一m 半北（軸から一m 二）へ出してから向かわせる（南の袂の角と同じ手）
  {
    const nx = BRIDGE_S.x - BRIDGE_N.x, nz = BRIDGE_S.z - BRIDGE_N.z, nl = Math.hypot(nx, nz);
    const sN = ((x - BRIDGE_N.x) * nx + (z - BRIDGE_N.z) * nz) / nl, latN = ((x - BRIDGE_N.x) * nz - (z - BRIDGE_N.z) * nx) / nl;
    const wLat = ((want.x - BRIDGE_N.x) * nz - (want.z - BRIDGE_N.z) * nx) / nl;
    if (Math.abs(latN) > 1.7 && Math.abs(latN) < 3.5 && sN > -1.6 && sN < 2 && riverSide(want.x, want.z) < 0 && Math.sign(wLat) !== Math.sign(latN)) {
      const s = Math.sign(latN) * 1.2;
      q.x = BRIDGE_N.x - nx / nl * 2.4 + nz / nl * s; q.z = BRIDGE_N.z - nz / nl * 2.4 - nx / nl * s; q.botRadius = 1;
      return q;
    }
  }
  if (onBridge) {
    // 橋の上：行き先の岸の袂の一歩先まで（手すりを横に抜けない）
    if (Math.abs(sw) < 6) return null;
    const e = sw > 0 ? BRIDGE_S : BRIDGE_N; q.x = e.x; q.z = e.z + (sw > 0 ? 1.5 : -1.5); q.botRadius = 1.5;
    // 11/19 3時 クラウド持ち主（act bot が北の袂 (80,19) で石段の下の縁に突き当たり千二百秒止まった）：袂の二歩半内まで来たら離す
    return Math.hypot(x - e.x, z - e.z) > 2.5 ? q : null;
  }
  if (Math.abs(su) < 2.5) {
    // 川の中に入ってしまった者：入った岸へ上がる
    q.x = x; q.z = z + (su >= 0 ? 4 : -4); q.botRadius = 1.5;
    return q;
  }
  if (Math.sign(su) === Math.sign(sw)) return null;
  const near = su > 0 ? BRIDGE_S : BRIDGE_N, far = su > 0 ? BRIDGE_N : BRIDGE_S, dn = su > 0 ? 1.5 : -1.5;
  // 手前の袂に着いたら向こうの袂の一歩先まで
  // 12/05 クラウド持ち主（act bot 0609 の二本目・05:40 の一本：南の袂 (80,37) に九百秒立ち尽くし 1440秒の時切れ）：
  //   袂の二歩半内なら橋の軸から二m 西にずれていても向こうの袂へまっすぐ向かい、西の手すりの端に突き当たっていた。
  //   本人は橋の軸の一m 内に乗ってから渡る（兵は今のまま）
  const ax = far.x - near.x, az = far.z - near.z, al = Math.hypot(ax, az);
  const lat = Math.abs((x - near.x) * az - (z - near.z) * ax) / al;
  // 12/05 09時 クラウド持ち主（描かずの数え：段6〜7 に南の袂の西 (79.7,36.1) で前田の組が一m 内に最大14人重なり五十秒余り動かない）：
  //   手すりの外の横（袂の端より手前）から袂へまっすぐ向かうと、手すりの端に当たって止まった。先に同じ横のまま袂の端の一m 半先まで下がらせてから回す（手すりの外の一筋だけ）
  const sAl = ((x - near.x) * ax + (z - near.z) * az) / al;
  if (lat > 1.75 && lat < 3.5 && sAl > -0.9 && sAl < al - 1) { const k = sAl + 2.5; q.x = x - ax / al * k; q.z = z - az / al * k; q.botRadius = 1; return q; }
  //   手すりの端の角のすぐ外（端から一m 半内）からは、袂の一歩先へ斜めに向かうと角をかすめて止まる（79.3,37.0 に八十秒）→軸の上の二歩半先へ
  if (lat > 1.75 && lat < 3.5 && sAl > -2.2 && sAl < al - 1) { q.x = near.x - ax / al * 2.5; q.z = near.z - az / al * 2.5; q.botRadius = 1; return q; }
  // 12/05 10時半 クラウド持ち主（描かずの探り _t11_corner_probe：前田の二陣が南の袂の東 (84.3,38.0) で軸から二m 横のまま向こうの袂へまっすぐ向かい、東の手すりの端に当たって十五秒止まった）：
  //   兵も軸の一m 三の内に乗ってから渡る（外なら先に手前の袂の一歩先＝軸の上へ）
  if (Math.hypot(x - near.x, z - (near.z + dn)) < 2.5 && lat < (u.isPlayer ? 1 : 1.3)) { q.x = far.x; q.z = far.z - dn; q.botRadius = 1.5; }
  else { q.x = near.x; q.z = near.z + dn; q.botRadius = u.isPlayer ? 0.6 : 1.5; }
  return q;
}
// 12/05 クラウド持ち主（旅の紙の残り：御主殿・坂の段 190〜260秒、北の袂から踊り場への石段で味方の組が西の縁に押し付けられ最大26人が一点に重なった）：
//   石段の北への一筋 (78〜82, 10〜19) に居る者が西（御主殿・虎口）の行き先へ真っすぐ向かうと、西の石垣に当たって止まる。
//   踊り場 (80,9) の一歩北まで石段の軸を上らせ、踊り場で直角に西へ折れる（行き先の入れ物は兵ごとに使い回す）
function hachiojiStairWay(u, want) {
  const x = u.pos.x, z = u.pos.z;
  // 西の下の段（x 77 より西・石垣の上）に居る者は石段に居ないので外す（石垣越しに石段の軸へ引くと縁で止まった）
  if (x < 77.1 || x > 84.5 || z < LANDING.z + 1.2 || z > BRIDGE_N.z + 1 || want.x > 76 || want.z > BRIDGE_N.z) return null;
  const q = u._t11StairWay || (u._t11StairWay = { x: 0, z: 0, botRadius: 1, noSpread: true });
  // 軸から一m 半より西へ寄った者は、先に軸へ戻してから上らせる（縁に押し付けたまま北へ滑らせない）
  //   上りの軸の内でも、踊り場の西の角の石垣に擦らないよう左右一m の内へ寄せる（描かずの数えで (78,10.9) に二人残った）
  q.x = x < LANDING.x - 1.5 ? LANDING.x - 1 : x > LANDING.x + 1.5 ? LANDING.x + 0.5 : Math.max(LANDING.x - 1, Math.min(LANDING.x + 1, x));
  q.z = x < LANDING.x - 1.5 || x > LANDING.x + 1.5 ? z - 1.5 : LANDING.z - 0.5;
  q.botRadius = 1;
  return q;
}
const isOku = (q) => q.name === '金子丸の奥の槍';
const OTE_OLD = typeof location !== 'undefined' && /[?&]k1213ote=0/.test(location.search);
const NKF_OFF = typeof location !== 'undefined' && /[?&]k1213nkf=0/.test(location.search);
const TOMO_OFF = typeof location !== 'undefined' && /[?&]k1213tomo=0/.test(location.search);
const STUCK_OFF = typeof location !== 'undefined' && /[?&]k1223t11s=0/.test(location.search);   // 12/23 中山の供が戻る道で立ち尽くす時は打ち合う（nakayamaStep）
const SIDE_OFF = typeof location !== 'undefined' && /[?&]k1224t11a=0/.test(location.search);   // 12/24 戻る道が塞がれ命の低い本人の脇で立つ供は塀の無い向きへ退く（nakayamaStep）
const NKJ_OFF = typeof location !== 'undefined' && /[?&]k1224t11j=0/.test(location.search);   // 12/24 後から中山の組に入った足軽は本人の脇で打ち合う（nakayamaStep）
function hachiojiGateWay(u, want) {
  // 近い敵でも柵の向こうへ直進しない。曲輪を出入りする時は開口の反対側まで通す。
  // 木戸そのものを目当てにすると、その手前で到着扱いになって柵越しに斬り続ける。
  for (const fort of WAY_FORTS) {
    const x0 = fort.poly[0][0], x1 = fort.poly[1][0], z0 = fort.poly[0][1], z1 = fort.poly[2][1];
    // 12/12 14:40 UTC クラウド 八王子の持ち主（act bot 1405 の二本目 1440秒 時切れ：坂の段に本人が御主殿の内の北西の隅 (19,-20) で
    //   坂の印 (71,-20) へ行けず千秒余り止まった）：御主殿の石垣は囲いの西の縁 x20 の一m半外 (17.5〜18.5)・北の縁 z-20 の一m半外 (-22.5〜-21.5) に立ち、
    //   石垣の内の x19 や z-21 の者を「囲いの外」と見て外の角 (17,-23) へ向かわせ、石垣に当たり続けた（描かずの道の探り _t11_westway.mjs）。
    //   御主殿だけ、西と北の縁を石垣の内まで（一m半）広げて内と見る（東の虎口の筋・南の斜面の筋はそのまま）
    const gx0 = fort.id === 'goshu' ? x0 - 1.5 : x0, gz0 = fort.id === 'goshu' ? z0 - 1.5 : z0;
    const fromIn = u.pos.x >= gx0 && u.pos.x <= x1 && u.pos.z >= gz0 && u.pos.z <= z1;
    let toIn = want.x >= x0 && want.x <= x1 && want.z >= z0 && want.z <= z1;
    // 山下曲輪を挟んだ行き先は、外周へ回さず手前の木戸から入り、奥の木戸へ抜ける。
    // 外周へ回すと、角に着くたび大手の道へ戻され、曳橋へ進めず往復していた。
    const through = fort.id === 'ote' && !fromIn && !toIn &&
      ((u.pos.x > x1 && want.x < x0) || (u.pos.x < x0 && want.x > x1));
    if (through) toIn = true;
    // 同じ曲輪の内なら持ち場へ進む。道へ寄せ直すと、金子丸の柵際（63,-34）から入口と同じ縁へ横歩きし続ける。
    if (fromIn && toIn) return want;
    if (fromIn === toIn) {
      // 両端が外でも、直進すると柵を横切ることがある。外周の角を回して柵際で止めない。
      if (!fromIn) {
        GATE_X[0] = u.pos.x; GATE_Z[0] = u.pos.z; GATE_X[1] = want.x; GATE_Z[1] = want.z;
        if (gateSegmentClear(0, 1, x0, x1, z0, z1)) continue;
        const wx = want.x, wz = want.z;
        const q = u._t11GateWay || (u._t11GateWay = { x: 0, z: 0, botRadius: 1 });
        q.x = wx; q.z = wz;
        gateApproach(u.pos, q, x0, x1, z0, z1);
        if (q.x !== wx || q.z !== wz) return q;
      }
      continue;
    }
    let best = Infinity, gate = null;
    for (const at of fort.gapAt) {
      if (through && at[0] !== (u.pos.x > x1 ? x1 : x0)) continue;
      // 入った直後も、距離の合計で入口へ引き返さず行き先側の木戸へ進む。
      if (fort.id === 'ote' && fromIn && !toIn &&
        ((want.x < x0 && at[0] !== x0) || (want.x > x1 && at[0] !== x1))) continue;
      const d = Math.hypot(u.pos.x - at[0], u.pos.z - at[1]) + Math.hypot(want.x - at[0], want.z - at[1]);
      if (d < best) { best = d; gate = at; }
    }
    if (!gate) continue;
    const q = u._t11GateWay || (u._t11GateWay = { x: 0, z: 0, botRadius: 1 });
    // 12/05 07時 クラウド持ち主（act bot 926秒：大手の木戸の外 (136,51) で段2〜3 に百八十秒止まり、曳橋へ29m より近づけず）：
    //   木戸の正面の点の着き（一m）が「正面に乗った」の横ずれ（〇・八m）より広く、一m 手前で止まって正面にも乗らなかった。本人の着きは〇・四m
    q.botRadius = u.isPlayer ? 0.4 : 1;
    // 門から離れている間は手前側へ。斜めに反対側を狙って柵の角を横切らない。
    // 幕口だけでなく曲輪の木戸も、横ずれを直してから渡る。距離だけでは壁の端へ斜めに突っ込んで止まる。
    const lateral = gate[0] === x0 || gate[0] === x1 ? Math.abs(u.pos.z - gate[1]) : Math.abs(u.pos.x - gate[0]);
    // 12/05 11時 クラウド持ち主（描かずの探り：段2〜4 に大手の木戸の外 (136,50) で遠い味方十人ほどが十五秒〜九十秒止まる）：
    //   兵の行き先の木戸の正面の点 (136,52) は共通の持ち場ずらし（farSpread・重なり解き）で一m 余り横へずれ、着いても横ずれ〇・八m に入らず
    //   「正面に乗った」にならないまま正面の点を返され続けた。兵は木戸の開口の幅（両の脇二m を残す）の内なら正面に乗ったと見る（本人は〇・八m のまま）
    // 12/05 15時半 クラウド持ち主（描かずの探り：段2〜3 に木戸の外 (137.9, 50.8〜52.7) に遠い味方五人が十五秒余り並んで止まる）：外の点 (136,52) は着き一m＋持ち場ずらしで
    //   木戸から四・九m の所で『着いた』になり、正面に乗った（四・五m 内）にもならず動かなかった。兵は六・五m 内で正面に乗ったと見る（本人は四・五m のまま）
    const near = Math.hypot(u.pos.x - gate[0], u.pos.z - gate[1]) < (u.isPlayer ? 4.5 : 6.5) && lateral < (u.isPlayer ? 0.8 : Math.max(0.8, (fort.gapW || 6) / 2 - 2));
    const side = (near ? toIn : fromIn) ? 3 : -3;
    q.x = gate[0] + (gate[0] === x0 ? side : gate[0] === x1 ? -side : 0);
    q.z = gate[1] + (gate[1] === z0 ? side : gate[1] === z1 ? -side : 0);
    // 内から出る時と木戸の正面では開口を通す。外からの接近だけ柵の角を回す。
    return !fromIn && !near ? gateApproach(u.pos, q, x0, x1, z0, z1) : q;
  }
  return null;
}
// 12/12 13:20 UTC クラウド 八王子の持ち主（act bot 1440秒 時切れ二度＝09:03・10:27：坂の段に本人が御主殿の石垣の南の外 (19,15) の斜面に居て、坂の印へ戻れなかった）：
//   石垣の外の角を回る道（gateApproach）は南東の角を (63,17) に取り、そこから冠木門の前 (63,4) へ真っすぐ北へ上ると、虎口の下の段の石垣の西の端 (63.4,6.7) に当たって止まった
//   （描かずの地形と壁の当たりの探り：(63.8,7.0) で石垣に当たる）。御主殿の石垣と虎口の段の石垣の間の細い筋（x 60.5〜63.4）を通す：
//   南の斜面の者は石垣の南の足元を東へ (61.8,15.6)、そこから筋を北へ (61.8,5.5)、そこで冠木門の前へ
//   （行き先が北（虎口・坂・御主殿の内）の時だけ。行き先の入れ物は兵ごとに使い回す）
function goshuSouthWay(u, want, r) {
  const x = u.pos.x, z = u.pos.z;
  if (z < 5.5 || z > 24 || x < 17 || x > 63.6 || (want.z > 5.5 && !(want.x > 20 && want.x < 60 && want.z < 14)) || (x < 60.5 && z < 14.5)) return r;
  const q = u._t11GoshuS || (u._t11GoshuS = { x: 0, z: 0, botRadius: 1 });
  q.botRadius = u.isPlayer ? 0.6 : 1;
  if (x < 60.8 && z > 14.5) { q.x = 61.8; q.z = Math.min(Math.max(z, 15.2), 15.8); }
  // 14:31 UTC 八王子の持ち主（act bot 1422 の二本目 1440秒 時切れ：本人が筋の北の口 (62,6) で千秒余り止まった＝行き先 (61.8,5.2) まで〇・八m、
  //   筋を抜けた扱い（z5.5）の手前〇・三m しかなく、着く手前で歩みが止まり筋の内に残り続けた）→筋の北の行き先を冠木門の前の平ら (61.8,4.0) へ（壁の探り _t11_kogq.mjs で当たり無し）
  else { q.x = 61.8; q.z = 4.0; }
  return q;
}
function hachiojiRouteWay(army, u, want) {
  const g = u.group;
  // 搦手の兵も柵の開口へ回す。開口を通した後は専用の道を保ち、大手へ引き戻さない。
  if (g?.t11Karamete) return want;
  // 行軍の列は共通処理が橋・石段と隊の道順を調べて選んだ歩みを保つ。
  // 再び大手の中心線へ寄せると、後列の持ち場への迂回を上書きして角で止まる。
  // 曲輪の出入りは上で木戸へ回し、交戦・追従は従来どおり道を案内する。
  if (want === u._columnWay && g?.order === 'path' && g.roadColumn && g.followColumnRoad && !u.target) return want;
  const q = u._t11Way || (u._t11Way = { x: 0, z: 0, t: -1, active: false, botRadius: 2 });
  if (q.t > army.time && q.active && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 1.2) return hachiojiGateWay(u, q) || q;
  if (q.t > army.time && !q.active) return want;
  q.t = army.time + 0.3; q.active = false;
  if (Math.hypot(want.x - u.pos.x, want.z - u.pos.z) < 9) return want;
  routeAt(u.pos.x, u.pos.z, RF); routeAt(want.x, want.z, RT);
  // 道から遠い者（谷の兵・御主殿の奥）と、同じ区間の行き先はそのまま
  if (RF.d > 30 || RT.d > 30 || Math.abs(RT.s - RF.s) < 0.6) return want;
  q.active = true;
  if (RF.d > 4) { q.x = RF.x; q.z = RF.z; return hachiojiGateWay(u, q) || q; }
  const fwd = RT.s > RF.s;
  let i = fwd ? Math.floor(RF.s) + 1 : Math.ceil(RF.s) - 1;
  i = Math.max(0, Math.min(ROUTE.length - 1, i));
  // 曲がり角の手前の止まる輪（botRadius 2）の内なら次の角へ（1.5 だと角の 2m 手前で bot が着いたとみなして止まった。11/4 p100）
  if (Math.hypot(ROUTE[i][0] - u.pos.x, ROUTE[i][1] - u.pos.z) < q.botRadius + 0.6) i += fwd ? 1 : -1;
  if (i < 0 || i >= ROUTE.length || (fwd ? i > RT.s : i < RT.s)) { q.x = RT.x; q.z = RT.z; }
  else { q.x = ROUTE[i][0]; q.z = ROUTE[i][1]; }
  // 道の中心への寄せ直しでも、山下曲輪の角から柵を斜めに横切らない。
  return hachiojiGateWay(u, q) || q;
}

// 敗走中は通常の道案内を通らない。西への直進で柵・石垣に残った城兵も、
// 木戸と尾根道から本丸の西口へ退かせる。近景・遠景とも同じ退路を使う。
function hachiojiFleeWay(army, u, want) {
  if (u.team !== 1) return want;
  const q = u._t11FleeWay || (u._t11FleeWay = { x: 0, z: 0, i: 0 });
  // すでに西口の外へ出ていた兵を、本丸の内へ呼び戻さない。
  if (q.i === 0 && u.pos.x < YOKOCHI_PATH[0][0] && u.pos.z < HON.z) q.i = 1;
  while (q.i < YOKOCHI_PATH.length && Math.hypot(u.pos.x - YOKOCHI_PATH[q.i][0], u.pos.z - YOKOCHI_PATH[q.i][1]) < 2) q.i++;
  if (q.i >= YOKOCHI_PATH.length) {
    // 詰城へ抜けた後も場の端まで退く。退路の最後の点に溜めない。
    q.x = u.pos.x - 6; q.z = u.pos.z - 6;
    return q;
  }
  q.x = YOKOCHI_PATH[q.i][0]; q.z = YOKOCHI_PATH[q.i][1];
  // 西口を出た後は尾根の中心へ寄せ直さず、横地と同じ脱出路へ。
  return q.i === 0 ? hachiojiWay(army, u, q) : hachiojiGateWay(u, q) || q;
}

// 味方の組を、谷の道と尾根の道の曲がり角を順にたどって段の場所へ（11/4：攻める号令のままでは山下曲輪の柵に掛かって寄せ口に残った）。
//   細い道は二列の縦隊で歩き、着いたら槍の備に組み直して段の敵へかかる
const RG = { d: 0, s: 0, x: 0, z: 0 };
// 退場済み・敗走中・重傷の兵は、そばで戦える味方にも呼び戻す兵にも数えない。
const canRejoin = (u) => u.alive && !u.isPlayer && !u.gone && !u.dying && !u.fleeing && !u.evacuatedWound && !u.woundOut && !u.rearWound && !u.downed;
const REJOIN_SPHERE = new THREE.Sphere(new THREE.Vector3(), 5);
function unseenRejoin(rt, x, z) {
  if (!rt.frustum || Math.hypot(x - rt.player.u.pos.x, z - rt.player.u.pos.z) < 28) return false;
  REJOIN_SPHERE.center.set(x, rt.world.heightAt(x, z) + 1, z);
  return !rt.frustum.intersectsSphere(REJOIN_SPHERE);
}
// 11/18 クラウド持ち主（一戦を4〜7分に）：金子丸が落ちてから本丸の下まで尾根を百九十m 歩くだけの間（act bot で本丸の段の大半）を、
//   0.6秒の暗転で詰める（kaito AT7・AT10「歩くだけの間を作らない」。忍城・小牧の場面替えと同じ）。本人と組・前田の先の組を小宮曲輪の西の尾根道へ移す
const HOP_AT = { x: -48, z: -119 };
const SQ_C = { x: 0, y: 0, z: 0 };
function hopToHon(rt) {
  const P = rt.player, u = P.u, W = rt.world;
  if (!u || !u.alive) return;
  rt.cutT = rt.t; rt.scene.visible = false; rt.after(0.6, () => { rt.scene.visible = true; }, true);
  const heading = Math.atan2(HON.x - HOP_AT.x, HON.z - HOP_AT.z);
  const put = (o, x, z) => {
    o.target = null; o.watch = null; o.atk = null; o.swing = null; o.bind = null; o.charging = false; o.moveTo = null; o.aiT = 0;
    o.pos.set(x, W.heightAt(x, z), z); o.warpedOnce = true; o._cpx = undefined; o._cpz = undefined;   // 前の位置を残すと「柵を跨いだら戻す」で元へ引き戻される
    if (o.vel) o.vel.x = o.vel.y = o.vel.z = 0;
    if (o.push) { o.push.x = 0; o.push.z = 0; }
    if (o.mesh) o.mesh.position.copy(o.pos);
  };
  put(u, HOP_AT.x, HOP_AT.z);
  u.heading = heading; P.yaw = heading; P.camYawOff = 0; P.lock = null;
  if (P.vel) P.vel.x = P.vel.y = P.vel.z = 0;
  let i = 0;
  // 11/18 クラウド持ち主（見回り06：457秒の突撃で組4人のうち3人が士気0で逃げていた）：尾根を歩く間に組は息を整え、逃げた者も本人の後ろへ戻る
  for (const g of rt.squadGroups || []) if (g && g.units) {
    g.routed = false; g._routAt = undefined; g.wavered = false; g.focus = null; g.order = 'follow'; g.morale = Math.max(g.morale || 0, 70);
    for (const o of g.units) if (o.alive && !o.gone && !o.isPlayer) { o.fleeing = false; o.routIn = undefined; o.moraleFleeDir = null; o.fright = 0; o.confused = 0; put(o, HOP_AT.x + 2 + (i % 4) * 1.4, HOP_AT.z + 2 + Math.floor(i / 4) * 1.4); i++; }
    g.anchor = { x: HOP_AT.x + 2, z: HOP_AT.z + 3 };
  }
  // 前田の先の組は本人の左右と少し前（本丸の口の側）の尾根道に並べ、本人と並んで本丸へ歩かせる（後ろに置くと小宮曲輪の柵の内に入る）
  const fx = Math.sin(heading), fz = Math.cos(heading), sx = fz, sz = -fx;
  [rt.flags.mine, rt.flags.saki, rt.flags.ni].forEach((g, k) => {
    if (!g || !g.count || g.routed) return;
    let j = 0;
    const along = 2 + k * 2.5, side = (k - 1) * 6;
    for (const o of g.units) if (o.alive && !o.gone) {
      const a = along - Math.floor(j / 4) * 1.5, b2 = side + ((j % 4) - 1.5) * 1.4;
      put(o, HOP_AT.x + fx * a + sx * b2, HOP_AT.z + fz * a + sz * b2); j++;
    }
    g.anchor = { x: HOP_AT.x + fx * along + sx * side, z: HOP_AT.z + fz * along + sz * side };
    marchTo(rt, g, { x: HON.x + 22, z: HON.z + 18 }, k);
  });
}

// 行く段（DP.move）で、上限の秒を過ぎ行き先の r m 内まで来ていれば着いた事にする
// 11/18 16時 クラウド持ち主：act bot 764秒の回で曳橋への移りが二百二十秒（行き先から五十六m より近づけず。move の max は本人が戦う間は効かない）。
//   cap 秒を過ぎれば着いた事にして次の段（打って出る城兵が本人へ向かう）へ進める
function nearEnough(st, at, after, r, cap = Infinity) {
  const t0 = st.tick;
  st.tick = (rt, C, m, ctx, el) => {
    const p = rt.player.u.pos;
    if (t0(rt, C, m, ctx, el) || (el >= after && Math.hypot(p.x - at.x, p.z - at.z) < r)) return true;
    // 長引いても、曳橋から遠い場所で待つだけでは到着にしない。
    if (el >= cap && Math.hypot(p.x - at.x, p.z - at.z) < 60) { C.arr = true; return true; }
    return false;
  };
  return st;
}

// 12/23 12時 UTC クラウド 八王子の持ち主（天王寺の関所 T=200 ✕ 点19：段0〜5 のどの段も本人の百m 内の敵の中央5〜13・敵が少ない時間92%。
//   前田の大軍（本人の百m 内の味方およそ二百）が城方の組を数秒で討ち、次の組が出るまで本人の前が空く＝K781「ちょびちょび」）：
//   霧の谷から坂の段まで（段0〜5）、本人の百m 内に生きた城方が十五人を割れば、八秒に一度まで、本人の先（段の行き先の方）二十〜三十m の霧の奥に
//   伏せた城方の一組（侍1・足軽9・鉄砲2）を湧かせて本人へ寄せる（継ぎ足しの生き残りは三十人まで・一段に六組まで。刃は段の守りと同じ 0.35）。?k1223t11d=0 で前
const K1223D = !(typeof location !== 'undefined' && /[?&]k1223t11d=0/.test(location.search));
const K1223R_OFF = typeof location !== 'undefined' && /[?&]k1223t11r=0/.test(location.search);
// 12/25 11時 UTC クラウド 八王子の持ち主（K1497 kaito 12/25「走っただけでミッションクリア…全部治して」）：歩いて着くだけの段（谷の道を曳橋の袂まで）は〔済〕の印を出さず次の段の札へ黙って替える（共通の DP.move の noCheck・?k1225t11nc=0 で前）
const K1225NC_OFF = typeof location !== 'undefined' && /[?&]k1225t11nc=0\b/.test(location.search);
// 12/23 16時 同（関所 T=120 ✕ 点71・少41%：霧の谷の段で継ぎ足しの新手が十二人のうち二人しか出ていなかった＝本物の兵の上限 REALCAP_Q 百五十に
//   前田の大軍（本人の百m 内の味方百七十）が届き、units.js spawnSteps が名の無い兵を削って遠景の帯へ回していた）：新手を出す前に、本人から六十m より遠く
//   見えない所（画面の外・霧の奥）の名の無い味方の足軽を新手の分だけ下げ、本物の数は上限のまま新手を十二人で出す。伏せた所のまま出す（popOk）。霧の谷の段（段0）だけ間を四秒に。?k1223t11v=0 で前
const K1223V = !(typeof location !== 'undefined' && /[?&]k1223t11v=0/.test(location.search));
const K1224H = !(typeof location !== 'undefined' && /[?&]k1224t11h=0/.test(location.search));
// 12/26（tameshi_1226_l #2・kaito「急にスポーン、目の前にスポーンとかされるのは本当に良くない」）：上の置き方（本人の先の塀の無い所＝見える所）は、
//   共通の guardSpawn が遠くへ移せない城の内（続きの段）で、本人の 11〜16m の画の内に十人が急に立った。見えない所（画面の外・霧の奥・坂の陰）を
//   本人の目とカメラの両方で確かめて選び、そこから歩いて来る（人数・強さ・間は同じ）。見えない所が無い秒は出さずに次の秒で探し直す（F._kfWait）。?k1226t11p=0 で前
const K1226P = !(typeof location !== 'undefined' && /[?&]k1226t11p=0/.test(location.search));
const KF_EYE = { x: 0, y: 0, z: 0 };
function hiddenFoeSpot(rt, P, y0, d0, first, to) {
  const W = rt.world, A = rt.army, cam = rt.camera, F = rt.flags;
  const h = (x, z) => W.heightAt(x, z);
  KF_EYE.x = P.x; KF_EYE.y = y0 + 1.6; KF_EYE.z = P.z;
  const ok = (x, z) => {
    if (Math.abs(h(x, z) - y0) > 4 || W.walkable?.(x, z) === false || A.wallBetween(P, -1, { x, z })) return false;
    for (let i = 1; i < 8; i++) if (W.walkable?.(x + (P.x - x) * i / 8, z + (P.z - z) * i / 8) === false) return false;
    return true;
  };
  const hidden = (x, z) => {
    if (Math.hypot(x - P.x, z - P.z) < NEAR_MIN) return false;
    let slope = false;
    for (const o of FOOT) {
      const px = x + o[0], pz = z + o[1];
      if (Math.hypot(px - P.x, pz - P.z) < 12) return false;
      if (!inFrameSpot(rt, px, pz, 1.5)) continue;   // 画面の外・霧の奥（建物の陰の見立ては細い柱でも「隠れる」と出るので使わない）
      const y = h(px, pz) + 2.6;
      if (!terrainHides(h, cam.position, px, y, pz) || !terrainHides(h, KF_EYE, px, y, pz)) return false;
      slope = true;
    }
    if (slope) F._kfHidT = (F._kfHidT || 0) + 1; else F._kfHidO = (F._kfHidO || 0) + 1;
    return true;
  };
  const q = pickSpot(P, d0, first, ok, hidden, T11_PATH, to);
  if (q?.way) F._kfWay = (F._kfWay || 0) + 1;
  return q;
}
function keepFoes(rt, D) {
  const F = rt.flags;
  if ((F._kfT ?? -99) + 1 > rt.t) return;
  F._kfT = rt.t;
  if (F._kfI !== D.i) { F._kfI = D.i; F._kfN = 0; }
  const PU = rt.player.u, P = PU.pos;
  F._kfL = (F._kfL || []).filter((g) => g.count && !g.routed);
  // 12/24 6時 同（act bot --mobile 0621 の一本 400秒 坂の段で倒れ：命69→37→12→0 の十五秒は継ぎ足しの新手の鉄砲二挺ずつが十〜十三m から打ち続けた）：
  //   本人の命が半ばを割れば新手の鉄砲は込めたまま待つ（槍・刀は斬り合いを続ける）。六割五分に戻れば撃ち始める。?k1224t11h=0 で前
  if (K1224H) {
    const lo = PU.hp < PU.maxHp * 0.5, hi = PU.hp > PU.maxHp * 0.65;
    for (const g of F._kfL) { if (lo) g.holdFire = true; else if (hi) g.holdFire = false; }
  }
  let extra = 0; for (const g of F._kfL) extra += g.count;
  // 13時 同：霧の谷の段（段0・六十三秒）は六組で尽き、少98% のまま→一段の組の数では止めず、六秒に一度まで（生き残り三十人までは同じ）
  if (extra >= 30 || rt.t - (F._kfS ?? -99) < (K1223V && D.i === 0 ? 4 : 6) || PU.hp < PU.maxHp * 0.5) return;   // 本人の命が半ばを割れば足さない
  let n = 0;
  for (const g of rt.army.groups) {
    if (g.team === PU.team || g.routed || g.order === 'retreat' || g.order === 'flee') continue;
    for (const u of g.units) if (u.alive && !u.fleeing && Math.abs(u.pos.x - P.x) < 100 && Math.abs(u.pos.z - P.z) < 100 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 100 && ++n >= 15) return;
  }
  const to = D.cur && (D.cur.goal || D.cur.at);
  if (!to) return;
  const dx = to.x - P.x, dz = to.z - P.z, dl = Math.hypot(dx, dz);
  if (dl < 1) return;
  const d0 = Math.atan2(dx, dz), y0 = P.y ?? rt.world.heightAt(P.x, P.z);
  let at = null;
  const hide = K1226P && !!rt.camera;
  if (hide) at = hiddenFoeSpot(rt, P, y0, d0, dl - 2, to);
  else for (const r of [Math.min(30, Math.max(12, dl - 2)), 22, 16]) {
    for (const da of [0, 0.35, -0.35, 0.7, -0.7]) {
      const x = P.x + Math.sin(d0 + da) * r, z = P.z + Math.cos(d0 + da) * r;
      if (Math.abs(rt.world.heightAt(x, z) - y0) > 4 || rt.army.wallBetween(P, -1, { x, z })) continue;
      at = { x, z }; break;
    }
    if (at) break;
  }
  if (!at) { if (hide) F._kfWait = (F._kfWait || 0) + 1; return; }
  if (K1223V && REALCAP_Q && D.i === 0) {   // 霧の谷の段だけ（山下曲輪から先は百m 内の敵が十九〜三十六で足りている。act bot 1626 で御主殿の裏の坂に新手が厚く倒れた一本）
    // 本物の兵の上限（REALCAP_Q）に前田の大軍が届いていると、新手は二人しか出ず残りは遠景の帯になる→本人から六十m より遠く見えない所の名の無い味方の足軽を、新手の分だけ静かに下げる（本物の数は上限のまま）
    let alive = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer) alive++;
    let need = alive + 12 - REALCAP_Q;
    if (need > 0) {
      const far = [];
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.isPlayer || u.team !== PU.team || u.name || u.group?.isPlayerSquad || (u.type !== 'ashigaru' && u.type !== 'gun' && u.type !== 'bow')) continue;
        if (!(u.offscreen || u._fogSee === false)) continue;
        const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d > 60) far.push([d, u]);
      }
      far.sort((a, b) => b[0] - a[0]);
      for (const [, u] of far) { if (need-- <= 0) break; rt.army.despawn(u); }
    }
  }
  F._kfS = rt.t; F._kfN++;
  const g = enemyGroup(rt, { ambush: true, faction: 'hojo', name: '城方の新手', anchor: at, ...(K1223V || hide ? { popOk: true } : {}), ...(hide ? { noGuard: true } : {}), facing: hide ? Math.atan2(P.x - at.x, P.z - at.z) : d0 + Math.PI, width: 5, aggro: 20, morale: 90, noRout: true, order: 'attack', seekRange: 40 },
    dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 9 }, { type: 'gun', n: 2 }], HOJO));
  g.dmgMult = 0.35; g.defMultNpc = 6; g.k781solo = true;
  rt.after(0.5, () => { g.ambush = false; for (const u of g.units) u._crouch = false; });
  F._kfL.push(g);
  rt.army.play('eshout', at, 1.1);
}

// 12/24 5時 クラウド 八王子の持ち主（天王寺の関所 T=480 の段ごと：坂の段から小宮曲輪まで（段5〜8）本人の百m 内の斬り合い0〜3。描かずの探り（前田の組の居場所を五秒ごと）で、
//   手勢・先手・二の手は曳橋の後は数人ずつに減り、手勢は御主殿の下 (81,27) で六十秒余り止まり、利長の旗本は道の上で百三十m 後ろ＝本人の百m 内の味方 4〜13 で、
//   本人だけが尾根で敵三十余りの前に立ち、組どうしの斬り合いが起きなかった）：尾根の段（坂〜小宮曲輪）は、本人の百m 内の味方が二十人を割れば、八秒に一度まで、
//   大手の道で本人の七十m より後ろ（霧の奥・坂の下）に前田の後続の一組（侍1・足軽8・弓1）を出し、道どおりに本人の所へ登らせる（後続の生き残りは三十人まで）。
//   本物の兵の数は上限のまま＝出す分だけ本人から百二十m より遠く見えない所の名の無い味方の足軽を静かに下げる（霧の谷の段と同じ手）。北条家編 h08 では出さない。?k1224t11k=0 で前
const K1224K = !(typeof location !== 'undefined' && /[?&]k1224t11k=0/.test(location.search));
function keepAllies(rt, D) {
  const F = rt.flags;
  if ((F._kaT ?? -99) + 1 > rt.t) return;
  F._kaT = rt.t;
  const PU = rt.player.u, P = PU.pos;
  F._kaL = (F._kaL || []).filter((g) => g.count && !g.routed);
  // 本人へ追い付かせる：二十五m より離れた後続は八秒ごとに本人の今の所へ道を取り直す
  for (const g of F._kaL) {
    if ((g._kaM ?? -99) + 8 > rt.t) continue;
    const c = g.center(); if (Math.hypot(c.x - P.x, c.z - P.z) < 25) continue;
    g._kaM = rt.t; marchTo(rt, g, { x: P.x, z: P.z }, 0); g.speed = 4.2;
  }
  let extra = 0; for (const g of F._kaL) extra += g.count;
  if (extra >= 16 || rt.t - (F._kaS ?? -99) < 8) return;   // 12/24 直し6：三十では三角+18%で重さの帳 ✕ → 十六・一組六人・味方十二人を割る時だけ
  let n = 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer && u.team === PU.team && Math.abs(u.pos.x - P.x) < 100 && Math.abs(u.pos.z - P.z) < 100 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 100 && ++n >= 12) return;
  // 大手の道を本人の所から坂の下へ遡り、七十m より遠い角に出す
  routeAt(P.x, P.z, RG);
  let at = null;
  for (let i = Math.floor(RG.s); i >= 0; i--) {
    const q = ROUTE[i], d = Math.hypot(q[0] - P.x, q[1] - P.z);
    if (d >= 70) { at = { x: q[0], z: q[1] }; break; }
  }
  if (!at) return;
  if (REALCAP_Q) {
    let alive = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer) alive++;
    let need = alive + 6 - REALCAP_Q;
    if (need > 0) {
      const far = [];
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.isPlayer || u.team !== PU.team || u.name || u.invuln || u.group?.isPlayerSquad || F._kaL.includes(u.group) || (u.type !== 'ashigaru' && u.type !== 'gun' && u.type !== 'bow')) continue;
        if (!(u.offscreen || u._fogSee === false)) continue;
        const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d > 120) far.push([d, u]);
      }
      far.sort((a, b) => b[0] - a[0]);
      for (const [, u] of far) { if (need-- <= 0) break; rt.army.despawn(u); }
    }
  }
  F._kaS = rt.t;
  const g = allyGroup(rt, { faction: 'maeda', name: '前田の後続', anchor: at, popOk: true, facing: Math.atan2(P.x - at.x, P.z - at.z), width: 4, aggro: 10, noRout: true, formation: 'yari' },
    dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }, { type: 'bow', n: 1 }], MAEDA));
  g.defMult = 1.2; g.dmgMult = 0.8;
  g._kaM = rt.t; marchTo(rt, g, { x: P.x, z: P.z }, 0); g.speed = 4.2;
  F._kaL.push(g);
}

function marchTo(rt, g, to, k = 0) {
  if (!g || !g.count || g.routed) return;
  const c = g.center(), at = { x: to.x + (k % 2 ? 3 : -3) * Math.ceil(k / 2), z: to.z + 3 * k };
  // 後列のずれで金子丸の南柵の外を終点にしない。全隊が木戸から曲輪の内へ入る。
  const fort = WAY_FORTS.find((f) => to.x > f.poly[0][0] && to.x < f.poly[1][0] && to.z > f.poly[0][1] && to.z < f.poly[2][1]);
  if (fort) {
    at.x = Math.max(fort.poly[0][0] + 3, Math.min(fort.poly[1][0] - 3, at.x));
    at.z = Math.max(fort.poly[0][1] + 3, Math.min(fort.poly[2][1] - 3, at.z));
  }
  routeAt(c.x, c.z, RG); const s0 = RG.s, d0 = RG.d, rx = RG.x, rz = RG.z;
  routeAt(at.x, at.z, RG); const s1 = RG.s;
  const path = [];
  if (d0 > 3) path.push([rx, rz]);
  if (s1 > s0) for (let i = Math.floor(s0) + 1; i <= Math.floor(s1); i++) path.push(ROUTE[i]);
  else for (let i = Math.ceil(s0) - 1; i >= Math.ceil(s1); i--) path.push(ROUTE[i]);
  path.push([at.x, at.z]);
  // 遅れた兵も現在地から木戸と道を歩く。画面外でも位置を飛ばさない。
  g.focus = null; g.dest = null; g.fixed = false;
  g.anchor = { x: c.x, z: c.z }; g.path = path; g.pathIdx = 0;
  g.order = 'path'; g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true; g.speed = 3.4;
  g.onArrive = (q) => { q.order = 'attack'; q.path = null; q.roadColumn = false; q.formation = 'yari'; q.anchor = at; q.seekRange = 30; q._fitAt = 0; };
}

// ---- 曳橋と石段（形は一つずつにまとめる。毎コマ new しない） ----
function bridgeAndSteps(...a) { return drainSteps(bridgeAndStepsK(...a)); }
function* bridgeAndStepsK(rt) {
  const W = rt.world;
  // 床の経路判定だけでなく、人と馬を押し戻す実際の当たりにも同じ線を渡す。
  const barrier = (o) => {
    addWall(o);
    Object.assign(solidSeg(o.ax, o.az, o.bx, o.bz, o.r), { yBot: o.y0, yTop: o.y1, bodyOverlap: true });
  };
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.9 });
  const box = (parts, w, h, d, x, y, z, ry = 0, pitch = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (pitch) g.rotateX(pitch); g.rotateY(ry); g.translate(x, y, z); parts.push(g); };
  const merge = (parts, mat) => {
    let n = 0; for (const g of parts) n += g.attributes.position.count;
    const hasUv = parts.every((g) => g.attributes.uv);   // 石段の石は石肌の絵を貼るので uv も運ぶ
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = hasUv ? new Float32Array(n * 2) : null, idx = []; let o = 0;
    for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (uv) uv.set(g.attributes.uv.array, o * 2); for (const i of g.index.array) idx.push(i + o); o += g.attributes.position.count; g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = true; m.userData.camBlock = true; m.matrixAutoUpdate = false; m.updateMatrix(); rt.scene.add(m);
  };
  // 曳橋：南の袂から北の袂へ。両岸の高さの差は、床をゆるく傾けてつなぐ
  const ax = BRIDGE_S.x, az = BRIDGE_S.z + 1, bx = BRIDGE_N.x, bz = BRIDGE_N.z - 1;
  yield 1; const ya = W.heightAt(ax, az) + 0.3, yb = W.heightAt(bx, bz) + 0.3, len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az);
  const mx = (ax + bx) / 2, mz = (az + bz) / 2, ux = Math.sin(ry), uz = Math.cos(ry), px = uz, pz = -ux;
  // len は地図上の長さ。傾ける桁と手すりには斜面の実長を使い、
  // 見える両端を歩行床・横の当たりと同じ袂まで届かせる。
  const y = (ya + yb) / 2, rise = yb - ya, slopeLen = Math.hypot(len, rise), pitch = -Math.atan2(rise, len);
  const planks = [], boards = [[], [], []];
  // 床：二本の桁の上に、渡り板を一枚ずつ横に並べる（一枚板の箱に見えた。11/8 critic60）。板の幅・色・反りを少しずつ違える
  yield 1; for (const s of [-0.9, 0.9]) box(planks, 0.3, 0.34, slopeLen, mx + px * s, y - 0.25, mz + pz * s, ry, pitch);
  const nb = Math.floor(len / 0.34);
  for (let k = 0; k < nb; k++) {
    yield 1; const t = (k + 0.5) / nb - 0.5, r = Math.sin(k * 12.9898) * 43758.5453 % 1;
    const cx = mx + ux * t * len, cz = mz + uz * t * len, cy = y + (yb - ya) * t;
    box(boards[k % 3], 3.4 + Math.abs(r) * 0.3, 0.09, 0.31, cx + px * r * 0.12, cy - 0.02 + Math.abs(r) * 0.03, cz + pz * r * 0.12, ry);
  }
  for (const s of [-1, 1]) {
    yield 1; box(planks, 0.16, 0.16, slopeLen, mx + px * s * 1.6, y + 1.0, mz + pz * s * 1.6, ry, pitch);
    // 見える手すりと同じ場所で横への通り抜けを止める。両端は開け、橋の床へ進める。
    barrier({ ax: ax + px * s * 1.6, az: az + pz * s * 1.6, bx: bx + px * s * 1.6, bz: bz + pz * s * 1.6,
      r: 0.12, y0: Math.min(ya, yb) - 0.2, y1: Math.max(ya, yb) + 1.2 });
    for (let k = -2; k <= 2; k++) {
      const cx = mx + ux * k * len / 5 + px * s * 1.6, cz = mz + uz * k * len / 5 + pz * s * 1.6, cy = y + (yb - ya) * k / 5;
      box(planks, 0.18, 1.0, 0.18, cx, cy + 0.5, cz);
      const gy = W.heightAt(cx, cz);
      if (gy < cy - 0.4) box(planks, 0.3, cy - gy + 0.2, 0.3, cx, (cy + gy) / 2 - 0.1, cz);
    }
  }
  yield 1; merge(planks, wood);
  [0x5e4a35, 0x4b3a2a, 0x6a5741].forEach((c, i) => merge(boards[i], new THREE.MeshStandardMaterial({ color: c, roughness: 0.92 })));
  addRamp({ ax, az, bx, bz, w: 3.4, ya: ya + 0.11, yb: yb + 0.11 });
  // 石段：北の袂から踊り場へ北に上り、直角に折れて西の冠木門へ（発掘で戻された御主殿の虎口）。段ごとに地面の上へ薄い石を据える
  // 一段を大小の野面の石三〜四つで組む（灰色の箱の重なりに見えた。11/8 critic60）。石ごとに幅・高さ・出・色を違える
  const stones = [[], [], []];
  let sd = 7;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  // 大小を替えた箱だけでは切石の段に見える。角を落とした野面の輪郭と
  // 石肌の起伏を付け、中心だけでなく端の根元も実際の斜面へ埋める。
  const stepStone = (parts, w, h, d, x, z, rot) => {
    const rim = [[-.5, -.32], [-.32, -.5], [.32, -.5], [.5, -.32], [.5, .32], [.32, .5], [-.32, .5], [-.5, .32]];
    const pos = new Float32Array(48), uvs = new Float32Array(32), index = [], c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i < 8; i++) {
      const lx = rim[i][0] * w * (.94 + rnd() * .12), lz = rim[i][1] * d * (.94 + rnd() * .12);
      const px = x + lx * c + lz * s, pz = z - lx * s + lz * c, ground = W.heightAt(px, pz);
      pos.set([px, ground - .12, pz], i * 3);
      pos.set([px, ground + h - .12 - rnd() * .045, pz], (i + 8) * 3);
      // 石肌の絵は上から見た位置で貼る（側は低いので伸びが目立たない）。下の輪は少しずらして側の面に縞を出す
      uvs.set([px * 0.55 + 0.17, pz * 0.55 + 0.11], i * 2); uvs.set([px * 0.55, pz * 0.55], (i + 8) * 2);
      const j = (i + 1) % 8;
      index.push(i, i + 8, j + 8, i, j + 8, j);
    }
    for (let i = 1; i < 7; i++) index.push(8, 9 + i, 8 + i, 0, i, i + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); g.setIndex(index); g.computeVertexNormals();
    parts.push(g);
  };
  const flight = (sx, sz, tx, tz, n) => {
    const sr = Math.atan2(tx - sx, tz - sz), cx = Math.cos(sr), cz = -Math.sin(sr);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = sx + (tx - sx) * t, z = sz + (tz - sz) * t;
      let u = -2.1;
      while (u < 2.05) {
        const w = Math.min(2.1 - u, 0.7 + rnd() * 0.8), h = 0.3 + rnd() * 0.1, d = 0.95 + rnd() * 0.25, o = (rnd() - 0.5) * 0.12;
        if (w < 0.15) break;   // 端の薄片を負の幅の石にしない。隙間は地面が受ける。
        const c = u + w / 2;
        // 中央の高さで横一列に置くと、坂の低い側の石が宙に浮く。石ごとの足元へ据える。
        const px = x + cx * c + Math.sin(sr) * o, pz = z + cz * c + Math.cos(sr) * o;
        stepStone(stones[Math.floor(rnd() * 3)], w - 0.06, h, d, px, pz, sr + (rnd() - 0.5) * 0.06);
        u += w;
      }
    }
  };
  yield 1; flight(BRIDGE_N.x, BRIDGE_N.z, LANDING.x, LANDING.z + 2, 9);
  // 横一枚の下地は坂の低い側へ浮いて見える。踊り場も石ごとに据え、隙間には地面を見せる。
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    stepStone(stones[(i + j) % 3], 1.24, .34, 1.24, LANDING.x + (i - 1.5) * 1.25, LANDING.z + (j - 1.5) * 1.25, (rnd() - .5) * .06);
  }
  flight(LANDING.x - 2.5, LANDING.z - 0.5, KOGUCHI.x + 2, KOGUCHI.z + 0.5, 13);
  // 11/18 22時 クラウド持ち主（⑥写真）：踏石が絵の無い灰色の平たい板に見えた→石垣と同じ野面の石肌（castleStoneMat）に色の違いを掛ける
  //   石垣の素材は頂点の色を読む。踏石は色を持たないので vertexColors を外す
  yield 1; const stoneBase = castleStoneMat('warishiGrain');
  [0xc9c3b6, 0xa9a397, 0xd6cfc0].forEach((c, i) => { const m = stoneBase.clone(); m.vertexColors = false; m.color = new THREE.Color(c); m.roughness = 0.97; merge(stones[i], m); });
  // 石段を挟む野面の石垣（低い段々）。上の段から折れの所へ横矢がかかる
  // 二つの段（base の TORA_A・TORA_B）の縁を留める石垣。天端は段の高さ
  // 辺ごとに積み、出隅で法の傾きの隙間が開かないよう、両端を少し伸ばして重ねる
  const wall = (pts, topY) => {
    for (let i = 0; i < pts.length - 1; i++) {
      // 出隅は重ねるが、開いた石段の口へ伸ばし過ぎて騎馬の幅を塞がない。
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az), ex = (bx - ax) / l * 0.6, ez = (bz - az) / l * 0.6;
      const a = [ax - ex, az - ez], b = [bx + ex, bz + ez];
      // 11/19 クラウド持ち主（⑥写真：三人称で本人が虎口の石垣の陰に入り、石垣の上から馬の背だけが見えた）：石垣にカメラの当たりを付け、壁の手前へ寄せる
      const ig = ishigaki(W, [a, b], { out: 1, topY, minH: 1.2, maxH: 4.2, lean: 0.12, noKit: true });
      ig.traverse((o) => { if (o.isMesh) o.userData.camBlock = true; });
      rt.scene.add(ig);
      // 手置きの石垣は見た目だけ。野面積みを保ち、見える延長部分まで高さ付きの当たりを付ける。
      barrier({ ax: a[0], az: a[1], bx: b[0], bz: b[1], r: 0.35, y0: topY - 4.2, y1: topY + 0.22 });
    }
  };
  yield 1; wall([[64, 20], [77, 20], [77, TORA_A(77)], [64, TORA_A(64)]], 15.4);   // 下の段：川・北への上り・西への上りの三方を見下ろす（横矢）
  wall([[64, -4], [64, TORA_B(64)], [82, TORA_B(82)], [82, -4]], 17.9);   // 上の段：西への上りの北
  // 上の冠木門（復元の門と同じ、柱二本に冠木）
  rt.scene.add(kabukimon(W, KOGUCHI.x + 1, KOGUCHI.z + 0.4, 4.6, Math.PI / 2, { doors: false }));
  // 尾根の柵門（金子丸と高丸の間）
  rt.scene.add(kabukimon(W, 50, -68, 4.4, Math.atan2(-16, -10), { doors: false }));
  if (TAKI_ON && typeof document !== 'undefined') rt.t11Taki = buildTaki(rt, W);   // 12/31 K1756-112 文句9：御主殿の滝（絵が描けない試しでは作らない）
  // K666（kaito 11/25「城とか砦系はこういう隙間がないか全部チェック」）：尾根の柵門が柵の無い尾根に独りで立っていた。
  //   門の柱から尾根の両の肩（各 7m）へ柵を張る。当たりは本人だけ（兵の通り道と段の運びは変えない）
  yield 1; { const r = Math.atan2(-16, -10), tx = Math.cos(r), tz = -Math.sin(r), h = 4.4 / 2 + 0.25;
    for (const sd of [-1, 1]) {
      yield 1; const seg = [50 + sd * tx * h, -68 + sd * tz * h, 50 + sd * tx * (h + 7), -68 + sd * tz * (h + 7)];
      rt.scene.add(palisade(W, seg));
      Object.assign(solidSeg(seg[0], seg[1], seg[2], seg[3], 0.35), { yTop: W.heightAt(50, -68) + 2.4, playerOnly: true });
    } }
}

// ---- 旗と篝火：前田の寄せ口・北条の曲輪 ----
function flags(rt) {
  const W = rt.world;
  rt.scene.add(jinmaku(W, START.x + 10, START.z, 12, 9, 4, { mon: 'maeda', people: false }));   // 幕の内の床几には本物の利家が座る（作り物の大将と二人にしない）
  // 霧の夜討ちで城方に気づかれずに寄せた（明るい寄せ口に幟がずらりと立っていた。11/8 critic60）：寄せ口に篝火を焚かず、幟は幕の後ろの一本だけ
  rt.scene.add(nobori(W, START.x + 16, START.z - 6, 'maeda', 6));
  // 11/19 クラウド持ち主（③幟の林・絵で分かる進み）：曲輪が落ちたら北条の幟を倒し、同じ所に前田の梅鉢の幟を立てる（plantMaeda）。北条の幟は場所と一緒に覚える
  // 11/21 cloud-21（司令塔：天王寺と携帯の120秒で並べて薄い所＝中景）：曳橋の段で橋の南の袂から寄せ口までの谷が、旗の無い暗い野だった。
  //   K285 の内（兵は足さない）で、谷の両の縁に寄せ手の前田の幟の列を立てる
  if (!(typeof location !== 'undefined' && /k21off=1/.test(location.search))) for (let i = 1; i < 8; i++) {
    const t = i / 8, x = BRIDGE_S.x + (START.x - BRIDGE_S.x) * t, z = BRIDGE_S.z + (START.z - BRIDGE_S.z) * t;
    for (const side of [-1, 1]) { const f = nobori(W, x, z + side * 12, 'maeda', 5 + (i % 2) * 0.8); if (f) { f.userData.k21nobori = true; rt.scene.add(f); } }
  }
  rt.t11Hojo = [];
  for (const [x, z] of [[128, 44], [128, 60], [56, -16], [24, 10], [80, -38], [34, -70], [-16, -96], [-70, -126], [-90, -144]]) { const o = nobori(W, x, z, 'hojo', 5); rt.scene.add(o); rt.t11Hojo.push({ o, x, z }); }
  for (const [x, z] of [[OTE.x, OTE.z - 6], [KOGUCHI.x + 3, KOGUCHI.z - 4], [KANEKO.x - 6, KANEKO.z], [HON.x + 6, HON.z]]) rt.scene.add(kagaribi(W, x, z));
  // 11/18 クラウド35（K365 城の見た目）：大手の谷から尾根の上の曲輪の篝火が一つも見えず、夜の山城が黒い山だけだった。
  //   城方の曲輪の口と篝火の所に、霧の奥でも小さな橙に見える火の点を置く（props.js の farFireDots・光源は増やさない）
  const far = [[KANEKO.x - 6, KANEKO.z], [72, -34], [66, -58], [38, -76], [18, -92], [-12, -104], [-38, -110], [-66, -134], [HON.x + 6, HON.z], [HON.x - 8, HON.z - 10]];
  // 11/19 06時 クラウド持ち主（⑥写真 260秒 坂の段：橙の点が何も無い所の宙に浮く）：点の下に篝火の籠と薪を立てる。
  //   篝火は籠と薪の二つの束で描き、照りは近い三つだけ（props.js の kagaPool）なので、描く回数と光源は増えない。点は籠の火の高さへ
  for (const [x, z] of far.slice(1, 8).concat(far.slice(9))) rt.scene.add(kagaribi(W, x, z));
  // 11/21 クラウド持ち主（⑥写真 250秒 坂の段）：夜が明けて青空の下でも橙の点が尾根の上の宙に浮いていた→ world を渡し、夜明けと共に消す（小田原と同じ）
  rt.scene.add(farFireDots(far.map(([x, z]) => [x, W.heightAt(x, z) + 1.42, z]), W));
}

// 落ちた曲輪（at の r m 内）の北条の幟を前田の幟に替える。一つの曲輪に一度だけ。幟の形は始めに作った物と同じ（材質は使い回し）
function plantMaeda(rt, at, r = 26) {
  for (const h of rt.t11Hojo || []) {
    if (h.done || Math.hypot(h.x - at.x, h.z - at.z) > r) continue;
    h.done = true; h.o.visible = false;
    rt.scene.add(nobori(rt.world, h.x + 1.2, h.z + 0.8, 'maeda', 5));
  }
}

// 高丸の守りは、本人が柵門へ押し上げてから刻限を数える。
// 遠くで味方だけが敵を崩した場合も、門前へ来るまで目標を残す。
const K1224T11R = !(typeof location !== 'undefined' && /[?&]k1224t11r=0\b/.test(location.search));
function ridgeGateFight(o) {
  const s = DP.fight(o), tick = s.tick;
  s.limit = Infinity;
  s.tick = (rt, C, m, ctx, el, dt) => {
    const p = rt.player.u.pos;
    const gateDist = Math.hypot(p.x - C.at.x, p.z - C.at.z);
    if (C._t11GateAt == null && (gateDist < 30 || (el >= 120 && gateDist < 45))) C._t11GateAt = el;
    // 門前の四十五mまで押し上げて戦った時間も参加に数える。
    // 共通の四十四mだけでは一mの境で長く戦っても時切れ負けになる。
    if (C._t11GateAt != null && gateDist < 45) C._t11GateNear = (C._t11GateNear || 0) + dt;
    const done = tick(rt, C, m, ctx, el, dt);
    if (done && C._t11GateNear >= 15) C.nearT = Math.max(C.nearT || 0, 15);
    if (el - C._t11GateAt >= 90 && C._t11GateNear >= 60) C.nearT = Math.max(C.nearT || 0, el * 0.5);
    C.goal = C.at;
    if (C._t11GateAt == null) return false;
    // 分けて出る守兵が揃う前に空と判定すると、門前の攻防を飛ばしてしまう。
    if (C.pend?.length || C.groups.some((g) => g._dpFill)) return false;
    if (done) return true;
    // 門前で一分半戦っても残兵が柵や味方に塞がれた時は、高丸へ退かせる。
    // 刻は本人が門前へ押し上げてから数え、離れて待つだけでは進まない。
    // 門前から手当てに退いた時間は攻防に数えない。参加不足のまま
    // 時間切れにすると、戻って戦えるのに持ち場の失敗になってしまう。
    if (el - C._t11GateAt >= 90 && C._t11GateNear >= 60) { C.timeout = true; return true; }
    return false;
  };
  return s;
}

// 曲輪の守り（段の敵の組の形）：鉄砲は上から撃つ
//   守り手は柵・虎口の内に留まる（柵の外の平地へぞろぞろ出て来た。11/8 critic60）：寄せ手が内へ入るまで追わない（追う輪を十六歩に）
// 出す位置だけでなく持ち場も同じ所へ。b_depth は off が無いと曲輪の中央を持ち場にし直す。
const keep = (name, at, list, o = {}) => ({ name, from: { x: at.x + (o.dx || 0), z: at.z + (o.dz || 0) }, off: { x: o.dx || 0, z: o.dz || 0 }, width: o.width || 8, list, seek: o.seek || 16, morale: o.morale || 92, ...(o.noGuard ? { noGuard: true } : {}) });

// 初手と後から来る新手の両方に持ち場を渡す。打って出る組・退く組は別の段のまま。
const K1211HC = !(typeof location !== 'undefined' && /[?&]k1211hc=0\b/.test(location.search));
function kuruwaFight(o) {
  const s = DP.fight(o), start = s.start, tick = s.tick, end = s.end;
  const k = PLAN.kuruwa.find((q) => q.name === o.title);
  const bind = (C) => {
    for (const g of C.groups) if (!g.t11Kuruwa) {
      g.t11Kuruwa = k; g.stay = true; g.noAI = true;
      // 11/28 17:30 UTC クラウド 八王子の持ち主（K582 携帯 歴史好き bot ★★ 305秒「金子家重の組[attack]8・金子丸の奥の槍[attack]7 が止まったまま」）：
      //   曲輪の内に留める守りは、寄せの号令のまま柵際で外の寄せ手へ届かず棒立ちだった→柵の内では構えて待ち（hold）、十五m 内へ来た敵と斬り合う。
      //   本人へ打ってかかる下知（focus・attack）は後から今まで通り掛かる（数・強さは同じ）
      if (g.order === 'attack' && !g.focus) g.order = 'hold';
    }
  };
  s.start = (rt, C, m, ctx) => {
    start(rt, C, m, ctx); bind(C); C.k1211 = rt.stats?.kills || 0;
    // 12/19 07:55 UTC クラウド 八王子の持ち主（天王寺の関所 付け入り〜御主殿の段 九十四秒 斬り合い4：描かずの探りで、御主殿の守りが共通の spawn_hide で
    //   大手の道の八十五m 先へ移され、館の西の外 (1,-20) から歩いて戻る間、館の前の本人は四十秒だれとも斬り合わず立っていた）：
    //   曲輪の守りは前から曲輪の内に籠もっていた備なので、本人の四十五m より遠い（石垣の上の曲輪の内＝下から見えない）時はその場に立てる（popOk）。?k1219t11d=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1219t11d=0/.test(location.search))) {
      const P = rt.player?.u?.pos;
      for (const g of C.groups) if (P && !g.popOk && !g.routed) {
        const c = g.anchor || (g.count ? g.center() : null); if (!c) continue; let hid = Math.hypot(c.x - P.x, c.z - P.z) > 45;
        //   近くても本人との間に塀・石垣があれば見えない（共通の spawn_hide の見え方と同じ測り）
        if (!hid) { try { hid = !!rt.army.wallBetween?.({ x: P.x, z: P.z }, -1, c); } catch (e) { hid = false; } }
        g._t11Pop = hid ? 1 : 0; if (hid) g.popOk = true;
      }
    }
    // 大手側の口を指す。曲輪の中央を直に指すと柵や石垣の角で止まる。
    if (k) {
      const gap = k.gapAt[0];
      C.entryGoal = { x: gap[0] + (C.at.x - gap[0]) * 0.2, z: gap[1] + (C.at.z - gap[1]) * 0.2 };
    }
    // 坂から退いた射手も金子丸の守り。段で新しく出した組だけに絞ると、
    // この組だけ柵の外まで寄せ手を追い、曲輪の内に留まらなかった。
    const bow = rt.flags.slopeBow;
    if (o.title === '金子丸' && bow && !bow.routed) {
      // 持ち場だけでなく制圧対象にも加える。外すと射手を残して曲輪が落ち、
      // 段の終わりの退く下知も届かず、落城後まで射ち続けてしまう。
      if (!C.groups.includes(bow)) {
        C.groups.push(bow);
        C.nTot = (C.nTot || 0) + live(bow);
      }
      bow.t11Kuruwa = k; bow.stay = true; bow.noAI = true;
    }
  };
  s.end = (rt, C, m, ctx) => {
    end(rt, C, m, ctx);
    for (const g of C.groups) retreat(g);
  };
  s.tick = (rt, C, m, ctx, el) => {
    // 味方だけが守りを崩しても、離れた本人の目標まで済ませない。
    // 曲輪へ入った事を残し、最後の敵を追って外へ出た時は引き返させない。
    const p = rt.player.u.pos;
    if (k && p.x >= k.poly[0][0] && p.x <= k.poly[1][0] && p.z >= k.poly[0][1] && p.z <= k.poly[2][1]) C.entered = true;
    // 11/18 クラウド持ち主：山下曲輪で曲輪の外を追い回し段が二百六十秒続いた回（act bot 734秒）。三分→一分・五分→二分へ
    // 11/18 クラウド k365-26（見回り）：act bot が高丸の段で900秒、曲輪の外で止まり時間切れ。段の長さ＋三分を過ぎ、本人が曲輪の口か縁の16m内まで来ていれば入った事にする
    if (!C.entered && k && el >= s.max + 60 && (k.gapAt.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 16) ||
        (p.x >= k.poly[0][0] - 16 && p.x <= k.poly[1][0] + 16 && p.z >= k.poly[0][1] - 16 && p.z <= k.poly[2][1] + 16) ||
        (el >= s.max + 120 && Math.hypot(p.x - (k.poly[0][0] + k.poly[1][0]) / 2, p.z - (k.poly[0][1] + k.poly[2][1]) / 2) < 45))) C.entered = true;
    const done = tick(rt, C, m, ctx, el);
    bind(C);
    // 12/12 10:35 UTC クラウド 八王子の持ち主（天王寺の関所 T=300：御主殿の段八十秒、本人の百m 内の敵61・斬り合い中央2＝守りは庭の奥で構えたまま、本人が庭の中央に立っても十m の外で待った）：
    //   o.pressP の曲輪は、本人が囲いの内へ入り命が四割以上なら、三十m 内の守りが本人へ打ってかかる（命が落ちれば外す・数と強さは同じ）
    if (o.pressP && C.entered && (C._ppT = (C._ppT || 0) - 1) <= 0) {
      C._ppT = 20;
      const PU = rt.player.u, want = PU?.alive && PU.hp >= PU.maxHp * 0.4;
      for (const g of C.groups) {
        if (!g.count || g.routed || g.order === 'flee' || g.order === 'retreat' || C.withdrawn) continue;
        const c = g.center(), near = want && Math.hypot(c.x - p.x, c.z - p.z) < 30;
        if (near && g.focus !== PU) { g.focus = PU; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 30); for (const u of g.units) if (u.type === 'samurai' || u.type === 'busho') u.poiseVsP = true; }
        else if (!near && g.focus === PU) { g.focus = null; g.order = 'hold'; for (const u of g.units) if (u.target === PU) { u.target = null; u.aiT = 0; } }
      }
    }
    // 制圧の行き先は曲輪の中央。敵の平均位置を追うと、石垣の角や柵際で止まり続ける。
    C.goal = !C.entered && C.entryGoal ? C.entryGoal : C.at;
    // 分けて現れる守兵が揃う前は、残兵なしと数えて曲輪を落とさない。
    if (C.pend?.length || C.groups.some((g) => g._dpFill)) return false;
    // 守兵が崩れると共通の行き先は組の中心へ戻る。柵外へはぐれた兵や
    // 重傷者の位置で待たず、まず目標の曲輪へ入れるようにする。
    // 木戸を残兵が塞ぐ時は「入った後」だけの打ち切りでは道が開かない。
    // 新手まで受けた長い攻防の後、本人が木戸へ押し上げたら守りへ退く下知。
    // 退却と達成を分け、外で待っただけでは曲輪を取った事にしない。
    // 11/18 一戦を4〜7分に：本人が曲輪の口か内へ着いていれば、段の上限（max）で残りの守りは本丸の方へ退く（前は max＋200秒）
    // 11/18 20時 クラウド持ち主（act bot「本人が近藤を討つのは三回に一回」＝本人の四〜六m で段の終わりの討死）：
    //   名のある守将（o.holdName）が生きて本人の二十m 内にいる間は、段の上限から三十秒まで曲輪を落とさず、守将は本人へ斬りかかる
    // 12/25 21時の回 クラウド 八王子の持ち主（act bot 2037：山下曲輪の近藤出羽守が味方の四m で討たれた＝名のある将 本人1・味方1）：
    //   名のある守将（o.holdName）は本人でない者の刃を三割五分だけ受ける（天王寺・太田と同じ共通の takeNonPlayer・命と太刀は同じ）。?k1225t11hn=0 で前
    if (o.holdName && !C._hn && !(typeof location !== 'undefined' && /[?&]k1225t11hn=0\b/.test(location.search || ''))) {
      const hn = rt.army.units.find((u) => u.name === o.holdName && u.alive);
      if (hn) { C._hn = true; if (hn.takeNonPlayer == null) hn.takeNonPlayer = 0.35; }
    }
    const hb = o.holdName && el >= s.max - 10 && el < s.max + 30 && (C._hb || (C._hb = rt.army.units.find((u) => u.name === o.holdName)));
    if (rt.player.u?.alive && rt.player.u.hp > 0 && hb && hb.alive && !hb.dying && !hb.fleeing && hb.group && !hb.group.routed && hb.group.order !== 'flee' && Math.hypot(hb.pos.x - p.x, hb.pos.z - p.z) < 20) {
      hb.group.focus = rt.player.u;   // 崩れて退く組は引き留めない（act bot「崩れた部隊が、また戦っている」）
      hb.poiseVsP = true; hb.officerBackUntil = 0; hb.target = rt.player.u; hb.aiT = 0;
      return false;
    }
    // 12/11 kaito_play_1211（act bot：山下曲輪・曳橋・御主殿の「討て」の三段が本人の討ち取り0のまま、段の上限 45秒で守りが退いて済んだ＝本人がやらずに済む）：
    //   上限で守りを退かせるのは、この段で本人が二人討った後か、上限から四十五秒たった後（K804：一戦は15分ほど）。?k1211hc=0 で前
    const k1211ok = !K1211HC || (rt.stats?.kills || 0) - (C.k1211 || 0) >= 2 || el >= s.max + 45;
    if (!C.withdrawn && !C.later?.length && el >= s.max && k && k1211ok &&
        (C.entered || k.gapAt.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 12))) {
      C.withdrawn = true;
      for (const g of C.groups) retreat(g);
    }
    // 11/18 クラウド持ち主：act bot が金子丸の北の口 (72,-34) の三m 外で、守りが退いた後も百五十秒立ち尽くした（ピンも無く、遊ぶ人にも次が分からない）。
    //   守りが退いた後は、曲輪の口の十m 内まで来ていれば入った事にする
    if (!C.entered && C.withdrawn && k && k.gapAt.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 10)) C.entered = true;
    // 味方が先に守りを崩しても、本人には入口の印を残す。
    // 離れたまま時間だけで曲輪を落とすと、次の段の場所が分からなくなる。
    if (!C.entered) return false;
    if (C.withdrawn) return true;
    if (done) return true;
    // 通しで残兵の組を追い続けて止まった。新手を含む守備の八割を崩せば制圧し、
    // 長引いても六割を崩して本人が曲輪にいる時は残兵を退かせる。待つだけでは済ませない。
    if (C.later?.length) return false;
    let left = 0;
    // 11/14 クラウド：御主殿の守り19人が石垣の外の角 (17,15) に重なって止まり、本人が届かず段が950秒続いた。
    //   一分を過ぎたら、曲輪の外（縁から三歩より外）へはぐれた守りは残りの数に入れない（段の終わりに退かせる）
    for (const g of C.groups) {
      if (!k || el < 60) { left += live(g); continue; }
      if (!live(g)) continue;
      for (const u of g.units) {
        if (!u.alive || u.gone || u.dying || u.fleeing || u.evacuatedWound || u.rearWound || u.downed || u.noTarget || u.woundOut) continue;
        if (u.pos.x >= k.poly[0][0] - 3 && u.pos.x <= k.poly[1][0] + 3 && u.pos.z >= k.poly[0][1] - 3 && u.pos.z <= k.poly[2][1] + 3) left++;
      }
    }
    const total = C.nTot || C.n0 || 0;
    const inside = k && p.x >= k.poly[0][0] && p.x <= k.poly[1][0] && p.z >= k.poly[0][1] && p.z <= k.poly[2][1];
    // 11/14 クラウド：act bot で高丸の段が370秒続き、戦が上限で切れた。曲輪へ入った後、段の長さ＋二分を過ぎて守りの四割を崩していれば残兵を退かせる
    return total > 0 && (left <= total * 0.2 || (inside && el >= s.max && left <= total * 0.4) || (el >= s.max + 120 && left <= total * 0.6));
  };
  return s;
}

// 付け入り（docs/kaito_refs_1103 の山中城の型・kaito 11/3）：御主殿の城兵が冠木門を開いて石段を下り、曳橋を渡って打って出る。
//   ① 曳橋の南の袂で迎え撃つ → 半ばを討つと石段を退く ② 退く敵に紛れて冠木門へ駆け込めば、門を閉める間を与えず御主殿へなだれ込む（F.tsukeiri）。
//   遅れれば門は固められ、虎口の上の段から鉄砲を撃ちかける新手を石段の上で討たねばならない。段は b_depth.js の形（start・tick・end）
// 打って出る組は石段の踊り場から（冠木門から歩くと、袂に着いても霧の中に誰もいなかった。11/8 critic60）
const SALLY_PATH = [[LANDING.x, LANDING.z], [BRIDGE_N.x, BRIDGE_N.z], [BRIDGE_S.x, BRIDGE_S.z + 3]];
const BACK_PATH = [[BRIDGE_N.x, BRIDGE_N.z], [LANDING.x, LANDING.z], [KOGUCHI.x + 2, KOGUCHI.z + 0.5], [GOSHU.x + 8, GOSHU.z]];
const TSUKE_SEC = 35;
const liveNear = (g, at, r) => {
  if (!live(g)) return 0;
  let n = 0;
  for (const u of g.units) if (canRejoin(u) && !u.noTarget && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < r) n++;
  return n;
};
// 11/19 クラウド持ち主（K281 の数え：曳橋への移り 130〜154秒は本人の六十m 内の敵0〜3人で空の歩き）：
//   山下曲輪が落ちたら、御主殿の虎口の上の段の鉄砲衆が先に射座に着き、谷の道を来る寄せ手へ霧の中から撃ちかける（打って出る段でもそのまま援ける）。
//   射座に留まり降りて来ない（前に谷へ置いた橋の番は山下曲輪の戦に引き込まれた）
function spawnKoguchiGun(rt) {
  const F = rt.flags;
  if (live(F.sallyGun)) return F.sallyGun;
  const gun = F.sallyGun = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '虎口の鉄砲', anchor: { x: 70, z: 15 }, facing: Math.PI, width: 9, aggro: 3, morale: 90, order: 'hold', noRout: true,
    stay: true, noAI: true },
    dress([{ type: 'gun', n: 6 }, { type: 'ashigaru', n: 3 }], HOJO));
  gun.dmgMult = 0.5;
  return gun;
}
// 1/2 クラウド T2（K1756-112 尾根の鉄砲・docs/specs/t2_hachioji_0102.md）：霧の谷と山下曲輪の段の間だけ、谷の道の北の尾根（高さ十六〜二十一m・道まで四十五〜五十m）から
//   北条の鉄砲六人が撃ち下ろす。段が替われば尾根の奥へ退く（退いた兵は今の決まりで画面の外だけ外す）。一発の傷は虎口の鉄砲の半分。?t2one=1 で入る（既定は切）
const T2ONE = typeof location !== 'undefined' && /[?&]t2one=1(&|$)/.test(location.search), ONE = { x: 140, z: 3 };
function oneGun(st) {
  if (!T2ONE) return st;
  const s0 = st.start;
  st.start = (rt, ...a) => {
    const r = s0 ? s0(rt, ...a) : undefined;
    // 開戦六秒の内に立てる（後から立てると共通の K1228「枠の中に湧かせない」で谷の下へ回され、尾根に着かない）。始めは本人から百十m 先の霧の奥
    rt.after(0.6, () => {
      const F = rt.flags; if (F.oneG) return;
      const g = F.oneG = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '尾根の鉄砲', anchor: ONE, facing: 0, width: 12, aggro: 3, morale: 90, order: 'hold', noRout: true, stay: true, noAI: true, capKeep: 6, noSleepFar: true },
        dress([{ type: 'gun', n: 6 }], HOJO));
      if (!g) return;
      // 本人が尾根の下へ掛かる（x≦178）までは霧の奥に伏せ、撃たず狙われない（共通の決まり：狙われない敵は撃てない）。掛かったら的に入り、撃ち始める
      g.dmgMult = 0.25; g.fire = false; g.hidden = true; for (const u of g.units) u.noTarget = true;
      const look = () => {
        const P = rt.player?.u?.pos; if (!P || (P.x > 178 && !(F.dp?.on && F.dp.i >= IX.ote))) { rt.after(0.5, look); return; }
        g.fire = true; g.hidden = false; for (const u of g.units) u.noTarget = false; aim();
      };
      // 濃い霧で兵の見通しは二十〜五十m に縮む（weather_gameplay.js）ので、谷の松明とざわめきを目当てに撃たせる：込め終えた鉄砲へ、六十五m 内の近い寄せ手を一秒ごとに二人まで渡す（三人に一人は本人）
      const aim = () => {
        const A = rt.army, P = rt.player?.u; if (g.order === 'retreat' || !g.count || !P) return;
        let n = 0;
        for (const u of g.units) {
          if (n > 1 || !u.alive || u.sidearm || u.atk || u.reload || u.cd > 0) continue;
          let t = null, bd = 65;
          if (u.id % 3 === 0 && P.alive && Math.hypot(P.pos.x - u.pos.x, P.pos.z - u.pos.z) < 65) t = P;
          else for (const o of A.units) { if (o.team !== P.team || !o.alive || o.gone || o.fleeing || o.noTarget || o.isPlayer) continue; const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z); if (d > 12 && d < bd) { bd = d; t = o; } }
          if (!t) continue;
          const dur = t === P ? 1.6 : 0.7 + n * 0.35; n++;
          u.target = t; u.watch = null; u.keepTgtUntil = A.time + dur + 1; g.fogBlind = A.time + 3; u.heading = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
          if (t === P) u.shotWarnUntil = A.time + dur;
          u.atk = { t: dur, dur, target: t, ranged: true };
        }
        rt.after(1, aim);
      };
      look();
    });
    return r;
  };
  return st;
}
function koguchiGunEarly(st) {
  const s0 = st.start;
  // 12/13 01:20 UTC クラウド 八王子の持ち主（重さ・_t11_spike_sub 154秒 一コマ59ms＝山下曲輪の段の終わり（崩れ・討死・褒美）と同じコマで虎口の鉄砲九人を作り D.update 15ms）：
  //   作るのは〇・三秒後のコマへずらす（射座・数・台詞は同じ）。?k1213kgs=0 で前
  st.start = (rt, ...a) => { const r = s0 ? s0(rt, ...a) : undefined; if (rt.flags.oneG) retreat(rt.flags.oneG); if (SALLY_PRE) rt.after(2, () => { const F = rt.flags; if (F.sallyG || F.sallyPre) return; makeSally(rt, 0.58); F.sallyPre = true; rt.army.play('eshout', KOGUCHI, 1.4); sfx('taiko', 0.6); }); if (/[?&]k1213kgs=0/.test(typeof location !== 'undefined' ? location.search : '')) spawnKoguchiGun(rt); else rt.after(0.3, () => spawnKoguchiGun(rt)); rt.after(1.5, () => rt.say('前田の侍', '虎口の上から鉄砲じゃ！　竹束の陰を伝って橋へ', 3.2)); return r; };
  return st;
}
// 12/19 10:45 UTC クラウド 八王子の持ち主（天王寺の関所 ✕ 点46〜59：描かずの探り _t11probe で、曳橋の段の始めの十八秒は打って出た勢が冠木門の内から
//   石段を下りる間 本人の前で斬り合い0（133〜150秒）・その前の移りの段（谷の道→袂）十〜二十秒は百m 内の敵が上の段の鉄砲九人だけ）：
//   本人が谷の道を袂へ向かい始めて二秒で冠木門を開け、打って出た勢と先駆けを先に石段へ下ろす（数・強さ・道は同じ。曳橋の段の始めでこの組をそのまま使う）。?k1219t11h=0 で前
const SALLY_PRE = !(typeof location !== 'undefined' && /[?&]k1219t11h=0/.test(location.search));
function makeSally(rt, dmg) {
  const F = rt.flags;
  const SALLY0 = !(typeof location !== 'undefined' && /[?&]k1219t11c=0/.test(location.search));
  const SP = SALLY0 ? [[KOGUCHI.x - 4, KOGUCHI.z], [KOGUCHI.x, KOGUCHI.z], ...SALLY_PATH] : SALLY_PATH;
  const g = F.sallyG = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '打って出た北条勢', anchor: { x: SP[0][0], z: SP[0][1] }, facing: Math.PI, width: 4, formation: 'yari',
    aggro: 4, morale: 95, noRout: true, order: 'path', path: SP, pathIdx: 0, speed: 4.6, popOk: SALLY0 },
  dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 12 }], HOJO));
  // 12/12 06:30 UTC クラウド 八王子の持ち主（天王寺の関所の探り：この段の始めの二十八秒、打って出た勢十一人が石段を歩いて下り、斬り合い0）：
  //   打って出る勢は駆け下りる（3.6→4.6m/秒）・まとまった数で（足軽 8→12。侍三は同じ）
  // 橋幅は三・四m。往復とも横隊の端を川へ出さず、折れる石段も二列でたどる。
  g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true;
  if (SALLY0) g.popOk = true;
  g.onArrive = (q) => { q.order = 'attack'; q.formation = 'yari'; q.roadColumn = false; q.aggro = 14; q.seekRange = 30; q._fitAt = 0; };
  g.dmgMult = dmg ?? 0.58;
  // 12/12 09:05 UTC クラウド 八王子の持ち主（天王寺の関所：曳橋の段の六十三秒、本人の百m 内で斬り合う兵の中央0＝打って出た勢が二列で石段を下りる間、袂に誰も来ない）：
  //   門が開くより先に石段の下へ降りていた先駆け（侍1・足軽7）が、北の袂から橋を駆け渡って掛かる。名の無い兵どうしの刃は浅く（defMultNpc）、本人の前に残る
  const VP = SALLY0 ? [[KOGUCHI.x - 2, KOGUCHI.z + 2], [KOGUCHI.x, KOGUCHI.z], [LANDING.x, LANDING.z], [BRIDGE_N.x, BRIDGE_N.z], [BRIDGE_S.x, BRIDGE_S.z + 3]] : [[BRIDGE_N.x, BRIDGE_N.z], [BRIDGE_S.x, BRIDGE_S.z + 3]];
  const van = F.sallyVan = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '打って出た先駆け', anchor: SALLY0 ? { x: VP[0][0], z: VP[0][1] } : { x: BRIDGE_N.x, z: BRIDGE_N.z + 2 }, facing: Math.PI, width: 4, formation: 'yari',
    aggro: 4, morale: 95, noRout: true, order: 'path', path: VP, pathIdx: 0, speed: 4.6, popOk: SALLY0 },
  dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }], HOJO));
  // 橋は幅三・四m。真っ直ぐ寄せると川の崖で止まる→打って出る勢と同じく二列で橋を渡り、渡り切ってから掛かる
  van.formation = 'column'; van.colW = 2; van.roadColumn = true; van.followColumnRoad = true;
  if (SALLY0) van.popOk = true;
  van.onArrive = (q) => { q.order = 'attack'; q.formation = 'yari'; q.roadColumn = false; q.aggro = 14; q.seekRange = 30; q._fitAt = 0; };
  van.dmgMult = dmg ?? 0.58; van.defMultNpc = 2.5;
  // 12/20 03:50 UTC クラウド 八王子の持ち主（天王寺の関所 曳橋の段 斬り合い0 の元：描かずの探りで、先に打って出た勢十五人が冠木門の内 (56,5) で
  //   列の後ろを待って二十秒余り動かず（共通の path の「列の伸びを待つ」）、本人は袂で誰とも斬り合わなかった）：門の内の折れた石段で列は伸びるので、伸びを十四m 多めに許す。?k1220t11d=0 で前
  if (!(typeof location !== 'undefined' && /[?&]k1220t11d=0/.test(location.search))) { g.tailTol = 14; van.tailTol = 14; }
  return { g, van };
}
function sallyStep() {
  return {
    kind: 'fight', max: 240,
    start(rt, C, m, ctx) {
      const F = rt.flags;
      C.at = BRIDGE_S; C.goal = BRIDGE_S; C.groups = [];
      rt.banner('御主殿の虎口', '冠木門が開き、北条勢が石段を下りて来る');
      sfx('taiko', 0.8);
      rt.say('前田の侍', '門が開いたぞ！　城兵が打って出て来る。橋の袂で受け止めよ', 3.6);
      // 打って出る組：冠木門の内から石段を下り、曳橋を渡って寄せ手へかかる
      // 12/19 07:45 UTC クラウド 八王子の持ち主（天王寺の関所 曳橋の段 九十一秒 斬り合い1：描かずの探り _t11_s0probe で、打って出た勢と先駆けが
      //   共通の spawn_hide で御主殿の奥 (70,-48) へ移され、門の外へ出て石段を下り切るまで三十六秒、袂の本人の前に誰も来なかった）：
      //   門を開けて打って出る筋なので、冠木門のすぐ内（塀の陰）に組んで spawn_hide から外し（popOk）、門→踊り場→北の袂→南の袂と駆け下りる。?k1219t11c=0 で前
      // 先に打って出ていれば（makeSally・SALLY_PRE）その組を使う。六人を割っていれば新しく出す
      const pre = F.sallyPre && live(F.sallyG) >= 6 && F.sallyVan;
      const { g, van } = pre ? { g: F.sallyG, van: F.sallyVan } : makeSally(rt, ctx.dmg);
      const SALLY0 = !(typeof location !== 'undefined' && /[?&]k1219t11c=0/.test(location.search));
      if (pre) { g.dmgMult = van.dmgMult = ctx.dmg ?? 0.58; }
      // 上の段（横矢の石垣の上）から鉄砲で援ける組：段に留まって撃つ
      const gun = F.sallyGun = live(F.sallyGun) ? F.sallyGun : enemyGroup(rt, { fixed: true, faction: 'hojo', name: '虎口の鉄砲', anchor: { x: 70, z: 15 }, facing: Math.PI, width: 9, aggro: 3, morale: 90, order: 'hold', noRout: true,
        stay: true, noAI: true },   // 11/18 21時 クラウド持ち主：act bot 171秒、段を下りて石段の上 (65,-4) へ寄り七人が一点に重なって止まった（★★）。上の段の射座に留める
        dress([{ type: 'gun', n: 6 }, { type: 'ashigaru', n: 3 }], HOJO));
      gun.dmgMult = 0.5;
      C.groups.push(g, gun);
      C.groups.push(van);
      // 11/18 23時 クラウド持ち主（K281 の数え：付け入りの184〜219秒に本人の六十m 内の敵が6〜8人と一番薄い）：
      //   打って出た勢が下りた後の冠木門の内に、門を閉めに控える衆（侍1・足軽7）。石段の上で門を守り、付け入られたら館へ退く
      const yard0 = PLAN.kuruwa.find((k) => k.id === 'goshu').poly;
      const gin = F.gateIn = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '冠木門の内の衆', anchor: { x: yard0[1][0] - 6, z: KOGUCHI.z + 1.5 }, facing: Math.PI / 2, width: 4, formation: 'yari', aggro: 6, morale: 90, order: 'hold', seekRange: 8,
        stay: true, noAI: true, t11Kuruwa: PLAN.kuruwa.find((k) => k.id === 'goshu') },
        dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }], HOJO));
      gin.dmgMult = 0.45;
      if (SALLY0) gin.popOk = true;   // 12/19 クラウド 八王子の持ち主（探り：冠木門の内の衆が共通の spawn_hide で百九m 先 (-7,-48) へ移され、四十秒歩いて門へ戻った）：門の内（塀の陰）に立てる。?k1219t11c=0 で前
      C.groups.push(gin);
      F.sallyN = g.units.length;
      rt.obj('dp', '曳橋の袂で、打って出た北条勢を迎え撃て', 'main');
      rt.marker('dp', BRIDGE_S, '曳橋', { h: 3 });
      ctx.friends(rt).forEach((f, k) => marchTo(rt, f, { x: BRIDGE_S.x + 4, z: BRIDGE_S.z + 6 }, k));
      rt.army.play('eshout', { x: LANDING.x, z: LANDING.z }, 1.6);
    },
    tick(rt, C, m, ctx, el) {
      const F = rt.flags, g = F.sallyG, p = rt.player.u.pos;
      // 本人が門か御主殿へ着くまで、味方だけで付け入り・虎口突破を済ませない。
      const yard = PLAN.kuruwa.find((k) => k.id === 'goshu').poly;
      // 門の近さだけでは石垣の外でも達成した。御主殿の囲いの内へ踏み込んでから付け入りとする。
      const entered = p.x > yard[0][0] && p.x < yard[1][0] && p.z > yard[0][1] && p.z < yard[2][1];
      // 味方だけで城兵を減らしても、離れた本人の「曳橋で迎え撃つ」は済ませない。
      // 先に橋を渡って門へ押し込んだ時も、橋の袂へ引き返させない。
      const bridgeDist = Math.hypot(p.x - BRIDGE_S.x, p.z - BRIDGE_S.z);
      // 石段で敵が詰まり半数を討てなくても、袂近くで迎え撃ち続ければ退く道を開く。
      if (bridgeDist < 14 || entered || (el >= 65 && bridgeDist < 25) || (el >= 65 && bridgeDist < 34 && live(g) <= F.sallyN * 0.5)) C.bridgeEntered = true;
      // 11/18 クラウド持ち主：act bot「印『曳橋』に着いても6秒何も起きない」（城兵が石段を下り切る前）。袂に着いた時に石段の上から鬨と声を掛ける
      if (C.bridgeEntered && !C.bridgeSaid && (entered || Math.hypot(p.x - BRIDGE_S.x, p.z - BRIDGE_S.z) < 9)) { // 印に着いてから（14m では着く前に言い切って6秒空く）
        C.bridgeSaid = true;
        rt.army.play('eshout', KOGUCHI, 1.2);
        rt.say('前田の侍', '石段を北条の槍が下りて来る！　袂で槍を揃えよ！', 3);
      }
      // 行きも帰りも、石段や橋で列が詰まったまま待たせない。
      // 後列を待つ十五秒を過ぎても進めない時は、その場から敵へ向かわせる。
      if (g && g.order === 'path' && !g.routed) {
        const a = g.anchor, k = C.pathStall || (C.pathStall = { x: a.x, z: a.z, t: el, path: g.path });
        if (k.path !== g.path || Math.hypot(a.x - k.x, a.z - k.z) > 2) {
          k.x = a.x; k.z = a.z; k.t = el; k.path = g.path;
        } else if (el - k.t > 18) {
          // 退く列の詰まりを攻め直しに変えると、橋と石段を再び塞ぐ。
          // 門へ引く下知を保ち、残兵は通常の退路へ流す。
          if (F.sallyBack) {
            retreat(g);
          } else {
            g.order = 'attack'; g.path = null; g.onArrive = null; g.roadColumn = false; g.formation = 'yari';
            g.aggro = 14; g.seekRange = 30; g.focus = null; g._fitAt = 0;
            const c = g.center(); g.anchor = { x: c.x, z: c.z };
            for (const u of g.units) if (canRejoin(u)) { u.target = null; u.aiT = 0; }
          }
        }
      }
      // 12/12 21:40 UTC クラウド 八王子の持ち主（天王寺の関所 T=210：この段の七十三秒、百m 内の斬り合い0。探りで、打って出た勢と先駆けが
      //   石段を「道を歩く」下知のまま下り、橋を渡って迎えに来た本人の十三m まで来ても斬り合わず歩き続けた）：
      //   出て来る途中でも、本人か前田の兵が十m 内に来たらその場で掛かる（着いた時と同じ下知）。?k1212sm=0 で前
      if (!F.sallyBack && !(typeof location !== 'undefined' && /[?&]k1212sm=0/.test(location.search))) {
        for (const q of [g, F.sallyVan]) {
          if (!q || q.order !== 'path' || q.routed || !q.onArrive || !live(q)) continue;
          let near = false;
          for (const u of q.units) {
            if (!u.alive || !u.pos) continue;
            if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 10) { near = true; break; }
            const tg = u.target; if (tg && tg.alive && tg.pos && Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) < 6) { near = true; break; }
          }
          if (!near) continue;
          const c = q.center(); q.anchor = { x: c.x, z: c.z }; q.path = null;
          const fn = q.onArrive; q.onArrive = null; fn(q);
          for (const u of q.units) if (u.alive) { u.target = null; u.aiT = 0; }
        }
      }
      // 11/19 7時 クラウド持ち主（act bot 483秒の回で曳橋の段四十八秒・本人の討ち取り0＝袂の前に立つ味方が先に受け止めた）：
      //   本人が袂の二十m 内にいて命が四割以上なら、打って出た勢は本人を目がけて来る（命が落ちれば外す）
      const PU = rt.player.u;
      if (g && g.count && !F.sallyBack && !g.routed) {
        // 12/19 07:45 UTC 同（描かずの探り：本人が北の袂〜踊り場 (82,8〜16) に上がると袂の二十m の外になり、打って出た勢十一人が石段の中ほど (67,8) で
        //   十五〜十八m 先に「攻め」のまま五十秒留まり、本人と斬り合わなかった）：本人が組の三十m 内でも本人を目がける。?k1219t11e=0 で前
        const gc = g.count ? g.center() : null;
        const want = PU?.alive && PU.hp >= PU.maxHp * 0.4 && (Math.hypot(p.x - BRIDGE_S.x, p.z - BRIDGE_S.z) < 20 || (gc && !(typeof location !== 'undefined' && /[?&]k1219t11e=0/.test(location.search)) && Math.hypot(p.x - gc.x, p.z - gc.z) < 30)) && g.order !== 'path';
        if (want && g.focus !== PU) { g.focus = PU; for (const u of g.units) if (u.type === 'busho' || u.type === 'samurai') u.poiseVsP = true; }
        else if (!want && g.focus === PU) { g.focus = null; for (const u of g.units) if (u.target === PU) { u.target = null; u.aiT = 0; } }
        // 12/12 20:10 UTC クラウド 八王子の持ち主（天王寺の関所の探り：袂に着いて「攻め」になった十五人が、本人が川を渡って脇へ外れると
        //   (81〜95,24〜33) で三十五秒だれとも斬り合わず立っていた。前田の先手は四十m 先 (125,57)）：
        //   八秒だれも刃の届く相手を持たなければ、六十m 内で一番近い前田の兵（本人の外）へ組ごと掛かる。?k1212sly=0 で前
        if (!want && g.order === 'attack' && !(typeof location !== 'undefined' && /[?&]k1212sly=0/.test(location.search))) {
          const c = g.center(); let busy = false;
          for (const u of g.units) { const tg = u.alive && u.target; if (tg && tg.alive && tg.pos && Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) < 5) { busy = true; break; } }
          if (busy || g.focus) C.sallyIdle = el;
          else if (el - (C.sallyIdle ?? el) > 8) {
            C.sallyIdle = el; let best = null, bd = 60;
            for (const u of rt.army.units) {
              if (!u.alive || u.isPlayer || u.team === g.team || u.isStruct || u.civ || !u.pos) continue;
              const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z); if (d < bd) { bd = d; best = u; }
            }
            if (best) { g.focus = best; g.anchor = { x: best.pos.x, z: best.pos.z }; g.seekRange = 40; for (const u of g.units) { u.target = null; u.aiT = 0; } }
          }
          if (g.focus && g.focus !== PU && !g.focus.alive) { g.focus = null; C.sallyIdle = el; }
        }
      }
      // ① 迎え撃つ：半ばを討てば石段を退く
      if (!F.sallyBack) {
        rt.objProgress('dp', `敵 ${live(g)}人`);
        // 橋で四分迎え撃ち、四分の一以上を崩した時も城兵に退く下知。
        // 石段で動けなくなった残兵を待ち続けず、付け入りの攻防へ移る。
        const held = Math.hypot(p.x - BRIDGE_S.x, p.z - BRIDGE_S.z) < 14 || entered;
        // 11/18 クラウド持ち主（一戦を4〜7分に・描かずの通しで橋の迎え撃ちが86秒）：退く下知を百→六十五秒・袂で受けて七十→四十五秒へ。山下曲輪・金子丸・本丸の上限も十秒ずつ詰めた
        // 11/11 クラウドわ：橋の袂で五分受けても、霧の石段に残った城兵が七割五分を超えると退かず、段が刻限まで続いた（act bot・本人は袂 85,34）。五分で城兵は門へ引く
        if (C.bridgeEntered && (live(g) <= F.sallyN * 0.5 || (held && el >= 45 && live(g) <= F.sallyN * 0.75) || el >= 65)) {
          F.sallyBack = true; C.backT = el;
          // 詰まり回避が参照する段の場所も冠木門へ移し、石段から橋へ引き返させない。
          // 自動操作の停止半径四mを含めても、石垣の内へ着く位置に置く。
          C.at = C.goal = { x: yard[1][0] - 5, z: KOGUCHI.z + 0.4 };
          g.order = 'path'; g.path = BACK_PATH; g.pathIdx = 0; g.speed = 3.2; g.aggro = 0; g.noRout = true; g.focus = null;
          g.formation = 'column'; g.roadColumn = true;
          g.onArrive = (q) => { q.order = 'hold'; q.formation = 'yari'; q.roadColumn = false; q.aggro = 8; q._fitAt = 0; };
          for (const u of g.units) if (u.alive) { u.target = null; u.aiT = 0; }
          rt.say('北条の侍', '引け！　門の内へ引け！', 2.6);
          rt.after(1.2, () => rt.say('前田利長', '退く敵に続け！　門を閉めさせるな！', 3.4));
          rt.obj('dp', '退く敵に続き、石段の上の冠木門へ駆け込め', 'main');
          rt.unmark('dp'); rt.marker('dp', C.goal, '冠木門', { h: 3 });
          ctx.friends(rt).forEach((f, k) => marchTo(rt, f, C.goal, k));
          // 12/12 06:20 UTC クラウド 八王子の持ち主（天王寺の関所 ✕ 点57：退く敵を追う四十八秒、本人の百m 内に敵七十・味方百七十がいて斬り合い0＝退く列は aggro 0・門の守りは塀の内）：
          //   退く列の尻（本人に近い八人）が殿（しんがり）になって向き直り、追う前田勢を食い止める。二十五秒か三人を割れば門へ退く（人は退く勢から分けるだけで数は同じ。
          //   新しく立てると見えない所から歩いて来て間に合わなかった＝湧かせない）
          const rear = g.units.filter((u) => u.alive && !u.fleeing).sort((a, b2) => Math.hypot(a.pos.x - p.x, a.pos.z - p.z) - Math.hypot(b2.pos.x - p.x, b2.pos.z - p.z)).slice(0, 8);
          if (rear.length >= 4) {
            let sx = 0, sz = 0; for (const u of rear) { sx += u.pos.x; sz += u.pos.z; }
            const sg = C.shingari = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '退き口の殿', anchor: { x: sx / rear.length, z: sz / rear.length }, facing: Math.atan2(p.x - sx / rear.length, p.z - sz / rear.length), width: 4, formation: 'yari', aggro: 14, morale: 90, noRout: true, order: 'attack', seekRange: 18 }, []);
            for (const u of rear) { g.units.splice(g.units.indexOf(u), 1); u.group = sg; u.slot = sg.units.length; sg.units.push(u); u.target = null; u.atk = null; u.aiT = 0; }
            sg.initial = sg.units.length; if (g.dmgMult != null) sg.dmgMult = g.dmgMult;
            // 12/12 10:30 UTC クラウド 八王子の持ち主：殿は追う前田勢の大軍に数秒で討たれ、本人の前で斬り合う間が無かった→先駆けと同じく名の無い兵どうしの刃だけ浅く（本人の刃は同じ）
            sg.defMultNpc = 2.5;
            C.groups.push(sg); C.shingariT = el;
            rt.after(2.6, () => rt.say('北条の侍', '殿はわれらが引き受けた！　石段を一歩も上らせるな', 3));
          }
        }
        return false;
      }
      // 12/12 10:40 UTC クラウド 八王子の持ち主（描かずの探り _t11_s3probe：先駆けが歩きの下知のまま本人の三〜九m に二十四秒立ち、殿は寄せの下知で本人の十二〜十九m に構えて動かず、斬り合い0）：
      //   先駆けは本人か袂の六m 内へ来たら掛かる。殿は本人の命が四割以上なら本人を目がけて来る（数・強さは同じ）
      const van0 = F.sallyVan;
      if (van0 && van0.count && !van0.routed && van0.order === 'path' && van0.onArrive) {
        const vc = van0.center();
        if (Math.hypot(vc.x - p.x, vc.z - p.z) < 10 || Math.hypot(vc.x - BRIDGE_S.x, vc.z - BRIDGE_S.z - 3) < 6) { const f = van0.onArrive; van0.onArrive = null; van0.path = null; f(van0); van0.anchor = { x: vc.x, z: vc.z }; }
      }
      if (C.shingari && !C.shingariOut && C.shingari.count) {
        const PU2 = rt.player.u, sg = C.shingari, want = PU2?.alive && PU2.hp >= PU2.maxHp * 0.4;
        if (want && sg.focus !== PU2) { sg.focus = PU2; for (const u of sg.units) if (u.type === 'samurai') u.poiseVsP = true; }
        else if (!want && sg.focus === PU2) sg.focus = null;
      }
      if (C.shingari && !C.shingariOut && (el - C.shingariT > 25 || live(C.shingari) <= 3)) { C.shingariOut = true; C.shingariOutT = el; retreat(C.shingari); }
      if (F.sallyVan && !C.vanOut && (!C.shingari || C.shingariOut)) { C.vanOut = true; retreat(F.sallyVan); }
      // ② 付け入り：本人が退く敵に追いすがって冠木門へ
      if (!F.tsukeiri && !F.gateShut) {
        rt.objProgress('dp', '');   // 残りの秒の字は出さない（画面の字は名前・数・目標だけ。11/8 critic60）
        // 11/18 23時40分 クラウド持ち主（act bot 639秒：付け入りが 80秒＝冠木門の内の衆が門を塞ぎ、門を固められた）：本人が虎口の十二m に来たら、門を閉め切れず館へ崩れる
        // 12/19 09 UTC クラウド 八王子の持ち主（描かずの探り _t11_s0probe：冠木門の内の衆八人が門の内 (56,12) に「動け」のまま四十秒立ち、
        //   本人が虎口の十二m に来た時に一太刀も交えず館へ崩れた＝段3 の斬り合いが少ない元）：本人が虎口の三十m 内に来たら門の口へ出て本人へ掛かり、
        //   刃が届いてから十二秒（届かねば二十四秒）か三人まで減るか本人が門を抜けて四m 内へ踏み込んだら館へ崩れる（付け入りの長さは延ばさない）。?k1219t11f=0 で前
        const GIN2 = !(typeof location !== 'undefined' && /[?&]k1219t11f=0/.test(location.search));
        const gq = F.gateIn, dK = Math.hypot(p.x - KOGUCHI.x, p.z - KOGUCHI.z);
        if (GIN2 && gq?.count && !gq.routed && !C.ginOut) {
          const PUg = rt.player.u;
          if (C.ginT == null && dK < 30 && PUg?.alive) {
            C.ginT = el; gq.noAI = false; gq.stay = false; gq.t11Kuruwa = null;   // 曲輪の内に留める縛り（hachiojiWay・塀越しの構え戻し）を外して門の口へ出す
             gq.order = 'attack'; gq.aggro = 14; gq.seekRange = 24; gq.focus = PUg;
            gq.anchor = { x: KOGUCHI.x + 2, z: KOGUCHI.z + 1 }; for (const u of gq.units) { u.target = null; u.aiT = 0; if (u.type === 'samurai') u.poiseVsP = true; }
            rt.say('北条の侍', '門の口で食い止めよ！', 2.4);
          }
          if (C.ginT != null && C.ginHit == null) { const c = gq.center(); if (c && Math.hypot(c.x - p.x, c.z - p.z) < 8) C.ginHit = el; }   // 刻は刃が届いてから数える（駆け寄る間は数えない）
          const ginEnd = C.ginHit != null ? C.ginHit + 12 : (C.ginT ?? el) + 24;
          if (C.ginT != null && el <= ginEnd && gq.order !== 'attack') gq.order = 'attack';   // 館の守りの構え戻しに負けず門の口へ出る
          if (C.ginT != null && (el > ginEnd || live(gq) <= 3 || p.x < KOGUCHI.x - 4)) { C.ginOut = true; gq.focus = null; retreat(gq); rt.say('北条の侍', '門が閉まらぬ！　館へ引け！', 2.4); }
        } else if (!GIN2 && F.gateIn?.count && !F.gateIn.routed && Math.hypot(p.x - KOGUCHI.x, p.z - KOGUCHI.z) < 12) { retreat(F.gateIn); rt.say('北条の侍', '門が閉まらぬ！　館へ引け！', 2.4); }
        // 門の内へ入った後は、行き先を後ろに残さず御主殿の戦へ進む。
        if (entered) {
          F.tsukeiri = true;
          rt.banner('付け入り', '門を閉める間を与えず、御主殿へなだれ込む');
          sfx('horagai', 0.8);
          rt.award((t) => t.side.push('退く敵に続き、冠木門へ付け入った'), '冠木門へ付け入った');
          for (const q of [g, F.sallyGun, F.gateIn, F.sallyVan]) retreat(q);
          return true;
        }
        // 12/12 クラウド 八王子の持ち主：殿が本人へ掛かる間（二十五秒まで）は門を閉める刻に数えない（殿と斬り合った本人が付け入りに間に合わず、門を固められて段が百四十六秒に延びた）
        if (el - Math.max(C.backT, C.shingariOutT ?? (C.shingari && !C.shingariOut ? el : 0)) > TSUKE_SEC) {
          F.gateShut = true;
          rt.say('前田の侍', '門を固められた！　石段を押し上れ！', 3.2);
          // 本から足した（shiro_semekata_tsukurikata：八王子城は御主殿に石垣と虎口を持つ・関東の土の城には珍しい）
          rt.after(22, () => { if (!rt.flags.ending) rt.say('古参の足軽', '関東の城に石垣とは……。氏照め、ここで本気で籠る気じゃったな', 3.6); });
          // 石垣の境（東端六十）に隊列を置かず、門の内側から守る。
          const ng = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '冠木門の守り', anchor: { x: yard[1][0] - 7, z: KOGUCHI.z }, facing: Math.PI / 2, width: 5, aggro: 10, morale: 90, order: 'hold', seekRange: 14,
            stay: true, noAI: true, t11Kuruwa: PLAN.kuruwa.find((k) => k.id === 'goshu') },
            dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }, { type: 'gun', n: 3 }], HOJO));
          ng.dmgMult = ctx.dmg ?? 0.58;
          if (!(typeof location !== 'undefined' && /[?&]k1219t11d=0/.test(location.search))) ng.popOk = true;   // 12/19 クラウド 八王子の持ち主：閉めた門の内の守りは共通の spawn_hide で百m 先へ移さない（門の内＝見えない）。?k1219t11d=0 で前
          C.groups.push(ng); F.gateG = ng;
        }
        return false;
      }
      // 門を固められた時：冠木門の守りを討てば虎口を抜ける（虎口の鉄砲は上の段にいて、門の内からしか届かない。抜ければ崩れる）
      // 11/11 クラウドわ：門の守りは虎口から離れた所（石垣の下・館の奥）へ散っても数えられ、本人が御主殿の内 (59,3) に居て四十m 内に敵が無いまま刻限まで止まった。
      //   虎口の二十五m 内に残る者だけを数え、門の守りが絶えた後は、石段の上まで来ていれば内へ入りきらなくても先へ（石段の端で揺れて入れない回があった）
      let rest = liveNear(F.gateG, KOGUCHI, 25);
      // 門内への到着を退却の前提にすると、門前を塞ぐ残兵のため永遠に到着できない。
      // 石段の上まで押し上げた攻防に限り、長引いた守備を退かせて通り道を開く。
      const gateTime = el - C.backT;
      if (!C.gateWithdrawn && Math.hypot(p.x - KOGUCHI.x, p.z - KOGUCHI.z) < 18 &&
          ((gateTime >= 180 && rest <= F.gateG.units.length * 0.3) ||
           (gateTime >= 240 && rest <= F.gateG.units.length * 0.5) || gateTime >= 300)) {
        C.gateWithdrawn = true;
        for (const q of C.groups) retreat(q);
        rest = 0;
      }
      // 11/19 8時 クラウド持ち主（act bot 1440秒の時切れ：門を固められた後、本人が虎口の十八m 外で止まり、段④が184秒から終わらず討ち取り0）：
      //   長引いた守りは館へ退かせて道を開く。突破は本人が虎口へ押し上げてから。
      if (!C.gateWithdrawn && gateTime >= 100) {   // 11/21 12時 クラウド持ち主（K582 せっかちの見なしで冠木門の段が百三十九秒→直した後も百五秒・一戦600秒で切れた）：二百→百秒
        C.gateWithdrawn = true;
        for (const q of C.groups) retreat(q);
        rt.say('前田の侍', '門の守りが館へ崩れた！　虎口を抜けよ！', 3);
        rest = 0;
      }
      rt.objProgress('dp', `冠木門の敵 ${rest}人`);
      if (rest === 0 && Math.hypot(p.x - KOGUCHI.x, p.z - KOGUCHI.z) < 25) return true;
      // 守りが退いても、本人が曳橋に残ったまま冠木門への任務を済ませない。
      // 門前の印を残し、石段を押し上げれば上の二十五m の判定で進む。
      // 門内へ攻め入った事を残す。残兵を追って庭の縁へ出ても突破を取り消さない。
      // 五分粘った守りは退く下知を受ける。守兵の過半が石段に残ると、
      // 門内へ入っても段の上限が無いまま終わらないため。
      if (entered) C.gateEntered = true;
      return !!C.gateEntered && (rest <= 2 || (el - C.backT >= 180 && rest <= F.gateG.units.length * 0.3) ||
        (el - C.backT >= 240 && rest <= F.gateG.units.length * 0.5) || el - C.backT >= 300);
    },
    end(rt, C) {
      for (const q of C.groups) retreat(q);
      rt.unmark('dp');
      rt.objDone('dp');
      rt.flags.sallyDone = true;
      if (!rt.flags.tsukeiri) rt.award((t) => t.side.push('御主殿の虎口を破った'), '御主殿の虎口を破った');
    },
  };
}

// ⑤ の締め：中山勘解由を自分で討つ（10m 手前で勝ちが出て、討ち取ったりも最期も見えなかった。11/8 critic60）。
//   中山は供の侍三人と本丸の奥に残る。主人公の攻撃だけが通る。放置や段の時間切れでは勝ちにしない。
function nakayamaStep() {
  return {
    kind: 'fight', max: 240, limit: Infinity, idleAdvance: false, noHardCap: true,
    start(rt, C) {
      const F = rt.flags;
      C.at = { x: HON.x - 4, z: HON.z - 3 }; C.goal = C.at; C.groups = [];
      const g = F.nakaG = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '中山勘解由', anchor: C.at, facing: Math.PI * 0.25, width: 3, aggro: 10, morale: 100, noRout: true, order: 'hold', seekRange: 10 },
        dress([{ type: 'busho', n: 1, o: { name: '中山勘解由', hat: 'kabuto_m', horse: false } }, { type: 'samurai', n: 1 }], HOJO));   // 11/18 一戦を4〜7分に：供を一人に（三人が打ち込み口を塞ぎ、本丸の段が二〜十二分続いた）
      g.dmgMult = 0.6;
      // 12/19 21時 クラウド 八王子の持ち主（act bot --mobile 2126 の二本＝498・661秒 中山の段で中山勘解由の一太刀三十四〜三十五を一秒ごとに重ねて倒れた＝段ごとの倍の直し（11/18）で本人への刃が一倍に戻っていた）：
      //   中山と供の本人への刃は六割（組どうしは 0.6 のまま）。?k1219t11v=0 で前
      if (!/[?&]k1219t11v=0/.test(typeof location !== 'undefined' ? location.search : '')) g.dmgMultPlayer = 0.6;
      C.groups.push(g);
      F.naka = g.units.find((u) => u.name === '中山勘解由');
      // 12/12 18:10 UTC クラウド 八王子の持ち主（act bot --mobile 1805 の一本 638秒 倒れ＝624〜630秒に『名無しhojo4人』の侍が囲み 100→30、最後に中山の一太刀）：
      //   名の無い四人は共通の部品（taisho_guard の旗本の輪・大将が一人の時に侍四人）で、この段の「供を一人に」（11/18）と食い違っていた。
      //   中山は輪を付けない（keep＝輪の対象から外す口）。供一人と中山との斬り合いは同じ。?k1212nk=0 で前
      if (F.naka && !/[?&]k1212nk=0/.test(typeof location !== 'undefined' ? location.search : '')) F.naka.keep = true;
      // 供も自分の持ち場へ戻す。一点へ集めると中山への打ち込み口を塞ぐ。
      // 12/26 06時 クラウド 八王子の持ち主（act bot --mobile 描かず 0552・0625 の ★「中山勘解由が本人のそばで六秒なにもしない」550秒・行53m／足跡 _t11_nk_probe）：
      //   新手は映らない所に組んで歩いて来る（共通の出所）ため、生まれた所＝本丸の西七十m (-135,-163) が持ち場になり、中山が本人と打ち合う途中で
      //   「持ち場から十四m 離れた」と背を向けて西へ歩き続けた→生まれた所が本丸の持ち場から六m より遠い時は、持ち場（中山＝C.at・供は二m 脇）を家にする。?k1226t11h=0 で前
      const HOME_OFF = typeof location !== 'undefined' && /[?&]k1226t11h=0/.test(location.search);
      for (const u of g.units) { u._t11Home = (!HOME_OFF && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > 6) ? { x: C.at.x + (u === F.naka ? 0 : 2), z: C.at.z + (u === F.naka ? 0 : 2) } : { x: u.pos.x, z: u.pos.z }; u._t11NkO = true; }
      // 二巡 11/9：bot が三分あまり斬り合っても討ち切れず、戦が終わらなかった（kaito「名のある武将の体力が高すぎて討てない」）
      // 11/10 クラウド：六割でも命が百数十あり、受けで傷も浅く、act の bot が九分斬り続けても討てなかった。五、六太刀で討てる命（60）に
      if (F.naka) { F.naka.maxHp = Math.min(F.naka.maxHp, 45); F.naka.hp = Math.min(F.naka.hp, F.naka.maxHp); }
      // 主人公が近くにいるだけで味方が討つのを防ぐ。この段の間だけ攻撃元を確かめる。
      C.damage = rt.army.damage;
      C.lastWords = false;
      g.dmgMult = 0;
      rt.army.damage = function (target, amount, source, opts = {}) {
        if (target === F.naka && (!C.lastWords || source !== rt.player.u)) { if (opts.out) opts.out.res = 'armor'; return; }
        // 12/13 01:40 UTC クラウド 八王子の持ち主（act bot --mobile 0046 の倒れ：本人が中山と打ち合う間、供の侍が背の側から一太刀ずつ重ね（侍165）倒れた）：
        //   中山と向き合う本人の背への供の刃は半分（前からの刃・鉄砲はそのまま。背の打ち込みの声と赤い縁も同じ）。?k1213tomo=0 で前
        //   01:50 同（直した後の act bot --mobile 0118 の一本 524秒 倒れ：本人が新手・鉄砲衆と斬り合う間に、打って出た中山が背から一太刀二十三を二度＝中山99）：中山自身の背からの刃も半分
        if (target === rt.player.u && source && source.group === g && amount > 0 && !TOMO_OFF && this.behindOf?.(target, source)) amount *= 0.5;
        return C.damage.call(this, target, amount, source, opts);
      };
      rt.obj('dp', '本丸で、中山勘解由を自ら討て', 'main');
      // 12/12 13:45 UTC クラウド 八王子の持ち主（act bot 1311・1314 の倒れ三本が皆この段：本丸の段の残り（大石信濃守の手・旗本の退く組）が退く下知のまま本人の脇で斬り続け、
      //   中山と供との打ち合いが三方からの囲み（傷 大石の手 84〜110）になった）：中山の段に入ったら、本丸の六十m 内に残る他の城方の組（塀の裏の鉄砲衆は除く）は本当に崩れて西へ落ちる
      //   （史実も大石は横地を落として討死・旗本は散った。数は減らさず退くだけ）
      for (const q of rt.army.groups) {
        if (q === g || q.team !== 1 || q.routed || q.k826 || !q.count) continue;
        const c = q.center();
        if (Math.hypot(c.x - HON.x, c.z - HON.z) > 60) continue;
        retreat(q); q.routed = true; q.order = 'flee'; rt.army.routStep?.(q, 0);
        // 12/19 クラウド 八王子の持ち主（act bot --mobile 0509・0522 の倒れ三本が皆この段：崩れて落ちる大石信濃守の手の足軽が、中山と打ち合う本人の脇で 525〜526秒 に刃を重ねた＝落ちる兵が斬り続けた）：
        //   崩れて西へ落ちる組は本人へ刃を向けない（落ちるだけ）。?k1219t11=0 で前
        if (!(typeof location !== 'undefined' && /[?&]k1219t11=0/.test(location.search))) { q.dmgMult = 0; q.dmgMultPlayer = 0; for (const u of q.units) if (u.target === rt.player?.u) { u.target = null; u.aiT = 0; } }
      }
      // 印は頭上の名札と金の▼だけ（赤い札を重ねない）
      rt.say('前田の侍', '中山殿、降られよ！　前田様が、命は助けると仰せじゃ！', 3.4);
      rt.after(3.6, () => {
        rt.say('中山勘解由', '二心は持たぬ。北条の城、ただでは渡さぬ！', 3.4);
        // 助命を断る返答を見せてから斬り合う。返答前の討死や、話の間の一方的な攻撃を防ぐ。
        // 11/18 17時 クラウド持ち主（act bot「受けた傷0・もっと強い奴と斬り合いたい」）：中山と供は本人の軽い突きでは振りを止めない（根白坂と同じ u.poiseVsP）
        rt.after(3.4, () => { C.lastWords = true; g.dmgMult = 0.6; for (const u of g.units) if (u.type === 'busho' || u.type === 'samurai') u.poiseVsP = true; });
      });
    },
    tick(rt, C, m, ctx, el = 0) {
      const n = rt.flags.naka;
      if (!n) return false;
      if (n.alive) C.goal = n.pos;
      // 11/21 12時 クラウド持ち主（K582 携帯の見なし・せっかち：本人が本丸の口の外三十m で足軽と斬り合い続け、中山へ届かず十分で切れた）：
      //   斬り合いが始まって四十秒たっても本人が中山の二十m 外にいたら、中山と供は本丸の口を出て本人の前へ打って出る（持ち場を本人の居場所へ移す。四十秒ごとに一度まで。本人の命が四割より下の時は打って出ない＝中学生の見なしで深手の本人を囲んで倒した）
      // 12/13 00:50 UTC クラウド 八王子の持ち主（act bot --mobile 描かず 0039 の二本＝512秒・560秒、二本とも中山の段で倒れ。傷の元は共通の部品の『遠くの備』107（鉄砲二十八を十四m から・足軽二十四）＋中山39）：
      //   段の始めに本丸の六十m 内の組は崩したが、遠くの備は後から本丸へ歩いて来て、中山との斬り合いに横から加わった→二秒ごとに、中山の組と塀の裏の鉄砲衆の他で、
      //   本人か本丸の四十m 内へ入った城方の組は同じく崩れて西へ落ちる（数は減らさず退くだけ）。?k1213nkc=0 で前
      if (el >= (C.clearT || 0) && !/[?&]k1213nkc=0/.test(typeof location !== 'undefined' ? location.search : '')) {
        C.clearT = el + 2;
        const PP = rt.player.u?.pos;
        for (const q of rt.army.groups) {
          if (q === rt.flags.nakaG || q.team !== 1 || q.routed || q.k826 || !q.count) continue;
          const c = q.center(); if (!c) continue;
          if (Math.hypot(c.x - HON.x, c.z - HON.z) > 40 && !(PP && Math.hypot(c.x - PP.x, c.z - PP.z) < 40)) continue;
          retreat(q); q.routed = true; q.order = 'flee'; rt.army.routStep?.(q, 0);
        }
      }
      const PU0 = rt.player.u;
      if (C.lastWords && n.alive && PU0?.alive && PU0.hp >= PU0.maxHp * 0.4 && el - (C.sortT ?? 0) >= 40 && Math.hypot(n.pos.x - PU0.pos.x, n.pos.z - PU0.pos.z) > 20) {
        C.sortT = el;
        C.home = { x: PU0.pos.x, z: PU0.pos.z };
        // 打って出た後も組の持ち場が本丸のままだと、組の動きが古い位置へ戻そうとする。
        if (rt.flags.nakaG) rt.flags.nakaG.anchor = { x: C.home.x, z: C.home.z };
        for (const q of rt.flags.nakaG?.units || []) if (canRejoin(q)) { q._t11Home = { x: PU0.pos.x + (q === n ? 0 : 2), z: PU0.pos.z + (q === n ? 0 : 2) }; q._t11Returning = false; q.moveTo = null; q.target = PU0; q.aiT = 0; }
        if (!C.sortSaid) { C.sortSaid = true; rt.say('中山勘解由', '待つのは性に合わぬ！　我が首、取れるものなら取ってみよ！', 3.2); }
      }
      // 12/19 18時 クラウド 八王子の持ち主（act bot --mobile 1835 の二本目＝391〜1440秒 中山の段で切り上げ：打って出た中山が本人の一・五m 上（高さ一・六m）の
      //   石垣の縁に立ち、本人と中山が千秒 互いに振っても刃が一度も届かなかった（命 本人100・中山45 のまま）＝打って出る先を本人の居場所にしたため、塀・石垣の向こうで止まった）：
      //   中山が本人の五m 内で十二秒、どちらの命も減らなければ、持ち場を本丸の元の場所へ戻し、もう打って出ない（本人が本丸へ上がって討つ）。?k1219t11s=0 で前
      if (C.lastWords && n.alive && PU0?.alive && !/[?&]k1219t11s=0/.test(typeof location !== 'undefined' ? location.search : '')) {
        const near = Math.hypot(n.pos.x - PU0.pos.x, n.pos.z - PU0.pos.z) < 5;
        const hpk = n.hp + PU0.hp * 1000;
        if (!near || C.dlHp !== hpk) { C.dlHp = hpk; C.dlT = el; }
        else if (el - C.dlT > 12 && C.home && (C.home.x !== C.at.x || C.home.z !== C.at.z)) {
          C.home = { x: C.at.x, z: C.at.z }; C.sortT = Infinity; C.dlT = el;
          if (rt.flags.nakaG) rt.flags.nakaG.anchor = { x: C.at.x, z: C.at.z };
          for (const q of rt.flags.nakaG?.units || []) if (canRejoin(q)) { q._t11Home = { x: C.at.x + (q === n ? 0 : 2), z: C.at.z + (q === n ? 0 : 2) }; q._t11Returning = true; q.target = null; q.atk = null; }
        }
      }
      // 中山と供は本丸に残って果てる。深手で退く本人を小宮曲輪まで七十m 追い、手当ての間も与えず十二分止まった（11/10 act の bot）。
      //   本丸の持ち場から十四m より離れたら狙いを解いて持ち場へ戻す
      const home = C.home ||= { x: C.at.x, z: C.at.z };
      const WALK_OFF = typeof location !== 'undefined' && /[?&]k1226t11w=0/.test(location.search);
      for (const q of rt.flags.nakaG?.units || []) {
        if (!canRejoin(q)) continue;
        const at = q._t11Home ||= { x: home.x, z: home.z };   // 後から組に入った兵は持ち場が無く、ここで落ちて戦が止まった（11/18 クラウド）
        // 12/24 20時 クラウド 八王子の持ち主（act bot --mobile 2032 の ★★「本人のすぐそばの敵が6秒以上なにもしない」523秒×11・中山勘解由の組の足軽・行48〜54m・組full/return）：
        //   崩れた他の組から後で中山の組に入った足軽は、本丸の持ち場から遠いまま戻る下知で本人の脇を素通りしていた。元からの中山と供の外の兵は、
        //   本人が六m 内で命が四割五分より上なら持ち場へ戻らず本人と打ち合う（数・強さは同じ）。?k1224t11j=0 で前
        // 12/25 03時 UTC 同（act bot --mobile 描かず 0306 の ★★×4 522秒：元からの中山の供の侍も、打って出た後の持ち場から四十〜五十m の所で
        //   組full/engage・狙い無しのまま本人の脇に立った）：中山が助命を断った後（lastWords）は、元からの供（中山その人の外）も同じく六m 内の本人と打ち合う。?k1225t11tm=0 で前
        if (!NKJ_OFF && (!q._t11NkO || (q !== n && C.lastWords && (!q.target || q.target === rt.player.u) && !(typeof location !== 'undefined' && /[?&]k1225t11tm=0\b/.test(location.search))))) {
          const PJ = rt.player.u;
          if (PJ?.alive && PJ.hp > PJ.maxHp * 0.45 && Math.hypot(q.pos.x - PJ.pos.x, q.pos.z - PJ.pos.z) < 6) { q._t11Returning = false; if (q.moveTo) q.moveTo = null; q.target = PJ; continue; }
        }
        // 12/24 00時 クラウド 八王子の持ち主（act bot --mobile 2349 の ★「中山と供が本人のそばで六秒動かない」370・445秒・行37〜60m＝持ち場へ戻る下知のまま
        //   塀・石垣で道が塞がり、命四割五分の下の本人の脇で立ち尽くした。打ち合いへ戻す手は命が四割五分より上の時だけ）：戻る途中で二秒半に〇・六m も進まず、
        //   本人が六m 内なら、塀の無い向きへ本人から七m 離れて四秒退き、それから持ち場への道を取り直す（打たない・数は同じ）。?k1224t11a=0 で前
        if (!SIDE_OFF) {
          if (q._t11SideT > el && q._t11Side) { q.target = null; q.atk = null; q.moveTo = q._t11Side; continue; }
          if (q._t11Side) { if (q.moveTo === q._t11Side) q.moveTo = null; q._t11Side = null; }
          const PQ = rt.player.u;
          const back = q._t11Returning || (C.lowP && q !== n);
          const sp = q._t11Stk2;
          if (!back || !sp || Math.hypot(q.pos.x - sp.x, q.pos.z - sp.z) > 0.6) q._t11Stk2 = back ? { x: q.pos.x, z: q.pos.z, t: el } : null;
          else if (el - sp.t > 2.5 && PQ?.alive && PQ.hp <= PQ.maxHp * 0.45 && Math.hypot(q.pos.x - PQ.pos.x, q.pos.z - PQ.pos.z) < 6) {
            const a0 = Math.atan2(q.pos.z - PQ.pos.z, q.pos.x - PQ.pos.x);
            let pick = null;
            for (const da of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4]) {
              const c = { x: PQ.pos.x + Math.cos(a0 + da) * 7, z: PQ.pos.z + Math.sin(a0 + da) * 7 };
              if (!rt.army.wallBetween?.(q.pos, -1, c)) { pick = c; break; }
            }
            if (pick) { q._t11Side = pick; q._t11SideT = el + 4; q._t11Stk2 = null; q.target = null; q.atk = null; q.moveTo = pick; q.aiT = 0; continue; }
          }
        }
        // 12/23 23:35 UTC クラウド 八王子の持ち主（act bot --mobile 2315 の三本目 761秒 倒れ：中山の段で命二割の本人が退く間、中山と供の侍四人に囲まれ〔崩囲退〕
        //   一太刀六ずつを一秒に二、三重ねて命20→0 を五秒）：本人の命が二割五分を切ったら（三割五分まで戻れば解く）供は本人を離れて持ち場へ戻る。中山自身は一騎で打ち合う。?k1223t11x=0 で前
        if (q !== n && !/[?&]k1223t11x=0/.test(typeof location !== 'undefined' ? location.search : '')) {
          const PL = rt.player.u;
          C.lowP = !!(PL?.alive && PL.hp < PL.maxHp * (C.lowP ? 0.35 : 0.25));
          if (C.lowP) {
            q._t11FightT = 0; q._t11Returning = true; q.target = null; q.atk = null;
            if (Math.hypot(q.pos.x - at.x, q.pos.z - at.z) > 2) q.moveTo = at; else if (q.moveTo === at) q.moveTo = null;
            continue;
          }
        }
        // 12/23 19時 クラウド 八王子の持ち主（act bot --mobile 1906 の三本目 621秒 ★★「中山の供の侍が本人のそばで六秒なにもしない」・行き先68m＝戻る道が塀・石垣で塞がり、
        //   持ち場へ戻る下知のまま本人の脇で立ち尽くした）：戻る途中で三秒に〇・六m も進まず、本人が六m 内で命が四割五分より上なら、八秒は戻りを解いて本人と打ち合う。?k1223t11s=0 で前
        if (!STUCK_OFF) {
          const PS = rt.player.u;
          if (q._t11FightT > el) { if (PS?.alive && PS.hp > PS.maxHp * 0.45) { q._t11Returning = false; if (q.moveTo === at) q.moveTo = null; q.target = PS; continue; } q._t11FightT = 0; }
          if (q._t11Returning) {
            const sp = q._t11Stk;
            if (!sp || Math.hypot(q.pos.x - sp.x, q.pos.z - sp.z) > 0.6) q._t11Stk = { x: q.pos.x, z: q.pos.z, t: el };
            else if (el - sp.t > 3 && PS?.alive && PS.hp > PS.maxHp * 0.45 && Math.hypot(q.pos.x - PS.pos.x, q.pos.z - PS.pos.z) < 6) { q._t11FightT = el + 8; q._t11Stk = null; q._t11Returning = false; if (q.moveTo === at) q.moveTo = null; q.target = PS; q.aiT = 0; continue; }
          } else q._t11Stk = null;
        }
        if (Math.hypot(q.pos.x - home.x, q.pos.z - home.z) > 14) q._t11Returning = true;
        if (!q._t11Returning) continue;
        // 11/18 16時 クラウド持ち主（act bot 458秒「中山の侍が6秒なにもしない」）：戻る途中でも本人が四歩の内なら戻りを解いて打ち合う
        const PU = rt.player.u;
        // 12/12 13:30 UTC クラウド 八王子の持ち主（act bot 1311 655秒 倒れ：命二割で退く本人に中山の供が四歩の内で付いたまま五十m 追い、背から討った＝戻りを四歩の内で解き続けた）：
        //   四歩の内で打ち合うのは持ち場の二十m 内だけ。それより外では本人が近くても持ち場へ戻る
        // 12/26 11時 クラウド 八王子の持ち主（act bot --mobile 描かず 1053 の ★「中山勘解由が本人のそばで六秒なにもしない」634秒・行64m／足跡 _t11_nk_probe：
        //   新手として本丸の南百十五m から歩いて来る中山が、持ち場の二十m の外で本人の脇を通る間は戻る下知のまま打ち合わなかった）：
        //   本人の命が四割五分より上で、間に塀が無く高さの差が一・二m 内なら、持ち場から遠くても四歩の内の本人と打ち合う（退く深手の本人は追わないまま）。?k1226t11w=0 で前
        if (PU?.alive && Math.hypot(q.pos.x - PU.pos.x, q.pos.z - PU.pos.z) < 4 && (Math.hypot(q.pos.x - at.x, q.pos.z - at.z) < 20
          || (!WALK_OFF && PU.hp > PU.maxHp * 0.45 && Math.abs(q.pos.y - PU.pos.y) < 1.2 && !rt.army.wallBetween?.(q.pos, -1, PU.pos)))) { q._t11Returning = false; if (q.moveTo === at) q.moveTo = null; q.target = PU; continue; }
        // 十四mの境で追撃を再開して往復せず、持ち場まで戻ってから守る。
        if (Math.hypot(q.pos.x - at.x, q.pos.z - at.z) < 2) {
          q._t11Returning = false;
          if (q.moveTo === at) q.moveTo = null;
          continue;
        }
        q.target = null; q.atk = null; q.moveTo = at;
      }
      // 出た後に名のある将の命が一・五倍へ戻る（共通の手直し）ので、斬り合いが始まる時にもう一度六十へ
      if (C.lastWords && !C.capped) { C.capped = true; n.maxHp = Math.min(n.maxHp, 45); n.hp = Math.min(n.hp, n.maxHp); }
      // 12/31 クラウドし（K1756-112 文句7「名高い最期が、ただの敵の大将の首にされた。追い詰めた後に家範が腹を切る場面に」）：
      //   本人の刃で命を三割五分まで削ったら、中山は刀を引き、供も手を止め、最期の言葉の後に自ら腹を切って倒れる（本人が追い詰めた討ちとして数える）。?k1231shi8=0 で前
      if (n.alive && C.lastWords && !C.sep && n.hp <= n.maxHp * 0.35 && !(typeof location !== 'undefined' && /[?&]k1231shi8=0\b/.test(location.search))) {
        C.sep = true; const g = rt.flags.nakaG;
        n.invuln = true; n.onWound = () => {}; n.noTarget = true; n.target = null; n.atk = null; n.moveTo = null;
        if (g) { g.dmgMult = 0; g.dmgMultPlayer = 0; for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; u.aiT = 1; } }
        // 最期の言葉の間は、本人の三十m 内の他の城方の組も本人へ刃と矢を向けない（act bot 一戦目でこの間に命 38→35）。間が済めば元の倍へ戻す
        const PU = rt.player.u, held = [];
        if (PU) for (const q of rt.army.groups) { if (q === g || q.team !== 1 || !q.count) continue; const c = q.center?.(); if (!c || Math.hypot(c.x - PU.pos.x, c.z - PU.pos.z) > 30) continue; held.push([q, q.dmgMultPlayer]); q.dmgMultPlayer = 0; }
        rt.say('中山勘解由', '……これまでか。前田殿の情け、かたじけなし。されど勘解由は北条の臣、ここで腹を切る', 3.6);
        rt.after(3.8, () => {
          for (const [q, v] of held) q.dmgMultPlayer = v;
          if (!n.alive) return;
          n.invuln = false; n.noTarget = false; n.hp = 0; rt.army.kill(n, rt.player.u || null);
          rt.say('前田の侍', '中山殿、見事な最期じゃ……', 2.8);
        });
      }
      // 打って出た中山を本丸から遠い所で自ら討った場合も、本人が務めを果たしたと数える。
      // 本丸の元の位置からの滞在時間だけでは、討死後も段が終わらない。
      if (!n.alive) C.nearT = Math.max(C.nearT || 0, 15, el * 0.5);
      // 自ら討つ目標は時間では済ませない。味方の攻撃も start の傷の判定で防ぐ。
      return !n.alive;
    },
    end(rt, C) {
      rt.army.damage = C.damage;
      rt.unmark('dp'); rt.objDone('dp');
      if (C.sep) rt.banner('中山勘解由、自刃', '助命を断り、本丸で腹を切る'); else rt.banner('中山勘解由、討ち取ったり', '助命を断り、本丸に果てる');
      sfx('horagai', 0.8);
    },
  };
}

// K661（11/26 Sanae）：前田勢の布陣（利家の本陣・手勢・前田の先手・利長の旗本・前田の二の手）。元の setup の同じ所から呼ぶ（順は前と同じ）。
//   側は t11_hachioji/side.js（h08 北条編は前田が team 1）
function maedaForces(...a) { return drainSteps(maedaForcesK(...a)); }
function* maedaForcesK(rt) {
  const F = rt.flags;
  // ---- 前田勢：自分の手勢と前田の先手。利家は寄せ口の本陣に残る ----
  // 総大将の利家は寄せ口の陣幕の内に座り、前へ出ない（kaito AR3・AV7）。旗本の侍と槍が幕の前を固める
  // 11/19 iMac army-10：城の守りの兵は曲輪に立つまで少なく、布陣の表（fujin_layout.js）が使う敵の装束の手本が出来ない。北条の手本をここで置く
  if (!SH.flip) { const T = rt._tpl || (rt._tpl = {}); if (!T.E) T.E = { o: { faction: 'hojo', formation: 'yari', morale: 80 }, list: dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 14 }, { type: 'bow', n: 5 }], HOJO) }; }
  yield 1; F.honjin = yield* allyGroup.k(rt, { faction: 'maeda', name: '前田利家の本陣', anchor: { x: START.x + 9, z: START.z }, facing: -Math.PI / 2, width: 8, aggro: 0, order: 'hold', fixed: true, noRout: true, noAI: true },
    dress([{ type: 'busho', n: 1, o: { name: '前田利家', invuln: true, horse: false } }, { type: 'samurai', n: 10, o: { invuln: true } }, { type: 'ashigaru', n: 12, o: { invuln: true } }], MAEDA));
  F.mine = yield* allyGroup.k(rt, { faction: 'maeda', name: '手勢', anchor: { x: START.x - 8, z: START.z + 3 }, facing: -Math.PI / 2, width: 10, aggro: 10, noRout: true, formation: 'yari' },
    dress([{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 16 }, { type: 'gun', n: 5 }], MAEDA));
  yield 1; F.saki = yield* allyGroup.k(rt, { faction: 'maeda', name: '前田の先手', anchor: { x: START.x - 10, z: START.z - 6 }, facing: -Math.PI / 2, width: 10, aggro: 10, noRout: true, formation: 'yari' },
    // 12/28 K1749：大手の先陣は降った大道寺政繁（山下曲輪を攻めた）。先手の侍三人の一人を替えた（数は同じ）。北条編 h08 は前のまま
    dress([...(SH.flip ? [] : [{ type: 'samurai', n: 1, o: { name: '大道寺政繁', vatNameOk: true, horse: false, invuln: true, ...DAIDOJI } }]), { type: 'samurai', n: SH.flip ? 3 : 2 }, ...(SH.flip || !K1756C6 ? [{ type: 'ashigaru', n: 16 }] : [{ type: 'ashigaru', n: 6, o: { ...DAIDOJI } }, { type: 'ashigaru', n: 10 }]), { type: 'bow', n: 3 }], MAEDA));
  // 先手の大将の利長は馬上で旗本の侍に囲まれ、先手の後ろから下知する（足軽にまじって最前で歩いて戦っていた。11/8 critic60）
  F.naga = yield* allyGroup.k(rt, { faction: 'maeda', name: '前田利長の旗本', anchor: { x: START.x - 2, z: START.z - 8 }, facing: -Math.PI / 2, width: 4, aggro: 2, noRout: true, order: 'hold', seekRange: 6 },
    dress([{ type: 'busho', n: 1, o: { name: '前田利長', invuln: true, horse: true } }, { type: 'samurai', n: 6, o: { invuln: true } }], MAEDA));
  // 前田の二の手：先手の後ろから続く（寄せ手は城兵の五倍。史実の比は docs/battle_refs/t11_hachioji.md）
  yield 1; F.ni = yield* allyGroup.k(rt, { faction: 'maeda', name: '前田の二の手', anchor: { x: START.x - 4, z: START.z + 12 }, facing: -Math.PI / 2, width: 10, aggro: 10, noRout: true, formation: 'yari' },
    dress([{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 18 }, { type: 'gun', n: 6 }], MAEDA));
  for (const g of [F.mine, F.saki, F.ni]) { g.defMult = 1.2; g.dmgMult = 0.8; }
  // 利家は幕の奥の床几に座ったまま（陣中の待ち：u.jinchu。敵は寄せ口まで来ない）
  const toshiie = F.honjin.units.find((u) => u.name === '前田利家');
  if (toshiie) { toshiie.pos.x = START.x + 10; toshiie.pos.z = START.z - 2.5; toshiie.heading = Math.PI / 2; toshiie.jinchu = { standing: false, danger: false, soldiers: [] }; }
}

const t11_hachioji = {
  realCap: IMAC_TOUCH ? 250 : 250 + fujinRealN('t11_hachioji'),   // 11/19 iMac army-10（kaito「天王寺レベルの軍勢」）：パソコンは布陣の表（fujin_layout.js）の分を上限に足す。携帯は今まで
  noPursuit: true,   // 11/18 iMac の検品：囲む・攻め上る戦（開城・落城）なのに「〜、追撃」の知らせが出た。城攻めの戦（太田・千石堀・小谷）と同じく追撃の知らせを出さない
  // 11/4 p100：行き先の印は今の目標の金の▼一つだけ（kaito AL・AN・AP12）。奥の軽い乱戦（front_fill）も置かない（AA）
  lethal: { soft: true },   // 命懸けの戦場（11/9 係A：bot が倒れる・止まるので soft）
  // 曳橋・尾根を進む徒歩の隊へ、共通の割合で騎馬を足さない。利長の馬上指定は保つ。
  noCavalryMix: true,
  noFrontFill: true, kumiLead: false, noGoalCount: true, goalSignNameOnly: true, noLeaderFollow: true,
  goalSignTriangle: true,   // 行き先は金の▼。共通の既定の矢印へ戻さない。
  // K1756-112（文句表 26・27「行き先は旗のピンだけで示し、字の札は外してほしい」）：旗の上の「社の陰」「上杉勢」「最後」の字を出さない。?k1756pin=0 で前
  goalPinNoLabel: !/[?&]k1756pin=0(&|$)/.test(globalThis.location?.search || ''),
  keepBattleSigns: true,   // 行き先の印が出ている間も、両軍の人数の棒と武将の名札を隠さない。
  enemySignMinPixels: 28,   // 普通の敵も大きな赤い▼。共通の最後の縮小で小さな所属印へ戻さない。
  ownEnding: true,   // 終幕の段で落城を見せるため、共通の落城場面を重ねない。
  namedKillCompletesObjectives: false,   // 将の討取りだけで札を済ませず、曲輪への到着・守備の撃退・最後の返答を各段で確かめる。
  goalVisibleRows: 5, goalRowsAhead: true,   // 始めから今の五件を並べ、後半も現在の目標と続きの場所・行いを残す
  waitForPortrait: true,   // 顔を撮れるまで影の顔を出さず、本人の顔だけを一度表示する（critic60 五6）。
  clampCamera(rt, camera) {
    const p = rt.player, u = p.u;
    if (!u.alive || p.fpK >= 0.01 || p.aiming || p.camShot || p.cine) return;
    // 12/05 クラウド 八王子の持ち主（携帯 高の写真 525秒）：本丸の切岸・尾根の急な斜面で、本人と後ろのカメラの間に土の面が入り、
    //   画面の半分が平らな焦げ茶で塞がれた。間の三点の土の高さを見て、線が土より下なら、その分だけカメラを上げて斜面の上から見下ろす
    const H = rt.world?.heightAt;
    if (H) {
      const ty = u.pos.y + 1.4;
      let lift = 0;
      for (let i = 1; i <= 3; i++) {
        const k = 0.1 + i * 0.2;
        const x = camera.x + (u.pos.x - camera.x) * k, z = camera.z + (u.pos.z - camera.z) * k;
        const need = H.call(rt.world, x, z) + 0.5 - (camera.y + (ty - camera.y) * k);
        if (need > 0) lift = Math.max(lift, need / (1 - k));
      }
      if (lift > 0) camera.y += Math.min(lift, 8);
    }
    // 曳橋の手すりでカメラが寄ると、共通の近接処理が本人まで隠していた（11/10 通し確認）。
    // 橋上だけは肩の上へ逃がし、騎馬も体を隠す高さにカメラを残さない。
    const dx = BRIDGE_N.x - BRIDGE_S.x, dz = BRIDGE_N.z - BRIDGE_S.z;
    const t = ((u.pos.x - BRIDGE_S.x) * dx + (u.pos.z - BRIDGE_S.z) * dz) / (dx * dx + dz * dz);
    if (t < 0 || t > 1 || Math.hypot(u.pos.x - BRIDGE_S.x - dx * t, u.pos.z - BRIDGE_S.z - dz * t) > 1.7) {
      // 12/05 クラウド 八王子の持ち主（⑥ 携帯の写真 525秒 本丸の西の切岸の下）：カメラが切岸の斜面に寄り、画面の左半分が土の面で塞がれた。
      //   小谷と同じ手で、カメラの左右1.8m の地面が目の高さを越える側から離し（二m まで）、地面から一m半は上げる。
      const W = rt.world;
      let sx = -(camera.z - u.pos.z), sz = camera.x - u.pos.x;
      const L = Math.hypot(sx, sz); if (L < .5) return;
      sx /= L; sz /= L;
      const a = W.heightAt(camera.x + sx * 1.8, camera.z + sz * 1.8) - (camera.y - .7);
      const b = W.heightAt(camera.x - sx * 1.8, camera.z - sz * 1.8) - (camera.y - .7);
      if (a > 0 || b > 0) {
        const shift = Math.max(-2, Math.min(2, (b - a) * .8));
        camera.x += sx * shift; camera.z += sz * shift;
        camera.y = Math.max(camera.y, W.heightAt(camera.x, camera.z) + 1.5);
      }
      // 急な斜面の上手に寄ったカメラは、まわり二m半の地面の一番高い所より一m 上へ上げ、斜面越しに見下ろす（本人の足の上 五m まで）。
      let top = -1e9;
      for (let k = 0; k < 8; k++) { const ang = k * Math.PI / 4; top = Math.max(top, W.heightAt(camera.x + Math.cos(ang) * 2.5, camera.z + Math.sin(ang) * 2.5)); }
      if (top + 1 > camera.y) camera.y = Math.min(top + 1, u.pos.y + 5);
      return;
    }
    // 共通カメラの最短距離は1.6m。境界と補間中の僅かなずれも拾う。
    if (Math.hypot(camera.x - u.pos.x, camera.z - u.pos.z) <= 1.65) camera.y = Math.max(camera.y, u.pos.y + (p.mounted || u.mounted ? 3.6 : 2.5));
  },
  spawn: { x: START.x - 4, z: START.z, heading: -Math.PI / 2 },
  // 01/01 雲C6 K1756-112 文句23「組が 14 から 3 へ一度に減った」：根は段6に入った直後の金子丸の落石。味方が受ける石は四割（共通の siege_rocks.js の口・敵と本人は同じ。?k1756c8=0 で前）
  ...(/[?&]k1756c8=0(&|$)/.test(globalThis.location?.search || '') ? {} : { rockAllyTaken: 0.4 }),
  ...(K1756C6 ? { civilianCrowd: { bands: PEOPLE_BANDS } } : {}),
  marchIn: { road: [HB.fp([229, 4]), HB.fp([203.5, 29.5]), HB.fp([182.2, 50.8])], facing: -1.5708 },   // 11/20 K474：谷の東の下から歩いて入る（敵の城は西）
  noWake: true,
  introText: '城主の北条氏照は小田原に籠もり、八王子城は城代と数千で守る。霧の夜明け前、前田勢と大手から攻め上れ。',   // 11/17 クラウド k365-26：始めの説明（誰が・どこで・なぜ・自分の役目）
  minutes: 15,
  // 11/9 軍勢の厚み（docs/army_depth_howto.md）：大手の前田勢の陣立て（先手・手勢・二の手・利長の旗本・利家の本陣）と、
  //   谷の下に控える前田の後備、搦手の上杉勢。本物の隊は bind で結ぶ（描かず、本物から読む）。城方は曲輪ごとに段の中で出るので表に入れない
  depth: {
    A: { name: '前田・上杉', facing: -Math.PI / 2, honjin: { x: START.x + 9, z: START.z }, mpu: 8, formation: '長蛇', terrain: 'valley', flag: 'maeda', armor: 0x24221f, openAt: 20, attrition: 0,
      sonae: [
        // 布陣図（docs/fujin/t11_hachioji.md）の各備の兵数。戦う本物の兵は増やさない。
        { id: 'saki', layer: 'sakite', wing: 'center', men: 5000, taisho: '', bind: (rt) => rt.flags.saki },
        { id: 'mine', layer: 'ichi', wing: 'center', men: 1500, taisho: '', bind: (rt) => rt.flags.mine },
        { id: 'ni', layer: 'ni', wing: 'center', men: 5000, taisho: '', bind: (rt) => rt.flags.ni },
        { id: 'naga', layer: 'yobi', wing: 'center', men: 1000, taisho: '前田利長', bind: (rt) => rt.flags.naga },
        { id: 'uesugi', layer: 'ichi', wing: 'right', men: 10000, taisho: '藤田信吉', flag: 'uesugi', bind: (rt) => rt.flags.uesugi },
        { id: 'ato', layer: 'gozume', wing: 'center', men: 3000, taisho: '', at: HB.fw(216, 57), hold: true },
        { id: 'honjin', layer: 'honjin', wing: 'center', men: 8000, taisho: '前田利家', bind: (rt) => rt.flags.honjin, hold: true },
      ] },
    honjinView: { A: false },   // 利家の陣幕は戦のファイルが作る
  },
  // 11/14 クラウド：坂〜本丸の尾根の細い曲輪では、待つ備の新手が段の守りに重なって本人を撃ち（act 三回とも金子丸で倒れ、傷の一番が新手）、
  //   bot の的にも段の守りにも入らない。尾根の段の間は待つ備を畳む（岩村の追い討ちと同じ手）
  // 曳橋へ向かう段から畳む。御主殿の石垣の角（17,15）でも新手十二人が重なって止まった。
  // 橋・虎口の守備は各段の城兵が担い、中山との打ち合い・落城の余韻まで新手を再開しない。
  // 11/28 18:40 UTC クラウド 八王子の持ち主（アクション好き bot 577秒「味方の新手12人が曳橋の北の袂 (73,19) に重なって止まる」）：落城の後に待つ備が再び湧き、
  //   谷から曳橋へ歩いて袂で詰まった。落城の後（続きの段も）は城の外の待つ備を出さない（続きの段は自分の敵を持つ・noRefill）
  reserveFold: (rt) => { const F = rt.flags, D = F.dp; if (D?.on && D.i >= IX.rakujo) F._t11Fell = true; return !!(F._t11Fell || F.ending || (D?.on && D.i >= IX.bridge)); },   // 続きの段は段の鎖が替わるので、落城を一度見たら畳んだまま
  // 11/18 15時 クラウド持ち主（act bot 3回とも受けた傷 足軽0・侍0「ちょっと簡単すぎる・もっと強い奴と斬り合いたい」）：有岡と同じく、
  //   順を待つ城兵の三人に一人は本人の脇へ回り、本人を狙う振りは振りかぶりの間も向き直って四歩内で当てる（army_think.js・army_combat.js）
  flankWaiters: true,
  flankAng: 1.4,   // 11/18 cloud-21：1.75（±0.22）では脇でなく背（構えの向きから百十度余り）へ回り、背からの侍の一太刀48 で倒れた（cloud-27 の見回り 366秒）。脇（七十〜九十五度）に留める
  floorMult: (rt) => (rt.player?.lastHit?.back && rt.player.lastHit.t === rt.t ? 0.8 : 1),   // 背からの一太刀だけ床を八割に（下限0.8倍の線まで）
  closeCombatAssist: true,
  // 11/19 5時 クラウド持ち主（⑥写真 130秒：本人が馬のまま御主殿の虎口の石段を登り、三人称は石段を真上から・一人称は馬の頭と石の面だけ）：
  //   霧の夜の山城の寄せは徒で登る（利家・金子・中山も徒）。本人と組の騎馬も徒に揃え、狭い石段と尾根を馬で塞がない（比叡山・越前と同じ）
  noHorse: true,
  nameRangeSamurai: true,   // 12/28 K1749：侍の兵種で立つ大道寺政繁も、将と同じ距離で名を出す（箕作と同じ）
  reserveDmgMult: 0.3,   // 11/14 クラウド：共通の待つ備の新手（既定 0.7）が尾根の曲輪で倒れの傷の一番だった。城方の守り（0.36）にそろえて軽く
  // 11/8 15分の構成：段が八つ続く長い山城攻め。傷が積もって途中で倒れ続けないよう、受ける傷を少し軽く・戦わない間の戻りを早く
  playerTaken: 0.5,   // 二巡 11/9：bot が山下曲輪で二回続けて倒れた（敵の打ち込みも 0.58→0.45）
  playerRegen: 0.012,
  // 12/12 18:40 UTC クラウド 八王子の持ち主（重さ・全アカウントの最優先：spike_prof BRAIN=1 の 275〜310秒で一コマ最長 526ms（CPU 四倍遅く）＝本人が寄った時に
  //   共通の naka.js が御主殿の建物の中をその場で組む（buildInside・furnishLayout））：道筋の曲輪の中は読み込みの間に組む（本能寺・伊賀と同じ nakaPre。?nonakapre で前）
  nakaPre: [[KOGUCHI.x, KOGUCHI.z], [GOSHU.x, GOSHU.z], [KANEKO.x, KANEKO.z], [TAKA.x, TAKA.z], [MATSUKI.x, MATSUKI.z], [HON.x, HON.z]],
  pacingCap: 1380,   // 共通の打ち切り（十八分）を二十三分へ。段が十二の十五分の戦（battle_pacing.js）
  // 戦固有の lose が交戦の有無を確かめる。共通の打ち切りで放置中に敗北させない。
  pacingWait: () => true,
  world: {
    // 遠くで行き先を失った寄せ手も、散らした後に重なり直さない。
    farSeparateIdleAttackAllies: true,
    // 12/23 20時 クラウド 八王子の持ち主（act bot --mobile 1918 の二本目 261秒 ★★「城方の新手十人が一点に重なる」）：霧の奥に湧かせた城方の新手（keepFoes・攻めの下知）は
    //   遠く見えない間は考えの間引き（qualityAbstract）で押し合いをしない→敵の攻める組の遠い兵も間を空ける（山中城・関ヶ原と同じ共通の印・守りの立ち位置は動かさない）。?k1223t11f=0 で前
    farSeparateIdleAttack: !(typeof location !== 'undefined' && /[?&]k1223t11f=0/.test(location.search)),
    // 打ち手の数は戦の定義でなく地形の定義から読む。狭い曲輪での同時の打ち込みは二人まで。
    playerAtkMax: 2,
    noFake: true,   // 11/14 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    namedKacchu: TOYO_MAEDA_KACCHU,
    seed: 1590623,
    time: 'night',
    // 丑の刻の濃い霧：星も月も見えず、灰の霧の奥は四十間ほどで消える（前夜から霧に包まれた。『北条記』）
    //   月も霧に隠れて地面に影は落ちない（日の影のようにくっきり落ちていた。11/8 critic60）：直の光を絞り、霧の散る光で形を見せる
    // 空の色だけでは星と月は隠れない。雲で覆い、直接光を止めて霧の夜に日の影を落とさない。
    // 12/05 19時 UTC クラウド 八王子の持ち主（⑥写真 874×402・開戦2秒）：丑の刻の霧なのに、足もとの草も四十m 先の旗本もくっきりで曇りの昼に見えた。
    //   散る光を二割余り絞り（0.62→0.48・空の色も一段暗く）、霧の奥を紙の通り四十間（約七十二m）で消す。日の影は無いまま
    nightLight: { sky: 0x3e444d, fog: 0x3d424a, top: 0x22262d, cover: 1, vis: 72, sunI: 0, hemiI: 0.48, hemiSky: 0x737882, hemiGround: 0x34322e },
    mist: true,
    marchMistFar: 28,   // 12/31 クラウドせ（K1756-112 文句2）：霧の谷の段（sanroku.js）の間だけ霧の端を二十八m へ（十数m 先が白くかすむ）。段が替われば二十五秒で晴れる
    // 行き先以外の大きな輪を重ねず、降る矢と着弾で危険を伝える。
    arrowRainGroundCue: false,
    arrowRainAreaShadow: false,   // 急坂をまたいで浮く大きな平面の影を出さず、矢ごとの影を残す。
    naturalArrowRain: true,
    groundHalf: HB_HALF,   // 12/09 K834：東の谷を伸ばした分（前 280）
    // 石段と尾根では四隅の補間と描く面が最大四十糎ずれ、石・本人が浮くか埋まっていた。
    // 人・馬・手置きの石も、描く地面と同じ三角形の高さにそろえる。
    terrainTriangles: true,
    paths: [ROUTE.slice(0, 9), ROUTE.slice(8)],
    height,
    // 11/19 夜50-24（act bot 166秒：虎口の鉄砲7人が (55,-3) で一点に重なって止まる）：遠い兵が slot から外れた時の持ち場の番号ずらしを attack・move にも
    farSpread: 'all',
    moveWay: hachiojiWay,
    fleeWay: hachiojiFleeWay,
    streams: [{ pts: RIVER, w: 3, depth: 1.2 }],
    // 11/18 22時 クラウド持ち主（⑥写真）：夜明け前の御主殿の庭の白い砂利が雪の一枚に見えた。梅雨の六月、湿って黒ずんだ土を半ば混ぜる
    // 12/12 クラウド 八王子の持ち主（描かずの探り _t11_s3probe：付け入りの段で bot が曳橋の南の袂 (81,25) に七十秒止まり、門を固められた＝塀の裏の撃ち手（K826）を三十五m 先に追い続けた）：
    //   bot だけ塀の裏の撃ち手を追わず印へ向かう（信貴山と同じ。遊ぶ人と撃ち手は同じ）
    botSkipWallGuns: true,
    muddyCastleFloor: 0.8,   // 11/18 23時 クラウド持ち主：付け入りの写真（192秒）でも庭が白っぽい→梅雨の六月の湿った土を半ば→八割（小谷・佐和山・一宮と揃える）
    tint(x, z, h, c) {
      // 尾根の道と曲輪の土
      if (distToPolyline(x, z, ROUTE) < 3.2) { c.setRGB(c.r * 0.5 + 0.2, c.g * 0.5 + 0.17, c.b * 0.5 + 0.12); return; }
      // 谷の河原
      if (distToPolyline(x, z, RIVER) < 6) { c.setRGB(c.r * 0.5 + 0.23, c.g * 0.5 + 0.23, c.b * 0.5 + 0.2); return; }
      // 山の上の曲輪は踏み固めた黒い土（砂利の平場にしない。八王子城は土の城。11/8 critic60）
      if (h > 26 && PLAN.kuruwa.some((k) => k.floor === false && k.id !== 'ote' && x > k.poly[0][0] - 1 && x < k.poly[1][0] + 1 && z > k.poly[0][1] - 1 && z < k.poly[2][1] + 1)) { c.setRGB(c.r * 0.35 + 0.13, c.g * 0.35 + 0.11, c.b * 0.35 + 0.08); return; }
      // 山の杉と檜の下の暗い土と苔
      if (h > 12) c.setRGB(c.r * 0.72, c.g * 0.82, c.b * 0.7);
    },
    moveLim: HB.wx(250),   // 12/09 K834：伸ばした谷の下（前 250）   // 後備え（x 216）と谷の道（x 230）を内に収め、東へ退く兵も退場地点（x 245 の外）まで歩ける。地面は半径280
    clear: (x, z) => distToPolyline(x, z, ROUTE) < 7 || PLAN.kuruwa.some((k) => x > k.poly[0][0] - 9 && x < k.poly[1][0] + 9 && z > k.poly[0][1] - 9 && z < k.poly[2][1] + 9),   // 曲輪の中で戦う時、後ろのカメラの前に木を置かない（11/4 p100：小宮曲輪で杉が画面をふさいだ）
    trees: 520,
    tufts: 2600,
    // 11/19 クラウド持ち主（⑥写真 192秒：虎口の脇の山肌が草も藪も無い緑の一枚に見えた）：草の本数は変えず、道肩と虎口・坂の脇の斜面へ群れて寄せる（重さは同じ）
    roadsideGrass: true,
    undergrowthBands: [{ x: 56, z: 12, w: 10, d: 8 }, { x: 60, z: -18, w: 6, d: 14 }, { x: 86, z: -16, w: 7, d: 12 }, { x: 104, z: 30, w: 12, d: 6 },
      // 11/19 クラウド持ち主（⑥写真 420秒：本丸の土が草の無い明るい一枚）：本丸の柵の内の縁（北と西の隅）に、踏まれ残った夏草の株を寄せる（本数は同じ）
      { x: -92, z: -146, w: 3, d: 3 }, { x: -80, z: -148, w: 9, d: 1.5 }, { x: -94, z: -128, w: 1.5, d: 5 },
      // 11/19 5時半 クラウド持ち主（⑥写真 260秒：金子丸の下の坂の道の東の肩が草の株の無い緑の一枚）：坂の道の東の肩にも株の群れを寄せる
      { x: 77, z: -24, w: 2.5, d: 9 }],
    treeDensity: (x, z) => {
      const d = distToPolyline(x, z, ROUTE);
      if (d < 9) return 0;
      if (distToPolyline(x, z, RIVER) < 7) return 0.15;
      return z < 20 || z > 75 ? 1.2 : 0.35;
    },
    groves: [{ x: 120, z: 84, r: 16, n: 22, kind: 'sugi' }, { x: 110, z: -10, r: 18, n: 26, kind: 'sugi' }, { x: -40, z: -60, r: 18, n: 26, kind: 'sugi' }],
    fleeOut: (x, z, team) => (team === 1 ? z < -170 || x < -130 : x > HB.wx(245)),
  },

  checkpointStep: depthCheckpointStep, resumeSteps: depthResumeSteps,   // 戦の途中の保存（K363・b_depth.js）
  // K711③（kaito 11/26「布陣図ちゃんとできてるか全戦確認」）：開戦の霧の間（始めの十四秒）と各段の前は、城の守りの組がまだ戦場に立っておらず、
  //   大きな地図に敵の駒が一つも無かった。まだ落としていない曲輪の守り（docs/battle_refs/t11_hachioji.md の布陣）を、布陣の予定として薄い駒で出す（hud_map.js が描く・物は作らない）。
  //   北条の側で遊ぶ h08（sideFlip）は守りが味方なので出さない
  mapPlan(rt) {
    if (rt.def?.sideFlip) return [];
    const D = rt.flags.dp, i = D?.on ? D.i : -1, seen = new Set((rt.army?.groups || []).filter((g) => g.team !== 0 && g.count).map((g) => g.name));
    const at = START, face = (p) => Math.atan2(at.x - p.x, at.z - p.z);
    return [['ote', '近藤出羽守', OTE], ['bridge', '打って出た北条勢', BRIDGE_N], ['goshu', '冠木門の守り', KOGUCHI], ['goshu', '御主殿の衆', GOSHU], ['kaneko', '金子丸の守り', KANEKO],
      ['taka', '高丸の守り', TAKA], ['matsuki', '小宮曲輪の守り', MATSUKI], ['naka', '中山勘解由', HON]]
      .filter(([k, n]) => IX[k] > i && !seen.has(n)).map(([, name, p]) => ({ name, x: p.x, z: p.z, facing: face(p) }));
  },
  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    const W = rt.world, F = rt.flags;
    shSide(!!rt.def?.sideFlip);   // K661：元の戦は前田が team 0（前と同じ）
    F.ek = 0; F.ak = 0; F.ending = false; F.begun = false;
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield* HACHI_FIELD.castle(rt);   // K651：曲輪・曳橋と石段・旗と篝火・御主殿と会所・霧の薄め（戦場を建てる所。北条編 h08 も同じ物を呼ぶ）
    // 隊旗と名札の紋も組の家から読むので、兵の指物だけでなく組も前田家にそろえる。
    yield 1; yield* maedaForcesK(rt);   // K661：前田勢の布陣（h08 は側を入れ替えて同じ関数を呼ぶ）
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    // 12/12 18:50 UTC クラウド 八王子の持ち主（全アカウント最優先・重さ・_t11_spike_sub 描かず iPhone 横の真似）：霧の谷の段の29秒、伏兵十三人を一コマで作り
    //   段0.tick 90ms（A.spawn 82）。北条の拵えの兵の一人目を戦の中で作っていた→読み込みの間に同じ拵えの侍・足軽・鉄砲・弓を一度作って消す（設楽原・河田と同じ prewarmSteps）。
    //   見た目・数・強さは同じ。?k1212hpw=0 で前
    yield 1; if (!(typeof location !== 'undefined' && /[?&]k1212hpw=0/.test(location.search))) yield* prewarmSteps(rt, [
      { team: SH.choso, o: { faction: 'hojo' }, list: dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 2 }, { type: 'gun', n: 1 }, { type: 'bow', n: 1 }], HOJO) },
      // 18:58：山下曲輪の段の始め（78秒 段1.start 19ms＋def.update 23ms）も近藤出羽守の一人目の作り→段の頭の北条の将（兜 kabuto_m・徒歩）も温める。?k1212hpw=1 で兵だけ
      ...(typeof location !== 'undefined' && /[?&]k1212hpw=1/.test(location.search) ? [] : ['近藤出羽守', '金子家重', '大石信濃守', '中山勘解由', '横地監物'].map((name) =>
        ({ team: SH.choso, o: { faction: 'hojo' }, list: dress([{ type: 'busho', n: 1, o: { name, hat: 'kabuto_m', horse: false } }], HOJO) }))),
    ]);
    const n = RANKS[rt.G.rank].squad;
    yield 1; if (n) rt.makeSquad({ x: START.x - 2, z: START.z + 6 }, -Math.PI / 2, [{ kind: 'spear', n: Math.min(n, 16) }]);
    // 攻めの始めは丑の刻（午前二〜三時）の闇と濃い霧。山下曲輪が落ちる頃に夜が白み、本丸の段で朝日（docs/battle_learn/t11_hachioji.md）
    W.setTime('night', true);
    // 竹束：寄せ口から山下曲輪の木戸の前と、曳橋の南の袂に並べる（木戸の内と石段の上の鉄砲を受ける。陰の者は前からの矢玉を防ぐ）
    patchGunCover(rt);
    yield 1; for (const [x, z] of [[158, 45], [158, 48], [158, 56], [158, 59], [154, 42], [154, 62], [150, 44], [150, 47], [146, 44], [146, 60], [90, 41], [93, 44], [96, 47], [87, 45]].map(HB.fp)) addTaba(rt, x, z, 0, { fixed: true, rot: -Math.PI / 2 });
    // 石弓（石落とし）：山下曲輪の南の上の段から大手の道へ、金子丸と本丸の口から尾根の道の脇の斜面へ。曲輪が落ちるまで
    //   落ちる筋は道の五、六歩脇（道の真上だと一つの石で登る列が皆倒れた。佐和山と同じ）
    yield 1; const at = (k) => (F.dp?.on ? F.dp.i : -1) === k;
    // 12/23 23:30 UTC クラウド 八王子の持ち主（act bot --mobile 2315 の二本目 325秒 倒れ：金子丸の口の前で金子家重の組と斬り合う本人（命15）に、
    //   尾根の脇の石が落ちて止めを刺した。石は城方の倍の下げ（命が三割五分を切れば四分の一）を通らない）：本人の命が四割を切っている間は金子丸と本丸の石を落とさない
    //   （戻れば再び落とす・登る列の味方へはそのまま）。?k1223t11x=0 で前
    const rockOk = () => { const PU = rt.player?.u; return /[?&]k1223t11x=0/.test(typeof location !== 'undefined' ? location.search : '') || !PU?.alive || PU.hp > PU.maxHp * 0.4; };
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; F.rocks = makeRockTraps(rt, { posts: [
      { id: 'ote', team: 1, stock: 4, interval: [9, 14], lane: [[138, 78], [142, 66], [146, 58]].map(HB.fp), active: () => at(IX.ote) },
      { id: 'kaneko', team: 1, stock: 3, interval: [10, 15], lane: [[78, -36], [78, -24], [77, -12]], active: () => at(IX.kaneko) && rockOk() },   // 坂の段（sakamichi）では落とさない（坂の斬り合いの脇を転がり、bot が石だけで倒れた）
      { id: 'hon', team: 1, stock: 3, interval: [10, 15], lane: [[-62, -141], [-50, -129], [-37, -118]], active: () => at(IX.hon) && rockOk() }] });
    // 小宮曲輪は櫓を置かない土の曲輪。内応の火は段の開始時に南の柵へ掛ける。
    yield 1; rt.setPhase('brief');
    rt.obj('main', '日が昇り切る前に、山の上の本丸を落とせ', 'main');
    // 戦の前（筋書きの一枚の言葉）。利家は降るよう使いを出したが、城は使いを斬った（『北条記』）。先手は先に降った北条の将たち
    rt.say('前田利家', '降れと遣わした使いを、城は斬って返した。今日のうちに落とし、小田原に見せる', 4.5);
    rt.after(5, () => rt.say(nm(rt), '霧と闇で、前の兵の背も見えませぬ', 3.5));
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.after(9, () => rt.say('前田利家', '上杉殿と真田殿は搦手から寄せる。我らは大手じゃ。先手は降った大道寺らが行く', 4));
    rt.after(13.5, () => {
      rt.say('前田利長', '城を守るは城代の横地監物、中山勘解由、近藤出羽守ら。氏照はおらぬ。かかれ！', 3.6);
      for (const s of ['近藤出羽守', '金子家重', '狩野一庵', '中山勘解由', '横地監物', '大石信濃守']) revealName(rt, s);
    });
    yield 1; rt.after(14.5, () => this.begin(rt));
  },

  begin(rt) {
    const F = rt.flags;
    if (F.begun) return;
    F.begun = true; F.t0 = rt.t;
    rt.setPhase('siege');
    sfx('horagai', 0.8);
    rt.after(1.2, () => sfx('taiko', 0.8));
    // 11/19 7時 クラウド持ち主（act bot 7戦続けて 受けた傷の刃0・受け流し31〜50回「無傷で大勢」）：腕の立つ城兵は同じ手を続けて食わない。
    //   同じ足軽・侍・武将の刃を受け流した後の六秒は、その者の次の刃は受け流せず構えで受ける（敵の数・一太刀の重さは変えない）
    { const P = rt.player, td = P.takeDamage;
      if (td && !P._t11Cut) {
        P._t11Cut = true;
        P.takeDamage = function (a, s) {
          if (!s || s.isStruct || (s.type !== 'ashigaru' && s.type !== 'samurai' && s.type !== 'busho') || this.u?.hitKind === 'gun' || this.u?.hitKind === 'arrow') return td.call(this, a, s);
          const p0 = rt.stats.parries || 0, g0 = this.guardT, noParry = (s._t11ParT || 0) > rt.t && this.guard;
          if (noParry) this.guardT = Math.max(g0 || 0, 9);
          const d = td.call(this, a, s);
          if (noParry && this.guardT === 9) this.guardT = g0;
          if ((rt.stats.parries || 0) > p0) s._t11ParT = rt.t + 6;
          return d;
        };
      }
    }
    // 12/12 09:50 UTC クラウド 八王子の持ち主（act bot --mobile 描かず 0936：落城の後の続きの段「詰の城」で城兵の鉄砲が七〜九m から一発二十八を三〜四秒ごとに重ね、
    //   斬り合いの最中に二十三秒で命が尽きた・受けた傷 鉄砲203）：狭い頂では鉄砲衆が刃の間合いのすぐ外に立つ。落城の後だけ、鉄砲の本人への当たりは五秒の内に合わせて三十まで・越えた分は一割・塀の裏の鉄砲衆は半分
    //   （岩石城の塀の裏の鉄砲衆と同じ形。撃つ数・音・煙・怯み・味方への当たりは同じ）。?k1212hgun=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1212hgun=0/.test(location.search))) { const P = rt.player, td = P?.takeDamage;
      if (td && !P._t11Gun) {
        P._t11Gun = true; const won = [];
        P.takeDamage = function (a, s) {
          // 12/12 13:40 UTC クラウド 八王子の持ち主（act bot 1314 616秒 倒れ：本丸の段〜中山の段で塀の裏の鉄砲衆が九〜十四m から一発二十八を四秒おきに重ね、中山と大石の手との斬り合いの最中に命が尽きた）：
          //   狭い頂の本丸の段・中山の段も落城の後と同じ当たりの上限に（撃つ数・音・煙は同じ）
          // 12/12 23:55 UTC クラウド 八王子の持ち主（act bot --mobile 2345 390秒 倒れ：金子丸の段で金子家重の組の鉄砲が七m から二十八・三十二を重ね、金子と奥の槍との斬り合いの最中に尽きた）：
          //   尾根の狭い金子丸の段も同じ当たりの上限に。?k1212kgun=0 で前
          const kane = F.dp?.on && F.dp.i === IX.kaneko && !(typeof location !== 'undefined' && /[?&]k1212kgun=0/.test(location.search));
          // 12/24 12時 同（act bot --mobile 1241 の三本目 489秒 倒れ：金子丸の段で命四割の本人に金子家重の組と上の段の弓が九〜十四m から四十を三発重ね、刃の三秒の窓の外から尽きた）：
          //   金子丸の段は弓の矢も鉄砲と同じ五秒の上限に数える（射る数・音・組どうしは同じ）。?k1224t11y=0 で前
          const arrowK = kane && this.u?.hitKind === 'arrow' && !(typeof location !== 'undefined' && /[?&]k1224t11y=0/.test(location.search));
          if (!(F._t11Fell || (F.dp?.on && F.dp.i >= IX.hon) || kane) || (this.u?.hitKind !== 'gun' && !arrowK) || !(a > 0)) return td.call(this, a, s);
          // 12/20 01:00 UTC クラウド 八王子の持ち主（act bot --mobile 0016 821秒 倒れ：落城の段で本人が最後の城兵を攻める間、詰の城の兵の鉄砲が横十二〜十三m から
          //   一発十九〜二十三を三秒ごとに重ねた）：落城の段は最後の城兵との斬り合いが主。最後の城兵の組でない鉄砲の本人への当たりは半分（撃つ数・音・煙・組どうしは同じ）。?k1220t11a=0 で前
          if (F.dp?.on && F.dp.i === IX.rakujo && s?.group && s.group !== F.dp.cur?.last && !(typeof location !== 'undefined' && /[?&]k1220t11a=0/.test(location.search))) a *= 0.5;
          // 12/23 23:50 UTC クラウド 八王子の持ち主（act bot --mobile 2330 の三本目 1051秒 倒れ：続きの段で詰の城の兵の鉄砲が十四m から二十八を重ね命100→17 を十五秒）：
          //   続きの段の『詰の城の兵』の鉄砲も刃（?k1220t11e）と同じく本人への当たりは半分。?k1223t11z=0 で前
          if (F._t11Fell && s?.group?.name === '詰の城の兵' && !(typeof location !== 'undefined' && /[?&]k1223t11z=0/.test(location.search))) a *= 0.5;
          if (s?.group?.k826) a *= 0.5;   // 0950 の流し：落ちた城の塀の裏の鉄砲衆（K826）が十四〜十六m から一発二十八を十四秒ごとに重ねて倒れた→落城の後は半分
          while (won.length && won[0].t < rt.t - 5) won.shift();
          // 12/19 16:00 UTC クラウド 八王子の持ち主（act bot --mobile 1550 878秒 倒れ：本丸の段で詰の城の兵の鉄砲が十三m から二十八を四発・命65→0 を二十秒、退く本人に当たり続けた）：
          //   命が四割五分を切ったら五秒の上限を三十→十五へ（撃つ数・音・煙・組どうしは同じ）。?k1219t11r=0 で前（12/19 18時 名がt11g と重なっていたので改め）
          const cap = (this.u && this.u.hp < this.u.maxHp * 0.45 && !(typeof location !== 'undefined' && /[?&]k1219t11r=0/.test(location.search))) ? 15 : 30;
          const got = won.reduce((x, w) => x + w.a, 0), room = Math.max(0, cap - got), a2 = Math.min(a, room) + Math.max(0, a - room) * 0.1;
          // 12/24 13時 同（act bot --mobile 1241 468秒 倒れ：本丸の段で中山勘解由の旗本の鉄砲が十六〜二十二m から二十八を二発重ねた＝入れた a2 を上限にしても takeDamage の内の崩れ・囲みの倍で傷が膨らむ）：
          //   刃の三秒の窓（?k1223t11y）と同じく、返す傷（命から引く値）で五秒の窓を数え、越えた分は一割だけ通す（撃つ数・音・煙・組どうしは同じ）。?k1224t11g=0 で前
          let d = td.call(this, a2, s);
          if (!(typeof location !== 'undefined' && /[?&]k1224t11g=0/.test(location.search))) { const r2 = Math.max(0, cap - got); if (d > r2) d = r2 + (d - r2) * 0.1; won.push({ t: rt.t, a: Math.max(0, d) }); }
          else won.push({ t: rt.t, a: a2 });
          return d;
        };
      }
    }
    // 12/20 01:10 UTC クラウド 八王子の持ち主（act bot --mobile 0050 の一本 351秒 倒れ：中山の段で命61 から中山勘解由の一太刀四十八が入り、続く一太刀で尽きた＝六割の後も溜めの一振りが八十あった）：
    //   中山と供の一太刀の本人への傷は命の上限の三割まで（越えた分は一割。振りの数・音・怯み・組どうしは同じ）。?k1220t11b=0 で前
    //   01:10 同（0058 の一本 855秒 倒れ：打って出た中山と三十五秒斬り合い、命四割五分の下で武将の一太刀二十四・二十八を重ねた）：命が四割五分を切ったら一太刀は二割まで
    if (!(typeof location !== 'undefined' && /[?&]k1220t11b=0/.test(location.search))) { const P = rt.player, td = P?.takeDamage;
      if (td && !P._t11NakaCap) {
        P._t11NakaCap = true;
        P.takeDamage = function (a, s) {
          if (a > 0 && s && F.nakaG && s.group === F.nakaG && this.u?.hitKind !== 'gun') { const mx = this.u?.maxHp || 100, top = mx * (this.u.hp < mx * 0.45 ? 0.2 : 0.3); if (a > top) a = top + (a - top) * 0.1; }
          return td.call(this, a, s);
        };
      }
    }
    // 12/23 23:45 UTC クラウド 八王子の持ち主（act bot --mobile 2330 の一本 270秒 倒れ：金子丸の内で金子家重と組の侍に囲まれ〔崩囲〕命74→47・34→3 をそれぞれ三秒）：
    //   2330 の二本目 492秒 倒れ：本丸の段で大石の手と名無しの侍に囲まれ命86→30 を三秒）
    //   金子丸から先の尾根の段（金子丸・高丸・松木・本丸・中山・落城）は、本人への刃（鉄砲・弓は別の上限）を三秒ごとに命の上限の二割五分まで（越えた分は一割。振りの数・音・怯み・組どうしは同じ）。?k1223t11y=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1223t11y=0/.test(location.search))) { const P = rt.player, td = P?.takeDamage;
      if (td && !P._t11KaneWin) {
        // 23:58 同（2340 の流し：入れた a の上限では命の減りが止まらない＝takeDamage の内で崩れ・囲みの倍が掛かり、侍12 で命73→41）：
        //   入れた値でなく返す傷（army_combat が命から引く値）で三秒の窓を数え、越えた分は一割だけ通す
        P._t11KaneWin = true; const win = [];
        P.takeDamage = function (a, s) {
          const U = this.u;
          // 12/24 19:45 UTC 同（act bot --mobile 1917 の一本 632秒 倒れ：落城の後の続きの段 i3「松木曲輪の鉄砲組」で命100→0 を九秒・囲まれて足軽二十六・侍三十二が三秒に重なった）：
          //   続きの段は段の番が 0 から数え直すので i>=金子丸 に入らず、窓が効いていなかった。落城を見た後（_t11Fell）の頂の段も同じ三秒の窓に。?k1224t11w=0 で前
          const fell = F._t11Fell && !(typeof location !== 'undefined' && /[?&]k1224t11w=0/.test(location.search));
          // 12/25 03時 UTC 同（act bot --mobile 描かず 0310 の二本目 160秒 倒れ：曳橋の段（打って出た先駆け・北条勢）で命52→0 を三秒＝侍二十四・二十四と足軽二十が重なった。
          //   窓は金子丸から先だけだった）：三秒の窓を曳橋の段から効かせる（振りの数・音・怯み・組どうしは同じ）。?k1225t11wb=0 で前（金子丸から）
          const w0 = typeof location !== 'undefined' && /[?&]k1225t11wb=0/.test(location.search) ? IX.kaneko : IX.bridge;
          // 12/24 20時 同（act bot --mobile 2042 の三本目 585秒 倒れ：本丸の段で命52 に中山の旗本の鉄砲二十八と大石の手の足軽二十・侍二十四が同じ一秒に重なった
          //   ＝鉄砲・弓は別の五秒の上限で、刃の三秒の窓に数えていなかった）：同じ段の鉄砲・弓の傷も刃の窓に足す（鉄砲・弓そのものは削らない・振りの数は同じ）。?k1224t11z=0 で前
          if (a > 0 && U && F.dp?.on && (F.dp.i >= w0 || fell) && (U.hitKind === 'gun' || U.hitKind === 'arrow') && !(typeof location !== 'undefined' && /[?&]k1224t11z=0/.test(location.search))) {
            // 12/24 22:45 UTC 同（act bot --mobile 描かず 2235 の一本 439秒 倒れ：本丸の段で命四割を切って退く本人に、中山勘解由の旗本の弓が十五〜二十二m から四・十四と六本、
            //   塀の裏の鉄砲衆が十三を重ね、命41→0 を十五秒）：本丸から先（落城の後の頂も）で命が四割を切った本人へ当たる鉄砲・弓は半分（撃つ数・音・怯みは同じ）。?k1224t11lo=0 で前
            if ((F.dp.i >= IX.hon || fell) && U.hp < (U.maxHp || 100) * 0.4 && !(typeof location !== 'undefined' && /[?&]k1224t11lo=0/.test(location.search))) a *= 0.5;
            const d = td.call(this, a, s); if (d > 0) win.push({ t: rt.t, l: d }); return d;
          }
          if (!(a > 0 && U && F.dp?.on && (F.dp.i >= w0 || fell) && U.hitKind !== 'gun' && U.hitKind !== 'arrow')) return td.call(this, a, s);
          while (win.length && win[0].t < rt.t - 3) win.shift();
          let sum = 0; for (const w of win) sum += w.l;
          // 12/26 08時 UTC 同（act bot --mobile 描かず --speed=4 0710 の一戦目 353秒 倒れ：金子丸の段で命39 の本人に金子家重の組の足軽の一太刀二十が〔崩囲〕で一秒に一つずつ重なり 39→14 を四秒＝
          //   三秒の窓の二割五分を命の低い所でもそのまま通した）：金子丸の段で本人の命が四割を切っている間は、窓を一割五分にする（中山の組の命の低い時の下げと同じ手・振りの数・音・怯み・組どうしは同じ）。?k1226t11kw=0 で前
          const lowK = F.dp.i === IX.kaneko && U.hp < (U.maxHp || 100) * 0.4 && !(typeof location !== 'undefined' && /[?&]k1226t11kw=0/.test(location.search));
          const room = Math.max(0, (U.maxHp || 100) * (lowK ? 0.15 : 0.25) - sum);
          let d = td.call(this, a, s);
          if (d > room) { d = room + (d - room) * 0.1; U._t11Cap = d; }
          if (d > 0) win.push({ t: rt.t, l: d });
          return d;
        };
        // 12/26 09時 UTC 同（act bot --mobile 描かず --speed=4 0916 の一戦目 523秒 倒れ：中山の段で命32 の本人に中山勘解由の一太刀が〔横囲〕で入り 32→0 を一撃＝
        //   窓で削った値を返しても、army_combat はその後で当たり所（頭・首×1.4・隙間×1.3）を掛け直して命から引く）：窓が削った一撃は、命から引く量も窓の値までにする
        //   （振りの数・音・怯み・組どうしは同じ）。?k1226t11fc=0 で前
        if (!(typeof location !== 'undefined' && /[?&]k1226t11fc=0/.test(location.search)) && rt.army?.damage) {
          const ad = rt.army.damage;
          rt.army.damage = function (target, amount, source, opts) {
            if (!target?.isPlayer) return ad.call(this, target, amount, source, opts);
            const h0 = target.hp; target._t11Cap = null;
            const r = ad.call(this, target, amount, source, opts);
            const c = target._t11Cap; target._t11Cap = null;
            if (c != null && h0 - target.hp > c + 0.01) target.hp = h0 - c;
            return r;
          };
        }
      }
    }
    // 12/20 05:25 UTC クラウド 八王子の持ち主（act bot --mobile 0511 の一本 823秒 倒れ：落城の段で本人が最後の的 i9 (-98,-143) を攻める間、詰の城の兵の足軽・侍が
    //   一・二m から三十一〜三十七を三秒ごとに重ね、命61→0 を三十五秒＝誰 詰の城の兵119）：落城の段は最後の城兵との斬り合いが主。最後の城兵の組でない刃の本人への傷も
    //   鉄砲（?k1220t11a）と同じく半分（振りの数・音・怯み・組どうしは同じ）。?k1220t11e=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1220t11e=0/.test(location.search))) { const P = rt.player, td = P?.takeDamage;
      if (td && !P._t11RakuBlade) {
        P._t11RakuBlade = true;
        P.takeDamage = function (a, s) {
          if (a > 0 && s?.group && ((F.dp?.on && F.dp.i === IX.rakujo && s.group !== F.dp.cur?.last) || (F._t11Fell && s.group.name === '詰の城の兵')) && this.u?.hitKind !== 'gun' && this.u?.hitKind !== 'arrow') a *= 0.5;   // 続きの段『詰の城』の組も同じ
          return td.call(this, a, s);
        };
      }
    }
    // 段のファイル（t11_hachioji/*.js）へ渡す場所と道具
    const H = { GATE_FRONT: HB.fw(150, 52), AMBUSH: HB.fw(164, 70), KARAMETE, SLOPE_MID: { x: 71, z: -20 }, SLOPE_TOP: { x: 72, z: -36 },
      LAST: { x: HON.x - 2, z: HON.z - 6 }, HON, MATSUKI, TAKA, GOSHU, HOJO, dress, marchTo,
      KANEKO_GUARD: PLAN.kuruwa.find((k) => k.id === 'kaneko') };
    depthStart(rt, { faction: 'hojo', flag: 'hojo', armor: HOJO.armor, friends: () => [F.mine, F.saki, F.ni], look: (list) => dress(list, HOJO), scale: 1.3, backing: false, fixedSpawn: true, dmg: 0.36, botSeek: 40, routeFight: true,
      // 小宮曲輪へ向かう途中、高丸の残兵へ戻って刻限まで止まった。
      // 曲輪を攻める間は今の守備隊を狙い、前の曲輪の残兵を追い直さない。
      botFoeAllowed: (o) => {
        const D = F.dp, C = D?.cur;
        // 11/18 16時 クラウド持ち主：曳橋への移りで bot が袂の五十六m より近づけず八十秒待った（崩れて東の谷へ逃げる山下曲輪の残兵を追った）。逃げる兵は追わない
        if (o.fleeing || (o.group?.routed && D?.on && D.i <= IX.sally)) return false;
        // 12/12 クラウド 八王子の持ち主（関所の描かずの通し：霧の谷の段で退く伏兵の最後の一人を三十秒追い、谷の道の二点を行き来して止まった）：霧の谷の段では退く組は追わない
        if (o.group?.order === 'retreat' && D?.on && D.i === IX.sanroku) return false;
        if (F.oneG && o.group === F.oneG) return false;   // 尾根の鉄砲は急な斜面の上：自動の遊び手は登って追わない
        if (D?.on && D.i === IX.bridge && o.group === F.sallyGun) return false;   // 11/19 移りの間、上の段の鉄砲は的にせず橋へ急ぐ
        // 11/14 クラウド：共通の待つ備の「新手」が金子丸の段で本人を斬り続け（act 二回とも傷の一番・110／99）、的から外れて打ち返さず倒れた。近い新手は討つ
        if (o.group?.name === '新手' && rt.player?.u && Math.hypot(o.pos.x - rt.player.u.pos.x, o.pos.z - rt.player.u.pos.z) < 8) return true;
        // 12/13 02:05 UTC クラウド 八王子の持ち主（act bot --mobile 0118 の倒れ：中山の段の始めに崩して西へ落とした本丸の組を本人が追い、中山の二十m 西まで離れ、
        //   打って出た中山と供に背から斬られた）：中山の段は中山の組と、八m 内の崩れていない敵だけを的にする。?k1213nkf=0 で前
        if (D?.on && D.i === IX.naka && !NKF_OFF) { const PU = rt.player?.u; return o.group === F.nakaG || (!o.fleeing && !o.group?.routed && !!PU && Math.hypot(o.pos.x - PU.pos.x, o.pos.z - PU.pos.z) < 8); }
        return !D?.on || D.i < IX.kaneko || D.i > IX.hon || !C?.groups || C.groups.includes(o.group);
      } }, [
      oneGun(sanroku.step(H)),
      // ① 山下曲輪：大手の虎口を守った近藤出羽守（綱秀）の組。木戸の内から鉄砲を撃ちかけ、上の段から石弓（石落とし）で先手の降将の勢を押し返した（『北条記』）
      kuruwaFight({ at: OTE, title: '山下曲輪', sub: '近藤出羽守が守る', obj: '山下曲輪で、近藤出羽守の組を討て', max: 45, noRefill: true, holdName: '近藤出羽守',
        say: [['前田の侍', '木戸の内に北条の兵！　霧の中から撃ってくるぞ'], ['前田の侍', '先手の大道寺勢が、上からの石に押し返された！　竹束の陰から寄れ', 4]],
        foes: () => [keep('近藤出羽守の組', OTE, [{ type: 'busho', n: 1, o: { name: '近藤出羽守', hat: 'kabuto_m', horse: false } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 2 }, { type: 'bow', n: 2 }]),
          keep('大手の木戸の鉄砲', OTE, [{ type: 'gun', n: 2 }, { type: 'ashigaru', n: 2 }], { dx: -10, width: 6 })],   // 11/18 一戦を4〜7分に：守りの数を半ばへ
        // 西の柵は x=108。新手も柵の内に出し、木戸の外から寄せ手へ回り込ませない。
        // 12/13 01:55 UTC クラウド 八王子の持ち主（天王寺の関所 T=210 ✕ 点40：段1 山下曲輪は二十七秒で落ち、百m 内の敵の中央8人・少ない秒81%＝新手が二十五秒で出る前に段が終わっていた）：
        //   奥の木戸の新手を十秒で出し、足軽四→八（史実も山下曲輪は近藤の手勢が木戸ごとに防いだ）。?k1213ote=0 で前
        later: [OTE_OLD ? { t: 25, say: ['前田の侍', '奥の木戸から新手じゃ！'], foes: () => [keep('大手の奥の新手', OTE, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }], { dx: -7, width: 6 })] }
          : { t: 10, say: ['前田の侍', '奥の木戸から新手じゃ！'], foes: () => [keep('大手の奥の新手', OTE, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }], { dx: -7, width: 6 })] }],   // 02:10 同：重さの探り（_t11_spike_sub）で段1 に 50ms 越えが二つ増えた→足軽は四のまま（数は前と同じ・出る時だけ早く）
        reward: '山下曲輪を破った',
        // 曲輪が落ちた時に近藤出羽守も討死する（落ちた後も曲輪で生き、御主殿の戦の最中に「討ち取ったり」が出た。11/8 critic60）
        onEnd: (rt2) => { const k = rt2.army.units.find((u) => u.name === '近藤出羽守' && u.alive); if (k) { k.officerSaved = true;
          // 11/18 23時 クラウド持ち主（act bot 578秒：本人が一m で斬り合っていた近藤が段の終わりの討死で「他」に数えられた）：本人が六m 内か一太刀でも入れていれば本人の討ち取り
          const PU = rt2.player?.u, mine = PU?.alive && (Math.hypot(PU.pos.x - k.pos.x, PU.pos.z - k.pos.z) < 6 || (k.heroDmg || 0) > 0);
          // 12/05 クラウド持ち主（描かずの探り _t11_kondo_probe：段の終わりの討死は K708 で味方の本物の一撃に回るが、本人が四十m 内なので
          //   共通の「とどめは本人に残す」（heroFinishCap）が命の一割五分で止め、近藤は「討死！」の後も生きて曳橋の袂まで本人と並んで退き、
          //   七十秒余り後に味方が討った＝「名のある将 味方42m 待80」）。段の終わりの一撃は止めず、本人の分なら本人の手柄に数える
          k.heroWaitT = rt2.army.time - 999; if (mine) k.heroDmg = Math.max(k.heroDmg || 0, k.maxHp * 0.25);
          rt2.army.kill(k, null);
          // 12/25 23時の回 クラウド 八王子の持ち主（act bot --mobile 描かず 2315 の二本目：段の終わりの討死は K708 で近くの味方の本物の一撃に回り、
          //   その一撃が来たのは三十三秒後＝本人がその間に寄って一m で斬り合っていたのに「名のある将 味方1m 待1032」）：段の終わりの後も近藤が生きている間は、
          //   本人が六m 内に来たら本人の分に数える（11/18 の「六m 内なら本人の討ち取り」を一撃が来る時まで延ばす・討死の時と一撃は同じ）。?k1225t11ke=0 で前
          if (!mine && k.alive && PU && !(typeof location !== 'undefined' && /[?&]k1225t11ke=0\b/.test(location.search))) {
            const t0 = rt2.t, look = () => { if (!k.alive || k.gone || rt2.t - t0 > 120) return; if (PU.alive && Math.hypot(PU.pos.x - k.pos.x, PU.pos.z - k.pos.z) < 6) { k.heroDmg = Math.max(k.heroDmg || 0, k.maxHp * 0.25); return; } rt2.after(0.5, look); };
            rt2.after(0.5, look);
          } rt2.say('前田の侍', '近藤出羽守、討死！　山下曲輪は落ちたぞ', 3.2); } } }),
      // 11/18 クラウド持ち主：act bot が山下曲輪の残りの城兵を追って袂の二十m 手前を百五十秒うろついた（最も近くて21m）。五十秒を過ぎ二十五m 内なら着いた事にする
      koguchiGunEarly(nearEnough(DP.move({ to: BRIDGE_S, obj: '谷の道を、曳橋の南の袂まで進め', label: '曳橋', r: 11, max: 50, noCheck: !K1225NC_OFF }), BRIDGE_S, 28, 34, 42)),   // 11/21 12時 クラウド持ち主（K582 携帯の見なし・せっかち 2戦 515・600秒、移り58秒に任務札も敵も無い）：二十八秒・三十四m・上限四十二秒へ。城兵は袂に着かなくても六十秒で打って出て来る   // 11/18 18時 クラウド持ち主：act bot 6回のうち2回この移りが75〜80秒（谷を二十秒で歩ける）。四十秒・三十m・上限六十二秒へ
      // ② ③ 御主殿の虎口：城兵が石段を下り曳橋を渡って打って出る → 迎え撃つ → 退く敵に続いて冠木門へ（付け入り）
      sallyStep(),
      kuruwaFight({ at: GOSHU, title: '御主殿', sub: '氏照の館', obj: '御主殿の館の前の北条勢を討て', max: 35, noRefill: true, pressP: true,
        say: [['北条の侍', '殿の館に、一歩も入れるな！'], ['前田の侍', '館の奥の滝の方から、女たちの声が……', 3.4]],
        foes: (rt2) => [keep('御主殿の守り', GOSHU, [{ type: 'samurai', n: rt2.flags.tsukeiri ? 1 : 2 }, { type: 'ashigaru', n: rt2.flags.tsukeiri ? 4 : 6 }, { type: 'bow', n: 2 }], { dx: -10, dz: 3, seek: 10, noGuard: true }),
          // 11/18 22時 クラウド持ち主（K281 の数え：185秒 付け入り〜御主殿で本人の六十m 内の敵 11人と薄い）：館の奥（庭の北西の内）に氏照の馬廻の槍。石垣の上で下の虎口から見えない
          // 11/19 4時 クラウド持ち主（K281 の数え 200秒で本人の六十m 内の敵 21人）：馬廻の槍を侍2・足軽10へ
          keep('御主殿の奥の槍', GOSHU, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }], { dx: -16, dz: -10, width: 6, seek: 14, noGuard: true })],   // 11/18 クラウド持ち主：見える所に湧かせない決まり（guardSpawn）で石垣の西の外 (9,-20) に出され、九人が (17,-21) の石垣の下に重なって止まった（act bot 252秒・描かずの通し）。石垣の上の庭は下の虎口から見えないので、庭の西の内 (30,0) にそのまま出す
        reward: '御主殿を取った' }),
      sakamichi.step(H),
      // ④ 尾根の曲輪を一つずつ落とす（上からの鉄砲）
      kuruwaFight({ at: KANEKO, title: '金子丸', sub: '金子家重が守る尾根の曲輪', obj: '尾根を登り、金子丸の金子家重の組を討て', max: 35, noRefill: true,
        // 11/19 2時 クラウド持ち主（act bot 2回の金子丸の段で本人の討ち取り0・2＝先に着いた味方が守りを崩す）：近藤と同じく、金子家重が本人の二十m 内に生きている間は段の上限から三十秒まで落とさず本人へ斬りかかる
        holdName: '金子家重',
        say: [['前田の侍', '上の曲輪から鉄砲じゃ！　身を低くして登れ']],
        foes: () => [keep('金子家重の組', KANEKO, [{ type: 'busho', n: 1, o: { name: '金子家重', hat: 'kabuto_m', horse: false } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 4 }, { type: 'gun', n: 3 }, { type: 'bow', n: 2 }]),
          // 11/18 21時 クラウド持ち主（K281 の数え：200〜280秒の本人の六十m 内の敵が 11〜25人と薄い）：曲輪の奥の柵の内に槍の控え。段の上限三十五秒は変えない
          keep('金子丸の奥の槍', KANEKO, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }], { dz: -8, width: 6 })],
        reward: '金子丸を落とした',
        onEnd: (rt2) => {
          const g = rt2.flags.slopeBow;
          retreat(g);
        } }),
      // 11/18 クラウド（司令塔：全64戦の流しで八王子が1440秒の時間切れ・尾根の柵門で止まった）：一戦を4〜7分に。
      //   高丸と小宮曲輪は本人が一つずつ斬り落とさず、金子丸が落ちた勢いで崩れる（小宮曲輪は上杉勢が搦手の間道から衝いた）様子を台詞と遠くの火で見せ、本丸へ向かう。
      //   段の番（ORDER の taka・matsuki）は残し、上杉の出や櫓の火の作りはそのまま動く
      // 11/18 iMac の検品（段6で本人一人）：休みの段は味方を止めるので、前田の組も尾根の道で本丸の下へ先に上らせる（本人と並んで本丸へ）
      // 11/28 14時 UTC クラウド 八王子の持ち主（K658 一戦15分・出来事ごとの達成）：11/18 に休みへ縮めた高丸を、本人が尾根の柵門を抜けて落とす段に戻す
      //   （史実：寄せ手は尾根の曲輪を一つずつ落として頂へ登った＝docs/battle_refs/t11_hachioji.md「流れ」）。上限三十秒・新手無し・守りは金子丸より薄い。段の数（ORDER）は同じ
      //   14:20 同：act bot --mobile 3本の1本で本人が尾根の柵門の手前（高丸の二十六m 外）から門を抜けられず段が三百十九秒続いた（11/18 の柵門の詰まりと同じ）。
      //   高丸の守りは柵門の外（金子丸の側の尾根）へ打って出て門を守る形にし、本人は門を抜けずに討てる所で戦う
      ridgeGateFight({ at: { x: 58, z: -62 }, title: '尾根の柵門', sub: '高丸の守り', obj: '尾根の柵門の前で、高丸の守りを討て', max: 30, noRefill: true,
        // 段の刻限は本人が門前へ着いてから ridgeGateFight で数える。
        // ここに全体の刻限を置くと、離れていても見張りが段を飛ばしてしまう。
        limit: Infinity, timeoutWin: true, timeoutFlee: true,
        say: [['前田の侍', '金子丸が落ちた！　高丸の守りが柵門の前へ打って出たぞ', 3.4]],
        // 12/24 19時 UTC クラウド 八王子の持ち主（天王寺の関所 段7＝本人の百m 内の斬り合い0・台帳 14089 の残り）：守り八人のうち刃の者は六人で、
        //   前田の組が着く前に討ち尽くされ組どうしの斬り合いが起きなかった。高丸から槍の加勢（侍1・足軽5・飛び道具なし）を門の脇へ出す（?k1224t11r=0 で前）
        foes: () => [keep('高丸の守り', { x: 54, z: -65 }, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }, { type: 'gun', n: 2 }], { width: 5, seek: 22 }),
          ...(K1224T11R ? [keep('高丸の槍の加勢', { x: 54, z: -65 }, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }], { dx: 5, dz: 3, width: 5, seek: 26 })] : [])],
        reward: '高丸を落とした' }),
      // 11/18 k41：七秒の休みに長い二言＋上杉の藤田＋本丸の大石・朝日が重なり、字幕の待ち列が22秒遅れた（描かずの通し363秒）→休みを十秒に
      DP.rest({ dur: 14, heal: 0.25, say: [['前田の侍', '搦手に竹に雀の旗！　上杉勢が裏の間道から小宮曲輪を衝いた', 3.4], ['前田の侍', '小宮曲輪の柵に火が上がった！　内から寝返った者がおる。残るは本丸じゃ', 3.6]],
        fn: (rt2) => { [rt2.flags.mine, rt2.flags.saki, rt2.flags.ni].forEach((g, k) => marchTo(rt2, g, { x: HON.x + 22, z: HON.z + 18 }, k)); rt2.marker('dp', { x: 18, z: -92 }, '高丸', { h: 3 }); rt2.after(10.4, () => { rt2.unmark('dp'); askThen(rt2, HOP_AT.x, HOP_AT.z, '尾根を本丸の下へ進む', () => hopToHon(rt2), { ttl: 40 });   /* K1719：四十秒 押されなければ消す（歩いて尾根を登れば同じ） */ }); } }),   // 11/28 K667（act bot --mobile 397秒 本人が一コマで147m 飛んだ）：勝手に移さず、書いたボタンを押した時だけ移す   // 11/19 k41：休み10→14秒（藤田・前田の二言・大石・朝日がまだ12〜22秒遅れた）
      // ⑤ 頂の本丸：利家は中山勘解由（家範）に命を助けると伝えたが、家範は断って討死。大石信濃守（照基）は城代の横地監物を城から落とし、
      //   自分は打って出て討死。横地は西の詰の城の方へ落ちる（update の yokochi）
      kuruwaFight({ at: HON, title: '本丸', sub: '深沢山の頂', obj: '本丸で、中山勘解由を討て', max: 35,   // 11/18 クラウド持ち主：act bot 678秒のうち本丸の段が156秒。上限を七十→四十五秒
      noRefill: true,
        say: [['大石信濃守', '監物殿は西へ落ちられよ。ここは我らが防ぐ！', 3.6]],
        foes: () => [keep('中山勘解由の旗本', HON, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 4 }, { type: 'gun', n: 3 }, { type: 'bow', n: 2 }], { morale: 100, seek: 30 }),
          // 西の柵際では隊列の後尾が柵外に出る。出現時から全員が本丸の内に収まる位置へ。
          keep('大石信濃守の手', HON, [{ type: 'busho', n: 1, o: { name: '大石信濃守', hat: 'kabuto_m', horse: false } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 4 }, { type: 'gun', n: 2 }], { dx: -8, dz: -4, morale: 95, seek: 24 })],
        reward: '本丸の守りを崩した' }),
      nakayamaStep(),
      rakujo.step(H),
    // 城兵を崩す・袂へ着く条件を満たすまで待つ。共通の四〜七分の打ち切りも外し、中山の討死や到着を時間だけで済ませない。
    ].map((s) => {
      Object.assign(s, { idleAdvance: false, limit: s.limit ?? Infinity, noHardCap: true });
      if (s.kind === 'fight') {
        const tick = s.tick, didMission = s.didMission;
        // 段の条件を果たして十五秒以上その場で戦った後は、到着前の時間が長くても務めを認める。
        // 経過時間だけでは段を進めず、中山も本人が討つ条件を守る。
        s.didMission = (rt2, C) => !!didMission?.(rt2, C) || (C._t11Done && (C.nearT || 0) >= 15);
        s.tick = (rt2, C, m, ctx, el, dt) => {
          const done = tick(rt2, C, m, ctx, el, dt);
          C._t11Done = !!done;
          // 到着が遅れても、現場で三十秒参加し、段の条件を果たせば進む。
          // 到着前の時間を含む共通の参加判定で、達成後に待たされるのを防ぐ。
          if (done && (C.nearT || 0) >= 30) C.nearT = Math.max(C.nearT, el * 0.5);
          return done;
        };
      }
      return s;
    }), (rt2) => this.win(rt2));
  },

  // 上杉勢：小宮曲輪の段で、搦手（北西）から攻め上る
  uesugi(rt) {
    const F = rt.flags;
    if (F.uesugi) return;
    // 搦手の上杉勢は、寝返った平井無辺の案内で北の水の手の間道から小宮曲輪を裏から衝く（大手の道と混ぜない。11/8 critic60）。
    //   手を率いたのは藤田信吉。景勝は後ろの陣に残り、山の上に名だけ浮かせない（誰もいない芝の上に名が浮いた。11/8 critic60）
    // 後列も道の折れをたどる。縦隊の指定だけでは持ち場への直進で切岸・柵を横切る。
    F.uesugi = allyGroup(rt, { faction: 'uesugi', name: '上杉勢', anchor: { x: KARAMETE.x, z: KARAMETE.z }, facing: Math.PI, width: 6, aggro: 12, noRout: true, order: 'path', path: KARAMETE_PATH, pathIdx: 0, formation: 'column', colW: 2, roadColumn: true, followColumnRoad: true, speed: 3.4, seekRange: 30 },
      dress([{ type: 'busho', n: 1, o: { name: '藤田信吉', invuln: true, horse: false } }, { type: 'busho', n: 1, o: { name: '直江兼続', invuln: true, horse: false } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 12 }, { type: 'gun', n: 3 }], UESUGI));
    F.uesugi.t11Karamete = true;
    // 12/23 23:55 UTC クラウド 八王子の持ち主（act bot --mobile 2330 の二本で 557秒・738秒 ★★「上杉勢16人が一点に重なって止まる」(61,13)・行き先157〜171m）：
    //   戦の途中に組んだ組なので共通の spawn_hide が味方の端の群れ（御主殿の東）へ移し、霧の外の考えの間引きのまま搦手まで歩かせて一点に固まった。
    //   搦手の勢は水の手の間道から曲輪の裏へ出るのが筋（史実）なので、本人が搦手から八十m 外（霧の視の七十二m より外）なら出た所（搦手）にそのまま出す。?k1223t11u=0 で前
    const karaPop = !(typeof location !== 'undefined' && /[?&]k1223t11u=0/.test(location.search)) && rt.player?.u?.pos && Math.hypot(rt.player.u.pos.x - KARAMETE.x, rt.player.u.pos.z - KARAMETE.z) > 80;
    if (karaPop) F.uesugi.popOk = true;
    F.uesugi.onArrive = (q) => { q.order = 'attack'; q.path = null; q.roadColumn = false; q.formation = 'yari'; q.anchor = { x: MATSUKI.x - 6, z: MATSUKI.z + 4 }; };
    // 真田昌幸の手：上杉勢の脇から尾根を登る
    //   真田の兵は赤備えにしない（朱の揃いは大坂の陣の信繁の物。1590 の昌幸の手は黒い具足に六文銭の旗。11/8 critic60）
    // 12/20 02:45 UTC クラウド 八王子の持ち主（重さ・_t11_spike_sub 描かず iPhone 見なし 475.5秒 段8 の一コマ 70ms＝この uesugi() 56ms）：
    //   上杉勢・真田の手・幟を同じ一コマで組んでいた→真田の手は〇・四秒後の別のコマで組む（F.sanada を読む所は皆 ?. と count で守ってある）。?k1220t11d=0 で前
    const mkSanada = () => { if (F.sanada) return;
    const SAN = { flag: 'sanada', noRed: true, armor: 0x2a2724, hatColor: 0x1c1916 };
    F.sanada = allyGroup(rt, { faction: 'sanada', name: '真田昌幸の手', anchor: { x: KARAMETE.x - 4, z: KARAMETE.z - 6 }, facing: Math.PI, width: 4, aggro: 12, noRout: true, order: 'path', path: KARAMETE_PATH, pathIdx: 0, formation: 'column', colW: 2, roadColumn: true, followColumnRoad: true, speed: 3.2, seekRange: 30 },
      [{ type: 'busho', n: 1, o: { ...SAN, name: '真田昌幸', invuln: true, horse: false } }, { type: 'samurai', n: 1, o: SAN }, { type: 'ashigaru', n: 6, o: SAN }]);
    F.sanada.t11Karamete = true;
    if (karaPop) F.sanada.popOk = true;
    F.sanada.onArrive = (q) => { q.order = 'attack'; q.path = null; q.roadColumn = false; q.formation = 'yari'; q.anchor = { x: MATSUKI.x + 4, z: MATSUKI.z - 8 }; };
    F.sanada.dmgMult = 0.7; };
    if (typeof location !== 'undefined' && /[?&]k1220t11d=0/.test(location.search)) mkSanada(); else rt.after(0.4, mkSanada);
    rt.after(1.5, () => rt.say('藤田信吉', '水の手の間道から曲輪の裏へ出た！　搦手は上杉が破る', 3.4));
    F.uesugi.dmgMult = 0.7;
    rt.scene.add(nobori(rt.world, KARAMETE.x + 4, KARAMETE.z - 4, 'uesugi', 6));
    rt.army.play('toki', KARAMETE, 1.4);
  },

  // 逆寄せ（十二分より前の勝ち）は落城の語りの前に済ませる。姉川・桶狭間と同じ共通の口
  win(rt) {
    if (rt.flags.ending) return;
    if (rakujo.OWARI && jikanBefore(rt, () => this.winCore(rt))) return;
    this.winCore(rt);
  },
  winCore(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.objDone('main');
    rt.award((t) => { t.main = true; t.special = { label: '八王子城を一日で落とした', pts: 40 }; }, '八王子城が落ちた');
    sfx('horagai', 0.9);
    // 11/28 17:40 UTC クラウド 八王子の持ち主（K582 携帯 歴史好き bot ★★ 695秒 end「上杉勢[attack]13・真田昌幸の手[attack]8 が止まったまま」）：
    //   落ちた城で逃げる城兵の脇に寄せの号令のまま立っていた→勝った後の味方の組は、いる所で槍を揃えて構える（hold。近くへ来た敵とだけ斬り合う）
    for (const g of rt.army.groups || []) if (g.team === rt.player.u.team && g.count && !g.routed && !g.isPlayerSquad && (g.order === 'attack' || g.order === 'path')) {   // 18:35 歴史好き bot 725秒 end「前田の先手[path]6」も構える
      const c = g.center(); g.order = 'hold'; g.path = null; g.roadColumn = false; g.followColumnRoad = false; g.formation = 'yari'; g.onArrive = null; g.focus = null; if (c) g.anchor = { x: c.x, z: c.z };
    }
    // 落城の様（火・崩れ・余韻）は終幕の段（t11_hachioji/rakujo.js）で見せた。ここは小田原へ知らせを送って締める
    if (rakujo.OWARI) {
      for (const g of rt.army.groups || []) if (g.team !== rt.player.u.team && g.count && g !== F.yokochi) retreat(g);   // 頂に残った城兵も落ちて行く
      rt.after(rakujo.katari(rt), () => { if (!rt.over) rt.finish({}, 6); });
    } else {
      rt.say('前田利家', '八王子の落城を、早馬で小田原へ知らせよ', 3.4);
      rt.finish({}, 6);
    }
    // 逆寄せが残る間は戦いの段を保ち、本人も通常どおり戦う。
    if (!rt._k780j || rt._k780j.done || (!rt._k780j.wave && rt._k780j.gap == null)) {
      rt.setPhase('end');
      rt.player.u.invuln = true;
    }
  },

  update(rt, dt) {
    const F = rt.flags;
    if (rt.t11Taki) { rt.t11Taki.offset.y += dt * 1.6; }   // 12/31 落ち水の筋を下へ流す（毎コマは一つの数だけ）
    // 12/24 16:50 UTC クラウド 八王子の持ち主（確かめ ?k1224t11dbg だけ）：一コマで命が十二以上減ったら、本当に減った値と最後の傷を跡（bot の _trace）へ書く
    if (typeof location !== 'undefined' && /[?&]k1224t11dbg\b/.test(location.search) && rt.player?.u) {
      const u = rt.player.u, h0 = F._t11HpDbg;
      if (h0 != null && h0 - u.hp >= 12) { const h = rt.player.lastHit; (rt._trace || (rt._trace = [])).push(`D${Math.round(rt.t)}:${Math.round(h0)}→${Math.round(u.hp)}:i${F.dp?.on ? F.dp.i : '-'}:${h?.kind || ''}${h?.name || h?.type || ''}${h && rt.t - h.t < 0.2 ? '' : '旧'}${h?.mobbed ? '囲' : ''}a${Math.round(h?.amount || 0)}`); }
      F._t11HpDbg = u.alive ? u.hp : null;
    }
    // 12/24 17:10 UTC クラウド 八王子の持ち主（act bot --mobile 描かず 1651 876秒〔失〕「持ち場の務めを果たせず」：続きの段「松木曲輪から撃つ鉄砲組」で本人が命百のまま
    //   持ち場のピン (-97,-144) の二m 内で六十秒突き続けたが、塀〔W〕の向こうの鉄砲・弓に刃が届かず討ち0。共通の「場に居た秒」は一歩も動かない二十秒の後は刃を振るコマだけを数え、
    //   突きの間のコマが落ちて段の半分（三十秒）に届かず刻限で負けた）：続きの段の斬り合いでは、二秒内に刃を振った本人が持ち場の四十四m 内に居るコマも場の秒に数える（敵の数・強さ・刻限は同じ）。?k1224t11n=0 で前
    if (F._t11Fell && F.dp?.on && F.dp.cur?.s?.kind === 'fight' && F.dp.cur.at && rt.player?.u && !(typeof location !== 'undefined' && /[?&]k1224t11n=0\b/.test(location.search))) {
      const u = rt.player.u, C = F.dp.cur;
      if (u.swing) F._t11SwT = rt.t;
      else if (rt.t - (F._t11SwT ?? -99) < 2 && rt._idleP && rt.t - rt._idleP.t >= 20 && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) < 44) C.nearT = (C.nearT || 0) + dt;
    }
    // 12/19 クラウド 八王子の持ち主（天王寺の関所 ✕ 点0・曳橋の段 百六秒 本人の百m 内の敵2・斬り合い0）：共通の spawn_hide が戦の途中に組んだ城方の備
    //   （打って出た北条勢・先駆け・冠木門の内の衆・虎口の鉄砲・大手の奥の新手）を、北条の側の端の群れ＝深沢山の向こう (-244,-190) へ移し、三百m を歩かせて段の間に着かなかった。
    //   山城の新手は上の曲輪から下りて来るのが筋なので、北条の群れの所を「本人の先の大手の道（ROUTE）で八十五m 先」の曲輪へ一秒ごとに置き直す（霧の奥＝見えない所）。?k1219t11=0 で前
    if (rt._edgeHost && rt._edgeHost[1] !== undefined && rt.player?.u?.pos && !(typeof location !== 'undefined' && /[?&]k1219t11=0/.test(location.search)) && (rt._t11HostT ?? -9) + 1 <= rt.t) {
      rt._t11HostT = rt.t;
      const P = rt.player.u.pos; let bi = 0, bd = Infinity;
      for (let i = 0; i < ROUTE.length; i++) { const d = Math.hypot(ROUTE[i][0] - P.x, ROUTE[i][1] - P.z); if (d < bd) { bd = d; bi = i; } }
      let q = ROUTE[ROUTE.length - 1];
      for (let i = bi; i < ROUTE.length; i++) if (Math.hypot(ROUTE[i][0] - P.x, ROUTE[i][1] - P.z) >= 85) { q = ROUTE[i]; break; }
      const prev = rt._edgeHost[1], pv = ROUTE[Math.max(0, ROUTE.indexOf(q) - 1)];
      if (!prev || prev.x !== q[0] || prev.z !== q[1]) rt._edgeHost[1] = { x: q[0], z: q[1], facing: Math.atan2(pv[0] - q[0], pv[1] - q[1]), light: prev?.light };
    }
    if (F.ending && rt._k780j?.done && rt.phase !== 'end') {
      rt.setPhase('end');
      rt.player.u.invuln = true;
    }
    if (F.ending) return;
    { const D = F.dp; if (K1223D && !SH.flip && D && D.on && D.i <= IX.sakamichi && rt.player?.u?.alive) keepFoes(rt, D);
      // 13:15 同（act bot --mobile 1305 の二本とも倒れ 590・417秒＝中山勘解由の段で侍に囲まれた）：坂の段を過ぎたら、継ぎ足した新手の残りは城へ退く
      else if (F._kfL?.length && D?.on && D.i > IX.sakamichi) { for (const g of F._kfL) retreat(g); F._kfL = []; } }
    { const D = F.dp; if (K1224K && !SH.flip && D && D.on && D.i >= IX.sakamichi && D.i <= IX.matsuki && rt.player?.u?.alive) keepAllies(rt, D); }
    // 11/28 20:40 UTC クラウド 八王子の持ち主（K582 携帯 歴史好き bot〔失〕：高丸の段が上限百八十秒を越えて七百五十秒続き、1440秒の打ち切り）：
    //   段の上限（limit）を四十秒越えても段が替わらない時は、ここで時切れとして段を閉じて次へ（敵の数・強さ・段の数は同じ。替わる時は何もしない）
    { const D0 = F.dp, C0 = D0?.on && D0.cur, s0 = C0?.s;
      if (s0 && Number.isFinite(s0.limit) && rt.t - C0.t0 > s0.limit + 40 && C0._t11Wd !== true) {
        C0._t11Wd = true; C0.timeout = true;
        try { s0.end?.(rt, C0, D0.mem, D0.ctx); } catch (e) { /* 閉じの誤りで止めない */ }
        DP.depthJump(rt, D0.i + 1);
      } }
    // 12/05 16時 UTC クラウド 八王子の持ち主（旅の紙 257行の [未]：落城の後の続きの段で右上の任務が六秒ごとに替わる）：描かずの探りで、寄せた八人は
    //   本人の六〜二十m に出て、頂に詰めた味方三十〜七十人（十二m 内）に六〜十七秒で討たれ、本人の刃が届く前に段が済んでいた（475〜596秒に十二段）。
    //   味方を掛からせない（noEngage）は、寄せ・加勢の別の道で狙い直して効かなかった（狙う者 十〜四十人のまま）。
    //   続きの段の斬り合いの間だけ、本人の手勢でない味方の刃と矢玉を一割に（斬り合いの形はそのまま・寄せた敵は本人を狙う）。段が済めば元の倍へ戻す。敵の数・強さ・段の数は同じ
    if (F.k652m === 'on' && !(F._t11MoreT > rt.t)) {
      F._t11MoreT = rt.t + 0.5;
      const foes = F.dp?.on && F.dp.cur?.groups?.filter((g) => g.count && !g.routed) || [];
      const keep = F._t11MoreDm || (F._t11MoreDm = new Map()), PU = rt.player.u;
      if (foes.length && PU?.alive) {
        // 12/23 21時 同（act bot --mobile 2125 の一本目 608秒 倒れ：続きの段で命二割の本人が退く間も「松木曲輪の鉄砲組」が一m に付いて打ち続けた）：
        //   命が四割を切って退く間は、続きの段の敵の狙いを本人から外す（落城の段の最後の城兵と同じ。命が戻れば再び狙う）。?k1223t11r=0 で前
        const low = !K1223R_OFF && PU.hp < PU.maxHp * 0.4;
        for (const g of foes) {
          if (low) { if (g.focus === PU) { g.focus = null; for (const u of g.units) if (u.target === PU) { u.target = null; u.aiT = 0; } } }
          else if (!g.focus) g.focus = PU;
        }
        for (const g of rt.army.groups) if (g.team === PU.team && !g.isPlayerSquad && g.count && !g.routed) {
          if (!keep.has(g)) { keep.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * 0.1; }
          // 一割にしても、頂じゅうの攻めの組（六十人余り）が寄せた敵へ駆け集まって討った。本人から十五m より遠い攻めの組はその場で構えて待つ（十五m 内の敵とは斬り合う）
          if (g.order === 'attack' && g.center) { const c = g.center(); if (Math.hypot(c.x - PU.pos.x, c.z - PU.pos.z) > 15) { g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.focus = null; } }
        }
      } else if (keep.size) { for (const [g, m] of keep) g.dmgMult = m; keep.clear(); }
    }
    if (F.k652m === 'done' && F._t11MoreDm?.size) { for (const [g, m] of F._t11MoreDm) g.dmgMult = m; F._t11MoreDm.clear(); }
    // 続きの段は共通の包みが進める。同じ段を一コマに二度進めない。
    if (F.k652m !== 'on') depthTick(rt, dt);
    // 11/28 08時 クラウド 八王子の持ち主（K564・_t11_memcount.mjs mem=3・携帯・描かず）：記憶3GB（予算180）で生きた兵が 30〜270秒 163〜186、
    //   うち行軍の列十八人が始めの陣に残り、180秒から本人の百〜三百七十m 後ろに戦の終わりまで立ち続けた（写らない）。
    //   始めの百二十秒を過ぎ、列の誰もが本人の七十m の外なら外す（小田原・佐和山・関ヶ原と同じ手。数の札は despawn で足し戻る）
    { const mg = F.marchG, MP = rt.player?.u;
      if (mg && !F._mgOff && rt.t > 120 && MP?.alive && (F._mgT = (F._mgT || 0) - dt) <= 0) {
        F._mgT = 1;
        const us = (mg.units || []).filter((u) => u.alive && !u.gone);
        if (!us.length) F._mgOff = true;
        else if (!us.some((u) => Math.hypot(u.pos.x - MP.pos.x, u.pos.z - MP.pos.z) < 70)) { for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } F._mgOff = true; }
      } }
    // 12/05 10時半 クラウド持ち主（描かずの探り _t11_corner_probe：遠い兵が曳橋の手すりの端の当たり（太さ0.12＋体0.45）の内 (83.9,37.3) に入り込み、
    //   今居る所が塞がれた『箱内』として一歩も出られず十五秒余り立ち尽くした）：一秒ごとに手すりの二本の当たりの内に居る兵を、線から〇・六m の外へ押し出す
    if (!(F._t11RailT > rt.t)) {
      F._t11RailT = rt.t + 1;
      const R = F._t11Rails || (F._t11Rails = (rt.army.solids || []).filter((w) => w.k === 's' && w.r === 0.12 && w.x0 > 77 && w.x1 < 85 && w.z0 > 16 && w.z1 < 39));
      for (let i = 0; i < R.length; i++) {
        const w = R[i], ex = w.bx - w.ax, ez = w.bz - w.az, el = ex * ex + ez * ez;
        for (const u of rt.army.units) {
          if (!u.alive || u.gone || u.isPlayer || u.climb || u.perch || u.pos.x < w.x0 - 1 || u.pos.x > w.x1 + 1 || u.pos.z < w.z0 - 1 || u.pos.z > w.z1 + 1) continue;
          const k = Math.max(0, Math.min(1, ((u.pos.x - w.ax) * ex + (u.pos.z - w.az) * ez) / el)), cx = w.ax + ex * k, cz = w.az + ez * k;
          const dx = u.pos.x - cx, dz = u.pos.z - cz, d = Math.hypot(dx, dz), rr = (u.mounted ? 0.7 : 0.45) + w.r;
          if (d >= rr || d < 1e-3) continue;
          u.pos.x = cx + dx / d * (rr + 0.03); u.pos.z = cz + dz / d * (rr + 0.03);
        }
      }
      // 12/05 11時半 クラウド持ち主（act bot 1110 三本の★「北の袂の西 (78,18) に二十秒・態[軽外・遠止箱]」・描かずの当たりの探り _t11_solidq.mjs）：
      //   西の手すりの北の端 (78.41,18.17) と踊り場の西の石垣 (x=77・厚み0.35) の間は体の幅を引くと四cm しか無く、
      //   手すりの外（西）の細い袋 (77.8〜78.6, 18〜21) へ押し出された兵は、北へも東へも出られず立ち尽くした。
      //   袋の内の兵は、袋の口に近ければ北の袂の上 (z 17.6) へ、奥なら手すりの内（橋の上）へ出す（一m ほどの寄せ・一秒に一度）
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.isPlayer || u.climb || u.perch || u.pos.z < 18.05 || u.pos.z > 21 || u.pos.x < 77.3 || u.pos.x > 79) continue;
        const railX = 78.41 + (u.pos.z - 18.17) * (2 / 19);
        if (u.pos.x >= railX) continue;
        if (u.pos.z < 19) u.pos.z = 17.6; else u.pos.x = railX + 0.6;
        u._cpx = u.pos.x; u._cpz = u.pos.z;
      }
    }
    // 遠い寄せ手が建物の角で止まった時だけ、障害物の端への歩き道を探す。
    if (!(F._t11FarWayT > rt.t)) {
      F._t11FarWayT = rt.t + 2;
      for (const g of rt.army.groups) {
        if (g.team !== rt.player.u.team || g.order !== 'attack' || g.routed) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || !u.qualityAbstract || u._farWhy !== '箱' || !u._farWant) { if (u._t11BoxAt) u._t11BoxAt = 0; continue; }
          if (!u._t11BoxAt) { u._t11BoxAt = rt.t; continue; }
          if (rt.t - u._t11BoxAt < 4) continue;
          const way = u._farGap || (u._farGap = { x: u.pos.x, z: u.pos.z, t: 0, wp: null, wpT: 0, wpSolid: null });
          if (!way.wp) rt.army.solidGap(u, u._farWant, way);
          u._t11BoxAt = rt.t;
        }
      }
    }
    // 11/28 23:15 UTC クラウド 八王子の持ち主（携帯 アクション好き bot ★ 268秒 坂の段「味方の新手」が号令 attack・行き先 (79,8) のまま曳橋の北の袂 (78,18) で二十秒立つ）：
    //   待つ備を畳む（reserveFold）のは城方の新手だけで、曳橋の段より前に駆け出た味方の新手は谷に残り、袂の段差に掛かって詰まった。
    //   畳んだ後、八秒で一m 半も動けない味方の新手は、画面の外で四十m より遠い兵を外し（後ろの備へ戻った事に）、見える兵はその場で構えて待つ（近くの敵とは斬り合う・数・強さは同じ）
    if (t11_hachioji.reserveFold(rt) && !(F._t11AlT > rt.t)) {
      F._t11AlT = rt.t + 2;
      // 12/05 クラウド 八王子の持ち主（携帯 act bot ★★ 381秒「前田利長の予備 八 一」5人が号令 attack・行き先8m のまま (77,25) の袂に重なり止まる）：
      //   布陣図から出た前田の備（fujin_layout の hcM*）も同じく谷から袂へ寄って詰まる。段の鎖が持つ組（先手・手勢・二の手・利長の旗本・上杉・真田・本陣）以外の味方の組に広げる
      const core = new Set([F.saki, F.mine, F.ni, F.naga, F.uesugi, F.sanada, F.honjin, F.marchG]);
      for (const g of rt.army.groups) {
        if (!g.count || g.order === 'hold' || core.has(g) || g.isPlayerSquad || g.team !== rt.player?.u?.team) continue;
        if (g.name !== '味方の新手' && !/^前田/.test(g.name || '')) continue;
        const c = g.center(); if (!c) continue;
        const w = g._t11AlW || (g._t11AlW = { x: c.x, z: c.z, t: rt.t });
        if (Math.hypot(c.x - w.x, c.z - w.z) > 1.5) { w.x = c.x; w.z = c.z; w.t = rt.t; continue; }
        if (rt.t - w.t < 8) continue;
        for (const u of g.units) if (u.alive && !u.gone && !u.isPlayer && !u.name && !u.atk && u.offscreen && u.camD > 40) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
        g.order = 'hold'; g.path = null; g.roadColumn = false; g.followColumnRoad = false; g.formation = 'yari'; g.focus = null; g.stay = true; g.seekRange = 30; g.anchor = { x: c.x, z: c.z };
      }
    }
    // 11/28 クラウド 八王子の持ち主（act bot --mobile 146秒「大手の奥の新手」5人が retreat・行き先無のまま (61,15) に重なり止まる★★）：
    //   城方へ退く下知の組（t11_hachioji/retreat.js）は、谷の木戸や柵に掛かって一点に詰まる。下知から六秒たったら、
    //   画面の外で四十m より遠い兵から城の内へ退き切った事にして外す（見える兵は残す・討ち取りには数えない＝despawn）
    if (!(F._t11RetT > rt.t)) {
      F._t11RetT = rt.t + 1;
      for (const g of rt.army.groups) {
        if (g.order !== 'retreat' || g.team === rt.player?.u?.team || !g.count) { if (g._t11RetAt !== undefined && g.order !== 'retreat') g._t11RetAt = undefined; continue; }
        g._t11RetAt ??= rt.t;
        if (rt.t - g._t11RetAt < 6) continue;
        for (const u of g.units) if (u.alive && !u.gone && !u.isPlayer && !u.name && !u.atk && u.offscreen && u.camD > 40) rt.army.despawn(u);
        // 11/28 20:45 UTC クラウド 八王子の持ち主（携帯 歴史好き bot ★★ 415秒「大石信濃守の手[retreat]9 が本人の三十五m 内で止まったまま」）：
        //   退く道が柵や木戸で詰まり、本人の目の前で退く下知のまま立っていた→十秒で一m 半も退けず、寄せ手が二十五m 内にいれば、追い詰められた城兵としてその場で振り返って斬り合う（数・強さは同じ）
        const rc = g.center();
        if (!g.count || !rc) { g._t11RetW = null; continue; }
        const rw = g._t11RetW || (g._t11RetW = { x: rc.x, z: rc.z, t: rt.t });
        if (Math.hypot(rc.x - rw.x, rc.z - rw.z) > 1.5) { rw.x = rc.x; rw.z = rc.z; rw.t = rt.t; continue; }
        // 11/28 21:45 UTC（歴史好き bot ★★ 495秒「大石信濃守の手[retreat]11 が止まったまま」・7回）：先頭一人の二十五m 内だけを見て、組の後ろの兵の三十m 内の寄せ手を見落としていた→六秒・組の誰かの三十m 内で数える
        const ru = rt.t - rw.t >= 6 && g.units.some((u) => u.alive && !u.gone && rt.army.nearestEnemy(u, 30));
        if (ru) { g.order = 'hold'; g.path = null; g.dest = null; g.formation = 'yari'; g.anchor = { x: rc.x, z: rc.z }; g.seekRange = 25; g.onArrive = null; g._t11RetW = null; g._t11RetAt = undefined; }
      }
    }
    // 前田の後備え・二陣や本陣の旗本の軽い兵は、共通の散らしの後も狭い谷で同じ点に戻ることがある。
    // 二秒ごとに重なりを見て、歩ける範囲で少しずつ開き、遠い兵の行き先にもずれを残す。
    if (!(F._t11RearT > rt.t)) {
      F._t11RearT = rt.t + 2;
      for (const g of rt.army.groups) {
        if (g.team !== rt.player.u.team || g.routed || g.order !== 'attack' || !/^(前田の後備え|前田の二陣|前田利家の本陣の旗本)/.test(g.name || '')) continue;
        const us = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.downed && !u.woundOut && !u.atk && !u.perch && !u.climb);
        if (us.length < 5 || us.filter((u) => u.qualityAbstract || u.farSim).length * 2 < us.length) continue;
        let pairs = 0, x = 0, z = 0;
        for (let i = 0; i < us.length; i++) {
          x += us[i].pos.x; z += us[i].pos.z;
          for (let j = 0; j < i; j++) if (Math.hypot(us[i].pos.x - us[j].pos.x, us[i].pos.z - us[j].pos.z) < 0.5 && Math.abs(us[i].pos.y - us[j].pos.y) < 1.5) pairs++;
        }
        if (pairs * 2 < us.length) continue;
        x /= us.length; z /= us.length;
        us.forEach((u, i) => {
          const a = i * 2.4, r = 1.3 * Math.sqrt(i + 0.5), dx = x + Math.cos(a) * r - u.pos.x, dz = z + Math.sin(a) * r - u.pos.z;
          const d = Math.hypot(dx, dz), k = d > 0.6 ? 0.6 / d : 1, nx = u.pos.x + dx * k, nz = u.pos.z + dz * k;
          if (rt.world.walkable?.(nx, nz) === false || rt.army.wallBetween?.(u.pos, -1, { x: nx, z: nz }) || rt.army.solidBlocked?.(u, nx, nz) || rt.army.solidCrossed?.(u, u.pos.x, u.pos.z, nx, nz)) return;
          if (u.qualityAbstract || u.farSim) {
            u.pos.x = nx; u.pos.z = nz; u.pos.y = rt.world.heightAt(nx, nz);
            u._farSepO = { x: Math.cos(a) * 1.2, z: Math.sin(a) * 1.2 };
          } else { u.moveTo = { x: nx, z: nz }; u.aiT = 3; }
        });
      }
    }
    const D = F.dp;
    if (D && D.on && D.i >= IX.matsuki) this.uesugi(rt);
    // 11/18 17時 クラウド持ち主（act bot「受けた傷 侍0・武将0」）：金子丸の金子家重と組の侍も、本人の軽い突きでは振りを止めない（中山と同じ u.poiseVsP）
    if (D && D.on && D.i === IX.kaneko && !F._t11KanePoise && D.cur?.groups?.length) {
      F._t11KanePoise = true;
      for (const g of D.cur.groups) for (const u of g.units || []) if (u.type === 'busho' || u.type === 'samurai') u.poiseVsP = true;
    }
    // 11/18 21時 クラウド持ち主（act bot 2戦とも「受けた傷 侍0・武将0・簡単すぎる」）：段ごとの城兵の刃は、本人に当たる時だけ八割五分（組どうしは軽いまま・鉄砲弓は変えない＝dmgMultPlayerMelee）。侍は本人の軽い突きで振りを止めない
    // 12/12 クラウド 八王子の持ち主（重さ・全アカウントの最優先）：毎コマ「段:組の数」の字を作って比べていた→数二つで比べる（字を作らない・GC を減らす）
    if (D && D.on && D.cur?.groups?.length && (F._t11HardI !== D.i || F._t11HardN !== D.cur.groups.length)) {
      F._t11HardI = D.i; F._t11HardN = D.cur.groups.length;
      for (const g of D.cur.groups) {
        if (g.team === rt.player.u?.team || g.dmgMultPlayer != null || g.peaceful) continue;
        // 11/19 06時 クラウド持ち主（act bot 6戦の受けた傷が弓3〜4・刃0＝受け流しで全部消え「無傷で百人」）：上の段から射る弓・鉄砲も本人には八割五分（刃と同じ）。
        //   山城の坂で上から射られる怖さ。組どうしの矢は軽いまま
        // 11/19 8時半 クラウド持ち主（act bot 三回とも「簡単すぎる・もっと強い奴と」・倒れ0・受けた侍の傷4〜8）：本人に当たる刃と矢を八割五分→一倍へ
        g.dmgMultPlayer = Math.max(g.dmgMult ?? 1, 1);
        for (const u of g.units || []) if (u.type === 'busho' || u.type === 'samurai') u.poiseVsP = true;
      }
    }
    // 12/12 14:20 UTC クラウド 八王子の持ち主（13:05 の act bot 倒れ5本の元＝本丸〜中山〜落城の段で『名無し hojo 4人』の侍が一太刀四十八）：
    //   段の組は皆名があり、名の無い城方の組は共通の部品（作り置き・広い戦場）が立てた物で、本人への倍を持たず素の四十八のまま。
    //   14:25 の流し（387秒 金子丸の段で『名無しhojo3人』の侍 25〜27 と金子の組に囲まれ倒れ・1405 の一本目も金子丸で倒れ）→御主殿の段から。
//   長久手の檜ヶ根と同じく、一秒おきに、名も倍も持たない城方の組へ本人だけの倍0.6を付ける（組どうしの斬り合いはそのまま）。?k1212nnm=0 で前
    if (D && D.on && D.i >= IX.goshu && !/[?&]k1212nnm=0/.test(typeof location !== 'undefined' ? location.search : '')) {
      F._t11NnmT = (F._t11NnmT || 0) - dt;
      if (F._t11NnmT <= 0) {
        F._t11NnmT = 1;
        const gs = rt.army.groups, pt = rt.player.u?.team;
        // 12/12 15:55 UTC クラウド 八王子の持ち主（act bot --mobile 1547 の二本とも 553〜588秒 本丸の段で『名無しhojo4人』に囲まれ倒れ・一太刀四十八が混じる）：
        //   段の組から分かれた名の無い組は、親の倍（一倍）を引き継いで「倍を持つ組」に見え、0.6 が付かなかった→名の無い城方の組は倍が0.6より上なら0.6へ下ろす（上げはしない）
        for (let i = 0; i < gs.length; i++) { const g = gs[i]; if (g.team !== pt && !g.name && !g.peaceful && !(g.dmgMultPlayer <= 0.6)) g.dmgMultPlayer = 0.6; }
        // 12/12 16:10 UTC 同（act bot --mobile 1559 の一本目 753秒 落城の段で、共通の部品の『遠くの備』の足軽四十・侍四十八に囲まれ倒れ）：
        //   遠くの備も鳶ヶ巣と同じく本人に当たる刃だけ0.6（鉄砲弓と組どうしはそのまま）
        for (let i = 0; i < gs.length; i++) { const g = gs[i]; if (g.team !== pt && g.name === '遠くの備' && g.dmgMultPlayer == null) { g.dmgMultPlayer = (g.dmgMult ?? 1) * 0.6; g.dmgMultPlayerMelee = true; } }
        // 12/12 16:20 UTC 同（act bot 1608 の二本目 638〜644秒 中山の段で『名無しhojo4人』の侍の床が四十八のまま＝組の並べ（army.groups）から外れた組の兵が残って斬る）：
        //   本人の二十五m 内の城方の兵の組も見て、名の無い組は同じく0.6へ（一秒に一度・兵を一巡するだけ）
        const us = rt.army.units, PP = rt.player.u?.pos;
        if (PP) for (let i = 0; i < us.length; i++) { const u = us[i]; if (!u.alive || u.team === pt) continue; const g = u.group; if (!g || g.name || g.peaceful || g.dmgMultPlayer <= 0.6) continue; if (Math.abs(u.pos.x - PP.x) < 25 && Math.abs(u.pos.z - PP.z) < 25) g.dmgMultPlayer = 0.6; }
      }
    }
    // 12/19 11 UTC クラウド 八王子の持ち主（act bot 4本とも倒れ：146秒 曳橋で打って出た勢の足軽二十が四人がかりで命68→8を四秒・480秒 高丸・554秒 中山・639秒 金子丸。
    //   今日の直しで城方が本人へ掛かる数が増えた）：本人の命が六割を切ったら（11:45 三割五分→六割：中山の段で侍の一太刀四十八が命55を一度で倒した）、城方の全部の組の本人への刃と矢玉を半分へ下ろし（上げはしない）、七割五分まで戻れば元の倍へ。
    //   組どうしの斬り合い・敵の数・掛かる数はそのまま。?k1219t11L=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1219t11L=0/.test(location.search)) && !(F._t11LowT > rt.t)) {
      F._t11LowT = rt.t + 0.5;
      const PU = rt.player.u, low = F._t11Low || (F._t11Low = new Map());
      // 12/19 14:40 UTC 同（act bot --mobile 1418 の三本のうち二本倒れ：281秒 金子丸で名乗った金子家重の太刀（一・五倍）が半分でも二十四・命43→0 を五秒、
      //   620秒 小宮曲輪の一庵の手に囲まれ命74→0 を十秒）：命が三割五分を切ったら（四割五分まで戻れば一段戻す）本人への刃と矢玉を四分の一へ。?k1219t11p=0 で前（半分のまま）
      const r = PU?.alive ? PU.hp / PU.maxHp : 1, deep = !/[?&]k1219t11p=0/.test(typeof location !== 'undefined' ? location.search : '');
      const lv = deep && r < (F._t11LowLv === 2 ? 0.45 : 0.35) ? 2 : r < (low.size ? 0.75 : 0.6) ? 1 : 0;
      F._t11LowLv = lv;
      if (lv) {
        const cap = lv === 2 ? 0.25 : 0.5;
        for (const g of rt.army.groups) {
          if (g.team === PU.team) continue;
          if (!low.has(g)) { const m = g.dmgMultPlayer ?? g.dmgMult ?? 1; if (m <= cap) continue; low.set(g, g.dmgMultPlayer); }
          const m0 = low.get(g), m = m0 ?? g.dmgMult ?? 1;
          g.dmgMultPlayer = m > cap ? cap : m0;
        }
      } else if (low.size) { for (const [g, m] of low) g.dmgMultPlayer = m; low.clear(); }
    }
    // 12/19 15:45 UTC クラウド 八王子の持ち主（act bot --mobile 1536 の二本とも倒れ：420秒 中山の段で中山と侍四〜五人に囲まれ〔崩囲〕命85→27 を五秒／
    //   399秒 金子丸で金子家重の組と奥の槍の足軽に囲まれ命70→31 を五秒。半分の手当ての後も一度に四〜五人が斬った）：
    //   御主殿より後で命が四割五分を切ったら、本人を狙う名の無い城方の兵は近い一人を残し、ほかは近い味方と組ませる（近くに味方がいなければ四m 下がって構え直す）。
    //   名のある将（中山・金子）は外さない。敵の数・強さ・組どうしの斬り合いはそのまま（木津川口 ?k1212kzm と同じ手）。?k1219t11q=0 で前
    // 12/20 01:05 UTC クラウド 八王子の持ち主（act bot --mobile 0058 の一本 185秒 倒れ：曳橋〜冠木門で打って出た北条勢・退き口の殿・冠木門の内の衆に囲まれ命62→25→18 を八秒）：
    //   囲みをほどく手を御主殿より前の曳橋の段から効かせる。?k1220t11c=0 で前（御主殿から）
    if (D && D.on && D.i >= (/[?&]k1220t11c=0/.test(typeof location !== 'undefined' ? location.search : '') ? IX.goshu : IX.bridge) && !(typeof location !== 'undefined' && /[?&]k1219t11q=0/.test(location.search)) && !(F._t11MobT > rt.t)) {
      F._t11MobT = rt.t + 0.5;
      const me = rt.player.u;
      if (me?.alive && me.hp < me.maxHp * 0.45) {
        const on = [];
        for (const o of rt.army.units) {
          // 15:55 同（直した後の 1544 の二本目 421秒：金子丸で名乗った金子家重の一太刀二十八を三秒おきに重ね命57→10）：
          //   命が四割五分を切ったら、名のある将も一太刀ごとに五秒の間合いを取って構え直す（振りの強さはそのまま・数を減らすだけ）
          if (o.alive && o.name && o.team !== me.team && o.target === me && !o.isStruct && o.atk && o.atk !== o._t11AtkOk &&
              Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) < 4) {
            if (o._t11BreathT > rt.t) { o.atk = null; o.aiT = Math.max(o.aiT || 0, 0.6); }   // 間合いの内の次の振りは止める
            else { o._t11AtkOk = o.atk; o._t11BreathT = rt.t + 5; }                         // この一振りは通し、次の五秒は構え直す
          }
          if (!o.alive || o.team === me.team || o.target !== me || o.name || o.isStruct || o.fleeing || o.woundOut) continue;
          const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
          if (d < 7) on.push([d, o]);
        }
        if (on.length > 1) {
          on.sort((a, b) => a[0] - b[0]);
          for (let i = 1; i < on.length; i++) {
            const o = on[i][1];
            let mate = null, md = 8;
            for (const a of rt.army.units) {
              if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
              const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
              if (d < md) { md = d; mate = a; }
            }
            if (!mate) {
              o.target = null; o.atk = null; o.aiT = Math.max(o.aiT || 0, 1.2);
              const dx = o.pos.x - me.pos.x, dz = o.pos.z - me.pos.z, dl = Math.hypot(dx, dz) || 1;
              o.moveTo = { x: me.pos.x + dx / dl * 4.2, z: me.pos.z + dz / dl * 4.2 };
              continue;
            }
            o.target = mate; o.atk = null; o.aiT = Math.min(o.aiT || 0, 0.3);
            if (!(mate.atk && mate.target?.alive)) { mate.target = o; mate.aiT = Math.min(mate.aiT || 0, 0.3); }
          }
        }
      }
    }
    // 11/18 19時 クラウド持ち主（act bot 4回に2回「名のある将 本人0・他1＝近藤出羽守が本人の四〜六m で段の打ち切りの討死」）：
    //   味方の刃で三割五分に落ちた近藤は下がったまま本人と斬り合わなかった。曲輪の三十m 内に本人が来て十二秒、組が六人以下なら近藤の組は本人へ斬りかかる
    if (D && D.on && D.i === IX.ote) {
      const P = rt.player.u, k = F._t11Kondo || (F._t11Kondo = rt.army.units.find((u) => u.name === '近藤出羽守'));
      if (k && k.alive && k.group && P?.alive && Math.hypot(k.pos.x - P.pos.x, k.pos.z - P.pos.z) < 30) {
        if (F._t11KondoT == null) F._t11KondoT = rt.t;
        if (rt.t - F._t11KondoT > 12 && live(k.group) <= 6 && k.group.focus !== P) { k.group.focus = P; k.poiseVsP = true; k.officerBackUntil = 0; k.target = P; k.aiT = 0; }
      }
    }
    // 11/19 1時半 クラウド持ち主（act bot 538秒の回で金子丸の段五十秒・本人の討ち取り0＝先に着いた味方が守りを崩し、本人は柵の外を登るだけ）：
    //   本人が金子丸の三十m 内に来て六秒、命が四割以上なら奥の槍の控えは本人へ打ってかかる（一度だけ・命が落ちれば外す）
    if (D && D.on && D.i === IX.kaneko && D.cur?.groups?.length) {
      const PU = rt.player.u, C1 = D.cur, g = C1._t11Oku || (C1._t11Oku = C1.groups.find(isOku));   // 見つけたら段の中で覚える（毎コマの探しと関数作りを無くす）
      if (g && g.count && !g.routed && PU?.alive) {
        const near = Math.hypot(PU.pos.x - KANEKO.x, PU.pos.z - KANEKO.z) < 30 && PU.hp >= PU.maxHp * 0.4;
        if (near) { if (F._t11KaneNearT == null) F._t11KaneNearT = rt.t; }
        if (near && rt.t - F._t11KaneNearT > 6 && g.focus !== PU) { g.focus = PU; g.order = 'attack'; g.seekRange = 34; }
        else if (!near && g.focus === PU) { g.focus = null; for (const u of g.units) if (u.target === PU) { u.target = null; u.aiT = 0; } }
      }
    }
    // 11/19 2時半 クラウド持ち主（act bot「受けた傷 武将0・もっと強い奴と斬り合いたい」・金子丸の本人の討ち取り 0〜4 と揺れる）：
    //   将は共通の officerThink で組の七m 後ろへ下がり本人と斬り合わなかった。金子家重は本人が十八m 内に来れば共通の一騎打ち（army_duel.js）で名乗って向き合う（一度だけ）
    if (D && D.on && D.i === IX.kaneko && !F._t11KaneDuel) {
      const PU = rt.player.u, ka = F._t11Kane || (F._t11Kane = rt.army.units.find((u) => u.name === '金子家重'));
      if (ka && ka.alive && ka.group && !ka.group.routed && !ka.fleeing && PU?.alive && PU.hp >= PU.maxHp * 0.4 &&
          Math.hypot(ka.pos.x - PU.pos.x, ka.pos.z - PU.pos.z) < 12 && Math.abs(ka.pos.y - PU.pos.y) < 1.5 && !rt.army.duel) {   // 3時50分：十八m・高さ3m では坂の上下で始まり六十秒打ち込めなかった→十二m・一・五m
        F._t11KaneDuel = rt.t; F._t11KaneNoRout = !!ka.group.noRout;
        ka.duelOpponent = true; ka.poiseVsP = true; ka.officerBackUntil = 0;
        // 3時半：act bot の受けた傷が武将0 のまま。名乗った将の太刀は重く（志賀・賤ヶ岳と同じ一・五倍・印を解いたら戻す）
        F._t11KaneDmg = ka.dmg; ka.dmg *= 1.5;
        ka.group.noRout = true; ka.group.focus = PU;
        rt.say('金子家重', '金子三郎左衛門家重なり！　前田の者、参れ！', 3);
      }
    }
    // 11/19 3時 クラウド持ち主（act bot 金子丸の段 358→1325秒・討0）：一騎打ちの印を解かずにいると、本人が離れても
    //   army_duel の見届けの輪（そばの二十人）が狙われも斬りもしないまま残り、組も崩れずに段が千秒止まった。
    //   六十秒か、本人が二十四m 離れるか、本人の命が三割を切ったら印を解く（志賀・道明寺と同じ形）
    // 12/12 18:20 UTC クラウド 八王子の持ち主（act bot --mobile 1811 の一本 401秒 倒れ＝本人の命が三割三分〜三割八分のまま一騎打ちの印が解けず、金子の一・五倍の太刀28を四度と組の足軽20）：
    //   印を解く命の線を三割→四割へ（組が本人へ寄る線＝四割と揃える）。?k1212kd=0 で前
    if (F._t11KaneDuel && !F._t11KaneDrop) {
      const PU = rt.player.u, ka = F._t11Kane;
      if (!ka || !ka.alive || !PU?.alive || PU.hp <= 0 || rt.t - F._t11KaneDuel > 60 || PU.hp < PU.maxHp * (/[?&]k1212kd=0/.test(typeof location !== 'undefined' ? location.search : '') ? 0.3 : 0.4) || D?.i !== IX.kaneko ||
          Math.hypot(ka.pos.x - PU.pos.x, ka.pos.z - PU.pos.z) > 24) {
        F._t11KaneDrop = true;
        if (ka) { ka.duelOpponent = false; if ((!PU?.alive || PU.hp <= 0) && ka.target === PU) { ka.target = null; ka.aiT = 0; } if (F._t11KaneDmg != null) ka.dmg = F._t11KaneDmg; if (ka.group) { if (ka.group.focus === PU) ka.group.focus = null; ka.group.noRout = F._t11KaneNoRout; } }
      }
    }
    // 11/19 クラウド持ち主（act bot 296秒 ★「自分のすぐそばの敵が6秒以上なにもしない」＝坂の段で駆け下りる新手の足軽が号令 attack のまま狙い無しで本人の横に立つ）：
    //   本人の三m 内（同じ床・壁越しでない）で狙いも振りも無いまま三秒立つ攻めの城兵は、本人を相手にする（本能寺と同じ形・半秒ごと）
    if (D?.on && !(F._t11IdleT > rt.t) && rt.player.u?.alive && !rt.player.u.invuln) {
      F._t11IdleT = rt.t + 0.5;
      const PU = rt.player.u, p = PU.pos;
      for (const u of rt.army.units) {
        // 11/19 4時 クラウド持ち主（act bot 87秒 山下曲輪で近藤の組の弓が本人の三m で六秒待つ＝共通の脇差は二歩半の内だけ・持ち場の組は号令 hold）：
        //   射手（脇差を抜いていない弓・鉄砲）は号令を問わず、三m 内で三秒なにもしなければ脇差を抜いて本人に掛かる
        const shooter = !u.sidearm && !u.mounted && (u.type === 'gun' || u.type === 'bow');
        if (!u.alive || u.team === PU.team || u.fleeing || u.downed || u.woundOut || u.isStruct || u.noTarget || u.group?.routed || (!shooter && u.group?.order !== 'attack') ||
            Math.abs(u.pos.x - p.x) > 3 || Math.abs(u.pos.z - p.z) > 3) { if (u._t11Idle) u._t11Idle = 0; continue; }
        // 遠くや壁の向こうの古い狙いが残ると、目の前の本人に気付かず立ち尽くす。
        const target = u.target;
        const engaged = target?.alive && !target.gone && Math.hypot(target.pos.x - u.pos.x, target.pos.z - u.pos.z) < 4 && Math.abs(target.pos.y - u.pos.y) < 1.5 && !rt.army.wallBetween(u.pos, -1, target.pos);
        if (engaged || u.atk || u.swing || Math.abs(u.pos.y - p.y) >= 1.5 || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 3) { u._t11Idle = 0; continue; }
        if ((u._t11Idle = (u._t11Idle || 0) + 0.5) >= 3 && !rt.army.wallBetween(u.pos, -1, p)) { if (shooter) { try { rt.army.drawSidearm(u); } catch (e) { continue; } } u.target = PU; u.watch = null; u.aiT = 0; u._t11Idle = 0; }
      }
    }
    // 遅れた兵を持ち場へ瞬間移動させず、道案内を付け直して徒歩で合流させる。
    if (D?.on && !(F.unstuckT > rt.t)) {
      F.unstuckT = rt.t + 2;
      // 11/18 クラウドツ四（act bot 421・683秒「前田の二の手・旗本が一点に重なって止まる」）：道の縦列のまま十四秒も進めない組は、道を諦めてその場で槍の横列に開き、寄せ手として敵へ当たる
      for (const g of [F.saki, F.mine, F.ni, F.naga]) if (g?.count && !g.routed && g.order === 'path') {
        const c = g.center(), w = g._t11Jam || (g._t11Jam = { x: c.x, z: c.z, t: rt.t });
        // 11/17 クラウドツ四（act bot 366秒「前田の二の手 12人が行き先3mで重なって止まる」）：道の終点まで 5m を切った縦列は、終点に全員が詰めずに、その場で槍の横列に開く
        const lp = g.path && g.path[g.path.length - 1];
        if (lp && g.onArrive && Math.hypot(c.x - lp[0], c.z - lp[1]) < 5) { g.onArrive(g); g.followColumnRoad = false; continue; }
        // 11/19 クラウド持ち主（act bot 226〜421秒：利長の旗本が谷 (97,44)・虎口 (66,4) で号令 path のまま二十秒）：縦列の中心が揺れて一m 半動くたびに数え直し、止まりと見なせていなかった。
        //   旗本だけは中心の動きでなく道の終点へ近づいたかで数え、進めなければその場で控える（先手・二の手まで同じにすると、小宮曲輪の口で槍の横列が道を塞ぎ時切れ）
        if (g === F.naga) {
          const dEnd = lp ? Math.hypot(c.x - lp[0], c.z - lp[1]) : 0;
          if (w.d == null || w.p !== g.path || w.d - dEnd > 1.5) { w.x = c.x; w.z = c.z; w.d = dEnd; w.p = g.path; w.t = rt.t; continue; }
          if (rt.t - w.t < 14) continue;
          w.d = null; g.order = 'hold'; g.path = null; g.roadColumn = false; g.followColumnRoad = false; g.formation = 'yari'; g.anchor = { x: c.x, z: c.z };
          continue;
        }
        if (Math.hypot(c.x - w.x, c.z - w.z) > 1.5) { w.x = c.x; w.z = c.z; w.t = rt.t; continue; }
        // 11/28 19:25 UTC クラウド 八王子の持ち主（K582 携帯 歴史好き bot ★★ 210秒 曳橋の段「前田の先手[path]9 が止まったまま」）：十四秒を待つ間に、打って出た城兵が三十m 内へ来ても縦列で立っていた
        //   →六秒進めず三十m 内に敵がいれば、すぐ列を解いて槍の横列で当たる（谷の伏兵・本丸と同じ手・数・強さは同じ）
        // 11/28 21:10 UTC クラウド 八王子の持ち主（K582 携帯 歴史好き bot ★★ 135秒 曳橋の段「手勢[path]7・前田の先手[path]7・二の手[path]7 が止まったまま」）：六秒を待つ間に三組とも縦列で立っていた
        //   →三十m 内に敵がいる時は、二秒の見回り一つ分（一m 半も進めない）で列を解く（数・強さは同じ）
        if (rt.t - w.t < 14 && !(rt.t - w.t >= 2 && g.units.some((u) => u.alive && rt.army.nearestEnemy(u, 30)))) continue;
        w.t = rt.t; g.order = 'attack'; g.path = null; g.roadColumn = false; g.followColumnRoad = false; g.formation = 'yari'; g.anchor = { x: c.x, z: c.z }; g.seekRange = 30;
      }
      for (const g of [F.saki, F.mine, F.ni, F.naga, F.uesugi, F.sanada]) if (g?.count && !g.routed) for (const u of g.units) {
        if (!canRejoin(u)) continue;
        // 22:35 UTC：搦手の上杉・真田も同じ（携帯 歴史好き bot ★★ 625秒「真田昌幸の手[path]6 が止まったまま」・4回）
        const k = u._t11Stay || (u._t11Stay = { x: u.pos.x, z: u.pos.z, t: rt.t });
        if (Math.hypot(u.pos.x - k.x, u.pos.z - k.z) > 1.5) { k.x = u.pos.x; k.z = u.pos.z; k.t = rt.t; continue; }
        // 11/28 22:20 UTC クラウド 八王子の持ち主（K582 携帯 歴史好き bot ★★ 605秒「前田の二の手[path]6・手勢[path]4・先手[path]4 が止まったまま」）：
        //   組の中心は動いても、柵際に残った一人一人が三十m 内の敵を前に十二秒の見回りまで立っていた→六秒動けず、塀越しでない三十m 内に敵がいれば、その敵に掛かる（数・強さは同じ）
        if (!u.target && rt.t - k.t >= 6 && (g.order === 'path' || g.order === 'attack')) {
          const e = rt.army.nearestEnemy(u, 30, (o) => !o.noTarget && !o.fleeing && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 3);
          if (e && !rt.army.wallBetween(u.pos, -1, e.pos)) { u.target = e; u.watch = null; u.aiT = 0; k.t = rt.t; continue; }
        }
        if (rt.t - k.t < 12 || u.target) continue;
        u.aiT = 0; u.jamT = 0; u.jammed = false;
        if (u._t11Way) u._t11Way.t = 0;
        k.t = rt.t;
      }
    }
    // 12/12 20:30 UTC クラウド 八王子の持ち主（描かずの探り _t11_s3probe：山下曲輪を取った後の谷の道と曳橋の段 180〜280秒、
    //   共通の K826『塀の裏の城方の鉄砲衆』（wall_volley.js）が落ちた山下曲輪の塀から本人の三〜二十m に付いて回り、bot の本人が袂 (82,36) へ行かず
    //   山下曲輪の外 (125〜131,52〜64) で七十秒余り立ち、斬り合い0）：谷の道と曳橋の段は塀の撃ち手を据えず、据えた組は城へ退かせる（木津川口の手）。?k1212wg=0 で前
    if (D && D.on && !/[?&]k1212wg=0(&|$)/.test(globalThis.location?.search || '')) {
      const off = D.i === IX.bridge || D.i === IX.sally;
      rt.def.noAutoWallGuns = off;
      if (off && !F._t11WgOff) {
        F._t11WgOff = true;
        if (rt._p7Until) for (let i = rt._p7Until.length - 1; i >= 0; i--) if (rt._p7Until[i].g.k826) rt._p7Until.splice(i, 1);
        //   20:40 同（探り 220〜320秒：城へ退く向き（詰の城）は本人の行く道と同じで、崩れた撃ち手が本人の五〜二十m に百秒立ち止まった）→本人から遠ざかる向きへ散らす
        const PP = rt.player.u.pos;
        for (const g of rt.army.groups) if (g.k826 && !g.routed && g.count) { const c = g.center(), dx = c.x - PP.x, dz = c.z - PP.z, l = Math.hypot(dx, dz) || 1; g.noRout = false; g.morale = 0; g.order = 'retreat'; g.focus = null; g.path = null; g.onArrive = null; g.fleeDir = { x: dx / l, z: dz / l }; g.fleeSet = true; for (const u of g.units) if (u.alive) u.target = null; }
      } else if (!off && F._t11WgOff) { F._t11WgOff = false; if (rt._k826) rt._k826.made = 0; }
    }
    // 段が変わったら、前田の組を道どおりに段の場所へ（曳橋の段は sallyStep が送る）
    if (D && D.on && D.i !== F.marchI) {
      F.marchI = D.i;
      const to = D.i !== IX.sally && D.i !== IX.sanroku && D.i !== IX.sakamichi && D.cur && (D.cur.goal || D.cur.at);   // 段のファイルの段は自分で組を送る
      if (to) [F.saki, F.mine, F.ni].forEach((g, k) => marchTo(rt, g, to, k));
      // 12/05 17:20 UTC クラウド 八王子の持ち主（描かずの止まりの探り：段1〜3 に利長の旗本が利家の陣幕の東の幕 (201,55) に押し付けられ十五秒余り止まる）：
      //   段の場が寄せ口の近くだと一つ手前の角が ROUTE[0]（寄せ口の後ろ (230,56)）になり、旗本が陣幕を東へ突き抜けようとして幕に掛かり、そこを持ち場にしていた→寄せ口（ROUTE[1]）より後ろへは戻さない
      if (to && F.naga?.count) { routeAt(to.x, to.z, RG); const b = ROUTE[Math.max(1, Math.floor(RG.s) - 1)]; marchTo(rt, F.naga, { x: b[0], z: b[1] }, 0); F.naga.onArrive = (q) => { q.order = 'hold'; q.path = null; q.formation = 'yari'; q.anchor = { x: b[0], z: b[1] }; }; }
      // 本丸の段：搦手の上杉勢・真田の手も、小宮曲輪から本丸へ攻め上る
      //   搦手の勢は専用の道から進み、柵を横切らず既存の口を通る
      // 11/28 23:35 UTC クラウド 八王子の持ち主（携帯 歴史好き bot ★★ 540秒 続きの段「詰の城」で上杉勢[path]14・真田昌幸の手[path]11 が立つ）：続きの段は段の鎖が替わり、
      //   番号が本丸の段と同じになると落城の後の搦手の勢を本丸への縦隊へ戻していた→落城を一度見たら送らない（持ち場で構えたまま・数・強さは同じ）
      if (D.i === IX.hon && !F._t11Fell) [F.uesugi, F.sanada].forEach((g) => { if (g && g.count) { g.order = 'path'; g.path = KARAMETE_HON_PATH; g.pathIdx = 0; g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true; g.onArrive = (q) => { q.order = 'hold'; q.path = null; q.roadColumn = false; q.formation = 'yari'; q.seekRange = 30; q.stay = true; }; } });   // 18:40 歴史好き bot 590秒「上杉勢[attack]9」：着いた後に共通の頭で寄せに戻り柵に掛かって立った→stay（三十m 内の敵とは斬り合う）   // 11/28 17:45 クラウド 八王子の持ち主（歴史好き bot ★★ 565・695秒「上杉勢[attack]11〜12・真田昌幸の手[attack]4〜11 が止まったまま」＝本丸で柵の内の城兵へ届かず棒立ち）：着いたら構えて待ち（hold）、十五m 内へ来た敵と斬り合う
    }
    // 11/18 クラウド持ち主：act bot 1441秒の時切れ＝本丸の段で搦手の上杉勢・真田の手の縦隊（order path）が小宮曲輪の西の口の外 (-42,-114) で千秒止まり、
    //   口を出ようとする本人もそこで詰まった。縦隊が十五秒で一m も進まなければ、道を解いて本丸へ斬りかかる組に替える（口を塞がない）
    if (D && D.i === IX.hon && !F._t11Fell) for (let k = 0; k < 2; k++) { const g = k ? F.sanada : F.uesugi;   // 12/12 毎コマの並べの作り直しを無くす
      if (!g || !g.count || g.order !== 'path') continue;
      const c = g.center(), w = g._t11Stuck ||= { x: c.x, z: c.z, t: rt.t };
      if (Math.hypot(c.x - w.x, c.z - w.z) > 1) { w.x = c.x; w.z = c.z; w.t = rt.t; continue; }
      // 11/28 18:30 UTC クラウド 八王子の持ち主（歴史好き bot ★★ 615秒「上杉勢[path]13・真田昌幸の手[path]12 が敵の三十五m 内で止まったまま」）：
      //   縦隊が六秒一m も進めず三十m 内に敵がいれば、その場で列を解いて槍を揃えて構え、近くの敵と斬り合う（谷の伏兵の段と同じ手・数・強さは同じ）
      const lead = rt.t - w.t >= 6 && rt.t - w.t < 15 && g.units.find((u) => u.alive);
      const jam = lead && rt.army.nearestEnemy?.(lead, 30);
      if (rt.t - w.t < 15 && !jam) continue;
      g.order = 'hold'; g.path = null; g.roadColumn = false; g.followColumnRoad = false; g.formation = 'yari'; g.seekRange = jam ? 14 : 30;
      g.anchor = jam ? { x: c.x, z: c.z } : { x: HON.x + 6, z: HON.z + 10 }; g.onArrive = null; g._t11Stuck = null;
      // 12/25 23時 UTC クラウド 八王子の持ち主（act bot --mobile 描かず 2310「持ち場で待つ:真田昌幸の手@-64,-135」＝本丸の口 (-66,-134) の二m で槍を揃えて構えた。
      //   2203 の〔失〕で本人が口の北十一m の柵の外 (-62,-123) に止まり、印の三十二m で矢を受け続けたのも同じ口の塞ぎ）：止まった所が本丸の口の十m 内なら、
      //   構える所を口の内（搦手の道の終い (-76,-140)）へ移し、口を空ける（数・強さ・斬り合う間合いは同じ）。?k1225t11gt=0 で前
      if (jam && !K1225T11GT_OFF && Math.hypot(c.x + 66, c.z + 134) < 10) { const e = KARAMETE_HON_PATH[KARAMETE_HON_PATH.length - 1]; g.anchor = { x: e[0], z: e[1] }; }
    }
    if (F.rocks) F.rocks.tick(dt);
    // 城攻めの矢玉（登る間ずっと何も降って来なかった。11/8 critic60）：曲輪の弓は五〜八秒ごとに、寄せ手の固まり（本人の周り）へ射上げる。
    //   当たりは共通の矢の雨のまま（一人一本・盾と甲冑で防ぐ）
    if (D && D.on && D.cur?.groups && (F._volT = (F._volT ?? 6) - dt) <= 0) {
      F._volT = 5 + Math.random() * 3;
      const P = rt.player.u;
      // 本人の傷で城方の射撃まで止めない。近くの寄せ手も同じ矢にさらされる。
      if (P.alive) for (const g of D.cur.groups) {
        // 退く下知を受けた組と、重傷で戦列を離れた射手には射させない。
        const bow = live(g) > 0 && g.units.find((u) => u.alive && !u.gone && !u.dying && !u.fleeing && !u.evacuatedWound && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget && u.type === 'bow' && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 55);
        if (!bow) continue;
        const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 5, x = P.pos.x + Math.cos(a) * r, z = P.pos.z + Math.sin(a) * r;
        rainVolley(rt.army, g, bow, { x, y: rt.world.heightAt(x, z), z }, Math.hypot(x - bow.pos.x, z - bow.pos.z));
        break;
      }
    }
    tickTabas(rt, dt);
    // 山下曲輪が落ちる頃に夜が白む（二十秒余りかけて移ろう）。霧は登るほど薄れ、本丸の段で朝日が差す
    //   夜明けは二分半かけて少しずつ白む（四十五秒で昼の霧へ急に替わった。11/8 critic60）。本丸の段は昼にせず、低い朝日のまま
    // 11/19 クラウド持ち主：落ちた曲輪に前田の幟（山下曲輪→曳橋へ移る時・御主殿→坂の時・金子丸→高丸の時・本丸→落城の時）
    if (D && D.on && (F._t11Plant ?? -1) < D.i) {
      F._t11Plant = D.i;
      if (D.i >= IX.bridge) plantMaeda(rt, OTE);
      if (D.i >= IX.sakamichi) plantMaeda(rt, GOSHU, 34);
      if (D.i >= IX.taka) plantMaeda(rt, KANEKO, 14);
      if (D.i >= IX.matsuki) { plantMaeda(rt, TAKA, 14); plantMaeda(rt, MATSUKI, 14); }
      if (D.i >= IX.rakujo) plantMaeda(rt, HON, 16);
    }
    // 11/21 cloud-21（司令塔：天王寺と並べた120秒で曳橋の谷が空の野。幟だけでは薄い）：曳橋の段に入った時、本人から百二十m より遠くで
    //   持ち場に立つだけの味方の組を三つまで、橋の南の袂から寄せ口への谷の両の縁へ立て直す（総数は増やさない・K285 の内）
    if (D && D.on && D.i === IX.bridge && !F.k21Mid && !(typeof location !== 'undefined' && /k21off=1/.test(location.search))) {   // k21off=1：前後の比べの時だけ（直す前の形）
      F.k21Mid = true;
      const P = rt.player.u.pos;
      const far = rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && !g.routed && g.count >= 6 && (g.order === 'hold' || g.stay) && !g.fixed && !g.noAI
        && Math.hypot(g.center().x - P.x, g.center().z - P.z) > 120).slice(0, 3);
      far.forEach((g, i) => {
        const t = (i + 1) / 4, x = BRIDGE_S.x + (START.x - BRIDGE_S.x) * t, z = BRIDGE_S.z + (START.z - BRIDGE_S.z) * t + (i % 2 ? 10 : -10);
        g.anchor = { x, z }; g.order = 'move'; g.dest = { x, z }; g.path = null; g.focus = null; g.stay = true;
        g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; q.anchor = { x, z }; };
      });
    }
    if (D && D.on && D.i >= IX.bridge && !F.dawn) { F.dawn = true; rt.world.setTime('morning'); if (rt.world.fade) rt.world.fade.dur = 150; rt.after(2, () => rt.say('前田の侍', '夜が白んできた。霧の上に、山の上の曲輪が見えるぞ', 3.4)); }
    // 本丸へ早く着いても夜明けの途中を飛ばさず、二分半の移ろいを待って朝日を知らせる。
    if (D && D.on && D.i >= IX.hon && !F.sun && (!rt.world.fade || rt.world.fade.t >= rt.world.fade.dur * 0.8)) { F.sun = true; rt.say('前田の侍', '朝日じゃ！　霧が切れて、本丸が見えるぞ', 3); }
    // 小宮曲輪の段：櫓を除いた土の曲輪でも、内応の火を実在する南の柵に沿わせる。
    if (D && D.on && D.i === IX.matsuki && !F.yaguraFire) {
      F.yaguraFire = true;
      rt.world.addFire(MATSUKI.x - 4, PLAN.kuruwa.find((k) => k.id === 'matsuki').poly[0][1], { size: 2.4, h: 0.3, smoke: true, blackSmoke: false });   // 11/19 クラウド持ち主：h 3.2 で柵の上の宙に浮いた。柵の根元から燃え上がる   // 黒い雲を切り抜いたような平たい塊に見えた（11/8 critic60）。灰の柔らかい煙に
    }
    // 11/18 クラウド持ち主（act bot 443秒：本丸の段で本人の組9人のうち7人が士気0で逃げ、突撃が効かない）：本丸の段では、本人の二十m 内にいる組は崩れる手前で踏み止まる
    // 11/18 15時 クラウド持ち主（act bot 551秒：組の15人が本人の六十三m 後ろで士気0で崩れ、突撃が効かない）：尾根の段（坂より上）では二十m・本丸では八十m 内で踏み止まる
    // 11/18 16時 クラウド持ち主（act bot 203秒：冠木門の段で組7人のうち6人が士気0で逃げ、突撃が効かない）：打って出る段から同じにする
    if (D && D.on && D.i >= IX.sally && rt.player.u?.alive) {
      const pp = rt.player.u.pos;
      for (const g of rt.squadGroups || []) if (g.count && !g.routed && (g.noRout = true) && (g.morale || 0) < 30) {   // 士気の床だけでは同じコマの打撃で崩れた（act bot 371秒・十四m）。尾根では組は崩れない
        const c = g.center(SQ_C);
        if (Math.hypot(c.x - pp.x, c.z - pp.z) < (D.i >= IX.hon ? 80 : 20)) g.morale = 30;
      }
    }
    // 11/18 15時 クラウド持ち主（act bot 384秒「すぐそばの敵が6秒以上なにもしない」・金子丸の柵越しの6秒待ち）：曲輪の守り（持ち場を保つ組）でも、
    //   本人が三歩半の内へ踏み込んだら、その一人は本人へ打ちかかる。柵を挟んでも槍の足軽・侍は柵越しに突く（持ち場・数は変えない。射手と名のある将は除く）
    if (D && D.on && rt.t >= (F.guardWakeAt || 0) && rt.player.u?.alive) {
      F.guardWakeAt = rt.t + 0.5;
      const P = rt.player.u;
      for (const g of rt.army.groups) {
        if (g.team === P.team || !(g.t11Kuruwa || g === F.nakaG || D.cur?.groups?.includes(g)) || g.routed || !g.count || g.order === 'retreat' || g.order === 'flee') continue;
        // 中山が助命を断る返答の間（七秒）は、供も持ち場で控える（act bot 394秒・411秒「中山勘解由の侍が6秒なにもしない」＝号令 attack のまま立っていた）
        if (g === F.nakaG && !D.cur?.lastWords) { g.order = 'hold'; continue; }
        if (g === F.nakaG && g.order === 'hold' && !g._t11Spoke) { g._t11Spoke = true; g.order = 'attack'; }
        // 11/28 19:45 UTC クラウド 八王子の持ち主（K582 携帯 歴史好き bot ★★ 315秒「金子家重の組[attack]13 が止まったまま」）：曲輪に留める守りへ後から寄せの号令が掛かり、
        //   本人が柵の外にいる間は届かず柵際で立っていた→本人との間に塀がある間は構えて待つ（hold・近くへ来た敵とは斬り合う。数・強さは同じ）
        // 12/12 クラウド 八王子の持ち主：御主殿の囲いの内で本人へ打ってかかる組（pressP の focus）は、館の壁を挟んでも構えに戻さない（戻すと庭の奥で棒立ち）
        if (g.t11Kuruwa && g !== F.nakaG && g.order === 'attack' && !(g.focus === P && D.cur?.entered) && rt.army.wallBetween(g.center(), -1, P.pos)) g.order = 'hold';
        for (const u of g.units) {
          if (!u.alive || u.gone || u.dying || u.fleeing || u.noTarget || u.target || u.name || (u.type !== 'ashigaru' && u.type !== 'samurai')) continue;
          if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 3.6 && Math.abs(u.pos.y - P.pos.y) < 3) { u.target = P; u.aiT = 0; }
        }
      }
    }
    // 本丸の段：城代の横地監物は供の侍と西の詰の城の方へ落ちる（大石信濃守が城から出した）。討てない・追わない
    if (D && D.on && D.i === IX.hon && !F.yokochi) {
      F.yokochi = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '横地監物の供', anchor: { x: HON.x - 6, z: HON.z - 8 }, facing: -Math.PI * 0.7, width: 3, aggro: 0, morale: 100, noRout: true,
        order: 'path', path: YOKOCHI_PATH, pathIdx: 0, speed: 3.2 },
      dress([{ type: 'busho', n: 1, o: { name: '横地監物', hat: 'kabuto_m', invuln: true, horse: false } }, { type: 'samurai', n: 3, o: { invuln: true } }], HOJO));
      F.yokochi.t11Escape = true;
      // 11/18 クラウド持ち主（act bot 582秒で倒れた：討てない横地と供の太刀が本人へ288）：落ちる供は振り払うだけ。自分からは斬り掛からず、本人への太刀は二割
      F.yokochi.peaceful = true; F.yokochi.dmgMultPlayer = 0.2;
      F.yokochi.onArrive = (q) => {
        q.order = 'hold'; q.path = null; F.yokochiArrived = true;
      };
    }
    // 11/18 20時 クラウド持ち主（act bot 548秒「すぐそばの敵が6秒以上なにもしない＝横地監物の供・号令 attack」）：
    //   落ちる供の号令が共通の手で attack に替わり、逃げ道を外れて本人のそばに立ち尽くした。討てない・追わない組なので狙いの外に置き、逃げ道へ戻す
    if (F.yokochi?.count && !F.yokochiArrived) {
      for (const u of F.yokochi.units) if (u.alive) u.noTarget = true;
      if (F.yokochi.order !== 'path') {
        const c = F.yokochi.center();
        let bi = 0, bd = Infinity;
        YOKOCHI_PATH.forEach(([x, z], i) => { const d = Math.hypot(x - c.x, z - c.z); if (d < bd) { bd = d; bi = i; } });
        F.yokochi.order = 'path'; F.yokochi.path = YOKOCHI_PATH; F.yokochi.pathIdx = Math.min(bi + 1, YOKOCHI_PATH.length - 1);
      }
      // 11/28 18:30 UTC クラウド 八王子の持ち主（歴史好き bot ★★ 555秒「横地監物の供[path]9 が止まったまま」）：落ち道の曲がり角で供が詰まり、
      //   角の二m 内へ入れず立っていた→八秒一m も進まなければ次の角へ送る（最後の角なら着いた事にして、画面の外へ出てから共通の退場へ）
      const c = F.yokochi.center(), w = F._t11YoJam ||= { x: c.x, z: c.z, t: rt.t };
      if (Math.hypot(c.x - w.x, c.z - w.z) > 1) { w.x = c.x; w.z = c.z; w.t = rt.t; }
      else if (rt.t - w.t >= 8) {
        w.t = rt.t;
        if ((F.yokochi.pathIdx || 0) >= YOKOCHI_PATH.length - 1) F.yokochi.onArrive?.(F.yokochi);
        else F.yokochi.pathIdx = (F.yokochi.pathIdx || 0) + 1;
      }
    }
    // 逃げ道の終わりを見ていても目の前で消さない。姿が画面外に出てから共通の退場処理へ渡す。
    if (F.yokochiArrived) for (const u of F.yokochi.units) {
      if (u.alive && !u.gone && unseenRejoin(rt, u.pos.x, u.pos.z)) rt.army.despawn(u);
    }
    // 夜明けは光と台詞で伝える。待機や斬り合いの長さだけで任務を失敗にしない。
  },

  onKill(rt, v) {
    const F = rt.flags;
    if (v.team === 1) F.ek++; else F.ak++;
    if (v.name === '中山勘解由') rt.award((t) => { t.special = { label: '中山勘解由を討ち取った', pts: 30 }; }, '中山勘解由を討ち取った');
  },
  onRout(rt, g) {
    if (g.team === 1 && g.name && g !== rt.flags.yokochi) rt.say('足軽', `${g.name}が崩れた！`, 2.5);
  },
};

// 布陣図の各備の合計（三万三千五百）を人数の棒にも使い、別の説の人数と混ぜない。
const ATTACKERS = t11_hachioji.depth.A.sonae.reduce((n, g) => n + g.men, 0);
const t11Ochita = (F) => rakujo.OWARI && (F.ending || (!!F._t11Fell && !(F.dp?.on && F.dp.i >= IX.rakujo)));   // 本丸の最後の城兵の段が済んだか（続きの段は番が 0 から数え直す）
// 城方の数：討った一人を八人と見る。本丸の段を過ぎたら三十秒で 0 へ下げる（一度に跳ばさない）
const t11Shiro = (rt) => { const F = rt.flags, n = Math.max(0, 3000 - (F.ek || 0) * 8); if (!t11Ochita(F)) return n; F._t11OchT ??= rt.t; return Math.round(n * Math.max(0, 1 - (rt.t - F._t11OchT) / 30)); };
t11_hachioji.force = (rt) => ({ a: Math.max(0, Math.round(ATTACKERS - (rt.flags.ak || 0) * 20)), a0: ATTACKERS, b: t11Shiro(rt), b0: 3000 });   // 本丸の段を過ぎた後（t11Ochita）は、場に立つ城兵の数まで下がる（hud_army.js が生きた兵を下回らせず、数え下げる）。残りは落ち延びた・捕らえられた者（K1756-112 の 29）
// 城方は兵五百ほどと女・子・職人。討死は千三百余と伝わる（目の前の一人で八人ほど）
// 竹束は細竹を縄で締めた束に（丸い杭の束に見えた。11/8 critic60。高遠と同じ作り）
t11_hachioji.world.denseTabaBundles = true;
// 11/8 critic60（八1・九4・四6）：河原の岩を丸く（角ばった六角の塊だった）・斜面の亡骸を地に着ける（宙に横になっていた）・倒れ方をばらす・
//   火を丸い炎と地面に沿う焚き口に（櫓の格子の真ん中に平たい橙の板が浮いた）・近くの木を立体の枝葉に
Object.assign(t11_hachioji.world, { unitNightScale: 0, roundRocks: true, groundedSlopeRocks: true, rockLowerRimContact: true, groundedFalls: true, terrainContactFalls: true, slopeContactFalls: true, contactFalls: true, variedFalls: true, roundedFire: true, smoothGroundFire: true, thickTrees: true });
t11_hachioji.sides = { a: { name: '前田・上杉勢', mon: 'maeda' }, b: { name: '北条勢', mon: 'hojo' } };
t11_hachioji.date = (rt) => (rt.flags.sun ? '天正十八年（1590）六月二十三日　夏・朝日' : rt.flags.dawn ? '天正十八年（1590）六月二十三日　夏・夜明けの霧' : '天正十八年（1590）六月二十三日　丑の刻・霧');
// 金の▼に添える一言：今の段の場所と行い（「印へ進め」では何をするか分からない）
t11_hachioji.goalSignAction = (rt) => {
  const F = rt.flags, i = F.dp?.on ? F.dp.i : -1;
  if (F.k652m === 'on') return '';
  if (i === IX.sally) return F.sallyBack ? '冠木門へ駆け込め' : '曳橋の袂で迎え撃て';
  return { sanroku: '木戸の前へ進め', ote: '山下曲輪を破れ', bridge: '曳橋へ進め', goshu: '御主殿の敵を討て', sakamichi: '坂を登れ', kaneko: '金子丸を落とせ', taka: '高丸を落とせ', matsuki: '小宮曲輪を落とせ', hon: '本丸を落とせ', naka: '中山勘解由を討て', rakujo: '最後の城兵を討て' }[ORDER[i]] || '';
};
// 行き先の▼に必ず場所の名を添える（「40m」だけで名が無かった。11/8 critic60）
const GOAL_T = { x: 0, z: 0, label: '' };
t11_hachioji.goalSignTarget = (rt) => {
  const D = rt.flags.dp, C = D?.on && D.cur;
  // 下知の間も、最初の目標の印を切らさない。終戦後は印を残さない。
  if (!rt.flags.begun) { ({ x: GOAL_T.x, z: GOAL_T.z } = HB.fw(150, 52)); GOAL_T.label = '大手の木戸'; return GOAL_T; }
  // 続きの段は番号が最初から振り直される。元の曲輪ではなく今の敵を指す。
  if (rt.flags.k652m === 'on') {
    const p = rt.player.u?.pos;
    let best = null, near = Infinity;
    if (p) for (const group of C?.groups || []) for (const u of group.units) {
      if (!u.alive || u.gone || u.fleeing || group.routed) continue;
      const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
      if (d < near) { near = d; best = u; }
    }
    if (!best) return null;
    GOAL_T.x = best.pos.x; GOAL_T.z = best.pos.z; GOAL_T.label = C.s?.title || '';
    return GOAL_T;
  }
  // 曲輪の名を付けた印は曲輪に固定する。敵の組の中心は斬り合いで動くため使わない。
  // 付け入り・坂の途中の行き先と、中山本人を追う段だけは段が更新する場所を使う。
  const moving = D && (D.i === IX.sally || D.i === IX.sakamichi || D.i === IX.naka || D.i === IX.rakujo || (C.entryGoal && !C.entered));
  const g = C && (moving ? C.goal || C.at : C.at || C.goal);
  if (!g || !Number.isFinite(g.x)) return null;
  GOAL_T.x = g.x; GOAL_T.z = g.z;
  GOAL_T.label = { sanroku: '大手の木戸', ote: '山下曲輪', bridge: '曳橋', sally: rt.flags.sallyBack ? '冠木門' : '曳橋', goshu: '御主殿', sakamichi: '尾根の坂', kaneko: '金子丸', taka: '高丸', matsuki: '小宮曲輪', hon: '本丸', naka: '中山勘解由', rakujo: '本丸の奥' }[ORDER[D.i]] || '';
  return GOAL_T;
};
// 小さな地図は出さない（出たり消えたりして何の物か分からなかった。11/8 critic60）
t11_hachioji.noMiniMap = true;
// 12/26（tameshi_1226_l #1）：▼が柵の向こうの曳橋を指し、真っすぐ歩くと山下曲輪の西の柵で止まって戦が進まなかった。
//   ▼の先が柵・石垣の向こうの時は、木戸と尾根の道の曲がり角を一つ指す（行き先・段・着いた判定は同じ。michi_via.js・?michi2=0 で前）
const T11_VIA = routePick(T11_PATH);
t11_hachioji.goalSignVia = (rt, aim) => viaGoal(rt, aim, T11_VIA);
// 段の敵の組の赤い札は出さない（名は頭上の名札一つ。11/8 critic60）
t11_hachioji.dpNoMark = true;
t11_hachioji.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '下知まで待つ' : '');
t11_hachioji.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
t11_hachioji.history = '天正十八年（1590）の小田原攻めで、豊臣方は関東の北条の城を次々に攻めた。八王子城は北条氏照が築いた山城で、深沢山の頂の本丸から、城山川の谷の御主殿（館）まで曲輪が連なる。氏照は小田原に籠もっていたため、城は城代の横地監物や中山勘解由（家範）・狩野一庵らが守り、兵のほかに近くの村の女や子も多く籠もっていた。六月二十三日の夜明け前、前田利家・利長、上杉景勝、真田昌幸らおよそ一万五千（三万ほどとも伝わる）が、先に降った大道寺政繁らを先手にして、霧の中を大手と搦手から攻めた。搦手の上杉勢は寝返った者の案内で裏の道から山頂の曲輪を衝き、城は一日で落ちた。中山勘解由は利家の助命を断って討死し、城代の横地監物は落ちのびた。御主殿の滝では女たちが身を投げたと伝えられる。八王子城の落城は小田原に知らされ、北条の心を折る一つとなった。\n曲輪の並びと寸法は遊びのために縮めて復元したもので、谷の杉の中から襲う伏兵・御主殿から打って出る城兵と上杉勢の来る道筋は、遊びのための推定である。両軍の人数には別の伝えもある。';
t11_hachioji.bushou = [{ name: '前田利家', g: /利家/ }, { name: '中山勘解由', g: /勘解由/ }];

// 素直な遊び手：段の頭（depthBot）に任せる。段の前は寄せ口のそばで待つ
// 段の途中も専用の判断を通し、届かない残兵からの離脱と中山への打ち返しを働かせる。
t11_hachioji.botBrainDepth = true;
t11_hachioji.botBrain = (b, inp, { goTo, patientStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  if (!u.alive || F.ending) return;
  // 12/25 05時 UTC クラウド 八王子の持ち主（描かずの足跡 _t11_wave_probe.mjs 613〜643秒：終の逆寄せの新手四人が本人の四m に付いて来たのに、
  //   本人は狙いを持たず東の寄せ口 (START) へ七十m 歩き続け討0＝段の頭が尽きた後の「寄せ口へ戻る」が逆寄せの間も効いていた。act bot 0518 の二戦目も
  //   波が十五〜四十六m を行き来して討0）：逆寄せの間は、画面のピンと同じ新手（jikanPin）へ寄り、十m 内の新手を先に突く（越前と同じ・遊び手の頭だけ・戦の中身は同じ）。?k1225t11bw=0 で前
  if (t11JikanOn(b) && !(typeof location !== 'undefined' && /[?&]k1225t11bw=0\b/.test(location.search || ''))) {
    const lead = t11JikanPin(b)?.unit;
    // 12/25 08時 同：侍大将が十四m 内なら、三m 内に割り込む者の外は侍大将を先に突く（足軽を四人討つより、任務の相手へ。遊び手の頭だけ）
    const ldNear = lead && lead.alive && Math.hypot(lead.pos.x - u.pos.x, lead.pos.z - u.pos.z) < 14 && !(typeof location !== 'undefined' && /[?&]k1225t11ld=0\b/.test(location.search || ''));
    // 12/25 09時 同：侍大将が名乗って一騎打ちの間は侍大将だけを相手にする（見届けの輪の者は打たない）
    const inDuel = lead && b.army.duel?.foe === lead;
    let e = lead, bd = inDuel ? 0 : ldNear ? 3 : 10;
    for (const q of b._k780j?.wave?.g?.units || []) {
      if (!q.alive || q.fleeing || q.downed || q.duelW) continue;
      const d = Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z);
      if (d < bd) { bd = d; e = q; }
    }
    if (e && e.alive) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z), reach = p.weapon === 'sword' ? 1.9 : 2.8;
      inp.runHeld = p.sta > p.maxSta * 0.5 && d > 15;
      if (d < 4) { p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z); patientStrike?.(p, inp, e, d, ldNear && e === lead); }   // 12/25 08時：侍大将の長い振りかぶりには先に突き返す（共通の窓・遊び手の頭だけ）
      goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85, true);
      return;
    }
  }
  // 深手で馬上のままだと手当て（布）ができず、鉄砲の届く所で退き続けて十二分止まった（11/10 act の bot・体力 4）。敵が八m 内に居ない時は降りる
  if (p.mounted && u.hp < u.maxHp * 0.5 && p.treatmentLeft > 0 && !(p.treatmentNext > b.t) && !b.army.nearestEnemy(u, 8, (o) => !o.noTarget && !o.fleeing) && !(b.t11Dis > b.t) && (b.t11DisN || 0) < 3) {
    // 11/17 クラウド：尾根の坂で降りられず、六秒ごとに降りを押すだけで千秒止まった（41,-77・段 i7）。三度で諦めて先へ
    b.t11DisN = (b.t11DisN || 0) + 1; b.t11Dis = b.t + 6; inp.e.add('KeyR'); return;
  }
  // 11/10 クラウド：前の曲輪の残り（崖の下・柵の向こうの届かない敵）に斬り掛かり続け、段の場から六十〜百m 離れたまま十三分止まった
  //   （金子丸の脇 74,-32 で高丸の段・高丸と小宮曲輪の間 9,-95 で本丸の段・本丸の口 -64,-127 で中山の段）。段の場から十二m より遠くで二十五秒動かなければ、二十秒は段の場へ登る
  //   11/10 関所：段の場へまっすぐ向かうと金子丸の柵に当たって十五分止まった。大手の道（ROUTE）の点を一つずつたどる
  // 曲輪に入る前は中央ではなく入口を目指す。中央へ直行すると柵に阻まれる。
  const C = F.dp && F.dp.on && F.dp.cur, at = C && (C.entryGoal && !C.entered ? C.entryGoal : C.at);
  // 12/05 クラウド持ち主（act bot 0624 の一本：金子丸への坂の段で御主殿の館の内 (43,-7) に九百秒・1440秒の時切れ）：
  //   館（中に入れる建物）へ入った bot は、段の場へまっすぐ向かって館の東の壁に当たり、x 39〜43 を往復して戸口を見つけられなかった。
  //   段の場が館の外なら、内の戸口→外の戸口と出てから先へ
  if (at && Number.isFinite(at.x)) {
    const room = nakaRoomAt(u.pos.x, u.pos.z, u.pos.y), I = room?.I;
    if (I && I.doorIn && I.doorOut && nakaRoomAt(at.x, at.z, at.y ?? u.pos.y)?.I !== I) {
      const atDoor = Math.hypot(u.pos.x - I.doorIn.x, u.pos.z - I.doorIn.z) < 0.9;
      const q = atDoor ? I.doorOut : I.doorIn;
      inp.leftPressed = false; goTo(p, inp, q.x, q.z, 0.4, true); return;
    }
  }
  if (at && Number.isFinite(at.x)) {
    const st = b.t11Stk ||= { x: u.pos.x, z: u.pos.z, t: b.t, until: 0 };
    if (Math.hypot(u.pos.x - st.x, u.pos.z - st.z) > 3) { st.x = u.pos.x; st.z = u.pos.z; st.t = b.t; }
    if (b.t - st.t > 25 && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) > 12) { st.until = b.t + 20; st.t = b.t; if (p.mounted && p.canRide !== false) p.toggleMount(); }   // 11/17：馬のまま尾根の坂で千秒止まった。止まったら降りて歩く
    if (b.t < st.until) {
      const near = (x, z) => { let k = 0, best = Infinity; ROUTE.forEach(([rx, rz], i) => { const d = Math.hypot(rx - x, rz - z); if (d < best) { best = d; k = i; } }); return k; };
      const ia = near(at.x, at.z), ip = near(u.pos.x, u.pos.z);
      let q = ia === ip ? [at.x, at.z] : ROUTE[ip];
      if (ia !== ip && Math.hypot(q[0] - u.pos.x, q[1] - u.pos.z) < 3.5) q = ROUTE[ip + Math.sign(ia - ip)];
      inp.leftPressed = false; goTo(p, inp, q[0], q[1], 2); return;
    }
  }
  // 中山の段：共通の頭は迫る相手へ構え続け、中山も構えて打ち合わず、二人とも九分あまり動かなかった（当たり 0。11/10）。
  //   中山へ寄り、振りを受けてから突き返す（山中城の bot と同じ受け方）
  const n = F.naka;
  if (F.dp && F.dp.on && F.dp.i === IX.naka && n && n.alive && patientStrike) {
    const d = Math.hypot(n.pos.x - u.pos.x, n.pos.z - u.pos.z);
    p.yaw = Math.atan2(n.pos.x - u.pos.x, n.pos.z - u.pos.z);
    // 槍まで刀の間合いへ詰めると、供に阻まれて迂回し続け、指の攻撃も向きが合わず出ない。
    // 得物が届く所では歩みを止め、中山へ向いたまま打ち返す。
    const reach = p.weapon === 'sword' ? 1.9 : 2.8;
    if (d > reach * 0.85) goTo(p, inp, n.pos.x, n.pos.z, reach * 0.75);
    else inp.k.delete('KeyW');
    patientStrike(p, inp, n, d);
    // 指の操作は体の向きが合うまで突きを押さない。間合いで足を止めると体は視点を追わず、
    // 突きの要求だけが何千回も続いた。近くで向きがずれた時は一度構えて体を向ける。
    const turn = Math.atan2(Math.sin(p.yaw - u.heading), Math.cos(p.yaw - u.heading));
    if (d <= reach && Math.abs(turn) > 0.25) {
      inp.guardHold = true; inp.leftPressed = false; return;
    }
    inp.guardHold = false;
    // 11/10 クラウドわ：中山は本人を狙ったまま、供の侍が打ち手の枠を埋めて打ち込まず、隙（cd）も出ないので、
    //   bot は受けの待ちのまま一太刀も振らず刻限まで止まった（足跡 |Ns- が十分あまり続き、中山の命 60 のまま）。
    //   振りかぶりも振りも無いまま一・二秒たったら、こちらから斬り込む
    b.t11NakaT = b.t;
    const kd = b.t11Kd ||= { lp: 0, sw: 0, last: null, res: '' };
    if (u.swing && u.swing !== kd.last) { kd.last = u.swing; kd.sw++; }
    if (u.swing?.res) kd.res = u.swing.res;
    const busy = (n.atk && n.atk.target === u && !n.atk.bow) || (n.swing && !n.swing.done);
    const w = b.t11Wait ||= { t: b.t };
    if (busy || d >= reach) w.t = b.t;
    else if (b.t - w.t > 1.2 && !inp.leftPressed && (p.cd || 0) <= 0 && !p.pending && p.sta > p.maxSta * 0.3) { inp.leftPressed = true; w.t = b.t; }
    if (inp.leftPressed) kd.lp++;
    return;
  }
  if (F.dp && F.dp.on) { depthBot(b, inp, goTo); return; }
  inp.k.delete('KeyW');
  goTo(p, inp, START.x - 6, START.z, 3);
};

// 足跡の控え（倒れず止まった時の読み直し）：段・段の場・退避・手当ての残り・近い敵（距離・種・残りの命）
t11_hachioji.botDbg = (b) => { const F = b.flags, u = b.player.u, C = F.dp?.on && F.dp.cur, e = b.army.nearestEnemy(u, 40, (o) => !o.noTarget);
  return `${b.player.mounted ? 'M' : ''}i${F.dp?.i ?? ''}${C?.at ? `@${Math.round(C.at.x)},${Math.round(C.at.z)}` : ''}${b.botSurviving ? 'S' : ''}${b.botSurviveUntil > b.t ? 'R' : ''}tr${b.player.treatmentLeft ?? ''}${e ? `e${Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z).toFixed(0)}${e.type[0]}${Math.round(e.hp)}${b.army.wallBetween(u.pos, -1, e.pos) ? 'W' : ''}` : ''}${F.dp?.i === IX.naka && F.naka ? `|N${Math.hypot(F.naka.pos.x - u.pos.x, F.naka.pos.z - u.pos.z).toFixed(1)}${b.player.weapon?.[0] || ''}${u.swing?.res || '-'}g${F.naka.guard ? 1 : 0}${F.naka.guarding > 0 ? 'G' : ''}c${(F.naka.cd || 0).toFixed(1)}${F.naka.target === u ? 'T' : ''}${F.naka.atk ? 'A' : ''}${b.player.guard ? 'pg' : ''}${(b.player.cd || 0) > 0 ? 'pc' : ''}${b.player.lock === F.naka ? 'L' : ''}st${Math.round(b.player.sta)}${b.t - (b.t11NakaT ?? -99) < 1 ? 'B' : ''}${b.player.dodgeT > 0 ? 'D' : ''}${b.player.pending ? 'P' : ''}k${b.t11Kd ? `${b.t11Kd.lp}/${b.t11Kd.sw}${b.t11Kd.res}` : ''}lw${b.flags.dp?.cur?.lastWords ? 1 : 0}h${Math.abs(Math.atan2(Math.sin(b.player.yaw - u.heading), Math.cos(b.player.yaw - u.heading))).toFixed(1)}${u.climb ? 'C' : ''}${b.player.knockT > 0 ? `kn${b.player.knockT.toFixed(1)}` : ''}${b.player.staggerT > 0.5 ? `sT${b.player.staggerT.toFixed(1)}` : ''}${u.stagger > 0.5 ? `uS${u.stagger.toFixed(1)}` : ''}${b.player.treating ? 'Tr' : ''}${b.player.mounted ? 'M' : ''}${b.player.lunge?.t > 0 ? 'Lu' : ''}${b.player.assist?.t > 0 ? 'As' : ''}y${(F.naka.pos.y - u.pos.y).toFixed(1)}` : ''}`; };

// 段（右上の一行。stages.js の表に、この戦の分を足す）
const dpAt = (k) => (rt) => (rt.flags.dp?.i ?? -1) >= k || (rt.flags.dp && !rt.flags.dp.on && rt.flags.begun);
// 右上の数は増えたり戻ったりしない（①が 0／37 から 7／51 へ、④が曲輪ごとに 8／26→0／21 と替わった。11/8 critic60）：
//   ①は木戸の新手まで入れた始めからの数、④は三つの曲輪を一つずつ ✓ にして数は出さない
const OTE_ALL = 52, OTE_LATER = 14;   // 近藤の組 26（弓を入れて）・木戸の鉄砲 12・奥の新手 14（scale 1.3 で増やした後の数）
const oteCount = (rt) => {
  const C = rt.flags.dp?.on && rt.flags.dp.i === IX.ote && rt.flags.dp.cur;
  if (!C || !C.groups) return null;
  let left = C.later?.length ? OTE_LATER : 0;
  // 制圧の判定と同じく、重傷者と退く下知を受けた兵は残兵に含めない。
  for (const g of C.groups) left += live(g);
  C.oteBeaten = Math.max(C.oteBeaten || 0, Math.min(OTE_ALL, OTE_ALL - left));
  return [C.oteBeaten, OTE_ALL];
};
STAGES.t11_hachioji = [['霧の谷を進み、大手の木戸へ', null, null, false], ['山下曲輪で近藤出羽守の組を討つ', dpAt(IX.ote), null, oteCount], ['曳橋で打って出た北条勢を迎え撃つ', dpAt(IX.sally), null, false], ['退く敵に続き、冠木門へ攻め入る', (rt) => !!rt.flags.sallyBack, null, false],
  ['尾根の急な坂を、金子丸の下まで登る', dpAt(IX.sakamichi), null, false],
  ['金子丸を落とす', dpAt(IX.kaneko), null, false], ['本丸で中山勘解由を討つ', dpAt(IX.hon)],
  ['本丸の奥で、最後まで残る城兵を討つ', dpAt(IX.rakujo), null, false]];
t11_hachioji.dpIx = IX;   // goals5.js が段の番を名で引く

// bot は打ち込みを見て構えてから、この戦の頭へ（toyo_bot.js）
withGuard(t11_hachioji);
t11_hachioji.holdUnstack = true; t11_hachioji.stackAllAttack = true;   // 11/19 夜50-18：act bot 121秒 大手の奥の新手5人が attack のまま (61,15) に重なる★★＝共通の渦の散らしを使う（今福・比叡山と同じ）
t11_hachioji.stackMove = true;   // 移動中の本陣の旗本も、敵のいない所で重なったら散らす

// ---- K651（kaito 11/25「立場を入れ替えるだけでできる戦は全部の家でそうする」）：八王子城の戦場を建てる所だけを出す ----
//   北条家編 h08 は hachiojiField(rt, { team: 0 }) を呼び、曲輪の柵・木戸・館を北条（守る側＝本人の側）の物として建てる。
//   元の豊臣の戦は setup の同じ所で castle(rt) を呼ぶ（順も中身も前と同じ）。地形は HACHI_WORLD（world を descriptor ごと写す）
export const HACHI_FIELD = {
  *castle(rt, o = {}) {
    const W = rt.world, team = o.team ?? 1;
    const castle0 = rt.scene.children.length;
    // 曲輪の dense:false だけでは共通の暮らしの蔵・番所が足される。館と櫓はこの戦の手置きだけにする。
    rt.flags.C = yield* buildCastlePlanSteps(rt, PLAN, { baseHeight: base, edgeW: 3, team, perch: false, interiorGuards: false, life: false, dense: false });
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; yield* bridgeAndStepsK(rt);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    flags(rt);
    // 11/4 p100（kaito AA・AF「近づくと消える作り物の乱戦は嫌」）：大手の柵の外の軽い作りの斬り合い（toyoClash）は置かない。見える兵は全部本物
    // 御主殿の館（氏照の居館。発掘で礎石の主殿と会所が出た）。板葺きの入母屋。
    // 床だけでは壁を通り抜ける。共通の室内で壁と戸口を登録し、夜討ち前の篝火は足さない。
    yield 1; goten(rt, GOSHU.x - 4, GOSHU.z - 6, { w: 16, d: 9, tile: false, team, noTarget: true, naka: true, doorFire: false, name: '御主殿' });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    goten(rt, GOSHU.x + 12, GOSHU.z - 12, { w: 8, d: 6, tile: false, team, noTarget: true, naka: true, doorFire: false, name: '会所' });
    // 12/05 13:45 UTC クラウド 八王子の持ち主（K582・act bot --mobile 1320 の三本目 1440秒 時切れ「行けず 232秒 尾根の坂（最も近づけたのは36m）」）：
    //   本人が坂の段の千二百秒、御主殿の戸口 (38,-5) で突き続けて動けなかった。描かずの当たりの探りで、館と会所の戸口の一m 半奥に仕切りの壁（館 z=-6.15・会所 z=-13.3）が戸口の幅いっぱいにあり、
    //   戸口が行き止まりの袋になっていた（坂の印へ向く南東は袋の奥の壁）→戸口の口を見えない当たりで塞ぐ（館の見た目は同じ・内へは元から入れない）
    for (const [ax, bx, zz] of [[36.6, 38.6, -4.72], [52.3, 54.3, -12.22]]) Object.assign(solidSeg(ax, zz, bx, zz, 0.15), { yTop: W.heightAt((ax + bx) / 2, zz) + 2.4 });
    // 寄せ口から御主殿まで九十歩。朝霧で石垣・石段・館が消えていた（11/2）。目玉の形だけ霧を薄くする（兵・旗・柵の霧はそのまま）
    farSight(rt.scene.children.slice(castle0), { W, cap: 0.4, from: 40, to: 85, ground: { x: 60, z: 6, r: 45 } });
  },
};
export function* hachiojiField(rt, o = {}) { yield* HACHI_FIELD.castle(rt, o); }
// ---- K661（kaito 11/25「戦場は交換できているが、兵の布陣とか仕組みを全部コピーしないと」）：八王子城の寄せ手の布陣を出す ----
//   maeda＝元の setup が置く前田勢（利家の本陣・手勢・先手・利長の旗本・二の手）。陣立ての表は HACHI_DEPTH(flip)。側は t11_hachioji/side.js の shSide（h08 は北条が team 0）
export const HACHI_ARMY = {
  maeda: maedaForces,
  // 他家の戦（h08）用：元の戦では本人と段が前田の手を動かす。筋書きの無い他家の戦では、寄せ口の持ち場で待つ（利家の本陣と利長の旗本は元から動かない）
  hold(rt) {
    const F = rt.flags;
    for (const g of [F.honjin, F.naga, F.mine, F.saki, F.ni]) {
      if (!g) continue;
      g.fixed = true; g.stay = true; g.order = 'hold'; g.noFrontline = true; g.noHunt = true; g.guard = true; g.noAllyGoal = true; g.aggro = Math.min(g.aggro ?? 6, 6); g.seekRange = 0;
    }
  },
};
// 12/31 18 UTC クラウドせ K1756-112 文句22（本丸の後の尾根を北条の騎馬武者が駆け回る）：根＝上の noHorse は定めの頭にだけあり、兵を作る units.js（1744・2620）は
//   world の定め（this.world.def＝def.world）の noHorse を見るので、終の逆寄せの「北条勢の侍大将」（名に大将＝自ずと馬・units.js 1751）が馬に乗っていた（描かずの遊び手 660〜704秒 に馬の敵 1〜2）。
//   高遠と同じく world にも立て、山上の寄せは全部徒に揃える。数・強さ・段は同じ。?k1231uma=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1231uma=0\b/.test(location.search || ''))) t11_hachioji.world.noHorse = true;
export const HACHI_DEPTH = (flip) => sideDepth(t11_hachioji.depth, flip);
export { SH as HACHI_SH, shSide as hachiSide };
export const HACHI_WORLD = t11_hachioji.world;
// 行き先を置く物差し：寄せ口・山下曲輪・曳橋・石段・御主殿の虎口・御主殿・金子丸・高丸・小宮曲輪・本丸・搦手・大手の道
export const HACHI_AT = { start: START, ote: OTE, bridgeS: BRIDGE_S, bridgeN: BRIDGE_N, landing: LANDING, koguchi: KOGUCHI, goshu: GOSHU, kaneko: KANEKO, taka: TAKA, matsuki: MATSUKI, hon: HON, karamete: KARAMETE, route: ROUTE, plan: PLAN };
export { t11_hachioji };
export default t11_hachioji;

import { toyotomiMore, MORE as T11_MORE } from './toyotomi_more.js';
import { seenSpot as t11Seen } from './spawn_sight.js';
import { drainSteps } from './setup_steps.js';
// 12/20 05時 UTC クラウド 八王子の持ち主（act bot --mobile 0511 の729秒〔失〕K780：続きの段「松木曲輪から撃つ鉄砲組」で本人が命百のまま
//   本丸の西 (-77,-137) で四十秒振り続け、鉄砲組が寄らず崩れず「持ち場の務めを果たせず」で負けた＝小牧 12/19 21:30 と同じ形）→小牧と同じく、
//   寄せない残りの段も本人へ寄せる（hunt・出て四十秒は崩れない）。段の数・敵の数・強さは同じ。?k1220t11h=0 で前
//   12/23 共通の toyotomi_more.js を変えると重さの帳が代表の九戦を測るので、八王子の物だけここで当てる
if (T11_MORE.t11_hachioji && !(typeof location !== 'undefined' && /[?&]k1220t11h=0\b/.test(location.search || ''))) for (const r of T11_MORE.t11_hachioji.rows.filter((r) => r.fight)) { const f = r.fight.foes[0]; if (f && !f.hunt) Object.assign(f, { hunt: true, noRout: 40 }); }
// 12/25 19:30 UTC クラウド 八王子の持ち主（K1497・act bot --mobile 描かず 1829：束ねた後の続きの段が 社 二十一秒・搦手 十秒・詰の城 七秒・檜原 十六秒で明けた＝頂に詰めた前田・上杉の味方の刃が先に崩す）：
//   太田・紀州と同じく、続きの段の寄せの兵は本人でない者の刃を二割五分だけ受ける（共通の spec.takeNonPlayer・数・強さ・刻限は同じ）。?k1225t11tn=0 で前
if (T11_MORE.t11_hachioji && !(typeof location !== 'undefined' && /[?&]k1225t11tn=0\b/.test(location.search || ''))) T11_MORE.t11_hachioji.takeNonPlayer = 0.25;
toyotomiMore(t11_hachioji, 't11_hachioji');   // K674：勝った後の続きの段（一戦10任務）
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(t11_hachioji, [['山下曲輪', OTE], ['曳橋', BRIDGE_S], ['御主殿', GOSHU], ['金子丸', KANEKO], ['高丸', TAKA], ['小宮曲輪', MATSUKI], ['本丸', HON]]);
// 12/24 22:30 UTC クラウド 八王子の持ち主（act bot --mobile 描かず 2207 の二本とも、終の逆寄せ「北条勢の侍大将を討て」で本人の討0：
//   一本目は波が本人の二十〜三十m で八十秒寄れず（本丸の段の塀の向こう）、二本目は波が九十五m から三百m へ離れて十二→三人に減った＝本人が戦わずに締まった）：
//   新手の出所を尾根の背（SPINE）と大手の道（ROUTE）の上で本人から三十〜五十m・塀を挟まず・高さの差十m 内・間に崖の無い所に選び、
//   波の真ん中が本人の四十m 内に着いたら本人へ寄せる（越前・天王寺砦と同じ共通の口）。波の数・強さは同じ。?k1224t11wp=0 で前
const T11_WP_OFF = typeof location !== 'undefined' && /[?&]k1224t11wp=0\b/.test(location.search || '');
if (!T11_WP_OFF) {
  const T11_WP_C = [];
  for (const L of [SPINE, ROUTE]) for (let i = 0; i < L.length; i++) {
    T11_WP_C.push({ x: L[i][0], z: L[i][1] });
    if (i + 1 < L.length) T11_WP_C.push({ x: (L[i][0] + L[i + 1][0]) / 2, z: (L[i][1] + L[i + 1][1]) / 2 });
  }
  // 12/25 02時 UTC クラウド 八王子の持ち主（act bot --mobile 描かず 0149 821秒 達成：逆寄せの二波とも「八輪44m」「八(62,-5)」に選んだのに、
  //   送った直後の距離が百三十四m＝選んだ所がカメラに見えていて、共通の隠し（spawn_hide.js）が端の陣へ移した。二波目は百十m で止まり討0）：
  //   候補のうちカメラに見えない所（seenSpot）を先に選ぶ（見える所しか無い時は前のまま）。数・強さは同じ。?k1225t11ws=0 で前
  const T11_UNSEEN = !(typeof location !== 'undefined' && /[?&]k1225t11ws=0\b/.test(location.search || ''));
  t11_hachioji.k780WavePlace = (rt, p) => {
    if (!p) return null;
    const W = rt.world, A = rt.army;
    let best = null, bs = 1e9;
    for (const q of T11_WP_C) {
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < 30 || d > 50 || W?.walkable?.(q.x, q.z) === false) continue;
      let ok = true;
      for (let j = 1; j < 8 && ok; j++) if (W?.walkable?.(q.x + (p.x - q.x) * j / 8, q.z + (p.z - q.z) * j / 8) === false) ok = false;
      if (ok && W?.heightAt) {
        let h0 = W.heightAt(q.x, q.z); if (Math.abs(h0 - W.heightAt(p.x, p.z)) > 10) ok = false;
        for (let j = 1; j <= 8 && ok; j++) { const h = W.heightAt(q.x + (p.x - q.x) * j / 8, q.z + (p.z - q.z) * j / 8); if (Math.abs(h - h0) > 3.5) ok = false; h0 = h; }
      }
      if (!ok) continue;
      try { if (A?.wallBetween?.(q, -1, p)) continue; } catch (e) { continue; }
      const sc = Math.abs(d - 40) + (T11_UNSEEN && t11Seen(rt, q.x, q.z, 6) ? 1000 : 0);
      if (sc < bs) { bs = sc; best = { x: q.x, z: q.z }; }
    }
    // 12/24 23:20 UTC 同（2222 一本目 逆寄せが「出95m」＝本丸の頂では尾根と道の候補が三十〜五十m・高さ十m の物差しに一つも入らず共通の k830 に落ちた）：
    //   候補が無い時は本人の周り（二十四の向き×四十四・三十八・三十二・二十六m）から、歩ける・塀を挟まない・高さの差八m 内・間の段差四m 内の所を選ぶ。
    //   それも無ければ歩けて塀を挟まない二十〜三十m の所（高さは問わない）。?k1224t11wr=0 で前
    let spineSeen = null;
    if (best && bs >= 1000) { spineSeen = best; best = null; }   // 尾根と道の候補が見える所だけなら、輪の見えない所を先に探す
    if (!best && !(typeof location !== 'undefined' && /[?&]k1224t11wr=0\b/.test(location.search || ''))) {
      const hp = W?.heightAt ? W.heightAt(p.x, p.z) : 0;
      let loose = null, seenOk = null;
      for (const r of [44, 38, 32, 26, 20]) { for (let k = 0; k < 24 && !best; k++) {
        const a = k * Math.PI / 12, q = { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r };
        if (W?.walkable?.(q.x, q.z) === false) continue;
        let ok = true;
        for (let j = 1; j < 8 && ok; j++) if (W?.walkable?.(q.x + (p.x - q.x) * j / 8, q.z + (p.z - q.z) * j / 8) === false) ok = false;
        if (!ok) continue;
        try { if (A?.wallBetween?.(q, -1, p)) continue; } catch (e) { continue; }
        if (!loose && r <= 32) loose = q;
        if (W?.heightAt) {
          let h0 = W.heightAt(q.x, q.z); if (Math.abs(h0 - hp) > 8) continue;
          for (let j = 1; j <= 8 && ok; j++) { const h = W.heightAt(q.x + (p.x - q.x) * j / 8, q.z + (p.z - q.z) * j / 8); if (Math.abs(h - h0) > 4) ok = false; h0 = h; }
        }
        if (ok) { if (T11_UNSEEN && t11Seen(rt, q.x, q.z, 6)) { if (!seenOk) seenOk = q; } else best = q; }
      } if (best) break; }
      if (!best) best = spineSeen || seenOk || loose;
      if (T11_UNSEEN && rt.def) rt.def.k780PlacePop = !!best && best !== spineSeen && best !== seenOk && !t11Seen(rt, best.x, best.z, 6);
      if (best && rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:八輪${Math.round(Math.hypot(best.x - p.x, best.z - p.z))}m${best === seenOk || best === spineSeen ? '見' : ''}`);
      return best;
    }
    if (!best) best = spineSeen;
    //   0208 の二本目：見えない所を選んでも送った直後に百二十五m（共通の隠しが一人ずつ組む間にカメラが向いて端の陣へ移した）。見えない所を選べた時だけ、
    //   共通の隠しに掛けずその所に組む（信貴山と同じ def.k780PlacePop）。見える所しか無い時は前のまま隠しに任せる
    if (T11_UNSEEN && rt.def) rt.def.k780PlacePop = !!best && !t11Seen(rt, best.x, best.z, 6);
    if (best && rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:八(${best.x | 0},${best.z | 0})${T11_UNSEEN && t11Seen(rt, best.x, best.z, 6) ? '見' : ''}`);
    return best;
  };
  // 12/24 23:40 UTC 同（act bot --mobile 描かず 2326 達成 734秒：新手は輪の四十四m から八m まで寄せたが、詰の城・檜原の道の段の後の減った命で迎え、
  //   二十二秒で命二割を切り「退」で締め討0）：新手が来る前の「息を整えよ」の間に、本人の命を七割まで戻す（一度だけ・新手の数・強さは同じ）。?k1224t11wh=0 で前
  if (!(typeof location !== 'undefined' && /[?&]k1224t11wh=0\b/.test(location.search || ''))) t11_hachioji.k780HoldTick = (rt) => {
    const S = rt._k780j, u = rt.player?.u;
    if (!S || S._t11Heal || !u?.alive) return;
    S._t11Heal = true;
    const m = (u.maxHp || 100) * 0.7;
    if (u.hp < m) { (S.log || (S.log = [])).push(`${rt.t | 0}:息${Math.round(u.hp)}→${Math.round(m)}`); u.hp = m; }
  };
  // 12/25 02時 UTC 同（0149 の一波目：新手十一人が本人の五m に三十秒居て討0＝寄せる的は本人でも、三・五m 内の味方の組へ先に斬り掛かっていた）：
  //   本人へ寄せている新手は、本人が十m 内なら手前の味方より本人へ打ち込む（共通の focusMeFirst・姉川・道明寺と同じ口）。数・強さは同じ。?k1225t11mf=0 で前
  if (!(typeof location !== 'undefined' && /[?&]k1225t11mf=0\b/.test(location.search || ''))) t11_hachioji.k780WaveTick = (rt, W) => {
    const g = W?.g, pu = rt.player?.u;
    if (!g) return;
    // 12/25 08時 UTC 同（描かずの足跡 _t11_wave_probe2.mjs：二波目から新手の組に名のある侍大将が一人も居ず〔nm 空・W.lead null〕、任務の一行は
    //   「北条勢の侍大将を討て」のままピンも出ず、討つ相手の無い任務が四波続いた。一波目は本人が足軽を四人討った所で侍大将〔命150→6〕が生きたまま波が終わった）：
    //   ①揃った波に侍大将が居なければ、組の侍の一人を侍大将に立てる（名・命二倍・ピン）②侍大将が生きている間は、足軽を討った数で波を終えない
    //   （着いて四十五秒・出て百十秒の打ち切りは同じ）。数・強さ・時刻の物差しは同じ。?k1225t11ld=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1225t11ld=0\b/.test(location.search || '')) && !g._k780q) {
      if (W.lead === null) {
        const s = g.units.find((q) => q.alive && !q.fleeing && q.type === 'samurai') || g.units.find((q) => q.alive && !q.fleeing && !q.isStruct);
        if (s) {
          const nm = (rt.objectives || []).find((o) => o.id === 'k780j')?.text?.match(/^(.+の侍大将)を討て/)?.[1] || '北条勢の侍大将';
          s.name = nm; s._k1251 = true; s.maxHp = (s.maxHp || 100) * 2; s.hp = s.maxHp; W.lead = s;
          (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:大将を立`);
        }
      }
      if (W.lead && W.lead.alive && !W.leadDown) {
        const k = rt.stats?.kills || 0, need = Math.max(3, Math.ceil((W.n || 0) * 0.25));
        if (k - W.k0 >= need) W.k0 = k - need + 1;
      }
    }
    // 12/25 09時 UTC 同（描かずの足跡 _t11_wave_probe6：一波目の侍大将〔命150〕は組の後ろ十五〜二十二m に控えたまま寄らず、前の足軽八人が本人の六m 内を囲んで
    //   命100→26、本人は退いて波が締まり討2・侍大将は無傷＝任務「侍大将を討て」の相手に一度も届かない）：侍大将は本人が二十二m 内〔高さ二m 内・塀越しでない〕に
    //   来たら名乗り出て共通の一騎打ち（army_duel.js・金子家重と同じ形・四十m 内で名乗り、歩み寄りは共通の足さばき）。そばの兵は退いて輪になり、離れた兵は戦い続ける。六十秒か本人が二十八m 離れるか
    //   本人の命が四割を切れば印を解く。太刀の重さ・命・数は同じ。?k1225t11dl=0 で前
    const L = W.lead;
    if (L && !(typeof location !== 'undefined' && /[?&]k1225t11dl=0\b/.test(location.search || '')) && !g._k780q) {
      const A = rt.army, dl = pu && Math.hypot(L.pos.x - pu.pos.x, L.pos.z - pu.pos.z);
      // 12/25 10時 UTC 同（09時の回の残り：二波目で、そばの名のある兵との寄っただけの一騎打ち〔共通の auto〕が先に立つと、侍大将は「一騎打ちの最中」の
      //   条件で名乗れず、波が締まるまで相手に届かなかった）：侍大将が生きて本人の四十m 内に居る間は、寄っただけの一騎打ちを立てない（共通の canDuel を
      //   その間だけ閉じる）。侍大将その人と寄っただけの一騎打ちが立った時は、そのまま名乗りの一騎打ちに引き取る。?k1225t11da=0 で前
      if (!(typeof location !== 'undefined' && /[?&]k1225t11da=0\b/.test(location.search || ''))) {
        if (!rt._t11cd) { const c0 = A.hooks.canDuel; A.hooks.canDuel = () => !(rt._t11cdBlock && rt._k780j?.wave?.lead?.alive && !rt._k780j.wave.dl) && !!c0?.(); rt._t11cd = true; }
        rt._t11cdBlock = !W.dl && L.alive && !W.leadDown && dl < 40;
        if (!W.dl && A.duel?.auto && A.duel.foe === L && L.alive && pu?.alive) {
          A.duel.auto = false; W.dl = { t: rt.t, nr: !!g.noRout };
          L.duelOpponent = true; L.officerBackUntil = 0; g.noRout = true; g.focus = pu;
          rt.say(L.name, '北条の者なり！　上方の者、参れ！', 3);
          (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:名乗(引)`);
        }
      }
      if (!W.dl) {
        if (L.alive && !W.leadDown && pu?.alive && pu.hp >= pu.maxHp * 0.4 && (!A.duel || (A.duel.auto && A.duel.foe !== L)) && !L.fleeing && !L.woundOut && !g.routed && dl < 40 &&
            Math.abs(L.pos.y - pu.pos.y) < 3 && !A.wallBetween?.(pu.pos, pu.team, L.pos)) {
          W.dl = { t: rt.t, nr: !!g.noRout };
          L.duelOpponent = true; L.officerBackUntil = 0; g.noRout = true; g.focus = pu;
          // 足跡 p9 の二波目：そばの名のある者との一騎打ち（auto）が先に立っていて侍大将が名乗らず、波が過ぎた。その時は侍大将を先にする
          if (A.duel) A.duelEnd?.(false);
          A.duelStart?.(L);
          rt.say(L.name, '北条の者なり！　上方の者、参れ！', 3);
          (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:名乗`);
        }
      } else if (!W.dl.off && (!L.alive || !pu?.alive || pu.hp < pu.maxHp * 0.4 || rt.t - W.dl.t > 60 || dl > 44)) {
        W.dl.off = true; L.duelOpponent = false; g.noRout = W.dl.nr;
      } else if (!W.dl.off && A.duel?.foe === L && !(W.dl.rt > rt.t)) {
        // 二波目の足跡：侍大将は二十八〜三十八m 後ろから名乗り、輪は二人の真ん中の十m だけ＝本人を囲む足軽六人はそのまま打ち続け命96→38。
        //   一騎打ちの間は、本人の六m 内に来た同じ組の兵も見届けの輪へ下げる（輪の戻しは共通の duelEnd）
        W.dl.rt = rt.t + 0.5;
        for (const o of g.units) {
          if (o === L || !o.alive || o.fleeing || o.duelW || o.isStruct || o.mounted || o.climb || o.perch || Math.abs(o.pos.y - pu.pos.y) > 3) continue;
          if (Math.hypot(o.pos.x - pu.pos.x, o.pos.z - pu.pos.z) > 6 || (A.duel.ring || []).length >= 24) continue;
          (A.duel.ring || (A.duel.ring = [])).push({ unit: o, noTarget: o.noTarget });
          o.duelW = true; o.noTarget = true; o.target = null; o.atk = null; o.swing = null;
        }
      }
    }
    const on = !!pu && g.focus === pu && !g.routed;
    if (on && !g.focusMeFirst) { g.focusMeFirst = true; g.focusMeRange = 10; }
    else if (!on && g.focusMeFirst) { g.focusMeFirst = false; g.focusMeRange = undefined; }
  };
  t11_hachioji.k780FocusMe = (rt, W) => {
    if (!W?.g?.center || !W.g.count) return false;
    const c = W.g.center(), p = rt.player?.u?.pos;
    // 12/24 23:50 UTC 同（act bot --mobile 描かず 2342 809秒 達成：二波目から出所 (10,-98) の新手が本人の五十〜九十m で味方に吸われ十二→三人に減り、六波で本人の討2）：
    //   本人の九十m 内の新手は本人へ寄せる（四十m→九十m。数・強さは同じ）。?k1224t11fm=0 で前の四十m
    const R = typeof location !== 'undefined' && /[?&]k1224t11fm=0\b/.test(location.search || '') ? 40 : 90;
    return !!c && !!p && Math.hypot(c.x - p.x, c.z - p.z) < R;
  };
}

// 12/31 K658・K804（docs/specs/k658_k780st_1231.md）：逆寄せの途中で命が二割を切ると「退」で十二分前に締まっていた（act bot 664・702秒）→十二分までは退で締めない（命の下限は同じ・?k780st=0 で前）
if (!/[?&]k780st=0(&|$)/.test(globalThis.location?.search || '')) t11_hachioji.k780Stay = true;
