// ======================================================================
// 長篠編　鳶ヶ巣山砦 夜襲（天正三年五月二十一日 夜明け）
// 酒井忠次の別働隊が夜のうちに山を越え、長篠城を囲む武田の砦を背から突く。
// 南の麓の森から、見張りを避けて寄せ場へ。法螺の合図で尾根に並ぶ砦を順に落とし、
// 最後の鳶ヶ巣山砦で河窪信実を討つ。長篠城の城兵が打って出て合流すれば勝ち
// ======================================================================
import { k2Swap } from './k2_ki.js';   // 01/01 T5 共通の木
import { cedarCrowns } from './k1756_crown.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { distToPolyline } from './world.js';
import { jinmaku, nobori, hut, yagura, lookoutDeckHeight, campfire, tawara, hiraTateGeo, solidCircle } from './props.js';
import { tabaGeo, tabaMat } from './taketaba.js';
import { woodTex } from './nature.js';
import { buildModel, poseArms } from './units.js';
import { horseStyleFor } from './units_model.js';
import { prewarmRunner } from './denrei.js';
import { flagTexture } from './textures.js';
import { seenSpot, inFrameSpot } from './spawn_sight.js';   // 12/26 inFrameSpot：映っている兵は外さない（kaito 12/25 一番の禁止）
import { S as SETTINGS } from './settings.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { moraleWord } from './hud.js';
import { gauss, enemyGroup, allyGroup, nm, centerOf, unitPos, wallLine, k712March, prewarmLooks } from './bhelp.js';
import { k712FarSpot } from './spawn_sight.js';
import { KIT, volley } from './b_nagashinojo.js';
import { depthStart, depthTick, depthBot, rest, pick, fight, hold } from './b_depth.js';
import { addSite } from './map_sites.js';
import { siegeStages } from './siege_stages.js';
import { depth as tobiDepth } from './tobinosu/depth.js';
import { TK, TB, TB_HALF, TB_SEG, TB_LIM, TB_AREA } from './tobinosu/wide.js';   // 12/09 クラウドか K834
import { noFakeOn } from './world_army_scene.js';
import { depthRout } from './army_depth.js';
import { isEn, addEn } from './i18n.js';
import { MEM_BUDGET, realCapOf } from './device_tier.js';   // K564 記憶の予算
import { FUJIN } from './fujin_layout.js';
import { isTouch } from './touch.js';
// 12/11 クラウドわ（kaito_play_1211 の17「何もしないのに任務が済む・流れで戦が終わる」）：描かずの探りで本人が一歩も動かないのに、
//   砦の崩れの時計が下知の二十秒後から回り五つの砦が落ち、河窪信実は百秒で味方に討たれ、合流は九十秒で勝ちになった。
//   砦と鳶ヶ巣山の時計は本人が砦の四十五歩（鳶ヶ巣山は六十歩）内にいる間だけ進め、本人が居ない間に守兵が尽きても本人が来るまで落ちた事にしない。
//   合流の打ち切りも本人が城兵の四十五歩内に来てから（?k1211tb=0 で前）
const K1211TB = !(typeof location !== 'undefined' && /[?&]k1211tb=0/.test(location.search));
// 12/12 クラウド 鳶ヶ巣の一時間の持ち主（kaito 12/11「〜を待つ任務はやめる」）：寄せ場に揃ってから法螺まで三十四秒、本人は何もできず待っていた。?k1212tb=0 で前
const K1212TB = !(typeof location !== 'undefined' && /[?&]k1212tb=0/.test(location.search));
// 12/12 06:40 クラウド 鳶ヶ巣の一時間の持ち主：殿の版で目を覚ました武田の備が二十余人で殿を囲む。殿へ打ちかかるのは三人まで。?k1212td=0 で前
const K1212TH = !(typeof location !== 'undefined' && /[?&]k1212th=0/.test(location.search));   // 殿の版の旗本を本人でない刃に二倍固く（本陣崩るの負けを防ぐ）
const K1212TD = !(typeof location !== 'undefined' && /[?&]k1212td=0/.test(location.search));
const K1212TA = !(typeof location !== 'undefined' && /[?&]k1212ta=0/.test(location.search));
// 12/12 18:10 クラウド 鳶ヶ巣の持ち主（act bot --mobile 1756-2 足軽 POSLOG 403〜450秒）：合流の段で谷の陣の留守の兵十人が陣 (-84,-94) から三十八m 上の (-69,-59) まで駆け上がって本人を追い、
//   七秒で命100→61・退いても追われ 450秒で倒れた。足軽の版も殿の版と同じく、留守の兵は陣幕の前を守り（筋書きが下知・迎え撃ちは兵ごと）、本人に当たる刃は六割。?k1212tm=0 で前
const K1212TM = !(typeof location !== 'undefined' && /[?&]k1212tm=0/.test(location.search));
// 12/12 18:20 クラウド 鳶ヶ巣の持ち主（act bot --mobile 1811・1812-2 殿：合流の段 329〜430秒、鳶ヶ巣山の東の際 (-76,-44) で目を覚ました「備の兵」の足軽の一太刀23 を
//   退く背からも受け続け 369・426秒で倒れた〔受けた傷の全部が備の兵・75 と 211〕）。殿の版も、目を覚ました備の刃は殿に当たる時だけ四割（足軽の版と揃える・?k1212tn=0 で前の六割）
const K1212TN = !(typeof location !== 'undefined' && /[?&]k1212tn=0/.test(location.search));
const K0102NW = !(typeof location !== 'undefined' && /[?&]k0102nw=0(&|$)/.test(location.search));   // 1/2：足軽の版も四つの砦の後は鳶ヶ巣山が落ちるまで軽い備を新しく起こさない
const K1212TO = !(typeof location !== 'undefined' && /[?&]k1212to=0/.test(location.search));   // 足軽の版も鳶ヶ巣山が落ちるまで信実の本陣の軽い備を目覚めさせない
// 12/12 20:00 クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 殿 1948-2 POSLOG_X：殿が鳶ヶ巣山の虎口の二十八歩下 (-96,0)・信実より十八m 下で五十秒待つ間に、
//   砦の六十歩内なので時計が回り、信実は味方に討たれ砦が落ちた＝本人の手無しで任務が進んだ・kaito 12/06）。信実を味方が討つ待ちの時計は、本人が信実の三十歩内にいる間だけ回す。
//   殿の bot も、外の守りが崩れて逃げ出したら（tobiFleePath）虎口の下での待ちをやめて寄る（?k1212tp=0 で前）
const K1212TP = !(typeof location !== 'undefined' && /[?&]k1212tp=0/.test(location.search));
const K1225MW = !(typeof location !== 'undefined' && /[?&]k1225mw=0\b/.test(location.search));   // 12/25：合流の段で行き先なしの move の隊が塀に塞がれたら構える
const K1227RD = !(typeof location !== 'undefined' && /[?&]k1227rd=0(&|$)/.test(location.search));
const K1225RA = !(typeof location !== 'undefined' && /[?&]k1225ra=0(&|$)/.test(location.search));   // 12/25：合流の段で assault のまま残った味方の組を合流の場へ
const K1224SP = !(typeof location !== 'undefined' && /[?&]k1224sp=0\b/.test(location.search));   // 12/24：move の行き先に着いて取り残された隊列の槍組を今の砦の攻めへ戻す
const K1212TK = !(typeof location !== 'undefined' && /[?&]k1212tk=0/.test(location.search));
// 12/12 21:55 クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 足軽 1916・2010 の二本とも、鳶ヶ巣山の虎口の内 (-92,-32) で守兵の武将・侍・足軽に横と背から囲まれて倒れた・
//   受けた傷の171が「鳶ヶ巣山の守兵」・最後は足軽の一太刀二十五を三度）。信実の旗本の刃（F.hq）は足軽の版でも本人に六割なのに、同じ曲輪の守兵は十割のままだった。
//   足軽の版も鳶ヶ巣山の守兵の刃だけ本人に六割（味方との斬り合い・弓鉄砲・手前の四つの砦は変えない・?k1212tq=0 で前）
const K1227TA = !(typeof location !== 'undefined' && /[?&]k1227ta=0/.test(location.search));
const K1219TL = !(typeof location !== 'undefined' && /[?&]k1219tl=0/.test(location.search));
//   12/19 10:40 UTC クラウド 鳶ヶ巣の持ち主：殿の版の砦攻めの段の討ち取り 2・?・1（砦は三十五秒で落ち、殿が守兵の十二歩に入る間が短い）→ 二十歩に（?k1219tl2=0 で十二歩）
const K1219TL2 = !(typeof location !== 'undefined' && /[?&]k1219tl2=0/.test(location.search));
const K1219TH = !(typeof location !== 'undefined' && /[?&]k1219th=0/.test(location.search));   // 12/19 殿の版は落ちた後も信実の本陣の軽い備を起こさない   // 12/19 殿の砦攻めの段の討ち取り（tobiPlayerFoes）
//   12/19 14:10 UTC クラウド 鳶ヶ巣の持ち主（act bot --mobile 足軽 1401：合流の段 641〜1080秒、本人が (-56,-48) で目を覚ました「本陣の旗本」と四百四十秒斬り合い時切れ＝任務失敗）：
//   信実の討たれた本陣は崩れて退く（史実）ので、足軽の版も落ちた後に信実の本陣の軽い備を起こさない（尾根の裏のほかの備は今まで通り・?k1219ta=0 で前）
const K1219TA = !(typeof location !== 'undefined' && /[?&]k1219ta=0/.test(location.search));
// 12/19 16:05 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 殿 1602 POSLOG_X：城兵が打ちかかってから二十七秒で谷の陣の十五歩内の味方が 7→32 人に寄り、
//   留守の兵 13→2 を刈って殿の合流の段の討ち取り2・1555 は1）：殿の版の留守の兵の、味方の兵の刃への固さを三倍半→七倍に（殿の刃は変えない・?k1219tn=0 で前）
const K1219TJ = !(typeof location !== 'undefined' && /[?&]k1219tj=0/.test(location.search));
const K1219TN = !(typeof location !== 'undefined' && /[?&]k1219tn=0/.test(location.search));
// 12/19 19:45 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 殿 POSLOG_X 1933-5・1933-6＝六本に二本 1080秒 任務失敗）：城兵が谷の陣の百m 南
//   (-97,-188)・(-120,-195) にいる内に殿が陣の二十歩へ来て挟み（campPush）を起こし、城兵は order 'attack' のまま陣が崩れて刃の相手を失い、その場に七百秒立った。
//   殿は陣の跡 (-84,-105) で城兵の印を待ち、合流の札が〔済〕にならなかった。谷の陣が崩れたら、着いていない城兵は元の行き先（陣の南）へ歩きを戻す（?k1219tg=0 で前）
const K1219TG = !(typeof location !== 'undefined' && /[?&]k1219tg=0/.test(location.search));
const K1212TQ = !(typeof location !== 'undefined' && /[?&]k1212tq=0/.test(location.search));
const K1212TR = !(typeof location !== 'undefined' && /[?&]k1212tr=0/.test(location.search));   // bot：虎口の脇から土橋へ向かう間に空堀があれば正面へ回る   // 殿の版：鳶ヶ巣山が落ちるまで武田の軽い備を目覚めさせない
const K1212TS = !(typeof location !== 'undefined' && /[?&]k1212ts=0/.test(location.search));   // 重さ：目を覚ます備の騎馬の見た目を読み込みの間に先作り
// 11/28 21:50 UTC クラウド 鳶ヶ巣の持ち主（K564）：release_gate --mobile の山が 251（上限250越え）。35秒に後続の塊（本多広孝の手・奥平の後続など・本人の二十〜六十m）が
//   上限ぎりぎりまで立ち、砦の守兵は既に下限で外せる兵が無かった→伊賀・越前と同じく携帯だけ表の空きを二十→三十二引く（パソコンは tRoomPC −20＝今まで通り）
if (FUJIN.tobinosu) Object.assign(FUJIN.tobinosu, { tRoomPC: FUJIN.tobinosu.tRoomPC ?? FUJIN.tobinosu.tRoom ?? 0, tRoom: -32 });
// K516 英語の時だけ鳶ヶ巣山の字の表を読む（日本語の時は読まない・重さ0）
if (isEn()) import('./i18n_tobinosu.js').then((m) => addEn(m.default)).catch(() => {});

// 尾根の背（x ごとの z）。砦はこの上に並ぶ
const ridgeZ = (x) => -38 + 5 * Math.sin(x * 0.035);
// 砦：東から 姥ヶ懐・君ヶ伏床・中山・久間山・鳶ヶ巣山。曲輪は楕円（rx・rz）、虎口は南（攻め手の側）、
// 虎口の内に蔀の柵を立てて、入った者を横（side の側）へ折らせる（食い違い虎口）
const FORTS = [
  { key: 'uba', name: '姥ヶ懐', x: 66, z: -34, rx: 10, rz: 9, side: 1 },
  { key: 'kimi', name: '君ヶ伏床', x: 26, z: -35, rx: 12, rz: 9, side: -1 },
  { key: 'naka', name: '中山', x: -16, z: -40, rx: 10, rz: 11, side: 1 },
  { key: 'kuma', name: '久間山', x: -50, z: -43, rx: 9, rz: 9, side: -1 },
  { key: 'tobi', name: '鳶ヶ巣山', x: -96, z: -40, rx: 16, rz: 14, side: 1 },
];
// 夜の山越えを終え、寄せ場の手前から始める。山と砦の距離は残す。
const SPAWN = { x: 36, z: 32 };
const YOSE = { x: 26, z: 12 };   // 寄せ場（尾根の下の窪み）
// 別働隊の通る回り道と、見張りのいる近道。尾根の上の道
const BYPASS = [[24, 146], [40, 128], [56, 96], [58, 62], [46, 32], [28, 16]];
const DIRECT = [[12, 150], [14, 110], [8, 70], [16, 30], [24, 14]];
const RIDGE = [[74, -32], [44, -32], [8, -38], [-30, -44], [-70, -42], [-100, -40]];
// 武田の見張り（近道の上と、西の沢）
// 攻め口の帯：寄せ場から君ヶ伏床の前へ登り、五つの砦の虎口の前（南の縁の六歩外）を東西に結ぶ（木を切り払った所）
const FRONT = [[26, 12], [26, -18], ...FORTS.slice().sort((a, b) => b.x - a.x).map((f) => [f.x, f.z + f.rz + 6])];
const WATCH = [{ x: 12, z: 100 }, { x: 10, z: 62 }, { x: -20, z: 40 }];
const SEE = 14;   // 見張りに気づかれる間合い

function baseH(x, z) {
  let h = 1.2 * Math.sin(x * 0.045 + 1) * Math.cos(z * 0.038) + 0.7 * Math.sin(x * 0.09 + z * 0.06);
  // 南の麓から尾根へ、だんだん上る
  h += Math.max(0, Math.min(1, (150 - z) / 170)) * 8;
  // 尾根と、北の川への下り
  const zc = ridgeZ(x);
  h += 16 * Math.exp(-((z - zc) ** 2) / 900);
  h -= Math.max(0, zc - 20 - z) * 0.15;
  // 鳶ヶ巣山の峰は一段高い。東西の山で谷を囲む
  h += 6 * gauss(x, z, -96, -40, 900) + 10 * gauss(x, z, 140, 40, 2600) + 12 * gauss(x, z, -140, 70, 3000) + 5 * gauss(x, z, 120, -40, 1500);
  return h;
}
// 砦の寸法：r は平均の半径、g は木戸の半分の幅、ga・gb は虎口と搦手の開き（角度）、zg は木戸の線、zw は蔀の柵の線、h は曲輪の高さ
for (const f of FORTS) {
  f.r = (f.rx + f.rz) / 2;
  f.g = f.key === 'tobi' ? 2.8 : 2.4;
  f.ga = Math.asin(f.g / f.rx); f.gb = Math.asin(1.5 / f.rx);
  f.zg = f.z + f.rz * Math.cos(f.ga);
  f.zw = f.z + f.rz - 4.4;
  f.h = baseH(f.x, f.z) + 0.4;
}
const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// 曲輪の縁からの距離（外が正）
// 11/21 クラウド持ち主（K564）：Math.hypot は遅く、兵ごと・砦ごとに毎コマ呼ばれ CPU の写しで b_tobinosu の一番上だった → sqrt で同じ式
const edgeOf = (f, x, z) => { const a = (x - f.x) / f.rx, c = (z - f.z) / f.rz; return (Math.sqrt(a * a + c * c) - 1) * f.r; };
// 砦の地形：尾根を削った平らな曲輪、縁に土塁、その外に切岸と空堀。虎口と搦手の前は土橋で渡る
function fortHeight(f, x, z, hNat) {
  const dE = edgeOf(f, x, z);
  if (dE > 16) return hNat;
  const a = Math.abs(Math.atan2(x - f.x, z - f.z));
  const bridge = dE > -3 && (a < f.ga + 0.12 || a > Math.PI - f.gb - 0.12);
  let rel;
  if (bridge) rel = 0;
  else if (dE < -0.6) rel = 1.3 * sm((dE + 2.6) / 2);            // 土塁の内の斜面
  else if (dE < 0.8) rel = 1.3;                                   // 土塁の上（柵が立つ）
  else if (dE < 3.4) rel = 1.3 - 3.9 * sm((dE - 0.8) / 2.6);      // 切岸
  else if (dE < 6) rel = -2.6;                                    // 空堀の底
  else rel = -2.6 + 2 * sm((dE - 6) / 2.5);                       // 堀の外の縁
  const k = dE < 8.5 ? 1 : 1 - sm((dE - 8.5) / 7.5);
  return hNat * (1 - k) + (f.h + rel) * k;
}

// ---- 砦の形（Three.js の基本形を組み合わせ、砦ごとに一つにまとめる） ----
let WOOD = null;
const woodMat = () => WOOD || (WOOD = new THREE.MeshStandardMaterial({ vertexColors: true, map: woodTex(), roughness: 0.9, metalness: 0 }));
const vary = (hex, k) => new THREE.Color(hex).multiplyScalar(0.84 + (((k * 7919) % 37) / 37) * 0.32).getHex();
function paint(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const UP = new THREE.Vector3(0, 1, 0);
// 二点を結ぶ丸太
function beam(P, ax, ay, az, bx, by, bz, r, hex, seg = 5) {
  const d = new THREE.Vector3(bx - ax, by - ay, bz - az);
  const g = new THREE.CylinderGeometry(r * 0.85, r, d.length(), seg, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  P.push(paint(g, hex));
}
function box(P, w, h, d, x, y, z, ry, hex) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  P.push(paint(g, hex));
}
function mergedMesh(P, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(mergeGeometries(P), woodMat());
  P.forEach(g => g.dispose());
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
// 縄の細部だけ近くで描く。砦ごとに結合し、離れたら丸太の輪郭だけ残す。
function nearLashings(rt, P, x, z) {
  if (!P.length) return;
  const y = rt.world.heightAt(x, z), lod = new THREE.LOD();
  lod.position.set(x, y, z);
  lod.addLevel(mergedMesh(P, -x, -y, -z), 0);
  lod.addLevel(new THREE.Group(), 55);
  rt.scene.add(lod);
}
// 土塁の乱杭柵。高では隙間から横木が見える細い杭を並べる。当たりは従来の線。
function palisadeLine(W, P, pts, h, ties) {
  let k = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const high = true;
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / (high ? .46 : .3)));
    const ya = W.heightAt(ax, az), yb = W.heightAt(bx, bz);
    for (let j = 0; j < n; j++, k++) {
      const t = (j + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = W.heightAt(x, z);
      const hh = h * (0.9 + ((k * 37) % 10) / 45);
      const col = vary(high ? 0x766651 : 0x6b5238, k), r = high ? .075 : .11;
      const c = new THREE.CylinderGeometry(r, r + .02, hh + 0.5, 5, 1, true); c.translate(x, y + hh / 2 - 0.25, z); P.push(paint(c, col));
      const tip = new THREE.ConeGeometry(r, 0.34, 5, 1, true); tip.translate(x, y + hh + 0.17, z); P.push(paint(tip, vary(0x8a6d4a, k)));
      if (high && ties && j % 3 === 0) {
        // 横木との結び目。縄を杭の表裏へ回し、正面で交差させる。
        // 三本ごとに留め、近景用の縄を砦ごとに一つへ結合する。
        const tx = (bx - ax) / len, tz = (bz - az) / len, nx = -tz, nz = tx;
        for (const yy of [.45, h - .45]) {
          const ry = ya + (yb - ya) * t + yy;
          for (const s of [-1, 1]) {
            beam(ties, x - tx * .115 + nx * .13, ry - s * .085, z - tz * .115 + nz * .13,
              x + tx * .115 + nx * .13, ry + s * .085, z + tz * .115 + nz * .13, .017, 0xa18c65, 4);
            beam(ties, x + tx * s * .115 - nx * .1, ry, z + tz * s * .115 - nz * .1,
              x + tx * s * .115 + nx * .14, ry, z + tz * s * .115 + nz * .14, .017, 0x8b7754, 4);
          }
        }
      }
    }
    for (const r of [0.45, h - 0.45]) beam(P, ax, ya + r, az, bx, yb + r, bz, 0.06, 0x4e3a28, 4);
  }
}
// 尾根の砦と砦の間：南の肩（下の谷から見える所）に乱杭柵を連ね、その前に篝火を並べる。
// 尾根の背は丸く、背の上の物は谷から隠れるので肩に置く。当たりは付けない（尾根の道と木戸の前は通る）。形は一つにまとめる。
function ridgeLine(rt) {
  const W = rt.world, P = [], order = [...FORTS].sort((a, b) => b.x - a.x);
  let k = 0; const glowG = [];
  for (let i = 0; i < order.length - 1; i++) {
    const a = order[i], b = order[i + 1];
    const x0 = a.x - a.rx - 2.5, x1 = b.x + b.rx + 2.5;
    if (x0 - x1 < 6) continue;
    const n = Math.max(2, Math.round((x0 - x1) / 5)), pts = [];
    for (let j = 0; j <= n; j++) { const x = x0 + (x1 - x0) * (j / n); pts.push([x, ridgeZ(x) + 13 + Math.sin(x * 0.21) * 0.6]); }
    palisadeLine(W, P, pts, 2.1, null);
    // 篝火：柵の前に十二歩ほどおき（谷から火の列に見える大きさ）
    const nf = Math.max(1, Math.round((x0 - x1) / 12));
    for (let j = 1; j <= nf; j++) {
      const x = x0 + (x1 - x0) * (j / (nf + 1)), z = ridgeZ(x) + 14.6;
      kagaribi(P, W, x, z); W.addFire(x, z, { torch: true, size: 1.6, h: 1.55 }); k++;
      // 遠くから点でなく火の玉に見える、炎のまわりの大きな光の暈（十字の板）と、地面の照り返し
      const gy = W.heightAt(x, z);
      for (const ry of [0, Math.PI / 2]) { const q = new THREE.PlaneGeometry(9, 11); q.rotateY(ry); q.translate(x, gy + 2.6, z); glowG.push(q); }
      const pool = new THREE.CircleGeometry(9, 16); pool.rotateX(-Math.PI / 2); pool.translate(x, gy + 0.08, z); glowG.push(pool);
    }
  }
  if (glowG.length) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,236,170,0.95)'); gr.addColorStop(0.18, 'rgba(255,170,70,0.75)'); gr.addColorStop(0.5, 'rgba(255,110,30,0.28)'); gr.addColorStop(1, 'rgba(255,80,20,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const gm = new THREE.Mesh(mergeGeometries(glowG), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, opacity: 1 }));
    glowG.forEach((q) => q.dispose()); gm.renderOrder = 4; gm.frustumCulled = false; rt.scene.add(gm);
  }
  if (P.length) rt.scene.add(mergedMesh(P));
  return k;
}
// 寄せ場の下の杉の林：まっすぐな赤茶の幹と、高い所に暗い葉の塊。足もとに下草。
// 寄せ場への見通し（始めの所から尾根の方）と道は空ける。幹には押し戻しの当たり。
function cedarWood(rt) {
  const W = rt.world, at = new THREE.Object3D(), col = new THREE.Color();
  const trunkG = new THREE.CylinderGeometry(0.2, 0.34, 16, 6); trunkG.translate(0, 8, 0);
  const cones = [];
  for (let k = 0; k < 4; k++) { const c = new THREE.ConeGeometry(1.9 - k * 0.38, 3.2, 7); c.translate(0, 9.5 + k * 2.1, 0); cones.push(c); }
  const crownG = mergeGeometries(cones); cones.forEach((c) => c.dispose());
  const grassParts = [];
  for (let k = 0; k < 5; k++) { const b = new THREE.BoxGeometry(0.05, 0.55, 0.01); b.translate(0, 0.27, 0); b.rotateZ(0.5 - k * 0.25); b.rotateY(k * 1.3); grassParts.push(b); }
  const grassG = mergeGeometries(grassParts); grassParts.forEach((b) => b.dispose());
  const NT = 80, NG = 220;
  // 12/24 クラウド F74（1.11 黒い三角・まとめの照らし・?f74tri=1・既定は切）：夜明けの林の幹と下草（絵の無い暗い色の並べた形）が、日陰の面で
  //   三色とも 16 未満の真っ黒の三角の束に写った（鳶ヶ巣 50 秒・兵以外の真っ黒 12→10 の大半）。株ごとの色の 35% を明るさの下限にする。形・数・描く回数は同じ
  const f74on = () => (typeof location !== 'undefined' && /[?&]f74tri=1/.test(location.search)) || !!globalThis.__apx?.f74tri;   // 12/24：実行時の口も OR（組む時に読む・切の鍵は元の既定と同じ）
  const f74 = (m) => { const k0 = THREE.Material.prototype.onBeforeCompile.toString();
    m.onBeforeCompile = (sh) => { if (f74on()) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `#ifdef USE_COLOR
  outgoingLight = max(outgoingLight, vColor.rgb * 0.35);
#endif
#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => f74on() ? 'f74tobi2' : k0; m.userData.f74 = true; return m; };   // 切の鍵は既定の字のまま（main と同じ）。実行時の口は userData.f74 の印で分ける
  const trunks = new THREE.InstancedMesh(trunkG, f74(new THREE.MeshLambertMaterial({ color: 0xffffff })), NT);
  const kitCrowns = cedarCrowns(W, NT, 1.9, 9.5, 12.65);   // 12/30 b11：冠は本物の杉の形（?k1756cone=1 で円すい）。幹・当たりは同じ
  const crowns = kitCrowns || new THREE.InstancedMesh(crownG, f74(new THREE.MeshLambertMaterial({ color: 0xffffff })), NT);
  const grass = new THREE.InstancedMesh(grassG, f74(new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })), NG);
  const view = [[SPAWN.x, SPAWN.z], [YOSE.x, YOSE.z]];
  const free = (x, z, pad) => distToPolyline(x, z, BYPASS) > 4 + pad && distToPolyline(x, z, DIRECT) > 4 + pad && distToPolyline(x, z, view) > 5 + pad &&
    Math.hypot(x - YOSE.x, z - YOSE.z) > 16 && WATCH.every((w) => Math.hypot(x - w.x, z - w.z) > 7);
  let nt = 0, ng = 0;
  for (let i = 0; nt < NT && i < 600; i++) {
    const a = i * 2.39996, r = 7 + Math.sqrt(i / 600) * 30;
    const x = SPAWN.x + 4 + Math.cos(a) * r, z = SPAWN.z + 10 + Math.sin(a) * r * 0.9;
    if (!free(x, z, 0)) continue;
    const s = 0.8 + 0.35 * Math.abs(Math.sin(i * 3.7)), y = W.heightAt(x, z) - 0.3;
    at.position.set(x, y, z); at.rotation.set(0, i, 0); at.scale.set(s, s * (0.9 + 0.2 * Math.abs(Math.sin(i * 1.3))), s); at.updateMatrix();
    trunks.setMatrixAt(nt, at.matrix); crowns.setMatrixAt(nt, at.matrix);
    col.setHex(i % 3 ? 0x5a3a28 : 0x4a3224); trunks.setColorAt(nt, col);
    if (!kitCrowns) { col.setHex(i % 2 ? 0x1f2c22 : 0x243326); crowns.setColorAt(nt, col); }
    solidCircle(x, z, 0.35 * s);
    nt++;
  }
  for (let i = 0; ng < NG && i < 900; i++) {
    const a = i * 2.39996, r = 2.5 + Math.sqrt(i / 900) * 32;
    const x = SPAWN.x + 4 + Math.cos(a) * r, z = SPAWN.z + 8 + Math.sin(a) * r * 0.9;
    if (!free(x, z, -2.5)) continue;
    const s = 0.7 + 0.6 * Math.abs(Math.sin(i * 5.1));
    at.position.set(x, W.heightAt(x, z) - 0.03, z); at.rotation.set(0, i * 0.7, 0); at.scale.set(s, s, s); at.updateMatrix();
    grass.setMatrixAt(ng, at.matrix);
    col.setHex(i % 3 ? 0x3e4a2c : 0x4a5232); grass.setColorAt(ng, col);
    ng++;
  }
  trunks.count = crowns.count = nt; grass.count = ng;
  if (kitCrowns && crowns.children[0]) crowns.children[0].count = nt;   // 01/01 k2_ki の杉は芯の子が無い
  trunks.castShadow = crowns.castShadow = true;
  if (k2Swap(W, 'sugi', trunks, [crowns])) { rt.scene.add(grass); return; }   // 01/01 T5：共通の木（?k2ki=1）
  rt.scene.add(trunks, crowns, grass);
}
// 高い物見櫓（上に物見の兵）
function tallYagura(W, x, z, H = 7.4, gallery = false) {
  H = lookoutDeckHeight();
  const grp = new THREE.Group();
  if (true) {
    const tower = yagura(W, x, z, { team: 1, mon: 'takeda', height: H, fieldFrame: true, fieldGallery: gallery, fieldDetail: true, fieldLashings: true, barkPosts: true, boarded: false });
    tower.position.set(0, 0, 0); grp.add(tower);
    // 12/25 18:30 クラウド 鳶ヶ巣の一時間の持ち主（台帳 04:25 の未・物差し⑥）：櫓の脇へ寄るとカメラが脚と筋交いの内に入り、太い材が画面を斜めに横切って
    //   本人と柵の中が隠れた。骨組みの櫓はカメラを押し出す当たり（camBlock）にすると四本の脚の間で目が跳ねるので、共通の至近の抜き（camNear・player.js camNearMesh）だけを付け、
    //   カメラと本人の間に入った材を薄く抜く。物見の兵には付けない（?k1225yg=0 で前）
    if (!/[?&]k1225yg=0\b/.test(typeof location !== 'undefined' ? location.search : '')) tower.traverse((o) => { if (o.isMesh) o.userData.camNear = true; });
  } else {
    const P = [];
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) beam(P, sx * 1.55, -0.3, sz * 1.55, sx * 1.15, H, sz * 1.15, 0.13, 0x5a4430, 6);
    // 貫（横木）と筋交い
    for (const yy of [2.2, 4.8]) {
      const w = 1.55 - (0.4 * yy) / H;
      for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [-1, 1, 1, 1], [-1, -1, -1, 1], [1, -1, 1, 1]]) beam(P, ax * w, yy, az * w, bx * w, yy, bz * w, 0.06, 0x5a4430, 4);
    }
    for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [-1, 1, 1, 1], [-1, -1, -1, 1], [1, -1, 1, 1]]) beam(P, ax * 1.45, 0.4, az * 1.45, bx * 1.2, H - 0.8, bz * 1.2, 0.045, 0x4e3a28, 4);
    box(P, 3.2, 0.16, 3.2, 0, H, 0, 0, 0x6b5238);
    // 板の囲い（梯子の口だけ半分）
    box(P, 3.2, 1.0, 0.07, 0, H + 0.55, -1.58, 0, 0x6e5a40);
    box(P, 0.07, 1.0, 3.2, -1.58, H + 0.55, 0, 0, 0x6e5a40);
    box(P, 0.07, 1.0, 3.2, 1.58, H + 0.55, 0, 0, 0x6e5a40);
    box(P, 1.6, 1.0, 0.07, -0.8, H + 0.55, 1.58, 0, 0x6e5a40);
    // 屋根を支える柱と、板葺きの寄棟
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) beam(P, sx * 1.45, H, sz * 1.45, sx * 1.45, H + 2.2, sz * 1.45, 0.06, 0x5a4430, 4);
    const roof = new THREE.ConeGeometry(2.7, 1.3, 4); roof.rotateY(Math.PI / 4); roof.translate(0, H + 2.8, 0); P.push(paint(roof, 0x4a3e30));
    // 梯子
    for (const lx of [0.45, 0.95]) beam(P, lx, 0, 2.3, lx, H, 1.6, 0.04, 0x5a4430, 4);
    for (let r = 0; r < 11; r++) { const t = (r + 0.5) / 11; box(P, 0.55, 0.05, 0.06, 0.7, t * H, 2.3 - 0.7 * t, 0, 0x6b5238); }
    grp.add(mergedMesh(P));
  }
  grp.position.set(x, W.heightAt(x, z), z);
  // 物見の兵（弓を持って南を見張る）
  const u = {};
  const man = buildModel(u, { armor: 0x3a2622, lace: 0x7a2a1c, hat: 'jingasa', sode: false, pole: false, flag: null, weapon: 'bow', skin: 0xa87f5c, horo: 0 });
  u.lookWeapon = 'bow'; poseArms(u);
  if (gallery) {
    // 写真の張り出し床で物見をする。上段中央の梯子口ではなく、東の通路に立つ。
    // 手すりの内に足を置き、弓と視線は柵の外へ向ける。兵の追加はしない。
    man.position.set(1.48, H * .68 + .05, 0);
    man.rotation.y = Math.PI / 2;
  } else man.position.set(0.3, H + 0.08, 0.6);
  man.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  grp.add(man);
  grp.userData.lookout = man;
  grp.userData.H = H;
  return grp;
}
// 竹束：青竹を束ね、縄で二か所を縛る（弓・鉄砲の楯）
function takataba(P, W, x, z, k) {
  const y = W.heightAt(x, z);
  for (let i = 0; i < 8; i++) {
    const a = (i / 7) * Math.PI * 2, rr = i === 7 ? 0 : 0.2;
    const c = new THREE.CylinderGeometry(0.06, 0.065, 2.0, 5, 1, true); c.translate(x + Math.cos(a) * rr, y + 0.95, z + Math.sin(a) * rr); P.push(paint(c, vary(0x7e7c44, k * 8 + i)));
  }
  for (const yy of [0.5, 1.5]) { const b = new THREE.CylinderGeometry(0.29, 0.29, 0.07, 8, 1, true); b.translate(x, y + yy, z); P.push(paint(b, 0x4a3a22)); }
}
// 篝火の台：三本の脚に鉄の籠
function kagaribi(P, W, x, z) {
  const y = W.heightAt(x, z);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; beam(P, x + Math.cos(a) * 0.45, y, z + Math.sin(a) * 0.45, x, y + 1.35, z, 0.035, 0x2e2620, 4); }
  const c = new THREE.CylinderGeometry(0.28, 0.18, 0.3, 7, 1, true); c.translate(x, y + 1.45, z); P.push(paint(c, 0x1e1c1a));
}

// この戦だけの据え物。共有の竹束・平盾を複製描画し、遠い竹束は四角い束に戻す。
let FAR_TABA = null, FIELD_SHIELD = null;
// 写真の置楯の褪せた木肌と、土に接する裾の黒ずみ。共有の楯は変えず、形を一度だけ複製する。
function fieldShieldGeo() {
  if (FIELD_SHIELD) return FIELD_SHIELD;
  // 根元に分割のある黄木地の楯を使い、泥色を板の上まで補間させない。
  // 黒い二本の横帯・裏桟・控え・傷は残す。共有の形や材質へは書き込まない。
  FIELD_SHIELD = hiraTateGeo('field', true).clone();
  const p = FIELD_SHIELD.attributes.position, colors = FIELD_SHIELD.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const fade = sm((p.getY(i) - .4) / 1.2);
    colors.setXYZ(i, colors.getX(i) * (1 + fade * .08),
      colors.getY(i) * (1 + fade * .09), colors.getZ(i) * (1 + fade * .06));
  }
  colors.needsUpdate = true;
  return FIELD_SHIELD;
}
function fieldScreens(rt, bamboo, shields) {
  const W = rt.world, matrix = new THREE.Matrix4(), turn = new THREE.Matrix4();
  const instances = (geo, mat, points, shadow, feet = []) => {
    const mesh = new THREE.InstancedMesh(geo, mat, points.length);
    points.forEach(([x, z, rot = 0], i) => {
      // 斜面でも竹束の控えと置楯の琵琶枝を土へ埋めない。同じ足場を設置時だけ調べる。
      const c = Math.cos(rot), s = Math.sin(rot);
      let y = W.heightAt(x, z);
      for (const [fx, fz, fy] of feet) y = Math.max(y,
        W.heightAt(x + fx * c + fz * s, z - fx * s + fz * c) - fy);
      matrix.makeTranslation(x, y, z); turn.makeRotationY(rot);
      matrix.multiply(turn); mesh.setMatrixAt(i, matrix);
    });
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    return mesh;
  };
  if (bamboo.length) {
    if (!FAR_TABA) {
      const P = [];
      for (let i = 0; i < 4; i++) {
        box(P, .4, 1.76, .34, (i - 1.5) * .46, .88, 0, 0, 0x888b4b);
        for (const y of [.27, .84, 1.43]) box(P, .43, .065, .38, (i - 1.5) * .46, y, 0, 0, 0xb6a071);
      }
      // 遠景でも背面の三角の控えを残す。近景の竹束と同じ足位置・横桟。
      for (const y of [.3, 1.4]) box(P, 1.85, .075, .09, 0, y, .25, 0, 0x72644d);
      for (const x of [-.69, .69]) beam(P, x, -.008, 1.34, x, 1.248, .24, .04, 0x72644d);
      FAR_TABA = mergeGeometries(P); P.forEach(g => g.dispose());
    }
    const feet = [[-.9, -.15, 0], [.9, -.15, 0], [-.69, 1.34, -.008], [.69, 1.34, -.008]];
    const lod = new THREE.LOD();
    // 写真の細竹を詰めた束は近景だけ。中距離は七本、遠景は従来の角形へ戻す。
    // 四束の幅・三段の縄・控えの足位置は全段でそろえる。
    lod.addLevel(instances(tabaGeo(false, false, false, true), tabaMat(), bamboo, true, feet), 0);
    lod.addLevel(instances(tabaGeo(), tabaMat(), bamboo, false, feet), 38);
    lod.addLevel(instances(FAR_TABA, tabaMat(), bamboo, false, feet), 75);
    // 結合した世界座標の中心で距離を測る。頂点と当たりの場所は動かさない。
    const cx = bamboo.reduce((sum, p) => sum + p[0], 0) / bamboo.length;
    const cz = bamboo.reduce((sum, p) => sum + p[1], 0) / bamboo.length, cy = W.heightAt(cx, cz);
    lod.position.set(cx, cy, cz); lod.levels.forEach(level => level.object.position.set(-cx, -cy, -cz));
    // K365 クラウド36（全戦の測り直し・鳶ヶ巣 135〜144 秒）：竹束のすぐ後ろでカメラが止まり、束ごしに本人が八秒隠れた。
    //   竹束を目線の当たりにし、束の手前へ寄せる（形・材質・体の当たりは変えない）
    lod.levels.forEach(level => { level.object.userData.camBlock = true; });
    rt.scene.add(lod);
  }
  if (shields.length) {
    const tate = instances(fieldShieldGeo(), woodMat(), shields, true, [[-.27, 0, 0], [.27, 0, 0], [0, -.64, -.02]]);
    tate.userData.camBlock = true;   // 置楯も竹束と同じく目線の当たりに（K365）
    rt.scene.add(tate);
  }
}

// 有海村の囲み陣。馬防柵は山砦に増設せず、谷の控えの両翼へ置く。
function valleyCamp(rt) {
  const W = rt.world, P = [], ties = [], bamboo = [], shields = [];
  // 1/2 07:00 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot 0352 合流の段 663秒★★「進めない」(-75,-107)→(-76,-90)・12/28 1250 の (-84,-99) も同じ）：
  //   谷の陣の幕は南だけ六m の口で、合流の段に陣の北の裏や幕の内へ回った本人が、南の侍大将・波へ真っすぐ歩くと北の布・南の布の脇に当たって止まった。
  //   北（陣の裏＝有海村の奥へ抜ける道）にも八m の口を開け、南の口も八m に広げる（布の数と束は同じ＝描く回数は増えない・?k0102vn=0 で前・紙 docs/specs/tobinosu_vn_0102.md）
  const K0102VN = !(typeof location !== 'undefined' && /[?&]k0102vn=0(&|$)/.test(location.search));
  rt.scene.add(jinmaku(W, -78, -102, 14, 8, K0102VN ? 8 : 6, { mon: 'takeda', solid: 'player', contour: true, ...(K0102VN ? { gapNorth: 8 } : {}) }));
  for (const side of [-1, 1]) {
    const ax = -78 + side * 10, bx = -78 + side * 19, z = -97;
    for (let i = 0; i <= 6; i++) {
      const x = ax + (bx - ax) * i / 6, y = W.heightAt(x, z);
      beam(P, x, y - .2, z, x, y + 2.1, z, .09, 0x71604a);
      if (i % 2 === 0) beam(P, x, W.heightAt(x, z - 1.3), z - 1.3, x, y + 1.45, z, .055, 0x60513e);
      // 切り口は木肌より明るく、下端は土で暗くする。杭の天端を開いた筒にしない。
      const end = new THREE.CircleGeometry(.0765, 5); end.rotateX(-Math.PI / 2);
      end.translate(x, y + 2.101, z); P.push(paint(end, vary(0x9a8866, i)));
      beam(P, x, y - .16, z, x, y + .2, z, .092, 0x514936);
      for (const yy of [.55, 1.15, 1.75]) {
        // 横木との仕口を角材で覆わず、二巻きの藁縄と正面の締め縄にする。
        for (const dy of [-.035, .035]) {
          const rope = new THREE.CylinderGeometry(.15, .15, .032, 6, 1, true);
          rope.translate(x, y + yy + dy, z + .04); ties.push(paint(rope, 0x9b8962));
        }
        for (const sd of [-1, 1]) beam(ties,
          x - .09, y + yy - sd * .09, z + .174,
          x + .09, y + yy + sd * .09, z + .174, .016, 0x897653, 4);
      }
    }
    // 横木は杭ごとに継ぐ。各杭の地面と同じ高さを通し、縄から浮かせない。
    for (let i = 0; i < 6; i++) {
      const x0 = ax + (bx - ax) * i / 6, x1 = ax + (bx - ax) * (i + 1) / 6;
      const y0 = W.heightAt(x0, z), y1 = W.heightAt(x1, z);
      for (const yy of [.55, 1.15, 1.75]) beam(P, x0, y0 + yy, z + .1, x1, y1 + yy, z + .1, .065, vary(0x79674e, Math.floor(i / 2)));
    }
    for (let i = 0; i < 3; i++) bamboo.push([-78 + side * (9 + i * 1.9), -100, Math.PI]);
    // 板塀のようにつなげず、写真の二枚一組の置楯を間隔を空けて据える。
    for (let i = 0; i < 8; i++) shields.push([-78 + side * (4 + Math.floor(i / 2) * 1.5 + (i % 2) * .54), -96.5, 0]);
    for (let i = 0; i < 4; i++) rt.scene.add(nobori(W, -78 + side * (9 + i * 2.1), -107, 'takeda', 5.5));
  }
  fieldScreens(rt, bamboo, shields);
  nearLashings(rt, ties, -78, -97);
  rt.scene.add(mergedMesh(P));
}

// 長篠城の正面だけ板塀と板葺きの木戸にする。山砦の乱杭柵や共有の城部品は変えない。
function castleFront(rt) {
  const W = rt.world, fine = [], coarse = [];
  // 写真の板塀は薄い板屋根で天端を覆う。棟から両軒へ流し、板の隙間と褪せは近景だけ。
  // 二つの斜面を同じ結合形へ入れるので、塀一枚ごとの描画は増やさない。
  const coping = (P, x0, x1, y0, y1, seed) => {
    const detailed = P === fine, width = x1 - x0;
    for (const side of [-1, 1]) {
      const g = new THREE.BoxGeometry(width - (detailed ? .008 : 0), .055, .52);
      g.rotateX(side * .4);
      const p = g.attributes.position;
      for (let v = 0; v < p.count; v++) p.setY(v, p.getY(v) +
        (p.getX(v) / width + .5) * (y1 - y0));
      g.computeVertexNormals();
      g.translate((x0 + x1) / 2, y0 + 2.15, -158 + side * .24);
      P.push(paint(g, detailed ? vary(0x85765d, seed + (side > 0 ? 0 : 7)) : 0x85765d));
    }
  };
  for (const [ax, bx] of [[-124, -99], [-91, -64]]) {
    const n = Math.ceil((bx - ax) / .38), step = (bx - ax) / n;
    for (let i = 0; i < n; i++) {
      const x = ax + (i + .5) * step, y = W.heightAt(x, -158);
      const bottom = .035 * (i % 3);
      // 写真の板塀は天端が揃い、根元だけが雨泥で暗い。細い隙間で板の厚みを見せる。
      box(fine, step - .009, 2.1 - bottom, .09, x, y + (2.1 + bottom) / 2, -158, 0, vary(0x7b7060, i));
      box(fine, step - .012, .26, .006, x, y + .16 + bottom, -157.952, 0, vary(0x514b3d, i));
      coping(fine, ax + i * step, ax + (i + 1) * step,
        W.heightAt(ax + i * step, -158), W.heightAt(ax + (i + 1) * step, -158), i);
      if (i % 5 === 0 || i === n - 1) {
        beam(fine, x, y - .2, -158.08, x, y + 2.24, -158.08, .085, 0x625642);
      }
    }
    // 横桟と笠木は地形の折れに追従。遠景は板の分割を省き、同じ高さの塀へ戻す。
    const spans = Math.ceil((bx - ax) / 2);
    for (let i = 0; i < spans; i++) {
      const x0 = ax + (bx - ax) * i / spans, x1 = ax + (bx - ax) * (i + 1) / spans;
      const y0 = W.heightAt(x0, -158), y1 = W.heightAt(x1, -158);
      for (const yy of [.45, 1.65, 2.13]) beam(fine, x0, y0 + yy, -158.09, x1, y1 + yy, -158.09,
        yy > 2 ? .075 : .05, 0x5e5342, 4);
      const g = new THREE.BoxGeometry(x1 - x0, 2.1, .1), p = g.attributes.position;
      for (let v = 0; v < p.count; v++) p.setY(v, p.getY(v) +
        (p.getX(v) / (x1 - x0) + .5) * (y1 - y0));
      g.translate((x0 + x1) / 2, y0 + 1.05, -158); coarse.push(paint(g, 0x796d5b));
      coping(coarse, x0, x1, y0, y1, i);
      // 棟押さえは遠景にも残す。柱頭と笠木が屋根の下を支える高さにそろえる。
      for (const P of [fine, coarse]) beam(P, x0, y0 + 2.27, -158,
        x1, y1 + 2.27, -158, .045, 0x5e5342, 4);
    }
  }
  const y = W.heightAt(-95, -158);
  for (const P of [fine, coarse]) {
    // 開口八メートルは保つ。石垣や瓦を足さず、控え柱で薄い切妻の板屋根を支える。
    for (const x of [-99, -91]) {
      for (const z of [-158.65, -157.35]) beam(P, x, W.heightAt(x, z) - .2, z, x, y + 3.3, z, .14, 0x62513e);
      beam(P, x, y + 3.15, -159.05, x, y + 3.15, -156.95, .12, 0x71604a);
    }
    beam(P, -100, y + 3.1, -158, -90, y + 3.1, -158, .14, 0x71604a);
    for (const side of [-1, 1]) {
      const n = P === fine ? 22 : 1, width = 10 / n;
      for (let i = 0; i < n; i++) {
        const roof = new THREE.BoxGeometry(width - (P === fine ? .009 : 0), .09, 1.48);
        roof.rotateX(side * .45);
        roof.translate(-100 + (i + .5) * width, y + 3.51, -158 + side * .64);
        P.push(paint(roof, P === fine ? vary(0x81735b, i + (side > 0 ? 0 : 7)) : 0x81735b));
      }
      beam(P, -100.1, y + 3.28, -158 + side * 1.25, -89.9, y + 3.28, -158 + side * 1.25, .055, 0x5d513e);
    }
    beam(P, -100.1, y + 3.88, -158, -89.9, y + 3.88, -158, .085, 0x5d513e);
  }
  const lod = new THREE.LOD();
  lod.position.set(-94, y, -158);
  for (const [P, distance] of [[fine, 0], [coarse, 70]]) {
    const mesh = mergedMesh(P, 94, -y, 158);
    mesh.userData.camBlock = true;
    mesh.castShadow = distance === 0;
    lod.addLevel(mesh, distance);
  }
  rt.scene.add(lod);
}

// 砦を建てる：柵（当たりあり）・木戸・蔀・逆茂木・乱杭・竹束・櫓・小屋・俵・篝火・旗
function buildFort(rt, f) {
  const W = rt.world;
  addSite(rt, 'fort', f.x, f.z);
  const P = [], high = true;
  const ring = (a, out = 0) => [f.x + Math.sin(a) * (f.rx + out), f.z + Math.cos(a) * (f.rz + out)];
  const arc = (a0, a1) => { const n = Math.max(2, Math.ceil(((a1 - a0) * f.r) / 3.5)); return Array.from({ length: n + 1 }, (_, i) => ring(a0 + ((a1 - a0) * i) / n)); };
  const east = arc(f.ga, Math.PI - f.gb), west = arc(Math.PI + f.gb, Math.PI * 2 - f.ga);
  // 蔀の柵：虎口の内に立て、side の側だけ通れる
  const hw = f.rx * Math.sqrt(Math.max(0, 1 - ((f.zw - f.z) / f.rz) ** 2));
  const shito = [[f.x - f.side * (hw + 0.3), f.zw], [f.x + f.side * (f.g + 0.8), f.zw]];
  const opt = { team: 1, hp: 99999, segLen: 999, name: '砦の柵', mesh: () => new THREE.Group() };
  f.walls = [...wallLine(rt, east, opt), ...wallLine(rt, west, opt), ...wallLine(rt, shito, opt)];
  // 柵と木戸は別にまとめ、カメラがめり込まないよう当たりを調べる相手にする
  const PP = [], ties = [];
  palisadeLine(W, PP, east, 2.5, ties); palisadeLine(W, PP, west, 2.5, ties); palisadeLine(W, PP, shito, 2.1, ties);
  nearLashings(rt, ties, f.x, f.z);
  // 木戸：太い門柱に冠木と小さな板屋根。扉は合図のあと、味方が破る
  const yg = W.heightAt(f.x, f.zg);
  for (const sx of [-1, 1]) beam(PP, f.x + sx * f.g, yg - 0.5, f.zg, f.x + sx * f.g, yg + 3.5, f.zg, 0.2, 0x5a4430, 7);
  beam(PP, f.x - f.g - 0.7, yg + 3.25, f.zg, f.x + f.g + 0.7, yg + 3.25, f.zg, 0.17, 0x4e3a28, 6);
  for (const sd of [1, -1]) {
    const n = high ? 12 : 1, width = (f.g * 2 + 1.1) / n;
    for (let i = 0; i < n; i++) {
      // 棟から軒へ流れる薄板。継ぎ目と板ごとの褪せを残す。
      const r = new THREE.BoxGeometry(width - (high ? .012 : 0), .08, .8);
      r.rotateX(sd * .5);
      r.translate(f.x - f.g - .55 + (i + .5) * width, yg + 3.58, f.zg + sd * .34);
      PP.push(paint(r, high ? vary(0x796d59, i + (sd > 0 ? 0 : 13)) : 0x4a3e30));
    }
    if (high) beam(PP, f.x - f.g - .62, yg + 3.5, f.zg + sd * .52,
      f.x + f.g + .62, yg + 3.5, f.zg + sd * .52, .045, 0x514738, 4);
  }
  if (high) beam(PP, f.x - f.g - .62, yg + 3.82, f.zg,
    f.x + f.g + .62, yg + 3.82, f.zg, .065, 0x5e503f, 5);
  const pal = mergedMesh(PP);
  pal.userData.camBlock = true;
  rt.scene.add(pal);
  // 木戸の外の篝火の台（火は setup で灯す）
  for (const sx of [-1, 1]) kagaribi(P, W, f.x + sx * (f.g + 0.9), f.zg + 1.2);
  f.doors = [-1, 1].map((sx) => {
    const L = [];
    const width = f.g - .12;
    if (high) {
      // 一枚の面だった扉を縦板に分ける。下端は泥と雨で黒ずむ。
      const n = Math.ceil(width / .3), step = width / n;
      for (let i = 0; i < n; i++) {
        const x = -sx * width / 2 - width / 2 + (i + .5) * step;
        box(L, step - .009, 2.5, .1, x, 1.3, 0, 0, vary(0x7a6a52, i + (sx > 0 ? 5 : 0)));
        for (const side of [-1, 1]) box(L, step - .012, .22 + (i % 3) * .045, .005,
          x, .16, side * .052, 0, vary(0x504735, i));
      }
    } else box(L, width, 2.5, .1, -sx * width / 2, 1.3, 0, 0, 0x6e5438);
    for (const yy of [0.5, 1.3, 2.1]) box(L, f.g - 0.2, 0.12, 0.08, (-sx * (f.g - 0.12)) / 2, yy, -0.08, 0, 0x4e3a28);
    const m = mergedMesh(L, f.x + sx * (f.g - 0.05), yg - 0.05, f.zg);
    rt.scene.add(m);
    return m;
  });
  f.gate = rt.army.addStruct({ seg: [f.x - f.g, f.zg, f.x + f.g, f.zg], nx: 0, nz: 1, hp: 240, maxHp: 240, team: 1, name: `${f.name}の木戸`, gate: true, fort: f });
  // 逆茂木：堀の外の縁に、尖った枝を外へ向けて並べる（土橋の前は空ける）
  const sw = 8.8;
  for (let a = 0, k = 0; a < Math.PI * 2; a += 2.3 / (f.r + sw), k++) {
    const aa = Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI);
    if (aa < f.ga + 0.3 || aa > Math.PI - f.gb - 0.25) continue;
    const [x, z] = ring(a, sw), y = W.heightAt(x, z);
    const tx = Math.cos(a), tz = -Math.sin(a), nx = Math.sin(a), nz = Math.cos(a);
    beam(P, x - tx * 1.1, y + 0.25, z - tz * 1.1, x + tx * 1.1, y + 0.3, z + tz * 1.1, 0.1, 0x4a3a2a, 5);
    for (let b = 0; b < 5; b++) {
      const o = (b - 2) * 0.45, j = ((k * 13 + b * 7) % 10) / 10;
      const bx = x + tx * o, bz = z + tz * o;
      beam(P, bx, y + 0.3, bz, bx + nx * (1.2 + j * 0.5) + tx * (j - 0.5) * 0.5, y + 0.9 + j * 0.5, bz + nz * (1.2 + j * 0.5) + tz * (j - 0.5) * 0.5, 0.035, vary(0x5a4634, k + b), 4);
    }
  }
  // 乱杭：堀の底と切岸に、斜めに打ち込んだ杭（攻め手の側を中心に）
  for (let a = -1.9, k = 0; a < 1.9; a += 1.5 / f.r, k++) {
    if (Math.abs(a) < f.ga + 0.25) continue;
    const off = 3.8 + ((k * 7) % 5) * 0.45;
    const [x, z] = ring(a, off), y = W.heightAt(x, z);
    const lean = ((k * 11) % 7 - 3) * 0.08;
    beam(P, x, y - 0.3, z, x + Math.sin(a) * 0.5 + lean, y + 1.2 + ((k * 5) % 4) * 0.12, z + Math.cos(a) * 0.5, 0.06, vary(0x55432f, k), 4);
  }
  // 竹束：土塁の内、虎口の左右と攻め手の側に
  let tk = 0;
  const bamboo = [], shields = [];
  for (const a of [f.ga + 0.3, f.ga + 0.65, f.ga + 1.0]) for (const s of [-1, 1]) {
    const [x, z] = ring(s * a, -2.3);
    if (high) bamboo.push([x, z, s * a + Math.PI]);
    else takataba(P, W, x, z, tk++);
  }
  if (high) {
    // 虎口を空け、柵の内側に置楯を二枚ずつ据える。組の間は約半歩あける。
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const a = side * (f.ga + .4 + Math.floor(i / 2) * .22 + (i % 2) * .065), [x, z] = ring(a, -1.1);
      shields.push([x, z, a]);
    }
    fieldScreens(rt, bamboo, shields);
  }
  // 篝火（台と火）：枡の隅と曲輪の中
  const fires = [[f.x - f.side * (f.g + 1.6), f.zg - 1.4], [f.x - f.side * 2.5, f.z + 0.5]];
  for (const [x, z] of fires) { kagaribi(P, W, x, z); W.addFire(x, z, { torch: true, h: 1.55 }); }
  rt.scene.add(mergedMesh(P));
  // 物見櫓（火をかける櫓）と、小屋・俵・旗
  f.yx = f.x - f.side * f.rx * 0.5; f.yz = f.z + f.rz * 0.05;
  // 本陣の物見だけ、楯囲いの下に張り出し床と手すりを設ける（写真の井楼）。
  // 南の梯子口は共有の床部品でも開いており、ほかの山砦は簡素な骨組みを保つ。
  f.yagura = tallYagura(W, f.yx, f.yz, f.key === 'tobi' ? 8.4 : 7.4, high && f.key === 'tobi');
  rt.scene.add(f.yagura);
  // 写真の裏方小屋に合わせ、石置きの灰色屋根から押さえ木の茶褐色の板葺きへ。
  // 12/05 09:55 クラウド 鳶ヶ巣の一時間の持ち主（物差し⑥ 300秒の写真）：鳶ヶ巣山ではこの小屋 (-91.2,-46.3) が陣幕 (-102.5〜-91.5, -47〜-39) に二・四m 食い込み、
  //   幕が小屋の板壁を突き抜けて見えた。俵 (-98.4,-48.4) も大将の小屋の南の縁に半分埋まっていた。本陣には大将の小屋と俵二山があるので、鳶ヶ巣山では置かない
  if (f.key !== 'tobi') {
    rt.scene.add(hut(W, f.x + f.side * f.rx * 0.3, f.z - f.rz * 0.45, 5.5, 3.6, 0.1, { roof: 0x5a4c3a, ita: high, boardRoof: high, weatheredBoards: high, minka: !high }));
    rt.scene.add(tawara(W, f.x - f.side * f.rx * 0.15, f.z - f.rz * 0.6, 0.4, 6));
  }
  rt.scene.add(campfire(W, f.x + f.side, f.z - 1.5));
  W.addFire(f.x + f.side, f.z - 1.5);
  // 写真のように同じ紋の幟を両翼で揃える。虎口と井楼の梯子前を空ける。
  // 武田菱四本と風林火山一本の内訳は保ち、後ろの一本は小屋の反対側へ。
  const flags = high
    ? [[1.1, 'takeda'], [1.4, 'takeda'], [-1.1, 'takeda'], [-1.4, 'takeda'], [-f.side * 2.65, 'furin']]
    : [[.62, 'takeda'], [-.62, 'takeda'], [1.7, 'furin'], [-1.7, 'takeda'], [2.7, 'takeda']];
  for (const [a, k] of flags) { const [x, z] = ring(a, high ? -1.5 : -3.2); rt.scene.add(nobori(W, x, z, k, f.key === 'tobi' ? 6 : 5)); }
  if (f.key === 'tobi') {
    // 本陣：陣幕と大将の小屋、もう一つの櫓、兵糧の俵を多めに
    rt.scene.add(jinmaku(W, f.x - 1, f.z - 3, 11, 8, 4, high ? { mon: 'takeda', contour: true } : {}));
    // 12/05 08:00 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0734・0739-2 信長で出陣）：小屋を −0.1 回していたので南東の角 (-94.6,-47.6) が陣幕の北の縁 (z -47) へ寄り、
    //   幕と小屋の間の東の口が〇・五m しか無く人も馬も通れない袋になっていた。打って出た信実が袋から出られず、馬上の殿は口の外 (-95,-48) で四十秒、
    //   また幕の東の脇 (-91,-44) で八十秒止まった。小屋を真っすぐにし奥行きを四→三・四にして、幕との間を一・二m（北の搦手への道も広がる）
    rt.scene.add(hut(W, f.x - f.side * 2, f.z - f.rz * 0.72, 7, 3.4, 0, { roof: 0x5a4c3a, ita: high, boardRoof: high, weatheredBoards: high, minka: !high }));
    rt.scene.add(tawara(W, f.x + f.side * f.rx * 0.55, f.z + 1, -0.3, 6), tawara(W, f.x + f.side * f.rx * 0.5, f.z + 3, 0.5, 5));
    const y2 = tallYagura(W, f.x + f.side * f.rx * 0.6, f.z - f.rz * 0.3, 7.4);
    rt.scene.add(y2);
    for (const [x, z, k] of [[f.x - 5, f.z - 7, 'furin'], [f.x + 3, f.z - 7, 'takeda'], [f.x - 6, f.z + 1, 'takeda'], [f.x + 4, f.z + 1, 'furin']]) rt.scene.add(nobori(W, x, z, k, 6.5));
  }
}
// 木戸が破れた（扉が開いて傾く）
function openGate(rt, f) {
  if (f.gateOpen) return;
  f.gateOpen = true;
  if (rt.flags.fi >= 0 && rt.flags.forts[rt.flags.fi] === f) {
    rt.unzone('hikae'); rt.unmark('hikae');
    // 12/05 クラウド 鳶ヶ巣の持ち主：控え場に据えた酒井の本隊も、木戸が破れたら砦の前（木戸の十二歩前）へ詰める
    const S = rt.flags.sakaiG;
    if (S && S.count && !S.routed) { S.order = 'move'; S.dest = { x: f.x + 5, z: f.z + f.rz + 12 }; S.speed = 3.2; }
  }
  if (f.gate.alive) { f.gate.alive = false; f.gate.hp = 0; }
  f.doors[0].rotation.y = 1.75;
  f.doors[1].rotation.y = -0.95; f.doors[1].rotation.z = 0.28;
}

// 夜明け前の暗さ（兵と旗が見分けられるくらいに、青く明るめ）と、夜明けの色
const LOOK = {
  night: { sky: 0x364054, fog: 0x2f3747, sun: 0xa8b8d8, sunI: 0.58, hs: 0x8a9ab8, hg: 0x2e2e30, hI: 1.5, top: 0x1c2438, glow: 0.08, dir: [0.9, 0.12, -0.3], mount: 0x181c24 },
  dawn: { sky: 0x86808c, fog: 0x76727e, sun: 0xffc48a, sunI: 1.15, hs: 0xa8a4b6, hg: 0x3a3028, hI: 1.0, top: 0x4a5470, glow: 0.2, dir: [1, 0.1, -0.25], mount: 0x2a2826 },
};
function applyLook(rt, key) {
  const W = rt.world;
  rt.flags.look = key;
  if (key === 'morning') {
    W.setTime('day');
    // 朝日はまだ低い
    W.sunOffset.set(90, 45, -25).normalize().multiplyScalar(120);
    W.skyMat.uniforms.sunDir.value.set(90, 45, -25).normalize();
    W.updateEnv();
    return;
  }
  W.setTime('dusk');
  const L = LOOK[key];
  W.scene.background.set(L.sky);
  W.scene.fog.color.set(L.fog);
  W.sun.color.set(L.sun); W.sun.intensity = L.sunI;
  W.hemi.color.set(L.hs); W.hemi.groundColor.set(L.hg); W.hemi.intensity = L.hI; W.baseHemi = L.hI;
  W.sunOffset.set(...L.dir).normalize().multiplyScalar(120);
  const U = W.skyMat.uniforms;
  U.top.value.set(L.top); U.bottom.value.set(L.fog);
  U.sunDir.value.set(...L.dir).normalize(); U.sunCol.value.set(L.sun);
  U.glowK.value = L.glow; U.cover.value = 0.35;
  W.mountMats.forEach((m, k) => { const far = m.color.clone().set(L.mount); m.color.set(L.fog).lerp(far, [0.78, 0.52, 0.3][k]); });
  W.updateEnv();
}

// 砦の中か（k だけ内へ寄せて測る）
const inFort = (p, f, k = 0) => edgeOf(f, p.x, p.z) < -k;
// 蔀の柵の外側（虎口と蔀の間の枡）にいるか
const inCourt = (p, f) => inFort(p, f) && p.z > f.zw - 0.2;
// 砦の外から中へ：木戸の前へ回り、木戸が閉まっていれば破り、枡で横へ折れて曲輪へ
function entryWp(f, p, arrival = 0.6) {
  const dx = p.x - f.x, dz = p.z - f.z;
  if (inCourt(p, f)) {
    // 蔀の向こうへ斜めに進むと柵に当たる。枡の中で脇へ寄せてから曲輪へ入る。
    // 兵の到着幅を丸ごと足すと、小さい砦では曲がり角が外柵の向こうに出る。
    // 蔀の端をよける幅を残し、曲がり角は外柵の内側に収める。
    const ex = f.x + f.side * (f.g + 3 + Math.min(arrival, 0.6));
    return { x: ex, z: Math.abs(p.x - ex) > arrival ? f.zw + 1.2 : f.zw - 3 };
  }
  if (dz > 0 && Math.abs(dx) < f.g * 1.3 && p.z < f.zg + 6) {
    // 木戸の端へ斜めに寄ると柵に引っかかる。外で正面へ寄せてから、中央を通る。
    // 兵の到着幅より少し広く測り、正面へ寄せる途中で止まったままにしない。
    if (Math.abs(dx) > Math.max(0.8, arrival + 0.2)) return { x: f.x, z: f.zg + 2 };
    return { x: f.x, z: f.zg - 2 };
  }
  if (dz < f.rz * 0.3) return { x: f.x + Math.sign(dx || 1) * (f.rx + 11), z: f.z + f.rz * 0.7 };
  const w = { x: f.x + Math.max(-f.g, Math.min(f.g, dx)) * 0.5, z: f.zg + 4 };
  // 12/12 22:25 クラウド 鳶ヶ巣の持ち主（act bot --mobile 足軽 2212 POSLOG_X 390〜550秒）：打って出た信実へ向かう足軽が虎口の東 (-79,-19) から土橋の上へ
  //   真っすぐ向かい、間の空堀に塞がれて百六十秒「速0.2」で止まり、信実は味方討ちになった（本人の手無し）。間に空堀があれば、まず堀の外を回って木戸の正面の十歩下へ
  if (K1212TR && arrival <= 0.6 && Math.abs(dx) > f.g * 1.3 && moatBetween(p, w))   // 兵の道（到着幅1以上）は重さのため今のまま
    return { x: f.x + Math.sign(dx) * f.g, z: f.zg + 10 };
  return w;
}
// 曲輪の中から外へ：蔀の脇を抜けて枡へ、木戸から出る
const LIVE = { forts: null, F: null, stamp: 0 };   // いま遊んでいる戦の砦（木戸・落ち）と flags（退く道が尾根の裏の備を避ける）
// 12/19 06:20 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot 0437 足軽 211秒★「戦う兵が遠景の大軍の中に埋もれる」：敵10人が久間山の裏の備 #3）：
//   描かずの照らし（_t01_farprobe 3秒ごと）で 231秒に「退く者」（K153 で外す兵の隊）十一人が #3＝久間山の裏の備 (-50,-66) の中 (-60,-67)。
//   中山で外された兵が本人から離れる向き（北西）へ走り、尾根の裏の軽い備の箱の中を通っていた。退く武田の兵の行き先が見えている裏の備の箱（縁三歩）に入るなら、
//   箱の近い脇の外へ回す（退く向きはそのまま・数と時刻は同じ）。?k1219fb=0 で前
const K1219FB = !(typeof location !== 'undefined' && /[?&]k1219fb=0/.test(location.search));
// 12/20 01:15 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 0052-2 206秒★「敵の兵 7〜10人が遠景の大軍 #2（中心 -27,-66／-17,-66）の中」）：
//   描かずの照らし（_tobi_far2.mjs）で #2 は中山の裏の備 f_naka（l -16,-65・幅34）。263秒に「退く者」九人が箱の中 (-12〜-19,-60〜-67) を北へ抜けていた。
//   K1219FB は退く先が箱の中の時しか回さず、中山から北の谷へ箱を突っ切る筋は素通りだった。今いる所から退く先までの筋が箱を通るなら、同じく箱の脇の外へ回す。?k1220fc=0 で前
const K1220FC = !(typeof location !== 'undefined' && /[?&]k1220fc=0/.test(location.search));
const K1220FD = !(typeof location !== 'undefined' && /[?&]k1220fd=0/.test(location.search));
const K1220NW = !(typeof location !== 'undefined' && /[?&]k1220nw=0/.test(location.search));
function segBox(ax, az, bx, bz, cx, cz, hw, hd) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  for (const [p, q] of [[-dx, ax - (cx - hw)], [dx, cx + hw - ax], [-dz, az - (cz - hd)], [dz, cz + hd - az]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return t0 <= t1;
}
// 1/2 09:20 UTC クラウド 鳶ヶ巣の一時間の持ち主（K0102BB の重さの帳 gate ✕：交互 一コマ中央 223.2／旧 189.5・+18%）：
//   武田の兵の moveWay ごと（一兵・一コマごと）に V.vis の全部を回し、一つずつ id の正規表現を当てていた。見えている裏の備の箱（f_・多くて五つ）を
//   一コマに一度だけ拾い（LIVE.stamp・入れ物は使い回し＝毎コマ new しない）、兵ごとの当たりはその短い表だけを見る（中身・回り先は同じ）
function liveBoxes() {
  const V = LIVE.F?.depth;
  if (!V || !V.vis) return null;
  const L = LIVE._bx || (LIVE._bx = { s: -1, n: 0, a: [] });
  if (L.s === LIVE.stamp) return L;
  L.s = LIVE.stamp; L.n = 0;
  for (const [sn, v] of V.vis) {
    if (!v || !v.g || !v.g.visible || !/^f_/.test(sn.o?.id || sn.id || '')) continue;
    const b = L.a[L.n] || (L.a[L.n] = { v: null, cx: 0, cz: 0, hw: 0, hd: 0 });
    b.v = v; b.cx = v.lx ?? sn.x; b.cz = v.lz ?? sn.z; b.hw = v.wide * 0.5 + 3; b.hd = Math.max(6, v.wide * 0.35) * 0.5 + 3;
    L.n++;
  }
  return L;
}
function backBoxWay(u, want) {
  if (u.team !== 1) return want;
  const L = liveBoxes();
  if (!L) return want;
  for (let i = 0; i < L.n; i++) {
    const { v, cx, cz, hw, hd } = L.a[i];
    const inBox = Math.abs(want.x - cx) <= hw && Math.abs(want.z - cz) <= hd;
    if (!inBox && !(K1220FC && segBox(u.pos.x, u.pos.z, want.x, want.z, cx, cz, hw, hd))) continue;
    const q = u._k1219fb || (u._k1219fb = { x: 0, z: 0 });
    q.x = cx + (u.pos.x < cx ? -1 : 1) * (hw + 1.5);
    // 12/20 04:30 UTC K1220FD：回り先が隣の裏の備の箱（久間山の裏 f_kuma 幅31 と細い箱が重なる）の中に落ち、退く者・備の兵が x -36〜-38 の箱の中に溜まった。
    //   回り先は退く向き（行き先の側）の脇に揃え（箱ごとに左右が入れ替わって行き来しない）、それが別の見えている箱の中なら同じ向きにその箱の外まで寄せる（?k1220fd=0 で前）
    if (K1220FD) { const wdx = want.x - u.pos.x, s = Math.abs(wdx) > 1 ? Math.sign(wdx) : (u.pos.x < cx ? -1 : 1); q.x = cx + s * (hw + 1.5); for (let k = 0; k < 3; k++) { let moved = false; for (let j = 0; j < L.n; j++) {
      const b2 = L.a[j]; if (b2.v === v) continue;
      const cx2 = b2.cx, cz2 = b2.cz, hw2 = b2.hw, hd2 = b2.hd;
      if (Math.abs(q.x - cx2) <= hw2 && Math.abs((K1220FC && Math.abs(u.pos.x - cx) <= hw ? u.pos.z : want.z) - cz2) <= hd2) { q.x = cx2 + s * (hw2 + 1.5); moved = true; }
    } if (!moved) break; } }
    // 12/20 K1220FC：箱の幅の内（南北の筋）にいる間は、まず真横へ出てから回る（斜めに向かうと箱の角を切る）
    q.z = K1220FC && Math.abs(u.pos.x - cx) <= hw ? u.pos.z : want.z;
    return q;
  }
  return want;
}
const K0102BB = !/[?&]k0102bb=0(&|$)/.test(globalThis.location?.search || '');   // 1/2：寄せる武田の兵も裏の備の箱を突っ切らない
function crossBoxWay(u, want) {
  const L = liveBoxes();
  if (!L || !L.n) return want;
  for (let i = 0; i < L.n; i++) {
    const b = L.a[i];
    if (Math.abs(want.x - b.cx) <= b.hw && Math.abs(want.z - b.cz) <= b.hd) return want;   // 行き先が箱の中（本人が箱の内）なら回さない
  }
  return backBoxWay(u, want);
}
const K1219TW2 = !(typeof location !== 'undefined' && /[?&]k1219tw2=0/.test(location.search));   // 12/19 23:46：足軽の bot が鳶ヶ巣山へ一人で入らない
const K1219UE = !(typeof location !== 'undefined' && /[?&]k1219ue=0/.test(location.search));   // 12/19 23:58：曲輪の内から裏の外の敵へ寄れない時は木戸から出る
const K1226IG = !(typeof location !== 'undefined' && /[?&]k1226ig=0/.test(location.search));   // 12/26：届く間合いの討てない相手の覚えを相手ごとに
const K1226BB = !(typeof location !== 'undefined' && /[?&]k1226bb=0/.test(location.search));   // 12/26：目を覚ました備の兵の hold の持ち場を裏の備の箱の外へ
const K1223TB = !(typeof location !== 'undefined' && /[?&]k1223tb=0/.test(location.search));   // 12/23：姥ヶ懐の小屋の東の角で止まらない
const K1224RS = !(typeof location !== 'undefined' && /[?&]k1224rs=0/.test(location.search));   // 12/24：合流の段で城兵が南なら枡から表の木戸へ出る
const K1224FB = !(typeof location !== 'undefined' && /[?&]k1224fb=0/.test(location.search));   // 12/24：遠い兵が置き物の箱に塞がれ続けたら端の道・横の空きへ
// 12/24 06:50 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 0607 足軽 632秒 relief★「後続の槍組の一人が鳶ヶ巣山の曲輪の北 (-90,-50) 行き先のまま
//   二十秒止まる・態[遠止箱]」）：共通の K108BOX は四秒ごとに柵の口・置き物の端の道を一度探すだけで、大将の小屋・俵・幕の詰んだ北の裏では道が見つからない。
//   三木・大坂と同じく、遠い兵が置き物の箱に塞がれ続けたら端の道を探し、十秒たっても道が無ければ、行き先の側の三m 内の空いた歩ける所へ一歩ずらす
//   （本人の三十m の外だけ。数・強さ・行き先は同じ。?k1224fb=0 で前）
const TB_BOX0 = new WeakMap();   // 遠い兵ごとの「箱に塞がれ始めた時」（兵の字を増やさない）
function tobiFarBoxWay(rt) {
  const F = rt.flags, P = rt.player?.u, A = rt.army;
  if (!K1224FB || !P || F._tbFbT > rt.t || !A.solidGap) return;
  F._tbFbT = rt.t + 2;
  const gs = A.groups;
  for (let gi = 0; gi < gs.length; gi++) {
    const g = gs[gi];
    if (g.civ || g.routed || g.stay || !/^(attack|move|path)$/.test(g.order)) continue;
    for (let i = 0; i < g.units.length; i++) {
      const u = g.units[i];
      if (!u.alive || u.gone || u.isPlayer || !u.qualityAbstract || (u._farWhy !== '箱' && u._farWhy !== '箱内') || !u._farWant) { TB_BOX0.delete(u); continue; }
      const b0 = TB_BOX0.get(u);
      if (!b0) { TB_BOX0.set(u, rt.t); continue; }
      const held = rt.t - b0;
      if (held < 4) continue;
      const W = u._farWant;
      const way = u._farGap || (u._farGap = { x: u.pos.x, z: u.pos.z, t: 0, wp: null, wpT: 0, wpSolid: null });
      if (!way.wp && !(A.fenceGap && A.fenceGap(u, W, way))) A.solidGap(u, W, way);
      if (way.wp && held < 10) continue;
      if (held < 10 || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 30) continue;
      const dx = W.x - u.pos.x, dz = W.z - u.pos.z, l = Math.hypot(dx, dz) || 1, a0 = Math.atan2(dz, dx);
      let best = null, bd = 1e9;
      for (let r = 1; r <= 3; r++) for (let k = 0; k < 8; k++) {
        const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 4, x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r;
        if (!rt.world.walkable(x, z) || A.solidBlocked(u, x, z) || A.wallBetween(u.pos, -1, { x, y: u.pos.y, z })) continue;
        const d = Math.hypot(W.x - x, W.z - z) + r * 0.3;
        if (d < bd) { bd = d; best = { x, z }; }
      }
      if (best && bd < l + 2) { u.pos.x = best.x; u.pos.z = best.z; u.pos.y = rt.world.heightAt(best.x, best.z); u._cpx = best.x; u._cpz = best.z; way.wp = null; }
      TB_BOX0.set(u, rt.t - 6);
    }
  }
}
const K1219UB = !(typeof location !== 'undefined' && /[?&]k1219ub=0/.test(location.search));
const K1219NH = !(typeof location !== 'undefined' && /[?&]k1219nh=0/.test(location.search));   // 12/19 殿の版：信実と旗本の刃は殿に三割五分
function exitWp(f, p) {
  const ex = f.x + f.side * (f.g + 2.6);
  // 11/18 クラウド kaito2（16:46 act bot）：曲輪の北の小屋（下の砦の飾りの hut・5.5×3.6）が抜け道の筋に掛かり、北にいた兵が小屋の角へ真っすぐ歩いて止まった（姥ヶ懐 66,-40）。小屋の脇を回る
  if (f.key !== 'tobi') {
    const hx = f.x + f.side * f.rx * 0.3, hz = f.z - f.rz * 0.45, rel = f.side * (p.x - hx);
    if (p.z < hz + 1.8 && p.z > f.z - f.rz - 1) {
      // 11/18 クラウド kaito2（20:31 POSLOG）：小屋の脇の外から真っすぐ南へ出る筋に兵糧の俵（当たり 1.1×1.8）があり、三の槍組の一人が姥ヶ懐の俵の角 (65,-40) に百四十秒止まった。
      //   俵の北にいれば、まず俵の小屋と逆の脇へ寄ってから南へ
      const tx = f.x - f.side * f.rx * 0.15, tz = f.z - f.rz * 0.6;
      // 11/19 クラウド kaito2（act bot 0256 POSLOG 202〜380秒）：馬上の殿が中山の俵の北 (-19,-46) で百八十秒止まった＝寄せ先 (-19.4) が着きの幅 0.8 の内で「着いた」のに、俵の筋（1.7）の内のまま。寄せ先を筋の外 2.6 へ
      // 12/19 22:10 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 2147 足軽 202秒★★「進めない」：姥ヶ懐の北の塀の際 (65,-43) から寄せ先 (62,-43) へ）：
      //   塀の際にいると、俵の脇への寄せ先が塀の曲がりの外になり、塀に当たって止まった。寄せ先は塀の内へ二歩半（俵の北の際より外）に置く（?k1219ub=0 で前）
      if (Math.abs(p.x - tx) < 1.7 && p.z < tz + 1.2) return { x: tx - f.side * 2.6, z: K1219UB ? Math.max(p.z, f.z - f.rz + 2.5) : p.z };
      // 12/23 01:40 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 0130 殿 107〜1080秒★★×17「進めない」：姥ヶ懐の小屋の北東の角 (72,-40) から寄せ先 (63,-40) へ）：
      //   小屋は 0.1 回して据えてあり、東の端の北の角が寄せ先の筋（小屋の北の際から〇・四歩）に掛かって、殿が九百七十秒止まり任務失敗。
      //   小屋の東の際（rel 2.4〜3.2）にいれば東へ半歩離れながら南へ、北を回る筋は小屋から〇・九歩離す（?k1223tb=0 で前）
      if (K1223TB && rel > 2.4 && rel <= 3.2) return { x: hx + f.side * 4, z: hz + 3 };
      if (rel > 3.2 || rel < -3.6) return { x: p.x, z: hz + 3 };   // 小屋の脇の外：そのまま南へ
      return { x: tx - f.side * 1.9, z: Math.min(p.z, hz - (K1223TB ? 2.7 : 2.2)) };   // 小屋の北：内側（曲輪の中ほど）の脇へ（俵のさらに外）
    }
  }
  // 11/28 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0757 POSLOG）：寄せ先は兵ごとにずらされ（exact）、二の槍組の一人が蔀の端の外 (-9.4,-36.7) の
  //   ずれた寄せ先に着いたのに、ex から一・六歩離れているので「まだ端へ寄れていない」と見なされ、中山の曲輪に百秒余り立ち続けた。
  //   蔀の端（ex）より外の側にいれば、もう脇を抜けているので北の枡へ
  if (p.z < f.zw - 0.2) return f.side * (p.x - ex) < -1.2 ? { x: ex, z: f.zw - 2 } : { x: ex, z: f.zw + 1.6 };
  // 11/18 クラウド kaito2（20:03 POSLOG）：枡の中の脇（木戸の柱の内側 62.9,-26.6）から木戸の外へ斜めに出ようとして、別の手の一人が姥ヶ懐の木戸の柱に当たり百八十秒止まった。
  //   入る時（entryWp）と同じく、まず枡の中で木戸の真ん中へ寄ってから真っすぐ出る
  // 11/18 クラウド kaito2（20:45 act bot）：蔀の際（zw のすぐ外）から真ん中へ寄る行き先が蔀の線の上に落ち、蔀の内へ戻っては横へ出るを繰り返し、
  //   足軽の本人が中山の枡の脇 (-12,-34)〜(-14,-41) で百三十秒行き来し、鳶ヶ巣山の斬り合いに出なかった。行き先は枡の中ほど（蔀から一歩半）より外へ
  if (Math.abs(p.x - f.x) > Math.max(0.8, f.g - 1.2) && p.z < f.zg + 0.5) return { x: f.x, z: Math.max(f.zw + 1.4, Math.min(p.z, f.zg - 1.5)) };
  return { x: f.x, z: f.zg + 3 };
}
// 11/18 クラウド kaito2（19:51 POSLOG）：攻め口の道の返す点は、共通の側（army_think.js・units.js の遠景）で兵ごとに「ひまわりの種」の並び（1.1×√番号 m）に散らされる。
//   木戸から出る・入る通り道の点まで四〜六歩ずらされ、点が曲輪の中に落ちた兵は着いたまま動かなかった（先手の一人が中山の曲輪 (-18,-36) に百六十秒・別の手の一人が姥ヶ懐の口 (63,-27) に三百五十秒）。
//   通り道の点はずらしの分を先に引いて返し、兵がその点そのものへ歩くようにする
function exact(u, w) {
  if (!w || w.isStruct) return w;
  const m = Math.max(0, u.slot || 0) + 1, a = m * 2.39996, r = 1.1 * Math.sqrt(m);
  return { x: w.x - Math.sin(a) * r, z: w.z - Math.cos(a) * r };
}
// 鳶ヶ巣山の崩れた守兵の逃げ道：幕の南を回って東の脇を北へ、小屋の東から搦手の口を抜けて谷へ（11/19 act bot 0701 の直し）
function tobiFleePathOf(T, u) {
  const jx = T.x - 1, jz = T.z - 3, out = [[jx + 6, T.z - T.rz + 0.9], [T.x, T.z - T.rz + 0.5], [T.x, T.z - T.rz - 18]];
  const ux = u.pos.x - jx, uz = u.pos.z - jz;
  u.fleePathIdx = 0;
  u.fleePath = uz < -4.1 || ux > 5.6 ? [[jx + 8.4, Math.min(u.pos.z, jz - 6.8)], ...out] : [[jx, jz + 5.8], [jx + 8.4, jz + 5.8], [jx + 8.4, jz - 6.8], ...out];
  if (uz < -4.1 && ux < 3) u.fleePath.shift();   // 小屋の東の脇より西の北側は、小屋の南の際を東へ
  if (uz < -4.1 && ux < 3) u.fleePath.unshift([jx + 6, jz - 5.2]);
}
function fortRoute(rt, f) {
  const route = fortRoute0(rt, f);
  // 11/28 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0802 POSLOG）：ずらした寄せ先 (-14.5,-31.0) に着いても、次の道の決め（exitWp・entryWp）は
  //   ずらす前の点で測るため、三の槍組の一人が中山の枡 (-13.4,-30.9) で二十秒余り「まだ着かない」まま立ち続けた。
  //   ずらした点の一・二歩内に来たら、その点（の x と z の帯）の間は、ずらす前の点そのものへ歩かせる
  return (u) => {
    // 11/28 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0830・0852 POSLOG）：別の手の最後の一人が、落ちた久間山の蔀の北 (-53.5,-39.9) で
    //   寄せ先の一歩半手前のまま、また中山の南の空堀 (-8.4,-25.3) で鳶ヶ巣山への寄せ先を前に、どちらも速さ0で百秒余り立ち続けた。
    //   八秒で〇・四歩も動けなければ、三秒の間だけ寄せ先の向きへ二歩半（二度目は南の谷の側へ三歩）歩かせて引っかかりを外す
    const S = u._frS || (u._frS = { x: u.pos.x, z: u.pos.z, t: rt.t, n: 0, until: -1, p: null });
    if (S.until > rt.t && S.p) return exact(u, S.p);
    if (Math.abs(u.pos.x - S.x) + Math.abs(u.pos.z - S.z) > 0.4) { S.x = u.pos.x; S.z = u.pos.z; S.t = rt.t; S.n = 0; }
    const w = route(u);
    if (w && !w.isStruct && rt.t - S.t > 8 && Math.hypot(w.x - u.pos.x, w.z - u.pos.z) > 0.8) {
      const dx = w.x - u.pos.x, dz = w.z - u.pos.z, d = Math.hypot(dx, dz);
      S.p = S.n++ % 2 === 0 ? { x: u.pos.x + dx / d * 2.5, z: u.pos.z + dz / d * 2.5 } : { x: u.pos.x, z: u.pos.z + 3 };
      S.until = rt.t + 3; S.t = rt.t; S.x = u.pos.x; S.z = u.pos.z;
      return exact(u, S.p);
    }
    if (!w || !w._way) return w;
    const L = u._wayL;
    const e = exact(u, w);
    // 11/28 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1833 足軽：別の手の最後の一人が落ちた久間山の枡 (-52,-36) に百二十秒「行き先無し／着いて待つ」）：
    //   w をそのまま返すと共通の側（army_think の assault）が兵ごとのずらし s を足し、兵は w+s へ歩く。久間山の枡では w+s から測った出口がまた同じ w になり、
    //   着いたまま同じ点を返し続けて動けなかった。w+s に着いても同じ w なら、ずらしを引いた点を返して w そのものへ歩かせる
    if (L && Math.abs(L.x - w.x) < 0.3 && Math.abs(L.z - w.z) < 1.6) {
      if (Math.hypot(u.pos.x - (2 * w.x - e.x), u.pos.z - (2 * w.z - e.z)) > 1) return w;
      u._wayL = null; u._wayN = { x: w.x, z: w.z };
      return e;
    }
    const N = u._wayN;
    if (Math.hypot(u.pos.x - e.x, u.pos.z - e.z) < 1.2 && !(N && Math.abs(N.x - w.x) < 0.3 && Math.abs(N.z - w.z) < 1.6)) { u._wayL = { x: w.x, z: w.z }; return w; }
    u._wayL = null;
    return e;
  };
}
const way = (w) => { w._way = true; return w; };
// 供回りの道：本人と柵の内外が違えば、今いる砦の木戸から出る・本人のいる砦の木戸から入る。同じ側なら本人のそば
function escortRoute(rt) {
  return (u) => {
    const p = rt.player.u.pos;
    // 11/21 クラウド（act bot 0347 足軽 348秒：合流の段で供回りの侍が鳶ヶ巣山の幕の北の裏 (-99,-48) から表の木戸の筋 (-89,-48) へ向かい二十秒止まった）
    //   → 本人が鳶ヶ巣山の北（搦手の側）の外にいれば、表の木戸でなく本人へ向かわせ、搦手から出る道は moveWay に任せる
    const T = rt.flags.forts?.[4];
    if (T && inFort(u.pos, T, -0.4) && !inFort(p, T, -0.4) && p.z < T.z) return { x: p.x, z: p.z };
    for (const q of rt.flags.forts || []) if (inFort(u.pos, q, -0.4) && !inFort(p, q, -0.4)) return exact(u, way(exitWp(q, u.pos)));
    for (const q of rt.flags.forts || []) if (inFort(p, q, -0.4) && !inFort(u.pos, q, -0.4)) return q.gate.alive ? q.gate : entryWp(q, u.pos, 1.6);
    return { x: p.x, z: p.z };
  };
}
function fortRoute0(rt, f) {
  return (u) => {
    // 前に落とした砦の中にいれば、まずその砦の木戸から出る（柵の内側に張り付いて止まらないように）
    for (const q of rt.flags.forts || []) if (q !== f && inFort(u.pos, q, -0.4)) return way(exitWp(q, u.pos));
    if (inFort(u.pos, f, 0.6) && !inCourt(u.pos, f)) {
      // 曲輪から柵の向こうの敵へ直進させない。届く敵がいなければ、その場で次の下知を待つ。
      // 全員を砦の中心へ寄せると、敵を追えない兵が一点に重なって止まる。
      const e = rt.army.nearestEnemy(u, f.r * 2.2, (o) => !o.fleeing && inFort(o.pos, f) &&
        !inCourt(o.pos, f) && !rt.army.wallBetween(u.pos, -1, o.pos));
      // 11/18 クラウド kaito2：十五人が同じ一人の敵の足元へ寄り、虎口の内で一点に重なった（act bot 106〜111秒・8組）。兵ごとに敵の周りの別の向きから寄る
      // 敵がいなければ、虎口に詰まったまま止まらず、曲輪の中へ兵ごとの持ち場へ散る（act bot 106秒・三の槍組15人が口の内で重なった）
      let a = (u.id * 2.39996) % (Math.PI * 2);
      // 11/28 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1950 足軽 71秒・前の持ち主の 1906 の残り）：手前の四つの砦では、北の持ち場の幾つかが
      //   曲輪の北の小屋（5.5×3.6）と兵糧の俵の上に落ち、二の槍組・三の槍組が姥ヶ懐の小屋と俵の間 (66,-39) で「行き先無し」のまま二十〜九十秒立った。
      //   小屋か俵に掛かる持ち場は、南へ映して曲輪の南の半分に置く
      if (!e) {
        const sx = f.x + Math.sin(a) * f.rx * 0.45, sz = f.z + Math.cos(a) * f.rz * 0.45;
        if (f.key !== 'tobi' && sz < f.z) {
          const hx = f.x + f.side * f.rx * 0.3, hz = f.z - f.rz * 0.45, tx = f.x - f.side * f.rx * 0.15, tz = f.z - f.rz * 0.6;
          if ((Math.abs(sx - hx) < 4 && Math.abs(sz - hz) < 3) || (Math.abs(sx - tx) < 1.6 && Math.abs(sz - tz) < 2)) {
            //   小屋の筋より北にいる者は、まず小屋と俵の脇を回る（抜け道と同じ点）
            if (u.pos.z < hz + 1.8) return exitWp(f, u.pos);
            return { x: sx, z: 2 * f.z - sz };
          }
        }
        return { x: sx, z: sz };
      }
      // 11/18 クラウド kaito2（14:45 POSLOG）：信実の周りを味方が輪に囲み、本人は五歩手前で人の壁に止まり一度も突けず、首は味方討ちになった。
      //   本人が十二歩内なら、信実の本人の側（左右六十度）は空けて寄る
      const pu = rt.player?.u;
      if (e === rt.flags.nobuzane && pu && Math.hypot(pu.pos.x - e.pos.x, pu.pos.z - e.pos.z) < 12) {
        const pa = Math.atan2(pu.pos.x - e.pos.x, pu.pos.z - e.pos.z);
        const da = Math.atan2(Math.sin(a - pa), Math.cos(a - pa));
        if (Math.abs(da) < 1.05) a = pa + Math.sign(da || 1) * (1.05 + Math.abs(da) * 1.9);
      }
      return { x: e.pos.x + Math.sin(a) * 1.3, z: e.pos.z + Math.cos(a) * 1.3 };
    }
    // 閉じた木戸の前では、木戸を打ち破る
    if (f.gate.alive && !inFort(u.pos, f) && Math.abs(u.pos.x - f.x) < f.g + 1.5 && u.pos.z > f.zg && u.pos.z < f.zg + 5) return f.gate;
    return entryWp(f, u.pos, 1.6);   // 入る道は今のまま散らす（一点に寄せると木戸の前で重なる）
  };
}

// 軽い作りの大軍を動かす（夜明けとともに尾根へ寄せていく「別の手」）
function moveHost(rt, h, dt) {
  if (!h.go) return;
  // K285 noFake：空の入れ物は形が無いので、置き場を一度だけ寄せる（本物の備はその置き場に付いて歩く）
  if (noFakeOn(rt.world.def)) { if (!h.sent) { h.sent = true; h.m.moveTo(h.x1, h.z1, h.dur); } return; }
  h.t = Math.min(1, h.t + dt / h.dur);
  const k = h.t * h.t * (3 - 2 * h.t);
  const x = h.x0 + (h.x1 - h.x0) * k, z = h.z0 + (h.z1 - h.z0) * k;
  h.m.position.set(x - h.x0, rt.world.heightAt(x, z) - rt.world.heightAt(h.x0, h.z0), z - h.z0);
}

// 11/22 クラウド 鳶ヶ巣の持ち主（K564）：記憶3GB の携帯（MEM_BUDGET.real＝180）で本物の兵が予算を越えた
//   （mem=3 の描かずの数えで 30秒 221・60秒 204・90秒 197。五つの砦の守兵が始めから全部立ち、別働隊の槍組も揃うため）。根来・天王寺砦と同じ手：
//   三秒ごとに、本人とカメラから百m 外（カメラの後ろは四十m 外）・持ち場で待つ・斬り合っていない組の名の無い徒の兵を遠い組から外す。
//   砦の守兵は一組八人まで残す（まだ攻めない砦の守りは見た目も手応えも残す）・ほかの組は六人まで。名のある将・旗持ち・馬・本人の組は減らさない。記憶の多い端末とパソコンは今まで通り
const _tbMemFw = new THREE.Vector3();
// 11/29 クラウド 鳶ヶ巣の一時間の持ち主（act bot 足軽 0033「斬り合う相手が少なくて退屈・5分で2人」・味方の討ち取り97）：
//   本人が守兵へ寄る間に、横の槍組と鉄砲衆が先に刈り終えていた。本人の十二歩内にいる敵の組だけ、味方の打ち込み（strike の defMult）を
//   三分の一に（0102 の流しで九歩・2.2 では 3人のまま）。本人の刃（player_melee の damage）には掛からない。離れれば元の固さに戻す。大将の組（guardBase）と手伝いの組（_idleAid）は触らない
function tobiPlayerFoes(rt, dt) {
  const F = rt.flags;
  if ((F._pfT = (F._pfT || 0) - dt) > 0) return;
  F._pfT = 0.5;
  const P = rt.player.u;
  // K1227TA（12/27 03:15 UTC クラウド 鳶ヶ巣の一時間の持ち主・K1497「簡単すぎる」・act bot --mobile 描かず 0304：
  //   足軽の版の砦攻めの段 262秒で本人の討ち取り5・殿の版 298秒で6・味方の討ち取り112〜165）：本人が前の砦から歩く間に、
  //   横の槍組と鉄砲衆が次の砦の守兵を刈り終え、本人は着いて落ちるのを見るだけだった。いまの砦（鳶ヶ巣山の外）の守兵は、
  //   本人が砦の二十五m 内に来るまで味方の兵の刃に三倍固く（defMultNpc・本人の刃と矢玉は変えない・着いたら元へ・?k1227ta=0 で前）
  if (K1227TA && F.forts) {
    const cf = rt.phase === 'assault' && F.fi >= 0 ? F.forts[F.fi] : null;
    const away = !!cf && cf.key !== 'tobi' && !cf.fallen && P.alive && Math.hypot(P.pos.x - cf.x, P.pos.z - cf.z) > 25;
    for (const o of F.forts) for (const g of o.def) {
      const want = away && o === cf && g.count > 0;
      if (want && !g._tobiFW) { g._tobiFW = 1; g.defMultNpc = (g.defMultNpc || 1) * 3; }
      else if (!want && g._tobiFW) { g._tobiFW = 0; g.defMultNpc = (g.defMultNpc || 3) / 3; }
    }
  }
  // 12/05 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0531・0536・0540 の殿の版 五戦とも合流の段の討ち取り0）：殿が谷の陣の七〜十歩に着いても、
  //   城兵と槍組が十五秒で留守の兵十八人を刈り終えていた。殿の版は谷の陣の留守の兵だけ、殿の十二歩内にいる間は味方の打ち込みを半分に（殿の刃は変えない）
  if (rt.G.lord) {
    // 12/19 08:55 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 殿 0841：306秒・本人の討ち取り3・味方の討ち取り122・「5分で3人・退屈」★）：
    //   殿が槍組の後から曲輪へ入っても、横の槍組が守兵を先に刈っていた。砦攻めの段も、殿の十二歩内にいる守兵の組だけ味方の兵の刃に三倍固く（defMultNpc・殿の刃は変えない・?k1219tl=0 で前）
    if (K1219TL) {
      for (const g of rt.army.groups) {
        if (g.team === P.team || g.guardBase != null || g._idleAid || g === F.rearCamp) continue;
        const near = rt.phase === 'assault' && P.alive && g.count > 0 && !g.routed && g.units.some((u) => u.alive && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < (K1219TL2 ? 20 : 12));
        if (near && !g._tobiLA) { g._tobiLA = 1; g.defMultNpc = (g.defMultNpc || 1) * 3; }
        else if (!near && g._tobiLA) { g._tobiLA = 0; g.defMultNpc = (g.defMultNpc || 3) / 3; }
      }
    }
    const R = F.rearCamp;
    if (!R) return;
    const near = rt.phase === 'relief' && P.alive && R.count > 0 && !R.routed && R.units.some((u) => u.alive && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 12);
    // 12/05 15:55 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1543・1551 POSLOG_X 殿の版：殿が陣の十一歩に来た途端、金森・松平・奥平の後続の手が一度に打ちかかり
    //   二十五秒で十七→二人、殿の討ち取りは0〜1）：defMult は殿の刃も半分にしていた。殿の十二歩内にいる間は、味方の兵の刃にだけ三倍半固く（defMultNpc）し、
    //   殿が陣で五人討つか着いて四十秒（campDefBack）で並みに戻す。殿の刃はそのまま
    // 12/05 18:00 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1759 殿 POSLOG_X 1秒：城兵が打ちかかって（campPush）から殿は陣の十二〜二十歩に構え、
    //   陣の十五歩内の味方が 6→27→81→104 人と十五秒で寄り、留守の兵 16→1 を二十五秒で刈って殿の合流の段の討ち取り0）：
    //   城兵が打ちかかった後は、殿が陣の二十五歩内にいる間も味方の刃にだけ固く（打ちかかって七十秒で並みに戻す）
    if (F.campPush && !F.campPushT) F.campPushT = rt.t;
    const rc = R.count > 0 ? R.center() : null;
    const lordNear = rt.phase === 'relief' && P.alive && F.campPushT && rt.t - F.campPushT < 70 && rc && R.count > 0 && !R.routed && Math.hypot(rc.x - P.pos.x, rc.z - P.pos.z) < 25;
    const hold = (near || lordNear) && !F.campDefBack;
    if (hold && !R._tobiNpc) { R._tobiNpc = 1; R.defMultNpc = K1219TN ? 7 : 3.5; }
    else if (!hold && R._tobiNpc) { R._tobiNpc = 0; R.defMultNpc = 1; }
    return;   // ほかの組は前の作り通り（殿は旗本の内で采配）
  }
  const K = 3;
  for (const g of rt.army.groups) {
    if (g.team === P.team || g.guardBase != null || g._idleAid) { if (g._tobiPF && g.team !== P.team) { g.defMult = (g.defMult || 1) / g._tobiPF; g._tobiPF = 0; } continue; }
    const near = P.alive && g.count > 0 && g.units.some((u) => u.alive && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 12);
    // 12/12 クラウド 鳶ヶ巣の持ち主（act bot 1618 足軽：逆寄せの新手25人×二波を味方が一人も討てず本人が囲まれて倒れた）：逆寄せの新手（k781solo）は味方の刃に一倍半だけ固く
    const k = g.k781solo && !TOBI_WAVE_OLD ? 1.5 : K;
    if (near && !g._tobiPF) { g._tobiPF = k; g.defMult = (g.defMult || 1) * k; }
    else if (!near && g._tobiPF) { g.defMult = (g.defMult || 1) / g._tobiPF; g._tobiPF = 0; }
  }
}
// 12/19 12:15 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 殿 POSLOG_X 1203・1207：合流の段の殿の討ち取り0）：谷の陣の留守の兵を
//   合流の段に入ってから組んでいたので、全戦共通の「途中で組んだ備は陣・端の群れから歩かせる」（spawn_hide.js）で百m 南の (-51,-192) に出され、
//   谷の陣 (-84,-94) へ歩く途中で打って出た城兵と南の谷で斬り合い（下知 attack）、殿は陣の前で待つまま一人も討てなかった。
//   留守の兵は開戦の時から陣幕の前に寝ている（史実）。法螺の合図（開戦五秒・本人は百五十m 東）で組み、合流の段まで持ち場で眠らせる（K1219RC・?k1219rc=0 で前）
const K1219RC = !(typeof location !== 'undefined' && /[?&]k1219rc=0/.test(location.search));
const K1219RS = !(typeof location !== 'undefined' && /[?&]k1219rs=0/.test(location.search));
function tobiRearCamp(rt) {
  const F = rt.flags;
  if (!F.rearCamp) {
    // 11/22 クラウド 鳶ヶ巣の持ち主（K564）：記憶4GB（予算205）で留守の兵が湧く一瞬だけ 217〜219 に越えた。
    //   記憶の少ない端末だけ、湧く時に予算を越える分の足軽を減らす（記憶4GB は十二人・3GB は八人は残す・侍三人と記憶の多い端末は今まで通り）
    //   （3GB の数えで城兵十五人と留守の兵が一度に湧き 189 に越えたので 3GB は八人まで下げる）
    let campN = 20;
    if (MEM_BUDGET.real) { let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++; campN = Math.max(MEM_BUDGET.real <= 180 ? 8 : 12, Math.min(20, MEM_BUDGET.real - n - 3)); }
    F.rearCamp = enemyGroup(rt, { faction: 'takeda', name: '谷の陣の留守の兵', anchor: { x: -84, z: -94 }, facing: 0, fleeDir: { x: 1, z: -1 }, aggro: 14, width: 10, morale: 60, dmgMult: 0.3, defMult: 0.8 },
      [{ type: 'samurai', n: 3, o: { flag: 'takeda' } }, { type: 'ashigaru', n: campN, o: { flag: 'takeda' } }]);
    if (MEM_BUDGET.real) F._capT = 0;   // 城兵と留守の兵が一度に湧いた分は、次のコマで遠い持ち場の組から外す
    // 11/18 クラウド kaito2（23:13 の残り「合流の段の本人の討ち取りが0〜2」）：本人が着く前に留守の兵が崩れて逃げていた。
    //   本人が二十歩内に来るまでは崩れない（relief で noRout を外す）
    F.rearCamp.noRout = true;
    // 11/19 クラウド kaito2（act bot 0643〜0648 の五戦：合流の段の本人の討ち取り 0・2・0・0・0、味方の討ち取り 50〜99）：本人が着く前に、
    //   城兵と槍組だけで留守の兵を刈り終えていた。本人が二十歩内に来るまでは味方の刃を半分ほどに受け（defMult 2.2）、着いたら元の 0.8 へ戻す
    //   11/19 クラウド kaito2（act bot 0736・0745・0805）：殿の版では留守の兵が長く残り、殿が谷の陣の際で打たれて倒れる回が半分に増えた。殿の版は元の 0.8 のまま
    // 12/05 06:55 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0645 POSLOG_X・信長で出陣）：殿が鳶ヶ巣山から二十八m 下の谷へ下る間に、城兵と槍組の四十余が
    //   留守の兵十八人を三十秒で刈り終え、殿の合流の段の討ち取りは0（殿の版は毎回0〜1）。今は殿の版にも退く殿を追わない綱（十八m）・殿に当たる刃の六割・
    //   陣の十二歩手前で味方を待つ足があるので、殿の版も殿が二十歩内に来るまでは味方の刃を半分ほどに受ける（来たら 0.8 へ戻す＝下の campNearT）
    F.rearCamp.defMult = 2.2;
    // 11/19 クラウド kaito2（act bot 0335-2）：信長で出陣の殿が谷の陣で留守の兵と、寄ってきた遠くの備（武田の谷の陣の本物）に囲まれ 363秒で倒れた（受けた傷 195・各78）。
    //   殿は馬廻りに守られる身。谷の陣の刃が殿に当たる時だけ六割に（鳶ヶ巣山の守りと同じ。足軽の版・味方との斬り合いは変えない）
    // 12/05 08:55 クラウド 鳶ヶ巣の一時間の持ち主（下の focusMeFirst で殿へ打ちかかる兵が増えるので、谷の陣の刃は殿に四割）
    if (rt.G.lord) { F.rearCamp.dmgMultPlayer = (F.rearCamp.dmgMult ?? 1) * 0.4; F.rearCamp.dmgMultPlayerMelee = true; }
    else if (K1212TM) { F.rearCamp.dmgMultPlayer = (F.rearCamp.dmgMult ?? 1) * 0.6; F.rearCamp.dmgMultPlayerMelee = true; }
    // 11/19 クラウド kaito2（act bot 0346 POSLOG 265〜310秒）：殿が城兵へ向かう道で谷の陣の二十歩の際を通り、留守の兵十八人が一度に打ちかかって倒れた。
    //   殿の版では、城兵が谷の陣へ打ちかかる（campPush）まで留守の兵は陣幕の前を守る（陣の内の寝込みの兵。挟みの形は城兵と揃ってから）
    if (rt.G.lord || K1212TM) { F.rearCamp.order = 'hold'; F.rearCamp.seekRange = 7; F.rearCamp.aggro = 7; }
    // 11/21 クラウド kaito2（act bot 0447・0452 POSLOG・信長で出陣）：殿の版でも留守の兵は共通の敵の頭に「かかれ」へ替えられ、陣幕の前 (-84,-94) から
    //   久間山の南の切岸 (-45,-53) まで四十m 余り駆け上がり、殿は久間山の空堀の外の縁 (-67,-47) で三十秒進めず、討ち取り0のまま陣が崩れた。
    //   殿の版では隊の下知を筋書きが受け持つ（noAI・砦の守兵と同じ）。兵ごとの迎え撃ちはそのまま、陣幕の前の開けた所で挟み撃ちになる
    if (rt.G.lord || K1212TM) { F.rearCamp.noAI = true; F.rearCamp.noFrontline = true; }
    //   開戦から置くので、全戦共通の総がかり（all_out.js：開戦六十秒で noAI の組も前線へ）に出されないよう、陣の留守の印（histStay・campGuard・noAIFirm）を付ける
    //   （1218 POSLOG_X：九十秒で下知 move、百二十秒に中山の下 (-55,-36) で酒井の手と斬り合い、百八十五秒で討ち尽くされていた）
    if (K1219RC && rt.G.lord) { F.rearCamp.histStay = true; F.rearCamp.campGuard = true; F.rearCamp.noAIFirm = true; }
    // 12/19 12:50 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 殿 1246・1250 の order の書き換えの跡）：開戦から置いた留守の兵を、
    //   全戦共通の「35秒敵と触れない時に一番近い敵の組を本人へ押し寄せる」（lull_push.js）が砦攻めの段 154秒に選び、谷の陣から鳶ヶ巣山の下 (-93,-13) まで
    //   駆け上がって酒井の手に刈られ、合流の段には 0〜4 人しか残らず殿の討ち取りは 0〜3 だった。留守の兵は筋書きで待たせた組（g.stay）にして押し寄せに選ばせない（K1219RS・?k1219rs=0 で前）
    if (K1219RC && K1219RS && rt.G.lord) F.rearCamp.stay = true;
  }
}
// 12/26 05:40 UTC クラウド 鳶ヶ巣の一時間の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」）：
//   この戦は砦が落ちた時に櫓の射手を八秒後に・鳶ヶ巣山が落ちた時に櫓の射手を・合流の段の始めに砦の残兵を、また本人の七十m 外の隊列を、
//   画面に映っていても一度に外していた（本人の目の前の砦で十人余りが消える）。外すのは画面の枠と霧の外（inFrameSpot）の兵だけにし、
//   映っている兵は崩れて逃げる形（刃を下ろす）で待たせ、枠の外へ出た時に外す（0.5 秒ごとに見る）。記憶の上限の外しも同じ物差し（?k1226tv=0 で前）
const K1226TV = !(typeof location !== 'undefined' && /[?&]k1226tv=0\b/.test(location.search));
const K1226NG = !(typeof location !== 'undefined' && /[?&]k1226ng=0\b/.test(location.search));
const tbInFrame = (rt, u) => K1226TV && inFrameSpot(rt, u.pos.x, u.pos.z, 2);
function tbGone(rt, u) {
  if (!u || !u.alive || u.gone) return true;
  if (tbInFrame(rt, u)) {
    const F = rt.flags, Q = F._tbGoneQ || (F._tbGoneQ = new Set());
    if (!Q.has(u)) {
      Q.add(u);
      const g = u.group;
      if (g && g.team === 1 && g.order !== 'flee') { g.noRout = false; g.morale = 0; g.order = 'flee'; g.fleeSet = true; if (!g.fleeDir) g.fleeDir = { x: 0, z: -1 }; g.fire = false; g.holdFire = true; g.noAI = false; g.stay = false; }
      if (g && g.team === 1) { g.dmgMult = 0; g.dmgMultPlayer = 0; }   // 逃げる間は刃を下ろす（外していた時と同じく本人を囲まない）
      u.target = null; u.atk = null; u.swing = null; u.aiT = 0;
      // 12/26 17:00 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 1641-2 足軽 297〜422秒：落ちた君ヶ伏床の木戸の前 (27,-27) で先手の槍組の一人が
      //   号令 attack のまま百二十五秒「着いて待つ」＝映っているので外さずに残した櫓の射手（降りられない・刃を下ろした）を狙い続けた）：
      //   去る者として残した兵は、味方の狙いから外す（nearestEnemy の noTarget。映りの外に出れば今までどおり外す・?k1226ng=0 で前）
      if (K1226NG) u.noTarget = true;
    }
    return false;
  }
  try { rt.army.despawn(u); } catch (e) { /* そのまま */ }
  return true;
}
function tbGoneTick(rt, dt) {
  const F = rt.flags, Q = F._tbGoneQ;
  if (!Q || !Q.size || (F._tbGoneT = (F._tbGoneT || 0) - dt) > 0) return;
  F._tbGoneT = 0.5;
  for (const u of Q) {
    if (!u.alive || u.gone) { Q.delete(u); continue; }
    u.target = null; u.atk = null;
    if (!tbInFrame(rt, u)) { Q.delete(u); try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
  }
}
function tobiMemTrim(rt, dt) {
  const F = rt.flags;
  //   11/28 クラウド 鳶ヶ巣の持ち主（K564）：記憶の分からない iPhone（MEM_BUDGET.real 無し）で始めの二十秒に本物の兵 263（上限 250 越え・release_gate --mobile）。
  //   手取川と同じく、予算が無くても戦の上限（realCapOf＝250）で外す
  //   後続の列が少しずつ湧くので三秒の間に 262 まで越えた→数えは毎コマ（軽い）、越えた時だけ 0.25 秒ごとに外す
  if (!rt.player?.u || (F._capT = (F._capT || 0) - dt) > 0) return;
  //   11/28 21:40 クラウド 鳶ヶ巣の持ち主（K564）：それでも関所の山が 251（外す間の 0.25 秒に後続が湧く）→ 上限の四人手前から外す
  let over = 4 - realCapOf(rt.def); for (const u of rt.army.units) if (u.alive && !u.gone) over++;
  if (over <= 0) return;
  F._capT = 0.25;
  const me = rt.player.u.pos, cam = rt.camera?.position;
  const farR = (p, R) => Math.hypot(p.x - me.x, p.z - me.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R);
  const fw = cam && rt.camera.getWorldDirection ? rt.camera.getWorldDirection(_tbMemFw) : null;
  const behind = (p) => fw && cam && ((p.x - cam.x) * fw.x + (p.z - cam.z) * fw.z) < -0.3 * Math.hypot(p.x - cam.x, p.z - cam.z);
  const outOfSight = (p) => (farR(p, 100) || (behind(p) && farR(p, 40))) && !(K1226TV && inFrameSpot(rt, p.x, p.z, 2));
  //   この戦の keep は「槍を弓・鉄砲に替えない」印（守兵・槍組の足軽みな）なので、外さない印には使わない
  const keep = (u) => u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.type === 'busho' || u.type === 'samurai';
  const fortGs = new Set(); for (const f of F.forts || []) for (const g of f.def || []) fortGs.add(g);
  const cur = F.fi >= 0 ? F.forts?.[F.fi] : null;
  const gs = [];
  for (const g of rt.army.groups) {
    if (g.isPlayerSquad || g.routed || g === F.hq || (cur && cur.def.includes(g)) || !g.units || (K1219RC && rt.G.lord && g === F.rearCamp)) continue;
    if (g.order !== 'hold' && !fortGs.has(g)) continue;
    const us = g.units.filter((u) => u.alive && !u.gone);
    //   11/22 15:40 クラウド 鳶ヶ巣の持ち主（K564）：始めの十五〜三十秒に mem=3 で 182〜186（予算180）。残りは百m 外の物見櫓の守り（二人ずつ六組）で、
    //   二人の組は六人の下限に掛かり外せなかった。百m 外で持ち場に立つ二人の組は一人まで外す（櫓に一人は残る）
    const lo = fortGs.has(g) ? 8 : us.length <= 2 ? 1 : 6;
    if (us.length <= lo || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30) || !outOfSight(u.pos))) continue;
    const c = g.center ? g.center() : us[0].pos;
    gs.push({ us, lo, d: Math.hypot(c.x - me.x, c.z - me.z) });
  }
  gs.sort((a, b) => b.d - a.d);
  for (const { us, lo } of gs) {
    if (over <= 0) break;
    const cut = us.filter((u) => !keep(u)).reverse();
    for (let k = 0; k < cut.length && over > 0 && us.length - k > lo; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
  }
  if (over > 0) for (const g of rt.army.groups) {
    if (over <= 0) break;
    if (g.isPlayerSquad || !g.units || !(g.routed || g.order === 'flee')) continue;
    //   11/22 15:58 クラウド 鳶ヶ巣の持ち主（K564）：始めの三十秒の残りの越え（184）は、通り過ぎて崩れ逃げる見張り（二人ずつ）が五十m に残る分。見張りは四十m 外で闇へ去らせる
    const fr = (F.watch || []).includes(g) ? 40 : 150;
    for (const u of g.units) {
      if (over <= 0) break;
      if (!u.alive || u.gone || keep(u) || !(farR(u.pos, fr) || (behind(u.pos) && farR(u.pos, 40))) || tbInFrame(rt, u)) continue;
      try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ }
    }
  }
}

export const tobinosu = {
  // 11/28 22:10 UTC クラウド 鳶ヶ巣の持ち主（K564）：信長で出陣の携帯（peak_frame lord:nagashino）で始めの二秒に本物の兵 288（上限250越え）。
  //   旗本の鉄砲九十人（本人の組＝外せない）が尾根の寄せの槍組・砦の守兵と重なった→天王寺砦と同じく携帯だけ旗本を五十人に（パソコンは今まで通り）
  lordGunN: isTouch ? 50 : undefined,
  noCouriers: true,   // 夜の忍び寄りに伝令の騎馬は走らない
  // 12/11 クラウドわ（kaito_play_1211 の5・17）：共通の自動の進軍（march_open.js marchAuto）が本人を持ち場から七十二m 後ろの道 (12,94) へ下げ、
  //   そこは見張り (12,100) の六歩内で、始まった途端に『夜討ち、露見』→法螺→砦攻めになっていた。忍んで尾根を越えて寄せる戦そのものが進軍なので足さない（?k1211tb=0 で前）
  noMarch: K1211TB,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI },
  quietArmyCalls: true,   // K358（検品 11/17）：守る戦・忍ぶ戦で備ひとつの崩れに「味方が追撃に移った」の字が浮いた
  depth: tobiDepth,   // 尾根の砦の裏の武田の備と酒井の本隊（docs/fujin/tobinosu.md）
  // 姥ヶ懐で連続被弾し一分ほどで倒れたため、ふつうの近接傷は一度に命の五分の一まで、以後の許容量は一秒に二分五厘ずつ戻す。
  meleeGrace: { rate: 0.025, burst: 0.2, interval: 2.5 },
  world: {
    noFake: true,   // 11/18 クラウド kaito2（K285・持ち主の残り②）：南の森の後続（F.hosts）と尾根の向こうの武田（F.takedaFar）が絵だけの兵 4500〜5300 人だった。空の入れ物にし、本人の近くに来た物から本物の備を立てる（depth_real.js）
    playerAtkMax: 3,   // 11/10 クラウド：act の bot が一〜二分で足軽の槍を四方から浴びて倒れた。同時に打ち込むのを三人まで（共通は四人）
    seed: 75,
    muddy: 0.3,
    time: 'dusk',
    // 11/19 クラウド kaito2（物差し⑥「夜明け前なのに地面が昼のように明るい」）：時刻は dusk のまま夜の色を当てるので、共通の明るさの下限（static_light.js）が
    //   夕の物差しで半球光を 1.15→2.4 へ持ち上げていた。鳶ノ巣は下限を外し、夜の半球光を LOOK.night で決める（夜明け・朝は下限に掛からない明るさ）
    noLightFloor: true,
    mist: true,
    fogFar: 210,
    paths: [BYPASS, DIRECT, RIDGE],
    fleeWay(army, u, want) { return K1219FB && want ? backBoxWay(u, want) : want; },   // 12/19 K1219FB：退く武田の兵は尾根の裏の備の箱の外を回る
    // 11/18 クラウド kaito2（16:40 act bot）：合流の段で、久間山の曲輪に残った味方の足軽が北西の谷の行き先へ真っすぐ歩き、柵に当たって動けなかった（-49,-48・間に塀）。
    //   味方が手前の四つの砦の中にいて行き先が外なら、まず木戸から出る（鳶ヶ巣山は搦手から出るので除く）
    moveWay(army, u, want) {
      // 1/2 08:10 UTC クラウド 鳶ヶ巣の一時間の持ち主（K0102BB・act bot --mobile --speed=4 描かず THREE_LOCAL 0757 信長で出陣 392秒 relief★
      //   「敵の兵4人が遠景の大軍 #2（中山の裏の備 f_naka 中 -12,-68）の中 (2,-62)」）：裏の備の箱を避けるのは退く者（fleeWay・K1219FB）と
      //   目を覚ました備の持ち場（K1226BB）だけで、本人や味方へ寄せる武田の兵は箱を真っすぐ突っ切っていた。寄せる武田の兵も、今いる所から行き先までの筋が
      //   見えている裏の備の箱を通るなら、同じ backBoxWay で箱の脇の外を回す（行き先が箱の中＝本人が箱の内にいる時は回さない・数・刃・兵の出し入れは同じ・?k0102bb=0 で前）
      if (u.team === 1 && K0102BB && want && !u.isPlayer) return crossBoxWay(u, want);
      if (u.team !== 0 || u.isPlayer) return want;
      for (let i = 0; i < 4; i++) {
        const f = FORTS[i];
        if (inFort(u.pos, f, -0.4) && !inFort(want, f, -0.4)) return exitWp(f, u.pos);
        // 11/19 クラウド kaito2（act bot 0609・355秒）：合流の段で三の槍組の二人が中山の曲輪の北 (-16,-47) から、枡の中の行き先 (-11,-30)・(-19,-32) へ
        //   蔀の柵越しに真っすぐ歩き二十秒止まった（行き先が曲輪の内と見なされ、上の出口の決まりが掛からない）。蔀の内から枡へ行くなら、出る時と同じ脇の筋を通る
        if (inFort(u.pos, f, -0.4) && u.pos.z < f.zw - 0.2 && want.z > f.zw + 0.3) return exitWp(f, u.pos);
        // 11/28 クラウド 鳶ヶ巣の一時間の持ち主（act bot 2236 足軽 265秒）：奥平の後続の足軽が久間山の曲輪の北の俵 (-48.65,-48.4) の西の際 (-49,-48) から、
        //   東の行き先 (-46,-48) へ俵越しに真っすぐ歩き二十秒止まった。俵を横切る向きなら、まず俵の南（小屋の東の脇）へ一歩出てから向かう
        const tx = f.x - f.side * f.rx * 0.15, tz = f.z - f.rz * 0.6;
        // 11/28 クラウド 鳶ヶ巣の一時間の持ち主（act bot 2331 足軽 98秒）：三の槍組の一人が姥ヶ懐の俵と小屋の狭い間 (66,-39) から西の行き先 (62,-39) へ向かい、
        //   上の決まりの「俵の南へ一歩」が小屋の西の際をこする筋になり二十秒止まった。小屋の際（0.8 の内）にいれば、俵の北へ出てから西へ回る
        const hEdge = f.x + f.side * (f.rx * 0.3 - 2.75), cross = (want.x - tx) * (u.pos.x - tx) < 0 && Math.abs(want.z - tz) < 3 && inFort(u.pos, f, -0.4);
        if (cross && Math.abs(u.pos.z - tz) < 1.4 && f.side * (u.pos.x - tx) > 0 && f.side * (u.pos.x - hEdge) > -0.8) return { x: u.pos.x, z: tz - 2.2 };
        if (cross && Math.abs(u.pos.z - (tz - 2.2)) < 0.7 && f.side * (u.pos.x - tx) > 0.3 && f.side * (u.pos.x - hEdge) > -1.6) return { x: tx + Math.sign(want.x - tx) * 1.2, z: tz - 2.2 };
        if (Math.abs(u.pos.z - tz) < 1.4 && Math.abs(u.pos.x - tx) < 1.8 && (want.x - tx) * (u.pos.x - tx) < 0 && Math.abs(want.z - tz) < 3 && inFort(u.pos, f, -0.4)) return { x: u.pos.x, z: tz + 1.9 };
        // 同じ日（act bot 2256 足軽 70秒）：二の槍組が姥ヶ懐の俵 (64.5,-39.4) の北の際 (65,-40) から南の行き先 (65,-36) へ俵越しに歩き二十秒止まった。
        //   俵を縦に横切る向きなら、小屋と逆の脇の筋 (tx - side*1.9) へ寄り、俵の端を過ぎてから向かう
        const lx = tx - f.side * 1.9, zs = (want.z - tz) * (u.pos.z - tz) < 0 && Math.abs(want.x - tx) < 3 && inFort(u.pos, f, -0.4);
        if (zs && Math.abs(u.pos.x - tx) < 1.3 && Math.abs(u.pos.z - tz) < 1.6) return { x: lx, z: u.pos.z };
        if (zs && Math.abs(u.pos.x - lx) < 0.7 && Math.abs(u.pos.z - tz) < 1.2) return { x: lx, z: tz + Math.sign(want.z - tz) * 1.5 };
      }
      // 16:54 act bot：信実の陣幕（11×8・南だけ口）の中にいた味方が、北東の行き先へ真っすぐ歩いて幕に当たり止まった（-92,-44）。幕の南の口から出て、東の脇を回る
      const T = FORTS[4], jx = T.x - 1, jz = T.z - 3, ux = u.pos.x - jx, uz = u.pos.z - jz;
      const wIn = Math.abs(want.x - jx) < 5.5 && Math.abs(want.z - jz) < 4;
      // 11/18 クラウド kaito2（19:32 act bot）：合流の段で、鳶ヶ巣山の南の持ち場（塀へ撃つ所）にいた鉄砲衆が、北の谷の行き先へ曲輪を突っ切って真っすぐ歩き、
      //   南の切岸と塀に当たって二十秒止まった（-95,-14・敵が遠く歩けず）。南から北の外へ行くなら、破れた木戸から入り、曲輪を抜けて搦手から出る（本人の bot と同じ道）
      // 11/19 クラウド kaito2（act bot 0631・449秒）：合流の段で後続の槍組が鳶ヶ巣山の曲輪の中 (-87,-38) から、西の外の行き先 (-113,-50) へ西の塀越しに真っすぐ歩き二十秒止まった
    //   （行き先が搦手の線より南で「北の外」と見なさず、塀の外へ出る道が無かった）。曲輪の北半分の外（横の外も）へ行くなら、搦手から出る
    const tIn = inFort(u.pos, T, -0.4), wNorth = want.z < (tIn ? T.z : T.z - T.rz + 1) && Math.abs(want.x - T.x) < T.rx + 16 && !inFort(want, T, -0.4);
      const TL = LIVE.forts?.[4];
      if (wNorth && TL && !(TL.gate && TL.gate.alive)) {
        if (inCourt(u.pos, T)) return { x: T.x + T.side * (T.g + 2.6), z: T.zw - 3 };
        if (!tIn && u.pos.z > T.z && Math.abs(u.pos.x - T.x) < T.rx + 12) return entryWp(T, u.pos, 1.0);
      }
      if (Math.abs(ux) < 5.6 && Math.abs(uz) < 4.1 && !wIn) return { x: jx, z: jz + 5.8 };
      // 11/21 クラウド（act bot 0342 信長で出陣 306秒：合流の段で二の槍組十二人が幕の東の脇 (-89,-44) で一点に重なって止まった＝皆が同じ一点 (jx+8.4) へ寄った）
      //   → 幕の東の脇の筋は幅があるので、兵ごとに横へ一歩ずつ散らして通す（幕の東の端 jx+5.5 と曲輪の東の塀の間に収める）
      if (tIn && wNorth && Math.abs(ux) < 10 && uz > -5.4 && !(Math.abs(ux) < 7.2 && uz > -4.8)) return { x: jx + 8.4 + ((u.id | 0) % 5 - 2) * 0.9, z: jz - 6.8 };
      if (tIn && wNorth && ux > 3 && u.pos.z > T.z - T.rz + 2.4 && !(Math.abs(ux) < 7.2 && uz > -4.8)) return { x: jx + 6, z: T.z - T.rz + 0.9 };
      if (!wIn && want.z < jz - 4 && uz > -4.8 && Math.abs(ux) < 7.2 && tIn) return ux < 0 && uz < 4.6 ? { x: u.pos.x, z: jz + 5.8 } : { x: jx + 8.4, z: u.pos.z };
      // 11/28 クラウド 鳶ヶ巣の一時間の持ち主（act bot 2039 足軽 421秒）：合流の段で鉄砲衆が幕の北の裏 (-99,-48) から南の行き先 (-98,-37) へ向かい、
      //   東へ寄せる決まりで俵 (-98.4,-48.4) と東の小屋 (x -93.95) に当たり二十秒止まった。幕の北の縁 (z -47) と大将の小屋の南の縁 (z -48.1) の間は
      //   東が小屋で塞がる袋なので、西へ抜ける。西の脇は幕の壁と井楼の脚 (-102.7) の間が塞がるので、脚の外 (jx-10.5) を南へ下りてから東へ
      if (!wIn && want.z > jz + 4 && tIn && ux < -5.6 && ux > -12.5 && uz > -7 && uz < 6.2) return ux > -10.2 ? { x: jx - 10.5, z: u.pos.z } : { x: jx - 10.5, z: jz + 7 };
      if (!wIn && want.z > jz + 4 && tIn && uz < -4.1 && uz > -5.3 && ux > -6 && ux < 3.4) return { x: jx - 10.5, z: jz - 4.6 };
      if (!wIn && want.z > jz + 4 && uz < 4.1 && uz > -7 && Math.abs(ux) < 7.2) return { x: jx + (ux < -5.6 ? -8.4 : 8.4), z: u.pos.z };   // 北から南へ：幕の脇へ
      if (tIn && wNorth && (Math.abs(u.pos.x - T.x) > 1.2 || u.pos.z > T.z - T.rz + 2)) return { x: T.x, z: T.z - T.rz + 0.5 };   // 搦手の口へ
      return want;
    },
    height(x, z) {
      const h = baseH(x, z);
      // いちばん近い砦の地形だけを当てる
      let best = null, bd = 16;
      for (const f of FORTS) { const d = edgeOf(f, x, z); if (d < bd) { bd = d; best = f; } }
      return best ? fortHeight(best, x, z, h) : h;
    },
    tint(x, z, h, c) {
      // 曲輪の中は踏み固めた土、土塁と堀は掘り返した土
      for (const f of FORTS) {
        const d = edgeOf(f, x, z);
        if (d < -2.6) c.setRGB(c.r * 0.7 + 0.1, c.g * 0.66 + 0.08, c.b * 0.6 + 0.05);
        else if (d < 7.5) c.setRGB(c.r * 0.45 + 0.17, c.g * 0.42 + 0.13, c.b * 0.4 + 0.08);
      }
      // 尾根の背は岩がちで、草が薄い
      if (Math.abs(z - ridgeZ(x)) < 12) c.setRGB(c.r * 0.9 + 0.03, c.g * 0.88 + 0.02, c.b * 0.85 + 0.02);
    },
    clear: (x, z) => FORTS.some((f) => edgeOf(f, x, z) < 14) || Math.hypot(x - YOSE.x, z - YOSE.z) < 16 ||
      Math.hypot(x - SPAWN.x - 6, z - SPAWN.z) < 12 || WATCH.some((w) => Math.hypot(x - w.x, z - w.z) < 6) || Math.hypot(x - 124, z + 80) < 34 ||
      (Math.abs(x + 78) < 22 && Math.abs(z + 102) < 12 || x > -126 && x < -62 && z < -156),
    // 12/09 クラウドか K834：地面の端だけ外へ（tobinosu/wide.js）。砦・尾根・道の座標は変えない。前の広さでは三つとも無し＝今のまま
    ...(TK === 1 ? {} : { groundHalf: TB_HALF, groundSeg: TB_SEG, moveLim: TB_LIM }),
    streams: [{ pts: [...(TK === 1 ? [] : [[-TB_HALF - 10, -98]]), [-180, -104], [-110, -120], [-40, -114], [40, -122], [110, -112], [180, -126], ...(TK === 1 ? [] : [[TB_HALF + 10, -132]])], w: 4, depth: 2.2 }],
    trees: Math.round(760 * TB_AREA),   // 12/09 K834：広げた面積の分だけ（森の濃さは前のまま）
    tufts: Math.round(3600 * TB_AREA),
    // 南の山肌は深い森。尾根の背と北の谷は疎ら
    treeDensity: (x, z) => (Math.abs(z - ridgeZ(x)) < 14 ? 0.12 : z < ridgeZ(x) ? 0.3 : distToPolyline(x, z, DIRECT) < 6 ? 0.2 : 1),
    // 12/05 12:50 クラウド 鳶ヶ巣の一時間の持ち主（物差し③⑥・写真 1008_150s）：寄せ場から砦の前へ登る斜面の林で、カメラが登りの地面すれすれ（〇・九m）に寄り、
    //   七m 先の広葉樹の葉の下から覗いて画の上半分が葉・味方も幟も映らなかった。砦の守りは前の木を切り払う（矢と鉄砲の通り）ものなので、
    //   寄せ場から五つの砦の虎口の前を結ぶ攻め口の帯は、十一m の内に木を置かず、十七m までは三割五分に（地面の色と起伏は変えない）
    treePlace: (x, z) => {
      const d = distToPolyline(x, z, FRONT);
      const base = Math.abs(z - ridgeZ(x)) < 14 ? 0.12 : z < ridgeZ(x) ? 0.3 : distToPolyline(x, z, DIRECT) < 6 ? 0.2 : 1;
      return d < 11 ? 0 : d < 17 ? base * 0.35 : base;
    },
    groves: [{ x: 50, z: 52, r: 13, n: 26 },   // 11/19 クラウド kaito2（物差し⑥）：(40,40) の木立が出だしのカメラ (36,36) の真上に掛かり、杉の幹と枝が画の三分の一を塞いだ（raycast で 35,29 の木立の一本）。出だしの後ろへ寄せる
      { x: 0, z: 30, r: 12, n: 18 }, { x: 70, z: 110, r: 16, n: 26 }, { x: -40, z: 110, r: 16, n: 24 }, { x: -60, z: 10, r: 12, n: 16 }],
  },

  setup(rt) {
    const W = rt.world;
    const F = rt.flags;
    // 夜の山道に伝令の騎馬は走らない
    // （伝令の騎馬は noCouriers で作らない。古い作りで渡された時だけ片付ける）
    for (const c of rt.couriers || []) rt.scene.remove(c.m);
    if (rt.couriers) rt.couriers.length = 0;
    applyLook(rt, 'night');

    // ---- 砦 ----
    F.forts = FORTS.map((f) => ({ ...f, def: [], fallen: false, burned: false }));
    LIVE.forts = F.forts;   // moveWay（世界の側）から木戸の破れを見る
    LIVE.F = F;   // 12/19 K1219FB：退く道（fleeWay）が尾根の裏の備の箱を見る
    { const fs = F.forts; rt.cleanupTasks?.add?.(() => { if (LIVE.forts === fs) LIVE.forts = null; if (LIVE.F === F) LIVE.F = null; }); }   // K626：戦を閉じたら手放す（櫓の家→naka._entryRt で前の戦の Battle が残った）
    // 篝火の灯りは四つまでなので、最初に攻める姥ヶ懐と、最後の鳶ヶ巣山に先に付ける
    const fireOrder = [0, 4, 1, 2, 3];
    for (const i of fireOrder) {
      const f = F.forts[i];
      for (const s of [-1, 1]) W.addFire(f.x + s * (f.g + 0.9), f.zg + 1.2, { torch: true, h: 1.6 });
    }
    for (const f of F.forts) buildFort(rt, f);
    ridgeLine(rt);
    cedarWood(rt);
    // 守兵：槍の組と弓の組。鳶ヶ巣山には河窪信実
    const guard = (f, list, o = {}) => {
      // 槍組が自動で弓・鉄砲に替わると、虎口の射手が増え、控え場まで撃たれる。射撃は別に置いた組だけに任せる。
      list = list.map((e) => e.type === 'ashigaru' ? { ...e, o: { ...e.o, keep: true } } : e);
      // 野戦用の打って出・回り込みで持ち場を動かすと、蔀の柵へ隊ごと押し寄せて詰まる。
      // 隊の下知は砦の筋書きが受け持ち、兵ごとの迎撃・射撃・敗走はそのまま続ける。
      // 11/18 クラウド：大軍の寄せ（mass_assault）が前線の緩み（relax）で noAI の守兵まで「かかれ」に替え、久間山の七人が柵の角へ一点に詰まった（act bot 3回）。砦の守兵は寄せに入れない
      const g = enemyGroup(rt, { faction: 'takeda', name: `${f.name}の守兵`, anchor: { x: f.x, z: f.z + 3 }, facing: 0, fleeDir: { x: 0, z: -1 }, noAI: true, noFrontline: true, aggro: 9, width: 5, morale: 90, defMult: 0.9, dmgMult: 0.35, ...o }, list);   // K358：寝込みを襲われた守兵（act bot が二つ目の砦の守兵に囲まれ3回とも倒れた）
      f.def.push(g);
      // 柵の内から撃つ弓・鉄砲は、木戸の前の坂まで。控え場（木戸から二十歩余り）には届かない
      for (const u of g.units) if (u.type === 'bow' || u.type === 'gun') u.range = u.type === 'bow' ? 21 : 28;   // K358：夜明け前の薄明かり。坂の下の酒井の陣（手当ての場）までは届かない
      return g;
    };
    for (const f of F.forts.slice(0, 3)) {
      // 11/18 cloud-07 の見回り（姥ヶ懐の守兵が55秒に砦の内 (60,-30) で一点に重なる）：十人を五歩の幅に詰めず、曲輪の幅いっぱいの八歩に並べる
      // 11/21 クラウド（act bot 毎回「斬り合う相手が少なくて退屈・6〜7分で3〜4人」）：手前の三つの砦の本隊を足軽九→十二に（味方の槍組が先に刈り尽くさないよう厚く）
      guard(f, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 12 }], { width: 8 });
      // K708：武田の砦の守りにも鉄砲（中山は二挺・姥ヶ懐と君ヶ伏床は一挺）。描かずの数えで敵の鉄砲は一戦で三発だけだった
      guard(f, [{ type: 'bow', n: 3 }, { type: 'gun', n: f.key === 'naka' ? 2 : 1 }], { anchor: { x: f.x - f.side * 2, z: f.z - 3 }, width: 5, aggro: 12 });
      // 11/18 クラウド kaito2：act bot「斬り合う相手が少なくて退屈・5分で3人」・一戦322秒。寝小屋から起き出した奥の守り（侍二・槍五）が、小屋の裏の奥の曲輪で踏みとどまる（小屋の上に置くと七人が一点に重なった）
      guard(f, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 5 }], { anchor: { x: f.x + f.side, z: f.z - f.rz * 0.78 }, width: 8, morale: 75, aggro: 11 });
    }
    guard(F.forts[3], [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 8 }], { morale: 80, width: 8 });
    const T = F.forts[4];
    // 口を固める槍の組、奥の弓・鉄砲、陣幕の前に河窪信実と旗本（組を持たない身なら、守りを少し薄く）
    const solo = !RANKS[rt.G.rank].squad;
    guard(T, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 12 }], { anchor: { x: T.x + 2, z: T.z + 5 }, width: 7, morale: 100, defMult: 1.4 });
    guard(T, [{ type: 'bow', n: solo ? 2 : 3 }, ...(solo ? [] : [{ type: 'gun', n: 1 }])], { anchor: { x: T.x + 4, z: T.z - 6 }, width: 6, aggro: 12 });
    const hq = guard(T, [{ type: 'busho', n: 1, o: { name: '河窪信実', flag: 'takeda' } }, { type: 'samurai', n: 1 }], { anchor: { x: T.x - 1, z: T.z - 2 }, width: 4, morale: 100, noRout: true, defMult: 1.3, aggro: 6 });
    F.nobuzane = hq.units[0];
    F.nobuzane.hp = F.nobuzane.maxHp = 230;
    F.nobuzane.dmg = 12;
    // 11/18 クラウド kaito2（持ち主の残り③）：act bot の毎回、信実を味方の兵が先に討ち、本人の首にならなかった。
    //   味方の刃は通さず、本人の一撃だけで討てる（army_combat.js：invuln は本人の手傷で generalWounded→名のある敵は討ち取り）。長引けば七十五秒で味方が討つ（下の fortT）
    F.nobuzane.invuln = true;
    // 12/20 05:15 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 0443 足軽：信実の首が味方討ち「味方66m待45」）：筋書きの討つ予約（K708）で不死身が外れた後、
    //   本人が四十m より遠いと味方のとどめは四十五秒しか待たなかった（army_combat.js heroFinishCap）。信実は本人が二百m 内なら三分まで命の一割五分で止め、首を本人に残す（?k1220nw=0 で前）
    if (K1220NW) { F.nobuzane.heroReach = 200; F.nobuzane.heroWaitS = 180; }
    F.hq = hq;
    // 11/19 クラウド kaito2（act bot 0141・信長で出陣 346秒で倒れた）：殿が信実へ向かう鳶ヶ巣山の曲輪 (-88,-50) で守兵の侍に十秒で三太刀（23ずつ）浴び、命120→22。
    //   殿は馬廻りに囲まれて戦う身。鳶ヶ巣山の守りの刃が殿に当たる時だけ六割に（味方との斬り合い・弓鉄砲・足軽の版は変えない）
    // 12/05 クラウド 鳶ヶ巣の一時間の持ち主（act bot 信長で出陣 4回とも「斬り合う相手が少なくて退屈・6分で1〜3人」・足軽の版は8〜14人）：
    //   殿は手前の四つの砦でも虎口の外二十八歩で下知するだけで、一度も曲輪へ入らなかった。手前の砦の守りの刃も殿には六割（馬廻りに囲まれて戦う身）にし、殿も足軽と同じく槍組の後から入る
    if (rt.G.lord) for (const f of F.forts) for (const g of f.def) { g.dmgMultPlayer = (g.dmgMult ?? 1) * 0.6; g.dmgMultPlayerMelee = true; }
    // 12/19 23:35 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot 2320 信長で出陣 POSLOG_X：信実の一〜二歩で打ち合い、殿の命は二十五秒で 120→32、信実は 345→311。
    //   殿は深手で退き（dp避）、信実に付きまとわれたまま八十秒一太刀も振らず、首は味方討ち＝「7分で4人」★が二本とも）：信実と旗本の刃が殿に当たる時は三割五分に（馬廻りが脇を固める身・?k1219nh=0 で前）
    if (rt.G.lord && K1219NH) { F.hq.dmgMultPlayer = (F.hq.dmgMult ?? 1) * 0.35; F.hq.dmgMultPlayerMelee = true; }
    else if (K1212TQ) for (const f of F.forts) if (f.key === 'tobi') for (const g of f.def) { g.dmgMultPlayer = (g.dmgMult ?? 1) * 0.6; g.dmgMultPlayerMelee = true; }
    // 段の決まり（siege_stages.js・docs/siege_honjin_spec_1107.md 5・13章）：姥ヶ懐 → 君ヶ伏床 → 中山 → 久間山 → 鳶ヶ巣山。今の砦の守りだけが打って出る
    F.stages = siegeStages(rt, F.forts.map((f, i) => ({
      groups: f.def, at: { x: f.x, z: f.z + 3 }, done: i < 4 ? () => f.fallen : () => false,
      report: i < 4 ? `${f.name}の柵、まだ破れませぬ！` : undefined, reportAfter: 90,
    })), { runner: '使番' });

    // ---- 武田の見張り（赤い輪の内に入ると見つかる） ----
    F.watch = WATCH.map((w, i) => {
      const g = enemyGroup(rt, { faction: 'takeda', name: '見張り', anchor: { x: w.x, z: w.z }, facing: i === 2 ? 1.2 : 0.2, fleeDir: { x: 0, z: -1 }, aggro: 6, width: 3, morale: 70 },
        // 12/19 クラウド 鳶ヶ巣の持ち主：天王寺の関所で「指物無し 9（ashigaru:敵＠見張り）」。見張りだけ flag: null で背が空いていた→ほかの武田の兵と同じ既定の指物（?k1219tw=1 で入・既定は切＝重さの帳の関所を mini で通してから既定に）
        // 12/19 07:45 クラウド 鳶ヶ巣の持ち主：天王寺の関所の march 段 e100=2・少59%（忍んで寄せる六十秒に見える敵がほぼ居ない）→ 見張りの組を三人→五人（篝火の番の組・近道と沢の三か所で十五人。?k1219tw5=0 で前の三人）
        // 12/19 08:10 同じ持ち主：五人にした後の関所で「指物無し 15」→ 見張りの指物を既定に（?k1219tw=0 で前の指物無し）
        [{ type: 'ashigaru', n: /[?&]k1219tw5=0/.test(location.search) ? 3 : 5, o: /[?&]k1219tw=0/.test(location.search) ? { flag: null } : {} }]);
      rt.scene.add(campfire(W, w.x + 1.5, w.z - 1.5));
      W.addFire(w.x + 1.5, w.z - 1.5, { h: 0.1 });
      g.home = w;
      // 11/18 クラウド17（40秒の写真：回り道を進む本人へ、まだ気づいていない見張りが30m 持ち場を離れて斬りかかり、露見の札も出なかった）：
      //   見つかる（赤い輪・砦に近づく・見張りが斬られる）までは焚き火の前に留まる。共通の本人寄せ・近い敵へ出るは使わない（scriptWatch）
      g.order = 'hold'; g.noEngage = true; g.scriptWatch = true; g.stay = true;
      //   同じ通し：回り道を進む酒井の旗本の輪（taisho_guard）が見張りの横を通る時に斬りかかり、5秒で露見していた→ 見つかるまでは味方の狙いの外（noTarget）
      for (const q of g.units) q.noTarget = true;
      g.ringM = rt.ring(w.x, w.z, SEE, 0xd8341c, 0.4);
      rt.marker('watch' + i, w, '武田の見張り', { red: true });
      return g;
    });

    // ---- 味方：酒井忠次の別働隊（回り道を縦に並んで進む） ----
    // 虎口へ入る槍組は兵種を保つ。自動で弓・鉄砲が混ざると、遠い敵を狙って道順へ戻らず止まる。射撃は別の鉄砲衆が受け持つ。
    const col = [
      { name: '先手の槍組', z: 128, list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 14, o: { keep: true } }], fac: 'tokugawa', to: [8, 18] },
      { name: '酒井隊', z: 138, list: [{ type: 'busho', n: 1, o: { name: '酒井忠次', invuln: true, flag: 'katabami' } }, { type: 'samurai', n: 6, o: { flag: 'katabami' } }], fac: 'tokugawa', to: [28, 26] },
      { name: '織田の鉄砲衆', z: 148, list: [{ type: 'gun', n: 10 }], fac: 'oda', to: [40, 26], gun: true },
      { name: '二の槍組', z: 158, list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 14, o: { flag: 'katabami', keep: true } }], fac: 'tokugawa', to: [46, 16] },
      { name: '織田の鉄砲衆', z: 166, list: [{ type: 'gun', n: 10 }], fac: 'oda', to: [14, 28], gun: true },
      { name: '三の槍組', z: 174, list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 14, o: { keep: true } }], fac: 'tokugawa', to: [0, 26] },
    ];
    // 11/19 クラウド kaito2（物差し⑥「四千の別働隊なのに出だしの画に味方が一人も映らない」）：列の起き場を行き先の十二歩後ろ→五歩後ろへ。
    //   本人 (36,32)・カメラ (36,36) より後ろ（z 38）にいた酒井隊・鉄砲衆が、出だしから本人の脇と前に並ぶ
    F.col = col.map((c) => {
      const g = allyGroup(rt, { faction: c.fac, name: c.name, anchor: { x: c.to[0], z: c.to[1] + 5 }, facing: Math.PI, formation: 'column', spacing: 1.4, order: 'path', speed: 2.9, noRout: true, aggro: 6, morale: 100, dmgMult: c.gun ? 0.5 : 0.85, fleeDir: { x: 0, z: 1 } }, c.list);
      g.path = [c.to];
      g.gun = !!c.gun;
      // 鉄砲は合図まで火蓋を切らない（夜の山で撃てば見つかる）
      if (g.gun) { g.fire = false; g.holdFire = true; }
      g.onArrive = (gg) => { gg.arrived = true; gg.order = 'hold'; gg.formation = 'line'; gg.facing = Math.PI; gg.anchor = { x: c.to[0], z: c.to[1] }; };
      return g;
    });
    F.sakaiG = F.col[1];
    F.sakai = F.col[1].units[0];
    F.spears = F.col.filter((g) => !g.gun && g !== F.sakaiG);
    F.guns = F.col.filter((g) => g.gun);
    // 久間山へ回る別の手（尾根の下の森に潜む）
    F.kumaHand = allyGroup(rt, { faction: 'tokugawa', name: '別の手', anchor: { x: -50, z: 16 }, facing: Math.PI, noRout: true, aggro: 5, dmgMult: 0.6 }, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 14 }]);

    // 自分の組（組頭候補から）
    const n = RANKS[rt.G.rank].squad;
    if (n) rt.makeSquad({ x: SPAWN.x + 1, z: SPAWN.z + 4 }, Math.PI, [{ kind: 'spear', n }]);

    // ---- 大軍に見せる：森に潜む別働隊の後続と、尾根の向こうの武田、長篠城 ----
    // 写真の槍ぶすまのように指物の間から槍と陣笠を見せる。兵数・隊列の幅と奥行は保つ。
    // 家紋は酒井の片喰・徳川の葵・武田菱など、各隊へ渡されたものをそのまま使う。
    const DA = (x, z, w, d, count, facing, armor, flag, seed, kind) => kind === 'spear'
      ? W.addDistantArmy({ x, z, w, d, count, facing, armor, flagTex: flagTexture(flag), mon: flag, seed, kind,
        spearScale: 1.08, flagRate: .5 })
      : KIT.farHost(rt, x, z, w, d, count, facing, armor, flag, seed, kind);
    F.hosts = [
      [60, 150, 34, 222, 'katabami', -20, 70, 'spear'], [-10, 168, 24, 220, 'tokugawa', 14, 88, 'spear'], [84, 96, 34, 190, 'tokugawa', 92, 0, 'mixed'],
      [-44, 92, 36, 200, 'oda', -30, 18, 'mixed'], [-70, 60, 28, 180, 'tokugawa', -118, -8, 'spear'], [96, 150, 38, 160, 'katabami', 70, 40, 'spear'],
    ].map(([x, z, d, c, f, x1, z1, kind], i) => {
      ({ x, z } = TB.fw(x, z));   // 12/09 クラウドか K834：南の森の後続の出どころだけ広げた森の奥へ（行き先 x1・z1 は尾根の下のまま）
      const m = DA(x, z, 12, d, c, Math.PI, f === 'oda' ? 0x2a2622 : 0x24221f, f, 71 + i, kind);
      return { m, x0: x, z0: z, x1, z1, t: 0, dur: 40 + i * 6, go: false };
    });
    // 尾根の向こう：砦の後詰と、長篠城を囲む武田の陣（北の谷を向いて並ぶ）
    F.takedaFar = [[10, -82, 40, 120, 'takeda', 'spear'], [-78, -86, 30, 100, 'furin', 'mixed'], [-20, -150, 90, 260, 'takeda', 'spear'], [40, -160, 60, 180, 'furin', 'cavalry'], [-120, -130, 50, 200, 'takeda', 'cavalry']]
      .map(([x0, z0, w, c, k, kind], i) => ({ ...TB.fw(x0, z0), w, c, k, kind, i })).map(({ x, z, w, c, k, kind, i }) => DA(x, z, w, 10, kind === 'cavalry' ? 240 : c, Math.PI, 0x3a2622, k, 81 + i, kind));
    valleyCamp(rt);
    // 遠景の村（北の谷の東の外れ。夜明けに炊事の煙）
    KIT.farVillage(rt, 124, -80, { rot: Math.PI / 2, n: 5, fields: 6, seed: 13 });
    // 長篠城（北の崖の上）：城兵の旗
    DA(-95, -170, 40, 6, 70, 0, 0x24221f, 'okudaira', 85);
    if (true) {
      // 三河の土の城。石垣・天守を足さず、乱杭柵と板葺きの小屋、奥平の井楼で囲む。
      const P = [], ties = [];
      palisadeLine(W, P, [[-124, -158], [-124, -179], [-64, -179], [-64, -158]], 2.1, ties);
      nearLashings(rt, ties, -94, -168);
      rt.scene.add(mergedMesh(P));
      castleFront(rt);
      for (const [x, z] of [[-118, -168], [-70, -170]]) rt.scene.add(yagura(W, x, z, { team: 0, mon: 'okudaira', boarded: true }));
      for (const x of [-108, -85]) rt.scene.add(hut(W, x, -174, 7, 4, Math.PI / 2, { ita: true, boardRoof: true, weatheredBoards: true, minka: false, solid: false }));
    } else rt.scene.add(yagura(W, -118, -168), yagura(W, -70, -170));
    for (const x of [-110, -96, -82]) rt.scene.add(nobori(W, x, -164, 'okudaira', 6));
    // 11/29 クラウド 鳶ヶ巣の持ち主（K564・K582）：spawn_scan（携帯の見なし）で戦の中の止まり 129秒 99ms（中山の騎馬の後詰の一人目の作り 71ms）・
    //   322秒 86ms（長篠城の城兵・奥平信昌の一人目の作り 55ms）。読み込みの間に同じ見た目を一度作って消す（河田・今福と同じ prewarmLooks）
    prewarmLooks(rt, [
      { team: 1, o: { faction: 'takeda' }, list: [{ type: 'samurai', n: 1, o: { horse: true, hat: 'kabuto_m' } }, { type: 'cavalry', n: 1 }] },
      { team: 0, o: { faction: 'tokugawa' }, list: [{ type: 'busho', n: 1, o: { name: '奥平信昌', flag: 'okudaira' } }, { type: 'samurai', n: 1, o: { flag: 'okudaira' } }, { type: 'ashigaru', n: 1, o: { flag: 'okudaira' } }] },
    ]);
    // 12/12 23時 クラウド 鳶ヶ巣の一時間の持ち主（全アカウント最優先・重さ）：_f19_hikkakari ADDLOG 描かず 752秒で、目を覚ました「備の兵」の騎馬の一人目の作りが
    //   22秒 14ms・314.5秒 26ms（battle_army_kit の wakeGroup。軽い備の具足の色 armor と武田の騎馬の mounted で、上の見本と姿の鍵が違う）。
    //   酒井・武田の軽い備（tobinosu/depth.js の armor）と同じ拵えの騎馬・侍・足軽を読み込みの間に一度作って消す。数・強さ・出る時は同じ。?k1212ts=0 で前
    if (K1212TS) prewarmLooks(rt, [
      { team: 1, o: { faction: 'takeda' }, list: [{ type: 'cavalry', n: 1, o: { armor: 0x3a2622, horseBattle: 'mounted', flag: 'takeda', hat: 'kabuto' } }, { type: 'samurai', n: 1, o: { armor: 0x3a2622, flag: 'takeda', hat: 'kabuto' } }, { type: 'ashigaru', n: 1, o: { armor: 0x3a2622, flag: 'takeda', hat: 'jingasa' } }] },
      //   22.1秒 15ms は寄せの備の見せる白馬（wakeGroup の ex===2：白い毛・諏訪の兜・赤い羽織）。毛色の外は家と位で決まるので同じ拵えで先に作る
      { team: 1, o: { faction: 'takeda' }, list: [{ type: 'cavalry', n: 1, o: { armor: 0x3a2622, horseBattle: 'mounted', flag: 'takeda', hat: 'kabuto_suwa', haori: 0x701c16, trim: 0xc9a24a, horseStyle: { ...horseStyleFor(17, 2, 'takeda'), coat: 0xe9e4d6, mane: 0xc9c1ae } } }] },
      { team: 0, o: { faction: 'tokugawa' }, list: [{ type: 'cavalry', n: 1, o: { armor: 0x24221f, flag: 'katabami', hat: 'kabuto' } }, { type: 'samurai', n: 1, o: { armor: 0x24221f, flag: 'katabami', hat: 'kabuto' } }] },
    ]);

    //   253・277・413.6秒の使番の騎馬 9〜15ms（段の知らせ siegeStages の使番）＝天王寺・岩石城と同じく自分の側の家の使番を二騎作り置く（?k1212ts=0 で前）
    if (K1212TS) try { prewarmRunner(rt, 0, rt.player?.group?.faction || 'tokugawa', 2); } catch (e) { /* 出る時に作る */ }

    rt.setPhase('march');
    F.fallen = 0; F.burned = 0; F.ek = 0; F.ak = 0;
    rt.obj('yose', 'すぐ先の寄せ場へ、声を立てずに寄れ', 'main');
    rt.obj('stealth', '見張りに見つからずに寄せよ', 'side');
    // 11/19 クラウド17（はじめての中学生の bot 二回：66〜77秒、印が77〜81m 先のまま三十秒迷う。印が寄せ場へ真っすぐ向き、
    //   回り道（BYPASS＝見張りの篝火を避けて尾根の東を回る道）と違う向きを指していた）：印は回り道の次の点に立て、着くたびに先へ送る
    rt.marker('yose', () => {
      const p = rt.player?.u?.pos;
      if (!p) return YOSE;
      // 着いた点（六m 内）は飛ばして次へ送る（点の上で印が動かず、着いて六秒なにも起きなかった・11/19 中学生の bot 114・136秒）
      const B = BYPASS.slice(1);
      for (let k = 0; k < B.length; k++) { const [x, z] = B[k]; if (z < p.z - 1 && Math.hypot(x - p.x, z - p.z) > 6) {
        // 11/19 クラウド17（中学生の bot 30・36秒：道筋の点に着いても六秒なにも起きない）：点を一つ越えるたびに、組頭が次の向きを一言（8秒に一度まで）
        const F0 = rt.flags; if (F0.wpK !== k) { if (F0.wpK != null && !(F0.wpSayT > rt.t)) { F0.wpSayT = rt.t + 8; rt.say('組頭', k >= B.length - 1 ? 'あの窪みが寄せ場じゃ。もう一息' : '次の木立まで、身を低くして進め', 2.2); } F0.wpK = k; }
        return { x, z }; } }
      return YOSE;
    }, '寄せ場');
    rt.zone('yose', YOSE.x, YOSE.z, 12);
    rt.say('酒井忠次', `${nm(rt)}、山を越えて砦の背に着いた。すぐ先で組を揃えよ`, 5);
    rt.say('酒井忠次', '不意を突くため、声を立てるな。すぐ先の窪みで合図を待て', 5.5);
    // K-Simple（kaito 10/23）：号令の名や赤い輪の説明の字は出さない。赤い輪そのものと組頭の台詞で分からせる
    if (n) rt.say('組頭', '皆、離れずついて参れ。見張りの篝火には寄るな', 4.5);
  },

  // 見つかった：見張りが声を上げ、砦が目を覚ます
  detect(rt, why) {
    const F = rt.flags;
    if (F.detected || F.signal) return;
    F.detected = true;
    for (const g of F.watch || []) { for (const q of g.units) q.noTarget = false; g.noEngage = false; g.scriptWatch = false; g.stay = false; if (g.count) { g.order = 'attack'; g.seekRange = 30; } }
    rt.objFail('stealth');
    rt.banner('夜討ち、露見', why);
    rt.say('見張り', '敵じゃ！　夜討ちじゃあ！', 2.5);
    const p = rt.player.u.pos;
    rt.army.play('eshout', p, 2);
    rt.after(0.8, () => sfx('taiko', 0.8));
    for (const f of F.forts) for (const g of f.def) { g.morale = Math.min(100, g.morale + 10); g.aggro += 3; }
    rt.after(2.5, () => {
      rt.say('酒井忠次', 'ええい、気づかれたか！　待ってはおれぬ、法螺を吹け！', 3.5);
      rt.after(2.5, () => this.signal(rt));
    });
  },

  // 法螺の合図：一斉に砦へ
  signal(rt) {
    const F = rt.flags;
    if (F.signal) return;
    F.signal = rt.t;
    rt.setPhase('assault');
    if (K1219RC && rt.G.lord) tobiRearCamp(rt);   // 谷の陣の留守の兵は開戦から陣幕の前に（12/19 12:55：殿の版だけ。足軽の版は前の通り合流の段で組む＝act bot 1253-4 足軽が合流の段で本陣の旗本に止められ時切れ・切り分けまで変えない）
    // 11/19 クラウド17（中学生の bot 二回：落とした君ヶ伏床の曲輪の中 (25,-36) から次の砦の印へ真っすぐ出ようとして柵に当たり、
    //   「進めない」「4/5 のまま三十秒、印は52〜64m 先」）：落ちた砦の中にいる間は、その砦の木戸の外への道筋に印を立てる
    rt.marker('fortExit', () => {
      const q = rt.player?.u?.pos;
      if (!q || rt.phase !== 'assault') return null;
      const f = F.forts.find((o, k) => o.fallen && k !== F.fi && inFort(q, o));
      if (!f) { F.exitStall = null; return null; }
      // 12/05 20:50 クラウド 鳶ヶ巣の一時間の持ち主（act bot 2038 信長で出陣 POSLOG 212〜228秒）：落とした中山の曲輪の内で『砦の木戸』と『櫓（火をかける）』の
      //   二つの印が同時に立ち、本人は櫓へ向かって木戸の印の七歩で止まり「着いても6秒なにも起きない」★★（1114 の姥ヶ懐 (63,-34) も同じ並び）。
      //   その砦の櫓がまだ焼けていない間は、木戸の印を立てない（行き先は櫓の印一つ。焼けたら木戸の印）
      if (!f.burned && rt.interacts.some((x) => x.id === 'burn' + F.forts.indexOf(f))) { F.exitStall = null; return null; }
      // 11/19 クラウド17（中学生の bot 113秒：出口の点に着いても印が同じ所に残り六秒なにも起きない）：点の三m 内に四秒いれば、
      //   組頭が木戸を指して呼び、印を木戸の外（曲輪の外の四m 先）へ送る
      const w = exitWp(f, q), S0 = F.exitStall;
      // 12/12 19:35 クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 足軽 1908-2 POSLOG 311〜339秒）：落とした君ヶ伏床の内 (27,-28) で、本人が木戸の印 (26,-23) の五m で
      //   目を覚ました備の兵と打ち合って止まり「着いても6秒なにも起きない」★★（三m の内に入らず呼びが来ない）。印の五m 内に二秒で木戸の外へ送る
      // 12/26 15:55 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile --q=mode=lord 1546 132秒 ★★「着いても6秒なにも起きない」：落とした君ヶ伏床の内 (27,-31) で
      //   木戸の印 (21,-32) の六m に馬上の殿が六秒いて、五m の内に入らず呼びが来なかった＝馬は小回りが利かず印の五m に入りにくい）：
      //   印の八m 内（遊ぶ人が「着いた」と見る十m より内）に二秒で木戸の外へ送る。?k1226ex=0 で前の五m
      // 12/28 12:20 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 1133 足軽 177秒 ★★「着いても6秒なにも起きない」印『砦の木戸』）：
      //   遊ぶ人（と bot）が「着いた」と見るのは印の十m 内なのに、呼びは八m 内に二秒からで、八〜十m で止まる本人には何も起きなかった。
      //   呼びは「着いた」と同じ十m 内に二秒から（印を木戸の外へ送る所は同じ）。?k1228kd=0 で前の八m
      if (Math.hypot(w.x - q.x, w.z - q.z) < (K1228KD ? 10 : K1226EX ? 8 : 5)) {
        if (!S0 || S0.f !== f) F.exitStall = { f, t: rt.t };
        else if (rt.t - S0.t > 2 && !S0.said) { S0.said = true; rt.say('組頭', `${f.name}の木戸はこちらじゃ！　続け！`, 2.4); }
      } else if (S0 && !S0.said) F.exitStall = null;
      // K1228KD（act bot --mobile 1207 足軽 180〜189秒 POSLOG：君ヶ伏床の曲輪の内 (27,-32) で呼びの後に印が木戸の外 (26,-22) へ跳び、
      //   本人は蔀の柵へ真っすぐ向かって速0.0 のまま止まった＝★★「着いても6秒」の根）：蔀の内で、まだ蔀の端の外へ横に寄れていない間（または蔀から四歩より奥）は、
      //   呼びの後も抜け道の点（exitWp）を指す。蔀の端の外で蔀の際にいれば、前の通り木戸の外を指す（1214 中山 (-11,-35)：抜け道の点の三歩手前で四十秒止まった）
      const kdIn = K1228KD && q.z < f.zw - 0.2 && (q.z < f.zw - 4 || f.side * (q.x - (f.x + f.side * (f.g + 2.6))) < -1.2);
      if (F.exitStall?.said && !kdIn) return { x: f.x, z: f.zg + 4 };   // 虎口（木戸）の外
      return w;
    }, '砦の木戸', { h: 1.5 });
    // 合図の後は見張りも普通の敵（見つからずに寄せた時・信長で出陣の時も、狙いの外のまま残さない）
    for (const g of F.watch || []) { for (const q of g.units) q.noTarget = false; g.noEngage = false; g.scriptWatch = false; g.stay = false; }
    sfx('horagai', 1);
    // 11/18 クラウド k365-cloud-17（質の照らし：200秒に本人が砦の柵の外を一人で回り、そばに味方がいない）：
    //   寄せの間は本物の『酒井の供回り』十二人が本人の左右に並んで付き従う（本人の組が無い足軽の時も、塊の中で寄せる）
    if (!rt.G.lord) {
      const P0 = rt.player.u.pos;
      // K1228EC（act bot --mobile 1533 POSLOG：法螺の後の『酒井の供回り』が十二人でなく二人＝生きた本物の上限 百五十で名の無い十一人が削られた）：
      //   本人の脇の組なので書いた十二人を上限の外で出す（共通の capKeep・小谷の大野木屋敷と同じ手）。?k1228ec=0 で前
      F.escortG = allyGroup(rt, { faction: 'tokugawa', name: '酒井の供回り', anchor: { x: P0.x, z: P0.z }, facing: Math.PI, width: 10, aggro: 6, seekRange: 10, noRout: true, order: 'hold', formation: 'line', morale: 100, dmgMult: 0.6, fleeDir: { x: 0, z: 1 }, ...(K1228EC ? { capKeep: 12 } : {}) },
        [{ type: 'samurai', n: 1, o: { flag: 'katabami' } }, { type: 'ashigaru', n: 11, o: { flag: 'katabami', keep: true } }]);
      F.escortG.defMult = 2;
    }
    rt.after(0.4, () => sfx('taiko', 1));
    applyLook(rt, 'dawn');
    rt.banner('法螺の合図', '夜が白む。一斉に砦へかかる');
    rt.say('酒井忠次', '今ぞ！　砦へかかれ！　鉄砲衆、放て！', 3.5);
    rt.say('遠くの声', '砦へかかれ！', 2.5);
    if (rt.squad.length) rt.say('組頭', '砦の口へ！　組の者、続け！', 3);
    // 間に合わなかった寄せ場の任務
    if (!F.yoseDone) { if (F.detected) rt.objRemove('yose'); else rt.objFail('yose'); rt.unmark('yose'); rt.unzone('yose'); }
    if (!F.detected) {
      rt.objDone('stealth');
      rt.award((t) => t.side.push('見つからずに寄せた'), '副任務：見つからずに寄せた');
    }
    // K1225WT（12/25 14:10 UTC クラウド 鳶ヶ巣の持ち主・K1497「達成しやすくチェックが頻繁だと簡単すぎる」）：法螺を待つだけの言い付けは
    //   本人が骨を折らずに済むので〔済〕の印を出さず静かに外す（合図・段・副任務『見つからずに寄せよ』は同じ）。?k1225wt=0 で前
    if (/[?&]k1225wt=0/.test(globalThis.location?.search || '')) rt.objDone('wait');
    rt.objRemove('wait');
    rt.after(5, () => { rt.objRemove('yose'); if (!F.detected) rt.objRemove('stealth'); });
    // 見張りは砦へ逃げ込む
    F.watch.forEach((g, i) => { rt.unmark('watch' + i); rt.scene.remove(g.ringM); if (g.count) { g.noRout = false; g.morale = 0; } });
    // 列が着いていなければ、そのまま寄せ場へ急がせる
    for (const g of F.col) if (!g.arrived) { g.speed = 4; g.formation = 'loose'; }
    // 森の大軍も尾根へ
    for (const h of F.hosts) h.go = true;
    // 別の手は少し遅れて久間山へかかる
    rt.after(40, () => { const K = F.kumaHand; F.forts[3].assaultAt = rt.t; K.order = 'assault'; K.assault = fortRoute(rt, F.forts[3]); K.speed = 3; K.formation = 'loose'; });
    for (const g of F.guns) { g.fire = true; g.holdFire = false; }
    F.fortsTxt = !rt.G.lord && (rt.G.rank || 0) >= 3 ? '先手の一手を預かり、尾根の砦を落とせ' : '尾根の砦を落とせ';   // 足軽大将ほどの者は、砦の攻め口の一手を預かる
    rt.obj('forts', `${F.fortsTxt}（0/5）`, 'main');
    if (F.fortsTxt !== '尾根の砦を落とせ') rt.after(3, () => rt.say('酒井忠次', `${nm(rt)}、その方は先手の一手じゃ。組を率いて砦の口を破れ`, 3.5));
    rt.obj('burn', '落とした砦の櫓に火をかけよ（0/3）', 'side');
    this.attackFort(rt, 0);
    // 最初の一斉射撃
    rt.after(1.2, () => {
      const f = F.forts[0];
      // K708（kaito 11/26「演出のために倒すのはやめて」「その分もっと鉄砲とかが打たれるように」）：一斉射は煙と音の飾りでなく、鉄砲衆の本物の弾（込め終えた者が砦の守兵へ放つ）。
      //   届く者が一人も居ない時だけ、前の通り煙と音で知らせる
      let shot = 0;
      for (const g of F.guns) shot += rt.army.scriptSalvo(g, f.def, 10, 100) || 0;
      if (!shot) {
        for (let i = 0; i < 8; i++) rt.army.smoke(f.x - 14 + i * 4, rt.world.heightAt(f.x, f.z + f.rz + 18) + 1.4, f.z + f.rz + 18, 0, -1);
        rt.army.play('gun', { x: f.x, z: f.z + f.rz + 18 }, 1.5);
      }
      rt.banner('一斉射', '鉄砲衆が、寝込みの砦へ揃えて放つ');
      for (const g of f.def) g.morale = Math.max(10, g.morale - 22);
    });
  },

  attackFort(rt, i) {
    const F = rt.flags;
    const f = F.forts[i];
    F.fi = i;
    F.fortT = rt.t;
    F.noVolley = true;   // 11/18 クラウド：寝込みを襲われた砦。塀からの石と矢の連射（siege_feel）で、固まって寄せる槍組四十人が十人の守兵に二十七秒で二百発を浴びて倒れていた。木戸の上の石だけ残す
    f.assaultAt = rt.t;
    rt.marker('fort', { x: f.x, z: f.z }, () => `${f.name}砦・${moraleWord(Math.max(...f.def.map((g) => (g.count ? g.morale : 0))))}`, { red: true });
    rt.marker('mouth', { x: f.x, z: f.zg + 1 }, () => (f.gate.alive ? `${f.name}の木戸（味方が破る）` : `${f.name}の虎口`), { h: 2 });
    rt.objProgress('forts', `いま：${f.name}砦`);
    // 11/18 クラウド kaito2（17:49 act bot）：久間山を落とした別の手が、その後も久間山へ寄せる下知のまま曲輪の南 (-51,-38) に二人残り、
    //   鳶ヶ巣山を攻める間じゅう百六十秒「敵を前に止まった」。鳶ヶ巣山へは槍組と一緒に寄せる
    if (f.key === 'tobi' && F.kumaHand && F.kumaHand.count > 0 && !F.spears.includes(F.kumaHand)) F.spears.push(F.kumaHand);
    // 待機中の弓は射程の設定より遠く、六十歩まで射上げる。半径五歩の控え場全体を木戸から六十歩より外へ置く。
    // 12/05 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0431 足軽 POSLOG）：控え場が木戸の七十歩後ろで、先に砦の前まで来ていた本人が
    //   (54,20)→(29,44) へ二十五歩戻って待ち、木戸が破れてから七十歩を歩く間に君ヶ伏床の守兵が崩れ、討ち取り0のまま三つ目の砦へ（6分で3〜4人＝退屈）。
    //   柵の内の弓・鉄砲は今は二十一・二十八歩までなので（guard の range）、控え場は木戸の三十四歩後ろ（半径五歩の縁で二十九歩＝鉄砲の届かぬ所）に寄せる
    f.waitAt = { x: f.x + 3, z: f.zg + 34 };
    if (f.gate.alive) {
      rt.zone('hikae', f.waitAt.x, f.waitAt.z, 5);
      rt.marker('hikae', f.waitAt, '控え場（矢の届かぬ所）', { h: 1.5 });
      rt.after(i === 0 ? 4 : 2, () => { if (f.gate.alive) rt.say('酒井忠次', '控え場で組をそろえよ。木戸が破れたら、一気に入れ！', 4.5); });
    }
    // K358：四千の別働隊。前の砦で槍組が減っていれば、森の後続から新しい槍組を出して入れ替える（二つ目の砦から本人一人で入っていた）
    if (i > 0 && F.spears.reduce((a, g) => a + g.count, 0) < 20) {
      const c = F.sakaiG.center();
      F.spears.push(allyGroup(rt, { faction: 'tokugawa', name: '後続の槍組', anchor: { x: c.x, z: c.z + 8 }, facing: Math.PI, noRout: true, aggro: 6, morale: 100, dmgMult: 0.85, fleeDir: { x: 0, z: 1 } },
        [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 14, o: { flag: 'katabami', keep: true } }]));
      rt.say('酒井忠次', '後ろの槍組、前へ！　入れ替われ！', 3);
    }
    for (const g of F.spears) {
      g.defMult = 2.5;   // K358：寝込みの守兵の叩きは揃いが悪い。槍組は口で一度に二十人余り討たれ（叩きの拍子が揃う）、砦が落ちずに止まっていた
      g.order = 'assault'; g.assault = fortRoute(rt, f); g.formation = 'loose'; g.speed = 3.6;
      // 11/29 クラウド 鳶ヶ巣の一時間の持ち主：足軽の版は手前の四つの砦でも槍組の打ち込みを鳶ヶ巣山と同じ 0.6 に（本人が木戸を越える前に守兵が刈り尽くされ、味方の討ち取り九十余り・本人 3人）
      if (f.key !== 'tobi') g.dmgMult = Math.min(g.dmgMult ?? 1, 0.6);   // 12/05：信長で出陣も同じ（殿が入る前に刈り尽くされ6分で1〜4人）
      for (const u of g.units) u.aiT = Math.random() * 0.6;
    }
    // 11/18 クラウド kaito2（18:02 act bot）：鳶ヶ巣山の段で、鉄砲衆が塀の内の敵へ寄ろうとして曲輪の東の斜面 (-78,-31)・(-86,-18) で二十秒止まった。
    //   鳶ヶ巣山（土塁の高い大きな曲輪）では持ち場に立って塀へ撃つ（寄せるのは槍組）
    // K708（kaito 11/26「その分もっと鉄砲とかが打たれるように」・11/28 クラウド 鳶ヶ巣の持ち主）：描かずの数え（300秒）で味方の鉄砲衆二十挺が二十六発だけ。
    //   構えの判断の九割が「弾の通り道に味方」（木戸へ寄せる槍組の真後ろ・十五歩下に据えていた）。手前の四つの砦では木戸の斜め下の両脇（曲輪の端から七歩外・九歩下）に据え、
    //   槍組の頭越しでなく横から曲輪の内を撃つ（鳶ヶ巣山は前の通り：土塁の高い大きな曲輪で、斜面に据えると止まった）
    const side = f.key === 'tobi' ? 10 : f.rx + 7, back = f.key === 'tobi' ? 15 : 9;
    F.guns.forEach((g, k) => { g.order = f.key === 'tobi' ? 'hold' : 'attack'; g.seekRange = 34; g.formation = 'line'; g.anchor = { x: f.x + (k ? side : -side), z: f.z + f.rz + back }; g.facing = Math.PI; });
    const S = F.sakaiG;
    // 12/05 10:50 クラウド 鳶ヶ巣の一時間の持ち主（act bot POSLOG_X 1044 信長で出陣 148秒）：控え場（木戸の三十四歩後ろ）に本人が着くと
    //   二十歩内の味方が0人（酒井隊は木戸の十二歩前・槍組は口）で、画は杉林に本人一人。木戸が立っている間は、酒井の本隊（馬印と供）を
    //   控え場の北の縁（木戸から三十歩・矢の届かぬ所）に据え、本人が組をそろえる場に大将の塊が立つようにする
    S.order = 'move'; S.dest = f.gate.alive && f.waitAt ? { x: f.waitAt.x - 4, z: f.waitAt.z - 4 } : { x: f.x + 5, z: f.z + f.rz + 12 }; S.speed = 3.2;
    S.onArrive = (g) => { g.order = 'hold'; g.facing = Math.PI; };
    // 夜明け前から五つの砦を続けて攻める長い戦：組頭候補までの時は、砦の守兵の打ち込みを少し軽く（寝込みを襲われた守兵）
    for (const g of f.def) { g.aggro = 12; if (!g._soft) {   // K358：身分に関わらず（足軽大将・信長で出陣でも act bot が3回とも倒れた）
        g._soft = true; g.dmgMult = (g.dmgMult || 1) * 0.8; } }
    if (i > 0) rt.after(7, () => { if (F.fi === i && !f.fallen) volley(rt, F.guns, { who: '酒井忠次', waitLine: '', line: `鉄砲衆、${f.name}の塀へ放て！　崩れた所へ槍を入れよ`, r: 60, hit: 16 }); });
    // K708：「放て」の声に本物の弾を揃える（槍組が木戸へ取り付く前・込め終えた者だけ。乱戦では味方が射線を塞いで撃てないので、寄せの前に一度）
    if (i > 0) rt.after(9.5, () => { if (F.fi === i && !f.fallen) for (const g of F.guns) rt.army.scriptSalvo(g, f.def, 10, 70); });
    if (f.key === 'naka' && !F.kumaCav) {
      F.kumaCav = true;
      rt.after(10, () => {
        if (f.fallen) return;
        // K712（kaito 11/26「兵が近くでループしてくるのはやめて」・11/28 クラウド 鳶ヶ巣の持ち主）：持ち場 (-42,-92) は本人の 90m ほど先で、中山の柵を挟むので
        //   共通の 120m 先へ移す決まり（bhelp.js enemyGroup の k712Walled）から外れ、描かずの数えで 89m に湧いていた。谷の奥（本人→持ち場の向きの 125m 先）に立てて持ち場へ駆け上がらせる
        const cAt = { x: f.x - 26, z: -92 }, P0 = rt.player?.u?.pos;
        const cFar = P0 && Math.hypot(cAt.x - P0.x, cAt.z - P0.z) < 120 ? k712FarSpot(rt, cAt) : null;
        // 11/29 09:55 クラウド 鳶ヶ巣の持ち主（K564）：spawn_scan（携帯の見なし・60ms 越え）で 122秒 63ms（この騎馬六騎を一コマで作る 36ms）。
        //   一コマ二人ずつ（queue 'rest'）にし、行軍と F.cav（数が0で崩れた扱い）は揃ってから
        const c = enemyGroup(rt, { faction: 'takeda', name: '武田の騎馬の後詰', anchor: cFar || cAt, fixed: !!cFar, facing: 0, order: 'attack', seekRange: 70, aggro: 14, width: 8, morale: 85, fleeDir: { x: 0, z: -1 }, dmgMult: 0.45, speed: 3.2,
          queue: 'rest', onFull: (q) => { if (cFar) k712March(rt, q, cAt); F.cav = q; } },
          [{ type: 'samurai', n: 1, o: { horse: true, hat: 'kabuto_m' } }, { type: 'cavalry', n: 5 }]);
        KIT.backOf(rt, c, { flag: 'takeda', armor: 0x3a2622, kind: 'cavalry', w: 22, depth: 14, count: 140, gap: 4, seed: 97, stop: () => c.center().z > -70 });
        rt.banner('武田の騎馬', '谷の向こうから、砦の後詰が駆け上がる');
        rt.say('酒井忠次', '騎馬じゃ！　柵を背に槍を立てよ。細道で一騎ずつ落とせ！', 4.5);
        rt.marker('kcav', centerOf(c), () => `武田の騎馬・${moraleWord(c.morale)}`, { red: true, group: c });
        // 判断：騎馬をどう受けるか（時間切れは柵を背に受ける）
        rt.after(2, () => rt.choose('武田の騎馬が谷から駆け上がる。どう受ける？', [
          { label: '砦の柵を背に、槍を立てて受ける', note: '堅い。騎馬の勢いを殺せる。手柄は並' },
          { label: '騎馬の横へ回り込んで突く', note: '崩せば大手柄。踏まれやすい' },
        ], (k) => {
          F.cavSide = k === 1;
          if (k === 0) { c.dmgMult = 0.45; rt.say('酒井忠次', 'よし、槍を立てよ！　馬は槍の穂先へは突っ込めぬ', 3); }
          else rt.say('酒井忠次', '横じゃ、横を突け！　馬は横へは曲がれぬ', 3);
        }, 14));
        rt.after(90, () => { if (c.count && !c.routed) { c.noRout = false; c.morale = 0; F.cavLate = true; } rt.unmark('kcav'); });
      });
    }
    if (f.key === 'tobi') {
      // 最後の砦は旗本が固い。味方は遠巻きに撃ち、口で押し合う
      for (const g of F.guns) g.dmgMult = 0.25;
      for (const g of F.spears) g.dmgMult = rt.squad.length ? 0.45 : 0.6;
      rt.obj('nobuzane', '鳶ヶ巣山砦の河窪信実を討て', 'main');
      rt.marker('nobu', unitPos(F.nobuzane), '河窪信実', { red: true });
      applyLook(rt, 'morning');
    }
  },

  fortFell(rt, i, byOthers) {
    const F = rt.flags;
    const f = F.forts[i];
    if (f.fallen) return;
    f.fallen = true;
    F.fallen++;
    try { const D = F.depth && F.depth.B; if (D) depthRout(D, 'f_' + (f.key || FORTS[i].key)); } catch (e) { /* 無くても進む */ }   // 砦の裏の備も崩れる
    openGate(rt, f);
    // 砦を一つ落とすごとに、次の砦へ向かう間に息を整え、傷を縛る（五つの砦を続けて攻める長い夜明け。組頭候補まで）
    { const u = rt.player.u; if (u.hp < u.maxHp * 0.7 && rt.player.treatWounds(0.3)) rt.bark('砦を落とした。息を整え、傷を縛った'); }
    f.yagura.userData.lookout.visible = false;
    for (const g of f.def) if (g.count) { g.noRout = false; g.morale = 0; }
    // 櫓の実兵は共通の仕組みで別に作られる。落ちた砦の射手も守兵とともに北へ退かせる。
    // 11/18 クラウド kaito2（14:50 POSLOG）：櫓の足場が柵の際にあると置き場が砦の外に測られ、落ちた君ヶ伏床の櫓に射手が二人残った（hold）。柵の外三歩まで含めて退かせる
    //   rt.perch は最後に作った城の櫓だけを持つ（ほかの櫓の守りが漏れた）。名で拾う組も合わせて見る
    const towerGs = new Set([...(rt.perch?.posts || []).map((q) => q.group), ...rt.army.groups.filter((g) => /物見櫓の守り|隅櫓の守り|櫓門の守り/.test(g.name || ''))]);
    for (const g of towerGs) {
      // 11/18 クラウド kaito2（15:48 POSLOG）：落ちた中山の際（柵の外五〜六歩）の物見櫓の射手二人が残って撃ち、足軽の bot が (-23,-25) で避ける横歩きを八十秒続け鳶ヶ巣山へ向かわなかった。柵の外十二歩まで退かせる
      if (!g || g.team !== 1 || !inFort(g.anchor, f, -12)) continue;
      g.fire = false; g.holdFire = true;
      g.noRout = false; g.morale = 0; g.order = 'flee'; g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true;
      for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; u.swing = null; u.aiT = 0; }
      // 11/28 クラウド 鳶ヶ巣の持ち主（act bot POSLOG 0500）：逃げの下知でも櫓の上（高さ34）からは降りられず、落ちた君ヶ伏床の櫓に射手二人が残り、
      //   足軽の bot が櫓の下 (33,-17) で二百秒余り回り続けて鳶ヶ巣山へ向かわなかった（4/5 から 5/5 まで220秒・合流は打ち切り）。
      //   鳶ヶ巣山が落ちた時と同じく、櫓の射手は搦手から降りて去ったものとして八秒後に外す
      rt.after(8, () => { for (const u of g.units) if (u.alive) { if (K1226TV) tbGone(rt, u); else rt.army.despawn(u); } });
    }
    rt.obj('forts', `${F.fortsTxt || '尾根の砦を落とせ'}（${F.fallen}/5）`, 'main');
    if (f.key !== 'tobi') rt.banner(`${f.name}砦、落ちたり`, byOthers ? '別の手が攻め落とした' : `残る砦 ${5 - F.fallen}`);
    sfx('horagai', 0.6);
    rt.army.play('eshout', { x: f.x, z: f.z }, 1.6);
    if (byOthers) {
      rt.say('伝令', `${f.name}、別手が攻め落とし申した！`, 3.5);
      this.burn(rt, i, false);
      return;
    }
    rt.unmark('fort'); rt.unmark('mouth'); rt.unzone('hikae'); rt.unmark('hikae');
    // 櫓に火をかける
    // 11/18 クラウド kaito2（POSLOG 2104・2109）：櫓の南は柵に近く、届く内でも一番近い札が「柵を引き倒す」になり（歩きが塞がると柵は先に立つ）、E を押しても火がかからず四十秒立った。届く内なら火の札を先に出す
    rt.addInteract('burn' + i, { x: f.yx, z: f.yz + 1.8 }, '櫓に火をかける', () => this.burn(rt, i, true), { r: 3.6, hold: 1.5, prio: 12 });
    // 11/19 クラウド kaito2（ledger 1314・POSLOG 2256・2301）：馬上の殿は馬の体と回りの大きさで櫓の脚と柵の間に寄り切れず、
    //   櫓の東の脇 (-17,-39) で札の外に止まって三十秒焼けなかった。馬上の時だけ届きを一歩広げる（徒歩は三歩半のまま）
    { const bi = rt.interacts[rt.interacts.length - 1]; Object.defineProperty(bi, 'r', { get: () => (rt.player?.mounted ? 4.8 : 3.6), configurable: true }); }
    rt.marker('yagura' + i, { x: f.yx, z: f.yz, y: rt.world.heightAt(f.yx, f.yz) + f.yagura.userData.H }, '櫓（火をかける）', { h: 1 });
    rt.after(60, () => { if (!f.burned) { this.burn(rt, i, false); rt.bark(`${f.name}の櫓に、味方が火をかけた`); } });
    f.burnFarT = rt.t;
  },

  burn(rt, i, mine) {
    const F = rt.flags;
    const f = F.forts[i];
    if (f.burned) return;
    f.burned = true;
    rt.uninteract('burn' + i);
    rt.unmark('yagura' + i);
    const W = rt.world;
    const H = f.yagura.userData.H;
    f.yagura.userData.lookout.visible = false;
    f.fires = [W.addFire(f.yx, f.yz, { h: H - 0.4 }), W.addFire(f.yx + 0.7, f.yz - 0.5, { h: H + 0.8 }), W.addFire(f.yx - 0.6, f.yz + 0.4, { h: 0.3 })];
    f.burnT = 0;
    sfx('wood', 0.8);
    if (mine && F.burned < 3) {
      F.burned++;
      rt.objProgress('burn', '');
      rt.obj('burn', `落とした砦の櫓に火をかけよ（${Math.min(3, F.burned)}/3）`, 'side');
      rt.bark(`${f.name}の櫓に火をかけた`);
      if (F.burned === 3) {
        rt.objDone('burn');
        rt.award((t) => t.side.push('砦の櫓を焼いた'), '副任務：砦の櫓を焼いた');
        rt.say('酒井忠次', '櫓が燃えれば、長篠の城からも見えよう。ようやった', 3);
      }
    }
  },

  update(rt, dt) {
    const F = rt.flags;
    const p = rt.player.u.pos;
    tobiPlayerFoes(rt, dt);   // 本人の傍の守兵を本人の手に残す
    tbGoneTick(rt, dt);   // 12/26 映っていた兵は枠の外へ出てから外す
    tobiMemTrim(rt, dt);   // K564 記憶3〜4GB の携帯は本物の兵を予算の内へ
    tobiFarBoxWay(rt);   // K1224FB 遠い兵が置き物の箱に塞がれ続けたら端の道・横の空きへ
    // 11/22 クラウド 鳶ヶ巣の持ち主（K564）：道の始めの行軍の列（飾りの味方十五人・march_open.js・狙われず斬り合わない）が
    //   合流の段（270〜300秒）に本人の百五十m 後ろで立ち続け、mem=3 の兵の数を 185〜195 へ押し上げていた（予算180）。
    //   天王寺砦と同じ手：45秒より後、列の誰もが本人の七十m の外なら列ごと外す
    { const mg = F.marchG;
      if (mg && !F._mgOff && rt.t > 45 && rt.player.u.alive && (F._mgT = (F._mgT || 0) - dt) <= 0) {
        F._mgT = 1;
        const us = (mg.units || []).filter((u) => u.alive && !u.gone);
        if (!us.length) F._mgOff = true;
        else if (!us.some((u) => Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 70) && !(K1226TV && us.some((u) => tbInFrame(rt, u)))) { for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } F._mgOff = true; }
      }
    }
    // 12/05 10:45 クラウド 鳶ヶ巣の一時間の持ち主（act bot POSLOG_X 1038・物差し③⑥）：落とした砦の『櫓（火をかける）』の印が残り、
    //   本人が次の砦へ向かう隊から四十歩戻って姥ヶ懐の曲輪 (70,-30) へ一人で入り、二十歩内の味方が十五人（供回りだけ）に痩せた。
    //   隊が次の砦へかかった後、本人が櫓から三十歩より離れて八秒たてば、味方が火をかけて印を消す（後ろへ引き戻さない）
    if ((F._burnT = (F._burnT || 0) - dt) <= 0) {
      F._burnT = 1;
      F.forts.forEach((f, k) => {
        if (!f.fallen || f.burned || f.burnFarT == null || k === F.fi && !F.forts.every((o) => o.fallen)) return;
        if (Math.hypot(f.yx - p.x, f.yz - p.z) > 30 && rt.t - f.burnFarT > 8) { this.burn(rt, k, false); rt.bark(`${f.name}の櫓に、味方が火をかけた`); }
      });
    }
    // 酒井の供回りは二秒ごとに本人の横へ持ち場を移す（背に置くとカメラの後ろに隠れる）
    if (F.escortG && F.escortG.count && !F.escortG.routed && rt.t > (F.escortT || 0)) {
      F.escortT = rt.t + 2;
      F.escortG.anchor = { x: p.x, z: p.z - 1 }; F.escortG.dest = null;
      // 11/18 クラウド kaito2（20:36 act bot）：本人が砦の木戸を出入りすると、供回りは柵の向こうの持ち場へ真っすぐ歩き、
      //   君ヶ伏床の枡 (25,-29)・曲輪の東 (37,-31) で二十秒止まった。本人と柵の内外が違う間は、木戸を通る道（攻め口の道と同じ）で追う
      const split = F.escortG.units.some((u) => u.alive && !u.fleeing && F.forts.some((q) => inFort(u.pos, q, -0.4) !== inFort(p, q, -0.4)));
      if (split) { F.escortG.order = 'assault'; F.escortG.assault = F.escortRoute || (F.escortRoute = escortRoute(rt)); F.escortG.speed = 4; }
      else F.escortG.order = 'hold';
    }
    if (K1228ER) tobiEscortRefill(rt, p);
    { const O = F.escortOld;   // K1228ER：足す前の供回りの残り
      if (O && O.count && !O.routed && rt.t > (F.escortOT || 0)) { F.escortOT = rt.t + 2; O.anchor = { x: p.x + 3, z: p.z - 1 }; O.dest = null;
        const split = O.units.some((u) => u.alive && !u.fleeing && F.forts.some((q) => inFort(u.pos, q, -0.4) !== inFort(p, q, -0.4)));
        if (split) { O.order = 'assault'; O.assault = F.escortRoute || (F.escortRoute = escortRoute(rt)); O.speed = 4; } else O.order = 'hold'; } }
    // 櫓の実兵は setup の後に作られる。守兵と同じ射程にし、離れた砦や控え場まで撃たせない。
    if (!F.perchRangeSet && rt.perch?.started) {
      for (const post of rt.perch.posts) {
        const g = post.group;
        if (!g || g.team !== 1 || !F.forts.some((f) => inFort(g.anchor, f))) continue;
        for (const u of g.units) if (u.type === 'bow' || u.type === 'gun') u.range = u.type === 'bow' ? 21 : 28;
        g.dmgMult = Math.min(g.dmgMult || 1, 0.5);   // K358：夜明けの薄明かりの櫓の矢は当たりが浅い
      }
      F.perchRangeSet = true;
    }
    for (const h of F.hosts) moveHost(rt, h, dt);
    KIT.backTick(rt);
    LIVE.stamp++;   // 1/2：裏の備の箱の表（liveBoxes）を一コマに一度だけ拾い直す
    // 12/12 クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 殿 0450：殿が鳶ヶ巣山の虎口の外二十八歩 (-92,3) で下知する間に、遠くの武田の備が目を覚ました
    //   「本陣の旗本」（battle_army_kit.js wakeGroup・侍四・足軽六）に囲まれ、侍の一太刀47・足軽39 を三秒で受けて倒れた＝砦の守り・谷の陣は殿に六割・四割なのに、
    //   目を覚ました備だけ並みの刃だった）。殿の版では、目を覚ました武田の備の刃も殿に当たる時だけ六割に（味方との斬り合いは変えない・?k1212tw=0 で前）
    // 12/12 09:40 クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 足軽 0925-2：合流の段 300〜347秒、目を覚ました「備の兵」の騎馬の一太刀60・足軽50・侍60 を
    //   命100の足軽が受け、囲まれて倒れた＝姥ヶ懐の守兵の侍は23）。足軽の版も、目を覚ました備の刃を本人に当たる時だけ四割（砦の守りの侍の一太刀23 と揃える）・打ちかかるのは三人まで（殿の版と同じ形・?k1212ta=0 で前）
    if ((rt.G.lord || K1212TA) && (F._wkT = (F._wkT || 0) - dt) <= 0) {
      F._wkT = 1;
      if (!(typeof window !== 'undefined' && window.location && /[?&]k1212tw=0/.test(window.location.search))) {
        for (const g of rt.army.groups) {
          if (g._tobiWk || g.team === rt.player.u.team || !/^(本陣の旗本|備の兵)$/.test(g.name || '')) continue;
          g._tobiWk = 1; g.dmgMultPlayer = Math.min(g.dmgMultPlayer ?? 9, (g.dmgMult ?? 1) * (rt.G.lord && !K1212TN ? 0.6 : 0.4)); g.dmgMultPlayerMelee = true;
          if (K1212TA && !(g.gunMultPlayer <= 0.6)) g.gunMultPlayer = 0.6;   // 12/12 10:00 クラウド：夜明け前の暗がりの矢も本人に六割（act bot 0944 信長で出陣 備の兵の弓 9〜12 を二十〜三十五歩の背から六本）
        }
      }
      // 12/26 14:15 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 1400 足軽 421秒★「敵の兵 5人が遠景の大軍 #3（中心 -46,-67）の中 (-35,-61)」・1412 の POSLOG_X）：
      //   目を覚ました「備の兵」が hold に戻る持ち場が久間山の裏の備 f_kuma の箱の東の縁 (-35〜-37,-61) にあり、220〜450秒 軽い備の兵の中に立っていた。
      //   hold の持ち場が見えている裏の備の箱の中なら、退く者と同じ backBoxWay で箱の脇の外へ移す（数・目覚め・刃は同じ・?k1226bb=0 で前）
      if (K1226BB) for (const g of rt.army.groups) {
        if (g.team === rt.player.u.team || g.name !== '備の兵' || g.order !== 'hold' || !g.anchor || g._k1226bb === g.anchor) continue;
        const q = backBoxWay({ team: 1, pos: { x: g.anchor.x, z: g.anchor.z } }, g.anchor);
        g.anchor = q === g.anchor ? g.anchor : { x: q.x, z: q.z };
        g._k1226bb = g.anchor;
      }
      // 12/12 06:50 クラウド 鳶ヶ巣の一時間の持ち主（act bot 殿 POSLOG_X 旗本の数と討った者）：殿の版の負けは殿の傷でなく「本陣崩る」（lord.js：旗本が一割五分を切る）だった。
      //   鳶ヶ巣山の虎口の外 (-82,-9) で目を覚ました「本陣の旗本」の足軽が、殿に付き従う旗本（鉄砲が主・刃は二割・家の強さの比で五倍の差）を三十七秒で三十八人討ち、旗本 50→9 で負け。
      //   夜襲の寄せ手は少ない手負いで五つの砦を落とした（史実）。殿の版では、殿の旗本は本人でない刃に二倍固く（g.defMultNpc・本人の刃と矢玉は変えない・?k1212th=0 で前）
      if (K1212TH && rt.G.lord) for (const g of rt.squadGroups || []) if (!(g.defMultNpc >= 2)) g.defMultNpc = 2;
      // 12/12 12:30 クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 殿 1220・1223 POSLOG_X：目を覚ました「本陣の旗本」の出どころ）：
      //   殿を囲んだ「本陣の旗本」は、鳶ヶ巣山の裏 (-96,-63) の信実の本陣の軽い備（tobinosu/depth.js f_tobi・三百五十）が、244秒に一〜三人の隊二十余りに割れて目を覚ました物。
      //   砦の内には本物の守兵がいるので二重になり、虎口の外二十八歩で下知する殿を十八〜二十人で囲んで倒した（1220：命120→0 を二十秒・本陣の旗本の足軽の一太刀23）。
      //   殿の版では、鳶ヶ巣山が落ちるまで信実の本陣の軽い備を目覚めさせない（落ちれば depthRout で北の谷へ退く・?k1212tj=0 で前）
      // 12/12 12:35 同（act bot 殿 1227 三本＝達成2・倒れ1）：倒れの一本は鳶ヶ巣山の攻めの間、虎口の外 (-66,-21) で尾根の裏の別の軽い備から目を覚ました「備の兵」十七〜十九人（attack）に囲まれ
      //   命120→0（足軽の一太刀23・267〜295秒）。殿の版では鳶ヶ巣山が落ちるまで、武田の軽い備は全部目覚めさせない（砦の内の本物の守兵と谷の陣の留守の兵が相手・?k1212tk=0 で本陣だけ）
      // 12/12 19:30 クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 足軽 1900 POSLOG_X 650〜791秒）：足軽の版も、信実の本陣の軽い備が目を覚ました「本陣の旗本」六〜十三人が
      //   七十m 東の中山の虎口の外 (-27,-31) まで出て本人を囲み、命100→0（791秒・尾根の砦攻めの段のまま）。砦の内の本物の守兵と二重なので、足軽の版も鳶ヶ巣山が落ちるまで
      //   信実の本陣の軽い備だけは目覚めさせない（尾根の裏の「備の兵」は左右の戦の見えとして残す・?k1212to=0 で前）
      const tobiNW = rt.G.lord || K1212TO;
      if (tobiNW && !F.forts[4]?.fallen && !(typeof window !== 'undefined' && window.location && /[?&]k1212tj=0/.test(window.location.search))) {
        for (const A of rt.world.armies || []) if (!A.noWake && !A.people && (A.team === 1 || (A.team == null && /^(takeda|furin)$/.test(A.mon || ''))) && (!K1212TK || !rt.G.lord ? A.kind === 'honjin' && A.mesh && Math.hypot(A.mesh.position.x + (A.cx || 0) + 96, A.mesh.position.z + (A.cz || 0) + 63) < 20 : true)) { A.noWake = true; A._tobiNW = true; }
        // 1/2 05:40 UTC クラウド 鳶ヶ巣の一時間の持ち主 K0102NW（act bot --mobile --speed=4 描かず 0513 足軽：四つ目の砦が200秒に落ちた後、231〜417秒「尾根の砦（4/5）」のまま。
        //   本人は中山の辺り (-18,-29) で、尾根の裏の軽い備から次々に目を覚ます「備の兵」（十人の塊・attack）と百八十六秒斬り合い討17、鳶ヶ巣山へ一歩も向かえなかった）：
        //   足軽の版も、四つの砦が落ちて残りが鳶ヶ巣山だけの間は、武田の軽い備を新しく目覚めさせない（もう起きた兵はそのまま・鳶ヶ巣山が落ちれば起こし直す・?k0102nw=0 で前）
        if (K0102NW && !rt.G.lord && F.forts[3]?.fallen) for (const A of rt.world.armies || []) if (!A.noWake && !A.people && (A.team === 1 || (A.team == null && /^(takeda|furin)$/.test(A.mon || '')))) { A.noWake = true; A._k0102nw = true; }
      // 12/19 10:50 UTC クラウド 鳶ヶ巣の持ち主（act bot --mobile 殿 1041・1043 の二本とも合流の段で「本陣崩る」＝命119 のまま。鳶ヶ巣山が落ちた後に
      //   信実の本陣の軽い備（-96,-63）が目を覚まし、「本陣の旗本」が殿の旗本を討ち減らした）：信実が討たれた本陣は崩れて退く（史実）ので、殿の版では落ちた後も
      //   信実の本陣の軽い備だけは目覚めさせない（尾根の裏のほかの備は今まで通り起こす・?k1219th=0 で前）
      } else if (tobiNW) for (const A of rt.world.armies || []) if (A._k0102nw) { A.noWake = false; A._k0102nw = false; if (A._tobiNW) A._tobiNW = false; } else if (A._tobiNW) {
        //   同 10:55（1051：本陣の旗本を止めると、こんどは尾根の裏の「備の兵」五十七が殿の旗本を討ち減らし本陣崩る）→ 殿の版は落ちた後も武田の軽い備を全部起こさない
        //   （砦が落ちた武田は谷の陣へ退いた。合流の段の相手は谷の陣の留守の兵＝本物）
        if (K1219TH && rt.G.lord) continue;
        if (K1219TA && !rt.G.lord) continue;   // 足軽の版：_tobiNW は信実の本陣だけ（K1212TO）
        A.noWake = false; A._tobiNW = false;
      }
    }
    // 12/12 06:40 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0513・0513-2 殿 POSLOG_X：刃を六割にしても、目を覚ました「本陣の旗本」が二十二〜二十四人の塊で
    //   中山と鳶ヶ巣山の間の尾根 (-55,-22)・虎口の外 (-70,5) へ下りて殿を囲み、六歩内に足軽二十二・侍二、三秒で命115→79→倒れ）。
    //   殿の版では、谷の陣（campDuel）と同じ形で、目を覚ました武田の備のうち殿の九歩半の内で殿へ打ちかかるのは近い三人まで。
    //   四人目から先は、振りかぶっていなければ殿の脇の味方へ向け、味方がいなければ殿から十一歩へ一歩引く（?k1212td=0 で前）
    if ((rt.G.lord || K1212TA) && K1212TD && (F._wdT = (F._wdT || 0) - dt) <= 0) {
      F._wdT = 0.5;
      const PU = rt.player.u, p = PU.pos, near = [];
      rt.army.forNear(p.x, p.z, 9.5, (q) => { if (q.alive && !q.fleeing && q.team !== PU.team && q.group && /^(本陣の旗本|備の兵)$/.test(q.group.name || '')) near.push(q); });
      if (near.length > 3) {
        near.sort((a, c) => Math.hypot(a.pos.x - p.x, a.pos.z - p.z) - Math.hypot(c.pos.x - p.x, c.pos.z - p.z));
        for (let k = 3; k < near.length; k++) {
          const q = near[k];
          if (q.swing) continue;
          const o = rt.army.nearestEnemy(q, 6, (x) => !x.isPlayer && !x.isStruct);
          if (o) { q.target = o; q.watch = null; q.atk = null; q.aiT = Math.max(q.aiT || 0, 0.6); continue; }
          const dx = q.pos.x - p.x, dz = q.pos.z - p.z, dl = Math.hypot(dx, dz) || 1;
          q.target = null; q.atk = null; q.bind = null; q.watch = null;
          q.moveTo = { x: p.x + dx / dl * 11, z: p.z + dz / dl * 11 }; q.aiT = Math.max(q.aiT || 0, 0.9);
        }
      }
    }
    // 12/12 07:20 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0658-2 殿 73秒〜：落とした姥ヶ懐の曲輪の内 (63,-34) で、馬上の殿が寄せ集まった味方（二・二歩内に四〜八人）に
    //   囲まれ、木戸の印 (71,-31) へ四十秒以上速さ0のまま動けなかった★★＝1114 の★★① の残り。0709 の二本でも同じ所で三秒止まる）。
    //   落とした砦の中で本人が二秒〇・五歩も動けなければ、本人の二・八歩内で刃を振っていない味方は、本人から四歩の外へ一歩よける（「殿のお通り」・?k1212tg=0 で前）
    if (rt.phase === 'assault' && (F._gwT = (F._gwT || 0) - dt) <= 0) {
      F._gwT = 0.5;
      const GW = F._gw || (F._gw = { x: p.x, z: p.z, t: rt.t, on: !(typeof window !== 'undefined' && window.location && /[?&]k1212tg=0/.test(window.location.search)) });
      if (Math.hypot(p.x - GW.x, p.z - GW.z) > 0.5) { GW.x = p.x; GW.z = p.z; GW.t = rt.t; }
      else if (GW.on && rt.t - GW.t > 2 && F.forts.some((f) => f.fallen && inFort(p, f)) && !rt.army.nearestEnemy(rt.player.u, 6, (o) => !o.fleeing && !o.isStruct)) {
        const PU = rt.player.u;
        rt.army.forNear(p.x, p.z, 2.8, (q) => {
          if (q === PU || !q.alive || q.team !== PU.team || q.swing || q.isStruct) return;
          const dx = q.pos.x - p.x, dz = q.pos.z - p.z, dl = Math.hypot(dx, dz) || 1;
          q.target = null; q.atk = null; q.bind = null; q.watch = null;
          q.moveTo = { x: p.x + dx / dl * 4, z: p.z + dz / dl * 4 }; q.aiT = Math.max(q.aiT || 0, 1.2);
        });
      }
    }
    // 燃える櫓：煙を上げ、しばらくして傾き崩れる
    for (const f of F.forts) {
      if (!f.fires) continue;
      f.burnT += dt;
      f.smokeT = (f.smokeT || 0) - dt;
      if (f.smokeT <= 0) { f.smokeT = 2.2; rt.army.smoke(f.yx, rt.world.heightAt(f.yx, f.yz) + f.yagura.userData.H + 1.5, f.yz, 0, 0); }
      if (f.burnT > 22 && f.burnT < 26) {
        const k = (f.burnT - 22) / 4;
        f.yagura.rotation.z = 0.45 * k * k;
        f.yagura.position.y = rt.world.heightAt(f.yx, f.yz) - 1.2 * k;
        for (const fr of f.fires.slice(0, 2)) fr.base -= dt * 1.1;
      }
    }
    if (rt.phase === 'march' || rt.phase === 'wait') this.approach(rt, dt);
    if (rt.phase === 'assault') this.assault(rt, dt);
    if (rt.phase === 'relief') this.relief(rt, dt);
    if (F.dpOn) depthTick(rt, dt);
    if (K1223EG) tobiEdge(rt);
    if (K1225YC && (F._ycT = (F._ycT || 0) - dt) <= 0) { F._ycT = 0.15; tobiYaguraCam(rt); }
    if (K1225SC && (rt.phase === 'assault' || rt.phase === 'relief') && (F._scT = (F._scT || 0) - dt) <= 0) { F._scT = 0.5; tobiSquadCatch(rt); }
  },

  approach(rt, dt) {
    const F = rt.flags;
    const p = rt.player.u.pos;
    // 見張り：自分か組の者が赤い輪に入れば見つかる
    // 12/12 22:05 クラウド 鳶ヶ巣の持ち主（重さ・perf_audit_1211）：毎コマ組の配列を作り直していた。作らずに本人と生きた組の者を見る
    const seen = (w) => Math.hypot(rt.player.u.pos.x - w.x, rt.player.u.pos.z - w.z) < SEE || rt.squad.some((u) => u.alive && Math.hypot(u.pos.x - w.x, u.pos.z - w.z) < SEE);
    for (const g of F.watch) {
      if (!g.count || F.detected) continue;
      const w = g.home;
      if (g.units.some((q) => !q.alive || q.hp < (q._hp0 ??= q.hp) - 0.5)) { this.detect(rt, '見張りに斬りかかった'); continue; }
      if (seen(w)) {
        g.order = 'attack'; g.seekRange = 30; g.morale = 100;
        this.detect(rt, '見張りに気づかれた');
      }
      // 近づきかけたら知らせる
      const d = Math.hypot(p.x - w.x, p.z - w.z);
      if (d < SEE + 8 && !F.nearWarn) { F.nearWarn = true; rt.bark('見張りが近い！　赤い輪に入るな', true); rt.after(15, () => { F.nearWarn = false; }); }
    }
    // 砦に近づきすぎても見つかる
    if (!F.detected && F.forts.some((f) => Math.hypot(p.x - f.x, p.z - f.z) < f.r + 16)) this.detect(rt, '砦の番兵に気づかれた');
    // 寄せ場
    // 11/19 クラウド17（はじめての中学生の bot：74秒、印が81m 先のまま三十秒、何をすればよいか分からない）：回り道を歩く間、
    //   二十五秒ごとに組頭が道を一言で示す（字の札は足さず台詞で。8秒に一度の決まりの内）
    if (!F.yoseDone && !F.detected) {
      const pd0 = Math.hypot(p.x - YOSE.x, p.z - YOSE.z);
      if (pd0 > 25 && rt.t > (F.marchSayT ?? 25)) {
        F.marchSayT = rt.t + 25; F.marchSayK = (F.marchSayK || 0) + 1;
        const L = ['寄せ場は尾根の下の窪み。篝火には寄らず、山の背を下りなされ', '声を立てるな。旗の印の方へ、このまま静かに', 'もう少しじゃ。窪みで皆が揃うのを待つ'];
        rt.say('組頭', L[(F.marchSayK - 1) % L.length], 3.5);
      }
    }
    if (!F.yoseDone) {
      let aliveN = 0, near = 0;   // 毎コマ配列を作らずに数える（重さ）
      for (const s of rt.squad) if (s.alive) { aliveN++; if (Math.hypot(s.pos.x - YOSE.x, s.pos.z - YOSE.z) < 15) near++; }
      const pd = Math.hypot(p.x - YOSE.x, p.z - YOSE.z);
      const ok = pd < 12 && near >= Math.ceil(aliveN * 0.6);
      rt.objProgress('yose', pd < 12 && !ok ? '組が揃っていない' : '');
      // 11/19 クラウド17（中学生の bot 67秒：寄せ場に着いても組が揃わず、六秒なにも起きない＝三木の蔵と同じ手で、着いたら絵で起きる）：
      //   寄せ場で組を待って四秒たてば、組頭が呼び、遅れた者が窪みへ駆けて来る（離れた者から順に走らせる。数は変えない）
      if (pd < 12 && !ok) {
        F.yoseWaitT = (F.yoseWaitT || 0) + dt;
        if (F.yoseWaitT > 4 && !F.yoseCalled) {
          F.yoseCalled = true;
          rt.say('組頭', '皆、窪みへ集まれ！　声は立てるな！', 2.6);
          for (const g of rt.squadGroups || []) { g.order = 'follow'; g.speed = Math.max(g.speed || 0, 4.6); }
          for (const u of rt.squad) if (u.alive && Math.hypot(u.pos.x - YOSE.x, u.pos.z - YOSE.z) >= 15) { u.moveTo = { x: YOSE.x + (Math.random() - 0.5) * 6, z: YOSE.z + 3 + Math.random() * 4 }; u.aiT = Math.max(u.aiT || 0, 2); }
        }
      } else F.yoseWaitT = 0;
      if (ok) {
        F.yoseDone = true;
        rt.setPhase('wait');
        // K1225YS（12/25 12:55 UTC クラウド 鳶ヶ巣の持ち主・K1497「達成しやすくチェックが頻繁だと簡単すぎる」・act bot 1238：歩いて七秒で寄せ場に〔済〕）：
        //   歩いて着くだけの寄せ場は印を出さず、静かに次の言い付けへ替える（段・合図・副任務は同じ）。?k1225ys=0 で前
        if (/[?&]k1225ys=0/.test(globalThis.location?.search || '')) rt.objDone('yose'); else rt.objRemove('yose');
        rt.unmark('yose'); rt.unzone('yose');
        rt.obj('wait', '法螺の合図まで仕掛けるな', 'order');
        rt.say('酒井忠次', 'ここが寄せ場じゃ。組を揃えて待て。法螺が鳴るまで、音を立てるな', 4.5);
        if (rt.squad.length) rt.say('', '号令で組に「待て」。合図のあとは「突撃」', 4.5);
      }
    }
    // 合図：列が寄せ場に揃い、しばらく息を整えてから（遅れても三分半で鳴る）
    const arrived = F.col.every((g) => g.arrived);
    if (arrived && !F.colAt) F.colAt = rt.t;
    // 12/12 クラウド 鳶ヶ巣の一時間の持ち主（描かずの probe：本人と組が1.7秒で寄せ場に揃い、後続の列が着くのが30秒・法螺は42秒＝本人は三十四秒なにもできない）：
    //   揃ってから八秒（列が先に着いていれば四秒）で法螺を鳴らす。遅れた列は、露見の時と同じく合図の後にそのまま砦へかかる
    const waitK = K1212TB ? 4 : 12;
    if (!F.signal && !F.detected && ((F.yoseDone && F.colAt && rt.t - Math.max(F.colAt, F.waitFrom || 0) > waitK) || (K1212TB && F.yoseDone && F.waitFrom && rt.t - F.waitFrom > 8) || rt.t > 170)) this.signal(rt);
    if (rt.phase === 'wait' && !F.waitFrom) F.waitFrom = rt.t;
    if (rt.phase === 'wait') rt.objProgress('wait', arrived ? 'まもなく夜が明ける' : '後続の列を待っている');
  },

  assault(rt, dt) {
    this.unstick(rt);   // 11/19 クラウド17（中学生の bot 296・336秒：攻めの段にも三の槍組・鉄砲衆が号令 move のまま一点に重なって止まった）
    // 12/24 18:00 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 殿 1739 POSLOG_X：『先手の槍組』六人が二つ前の砦の脇 (26,-32) に move の行き先のまま着いて、
    //   139〜393秒の二百五十秒、本人から百二十m 後ろに立ち尽くした＝中山・鳶ヶ巣山の攻めに加わらない）。隊列の槍組（と酒井の本隊）が move の行き先に着いて
    //   今の砦から五十m より遠くに立つ時は、今の砦の攻めへ戻す（本隊は今の砦の控え場・木戸の前へ。数・強さは同じ・?k1224sp=0 で前）
    if (K1224SP && !(rt.flags.spRejT > rt.t)) {
      const Fz = rt.flags, f = Fz.forts && Fz.forts[Fz.fi];
      Fz.spRejT = rt.t + 3;
      //   隊列の組は途中で数が減ると共通の部品が同じ名の組に組み直す（act bot 1752：F.col に無い『先手の槍組』が残った）ので、名で見る
      if (!Fz.colNames) Fz.colNames = new Set((Fz.col || []).map((g) => g.name));
      if (f && !f.fallen) for (const g of rt.army.groups) {
        if (g.team !== 0 || g.isPlayerSquad || !(Fz.colNames.has(g.name) || (Fz.spears || []).includes(g)) || g.gun || /鉄砲/.test(g.name) || !g.count || g.routed) continue;
        const c = g.center();
        // act bot 1757：前の砦の攻めの道のまま残った一人（assault）も、五十m より遠くで九秒動かなければ今の砦の道へ
        if (g.order === 'assault') {
          const mv = g._spA ? Math.hypot(c.x - g._spA.x, c.z - g._spA.z) : 9; g._spA = { x: c.x, z: c.z };
          g._spAN = mv < 1.5 && Math.hypot(f.x - c.x, f.z - c.z) > 50 ? (g._spAN || 0) + 1 : 0;
          // 道を引き直して二度とも動けない一人（act bot 1801：後続の槍組の一人が落ちた久間山の脇 (-41,-42) に九十秒）は、今の砦の控え場か木戸の前へ歩かせる
          if (g._spAN >= 3 && (g._spRR || 0) >= 2) { g._spAN = 0; g._spRR = 0; g.order = 'move'; g.assault = null; g.path = null; g.arrived = false; g.dest = f.gate.alive && f.waitAt ? { x: f.waitAt.x, z: f.waitAt.z } : { x: f.x, z: f.zg + 6 }; g.onArrive = (q) => { if (!f.fallen) { q.order = 'assault'; q.assault = fortRoute(rt, f); } }; continue; }
          if (g._spAN >= 3) { g._spAN = 0; g._spRR = (g._spRR || 0) + 1; g.assault = fortRoute(rt, f); for (const u of g.units) if (u.alive) { u.target = null; u.aiT = 0; u._frS = null; } }
          continue;
        }
        if (g.order !== 'move' || !g.dest || Math.hypot(g.dest.x - c.x, g.dest.z - c.z) > 8 || Math.hypot(f.x - c.x, f.z - c.z) < 50) continue;
        // 酒井の本隊（act bot 1748：中山の木戸の前 (-11,-17) に move のまま百五十秒・鳶ヶ巣山の攻めの八十m 後ろ）は、今の砦の控え場か木戸の前へ据え直す
        if (g === Fz.sakaiG || (Fz.sakaiG && g.name === Fz.sakaiG.name)) { g.dest = f.gate.alive && f.waitAt ? { x: f.waitAt.x - 4, z: f.waitAt.z - 4 } : { x: f.x + 5, z: f.z + f.rz + 12 }; g.speed = 3.2; g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; }; continue; }
        if (!Fz.spears.includes(g)) Fz.spears.push(g);
        g.defMult = 2.5; g.order = 'assault'; g.assault = fortRoute(rt, f); g.formation = 'loose'; g.speed = 3.6; g.dest = null;
        if (f.key !== 'tobi') g.dmgMult = Math.min(g.dmgMult ?? 1, 0.6);
      }
    }
    // 11/19 クラウド17（中学生の bot：櫓の印に着いても長押しを知らず六秒なにも起きない。三木の蔵と同じ手＝着いたら絵で何か起きる）：
    //   落とした砦の櫓の札の届く内（五m）に本人が四秒いて火をかけなければ、組頭が松明で火をかける（本人の手柄に数える）
    { const Fz = rt.flags, P0 = rt.player?.u?.pos;
      if (P0) for (let i = 0; i < (Fz.forts || []).length; i++) {
        const f = Fz.forts[i];
        if (!f.fallen || f.burned || f.yx == null) continue;
        const near = Math.hypot(P0.x - f.yx, P0.z - (f.yz + 1.8)) < 5;
        f._nearT = near ? (f._nearT || 0) + dt : 0;
        if (f._nearT > 4) { f._nearT = 0; rt.say('組頭', '松明をこれへ！　櫓に火をかけまする！', 2.6); this.burn(rt, i, true); }
      } }
    const F = rt.flags;
    const f = F.forts[F.fi];
    const gone = (g) => g.count === 0 || g.routed;
    // 木戸は、寄せてしばらくすれば丸太で打ち破る（柵越しの揉み合いで長引かないように）
    for (const q of F.forts) {
      // 11/18 クラウド：槍組が木戸の前に固まって二十秒余り石と矢を浴び、四十人が守兵を一人も討てずに倒れた。五人が木戸に取り付けば五秒で破る
      if (q.assaultAt && q.gate.alive) {
        let n = 0;
        for (const g of F.spears) if (g.count) for (const u of g.units) if (u.alive && Math.hypot(u.pos.x - q.x, u.pos.z - q.zg) < 7) n++;
        q.ramT = n >= 5 ? (q.ramT || 0) + dt : Math.max(0, (q.ramT || 0) - dt);
        if (n >= 5 && !q.ramSaid) { q.ramSaid = true; rt.say('組頭', '丸太を当てよ！　木戸を打ち破れ！', 3); }
      }
      if (q.assaultAt && q.gate.alive && (rt.t - q.assaultAt > 24 || q.ramT > 5)) {
        rt.army.damage(q.gate, 99999, null);
        rt.army.play('knock', { x: q.x, z: q.zg }, 1.5);
      }
    }
    // 12/05 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0408-2 信長で出陣 159秒：破れた木戸の印に着いても六秒なにも起きない★★・K175）：
    //   本人が破れた木戸の八歩内へ来たら、砦ごとに一度、組頭が曲輪の内の様子を告げる（槍組が入ったか・続けて入るか）
    if (f && !f.fallen && !f.gate.alive && !f.mouthSaid && rt.player?.u && Math.hypot(rt.player.u.pos.x - f.x, rt.player.u.pos.z - f.zg) < 8) {
      f.mouthSaid = true;
      const inN = F.spears.reduce((a, g) => a + g.units.filter((s) => s.alive && inFort(s.pos, f)).length, 0);
      rt.say('組頭', inN >= 6 ? '槍組が曲輪へ入った！　続けて斬り込め！' : '槍組が口を割る。揃ったら一気に入るぞ！', 3);
    }
    // 騎馬を崩した手柄（横へ回った時は大手柄）
    if (F.cav && !F.cavDone && (F.cav.count === 0 || F.cav.routed)) {
      F.cavDone = true; rt.unmark('kcav');
      if (!F.cavLate) {
        if (F.cavSide) rt.award((t) => { t.special = { label: '武田の騎馬の横を突いて崩した', pts: 15 }; }, '武田の騎馬の横を突いた');
        else rt.award((t) => t.side.push('武田の騎馬を槍で受け止めた'), '武田の騎馬を受け止めた');
        rt.say('酒井忠次', '騎馬が谷へ逃げるぞ！　ようやった', 3);
      }
    }
    // 久間山は別の手が攻める（落ちれば知らせが来る）
    const K = F.forts[3];
    // 11/28 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0735・0744 POSLOG）：久間山で別の手が一〜五人まで減ると、守兵四〜七人と三歩の間で
    //   斬り合わずに立ち合い、六十秒余り「敵を前に止まった」（126〜186秒）。ほかの砦と同じく、寄せて長引けば守兵は崩れ、さらに長引けば搦手から落ちる
    if (!K.fallen && K.assaultAt) {
      const kt = rt.t - K.assaultAt, kh = F.kumaHand ? F.kumaHand.count : 0;
      if (kt > 60 || kh <= 3) for (const g of K.def) { g.noRout = false; g.morale = Math.min(g.morale, 10); }
      if (kt > 80) for (const g of K.def) if (!gone(g)) { g.morale = 0; g.routed = true; }
    }
    if (!K.fallen && K.def.every(gone)) this.fortFell(rt, 3, true);
    // 11/18 クラウド kaito2（17:55 act bot）：久間山を先に落とした別の手が、中山の段の間ずっと久間山の曲輪 (-51,-37) に残り「敵を前に止まった」。
    //   落とした後は槍組に加わり、いま攻めている砦へ寄せる（尾根を東から巻き上げる）
    const KH = F.kumaHand;
    if (K.fallen && KH && KH.count > 0 && !F.spears.includes(KH) && f && !f.fallen && F.fi !== 3) {
      F.spears.push(KH); KH.order = 'assault'; KH.assault = fortRoute(rt, f); KH.formation = 'loose'; KH.speed = 3.6; KH.defMult = 2.5;
    }
    // いまの砦：守兵が崩れるか討たれれば落ちる。残り僅かなら逃げ出す。長引けば崩れる
    if (f && !f.fallen && f.key !== 'tobi') {
      const left = f.def.reduce((a, g) => a + (gone(g) ? 0 : g.count), 0);
      // 12/05 21:50 クラウド 鳶ヶ巣の一時間の持ち主（act bot 2135 信長で出陣 POSLOG：手前の砦で討ち取り 3・1・0、6分で6人＝★1「退屈」）：
      //   崩れの時計が下知の時（fortT）から回り、本人が前の砦から二十〜三十秒歩いて着く頃には守兵が逃げ始めていた。
      //   鳶ヶ巣山（tobiT0）と同じく、本人が砦の三十歩内に来た時から回す（来なければ下知の二十秒後から。長引くのは一つの砦で二十秒まで）
      const fNear = rt.distTo({ x: f.x, z: f.z }) < 45;
      if (f.clk0 == null && (rt.distTo({ x: f.x, z: f.z }) < 30 || (!K1211TB && rt.t - F.fortT > 20))) f.clk0 = rt.t;
      if (K1211TB && f.clk0 != null && fNear) f.ftAcc = (f.ftAcc || 0) + dt;
      const ft = f.clk0 == null ? 0 : K1211TB ? (f.ftAcc || 0) : rt.t - f.clk0;
      if (left <= 2 || ft > 60) for (const g of f.def) { g.noRout = false; g.morale = Math.min(g.morale, 10); }
      // K358：さらに長引けば、残りの守兵は搦手から落ちていく（槍組が口で討たれ続け、砦が落ちずに止まっていた）
      if (ft > 80) for (const g of f.def) if (!gone(g)) { g.morale = 0; g.routed = true; }
      if (f.def.every(gone) && K1211TB && !fNear && !(f.callT > rt.t)) { f.callT = rt.t + 20; rt.say('組頭', `${f.name}の守りが尽きた！　砦の口へ来られよ`, 3); }
      if (f.def.every(gone) && (!K1211TB || fNear)) {
        this.fortFell(rt, F.fi);
        const next = F.fi === 2 ? 4 : F.fi + 1;
        if (F.fi === 2 && !K.fallen) rt.after(3, () => { if (!K.fallen) this.fortFell(rt, 3, true); });
        const nf = F.forts[next];
        rt.after(F.fi === 2 ? 8 : 5, () => {
          rt.say('酒井忠次', next === 4 ? '残るは鳶ヶ巣山！　河窪信実の首、挙げよ！' : `次は${nf.name}じゃ！　息をつかせるな！`, 3.5);
          this.attackFort(rt, next);
        });
        F.fi = -1;
      }
    }
    // 鳶ヶ巣山：河窪信実が討たれるか、守兵が崩れれば落ちる
    const T = F.forts[4];
    if (F.fi === 4 && !T.fallen) {
      const N = F.nobuzane;
      const outer = T.def.every((g) => g === F.hq || gone(g));   // 毎コマ配列を作らない（重さ）
      // 11/18 クラウド：口の槍組と弓が百秒落ちず、act bot が控え場で66秒なにも起きなかった。四十秒で外の守りが揺らぎ、五十五秒で搦手へ落ちる（信実と旗本は残る）
      // 11/18 クラウド kaito2（POSLOG）：鳶ヶ巣山の時計は四つ目の砦が落ちた時から回り、櫓を焼いて九十歩を歩く間に外の守りが崩れ信実が味方に討たれた（本人は八十〜九十歩手前）。
      // 時計は本人が砦の六十歩内に来た時から回す（来なければ百二十秒後から）
      // 11/18 クラウド kaito2（08:57 POSLOG）：本人が久間山の残りの守兵と道で斬り合う間に七十秒が過ぎ、五十歩手前で信実が味方に討たれた。来なければの待ちは百二十秒
      const tNear = rt.distTo({ x: T.x, z: T.z }) < 60;
      if (!F.tobiT0 && (tNear || (!K1211TB && rt.t - F.fortT > 120))) F.tobiT0 = rt.t;
      if (K1211TB && F.tobiT0 && tNear) F.tobiAcc = (F.tobiAcc || 0) + dt;
      const dt4 = !F.tobiT0 ? 0 : K1211TB ? (F.tobiAcc || 0) : rt.t - F.tobiT0;
      if (dt4 > 40) for (const g of T.def) if (g !== F.hq && !gone(g)) { g.noRout = false; g.morale = Math.min(g.morale, dt4 > 55 ? 0 : 10); if (dt4 > 55) g.routed = true; }
      // 11/19 クラウド kaito2（act bot 0701・371秒）：崩れた外の守り十一人が北へ真っすぐ逃げ、陣幕の北の大将の小屋（-98,-50）の角 (-94,-48) で一点に重なった。
      //   逃げ道は本人の bot と同じ筋＝幕の南を回って東の脇を北へ、小屋の東から搦手の口を抜けて谷へ
      if (dt4 > 55 && !F.tobiFleePath) {
        F.tobiFleePath = true;
        for (const g of T.def) if (g !== F.hq) for (const u of g.units) if (u.alive && inFort(u.pos, T, -1)) tobiFleePathOf(T, u);
      }
      // 11/28 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1942 POSLOG）：四十〜五十五秒の間に気が尽きて先に逃げた守兵は逃げ道を持たず、北へ真っすぐ走って
      //   信実の陣幕の北の幕 (-101,-46) に当たり止まった。また逃げ道の二つ目の点を過ぎた後に押し戻されて幕の中へ入った守兵は、幕の東の壁越しに
      //   三つ目の点 (-88.6,-49.8) へ歩き続け、(-93,-44) で二十五秒余り足踏みした。半秒ごとに、逃げる守兵で道の無い者には道を渡し、
      //   幕の中にいて先の点を向く者は幕の南の口からの道に戻す
      if (!(F.tobiFleeT > rt.t)) {
        F.tobiFleeT = rt.t + 0.5;
        const jx = T.x - 1, jz = T.z - 3;
        for (const g of T.def) if (g !== F.hq) for (const u of g.units) {
          if (!u.alive || u.gone || !u.fleeing || !inFort(u.pos, T, -1)) continue;
          const inMaku = Math.abs(u.pos.x - jx) < 5.5 && Math.abs(u.pos.z - jz) < 4;
          if (!u.fleePath || (inMaku && u.fleePathIdx > 0 && !u._tbMaku)) { tobiFleePathOf(T, u); u._tbMaku = inMaku; }
          else if (!inMaku) u._tbMaku = false;
        }
      }
      // 守りが尽きて長引けば、信実は味方の手に討たれる（本人が首を挙げる間を残す）
      // 11/18 クラウド kaito2：信実は陣幕の前で待つだけで、act bot は毎回 20〜90m 手前で七十五秒の味方討ちになった。外の守りが尽きれば、信実と旗本が自ら打って出る（史実も討ち死に）
      if (N.alive && outer && !F.hqOut && (rt.distTo(N.pos) < 50 || dt4 > 45)) {
        F.hqOut = true; F.hq.aggro = 3;   // 11/18 クラウド kaito2（14:58 POSLOG）：狙う間合い三十では曲輪の味方と斬り合い始め、陣幕の脇（-94,-47）から虎口へ歩まず、本人は柵の向こうで二十五歩待った。歩む間は間合いを狭め、着いてから広げる
        // 11/18 クラウド kaito2（08:50）：打って出ても持ち場は陣幕の前のままで、本人との間が 15〜29m から縮まず首は味方討ちになった。
        //   旗本ごと虎口の内の際（枡形の奥）まで歩み出て、木戸から入る本人と正面で向き合う
        //   （持ち場の書き換えだけでは止まったまま＝act bot 08:55 で -97,-47 から動かず。歩む下知で移す）
        // 11/18 クラウド kaito2（09:04 POSLOG）：殿の bot は信実の十九歩手前で物見櫓の守りに撃たれ続け、手傷で退く間に首が味方討ちになった。外の守りが尽きれば、櫓の射手も搦手へ落ちる（ほかの砦の落ちる時と同じ）
        for (const post of rt.perch?.posts || []) {
          const g = post.group;
          if (!g || g.team !== 1 || !inFort(g.anchor, T)) continue;
          g.fire = false; g.holdFire = true; g.noRout = false; g.morale = 0; g.order = 'flee'; g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true;
          for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; u.swing = null; u.aiT = 0; }
        }
        // 11/19 クラウド kaito2（act bot 0751 POSLOG）：信実と旗本は陣幕の北の裏 (-94,-47) にいて、虎口の内へ真っすぐ歩むと幕の北の壁に当たり、打って出たまま五十秒動かず味方討ちになった（殿は虎口の外三十五歩で待ったまま）。
        //   幕の東の脇（俵との間）を回って南へ出る
        const jx = T.x - 1, jz = T.z - 3, ns = N.pos.z < jz + 4;
        F.hq.anchor = { x: N.pos.x, z: N.pos.z };
        //   打って出るようになり、足軽の本人が信実と旗本の侍に挟まれ一太刀六十を浴びて倒れた（act bot 0803）。旗本の刃が本人に当たる時だけ六割に（殿の版と同じ）
        if (!rt.G.lord) { F.hq.dmgMultPlayer = (F.hq.dmgMult ?? 1) * 0.6; F.hq.dmgMultPlayerMelee = true; }
        F.hq.order = 'path'; F.hq.pathIdx = 0; F.hq.speed = 2.6;
        F.hq.path = ns ? [[jx + 6.8, Math.min(N.pos.z, jz - 5.6)], [jx + 6.8, jz + 6.4], [T.x, T.zw - 2.5]] : [[T.x, T.zw - 2.5]];
        F.hq.onArrive = (g) => { g.order = 'hold'; g.facing = 0; g.anchor = { x: T.x, z: T.zw - 2.5 }; g.aggro = 12; };
        rt.say('河窪信実', '信玄が弟、河窪信実なり！　この首、取ってみよ！', 3.5);
      }
      // 1/2 クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 足軽 0345 798秒：417〜585秒「尾根の砦（4/5）」のまま替わらず）：
      //   信実（不死身）が搦手から曲輪の北の外 (-80,-79) へ出て、本人は搦手の内 (-89,-52) で二十八歩＝三十歩の待ちの時計（tobiNAcc）が回らず砦が落ちなかった。
      //   信実が曲輪の外へ出たら、一秒ごとに搦手から曲輪へ歩いて戻す（打って出た後は木戸の内の際へ・前は陣幕の前へ）。?k0102nl=0 で前
      if (K0102NL && N.alive && !(F._nlT > rt.t)) {
        F._nlT = rt.t + 1;
        if (!inFort(N.pos, T, 1.5)) {
          if (!F._nlBack) {
            F._nlBack = true;
            const jx = T.x - 1, jz = T.z - 3, nz = T.z - T.rz;
            const inner = F.hqOut ? [[jx + 6.8, jz - 6.8], [jx + 6.8, jz + 6.4], [T.x, T.zw - 2.5]] : [[jx + 6.8, jz - 6.8], [jx + 1, jz - 5.2]];
            F.hq.path = [[T.x, nz - 4], [T.x, nz + 0.5], [jx + 6, nz + 0.9], ...inner];
            F.hq.order = 'path'; F.hq.pathIdx = 0; F.hq.speed = 3;
            const end = inner[inner.length - 1];
            F.hq.onArrive = (g) => { g.order = 'hold'; g.facing = 0; g.anchor = { x: end[0], z: end[1] }; F._nlBack = false; };
            for (const u of F.hq.units) if (u.alive) { u.target = null; u.atk = null; u.aiT = 1.5; }
          }
        } else if (F._nlBack && F.hq.order !== 'path') F._nlBack = false;
      }
      // 本人が信実の三十歩内で戦っている間は、味方討ちを待つ（act bot が7〜18m まで来て味方に首を取られた）
      // 11/18 クラウド kaito2（09:04）：一度でも三十歩内に来たら待ちを保つ版は、殿の act bot が虎口で手傷のまま留まり倒れた（失敗）。今のまま
      const near = rt.distTo(N.pos) < 30;
      // 11/18 クラウド kaito2（14:40 POSLOG）：本人が信実と打ち合い、手傷を負わせている（345→315）最中に百十秒の味方討ちになった。本人が十二歩内で一太刀でも入れていれば百五十秒まで待つ
      const duel = near && rt.distTo(N.pos) < 12 && N.hp < N.maxHp;
      if (duel) F.tobiDuelT = rt.t;
      const hold = near && (duel || rt.t - (F.tobiDuelT ?? -99) < 6);
      // 12/23 16:40 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 1626 殿 1080秒 任務失敗：164秒に「尾根の砦（4/5）」のまま九百秒動かず）：
      //   K1223LN で殿は守兵（旗本を含む）が十人以上立つ間は虎口の外二十八歩で下知するが、信実の待ちの時計（K1212TP）は本人が信実の三十歩内の間しか回らず、
      //   二十八歩の待ち場が三十歩の際の外に落ちると、味方討ちも砦の落ちも来ないまま止まった。殿が下知で待たされる間は、砦の六十歩内で時計を回す（?k1223lc=0 で前）
      const lordHeld = K1223LC && rt.G.lord && tNear && tobiLordCrowd(rt, T);
      if (K1212TP && (near || lordHeld) && F.tobiT0) F.tobiNAcc = (F.tobiNAcc || 0) + dt;
      const dtN = K1212TP ? (F.tobiNAcc || 0) : dt4;
      if (N.alive && outer && dtN > (hold ? 150 : near ? 110 : 75)) rt.army.kill(N, null);
      if ((!K1211TB || tNear) && (!N.alive || T.def.every(gone) || dtN > (hold ? 170 : near ? 130 : 100))) {
        if (N.alive) rt.army.kill(N, null);
        this.tobiFell(rt);
      }
    }
    // 見張りの残り（崩れて逃げる）は数に入れない
  },

  tobiFell(rt) {
    const F = rt.flags;
    const T = F.forts[4];
    this.fortFell(rt, 4);
    rt.unmark('fort'); rt.unmark('mouth'); rt.unmark('nobu');
    rt.objDone('forts'); rt.objDone('nobuzane');
    rt.after(4, () => { for (const id of ['forts', 'nobuzane', 'yose', 'stealth']) rt.objRemove(id); });
    rt.banner('鳶ヶ巣山、落ちる', '河窪信実、討死');
    // K358：五つの砦が落ちたら、櫓の射手も降りて逃げる（追い討ちの段で見えない櫓から射られ続け、act bot が倒れた）
    for (const post of rt.perch?.posts || []) { const g = post.group; if (g && g.team === 1) for (const u of g.units) if (u.alive) { if (K1226TV) tbGone(rt, u); else rt.army.despawn(u); } }
    rt.award((t) => { t.c.capture++; }, '鳶ヶ巣山砦を落とした');
    rt.say('酒井忠次', '鳶ヶ巣山、落ちたぞ！　勝鬨を上げよ！', 3.5);
    rt.army.celebrate(0);
    // 尾根の向こうの武田勢が退き始める
    F.takedaFar.forEach((m, i) => {
      if (i < 2) rt.after(1 + i * 2, () => m.rout({ hideAfter: 40 }));   // 砦の後詰は崩れて散る
      else rt.after(i * 2, () => m.advance(28, 28));                    // 長篠城の囲みは北の谷の向こうへ引く
    });
    this.deep(rt, () => this.reliefStart(rt));
  },

  // 段を重ねる（b_depth.js）：鳶ヶ巣山が落ちた後、谷の有海村の武田の陣と、向き直る武田の殿
  deep(rt, then) {
    const F = rt.flags;
    if (F.dpDone) return;
    F.dpDone = true;
    // K358：信長で出陣と同じく、追い討ちの段組みは使わず城兵との合流へ（足軽の形で一戦が15分を越え、見えない新手の矢で act bot が倒れ続けた）。段組み（tbSteps）は残す
    if (rt.G.lord || !tobinosu.deepChase) { then(); return; }
    F.dpOn = true;
    rt.setPhase('chase');
    depthStart(rt, tbCtx(rt), tbSteps(), () => { F.dpOn = false; rt.after(3, () => { const q = rt.objectives.find((x) => x.id === 'dp'); if (q && q.state) rt.objRemove('dp'); }); then(); });
  },

  reliefStart(rt) {
    const F = rt.flags;
    const T = F.forts[4];
    rt.setPhase('relief');
    F.reliefT = rt.t;
    // 11/18 クラウド：合流の段になっても焼き残しの櫓の印が残り、act bot（と人）が谷と逆の櫓へ歩いて何も起きなかった（408秒）。
    // 史実でも別働隊は砦に火を放った：残りの櫓は酒井の兵が焼き、印を消して合流へ向かわせる（数えは本人の分だけ）
    for (let i = 0; i < F.forts.length; i++) if (F.forts[i].fallen && !F.forts[i].burned) this.burn(rt, i, false);
    if ((F.burned || 0) < 3) rt.objRemove('burn');
    // K358：砦が落ちたら、残った守兵は北の谷へ逃げ散る（合流の道で十人余りが本人を囲み、act bot が倒れた）
    for (const f of F.forts) for (const g of f.def) if (g.count) for (const u of g.units) if (u.alive && !u.name) { if (K1226TV) tbGone(rt, u); else rt.army.despawn(u); }   // 崩れにしても組み付いて来たので、残りは谷の向こうへ去らせる（砦が早く落ちる分、残兵が多い）
    rt.after(6, () => {
      sfx('taiko', 0.9);
      rt.banner('長篠城の城兵、打って出る', '奥平の旗が北の谷を渡ってくる');
      const g = allyGroup(rt, { faction: 'tokugawa', name: '長篠城の城兵', anchor: { x: -96, z: -150 }, facing: 0, order: 'move', speed: 3.4, noRout: true, noGuard: !/[?&]k1219gj=0/.test(location.search), aggro: 8, formation: 'loose' },
        [{ type: 'busho', n: 1, o: { name: '奥平信昌', invuln: true, flag: 'okudaira' } }, { type: 'samurai', n: 3, o: { flag: 'okudaira' } }, { type: 'ashigaru', n: MEM_BUDGET.real && MEM_BUDGET.real <= 180 ? 10 : 14, o: { flag: 'okudaira' } }]);
      // 11/22 15:40 クラウド 鳶ヶ巣の持ち主（K564）：記憶3GB で城兵十八人と留守の兵が一度に湧き 193（予算180）。3GB だけ城兵の足軽を十四→十人（後ろの八十人の束はそのまま）
      g.dest = { x: T.x + 4, z: T.z - T.rz - 12 };
      g.onArrive = (gg) => { gg.order = 'hold'; gg.arrived = true; };
      // 12/05 15:10 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1437〜1458 信長で出陣 POSLOG_X 1秒）：殿が谷の陣の十一〜十六歩に来る前に、
      //   陣の真ん中を通って北へ上る城兵と、殿と一緒に下る酒井の槍組・鉄砲衆（殿の前の味方 6〜13人）が留守の兵十八人を刈り、殿の合流の段の討ち取り0〜1だった。
      //   殿の版では、城兵は谷の陣の南十六歩で構え、城兵と酒井の手は殿が陣の十一歩に来る（campNearT）まで目を三歩に絞る（来たら元へ）
      if (rt.G.lord) { g.dest = { x: -84, z: -94 - 16 }; F.lordAggro = [g, ...F.spears, ...F.guns].filter((q) => q.count).map((q) => [q, q.aggro, q.seekRange]); for (const [q] of F.lordAggro) { q.aggro = 3; q.seekRange = 3; } }
      // 12/19 クラウド 鳶ヶ巣の持ち主（act bot --mobile 0405 足軽 二本 POSLOG_X）：足軽の版だけ城兵十五人が谷の北 (-96,-150) でなく、本人の背の南 (71,158) に湧いて
      //   二百五十m 歩いて来た（共通の guardSpawn が目の前に湧かせない所へずらした）。印もそれを追い、本人が谷と逆の南へ六十秒歩いた（0331-3）。
      //   城兵は城から打って出る史実の隊なので、出る所はずらさない（noGuard・?k1219gj=0 で前）
      F.garrison = g;
      F.garDest = { x: g.dest.x, z: g.dest.z };
      // 検品 11/17（iMac・454秒）：合流の道を本人がひとりで森と尾根を下っていた（散歩）。酒井の槍組と鉄砲衆も搦手から谷へ下り、城兵を迎える塊として本人と一緒に歩く
      if (F.spears.reduce((a, q) => a + q.count, 0) < 20) {   // 砦の口で槍組が減り切っていれば、森の後続を本人の脇から出して一緒に下らせる
        const pp = rt.player.u.pos;
        F.spears.push(allyGroup(rt, { faction: 'tokugawa', name: '後続の槍組', anchor: { x: pp.x + 6, z: pp.z + 6 }, facing: 0, noRout: true, aggro: 6, morale: 100, fleeDir: { x: 0, z: 1 } },
          [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 16, o: { flag: 'katabami', keep: true } }]));
      }
      [...F.spears, ...F.guns].filter((q) => q.count && !q.routed).forEach((q, k) => {
        q.order = 'move'; q.formation = 'loose'; q.speed = 3.2; q.noRout = true; q.assault = null;
        // 11/18 クラウド kaito2（20:00 POSLOG）：四つ目からの組は二列目（z+7・+14）に置かれ、行き先が鳶ヶ巣山の曲輪の北の中（信実の陣幕の西 -104,-48）に落ちた。
        //   曲輪の東の味方が陣幕に当たって七十秒止まった（-90,-41・敵が遠く歩けず）。二列目は作らず、曲輪の北の外の一列を左右へ伸ばす
        const xo = k < 3 ? ((k % 3) - 1) * 9 : (k % 2 ? 1 : -1) * (18 + Math.floor((k - 3) / 2) * 9);
        q.dest = { x: g.dest.x + xo, z: Math.min(g.dest.z + 10, T.z - T.rz - 3) };
        // 12/05 15:40 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1519 信長で出陣：殿が谷の陣の十三〜二十一歩で、前に酒井の手 8〜13人が一列に並び、
        //   陣の北の筋を塞いで殿の合流の段の討ち取り0）：殿の版では酒井の槍組・鉄砲衆を谷の陣の東西の脇（陣の十六歩から外へ）へ分け、殿の来る北の筋を空ける
        if (rt.G.lord) q.dest = { x: -84 + (k % 2 ? 1 : -1) * (16 + Math.floor(k / 2) * 7), z: -92 };
        q.onArrive = (gg) => { gg.order = 'hold'; gg.facing = Math.PI; };
      });
      KIT.backOf(rt, g, { flag: 'okudaira', armor: 0x24221f, kind: 'spear', w: 14, depth: 8, count: 80, seed: 93 });
      // 11/18 クラウド kaito2（act bot の「斬り合う相手が少なくて退屈・6分で2人」・持ち主の残り）：史実では砦の下の武田の陣（有海村へ続く谷の陣）の留守の兵が、
      //   打って出た城兵と山を下る酒井の手に挟まれて討たれた。陣幕の前に本物の留守の兵（十四人・弱め・崩れやすい）を置き、合流の道で挟み撃ちにする
      // 11/18 クラウド kaito2（22:45 act bot 四本とも「斬り合う相手が少なくて退屈・6〜9分で2〜5人」）：留守の兵を十四→二十三人に厚くし、
      //   城兵の打ち込みを弱めて（下の dmgMult）、本人が着く前に城兵だけで刈り終えないようにする（前の砦の守兵は討ち尽くしているので重さは同じ）
      tobiRearCamp(rt);
      rt.obj('join', '打って出た長篠城の城兵と合流せよ', 'main');
      rt.marker('join', centerOf(g), '長篠城の城兵（奥平）');
      rt.say('酒井忠次', `${nm(rt)}、城兵を迎えよ！　搦手（北の口）から出て、谷へ下れ`, 4);
    });
  },

  // 11/19 クラウド17：味方の隊が行き先を持ったまま八秒動かなければ、その場で横に開いて構える（攻めの段・合流の段）
  unstick(rt) {
    const F = rt.flags;
    if (!(F.stuckT > rt.t)) {
      F.stuckT = rt.t + 2;
      //   隊列の組（F.col）だけでなく、後続の槍組など合流の段の味方の隊すべて（本人の組・使番は除く）
      for (const q of rt.army.groups) {
        if (q.team !== 0 || q.isPlayerSquad || q === F.escortG || q === F.escortOld || !q.count || (q.order !== 'move' && q.order !== 'path') || !q.dest) continue;
        const qc = q.center();
        const far = Math.hypot(q.dest.x - qc.x, q.dest.z - qc.z) > 4;
        const moved = q._stk ? Math.hypot(qc.x - q._stk.x, qc.z - q._stk.z) : 9;
        if (far && moved < 1.5) q._stkN = (q._stkN || 0) + 1; else q._stkN = 0;
        q._stk = { x: qc.x, z: qc.z };
        if (q._stkN >= 4) { q._stkN = 0; q.order = 'hold'; q.dest = null; q.anchor = { x: qc.x, z: qc.z }; q.formation = 'line'; q.width = Math.max(q.width || 0, 10); }
      }
      // 12/05 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0334-2 足軽 432秒・0342-3 信長で出陣 351秒）：合流の段で布陣の表の後続（本多広孝の手・金森長近の鉄砲衆）が
      //   号令 attack のまま、四十m 先の砦の塀の向こうの敵へ寄ろうとして (-49,-48)・(-67,-66) で二十秒止まり、また一点に重なった。合流の段では、
      //   刃の届く敵のいない attack の隊が八秒動かなければ、その場で横に開いて構える（谷の陣の挟み撃ちの城兵・槍組は筋書きの下知のまま）
      if (rt.phase === 'relief') for (const q of rt.army.groups) {
        // 12/25 04:15 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 0354 足軽 683〜703秒：布陣の表の『松平伊忠の手 一』十五人が move のまま行き先なしで
        //   (-50,-34) の塀に塞がれ二十秒＝上の move の見張りは行き先（dest）のある組だけを見ていた）：合流の段では、行き先なしの move の隊も同じく八秒で構える（?k1225mw=0 で前）
        if (q.team !== 0 || q.isPlayerSquad || q === F.escortG || q === F.escortOld || q === F.garrison || !q.count || !(q.order === 'attack' || (K1225MW && q.order === 'move' && !q.dest)) || (F.spears || []).includes(q)) continue;
        const qc = q.center();
        const moved = q._stkA ? Math.hypot(qc.x - q._stkA.x, qc.z - q._stkA.z) : 9;
        const busy = q.units.some((u) => u.alive && u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 5));
        q._stkAN = moved < 1.5 && !busy ? (q._stkAN || 0) + 1 : 0;
        q._stkA = { x: qc.x, z: qc.z };
        if (q._stkAN >= 4) { q._stkAN = 0; q.order = 'hold'; q.dest = null; q.anchor = { x: qc.x, z: qc.z }; q.formation = 'line'; q.width = Math.max(q.width || 0, 10); }
      }
      // 12/25 15:55 UTC クラウド 鳶ヶ巣の一時間の持ち主（台帳の未・act bot 1431 殿の版 271秒 relief ★★：後続の槍組 八人が落ちた中山の脇 (-21,-33) で
      //   号令 assault・行き先0m のまま一点に重なって止まった＝合流の下知（reliefStart）は F.spears の組だけを move にするので、数が減って共通の部品が
      //   同じ名で組み直した組・F.spears に入らなかった組は、落ちた砦の攻めの道を歩き終えてその場に残った）：合流の段に入って八秒たっても assault のままの
      //   味方の組は、槍組と同じく合流の場へ下らせる（数・強さは同じ・?k1225ra=0 で前）
      tobiRA(rt);
    }
  },

  relief(rt, dt) {
    const F = rt.flags;
    const p = rt.player.u.pos;
    const g = F.garrison;
    if (F.ending && K1226RE && g) tobiRA(rt);
    // 12/27 20:40 UTC クラウド 鳶ヶ巣の一時間の持ち主（11:20 の行の★・act bot 1107 足軽 585秒：逆寄せの間＝F.ending に、鳶ヶ巣山の虎口の外 (-94,-28) で
    //   味方の足軽二人が塀越しの行き先 (-91,-34) へ二十秒動かなかった）：八秒の見張り（unstick）は締める前の段だけ回り、逆寄せの間は止まっていた。
    //   逆寄せの間も同じ見張りを回す（数・強さ・波は同じ・?k1227us=0 で前・docs/specs/tobinosu_us_1227.md）
    if (F.ending && K1227US && g) this.unstick(rt);
    if (!g || F.ending) return;
    // 11/19 クラウド17（中学生の bot 二回：合流の段 361・421秒に、織田の鉄砲衆六人が号令 move のまま (-95,-48) 辺りで一点に重なって止まる★★。
    //   行き先が信実の陣幕・曲輪の柵の向こうに落ち、歩けずに押し合っていた）：味方の隊が行き先を持ったまま八秒動かなければ、その場で横に開いて構える
    this.unstick(rt);
    const c = g.center();
    const d = Math.hypot(c.x - p.x, c.z - p.z);
    if (d < 40 && !F.okuSaid) { F.okuSaid = true; rt.say('奥平信昌', '酒井殿の手の者か！　よう来てくだされた。城はまだ持っておるぞ！', 4); }
    // 谷の陣の留守の兵（F.rearCamp）が残る間は、挟み撃ちを先に（赤い印で見せる）。九十秒で打ち切る
    const R = F.rearCamp, camp = R && R.count > 0 && !R.routed;
    // 11/19 クラウド17（act bot 1000 信長で出陣 360秒：殿が手当てへ退く間も、谷の陣の留守の兵が三〜四歩の間合いで追い続けて三十秒斬り、倒れた）：
    //   殿の版では、留守の兵は陣幕の前の持ち場（anchor）から十八m より先へは追わない（陣の留守を守る兵。退く殿を野まで追わない）
    if (rt.G.lord && camp && !(F.rcLeashT > rt.t)) {
      F.rcLeashT = rt.t + 0.5;
      const A = R.anchor;
      //   （11/19 13:30 中学生の bot：城兵との斬り合いへ出た留守の兵まで毎秒持ち場へ戻され、攻めの下知とぶつかって (-44,-50) に十五人重なった→ 殿を追う者だけ戻す）
      const PU = rt.player.u;
      for (const u of R.units) if (u.alive && !u.fleeing && (u.target === PU || u.atk?.target === PU || u.swing?.target === PU) && Math.hypot(u.pos.x - A.x, u.pos.z - A.z) > 18) {
        u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = { x: A.x, z: A.z }; u.aiT = Math.max(u.aiT || 0, 1.2);
      }
    }
    // 11/19 クラウド17（はじめての中学生の bot 信長で出陣 358秒：谷の陣の近くで本物になった『遠くの備』が退く殿を囲んで追い、倒れた）：
    //   殿の版では、遠くの備も持ち場（anchor）から二十五m より先へは退く殿を追わない
    if (rt.G.lord && !(F.farLeashT > rt.t)) {
      F.farLeashT = rt.t + 0.5;
      for (const fg of rt.army.groups) if (fg.team === 1 && fg.name === '遠くの備' && fg.anchor) {
        const A = fg.anchor;
        const PU = rt.player.u;
        for (const u of fg.units) if (u.alive && !u.fleeing && (u.target === PU || u.atk?.target === PU || u.swing?.target === PU) && Math.hypot(u.pos.x - A.x, u.pos.z - A.z) > 25) {
          u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = { x: A.x, z: A.z }; u.aiT = Math.max(u.aiT || 0, 1.2);
        }
      }
    }
    // 11/19 クラウド kaito2（act bot 0335-2）：谷の陣の近くで本物になった遠くの備も、殿に当たる刃は六割に（一秒に一度だけ見る）
    if (rt.G.lord && !(F.farSoftT > rt.t)) {
      F.farSoftT = rt.t + 1;
      for (const fg of rt.army.groups) if (fg.team === 1 && fg.name === '遠くの備' && fg.dmgMultPlayer == null) { fg.dmgMultPlayer = (fg.dmgMult ?? 1) * 0.6; fg.dmgMultPlayerMelee = true; }
    }
    // 11/19 クラウド kaito2（act bot 0038・0041 POSLOG）：信長で出陣では殿が二十五歩まで来た所で七十五秒の打ち切りが来て崩れが許され、
    //   城兵と槍組に押されて一度に逃げ散り、殿の討ち取りは0のままだった。本人が二十歩内に来てから二十秒は崩れず斬り合う（打ち切りは百十秒）
    if (R && R.noRout && R.count > 0) {
      const rc = R.center();
      // 12/05 09:00 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0846-3 殿 POSLOG_X 374〜391秒）：殿は留守の兵の一〜二歩で二十秒、打ちの押しを百三十四回出したのに
      //   討ち取り0。殿の刃で傷んだ兵を、陣を囲む味方の五十〜七十が先に討っていた（打ち込みは味方の 0.8 に戻した後）。殿の版は、殿が三人討つか
      //   二十五秒たつまで、陣の兵は味方の刃を半分ほどに受けたまま（殿の刃は defMult を見ない）
      if (!F.campNearT && Math.hypot(rc.x - p.x, rc.z - p.z) < (rt.G.lord ? 11 : 20)) { F.campNearT = rt.t; F.campK0 = rt.stats ? rt.stats.kills : 0; R.defMult = 0.8 * (R._tobiPF || 1); }   // 12/05 15:55：殿の版も着いたら殿の刃は並みに（味方の刃は defMultNpc）
      if (F.lordAggro && (F.campNearT || rt.t - F.reliefT > 100)) { for (const [q, a, sr] of F.lordAggro) { q.aggro = a; q.seekRange = sr; } F.lordAggro = null; }   // 12/05 15:10：殿が着いたら（遅くとも百秒で）城兵と酒井の手の目を戻す
      if (rt.G.lord && F.campNearT && !F.campDefBack && (rt.t - F.campNearT > 40 || (rt.stats && rt.stats.kills - F.campK0 >= 5))) { F.campDefBack = true; R.defMult = 0.8 * (R._tobiPF || 1); }   // 12/05 06:55：殿は谷の陣の上の斜面（五m 高い）で十二歩手前に待つので、刃の届く十一歩まで来てから戻す
      // 12/05 08:55 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0838 殿 POSLOG_X 2秒ごと 334〜375秒）：殿が谷の陣の五歩まで来ても、城兵と槍組の五十余が
      //   陣へ寄って殿の前を塞ぎ（寄り二〜五人・速さ0.6）、陣を守る留守の兵は味方とばかり打ち合って、殿の討ち取り0のまま陣が崩れた（三戦とも0）。
      //   殿の版では、殿が陣の十四歩内に来たら、殿の七歩内の留守の兵は殿へ打ちかかる（田野の focusMeFirst と同じ形。刃は上で四割）
      // 12/05 12:55 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1232 殿 POSLOG 1秒 355〜379秒）：組の狙い（R.focus）にすると留守の兵の十八人の全部が殿へ寄り、
      //   殿の六歩内に十二人・八秒で命120→68、共通の退き（dp避）で下がって合流の段の討ち取り0のままだった。組の狙いはやめ、殿の八歩内の近い三人だけが殿へ打ちかかる（残りは味方と打ち合う）
      if (rt.G.lord && F.campPush && Math.hypot(rc.x - p.x, rc.z - p.z) < 22 && !(F.campDuelT > rt.t)) {   // 12/05 18:05：殿は陣の十四〜十七歩で八歩内に五人となり退く往復をした（1800 POSLOG_X）→二十二歩から抑える
        F.campDuelT = rt.t + 0.5;
        const PU = rt.player.u;
        if (R.focus === PU) R.focus = null;
        const near = R.units.filter((q) => q.alive && !q.fleeing && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 9.5)
          .sort((a, c) => Math.hypot(a.pos.x - p.x, a.pos.z - p.z) - Math.hypot(c.pos.x - p.x, c.pos.z - p.z));
        near.forEach((q, k) => {
          if (k < 3) { if (q.target !== PU) { q.target = PU; q.watch = null; } q.aiT = Math.max(q.aiT || 0, 0.6); }
          // 1242 POSLOG：四人目から先は、殿が一番近い敵なので殿を選び直した（六歩内に八人・十秒で命118→68）→殿の脇の味方へ向ける
          else if (q.target === PU && !q.swing) {
            const o = rt.army.nearestEnemy(q, 6, (x) => !x.isPlayer && !x.isStruct);
            if (o) { q.target = o; q.watch = null; q.atk = null; q.aiT = Math.max(q.aiT || 0, 0.6); }
          }
          // 12/05 17:45 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1707〜1712 殿 POSLOG_X：着いて五秒で殿の八歩内に留守の兵が四人以上となり、
          //   遊び手は「囲まれたら退く」で下がり、一太刀も当たらず味方が陣を刈った）：殿の九歩半の内に立つ留守の兵は三人まで。
          //   四人目から先は、振りかぶっていなければ殿から十一歩の陣幕の側へ一歩引いて、そこで味方と打ち合う（殿の前は一人ずつ入れ替わる）
          if (k >= 3 && !q.swing) {
            const dx = q.pos.x - p.x, dz = q.pos.z - p.z, dl = Math.hypot(dx, dz) || 1;
            q.target = null; q.atk = null; q.bind = null; q.watch = null;
            q.moveTo = { x: p.x + dx / dl * 11, z: p.z + dz / dl * 11 }; q.aiT = Math.max(q.aiT || 0, 0.9);
          }
        });
      }
      if ((F.campNearT && rt.t - F.campNearT > (rt.G.lord ? 40 : 20)) || rt.t - F.reliefT > (rt.G.lord ? 130 : 110)) { R.noRout = false; R.defMult = 0.8 * (R._tobiPF || 1); R.morale = Math.max(R.morale, 45); }   // 着いた途端に崩れないよう、気の残りを少し戻す
    }
    if (camp && !F.campSaid && d < 60) { F.campSaid = true; rt.marker('camp', centerOf(R), '', { red: true }); rt.say('酒井忠次', '谷の陣に武田の留守がおる！　城兵と挟んで討ち取れ！', 3.5); }
    // 12/19 16:10 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 殿 1605 POSLOG_X 302〜797秒）：殿が谷の陣の二十歩で挟み（campPush）を起こしたが、
    //   城兵の六十m 内には入っておらず campSaid が立たないまま陣が崩れ、城兵のピンが戻らず（campPush で外したまま）、殿は陣の跡 (-80,-105) で
    //   五百秒行き先なく立ち、合流の札が〔済〕にならず打ち切りで終わった（「任務札が長く変わらないのに、何も起きない」★×3）。
    //   挟みを起こした後に陣が崩れたら、campSaid が無くても城兵のピンを戻す（?k1219tj=0 で前）
    if ((F.campSaid || (K1219TJ && F.campPush)) && !camp && !F.campGone) {
      F.campGone = true; rt.unmark('camp');
      // 11/21 クラウド（act bot 0334 信長で出陣：谷の陣が崩れた後、campPush で外した城兵のピンが戻らず、殿が (-65,-65) で行き先なく止まり、
      //   合流が打ち切り（〔済〕なし）で終わった）→ 谷の陣が崩れたら、城兵のピンを戻して合流へ導く
      if (F.campPush) rt.marker('join', centerOf(g), '長篠城の城兵（奥平）');
    }
    //   城兵の order・dest は全戦共通の部品（ally_follow など）が attack・dest 無しに書き換えるので、一度でなく二秒ごとに見る。
    //   陣が崩れた後、城兵が本人の三十m より遠く、崩れた陣の南の持ち場（F.garDest）から八m より遠ければ、そこへ歩かせる
    if (K1219TG && F.campGone && F.garDest && g.count && !(F.garTgT > rt.t)) {
      F.garTgT = rt.t + 2;
      const D = F.garDest;
      if (d > 30 && Math.hypot(c.x - D.x, c.z - D.z) > 8 && !(g.order === 'move' && g.dest && Math.hypot(g.dest.x - D.x, g.dest.z - D.z) < 1)) {
        g.order = 'move'; g.dest = { x: D.x, z: D.z }; g.path = null; g.keepMoveOrder = true; g.seekRange = 8; g.arrived = false;
        g.onArrive = (gg) => { gg.order = 'hold'; gg.arrived = true; gg.keepMoveOrder = false; };
      }
    }
    // 11/18 クラウド kaito2（18:37 act bot）：城兵の印に着いても、留守の兵が残る間は六秒何も起きなかった。着いたら印を谷の陣へ移し、城兵も一緒に打ちかかる
    // 12/05 06:50 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0631 POSLOG 289〜335秒・信長で出陣）：殿が城兵の印 (-92,-103) へ真っすぐ下り、
    //   谷の陣 (-84,-94) の十歩の脇を通って打たれ（命120→71）、六割で酒井の本陣まで退いて合流の段の討ち取り0のまま陣が崩れた。
    //   殿の版では、谷の陣の十六歩内に来たら城兵を陣へ打ちかからせる（挟みの形を殿の着きに合わせる。殿の足は陣の十二歩手前で味方を待つ）
    // 12/12 クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 殿 0445 POSLOG_X 342〜443秒）：殿が谷の陣の十四〜十六歩の斜面に百秒立ち、城兵のピンが残ったまま
    //   挟みが始まらず（殿の足は陣の十二〜十四歩で味方を待ち、陣の真ん中は留守の兵の動きで揺れる）合流の段の討ち取り0。殿の版は陣の二十歩で城兵を打ちかからせる（?k1212tc=0 で前の十六歩）
    const campR = rt.G.lord && !(typeof window !== 'undefined' && window.location && /[?&]k1212tc=0/.test(window.location.search)) ? 20 : 16;
    const campNear = camp && rt.G.lord && (() => { const rc = R.center(); return Math.hypot(rc.x - p.x, rc.z - p.z) < campR; })();
    if (camp && (d < 16 || campNear) && !F.campPush) {
      F.campPush = true;
      rt.unmark('join'); rt.marker('camp', centerOf(R), '', { red: true });
      const rc = R.center();
      g.order = 'attack'; g.seekRange = Math.hypot(rc.x - c.x, rc.z - c.z) + 12; g.arrived = false; g.dmgMult = 0.5;
      // 殿の版：城兵が打ちかかっても、留守の兵は陣幕の前で迎える（11/19 0358 POSLOG：打って出させると殿へ十六人と遠くの備六人が一度に寄り、
      //   一太刀の床（命の二割五分）で十三秒に命120→24 で倒れた）。陣の前の刃の届く所だけ打ち合う
      if (rt.G.lord || K1212TM) { R.seekRange = 9; R.aggro = 9; }
      rt.say('奥平信昌', '共に谷の陣を討ち払え！　背を断て！', 3.5);
    }
    // 11/19 クラウド kaito2（act bot 0033・POSLOG）：本人が谷の陣に着いて留守の兵十三人と斬り合い始めた所（段に入って六十秒余り）で、
    //   九十秒の打ち切りが来て戦が終わり、合流の段の討ち取りが1だった。本人が谷の陣の二十五歩内で斬り合う間は、百四十秒まで待つ
    const fighting = camp && (() => { const rc = R.center(); return Math.hypot(rc.x - p.x, rc.z - p.z) < 25; })();
    // 12/26 02:10 UTC クラウド 鳶ヶ巣の持ち主（act bot --mobile 0159 信長で出陣：合流の段に 328秒で入り、殿が谷の陣 (-84,-105) で斬り合い続けたが
    //   城兵が四十五歩より遠いまま（K1211TB の打ち切りの条件）で、合流の札が 1080秒の打ち切りまで変わらず任務失敗）：段に入って四分たったら、城兵の遠さを見ずに締める（?k1226rj=0 で前）
    const hardCut = !/[?&]k1226rj=0(&|$)/.test(globalThis.location?.search || '') && rt.t - F.reliefT > 240;
    if ((d < (F.campPush ? 30 : 16) && !camp) || (rt.t - F.reliefT > (fighting ? 140 : 90) && (!K1211TB || d < 45)) || hardCut) {   // 合流は歩くだけの間なので、長く待たせない（12/11：打ち切りも本人が城兵の四十五歩内に来てから）
      F.ending = true;
      rt.unmark('join'); rt.unmark('camp');
      rt.tracker.main = true;
      // 12/05 18:55 クラウド 鳶ヶ巣の一時間の持ち主（物差し⑥・描く act bot 1840 殿 iPhone 874×402「勝ち負けが決まった所」）：終わりの画が霧の谷と川だけで、
      //   合流した長篠城の城兵も味方も一人も映らなかった（本人は城兵の九歩にいたが、目は北の山を向いていた）。終わりの一度だけ、本人と目を城兵の方へ向ける。字は足さない
      if (rt.player?.u?.alive !== false && g.count > 0) {
        const c = g.center();
        const dh = Math.hypot(c.x - p.x, c.z - p.z);
        if (dh > 2) {
          rt.player.yaw = Math.atan2(c.x - p.x, c.z - p.z); rt.player.camYawOff = 0;
          // 12/05 20:15 クラウド 鳶ヶ巣の一時間の持ち主（19:05 の行の「次の持ち主へ」・描く act bot 2005 の終わりの画がまだ霧の谷が八割で、城兵は画の下の縁）：
          //   城兵は本人の三〜六m 下にいて、携帯の横持ちは目の下げが −0.08 で止まる。見せる目（cine.up：少し引いて上げ、目当てを画の真ん中へ）で城兵の胸を見る
          rt.player.cine = { x: c.x, z: c.z, t: 7, up: 1.3, encounter: true };
        }
      }
      if (d < (F.campPush ? 30 : 16)) rt.objDone('join'); else rt.objRemove('join');
      rt.award((t) => { t.main = true; }, '長篠城の囲みを解いた');
      rt.banner('長篠城の囲み、解ける', '鳶ヶ巣山の戦、終わる');
      rt.say('酒井忠次', 'これで武田は背を断たれた。設楽原の殿へ、急ぎ知らせよ！', 4);
      sfx('horagai', 0.8);
      rt.finish({}, 10);
    }
  },

  onStructDestroyed(rt, s) {
    if (!s.gate) return;
    openGate(rt, s.fort);
    sfx('wood', 1);
    rt.bark(`${s.fort.name}の木戸を打ち破った！　押し込め！`);
  },
  onKill(rt, v, k) {
    const F = rt.flags;
    if (v.team === 1) F.ek++; else F.ak++;
    KIT.carrion(rt, v);
    if (v === F.nobuzane) {
      rt.unmark('nobu');
      for (const g of F.forts[4].def) { g.noRout = false; g.morale -= 40; }
      if (k && (k.isPlayer || k.isSub)) {
        rt.award((t) => { t.special = { label: '河窪信実を討つ', pts: 25 }; }, '河窪信実を討った');
        rt.say('酒井忠次', `${nm(rt)}の組が河窪信実を討ったぞ！　あっぱれじゃ！`, 3.5);
      } else rt.say('遠くの声', '河窪信実、討ち取ったりぃーっ！', 3);
    }
  },
  onPlayerHit(rt, t) {
    const F = rt.flags;
    if (!F.signal && t.team === 1 && !F.earlyHit) {
      F.earlyHit = true;
      if (!F.detected) rt.violation('合図の前に仕掛けた', ['酒井忠次', '静まれ！　声を立てるな、合図を待て！']);
      this.detect(rt, '合図の前に仕掛けた');
    }
  },
  onSquadCommand(rt, id) {
    const F = rt.flags;
    if (!F.signal && !F.detected && !F.early && (id === 'attack' || id === 'focus')) {
      F.early = true;
      rt.violation('合図の前に突撃を命じた', ['酒井忠次', '待て！　まだじゃ、法螺を待て！']);
    }
  },
  onFinish(rt) {
    const R = rt.G.rel.sakai;
    if (!R) return;
    if (rt.tracker.main) { R.trust += 10; R.like += 8; }
    if (!rt.flags.detected) R.trust += 4;
  },
};

// ---------------- 一つの戦を濃くする段（b_depth.js） ----------------
// 砦を落とした後：谷の有海村には長篠城を囲んでいた武田の陣が残り、退く兵をまとめて向き直る。一つの波は数百の武田勢が後ろに付く
const uS = (n) => ({ type: 'samurai', n }), uA = (n) => ({ type: 'ashigaru', n }), uB = (n) => ({ type: 'bow', n }), uC = (n) => ({ type: 'cavalry', n });
const HIr = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;
function tbCtx(rt) {
  const F = rt.flags, T = FORTS[4];
  return { faction: 'takeda', flag: 'takeda', armor: 0x3a2622, dmg: 0.42, mass: 220,   // K358：五つの砦の後の追い討ち。打ち込みを軽く（act bot が段の終わりで矢と侍に削られ倒れた）
    friends: () => [...F.spears, F.sakaiG].filter((g) => g && g.count && !g.routed),
    botSteer: (b, inp) => {
      // 砦の中にいて段の的が外なら、まず木戸から出る（柵に突っかからない）
      const u = b.player.u, D = b.flags.dp, q = D && D.cur && D.cur.goal, f = b.flags.forts[4];
      if (!q || !inFort(u.pos, f) || inFort(q, f)) return;
      const w = exitWp(f, u.pos);
      b.player.yaw = Math.atan2(w.x - u.pos.x, w.z - u.pos.z); inp.k.add('KeyW');
    },
    aid: { name: '酒井の手の後続', faction: 'tokugawa', flag: 'katabami', list: [uS(1), uA(9)] }, aidSaid: '酒井の手の後続が加わった' };
}
function tbSteps() {
  return [
    rest({ dur: 8, heal: 0.35, bark: '鳶ヶ巣山の北の口で、組を寄せ直す（手傷を縛った）', say: [['酒井忠次', '鳶ヶ巣山は落ちた。……じゃが見よ、谷の有海村に、長篠城を囲んでいた武田の陣が残っておる'], ['足軽', '砦を取り返しに、こちらへ向かってくる……！']] }),
    pick({ title: '谷の有海村に、武田の陣が残る。どうする？',
      options: [{ label: '尾根の下で構え、寄せる武田勢を待ち受ける', note: '尾根を背に受ける。手柄は並' }, { label: '谷へ攻め下り、有海村の陣を焼く', note: '大手柄。陣の兵が大勢で向かってくる' }],
      on: (rt, m, i) => { m.down = i === 1; rt.say('酒井忠次', i === 1 ? 'よし、攻め下れ！　陣に火をかければ、設楽原の武田にも煙が見える' : '坂の上で受けよ。高みを捨てるな', 3.5); } }),
    hold({ skip: (rt, m) => m.down, at: { x: -92, z: -66 }, dur: 52, r: 13, title: '尾根の下', sub: '砦を取り返しに、武田勢が谷から上がってくる', label: '尾根の下', obj: (rt) => (HIr(rt) ? '預かった一手を尾根の下に並べ、寄せる武田勢を防げ' : '尾根の下で、寄せる武田勢を防げ'),
      waves: [
        { t: 4, say: ['足軽', '来た！　谷から、どっと上がってくる！'], foes: () => [{ name: '砦を取り返しに来た武田勢', from: { x: -76, z: -100 }, list: [uS(2), uA(12)], mass: 300, noRout: 18 }] },
        { t: 28, say: ['酒井忠次', '騎馬じゃ！　槍を立てよ、坂の上から突き落とせ！'], foes: () => [{ name: '武田の騎馬', from: { x: -118, z: -96 }, list: [uS(1), uC(5)], mass: 140, kind: 'cavalry' }] },
        { t: 46, say: ['足軽', '東の沢からも来る！'], foes: () => [{ name: '沢を上がる武田勢', from: { x: -56, z: -86 }, list: [uS(1), uA(12)], mass: 200 }] },
      ],
      reward: '尾根の下で武田勢を防いだ', lost: ['酒井忠次', '押し込まれたか……砦の柵まで下がれ！'] }),
    fight({ skip: (rt, m) => !m.down, at: { x: -84, z: -94 }, title: '有海村', sub: '長篠城を囲んでいた武田の陣。陣の兵が向き直る', obj: (rt) => (HIr(rt) ? '預かった一手で有海村の武田の陣を崩せ' : '有海村の武田の陣を崩せ'),
      say: [['酒井忠次', '陣幕の前の槍を崩せば、陣は総崩れじゃ。鉄砲衆、先に放て！', 4]],
      foes: () => [{ name: '有海村の武田勢', from: { x: -66, z: -108 }, list: [uS(3), uA(13)], mass: 340 }],
      later: [{ t: 36, title: '横槍', sub: '谷の西から、武田の騎馬', say: ['足軽', '西から騎馬じゃ！'], foes: () => [{ name: '谷の騎馬', from: { x: -120, z: -104 }, list: [uS(1), uC(5)], mass: 140, kind: 'cavalry' }] }],
      max: 140, reward: (t) => { t.special = { label: '有海村の武田の陣を崩した', pts: 15 }; }, rewardLabel: '有海村の武田の陣を崩した',
      onEnd: (rt, m, won) => { if (won) for (const [x, z] of [[-70, -110], [-60, -104], [-78, -114]]) rt.world.addFire(x, z, { h: 1.6, size: 2.2 }); } }),
    // K358：武田の殿の段（休み・選ぶ・斬り合い）は外した。五つの砦の後の追い討ちが長く、一戦が11分を越えていた
    hold({ at: { x: -94, z: -98 }, dur: 40, r: 12, title: '谷の渡し', sub: '長篠城の城兵が川を渡ってくる。渡し場を守る', label: '谷の渡し',
      say: [['酒井忠次', '長篠城の城兵が打って出るぞ！　渡し場を守れ。城兵が渡りきるまで、武田を寄せるな', 4.5]],
      obj: (rt) => (HIr(rt) ? '預かった一手で谷の渡し場を守り、長篠城の城兵を迎えよ' : '谷の渡し場を守り、長篠城の城兵を迎えよ'),
      waves: [
        { t: 4, say: ['足軽', '退き遅れた武田勢が、渡しへ寄せてくる！'], foes: () => [{ name: '退き遅れた武田勢', from: { x: -62, z: -102 }, list: [uS(2), uA(11)], mass: 240 }] },
        { t: 26, say: ['酒井忠次', '騎馬じゃ！　渡しの前で槍を立てよ！'], foes: () => [{ name: '谷の西の騎馬', from: { x: -130, z: -96 }, list: [uS(1), uC(5)], mass: 140, kind: 'cavalry' }] },
      ],
      reward: '谷の渡し場を守った' }),
  ];
}

// 両軍の総勢（別働隊 およそ四千、砦の武田 千ほど）。落ちた砦の数と討たれた兵で減らす
// 12/25 23:45 UTC クラウド 鳶ヶ巣の持ち主（台帳 20:55 の未「信長で出陣が 330〜406秒で締まる」・K658/K804）：長篠城・諏訪原と同じく信長で出陣でも締めの前に逆寄せを出す。
//   逆寄せの間に旗本が崩れた時の負け（lord.js の K1226LJ で直した）は勝ちのまま締める。?k1226tl=0 で前
tobinosu.k780Lord = () => !/[?&]k1226tl=0/.test(globalThis.location?.search || '');
// 12/26 01:55 UTC クラウド 鳶ヶ巣の持ち主（台帳 23:58 の未・K1226HS）：信長で出陣の逆寄せの間に旗本が一割五分を切ると、lord.js の本陣の崩れが
//   jikanRescue で逆寄せを勝ちで締め、act bot 0140 の二本が 408・580秒で『負を止』に締まった（十二分に届かない・K658/K804）。
//   逆寄せの間（毎コマの口 k780HoldTick）は十二分まで、残った旗本を新しい本陣の数にして崩れに数えない（本人の命の下限二割は k780Stay のまま・波は本人の手で進む）。?k1226hs=0 で前
// 12/26 02:05 UTC クラウド 鳶ヶ巣の持ち主（K1226HS の続き・act bot 0155 の二本が 457・494秒で『倒れた』）：逆寄せの間は命の下限二割（hpFloor）を敷くが、
//   army_combat.js の kill（失血・組み伏せ・馬の踏み）は本人の命を下限を見ずに 0 にし、命 44 のまま信長が討たれて締まっていた。
//   信長で出陣の逆寄せの間（十二分まで）は、その倒れを命の下限に戻して戦を続ける（それ以外の時は lord.js の前の通り「本陣崩る」）。?k1226hs=0 で前
// 12/26 19:30 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile --q=mode=lord 1917-2 441秒 ★★：後続の槍組 十三人が (-29,-34) で号令 assault・行き先0m のまま重なって止まった。
//   K1225RA の下らせは relief の unstick の中にあり、合流の段が締めに入った後（F.ending＝逆寄せの間）は relief が先で返るので通らなかった）：
//   下らせを一つの口にし、逆寄せの間も同じく通す（数・強さ・行き先は同じ・?k1226re=0 で前）
const K1227US = !(typeof location !== 'undefined' && /[?&]k1227us=0(&|$)/.test(location.search));
const K1226RE = !(typeof location !== 'undefined' && /[?&]k1226re=0(&|$)/.test(location.search));
function tobiRA(rt) {
  const F = rt.flags;
  if (K1225RA && rt.phase === 'relief' && F.reliefT != null && rt.t - F.reliefT > 8 && F.garDest) {
    const T = F.forts[4];
    for (const q of rt.army.groups) {
      if (q.team !== 0 || q.isPlayerSquad || q === F.escortG || q === F.escortOld || q === F.garrison || !q.count || q.routed || q.order !== 'assault') continue;
      const k = F._raK = (F._raK || 5) + 1;
      // 12/27 22:20 UTC クラウド 鳶ヶ巣の一時間の持ち主（信長で出陣 act bot 2153 412〜452秒・2202 POSLOG_X の号令の見張り：『後続の槍組』一人が assault のまま
      //   (-25,-32) に百秒＝この下らせの move を、共通の使番の口（script_orders.js：下知を出す将から十二m より遠い組は、使番が着くまで前の号令に戻す）が
      //   同じコマに assault へ戻し続け、二秒ごとに五回打ち直して止んだ）：この下らせは段取りの直しで、その場の組頭の下知として使番を待たせない
      //   （directOrders・高遠・諏訪原と同じ共通の口・数・強さ・行き先は同じ・?k1227rd=0 で前・docs/specs/tobinosu_rd_1227.md）
      if (K1227RD) { q.directOrders = true; q.dispatch = null; q._lastDispatch = null; }
      q.order = 'move'; q.assault = null; q.path = null; q.arrived = false; q.formation = 'loose'; q.speed = 3.2; q.noRout = true;
      q.dest = rt.G.lord ? { x: -84 + (k % 2 ? 1 : -1) * (16 + Math.floor(k / 2) * 7), z: -92 }
        : { x: F.garDest.x + (k % 2 ? 1 : -1) * (18 + Math.floor((k - 3) / 2) * 9), z: Math.min(F.garDest.z + 10, T.z - T.rz - 3) };
      q.onArrive = (gg) => { gg.order = 'hold'; gg.facing = Math.PI; };
      for (const u of q.units) if (u.alive) { u.target = null; u.aiT = 0; }
      if (F.spears && !F.spears.includes(q)) F.spears.push(q);
    }
  }
}
tobinosu.lordDown = (rt) => {
  const me = rt.player.u, J = rt._k780j;
  if (!/[?&]k1226hs=0(&|$)/.test(globalThis.location?.search || '') && J && !J.done && (J.wave || J.gap != null) && (rt.t || 0) < 720 && me.hpFloor > 0) {
    me.alive = true; me.hp = Math.max(me.hp || 0, me.maxHp * me.hpFloor); me.fall = 0;
    return;
  }
  // それ以外は lord.js の前の倒れ（本陣崩る）をそのまま通す
  const D = rt.def, f = D.lordDown;
  D.lordDown = null;
  try { rt.playerDown(); } finally { D.lordDown = f; }
};
if (!/[?&]k1226hs=0(&|$)/.test(globalThis.location?.search || '')) tobinosu.k780HoldTick = (rt) => {
  const F = rt.flags;
  if (!rt.G?.lord || (rt.t || 0) >= 720 || !F.lordSquad0) return;
  let alive = 0;
  for (const s of rt.squad) if (s.alive) alive++;
  if (alive < F.lordSquad0 * 0.17) F.lordSquad0 = Math.floor(alive / 0.17);   // 一人も残らなければ 0（lord.js は見ない）
  // 12/26 12:40 UTC クラウド 鳶ヶ巣の持ち主（act bot --mobile --q=mode=lord 1209 の一本が 568秒『負を止』で締まり十二分に届かない・K658/K804）：
  //   旗本が一人（数 5）の時に最後の一人が討たれると、このコマの口より先に lord.js の lordFrame が 0/5 を見て本陣崩れの finish を呼んでいた（POSLOG 1216 の二本 旗1/5→0/5）。
  //   二人を切ったら本陣の数を 0 にして崩れに数えない（逆寄せは本人の手で進む・?k1226sq=0 で前）
  if (alive < 2 && F.lordSquad0 && !/[?&]k1226sq=0(&|$)/.test(globalThis.location?.search || '')) F.lordSquad0 = 0;
  // 12/26 17:15 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 1654 の信長で出陣が 441秒『負を止』で締まり十二分に届かない・K658/K804 の三度目）：
  //   上の数の下げ（一割七分）は、このコマの口より先に lord.js の lordFrame が回るコマに旗本が一人討たれると、残り七人以下では一人で一割五分を割っていた
  //   （例 五人・数29→四人＜4.35）。逆寄せの間は、同じコマに二人討たれても一割五分を割らない数（(残り−2)÷0.15）まで下げ、三人を切れば 0（?k1226ns=0 で前）
  if (!/[?&]k1226ns=0(&|$)/.test(globalThis.location?.search || '') && F.lordSquad0) { const J = rt._k780j; if (J && !J.done && (J.wave || J.gap != null)) F.lordSquad0 = alive < 3 ? 0 : Math.min(F.lordSquad0, Math.floor((alive - 2) / 0.15)); }
  if (K1226TW4) tobiLordHold(rt);
};
// 12/26 10:40 UTC クラウド 鳶ヶ巣の一時間の持ち主（台帳 08:55 の未★★「信長で出陣の逆寄せで波が来るたびに旗本が削られ 41→0」・K1226TW4）：
//   08:55 の K1226TW3（刃に二倍固く）は効かず、旗本は士気の崩れ（army_groups.js の兵の減りで士気を下げ、一人ずつ moraleFleeDir で背を向ける）で列を離れ、
//   背を見せたまま波に討たれていた。信長自らの旗本は本陣の前で退かない（史実の馬廻）。逆寄せの間（十二分まで）は旗本の組を崩れの外（noRout）に置き、士気を五割五分の下限に、
//   士気で背を向けた者（命三割五分より上）を一秒ごとに旗のもとへ呼び戻す（傷で退いた者・手負いはそのまま・兵の出し入れは触らない）。?k1226tw4=0 で前
const K1226TW4 = !/[?&]k1226tw4=0(&|$)/.test(globalThis.location?.search || '');
function tobiLordHold(rt) {
  const J = rt._k780j;
  if (!J || J.done || !(J.wave || J.gap != null)) return;
  for (const g of rt.squadGroups || []) {
    if (!g || !g.units) continue;
    if (!g._tw4) { g._tw4 = true; g.noRout = true; }
    if (g.routed) { g.routed = false; if (g.order === 'flee') g.order = 'hold'; }
    if (g.morale < 55) g.morale = 55;
  }
  const t = rt.army?.time || 0;
  if (t - (rt.flags._tw4T || 0) < 1) return;
  rt.flags._tw4T = t;
  for (const s of rt.squad || []) {
    if (!s.alive || s.gone || s.dying || !s.fleeing || !s.moraleFleeDir || s.rearWound || s.woundOut || s.downed || s.hp < s.maxHp * 0.35) continue;
    s.fleeing = false; s.moraleFleeDir = null; s.fright = 0; s.backUntil = 0; s.routIn = undefined; s.target = null; s.atk = null; s.aiT = 0.2 + Math.random() * 0.5;
  }
}
tobinosu.force = (rt) => {
  const F = rt.flags;
  const b = Math.max(0, Math.round(1000 - (F.fallen || 0) * 170 - (F.ek || 0) * 4));
  return { a: 4000 - (F.ak || 0) * 20, a0: 4000, b: F.ending ? Math.min(b, 60) : b, b0: 1000 };
};
tobinosu.sides = { a: { name: '酒井忠次の別働隊', mon: 'katabami' }, b: { name: '武田軍（砦の守兵）', mon: 'takeda' } };
tobinosu.date = (rt) => `天正三年五月二十一日　夏・${{ night: '夜明け前', dawn: '夜明け', morning: '朝' }[rt.flags.look] || '夜明け前'}`;
tobinosu.history = '天正三年五月二十日の軍議で、酒井忠次は長篠城を囲む鳶ヶ巣山の砦を背から突く策を進言した。信長はその場では退けたが、あとで忠次を呼んでこれを許し、自らの鉄砲衆を付けて送り出したと伝わる。別働隊はおよそ四千、夜のうちに山を越え、夜明けとともに砦を次々に落とした。守将の河窪信実（信玄の弟）は討ち死にし、長篠城の囲みは解けた。背を断たれた武田勢は、設楽原で前へ出ることになる。';

// 行軍と待ちを飛ばす（二度目以降の人が、同じ山道を歩かされないように）
tobinosu.canSkip = (rt) => (rt.phase === 'march' && !rt.flags.detected ? '寄せ場まで進む' : rt.phase === 'wait' && !rt.flags.signal ? '合図まで待つ' : '');
tobinosu.skip = (rt) => {
  const F = rt.flags;
  if (rt.phase === 'march') {
    for (const g of F.col) {
      const end = g.path[g.path.length - 1];
      g.anchor = { x: end[0], z: end[1] };
      g.pathIdx = g.path.length;
      g.formation = 'line'; g.facing = Math.PI;
      g.units.forEach((u, i) => { const q = g.slotPos(i, g.initial); u.pos.x = q.x; u.pos.z = q.z; });
      if (g.onArrive) { const f = g.onArrive; g.onArrive = null; f(g); }
    }
    const u = rt.player.u;
    u.pos.x = YOSE.x; u.pos.z = YOSE.z + 2;
    rt.squad.forEach((s, i) => { s.pos.x = YOSE.x - 3 + (i % 3) * 1.6; s.pos.z = YOSE.z + 6 + Math.floor(i / 3) * 1.6; });
    for (const g of rt.squadGroups) g.anchor = { x: YOSE.x, z: YOSE.z + 6 };
    rt.player.camInit = false;
    rt.say('', '――見張りの篝火を横目に、夜の山を半刻ほど進んだ', 3);
  } else if (rt.phase === 'wait') F.colAt = F.waitFrom = rt.t - 13;
};

// bot の遊び方：回り道を通って寄せ場へ。合図で砦へ、口から入って守兵を突く。落ちた砦の櫓は焼く。最後は城兵のもとへ
// 11/21 クラウド kaito2（act bot 0442 POSLOG・信長で出陣）：合流の段で殿が谷の陣の留守の兵へ向かうと、前を行く城兵と槍組の塊（四十余）の真後ろに付き、
//   (-71,-58)〜(-67,-55) で三十秒ほとんど進まず、討ち取り0のまま留守の兵が崩れた（毎回「斬り合う相手が少なくて退屈」）。
//   殿の版の合流の段では、前三歩半の内に味方が二人以上いれば、その塊の薄い側へ斜めに回り込んで脇から当たる
const crowdSteer = (b, p, u) => {
  if (!b.G.lord || b.phase !== 'relief') return;
  const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
  let cx = 0, cz = 0, n = 0;
  for (const a of b.army.units) {
    if (!a.alive || a.team !== 0 || a === u) continue;
    const dx = a.pos.x - u.pos.x, dz = a.pos.z - u.pos.z, d = Math.hypot(dx, dz);
    if (d > 3.5 || d < 0.01 || (dx * fx + dz * fz) / d < 0.5) continue;
    cx += dx; cz += dz; n++;
  }
  if (n >= 2) p.yaw += (fx * cz - fz * cx > 0 ? 1 : -1) * 0.9;
};
tobinosu.botBrain = (b, inp, { goTo, patientStrike, strikeTarget }) => {
  const p = b.player, u = p.u, F = b.flags;
  if (tobiLive !== b) { tobiLive = b; const _r = b; _r?.cleanupTasks?.add?.(() => { if (tobiLive === _r) tobiLive = null; }); }   // K481 cloud-28：戦を閉じたら手放す（残ると次の戦の間も兵・地形が丸ごと残った）
  inp.k.delete('KeyW'); inp.k.delete('KeyE');
  inp.guardHold = false;
  if (!u.alive) return;
  if (F.dpOn) { depthBot(b, inp, goTo); return; }
  // K358：深手なら酒井の本陣の内へ下がって手当てしてから戻る（素直な遊び手の真似。退かずに櫓の矢で削られ3回とも倒れた）
  // 12/05 15:00 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1450 足軽 POSLOG 309〜353秒）：信実と打ち合い、命36 から信実の一太刀（三十）で6・次で倒れた。
  //   信実の刃は一太刀で命の三割なので、打ち合いの退きは命の四割五分から（一太刀を受けても一割五分残る）
  if (u.hp < u.maxHp * (tobiDuel(b) && !F.botRest ? 0.45 : 0.6)) F.botRest = true; else if (u.hp > u.maxHp * 0.85) F.botRest = false;   // 手当て済みでも八割五分まで戻るまで下がる
  if (b.phase !== 'march' && b.phase !== 'wait' && F.botRest && F.sakaiG && F.sakaiG.count) {
    // 12/05 20:10 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1946-2・1955 殿 POSLOG_X：退く間ずっと構えて息が0（sta0）になり、戻っても走れず打てなかった）：
    //   構えるのは刃の敵が六歩内にいる間だけ
    inp.leftPressed = false; inp.guardHold = !!b.army.nearestEnemy(u, 6, (o) => !o.fleeing && !o.isStruct);
    if (p.treatmentReady && p.treatmentLeft > 0) { inp.k.add('KeyE'); return; }
    const inF = F.forts.find((o) => inFort(u.pos, o));
    if (inF) { const w = exitWp(inF, u.pos); goTo(p, inp, w.x, w.z, 0.8); return; }
    // 12/05 19:55 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1946-2 殿 POSLOG_X 337〜383秒）：合流の段で殿が谷の陣で命120→70 になり、
    //   六十歩後ろの酒井の本陣 (-24,-40) まで退いて息が切れ（sta0）、戻る前に戦が終わって合流の段の討ち取り0だった。
    //   合流の段は谷の陣から二十二歩だけ退いて（留守の兵は陣の前の九歩しか追わない）命を戻し、また寄る
    const R1 = F.rearCamp;
    if (b.phase === 'relief' && R1 && R1.count > 0 && !R1.routed) {
      const rc = R1.center(), dx = u.pos.x - rc.x, dz = u.pos.z - rc.z, L = Math.hypot(dx, dz) || 1;
      if (L < 21) goTo(p, inp, rc.x + dx / L * 22, rc.z + dz / L * 22, 1.5);
      return;
    }
    const c = F.sakaiG.center();
    if (Math.hypot(c.x - u.pos.x, c.z + 8 - u.pos.z) > 2.5) goTo(p, inp, c.x, c.z + 8, 1.5);
    return;
  }
  const sq = b.squadGroups[0];
  const cmd = (key) => { if (!(b.botCmdT > b.t)) { inp.e.add(key); b.botCmdT = b.t + 2; } };
  if (b.phase === 'march' || b.phase === 'wait') {
    if (sq && b.phase === 'march' && sq.order !== 'follow') cmd('KeyZ');
    if (b.phase === 'march') {
      // 回り道の点を順にたどる
      // 12/19 18:20 クラウド 鳶ヶ巣の一時間の持ち主（天王寺の関所の探り：march 段 22〜70秒、本人が (36,35)→(39,112)→(56,62) と北へ八十m 戻って引き返した）：
      //   起き場が寄せ場の手前 (36,32) に移った後も、bot だけ回り道の二つ目の点 (40,128) から順にたどっていた。人の見る印（marker 'yose'）と同じく、
      //   本人より南（z が小さい）で六m より先の点から送る（?k1219bw=0 で前）
      const wp = [...BYPASS.slice(1), [YOSE.x, YOSE.z]];
      if (F.botWp == null && !/[?&]k1219bw=0/.test(globalThis.location?.search || '')) { F.botWp = wp.findIndex(([x, z]) => z < u.pos.z - 1 && Math.hypot(x - u.pos.x, z - u.pos.z) > 6); if (F.botWp < 0) F.botWp = wp.length - 1; }
      F.botWp = F.botWp || 0;
      const q = wp[Math.min(F.botWp, wp.length - 1)];
      if (Math.hypot(q[0] - u.pos.x, q[1] - u.pos.z) < 4 && F.botWp < wp.length - 1) F.botWp++;
      goTo(p, inp, q[0], q[1], 2);
    } else {
      goTo(p, inp, YOSE.x, YOSE.z, 3);
      if (sq && sq.order !== 'hold') cmd('KeyX');
    }
    return;
  }
  // 戦い：近くの敵へ（柵越しの敵は追わない）
  const f = F.fi >= 0 ? F.forts[F.fi] : null;
  const zone = (q) => (!f || !inFort(q, f) ? 0 : inCourt(q, f) ? 1 : 2);
  const same = (o) => zone(o.pos) === zone(u.pos) || Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 3;
  // 11/18 クラウド kaito2（14:31 POSLOG）：信実の二〜六歩まで来ても、近くの旗本へ向き直り、囲みを嫌って退き続け（dp避）、首は百十秒の味方討ちになった。
  //   打って出た信実が十二歩内なら、信実だけを相手に受けと突きを分けて打ち合う（退きは深手の時だけ＝botNoCover）
  const N = F.nobuzane;
  if (tobiDuel(b)) {
    const a = strikeTarget(b, 3.2);
    const t = a && a !== N && (a.atk?.target === u || a.swing?.target === u) ? a : N;
    const d = Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
    p.yaw = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
    // 12/25 06:20 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 0550 信長で出陣 332秒 ★★「前へ進めない」(-93,-23)・probe：馬上の殿が虎口の外へ打って出た信実と
    //   二歩余りで打ち合う間、相手が馬の当たりの際（二・四〜三・一歩）にいると W を押し続けて十秒動かなかった）：馬上の槍は〇・七歩長く届くので、詰める間合いも同じだけ長く見る（?k1225md=0 で前）
    if (d > (p.weapon === 'sword' ? 1.6 : 2.4) + (p.mounted && !/[?&]k1225md=0/.test(globalThis.location?.search || '') ? 0.7 : 0)) inp.k.add('KeyW');
    // 12/05 08:00 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0739-2 信長で出陣 POSLOG 340〜376秒）：馬上の殿が陣幕の北と大将の小屋の狭い間の口 (-95,-48) で
    //   馬が入れず、信実の四歩手前で四十秒一太刀も振らなかった。馬上の槍は〇・七歩長く届く（player_melee の ride）ので、その分を間合いに見る
    patientStrike(p, inp, t, p.mounted ? d - 0.7 : d);
    return;
  }
  // 11/18 クラウド kaito2（14:50 POSLOG）：殿の bot が落とした君ヶ伏床の櫓の下で、物見櫓の上の射手（高さが三歩より上）を相手に二十五秒立ち止まり、火をかけなかった。届かない高さの敵は追わない
  // 11/18 クラウド kaito2（22:13 POSLOG）：馬上の殿が槍組より先に鳶ヶ巣山へ駆け、虎口の際の敵を追って口の東 (-88,-29) で守兵十五人に囲まれ倒れた。
  //   殿は味方の槍組が六人曲輪に入るまで、虎口の十八歩内の敵を追わず、口の十四歩内に来ていたら外の下知の場へ下がる
  const lordHold = !!(b.G.lord && f && f.key === 'tobi' && !inFort(u.pos, f) && !(K1212TP && F.tobiFleePath) && (F.spears.reduce((a, g) => a + g.units.filter((s) => s.alive && inFort(s.pos, f)).length, 0) < 6 ||
    f.def.reduce((a, g) => a + g.units.filter((s) => s.alive && !s.fleeing && inFort(s.pos, f)).length, 0) >= 10));   // 11/19：曲輪の内の守兵が十人を切るまでも（0047 で倒れた）
  const nearMouth = (q) => Math.hypot(q.x - f.x, q.z - f.zg) < 18;
  // 12/05 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0536 POSLOG_X 315〜337秒・信長で出陣）：合流の段の殿が谷の陣の北の斜面 (-90,-79) に立ち、
  //   留守の兵は七〜十二歩先でも三〜四m 下にいて「高さ三m の内」から外れ、一人も相手にせず討ち取り0のまま陣が崩れた（殿の版は五戦とも合流の段の討ち取り0）。
  //   合流の段で谷の陣の兵が下にいる時は、歩ける傾き（高さが間の半分まで）なら相手にする（殿は味方が五人、陣の十五歩内に来てから）
  // 12/05 18:50 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1834・1837 殿 POSLOG_X 1秒：合流の段の310〜358秒、殿は陣の九〜十五歩を五十秒回り討ち取り0）：
  //   殿は「味方が五人、陣の十五歩内に来るまで」待ち、味方の手は「殿が陣の十一歩に来るまで」目を三歩に絞って待つ（F.lordAggro）ので、互いに待ち合っていた。
  //   味方の手が殿を待つ間（F.lordAggro）は、殿は味方を待たずに陣へ寄り、下の留守の兵も相手にする
  const R0 = F.rearCamp, rcOk = b.phase === 'relief' && R0 && R0.count > 0 && !R0.routed && (!b.G.lord || !!F.lordAggro || (() => { const rc = R0.center(); return b.army.units.filter((a) => a.alive && a.team === 0 && a !== u && !a.fleeing && Math.hypot(a.pos.x - rc.x, a.pos.z - rc.z) < 15).length >= 5; })());
  // 12/05 21:15 クラウド 鳶ヶ巣の一時間の持ち主（act bot 2109 足軽 POSLOG_X 354〜379秒）：合流の段で留守の兵が打ちかかり（campPush）陣ごと東の上の斜面 (-66,-64) へ上ると、
  //   本人より四m 上の兵は「高さ三m の内」から外れ、本人は十三歩まで寄っても一人も相手にせず、二十五秒で陣が崩れて合流の段の討ち取り0だった。
  //   打ちかかった留守の兵は、上にいても歩ける傾き（高さが間の半分まで）なら相手にする
  const reachY = (o) => { const dy = o.pos.y - u.pos.y; return Math.abs(dy) < 3 || (rcOk && o.group === R0 && (dy < 0 ? -dy < (b.G.lord ? 0.75 : 0.5) * Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) + (b.G.lord ? 2 : 0) : !!F.campPush && dy < 0.5 * Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z))); };   // 12/05 16:10 act bot 1600 殿：陣の六歩・三m 下から打ちかかる留守の兵を割合の床が外し、命120→88 の間一太刀も返さなかった（近い所は二m の余り）   // 12/05 06:55 act bot 0650：殿の待つ斜面は十歩で五m 下る（0.5 では一人も相手にしなかった）
  // 12/05 09:10 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0900 殿 POSLOG 1秒ごと 366〜382秒）：合流の段で、逃げ散る鳶ヶ巣山の守兵（隊の下知は逃げ・兵はまだ逃げの印なし）を
  //   十六歩の際で追ったり外したりして、曲輪の東の際 (-81,-42)〜(-83,-38) を十五秒行き来した（前の回 0854-3 は五十秒）。合流の段では逃げの下知の隊の兵を追わない
  // 12/23 22:40 UTC クラウド 鳶ヶ巣の持ち主（台帳 12/23 20:35 の行：act bot --mobile 2024 足軽が中山の辺り (-15,-33) で九百秒突き続け、命100 のまま「尾根の砦（4/5）」で任務失敗）：
  //   届く間合いで突き続けても八秒その相手の命が一つも減らない（柵・段差の向こう・討てない者）なら、その相手を二十五秒外して次の相手か次の印へ進む。
  //   外した相手は F.botIgnLog に残す（POSLOG_X で何だったかを取る）。?k1223ig=0 で前
  const IGN = !/[?&]k1223ig=0/.test(globalThis.location?.search || '') ? (F._botIgn || (F._botIgn = new Map())) : null;
  const e = b.army.nearestEnemy(u, 16, (o) => !(IGN && IGN.get(o) > b.t) && !o.fleeing && !(b.phase === 'relief' && o.group && o.group !== R0 && o.group.order === 'flee') && same(o) && reachY(o) && !b.army.wallBetween(u.pos, -1, o.pos) && !makuBetween(u.pos, o.pos) && !moatBetween(u.pos, o.pos) && !(lordHold && nearMouth(o.pos) && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) > 3)) || (tobiWaveMates(b) >= 2 ? tobiWaveFoe(b, 24) : tobiWaveFoe(b, 8));
  if (lordHold && !e && Math.hypot(u.pos.x - f.x, u.pos.z - f.zg) < 14) { goTo(p, inp, f.x, f.zg + 28, 2); return; }
  // 11/19 クラウド kaito2（act bot 0132 POSLOG 204〜227秒）：殿が中山の櫓の札の届く内 (-19,-39) にいるのに、十六歩内の武田の騎馬の後詰へ向き直って W を押し続け、
  //   二十五秒以上その場で止まって火をかけなかった（「印に着いて六秒何も起きない」「前へ進めない」★★）。札の届く内で刃の敵が五歩より遠ければ、先に火をかける（一歩半の長押し）
  { const it0 = b.nearestInteract(); if (it0 && it0.id.startsWith('burn') && !tobiBurnStuck(b) && (!e || Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > 5)) { inp.k.add('KeyE'); return; } }
  // 11/18 クラウド kaito2（18:32 act bot）：信長で出陣の組は鉄砲衆。鉄砲の組への「かかれ」は構え・放ての切り替えなので、敵を見るたびに二秒おきに押して構えと放てを行き来していた（号令の輪 11回）。鉄砲の組には押さない
  if (sq && !b.squadGroups.every((g) => g.kind === 'gun' && g.count > 0) && b.phase === 'assault' && e && sq.order !== 'attack') cmd('KeyC');
  if (sq && !e && (sq.order === 'attack' || sq.order === 'hold')) cmd('KeyZ');
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (IGN) {
      // 12/26 15:00 UTC クラウド 鳶ヶ巣の一時間の持ち主（台帳 07:35 の未：act bot 0725 足軽が鳶ヶ巣山の虎口の内 (-92,-33) で九百秒突き続け任務失敗・命100 のまま）：
      //   一つの「相手の覚え」だけだと、届く間合いに討てない相手が二人並び近い方が入れ替わるたびに覚えが消え、八秒に届かず外せなかった。
      //   相手ごとに覚えを持ち（F._botHitM）、入れ替わっても八秒の時計を続ける（?k1226ig=0 で前）
      const HM = K1226IG ? (F._botHitM || (F._botHitM = new Map())) : null;
      if (HM && HM.size > 24) HM.clear();
      const H = HM ? HM.get(e) : F._botHit;
      if (d > (p.mounted ? 3.9 : 3.2) || !H || H.o !== e || e.hp < H.hp - 0.5) { const h = { o: e, hp: e.hp, t: b.t }; if (HM) HM.set(e, h); else F._botHit = h; }
      else if (b.t - H.t > 8) {
        IGN.set(e, b.t + 25); F._botHit = null; if (HM) HM.delete(e);
        (F.botIgnLog || (F.botIgnLog = [])).push(Math.round(b.t) + ' ' + (e.name || e.type) + (e.isStruct ? 'S' : '') + '[' + (e.group?.name || '') + '] h' + Math.round(e.hp) + ' dy' + (e.pos.y - u.pos.y).toFixed(1) + ' @' + Math.round(e.pos.x) + ',' + Math.round(e.pos.z));
      }
    }
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > 12) crowdSteer(b, p, u);
    // 12/05 19:15 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1845 殿 POSLOG_X：合流の段で馬上の殿が陣の十一〜二十二歩を速さ四〜五で回り、留守の兵へ寄り切れなかった）：
    //   馬上で進む向きと敵の向きが六十度より離れている間は、手綱を緩めて（W を離して）馬を回してから寄る
    const sp = Math.hypot(u.vel?.x || 0, u.vel?.z || 0);
    const off = p.mounted && sp > 2.5 && d < 16 ? Math.abs(((Math.atan2(u.vel.x, u.vel.z) - p.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) : 0;
    // 12/05 20:55 クラウド 鳶ヶ巣の一時間の持ち主（act bot 2045 信長で出陣 POSLOG 55〜127秒）：馬上の殿が姥ヶ懐の木戸の東の外 (70,-24) で、
    //   破れた木戸の口に立つ守兵へ真っすぐ寄ろうとして木戸の脇の柵の端 (68.4,-25.3) に馬が当たり、七十秒速さ0のまま一太刀も届かなかった（★★2回）。
    //   届かない間合いのまま四秒〇・五歩も動けなければ、三秒だけ寄せ道（曲輪の外なら木戸の正面・中なら横）へ回ってから寄り直す
      // 12/19 23:58 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 2331 足軽 135〜1080秒★★17回・任務失敗、2350-4 足軽 201〜227秒）：落ちた姥ヶ懐の曲輪の内 (66,-39) から、
      //   曲輪の裏（北）の外 (68,-49) に立つ「備の兵」へ真っすぐ寄ろうとして北の小屋の角と裏の柵に当たり、横へ二歩半ずれては戻るを九百秒繰り返した（弓に削られ続けた）。
      //   曲輪の内にいて相手が同じ曲輪の外なら、寄らずに木戸から出る道（exitWp）を歩く（三歩内に来た相手とは斬り合う）（外からは柵越しの相手を選ばない）。?k1219ue=0 で前
    const hf = K1219UE && d > 3.2 ? F.forts.find((o) => inFort(u.pos, o, 0.4)) : null;
    if (hf && !inFort(e.pos, hf, 0.4)) { const w = exitWp(hf, u.pos); goTo(p, inp, w.x, w.z, 0.8); return; }
    const ES = F._botES || (F._botES = { x: u.pos.x, z: u.pos.z, t: b.t, until: -1, n: 0, s: null });
    if (Math.hypot(u.pos.x - ES.x, u.pos.z - ES.z) > 0.5 || d <= (p.mounted ? 3.9 : 3.2)) { ES.x = u.pos.x; ES.z = u.pos.z; ES.t = b.t; }
    if (ES.until > b.t && ES.s) { goTo(p, inp, ES.s.x, ES.s.z, 0.4); return; }
    if (b.t - ES.t > 4) {
      const k = ES.n++ % 2 ? 1 : -1, ex = e.pos.x - u.pos.x, ez = e.pos.z - u.pos.z;
      ES.s = f && !inFort(u.pos, f, 0.4) && edgeOf(f, u.pos.x, u.pos.z) < 8 ? entryWp(f, u.pos) : { x: u.pos.x - ez / d * 2.5 * k, z: u.pos.z + ex / d * 2.5 * k };
      ES.until = b.t + 3; ES.t = b.t; ES.x = u.pos.x; ES.z = u.pos.z;
      goTo(p, inp, ES.s.x, ES.s.z, 0.4);
      return;
    }
    if (d > 2.4 && off < 1.05) inp.k.add('KeyW');
    if (d < (p.mounted ? 3.9 : 3.2) && Math.random() < 0.5) inp.leftPressed = true;   // 12/05：馬上は〇・七歩長く届く
    inp.guardHold = (b.army.threats || []).length > 0 && Math.random() < 0.6;
    return;
  }
  // 落ちた砦の櫓が近ければ焼く
  const it = b.nearestInteract();
  if (it && it.id.startsWith('burn') && !tobiBurnStuck(b)) { inp.k.add('KeyE'); return; }
  const bi = F.forts.findIndex((q, k) => q.fallen && !q.burned && b.interacts.some((x) => x.id === 'burn' + k) && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < 45);
  let tgt = null;
  if (bi >= 0) { const q = F.forts[bi]; tgt = { f: q, x: q.yx, z: q.yz + 1.8 }; }
  else if (tobiWaveFoe(b, 70)) {
    // K1223WV：逆寄せの波が七十m 内なら、波の兵（味方と斬り合う者を先に）へ寄る（cf. tobiWaveFoe）
    //   一人で波へ入ると「囲まれた」と見て退き続けた（1050 の二本目：波を背に南西の隅 (-225,-225) まで退いた）ので、先に波と斬り合う味方の隊（tobiAllies）の列へ寄ってから波の兵へ
    const w = tobiWaveFoe(b, 70), A = (b._k780j.wave.tobiAllies || []).filter((q) => q.count > 0 && !q.routed).map((q) => [q, q.center()]).sort((x, y) => Math.hypot(x[1].x - u.pos.x, x[1].z - u.pos.z) - Math.hypot(y[1].x - u.pos.x, y[1].z - u.pos.z))[0];
    const ac = A && A[1], adist = ac ? Math.hypot(ac.x - u.pos.x, ac.z - u.pos.z) : 0;
    // 12/25 23:20 UTC クラウド 鳶ヶ巣の一時間の持ち主（台帳 20:55 の未★★：act bot 2028 足軽 287〜369秒、中山の東の塀の内 (-7,-37) から外の波と味方の列 (4,-35) へ真っすぐ向かい八十秒塀に当たった）：
    //   砦の内にいて寄せ先が同じ砦の外なら、先に木戸から出る（exitWp）。?k1225wx=0 で前
    if (K1225WX) { const hf = F.forts.find((o) => inFort(u.pos, o, 0.4)), dst = ac && adist > 7 && adist < 90 ? ac : w.pos; if (hf && !inFort(dst, hf, 0.4)) { const xw = exitWp(hf, u.pos); goTo(p, inp, xw.x, xw.z, 0.8); return; } }
    if (ac && adist > 7 && adist < 90) { goTo(p, inp, ac.x, ac.z, 3); crowdSteer(b, p, u); return; }
    goTo(p, inp, w.pos.x, w.pos.z, 2); crowdSteer(b, p, u); return;
  }
  else if (b.phase === 'relief' && F.garrison) {
    const T = F.forts[4];
    const c = F.garrison.center();
    // 砦の中なら搦手（北の口）から出る
    // 11/18 クラウド kaito2（16:3x POSLOG）：信実の陣幕（11×8・南だけ口）の中から搦手へ真っすぐ向かい、北の幕に当たって八十秒止まった（-95,-46）。
    //   幕の中なら南の口から出て、東の脇（櫓の脚の手前）を回り、小屋の北と柵の間を通って搦手へ
    const jx = T.x - 1, jz = T.z - 3, ux = u.pos.x - jx, uz = u.pos.z - jz;
    // 12/24 06:05 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 0545 信長で出陣 255秒★★「進めない」：合流の段で殿が鳶ヶ巣山の枡 (-94,-25) から
    //   打って出た城兵の中ほど (-68,-16)＝木戸より南へ向かうのに、枡の中は「蔀の脇から曲輪へ入り搦手（北）へ」の決まりで蔀と柵に当たって止まった）：
    //   城兵が木戸より南にいる間は、枡と曲輪の南の側（幕より南・幕の東の筋）からは表の木戸から出る（exitWp）。?k1224rs=0 で前
    if (K1224RS && c.z > T.zg + 2 && inFort(u.pos, T, -1) && (inCourt(u.pos, T) || uz > 4.6 || ux > 7.2)) tgt = exitWp(T, u.pos);
    else if (inFort(u.pos, T, -1) && !inCourt(u.pos, T) && Math.abs(ux) < 5.6 && Math.abs(uz) < 4.1) tgt = { x: jx, z: jz + 5.8 };
    else if (inFort(u.pos, T, -1) && !inCourt(u.pos, T) && Math.abs(ux) < 7.2 && uz > -4.8) tgt = ux < 0 && uz < 4.6 ? { x: u.pos.x, z: jz + 5.8 } : { x: jx + 8.4, z: u.pos.z };   // 西の脇なら、まず幕の南へ
    else if (inFort(u.pos, T, -1) && !inCourt(u.pos, T) && Math.abs(ux) < 10 && uz > -5.4) tgt = { x: jx + 8.4, z: jz - 6.8 };   // 着きの幅一歩で次へ移れるよう、行き先は決まりの線より一歩半先
    // 12/05 16:55 クラウド 鳶ヶ巣の一時間の持ち主（act bot 1645-2 信長で出陣 POSLOG_X 339〜408秒）：合流の段の頭に殿が曲輪の東の際 (-81,-39) から
    //   搦手の手前 (-91,-53) へ真っすぐ向かい、櫓の脚と筋交い（-88〜-85 × -46〜-43）の北東の角に当たって七十秒動けず、谷の陣に着いた時は留守の兵が残り四人だった。
    //   櫓より東にいれば、櫓と東の柵の間の筋（幅四歩）を北へ抜け、櫓の北東の外へ出てから搦手へ
    else if (inFort(u.pos, T, -1) && !inCourt(u.pos, T) && u.pos.x > T.x + 10.4 && u.pos.z > T.z - 6) tgt = u.pos.z > T.z - 2.2 ? { x: T.x + 13.1, z: T.z - 3.6 } : { x: T.x + 11.7, z: T.z - 7.4 };
    else if (inFort(u.pos, T, -1) && !inCourt(u.pos, T) && ux > 3 && u.pos.z > T.z - T.rz + 2.4) tgt = { x: jx + 6, z: T.z - T.rz + 0.9 };
    else if (inFort(u.pos, T, -1) && !inCourt(u.pos, T) && (Math.abs(u.pos.x - T.x) > 1.2 || u.pos.z > T.z - T.rz + 2)) tgt = { x: T.x, z: T.z - T.rz + 0.5 };
    else if (inCourt(u.pos, T)) tgt = { x: T.x + T.side * (T.g + 2.6), z: T.zw - 3 };
    // 12/05 06:50：殿の版は campPush の前から谷の陣を行き先にする（城兵の印へ真っすぐ下ると陣の脇を通って打たれ、退いて討ち取り0だった・act bot 0631）
    else if ((F.campPush || b.G.lord) && F.rearCamp && F.rearCamp.count > 0 && !F.rearCamp.routed) {
      const rc = F.rearCamp.center(); tgt = { x: rc.x, z: rc.z };
      // 11/19 クラウド kaito2（act bot 0312）：馬上の殿が味方より先に一人で谷の陣へ駆け込み、留守の兵十余に囲まれ 385秒で倒れた。殿は味方が五人、陣の十五歩内に来るまで十二歩手前で下知する
      if (b.G.lord && !F.lordAggro && b.army.units.filter((a) => a.alive && a.team === 0 && a !== u && !a.fleeing && Math.hypot(a.pos.x - rc.x, a.pos.z - rc.z) < 15).length < 5) {   // 12/05 18:50：味方の手が殿を待つ間は待たない（上の rcOk）
        const dx = u.pos.x - rc.x, dz = u.pos.z - rc.z, L = Math.hypot(dx, dz) || 1;
        if (L < 14) tgt = { x: rc.x + dx / L * 12, z: rc.z + dz / L * 12 };
      }
    }
    else tgt = { x: c.x, z: c.z };
    // 11/19 クラウド kaito2（act bot 0248 POSLOG 300〜378秒）：殿は虎口の外で下知していたので、合流の段に入ると虎口の外 (-95,-12) から谷の城兵へ真っすぐ向かい、
    //   木戸の前の柵に当たって八十秒動けなかった（合流の段の討ち取り0）。曲輪の外の表側にいて行き先が曲輪の向こうなら、木戸から枡を通って入る（中に入れば上の搦手への道）
    // 11/21 クラウド kaito2（act bot 0452 POSLOG 425〜524秒・足軽）：合流の段で本人が鳶ヶ巣山の表の木戸の前 (-93,-25) で、同じ木戸へ寄る鉄砲衆と槍組の塊（寄り三〜六人）に挟まれ九十秒動けなかった。
    //   木戸の六歩内に味方が六人以上いれば、曲輪の東の外（空堀の外の縁より先 T.x+rx+12）を回って北の谷へ下る（久間山との間の尾根の背は歩ける）
    const ex = T.x + T.rx + 12;
    if (!inFort(u.pos, T, -1) && !F.botAround && u.pos.z > T.zg - 1 && tgt.z < T.z &&
      b.army.units.filter((a) => a.alive && a.team === 0 && a !== u && Math.hypot(a.pos.x - T.x, a.pos.z - T.zg - 2) < 6).length >= 6) F.botAround = true;
    if (F.botAround && !inFort(u.pos, T, -1) && u.pos.z > T.z - T.rz - 4 && tgt.z < T.z) {
      if (u.pos.x < ex - 2) goTo(p, inp, ex, Math.max(u.pos.z, T.zg + 10), 1.5); else goTo(p, inp, ex, T.z - T.rz - 8, 1.5);
      return;
    }
    if (!inFort(u.pos, T, -1) && u.pos.z > T.zg - 1 && tgt.z < T.z) { const w = entryWp(T, u.pos, 0.4); goTo(p, inp, w.x, w.z, 0.4); return; }
    // 11/28 クラウド 鳶ヶ巣の一時間の持ち主（act bot 2039 足軽 POSLOG 398〜467秒）：合流の段で本人が鳶ヶ巣山の曲輪の中、陣幕の東の脇と俵の間 (-90,-38) で
    //   寄せ直す味方の槍組（寄り五〜十二人）に挟まれて七十秒動けず、合流が打ち切りで〔済〕にならなかった（六本中一本）。
    //   曲輪の中で六秒〇・五歩も動けなければ、二秒半だけ行き先の向きの横へ二歩（次は逆の横へ）寄ってから戻る
    const RS = F._botRS || (F._botRS = { x: u.pos.x, z: u.pos.z, t: b.t, until: -1, n: 0, s: null });
    if (Math.hypot(u.pos.x - RS.x, u.pos.z - RS.z) > 0.5) { RS.x = u.pos.x; RS.z = u.pos.z; RS.t = b.t; }
    if (RS.until > b.t && RS.s) { goTo(p, inp, RS.s.x, RS.s.z, 0.4); return; }
    if (inFort(u.pos, T, -1) && b.t - RS.t > 6) {
      const dx = tgt.x - u.pos.x, dz = tgt.z - u.pos.z, d = Math.hypot(dx, dz) || 1, k = RS.n++ % 2 ? 1 : -1;
      RS.s = { x: u.pos.x - dz / d * 2 * k - dx / d * 0.8, z: u.pos.z + dx / d * 2 * k - dz / d * 0.8 };
      RS.until = b.t + 2.5; RS.t = b.t; RS.x = u.pos.x; RS.z = u.pos.z;
      goTo(p, inp, RS.s.x, RS.s.z, 0.4);
      return;
    }
    goTo(p, inp, tgt.x, tgt.z, 1);
    if (!inFort(u.pos, T, -1)) crowdSteer(b, p, u);
    return;
  } else if (f && f.key === 'tobi' && F.hqOut && F.nobuzane && F.nobuzane.alive &&
    // 11/18 クラウド kaito2（19:49・20:07 act bot）：殿の bot が、槍組が中山・久間山から来る前に打って出た信実へ一人で向かい、曲輪の守兵十五人に囲まれて倒れた（2回／7）。
    //   殿は味方の槍組が六人曲輪に入るまで虎口の外で下知する（足軽は今のまま）
    (!b.G.lord && !tobiAshiCrowd(b, f) || inFort(u.pos, f, -1) || (K1212TP && F.tobiFleePath && !tobiLordCrowd(b, f)) || F.spears.reduce((a, g) => a + g.units.filter((s) => s.alive && inFort(s.pos, f)).length, 0) >= 6)) {   // 12/05 08:10：曲輪に入った殿は、中の槍組が減っても外へ戻らない
    // 11/18 クラウド kaito2（POSLOG）：信実が打って出ても、殿は七十歩の控え場・足軽は遠くで待ち、首は味方討ちになった。打って出たら信実へ向かう
    tgt = { f, x: F.nobuzane.pos.x, z: F.nobuzane.pos.z };
    // 12/05 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0540-2 POSLOG 302〜321秒・信長で出陣）：信実が陣幕（11×8・南だけ口）の北の裏 (-94,-48) にいる時、
    //   殿が幕の南の口の前 (-94,-38) から真っすぐ向かって幕に当たり、二十秒「前へ進めない」で止まった。曲輪の内で幕を挟むなら、東の脇を回って北へ
    if (inFort(u.pos, f, -1)) {
      const jx = f.x - 1, jz = f.z - 3, ux = u.pos.x - jx, uz = u.pos.z - jz;
      // 12/05 07:55（act bot 0734）：幕の東の壁の外の際 (ux 5.5〜6.2) が「南の口の前へ」に落ち、幕の東の壁へ歩いていた。東の壁より外なら北へ回る
      if (tgt.z < jz - 4 && uz > -4.6 && Math.abs(ux) < 8) tgt = ux >= 5.5 ? { f, x: jx + 6.8, z: jz - 6 } : uz < 4.4 ? { f, x: ux < -5.5 ? u.pos.x : jx, z: jz + 5.8 } : { f, x: jx + 6.8, z: u.pos.z };   // 幕の西の脇や内なら、まず南の口の前へ
    }
  } else if (f) {
    // 木戸が破れるまで、また鳶ヶ巣山では味方の槍組が取り付くまで、虎口の前で待つ
    const inside = F.spears.reduce((a, g) => a + g.units.filter((s) => s.alive && inFort(s.pos, f)).length, 0);
    F.botGateT = F.botGateT || {};
    if (!f.gate.alive && F.botGateT[F.fi] == null) F.botGateT[F.fi] = b.t;
    // 11/18 クラウド kaito2（POSLOG）：鳶ヶ巣山では味方の槍組が六人入らず、本人が虎口の外で七十秒待つ間に信実が味方に討たれた。木戸が破れて二十秒たてば入る
    // 11/19 クラウド kaito2（act bot 0047・POSLOG）：信長で出陣の殿が、槍組が六人入った途端に鳶ヶ巣山の曲輪の真ん中へ入り、守兵二十余に囲まれて 331秒で倒れた（hp120→20 を二十秒）。
    //   殿は鳶ヶ巣山では、曲輪の内に立つ守兵が十人を切るまで虎口の外で下知する
    const stand = f.key === 'tobi' && b.G.lord ? f.def.reduce((a, g) => a + g.units.filter((s) => s.alive && !s.fleeing && inFort(s.pos, f)).length, 0) : 0;
    const lordOut = b.G.lord && f.key === 'tobi';   // 12/05：殿が虎口の外で下知に留まるのは鳶ヶ巣山だけ（手前の四つの砦は足軽と同じく入る）
    // 12/05 08:10 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0803 信長で出陣 POSLOG 336〜386秒）：殿が鳶ヶ巣山の曲輪に入った後、中の槍組が六人を切ると
    //   「虎口の外で下知」へ戻り、曲輪の内 (-91,-44) から外の控えへ真っすぐ歩いて陣幕の南東の角に当たり五十秒止まった。一度入った殿は外へ戻らない
    const lordIn = lordOut && inFort(u.pos, f, -1);
    const lordGo = K1212TP && lordOut && F.tobiFleePath && !tobiLordCrowd(b, f);   // 12/23 12:50 K1223LN：守兵が十人以上立つ間は入らない   // 12/12 20:10：外の守りが崩れて逃げ出したら、殿も槍組を待たずに入る（信実の待ちの時計は本人が三十歩内の間だけ回る）
    // 12/19 23:46 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 2343-3 足軽 POSLOG 430〜456秒）：木戸が破れて二十秒の後、味方の槍組が曲輪に一人も入らないまま
    //   足軽の本人が一人で鳶ヶ巣山の虎口の内 (-92,-30) へ入り、守兵十三人と物見櫓の守りに囲まれて十秒で倒れた（hp100→0・寄り味方0）。
    //   足軽も、曲輪の内に立つ守兵が十人以上で中の槍組が三人を切る間は、木戸が破れて七十秒までは虎口の外六歩で待つ（?k1219tw2=0 で前）
    const ashiHold = K1219TW2 && f.key === 'tobi' && !b.G.lord && !inFort(u.pos, f, -1) && inside < 3 && F.botGateT[F.fi] != null && b.t - F.botGateT[F.fi] < (K1223TO ? 150 : 70)
      && f.def.reduce((a, g) => a + g.units.filter((s) => s.alive && !s.fleeing && inFort(s.pos, f)).length, 0) >= 10;
    const wait = f.gate.alive || ashiHold || (!lordGo && ((inside < 6 && !lordIn && (lordOut || b.t - F.botGateT[F.fi] < 20)) || (stand >= 10 && !lordIn)));   // 殿は今のまま（入ると倒れた）   // K358：味方の槍組が六人入るまで待つ（一人で入ると守兵十一人に囲まれて倒れた。長引けば砦は 140 秒で落ちる）   // K358：味方の槍組が六人入るまで待つ（12秒で一人で入り、守兵十一人に囲まれて倒れた）
    // 11/18 クラウド kaito2（POSLOG）：木戸が破れても七十歩の控え場で待つ間に砦が落ち、足軽の本人が一度も斬り合わなかった。足軽（殿でない時）は木戸が破れたら虎口の外六歩まで詰める（殿は今のまま：詰めると鳶ヶ巣山の口で倒れた）
    const near = !f.gate.alive && { x: f.x, z: f.zg + (lordOut ? 28 : 6) };   // 殿は虎口の外二十八歩（矢の届く際）まで寄って下知（七十歩の控え場では信実の首に間に合わなかった）
    tgt = !wait ? { f, x: f.x, z: f.z } : near || f.waitAt;
    // 11/29 02:10 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0152 足軽 298〜306秒）：信実を討った後、合流の段に入るまでの間、行き先の曲輪の真ん中 (-96,-40) が
    //   信実の陣幕（11×8・南だけ口）の内に落ち、陣幕の東の脇 (-90,-44) から幕の東の壁へ歩いて八秒止まった。鳶ヶ巣山では幕の南の口の前を行き先にし、脇にいればまず南へ回る
    if (!wait && f.key === 'tobi') {
      const jx = f.x - 1, jz = f.z - 3, ux = u.pos.x - jx, uz = u.pos.z - jz;
      tgt = Math.abs(ux) > 5.2 && Math.abs(ux) < 8 && uz > -4.6 && uz < 4.4 ? { f, x: u.pos.x, z: jz + 5.8 }
        : Math.abs(ux) < 5.6 && uz < -3.8 && uz > -9 ? { f, x: jx + 6.6, z: u.pos.z }   // 幕の北の裏なら、まず東の脇へ
        : { f, x: jx, z: jz + 5.8 };
    }
  }
  if (!tgt) return;
  // 別の砦の中にいれば、まず木戸から出る
  const here = F.forts.find((o) => inFort(u.pos, o) && o !== tgt.f);
  if (here) { const w = exitWp(here, u.pos); goTo(p, inp, w.x, w.z, 0.8); return; }
  // 砦の外から中へは、木戸を通り、枡で折れて入る
  const q = tgt.f;
  // 枡の折れ角は横の残りが 0.6 未満で次へ進む。手前 0.8 で止めると、同じ角を目指したまま動けなくなる。
  if (q && (!inFort(u.pos, q, 0.4) || inCourt(u.pos, q))) { const w = entryWp(q, u.pos); goTo(p, inp, w.x, w.z, 0.4); return; }
  // 12/26 21:05 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 2056 信長で出陣 111秒 ★★「前へ進めない」(63,-23)→行き先 (-13,5)＝中山の控え場）：
  //   落とした姥ヶ懐の木戸の前の土橋から、次の控え場へ斜めに真っすぐ向かい、土橋の脇の空堀に落ちて止まった。
  //   前の砦の土橋の上にいて、行き先との間に空堀があれば、先に土橋を真っすぐ下りて木戸の十歩下へ出る（?k1226mb=0 で前）
  if (K1226MB) {
    const o = F.forts.find((o) => o !== q && !inFort(u.pos, o) && u.pos.z > o.zg - 1 && Math.abs(u.pos.x - o.x) < o.g * 2.5 && edgeOf(o, u.pos.x, u.pos.z) < 9);
    if (o && moatBetween(u.pos, tgt)) { goTo(p, inp, o.x, o.zg + 10, 1.2); return; }
  }
  goTo(p, inp, tgt.x, tgt.z, 1.5);
};
const K1226MB = !/[?&]k1226mb=0(&|$)/.test(globalThis.location?.search || '');
// 12/05 07:55 クラウド 鳶ヶ巣の一時間の持ち主（act bot 0734 信長で出陣 POSLOG 313〜390秒）：殿が信実の陣幕の東の脇 (-91,-44) で八十秒「前へ進めない」で止まった。
//   陣幕は当たり（solidSeg）があるのに army.wallBetween の柵の表に入らないので、幕の北の裏の信実 (-100,-48) と「間に柵が無い」と見て、幕へ真っすぐ押し続けていた。
//   幕の壁（北・東・西と南の口の両脇）を跨ぐかを見る
const MAKU = (() => { const jx = FORTS[4].x - 1, jz = FORTS[4].z - 3, hw = 5.5, hd = 4, g = 2;
  return [[jx - hw, jz - hd, jx + hw, jz - hd], [jx + hw, jz - hd, jx + hw, jz + hd], [jx - hw, jz - hd, jx - hw, jz + hd], [jx - hw, jz + hd, jx - g, jz + hd], [jx + g, jz + hd, jx + hw, jz + hd]]; })();
function makuBetween(a, c) {
  const rX = c.x - a.x, rZ = c.z - a.z;
  for (const g of MAKU) {
    const sX = g[2] - g[0], sZ = g[3] - g[1], den = rX * sZ - rZ * sX;
    if (Math.abs(den) < 1e-9) continue;
    const qx = g[0] - a.x, qz = g[1] - a.z, hu = (qx * sZ - qz * sX) / den, hv = (qx * rZ - qz * rX) / den;
    if (hu >= 0 && hu <= 1 && hv >= 0 && hv <= 1) return true;
  }
  return false;
}
// 12/05 11:55 クラウド 鳶ヶ巣の一時間の持ち主（台帳 act bot 1114 ★★「前へ進めない」足軽 339秒 (-92,-24)→(-78,-24)）：鳶ヶ巣山の土橋の上から、
//   東の空堀の外の敵へ真っすぐ向かうと、土橋の脇の切岸（三・九m の落ち）と空堀の外の縁で塞がれ（army_move の slopeWay）、その場で止まった。
//   柵の表（wallBetween）は切岸と空堀を見ないので、間に土橋の外の切岸・空堀（曲輪の縁の外 〇・八〜八・五歩）があれば追わない
const MOAT_STEP = 1.5;
const inMoat = (f, x, z) => {
  const dE = edgeOf(f, x, z);
  if (dE <= 0.8 || dE >= 8.5) return false;
  const ang = Math.abs(Math.atan2(x - f.x, z - f.z));
  return !(ang < f.ga + 0.12 || ang > Math.PI - f.gb - 0.12);   // 土橋の上は外す
};
function moatBetween(a, c) {
  const L = Math.hypot(c.x - a.x, c.z - a.z), n = Math.ceil(L / MOAT_STEP);
  for (const f of FORTS) {
    if (Math.hypot(f.x - (a.x + c.x) / 2, f.z - (a.z + c.z) / 2) > f.r + 9 + L / 2) continue;
    if (inMoat(f, a.x, a.z)) continue;   // 本人がもう堀の中なら、その場の敵は相手にする
    for (let i = 1; i < n; i++) if (inMoat(f, a.x + ((c.x - a.x) * i) / n, a.z + ((c.z - a.z) * i) / n)) return true;
  }
  return false;
}
// 打って出た信実が十二歩内で、間に柵も陣幕も無いか
function tobiDuel(b) {
  const F = b.flags, N = F.nobuzane, u = b.player.u;
  return !!(F.hqOut && N && N.alive && Math.abs(N.pos.y - u.pos.y) < 3 && Math.hypot(N.pos.x - u.pos.x, N.pos.z - u.pos.z) < 12 && !b.army.wallBetween(u.pos, -1, N.pos) && !makuBetween(u.pos, N.pos));
}
// 信実と打ち合う間は、深手（三割五分未満）まで退かない（囲みを嫌って退くと、首が味方討ちになる＝playbot.js survive の botDuel）
// 11/21 クラウド kaito2（act bot 0452 POSLOG・信長で出陣）：殿が谷の陣の留守の兵の三歩内まで来ても、囲みを嫌う共通の退き（dp避）に頭を取られ、命116/120 のまま一太刀も振らずに陣が崩れた。
//   殿の版の合流の段で、味方が八人以上谷の陣の十五歩内で打ち合う間は、命の六割までは退かずに留守の兵と打ち合う（その先は共通の退き）
const lordCampFight = (b) => {
  const F = b.flags, u = b.player.u, R = F.rearCamp;
  if (!b.G.lord || b.phase !== 'relief' || !R || !R.count || R.routed || u.hp < u.maxHp * 0.6) return false;
  const rc = R.center();
  if (Math.hypot(u.pos.x - rc.x, u.pos.z - rc.z) > 22) return false;   // 12/05 06:55 act bot 0650：陣の二十歩の斜面で避け（庇）に頭を取られ、下りずに陣が崩れた
  let n = 0;
  for (const a of b.army.units) if (a.alive && a.team === 0 && a !== u && !a.fleeing && Math.hypot(a.pos.x - rc.x, a.pos.z - rc.z) < 15 && ++n >= 8) return true;
  return false;
};
// 12/23 10:50 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 1037 足軽 POSLOG_X 3秒：逆寄せの三波 25人ずつの間、本人の討ち取りは 1・0・0）：
//   波は本人の八〜三十五m に来て味方の三つの隊と斬り合っていた（波の兵の的の十五〜二十四人が味方）のに、本人は①合流の段の印（谷の陣の侍大将）へ歩き、
//   ②波の兵が坂の三〜十m 下にいると「高さ三m の内」から外れて相手に選ばず、③近づくと五歩内の四人に「囲まれた」と見て共通の退き（dp避・庇）で離れ続け、息も0 になった。
//   逆寄せの波が生きている間は、①波が七十m 内なら波の兵（味方と斬り合う者を先に）へ寄り、②二十四歩内の波の兵は歩ける傾き（高さが間の半分まで）なら相手にし、
//   ③味方が二人以上八歩内で一緒に打ち合う間は命の五割五分まで退かない。?k1223wv=0 で前
const K1223WV = !(typeof location !== 'undefined' && /[?&]k1223wv=0\b/.test(location.search));
// 12/23 11:15 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 1056 足軽 264秒・1056-2 足軽 465秒・1052 足軽 457秒＝四本に三本、assault で倒れた：
//   受けた傷の百三十余がみな「鳶ヶ巣山の守兵」。木戸が破れて七十秒の待ちが切れた後や、信実が打って出た途端に、味方の槍組が三人も入らない曲輪へ一人で入り
//   陣幕の北の裏 (-92,-47) で囲まれた）→ 足軽も、曲輪の内に立つ守兵が十人以上で中の槍組が三人を切る間は、信実が打って出ても外から追って入らず、
//   木戸が破れて百五十秒までは虎口の外で待つ（?k1223to=0 で前）
const K1223TO = !(typeof location !== 'undefined' && /[?&]k1223to=0\b/.test(location.search));
function tobiAshiCrowd(b, f) {
  if (!K1223TO || b.G.lord || f.key !== 'tobi') return false;
  const F = b.flags;
  if (F.botGateT?.[F.fi] != null && b.t - F.botGateT[F.fi] > 150) return false;
  const inside = F.spears.reduce((a, g) => a + g.units.filter((s) => s.alive && inFort(s.pos, f)).length, 0);
  return inside < 3 && f.def.reduce((a, g) => a + g.units.filter((s) => s.alive && !s.fleeing && inFort(s.pos, f)).length, 0) >= 10;
}
// 12/23 12:50 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 1236-2 殿 299秒 任務失敗：受けた傷 侍76・武将71＝打って出た信実（命345）と曲輪の守兵十五人に
//   虎口の前 (-95,-24) で囲まれて倒れた。1244-2 POSLOG 245〜267秒 も同じ形で hp120→14）。根＝外の守りの逃げ（tobiFleePath）が立つと、殿は
//   曲輪の内に守兵が十五人立ったままでも信実へ一人で向かっていた（K1212TP）。殿も、曲輪の内に立つ守兵が十人以上で中の槍組が六人を切る間は
//   逃げの旗だけで信実を追わず、虎口の外二十八歩で下知する（?k1223ln=0 で前）
const K1223LN = !(typeof location !== 'undefined' && /[?&]k1223ln=0\b/.test(location.search));
const K1223LC = !(typeof location !== 'undefined' && /[?&]k1223lc=0\b/.test(location.search));   // 12/23：殿が下知で待つ間も信実の時計を回す
function tobiLordCrowd(b, f) {
  if (!K1223LN || !b.G.lord || f.key !== 'tobi') return false;
  const F = b.flags;
  const inside = F.spears.reduce((a, g) => a + g.units.filter((s) => s.alive && inFort(s.pos, f)).length, 0);
  return inside < 6 && f.def.reduce((a, g) => a + g.units.filter((s) => s.alive && !s.fleeing && inFort(s.pos, f)).length, 0) >= 10;
}
// 12/25 07:50 UTC クラウド 鳶ヶ巣の持ち主（act bot --mobile 0727 POSLOG_X：波の侍大将が本人の二〜二十五m に来ても、bot は近い足軽を先に選び、
//   任務「〜の侍大将を討て」の的を一度も討たなかった）：bot の頭だけ、波の侍大将は十m 近い者と同じに見て先に選ぶ（戦の作りは同じ・?k1225lb=0 で前）
const K1225WX = !(typeof location !== 'undefined' && /[?&]k1225wx=0\b/.test(location.search));   // 12/25：逆寄せの波へ寄る時、砦の内なら先に木戸から出る
const K1225LB = !(typeof location !== 'undefined' && /[?&]k1225lb=0\b/.test(location.search));
function tobiWaveFoe(b, R) {
  if (!K1223WV || b.phase !== 'relief') return null;
  const W = b._k780j?.wave, g = W?.g, u = b.player.u;
  if (!g || g.routed || !(g.count > 0) || g._k780q) return null;
  let best = null, bs = Infinity;
  for (const o of g.units) {
    if (!o.alive || o.fleeing || o.surrender || o.noTarget) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (d > R || Math.abs(o.pos.y - u.pos.y) > Math.max(3, 0.5 * d) || b.army.wallBetween(u.pos, -1, o.pos) || makuBetween(u.pos, o.pos)) continue;
    const t = o.atk?.target || o.target, s = d - (t && t.team === u.team && t !== u ? 6 : 0) - (K1225LB && o === W.lead ? 10 : 0);
    if (s < bs) { bs = s; best = o; }
  }
  return best;
}
function tobiWaveMates(b) {
  const u = b.player.u; let n = 0;
  for (const a of b.army.units) if (a.alive && a.team === u.team && a !== u && !a.fleeing && !a.isStruct && Math.abs(a.pos.y - u.pos.y) < 3 && Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z) < 8 && ++n >= 3) break;
  return n;
}
const tobiWaveFight = (b) => b.player.u.hp >= b.player.u.maxHp * 0.55 && !!tobiWaveFoe(b, 6) && tobiWaveMates(b) >= 2;
tobinosu.botDuel = (b) => tobiDuel(b) || lordCampFight(b) || tobiWaveFight(b);
// 信実と打ち合う間は、射手を避ける横歩き（cover）にも頭を取られない（14:41 殿の bot が信実の二歩前で避けるばかりで一度も突かなかった）
let tobiLive = null;
Object.defineProperty(tobinosu, 'botDefendsFort', { get() {
  const b = tobiLive;
  // 殿の版は def の写し（getter ごと写す copyDef）で遊ぶ事があるので、同じ戦の頭かで見る
  if (!(b && b.def && b.def.botBrain === tobinosu.botBrain && !b.over && b.player?.u?.alive)) return false;
  const u = b.player.u, F = b.flags;
  if (tobiDuel(b) && u.hp > u.maxHp * 0.3) return true;
  // 11/18 クラウド kaito2（15:32 act bot）：殿の bot が打って出た信実へ向かう途中、鳶ヶ巣山の曲輪で守兵に囲まれ、退くばかりで一度も突かずに倒れた（突き0・足軽の突き137）。
  //   信実が打って出た後、鳶ヶ巣山の中では命の半分までは退かず、目の前の守兵と打ち合う（その先は共通の退き）
  // 11/28 クラウド 鳶ヶ巣の持ち主：合流の段（砦が落ちた後）は守る砦が無いので外す（殿が曲輪の中 -99,-40 で七十五秒止まり合流が打ち切り）
  return !!(F.hqOut && F.forts && b.phase !== 'relief' && inFort(u.pos, F.forts[4], -2) && u.hp > u.maxHp * 0.5);
} });
// 11/18 クラウド kaito2（POSLOG 2133・2156）：信長で出陣の bot が姥ヶ懐の櫓の下 (64,-31) で火の札が出て釦も見えているのに、四十秒「長押し」が一度も始まらなかった。
//   戦の頭は E を押すが、後から避けの足（cover）が E を消して横へ歩かせていた。近くに刃の敵がいない時、火の札の届く内では避けを休む（櫓の射手は落ちた砦では退いている）
// 12/05 17:50 クラウド 鳶ヶ巣の一時間の持ち主（台帳 1114 の★★①：信長で出陣 82秒、落とした姥ヶ懐の曲輪の内 (63,-34) で櫓の火の札の届く内に E を押したまま
//   火がかからず、木戸の印へ出られなかった。当たりは無い）：同じ櫓の札の内に長押しの長さ＋六秒いても焼けなければ、その櫓は十五秒あきらめて次の行き先へ歩く
function tobiBurnStuck(b) {
  const F = b.flags, it = b.nearestInteract();
  if (!it || !it.id.startsWith('burn')) { F._bsId = null; return false; }
  if (F._bsSkipT > b.t && F._bsSkipId === it.id) return true;
  if (F._bsId !== it.id || b.army.nearestEnemy(b.player.u, 6, (o) => !o.fleeing && !o.isStruct)) { F._bsId = it.id; F._bsT = b.t; }   // 刃の敵が六歩内にいる間は数えない
  if (b.t - F._bsT > (it.hold || 2) + 6) { F._bsSkipId = it.id; F._bsSkipT = b.t + 15; F._bsId = null; return true; }
  return false;
}
const tobiBurning = (b) => { const it = b.nearestInteract(); return !!it && it.id.startsWith('burn') && !b.army.nearestEnemy(b.player.u, 6, (o) => !o.fleeing && !o.isStruct && Math.abs(o.pos.y - b.player.u.pos.y) < 3); };
tobinosu.botNoCover = (b) => (tobiDuel(b) || tobiBurning(b) || lordCampFight(b)) && b.player.u.hp > b.player.u.maxHp * 0.4;
// 11/19 クラウド kaito2（act bot 0056・0103 POSLOG）：殿の版で君ヶ伏床の櫓の札の届く内 (30,-32) に四十五秒立っても火がかからなかった。
//   味方の将の危うさ（「この人を守れ」の十二秒）や退きの案内の間は火の長押しの札が隠れる共通の決まりのため。落ちた砦の櫓は、刃の敵が六歩内におらず囲まれていなければ焼ける
tobinosu.fireWorkAllowed = (b, it) => it.id.startsWith('burn') && b.player.u.alive && !b.player.u.mobbed && b.player.u.hp >= b.player.u.maxHp * 0.3 &&
  !b.army.nearestEnemy(b.player.u, 6, (o) => !o.fleeing && !o.isStruct && Math.abs(o.pos.y - b.player.u.pos.y) < 3);
tobinosu.fireRescueAllowed = (b, it) => tobinosu.fireWorkAllowed(b, it);
// 11/19 クラウド kaito2（act bot 0234 POSLOG 半秒刻み 213〜233秒）：殿が中山の櫓の札の届く内 (-16,-37・4.6/4.8) に二十秒立ち、作業札は出ているのに長押しが一度も始まらず、櫓は味方が焼いた。
//   戦の頭は E を押していたが、後から act の癖（十歩内で本人を狙う敵へ向き直り E を離す・playbot.js 1716行）が消していた。癖の後で効く舵で、刃の敵が五歩内にいない間は火の長押しを続ける
tobinosu.botSteer = (b, inp) => {
  const u = b.player.u, F = b.flags;
  if (!u.alive || F.dpOn || F.botRest || tobiDuel(b) || u.hp < u.maxHp * 0.3) return;
  const it = b.nearestInteract();
  if (!it || !it.id.startsWith('burn') || tobiBurnStuck(b)) return;
  if (b.army.nearestEnemy(u, 5, (o) => !o.fleeing && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 3)) return;
  for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD']) inp.k.delete(k);
  inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = false;
  inp.k.add('KeyE');
};
// 11/19 クラウド kaito2（act bot 0452〜0456・信長で出陣）：命が満ち（120/120）血も止まっているのに、手足の浅い傷（woundSlow・armWound）だけで
//   退きの案内（retreatGuide・retreat-priority）が百七十秒から終わりまで出続け、「こっちへにげる」の矢印と退き場が櫓・虎口の案内を押しのけた。
//   止血の後の手足の傷だけでは退かせない（出血・命三割の深手は今のまま）。有岡・比叡山・稲葉山・伊賀と同じ決まり
tobinosu.retreatForLimbWounds = false;
// 12/12 16:40 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 1618 足軽：全戦共通の逆寄せ（k780_jikan）の二波 25人ずつが本人一人へ寄せ、
//   味方の討ち取り0のまま本人が (-23,-33) で五方から囲まれて倒れた（493秒・受けた傷の134が「取って返す新手」）。新手は本人の辺りへ寄せるのに、
//   近くの酒井の手・槍組は持ち場（hold）のまま動かなかった）→ 波が本人の六十m 内に来たら、本人から八十m 内の味方の隊（筋書きで立たせる組・本人の組・
//   名のある将の旗本は除く）を近い順に三つまで、波へ打ちかからせる（大軍対大軍で受ける・本人一人に背負わせない）。?tobiwave=old で前
const K1224WF = !(typeof location !== 'undefined' && /[?&]k1224wf=0/.test(location.search));
const K1224WH = !(typeof location !== 'undefined' && /[?&]k1224wh=0/.test(location.search));
const TOBI_WAVE_OLD = typeof location !== 'undefined' && /[?&]tobiwave=old/.test(location.search);
// 12/24 10:50 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 1039 足軽 討10・POSLOG_X で波の人数と本人からの距離）：逆寄せの波は出た所の辺りの
//   味方の隊に吸われ（一波目が本人の百m 先のまま 25→9・打ちかかる味方はまだ選ばれず／二波目は本人から離れ百六十m へ）、本人へ届かなかった。
//   波は本人へ寄せる（共通の k780_jikan の def.k780FocusMe・天王寺砦と同じ口）。?k1224fm=0 で前
const K1224FM = !(typeof location !== 'undefined' && /[?&]k1224fm=0/.test(location.search));
tobinosu.k780FocusMe = () => K1224FM;
// 12/24 12:10 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 描かず 1152 足軽 818秒 討12★「14分で12人」：逆寄せ三波目は本人の七十四〜九十八m で
//   味方に 25→6 まで削られ本人の討0＝共通の出所（spawn_sight.js k830WaveSpot）は見えない所を先に取るだけで、出た所の辺りの味方の厚さを見ないので
//   波が味方の列の中を抜けて本人へ寄せていた）：鳶ヶ巣は波の出所を、本人の四十五〜七十m の見えない・歩ける所のうち、本人までの筋の辺り二十二m 内の
//   味方の兵が一番少ない所に選ぶ（数・強さ・本人へ寄せるのは同じ）。選べない時は前の共通の出所。?k1224wp=0 で前
const K1224WP = !(typeof location !== 'undefined' && /[?&]k1224wp=0/.test(location.search));
if (K1224WP) {
  tobinosu.k780PlacePop = true;
  tobinosu.k780WavePlace = (rt, P) => {
    const W = rt.world, lim = Math.min(rt.def?.moveLim || 176, (W?.half || 1e9) - 4) - 6, tm = rt.player.u.team;
    const al = [];
    for (const u of rt.army.units) if (u.alive && !u.gone && u.team === tm && !u.isPlayer && !u.fleeing && Math.abs(u.pos.x - P.x) < 95 && Math.abs(u.pos.z - P.z) < 95) al.push(u.pos);
    let best = null, bs = 1e9;
    for (const k of [70, 58, 45]) for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, q = { x: P.x + Math.cos(a) * k, z: P.z + Math.sin(a) * k };
      if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || W?.walkable?.(q.x, q.z) === false) continue;
      let ok = true;
      for (let j = 1; j < 12 && ok; j++) if (W?.walkable?.(q.x + (P.x - q.x) * j / 12, q.z + (P.z - q.z) * j / 12) === false) ok = false;
      if (!ok) continue;
      try { if (rt.army?.wallBetween?.(q, -1, P)) continue; } catch (e) { continue; }
      if (rt.camera && seenSpot(rt, q.x, q.z)) continue;
      let sc = 0;
      for (const f of [1, 0.75, 0.5]) { const x = P.x + (q.x - P.x) * f, z = P.z + (q.z - P.z) * f; for (const p of al) if ((p.x - x) ** 2 + (p.z - z) ** 2 < 484) sc++; }
      sc += (70 - k) * 0.2;   // 同じ薄さなら遠い所（歩いて寄せる間を見せる）
      if (sc < bs) { bs = sc; best = q; }
    }
    if (best) { const F = rt.flags, L = F.wpLog || (F.wpLog = []); if (L.length < 8) L.push(`${rt.t | 0}:(${Math.round(best.x)},${Math.round(best.z)}):味${bs | 0}`); }
    return best;
  };
}
tobinosu.k780WaveTick = (rt, wave, dt) => {
  if (TOBI_WAVE_OLD) return;
  wave.tobiT = (wave.tobiT || 0) - dt;
  if (wave.tobiT > 0) return;
  wave.tobiT = 3;
  const P = rt.player.u, g = wave.g;
  if (!P.alive || !g || !(g.count > 0) || g.routed) return;
  const wc = g.center();
  if (Math.hypot(wc.x - P.pos.x, wc.z - P.pos.z) > 60) return;
  const sq = rt.squadGroups || [], picked = wave.tobiAllies || (wave.tobiAllies = []);
  for (let i = picked.length - 1; i >= 0; i--) { const q = picked[i]; if (!(q.count > 0) || q.routed) picked.splice(i, 1); }
  if (picked.length < 3) {
    const cand = [];
    for (const q of rt.army.groups) {
      if (q.team !== P.team || !(q.count >= 3) || q.routed || q.fixed || q.scriptWatch || q.stay || q.keep || sq.includes(q) || picked.includes(q) || q === rt.flags.hq) continue;
      if (q.units.some((u) => u.alive && (u.name || u.type === 'busho'))) continue;
      const c = q.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
      if (d < 80) cand.push([d, q]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    for (const [, q] of cand.slice(0, 3 - picked.length)) picked.push(q);
  }
  // 12/24 09:00 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 0842 足軽 828秒 討10★「斬り合う相手が少なくて退屈」：逆寄せの三波で本人の討 1・0・…）：
  //   打ちかかる味方の持ち場を波と本人の真ん中に置いていたので、味方が波の前へ出て先に削り（味方の討ち取り155）、波は本人に届く前に減った。
  //   持ち場を本人の左右の脇（波の側へ二歩・横へ七歩）に移し、本人と並んで波を受ける（囲まれは防ぎ・斬り合いは本人にも回る）。?k1224wf=0 で前
  const wdx = wc.x - P.pos.x, wdz = wc.z - P.pos.z, wl = Math.hypot(wdx, wdz) || 1, nx = wdx / wl, nz = wdz / wl;
  // 12/24 10:05 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot 0910 足軽 討13★「退屈」の残り：一波目は本人の百十m 先で味方に 25→4 まで削られた）：
  //   波が本人の二十四m 内に来るまでは、味方の隊は本人の脇の持ち場で槍を構えて待たせ（noEngage・寄せる幅四m）、来てから一緒に打ちかかる。?k1224wh=0 で前
  wave.tobiFarT = wl > 24 ? (wave.tobiFarT || 0) + 3 : 0;
  const wfar = K1224WH && wl > 24 && wave.tobiFarT <= 36;   // 波が寄らずに三十六秒たったら待たせない（立ち尽くし防ぎ）
  picked.forEach((q, i) => {
    if (q._wfSeek === undefined) q._wfSeek = q.seekRange || 0;
    q.order = 'attack'; q.noEngage = wfar; q.assault = null; q.dest = null; q.onArrive = null;
    const sd = i % 2 ? -1 : 1, off = 7 + Math.floor(i / 2) * 5;
    q.anchor = K1224WF ? { x: P.pos.x + nx * 2 - nz * sd * off, z: P.pos.z + nz * 2 + nx * sd * off } : { x: (wc.x + P.pos.x) / 2, z: (wc.z + P.pos.z) / 2 };
    q.seekRange = wfar ? 4 : Math.max(q._wfSeek, K1224WF ? 14 : 40); q.aggro = Math.max(q.aggro || 0, 30); q.speed = Math.max(q.speed || 0, 3.6);
  });
  if (picked.length) wave.tobiN = Math.max(wave.tobiN || 0, picked.length);
};

// 12/23 13:50 UTC クラウド 鳶ヶ巣の一時間の持ち主（台帳 12521 の未「兵が戦場の外に出た」1042回・act bot --mobile 0511 足軽 relief：味方の侍 (-124,-228)・
//   敵の足軽 (-67,-227)／0542-2 殿 使番の騎馬 (-55,-277)）：共通の動き（army_move）は歩み・押しの一歩を端（moveLim 226）の内に収めるが、
//   筋書き・使い回し・遠い兵の進めで端の外に直に置かれた兵は、そのまま外に立ち続けた（九本に一本・出所は POSLOG で取り切れず）。
//   毎コマ、端の外の兵を端の内へ戻し（見えない所の一度の置き直し＝warpedOnce）、組の行き先・持ち場も端の三歩内へ収める。
//   出た兵の組の名と位置は F.edgeLog に最初の六つだけ残す（次の持ち主が出所を見る）。?k1223eg=0 で前
const K1223EG = !(typeof location !== 'undefined' && /[?&]k1223eg=0/.test(location.search));
// 12/25 00:05 UTC クラウド 鳶ヶ巣の一時間の持ち主（描かずの probe・殿の版 42秒：本人が馬で中山へ駆けると、旗本の鉄砲五十人の真ん中が三十四m 後ろ・十m 内に0人＝
//   写真 t40 で殿がただ一騎で尾根を行き、大将の周りに兵の塊が見えなかった）：攻めと合流の段に、本人の組（follow）の兵で本人から十四m より遠い者は駆けて追い付く
//   （二十八m より遠ければ 6.8・十四m より遠ければ 6.0。稲葉山の _catchRun と同じ口・数・強さ・行き先は同じ）。?k1225sc=0 で前
const K1225SC = !(typeof location !== 'undefined' && /[?&]k1225sc=0(&|$)/.test(location.search));
const K1225RN = !(typeof location !== 'undefined' && /[?&]k1225rn=0/.test(location.search));   // 12/25：本人の組の追う駆けで u.run も上げる
function tobiSquadCatch(rt) {
  const P = rt.player?.u; if (!P?.alive) return;
  for (const g of rt.squadGroups || []) {
    if (!g || g.routed || !g.units) continue;
    const on = g.order === 'follow';
    for (const u of g.units) {
      if (!u.alive || u.isPlayer) continue;
      const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z), r = on && !u.mounted ? (d > 28 ? 6.8 : d > 14 ? 6.0 : 0) : 0;
      if ((u._catchRun || 0) !== r) u._catchRun = r;
      // K1225RN（12/25 02:55 クラウド 鳶ヶ巣の持ち主・probe 殿 423秒＝follow でも組の真ん中が四十七m 後ろ・三十m 内0人）：歩きの上限は
      //   min(max(5.2, _catchRun), u.run×1.05)（army_move.js）なので u.run（4.5 前後）に縛られ駆けが 4.7 止まりだった。追う間だけ u.run も上げる（小谷と同じ口・?k1225rn=0 で前）
      if (K1225RN) { if (r) { if (u._run0 == null) u._run0 = u.run; u.run = Math.max(u._run0 || 0, r); } else if (u._run0 != null) { u.run = u._run0; u._run0 = null; } }
    }
  }
}
// 12/25 04:35 UTC クラウド 鳶ヶ巣の一時間の持ち主（⑥ 写真 _tobi_look.mjs 殿 120・260秒：砦の櫓の脇へ寄ると、カメラが櫓の脚と筋交いの内に入り、
//   太い材が画面を斜めに何本も横切って本人と柵の中が見えなかった。共通のカメラには物の陰を抜く仕組みが無い）：本人が櫓の九m 内にいて、
//   カメラが櫓の脚の内（二・四m）にあるか、カメラと本人の間の線が櫓の真ん中の一・六m 内を通る時だけ、その櫓を描かない（形・数・火は同じ。
//   新しい材質を作らないので、影の型の組み直しの引っかかりも無い）。?k1225yc=0 で前
const K1225YC = !(typeof location !== 'undefined' && /[?&]k1225yc=0/.test(location.search));
function tobiYaguraCam(rt) {
  const P = rt.player?.u?.pos, C = rt.camera?.position, forts = rt.flags.forts;
  if (!P || !C || !forts) return;
  for (const f of forts) {
    const Y = f.yagura; if (!Y || f.yx == null) continue;
    let hide = false;
    const dpx = P.x - f.yx, dpz = P.z - f.yz;
    if (dpx * dpx + dpz * dpz < 81 && C.y < Y.position.y + (Y.userData.H || 7) + 1.5) {
      const cx = C.x - f.yx, cz = C.z - f.yz;
      if (cx * cx + cz * cz < 5.76) hide = true;
      else {
        const sx = P.x - C.x, sz = P.z - C.z, L2 = sx * sx + sz * sz || 1;
        const t = Math.max(0, Math.min(1, ((f.yx - C.x) * sx + (f.yz - C.z) * sz) / L2));
        const qx = C.x + sx * t - f.yx, qz = C.z + sz * t - f.yz;
        if (t > 0 && t < 1 && qx * qx + qz * qz < 2.56) hide = true;
      }
    }
    if (hide === !!f._ycHid) continue;
    f._ycHid = hide; Y.visible = !hide;
  }
}
function tobiEdge(rt) {
  const A = rt.army, lim = (rt.world?.def?.moveLim || 176) - 0.5, gl = lim - 2.5;
  if (!A) return;
  for (const u of A.units) {
    if (!u.alive || u.gone) continue;
    const x = u.pos.x, z = u.pos.z;
    if (x <= lim && x >= -lim && z <= lim && z >= -lim) continue;
    const L = rt.flags.edgeLog || (rt.flags.edgeLog = []);
    if (L.length < 6) L.push(`${rt.t | 0}:${rt.phase}:${u.group?.name || '?'}:${u.team}:${u.type}:(${Math.round(x)},${Math.round(z)})${u.fleeing ? ':逃' : ''}`);
    u.pos.x = Math.max(-lim, Math.min(lim, x)); u.pos.z = Math.max(-lim, Math.min(lim, z));
    u.warpedOnce = true;
    if (u.moveTo) u.moveTo = { x: Math.max(-gl, Math.min(gl, u.moveTo.x)), z: Math.max(-gl, Math.min(gl, u.moveTo.z)) };
    const g = u.group;
    if (g) for (const k of ['dest', 'anchor']) { const p = g[k]; if (p && (Math.abs(p.x) > gl || Math.abs(p.z) > gl)) g[k] = { x: Math.max(-gl, Math.min(gl, p.x)), z: Math.max(-gl, Math.min(gl, p.z)) }; }
  }
}
const K1226EX = !(typeof location !== 'undefined' && /[?&]k1226ex=0(&|$)/.test(location.search));
const K1228KD = !(typeof location !== 'undefined' && /[?&]k1228kd=0(&|$)/.test(location.search));   // 12/28：落ちた砦の木戸の印の呼びを十m 内から
// 12/24 21:00 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 描かず 2048 足軽 764秒 達成・★★「隊が一点に重なって動かない」743秒 relief：
//   『取って返す新手』五人が (4,-42) で重なり六組・qualityAbstract4＝前の波の残り（次の波が出た後も退かずに遠くで間引かれた組）が一点に詰んで立っていた）：
//   逆寄せの間、今の波でない新手の組で本人から六十m より遠い物は崩れて退く（二秒おき・今の波・数・強さは同じ・天王寺砦の K1224OW と同じ形・?k1224ow=0 で前）
const K1224WS_OFF = typeof location !== 'undefined' && /[?&]k1224ws=0(&|$)/.test(location.search);
const K1226TW_OFF = typeof location !== 'undefined' && /[?&]k1226tw=0(&|$)/.test(location.search);
const K1226TW2_OFF = typeof location !== 'undefined' && /[?&]k1226tw2=0(&|$)/.test(location.search);
const K1226RT = !(typeof location !== 'undefined' && /[?&]k1226rt=0(&|$)/.test(location.search));
const K1224OW_OFF = typeof location !== 'undefined' && /[?&]k1224ow=0(&|$)/.test(location.search);
const K1226BS_OFF = typeof location !== 'undefined' && /[?&]k1226bs=0(&|$)/.test(location.search);
// 12/25 02:00 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 描かず 0151 足軽 656秒 達成＝十二分を割った：逆寄せ 510〜655秒、波が本人へ寄る（K1224FM・WP）ので
//   三波目の途中で本人の命が二割二分を切り、組頭の「退」で締まって逆寄せの討2）：足軽の版では、今の波の刃が本人に当たる時だけ六割にする
//   （殿の版の守兵・留守の兵と同じ口 dmgMultPlayer・刃だけ。波の数・強さ・味方への刃は同じ）。?k1225wd=0 で前
const K1225WD_OFF = typeof location !== 'undefined' && /[?&]k1225wd=0(&|$)/.test(location.search);
// 12/27 06:50 UTC クラウド 鳶ヶ巣の一時間の持ち主（K1497 一言「簡単すぎる」・docs/specs/tobinosu_wd_1227.md）：六割は命の下限（k780Stay）と K1227FB の前の手当て。
//   今は床と退きがあるので、足軽の版の波の刃も本人へ十割に戻す（?k1227wd=0 で前の六割）
const K1227WD = !(typeof location !== 'undefined' && /[?&]k1227wd=0(&|$)/.test(location.search));
const K1227WF = !(typeof location !== 'undefined' && /[?&]k1227wf=0(&|$)/.test(location.search));
const K1228LO = !(typeof location !== 'undefined' && /[?&]k1228lo=0(&|$)/.test(location.search));
const K1228WA = !(typeof location !== 'undefined' && /[?&]k1228wa=0(&|$)/.test(location.search));
const K1227FB = !(typeof location !== 'undefined' && /[?&]k1227fb=0(&|$)/.test(location.search));
const K1228FS = !(typeof location !== 'undefined' && /[?&]k1228fs=0(&|$)/.test(location.search));
const K1228ST = !(typeof location !== 'undefined' && /[?&]k1228st=0(&|$)/.test(location.search));
// 12/28 15:00 UTC クラウド 鳶ヶ巣の一時間の持ち主（K1497・K1228EF の行の④・act bot 1244 足軽 POSLOG_X：『酒井の供回り』十二人は寄せの段（332秒）で
//   討たれ尽くし、合流の段・逆寄せの間は本人の十m 内の味方が0〜2人＝波二十五人を一人で受けて命の床に貼り付いた。付き従いの口は毎コマ回っていたが、付き従う兵が居なかった）：
//   合流の段に入るか逆寄せが始まった時、供回りの生き残りが六人より少なければ一度だけ、酒井の手から足りない分（十二人まで）を新しい組で送る。
//   新しい組は全戦共通の口（spawn_hide.js）で陣・端の群れから歩いて来る（目の前に湧かない）。着いた後は同じ付き従い（二秒ごとに本人の横）。
//   足軽の版だけ・一戦に一度・数は十二人まで・波の数と強さは同じ・?k1228er=0 で前・docs/specs/tobinosu_er_1228.md
const K0102NL = !(typeof location !== 'undefined' && /[?&]k0102nl=0(&|$)/.test(location.search));
const K1228EC = !(typeof location !== 'undefined' && /[?&]k1228ec=0(&|$)/.test(location.search));
const K1228ER = !(typeof location !== 'undefined' && /[?&]k1228er=0(&|$)/.test(location.search));
function tobiEscortRefill(rt, p) {
  const F = rt.flags;
  if (rt.G.lord || F.escortRefilled || !F.escortG || !(rt.phase === 'relief' || F.ending) || !rt.player.u.alive) return;
  const left = F.escortG.routed ? 0 : (F.escortG.count || 0);
  if (left >= 6) return;
  F.escortRefilled = true;
  const n = 12 - left;
  const G = allyGroup(rt, { faction: 'tokugawa', name: '酒井の供回り', anchor: { x: p.x, z: p.z - 1 }, facing: Math.PI, width: 10, aggro: 6, seekRange: 10, noRout: true, order: 'hold', formation: 'line', morale: 100, dmgMult: 0.6, fleeDir: { x: 0, z: 1 }, ...(K1228EC ? { capKeep: n } : {}) },
    [{ type: 'ashigaru', n, o: { flag: 'katabami', keep: true } }]);
  G.defMult = 2;
  if (left > 0) F.escortOld = F.escortG;   // 残りの者も新しい組と同じく付き従う
  F.escortG = G; F.escortT = 0;
  rt.say('酒井忠次', '供回りを足せ！　あの者を一人にするな！', 3);
}
const K1228F10 = !(typeof location !== 'undefined' && /[?&]k1228f10=0(&|$)/.test(location.search));
function tobiFloorBack(rt, W, dt) {
  const pu = rt.player.u, g = W.g, F = rt.flags;
  if (W._fbT > 0) {
    W._fbT -= dt; if (W.arr != null) W.arr += dt; W.t0 += dt;
    if (W._fbT <= 0) { for (const q of W._fbGs || [g]) if (q.count > 0 && !q.routed) { q.order = 'attack'; q.noEngage = false; q.dest = null; } W._fbGs = null; W._fbStuck = 0; }
    return;
  }
  const floor = pu.hpFloor > 0 ? pu.maxHp * pu.hpFloor : 0;
  // 12/28 00:10 UTC クラウド 鳶ヶ巣の一時間の持ち主（台帳 12/27 23:15 の未★K1497・act bot --mobile 0003 足軽 POSLOG_X：626〜716秒、本人は命 18〜28（床 20）・息 1〜10 で
  //   百秒立ち（止13→24）、波の十七人が本人を的にしても bot は突けず、波は『了着』で流れた。命が床と床の一割四分の間を行き来するので、五分の内でしか数えない
  //   貼り付きの秒が毎度0に戻り、退き（K1227FB）は七百十六秒に一度だけだった）：床の一倍半（三割）までを貼り付きとして数え、上に出ても0に戻さず二倍の速さで減らす
  //   （退く秒・回数・波の数と強さは同じ・?k1228fs=0 で前・docs/specs/tobinosu_fs_1228.md）
  W._fbStuck = K1228FS ? (floor && pu.alive && pu.hp <= floor * 1.5 ? (W._fbStuck || 0) + dt : Math.max(0, (W._fbStuck || 0) - dt * 2))
    : floor && pu.alive && pu.hp <= floor * 1.05 ? (W._fbStuck || 0) + dt : 0;
  // 12/28 09:05 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile --speed=4 描かず 0849・0854 足軽 POSLOG_X 0.7秒刻み：波が本人に着くと命100→20 を十秒で削られ、
  //   床（二割）のまま囲まれて突けず〔当たりの数 H12 のまま 608〜630秒・H47 のまま 691〜709秒〕止（idleIn）が 14〜19 まで伸び、一波の四割が床で立つだけ＝
  //   倒れない上に何も出来ない間が長い）：貼り付きの秒を二十→十に縮める（退く秒・十五m・一波三度・命四割・波の数と強さは同じ・?k1228f10=0 で前・docs/specs/tobinosu_f10_1228.md）
  if (W._fbStuck < (K1228F10 ? 10 : 20) || (W._fbN || 0) >= 3 || !(g.count > 0) || !g.center) return;
  // 12/27 02:30：act bot 0209 で退いたのは今の波の二十五人だけで、前の波の残りの新手（三十六人）が本人の二十五m 内に残り、床から出られなかった＝
  //   本人の三十m 内の退いていない『取って返す新手』の組も同じく退かせる
  const P = pu.pos, lim = (rt.world?.def?.moveLim || 176) - 3, gs = [];
  for (const q of rt.army?.groups || []) {
    if (!q || q.routed || !(q.count > 0) || !q.center || q.team === pu.team) continue;
    if (q !== g && (q.name !== '取って返す新手' || Math.hypot(q.center().x - P.x, q.center().z - P.z) > 30)) continue;
    const c = q.center(); let dx = c.x - P.x, dz = c.z - P.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    q.order = 'move'; q.noEngage = true; q.focus = null; q.assault = null; q.onArrive = null;
    q.dest = { x: Math.max(-lim, Math.min(lim, P.x + dx * 15)), z: Math.max(-lim, Math.min(lim, P.z + dz * 15)) };
    gs.push(q);
  }
  // 12/27 02:40：act bot 0213 で退かせても本人は命の床（二割）のまま避け続け（bot も人も二割では打って出ない）三波 討0＝退く間に命を四割まで戻す（傷の手当て・床の上だけ）
  if (pu.hp < pu.maxHp * 0.4) pu.hp = pu.maxHp * 0.4;
  // 12/28 11:15 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile --speed=4 描かず 1105 足軽 POSLOG_X 0.7秒刻み：二波目 617〜700秒、退きが 622・640・658 の三度
  //   効いて命は四割に戻ったが、息（sta）は 1〜8 のまま〔守りの間の戻りは一秒に五×傷×恐れ＝二ほど・八秒で十六〕、速0.0 で一太刀も出せず討9 のまま八十秒）：
  //   『息を整えよ』の通り、退く時に息も六割まで戻す（命四割・八秒・十五m・一波三度・波の数と強さは同じ・?k1228st=0 で前・docs/specs/tobinosu_st_1228.md）
  if (K1228ST && rt.player.maxSta > 0 && rt.player.sta < rt.player.maxSta * 0.6) rt.player.sta = rt.player.maxSta * 0.6;
  W._fbGs = gs; W._fbT = 8; W._fbN = (W._fbN || 0) + 1;
  const L = F.fbLog || (F.fbLog = []); if (L.length < 12) L.push(`${rt.t | 0}:退${W._fbN}/${gs.length}組${gs.reduce((a, q) => a + q.count, 0)}`);
  rt.say?.('組頭', '敵が引いたぞ。今のうちに息を整えよ', 4);
}
{ const wt0 = tobinosu.k780WaveTick;
  tobinosu.k780WaveTick = function (rt, W, dt) {
    const r = wt0.call(this, rt, W, dt);
    // 12/27 11:15 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile --speed=4 描かず THREE_LOCAL 足軽 1051・1056-2：逆寄せの一波が本人の五十五〜七十m に
    //   留まり〔1051 一波目 433〜538秒 59〜67m・討0〜2／1056-2 二波目 658〜718秒 56〜70m・討3〜4〕、本人は敵0 のまま七十五〜百三十五秒待った。三本のうち二本）：
    //   出て二十秒より後に、大将とまだ斬り結んでいない波の真ん中が本人の五十m より遠いまま二十五秒たったら、その波を退かせ（兵は逃げるだけ・消さない）、
    //   次の波を本人の近くの映らない所から送る（数・強さ・寄せ方は同じ・?k1227wf=0 で前・docs/specs/tobinosu_wf_1227.md）
    if (K1227WF && W.g && !W.g.routed && W.g.order !== 'flee' && rt.t - (W.t0 || 0) > 20 && !(W.lead?._k780D?.t0 != null) && W.g.center && W.g.count > 0 && rt.player?.u) {
      const c = W.g.center(), P = rt.player.u.pos;
      // 12/28 10:40 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile --speed=4 描かず 1022 足軽 POSLOG_X：三波目 593秒 125m→608 99m→623 79m→638 54m、
      //   四波目 651秒 125m→681 94m→701 47m と本人へ歩み寄っている最中に、出て四十五秒で五十m を割らないだけで『遠』で崩され〔646・704〕、
      //   本人は六十秒ずつ二度 討0 のまま待ち、足軽の版は討8 で終わった）：五十m より遠くても、波がこれまでで一番近くまで寄って来ている間は数えない
      //   （留まった波〔今までの一番近い所より三m 内で止まる〕だけ数える・退かせ方・数・強さは同じ・?k1228wa=0 で前・docs/specs/tobinosu_wa_1228.md）
      const dWf = Math.hypot(c.x - P.x, c.z - P.z), cl = K1228WA && dWf < (W._wfMin ?? 1e9) - 3;
      if (cl || W._wfMin == null) W._wfMin = dWf;
      W._wf = dWf > 50 && !cl ? (W._wf || 0) + dt : 0;
      if (W._wf > 25) { W.g.order = 'flee'; const L = rt._k780j?.log; if (L) L.push(`${rt.t | 0}:遠`); }
    }
    if (!K1225WD_OFF && !K1227WD && W.g && !rt.G?.lord && !W.g._wd25) { W.g._wd25 = true; W.g.dmgMultPlayer = (W.g.dmgMult ?? 1) * 0.6; W.g.dmgMultPlayerMelee = true; }
    // 12/24 22:35 UTC クラウド 鳶ヶ巣の持ち主（act bot --mobile 2224 足軽 865秒 relief ★★：今の波『取って返す新手』13人が本人の四十六m 先 (15,-34) で
    //   考えの間引き〔qualityAbstract〕のまま一点に重なり七十八組＝OW は今の波を外すので残った）：今の波の軽い兵も共通の重なり解き（army_move.js farSeparate・0.7秒に一度 0.25m）を通す。
    //   数・行き先・強さは同じ。?k1224ws=0 で前
    // 12/26 07:00 UTC クラウド 鳶ヶ巣の一時間の持ち主（信長で出陣 act bot 0532 733秒 (16,-31) 5人・0550 602秒 (-75,-81) 14人 ★★：今の波でない残りの『取って返す新手』の組
    //   〔六十m 内なので OW で退かず・行き先無・号令 attack・qualityAbstract〕が一点に重なって止まった）：今の波だけでなく、退いていない『取って返す新手』の組の全部を
    //   同じ共通の重なり解きに通す（止まっている兵だけ・0.7秒に一度 0.25m・数・行き先・強さは同じ・?k1226tw=0 で今の波だけ）
    if (!K1224WS_OFF && rt.army?.farSeparate) {
      //   12/26 07:25：足軽の版 act bot 0707 607秒 relief『取って返す新手』14人が (-36,-25) の持ち場で重なり15組・考えの省きは六人だけ＝残りの八人（画面の外で押し合いを通らない兵）も
      //   止まっていれば同じ重なり解きに通す（?k1226tw2=0 で考えの省きの兵だけ）
      //   12/26 19:55 UTC クラウド 鳶ヶ巣の一時間の持ち主（台帳 17:15 の未・act bot --mobile --q=mode=lord 1703 577秒★★『取って返す新手』6人 侍1弓5 (9,-32)・号令 attack・行き先23m）：
      //   弓は立ち止まって射る間ずっと構え（v.atk・bow）を持つので、上の重なり解きから外れていた。射る構えの弓も止まっていれば通す（刃の構えは前のとおり外す・
      //   数・行き先・強さ・射る刻は同じ・?k1226bs=0 で前・docs/specs/tobinosu_bs_1226.md）
      const sepG = (g) => { for (const v of g.units) if (v && v.alive && (v.qualityAbstract || !K1226TW2_OFF && v.offscreen) && !v.mounted && !v.downed && !v.climb && !v.perch && !v.fleeing && (!v.atk || !K1226BS_OFF && (v.atk.bow || v.atk.ranged))) rt.army.farSeparate(v, false); };
      if (W.g?.units) sepG(W.g);
      //   12/26 19:25 UTC クラウド 鳶ヶ巣の一時間の持ち主（台帳 17:15 の未★★・act bot --mobile --q=mode=lord 1912-2 592秒 (46,-71)『取って返す新手』9人 重なり5組・号令 attack・行き先無：
      //   POSLOG_X で崩れていない新手の組の全部を三秒刻みに見たが、その場に組は無かった＝崩れ（routed）の印が付いたまま兵が逃げ止んで立った組で、上の重なり解きも OW の退きも見ていなかった）：
      //   崩れの印の付いた『取って返す新手』の組も、止まって逃げていない兵だけ同じ重なり解きに通す（数・行き先・強さは同じ・?k1226rt=0 で前）
      if (!K1226TW_OFF && rt.army.groups) for (const g of rt.army.groups) if (g && g !== W.g && (!g.routed || K1226RT) && g.units && g.name === '取って返す新手' && g.count > 0) sepG(g);
    }
    // 12/27 02:05 UTC クラウド 鳶ヶ巣の一時間の持ち主（台帳 12/27 00:25 の未・K1227FB・docs/specs/tobinosu_fb_1227.md）：本人が命の床（hpFloor）に二十秒貼り付いたら、
    //   今の波を本人から十五m 先へ八秒退かせて息を戻させ（波の時切れ W.arr・W.t0 もその分延ばし流さない）、八秒たったらもう一度寄せる（一波三度まで・数・強さは同じ・?k1227fb=0 で前）
    if (K1227FB && W.g && !W.g.routed && rt.player?.u) tobiFloorBack(rt, W, dt);
    // 12/28 10:50 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile --speed=4 描かず 1034 足軽 POSLOG_X：555〜652秒、本人の二十五m 内に『取って返す新手』七十三〜七十八人
    //   〔今の波二十五人＋前の波二つ・三つの残り四十八人〕。命は床（二割）・息 1〜17・止 26→70 秒で、倒れないのに何も出来ず波は『了着』で流れた）：
    //   新しい波を送る度に残りの組へ一つ齢を足し、二つ前より古い波の残り（六十m 内でも）は退かせる（兵は背を見せて逃げるだけ・消さない・
    //   今の波と一つ前の波の残りは同じ・数・強さ・刃は同じ・?k1228lo=0 で前・docs/specs/tobinosu_lo_1228.md）
    if (K1228LO && W.g && rt._tobiLoW !== W && rt.army?.groups && rt.player?.u) {
      rt._tobiLoW = W; let n = 0;
      for (const g of rt.army.groups) {
        if (!g || g === W.g || g.routed || g.name !== '取って返す新手' || g.team === rt.player.u.team || !(g.count > 0)) continue;
        g._tobiAge = (g._tobiAge || 0) + 1;
        if (g._tobiAge >= 2) { g.order = 'flee'; g.routed = true; g.focus = null; g.noRout = false; rt.army.routStep?.(g, 0); n += g.count; }
      }
      if (n) { const L = rt._k780j?.log; if (L) L.push(`${rt.t | 0}:古${n}`); }
    }
    if (K1224OW_OFF || (rt.t || 0) < (W._ow24 || 0)) return r;
    W._ow24 = (rt.t || 0) + 2;
    const P = rt.player?.u?.pos; if (!P || !rt.army?.groups) return r;
    for (const g of rt.army.groups) {
      if (!g || g === W.g || g.routed || g.name !== '取って返す新手' || g.team === rt.player.u.team || !(g.count > 0) || !g.center) continue;
      const c = g.center(); if (Math.hypot(c.x - P.x, c.z - P.z) <= 60) continue;
      g.order = 'flee'; g.routed = true; g.focus = null; g.noRout = false; rt.army.routStep?.(g, 0);
    }
    return r;
  };
}
// 12/25 16:55 UTC クラウド 鳶ヶ巣の一時間の持ち主（台帳 12/25 12:40 の未「逆寄せの波が本人の七〜二十五m に着いても斬り合わず減らない」・12:45 の切り分け）：
//   波は十六m 内で本当に斬り合うが、bot は波の前の避け（孤立・囲み）を駆け足で続けて息が 6〜31 まで落ち、着いた波と一太刀も合わせず退いていた（bot の頭の側）。
//   伏見・関ヶ原⑩・川田と同じ共通の口で、逆寄せの波の間（合流の段・波あり）は命六割より上なら避けを歩きにして息を残し、息三割より上なら囲まれていても目の前の一人を突く（bot の手だけ・?k1225wb=0 で前）
const K1225WB = !(typeof location !== 'undefined' && /[?&]k1225wb=0\b/.test(location.search));
const tobiWaveOn = (b) => K1225WB && b.phase === 'relief' && !!b._k780j?.wave && !b._k780j.done;
tobinosu.botWalkRetreat = (b) => tobiWaveOn(b) && b.player.u.hp > b.player.u.maxHp * 0.6;
tobinosu.botMobStrike = (b) => tobiWaveOn(b) && b.player.sta >= b.player.maxSta * 0.3;
// 12/25 19:00 UTC クラウド 鳶ヶ巣の一時間の持ち主（act bot --mobile 1643 足軽 688秒・1844 足軽 672秒＝逆寄せの波の中で命が二割を切り『退』で締め、
//   戦が十二分（K658・K804 の十二〜十八分）に届かなかった）：賤ヶ岳・道明寺・根来・稲生と同じ共通の口 k780Stay＝十二分までは『退』で締めない
//   （逆寄せの間は命の下限二割で倒れない・波の数と強さは同じ・?k1225tbst=0 で前）
if (!/[?&]k1225tbst=0\b/.test(globalThis.location?.search || '')) tobinosu.k780Stay = true;
// 12/27 05:55 UTC クラウド 鳶ヶ巣の一時間の持ち主（K1497・act bot --mobile 0541 二本 両方 720秒 達成・一言「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」：
//   信長で出陣の逆寄せ七波のうち六波・足軽の版の六波のうち五波が『了将』＝波の侍大将が本人の討0〜2 のうちに十〜三十五秒で倒れ、波ごと崩れていた）：
//   有岡・諏訪原・雑賀・今福・須々木・越前と同じ共通の口（k780_jikan.js の def.k780LeadSec）で、本人が当てるまでは味方の刃で大将の命が六割より下がらず、
//   本人が斬り結んでから二十五秒より早く倒れない。人数・寄せ方・刃・描く物・兵の出し入れは同じ。?k1227tls=0 で前（docs/specs/tobinosu_ls_1227.md）
if (!/[?&]k1227tls=0(&|$)/.test(globalThis.location?.search || '')) tobinosu.k780LeadSec = 25;
