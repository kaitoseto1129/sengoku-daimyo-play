import { k2Can, k2Plant } from './k2_ki.js';   // 01/01 T5 共通の木
// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { maeKatta } from './cleared.js';
import { UX } from './unit_x.js';
import { K1848 } from './ninmu10.js';
const F41SPLIT = typeof location !== 'undefined' && /[?&]f41split=1(&|$)/.test(location.search);   // 12/25 F41：78 秒の赤備えの弓衆を列へ
import { useTerrain } from './asset_manifest.js';
import { guardTick, sideGuard } from './guard_refill.js';   // 11/20 夜 K468：単騎の武将を本陣へ帰し・後詰を足す
import { pressWords, pressedNow } from './speech_clean.js';
import { fujinForce } from './fujin_read.js';
import { cpCue } from './checkpoint_chain.js';   // P4（K410）着いたピンの「済」の印と音
const MIKATA_N = fujinForce('mikatagahara') || { a: 11000, b: 27000 };   // 両軍の総勢は布陣の表から（K292）
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HISTORICAL_GENERALS } from './b_historical_generals.js';
import { loneGeneralTick } from './lone_general.js';
const K466ALLY = !(typeof location !== 'undefined' && /[?&]k466ally=0\b/.test(location.search));   // 12/06 K466：?k466ally=0 で前
import { lostCauseNote } from './battle_lost_cause.js';
import { retreatThroughGap, retreatRunFromBlade, retreatLeavesBlades } from './bot_retreat.js';
import { contactLitter } from './army_ground.js';
import { encircleWarn } from './encircle_signal.js';   // P3 包囲の合図（K406）
// ======================================================================
// 織田家編　三方ヶ原の戦い（元亀三年十二月二十二日）
// 西へ攻め上る武田信玄の三万が、遠江の三方ヶ原を通り過ぎようとした。徳川家康は浜松城から打って出て、
// 信長が送った援軍（佐久間信盛・平手汎秀・水野信元。兵数には諸説）とともに挑んだが、夕刻の会戦で大敗した。
// 織田の援軍の平手汎秀は討ち死にし、家康は浜松城へ逃げ帰った。
// 足軽は平手汎秀の手（織田の援軍）。①夕暮れの台地で武田の先手を受け止める ②赤備えの騎馬に崩される
// ③平手の討ち死に。浜松城へ退く（追ってくる武田勢を振り切る）
// 向き：北（-z）から武田勢が来る。南（+z）の台地の下に浜松城
// ======================================================================
import { nobori, hut, dou, tawara, campfire, solidSeg, palisade, kabukimon, tobira,
  castleBoardFence, dorui, yagura, sakamogi, takataba, hiraTateGeo, castleMat, tateNarabi } from './props.js';
import { S as SETTINGS, MEM_TIGHT } from './settings.js';
import { plumeTuftGeo, plumeTuftMat } from './world_grass.js';
import { goten } from './castle_parts.js';
import { enemyJin } from './enemy_jin.js';
import { timeslipField } from './timeslip_field.js';
import { sightPoint } from './battle_sight.js';
import { leafTex } from './nature.js';
import { rockShape, rockTuftShape } from './rock_shape.js';
import { flagTexture, drawMon, sharedFlagResources } from './textures.js';
import { RANKS, canRide } from './state.js';
import { sfx, enemyRush } from './audio.js';
import { jinchiTick } from "./yasen_jinchi.js";
import { gauss, enemyGroup, allyGroup, nm, centerOf } from './bhelp.js';
import { dress, gone, more, applyLook, NIGHT } from './b_inabayama.js';
import { KIT } from './b_nagashinojo.js';
// 新しい波を出す時だけ数える。武将と供の余地を残し、遠景は本物へ替えない。
function depthLook(rt, list, style) {
  let room = 235;
  for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct) room--;
  // 12/15 クラウドか：名のある将（o.name）は混んで空きが 0 でも一人は立てる（混んだ時に山県昌景が出なかった・?apx k1215name=0 で前）
  const keepName = globalThis.__apx?.k1215name !== 0;
  return dress(list.map((q) => {
    const n = keepName && q.o?.name ? Math.min(q.n, Math.max(1, room)) : Math.min(q.n, Math.max(0, room)); room -= n;
    return { ...q, n };
  }).filter((q) => q.n > 0), style);
}

import { clash } from './b_sekigahara.js';
import { depthStart, depthTick, depthBot, rest, hold, move } from './b_depth.js';
import { camp } from './b_mid.js';
import { demSample } from './dem.js';
import { butaiTick } from './butai.js';
import { fieldButai, fieldTick } from './b_yasen.js';
import { jinkeiBuild } from './jinkei.js';
import { eraKacchu } from './kacchu_era.js';
import { KACCHU } from './kacchu_data.js';
// K294『信長の合戦図鑑』三方ヶ原：家康は白い陣羽織に金の葵。具足は元亀の頃の姿（kacchu_era の水牛の脇立・仏胴）のまま、羽織だけ白地に金の葵三つ葉へ。
//   伝来の陣羽織の現物ではなく図鑑の絵に合わせた復元案（docs/books/nobunaga_zukan_1114.md）
const MIKATA_KACCHU = { '徳川家康': { ...(eraKacchu('徳川家康', 1572) || KACCHU['徳川家康']), haori: 0xe4ddcb, preserveHaori: true, haoriMon: 'tokugawa', haoriMonCol: 0xc99a34 } };
import { realFromLight } from './depth_reserve.js';
import { noFakeOn } from './world_army_scene.js';
import { isTouch } from './touch.js';
import { jinkeiDistantLayout } from './b_jinkei_layout.js';
// 15分の構成（kaito 11/8 夜・docs/oda15_plan_1108.md 13）：段の中身は mikatagahara/ に一段一ファイル
import { install as shutsujin } from './mikatagahara/shutsujin.js';   // 0〜3分：出陣と根洗の松の物見
import { steps as zeneiSteps } from './mikatagahara/zenei.js';       // 3〜6分：鶴翼の端の崩れと二の列
import { steps as hirateSteps, HIRA_LAST, fallNotice } from './mikatagahara/hirate.js';   // 7〜10分：平手汎秀の最期
import { steps as gakeSteps } from './mikatagahara/gake_michi.js';   // 12〜14分：崖の東の道の足止め
import { install as hamamatsuEnd } from './mikatagahara/hamamatsu.js';
import { steps as honjinSteps, SECOND_LINE, HONJIN } from './mikatagahara/honjin.js';   // 8〜12分：第一線崩壊・本陣の危機
import { STAGES } from './stages.js';   // 終幕：浜松城の門の余韻
import { cavalryVanguard, cavalryVanguardTick, chargeWithRoom } from './mass_charge.js';   // K467 の騎馬：塊の騎馬武者だけを先に駆け込ませる
// 足軽大将より上の身分で出た時は、一手を預かる
const AR = KIT.ARMOR;
const K1211_435 = typeof location === 'undefined' || !/[?&]k1211_435=0(&|$)/.test(location.search);
const K1211_7 = typeof location === 'undefined' || !/[?&]k1211_7=0(&|$)/.test(location.search);
const HI = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;
// 11/15 クラウドし（K340・関所5「組頭以上の戦では乗れる馬がある」）：本人の馬（def.playerHorse）。
//   槍列の段は下りて、馬は持ち場の五歩後ろ（南・浜松の側）に待たせる。崩れと退きの段で呼び寄せ、寄れば乗れる。
function mikataHorseWait(rt) {
  const P = rt.player;
  if (!P.mounted || !P.horse) return;
  // 11/20 K462：組頭以上（rank 2〜）は馬に乗ったまま平手の列を支える（降りるのは足軽大将未満が槍列に入る時だけ）。
  //   11/20 K471：身分の段（手柄の位）で騎乗が許された者（足軽大将〜）も、位が足軽のままでも降ろさない。
  if ((rt.G.rank || 0) >= 2 || canRide(rt.G)) return;
  rt.army.setMounted(P.u, false); P.mounted = false; P.hspd = 0;
  const x = HIRATE_POST.x, z = HIRATE_POST.z + 5;
  P.loose = { x, z, heading: Math.PI, spd: 0, mode: 'wait' };
  P.horse.position.set(x, rt.world.heightAt(x, z), z); P.horse.rotation.set(0, Math.PI, 0);
  rt.scene.add(P.horse);
  P.autoMountAt = Infinity;   // 槍列の後ろへ下がった時に勝手に乗らない
}
function mikataHorseCall(rt) {
  const P = rt.player, L = P.loose;
  if (!P.canRide || P.mounted || !L || !P.horse || P.horse.userData.horse?.dead || L.mode === 'fled') return;
  const u = P.u, d = Math.hypot(L.x - u.pos.x, L.z - u.pos.z);
  if (d > 14) {   // 遠くに置いた馬は、口取りが本人の八歩後ろ（南）まで引いて来る
    L.x = u.pos.x; L.z = u.pos.z + 8;
    P.horse.position.set(L.x, rt.world.heightAt(L.x, L.z), L.z);
  }
  L.mode = 'come';
  P.autoMountAt = 0;   // 寄れば乗る（R・「乗る」の丸でも）
}


// 布陣資料の本陣を原点にする。既存の縮尺と浜松までの距離を保つ。
const LINE_Z = -260 / 16;                        // 織田の援軍の陣
const HIRATE_POST = { x: 260 / 16 + 3, z: LINE_Z + 4 }; // 槍列の後ろの持ち場。騎馬の大将へ重ねない。
// 11/20 K458（kaito「1800人いるのに一分歩けば敵の本陣に着く」）：武田の魚鱗だけ縮尺を 1/16→1/6.4（2.5倍）に広げる。
//   本陣までの間と、各備の前・右の比（布陣図 docs/fujin/mikatagahara.md）はそのまま。徳川の鶴翼・浜松までの道は今の縮尺のまま。
const TK_W = 2.5;
const TAKEDA_HQ_Z = -1700 / 16 * TK_W;           // 信玄は魚鱗の最奥、中央
const OYAMADA_FRONT = (1700 - 1085) / 16 * TK_W;
const TAKEDA_SECOND = (1700 - 1300) / 16 * TK_W;
const TAKEDA_THIRD = (1700 - 1500) / 16 * TK_W;
const TAKIGAWA_X = 380 / 16;
const HAMA = { x: 0, z: 2800 / 16 };            // 浜松城の方（退く先）
// 11/15 iMac四十二（K125「本陣が近すぎ」「家康が勝手に浜松城へ歩いて帰る」）：家康の本陣ははじめから鶴翼の後ろの本陣の段の場所（HONJIN）に据える。
//   前は鶴翼の槍列の十二m 後ろ（z=0）に座り、鶴翼が崩れると自分で南の本陣へ歩き、手傷で馬を返して下がっていた。
const IE_HQ_Z = HONJIN.z;
// 退く道で旗本が数人ずつ残って追手を受ける所（家康の z。escortTick）
const IE_STONES = [70, 104, 140];
const SOUTH_SLOPE = { x: 14, z: 56 };
const REARGUARD_POST = { x: 14, z: 62 };
const ODA = { flag: 'oda' };
const TAKEDA = { flag: 'takeda' };
const AKA = { flag: 'akazonae' };
const TOKU = { flag: 'tokugawa' };
// 遠景の背旗は三人に一人ほど。全員の背を幟で埋めず、列と兵の間を見せる。
// 史料上の携行率ではなく見通しの調整。隊の大旗・本物の兵・人数は保つ。
const MIKATA_FLAG_RATE = 0.32;
// 台地や陣幕の向こうへ印だけを浮かせない。見通しは主人公でなく実際のカメラから胴へ取る。
function mikataEnemySignVisible(rt, u) {
  if (!u?.alive || u.gone || u.dying || u.woundOut || u.rearWound || u.downed || u.noTarget ||
      u.isStruct || u.civ || u.team === rt.player.u.team || u.team > 1 || !u.mesh?.parent || u.camHidden ||
      u.humanPending || u._formHid) return false;
  for (let part = u.mesh; part; part = part.parent) if (!part.visible) return false;
  // 旗の親が見えていても、胴の準備中・切替中には敵印を先に出さない。
  const human = u.human?.root;
  // 胴自身の表示だけでなく、その親が隠されている切替中も調べる。
  // 旗と胴は別の枝にあるため、旗の親だけの確認では印が残る。
  let humanVisible = !!(human?.visible && human.parent);
  for (let part = human?.parent; humanVisible && part; part = part.parent) if (part.visible === false) humanVisible = false;
  let bodyVisible = !!(u.body?.visible && u.body.parent);
  for (let part = u.body?.parent; bodyVisible && part; part = part.parent) if (part.visible === false) bodyVisible = false;
  if (!humanVisible && !u.vatOn && !u.efuda && !u.imp && !bodyVisible) return false;
  return sightPoint(rt, u.pos, 40, true, u.mounted ? 2 : 1.2);
}
// 落ちた槍の握りは中央ではない。実際の石突と穂先から坂の傾きを取る。
function fallenSpear(army, u) {
  const w = u.dropped;
  // 幟の土台にも槍の部品がある。縦の竿は共通の落下処理で寝かせた姿勢を保つ。
  if (!w?.userData.flex || w.userData.standard || w.parent !== army.scene || w.userData.mikataGround) return;
  w.userData.mikataGround = true;
  const butt = w.userData.butt, tip = w.userData.tip;
  const a = w.rotation.y, sx = Math.sin(a), cz = Math.cos(a), x = w.position.x, z = w.position.z;
  const y0 = army.world.heightAt(x + sx * butt, z + cz * butt);
  const y1 = army.world.heightAt(x + sx * tip, z + cz * tip);
  const slope = Math.atan2(y1 - y0, tip - butt), sn = Math.sin(slope), cs = Math.cos(slope);
  let support = -Infinity;
  for (let i = 0; i <= 6; i++) {
    const t = butt + (tip - butt) * i / 6;
    support = Math.max(support, army.world.heightAt(x + sx * t * cs, z + cz * t * cs) - t * sn);
  }
  w.rotation.set(-slope, a, 0, 'YXZ');
  w.position.y = support + 0.018;
  // 中心線だけでなく、穂先と柄の太さも地面で支える。落とした時だけ調べる。
  contactLitter(w, army.world, u.pos.y, 0.018);
  w.position.y = Math.max(w.position.y, support + 0.018);
}
// 本人へ寄せる先頭は四人。退き口では三人に絞り、後続が同時に刃を重ねない。
// 持ち場の手前の両脇に、人の胸ほどの霜枯れの芒の群れ。肩越しの視点の左右に穂を入れ、前の槍列と敵は空ける。
// 形と材質は一度だけ作って使い回し、一つの束で描く。視点のすぐ前の株は縮めて自分の姿を隠さない。
// 10/30 c_veg_q：三枚の板の絵（穂の平たい扇）をやめ、細い葉の株に垂れる穂を載せた共通の芒の形（world_grass の plumeTuftGeo）へ。携帯は葉と穂を減らした形。
function mikataForeSusuki(rt) {
  const W = rt.world;
  const spots = [];
  const sx = HIRATE_POST.x, sz = HIRATE_POST.z + 6;
  for (const side of [-1, 1]) for (let i = 0; i < 16; i++) {
    const a = h01m(i, side, 1), b = h01m(i, side, 2);
    spots.push([sx + side * (5 + a * 7), sz + 3 - b * 12, h01m(i, side, 3)]);
  }
  // 持ち場の前の野の両脇に、芒の群れを十六。一株ずつ散らさず、八株ずつ寄せて塊に見せる。
  for (let c = 0; c < 16; c++) {
    const side = c % 2 ? 1 : -1, cx = sx + side * (12 + h01m(c, 7, 1) * 22), cz = sz - 6 - h01m(c, 7, 2) * 40;
    for (let i = 0; i < 8; i++) spots.push([cx + (h01m(c, i, 4) - .5) * 4, cz + (h01m(c, i, 5) - .5) * 4, h01m(c, i, 6)]);
  }
  // 中景（20〜70m）の野にも大きな群れを三十四。十株ずつ寄せ（群れて見えるよう密に。10/28 採点「芒をもっと群れて」）、穂の波が奥の旗の列まで続いて見えるように（10/28）。
  // 真ん中の槍列と敵の通り道（左右10m）は空ける。
  for (let c = 0; c < 34; c++) {
    const side = c % 2 ? 1 : -1, cx = sx + side * (10 + h01m(c, 9, 1) * 34), cz = sz - 16 - h01m(c, 9, 2) * 54;
    for (let i = 0; i < 10; i++) spots.push([cx + (h01m(c, i, 14) - .5) * 5.5, cz + (h01m(c, i, 15) - .5) * 5.5, h01m(c, i, 16)]);
  }
  // 携帯（MEM_TIGHT）は中景の群れを半分に間引く（手前の両脇は残す）。
  if (MEM_TIGHT) for (let i = spots.length - 1; i >= 32; i--) if (i % 2 === 0) spots.splice(i, 1);
  const mesh = new THREE.InstancedMesh(plumeTuftGeo('susuki', MEM_TIGHT), plumeTuftMat(), spots.length);
  const tone = new THREE.Color();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  spots.forEach(([x, z, r], i) => {
    const s = (.85 + r * .5) * 1.6;
    m.compose(v.set(x, W.heightAt(x, z) - .05, z), q.setFromAxisAngle(up, r * 6.28), sc.set(s, s * (.9 + r * .35), s));
    mesh.setMatrixAt(i, m);
    const k = .86 + ((r * 7.3) % 1) * .22; mesh.setColorAt(i, tone.setRGB(k, k * (.97 + ((r * 3.1) % 1) * .05), k * .94));
  });
  mesh.receiveShadow = true;
  rt.scene.add(mesh);
}
// 持ち場から北の野へ、霜枯れの草の株と小石を散らす。暗い一枚の土に見せない。
// 形と材質は一度だけ作り、草と石をそれぞれ一つの束で描く。
// 持ち場から北の原を、一色の暗い土でなく枯れ草の原と赤土の裸地の大きな斑に（10/28 採点：地面は暗い一枚）。
// 三方原の台地は赤土の荒れ野。草の割合を二つの波で崩し、窪みは湿った黒土に。準備の時に頂点の配分だけ直す（形・数は同じ）。
function mikataFieldMottle(W) {
  const geo = W.terrain?.geometry, pos = geo?.attributes.position, splat = geo?.attributes.splat;
  if (!pos || !splat) return;
  const sx = HIRATE_POST.x, sz = HIRATE_POST.z, R = 130;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), d = Math.hypot(x - sx, z - sz);
    if (d > R || fieldLane(x, z) || peopleLane(x, z, PEOPLE_PATH_WIDTH)) continue;
    const fade = Math.min(1, (R - d) / 25);
    const n1 = Math.sin(x * .061 + Math.sin(z * .047) * 2.1) * Math.cos(z * .053 - x * .019);
    const n2 = Math.sin(x * .23 + z * .17) * Math.sin(z * .29 - x * .13);
    const bare = Math.max(0, Math.min(1, (n1 * .75 + n2 * .35 - .1) * 2.2)) * fade;
    const damp = Math.max(0, Math.min(1, (-n1 * .8 + n2 * .3 - .55) * 3)) * fade;
    let g = splat.getX(i), t = splat.getY(i), m = splat.getZ(i);
    const toDirt = g * bare * .8; g -= toDirt; t += toDirt;
    const toMud = (g + t) * damp * .45; g *= 1 - damp * .45; t *= 1 - damp * .45; m += toMud;
    const s = g + t + m || 1;
    splat.setXYZ(i, g / s, t / s, m / s);
  }
  splat.needsUpdate = true;
}
let mikataTuftGeo, mikataTuftMat, mikataStoneGeo, mikataStoneMat;
function mikataFieldLitter(rt) {
  const W = rt.world;
  if (!mikataTuftGeo) {
    mikataTuftGeo = rockTuftShape(true);
    mikataTuftMat = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xc9ad78, side: THREE.DoubleSide, roughness: .95, envMapIntensity: .3 });
    mikataStoneGeo = rockShape(.3, false, 1);
    mikataStoneMat = new THREE.MeshStandardMaterial({ color: 0x6a6356, roughness: .92, envMapIntensity: .3 });
  }
  const sx = HIRATE_POST.x, sz = HIRATE_POST.z;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  // 草は一株ずつでなく、四〜七株の塊にして野の斑に見せる。
  const tufts = [];
  // 中景の野が茶の一枚に見えた（10/28 採点）。塊を二百に増やし、奥は百十m幅へ広げる（同じ束・同じ材質）。
  for (let k = 0; k < 260; k++) {
    // 初めの百二十は（足元の土が茶の一枚に見えた。10/28）持ち場の周り二十歩に寄せ、肩越しの視点の足元から草の斑を見せる。
    const near = k < 120, cx = sx + (h01m(k, 11, 1) - .5) * (near ? 40 : 110), cz = sz + 14 - h01m(k, 11, 2) * (near ? 36 : 80);
    const n = 4 + Math.floor(h01m(k, 11, 3) * 4);
    for (let i = 0; i < n; i++) tufts.push([cx + (h01m(k, i, 12) - .5) * 2.6, cz + (h01m(k, i, 13) - .5) * 2.6, h01m(k, i, 14)]);
  }
  const grass = new THREE.InstancedMesh(mikataTuftGeo, mikataTuftMat, tufts.length);
  tufts.forEach(([x, z, r], i) => {
    // 11/7 critic60：人の背丈ほどの株が案山子や人影に見えた。膝より低い株にする（数・材質は同じ）。
    const s = .55 + r * .5;
    m.compose(v.set(x, W.heightAt(x, z) - .02, z), q.setFromAxisAngle(up, r * 6.28), sc.set(s * 1.3, s * (.6 + r * .4), s * 1.3));
    grass.setMatrixAt(i, m);
    grass.setColorAt(i, c.setRGB(.82 + r * .25, .74 + r * .2, .58 + r * .12));
  });
  grass.receiveShadow = true;
  rt.scene.add(grass);
  // 半ば埋もれた小石。道の脇と踏み荒らした所に寄せる。
  const stones = new THREE.InstancedMesh(mikataStoneGeo, mikataStoneMat, 70);
  for (let i = 0; i < 70; i++) {
    const r = h01m(i, 21, 1), x = sx + (h01m(i, 21, 2) - .5) * 60, z = sz + 10 - h01m(i, 21, 3) * 55;
    // 平たく白い板に見えた（10/28）。小さく丸く、暗い石にする。
    const s = .35 + r * .75;
    m.compose(v.set(x, W.heightAt(x, z) - .08 * s, z), q.setFromAxisAngle(up, r * 6.28), sc.set(s * (1 + h01m(i, 21, 4) * .3), s * .95, s));
    stones.setMatrixAt(i, m);
  }
  stones.receiveShadow = true;
  rt.scene.add(stones);
}
function h01m(i, j, n) {
  const t = Math.sin(i * 127.1 + j * 311.7 + n * 74.7) * 43758.5453;
  return t - Math.floor(t);
}
function mikataCombatSpace(army, u) {
  const p = army.playerUnit, front = army.mikataFront;
  if (!front || !p?.alive || u.team === p.team || u.isStruct || u.noTarget) return null;
  // 城へ退く味方の後を、追手が門の中まで追わない。射手も城外で狙いを解く。
  const line = army.mikataGateLine;
  if (line != null && (u.pos.z > line || u.pos.z >= line - 4 &&
      (army.mikataReturned || u.target?.pos.z > line || u.atk?.target?.pos.z > line || u.swing?.target?.pos.z > line))) {
    const q = u._mkGateWait || (u._mkGateWait = { x: 0, z: 0 });
    q.x = u.pos.x; q.z = line - 5;
    u.charging = false;
    if (u.bind?.o?.bind?.o === u) u.bind.o.bind = null;
    return q;
  }
  if (u.type === 'bow' || u.type === 'gun' && !u.sidearm) return null;
  if (army.mikataFrontAt !== army.time) {
    army.mikataFrontAt = army.time;
    // 深手の本人へは先頭を二人に絞る。後続は待ちの輪に残し、乱戦の数は減らさない。
    const cap = p.hp < p.maxHp * 0.35 ? Math.min(army.mikataCap || 4, 2) : army.mikataCap || 4;
    // 近さが入れ替わるたびに攻撃を取り消さず、今受けている相手を保つ。
    for (let i = front.length - 1; i >= 0; i--) {
      const o = front[i];
      if (!o.alive || o.gone || o.fleeing || o.woundOut || o.downed || o.group?.routed ||
          o.target?.alive && o.target !== p || Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) > 8)
        front.splice(i, 1);
    }
    if (front.length > cap) front.length = cap;
    const kept = front.length;
    for (const o of army.units) {
      if (!o.alive || o.gone || o.fleeing || o.woundOut || o.downed || o.noTarget || o.isStruct || o.team === p.team || o.group?.routed ||
          o.type === 'bow' || o.type === 'gun' && !o.sidearm) continue;
      UX(o)._mkPlayerD = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
      // 先頭は一突きで倒れない侍・騎馬・名のある者から選ぶ（足軽ばかりでは刃が届く前に倒れ、無傷で勝つ）
      UX(o)._mkKey = UX(o)._mkPlayerD - (o.name || o.mounted || o.ashiTaisho || o.type === 'samurai' || o.type === 'busho' || o.type === 'cavalry' ? 8 : 0);
      if (UX(o)._mkPlayerD > 32 || o.target?.alive && o.target !== p || front.includes(o)) continue;
      let i = kept;
      while (i < front.length && UX(front[i])._mkKey <= UX(o)._mkKey) i++;
      if (i >= cap) continue;
      for (let j = Math.min(cap - 1, front.length); j > i; j--) front[j] = front[j - 1];
      front[i] = o;
    }
  }
  const dx = u.pos.x - p.pos.x, dz = u.pos.z - p.pos.z, d = Math.hypot(dx, dz);
  if (d > 32 || front.includes(u)) { UX(u)._mkWaiting = false; return null; }
  if (d >= 12 && !UX(u)._mkWaiting && u.target !== p && u.atk?.target !== p && u.swing?.target !== p) return null;
  // 味方と戦っている後続はその列を保つ。本人の刃の届く所へは押し込まない。
  if (u.target?.alive && u.target !== p) { UX(u)._mkWaiting = false; return null; }
  UX(u)._mkWaiting = true;
  // 刃を待つ馬も突進を解く。狙いだけ消すと、後続が突撃中のまま退き口へ入る。
  u.charging = false;
  if (u.bind?.o === p && p.bind?.o === u) p.bind = null;
  const q = UX(u)._mkWait || (UX(u)._mkWait = { x: 0, z: 0 });
  // 11/30 kaito2 毎時二（K466 kaito「内藤隊が行くなら隊の全部が内藤を守って一緒に行く。武将と数人だけ前に出て討たれるのを無くす」）：
  //   本人へかかる先頭は名のある将から選ぶので、将が先頭に入ると旗本は本人から十四〜十七m の待ちの輪に散り、将だけが本人の前に立った
  //   （描かずの数え 240秒：小山田信茂・内藤昌豊が本人の三〜八m で斬り合い、組の兵は十三〜二十九m の輪に残る＝『一人で前』の大半）。
  //   将が先頭でなく本人から二十m で別の相手と斬り合う時も、旗本は本人の輪へ引かれて将から離れていた（待つ兵4/9）。
  //   自分の組の将（四十五m 内）がいる兵は、輪でなく将のすぐ後ろ（本人から見て将の奥・三〜六m・左右に散らす）で待つ（かかる数は四人のまま）。退けの後は前の輪のまま
  const FL = !army.mikataRetreatGoal && !(typeof window !== 'undefined' && window.__mkFLOff) && u.group && !u.name && u.type !== 'busho' &&
    u.group.units.find((o) => o !== u && o.alive && !o.gone && !o.fleeing && (o.name || o.type === 'busho') && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 45);
  if (FL) {
    let bx = FL.pos.x - p.pos.x, bz = FL.pos.z - p.pos.z; const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl;
    const back = Math.max(3 + (u.id % 3) * 1.3, 7 - bl), side = ((u.id % 5) - 2) * 1.5;
    q.x = FL.pos.x + bx * back - bz * side; q.z = FL.pos.z + bz * back + bx * side;
    return q;
  }
  let a = d > 0.1 ? Math.atan2(dx, dz) : u.heading;
  // 退けの後は下知の道を空ける。北に残る味方へ向かう輪には戻さない。
  const goal = army.mikataRetreatGoal;
  const safeA = goal && Math.hypot(goal.x - p.pos.x, goal.z - p.pos.z) > 2
    ? Math.atan2(goal.x - p.pos.x, goal.z - p.pos.z) : army.playerSafeA;
  if (safeA != null) {
    const da = Math.atan2(Math.sin(a - safeA), Math.cos(a - safeA));
    if (Math.abs(da) < Math.PI / 4) a = safeA + (da < 0 ? -1 : 1) * Math.PI / 4;
  }
  // 後続を同じ半径へ押し込めず、二、三歩の奥行きを残す。
  const radius = 14 + (u.id % 3) * 1.4;
  q.x = p.pos.x + Math.sin(a) * radius; q.z = p.pos.z + Math.cos(a) * radius;
  return q;
}
// 薄暮（夕刻と夜のあいだ）：赤備えの突撃のころ。灯りが少なく、松明・旗・音が頼りになってくる
// 北は -z。西暦一月下旬の夕日は西南西へ沈む。照明と残照の方角をそろえる。
// 夕刻（25秒の画面）：低い夕日（高さ四度ほど）。地平は橙、その上は黄から褪せた藍へ（10番の物差し③）。霞も夕日の色。
// 日は西南西のやや南寄り・高さ六度ほど。北を向く持ち場の左後ろから、寄せる武田の正面と左の脇に横から当たる（逆光で黒い塊にしない）。
// 霞は明るい褪せた橙。五十五m 先の群れの形と赤い背旗が読める濃さ（見通し110m。戦の定義の battleViewDistance）。
// 11/18 クラウド10（cloud-34 の連絡帳）：小雪の日に晴れた金の夕焼けだった→雲の厚い鈍色の空・日差しを弱く・夕焼けは地平の低い帯だけ
const WINTER_DUSK = { sky: 0x7c7470, fog: 0x8e8884, sun: 0xd9a682, sunI: 0.75, hs: 0xc4c0ba, hg: 0x6e6452, hI: 1.9, top: 0x464c5c, glow: 0.35, dir: [-1, 0.1, 0.72], mount: 0x3a3340 };
const TWILIGHT = { sky: 0x4c4a5c, fog: 0x55586b, sun: 0xe6a082, sunI: 1, hs: 0xc8c4bd, hg: 0x776c56, hI: 1.8, top: 0x232a40, glow: 0.25, dir: [-1, 0.06, 0.45], mount: 0x1a1e28 };
// 夜の空と霧は共通色のまま。具足と松を一様な白灰色へ持ち上げる光だけ控える。
const MIKATA_NIGHT = { ...NIGHT, time: 'night', sunI: 0.55, hI: 0.65 };

// 下知で空と地面を跳ねさせない。色の入れ物は段が替わる時だけ作る。
// 共通の補間を使い、映り込みは移ろいが終わった時に一度だけ更新する。
function fadeMikataLook(rt, look) {
  const W = rt.world, from = W.currentLook();
  const fromNight = W.nightAmount(), fromDusk = W.duskAmount();
  applyLook(rt, look, false);
  const to = W.currentLook();
  W.fade = { from, to, fromNight, fromDusk, t: 0, dur: 24, env: 0 };
  W.applyLook(from);
}

// 写真は構法の参考。元亀三年の浜松を土の城として推定し、後世の天守・総石垣は足さない。
// 野戦の正面を常設の柵で閉じず、陣具の控えは城寄りの道の両脇へ収める。
function mikataFieldProps(rt) {
  const W = rt.world, shieldSlots = [], matrix = new THREE.Matrix4();
  const shields = (ax, az, bx, bz, facing) => {
    const len = Math.hypot(bx - ax, bz - az), pairs = Math.max(1, Math.floor(len / 1.45));
    const tx = (bx - ax) / len, tz = (bz - az) / len;
    const rot = Math.atan2(-(bz - az), bx - ax) + facing;
    // 写真の置楯は二枚一組。組の間に隙間を残し、連続した板壁にしない。
    for (let i = 0; i < pairs; i++) {
      const t = (i + .5) / pairs, cx = ax + (bx - ax) * t, cz = az + (bz - az) * t;
      for (const side of [-1, 1]) {
        const stagger = side > 0 ? .045 : 0;
        shieldSlots.push([cx + tx * side * .28 - tz * stagger,
          cz + tz * side * .28 + tx * stagger, rot + side * .018]);
      }
      Object.assign(solidSeg(cx - tx * .55, cz - tz * .55, cx + tx * .55, cz + tz * .55, .25),
        { missileH: 1.6, missileType: 'wood' });
    }
  };
  // 幕の口は六メートルのまま。楯は写真の二枚矧ぎ・黒い横帯・裏の控え棒。
  // 紋の分からない楯へ別家の紋を描かず、家は幕と幟で見分ける。
  for (const z of [IE_HQ_Z, TAKEDA_JIN.honjin.z]) {
    // 黒帯の表を敵へ向け、控え棒は味方側へ置く。徳川は北、武田は南。
    const facing = z === IE_HQ_Z ? Math.PI : 0;
    shields(-9, z + 8.2, -4.2, z + 8.2, facing);
    shields(4.2, z + 8.2, 9, z + 8.2, facing);
    const mon = z === IE_HQ_Z ? 'tokugawa' : 'takeda';
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++)
      rt.scene.add(nobori(W, side * 9.8, z - 4 + i * 3.2, mon, 5.5));
    // 野戦の物見は屋根を掛けず、皮付き丸太と狭間のある楯囲いで組む。
    // 写真の張り出す見張り床も共通形を使う。配置は推定で、幕口と槍列を空ける。
    rt.scene.add(yagura(W, z === IE_HQ_Z ? -14 : 14, z - 5, {
      height: 6.4, boarded: false, fieldFrame: true, fieldGallery: true, barkPosts: true,
      // 横桟だけの手すりを縦格子へ。楯囲いは黄褐色の木地と裏桟へ回す結び縄を出す。
      fieldDetail: true, fieldLashings: true,
      mon, team: z === IE_HQ_Z ? 0 : 1, rot: z === IE_HQ_Z ? Math.PI : 0,
    }));
  }
  // 浜松城前の陣具置き場。中央の退路と城門への曲がり角は空ける。
  for (const side of [-1, 1]) {
    const x = side * 19, z = HAMA.z - 25;
    // K291『土の城指南』当てる事9・10：城口だけに伐り木の障碍。野戦の槍列には馬防柵を置かない。
    // 北へ枝を向け、既存の六歩の馬防柵と車仕掛けの竹束を、三歩の逆茂木と据え竹束二基へ置換。
    rt.scene.add(sakamogi(W, x, z - 4, Math.PI, 3));
    Object.assign(solidSeg(x - 2, z - 7, x + 2, z - 7, 1.5), { missileH: 1.4, missileType: 'wood' });
    shields(x - 2.2, z, x + 2.2, z, Math.PI);
    for (const dx of [-2.4, 2.4])
      rt.scene.add(takataba(W, x + dx, z + 4, Math.PI, { fieldBundle: true }));
  }
  // 楯は全て同じ形と材質で一度に描く。舞台を組む時だけ行列を作る。
  const mesh = new THREE.InstancedMesh(hiraTateGeo('plain', true), castleMat('wood'), shieldSlots.length);
  for (let i = 0; i < shieldSlots.length; i++) {
    const [x, z, rot] = shieldSlots[i];
    matrix.makeRotationY(rot); matrix.setPosition(x, W.heightAt(x, z), z); mesh.setMatrixAt(i, matrix);
  }
  mesh.castShadow = mesh.receiveShadow = true;
  rt.scene.add(mesh);
}

// 野戦の正面へ建物を増やさず、浜松へ下った道脇だけに荷と炊事場を置く。
// 写真の皮付き丸太・横桟・結び縄を、城外の小さな仮小屋にも使う。配置は推定復元。
function mikataSupplyYard(rt) {
  const W = rt.world;
  const box = new THREE.BoxGeometry(1, 1, 1);
  const pole = new THREE.CylinderGeometry(.85, 1, 1, 6);
  const rope = new THREE.TorusGeometry(1, .075, 3, 10);
  const pot = new THREE.SphereGeometry(1, 10, 6);
  const color = new THREE.Color(), matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion(), euler = new THREE.Euler();
  const position = new THREE.Vector3(), scale = new THREE.Vector3();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .98 });
  for (const side of [-1, 1]) {
    const x = side * 31, z = HAMA.z - 29, y = W.heightAt(x, z);
    const near = [], far = [];
    const part = (base, px, py, pz, sx, sy, sz, tint, rx = 0, ry = 0, rz = 0, detail = false) => {
      const g = base.clone();
      position.set(px, py, pz); scale.set(sx, sy, sz);
      rotation.setFromEuler(euler.set(rx, ry, rz));
      matrix.compose(position, rotation, scale); g.applyMatrix4(matrix);
      color.setHex(tint);
      const colors = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) {
        colors[i] = color.r; colors[i + 1] = color.g; colors[i + 2] = color.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      near.push(g); if (!detail) far.push(g);
    };
    // 四本柱の足は個別に土へ下ろす。屋根は低い片流れ、前面は荷を出せる開口。
    for (const dx of [-1.8, 1.8]) for (const dz of [-1.1, 1.1]) {
      const foot = W.heightAt(x + dx, z + dz) - y - .12;
      const top = 2.5 + dz * .18;
      part(pole, dx, (top + foot) / 2, dz, .085, top - foot, .085, 0x584534);
      part(box, dx, 2.43, 0, .12, .14, 2.65, 0x6c5539, -.18);
      part(rope, dx, 2.43 + dz * .18, dz, .115, .115, .115, 0x9b855a, Math.PI / 2, 0, 0, true);
    }
    for (const dz of [-1.1, 1.1])
      part(pole, 0, 2.4 + dz * .18, dz, .09, 4.15, .09, 0x655039, 0, 0, Math.PI / 2);
    // 不揃いな葦の束葺き。近景の押さえ竹と端の縄だけ省いて遠景の輪郭を保つ。
    for (let i = 0; i < 13; i++)
      part(box, -2.04 + i * .34, 2.56, .02, .35, .13 + (i % 3) * .018, 3.05,
        i % 3 === 0 ? 0x81704e : 0x96845d, -.18);
    for (const dz of [-.9, .85])
      part(pole, 0, 2.7 + dz * .18, dz, .045, 4.4, .045, 0x716043, 0, 0, Math.PI / 2, true);
    // 荷は土へ直置きせず横木へ載せる。俵の胴と二筋の締め縄は同じ基本形。
    for (const dz of [-.6, .6]) part(box, 0, .15, dz, 3.3, .2, .14, 0x55412e);
    for (let i = 0; i < 6; i++) {
      const dx = -.9 + (i % 3) * .83, dz = i < 3 ? -.55 : .35;
      const gy = W.heightAt(x + dx, z + dz) - y;
      part(pole, dx, gy + .48, dz, .31, .72, .31, i % 2 ? 0xa08b58 : 0xb19a64,
        Math.PI / 2, 0, 0, true);
      for (const end of [-.23, .23])
        part(rope, dx, gy + .48, dz + end, .315, .315, .315, 0x655336, 0, 0, 0, true);
    }
    // 薪の小口とほどいた縄。小物は四十歩先では描かない。
    for (let i = 0; i < 9; i++) {
      const dx = 1.1 + (i % 3) * .15, dz = -.45;
      const gy = W.heightAt(x + dx, z + dz) - y;
      part(pole, dx, gy + .16 + Math.floor(i / 3) * .14, dz, .075, .85, .075,
        i % 2 ? 0x776144 : 0x52412e, Math.PI / 2, .08 * (i % 3), 0, true);
    }
    for (let i = 0; i < 3; i++)
      part(rope, -1.3, .12 + i * .035, 1.5, .27 - i * .035, .27 - i * .035, .27 - i * .035,
        0x96805a, Math.PI / 2, 0, 0, true);
    // 火は一か所。鉄鍋の丸い胴と蓋、三本の支え木が炊事場の目印になる。
    if (side < 0) {
      const dx = 2.6, dz = -2.4, gy = W.heightAt(x + dx, z + dz) - y;
      part(pot, dx, gy + .58, dz, .34, .25, .34, 0x302e29, 0, 0, 0, true);
      part(pole, dx, gy + .78, dz, .29, .045, .29, 0x413d33, 0, 0, 0, true);
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI * 2 / 3;
        part(pole, dx + Math.sin(a) * .19, gy + .73, dz + Math.cos(a) * .19,
          .035, 1.5, .035, 0x55432e, .28, a, 0, true);
      }
      rt.scene.add(campfire(W, x + dx, z + dz));
      W.addFire(x + dx, z + dz, { size: .38, lightRadius: 5, smoke: false });
      // 篝火の煙は戻さず、鍋の下からだけ細い炊煙。既存の風と距離別の煙を使う。
      W.addSmokeColumn(x + dx, y + gy + .45, z + dz, { size: .26 });
    }
    const lod = new THREE.LOD();
    const close = new THREE.Mesh(mergeGeometries(near), material);
    const distant = new THREE.Mesh(mergeGeometries(far), material);
    close.receiveShadow = distant.receiveShadow = true;
    lod.position.set(x, y, z);
    lod.addLevel(close, 0); lod.addLevel(distant, 40); lod.addLevel(new THREE.Group(), 110);
    rt.scene.add(lod);
    for (const g of near) g.dispose();
  }
  box.dispose(); pole.dispose(); rope.dispose(); pot.dispose();
}

// 草の割合を残し、霜と轍は既存の地面に描く。面・素材・兵の数を増やさない。
function winterGround(W) {
  const mat = W.terrain.material, compile = mat.onBeforeCompile;
  const groundKey = mat.customProgramCacheKey();
  // 白い下地へ寒色の空が乗ると雪原に見える。土と枯草の地色を先に置く。
  mat.color.setRGB(0.64, 0.53, 0.39);
  // 下り坂を近い壁として抜くと、地面の下の空が青い穴になる。
  // 三方ヶ原の土は残し、視点の潜り込みは既存の地形判定で防ぐ。
  mat.userData.camNearSolid = true;
  mat.customProgramCacheKey = () => groundKey + '|三方ヶ原の冬の地面';
  mat.onBeforeCompile = (sh, renderer) => {
    compile.call(mat, sh, renderer);
    sh.fragmentShader = sh.fragmentShader.replace('diffuseColor.rgb *= col;', `
      float roadX = wuv.y < 60.0 ? mix(6.0, 10.0, clamp((wuv.y + 16.25) / 76.25, 0.0, 1.0))
        : wuv.y < 104.0 ? mix(10.0, 14.0, clamp((wuv.y - 60.0) / 44.0, 0.0, 1.0))
        : mix(14.0, 0.0, clamp((wuv.y - 136.0) / 35.0, 0.0, 1.0));
      float roadSpan = step(-16.25, wuv.y) * (1.0 - step(175.0, wuv.y));
      float rutSide = wuv.x < roadX ? -1.0 : 1.0;
      float rutBend = sin(wuv.y * 0.19) * 0.14 + sin(wuv.y * 0.47 + rutSide) * 0.06;
      float rutWidth = 0.95 + sin(wuv.y * 0.12) * 0.1;
      float rutD = abs(abs(wuv.x - roadX - rutBend) - rutWidth);
      float rutBreak = smoothstep(-0.2, 0.55, sin(wuv.y * 0.83 + rutSide * 1.7)
        + sin(wuv.y * 1.37 + wuv.x * 0.6) * 0.45);
      float rut = (1.0 - smoothstep(0.06, 0.24, rutD)) * rutBreak * smoothstep(0.22, 0.48, macro2) * roadSpan;
      float roadside = (1.0 - smoothstep(2.0, 4.2, abs(wuv.x - roadX))) * roadSpan;
      // 蹄跡は土の窪みにまばらに残す。同じ輪を道いっぱいに整列させない。
      vec2 hoofGrid = vec2((wuv.x - roadX) * 1.7, wuv.y * 0.8);
      vec2 hoofTile = floor(hoofGrid);
      vec2 hoofHash = fract(hoofTile * vec2(0.1031, 0.11369));
      hoofHash += dot(hoofHash, hoofHash.yx + 19.19);
      float hoofSeed = fract(hoofHash.x * hoofHash.y);
      vec2 hoofCell = fract(hoofGrid) - 0.5;
      hoofCell -= (fract(vec2(hoofSeed * 31.0, hoofSeed * 23.0)) - 0.5) * 0.36;
      hoofCell.x += hoofCell.y * (hoofSeed - 0.5) * 0.9;
      float hoofD = length(hoofCell * vec2(1.0, 0.75));
      float hoof = (1.0 - smoothstep(0.025, 0.07, abs(hoofD - 0.16)))
        * smoothstep(-0.12, -0.03, hoofCell.y) * roadside * smoothstep(0.36, 0.55, macro2)
        * step(0.64, hoofSeed);
      float dryGrass = w.x * smoothstep(0.35, 0.65, macro2);
      // 11/6 c0814（critic60・八1）：赤みを強く掛けすぎ、野が一枚の橙の板に見えた。霜枯れの茅の褪せた黄土色に留める。
      col = mix(col, col * vec3(1.16, 0.97, 0.84), w.x * (0.75 + dryGrass * 0.2));
      // 槍列が踏み合う面に土塊と乾湿の斑を残す。既存の土の絵だけを使う。
      float clashSoil = (1.0 - smoothstep(8.0, 25.0, abs(wuv.x - 23.75)))
        * (1.0 - smoothstep(12.0, 32.0, abs(wuv.y + 26.0))) * (1.0 - wat);
      // 共通の地面にも clod・churn がある。同じ範囲で再宣言しない。
      float mikataClod = smoothstep(0.18, 0.48, dot(dirt, vec3(0.333)));
      float mikataChurn = clashSoil * (0.35 + 0.65 * smoothstep(0.32, 0.66, macro2));
      col = mix(col, col * vec3(0.63, 0.57, 0.48), mikataChurn * (0.65 - mikataClod * 0.35));
      col *= 1.0 - rut * 0.38 - hoof * 0.26;
      // 雨は降らせず、道の窪みに残った浅い水だけ示す。共通の照り返しも使う。
      float winterPool = roadside * (1.0 - smoothstep(0.24, 0.38, macro2))
        * smoothstep(0.6, 0.72, macro) * (1.0 - steep) * (1.0 - wat);
      pool = max(pool, winterPool);
      col = mix(col, vec3(0.12, 0.14, 0.16), winterPool * 0.65);
      float frost = smoothstep(0.57, 0.74, macro2) * smoothstep(0.42, 0.67, macro)
        * w.x * (1.0 - roadside) * (1.0 - clashSoil) * (1.0 - rut);
      col = mix(col, vec3(0.54, 0.51, 0.41), frost * 0.14);
      // 野を一枚の暗い土に見せない（10/28）：大きな斑で、枯れ草の明るい原と踏んだ黒土を分ける。
      float mikataStraw = smoothstep(0.42, 0.64, macro) * (1.0 - roadside) * (1.0 - clashSoil * 0.6) * (1.0 - wat);
      col = mix(col, col * vec3(1.32, 1.24, 1.02), mikataStraw * 0.7);   // 枯れ草の原をもう一段明るく（暗い一枚に見えていた。10/28）
      float mikataBare = (1.0 - smoothstep(0.24, 0.4, macro2)) * (1.0 - mikataStraw) * (1.0 - wat);
      col = mix(col, col * vec3(0.74, 0.68, 0.62), mikataBare * 0.45);
      diffuseColor.rgb *= col;`);
  };
  mat.needsUpdate = true;
  // 足元の草も冬の色へ。既存の頂点色だけ変え、形と材質は増やさない。
  if (W.nearGrass?.instanceColor) {
    // 草は描く時に world.js が元の色の控え（nearC）から詰めて写すので、控えの色を変える
    const C = W.nearC || W.nearGrass.instanceColor.array, n = W.nearC ? W.nearN : W.nearGrass.count;
    for (let i = 0; i < n; i++) { C[i * 3] *= 1.35; C[i * 3 + 1] *= 0.94; C[i * 3 + 2] *= 0.92; }   // 赤すぎた（critic60 の橙の野）
    W.nearGrass.instanceColor.needsUpdate = true; W.nearDirty = true;
  }
  // 夜へ移る間も西南西の地平に残照を残す。月の向きとは別にする。
  const sky = W.skyMat;
  sky.uniforms.mikataSunset = { value: 1 };
  sky.fragmentShader = 'uniform float mikataSunset;\n' + sky.fragmentShader.replace('gl_FragColor = vec4(c, 1.0);', `
    // 夕焼けは西だけの細い線にせず、北を向いた持ち場からも空の下半分が橙から黄に見えるよう広く敷く（10番の物差し③）。
    vec2 dh = normalize(d.xz + 0.0001);
    float wSide = dot(dh, normalize(vec2(-1.0, 0.72))) * 0.5 + 0.5, wPow = wSide * wSide;
    // 10/30：共通の空の描き方に同じ名の hz があり、二度目の宣言で空の絵が作れず、空が霧の褐色の一色だった（空が褐色）。名を分ける。
    float mhz = max(d.y, 0.0);
    // 10/30：名を分けた後も、25秒の画面（空は地平から二割ほどの高さまで）では霞の白・写真の雲・夕焼けが同じ明るさで混ざり、褐色の一色だった
    //   （空の上・中・下の画素が d0bba6・e4cfb8・ddc3a7）。地平の橙→黄→褪せた藍を、見える高さの内で分け、雲の濃淡は明るさの比で残す。
    //   色は描く値（明るい側へ持ち上がる）で選ぶ。画面で地平の橙・その上の黄・上の褪せた藍に見える濃さ。
    vec3 dusk = mix(vec3(0.7, 0.22, 0.07), vec3(0.72, 0.46, 0.18), smoothstep(0.02, 0.08, mhz));
    dusk = mix(dusk, vec3(0.18, 0.2, 0.33), smoothstep(0.09, 0.26, mhz));
    float mcl = clamp(dot(c, vec3(0.3333)) / max(dot(bottom, vec3(0.3333)) * 1.25, 0.05), 0.7, 1.3);
    c = mix(c, dusk * mcl * (0.85 + 0.25 * wPow), (1.0 - smoothstep(0.06, 0.22, mhz)) * (0.55 + 0.25 * wPow) * mikataSunset);   // 雪雲の切れ間の低い帯だけ（11/18）
    float west = pow(max(0.0, dot(dh, normalize(vec2(-1.0, 0.72)))), 3.0) * exp(-abs(d.y - 0.03) * 10.0);
    c += vec3(0.5, 0.2, 0.06) * west * mikataSunset;
    gl_FragColor = vec4(c, 1.0);`);
  sky.needsUpdate = true;
}

// 共通の褒め言葉・叱責も、この戦では生きている上役へ引き継ぐ。
function livingVoice(rt, speaker) {
  const F = rt.flags;
  let dead = speaker === '平手汎秀' && (F.hirateFallSaid || F.hiraU && !F.hiraU.alive) ||
    speaker === '本多忠真' && F.tadazaneFallSaid || speaker === '夏目吉信' && F.yoshinobuFallSaid;
  if (!dead && (speaker === '佐脇藤八' || speaker === '長谷川橋介' || speaker === '本多忠真' || speaker === '夏目吉信')) {
    for (const u of rt.army.units) if (u.name === speaker && !u.alive) { dead = true; break; }
  }
  if (!dead) return speaker;
  return F.sakuU?.alive ? '佐久間信盛' : '組頭';
}
// 共通の危機の声も、今の下知と同じ持ち場へ案内する。
function mikataOrderText(rt, speaker, text) {
  const F = rt.flags, withdrawing = F.step === 3 || F.dpOn && F.dpB;
  // 討たれた将の名乗りや身代わりの宣言は、次の上役へ引き継がない。
  // 待ち列の途中で夏目が討たれても、佐久間が家康を名乗る事のないようにする。
  if (/我こそ|某が支え/.test(text) && livingVoice(rt, speaker) !== speaker) return '';
  // 11/7 critic60（二2）：先に下がったのは武田の物見の騎馬。先手の本隊が退いたと言わせない。
  if (/^武田の先手が一度引いたぞ/.test(text)) return '武田の物見が下がった。次は先手の本隊が来るぞ！';
  // 11/7 critic60（二2）：鶴翼が破れて崩れるのは味方の方。共通の「横槍が入ったぞ！敵が崩れる！」「大将首じゃ」などは言わせない（空の字は捨てる）
  if (typeof text === 'string' && /横槍|敵が崩れる|旗が倒れた|大将首/.test(text)) return '';
  // 退く段で「よう支えた」と褒めない（支えきれずに破れた）
  if (withdrawing && /よう支えた/.test(text)) return '退く足を止めるな！　組を離れるな！';
  // 帰着後に共通の鼓舞が来ても、野戦の列へ戻らせない。
  if (F.returnedT !== undefined && /列を保て|槍列|構えよ|持ち場へ戻れ/.test(text))
    return '城に戻った者を数えよ。傷ついた者を助けよ！';
  if (speaker === '水野信元' && text === '浜松へ退く道を守れ！' && !withdrawing)
    return '平手の槍列に続け！　隙間を空けるな！';
  if (speaker === '組頭' && /味方が討ち減らされておる|味方がもう持たぬ/.test(text)) {
    if (F.step === 3 && F.dpOn && F.dpR && F.dp?.cur?.s?.kind === 'hold')
      return '味方が減っておる！　崖の東の道で殿を援護し、追手を止めよ！';
    if (F.step === 3) return '味方が崩れた！　崖の東の道を下り、浜松城へ退け！';
    if (F.dpOn && F.dpB) return F.mkSub === 'escort'
      ? '味方が崩れた！　殿を守り、浜松城へ退け！'
      : F.mkSub === 'go' || F.mkSub === 'honjin'
        ? '敵が本陣へ迫る！　家康の本陣を守れ！'
        : '味方が崩れた！　第二線まで退け！';
    return '味方が減っておる！　平手の槍列で構え、深追いするな！';
  }
  return text;
}
// 持ち場が替わったら、前の向き・構えの声を待ち列から外す。記録と討死の報せは残す。
function renewOrders(rt) {
  const hud = rt.hud;
  const oldOrder = (line) => line && (/味方が討ち減らされておる|味方がもう持たぬ|味方が崩れた！/.test(line.text)
    || !/討ち|討たれ|死|負傷|傷を/.test(line.text)
    && /槍|列を保て|右|左|先手|鉄砲|赤備え|騎馬|旗|下知|坂|守|退|構え|銃口|筒先/.test(line.text));
  for (let i = hud.subQ.length - 1; i >= 0; i--) if (oldOrder(hud.subQ[i])) hud.subQ.splice(i, 1);
  if (oldOrder(hud.shownLine)) {
    hud.nextSub();
    // 隠れた字幕の残り時間は進まない。わずかな時間も残さず、古い下知を終える。
    hud.subT = 0; hud.shownLine = null; hud.shownGoalKey = null;
    hud.root.querySelector('#subtitle').textContent = '';
  }
}
function retreatDistant(rt) {
  const F = rt.flags;
  if (F.pursuit) return;
  F.pursuitSound = { x: -6, y: rt.world.heightAt(-6, 20), z: 20 };
  F.pursuit = rt.world.addDistantArmy({ x: -6, z: 20, w: 9, d: 8, count: 12, kind: 'cavalry',
    team: 1, armor: AR.takeda, flag: 'takeda', facing: 0, seed: 15729, host: false });
  F.pursuit.army.noWake = true;
  F.pursuit.moveTo(-6, 48, 24, { charge: true });
  rt.army.play('gallop', F.pursuitSound, 1.1);
  F.pursuitSoundT = rt.t + 5.5;
}

// 国土地理院の標高（三方原の台地。束0 の asset_dem_mikatagahara.js）。ゲームの 1 を実の 4m に縮め、
// 台地の上のゆるい起伏（北が少し高い）だけを手書きの base に足す
// 地面を作る前に読み終える。当たりの高さだけ後から変えない。
let mkDem = null;
useTerrain('dem_mikatagahara', (data) => { mkDem = data; });
const DEM_XY = 4;
function demRelief(x, z) {
  if (!mkDem) return 0;
  const sx = x * DEM_XY, sz = z * DEM_XY;
  if (Math.abs(sx) > 1580 || Math.abs(sz) > 1580) return 0;
  return (demSample(mkDem, sx, sz) - 30) * 0.7;
}
const sig = (v) => 1 / (1 + Math.exp(-v));
// 犀ヶ崖（台地の南の端に刻まれた深い谷）。東の端は浅く、道はその東を下る（崖は登れず、道を通る）
const RETREAT_ROAD = [[10, 60], [14, 104], [14, 136], [0, 171]];
// 城が見える坂の下でも、通り過ぎた崖へ呼び戻す札にしない。
const RETREAT_LABELS = ['南の坂へ', '崖の東の道へ', '坂の下の道へ', '浜松城の口へ'];
// 先に下った隊を、坂の上へ呼び戻さない。下知の時だけ道を作る。
function retreatGroup(g, speed = 3) {
  if (!g || !g.count || g.routed) return;
  if (g.order !== 'path' || !g._mkRoad || g.path !== g._mkRoad) {
    const c = g.center();
    g.path = g._mkRoad = RETREAT_ROAD.map((q) => q.slice()); g.pathIdx = 0;
    // 11/6 c0814：味方は城の口（門の内十二歩）で止まると、家康の旗本の厚い列が門を塞ぎ、主人公が門を通れず土塁の脇で迷った（描いて 320〜370 秒）。
    //   味方は門の奥の広場まで入れる（屋形と小屋の間）。
    if (g.team === 0) g.path.push([2, HAMA.z + 8]);
    // 家康の本陣の近くからは、後ろの楯の間を抜けてから道へ
    if (g.team === 0 && Math.hypot(c.x, c.z - IE_HQ_Z) < 20) g.path.unshift([0, IE_HQ_Z + 12]);
    while (g.pathIdx < g.path.length - 1 && c.z > g.path[g.pathIdx][1]) g.pathIdx++;
  }
  g.order = 'path'; g.speed = speed; g.noRout = true;
  // 名簿から供が加わった本陣も、一人用の幅のまま道へ押し込まない。
  if (g.team === 0) {
    g.width = Math.max(g.width || 1, 6);
    for (const u of g.units) if (u.alive) u._crouch = false;
  }
  g.retreatOnly = g.team === 0; // 味方は遠い追手へ引き返さず、手の届く敵だけ受ける。
  g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; for (const u of q.units) u._seat = null; };
}
// 11/6 c0814（critic60・八3）：崖が退く道から見えなかった。東の端を道へ寄せ（道の西二十歩ほど）、深さを史実の九 m ほどに。
const SAI = { x0: -130, x1: -16, z: 122, hw: 4 };
function saiDepth(x, z) {
  if (x < SAI.x0 - 6 || x > SAI.x1 + 8) return 0;
  const along = Math.min(1, Math.max(0, (SAI.x1 + 8 - x) / 14)) * Math.min(1, Math.max(0, (x - SAI.x0 + 6) / 10));
  const across = Math.max(0, 1 - Math.abs(z - SAI.z) / (SAI.hw + 2));
  return 9 * along * Math.min(1, across * 1.6);
}
const NEARAI = { x: 44, z: -40 };          // 根洗の松の小高い所（右の森の側。取ると赤備えの寄せが見える）
// 台地は水に乏しい採草地。本格的な開拓以前の原に、村と耕地を置かない。
// 根拠：浜松市「三方原協働センター地域カルテ」
// https://www.city.hamamatsu.shizuoka.jp/c-mikatahara/mikatahara-chiikikarute.html
const MURA = { x: 60, z: 140 };            // 台地を下った東南の在所。家の位置は縮めた復元。
const TOWN = { x: 50, z: 164 };           // 浜松城の東側、引間の町へ続く家並み。南の戸口と路地も地面の内側へ収める。
const FUSAI = { x: -80, z: 152 };         // 城の西北、犀ヶ崖の南側の普済寺方面。
// 普済寺は十五世紀からこの地にある。堂の形・距離・民の人数は遊びの復元。
// 根拠：浜松市の歴史文化の特徴（寺院と神社）
// https://www.city.hamamatsu.shizuoka.jp/documents/133742/03dai1shou_1.pdf
const peopleRoute = (points) => points.map(([x, z]) => ({ x, z }));
const PEOPLE_BANDS = [
  // 採草に来た百姓は原の西縁から見物。崖の西端の外を回って下る。
  // 寺の見物帰りより西の枝道へ分け、寺の待ち場所を通り道にしない。道筋は遊びの復元。
  { x: -80, z: 44, kinds: ['farmer', 'farmer', 'woman', 'elder'], mode: 'watch',
    route: peopleRoute([[-112, 62], [-164, 104], [-168, 140], [-174, 168]]), routeEnd: 'wait' },
  // 麓の家並みからは台地が視界を遮る。見物に出た者だけ、軍道から離れた坂の肩へ。
  // 見物の位置と里道は遊びの復元。村・町そのものは水に乏しい原へ移さない。
  // 在所の者は東の家の外を下り、兵が退く城口も家の中も横切らない。
  // 家並みを抜けた後も東南へ離れる。北の戦場へ折り返す逃げ道にはしない。
  // 麓では見物帰りを北側の枝道へ分け、戸口から出る家族の里道へ全員を集めない。
  // 枝道と退避先の細かな位置は復元。村・町・寺と城口の配置は保つ。
  { x: MURA.x, z: 60, kinds: ['farmer', 'woman', 'child', 'elder'], mode: 'watch',
    route: peopleRoute([[82, 92], [86, 128], [92, 150], [122, 150], [148, 150]]), routeEnd: 'wait' },
  // 町の見物人はさらに東側へ分かれる。坂の下で在所の家族と一列に固めない。
  { x: TOWN.x + 36, z: 64, kinds: ['townsman', 'merchant', 'woman', 'child', 'townsman'], mode: 'watch',
    route: peopleRoute([[100, 98], [108, 136], [132, 140], [160, 140]]), routeEnd: 'wait' },
  // 寺から見に出た者も崖の北側の肩で眺め、西端の外を回って南へ逃げる。
  // 犀ヶ崖を横断する道は作らない。堂に残る家族は従来どおり南岸から退避する。
  // 見物は史実の断定ではない。焼き討ちの伝承も台本にしない。
  { x: FUSAI.x - 24, z: 66, kinds: ['monk', 'monk', 'farmer', 'woman', 'child'], mode: 'watch',
    route: peopleRoute([[-142, 100], [-148, 140], [-152, 156]]), routeEnd: 'wait' },
  // 見物に出ない家の者も残す。戸口の外で待機し、兵や火が迫ると姿を見せる。
  // 村も町も、家の形にある南の戸口から東へ。城口の軍道には入れない。
  { x: MURA.x + Math.sin(0.2) * 4.1, z: MURA.z + Math.cos(0.2) * 4.1,
    exitHeading: 0.2, kinds: ['farmer', 'woman', 'child'], mode: 'inside',
    route: peopleRoute([[76, 150], [85, 160], [130, 160], [148, 160]]), routeEnd: 'wait' },
  // 東の家も空き家にしない。回した戸口の外から東へ抜け、南隣の家を避ける。
  // 二軒の家族を同じ角へ集めず、六メートル離した枝道へ分ける。里道の線は遊びの復元。
  { x: MURA.x + 10 + Math.sin(0.5) * 3.6, z: MURA.z - 6 + Math.cos(0.5) * 3.6,
    exitHeading: 0.5, kinds: ['farmer', 'woman', 'elder'], mode: 'inside',
    route: peopleRoute([[82, 144], [90, 154], [132, 154], [174, 154]]), routeEnd: 'wait' },
  // 村の家族は北の里道で退避を終え、南の町人の逃げ道を横断しない。
  // 城下の二軒も別の角と待ち場所へ。戸口から出た先で全員を一点へ集めない。
  { x: TOWN.x, z: TOWN.z + 4.1, exitHeading: 0, kinds: ['townsman', 'woman', 'child', 'elder'], mode: 'inside',
    route: peopleRoute([[56, 174], [84, 174], [148, 174]]), routeEnd: 'wait' },
  // 城下の東の家の者は南の戸口から路地へ。見物人の通る北側へ家を突き抜けない。
  { x: TOWN.x + 16, z: TOWN.z + 3.6, exitHeading: 0, kinds: ['merchant', 'townsman', 'woman', 'child'], mode: 'inside',
    route: peopleRoute([[72, 170], [84, 168], [160, 168]]), routeEnd: 'wait' },
  // 北向きの堂の戸口から西へ回り、犀ヶ崖の南岸を離れず退避する。
  { x: FUSAI.x, z: FUSAI.z - 7.4, exitHeading: Math.PI, kinds: ['monk', 'woman', 'elder'], mode: 'inside',
    route: peopleRoute([[-92, 140], [-112, 156], [-152, 168]]), routeEnd: 'wait' },
];
// 終点も地面の内側。逃げ着いた民を消さず、兵や火が迫れば共通の仕組みでさらに逃がす。
// 一度だけ作り、地面の道と草木を除く範囲にも同じ逃げ道を使う。
// 民の道は細い踏み分け道。土の幅と、家族が避け合える草の路肩を分ける。
// 幅は復元上の目安で、軍道の幅や兵の通行は変えない。
const PEOPLE_PATH_WIDTH = 1.4;
const PEOPLE_PATHS = PEOPLE_BANDS.map((b) => {
  const path = [[b.x, b.z], ...b.route.map((p) => [p.x, p.z])];
  path.w = PEOPLE_PATH_WIDTH;
  return path;
});
function peopleLane(x, z, width = 4) {
  for (const path of PEOPLE_PATHS) for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < width) return true;
  }
  return false;
}
const OIWAKE = { x: -56, z: -44 };         // 追分（三方原台地と祝田坂方向へ道が分かれる所）
// 浜松市文化財情報 第九十五号の進軍経路を参考にした縮図。道の細かな線は復元。
// https://www.city.hamamatsu.shizuoka.jp/bunkazai/info/bunkazaijyoho95.html
const FIELD_PATHS = [[[-12, -380], [-10, -200], [0, -60], [6, LINE_Z], ...RETREAT_ROAD, [HAMA.x, HAMA.z]],
  [[6, LINE_Z], [OIWAKE.x, OIWAKE.z], [-100, -110], [-125, -150]]];
// 地面を作る時だけ、草木を除く道と同じ折れ線を土色にする。
function fieldLane(x, z) {
  for (const path of FIELD_PATHS) for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 2) return true;
  }
  return false;
}
// K291『パーツから考える戦国期城郭論』当てる事1・2：城口前の横堀。
// 幅四歩・深さ二歩の薬研形。中央十二歩を土橋として残す（縄張りの寸法は推定）。
function hamaDitch(x, z) {
  const across = Math.min(1, Math.max(0, (Math.abs(x) - 6) / 2), Math.max(0, (28 - Math.abs(x)) / 2));
  return 2 * across * Math.max(0, 1 - Math.abs(z - (HAMA.z - 18)) / 2);
}
// 11/20 クラウド k365-cloud-09（K474 の手本・司令塔「浜松から三方ヶ原の台地へ上る坂道の地形」）：台地の縁（z 84 の段）を上る道に切通しを付ける。
//   道（退く道と同じ筋 RETREAT_ROAD）の幅三歩を掘り下げ、勾配を段の急な所でならし、両脇に掘った土の土手を盛る。
//   道の筋・陣・兵の座標は変えない（掘りは二 m 半まで・土手は一 m ほど・土手の外はそのまま）
const MARCH_CUT = [[10, 56], [12, 82], [14, 104], [14, 118]];
function marchCut(x, z) {
  if (z < 52 || z > 122 || x < -2 || x > 26) return 0;
  let d = 1e9;
  for (let i = 0; i < MARCH_CUT.length - 1; i++) {
    const [ax, az] = MARCH_CUT[i], [bx, bz] = MARCH_CUT[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  if (d > 8) return 0;
  // 段の縁（z 84）の前後で深く、上と下の平らへ向けて浅く
  const along = Math.exp(-(((z - 86) / 14) ** 2));
  const sm = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  const floor = 1 - sm(2.2, 3.6, d);                 // 道の底
  const bank = Math.exp(-(((d - 5) / 1.3) ** 2));    // 掘った土の土手
  return -2.6 * along * floor + 1.1 * (0.4 + 0.6 * along) * bank;
}
function height(x, z) {
  let h = 0.5 * Math.sin(x * 0.02 + 0.3) * Math.cos(z * 0.018) + 0.35 * Math.sin(z * 0.05 + x * 0.03);
  // 殿の持ち場（z=62）のすぐ南から下る。坂を遠くへ置くと持ち場が平野に見える。
  // 11/6 c0814（critic60・八3）：緩すぎて平らな野に見えた。台地の縁らしく、坂の上から二十歩ほどで一段下る。
  h += 9 / (1 + Math.exp((z - 84) / 6));
  h += marchCut(x, z);
  // 台地の備えに急な山を重ねない。遠い北だけ緩く高くする。
  h += Math.max(0, -z - 410) * 0.15;   // K458：魚鱗を 2.5倍の奥へ広げたので、上がり始めを 240→410（信玄の本陣の後ろから）
  // 祝田の坂：台地の北西の端が都田の谷へ下る（武田勢が下りようとしていた坂）
  h -= 7 * sig((-x - 100) / 10) * sig((-z - 130) / 10);
  // 根洗の小高い所
  h += 4 * gauss(x, z, NEARAI.x, NEARAI.z, 180);
  h += demRelief(x, z);
  h -= saiDepth(x, z);
  // 浜松城は台地の東縁。西の曲輪が城口より高い段丘を、縮めた地形で示す。
  // 比高三は遊びの復元値。後世の天守台・石垣の高さには合わせない。
  h += 3 * gauss(x, z, -14, HAMA.z + 16, 700);
  h -= hamaDitch(x, z);
  return h;
}


// 部隊の軽い大軍を、向きのまま前へ（負なら後ろへ）
function adv(b, d, secs, charge) {
  if (b && !b.routedL && b.light) b.light.advance(d, secs, { charge: !!charge });
  // 11/14 iMac十一（K125）：noFake で立てた備の本物の芯（mikataCores）も、列のまま同じだけ前へ（魚鱗の形を崩さず一斉に動き出す）
  const g = b && !b.routedL && b._mkCore && b.real;
  if (g?.count && !g.routed && g.stay) { const f = b.facing || 0; g.order = 'move'; g.dest = { x: g.anchor.x + Math.sin(f) * d, z: g.anchor.z + Math.cos(f) * d }; g.onArrive = (q) => { q.order = 'hold'; }; }
}
// K467：本人の十五歩内に敵が四人以上いれば「押されている」（半秒ごとに数え直す）
function mikataPressed(rt) { return pressedNow(rt); }   // 全戦で一つの判定（speech_clean.js）
const K1886H = !(typeof location !== 'undefined' && /[?&]k1886h=0(&|$)/.test(location.search));
const MK_HOLD_WAIT = '武田が来るまで ここを守れ', MK_HOLD_FIGHT = '迫る武田を槍で突け'; // K472：持ち場に着いた後の札
const TAKEDA_FRONT_IDS = ['yamagata', 'oyamada', 'baba', 'obata', 'katsuyori', 'naito', 'kosaka'];
function mikataAttackGuard(g) {
  if (!g?.count || g.routed || g.retreatOnly || g.order !== 'hold' && g.order !== 'yari') return;
  g.order = 'attack'; g.guard = false; g.seekRange = 120; g.aggro = 16;
}
// 寄せる備から本物へ替わった兵にも同じ下知を渡す。本陣・脇備えは動かさない。
function mikataAdvanceGuards(rt) {
  const F = rt.flags;
  if (!F.step || F.ending || rt.over || F.step === 1 && rt.t - F.stepT < 12) return;
  for (const id of TAKEDA_FRONT_IDS) {
    const b = F.bT[id], A = b?.light?.army;
    if (!b || A?.rout || b.routedL) continue;
    // fieldButai が出す実兵は遠景の wk ではなく備の real に入る。
    // 遠景だけを動かす下知では、近づいて出た組が hold のまま残る。
    if (!b._mkCore) mikataAttackGuard(b.real);   // 本物の芯は adv で列のまま進み、18m 内で斬り合う（engageNear）
    if (A?.wk?.groups) for (const g of A.wk.groups) mikataAttackGuard(g);
  }
}
// 12/04 kaito 三方ヶ原「徳川の兵がほとんどいない。武田は最初ずっと遠くにいて来ず、後半にやっと来た」（描かずの数：開戦30秒に本人の150m 内の武田 11人・天王寺 118人）：
//   出陣の段（家康の法螺・開戦十七秒）から武田の前七備が列のまま歩み出し、物見と持ち場へ戻る間に台地を押し寄せて来るのが見える。
//   歩む分は最初の寄せ（takedaMove 'first'）の道のりから引くので、寄せの着く所は前のまま。?k1204tk=0 で前
const K1204TK = !(typeof location !== 'undefined' && /[?&]k1204tk=0\b/.test(location.search));
function takedaCreep(rt) {
  const F = rt.flags;
  if (!K1204TK || F.tkCreepD || F.step >= 1 || F.ending) return;
  const d = 28 * TK_W;   // 七十m を七十五秒で（歩みは秒あたり〇・九m＝列を崩さず迫る。先鋒は平手の列の二十m 余り先まで）
  F.tkCreepD = d; F.tkCreepT = rt.t;
  for (const id of TAKEDA_FRONT_IDS) adv(F.bT?.[id], d, 75);
  rt.after(6, () => { if (!F.ending && !rt.over && F.step < 1) rt.say('物見', '武田の魚鱗が動いた！　台地の上を進んで来るぞ！', 3.2); });
}
// 武田の頭（F7）：始めに決めた手（F.tPlan）で、どの備から前へ出すかを変える
function takedaMove(rt, stage) {
  const F = rt.flags, T = F.bT, P = F.tPlan;
  // 12/04 kaito（始まりから押し寄せる）：出陣の段で先に歩んだ分（takedaCreep）は、最初の寄せの道のりから引く（列を越えて出過ぎない）
  const pre = stage === 'first' && F.tkCreepD ? F.tkCreepD * Math.min(1, (rt.t - F.tkCreepT) / 75) : 0;   // 歩みかけの分だけ（遠景の備は今の所から進む）
  const distance = (stage === 'first' ? 34 : 26) * TK_W - pre, seconds = stage === 'first' ? 50 : 30;   // K458：広げた間の分だけ前へ（歩みは秒あたり1.7〜2.2m）
  // 前七備は同じ歩みで、先鋒・二陣・三陣の間を保つ。旗本と脇備えは本陣に残る。
  for (const id of TAKEDA_FRONT_IDS) adv(T[id], distance, seconds, stage === 'crash');
  // 本物の芯（mikataCores）の行き先は始めの持ち場から測るので、引いた分を足し戻す（芯の着く所は前のまま）
  if (pre) for (const id of TAKEDA_FRONT_IDS) { const b = T[id], g = b && !b.routedL && b._mkCore && b.real; if (g?.count && g.order === 'move' && g.anchor) { const f = b.facing || 0; g.dest = { x: g.anchor.x + Math.sin(f) * (distance + pre), z: g.anchor.z + Math.cos(f) * (distance + pre) }; } }
  if (stage !== 'first') return;
  enemyRush(1);   // K467 寄せの始まりの音（cloud-28）：武田の陣太鼓の早打ちと、迫る鬨の声
  // K467（11/20 kaito「十人ほどしか来ない。天王寺の真田・毛利の時のように一気に大勢で来る」）：先手と同じ時に、
  //   真後ろの先鋒（小山田）と第二陣の中（内藤）の本物の芯も列を解いて平手の列へ駆け込む。前の三つの備がまとめて寄せ、地図でも魚鱗の頭が前へ出る。
  for (const id of ['oyamada', 'naito']) {
    const b = T[id], g = b && !b.routedL && b._mkCore && b.real;
    if (!g?.count || g.routed) continue;
    if (b.light) b.light.moveTo(HIRATE_POST.x, LINE_Z - 10, 30);
    g.stay = false; g._far = false; g.order = 'attack'; g.guard = false; g.seekRange = 140; g.aggro = 18; g.allOutRun = true; g.onArrive = null;
  }
  // 布陣の表が立てた武田の太い塊（後備え・脇備え。四十四人ずつ）のうち、本人に近い三つも同じ時に平手の列へ走り込む（天王寺の charge と同じ形：
  //   持ち場を列の前に移し、走って寄せ、目の前の者と斬り合う）。合わせて百数十人が一度に来る。遠くの塊は持ち場に残り、魚鱗の形を地図に残す。
  // 11/28 K467 kaito2 毎時：携帯の布陣の塊は四〜十人で、下の十二人以上の選びに一つも掛からず寄せが無かった（iPhone の真似・描かず：押し返せの段の本人30m 内 0〜1）。
  //   携帯は共通の chargeWithRoom（遠い本物を退かせて空きを作り、武田の近い行を厚く立てて走り込ませる）で寄せる
  if (isTouch) chargeWithRoom(rt, { x: HIRATE_POST.x, z: LINE_Z - 6 }, { sound: false, room: 120, n: 5, chScale: 0.4, chMax: 18 });
  const me = rt.player?.u?.pos || HIRATE_POST;
  const blocks = isTouch ? [] : rt.army.groups.filter((g) => g._fjR && g.team !== 0 && g.count >= 12 && !g.routed && !g.hidden && !g._charge)
    .map((g) => ({ g, d: Math.hypot(g.center().x - me.x, g.center().z - me.z) })).filter((q) => q.d < 220).sort((a, b) => a.d - b.d).slice(0, 3);
  blocks.forEach(({ g }, i) => {
    const at = { x: HIRATE_POST.x + (i - 1) * 12, z: LINE_Z - 6 };
    g._chA = 7; g.allOutRun = true; g.order = 'hold'; g._charge = true; g.stay = true; g.dest = null; g.path = null; g.focus = null;
    g.anchor = at; g.aggro = 7; g.seekRange = 11; g.morale = 100; g._far = false; g.marching = false;
  });
  // K467 の騎馬（cloud-32）：三つの塊の騎馬武者だけは一つにまとめ、徒の列より先に平手の列へ駆け込ませる（mass_charge.js cavalryVanguard）
  cavalryVanguard(rt, blocks.map((q) => q.g), { x: HIRATE_POST.x, z: LINE_Z - 6 }, { name: '武田の騎馬武者' });
  if (P === 'hidari') {
    for (const id of ['baba', 'katsuyori']) {
      const b = T[id]; if (!b || b.routedL) continue;
      b.light.moveTo(b.pos.x - 14, b.pos.z + distance, seconds);
    }
    rt.after(9, () => rt.say('物見', '馬場と勝頼の旗が動いた！　横から寄せるぞ！', 4));
  } else if (P === 'migi') {
    const b = T.yamagata;
    if (!b.routedL) b.light.moveTo(b.pos.x + 14, b.pos.z + distance, seconds);
    rt.after(9, () => rt.say('物見', '武田の右に赤い旗！　列をそろえて来るぞ！', 3.5));
  } else rt.after(9, () => rt.say('物見', '正面に武田の大軍！　槍列を保て！', 3.5));
}
// 崩れた備は崖の手前で東の道へ寄り、浜松へ退く。
function allyFall(rt, b) {
  if (!b || b.routedL || b.fallen) return;
  b.fallen = true;
  // 11/14 iMac十一（K125「背を向けていいのは退く下知の時だけ」）：鶴翼の備の本物の芯は、退く下知が出た時だけ崖の東の道から浜松へ退く
  const g = b._mkCore && b.real;
  if (g?.count) { g.stay = false; g._far = false; g.retreatOnly = true; g.order = 'path'; g.path = [[14, 104], [HAMA.x + 6, HAMA.z - 6]]; g.pathIdx = 0; g.onArrive = (q) => { q.order = 'hold'; }; }
  if (!b.light) return;
  const secs = Math.max(8, Math.hypot(14 - b.pos.x, 104 - b.pos.z) / 2.4);
  b.light.moveTo(14, 104, secs);
  rt.after(secs, () => { if (!rt.over && !b.routedL) b.light.moveTo(HAMA.x, HAMA.z - 4, 30); });
}

// 苦しい戦：生き延びた事そのものを手柄にする（残った体力と、生き残った組の者の割合で）
function survival(rt, label) {
  const u = rt.player.u, sq = rt.squad || [];
  let survived = 0, returned = 0, ready = 0;
  for (const q of sq) {
    if (!q.alive) continue;
    survived++;
    // 生存していても城外・退場済みなら、帰着した人数には混ぜない。
    // 城口と囲いの内側だけを数え、傷ついて戻った者も帰着に含める。
    if (q.gone || Math.abs(q.pos.x - HAMA.x) >= 22 || q.pos.z <= HAMA.z - 10 || q.pos.z >= HAMA.z + 22) continue;
    returned++;
    if (!q.woundOut && !q.rearWound && !q.fleeing) ready++;
  }
  const hpK = Math.max(0, u.hp / u.maxHp), sqK = sq.length ? survived / sq.length : 1;
  const pts = Math.round(10 + hpK * 10 + sqK * 15);
  rt.award((t) => t.side.push(`${label}（組の生存 ${survived}／${sq.length}人）`), label);
  // 戻った人数の字は画面に出さない（五1）。結果の札の行に残す。
  rt.award((t) => { t.special = { label, pts: Math.max(t.special ? t.special.pts : 0, pts) }; }, `${label}・特別戦功 ${Math.max(rt.tracker.special?.pts || 0, pts)}点`);
}

// 三河物語・甲陽軍鑑に伝わる陣名。各備の人数と細かな位置は遊びの復元。
// 右・前は本陣から敵へ向いた時の向き。旗は既存の家の旗を使う。
const TAKEDA_JIN = {
  name: '魚鱗', team: 1, honjin: { x: 0, z: TAKEDA_HQ_Z }, facing: 0,
  head: (rt) => rt.flags.campB?.general,
  sonae: [
    // 各備の人数の和は布陣図・army_scale と同じ二万七千（11/6 時代考証：前は三万二千になっていた）。
    ['yamagata', '第二陣右翼', '山県昌景', 3500, 300 / 16, TAKEDA_SECOND, 'akazonae'],
    ['oyamada', '先鋒', '小山田信茂', 2000, 0, OYAMADA_FRONT, 'takeda'],
    // 孫子の旗（furin）は信玄の本陣だけ。三陣の備は花菱の旗（11/5 時代考証）。
    ['baba', '第三陣左翼', '馬場信春', 3000, -350 / 16, TAKEDA_THIRD, 'takeda', 'naito'],
    ['obata', '第二陣左翼', '小幡信貞', 2500, -450 / 16, TAKEDA_SECOND, 'takeda', 'oyamada'],
    ['katsuyori', '第三陣右翼', '武田勝頼', 2500, 300 / 16, TAKEDA_THIRD, 'takeda', 'yamagata'],
    ['naito', '第二陣中翼', '内藤昌豊', 2500, -250 / 16, TAKEDA_SECOND, '内藤の胴赤', 'oyamada'],
    // 紙（battle_events_1101 13）の必須の人物。三陣の中ほど（位置と人数は遊びの復元）
    ['kosaka', '第三陣中翼', '高坂昌信', 2000, -50 / 16, TAKEDA_THIRD, 'takeda', 'naito'],
    ['nobutoyo', '旗本衆', '武田信豊（典厩）', 2000, -16, 5 * TK_W, 'takeda'],
    ['anayama', '旗本衆', '穴山信君', 1500, 16, 5 * TK_W, 'takeda'],
    ['nobukado', '本陣左脇備え', '武田信廉（逍遥軒）', 1500, -36, 5 * TK_W, 'takeda'],
    ['hatamoto', '本陣右脇備え', '武田の旗本', 1500, 36, 5 * TK_W, 'takeda'],
    ['shingen', '本陣', '武田信玄', 2500, 0, 0, 'takeda'],
  ].map(([id, role, general, soldiers, right, front, flag, relief]) => ({
    id, role, general, soldiers, at: { right: right * TK_W, front }, flag, mon: 'takeda', relief,
    bind: (rt) => rt.flags.bT?.[id],
  })),
};
const TOKUGAWA_JIN = {
  name: '鶴翼', team: 0, honjin: { x: 0, z: 0 }, facing: Math.PI,
  sonae: [
    // 鶴翼：両の翼の端ほど敵へ前に出る（一列に並べない。11/5 時代考証）。平手・佐久間・水野の持ち場は動かさない。
    // 11/20 K365 クラウド38：石川数正の備は石川家の笹竜胆（数正の家＝松本藩主石川家の紋・松本城の歴代の家紋の解説。出所 docs/evidence_now/kamon_1120）
    ['ishikawa', '左翼', '石川数正', 1200, 550 / 16, -LINE_Z + 10, 'sashi:sasarindo:#ece6d6:#201f1c'],
    // 先鋒は榊原康政（幻冬舎の配置図の記述。11/6 時代考証：前は先鋒が無く、鶴翼の真ん中が空いていた）。
    ['sakakibara', '先鋒', '榊原康政', 800, 1, -LINE_Z + 7, 'tokugawa'],
    ['honda', '左翼', '本多忠勝', 1000, 400 / 16, -LINE_Z + 6, 'tokugawa'],
    ['matsudaira', '左翼', '松平家忠', 1000, 280 / 16, -LINE_Z + 3, 'tokugawa'],
    ['ogasawara', '左翼', '小笠原長忠', 1000, 125 / 16, -LINE_Z, 'tokugawa'],
    ['sakai', '右翼', '酒井忠次', 1500, -500 / 16, -LINE_Z + 4, 'tokugawa'],
    ['sakuma', '織田の加勢', '佐久間信盛', 1000, -150 / 16, -LINE_Z, 'oda'],
    ['hirate', '織田の加勢', '平手汎秀', 1000, -260 / 16, -LINE_Z, 'oda'],
    ['takigawa', '織田の加勢', '水野信元', 1000, -TAKIGAWA_X, -LINE_Z, 'oda'],
    ['ieyasu', '本陣', '徳川家康', 1500, 0, -IE_HQ_Z, 'tokugawa'],
  ].map(([id, role, general, soldiers, right, front, flag]) => ({
    id, role, general, soldiers, at: { right, front }, flag, mon: flag,
    bindOnly: ['ogasawara', 'sakuma', 'hirate', 'takigawa'].includes(id),
    bind: (rt) => rt.flags.bA?.[id],
  })),
};

// ---- 稲生の型（inou-standard）：守る持ち場・最寄りの残敵・赤備えの大将・退く道を、毎回いまの戦場から決める ----
// 11/7 critic60（九2・三2）：赤備えを受ける持ち場は「右の森の際」。根洗の松の小高い所の南、右の森（x=80 の林）の手前。
//   前は平手の持ち場のすぐ北で、赤備えは正面の北から来て、森の際へも行かずに次の目標へ進んでいた。
const PIKE_POST = { x: 46, z: -22 };
const AKA_FROM = { x: 82, z: -50 };              // 赤備えは右の森の奥で馬を揃え、森の際から駆け出す
const FLANK_POST = { x: 46, z: -44 };
// 今の段が守る所（null は退く段）。
function mikataPost(rt) {
  const F = rt.flags;
  if (!rt.player || F.ending || F.step >= 3) return null;
  if (F.mkScout) return F.mkScout;   // 出陣の段：根洗の松の物見
  // 坂へ移る二段だけが移動。殿の下知を聞く間も坂の持ち場を保つ。
  if (F.dpOn && F.dpB) return F.dp?.cur?.s?.kind === 'hold' ? F.dp.cur.at : null;
  if (F.dpOn) return F.dp?.cur?.at || HIRATE_POST;
  return F.step === 2 ? F.mkFlank ? FLANK_POST : PIKE_POST : HIRATE_POST;
}
function mikataPostRadius(rt) {
  const F = rt.flags;
  if (F.dpOn) return F.dp?.cur?.botRadius || 8;
  return F.step === 2 ? 5 : 8;
}
// 持ち場へ寄せる一番近い残りの敵。半秒ごとに選び直し、毎コマ全員を見ない。
const mikataFoeOk = (u, team) => u?.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget &&
  !u.isStruct && !u.civ && u.team !== team && u.team <= 1 && u.group && !u.group.routed && !u.group.noAI && u.type !== 'dummy';
function mikataNearestFoe(rt) {
  const F = rt.flags, me = rt.player.u, post = mikataPost(rt);
  if (!post) return null;
  if (rt.t < (F.mkFoeAt || 0) && (F.mkFoe === null || mikataFoeOk(F.mkFoe, me.team))) return F.mkFoe;
  F.mkFoeAt = rt.t + .5;
  let best = null, bd = Infinity;
  for (const u of rt.army.units) {
    if (!mikataFoeOk(u, me.team) || Math.hypot(u.pos.x - post.x, u.pos.z - post.z) > 34) continue;
    const d = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2;
    if (d < bd) { bd = d; best = u; }
  }
  return (F.mkFoe = best);
}
// 赤備えを率いる山県昌景。寄せてきた間だけ名・命の棒・大きな▼を付ける。
function mikataCommander(rt) {
  const F = rt.flags, u = F.yamaU;
  if (!rt.player || F.step !== 2 || F.dpOn || F.ending || rt.over || !mikataFoeOk(u, rt.player.u.team)) return null;
  return Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 45 ? u : null;
}

// 遠景：本陣の奥に翼を前へ張った武田の旗の列と、南の浜松の方角に霞む低い丘。
// 幟は一本ずつ置かず、竿と布を二つの形へまとめる（当たりも兵も持たない）。丘は霧の色に寄せた低い起伏。
// 旗の数・列の形・丘の位置は遠景の補いで、史料にある布陣や地形の復元ではない。
// 旗の列の下の低い丘（10/28 採点「奥の丘に武田の赤い旗の列」：旗が平らな地平に浮いて見えた）。
// 旗の列に沿って半楕円の起伏を連ね、旗はその背に立てる。遠景の補いで、地形の復元ではない。
const FLAG_RIDGE = [];
for (let i = -6; i <= 6; i++) {
  const t = i / 6, x = t * 126 + Math.sin(i * 2.7) * 6;
  FLAG_RIDGE.push([x, TAKEDA_HQ_Z - 30 + 44 * Math.abs(t) ** 1.5, 26 + (i * 13 % 3) * 4, 5.5 + (i * 7 % 4) * 1.2, 20]);
}
function flagRidgeY(x, z) {
  let y = 0;
  for (const [cx, cz, sx, sy, sz] of FLAG_RIDGE) { const d = 1 - ((x - cx) / sx) ** 2 - ((z - cz) / sz) ** 2; if (d > 0) y = Math.max(y, sy * Math.sqrt(d)); }
  return y;
}
// 形の上下で頂点の色を明るく・暗くする（遠景の木立に光の向きを付ける。設営時だけ）。
function shadeY(g, lo, hi) {
  g.computeBoundingBox(); const b = g.boundingBox, P = g.attributes.position, col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const t = (P.getY(i) - b.min.y) / Math.max(1e-3, b.max.y - b.min.y), v = lo + (hi - lo) * t; col[i * 3] = v; col[i * 3 + 1] = v * .99; col[i * 3 + 2] = v * .96; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
// 11/14 iMac十一（K125「武田が少なすぎ・徳川は鶴翼、武田は魚鱗」）：noFake では陣立ての備（F.bA・F.bT）の軽い兵が空の入れ物で、
//   鶴翼と魚鱗の名のある備が野に一人も立たなかった（描かずの snap で 石川・本多・酒井・山県・馬場・内藤…の備が0人、
//   武田は本陣の前に先手が一組だけ）。各備の持ち場に本物の芯（将と兵。パソコン4・携帯3。11/14 司令塔：本物の合計を約290以下に）を立て、鶴翼と魚鱗の形を野に描く。
//   上限の刈り込み（depth_reserve.js の frontFill・depthReserve）で遠い芯が外れて将が一人で立たないよう keepReal（設楽原と同じ）。
function mikataCores(...a) { return drainSteps(mikataCoresK(...a)); }
function* mikataCoresK(rt) {
  const F = rt.flags, W = rt.world;
  if (!noFakeOn(W.def || rt.def)) return;
  // 11/14 K292・K297（iMac 係一・司令塔の決め「備の数を減らして一つを大きく」）：十六の備に三〜四人ずつでは点が散るだけ。
  //   本物の数は同じ（パソコン64・携帯48）のまま、布陣図の主な八備（先鋒・第二陣・第三陣の両翼／鶴翼の両端と右翼）に兵数の比で集め、太い塊にする。
  //   小幡・高坂・旗本衆・脇備え・榊原・松平は軽い名目の備のまま（本陣の旗本は camp が受け持つ）。
  const MAIN = { yamagata: 1, oyamada: 1, baba: 1, naito: 1, katsuyori: 1, ishikawa: 1, honda: 1, sakai: 1 };
  const per = isTouch ? 3 : 4;
  for (const [plan, B] of [[TOKUGAWA_JIN, F.bA], [TAKEDA_JIN, F.bT]]) {
    yield 1; const live = plan.sonae.filter((s) => B && B[s.id] && !s.bindOnly);
    const main = live.filter((s) => MAIN[s.id]);
    const budget = live.length * per, sum = main.reduce((v, s) => v + s.soldiers, 0) || 1;
    for (const s of main) {
    const b = B[s.id];
    if (b.realCount()) continue;
    try { b.growReal(Math.max(per, Math.round(budget * s.soldiers / sum))); } catch (e) { continue; }
    const g = b.real; if (!g?.count) continue;
    b._mkCore = true;
    g.stay = true; g._far = true; g.order = 'hold'; g.formation = 'line'; g.facing = plan.facing; g.noRout = true;
    for (const u of g.units) u.keepReal = true;
    }
  }
}
// noFake の戦の武田の遠い六つの備を本物で作る（一組 携帯6・パソコン12。持ち場で待ち、敵が18m 内に来れば engageNear で斬り合う）
function farTakedaTick(rt) {
  const L = rt.flags._farTk;
  if (!L || !rt._tpl?.E || !rt._tpl?.A) return;
  rt.flags._farTk = null;
  // 11/14 iMac十一：realFromLight は同じ名の備を一つしか作らない（K287）。六つとも同じ名で、一つしか立っていなかった → 備ごとに名を分ける。
  //   遠い備は上限の刈り込みで外さない（keepReal。外れると信玄の本陣の両脇が空になる）
  L.forEach((o, i) => {
    let g = null;
    try { g = realFromLight(rt, o, enemyGroup, allyGroup, isTouch ? 0.18 : 0.36, isTouch ? 6 : 12, '武田の備' + '一二三四五六'[i]); } catch (e) { /* 次へ */ }
    if (g) for (const u of g.units || []) u.keepReal = true;
  });
}
function mkFarFlagsAndHills(rt) {
  const W = rt.world;
  // 丘の背の赤い旗の列は、兵の体の無い・光も霧も受けない板の旗だった（10/30 点付け「遠い軍が絵」）。
  // 旗の板を外し、軽い大軍（立体の人と背旗。army_batch.js）の備を丘の手前に連ねる。描く束は戦全体の物を使い回し、旗の三つの束が減る。
  // 本陣の前は空け、両脇へ弓なりに張り出す。数と線は遠景の補いで、史料の陣立ての復元ではない。
  for (const t of [-1, -2 / 3, -1 / 3, 1 / 3, 2 / 3, 1]) {
    const x = t * 105, z = TAKEDA_HQ_Z - 10 + 40 * Math.abs(t) ** 1.5;
    const o = { x, z, w: 16, d: 6, count: 34, team: 1, armor: AR.takeda, flag: Math.abs(t) > .5 ? "akazonae" : "takeda", facing: 0, flagRate: MIKATA_FLAG_RATE, seed: 15780 + Math.round(t * 9), host: false };
    // 11/14 クラウドせ（K125「武田が少なすぎ」・K285「本物の兵しか映さない」）：noFake ではこの六つの備が空の入れ物になり、
    //   本人の始めの北の野に武田が一人も見えなかった（gate4 の写真）。本物の備として信玄の本陣の両脇に置く（装束が覚えられてから farTakedaTick で作る）
    // 11/14 iMac十一（司令塔「本物を約290以下に」）：魚鱗の両脇は備の芯（mikataCores）と布陣の表の外の鱗が受け持つので、noFake ではこの六備を立てない
    if (noFakeOn(W.def || rt.def)) continue;
    const g = W.addDistantArmy(o);
    if (g?.army) g.army.noWake = true;
  }
  // 浜松の方角（南）の低い丘。地図の南の端の外に、霧に溶ける色で四つ並べる。南の坂を下って退く時に、城の後ろに見える。
  const hills = [];
  for (const [x, z, sx, sy, sz] of [[-140, 205, 70, 13, 24], [-30, 212, 90, 18, 26], [85, 205, 80, 15, 24], [175, 198, 60, 11, 20]]) {
    const s = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    s.scale(sx, sy, sz); s.translate(x, W.heightAt(Math.max(-190, Math.min(190, x)), Math.min(190, z)) - 3, z);
    hills.push(s);
  }
  const hm = new THREE.Mesh(mergeGeometries(hills), new THREE.MeshLambertMaterial({ color: 0x3e4452 }));
  // 旗の列の下の丘は枯れ野の暗い茶（霧の色に溶け切らず、旗の足元に地の線を引く）。一つの束で描く。
  const ridge = [];
  for (const [x, z, sx, sy, sz] of FLAG_RIDGE) {
    const s = new THREE.SphereGeometry(1, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    s.scale(sx, sy, sz); s.translate(x, W.heightAt(x, z) - .2, z); ridge.push(s);
  }
  const rm = new THREE.Mesh(mergeGeometries(ridge), new THREE.MeshLambertMaterial({ color: 0x4e4637 }));
  for (const g of ridge) g.dispose();
  rm.receiveShadow = true;
  for (const g of hills) g.dispose();
  // 11/20 K461：旗の列の下の丘は旗の板の頃の物。noFake では旗が本物の兵の備になり、丘だけが信玄の本陣の後ろに黒い山として残っていた。立てない。
  if (noFakeOn(W.def || rt.def)) rm.visible = false;
  rt.scene.add(hm, rm);
  // 旗の列の向こうの台地に、松と雑木の疎らな木立を影絵で連ねる（空と丘の間が一枚の紫に見えた）。
  // 三方ヶ原の台地の松林の補いで、木の場所の復元ではない。幹と梢を一つの束・一つの材質で描く（夕霞で消えないよう霧を掛けず、霞んだ青黒で塗る）。
  const trees = [], k2 = k2Can(W) ? { matsu: [], broad: [] } : null;   // 01/01 T5：共通の木（?k2ki=1）
  for (let i = -44; i <= 44; i++) {
    const t = i / 44, r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    if (r < .22) continue;   // 所々を空けて、並木の列に見せない
    const x = t * 175 + (r - .5) * 6, z = TAKEDA_HQ_Z - 44 - r * 16 + 44 * Math.abs(t) ** 1.5;
    const y = W.heightAt(Math.max(-190, Math.min(190, x)), Math.max(-190, z)) + (noFakeOn(W.def || rt.def) ? 0 : flagRidgeY(x, z)) - .4;
    const h = 9 + r * 8, pine = r > .5;
    if (k2) { k2[pine ? 'matsu' : 'broad'].push([x, y, z, h]); continue; }
    // 幹は少し曲げ、梢は円錐でなく、凸凹の葉の塊を幾つか寄せる（松は横に張る段の塊、雑木は丸い塊の寄り合い）。
    // 塊の上は空の明るみ、下は陰の暗さを頂点の色で付ける（一色の黒い影絵の円錐にしない。10/29 点付け）。
    const lean = (r - .5) * .5;
    const trunk = new THREE.CylinderGeometry(.16, .32, h * .62, 5); trunk.rotateZ(lean * .25); trunk.translate(x + lean * h * .08, y + h * .3, z);
    trees.push(shadeY(trunk, .55, .55));
    // 11/8 critic60 八1：松の梢が平たい円盤を積んだ切り抜きに見えた。段ごとの塊を二つ三つの房に割り、厚みを増やす
    const n = pine ? 6 + (i & 1) : 4;
    for (let k = 0; k < n; k++) {
      const u = Math.abs(Math.sin((i + 50) * 7.7 + k * 3.3)) % 1, v = Math.abs(Math.sin((i + 50) * 3.1 + k * 9.1)) % 1;
      const w = (pine ? 1.9 - (k >> 1) * .3 : 2.2) * (.75 + u * .5);
      const c = new THREE.IcosahedronGeometry(1, 1), P = c.attributes.position;
      for (let j = 0; j < P.count; j++) {
        const px = P.getX(j), py = P.getY(j), pz = P.getZ(j), nz = 1 + Math.sin(px * 5.1 + py * 3.7 + pz * 4.3 + i + k) * .34;
        P.setXYZ(j, px * nz, py * nz, pz * nz);
      }
      if (pine) c.scale(w * 1.05, w * .62, w * .9); else c.scale(w, w * .8, w);
      const cy = pine ? h * (.6 + (k >> 1) * .14 + v * .05) : h * (.66 + v * .2);
      c.translate(x + lean * h * .1 + (pine ? ((k & 1) ? 1 : -1) * (.9 + u * 1.2) : (u - .5) * 3), y + cy, z + (v - .5) * (pine ? 2.6 : 2));
      trees.push(shadeY(c, .72, 1.08));
    }
  }
  if (k2) for (const k in k2) k2Plant(W, k, k2[k], 420);
  if (trees.length) {
    // 11/6 c0814（critic60・八1）：光も霧も受けない一色の板は、黒い円盤を重ねた切り抜きの木に見えた。光と夕霞を受ける材質へ。
    const tm = new THREE.Mesh(mergeGeometries(trees.map((g) => g.index ? g.toNonIndexed() : g)), new THREE.MeshLambertMaterial({ color: 0x5b5a44, vertexColors: true }));
    for (const g of trees) g.dispose();
    rt.scene.add(tm);
  }
}

// 徳川・織田の鶴翼の両翼（10/29 点付け「徳川・織田の旗の列が無い」）。
// 兵の体の無い置き幟の列は宙に旗だけ浮いて見えた（10/29 夜）。旗は兵が背負う物だけにし、兵の居ない背の列は外す。
// 両翼の先は軽い大軍（立体の人・背旗。army_batch.js）で前へ張り出させる。本人から四十四m の内は描かれないので、五十m より先に置く。数と線は遊びの補いで、史料の陣立ての復元ではない。
// 本物の兵は増やさない。武田の寄せや退く道へ重ならないよう、退く段で南へ下げる。
function mikataAllyBannerRows(rt) {
  const W = rt.world, F = rt.flags;
  F.wings = [];
  for (const [x, z, w, n, kind, seed] of [
    [-14, -50, 9, 46, 'tokugawa', 15751], [-26, -64, 9, 40, 'tokugawa', 15752],   // 左翼（石川・本多の先）
    [54, -52, 8, 40, 'oda', 15753], [64, -66, 9, 44, 'tokugawa', 15754],         // 右翼（水野・佐久間と酒井の先）
  ]) {
    const g = W.addDistantArmy({ x, z, w, d: 5, count: n, facing: Math.PI, armor: AR[kind], flag: kind, mon: kind, flagRate: MIKATA_FLAG_RATE, seed, host: false });
    if (!g?.army) continue;
    g.army.team = 0; g.army.noWake = true;
    g.userData.wingX = x;
    F.wings.push(g);
  }
}

// 徳川の幟・指物は共通の染めだと青緑の帯になり、青い味方に見えた（10/29 夜）。
// この戦の間だけ本の葵三連・白桔梗を共通の棚へ置き、戦の終わりに元へ戻す。
function mikataPlainTokugawa(rt) {
  const cache = sharedFlagResources(), saved = [];
  for (const kind of ['tokugawa', 'akazonae']) for (const nob of [false, true]) for (const enemy of [false, true]) {
    const key = (nob ? 'nobori_' + kind : kind) + (enemy ? '|e' : '');
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512;
    const g = cv.getContext('2d');
    // K291『家紋・旗・馬印FILE』068・097：家康は葵三連、山県は赤地に白桔梗。
    if (kind === 'tokugawa') drawMon(g, kind, 256, 512, true, nob);
    else {
      g.fillStyle = '#8e2a1e'; g.fillRect(0, 0, 256, 512);
      g.save(); g.translate(nob ? 138 : 128, 164); g.fillStyle = '#efe6d2';
      for (let i = 0; i < 5; i++) {
        g.rotate(Math.PI * 2 / 5);
        g.beginPath(); g.moveTo(0, 5); g.lineTo(-35, -35); g.lineTo(-25, -70);
        g.lineTo(0, -88); g.lineTo(25, -70); g.lineTo(35, -35); g.closePath(); g.fill();
      }
      g.restore();
    }
    // 日焼けの褪せと裾の土の汚れ（真っ白な紙に見せない）
    const sun = g.createLinearGradient(0, 0, 0, 280); sun.addColorStop(0, 'rgba(200,196,184,.18)'); sun.addColorStop(1, 'rgba(200,196,184,0)');
    g.fillStyle = sun; g.fillRect(0, 0, 256, 280);
    const mud = g.createLinearGradient(0, 300, 0, 512); mud.addColorStop(0, 'rgba(90,72,46,0)'); mud.addColorStop(1, 'rgba(90,72,46,.34)');
    g.fillStyle = mud; g.fillRect(0, 300, 256, 212);
    if (enemy) { g.strokeStyle = '#c8261b'; g.lineWidth = 22; g.strokeRect(11, 11, 234, 490); }
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; t.userData.mon = kind;
    saved.push([key, cache.get(key), t]); cache.set(key, t);
  }
  const dispose = rt.dispose;
  rt.dispose = function (...args) {
    for (const [key, old, t] of saved) { if (cache.get(key) === t) { if (old) cache.set(key, old); else cache.delete(key); } t.dispose(); }
    return dispose.apply(this, args);
  };
}

// 11/6 fix61（kaito 九1・十1）：右上の目標①〜⑤の進み。段の流れ（F.step・b_depth の段）で次へ移り、戻らない。
//   本人がその場で務めた時だけ✓（敵が寄せている間に持ち場に居た時間か、その段で敵を討ったか）。✓は段が済んだ時に付け、
//   務めずに段が過ぎた物は✕で沈める。①は持ち場に着いた時、⑤は城の口に着いた時。
// 15分の構成（11/8 夜）：①物見 ②持ち場へ ③先手と後詰（鶴翼の端の崩れも） ④赤備え ⑤平手の最期 ⑥坂の殿 ⑦城へ退く
const MK_GOAL_HOLD = [0, 0, 20, 8, 15, 0, 0, 12, 0];
function mikataGroupContact(g, u, r) {
  if (!g || g.routed) return false;
  for (const q of g.units) if (mikataFoeOk(q, u.team) &&
    Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z) < r) return true;
  return false;
}
// 接敵した履歴だけで守備の手柄を増やさない。寄せが尽きた後は、本人が
// 実際に迎えた組を退けており、次の波も無い時だけ持ち場の守備を数える。
function mikataHoldContact(C, u) {
  if (C?.s?.kind !== 'hold') return false;
  let remaining = false;
  for (const g of C.groups || []) {
    if (g.routed) continue;
    for (const q of g.units) if (mikataFoeOk(q, u.team)) {
      remaining = true;
      if (Math.hypot(q.pos.x - C.at.x, q.pos.z - C.at.z) < C.botRadius + 8 &&
          Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z) < 22) return true;
    }
  }
  return !!C.metEnemy && !remaining && C.waves?.length === 0;
}
// 12/25 任務は本人がやらないと進まない（kaito 12/06）：持ち場に立つだけ・味方が討つだけで「果たした」・✓・褒美・早仕舞いになっていた。
//   数え方は枝 jpjoy/nin-honnin（k1211_jibun の討つ段）と同じ：この段で本人が討つ・当てる（刃は onPlayerHit、矢玉は傷が入った時）・
//   持ち場の近くで六秒振る（構える）・相手が尽きた持ち場で一度でも振る。守った秒（inT）の数えと刻限は変えない。?k1225mt=0 で前
const MK_OWN = !/[?&]k1225mt=0\b/.test(globalThis.location?.search || '');
const mikataMark = (rt) => ({ k0: rt.stats?.kills || 0, hit0: rt.flags.mkStruck || 0, act: 0 });
const K1756K79 = !/[?&]k1756k79=0/.test(globalThis.location?.search || ''), NIRETSU = '平手の二の列で武田を防げ';
// K1756-79：本陣の陣幕（x±8・z20〜32、口は北の z=32 の x±3.5）の内から北の行き先へ真っすぐ向くと東の幕に当たり、第二線へ寄れず 600 秒止まった。
//   内にいて行き先が幕より北の時だけ、口を通る点を指す（本人の印と遊び手の二つがここを通る・?k1756camp=0 で前）
const K1756CAMP = !/[?&]k1756camp=0/.test(globalThis.location?.search || ''), CAMP_OUT = { x: 0, z: 0 };
function mikataCampOut(me, tx, tz) {
  if (!K1756CAMP || tz <= HONJIN.z + 7 || Math.abs(me.x - HONJIN.x) >= 8 || me.z <= HONJIN.z - 6 || me.z >= HONJIN.z + 6.4) return null;
  const side = Math.abs(me.x - HONJIN.x) > 2.5 && me.z > HONJIN.z + 1;   // 角の近くは先に真ん中へ寄る
  CAMP_OUT.x = HONJIN.x + (side ? Math.sign(me.x - HONJIN.x) * 1.5 : 0); CAMP_OUT.z = HONJIN.z + (side ? 2 : 9);
  return CAMP_OUT;
}
function mikataPinOut(me, q) { const w = mikataCampOut(me, q.x, q.z); if (w) { q.x = w.x; q.z = w.z; q.r = q.hide = 1; q.unit = null; q.waiting = q.arrived = false; } return q; }
function mikataDid(rt, W, cleared) {
  return !MK_OWN || (rt.stats?.kills || 0) > W.k0 || (rt.flags.mkStruck || 0) > W.hit0 || W.act >= 6 || cleared && W.act > 0;
}
// 本人の矢玉が敵に傷を入れた数（刃は def.onPlayerHit が数える）。戦ごとに一度だけ包む
function mikataShotHits(rt) {
  const a = rt.army;
  if (!MK_OWN || !a?.damage || a._mkShotHits) return;
  a._mkShotHits = true;
  const damage = a.damage;
  a.damage = function (t, amount, src, opts) {
    const hp = t?.hp, out = damage.call(this, t, amount, src, opts);
    if (src?.isPlayer && (opts?.kind === 'arrow' || opts?.kind === 'gun') && t.team !== src.team && !t.isStruct && t.hp < hp) rt.flags.mkStruck = (rt.flags.mkStruck || 0) + 1;
    return out;
  };
}
function mikataGoals(rt, dt) {
  const F = rt.flags, G = F.mkG || (F.mkG = { i: 0, st: [0, 0, 0, 0, 0, 0, 0, 0, 0], tin: 0, hit: false });
  // 共通の途中保存は flags の数・真偽・短い字だけを残す。配列のままでは
  // 済んだ務めが消え、途中から再開しただけで未達成になってしまう。
  if (rt.resumedFrom !== undefined && !rt._mkGoalsRestored) {
    rt._mkGoalsRestored = true;
    if (/^[01-](,[01-]){8}$/.test(F.mkGoalMarks || '') && Number.isInteger(F.mkGoalIndex) && F.mkGoalIndex >= 0 && F.mkGoalIndex <= 8) {
      G.i = F.mkGoalIndex;
      G.st = F.mkGoalMarks.split(',').map((s) => s === '-' ? -1 : Number(s));
      G.tin = F.mkGoalTime || 0;
      G.hit = !!F.mkGoalHit; G.ok = !!F.mkGoalOk; G.contact = !!F.mkGoalContact;
    }
  }
  if (rt.over || !rt.player?.u) return G;
  const u = rt.player.u, p = u.pos, near = (q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;
  if (!G.own) G.own = mikataMark(rt);
  // 段の流れ：0 物見 ／ 1 持ち場へ ／ 2 先手と後詰 ／ 3 赤備え ／ 4 平手の救援 ／ 5 第二線へ ／ 6 本陣へ戻る ／ 7 本陣の防ぎ ／ 8 家康と浜松へ ／ 9 帰着
  const sub = F.mkSub;
  const phase = F.returnedT !== undefined ? 9 : F.step >= 3 || sub === 'escort' ? 8 : sub === 'honjin' ? 7 : sub === 'go' ? 6 : F.dpB ? 5
    : F.dpH ? 4 : F.step >= 2 ? 3 : F.step >= 1 ? 2 : (F.mkStage || 0) >= 1 ? 1 : 0;
  if (G.i === 0 && F.scoutDone && (F.mkStage || 0) >= 1) G.st[0] = 1;   // K472：任務の一覧が②へ進むのを、右上の札が次の持ち場へ替わる時（mkStage 1）に合わせる
  if (G.i === 1 && phase === 1 && u.alive && near(HIRATE_POST, 8)) G.st[1] = 1;
  if (G.i === 5 && phase === 5 && u.alive && near(SECOND_LINE, 12)) G.ok = true;
  if (G.i === 6 && phase === 6 && u.alive && near(HONJIN, 11)) G.ok = true;
  if ((G.i >= 2 && G.i <= 4 || G.i === 7) && u.alive && phase === G.i) {
    // 下知で動いた二の列も、段そのものと同じ持ち場・範囲で評定する。
    const holdPost = G.i !== 3 && F.dpOn && F.dp?.cur?.s?.kind === 'hold' ? F.dp.cur : null;
    const post = holdPost?.at || (G.i === 2 ? HIRATE_POST : G.i === 3 ? (F.mkFlank ? FLANK_POST : PIKE_POST) : G.i === 4 ? HIRA_LAST : HONJIN);
    // 赤備えの段は赤備えの兵が本当に十四 m 内へ来て打ち合っている間だけ数える
    // 後詰の段では、その段の寄せ手だけを見る。前の先手や別の備の残兵で務めを果たした事にしない。
    // 最寄りの敵全体では、別の備の残兵だけでも先手を防いだ印が付く。
    // 先手と物見の騎馬を直接調べ、別の敵が近くても対象の寄せを取りこぼさない。
    const contact = G.i === 2 ? holdPost ? mikataHoldContact(holdPost, u) : (mikataGroupContact(F.w1, u, 22) || mikataGroupContact(F.scout, u, 22)) : G.i === 3 ? !!F.aka?.units?.some((q) => mikataFoeOk(q, u.team) && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 14)
      : mikataHoldContact(F.dp?.cur, u);
    // 森の持ち場は案内と同じ五歩。平手の持ち場から赤備えに触れただけでは務めにしない。
    const inPost = near(post, holdPost ? holdPost.botRadius : G.i === 2 ? 18 : G.i === 3 ? mikataPostRadius(rt) : 28);
    if ((G.i === 2 && !holdPost || G.i === 3) && inPost && contact) G.contact = true;
    const repelled = G.contact && (G.i === 2 && !holdPost
      ? [F.w1, F.scout].every((g) => g?.units?.every((q) => !mikataFoeOk(q, u.team)))
      : G.i === 3 && F.aka?.units?.every((q) => !mikataFoeOk(q, u.team)));
    if (inPost && (contact || repelled)) G.tin += dt;
    if ((u.swing || u.atk) && near(post, (holdPost ? holdPost.botRadius : 18) + 16)) G.own.act += dt;
    const emptied = !!holdPost && holdPost.waves?.length === 0 && (holdPost.groups || []).every((g) => g.routed || !g.units.some((q) => mikataFoeOk(q, u.team)));
    if ((G.tin >= MK_GOAL_HOLD[G.i] || G.hit && G.tin >= 2) && mikataDid(rt, G.own, emptied || repelled)) G.ok = true;
  }
  // 最後の務め：家康が生きて浜松城へ入り、本人も入った
  if (phase === 9) G.st[8] = F.ieSafe ? 1 : -1;
  while (G.i < 8 && (G.i === 0 ? G.st[0] || phase >= 1 : G.i === 1 ? G.st[1] || phase >= 2 : phase > G.i)) {
    if (!G.st[G.i]) G.st[G.i] = G.ok ? 1 : -1;
    G.i++; G.tin = 0; G.hit = false; G.ok = false; G.contact = false; G.own = mikataMark(rt);
  }
  let marksChanged = !F.mkGoalMarks;
  for (let i = 0; !marksChanged && i < G.st.length; i++) {
    const saved = F.mkGoalMarks[i * 2];
    marksChanged = G.st[i] < 0 ? saved !== '-' : G.st[i] === 1 ? saved !== '1' : saved !== '0';
  }
  if (marksChanged) F.mkGoalMarks = G.st.map((s) => s < 0 ? '-' : String(s)).join(',');
  F.mkGoalIndex = G.i;
  F.mkGoalTime = G.tin;
  F.mkGoalHit = !!G.hit; F.mkGoalOk = !!G.ok; F.mkGoalContact = !!G.contact;
  return G;
}
// 右上の札と両軍の数の棒、画面に見える敵の頭上の赤い▼（九3）。
//   共通の▼は近い数人までなので、残りにも同じ▼を付ける。印は使い回し、毎コマ作らない。
const MK_BOARD_CSS = `
html:root body #hud#hud#hud.mikata-guide #h-prog#h-prog#h-prog { display:none !important; }
#mk-goals { position:absolute; right:calc(12px + env(safe-area-inset-right,0px)); top:120px; z-index:4; pointer-events:none;
 padding:7px 12px 8px 10px; background:rgba(14,12,10,.7); border-radius:6px; box-shadow:0 2px 10px rgba(0,0,0,.35);
 color:#e6dfd2; text-shadow:0 1px 2px rgba(0,0,0,.8); max-width:min(380px, 44vw); }
#mk-goals[hidden], #hud.photo #mk-goals, #hud.ending #mk-goals, body:has(#pause:not([hidden])) #mk-goals, #hud:has(#bigmap:not([hidden])) #mk-goals,
body:has(#intro:not([hidden]) > .card) #mk-goals { display:none !important; }
#mk-goals ol { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:3px; }
#mk-goals li { font-size:15px; line-height:1.35; display:flex; gap:7px; align-items:baseline; }
#mk-goals li[hidden] { display:none; }
#mk-goals li:not(.now) { display:none; }   /* 11/16 iMac n-mikata（n-kwatch の動画）：右上のミッションは今の一行だけ（全戦の決まり・hud_goals.js visibleRows=1） */
#mk-goals li b { flex:none; font-weight:700; }
#mk-goals li.now { color:#fff; font-weight:800; background:rgba(224,38,26,.3); border-radius:4px; margin:0 -5px; padding:1px 5px; }
#mk-goals li.done { color:#a9a294; }
#mk-goals li.done b { color:#9fe08a; }
#mk-goals li.fail { color:#8f887c; }
#mk-goals li.fail b { color:#ff8a70; }
#mk-goals li:is(.done,.fail) span { text-decoration:line-through; text-decoration-color:rgba(169,162,148,.7); }
/* 11/19 クラウド kaito2（見た目の見回り 874×402）：携帯で任務の一行が 12.5px と、ほかの戦の右上の任務（約二十px）より小さく読みにくかった→本文の決まり（15〜16px）より一回り大きく */
@media (max-height:500px) { #mk-goals { padding:5px 10px 6px 8px; } #mk-goals li { font-size:max(17px, calc(17px * var(--text-scale, 1))); } #mk-goals ol { gap:0; } }
html:root body #hud#hud#hud.mikata-guide #armybar#armybar:not([hidden]) { display:grid !important; opacity:1 !important; visibility:visible !important; }
html:root body #hud#hud#hud.mikata-guide #armybar .clock { visibility:hidden !important; }
/* 12/23 K125（Web 844×390 の写真 docs/review/list1_1223/K125_mae.jpg）：#h-prog の外へ出した両軍の数の帯が上の真ん中に出て、12/19 からの左上の釦の列に重なり、味方の数が読めなかった。横長の携帯では小さな地図の左へ寄せる（金ヶ崎の 11/15 の置き方と同じ） */
@media (max-height:500px) { html:root body #hud#hud#hud.mikata-guide #armybar#armybar { left:auto !important; right:calc(120px + env(safe-area-inset-right,0px)) !important; transform:none !important; width:min(360px, 46vw) !important; box-sizing:border-box; } }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.mikata-guide #armybar { visibility:hidden !important; }`;
function mikataBoard(rt) {
  const hud = rt.hud;
  if (!hud?.root || typeof document === 'undefined') return;
  if (K1848) return;   // 共通の札（hud_goals.js）が出す
  const style = document.createElement('style');
  // 12/31 v4 K1756-79（文句表 三方ヶ原「任務の字は別の赤い帯で右中ほどに浮く。他の戦と形が違う」）：右上に共通の任務の一行が出ている今、同じ任務を言う赤い帯の一覧は二つ目になる。
  //   一覧は画面に出さない（数えと印の仕組みはそのまま・字も札も足さない・?v4mk=0 で前）
  style.textContent = MK_BOARD_CSS + (/[?&]v4mk=0(&|$)/.test(globalThis.location?.search || '') ? '' : '\n#mk-goals#mk-goals { display:none !important; }');
  document.head.appendChild(style);
  const board = document.createElement('div');
  board.id = 'mk-goals'; board.setAttribute('aria-label', '目標');
  board.innerHTML = '<ol></ol>';
  hud.root.appendChild(board);
  // 物差し 12/12 問1（任務は3〜6つ）：判定の九段はそのまま、見せる一覧だけ六つに束ねる（?mk9=1 で前の九行）。
  const MK9 = typeof location !== 'undefined' && /[?&]mk9=1(&|$)/.test(location.search);
  const ROWS = MK9 ? mikatagahara.missions.map((_, i) => [i]) : [[0], [1, 2], [3], [4], [5, 6, 7], [8]];
  const ROW_TEXT = MK9 ? null : ['根洗の松から武田の陣立てを見よ', '平手の持ち場で武田の寄せを迎え撃て', '右の森の際で赤備えを迎え撃て', null, '本陣へ退き、武田の前衛を防げ', '家康を浜松城へ退かせよ'];
  const rowOf = (i) => ROWS.findIndex((r) => r.includes(i));
  const items = ROWS.map((r, i) => {
    const text = (ROW_TEXT && ROW_TEXT[i]) || mikatagahara.missions[r[0]];
    const li = document.createElement('li');
    li.innerHTML = `<b>${'①②③④⑤⑥⑦⑧⑨'[i]}</b><span></span>`;
    li.lastChild.textContent = text; li._mkText = text;
    board.firstChild.appendChild(li);
    return li;
  });
  let key = '', fitAt = 0;
  const progress = hud.progress;
  hud.progress = function (battle) {
    const out = progress.call(this, battle);
    if (battle !== rt) return out;
    const G = mikataGoals(rt, 0);
    const k = G.i + ':' + G.st.join(',');
    if (k !== key) {
      key = k;
      const cur = rowOf(G.i);
      items.forEach((li, i) => {
        const r = ROWS[i], last = r[r.length - 1];
        // 束ねた行は、中の段が全部済んだ時に印。一つでも果たせなければ ✕。
        const s = i < cur || G.st[last] ? (r.some((k) => G.st[k] < 0) ? -1 : r.every((k) => G.st[k] > 0) ? 1 : 0) : 0;
        li.className = s > 0 ? 'done' : s < 0 ? 'fail' : i === cur ? 'now' : '';
        li.firstChild.textContent = s > 0 ? '功' : s < 0 ? '✕' : '①②③④⑤⑥⑦⑧⑨'[i];
        // 今の五つだけ出し、済んだ分だけ次を送る（十三1）
        const from = Math.max(0, Math.min(cur - 1, items.length - 5));
        li.hidden = i < from || i >= from + 5;
        li.setAttribute('aria-label', (s > 0 ? '済み：' : s < 0 ? '果たせなかった：' : '') + li._mkText);
      });
    }
    // K467（cloud-21）：押されていない間は「押し返せ」を「迎え撃て」に（字だけ・判定は変えない）
    // K1756-79：②の段は長い（19秒から約400秒・遊び手3本）。先手の列が崩れて二の列へ下がる出来事で、一覧の②の字を主の任務の字へ一度だけ替える（段も印も増やさない・?k1756k79=0 で前）
    if (K1756K79 && !MK9 && !rt.flags.mk79 && rowOf(G.i) === 1) for (const o of rt.objectives) if (o.id === 'main' && !o.state && o.text === NIRETSU) rt.flags.mk79 = true;
    { const li = items[rowOf(G.i)]; if (li) { const t = MK9 ? (G.i === mikatagahara.missionOf(rt) ? mikatagahara.missionHeading(rt) : pressWords(rt, mikatagahara.missions[G.i])) : K1756K79 && rt.flags.mk79 && rowOf(G.i) === 1 ? NIRETSU : li._mkText; if (li.lastChild.textContent !== t) li.lastChild.textContent = t; } }
    board.hidden = !!rt.over;
    // 数の棒は共通の見通しの集計が一巡するまで出ない。始めの一巡だけ毎コマ一歩ずつ進め、戦の初めから棒を出す（九3）
    if (!this.armyKey && rt.t > 0.5 && !rt.over) this.updateArmy(rt);
    // 小さな地図の下へ置く（画面の大きさが変わった時に測り直す）
    if (rt.t >= fitAt) {
      fitAt = rt.t + 1;
      const mm = document.getElementById('minimap'), r = mm && mm.offsetParent ? mm.getBoundingClientRect() : null;
      board.style.top = r && r.height ? `${Math.ceil(r.bottom + 8)}px` : '';
    }
    return out;
  };
  // 敵印は共通の一人一つに任せる。補助印を重ねると、共通側で
  // 重なりや札の上を避けた敵にも別の▼を描き、味方の頭上まで赤い塊になった。
  // 胴の見通しと四十歩の制限は enemySignVisible で共通側にも渡す。
  const dispose = rt.dispose;
  rt.dispose = function (...args) {
    hud.progress = progress;
    board.remove(); style.remove();
    return dispose.apply(this, args);
  };
}

import { fujinRealN } from './fujin_layout.js';
import { tedoMemCap } from './tedorigawa/yasumi.js';   // K659 携帯の本物の兵の間引き（共通・上限を越える時だけ）
import { realCapOf } from './device_tier.js';
// 12/08 15分設計（三方ヶ原の戦い_15分設計.md M6）：平手汎秀は史実で退却中に討死するので「救え」でなく「退き口を支えよ」。?m15old=1 で前の文
const M15_OLD = typeof location !== 'undefined' && /[?&]m15old=1(&|$)/.test(location.search);
const K1226TD = !/[?&]k1226td=0(&|$)/.test(globalThis.location?.search || '');
const mikatagahara = {
  realCap: isTouch ? 250 : 250 + fujinRealN('mikatagahara'),   // 11/19 係：パソコンは布陣の表の分を足す
  // 11/19 cloud-05（歴史好きの見回り：酒井忠次が『討たれた』・内藤昌豊が倒れた）：三方ヶ原を生き延びた将（『信長公記』巻六・『三河物語』）。刃で倒れず手傷で退く（army_combat）
  //   討死した平手汎秀・本多忠真・鳥居忠広・中根正照・夏目吉信・佐脇藤八・長谷川橋介は入れない
  survives: ['酒井忠次', '石川数正', '本多忠勝', '大久保忠世', '鳥居元忠', '小笠原長忠', '水野信元', '佐久間信盛', '武田勝頼', '馬場信春', '山県昌景', '内藤昌豊', '小山田信茂', '小幡信貞', '高坂昌信'],
  lethal: { max: 4, firstAt: 90, gap: 60 },   // 命懸けの戦場（docs/lethal_howto.md。先取りの列 豊臣A 11/9）
  resumeSteps: [[1, 'first'], [2, 'crash'], [3, 'retreat']],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  // 12/26 K564（途中から続ける・JPjoy）：深い所（deep・deepRun）の途中で閉じて続けると、印の dpOn・dp○ だけが戻り段の組（F.dp）は戻らず、二度と進まなかった。
  //   この段で入る深い所の印を消して入り直す（前の段の印は残す）。作り直した敵の備は下げる（本物がまた出る）。?k1226td=0 で前
  afterResume(rt) {
    const F = rt.flags;
    if (!K1226TD || !F.dpOn || F.dp?.on) return;
    F.dpOn = false; F.mkSub = null;
    for (const k of { 1: ['A', 'Z'], 2: ['H', 'B'], 3: ['R'] }[F.step] || []) delete F['dp' + k];
    for (const g of rt.army.groups || []) if (g.cpRefill && g.team !== rt.player.u.team) for (const u of g.units.slice()) rt.army.despawn(u);
  },
  // ---- 稲生の型：右上は任務の一行・行き先はピン一本・敵は頭上の▼・大将は印 ----
  missionSingleLine: true,
  // 討死は名入りの専用札で伝える。共通の備の出来事から「敵の大将を討った」
  // 「敵が総崩れ」を重ね、武田全軍を破ったように見せない。
  quietCenterCalls: true,
  // 行き先はこの戦の下知が選んだ一点。共通の目標探しへ渡して消さない。
  goalSignOnly: true,
  keepBattleSigns: true,
  hideMissionDots: true,
  enemyTriangleSigns: true,
  // 通し確認：奥の敵の印を手前の徳川兵や隊旗へ透かさず、頭上の奥行きを保つ。
  enemySignDepthTest: true,
  enemySignVisible: mikataEnemySignVisible,
  // 備の中心へまとめて浮かぶ印をやめ、実際に描かれる軽い兵の胴へ見通しを取る。
  lightEnemyTriangleSigns: true,
  lightEnemySignVisible: (rt, p) => sightPoint(rt, p, 40, true, 1.2),
  sightFromCamera: true,
  nearbyAllySignLimit: 0,
  noDodgeCard: true,
  noPlayerFoot: true,
  noTravelArrow: true, // 行き先は頭上の印だけにし、通し確認で残っていた足元の矢印を出さない。
  noBattleDirection: true, // 構える向き・退避先の共通描画からも足元の矢印を出さない。
  quietMiss: true, // 外れは音なし。当たりの音・よろけ・血しぶきだけで手応えを示す。
  missionPinCaption: '',
  missionDetail: () => '',
  missionStatus: () => '',
  // 坂を守る段と退く段は行き先が決まっている。上役から「遅れるな」と呼んで持ち場の下知と食い違わせない（11/5）。
  noLeaderFollow: (rt) => !!rt.flags.dpB || (rt.flags.step || 0) >= 3,
  bannerAllowed: (rt, t) => rt.over || !!rt.flags.ending || /討ち取|討死|討ち死|帰着|取り残/.test(t),
  // 11/4 jin（AR1・AW3）：場所と行いで言う。「ピン」「印」「▼」の字は使わない
  // 史実の順（坂で追手を支えてから城へ退く）に並べ、番号が戻らないようにする（11/5）。
  // 11/10 docs/mikatagahara_spec_1109.md：勝とうとする戦→第一線崩壊→本陣の危機→家康を浜松城へ帰す戦
  missions: ['根洗の松から武田の陣立てを見よ', '平手の持ち場で北からの騎馬を迎え撃て', '持ち場で武田の寄せを押し返せ', '右の森の際で赤備えを迎え撃て', M15_OLD ? '平手隊を救え' : '崩れる平手隊の退き口を支えよ', '第二線まで退け', '家康の本陣へ戻れ', '本陣で武田の前衛を防げ', '家康を浜松城へ退かせよ'],
  // 討った・着いた瞬間に次の一行へ替わり、古い字を残さない。
  // 11/6 fix61（九1・十1）：①〜⑤は段の流れで進み、戻らない。一行も途中で言い替えない（右上の札は mikataBoard）。
  missionOf(rt) { return Math.min(8, rt.flags.mkG?.i || 0); },
  // K467（11/20 kaito「押されていないのに『押し返せ』と言わない」）：武田の寄せが平手の持ち場に届くまでは「迎え撃て」
  missionHeading(rt) {
    const i = mikatagahara.missionOf(rt);
    if (rt.flags.mk79 && (i === 1 || i === 2)) return NIRETSU;   // K1756-79：右上の一行も下の帯と同じ字へ一度だけ（迎え撃て・押し返せの言い替えもここで終わる）
    // K1886 丙（12/30）：右上の一行が押される・離れるの度に「迎え撃て／押し返せ」と一〜二秒ごとに替わった（200秒で二十回余り）。
    //   共通の pressWords（一度「押し返せ」を出した任務はそのまま）に通す。?k1886h=0 で前
    if (i === 2 && (K1886H ? true : !mikataPressed(rt))) return K1886H ? pressWords(rt, mikatagahara.missions[i]) : '持ち場で武田の寄せを迎え撃て';
    return mikatagahara.missions[i];
  },
  commanderTarget: (rt) => mikataCommander(rt),
  missionSignTarget: (rt) => mikataCommander(rt),
  namedGuideTarget: (rt) => mikataCommander(rt),
  // 接敵しても行き先は持ち場。頭上の敵印を追って槍列から離れさせない。
  // 退く下知が出た時だけ、行き先を坂・城への道へ替える。
  missionPin(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player?.u.alive) return null;
    const q = F.mkPin || (F.mkPin = { x: 0, z: 0, r: 5, hide: 5, hideDistance: 0 });
    const me = rt.player.u.pos, post = mikataPost(rt);
    q.unit = null; q.enemy = false; q.waiting = false; q.arrived = false;
    // 殿へ戻る下知と印をそろえる。城と殿に別々の印を出さない。
    const chief = F.campA?.general;
    if (F.step >= 3 && F.ieFar && chief?.alive && !(F.dpOn && F.dpR)) {
      q.x = chief.pos.x; q.z = chief.pos.z; q.unit = chief;
      q.r = q.hide = 5;
      return q;
    }
    if (!post) {
      const p = F.step >= 3 && !(F.dpOn && F.dpR) ? F.retreatPoint : F.dp?.cur?.at || F.mkSubAt || SOUTH_SLOPE;
      if (!p) return null;
      q.x = p.x; q.z = p.z; q.r = q.hide = 5;
      return mikataPinOut(me, q);
    }
    q.x = post.x; q.z = post.z; q.r = q.hide = mikataPostRadius(rt);
    q.waiting = true; q.arrived = Math.hypot(me.x - post.x, me.z - post.z) < q.r;
    return mikataPinOut(me, q);
  },
  compactIntro: true,
  footFrameMinDistance: 2.5, // 篝火や陣幕で肩へ寄った時、足を映す補正で真下を向かない。
  introTaskFirst: true, // 人物紹介より先に、旗へ進む下知と生還の条件を読めるようにする。
  // war_people の共有形と近景の使い回しを使う。兵の名簿・人数へは足さない。
  civilianCrowd: {
    bands: PEOPLE_BANDS, fireSize: 1, safeRetreat: true, endSpread: 3, routeSpread: 0.8,
    fleeAfterBattle: true, // 決着後も里道で止まらず、残る兵や火を避けて家族の退避を続ける。
    buildingFootprints: true, // 回した民家の壁に沿って退避し、空いている戸口を外接枠で塞がない。
    fireExtent: 1.5, // 大きな炎は外縁から離れる。見物・戸口からの退避・里道で同じ余裕を使う。
    watchBattle: true, watchTerrain: true, familyGap: 8, avoidDistantArmies: true, personalSpace: 0.7,
    terrainDangerNotice: true, // 堂や坂の陰は透視せず、近くの足音と見える兵・炎で避難を始める。
    waitSeparatedFamily: true, // 里道の角で遅れた家族や、兵を避けて道を外れた子も、安全な同じ岸で待つ。
    // 見物の目線を遮る身舎。軒先や縁側まで壁扱いにせず、建物の上に見える台地は見通す。
    // 下の小屋・堂と同じ位置と向き。高さは壁までとし、屋根の細かな形は復元しない。
    watchBuildings: [
      { x: MURA.x, z: MURA.z, w: 6, d: 5, rot: 0.2, h: 2.6 },
      { x: MURA.x + 10, z: MURA.z - 6, w: 5, d: 4, rot: 0.5, h: 2.4 },
      { x: TOWN.x, z: TOWN.z, w: 6, d: 5, rot: 0, h: 2.6 },
      { x: TOWN.x + 16, z: TOWN.z, w: 5, d: 4, rot: 0, h: 2.6 },
      { x: FUSAI.x, z: FUSAI.z, w: 10, d: 7, rot: Math.PI, h: 4.6 },
    ],
    mountedWarning: 10, // 騎馬には十メートル早く気づき、子や年寄りも里道へ退く余裕を取る。
    routedWarning: 40, // 敗走兵にも遠景の敗走と同じ距離で気づく。城下へ崩れてくる兵を見物し続けない。
    residentWarning: 32, // 里道へ逃げてきた者に気づき、村・町・寺の家族も退避する（距離は遊びの復元）。
    alarmMemory: 8, // 直前の危険は八秒だけ伝える。安全な里道で古い知らせを広め続けない。
    alarmAroundCorners: true, // 戸口と里道が角でつながる所でも、逃げる者から危険を知る。
    warnWatchers: true, // 同じ岸の見物人も、近くを逃げる民から危険を知って里道へ退く。
    warnShelteredResidents: true, // 里道の先で待つ家族にも、後から逃げてくる者の新しい知らせを届ける。
    warnBlockedRefugees: true, // 兵や火で足止めされた民の知らせも、つながる里道の家族へ届く。
    shortRetreatSteps: true, // 戸口や里道の角では、小刻みに足場を探してから逃げる。
    bypassBlockedRoute: true, // 角や角までの里道が兵・火で塞がれた時は、同じ岸の通れる先へ回る。
    rejoinRoute: true, // 里道を外れても、家や崖を避けて残りの曲がり角へ戻る。
    checkRouteCorners: true, // 堂や崖の角を早く曲がらず、現在地から先の里道が通れる所まで寄る。
    retreatCheckInterval: 0.2, // 里道へ入ってきた兵や火は、次の大きな歩みを待たずによける。
    stepClearance: 1.5, // 実際の一歩でも兵との接触を避ける。里道の再確認の間に入る騎馬にも止まる。
    mountedClearance: 3, // 騎馬には馬体と脚の分も余裕を取り、徒歩の兵と同じ隙間へ入らない。
    matchNearScale: true, // 近くの姿へ替えても、子・大人・年寄りの背丈を保つ。
    nearKinds: ['farmer', 'merchant', 'townsman', 'woman', 'child', 'monk', 'elder'],
  },
  // 11/18 K365-44（司令塔より・三方ヶ原の乱戦に「武田勝頼 討死」の札）：軽い備の侍大将くじ（sonae.js）で武田の名将が討死にしない
  noTaishoLottery: true,
  introText: '武田の大軍が三方ヶ原に迫る。平手の槍列で敵を食い止めよ。退く命が出たら浜松城へ退け。',
  nobiki: true, // 負け戦の退き口：法螺貝と退き太鼓で退けを知らせる（battle.js の signalCue）
  noticeOnce: true,
  noticeLimit: 2,
  persistentTaskNotice: true, // 持ち場の下知は一時の操作助言と同じ文でも間引かない。
  keepTaskWithWork: true, // 近くの作業の釦が出ても、槍列と退き口の下知を残す。
  keepTaskWithRain: true, // 矢をよける間も、戻る槍列と次の下知を任務欄に残す。
  keepTaskWithDodge: true, // 回避の印が出ても、城へ退く下知を消さない。
  keepTaskWithGuard: true, // 構える釦だけで持ち場と下知を隠さない。
  keepCombatTask: true, // 構えの操作中も、待つ理由と次の下知までの時間を残す。
  keepCombatTaskHeading: true, // 携帯の接敵操作で、持ち場の見出しを置き換えない。
  keepCombatTaskDetail: true, // 刃を受ける間も、下知までの秒数を消さない。
  keepTaskLabel: true,
  keepWoundTaskLabel: true, // 負傷しても槍列・坂・城への下知を残す。傷と手当ての案内は保つ。
  keepWoundRetreatReason: true, // 足の傷で一時退避の印を「戻る旗」と呼ばない。
  keepRetreatReason: true,
  keepRetreatGestureReason: true, // なぞる向きだけで、守る列と退く理由を上書きしない。
  keepDestinationTask: true,
  keepGuardTaskLabel: true,
  keepWaitOrderLabel: true,
  taskDetails: true,
  namedGuideMarkers: true,
  travelGuideLabel(rt) {
    const F = rt.flags;
    if (F.mkStage === -1) return '平手の陣へ';
    if (F.mkStage === 0) return '根洗の松へ';
    // 本陣へ戻る途中は、前の坂への案内や一時退避先の名を持ち越さない。
    if (F.step !== 3 && F.dpOn && F.dpB) return F.mkSub === 'escort' ? '殿と浜松城へ'
      : F.mkSub === 'go' || F.mkSub === 'honjin' ? '家康の本陣へ' : '第二線へ';
    const holdText = this.distanceText(rt, rt.missionGuide?.distance || 0);
    if (holdText === MK_HOLD_WAIT || holdText === MK_HOLD_FIGHT) return holdText;
    return F.step === 3 ? F.ieFar ? '殿のそばへ' : RETREAT_LABELS[F.retreatIdx] :
      F.dpOn ? rt.missionGuide?.label || '南の坂の持ち場へ' :
      F.step === 2 ? F.mkFlank ? '味方と森の陰へ' : '右の森の際へ' : '平手の槍の持ち場へ';
  },
  // 持ち場の外では共通の指の練習文に戻さず、坂や槍列へ向かう理由を残す。
  waitTravelLabel(rt) { return this.travelGuideLabel(rt); },
  guardTravelLabel(rt) { return this.travelGuideLabel(rt); },
  hideGuideSteps: true, // 一時退避の歩数を重ねず、下知の行き先と距離を読む。
  // 携帯の移動案内にも、坂の持ち場と城への道の区別を残す。
  waitTravelLabel(rt) { return this.travelGuideLabel(rt); },
  guardTravelLabel(rt) { return this.travelGuideLabel(rt); },
  guidanceDistanceFirst: true, // 共通の待機用の歩数より、この戦の到着範囲を優先する。
  // 守る範囲に入った後は、中心まで歩き続ける案内にしない。
  distanceText(rt, distance) {
    const F = rt.flags, C = F.dpOn ? F.dp?.cur : null;
    // 退く道の名と距離は主の任務の補足で読む。道印の欄へ重ねない。
    if (F.step === 3) return '';
    const id = rt.missionGuide?.marker?.id;
    const holding = C ? C.s.kind === 'hold' && (id === 'dp' || id === 'retreat-way')
      : F.step <= 1 && id === 'hira' || F.step === 2 && !F.mkFlank && id === 'pike';
    const radius = C?.botRadius || rt.missionGuide?.marker?.guideRadius || (F.step <= 1 ? 8 : 5);
    // K472（kaito 11/20「何も起きない指図は消す。指図は起きる事と結びつける」）：着いた後の「持ち場で構えよ」は何も起きない。
    //   敵が十五m 内に四人来るまでは待つ理由（ここを守る）、来たら突く、と起きる事の言葉にする。
    return holding && distance < radius ? (mikataPressed(rt) ? MK_HOLD_FIGHT : MK_HOLD_WAIT) : `${Math.ceil(distance)}m`;
  },
  // 足元の構えの印でも、守る相手と次の下知を任務名から消さない。
  waitOrderLabel(rt) {
    if (rt.flags.ending) return '城に着いた。門を守れ';
    for (const o of rt.objectives) if (o.id === 'main' && !o.state) return this.taskLabel(rt, o.text);
    return '味方の列で敵へ構えよ';
  },
  waitActionText(rt) { return this.waitOrderLabel(rt); },
  taskDetail(rt, title, progress) {
    // 帰着後は完了した主の任務が選ばれない。共通の「味方の旗へ」へ戻さない。
    if (rt.flags.ending) return '城内で仲間を待て。まもなく評定へ';
    // 回避や向き直りの操作中も、道の名と距離を一か所に残す。
    if (rt.flags.step === 3) return progress;
    // 退く下知直後と坂で列をそろえる間は、まだ移動段の補足がない。
    // 空欄を共通の「味方の旗へ」に替えず、この段の行き先を明示する。
    const F = rt.flags, C = F.dpOn ? F.dp?.cur : null;
    if (F.dpB && C?.s?.kind === 'rest') {
      const at = F.mkSubAt || SECOND_LINE, p = rt.player.u.pos;
      const distance = Math.ceil(Math.hypot(p.x - at.x, p.z - at.z));
      const where = F.mkSub === 'go' || F.mkSub === 'honjin' ? '家康の本陣' : '第二線';
      return distance > 10 ? `${where} ${distance}m` : F.mkSub === 'escort' ? '殿のそばを離れるな' : '敵へ構え、寄る敵を討て';
    }
    // 段の札が選ばれた時も、主の札に記録した通過人数と次の下知を読む。
    if (rt.flags.dpOn && rt.flags.dp?.cur?.s?.kind === 'hold') {
      for (const o of rt.objectives) if (o.id === 'main' && !o.state) { progress = o.progress || progress; break; }
    }
    // 一時の回避先が見出しになっても、本来の持ち場と残り時間を残す。
    if (rt.dodgeGuide || rt.hud.retreatGuide?.active) {
      for (const o of rt.objectives) if (o.id === 'main' && !o.state) {
        // 見出しに既に持ち場の下知がある時は、同じ文で札を一段増やさない。
        if (title === o.text || title === this.taskLabel(rt, o.text)) return progress;
        return o.text + (progress ? '。' + progress : '');
      }
    }
    // 列をそろえる間と退き始めにも行動を残す。空欄を共通の旗への案内へ渡さない。
    if (!progress && rt.flags.dpOn && rt.flags.dp?.cur?.s?.kind === 'rest') {
      if (!rt.flags.dpB) return '敵へ槍を向け、この列で次の下知を待て';
      return rt.flags.dp.i < 2 ? '味方と南の坂へ退け'
        : '北の追手へ構え、坂を下りる味方を守れ';
    }
    return progress;
  },
  // 槍列を守る戦。近くの負傷した上役への救援で、持ち場と退路の下知を替えない。
  guardGuideAllowed: () => false,
  taskLabel(rt, text) {
    if (rt.flags.ending) return '城に着いた。門を守れ';
    if (text === '右から来る赤備えを支えよ') return '右の赤備えを防げ';
    if (text === '味方と右へ槍を向け、馬を受けよ') return '右へ槍を向け、馬を防げ';
    if (!rt.flags.dpOn && rt.flags.step <= 1 &&
        Math.hypot(rt.player.u.pos.x - HIRATE_POST.x, rt.player.u.pos.z - HIRATE_POST.z) < 8)
      return '敵へ槍を向け、列を守れ';
    return text;
  },
  // 退く下知の後は、近くの空き地へ逃げる案内より決めた道を優先する。
  routeGuidePriority: (rt) => rt.flags.ending || rt.flags.step === 3 ||
    !!(rt.flags.dpOn && rt.flags.dpB && rt.flags.dp?.cur?.s?.kind !== 'hold'),
  // 退く途中は接敵の案内も道に従う。坂で受ける段では槍の構えを教える。
  meleeGuide: (rt) => !mikatagahara.routeGuidePriority(rt),
  // 危険をよける一時の退避を、下知による城への退却と区別する。
  retreatGuideLabel: (rt, reached) => mikatagahara.routeGuidePriority(rt)
    ? mikatagahara.dodgeGuideLabel(rt, reached, false)
    : reached ? '敵へ槍を向け、列を守れ' : '刃をよけ、味方の列へ戻れ',
  // この旗は一時退避の足場。浜松へ続く道印と取り違えさせない。
  retreatDestinationLabel: () => '刃をよける所',
  retreatTaskLabel(rt, guide) {
    // 刃をよける間も槍列を守る下知を残す。手当て中は手当ての操作を示す。
    if (rt.over || guide?.active && guide.treatment ||
        !mikatagahara.routeGuidePriority(rt) && !(guide?.active && guide.valid)) return '';
    return mikatagahara.waitOrderLabel(rt);
  },
  compactDestinationSign: true, // 一時退避の旗を小さくし、退く道と兵の姿を空ける。
  dodgeLabel: (_rt, direction, rain) => rain ? '矢をよけよ' :
    direction ? direction.replace(/にげる/g, 'よける') : '敵から離れよ',
  // 携帯では指の札が通常の案内に代わるため、よける理由もここへ残す。
  dodgeMoveLabel(rt, side, rain) {
    const direction = side === '上' ? '前' : side === '下' ? '後ろ' : side;
    return `${direction}へなぞり、${rain ? '矢' : '刃'}をよける`;
  },
  // 回避の旗は味方の陣ではなく、一時的に刃や矢をよける足場。
  // 専用の札を使うと、共通の配置処理で任務札を避けて上端へ収まる。
  dodgeGuideLabel(rt, reached, rain) {
    if (rt.flags.ending) return '城に着いた。門を守れ';
    // 回避先への到着と、本来の行き先への到着を取り違えない。
    // 第二線から本陣へ戻る段でも、古い坂の殿の下知に替えない。
    if (rt.flags.step !== 3 && mikatagahara.routeGuidePriority(rt)) {
      const sub = rt.flags.mkSub;
      const order = sub === 'escort' ? '殿を守り、浜松城へ退け'
        : sub === 'go' || sub === 'honjin' ? '家康の本陣へ戻れ' : '第二線まで退け';
      return reached ? order : `${rain ? '矢' : '刃'}をよけ、${order}`;
    }
    if (mikatagahara.routeGuidePriority(rt)) return reached
      ? '東の道を下り、浜松城の口へ退け'
      : rain ? '矢をよけ、浜松城の口へ退け' : '刃をよけ、浜松城の口へ退け';
    return rain ? reached ? '敵へ向き直り、槍列を守れ' : '矢をよけ、槍列へ戻れ'
      : reached ? '敵へ向き直り、構えよ' : '刃をよけ、槍列を保て';
  },
  // 矢の回避と画面外の印には専用の呼び口がある。同じ下知を渡し、
  // 一時の回避先を浜松への旗と呼んだり、退却中に待たせたりしない。
  rainDodgeGuideLabel: (rt, reached) => mikatagahara.dodgeGuideLabel(rt, reached, true),
  escapePlaceLabel: (rt, rain) => mikatagahara.dodgeGuideLabel(rt, false, rain),
  // 乱戦で指の練習を待つと、兵も下知も止まったままになる。案内だけ短く出す。
  pauseTurnPractice: false,
  dodgeTurnLabel: (_rt, right, touch) => touch
    ? `${right ? '右' : '左'}へなぞって振り向く`
    : `手元の操作器を${right ? '右' : '左'}へ動かして振り向く`,
  dodgeTurnDuration: 3,
  compactCombatGuides: true, // 接敵の印と回避釦を小さくし、迫る兵を見る場所を空ける。
  dodgeActionHalfWidth: 112,
  compactDodgeGuide: true, // 一時の回避先は小さなひし形。大旗で下知や敵の姿を覆わない。
  dodgeDiamondSign: true, // 足元の輪だけでなく回避先の旗面もひし形にし、城への道印と分ける。
  shortDodgeArrow: true, // 矢をよける案内も足元の八十ピクセルに収め、兵を横切らない。
  dodgeAvoidNotices: true, // 画面外の回避印は矢印まで含めて任務札を避ける。
  dodgeGestureBelowNotices: true, // 横画面でも、振り向く指と説明を任務札の下へ収める。
  dodgeActionText: '長押しで回避', // 下知による退却と、一時的に刃や矢をよける操作を分ける。
  waitGuardActionText: '長押しで防御',
  waitGuardButtonText: '長押しで防御', // 携帯横画面の独立した釦も導入と同じ呼び名にする。
  guardStartText: '長押しで防御',
  waitGuardHint: () => '離すと構えを解く',
  guardWaitText: '刃が来たら防御', // 追手を見ただけで構え続け、退く足を止めない。
  // 移動中は道の印を優先する。坂で追手を受ける間は構える釦を残す。
  waitGuardAllowed: (rt) => !rt.flags.ending && !mikatagahara.routeGuidePriority(rt),
  readableLogEntry: true, // 数だけの札にせず、未読の報せと分かるようにする。
  immediateTaskChanges: true, // 持ち場が変わったら、古い下知を十秒残さない。
  noTaishoRaid: true, // 本陣救援の別任務は出さず、定義済みの包囲と追手で退き口を守る。
  // 敵の目前では槍を構え、退く下知の後は道を進む。討ち取りと証人は残す。
  headBlocked(rt) {
    if (rt.flags.ending || rt.flags.dpB || rt.flags.step === 3) return true;
    const p = rt.player.u;
    for (const u of rt.army.units) {
      if (u.alive && !u.gone && u.team !== p.team && !u.civ && !u.isStruct && !u.fleeing &&
          Math.abs(u.pos.y - p.pos.y) < 2 && Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 6) return true;
    }
    return false;
  },
  nearSpearFade: true,
  hideBlockingCloseSpears: true, // 細くした味方の槍も、本人を見る線を横切る間だけ避ける。
  nearGroundSpearRadius: 4.5, // 落ちた長柄も目の前を塞ぐ時だけ避け、退く道を見せる。
  nearHatFadeRadius: 0, // 笠だけを透かして顔や首布を露出させない。食い込みは全身の回避で扱う。
  // 11/7 critic60（四4・九6）：近い味方・敵を透かす・上半身ごと消す指定は外した。持ち場の槍列が紫の影や首の無い胴に見えた。
  nearAllySolidBody: true, // 既存の視点の押し戻しで胴への潜り込みを避け、隣の具足は濃く残す。
  nearHoroRadius: 5.5,
  nearHoroHide: true,
  nearHoroWhole: true, // 別部品の母衣は布と竹籠を一緒に避け、一体の具足では両方を残す。
  nearCourierHoroHide: true,
  nearCourierHoroWhole: true, // 軍勢と別扱いの使番も、視線を塞ぐ間だけ布・籠・人馬をまとめて避ける。
  nearFlagFadeRadius: 6,
  nearLongWeaponRadius: 4.5, // 視点のすぐ横から差し込む長柄と隊旗だけを描く間避ける。
  // 近い隊旗を半透明の白い板にせず、紋と布色を残す。
  // 視線を塞ぐ時は、既存の描画前の処理が竿・横木ごと避ける。
  fadeCloseStandards: false,
  standardClothScale: 0.72, // 槍列の旗布だけ控えめにし、敵の肩と穂先を見せる。
  standardKinds: { cavalry: 'spear' }, // 筒状の吹流しを控えめな幟へ。騎馬の人数・動きは保つ。
  largeWaymarks: true,
  smallTaskAreas: true,
  smallRetreatAreas: true, // 守備・退避の広い白輪を足元の印へ。旗と矢印、到着判定は保つ。
  compactHoldGuide: true, // 待機の描画にも小さな印を使い、持ち場全体の白輪を重ねない。
  compactFloorGuides: true, // 近い床の印が携帯の画面いっぱいに広がるのを防ぐ。
  singleRetreatArrow: true, // 一時退避も城への道も短い矢印一本。乱戦を横切る点線を省く。
  retreatArrowLength: 80, // 一本でも長さの指定がないと画面を横断する。向きだけを足元に残す。
  compactRetreatArea: true,
  taskAreaFootRing: true,
  softGuideRings: true,
  edgeBehindWaymarks: true, // 背後の持ち場は画面の端へ寄せ、乱戦を見る場所を空ける。
  rearThreatFrame: true, // 振り向いて追手を見る時も、画面に対する前後で知らせる。
  rearAdviceView: true, // 背を打たれる時の声も、見ている向きに合わせる。
  reserveCombatCues: true, // 退く先の札は、中央の気力・間合いの字を避ける。
  positionPersonGuide: false, // 突き・のけぞりの姿勢も拾い、立ち位置の空間だけを囲まない。
  noUnitContrast: true, // 歩く体とずれる白い人型線を消す。敵味方の頭上の印は残す。
  hidePlayerSign: true, // 肩越しの本人から離れる白輪を、進む先の印と取り違えさせない。
  playerFootSignOnly: true, // 常時の本人案内にも渡し、別経路から白い棒人間を描かない。
  openingFootSignOnly: true, // 出だしは足元の印だけ。本人を頭から足まで白枠で囲まない。
  enemyCornerSign: true, // 描画側が読む指定で四隅へ畳み、太い長方形を残さない。
  enemyFootRingRadius: 0.4, // 相手の足元だけを示し、隣の兵まで白い輪へ入れない。
  softOpen: 70, // 先手を受ける序盤だけ本人の傷を半分にし、構えと退き方を覚える間を残す。
  // 今の持ち場を一つだけ、画面の端の矢印にも渡す。
  guideMarker: (rt) => rt.flags.ending ? null : rt.flags.dpOn ? (rt.flags.dpB ? 'retreat-way' : 'dp') :
    rt.flags.step === 3 ? 'hama' : rt.flags.step === 2 ? 'pike' : !(rt.flags.mkStage > 0) ? 'mkScout' : 'hira',
  noAllyReports: true, // 近くの武将の声だけ聞く。遠い名乗りを使番に運ばせない。
  // 負け戦では、局地の働きを全軍の勝ちや追撃の下知にしない。
  battleVoices: { lines: { ally: {
    rout: ['深追いするな！　列を保て！', '今のうちに退き口を空けよ！'],
    regroup: ['敵が列を組み直すぞ！　備えよ！'],
    leader: ['敵の頭を討った！　列を離れるな！'],
    reload: ['弾込めの間に、味方へ戻れ！'],
    praise: ['列を保て！', '槍先をそろえよ！'],
    praiseLord: ['殿、退き口は某が支えまする！'],
  } } },
  jinkei: [TOKUGAWA_JIN, TAKEDA_JIN],
  jinkeiActive: (rt) => rt.flags.step > 0 && !rt.flags.ending && rt.flags.step < 3,
  // 退く下知の後は、既存の寄せ手と定義済みの追手で戦う。本陣の遠景から増員しない。
  wakeOK: (rt) => rt.flags.step > 0 && rt.flags.step < 3 && !rt.flags.dpB,
  // 槍列の右の端から前を見る。何列もの味方の背で寄せ手を隠さない。
  attackWarningDelay: 1, // 打たれる前に迫る向きを知らせ、構える間を残す。
  compactThreats: true, // 方角だけでなく、初めての人にも防ぎ方を伝える。
  compactGunAction: '横へ退け', // 柵のない野戦で、存在しない陰へ誘導しない。
  // 移る間は退けの下知を優先する。殿の持ち場で守る間は深手・包囲から退ける。
  botEvacuating: (rt) => rt.flags.step === 3 ||
    !!(rt.flags.dpOn && rt.flags.dpB && rt.flags.dp?.on && rt.flags.dp.cur?.s?.kind !== 'hold'),
  // 持ち場の南から北へ入る。着くために南へ振り向き、敵へ背を向ける導線を避ける。
  // 11/16 K338（天王寺の物差し）：右上の地図を戻し、遠くの武田の三陣・信玄の本陣・浜松城も点で見せる。遠目でも備の頭の名札を出す
  mapBack: true, mapRange: 300,   // K458：魚鱗を広げた分 170→300（信玄の本陣も地図の点に）
  nameRange: 280, nameRangeSamurai: true,
  moveLim: 415,   // K458：魚鱗を広げた分 220→415（足した後備え z−405 まで）。K338：兵の出る枠を 176→220（地面は 300）。信玄の本陣の後ろ・城の南へ崩れる兵が枠に押し戻されない
  // 12/07 クラウドと K781（kaito「布陣図を変えるだけでなく実際の戦も変える」）：左右の翼（sayu_army.js）の武田は、実際に鶴翼へ寄せた
  //   小山田・山県・内藤・小幡・馬場・勝頼を先に。穴山・武田信豊は後備で斬り合わなかった家なので二線に立つだけ
  sayu: {
    first: /小山田|山県|内藤|小幡|馬場|勝頼/,
    still: (name) => /穴山|信豊/.test(name),
  },
  spawn: { x: 14, z: 58, heading: Math.PI },
  // K474（kaito 11/20 夕「全部の戦を進軍から始める」）：浜松から上がる道（退く道を逆に）の坂の下から、織田の加勢の後尾の列と台地へ上がる。
  //   坂（z≈84 の台地の縁）を上がり切ると、北の野に武田の魚鱗が陣を敷いているのが見える。行き先（平手の列の後ろ）は今までと同じ
  marchIn: { road: [[14, 142], [14, 104], [12, 70], [16, 30], [18, 12]], name: '織田の加勢の後尾', facing: Math.PI },   // 浜松から上がった織田の加勢の後ろ（15分の構成：出陣の段から）
  // 馬上の肩越しは目が高く、奥の丘の武田の旗の列が画面の上端で切れた（10/28）。
  // 野にいる間だけ目を一メートル下げ、旗の列と芒の野を画面の上三分の一に入れる。視線は本人の胸のまま。
  frameCamera(rt, pos) {
    const P = rt.player, on = P.mounted && !P.cine && !rt.flags.ending;
    P.mkLowK = (P.mkLowK || 0) + ((on ? 1 : 0) - (P.mkLowK || 0)) * .08;
    if (P.mkLowK > .01) pos.y = Math.max(rt.world.heightAt(pos.x, pos.z) + 1.3, pos.y - 1.1 * P.mkLowK);
  },
  // 身の回りの当時の場（timeslip_field.js）。元亀三年十二月二十二日は今の一月末・大寒の夕暮れ。
  // 三方原の台地は赤土の荒れ野で、霜枯れの芒と茅が膝より高い。雪は積もらず乾いて、寄せの蹄で土埃が立つ。
  // 槍を合わせた台地の前と、浜松へ崩れて退く坂ほど、倒れた槍・徳川方の旗・脱げた陣笠が多い。
  timeslip: {
    wet: 0, dust: 0.75, trample: 0.3, debris: 1.2, arrows: 0.7,
    mudOpacity: 0, // 乾いた赤土に、透けた楕円の泥の跡を浮かせない。
    // 直立する棒の絵を、葉と穂の垂れる既存の芒へ。丈も散らし、兵の肩を覆わない。
    grassTexture: 'susuki',
    // 11/7 critic60（八1）：丈 1.2 倍の穂の株は人の背を越え、夕と夜の逆光で焦げ茶の案山子の列に見えた。膝から腰の丈へ下げる（株の数・形は同じ）。
    grass: 0xb3a17c, grassTints: [0xffffff, 0xeee1c7, 0xd9c9a8], grassH: 0.5, tallGrass: 1, grassCap: 520,
    flagColors: [0xece6d6, 0xd9b23a, 0x9a2a20],
    fights: [[14, LINE_Z - 4, 36], [TAKIGAWA_X, LINE_Z - 10, 30], [NEARAI.x, NEARAI.z, 20], [SOUTH_SLOPE.x, SOUTH_SLOPE.z - 14, 26], [REARGUARD_POST.x, REARGUARD_POST.z, 22]],
  },
  // 11/1 merge_1101d：共通の一太刀五割・六割（kaito 11/1 C）はそのまま、この戦だけ刃の一太刀を0.6倍に、刃を受けた後の2.5秒は次の刃を通さない（bot が一太刀・続けての太刀で倒れて負けた）
  cutFloor: 0.6,
  meleeGrace: { rate: 1, burst: 1, interval: 2.5 },
  // 待つ備（depth_reserve.js）は鶴翼が破れる段（crash）だけ駆けさせ、持ち場の段では魚鱗の厚い層として並ばせる（11/14 クラウドF：持ち場の段で出すと act bot が三回とも280〜330秒で囲まれて倒れた・外すと724秒で達成）
  reserveRelease: (rt) => rt.phase === 'crash',
  // 11/15 クラウドさ（K340・act bot 653秒）：退きの段に「味方の新手」12人が犀ヶ崖の際 (-29,128) に構えのまま一点に重なった。
  //   崩れて浜松へ退く段に味方の新手は来ない（金ヶ崎の殿と同じく、退くほど味方が減って見える）。退き・終幕では作らず、残りも道を退かせる
  reserveNoAlly: (rt) => rt.phase === 'retreat' || rt.phase === 'end',
  // 11/16 クラウドさ（K340・act bot 642秒）：退きの段に前を埋める敵の「新手」12人が、浜松へ向く本人の前（犀ヶ崖の際 -22,128）に構えのまま一点に重なった。
  //   退く道の前に武田が湧くのは史実にも合わない（追手は後ろの台地から来る）。退き・終幕は前を埋める備を出さない
  frontFillWhen: (rt) => rt.phase !== 'retreat' && rt.phase !== 'end',
  world: {
    chargeDust: true,   // 11/20 K481 k365-cloud-33：駆けて寄せる塊の後ろに高く舞う土煙（army_groups.js shapeGroup）
    snow: 0.5,   // 0.3 では粒がほとんど見えなかった（11/18 cloud-34）
      // 11/17 kaito（K354）「漫画に描写があるから怖さがわかる」：センゴク10巻 VOL.90〜93 の雪の夕方（元亀三年十二月二十二日・小雪がちらつく台地）。雨と同じ粒を白く短く降らせる（world_rain.js updateSnow）
    drawLow: true,   // 11/17 K365（kaito「携帯でも軽く」）：天王寺・岡山と同じく、携帯の描く解像度を下げ影を省く（iPhone の真似で一コマ中央87ms）
    noboriSam: true,   // 11/16 K338：名の無い徒の侍も幟を負う（赤備え・徳川の旗本の上に家の旗の林。天王寺と同じ）
    groundHalf: 440, moveLim: 415,   // K458：魚鱗を2.5倍の間に広げたので地面も 300→440・枠 220→415。K338：地面を 180→300 に広げ、台地の外の野まで続ける（天王寺と同じ。道・陣の置き場は変えない）
    overheadViewFar: 900,   // K338：真上の布陣の写真で地面の端が白く切れないよう、真上の時だけ遠くまで描く
    noboriBand: 2, blockForm: true,   // 11/14 K292（司令塔：陣の厚みの共通の手を四戦に・クラウドF）：無名の足軽・鉄砲の二人に一人を幟に・備を厚い四角の塊に（開けた台地の野戦）
    namedKacchu: MIKATA_KACCHU, // K294：家康の白い陣羽織に金の葵
    playerHorse: true,   // 11/15 クラウドし 関所5：組頭以上は自分の馬（槍列の段は後ろに待たせ、崩れ・退きで呼ぶ）
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    playerAtkMax: 3,   // 11/17 kaito（K352）「敵に囲まれても攻撃してこない（どの戦でも）」：二人→三人。前の訳 11/1：本人へ同時に打ち込むのは二人まで（共通の既定の四人と一太刀五割では bot が倒れて負けた）。寄せる数・敵の強さは変えない
    combatSpace: mikataCombatSpace,
    contactShadows: true, // 高画質の人馬にも、影地図と重なりすぎない坂沿いの接地影を残す。
    meleeBodySpace: 1.2, // 乱戦で徒歩の兵の胴が重ならないよう、既存の押し合いを使う。
    allyPersonalSpace: 1.3, // 本人の肩と笠を、味方の後列へ埋めない。
    lowHumanDetail: 12, // 骨と斬り合いは残し、離れた兵の体・具足を一つの軽い形へ。
    denseFront: true, // 前線の列を画質によって間引かない。
    lowArmyDetail: true,
    lowArmyMiddleDetail: true,
    lowUnitNear: 10,
    highUnitNear: 10, // 十メートル先は同じ兵・同じ動きの軽い甲冑へ。前線の人数と間隔は保つ。
    highUnitGrid: 0.08, // 十六メートル先の細かな部品だけを共通の粗い形へ。
    unitPartCull: true, // 長い槍だけが見える兵の、画面外の体を描かない。
    lowUnitFar: 40,
    lowMaterialBatch: true,
    mergeStaticBatches: true,
    noLowBlobShadows: true,
    distantDetailGrid: 0.5,
    distantDetailNear: 35,
    renderDetailBeforeDraw: true, // 描画なしの早送り後も、最初の一枚から遠景を軽くする。
    noticeRepeatGap: Infinity, // 同じ台詞や知らせは、この戦で一度だけ。
    seed: 15722,
    // K291：味方は葵・永楽通宝、武田の陣旗は赤地黒花菱、山県だけ赤地白桔梗。
    armyFlagKinds: { takeda: 'takeda', akazonae: 'akazonae' },
    straightSashimono: true,
    clothFolds: true,
    longHoro: 'round', // 使番の背は既存の竹籠と布の丸い断面へ。細い尾にしない。
    naturalArrowRain: true, // 遠い矢を黒い太棒へ拡大せず、木の色と霧の奥行きを保つ。
    lifeSizePinnedArrows: true, // 刺さった矢へ胴や馬の倍率を重ねず、腰から長槍ほどの柄を伸ばさない。
    pinnedArrowAxisScale: true, // 斜めの矢も矢自身の軸で実寸へ戻し、胴の動きで柄を引き伸ばさない。
    pinnedArrowRenderScale: true, // 描く直前に体格が替わっても、刺さった矢へ胴の倍率を重ねない。
    arrowRainGroundCue: false, // 槍列を白黒の帯で囲まない。矢の影・声・回避先の印は残す。
    arrowRainPerBow: 1, // 少人数の射手から数十本の飾り矢を増やさない。本物の射矢は残す。
    groundedFalls: true, // 落とした槍は倒れた体の向きに沿わせる。
    longitudinalSpearFalls: true, // 長柄を中央の斜面へ回さず、石突と穂先で支える。
    terrainContactFalls: true, // 坂で足元の高さが遅れても、板床と誤認して亡骸を浮かせない。
    slopeContactFalls: true, // 携帯でも寝た腰と胸の下で坂を支える。
    settledFalls: true, // 軽い姿へ替わった亡骸も、胴・腰・頭を地へ下ろす。
    slopeLitter: true, // 刀や弓、落ちた笠も坂へ沿わせる。形と材質は使い回す。
    settleSideFalls: true, // 横へ崩れた体は、ひねった途中の姿勢で宙に止めない。
    settleFallenLimbs: true, // 倒れ切った手足を地へ下ろし、曲げた膝を宙に残さない。
    spreadFalls: true, // 同じ足元へ亡骸と得物を積み重ねない。
    crumpledFlags: true, // 落ちた背旗は皺のある共有形へ。拡大された硬い板を残さない。
    horseCoat: (style, seed) => ({ ...style, ...(seed % 2
      ? { coat: 0x5a321c, mane: 0x321b10, points: 0 }
      : { coat: 0x2a1c14, mane: 0x0e0b09, points: 1 }) }),
    time: 'dusk',
    proceduralSky: true,   // 11/8 critic60 八1：空の写真の左右の継ぎ目が縦の線に見えた。続いた計算の空にする
    unitNightScale: 0, // 夜の具足だけを白く縁取らず、地面と同じ月光・篝火・既存の補光で照らす。
    // 台地を高い峰で囲まず、遠い丘陵の低い稜線を残す。
    mountainScale: 0.3,
    winter: true,      // 浜松市の解説には降雪の記述もある。天候は断定せず、積雪なしの冬景色で復元。
    fogFar: 300,
    // 11/18 owner-4（司令塔：kaito「遠くは描かない・身の回りを最高に」）：iPhone 16 Pro 実機で 18fps。携帯は霧の端を九十mへ寄せ、霧の先の兵・建物・草木を描かない（本人の近くの兵と斬り合いは変えない）
    clearAir: isTouch ? false : undefined,
    battleViewDistance: isTouch ? 90 : 110, // 共通の八十歩の霞で、五十五m 先の武田の騎馬と両翼が暗い塊に沈んだ（10/29）。兵数は増やさない。
    smokeFogFloor: 100,
    nightFogFar: 200,
    nightFill: 0.3,
    nightMoonMin: 0.55, // 退き道が読める月の向きは保ち、日没後の白い照りを抑える。
    allyShoulderMark: 0xc3b58d, // 肩の合印はくすんだ布色にし、具足から金札のように浮かせない。
    allyFlagBoost: 0.08,
    pineOnly: true,
    solidFoliage: false, // 既存の折った葉房を使い、黄緑の塊が水平な棚に並ぶ形を避ける。
    branchFoliage: false, // 厚い多角形の葉板をやめ、既存の透ける松葉の共有房を使う。
    unevenCrowns: true, // 枝張りを一本ずつ変え、同じ形の松が並ぶ見え方を抑える。
    raggedPineCrowns: true, // 近景も遠景も葉房を折って高さを散らし、明るい横板の並びを崩す。
    nearTreeFadeRadius: 5.5, // 退く途中の視点へ入る幹と枝を早めに透かし、追手と道を見せる。
    closedFarCrowns: true, // 地図の外の雑木は、面の継ぎ目を閉じて影絵の裂けを防ぐ。
    noBamboo: true,
    winterGrass: true,
    susukiSize: 1, // 道の脇の株を低くし、肩越しの視点と坂の追手を穂で覆わない。
    tuftTint: 0xb5a58c, // 穂と葉の白い照りを抑え、冬の土になじませる。
    susukiTint: 0x9b8969, // 大きな薄の株にも枯れ色を付け、白い切り絵のような照りを抑える。
    nearGrassTint: 0xc9bba3,
    lowBamboo: true,
    wind: [0.8, 0.6],
    muddy: 0.2,
    // 台地と坂に描いた三角形へ岩の腹まで据え、浮く石と離れた根草を残さない。
    // 設営時だけ既存の接地処理を使い、歩く床・退く道・兵の数は変えない。
    groundedSlopeRocks: true,
    rockDrawGround: true,
    rockSlopeContact: true,
    rockLowerRimContact: true,
    curvedRockTufts: true,
    litRockTufts: true,
    patchyGround: true, // 共用の土の絵の湿乾差を出し、冬の原を一色の板にしない。
    softEarthCrust: true, // 土塊の升の境で陰を切らず、退き道に四角い敷石模様を残さない。
    plainGrassGround: true, // 草の絵の円い窪みを省き、冬の原を輪模様で埋めない。
    subtleMudRelief: true, // 丸い窪みを原一面に並べず、踏まれた泥の所へ薄く残す。
    softPathSoil: true, // 道の泥を距離でなだらかに薄め、格子ごとの濃淡の段を抑える。
    pathWidth: 4,
    terrainTriangles: true, // 足場を描く三角形にそろえ、坂の折れで足を浮かせない。
    groundedSlopeRocks: true,
    rockDrawGround: true,
    rockSlopeContact: true,
    rockLowerRimContact: true, // 回転した岩の腹も設営時だけ土へ据える。
    paths: [...FIELD_PATHS, ...PEOPLE_PATHS],
    height,
    tint(x, z, h, c) {
      // 枯れ草の斑でも草の割合を残す。一色にすると草むらまで消えてしまう。
      const patch = 0.5 + 0.5 * Math.sin(x * 0.075 + Math.cos(z * 0.09)) * Math.cos(z * 0.065);
      // 草の割合は緑と赤・青の差から読む。枯れ色は下の描画で足す。
      c.r = 0.32 + patch * 0.06; c.g = 0.38 + patch * 0.06; c.b = 0.20 + patch * 0.04;
      const ditch = hamaDitch(x, z); if (ditch > .1) c.setRGB(.29, .23, .15);
      const d = saiDepth(x, z); if (d > 0.5) c.multiplyScalar(1 - Math.min(0.35, d * 0.05));
      // 台地を下った在所の小さな畑。原の上は採草地のまま残す。
      const vd = Math.hypot(x - MURA.x, z - MURA.z);
      if (vd < 30) c.lerp({ r: 0.5, g: 0.4, b: 0.22 }, 0.3 * Math.max(0, 1 - vd / 30));
      // 共通の道の色を草色で塗り戻さない。味方が下る道筋を夜の地面にも残す。
      const roadX = z < 104 ? 10 + 4 * Math.max(0, z - 60) / 44 : z < 136 ? 14 : 14 * Math.max(0, (171 - z) / 35);
      if (z > 56 && z < 171 && Math.abs(x - roadX) < 4) { c.r = 0.46; c.g = 0.36; c.b = 0.23; }
      // 追分から北西の祝田坂へ続く道も、草色で塗り戻さない。
      if (fieldLane(x, z) || peopleLane(x, z, PEOPLE_PATH_WIDTH)) c.setRGB(0.46, 0.36, 0.23);
    },
    // 坂から城口まで道を空ける。最後の曲がり角に木を生やさない。
    clear: (x, z) => peopleLane(x, z) || Math.hypot(x - MURA.x, z - MURA.z) < 16 ||
      Math.hypot(x - TOWN.x - 8, z - TOWN.z) < 20 || Math.hypot(x - FUSAI.x, z - FUSAI.z) < 13 ||
      (x > -32 && x < 38 && z > -120 && z < IE_HQ_Z + 18) ||
      (Math.abs(x) < 26 && z >= 150 && z < HAMA.z + 12) || Math.hypot(x, z - TAKEDA_JIN.honjin.z) < 22,
    trees: 300,
    tufts: 5200,
    // 持ち場の北（武田の旗の列の手前）には木を立てない。遠目の葉の板が宙に浮く灰の板に見えた（10/29）。台地の向こうの木立は影絵で描く。
    treeDensity: (x, z) => (Math.abs(x) < 150 && z > -200 && z < -45 ? 0 : Math.abs(x) < 130 && z > -220 && z < 160 ? 0.08 : 0.7),
    // 指定林は共通の道の除外を通らない。西の見物場所と崖へ回る里道から、林の半径ごと離す。
    // 林の位置は遊びの復元。本数と共有する木の形は保つ。
    groves: [{ x: -54, z: -18, r: 9, n: 6 }, { x: -64, z: 76, r: 11, n: 7 }, { x: -106, z: 28, r: 14, n: 18 }, { x: 80, z: -40, r: 14, n: 18 }, { x: 60, z: 100, r: 12, n: 14 }],
    terrainTags: true,   // F1：坂・森・道で速さと疲れが変わる（terrain_tags.js）
    fleeOut: (x, z, team) => team === 1 && z < -160,
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); return s && !s.isStruct && !m && d > 0 ? d * k : d; }; }   // 11/1：刃の一太刀を def.cutFloor 倍に（この戦だけ）
    const W = rt.world;
    const F = rt.flags;
    mikataPlainTokugawa(rt);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・霜枯れの草（def.timeslip）
    // 11/7 critic60（八1）：この戦だけの胸の高さの芒の群れ（五百株）は、夕日の逆光で焦げ茶の案山子や人影の列に見えた。
    //   野の芒は共通の冬の芒（winterGrass・白い穂）に任せ、この群れは置かない。
    yield 1; mikataFieldLitter(rt);
    mikataFieldMottle(W);
    // 薄暮の残照がある空に、大粒の白点を敷き詰めない。この戦の星だけを控える。
    if (W.stars) {
      W.stars.geometry.setDrawRange(0, 240);
      W.stars.material.size = 0.65;
      W.stars.material.opacity = 0.25;
    }
    // 下知が替わったら古い合図を消す。退く音は、戻る場所も一緒に伝える。
    const signalCue = rt.signalCue;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.signalCue = function (o) {
      if (o.kind === 'main') { o.cue = ''; o.cueT = 0; }
      signalCue.call(this, o);
      if (o.kind === 'main' && o.cue && this.cueAt?.nobiki === this.t)
        o.cue = '退き太鼓。浜松城の口へ退け';
    };
    yield 1; lostCauseNote(rt, '浜松城へ生きて戻れ');
    // 旧暦二十二日の宵に満月を出さない。道を読むための補光と星は保つ。
    W.moon.layers.disableAll();
    // 東の淡い補光は影を作らず、黒い具足・馬の脚に光の面を残す。
    const rim = new THREE.DirectionalLight(0xe7ddc4, 1.1);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.rim = rim;
    rim.position.set(70, 38, 35); rim.target.position.set(0, 0, LINE_Z);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.scene.add(rim, rim.target);
    // 本陣を動かさず、高い幟の塊で北の奥行きを見せる。
    // 11/20 K470（cloud-37）：±10m の幟は信玄の旗本（±6m ほど）の外に旗だけ立った。旗本の中（±6m）に寄せる
    yield 1; for (const x of [-6, -3, 0, 3, 6])
      rt.scene.add(nobori(W, x, TAKEDA_HQ_Z + (x ? 2 : 0), x === 0 ? 'furin' : 'yose_takeda_mikata', x === 0 ? 10 : 8));
    yield 1; mkFarFlagsAndHills(rt);
    yield 1; mikataAllyBannerRows(rt);
    // 武田の騎馬の群れ（10/29 点付け「騎馬の群れが見えない」）：始めから、軽い大軍の騎馬の塊が北の野を駆け寄せ、
    // 二十五秒のころ持ち場の五十五m ほど先で止まる（本人から四十四m の内の軽い兵は描かれないため）。土煙は軽い大軍が駆ける間に自分で上げる。見せるだけで当たりも本物の兵も持たない。
    // 10/29 夜：四十四騎は持ち場から六十一m 先で横110・縦22画素にしか写らず、先手の幟の帯に紛れた。横に広い百十騎の群れにし、
    // 持ち場の右前の開けた野（先手の幟の帯の陰にならない側。右翼の手前）を、土手の手前の三十m ほど先まで寄せる。二十五秒のころはまだ駆けて土煙を上げている。
    // この群れだけ、軽い兵を隠す輪を四十四m から二十四m に縮める（持ち場の本物の兵とは重ならない所を駆けるため）。
    yield 1; F.kibaDA = rt.world.addDistantArmy({ x: 26, z: -122, w: 24, d: 10, count: 110, kind: 'cavalry', team: 1, armor: AR.takeda, flag: 'takeda', facing: 0, seed: 15761, host: false });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    if (F.kibaDA?.army) { if (F.kibaDA.army.U) F.kibaDA.army.U.uRealNear = { value: 24 }; F.kibaDA.army.noWake = true; F.kibaDA.moveTo(29, -41, 27, { charge: true }); F.kibaDustT = 0; }
    // この戦だけ携帯の小さな印を拡大する。札を毎コマ増やさず、戦が終われば外す。
    yield 1; const guideStyle = document.createElement('style');
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    guideStyle.textContent = `
/* 下知と人物紹介は本文だけを送り、出陣の釦を押し出さない。 */
html body #hud.mikata-guide #intro:has(#intro-go) > .card.card {
  display:flex; flex-direction:column; align-items:stretch;
  width:min(560px, calc(100vw - 32px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)));
  height:min(640px, calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)));
  max-height:calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important;
}
html body #hud.mikata-guide #intro:has(#intro-go) .intro-reading {
  flex:1 1 0; min-height:0; box-sizing:border-box;
  width:100%; overflow-y:auto; touch-action:pan-y; pointer-events:auto;
  overscroll-behavior:contain; padding-bottom:16px; scroll-padding-bottom:16px;
}
#hud.mikata-guide #intro-go { flex-shrink:0; }
/* 最初の案内を一行に収め、語尾だけを次の行へ送らない。 */
#hud.mikata-guide #battle-opening span { max-width:min(360px, 60vw); }
#hud.mikata-guide .mk.main:not(.red):not(.edge)::before { width:22px; height:22px; border-width:3px; background:#f3d98a; box-shadow:0 0 0 2px #14120f; animation:none; }
#hud.mikata-guide .mk.main.large-way.edge { padding-top:40px; }
#hud.mikata-guide .mk.main.large-way.edge::after { content:''; top:0; width:0; height:0; border:12px solid transparent; border-bottom:24px solid #f3d98a; border-top:0; font-size:0; }
#hud.mikata-guide .bl #h-hp i { height:8px; }
/* 草や具足へ操作の字を直に重ねず、左右クリックも一行で読める幅を取る。 */
html:not(.touch) #hud.mikata-guide:not(.ending):not(:has(#intro:not([hidden]))) #h-bottom { opacity:1; }
html:not(.touch) #hud.mikata-guide #h-bottom .slot {
  width:auto; min-width:72px; padding:4px 8px;
  background:#14120f; color:#ece4d2; opacity:1;
  font-size:max(13px, calc(13px * var(--text-scale, 1))); line-height:1.4;
}
html:not(.touch) #hud.mikata-guide #h-bottom .slot em {
  width:auto; white-space:nowrap; color:#ece4d2; opacity:1;
}
/* 背の高い画面では知らせを左へ置き、右上の地図と退路を隠さない。 */
@media (min-height:501px) {
  /* 畳んだ任務の共通指定にも優先し、右上への寄せと幅・高さを持ち越さない。 */
  html body #hud.mikata-guide #battle-notices:not(.choosing),
  html body #hud.mikata-guide #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
    position:absolute !important; left:calc(16px + env(safe-area-inset-left, 0px)) !important;
    right:auto !important; top:calc(104px + env(safe-area-inset-top, 0px)) !important;
    bottom:auto !important; transform:none !important;
    width:min(320px, 30vw) !important; max-height:calc(100% - 304px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important;
    box-sizing:border-box; overflow-y:auto; overflow-x:hidden;
  }
  /* 共通の本文の flex-basis:0 と高さ自動を組み合わせると、本文が潰れる。
     読む高さを確保し、長い紹介だけを本文の中で送る。 */
  html body #hud.mikata-guide #intro:has(#intro-go) > .card.card { height:auto; max-height:min(600px, 72dvh) !important; }
  html body #hud.mikata-guide #intro:has(#intro-go) .intro-reading { flex:0 1 auto; }
}
/* 構える向き・気力・連撃を別の場所へ置き、本人の顔と穂先を空ける。 */
#hud.mikata-guide #crosshair .range-cue { top:auto; bottom:calc(100% + 24px); }
#hud.mikata-guide #staring { left:calc(50% - 90px); top:calc(50% - 70px); }
#hud.mikata-guide #staring + .combat-cue-label { left:calc(50% - 90px) !important; top:calc(50% - 46px) !important; transform:translateX(-50%); white-space:nowrap; font-size:max(12px, calc(12px * var(--text-scale, 1))) !important; }
#hud.mikata-guide #combo { left:calc(50% + 64px); top:calc(50% + 48px); }
/* 字の途中で札を切らず、長い時は共通の知らせ欄全体で送る。 */
#hud.mikata-guide #battle-notices:not(.choosing) :is(#subtitle,.battle-notice,#tutorial,#situation,#skiphint) { max-height:none !important; overflow:visible !important; }
#hud.mikata-guide #battle-notices #subtitle .sp { display:inline; margin-right:4px; }
/* 非表示の台詞を共通の display:block で広げず、警告の上の空札を畳む。 */
html body #hud.mikata-guide #battle-notices #battle-message > div#subtitle:is([hidden],.notice-muted,:empty),
html body #hud.mikata-guide #battle-notices > #battle-message[hidden] { display:none !important; }
#hud.mikata-guide #battle-notices #banner :is(.brush,small) { display:block; white-space:normal; overflow:visible; }
#hud.mikata-guide #battle-notices:not(.choosing) #objectives li.cur { max-height:none; overflow:visible; }
/* 種別札を隠した後も二列組みや内容幅の縮小を持ち越さない。判断中の任務も同じ一列で読む。 */
html body #hud.mikata-guide :is(#battle-notices,#choice-tasks) #objectives:not(.expand) {
  width:100% !important; min-width:0 !important; max-width:100% !important;
  box-sizing:border-box; flex:0 0 auto;
}
html body #hud.mikata-guide :is(#battle-notices,#choice-tasks) #objectives:not(.expand) #obj-list li.cur {
  display:block !important; width:100% !important; min-width:0 !important;
  box-sizing:border-box; height:auto !important; max-height:none !important;
}
html body #hud.mikata-guide :is(#battle-notices,#choice-tasks) #objectives:not(.expand) #obj-list li.cur > :is(.obj-text,small,.opb) {
  width:100% !important; min-width:0 !important;
  max-width:100% !important; box-sizing:border-box; grid-column:1 / -1;
}
html body #hud.mikata-guide :is(#battle-notices,#choice-tasks) #objectives:not(.expand) #obj-list li.cur :is(.obj-text,.obj-now) {
  display:block !important; width:100% !important; min-width:0 !important;
  writing-mode:horizontal-tb; white-space:normal !important; overflow-wrap:anywhere;
  font-size:max(16px, calc(16px * var(--text-scale, 1))) !important; line-height:1.4 !important;
}
#hud.mikata-guide #battle-notices:not(.choosing) #objectives li.cur small { display:block !important; font-size:max(12px, calc(12px * var(--text-scale, 1))); line-height:1.3; }
/* 構えの時も下知を同じ墨の札に収める。敵の脇へ裸の文字を持ち出さない。 */
html body #hud.mikata-guide.guard-button-help #battle-notices #objectives:not(.expand):has(.guard-action-button) {
  position:relative !important; inset:auto !important; width:100% !important; max-width:100% !important;
  padding:6px 8px !important; background:#14120f !important;
}
/* 構えと回避は一時の操作。持ち場の下知も同じ札に残す。 */
/* 矢の危険では共通指定が任務全体を隠す。選ばれた札だけ見せ、隠した札は戻さない。 */
html body #hud.mikata-guide.rain-danger #battle-notices #objectives.keep-dodge-task:not([hidden]):not(.notice-muted) {
  visibility:visible !important;
}
html body #hud.mikata-guide.wait-guard-active #battle-notices #objectives.keep-guard-task:not(.expand) { display:block !important; }
html body #hud.mikata-guide #battle-notices #objectives:not(.expand) #obj-list { display:block !important; }
html body #hud.mikata-guide.guard-button-help #battle-notices #objectives:not(.expand) > #obj-list { display:block !important; }
/* 共通の「接敵中は操作だけ」の指定より優先し、持ち場と下知までの補足を残す。 */
html body #hud.mikata-guide.combat-brief #battle-notices:not(.choosing) #objectives.keep-combat-task.has-action:not(.expand):has(.battle-action:not([hidden])) #obj-list,
html body #hud.mikata-guide #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) > #obj-list,
html body #hud.mikata-guide #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) #obj-list li.cur :is(.obj-text,.obj-now),
html body #hud.mikata-guide #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) #obj-list li.cur > small:not(.obj-cue):not(.goal-place) {
  display:block !important; max-height:none !important; overflow:visible !important;
  white-space:normal !important; -webkit-line-clamp:unset; line-clamp:unset;
}
html body #hud.mikata-guide #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) #obj-list li.cur > small:not(.obj-cue):not(.goal-place) {
  font-size:max(13px, calc(13px * var(--text-scale, 1))); line-height:1.5;
  background:#14120f; color:#ece4d2; padding:4px 6px; margin-top:4px;
}
#hud.mikata-guide .battle-action .guard-action-button { width:100%; min-height:48px; font-size:max(16px, calc(16px * var(--text-scale, 1))); white-space:normal; }
#hud.mikata-guide .battle-action .guard-action-button small { font-size:max(13px, calc(13px * var(--text-scale, 1))); }
html body #hud.mikata-guide:is(.dodge-active,.rain-danger) #battle-notices #objectives:not(.expand) li.cur :is(small.obj-cue,small.goal-place),
html body #hud.mikata-guide #battle-notices #objectives.has-action:not(.expand) li.cur small.obj-cue { display:none !important; }
@media (max-height:500px) {
  html body #hud.mikata-guide #intro:has(#intro-go) > .card.card { padding:12px 16px; gap:8px; }
  #hud.mikata-guide #intro .intro-reading { padding:4px 8px 12px; }
  /* 正面の槍列を空け、任務は右上へ寄せる。判断中の札は共通の配置を使う。 */
  html body #hud.mikata-guide #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
    left:auto !important; right:calc(16px + env(safe-area-inset-right, 0px)) !important;
    top:calc(60px + env(safe-area-inset-top, 0px)) !important; bottom:auto !important;
    transform:none !important; width:min(304px, 38vw) !important;
  }
  /* 今の任務は、味方の通過・待つ向き・下知までの秒数も残す。心得だけ畳む。 */
  html.touch #hud.mikata-guide #battle-notices:not(.choosing) #objectives:not(.expand) li.note { display:none !important; }
  html.touch #hud.mikata-guide > #battle-log-entry { width:80px !important; min-height:44px; box-sizing:border-box; }
  /* 細い朱の線だけでは傷の深さが分からない。歩く操作を塞がず二段で残す。 */
  html.touch body #hud.mikata-guide .bl { gap:4px; }
  html.touch body #hud.mikata-guide:not(.ending):not(:has(#intro:not([hidden]))) .bl { opacity:1 !important; }
  html.touch body #hud.mikata-guide .bl #h-sta { display:none !important; }   /* 気力の棒と字は出さない（命の棒だけ。kaito 10/22・10/23） */
  /* 命の見出しに三十二画素の列を使わない。数字と傷も同じ札に収める。 */
  html.touch body #hud.mikata-guide .bl #h-hp {
    display:grid !important; grid-template-columns:max-content minmax(0,1fr) !important;
    width:100%; min-width:0; max-width:100%; gap:4px 8px; line-height:1.4;
  }
  html.touch body #hud.mikata-guide .bl #h-hp em {
    min-width:0; width:100%; box-sizing:border-box; overflow-wrap:anywhere;
    font-size:max(16px,calc(16px * var(--text-scale,1))) !important;
  }
  html.touch body #hud.mikata-guide .bl #h-sta span,
  html.touch body #hud.mikata-guide .bl :is(#h-hp,#h-sta) em:not([hidden]) { display:block !important; font-size:max(12px,calc(12px * var(--text-scale,1))); color:#ece4d2; }
  /* 命と残量は共通の一行だけを使い、同じ升に見出しを重ねない。 */
  html.touch body #hud.mikata-guide .bl #h-hp > span,
  html.touch body #hud.mikata-guide .bl :is(#h-hp,#h-sta) em[hidden] { display:none !important; }
  html.touch body #hud.mikata-guide .bl :is(#h-hp,#h-sta) em { grid-column:1 / -1; text-align:left; white-space:normal; max-width:none; }
  html.touch body #hud.mikata-guide .bl #h-hp.deep :is(span,em) { color:#e38a74; }
  html.touch body #hud.mikata-guide .bl #h-sta i { height:5px; }
  /* 回避の丸に幅を取りすぎず、「押し続ける」の語尾まで同じ行へ収める。 */
  html.touch body #hud.mikata-guide .dodge-button .dodge-gesture { width:44px; height:44px; }
  html.touch body #hud.mikata-guide .dodge-button span { flex:1; }
  html.touch body #hud.mikata-guide .dodge-button b {
    font-size:max(18px,calc(18px * var(--text-scale,1)));
    word-break:keep-all; overflow-wrap:normal;
  }
  /* 共通の二十五％の制限より優先し、構える釦と持ち場を丸ごと収める。 */
  html body #hud.mikata-guide.compact-battle #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
    max-height:min(40vh, calc(100% - var(--notice-top, 60px) - env(safe-area-inset-top, 0px) - max(96px, var(--notice-floor, calc(96px + env(safe-area-inset-bottom, 0px)))))) !important;
  }
  /* 長押しは攻撃釦の上へ。任務欄もその上で止め、秒数を釦で覆わない。 */
  html.touch body #hud.mikata-guide #wait-guard {
    top:auto; bottom:calc(112px + env(safe-area-inset-bottom, 0px));
    width:208px; height:80px; min-height:80px; padding:6px; overflow-y:auto;
    grid-template-columns:28px minmax(0, 1fr) 24px; column-gap:6px; row-gap:2px;
    border-width:2px; border-radius:10px;
  }
  html.touch body #hud.mikata-guide #wait-guard svg:first-child { width:28px; height:40px; }
  html.touch body #hud.mikata-guide #wait-guard svg + svg { width:24px; height:32px; }
  html.touch body #hud.mikata-guide #wait-guard span { font-size:max(18px, calc(18px * var(--text-scale, 1))); }
  html.touch body #hud.mikata-guide #wait-guard small { font-size:max(13px, calc(13px * var(--text-scale, 1))); }
  html.touch body #hud.mikata-guide.wait-guard-active #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
    max-height: min(40vh, calc(100% - 60px - env(safe-area-inset-top, 0px) - 112px - env(safe-area-inset-bottom, 0px) - 80px - 16px)) !important;
    overflow-y:auto; overflow-x:hidden;
  }
  html.touch body #hud.mikata-guide.wait-guard-active #objectives:not(.expand) .battle-action { display:none !important; }
}
`;
    // 下知は上端の片側へ。操作や待ち時間は残し、中央の敵と槍を空ける。
    guideStyle.textContent += `
html:root body #hud.mikata-guide.single-guide #battle-notices:not(.choosing) #objectives#objectives.route-summary:not(.ground-order):not(.expand) {
 left:auto !important; right:calc(12px + env(safe-area-inset-right,0px)) !important;
 top:calc(12px + env(safe-area-inset-top,0px)) !important; transform:none !important;
 width:256px !important; max-width:36vw !important; padding:5px 8px !important;
 background:linear-gradient(110deg,rgba(35,29,21,.82),rgba(35,29,21,.58)) !important;
 border:0; border-left:2px solid #c2a25a; box-shadow:none;
}
html:root body #hud.mikata-guide.single-guide #battle-notices #objectives#objectives.route-summary:not(.expand) #obj-list li.cur :is(.obj-text,.obj-now) {
 font-size:max(16px,calc(16px * var(--text-scale,1))) !important; line-height:1.35 !important;
}
html:root body #hud.mikata-guide #battle-notices #objectives.keep-combat-task:not(.expand) #obj-list li.cur > small:not(.obj-cue):not(.goal-place) {
 background:transparent; padding:2px 0; margin-top:2px; line-height:1.3;
}
/* 背の高い画面では下知を左の知らせ欄へ戻す。地面に沿う札は共通の配置を保つ。 */
@media (min-height:501px) {
 html:root body #hud.mikata-guide.single-guide #battle-notices:not(.choosing) #objectives#objectives#objectives:not(.ground-order):not(.expand) {
  position:relative !important; inset:auto !important; transform:none !important;
  width:100% !important; max-width:100% !important; box-sizing:border-box;
 }
}
`;
    yield 1; document.head.appendChild(guideStyle);
    rt.hud.root.classList.add('mikata-guide');
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    mikataBoard(rt);
    // 始まりの札は戦の名・年・両軍・二三行・出陣の釦だけ（kaito 五4）。人物紹介は札に出さない（11/5）。
    const intro = rt.hud.intro;
    rt.hud.intro = function (...args) {
      intro.apply(this, args);
      const reading = this.root.querySelector('#intro .intro-reading');
      const people = reading.querySelectorAll('.intro-person');
      if (!people.length) return;
      for (const person of people) person.remove();
    };
    const dispose = rt.dispose;
    rt.dispose = function () {
      guideStyle.remove();
      this.hud.intro = intro;
      this.hud.root.classList.remove('mikata-guide');
      return dispose.call(this);
    };
    const dropWeapon = rt.army.dropWeapon;
    rt.army.dropWeapon = function (u) {
      dropWeapon.call(this, u);
      fallenSpear(this, u);
    };
    // 内部の史実札（HIST_A=根拠強い／HIST_B=推定復元／GAME_C=ゲーム補完）。表には出さない
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    F.hist = { plateau: 'HIST_A', saigagake: 'HIST_A', gyorin: 'HIST_B', kakuyoku: 'HIST_B', hamamatsuFar: 'GAME_C', ifWin: 'GAME_C' };
    F.step = 0; F.ek = 0; F.ak = 0; yield 1; F.routSaid = new Set();
    F.warnedGuns = new WeakSet();
    // 独立した中央の矢の札は任務に重なる。警告も既存の二枠へ収める。
    F.rainNoticeUntil = 0;
    rt.army.hooks.onArrowRain = (volley, under) => {
      if (!under || volley.team === rt.player.u.team || rt.t < 5 || rt.over || rt.ended || F.ending) return;
      F.rainNoticeUntil = Math.max(F.rainNoticeUntil, rt.t + volley.T + 0.4);
    };
    const bark = rt.bark;
    rt.bark = function (text, ...args) {
      // 同じ斉射を台詞と警告札の二枚にしない。薄い地面の影を探させない。
      if (this.t < F.rainNoticeUntil && /矢が来る|矢じゃ|矢の雨|笠を傾け|矢が降る/.test(text)) return;
      // 11/6 c0814（critic60・二2）：描かずの流しで「武田信玄の旗本、崩れました」「本陣前の先手が崩れた。奥の備えへ進め」
      //   「山県昌景、討死」「押せ、押せ」「敵は崩れかけておる」が出た。この日、武田の備は崩れず、徳川・織田は押されて退いた。
      if (typeof text === 'string' && (/^(敵将|武田|小山田|馬場|山県|内藤|小幡|勝頼|高坂|春日|穴山|逍遥軒|典厩|新手の|道を塞ぐ|追いすがる|台地の上の)[^、]*、(崩れました|討死)$/.test(text) ||
          /本陣前の.*崩れた|奥の備えへ進め/.test(text) || !/^(武田|敵)/.test(text) && /押せ|一押し|崩れかけて|押し込め|槍を入れよ|今こそ前へ|前へ進め|敵が崩れ/.test(text))) return;
      // 一隊の敗走の声を、まだ守っている本人への退却命令にしない。
      if (/^味方の侍「/.test(text) && /退き口を守れ|固まって退け|殿を残して下がれ|無駄死にするな|負傷の者を担げ/.test(text)) {
        if (F.ending) return;
        text = F.step === 3 ? F.dpOn && F.dpR && F.dp?.cur?.s?.kind === 'hold'
            ? '崖の東の道で殿を援護し、追手を止めよ！'
            : '味方と東の道を下り、浜松城へ退け！'
          : F.dpOn && F.dpB ? F.mkSub === 'escort'
            ? '殿を守り、浜松城へ退け！'
            : F.mkSub === 'go' || F.mkSub === 'honjin'
              ? '敵が本陣へ迫る！　家康の本陣を守れ！'
              : '味方が退く！　第二線まで退け！'
          : '味方の一隊が退く！　持ち場で槍をそろえ、下知を待て！';
      }
      return bark.call(this, text.replace(/影から出よ/g, '矢が落ちる所を離れよ'), ...args);
    };
    const say = rt.say;
    rt.say = function (speaker, text, dur) { const t2 = mikataOrderText(this, speaker, text); return t2 === '' && text ? false : say.call(this, livingVoice(this, speaker), t2, dur); };
    const hudSay = rt.hud.say;
    rt.hud.say = function (speaker, text, ...args) { const t2 = mikataOrderText(rt, speaker, text); return t2 === '' && text ? false : hudSay.call(this, livingVoice(rt, speaker), t2, ...args); };
    // 帰着の余韻も本人の視点と操作を保つ。城門の固定視点へ切り替えない。
    rt.army.mikataFront = []; rt.army.mikataCap = 4;
    rt._rfN = 3; // 敗走中に共通の救済援兵を湧かせない
    // ---- 織田の援軍：平手汎秀の手（自分の持ち場）、佐久間信盛の手 ----
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; F.hirate = yield* allyGroupK(rt, { fixed: true, name: '平手汎秀の手', anchor: { x: 260 / 16, z: LINE_Z }, facing: Math.PI, width: 8, spacing: 1, aggro: 10, noRout: true, formation: 'yari' },
      dress([{ type: 'samurai', n: 1, o: { name: '平手汎秀', invuln: false, horse: true, hat: 'kabuto_m', haori: 0x3a2a2a } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 18 }, { type: 'gun', n: 3 }], ODA));
    yield 1; F.hiraU = F.hirate.units[0];
    // 11/7：平手の討死は総崩れの退き口（『信長公記』）。持ち場の打ち合いでは倒れず、退く下知の後に討たれる（前は赤備えの前に討死の知らせが出た）
    if (F.hiraU) F.hiraU.invuln = true;
    yield 1; F.saku = yield* allyGroupK(rt, { fixed: true, name: '佐久間信盛の手', anchor: { x: 150 / 16, z: LINE_Z }, facing: Math.PI, width: 6, spacing: 1, aggro: 10, noRout: true, formation: 'yari' },
      dress([{ type: 'samurai', n: 1, o: { name: '佐久間信盛', invuln: true, horse: true, hat: 'kabuto_m', haori: 0x4a3a2a } }, { type: 'ashigaru', n: 11 }], ODA));   // 11/15 iMac三十四（K210）：14→11（本物の上限290の内）
    yield 1; F.sakuU = F.saku.units[0];
    yield 1; F.toku = yield* allyGroupK(rt, { fixed: true, faction: 'tokugawa', name: '徳川の手', anchor: { x: -125 / 16, z: LINE_Z }, facing: Math.PI, width: 8, spacing: 1, aggro: 10, noRout: true, formation: 'yari', fleeDir: { x: 0.15, z: 1 } },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 14 }], TOKU));   // 11/15 iMac三十四（K210）：名の無い徳川の手の足軽 18→14
    // 平手の鉄砲組（元亀三年、まだ数は少ない）：込めたまま待ち、寄せた所で揃えて放つ
    yield 1; F.teppo = yield* allyGroupK(rt, { fixed: true, name: '平手の鉄砲組', anchor: { x: 260 / 16, z: LINE_Z + 8 }, facing: Math.PI, width: 8, aggro: 4, noRout: true, formation: 'line' },
      dress([{ type: 'gun', n: 6 }], ODA));   // 11/15 iMac三十四（K210）：8→6
    // 11/19 K358（長の頼み・perfect_done「始め20秒に一万の味方のうち画面に二人しか見えない」）：本人のすぐ東（布陣図の水野信元の備・織田の加勢の東の端）は
    //   兵の体の無い軽い大軍（noFake で空）で、肩越しの視点の右が空いていた。本物の小さな備を布陣図の持ち場に置き、幟を背に立てる（?nomizu で前のまま）
    if (!/[?&]nomizu\b/.test(location.search)) {
      F.mizu = yield* allyGroupK(rt, { fixed: true, name: '水野信元の手', anchor: { x: TAKIGAWA_X, z: LINE_Z }, facing: Math.PI, width: 6, spacing: 1, aggro: 10, noRout: true, formation: 'yari' },
        dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 1 }], ODA));
      yield 1; rt.scene.add(nobori(W, TAKIGAWA_X - 3, LINE_Z + 6, 'oda', 6)); rt.scene.add(nobori(W, TAKIGAWA_X + 3, LINE_Z + 6, 'oda', 6));
    }
    F.oda = [F.hirate, F.saku, F.toku, F.teppo, F.mizu].filter(Boolean);
    F.guns = [F.teppo];
    F.fieldOpts = { list: null, reach: 18 };
    // 苦しい戦：一万余りで三万に当たる。味方は並の強さ
    for (const g of F.oda) { g.defMult = 1; g.dmgMult = 1; g.noRout = false; }
    // 11/6 c0814（critic60・九2・九4）：鶴翼の薄い列は持ち場で槍衾を組んで受ける。共通の「一緒に突っ込む」「目標へ連れて行く」で
    //   平手・徳川の手が逃げる先手を五十歩も追い出し、後詰がそこで止まって本人の持ち場へ寄せて来なかった。下知（段・退く道）でだけ動かす。
    yield 1; for (const g of F.oda) g.stay = true;
    // 配下は身分に応じた人数。足軽に自分の指揮する組を与えない。
    const n = RANKS[rt.G.rank].squad || 0;
    if (n) rt.makeSquad({ x: 260 / 16 + 3, z: LINE_Z + 8 }, Math.PI, [{ kind: 'spear', n }]);
    // 織田の幟は持ち場の後ろ（南）へ。始めの肩越しの視点の前で、近い旗が透けて立たないようにする。
    for (const [x, z, k] of [[260 / 16 - 4, LINE_Z + 19, 'oda'], [260 / 16 + 4, LINE_Z + 19, 'oda'], [-125 / 16, LINE_Z + 4, 'tokugawa'], [150 / 16, LINE_Z + 19, 'oda']]) rt.scene.add(nobori(W, x, z, k, 6));
    // 図の各段を保つ。後詰めは段の間へ収め、本陣のさらに北へ伸ばさない。
    // 小幡の横位置は図の西側からの推定。徳川の八隊は同じ前線に並べる。
    const fb = (o, layout) => {
      const add = W.addDistantArmy;
      W.addDistantArmy = function (p) { return add.call(this, { ...p, ...layout, flagRate: MIKATA_FLAG_RATE, kind: 'mixed', general: o.general, secondGeneral: o.secondGeneral, mon: o.mon }); };
      let b;
      // K291『戦国の軍隊』当てる事2・15：東国の鉄砲は少数、長柄を主体にする。総数は同じ。
      try { b = fieldButai(rt, { realMax: 8, mix: { ashigaru: 81, gun: 4, bow: 3, samurai: 8, cavalry: 4 }, ...o }); }
      finally { W.addDistantArmy = add; }
      // 共通の六十メートルの切り替えへ渡す。部隊自身は追加で兵を出さない。
      b.noSwitch = true;
      b._autoSwitch = () => {};
      b.light.army.noWake = false;
      b.light.army.team = b.team;
      b.light.army.jinkeiGuard = true;
      return b;
    };
    const TJpos = [];   // 武田の各備の置き場（陣構えの幕を備の後ろに張る）
    const build = (plan) => jinkeiBuild(rt, plan, (s, at) => {
      if (plan.team === 1 && at) TJpos.push({ id: s.id, x: at.x, z: at.z });
      const faction = s.flag === 'akazonae' ? 'akazonae' : plan.team ? 'takeda' : 'tokugawa';
      // 山県本人は赤備えの突撃隊に一人だけ置く。遠景の実体化で同名の将を増やさない。
      return fb({ name: s.general + 'の備', general: plan.team === 1 && s.id === 'yamagata' ? null : s.general, team: plan.team, faction,
        kind: 'ashigaru', nominal: Math.round(s.soldiers / 15), armor: AR[faction], flag: s.flag, mon: s.mon,
        at, facing: plan.facing }, plan.team
          ? { ...jinkeiDistantLayout(plan, s), w: s.id === 'oyamada' ? 18 : s.at.front === TAKEDA_SECOND ? 12 : 14, d: s.at.front > TAKEDA_SECOND ? 10 : 6,
            host: s.at.front > TAKEDA_THIRD ? 40 : false }
          : { w: 7, d: 14, host: 40 });
    });
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; F.bA = build(TOKUGAWA_JIN);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    F.bT = build(TAKEDA_JIN);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; yield* mikataCoresK(rt);
    yield 1; F.flank = [F.bA.ishikawa, F.bA.honda, F.bA.matsudaira];
    // 東の援軍は平手の手と組の持ち場から離す。後の押し合いも同じ所で行う。
    F.takiDA = W.addDistantArmy({ x: TAKIGAWA_X, z: LINE_Z, w: 7, d: 10, count: 180, facing: Math.PI, armor: AR.oda, flagTex: flagTexture('oda'), flagRate: MIKATA_FLAG_RATE, seed: 15723 });
    F.takiDA.army.team = 0;
    F.takiDA.army.noWake = true; // 押し合いの遠景へ引き継ぐまで実兵と重ねない
    yield 1; F.allB = [...Object.values(F.bA), ...Object.values(F.bT)];
    F.fieldOpts.list = F.allB;
    // 武田の頭（F7）：毎回少し違う手を打つ。正面で押す／左（徳川の鶴翼の端）を回る／右（森の側）から赤備えを先に出す
    F.tPlan = ['naka', 'hidari', 'migi'][Math.floor(Math.random() * 3)];
    // 武田の本陣（北の奥）：武田信玄と旗本。控えは軽い兵
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; F.campB = yield* campK(rt, { x: 0, z: TAKEDA_JIN.honjin.z, facing: 0, team: 1, faction: 'takeda', mon: 'takeda', armor: AR.takeda, tate: false, noUma: true, general: { name: '武田信玄', hat: 'kabuto_m', haori: 0x8a1a14 }, depth: false, guard: 15, reserve: 0, runTo: { x: 0, z: TAKEDA_HQ_Z - 20 } });
    // 11/20 クラウド35（K474「進んだ先で敵が陣を敷いているのが見える」）：武田の側は幟の林と兵だけで、陣を敷いた形（幕・陣小屋・篝火）が無かった。
    //   手本：『三方ヶ原戦役画像』『長篠合戦図屏風』の武田の備（各備の大将の後ろに花菱の幕を張り、本陣は幕の内に床几と篝火）。
    //   各備の大将の座（備の後ろ十四歩）に花菱の陣幕の囲い（口は徳川の方）、信玄の本陣の後ろに陣小屋三つと篝火。
    //   幕は当たり無し（兵の出入りと退き・後詰の道を塞がない）。陣小屋は本陣の後ろの道の外。
    yield 1; try {
      yield 1; yield* enemyJinK(rt, { mon: 'takeda', facing: 0, pts: TJpos.filter((p) => p.id !== 'shingen').map((p) => ({ ...p, big: p.id === 'oyamada' || p.id === 'yamagata' })),
        honjin: { x: 0, z: TAKEDA_JIN.honjin.z, facing: 0 }, hutName: '武田の陣小屋' });
    } catch (e) { console.warn(e); }
    // 徳川の本陣（鶴翼の後ろ）：徳川家康と旗本。鶴翼が破れると浜松城へ退く
    yield 1; F.campA = yield* campK(rt, { x: 0, z: IE_HQ_Z, facing: Math.PI, team: 0, faction: 'tokugawa', mon: 'tokugawa', armor: AR.tokugawa, compact: true, tate: false, general: { name: '徳川家康', hat: 'kabuto_m', haori: 0xe4ddcb }, guard: 15, reserve: 0, runTo: { x: -40, z: LINE_Z - 4 } });
    // 家康の本陣の後ろに「厭離穢土欣求浄土」の旗（永禄三年の大樹寺以来の徳川の本陣の旗。11/5 時代考証）
    // 11/17 K358（初めての目の写真：本陣の段で大きな白い布がカメラの前を塞いだ）：厭離穢土の幟はカメラのすぐ前に来たら薄くする（camNear）
    yield 1; for (const x of [-6, 6]) { yield 1; const nb = nobori(W, x, IE_HQ_Z + 8, 'onri', 7); nb.traverse((o) => { if (o.isMesh) o.userData.camNear = true; }); rt.scene.add(nb); }
    // 11/15 iMac四十二（K125）：総大将の家康は退く下知まで本陣を離れない。手傷で馬を返して下がらず、共通の「ちと退く」も言わせない。
    if (F.campA.general) F.campA.general.onWound = () => {};
    { const back = rt.army.hooks.onGeneralBack; rt.army.hooks.onGeneralBack = (u) => { if (u === F.campA?.general) return; back?.(u); }; }
    // 家康の馬廻・旗本の厚み（kaito 一の2「総大将は旗本に何百も守られる」）。軽い作りで本陣の後ろに控え、退く段で家康と共に下る。
    yield 1; F.ieHost = W.addDistantArmy({ x: 0, z: IE_HQ_Z + 12, w: 9, d: 4, count: 240, facing: Math.PI, armor: AR.tokugawa, flagTex: flagTexture('tokugawa'), flagRate: MIKATA_FLAG_RATE, seed: 15731 });
    F.ieHost.army.team = 0;
    F.ieHost.army.noWake = true;
    // 11/4 jin（AV7）：総大将は後方の本陣の幕の前で床几に座る（寄せられる・動くと立つ。army_anim）
    for (const H of [F.campA, F.campB]) if (H.general) H.general._crouch = true;
    // 本陣の旗本は、整った陣形のまま静かに待つ（寄ってきた敵にだけ向き直る。前へ出て乱れない）
    yield 1; for (const H of [F.campA, F.campB]) for (const g of [H.guard, H.general && H.general.group]) if (g && g.count) { g.order = 'hold'; g.formation = 'line'; g.aggro = 6; g.seekRange = 10; }
    // 共通の本陣は護衛を南側に置く。北向きの家康の護衛は敵側へ戻す。
    F.campA.guard.anchor.z = IE_HQ_Z - 11;
    // 本陣には後から名のある供も加わる。一人用の列に重ねない。
    if (F.campA.general) F.campA.general.group.width = 6;
    // 11/16 iMac n-mikata（K340・act bot「徳川家康の本陣10人が (5,22) で重なる」）：八十秒ごろに加わる供十人の二列目以降が、幕の前の壁（z=20）を
    //   挟んで詰まっていた。家康の組の要を幕の内の真ん中寄り（z=25）に置き、列が幕の内に収まるようにする。
    if (F.campA.general) F.campA.general.group.anchor.z = IE_HQ_Z - 1;
    yield 1; for (const u of F.campA.guard.units) { yield 1; u.pos.z -= 22; u.pos.y = W.heightAt(u.pos.x, u.pos.z); }
    // 信玄の護衛は高坂の三陣の遠景の中に立っていた（実兵と軽い兵が重なる・11/5）。幕の前の三陣の後ろへ寄せる。
    F.campB.guard.anchor.z -= 6;
    // 11/16 iMac n-mikata（K340・act bot「武田信玄の旗本15人が (-6,-101) で重なる」）：共通の全力（all_out.js）が開戦16秒で信玄の旗本を
    //   「かかれ」で本陣から出していた。信玄は床几を動かず、旗本も本陣に留まる（stay）。
    F.campB.guard.stay = true;
    for (const u of F.campB.guard.units) { yield 1; u.pos.z -= 6; u.pos.y = W.heightAt(u.pos.x, u.pos.z); }
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; F.shingariG = yield* allyGroupK(rt, { fixed: true, faction: 'tokugawa', name: '徳川の退き口の守り', anchor: { x: -18, z: IE_HQ_Z + 12 }, facing: Math.PI, order: 'hold', width: 6, aggro: 10 },
      // 11/7 critic60（二4）：殿を務めて討死した家康の叔父・本多忠真を、この隊の頭として馬上に立てる（頭上に名）。
      //   退く段では崖の東の道の途中（z=104）で北へ向いて踏みとどまり、下る主人公の脇に残る姿を見せる。
      dress([{ type: 'samurai', n: 1, o: { name: '本多忠真', horse: true, hat: 'kabuto_m' } }, { type: 'ashigaru', n: 6 }], TOKU));
    yield 1; F.shingariG.stay = true;   // 本陣の脇の退き口を守る。台地の前へ追い出さない（11/6 c0814）
    // 犀ヶ崖の両の縁（崖は登れぬ。人も馬も東の道へ回る）
    yield 1; for (let x = SAI.x0; x < SAI.x1; x += 8) { yield 1; const x2 = Math.min(SAI.x1, x + 8); solidSeg(x, SAI.z - SAI.hw - 1, x2, SAI.z - SAI.hw - 1); solidSeg(x, SAI.z + SAI.hw + 1, x2, SAI.z + SAI.hw + 1); }
    // 村は水に乏しい原の上から東南の麓へ移す。見物人は坂の肩、家の者は南の戸口から東へ逃げる。
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    rt.scene.add(hut(W, MURA.x, MURA.z, 6, 5, 0.2, { h: 2.6 }));
    rt.scene.add(hut(W, MURA.x + 10, MURA.z - 6, 5, 4, 0.5, { h: 2.4 }));
    rt.scene.add(tawara(W, MURA.x - 6, MURA.z + 6, 0.3, 5));
    yield 1; rt.scene.add(hut(W, TOWN.x, TOWN.z, 6, 5, 0));
    rt.scene.add(hut(W, TOWN.x + 16, TOWN.z, 5, 4, 0));
    rt.scene.add(dou(W, FUSAI.x, FUSAI.z, 10, 7, Math.PI));
    // 追分の道は地面の道だけで見せる。字の印は出さない（印は行き先の一つだけ。11/5）
    // 城口は元の幅を保つ。画質「高」だけ土塁の上の板塀へ替える。
    const high = true;
    const bankTop = Object.create(W);
    bankTop.heightAt = (x, z) => W.heightAt(x, z) + 1.05;
    for (const [seg, nx, nz] of [
      [[-24, HAMA.z - 12, -5, HAMA.z - 12], 0, -1], [[5, HAMA.z - 12, 24, HAMA.z - 12], 0, -1],
      [[-24, HAMA.z - 12, -24, HAMA.z + 24], -1, 0], [[24, HAMA.z - 12, 24, HAMA.z + 24], 1, 0],
      [[-24, HAMA.z + 24, 24, HAMA.z + 24], 0, 1],
    ]) {
      yield 1; if (high) {
        yield 1; rt.scene.add(dorui(W, seg, nx, nz, { h: 1.1, w: 3, capEnds: true, closeBack: true }));
        // 写真の土塁上の板塀は笠板で雨を逃がす。尖った乱杭の輪郭を板塀へ重ねない。
        rt.scene.add((yield* castleBoardFenceK(bankTop, seg, { h: 2.1, boardCap: true })));
        Object.assign(solidSeg(...seg, .15), { missileH: 3.15, missileType: 'wood' });
      } else rt.scene.add(palisade(W, seg, { solid: true, h: 2.4 }));
    }
    // 横堀の縁で止め、中央の土橋だけを通す。柵・門と同じ当たりへ渡す。
    for (const side of [-1, 1]) solidSeg(side * 8, HAMA.z - 20, side * 28, HAMA.z - 20, .3);
    yield 1; rt.scene.add(kabukimon(W, HAMA.x, HAMA.z - 12, 10, Math.PI, { doors: false }));
    // 城門の扉：退く間から終わりまで開けたまま（K306 本の見開き「開け放った城門」・mikatagahara/hamamatsu.js）
    rt.flags.hamaDoor = tobira(W, HAMA.x, HAMA.z - 12, 9.6, Math.PI, { h: 3.2 });
    rt.flags.hamaDoor.userData.open();
    rt.scene.add(rt.flags.hamaDoor);
    if (high) {
      yield 1; mikataFieldProps(rt);
      yield 1; mikataSupplyYard(rt);
      // 丸太を交互に組んだ井楼。下の板囲いと中段で二重の姿を出す。
      // 写真の通し柱は垂直。横木は段ごとに組み順を替え、四隅へ木口を突き出す。
      // 高さ・屋根・床・上り口は保ち、共通部品の遠景用の粗い形も使う。
      yield 1; rt.scene.add(yagura(W, -20, HAMA.z - 6, { height: 7.2, boarded: true, logFrame: true, mon: 'tokugawa', team: 0 }));
      rt.scene.add(yagura(W, 20, HAMA.z + 18, { height: 7.2, boarded: false, logFrame: true, mon: 'tokugawa', team: 0 }));
      // 写真の古い板葺きに寄せ、灰色の雨褪せと差し替え板の茶を既存の頂点色で混ぜる。
      // 屋根の面数を増やさず、屋形の戸口も空けておく。
      rt.scene.add(hut(W, 12, HAMA.z + 10, 6, 4, 0, { ita: true, weatheredBoards: true, minka: false, h: 2.3 }));
      rt.scene.add(hut(W, 12, HAMA.z + 19, 6, 4, 0, { ita: true, weatheredBoards: true, minka: false, h: 2.5 }));
    }
    // 段丘の屋形は推定復元。城口に向く北の縁側から入り、畳の広間と奥の座敷へ通す。
    // 共通の室内で竿縁天井・柱・長押を作り、近づいた時だけ描く。戦の兵や攻撃対象は増やさない。
    yield 1; yield* gotenK(rt, HAMA.x - 12, HAMA.z + 14, {
      w: 14, d: 9, rot: 0.1, tile: false, earth: 0xb3a082,
      // 入母屋の形は保ち、厚い一色の屋根を薄い古板葺きへ。継ぎ目と雨染みは共有の絵で描く。
      templeBoardRoof: high,
      name: '浜松城の屋形', naka: true, profile: 'mikatagahara',
      door: -1, doorX: 0, team: 0, noTarget: true,
    });
    for (const [x, z] of [[HAMA.x - 8, HAMA.z], [HAMA.x + 8, HAMA.z]]) { yield 1; rt.scene.add(nobori(W, x, z, 'tokugawa', 6)); rt.scene.add(campfire(W, x, z + 4)); W.addFire(x, z + 4); }
    // 11/7 critic60（二5・四5）：夜の退き口で百 m 先から城の口が見えなかった。家康は城門を開けて篝火を焚かせ、逃げ戻る兵を迎えた（『三河物語』ほかの伝え）。
    //   門の外の両脇と土塁の角に篝火を焚き、台地を下る道から城の口の形を灯りで読ませる。
    for (const [x, z, big] of [[HAMA.x - 6, HAMA.z - 16, 1], [HAMA.x + 6, HAMA.z - 16, 1], [-23, HAMA.z - 15, 0], [23, HAMA.z - 15, 0]]) {
      yield 1; rt.scene.add(campfire(W, x, z)); W.addFire(x, z, big ? { size: .55, lightRadius: 14 } : { size: .45, lightRadius: 8, smoke: false });
    }
    // K306（本の見開き 11/14「浜松城の門：夜、かがり火、開け放った城門、白地の葵の幟の列」）：城口へ下る道の両脇に葵の幟を並べる。
    //   幟は共通の nobori（形と布は使い回し）。道の真ん中（退く兵と家康の通り）は空ける
    for (let k = 0; k < 5; k++) for (const side of [-1, 1]) rt.scene.add(nobori(W, HAMA.x + side * 7.5, HAMA.z - 22 - k * 7, 'tokugawa', 6));

    // 木部は共通の不透明な見通し処理へ渡す。城門の梁と屋根を二重写しにしない。
    // 目の前の陣幕だけ専用に抜き、布の向こうの退路を見せる。
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; const nearMats = new Map();
    const nearMat = (source, cloth) => {
      if (!cloth) return source;
      if (!nearMats.has(source)) {
        const mat = source.clone();
        mat.onBeforeCompile = source.onBeforeCompile;
        mat.customProgramCacheKey = source.customProgramCacheKey;
        mat.transparent = true; mat.depthWrite = false;
        mat.userData.camNearSmooth = true;
        if (cloth) {
          mat.customProgramCacheKey = () => source.customProgramCacheKey() + '|mikata-cloth-near';
          mat.onBeforeCompile = (sh, renderer) => {
            source.onBeforeCompile.call(mat, sh, renderer);
            sh.vertexShader = 'varying vec3 vMikataClothNear;\n' + sh.vertexShader.replace(
              '#include <project_vertex>', '#include <project_vertex>\nvMikataClothNear = mvPosition.xyz;');
            sh.fragmentShader = 'varying vec3 vMikataClothNear;\n' + sh.fragmentShader.replace(
              '#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (length(vMikataClothNear) < 3.4) discard;').replace(
              '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= smoothstep(3.4, 5.4, length(vMikataClothNear));');
          };
        }
        nearMats.set(source, mat);
      }
      return nearMats.get(source);
    };
    yield 1; rt.scene.traverse((mesh) => {
      if (!mesh.isMesh || !(mesh.userData.camBlock || mesh.userData.camNear)) return;
      const cloth = !!mesh.geometry?.attributes.jpin;
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map((mat) => nearMat(mat, cloth)) : nearMat(mesh.material, cloth);
    });
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    winterGround(W);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    applyLook(rt, WINTER_DUSK);
    // 開戦25秒の乱戦（10/30）：小山田の先手は始めから平手の列の前30mの野に構える（出る所が目の前で湧かないよう、始めに置く）。
    // 目の前の乱戦で重くならないよう、足軽を六人減らす（iPhone の真似で fps を前とそろえる）。寄せは first() で始める。
    yield 1; F.w1 = yield* enemyGroupK(rt, { fixed: true, faction: 'takeda', name: '武田の先手', anchor: { x: HIRATE_POST.x - 6, z: LINE_Z - 32 }, facing: 0, order: 'hold', seekRange: 8, aggro: 6, width: 18, morale: 100, fleeDir: { x: 0, z: -1 }, dmgMult: 1, formation: 'yari' },
      depthLook(rt, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 9 + more(rt, 0.4) }, { type: 'bow', n: 4 }], TAKEDA));   // 11/15 iMac三十四（K210）：足軽 12→9（始めの17秒で本物 296・上限290）
    yield 1; rt.setPhase('brief');
    // 関所3（11/10）：導入の二十秒は札が「根洗の松」なのに印が一つも無く、行き先のピンが出なかった。
    //   続く出陣の段（shutsujin.js）の最初の行き先＝平手の列の後ろと同じ札と印を先に出す。
    yield 1; rt.obj('main', '台地を北へ進み、平手の陣に入れ', 'main', true);   // 12/11 kaito_play_1211 の18：「列の後ろへ追いつけ」は何をすればよいか分かりにくい
    rt.marker('mkScout', { x: 18, z: 4 }, '平手の陣', { h: 2, guideAlways: true });
    rt.banner('夕暮れの三方ヶ原', '浜松を出た味方の前に、武田の大軍');
    // 紙 13：信玄が遠江へ・家康が浜松城から出る・織田の援軍・武田が台地で待つ
    rt.say('語り', '武田信玄の大軍が遠江へ入り、浜松城を横目に三方ヶ原の台地を西へ進む', 4);
    rt.after(4.2, () => { if (!F.ending) rt.say('徳川家康', '城の前を素通りさせてはならぬ。打って出るぞ', 3.5); });
    rt.after(8, () => { if (!F.ending) rt.say('佐久間信盛', maeKatta(rt, 'hieizan') ? '織田勢は右を守る。叡山で働いた者も、平手隊の槍の持ち場へ' : '織田勢は右を守る。平手隊は槍の持ち場へ', 3.5); });
    // 出陣と物見の段（mikatagahara/shutsujin.js）：根洗の松から武田の陣立てを見て、平手の持ち場へ戻ると最初の寄せ
    // 11/13 クラウドF（act bot：8秒で列の後ろの印に着いても六秒なにも起きない）：着いたら六秒を待たずに出陣の段へ
    yield 1; { const go = () => { if (rt.phase === 'brief') shutsujin(rt, { HIRATE_POST, adv, tkCreep: () => takedaCreep(rt), next: () => this.first(rt) }); };
      const poll = (k) => { if (rt.phase !== 'brief' || F.ending) return; const u = rt.player?.u; if (k >= 12 || u?.alive && Math.hypot(u.pos.x - 18, u.pos.z - 4) < 8) { go(); return; } rt.after(0.5, () => poll(k + 1)); };
      rt.after(0.5, () => poll(1)); }
    // 生還が務めであることは導入にも残す。読んだ心得を乱戦中ずっと重ねない。
    yield 1; rt.after(24, () => rt.objRemove('lostcause'));
  },

  // ① 武田の先手を受け止める
  first(rt) {
    const F = rt.flags;
    if (F.step >= 1) return;
    renewOrders(rt);
    F.step = 1; F.stepT = rt.t;
    F.mkScout = null; F.mkStage = 3; rt.unmark('mkScout');
    mikataHorseWait(rt);
    rt.objRemove('lostcause'); // 生還の心得は導入と待機中で読み、接敵前に畳む。
    rt.setPhase('first');
    rt.marker('hira', HIRATE_POST, '平手の槍の持ち場', { h: 2, guideAlways: true, guideArea: 'wait', guideRadius: 8 });
    rt.banner('武田の備え', '坂の手前で、武田がこちらへ向き直る');
    rt.obj('main', '平手の槍列で武田を迎え撃て', 'main', true);
    // K291『戦の作法』当てる事1：まず矢合わせ、十二秒後に槍、十八秒後に騎馬。
    rt.after(12, () => { if (!F.ending && F.step === 1) takedaMove(rt, 'first'); });
    // 先手の待ち時間にも東の備えが寄せ合う。後の押し合いと同じ遠景を使う。
    this.plainClash(rt);
    // 本隊の布陣は動かさず、先に出た物見が平手の列の東へ寄せる。
    F.scout = enemyGroup(rt, { fixed: true, faction: 'takeda', name: '武田の物見の騎馬', anchor: { x: HIRATE_POST.x + 20, z: LINE_Z - 32 }, facing: 0, order: 'hold', seekRange: 50, aggro: 10, width: 10, morale: 85, fleeDir: { x: 0, z: -1 }, dmgMult: 1 },
      // 物見は馬の一団（10/29 点付け「武田の騎馬の群れが見えない」）。人数は六人のまま、頭の侍も馬に乗せて六騎の群れに。
      // 遠景の軽い大軍は描かない決まり（flat_rule.js）なので、騎馬の群れは立体の兵のこの一団で見せる。
      // 先手の右後ろで待ち、矢合わせと槍の前進を見せてから寄せる。
      depthLook(rt, [{ type: 'samurai', n: 1, o: { horse: true, hat: 'kabuto_m' } }, { type: 'cavalry', n: 5 }], TAKEDA));
    // 槍列のすぐ前まで寄せる。北で攻撃へ替えると、別の備へ逸れて本人の接敵が遅れる。
    F.scout.retreatOnly = true; F.scout.speed = 3.2;
    rt.after(18, () => {
      if (F.ending || F.step !== 1 || gone(F.scout)) return;
      F.scout.order = 'path';
      F.scout.path = [[HIRATE_POST.x, LINE_Z - 4]]; F.scout.pathIdx = 0;
      for (const u of F.scout.units) if (u.mounted) rt.world.dustCloud(u.pos.x, u.pos.z, true, true);
    });
    F.scout.onArrive = (g) => { g.retreatOnly = false; g.order = 'attack'; };
    rt.after(2, () => {
      if (F.ending || F.step !== 1) return;
      rt.say('組頭', '正面の法螺と早打ちは武田の寄せじゃ！　味方と槍先をそろえろ！', 4);
      for (const g of [F.hirate, F.saku, F.toku, F.mizu]) if (g && !gone(g)) {
        g.order = 'hold'; g.formation = 'yari'; g.yariKneel = true;
      }
    });
    rt.after(1, () => { if (!F.ending && F.step === 1) F.cl.arrows('B'); });
    rt.after(4, () => { if (!F.ending && F.step === 1) F.cl.volley('B'); });
    rt.after(22, () => {
      if (F.ending || F.step !== 1) return;
      rt.say('物見', '正面に武田の弓！　射手の前を外れよ！', 3);
      rt.after(3, () => { if (!F.ending && F.step === 1) F.cl.arrows('B'); });
    });
    // 小山田の先手の位置から寄せる。
    // 先手は設営時から見せておき、矢合わせの後に寄せへ替える。
    rt.after(12, () => {
      if (F.ending || F.step !== 1 || gone(F.w1)) return;
      F.w1.order = 'attack'; F.w1.seekRange = 120; F.w1.aggro = 16;
    });
    // 敵の寄せる合図は、正面の先手から届く。味方への突撃命令にしない。
    rt.army.playFar('sig_kakari', F.w1.anchor, 1);
    rt.after(1.5, () => {
      if (F.ending || F.step !== 1 || F.dpOn || gone(F.w1)) return;
      rt.army.playFar('eshout', F.w1.units.find((u) => u.alive && !u.gone)?.pos || F.w1.anchor, 0.8);
    });
    rt.marker('w1', centerOf(F.w1), '武田の先手', { red: true, group: F.w1 });

    // 小山田を先に、東の山県と後続の備を厚く置く。各備の位置は推定。
    // docs/mikatagahara_spec_1109.md：始めは押せる（「いける」）→倒した先手の後ろから整然と次の備（「層が違う」）
    rt.after(26, () => { if (F.step === 1 && !F.ending) rt.say('足軽', '押しとるぞ！　いけるがや！', 2.6); });
    rt.after(32, () => { if (F.step === 1 && !F.ending) rt.say('物見', '小山田信茂の先手じゃ！　その後ろにも武田の旗！', 3.5); });
    rt.after(37, () => { if (F.step === 1 && !F.ending) rt.say('組頭', '深追いするな！　平手様の列を離れるな！', 2.6); });
    // K355（11/18 クラウド k365-26・信長のシノビ 9〜10巻の読み）：小山田の礫の衆・立て盾の陰の弓・吐く息の白さ（台詞だけ）
    rt.after(21, () => { if (F.step === 1 && !F.ending) rt.say('足軽', '石が降ってくるがや！　籠を背負うた礫の衆だわ！', 2.8); });
    rt.after(43, () => { if (F.step === 1 && !F.ending) rt.say('物見', '奥に武田の盾の列！　陰で弓兵が構えとるぞ！', 3.2); });
    rt.after(50, () => { if (F.step === 1 && !F.ending) rt.say('足軽', '息が白い……指がかじかんで槍が重いわ', 2.6); });
    // 勝ち筋：勝てぬ戦。台地の南の坂を下れば浜松城。生きて退く道をはじめに示す
    rt.after(16, () => { if (F.step === 1 && !F.ending) rt.say('組頭', '退けの下知が出たら、南の坂から浜松城へ戻れ！', 3.5); });
    // 退く下知の時に、南の道を順に示す。

  },

  // 段を重ねる（b_depth.js）：A 魚鱗の寄せ（先手の後）→ B 台地の退き口（赤備えの後）
  deep(rt, which) {
    const F = rt.flags;
    if (F['dp' + which]) return;
    renewOrders(rt);
    F['dp' + which] = true; F.dpOn = true;
    rt.objRemove('lostcause'); // 初めの心得を読んだ後は、今の持ち場と下知を優先する。
    // 主な下知は同じ札に残す。段の細かな札が済んでも退き先を失わせない。
    rt.obj('main', which === 'A' ? '平手の陣を守り、右に備えよ' : '第二線まで退け', 'main', true);
    for (const k of ['hira', 'w1', 'aka']) rt.unmark(k);
    if (which === 'A') this.plainClash(rt);
    // 赤備えは駆け抜けて、徳川の鶴翼の方へ去る（平手の手を包むのは武田の本隊）。着いたら move のまま立ち尽くさず、第二線へ向いて構える（11/11 わ：act bot 二回とも (-36,12) で20秒止まり）
    if (which === 'B' && F.aka && !gone(F.aka)) { F.aka.anchor = { x: -36, z: 12 }; F.aka.order = 'move'; F.aka.dest = F.aka.anchor; F.aka.aggro = 6; F.aka.onArrive = (g) => { if (g.order === 'move') { g.order = 'hold'; g.facing = Math.atan2(SECOND_LINE.x - g.anchor.x, SECOND_LINE.z - g.anchor.z); } }; rt.say('足軽', '赤備えが徳川の備えへ駆け抜けていくがや！', 3); }
    if (which === 'B') {
      rt.army.mikataCap = 3; // 坂へ退き始めた時から、追手の先頭を絞る。
      F.mkSubAt = SECOND_LINE;
      rt.army.mikataRetreatGoal = SECOND_LINE;
      retreatDistant(rt);
      // 家康と旗本はまだ本陣に踏みとどまる（大馬印は残る）。城へは本陣の防ぎの後に、本人と一緒に退く。
      // 11/16 iMac n-mikata（K340・bot「徳川家康の旗本21人が (6,22) で重なる」）：本陣の真ん中は幕の内。旗本は幕の前（北十一歩）、
      //   家康は床几の前、退き口の守りは幕の西の外に置く（幕の壁に詰まって一点に重ならない）。
      honjinGroup(F.campA.guard, 0, -11);
      honjinGroup(F.campA.general?.group, 0, -1);
      honjinGroup(F.shingariG, -12);
      F.ieHost?.moveTo(0, HONJIN.z + 10, 30);
      // 下知の待ち時間や到着後も、段が消す印とは別に行き先を残す（第二線 → 本陣）。
      rt.marker('retreat-way', () => F.dp?.cur?.at || F.mkSubAt || SECOND_LINE,
        () => F.mkSub === 'go' || F.mkSub === 'honjin' ? '家康の本陣' : '第二線', { h: 3, guideAlways: true });
    }
    const steps = which === 'A' ? mkA() : honjinSteps(this.kit());
    const orders = which === 'A'
      ? ['平手の槍列で武田の後詰を迎え撃て', null]
      : ['第二線まで退け', null, null, '家康の本陣へ戻れ', null, '本陣で武田の前衛を防げ', '家康を浜松城へ退かせよ'];
    capHolds(steps);
    depthStart(rt, mkCtx(rt), missionSteps(steps, orders), () => {
      F.dpOn = false; rt.objRemove('dp');
      if (which === 'B') rt.unmark('retreat-way');
      if (which === 'A') this.deepRun(rt, 'Z', NIRETSU, zeneiSteps(this.kit()), [null, null, '右の森へ槍を向け直せ'], () => this.crash(rt));
      else this.retreat(rt);
    });
  },

  // 15分の構成で足した段（Z 鶴翼の端の崩れ・H 平手の最期・R 崖の東の道）を、A・B と同じ段の仕組みで流す
  deepRun(rt, key, mainText, steps, orders, done) {
    const F = rt.flags;
    if (F['dp' + key]) return;
    renewOrders(rt);
    F['dp' + key] = true; F.dpOn = true;
    rt.objRemove('lostcause');
    rt.obj('main', mainText, 'main', true);
    for (const k of ['hira', 'w1', 'aka', 'pike']) rt.unmark(k);
    // 足した段は約十五分の流れを守る：守る段は刻限（max）を五秒過ぎたら、守りの足りなさは✕のまま次へ（三方ヶ原は時が来れば物語が進む・二5）
    capHolds(steps);
    depthStart(rt, mkCtx(rt), missionSteps(steps, orders), () => { F.dpOn = false; rt.objRemove('dp'); done(); });
  },
  kit() {
    return { rest, withstand, withdraw, uS, uA, uC, uB, gunLine, aka, HIRATE_POST, LINE_Z, adv, allyFall, dress, TOKU,
      sub: (rt, k, at) => { rt.flags.mkSub = k; if (at) { rt.flags.mkSubAt = at; rt.army.mikataRetreatGoal = at; } } };
  },

  // 「崩れた武田へなお圧せよ」の IF の勝ちはやめた（10/3）。この戦は勝てぬ戦で、生き延びて浜松へ退くのが芯
  // 台地の東：織田の援軍と武田の大軍が、正面いっぱいに組み合う（軽い作り）。赤備えが来ると崩れる
  plainClash(rt) {
    const F = rt.flags;
    if (F.cl) return;
    if (F.takiDA) F.takiDA.visible = false;
    F.cl = clash(rt, { x: TAKIGAWA_X, z: LINE_Z - 14, facing: Math.PI, w: 12, gap0: 34, closeSpeed: 3.6, seed: 15727, noRout: true, killRate: 0.15,
      groundedMelee: true, measuredMelee: true, // 立ち姿を消してから同じ位置・向きで膝を折る。寝姿を突然重ねない。
      surge: { k: 'B', every: 38, count: 160, flank: 0.4 },
      A: { flag: 'oda', armor: AR.oda, count: 380, team: 0, faction: 'oda', flagRate: MIKATA_FLAG_RATE },
      B: { flag: 'takeda', armor: AR.takeda, count: 820, team: 1, faction: 'takeda', guns: true, bows: true, flagRate: MIKATA_FLAG_RATE } });
    F.cl.push('B', 0.35);
    rt.after(12, () => { if (!F.ending && F.step === 1) F.cl.go(); });
  },

  // ② 赤備えの騎馬に崩される
  crash(rt) {
    const F = rt.flags;
    if (F.step >= 2) return;
    renewOrders(rt);
    F.step = 2; F.stepT = rt.t;
    rt.army.mikataCap = 4;
    rt.setPhase('crash');
    mikataHorseCall(rt);
    rt.unmark('w1'); rt.unmark('hira');
    rt.banner('赤備え', '山県の赤備え、横合いから寄せる');
    rt.after(0.8, () => { if (!F.ending) rt.say('使番', '武田の二の陣、前へ出まする！', 2.8); });
    rt.obj('main', HI(rt) ? '一手を右へ向け、赤備えを支えよ' : '右から来る赤備えを支えよ', 'main', true);
    takedaMove(rt, 'crash');
    fadeMikataLook(rt, TWILIGHT);   // 夕刻→薄暮→（退き口で）夜
    // 12/15 13 UTC クラウドか（重さ）：赤備え二十余人を段の一コマで組むと d07 三方ヶ原の 78秒で 136〜142ms（A.addUnit 69ms）。
    //   山県本人はその場で、残りは森で馬を揃える待ち（十二秒）の間に一コマ二人ずつ組む（queue 'rest'・数と並びは同じ・?apx k1215aka=0 で前）
    const akaList = depthLook(rt, [{ type: 'samurai', n: 1, o: { horse: true, name: '山県昌景', hat: 'kabuto_m' } }, { type: 'cavalry', n: 4 + more(rt, 0.2) }, { type: 'samurai', n: 7 }, { type: 'ashigaru', n: 10 }], AKA);   // 赤備えも馬上は一部。多くは徒歩の侍（kaito 10/28 の表：騎馬 4%）
    const akaQ = globalThis.__apx?.k1215aka !== 0 ? 'rest' : undefined;
    F.aka = enemyGroup(rt, { fixed: true, faction: 'akazonae', name: '山県の赤備え', anchor: { x: AKA_FROM.x, z: AKA_FROM.z }, facing: -Math.PI * 0.65, order: 'hold', seekRange: 140, aggro: 10, width: 14, morale: 100, noRout: true, fleeDir: { x: 1, z: -1 }, dmgMult: 0.7, queue: akaQ }, akaList);
    // 山県本人はこの突撃隊だけに置き、備の遠景には重ねて置かない。
    F.aka0 = akaQ ? Math.max(F.aka.count, akaList.reduce((a, e) => a + (e?.n ?? 1), 0)) : F.aka.count;
    // 11/17 kaito（K354）「漫画に描写があるから怖さがわかる」：センゴク10巻 VOL.90〜93「先陣の赤備えは木の立て盾を一列に並べ、その陰から弓を一斉に射る」。
    //   赤備えの駆ける道（森の際→槍の持ち場）から十歩横に、立て盾の列とその陰の弓衆六人を置き、持ち場の槍列へ矢を射かける（兵は六人だけ足す）
    if (!F.akaTate) {
      const dx = PIKE_POST.x - AKA_FROM.x, dz = PIKE_POST.z - AKA_FROM.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, px = uz, pz = -ux;
      const mx = AKA_FROM.x + dx * 0.45 + px * 10, mz = AKA_FROM.z + dz * 0.45 + pz * 10;
      F.akaTate = tateNarabi(rt.world, mx - px * 5, mz - pz * 5, mx + px * 5, mz + pz * 5, { fieldPairs: true, fieldTimber: true });
      rt.scene.add(F.akaTate);
      // 12/25 F41（?f41split=1・既定は切・答えが変わり得る）：78 秒の段で山県の後に同じコマで弓衆六人を組んでいた（d07 の一歩の山）。弓衆も列（一コマ二人ずつ）へ回す
      F.akaBow = enemyGroup(rt, { ...(F41SPLIT ? { queue: true } : {}), fixed: true, faction: 'akazonae', name: '赤備えの弓衆', anchor: { x: mx - ux * 2.4, z: mz - uz * 2.4 }, facing: Math.atan2(ux, uz), order: 'hold', width: 6, aggro: 45, seekRange: 45, morale: 90 },
        dress([{ type: 'bow', n: 6 }], AKA));
    }
    F.yamaU = F.aka.units.find((u) => u.name === '山県昌景') || null;
    // 11/6 c0814：山県は三方ヶ原では討たれない（長篠で討死）。描かずの流しで「山県昌景、討死」が出た。手負い（三割五分）で止める。
    //   11/16 iMac n-mikata（K340・bot「山県に斬りかかっても傷がつかない（不死身）」）：invuln を外し mustLive だけにする。斬れば傷つき、命が尽きると手負いで退く（下の yamaOut）。
    if (F.yamaU) { F.yamaU.mustLive = true; }
    // 判断：赤備えをどう受けるか（時間切れは槍衾。受け方で傷と手柄が変わる）。赤備えは森の際で馬を揃えてから駆け出す
    const go = () => {
      if (F.ending || F.step !== 2 || F.dpOn || gone(F.aka) || F.aka.order !== 'hold') return;
      if (!F.mkFlank) for (const [i, g] of [F.hirate, F.saku].entries()) if (g && g.count && !g.routed) {
        g.order = 'hold'; g.anchor = { x: PIKE_POST.x - 4 - i * 7, z: PIKE_POST.z + 2 + i * 2 };
        g.facing = Math.atan2(AKA_FROM.x - g.anchor.x, AKA_FROM.z - g.anchor.z);
        g.formation = 'yari'; g.aggro = 14;
      }
      // 森の際から持ち場の槍列の前まで一つの塊で駆け、着いてから打ち合う（遠い徳川の手へ逸れない）。
      F.aka.order = 'path'; F.aka.retreatOnly = true; F.aka.speed = 4.2; F.aka.aggro = 18;
      F.aka.path = [[PIKE_POST.x + 14, PIKE_POST.z - 12], [PIKE_POST.x + 4, PIKE_POST.z - 3]]; F.aka.pathIdx = 0;
      F.aka.onArrive = (g) => { g.retreatOnly = false; g.order = 'attack'; g.seekRange = 40; };
      // 待機中は駆ける音を鳴らさず、出足に合わせて今いる騎馬の位置から鳴らす。
      const horse = F.aka.units.find((u) => u.alive && !u.gone && u.mounted);
      const at = horse?.pos || F.aka.anchor;
      rt.army.playFar('sig_kakari', at, 1);
      if (horse) rt.army.play('gallop', at, 1.8);
      rt.obj('main', F.mkFlank ? '味方と森から赤備えの横へ回れ' : '味方と右へ槍を向け、騎馬を迎え撃て', 'main', true);
      rt.say('足軽', '右の法螺と太鼓が早まった！　馬が駆け出したで！', 3);
      rt.after(1.5, () => {
        if (F.ending || F.step !== 2 || F.dpOn || gone(F.aka)) return;
        rt.army.playFar('eshout', F.aka.units.find((u) => u.alive && !u.gone)?.pos || F.aka.anchor, 0.8);
      });
    };
    // 11/20 P3（K406）：赤備えが森から駆け出す前（出足は最大十二秒後）に、右の森の遠い太鼓が鳴り出して間を詰め、森の際に武田の幟がせり上がる。赤備えが森にいる間だけ立てる
    rt.after(1, () => { if (F.step === 2 && !F.ending && F.aka) encircleWarn(rt, { from: [{ x: AKA_FROM.x + 6, z: AKA_FROM.z - 4 }, { x: AKA_FROM.x - 6, z: AKA_FROM.z + 4 }], flag: 'takeda', lead: 9, ridge: false, with: () => F.step === 2 && F.aka?.order === 'hold' }); });   // 兵の席が満杯だと F.aka の count が 0 のまま（depthLook）。count では止めず、駆け出す（order が替わる）まで立てる
    rt.after(12, go); // 森で馬をそろえる待ちも十五秒以内に収める。
    // 11/15 クラウドさ（K340・bot「右の森の際に着いても6秒なにも起きない」）：本人が持ち場に着いたら、待ちを切り上げて
    //   組頭の声で構えさせ、赤備えをすぐ駆け出させる（十二秒の待ちは、着くのが遅い時だけ）。
    const atPost = () => {
      if (F.ending || F.step !== 2 || F.dpOn) return;
      const p = rt.player?.u?.pos;
      if (!p || Math.hypot(p.x - PIKE_POST.x, p.z - PIKE_POST.z) > 12) { rt.after(0.5, atPost); return; }   // 印の輪（十歩）の外の際で着いたと見る（11/16 iMac n-mikata：九歩では輪に入って六秒待つ事があった）
      F.akaCallT = rt.t;   // 名の無い組頭の声は戦の中では出ない（battle.js say）。着いた印は右上の一行の進みで示す
      // 着いた時に赤備えがもう駆け出していても、組頭が必ず声をかける（11/16 iMac n-mikata：十二秒の待ちで先に駆け出すと着いても何も起きなかった）
      rt.say('組頭', F.aka && F.aka.order === 'hold' ? '来るぞ！　槍を揃えよ、馬の胸を突け！' : '赤備えが駆けて来るぞ！　槍を揃えよ、馬の胸を突け！', 2.6);
      if (F.aka && F.aka.order === 'hold') rt.after(0.5, go);
    };
    rt.after(2, atPost);
    // 選ぶ札は出さない（kaito 10/23 Simple）。どの身分も持ち場で槍衾を組んで受ける。
    rt.after(1, () => {
      if (F.step !== 2 || F.ending) return;
      F.mkFlank = false;
      rt.marker('pike', PIKE_POST, '右の森の際', { h: 2, guideAlways: true });
      // 11/15 K340（bot「右の森の際に着いても6秒なにも起きない」：赤備えが駆け出すのは段の十二秒後）：着いたら組頭が一言
      const arr = () => {
        if (F.step !== 2 || F.ending || rt.over || F.pikeSaid) return;
        const q = rt.player.u.pos;
        if (Math.hypot(q.x - PIKE_POST.x, q.z - PIKE_POST.z) < 12) { F.pikeSaid = true; rt.say('組頭', '着いたな！　森の際の赤い旗を見よ、馬が揃えば駆けて来るぞ！', 3); return; }
        rt.after(0.5, arr);
      };
      arr();
      rt.say('組頭', '右へ向け！　槍の尻を地につけ、列の隙間を詰めよ！', 3.5);
    });
    rt.marker('aka', centerOf(F.aka), '右の赤備え・槍を向けよ', { red: true, group: F.aka });
    rt.say('足軽', '赤い具足の騎馬だがや！　右におるぞ！', 3);
    rt.after(18, () => { if (!F.ending && F.step === 2) rt.say('使番', '右翼が押され、左の徳川勢も退き始めました！', 3.4); });
    rt.after(9, () => { if (!F.ending && F.step === 2) rt.say('組頭', '騎馬の後ろに槍の列！　馬だけを見るな！', 3.2); });
    rt.after(27, () => { if (!F.ending && F.step === 2) rt.say('物見', '武田が左右から進んで来る！　囲まれるぞ！', 3.2); });
    // 後ろの赤備えの大軍は、山県の備（部隊の軽い作り）が森の際まで寄せて見せる（takedaMove）
    if (F.cl) { F.cl.cavalry('B', { from: 1, count: 160, flag: 'akazonae', armor: AR.akazonae, delay: 2 }); rt.after(8, () => F.cl.cavalry('B', { from: -1, count: 100, flag: 'takeda', armor: AR.takeda })); }
    // 横の列の崩れは、更新時に接触後の損害と士気で確かめる。
  },

  // ③ 平手の討ち死に、浜松城へ退く
  retreat(rt) {
    const F = rt.flags;
    if (F.step >= 3) return;
    renewOrders(rt);
    F.step = 3; F.stepT = rt.t;
    rt.army.mikataCap = 3; // 追手が一度に重なって退く足を止めない。
    F.retreating = true;
    rt.army.mikataGateLine = HAMA.z - 26;
    rt.setPhase('retreat');
    mikataHorseCall(rt);
    rt.unmark('aka'); rt.unmark('exit'); rt.unmark('pike'); rt.unmark('oiwake');
    // 目の前の汎秀は既存の敵の攻撃で倒れる。史実の討死は戦場全体の後報として伝える。
    sfx('kane', 0.4);
    rt.banner('家康を浜松城へ', '勝つ戦ではない。殿を生きて城へ帰す');
    rt.after(8, () => { if (!F.ending) rt.say('組頭', '大馬印を離れるな！　前の敵を払い、横の騎馬を止めよ！', 3.4); });
    rt.say('組頭', '犀ヶ崖には寄るな！　崖の東の道を通り、殿を浜松城へ！', 4);
    F.ieDanger = 0; F.ieSaid = {};
    // 紙 13：徳川の敗走・平手汎秀の討死・家康が浜松城へ逃げ帰る（家康は負ける）
    rt.after(2, () => { if (!F.ending && !F.tadazaneFallSaid) rt.say('本多忠真', '殿、ここは某が支えまする。浜松へお退きくだされ！', 3.5); });
    rt.after(5, () => { if (!F.ending) rt.say('徳川家康', '……退け、浜松へ退け！', 3); });
    rt.after(7.5, () => {
      if (F.ending) return;
      if (F.hiraU && F.hiraU.alive) { F.hiraU.invuln = false; F.hiraU.hp = 0; rt.army.kill(F.hiraU, null); }
      // 討死の知らせは一度だけ（onKill で出た時は重ねない）。名を大きく短く。
      if (!F.hirateFallSaid) { F.hirateFallSaid = true; F.bossName = '佐久間信盛'; fallNotice(rt, '平手汎秀'); }
    });
    rt.after(11, () => { if (!F.ending) rt.say('石川数正', '殿の御馬を囲め！　浜松まで、一人も殿のそばを離れるな！', 3.5); });
    // 11/6 c0814（critic60・二4）：この戦は台詞が画面に出ない（共通の決まり）ので、殿の本多忠真と、家康の名を名乗った夏目吉信の最期を
    //   平手と同じ大きな討死の札で一度ずつ見せる（名のある将だけ・大きく短く）。坂の殿に立つ本多忠真の姿もここで倒れる。
    //   本多忠真は崖の東の道に残る姿を見せてから（主人公が崖の脇を過ぎた所で）、夏目吉信は城の近くで（布橋の碑）。
    let lastFallT = F.stepT + 7.5; // 平手の知らせからも六秒以上あける。
    const fall = (name, passZ, late, ready) => {
      const key = name === '本多忠真' ? 'tadazaneFallSaid' : 'yoshinobuFallSaid';
      const tick = () => {
        // 帰着の余韻の間も殿の後報を伝える。帰着で予約を捨てると、早く退いた時に知らせが消える。
        if (F[key] || rt.over || F.ending && F.returnedT === undefined) return;
        if (!ready() || !F.dpR || F.dpOn || rt.t - Math.max(lastFallT, F.mkLastFallT || 0) < 6 || rt.player.u.pos.z < passZ && rt.t - F.stepT < late) { rt.after(1, tick); return; }
        lastFallT = rt.t;
        F[key] = true;
        const u = rt.army.units.find((q) => q.alive && q.name === name);
        if (u) { u.invuln = false; u.hp = 0; rt.army.kill(u, null); }
        fallNotice(rt, name);
      };
      rt.after(12, tick);
    };
    fall('本多忠真', SAI.z + 4, 24, () => true);
    // 11/17 kaito（K353②・K354）「三方ヶ原も戸次川みたいに（崩れ→撤退戦→将が次々討死→殿が残る）」・センゴク10巻「主の身代わりで死ぬ家臣の連鎖」：
    //   退く道の途中で、史実で討死した徳川の将（鳥居忠広・中根正照。『三河物語』『寛政重修諸家譜』）の最期も一度ずつ大きく知らせる（兵は足さない）
    for (const [nm, sec] of [['鳥居忠広', 18], ['中根正照', 31]]) rt.after(sec, () => { if (!F.ending && !rt.over && rt.player.u.alive) fallNotice(rt, nm); });
    // 夏目吉信の最期は、家康の後ろに踏みとどまる姿を見せてから（update の夏目の段）。
    // 目の前の組頭の声と同時に札を替える。使番待ちで坂の守りの札を残さない。
    rt.obj('main', '家康を浜松城へ退かせよ', 'main', true);
    // 11/4 jin（BK4）：行き先は浜松城の口に固定する。南の坂から城の口へまっすぐ下る線は犀ヶ崖（x<-24）から三十歩離れる
    // P4（K410 kaito 11/20「チェックポイント式に：ピンに着いたらクリア、次のピンが出る」）：南の坂→崖の東の道→坂の下の道→浜松城の口の連なり。
    //   道の点は皆 x 0〜14 で犀ヶ崖（x<-24）から離れたまま。着いた所は「済」の印と音（checkpoint_chain.js）
    F.retreatPoint = { x: 10, z: 60 }; F.retreatIdx = 0;
    F.retreatPoint.x = RETREAT_ROAD[F.retreatIdx][0]; F.retreatPoint.z = RETREAT_ROAD[F.retreatIdx][1];
    rt.army.mikataRetreatGoal = F.retreatPoint;
    // 11/15 クラウドせ（K125・bot「浜松城の口に着いても6秒なにも起きない」）：門で殿を待つ間は、印を道を来る家康へ移す
    const waitIe = () => (F.ieFar || F.gateWait > 0) && F.campA?.general?.alive;
    // 11/18 K358（連絡帳 n-nagashino：「殿の印に着いても6秒なにも起きない」は、印が歩く家康を追って動き、五m 動くたびに別の印と数えられたため）：
    //   門で殿を待つ間は印を門の口（動かない所）に置き、離れて殿を追う間も印は八m 刻みでしか動かさない（家康の頭上の名で居場所は分かる）
    const ieMark = { x: 0, z: 0 };
    rt.marker('hama', () => { if (!waitIe() || F.gateWait > 0) return F.retreatPoint; const q = F.campA.general.pos; ieMark.x = Math.round(q.x / 8) * 8; ieMark.z = Math.round(q.z / 8) * 8; return ieMark; },
      () => waitIe() ? (F.gateWait > 0 ? (K1211_7 ? '殿' : '殿を待つ') : '殿') : RETREAT_LABELS[F.retreatIdx], { h: 3, guideAlways: true });
    rt.zone('hama', HAMA.x, HAMA.z, 10);
    if (F.dpBT === undefined) fadeMikataLook(rt, MIKATA_NIGHT); // 坂の殿の段で夜へ移り始めている時は重ねない
    retreatDistant(rt);
    F.pursuit.moveTo(8, 104, 32, { charge: true });
    rt.after(32, () => { if (!F.ending) F.pursuit.moveTo(14, 136, 22, { charge: true }); });
    for (const g of [F.hirate, F.saku, F.teppo, F.mizu]) if (g) retreatGroup(g);
    // 追手
    F.chase = [];
    const mk = (x, z, name, list) => {
      // 実兵の上限で追手が零人なら、空の隊の道順を触らず退却を続ける。
      const recruits = depthLook(rt, list, TAKEDA);
      if (!recruits.length) return null;
      const g = enemyGroup(rt, { fixed: true, faction: 'takeda', name, anchor: { x, z }, facing: 0, order: 'attack', seekRange: 60, aggro: 14, width: 10, morale: 90, fleeDir: { x: 0, z: -1 }, dmgMult: 1, speed: 3.2 }, recruits);
      if (gone(g)) return null;
      // 追手も崖の東を下る。遠い味方を追って台地に留まらせない。
      retreatGroup(g, 3.6);
      // 城内へ通すのは味方だけ。追手の道順は門の外で終える。
      g.path[g.path.length - 1] = [14, rt.army.mikataGateLine - 6];
      g.noRout = false; // 道順の指定で追手まで不退転にしない。
      // 道を下り切っても追撃を続ける。城内への侵入は mikataCombatSpace で止める。
      g.onArrive = (q) => { q.order = 'attack'; q.retreatOnly = false; q.noRout = false; q.seekRange = 18; q.aggro = 14; };
      F.chase.push(g);
      rt.marker('c' + F.chase.length, centerOf(g), name, { red: true, group: g });
      return g;
    };
    F.mkChase = mk;
    // 追手は台地の既定の入口から来る。本人の位置に合わせて湧かせない。
    // 大軍対大軍（kaito 10/31）：追手の騎馬と徒歩は一つの塊で、同時に台地の入口から押し寄せる。
    rt.after(2, () => {
      if (F.ending || F.step !== 3 || F.dpOn) return;
      mk(4, 38, '追ってくる武田の騎馬', [{ type: 'samurai', n: 1, o: { horse: true } }, { type: 'cavalry', n: 4 }]);
      mk(16, 34, '回り込んだ武田勢', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 14 + more(rt, 0.3) }]);
      // 後ろに武田の本隊（内藤昌豊の後詰の備）が原を埋めて続く（軽い作り）。追手は数人ずつでなく、大軍の先の手として見せる
      adv(F.bT.naito, 160, 60);
      rt.say('足軽', '後ろは武田の旗ばっかりだわ！　城まで走れ！', 3);
    });

    // 家康と護衛は東の道を下る。家康は爆速で消えず、本人の歩みに合わせて進む（update の家康の歩み）。
    const ie = F.campA.general ? F.campA.general.group : null;
    // 家康の組は持ち場（anchor）を道に沿って少しずつ動かして連れて行く（escortTick）
    if (ie) { ie._mkEscort = true; F.ieRoadSet = false; }   // 道へ出すのは escortTick（門の前で一度まっすぐ並び直す）
    // 横から家康を狙う騎馬（任務B 家康の横を守れ）。家康が坂を下りかけた所で、東の野から駆け込む。
    rt.after(26, () => {
      if (F.ending || F.step !== 3) return;
      const c = F.campA.general?.alive ? F.campA.general.pos : rt.player.u.pos;
      const g = mk(c.x + 30, c.z + 4, '殿の横を狙う武田の騎馬', [{ type: 'samurai', n: 1, o: { horse: true } }, { type: 'cavalry', n: 4 }]);
      if (g) { rt.army.play('gallop', g.anchor, 1.6); rt.say('使番', '右から騎馬！　殿の横を狙うておる！', 3); }
    });
    retreatGroup(F.campA.guard);
    // 旗本の控えも崖の東を下って城へ（城の口の前で止め、門を塞がない）
    F.ieHost?.moveTo(2, 116, 60);   // 犀ヶ崖の東の端（x=-8 まで）にかからない
    F.ieyasuG = ie;
    const sg = F.shingariG;
    sg.order = 'path'; sg.path = [[10, 60], [14, 104]]; sg.pathIdx = 0;
    sg.onArrive = (q) => { q.order = 'hold'; q.retreatOnly = false; q.facing = Math.PI; };
    if (F.aka && !gone(F.aka)) { F.aka.order = 'hold'; F.aka.noRout = false; }
    if (F.w1 && !gone(F.w1)) { F.w1.order = 'hold'; }
    // 東の酒井の備も、崖の東を通って浜松へ退く。
    allyFall(rt, F.bA.sakai);
    allyFall(rt, F.bA.sakakibara);
    // 下知で退く備に、架空の死傷者を加えない。
    for (const b of F.flank) allyFall(rt, b);
  },

  // 家康を浜松城へ：家康は本人の歩みに合わせて進み、追手が近づけば危うくなる（docs/mikatagahara_spec_1109.md 12〜15分）
  escortTick(rt, dt) {
    const F = rt.flags, p = rt.player.u.pos, chief = F.campA.general, ieg = chief?.group;
    if (F.ending) return;
    if (!chief?.alive) { this.lose(rt, '殿を守れなかった', '家康が浜松城へ帰る前に討たれた'); return; }
    if (!ieg) return;
    const c = chief.pos;
    // 道へ出す（手負いの控えなどで道を外れた時も、城の手前までは出し直す）。門の口（幅十）へまっすぐ入るよう、門の前で一度並び直す
    if (!F.ieRoadSet || ieg.order !== 'path' && c.z < HAMA.z - 12) {
      chief.woundOut = null; chief.noTarget = false;
      ieg.routed = false;
      const c0 = ieg.center ? ieg.center() : c;
      ieg.anchor.x = c0.x; ieg.anchor.z = c0.z;
      ieg.path = RETREAT_ROAD.map((q) => q.slice()); ieg.path.splice(3, 0, [0, HAMA.z - 24]); ieg.path.push([2, HAMA.z + 8]);
      // 本陣の幕の内から出る時は、後ろの楯の間（幕の口）を抜けてから道へ（楯の裏で止まらない）
      if (Math.hypot(c0.x, c0.z - IE_HQ_Z) < 20) ieg.path.unshift([0, IE_HQ_Z + 12]);
      ieg.pathIdx = 0; while (ieg.pathIdx < ieg.path.length - 1 && c0.z > ieg.path[ieg.pathIdx][1]) ieg.pathIdx++;
      ieg.order = 'path'; ieg.speed = 3; ieg.noRout = true; ieg.retreatOnly = true; ieg.width = 3;
      for (const u of ieg.units) if (u.alive) u._crouch = false;
      ieg.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; for (const u of q.units) u._seat = null; };
      F.ieRoadSet = true;
    }
    // 歩み：本人が遅れれば待ち、先に出れば少し急ぐ。爆速で消えない（騎馬でも味方と一緒に進む）
    if (ieg.order === 'path') {
      const lead = c.z - p.z;
      // 隊の目当て（anchor）だけが先へ走って、家康の姿と離れないようにする
      const gap = Math.hypot(ieg.anchor.x - c.x, ieg.anchor.z - c.z);
      ieg.speed = lead > 24 || gap > 8 ? 0.2 : lead > 12 ? 1.4 : lead < -10 ? (F.gateWait > 0 ? 4.6 : 4) : 3.1; // 門で待たれたら駆け足（11/15 クラウドせ）
      const guard = F.campA.guard;
      // 殿が待つ時は、先に出た旗本も待つ。遅れた旗本は歩みを上げて追いつく。
      // 最低三のままでは、殿だけが減速して護衛が城まで先に行ってしまう。
      if (guard?.order === 'path') guard.speed = guard.anchor.z > c.z + 8
        ? Math.min(ieg.speed, 1.4) : Math.max(3, ieg.speed);
    }
    // 11/15 iMac四十二（K125「崩れてから命からがら退き、家康だけが生き延びる」）：旗本は退く道の三か所で、後ろの者から数人ずつ道に残り、
    //   北へ向き直って追手を受ける（捨て石。夏目・本多忠真と同じ『三河物語』の退き口）。兵は足さず、旗本の後ろの者を道に残す組へ移すだけ。
    //   十五人の旗本は 70m・104m（崖の東）・140m で四人ずつ残り、城の門をくぐる時に殿のそばに残るのは数人になる。
    if ((F.ieStone || 0) < IE_STONES.length && c.z > IE_STONES[F.ieStone || 0]) {
      const k = F.ieStone = (F.ieStone || 0) + 1;
      const ok = (gr) => gr?.count ? gr.units.filter((u) => u.alive && !u.gone && !u.woundOut && !u.fleeing && u !== gr.leader && u !== chief) : [];
      // 旗本が本陣の防ぎで減り尽くした時は、殿の組の供（名のある者）から残る
      const guard = ok(F.campA.guard).length >= 3 ? F.campA.guard : ieg;
      const live = ok(guard);
      live.sort((a, b) => a.pos.z - b.pos.z);   // 北（追手の側）に遅れた者から残る
      const n = Math.max(0, Math.min(live.length - 2, Math.ceil(live.length / (IE_STONES.length - k + 2))));
      if (n > 0) {
        const at = live[0].pos;
        const sg = rt.army.addGroup({ team: 0, faction: 'tokugawa', name: '殿を逃がす旗本', order: 'hold', anchor: { x: at.x, z: at.z }, facing: Math.PI, formation: 'line', width: n, morale: 100, aggro: 14, seekRange: 14, noRout: true });
        sg.historicalOrders = true; sg.stay = true;
        for (const u of live.slice(0, n)) {
          guard.units.splice(guard.units.indexOf(u), 1);
          u.group = sg; u.slot = sg.units.length; sg.units.push(u);
          u.target = null; u.moveTo = null; u.aiT = 0; u.invuln = false; u.mustLive = false;
        }
        for (let i = 0; i < guard.units.length; i++) guard.units[i].slot = i;
        guard.initial = guard.units.length; sg.initial = n; sg.leader = sg.units.find((u) => u.type === 'samurai') || sg.units[0];
        (F.ieStoneG || (F.ieStoneG = [])).push(sg);
      }
    }
    // 離れすぎた時だけ、行き先の印を家康へ（字は最小）
    const far = Math.hypot(c.x - p.x, c.z - p.z) > 30;
    if (far !== !!F.ieFar) {
      F.ieFar = far;
      if (far) { rt.objProgress('main', '殿のそばへ戻れ'); F.ieBackSay = true; }
    }
    // 11/16 iMac n-mikata（act bot「殿の印に着いても6秒なにも起きない」）：離れてから殿の十歩内へ戻った時、右上の一行の進みを替える
    const dIe = Math.hypot(c.x - p.x, c.z - p.z);
    if (F.gateWait > 0 && dIe > 20) F.ieBackSay = true;
    // 印が殿（家康）へ移っている間（離れた時・門で待つ時）に十歩内へ入れば、近くで移った時も一度は一行を替える
    const wIe = !!(F.ieFar || F.gateWait > 0);
    if (!wIe) F.ieWaitSaid = false;
    else if (!F.ieWaitSaid && dIe < 10.5) { F.ieWaitSaid = true; F.ieBackSay = false; rt.after(0.6, () => { if (!F.ending && !rt.over) rt.objProgress('main', F.gateWait > 0 ? '殿と共に城の口へ入れ' : '殿の後ろを固め、浜松へ退け'); }); }   // 門で殿を待つ間も、印は家康へ移る（着いた時に一行を替える）
    if (F.ieBackSay && dIe < 10.5) { F.ieBackSay = false; rt.after(0.6, () => { if (!F.ending && !rt.over) rt.objProgress('main', '殿の後ろを固め、浜松へ退け'); }); }
    if (rt.t < (F.ieScanT || 0)) return;
    F.ieScanT = rt.t + 0.5;
    // 追手と家康の距離（百→七十→四十の手応えを声で）
    let near = Infinity, rearNear = Infinity, close = 0;
    for (const q of rt.army.units) {
      if (q.team !== 1 || !mikataFoeOk(q, 0)) continue;
      const d = Math.hypot(q.pos.x - c.x, q.pos.z - c.z);
      if (d < near) near = d;
      // 浜松へ向かう前方の伏兵を、後ろから来る赤備えと取り違えない。
      if (q.pos.z < c.z && d < rearNear) rearNear = d;
      if (d < 4.5) close++;
    }
    const S = F.ieSaid;
    if (rearNear < 40 && !S.a) { S.a = true; rt.say('物見', '武田の追手が後ろに……！　殿を守れ！', 3); }
    if (near < 22 && !S.b) { S.b = true; sfx('horagai', 0.35); rt.say('使番', rearNear < 22 ? '殿のすぐ後ろに敵！　後ろへ回って守れ！' : '浜松への道に武田勢が！　殿の進む道を開けよ！', 3.2); }
    // 11/17 K358：武田を強くした後（K353②）、殿のそばで斬り合っていても二十八秒で囲まれて負けが三回出た。本人が殿の十歩内で守っている間は溜まりを半分にする（離れれば元のまま）
    if (close >= 2) F.ieDanger += Math.hypot(c.x - p.x, c.z - p.z) < 10 ? 0.25 : 0.5; else F.ieDanger = Math.max(0, F.ieDanger - 0.25);
    if (F.ieDanger >= 6 && !S.d) { S.d = true; rt.say('徳川家康', '寄るな！　下郎ども！', 2.6); }
    if (F.ieDanger >= 28) { this.lose(rt, '殿を守れなかった', '武田の追手が家康の馬を囲んだ'); return; }
    // 夏目吉信の最期：家康の名を名乗り、道に残って追手を引き受ける（『三河物語』ほか）。戦いながら見えなくなる。
    if (!F.natsumeG && c.z > 116) {
      F.natsumeG = allyGroup(rt, { fixed: true, faction: 'tokugawa', name: '夏目吉信の手', anchor: { x: c.x, z: c.z - 6 }, facing: Math.PI, width: 6, spacing: 1, aggro: 14, noRout: true, formation: 'yari' },
        dress([{ type: 'samurai', n: 1, o: { horse: true, name: '夏目吉信', hat: 'kabuto_m' } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }], TOKU));
      F.natsumeT = rt.t;
      // 先に帰着すると escortTick は止まる。城内の余韻にも最期の後報を一度だけ残す。
      rt.after(22, () => {
        if (rt.over || F.yoshinobuFallSaid || F.ending && F.returnedT === undefined) return;
        F.yoshinobuFallSaid = true;
        const u = F.natsumeG.units.find((q) => q.alive && q.name === '夏目吉信');
        if (u) { u.invuln = false; u.hp = 0; rt.army.kill(u, null); }
        fallNotice(rt, '夏目吉信');
      });
      rt.say('夏目吉信', '我こそは徳川三河守なり！　討って手柄にせよ！', 3.4);
      rt.after(3.6, () => { if (!F.ending) rt.say('徳川家康', '夏目、何をする……！', 2.4); });
      rt.after(6.2, () => { if (!F.ending) rt.say('夏目吉信', '殿は先へ！　振り返られますな！', 2.8); });
      // 家康の座標は退く間も書き換わる。残った夏目隊の地点から追手を寄せる。
      const natsumeX = c.x - 2, natsumeZ = c.z - 34;
      rt.after(4, () => { if (!F.ending && F.mkChase) F.mkChase(natsumeX, natsumeZ, '夏目の手を囲む武田勢', [{ type: 'samurai', n: 1, o: { horse: true } }, { type: 'cavalry', n: 3 }, { type: 'ashigaru', n: 6 }]); });
    }
    if (F.natsumeG && !F.yoshinobuFallSaid && (rt.t - F.natsumeT > 22 || p.z > F.natsumeG.anchor.z + 30 && rt.t - F.natsumeT > 12)) {
      F.yoshinobuFallSaid = true;
      const u = F.natsumeG.units.find((q) => q.alive && q.name === '夏目吉信');
      if (u) { u.invuln = false; u.hp = 0; rt.army.kill(u, null); }
      fallNotice(rt, '夏目吉信');
    }
    // 城が見える：見えても安全にしない（最後の二、三百 m に騎馬がまだ来る）
    if (c.z > HAMA.z - 52 && !S.c) {
      S.c = true;
      rt.say('足軽', '城だ……！　浜松城が見えたぞ！', 2.8);
      const chaseX = c.x + 18, chaseZ = c.z - 30;
      rt.after(5, () => { if (!F.ending && F.mkChase) { const g = F.mkChase(chaseX, chaseZ, '門へ迫る武田の騎馬', [{ type: 'samurai', n: 1, o: { horse: true } }, { type: 'cavalry', n: 4 }]); if (g) rt.army.play('gallop', g.anchor, 1.8); } });
    }
    if (c.z > HAMA.z - 26 && !S.g) { S.g = true; rt.say('門番', '殿がお戻りだ！　門を開けよ、殿をお入れせよ！', 3); }
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending || !rt.player.u.alive) return;
    renewOrders(rt); // 城門の場面へ、原で待っていた下知を持ち越さない。
    F.ending = true;
    rt.setPhase('end'); F.returnedT = rt.t;
    rt.army.mikataReturned = true;
    if (F.pursuit) { F.pursuit.halt(); F.pursuit.visible = false; }
    rt.player.lock = null; rt.player.inCombatT = 0; rt.player.camShot = null;
    rt.unmark('hama'); rt.unzone('hama');
    for (let i = 1; i <= (F.chase || []).length; i++) rt.unmark('c' + i);
    for (const q of F.chase || []) if (!gone(q)) { q.order = 'hold'; q.morale = Math.min(q.morale, 30); }
    // 帰着だけで、途中の持ち場を離れた務めまで達成にしない。
    // 最後の目標も今ここで更新し、結果の札と右上の印をそろえる。
    // 会戦には敗北・任務には成功：家康を生きて浜松城へ帰した事が務め（途中の✕は戦功に響くだけ）
    mikataGoals(rt, 0);
    const fulfilled = !!F.ieSafe;
    if (fulfilled) rt.objDone('main'); else rt.objFail('main');
    rt.tracker.main = fulfilled;
    if (fulfilled) rt.award((t) => { t.main = true; }, '家康を浜松城へ生きて帰した');
    const st = F.mkG?.st || [];
    if (st[4] > 0) rt.award((t) => t.side.push('平手隊の救援'), '平手隊の救援');
    if (st[5] > 0) rt.award((t) => t.side.push('撤退路の確保'), '撤退路の確保');
    if (st[7] > 0) rt.award((t) => t.side.push('本陣の防ぎ'), '本陣の防ぎ');
    survival(rt, '三方ヶ原から生きて浜松城へ退いた');
    rt.banner('三方ヶ原', '徳川・織田軍 敗北　徳川家康 浜松城へ生還');
    rt.player.u.invuln = true;
    // 城へ戻った後に共通の追撃を始めない。帰着後の重傷を生還の評定へ混ぜない。
    // 五つの目標を果たしたら数秒で締める（kaito 三3。前は十八秒待たせていた）
    // 15分の構成：結果の札へすぐ行かず、城の口の余韻（篝火・酒井の太鼓・武田の引き揚げ）を三十秒余り（mikatagahara/hamamatsu.js）
    hamamatsuEnd(rt, { HAMA, gone });
  },

  // 実際の退路の断絶による終了。門の時間切れでは負けない。
  lose(rt, title, sub) {
    if (!rt.canFailMission()) return;
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end');
    rt.unmark('hama'); rt.unzone('hama');
    for (let i = 1; i <= (F.chase || []).length; i++) rt.unmark('c' + i);
    rt.objFail('main');
    rt.tracker.main = false;
    rt.banner(title || '取り残された', sub || '浜松城へたどり着けず、武田の追手に退く道を断たれた');
    if (!title) rt.say('足軽', '道が塞がっとる……！　追手に先を越されたわ！', 3);
    rt.finish(title ? { failureReason: sub } : {}, 9);
  },

  update(rt, dt) {
    mkGuardTick(rt);
    // 11/30 stall_kick 係 Mac（K659・一秒ごとの数え 300 --mobile：一秒目 265・66秒 271・120秒 271 と二百秒の間 251〜271 の越え。間引きの手が無かった）：
    //   携帯だけ、本人とカメラから遠く待つ名の無い兵から上限まで外す（森部・小谷・比叡山と同じ共通の手・パソコンは動かない）
    tedoMemCap(rt, dt, realCapOf(rt.def));
    // 11/17 K358（初めての目で写真を見て）：「小山田信茂 討死」が出た。武田の名のある将（小山田・山県・馬場・内藤・高坂・勝頼・小幡・信玄）は三方ヶ原で一人も討死していない
    //   （山県・馬場・内藤は長篠、小山田は天正十年）。二秒ごとに見て、討たせず手負いで退く印（mustLive）を付ける（山県と同じ）
    if (!(rt.flags.mkLiveT > rt.t)) { rt.flags.mkLiveT = rt.t + 2; for (const u of rt.army.units) if (u.team === 1 && u.alive && u.name && !u.mustLive && /^(小山田信茂|山県昌景|馬場信春|内藤昌豊|内藤昌秀|高坂昌信|武田勝頼|小幡信貞|武田信玄|武田信豊|穴山信君|武田信廉)$/.test(u.name)) u.mustLive = true; }
    const F = rt.flags;
    if (F._farTk) farTakedaTick(rt);
    cavalryVanguardTick(rt);   // K467 の騎馬：騎馬の塊を列の手前で突撃に
    if (!rt.over && K466ALLY) loneGeneralTick(rt, { allies: true });   // 12/06 K466：味方の名のある将（佐脇・長谷川・水野）が討ち減らされた組に一人で残ったら、近い味方の組の中へ（?k466ally=0 で前）
    // 11/21 cloud-32（司令塔）：崩れ・退きの段で本人が深手で囲まれたら、近い徳川の組を本人の横・後ろへ寄せて守らせる（guard_refill.js sideGuard。敵は弱めない・兵は足さない）
    if (rt.phase === 'crash' || rt.phase === 'retreat') sideGuard(rt);
    mikataGoals(rt, dt);
    // 11/16 クラウドさ（K340・act bot 86秒「本陣前の二の備え5人が (7,-101) で一点に重なる」）：信玄は大将の仕組み（taisho.js）で本人から百三十m 奥（z≈-148）へ
    //   移り、空になった魚鱗の本陣（陣幕と置楯・z≈-106）の中に二の備えの持ち場が落ちていた。打って出ると幕と楯の脇 (x≈7) に押し付けられて重なる。
    //   本人が遠い間に、二の備えを陣幕の南の口の外（先手と幕の間）へ移す。
    const TB = rt.taisho?.b, L2 = TB?.state === 'on' && TB.layers?.[1]?.g;
    if (L2 && !F._ninoMoved && L2.anchor && Math.hypot(L2.anchor.x, L2.anchor.z - TAKEDA_JIN.honjin.z) < 14) {
      const me = rt.player?.u?.pos;
      if (me && Math.hypot(me.x - L2.anchor.x, me.z - L2.anchor.z) > 70) {
        F._ninoMoved = true;
        const dz = TAKEDA_JIN.honjin.z + 13 - L2.anchor.z;
        L2.anchor = { x: L2.anchor.x, z: L2.anchor.z + dz };
        for (const u of L2.units) if (u.alive && !u.gone) { u.pos.z += dz; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u.mesh?.position.copy(u.pos); u.moveTo = null; }
      }
    }
    if (rt.phase === 'retreat' && !(F._rsvBackT > rt.t)) {
      F._rsvBackT = rt.t + 1;
      const S = F._dr;
      for (const g of rt.army.groups || []) if (g && g.team === 0 && g.name === '味方の新手' && g.count && !g.routed && g.path !== g._mkRoad) {
        if (S?.A) { const i = S.A.indexOf(g); if (i >= 0) S.A.splice(i, 1); }
        g.stay = false; g.fire = false; g.dest = null; retreatGroup(g, 3.2);
        // 11/16 クラウドさ（K340・act bot 657・673秒「味方の新手8〜12人が (0〜3,19〜23) で一点に重なる」）：家康の本陣の北から退く新手は、
        //   本陣の幕と楯の間（口は六m）へ押し込まれて詰まった。新手は本陣の脇（東西二十m）を回ってから道へ
        const c = g.center();
        if (c && c.z < IE_HQ_Z + 10 && Math.abs(c.x) < 20 && g.path === g._mkRoad) {
          const sx = (c.x >= 0 ? 1 : -1) * 20;
          while (g.path.length && Math.abs(g.path[0][0]) < 4 && g.path[0][1] < IE_HQ_Z + 16) g.path.shift();
          g.path.unshift([sx, c.z], [sx, IE_HQ_Z + 14]); g.pathIdx = 0;
        }
      }
    }
    if (F.dpOn && F.dpB) rt.army.mikataRetreatGoal = F.dp?.cur?.at || F.mkSubAt || SECOND_LINE;
    // 話す前に討たれた待ち列の上役も差し替える。既に話し終えた記録は変えない。
    for (let i = rt.hud.subQ.length - 1; i >= 0; i--) {
      const line = rt.hud.subQ[i], t2 = mikataOrderText(rt, line.speaker, line.text);
      if (t2 === '' && line.text) { rt.hud.subQ.splice(i, 1); continue; }
      line.text = t2;
      line.speaker = livingVoice(rt, line.speaker);
    }
    // 11/7 critic60：組の者の「勘助」は武田の山本勘助と紛らわしい。この戦の間だけ名札を「勘六」に（保存の名簿は変えない）
    if (!F.kansukeFix && rt.squad) { F.kansukeFix = true; for (const q of rt.squad) if (q.name === '勘助') q.name = '勘六'; }
    // 具足の補光も薄暮から夜へ弱める。灯りと材質は作り足さない。
    const shade = Math.min(1, Math.max(0, (rt.t - F.stepT) / 30));
    F.rim.intensity = F.step >= 3 ? 0.7 - shade * 0.48 : F.step === 2 ? 1.1 - shade * 0.4 : 1.1;
    // 11/7 critic60（二2・四6）：退き口は夜。坂の殿の段で残照が消え始め、城へ退く段では夕焼けを残さない（前は城の手前まで赤い空）
    if (F.dpB && F.dpBT === undefined) { F.dpBT = rt.t; fadeMikataLook(rt, MIKATA_NIGHT); }
    rt.world.skyMat.uniforms.mikataSunset.value = F.step >= 3 ? Math.max(0, 0.15 - (rt.t - F.stepT) / 20) : F.dpB ? Math.max(0.15, 0.6 - (rt.t - F.dpBT) / 40) : F.step === 2 ? Math.max(0.6, 1 - (rt.t - F.stepT) / 60) : 1;
    // 赤備えの寄せで両翼は列の端へ畳み、退く段で南へ下がる（武田の寄せの中に立ち尽くさせない）
    if (F.wings && (F.wingsStep | 0) < Math.min(3, F.step) && F.step >= 2) {
      F.wingsStep = Math.min(3, F.step);
      if (F.kibaDA?.army && F.wingsStep === 2) F.kibaDA.moveTo(40, -72, 24);   // 赤備えに先を譲り、東へ回る
      for (const g of F.wings) F.wingsStep === 2 ? g.moveTo(g.userData.wingX * 1.3, LINE_Z - 8, 30) : g.moveTo(g.userData.wingX, 70, 45);
    }
    // 騎馬の群れが駆ける間は、群れの後ろと脚もとに土煙を上げ続ける（遠くからでも駆け寄せる塊と分かる）。粒は使い回しの入れ物。
    const kA = F.kibaDA?.army;
    if (kA?.tw && !kA.rout && (F.kibaDustT = (F.kibaDustT || 0) - dt) <= 0) {
      F.kibaDustT = 0.25;
      const cx = kA.cx + kA.off.x, cz = kA.cz + kA.off.z, r = () => Math.random() - .5;
      rt.world.dustCloud(cx + r() * kA.hw0 * 2, cz - kA.hd0 - 1 - Math.random() * 4, true);   // 群れの後ろに高く舞う
      rt.world.dustCloud(cx + r() * kA.hw0 * 2, cz + r() * kA.hd0 * 1.6, true);               // 蹄の間から
      rt.world.dustCloud(cx + r() * kA.hw0 * 2, cz + kA.hd0 * .8, false);                       // 先頭の脚もと
    }
    jinchiTick(rt, F.guns);   // 野戦の陣地：槍が前で揉み合う間は撃たない（yasen_jinchi.js）
    for (let i = rt.markers.length - 1; i >= 0; i--) { const m = rt.markers[i]; if (m.group && gone(m.group)) rt.unmark(m.id); }
    KIT.backTick(rt);
    butaiTick(rt, dt);
    if (F.ending || !rt.player.u.alive) return;
    if (F.pursuit && rt.t >= (F.pursuitSoundT || 0)) {
      F.pursuitSoundT = rt.t + 5.5;
      const at = F.pursuitSound, a = F.pursuit.army;
      at.x = a.cx + a.off.x; at.z = a.cz + a.off.z; at.y = rt.world.heightAt(at.x, at.z);
      rt.army.play('gallop', at, 1.1);
      // 鉄砲音は既存の射手が発砲した時に鳴る。射手が退いた後まで繰り返さない。
    }
    // 傷の原因と防ぎ方の操作の字幕は出さない（kaito 10/23「避ける・構えの案内は足さない」）。命の棒と血で分からせる。
    const p = rt.player.u.pos;
    // 半秒ごとに近くの実兵だけを見る。兵・弾・札を毎コマ作らない。
    if (F.step > 0 && rt.t >= (F.lookoutT || 0)) {
      F.lookoutT = rt.t + 0.5;
      mikataAdvanceGuards(rt);
      for (const q of rt.army.units) {
        if (!q.alive || q.gone || q.fleeing || q.woundOut || q.team !== 1) continue;
        const dx = q.pos.x - p.x, dz = q.pos.z - p.z, d = Math.hypot(dx, dz);
        if (!F.yamagataSaid && q.name === '山県昌景' && d < 28) {
          F.yamagataSaid = true;
          rt.say('山県昌景', '槍列の端へ回れ！　退き口を押さえよ！', 3);
        }
        if (q.type !== 'gun' || q.sidearm || !q.group || d > 60 || F.warnedGuns.has(q.group) || rt.t < (F.gunWarnT || 0) || rt.army.wallBetween(p, -1, q.pos)) continue;
        F.warnedGuns.add(q.group); F.gunWarnT = rt.t + 12;
        const yaw = rt.player.yaw, front = dx * Math.sin(yaw) + dz * Math.cos(yaw);
        const side = -dx * Math.cos(yaw) + dz * Math.sin(yaw);
        const dir = front < 0 ? '背後' : side > 8 ? '右前' : side < -8 ? '左前' : '正面';
        if (!mikatagahara.missionSingleLine) rt.bark(`${dir}に武田の鉄砲！　筒先から横へ外れよ`, true);
      }
    }
    // 備えの足元が接した所で押し合う。離れた備えに損害を与えない。
    fieldTick(rt, dt, F.fieldOpts);
    // 接触した備が傷を受けて列を保てなくなった時に退く。秒数では死傷を増やさない。
    if (F.step === 2 && !F.flankBroken) {
      for (const b of F.flank) {
        if (!b.routedL && !(b.engagedT !== undefined && (b.lost >= b.nominal * 0.15 || b.morale < 45))) continue;
        F.flankBroken = true;
        rt.say('足軽', '徳川の列が崩れたがや！　横から来るぞ、道を塞がせるな！', 3.5);
        for (const q of F.flank) allyFall(rt, q);
        // 家康はまだ退かない。本陣を少し下げて構え直す（城へ退くのは本陣の防ぎの後）。
        const H = F.campA;
        honjinGroup(H.general && H.general.group, 0, -1); honjinGroup(H.guard, 0, -11);
        break;
      }
    }
    // 東の押し合いも、実際に残った兵と士気で崩れる。武田の強制敗走はしない。
    if (F.step >= 2 && F.cl && !F.cl.A.routed && F.cl.phase === 'fight' &&
        (F.cl.A.alive <= F.cl.A.n0 * 0.6 || F.cl.A.m < 35)) F.cl.rout('A', { hideAfter: 20, from: 1 });
    // 目の前の小隊を退けても、武田の備全体の士気を落とさない。
    // 三方ヶ原では小山田の先手も山県の赤備えも崩れず、後続が寄せ続ける。
    depthTick(rt, dt);
    // 家康と供は同じ道を退く。供が遅れた時は大将の歩みを落とす。
    const guard = F.campA.guard, chief = F.campA.general;
    if (chief?.alive && guard?.order === 'path') {
      let rear = 0;
      for (const q of guard.units) if (q.alive && !q.fleeing && !q.woundOut) rear = Math.max(rear, Math.hypot(q.pos.x - chief.pos.x, q.pos.z - chief.pos.z));
      if (chief.group && chief.group !== guard) chief.group.speed = rear > 12 ? 1.8 : 3;
      guard.speed = rear > 18 ? 2.6 : 3;
      for (let i = 0; i < 2; i++) {
        const g = i === 0 ? F.hirate : F.saku;
        if (g.order === 'path') g.speed = Math.hypot(g.anchor.x - guard.anchor.x, g.anchor.z - guard.anchor.z) > 24 ? (g.anchor.z > guard.anchor.z ? 2.4 : 3.2) : 3;
      }
    }
    // 家康が本陣・城へ動く間は、床几（_seat）や共通の moveTo に引き止めさせない
    { const ch = F.campA.general; if (ch?.alive && (F.flankBroken || F.dpB || F.step === 3) && !F.ending) { ch._seat = null; ch._crouch = false;
      // 手負いで「その場に控える」（woundOut.stay）に入ると、本陣へも城へも動かなくなる（11/10 流し）。家康は組と一緒に動かす
      if (ch.woundOut || ch.rearWound) { ch.woundOut = null; ch.rearWound = null; ch.noTarget = false; }
      const a = ch.group?.anchor;
      ch.moveTo = a && Math.hypot(a.x - ch.pos.x, a.z - ch.pos.z) > 2.5 ? { x: a.x, y: ch.pos.y, z: a.z } : null; } }
    if (F.step === 3) this.escortTick(rt, dt);
    // 本人が槍を当てた記録。味方が先手を退けた場合は、下の持ち場の判定でも次へ進める。
    { const sw = rt.player.u.swing; if (sw?.target?.team === 1 && sw.res && sw.res !== 'miss') F.foughtStep = F.step; }
    if (F.dpOn || F.ifOn) return;
    if (F.step === 1) {
      // 敵が残れば下知は待つ。零秒で止まる刻限を出さず、今する守りを伝える。
      if (!F.dpOn) rt.objProgress('main', '味方と列を保て');
      if (F.w1.count < 6 && !gone(F.w1)) F.w1.morale = Math.min(F.w1.morale, 25);
      // 武田の奥へ出たことを記録する。別の勝ち筋にはしない。
      if (!F.overchase && p.z < -85) F.overchase = true;
      // 槍列で守っている間に味方が先手と物見を退けても、当てる相手を失って足止めされない。
      const heldLine = gone(F.w1) && gone(F.scout) &&
        Math.hypot(p.x - HIRATE_POST.x, p.z - HIRATE_POST.z) < 25 && rt.t - F.stepT > 18;
      // 11/7 critic60（一つの戦は四〜七分）：先手を退けても四十秒は持ち場で寄せを受ける（前は二十秒ほどで次へ移り、戦が三分で終わった）。
      // 刻限は討ち取り・立ち位置と独立させる。持ち場を外した本人を待って戦全体を止めない。
      // 務めを果たしたかは mikataGoals が接敵と持ち場で判定し、刻限だけでは達成にしない。
      if (rt.t - F.stepT > 60 || (F.foughtStep === 1 || heldLine) && rt.t - F.stepT > 40 && gone(F.w1) && gone(F.scout)) this.deep(rt, 'A');
    }
    if (F.step === 2) {
      if (!F.akaEngaged) for (const q of F.aka.units) {
        const target = q.swing?.target || q.atk?.target;
        if (q.alive && !q.fleeing && target?.alive && target.team === 0 &&
            Math.hypot(q.pos.x - PIKE_POST.x, q.pos.z - PIKE_POST.z) < 18) { F.akaEngaged = true; break; }
      }
      if (F.mkFlank && Math.hypot(p.x - 46, p.z + 44) < 5) F.mkFlankArrived = true;
      if (F.mkFlankArrived && !F.mkFlankFought) {
        if (rt.player.u.swing?.target?.group === F.aka && rt.player.u.swing.res && rt.player.u.swing.res !== 'miss') F.mkFlankFought = true;
        for (const q of rt.squad) if (q.alive && !q.fleeing && !q.woundOut && q.atk && q.target?.group === F.aka && Math.hypot(q.pos.x - 46, q.pos.z + 44) < 18) F.mkFlankFought = true;
      }
      if (!F.dpOn) rt.objProgress('main', F.akaCallT != null && rt.t - F.akaCallT < 8 ? '赤備えが駆けて来る。槍を揃えよ' : F.mkFlank ? (F.mkFlankArrived ? '味方と赤備えの横腹へ当たれ' : '森の陰へ進め。味方から離れるな') : '右へ槍を向け、味方と列を保て');
      const yama = F.yamaU;
      if (yama?.alive && !F.yamaOut && yama.woundOut) {
        // 共通の手負い処理で実際に退き始めた時だけ知らせる。命が半分ではまだ戦っている。
        // 手負いの将だけ下がる。赤備え全体を士気零で敗走させない。
        F.yamaOut = true; yama.invuln = true;
        rt.say('足軽', '山県が手負いで下がったがや！　赤備えはまだ寄せてくるで！', 3);
      }
      // 敵が残る間は本人の接敵を待つ。赤備えが退いた後は、空の持ち場へ呼び戻さない。
      const akaNear = Math.hypot(p.x - PIKE_POST.x, p.z - PIKE_POST.z) < 25 || F.mkFlankArrived;
      // 11/7：赤備えが森の際から駆けて来て槍を合わせるまで（五十五秒）は退かない。
      if (rt.t - F.stepT > 110 || rt.t - F.stepT > 55 && (F.foughtStep === 2 || gone(F.aka) || akaNear && F.yamaOut) && (rt.t - F.stepT > 70 || F.yamaOut || gone(F.aka) || ((F.flankBroken || F.aka.count < 8) && rt.t - F.stepT > 28))) {
        rt.unmark('pike');
        if (rt.player.u.alive && !F.akaPaid) {
          F.akaPaid = true;
          if (F.mkFlank && F.mkFlankArrived && F.mkFlankFought && F.aka.count <= F.aka0 * 0.6) rt.award((t) => { t.special = { label: '赤備えの横腹を突いた', pts: Math.max(t.special ? t.special.pts : 0, 20) }; }, '赤備えの横腹を突いた');
          else if (!F.mkFlank && F.akaEngaged && Math.hypot(p.x - PIKE_POST.x, p.z - PIKE_POST.z) < 18 && !gone(F.hirate)) rt.award((t) => t.side.push('槍衾で赤備えを受け止めた'), '槍衾で赤備えを受け止めた');
        }
        rt.say('組頭', F.akaEngaged ? '赤備えを受け止めた！　平手隊が危ない、戻れ！' : '赤備えが横を抜けた！　平手隊が危ない、戻れ！', 3.5);
        // 平手汎秀の最期の段（mikatagahara/hirate.js）の後に、南の坂への退き口（B）
        this.deepRun(rt, 'H', '平手隊を救え', hirateSteps(this.kit()), [null, null, null], () => this.deep(rt, 'B'));
      }
    }
    if (F.step === 3) {
      // 崖の東の道へ下りたら、本多忠真の殿と並んで追手を止める段（mikatagahara/gake_michi.js）
      if (!F.dpR && p.z > 88) { this.deepRun(rt, 'R', '崖の東の道で本多忠真隊を援護せよ', gakeSteps(this.kit()), [null, '家康を追い、浜松城へ退け'], () => rt.obj('main', '家康を浜松城へ退かせよ', 'main', true)); return; }
      while (F.retreatIdx < RETREAT_ROAD.length - 1 &&
        (Math.hypot(p.x - RETREAT_ROAD[F.retreatIdx][0], p.z - RETREAT_ROAD[F.retreatIdx][1]) < 6 ||
          (p.x > -16 && p.z > RETREAT_ROAD[F.retreatIdx][1] + 4))) { cpCue(rt, { x: RETREAT_ROAD[F.retreatIdx][0], z: RETREAT_ROAD[F.retreatIdx][1] }); F.retreatIdx++; }
      F.retreatPoint.x = RETREAT_ROAD[F.retreatIdx][0]; F.retreatPoint.z = RETREAT_ROAD[F.retreatIdx][1];
      for (const q of F.chase || []) if (q.count < 3 && !gone(q)) q.morale = Math.min(q.morale, 20);
      const left = Math.ceil(Math.hypot(p.x - F.retreatPoint.x, p.z - F.retreatPoint.z));
      // 門で待った後に城の外の殿へ寄った時（印は殿）も、十歩内で一行を替える（毎コマ書くのでここで分ける。11/16 iMac n-mikata）
      const ieG = F.campA?.general, nearIe = F.gateWait > 0 && ieG?.alive && Math.hypot(ieG.pos.x - p.x, ieG.pos.z - p.z) < 10.5;
      if (!F.ieFar) rt.objProgress('main', nearIe ? '殿と共に城の口へ入れ' : `${RETREAT_LABELS[F.retreatIdx]} ${left}m`);
      // 城へ入ったら退き口は終わる。家康が先に（または同時に）門の内へ入っている事が要る。
      // 南へ回り込んだだけでは生還にしない。土塁の内側の広場へ入った姿を確かめる。
      const chief = F.campA.general, ieIn = !!chief?.alive && Math.abs(chief.pos.x - HAMA.x) < 22 &&
        chief.pos.z > HAMA.z - 10 && chief.pos.z < HAMA.z + 22;
      // 門を通って広場の奥へ進んでも帰着を認める。門前の八歩だけに限ると、
      // 城内で殿を待った本人が戻らない限り終わらず、退路の引き直しも止まる。
      // 討死後も戦場の更新は続く。門内の倒れた本人へ生還の記録を付けない。
      const playerIn = rt.player.u.alive && Math.abs(p.x - HAMA.x) < 22 && p.z > HAMA.z - 8 && p.z < HAMA.z + 22;
      // 城内で待つ。道で詰まった時は現在地から退路を引き直し、姿が門を通るまで生還扱いにしない。
      if (playerIn && !ieIn) {
        // 門で待つ間も、印が移った殿の十歩内へ寄れば一行が替わる（毎コマ書くので、ここで分ける。11/16 iMac n-mikata）
        rt.objProgress('main', chief?.alive && Math.hypot(chief.pos.x - p.x, chief.pos.z - p.z) < 10.5 ? '殿と共に城の口へ入れ' : '門を守り、殿を迎えよ'); F.gateWait = (F.gateWait || 0) + dt;
        // 着いたその時に門の声と、殿の組の駆け足（門の手前で黙って待たせない）
        if (!F.gateCall && chief?.alive) {
          F.gateCall = true;
          rt.say('門番', '早う入れ！　殿はすぐ後ろじゃ、門を固めて殿をお迎えせよ！', 3);
        }
      } else F.gateWait = 0;
      if (F.gateWait > 45 && chief?.alive) { F.gateWait = 0; F.ieRoadSet = false; }
      // 12/11 kaito_play_1211 の7（門で殿を待つだけの時をなくす）：本人が門の内に入り、殿が門の口の三十m 内を駆けて来ていれば、着いたとして終える（?k1211_7=0 で前）
      const ieNear = K1211_7 && !!chief?.alive && Math.hypot(chief.pos.x - HAMA.x, chief.pos.z - HAMA.z) < 30;
      if (playerIn && (ieIn || ieNear)) {
        F.ieSafe = true;
        for (const q of F.chase || []) if (!gone(q)) { q.order = 'hold'; q.seekRange = 0; q.aggro = 0; }
        this.win(rt);
      }
    }
  },

  // 12/25 本人の刃が敵に当たった数（任務を本人がしたかの数え・mikataDid）
  onPlayerHit(rt, v) {
    if (v.team !== rt.player.u.team && !v.noTarget && !v.isStruct && v.type !== 'dummy') rt.flags.mkStruck = (rt.flags.mkStruck || 0) + 1;
  },
  onKill(rt, v, k) {
    const F = rt.flags;
    // 殿が実戦で先に討たれた時も、その場で一度だけ知らせ、後の予約で重ねない。
    if (v.team === 0 && (v.name === '本多忠真' || v.name === '夏目吉信')) {
      const key = v.name === '本多忠真' ? 'tadazaneFallSaid' : 'yoshinobuFallSaid';
      if (!F[key]) {
        F[key] = true;
        fallNotice(rt, v.name);
      }
    }
    if (v === F.hiraU && !F.hirateFallSaid) {
      F.hirateFallSaid = true;
      F.bossName = '佐久間信盛';
      fallNotice(rt, '平手汎秀');
      rt.say('足軽', '退く道を塞がせるな！', 3);
    }
    if (F.mkFlankArrived && v.group === F.aka && k && (k.isPlayer || rt.squad.includes(k))) F.mkFlankFought = true;
    // 先手の最後の一人が更新の合間に倒れた時も、持ち場で受けた記録を残す。
    if (F.mkG?.i === 2 && F.step === 1 && !F.dpOn && v.team === 1 &&
        (v.group === F.w1 || v.group === F.scout) && k?.team === 0 && rt.player.u.alive) {
      const p = rt.player.u.pos;
      if (Math.hypot(p.x - HIRATE_POST.x, p.z - HIRATE_POST.z) < 18 &&
          Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 22) {
        F.mkG.contact = true;
        if (k === rt.player.u) F.mkG.hit = true;
      }
    }
    // 最後の赤備えが更新の合間に倒れても、持ち場で受けた事実を残す。
    // 討ち取り後の兵は敵探しから外れるため、生きた兵の走査だけでは取りこぼす。
    if (F.mkG?.i === 3 && F.step === 2 && !F.dpOn && v.team === 1 && v.group === F.aka &&
        k?.team === 0 && rt.player.u.alive) {
      const p = rt.player.u.pos, post = F.mkFlank ? FLANK_POST : PIKE_POST;
      if (Math.hypot(p.x - post.x, p.z - post.z) < mikataPostRadius(rt) && Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 14) {
        F.mkG.contact = true;
        if (k === rt.player.u) F.mkG.hit = true;
      }
    }
    if (v.team === 1 && k === rt.player.u) {
      F.foughtStep = F.step;
      // 戦全体の接敵と、持ち場で対象の隊を討った手柄は分ける。
      // 遠くの別の敵を討って戻るだけでは、守りを二秒で果たした事にしない。
    }
    // 持ち場の味方が最後の寄せ手を討った場合も、守りの接敵を失わない。
    // 遠くへ追い出した味方の討ち取りでは、持ち場を守った事にしない。
    const C = F.dpOn && F.dp?.cur;
    if (v.team === 1 && k?.team === 0 && rt.player.u.alive && C?.s?.kind === 'hold' && C.groups.includes(v.group) &&
        C.at && Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < C.botRadius &&
        Math.hypot(v.pos.x - C.at.x, v.pos.z - C.at.z) < C.botRadius + 8 &&
        Math.hypot(v.pos.x - rt.player.u.pos.x, v.pos.z - rt.player.u.pos.z) < 22 &&
        (k === rt.player.u || C.at && Math.hypot(k.pos.x - C.at.x, k.pos.z - C.at.z) < C.botRadius + 8)) {
      C.metEnemy = true;
      if (F.mkG && k === rt.player.u) F.mkG.hit = true;
    }
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
  },
  onRout(rt, g) {
    if (g.team !== 1 || g._routSaid || rt.flags.routSaid.has(g.name) || rt.t < (rt.flags.routSayT || 0)) return;
    // 遠景から替え直された同じ名の隊も、一度知らせたら繰り返さない。
    // 11/6 fix61（専門家の目）：武田はこの戦で崩れていない。足軽の目に入らない遠くの備（信玄の旗本など）の動きは言わない。
    //   退く段は追手が一度離れた事だけを言い、「槍をそろえ直せ」「味方を通せ」のような勝ち戦の声にしない。
    const c = g.center?.(), P = rt.player.u.pos;
    if (!c || Math.hypot(c.x - P.x, c.z - P.z) > 45 || /信玄|旗本|本陣/.test(g.name) || g === rt.flags.aka) return;   // 赤備えは決まった台詞で言う
    g._routSaid = true; rt.flags.routSaid.add(g.name); rt.flags.routSayT = rt.t + 8;
    const n = rt.flags.routVoiceN || 0;
    rt.flags.routVoiceN = n + 1;
    const lines = rt.flags.step >= 3 || rt.flags.dpB ? [
      `${g.name}が一度離れた。今のうちに下れ！`,
      `${g.name}の足が鈍った。振り向かずに走れ！`,
      `${g.name}は列を立て直す気か。油断するな！`,
    ] : [
      `${g.name}が一度引いたぞ。列を離れるな！`,
      `${g.name}の槍が下がった。次の手に備えよ！`,
      `${g.name}の足が乱れた。追わずに構えよ！`,
      `${g.name}は列を立て直す気か。油断するな！`,
    ];
    // 名の無い遠景の兵（備の兵）は「武田勢」と呼ぶ。鉄砲の組に「槍が下がった」とは言わない。
    let line = lines[n % lines.length];
    if (/鉄砲|弓|投石/.test(g.name) && /槍/.test(line)) line = lines[(n + 1) % lines.length];
    // 追手が離れても、守備の下知は終わっていない。本陣と殿の持ち場から走り去らせない。
    const F = rt.flags;
    if (F.step === 3 && F.dpOn && F.dpR && F.dp?.cur?.s?.kind === 'hold')
      line = `${g.name}が一度離れた。崖の東の道で殿を援護し、追手を止めよ！`;
    else if (F.step < 3 && F.dpOn && F.dpB && (F.mkSub === 'go' || F.mkSub === 'honjin'))
      line = `${g.name}が一度離れた。家康の本陣を守れ！`;
    rt.say('足軽', line.replace(/^(備の兵|陣の者)/, '武田勢'), 2.5);
  },
};

// 両軍の総勢（徳川・織田 一万一千ほど、武田 二万七千ほど。army_scale と布陣図に合わせる。数には諸説ある）
// 11/6 fix61（九3・十二1）：上の数の棒は今の数。討死は通説で徳川・織田 千ほど（〜二千）、武田 四百ほど。段が進むほど減り、戻らない。
mikatagahara.force = (rt) => {
  const F = rt?.flags;
  const N = MIKATA_N;
  if (!F || !rt.player) return { a: N.a, a0: N.a, b: N.b, b0: N.b };
  const i = F.mkG?.i || 0, t = Math.max(0, rt.t - (F.stepT || 0));
  const la = [0, 0, 60, 320, 520, 700, 820, 900, 1000][Math.min(8, i)] + Math.min(i >= 8 ? 900 : 240, t * (i >= 8 ? 9 : i >= 3 ? 5 : 2)) + (F.ak || 0) * 4;
  // 12/11 kaito_play_1211（おかしい所 435「敵26,580が10分間ひとりも減らない」）：時の減りだけを四百二十で止め、本人と味方が討った分（ek）は上限の外で必ず減らす（?k1211_435=0 で前）
  const lb = K1211_435 ? Math.min(420, rt.t * 1.2) + (F.ek || 0) * 3 : Math.min(420, rt.t * 1.2 + (F.ek || 0) * 3);
  F.mkLossA = Math.max(F.mkLossA || 0, Math.min(2000, la)); F.mkLossB = Math.max(F.mkLossB || 0, lb);
  return { a: N.a - F.mkLossA, a0: N.a, b: N.b - F.mkLossB, b0: N.b };
};
// 九十秒あける共通の大将の決まり声のうち、敵の備が崩れた時の「押しておるな」「今こそ前へ」は、勝てぬ戦で家康や佐久間に言わせない。
// 11/6 c0814（critic60）：誰が討たれたか出ない「惜しい者を失った」も言わせない（平手の討死は名を大きく一度）。
mikatagahara.generalLines = (name, scene) => (scene === 'pushing' || scene === 'enemyFlee' || scene === 'allyDown' ? [] : undefined);
// 11/6 c0814（critic60・二2）：崩れたのは徳川・織田の方。共通の「横槍が入ったぞ！敵が崩れる！」「押せ押せ」「勝ち戦」などの勝ち戦の声と、
//   「一番槍は我らの組ぞ」（大敗の受け身の戦）を出さない。
mikatagahara.speechAllowed = (rt, who, text) => !/横槍が入った|^横槍じゃ|敵が崩れ|崩れかけて|一番槍は我らの組|押せ、押せ|押せ押せ|もう一押し|押し込め|勝ち戦|勝鬨/.test(String(text || ''));
mikatagahara.sides = { a: { name: '徳川・織田軍', mon: 'oda' }, b: { name: '武田軍', mon: 'takeda' } };
// 11/16 iMac n-mikata（n-kwatch の動画：両軍の人数の札が五〜六百秒のどのコマにも出ない）：右上の独自の札（#mk-goals）が共通の #h-prog を隠し、その中の #armybar も消えていた。共通の目標の札（hud_goals.js）を使わない印を立て、#armybar を #h-prog の外へ出して常に見せる（右上の一行は #mk-goals が受け持つ）
mikatagahara.goalsList = K1848 ? undefined : false;
// 12/29 K1848（右上の札を全戦で同じに）：この戦だけ独自の札（#mk-goals）で、字の表・折れ目・進捗の数・K1825 の大きさが一つも掛からなかった。
//   判定（mikataGoals の九段）と字（六行の束ね）はそのまま、出すのは共通の札にする（金ヶ崎 K104 と同じ直し）。?k1848=0 で前
if (K1848) {
  const ROWS = [[0], [1, 2], [3], [4], [5, 6, 7], [8]], T = ['根洗の松から武田の陣立てを見よ', '平手の持ち場で武田の寄せを迎え撃て', '右の森の際で赤備えを迎え撃て', null, '本陣へ退き、武田の前衛を防げ', '家康を浜松城へ退かせよ'];
  mikatagahara.goals5First = true;
  mikatagahara.goals5 = () => ROWS.map((r, k) => {
    const past = (G) => G.i > r[r.length - 1] || !!G.st[r[r.length - 1]];
    return { kind: 'stage', k, sec: 0, text: T[k] || mikatagahara.missions[r[0]], check: (rt) => { const G = mikataGoals(rt, 0); return past(G) && r.every((q) => G.st[q] >= 0); }, fail: (rt) => { const G = mikataGoals(rt, 0); return past(G) && r.some((q) => G.st[q] < 0); } };
  });
}
// K458：信玄は魚鱗の最奥（TAKEDA_HQ_Z）の陣に据える。at が無いと taisho.js が武田の兵の重心から36m 奥へ置き直し、魚鱗を広げると本陣より前に出た
mikatagahara.taisho = { b: { name: '武田信玄', use: true, at: { x: 0, z: TAKEDA_HQ_Z } }, a: { name: '徳川家康', use: true } };
mikatagahara.wakeRoom = 210; // 台本の新手・武将の余地を残す
mikatagahara.rts = true;   // 侍大将以上は上空の指揮（rtsCanCommand の身分の縛りは rts.js 側）
// 軍議（gungi.js・F5）：援軍の構えを二つから選ぶ。史実の既定は鶴翼（徳川と並んで正面で迎える）
//   ①kakuyoku（既定）：鶴翼に開いて正面で迎える
//   ②migi：佐久間の手を右（根洗の小高い所・森の側）へ寄せて横を固める。位置だけ変える。敵の攻撃力は変えない
// 軍議の入口は main.js の総大将の身分制限に従う。足軽は既定の下知で進む。
mikatagahara.gungi = (rt) => {
  const F = rt.flags;
  const G = {
    center: { x: 10, z: -50 }, dist: 130,
    units: [{ id: 'plan', name: '織田の加勢（平手・佐久間）', group: () => F.hirate, nominal: () => (F.hirate ? F.hirate.count + (F.saku ? F.saku.count : 0) : 0) }],
    routes: [
      { id: 'kakuyoku', name: '鶴翼に開いて、正面で迎える' },
      { id: 'migi', name: '右の森の側を固めて、横を守る' },
    ],
    default: { plan: 'kakuyoku' },
    enemy: [
      { name: '小山田信茂の備（先手）', known: false },
      { name: '山県昌景の赤備え', known: false },
      { name: '馬場信春・武田勝頼の備', known: false },
    ],
    onStart: (assign) => mikatagahara.onGungiStart(rt, assign),
  };
  const auto = window.__mikataStrategy || (/[?&]bot/.test(location.search) ? 'kakuyoku' : null);
  if (auto) { mikatagahara.onGungiStart(rt, { plan: auto }); return null; }
  return G;
};
mikatagahara.onGungiStart = (rt, assign) => {
  const F = rt.flags;
  F.strategy = (assign && assign.plan) || 'kakuyoku';
  // 右を固める：佐久間の手を根洗の小高い所へ（移動と向きだけ変える）
  if (F.strategy === 'migi' && F.saku) { F.saku.anchor = { x: NEARAI.x, z: NEARAI.z + 4 }; F.saku.facing = Math.PI * 1.1; }
};
// 史実でこの戦にいた名のある武将（battle.js の placeFamous が、その家の隊に加える。敵は名乗り、討てば手柄）
mikatagahara.famous = [
  // 11/16 K338（K293 名のある武将は騎馬）：水野・長谷川・佐脇も馬上に（元は徒歩）
  ...HISTORICAL_GENERALS.mikatagahara.map((g) => ({ ...g, horse: true, line: {
    '水野信元': '浜松へ退く道を守れ！',
    '佐脇藤八': '槍先を下げよ！　隣の者とそろえよ！',
    '長谷川橋介': 'ここで受け止める！　列を空けるな！',
  }[g.name] || g.line })),
];
mikatagahara.date = (rt) => `元亀三年十二月二十二日　冬・${rt.flags.step >= 3 ? '夜' : '夕暮れ'}`;
// 待ち時間だけを省く。物見と持ち場への移動を飛ばして先手を出すと、
// 自分で務める前に最初の二目標が未達成になる。帰着後は門の締めまで続ける。
mikatagahara.canSkip = (rt) => !rt.over && !rt.flags.ending && rt.player.u.alive && rt.phase === 'brief' && rt.t > 3 ? '平手の列へ進む' : '';
mikatagahara.skip = (rt) => {
  if (!mikatagahara.canSkip(rt)) return;
  shutsujin(rt, { HIRATE_POST, adv, next: () => mikatagahara.first(rt) });
};
mikatagahara.history = '元亀三年十二月二十二日（西暦1573年1月25日）、遠江の三方ヶ原で徳川・織田勢と武田勢が戦った。『信長公記』巻五は、信長が佐久間信盛・平手汎秀・水野信元を大将として浜松へ遣わしたと記す。同書にこの援軍の総数や滝川一益の名はない。二俣城を落とした信玄は堀江城へ向かって動き、浜松を出た家康の勢と三方ヶ原で戦った。先頭の約三百人に石を投げさせ、太鼓を打って寄せたとも記される。平手汎秀とその家臣、徳川家臣の成瀬藤蔵らが討ち死にし、家康は敵中を抜けて浜松城へ退いた。会戦を夕刻とする解説があり、魚鱗・鶴翼の陣や祝田坂での反転は『三河物語』『甲陽軍鑑』などに伝わる。各備の寄せる順、城門を開けて追手を惑わせた話、犀ヶ崖の夜討ちは、確定した出来事としては扱わない。兵数には諸説あり、武田二万七千（三万とも）、徳川・織田一万一千は一つの見積もりで、各備の人数・配置は遊びの復元である。降雪を伝える浜松市の解説もあるが、当日の天候は断定しない。地形・時間・浜松の城口は遊びのために縮めている。浜松城は台地の東縁にあり、西の曲輪を高く示したが、比高・木柵の線・屋形の位置は当時の縄張りを測って再現したものではない。武田勢はその後も西へ進んだが、元亀四年、信玄が病を重くすると帰国の途につき、信玄は四月にその途中で没した。';

// 素直な遊び手：先手を受け、赤備えと戦い、浜松城へ走る
// 持ち場と退き口への下知を、遊び手の性格による敵への突進で上書きしない。
mikatagahara.botOrders = true;
// 南の坂への移動も、この戦の頭を通す。共通の段の頭だけでは、
// 退く道と追手を受ける向きが別々になり、下知の途中で囲まれる。
mikatagahara.botBrainDepth = true;
mikatagahara.botBrain = (b, inp, { goTo, patientStrike, strikeTarget }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
  if (!u.alive || F.ending) return;
  // 出陣の段：根洗の松へ上がり、見届けたら持ち場へ戻る
  if (F.mkStage === -1 || F.mkStage === 0 || F.mkStage === 1) { const q = F.mkStage <= 0 ? F.mkScout || HIRATE_POST : HIRATE_POST; goTo(p, inp, q.x, q.z, 2.5); return; }
  // 殿の持ち場へ着いた後の斬り合いは、元の段の頭で続ける。
  const toCover = F.dpOn && F.dpB && F.dp?.on && F.dp.cur?.s?.kind !== 'hold';
  if (F.dpOn && F.dp && F.dp.on && !toCover) {
    const post = F.dp.cur;
    const needsTreatment = u.hp < u.maxHp * (F.dp.ctx?.botTreatAt ?? 0.5) && p.treatmentLeft > 0 && !p.bandaged;
    // 包囲の中で息を整えるだけなら、輪の外へ手当て場所を探しに行かない。
    // 共通の退避先は敵から十四歩離れた味方で、平手の持ち場から離れたままになり得る。
    if (post?.s.kind === 'hold' && post.at && !needsTreatment &&
        (p.sta < p.maxSta * 0.22 || F.mkCatchBreath && p.sta <= p.maxSta * 0.55)) {
      F.mkCatchBreath = true; F.dpBack = false;
      inp.axis = null; inp.leftPressed = false; inp.chargeHold = false;
      inp.runHeld = false; inp.guardHold = false;
      if (p.lock) inp.e.add('KeyQ');
      const radius = Math.max(1, post.botRadius - 5);
      if (Math.hypot(u.pos.x - post.at.x, u.pos.z - post.at.z) > radius) {
        goTo(p, inp, post.at.x, post.at.z, radius);
      } else {
        const foe = b.army.nearestEnemy(u, 6, mikataFoeOk);
        if (foe) { p.yaw = Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z); inp.guardHold = true; }
      }
      return;
    }
    if (F.mkCatchBreath) { F.mkCatchBreath = false; F.dpBack = false; }
    depthBot(b, inp, goTo);
    const C = F.dp.cur;
    // 槍の届く距離で持ち場の外に止まると、守った時間が増えず平手の囲みで止まる。
    // 手当ての退避は保ち、それ以外は輪の三歩手前で戻す。外へ出てから戻すと追い合いを繰り返し、守りの秒が貯まらない。
    if (!F.dpBack && C?.s?.kind === 'hold' && C.at &&
        Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) >= Math.max(1, C.botRadius - 3)) {
      inp.axis = null; inp.leftPressed = false; inp.chargeHold = false;
      inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
      if (p.lock) inp.e.add('KeyQ');
      goTo(p, inp, C.at.x, C.at.z, Math.max(1, C.botRadius - 5));
    }
    return;
  }
  if (toCover || F.step === 3) {
    inp.axis = null;
    // 殿の下知を優先する。深手や気力切れで、元の本陣へ手当てを探しに戻らない。
    F.dpBack = false;
    // 追手は次々に来る。近くの敵を倒すまで待つと、いつまでも城へ退けない。
    inp.leftPressed = false; inp.guardHold = false; inp.chargeHold = false;
    // 本人は気力切れでも走れる。連続した突きから退く足を遅くしない。
    inp.runHeld = false;
    // 11/18 owner-4：浜松への退きで bot が先の道印へ走り、殿（家康）から十歩より離れて追手の囲みが溜まり負けが三度出た（「武田の追手が家康の馬を囲んだ」）。
    //   殿から九歩より離れたら、殿の後ろ（北）へ寄る（人も殿の後ろを固めて退く）
    const chiefIe = !toCover && F.step === 3 ? F.campA?.general : null;
    if (chiefIe?.alive && Math.hypot(chiefIe.pos.x - u.pos.x, chiefIe.pos.z - u.pos.z) > 9) {
      if (p.lock) inp.e.add('KeyQ');
      goTo(p, inp, chiefIe.pos.x, chiefIe.pos.z - 4, 3);
      return;
    }
    const next = toCover ? F.dp.cur?.at || F.mkSubAt || SECOND_LINE : F.retreatPoint || HAMA;
    const radius = toCover ? 4 : F.retreatIdx === RETREAT_ROAD.length - 1 ? 3 : 1.8;
    // 追手への狙いを残すと、道へ向けた体が更新時に引き戻される。
    if (p.lock) inp.e.add('KeyQ');
    const out = mikataCampOut(u.pos, next.x, next.z);
    if (out) goTo(p, inp, out.x, out.z, 0.8);
    else goTo(p, inp, next.x, next.z, radius);
    retreatThroughGap(b, inp);
    const walkYaw = p.yaw, walking = inp.k.has('KeyW');
    const atPost = Math.hypot(next.x - u.pos.x, next.z - u.pos.z) < radius;
    inp.runHeld = !atPost && walking;
    // 並び順の最初の敵へ毎回振り向かず、本人へ迫る打ち込みを選ぶ。
    // 射手へ構えても弾は防げない。刃が来ない間は構えを解いて先へ進む。
    let threat = null, soonest = Infinity, urgency = -1;
    for (const e of b.army.units) {
      if (!e.alive || e.fleeing || e.gone || e.downed || e.woundOut || e.rearWound || e.noTarget || e.isStruct || e.team === u.team || e.group?.hidden ||
          !e.sidearm && (e.type === 'gun' || e.type === 'bow') ||
          Math.abs(e.pos.y - u.pos.y) >= 3 || Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > (e.reach || 2.8) + 3 ||
          b.army.wallBetween(u.pos, -1, e.pos, (e.wpnKind || e.lookWeapon) === 'spear')) continue;
      const swing = e.swing && !e.swing.done && e.swing.target === u;
      const attack = e.atk && !e.atk.ranged && !e.atk.bow && e.atk.target === u;
      const charge = e.charging && e.target === u &&
        Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < (e.reach || 2.8) + 1.5;
      // 追手の振り出しより前に、離れる出足の分も空ける。
      // 退く印で待っていても、追手が一歩外へ来たら次の突きより先に離れる。
      // 順番待ちや、別の相手を追う兵には持ち場を譲らない。
      const closing = e.target === u && !e.playerQueue &&
        Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) <= (e.reach || 2.8) + 1.5;
      if (!swing && !attack && !charge && !closing) continue;
      const soon = charge ? 0 : swing ? Math.max(0, e.swing.dur * e.swing.at - e.swing.t) : attack ? e.atk.t : Infinity;
      // 背後や横からの追手には、指と体が向き直る時間も残す。
      // 正面の長い振りかぶりの間は、歩いて息を戻す。
      const toward = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      const turn = Math.abs(Math.atan2(Math.sin(toward - u.heading), Math.cos(toward - u.heading)));
      if (!closing && soon > (turn > Math.PI / 3 ? 1.3 : 0.7)) continue;
      // 振りの早い空振りで、目前の突きへの向きと退き足を奪わない。
      // 受けを始める時間と同じ幅で刃を選ぶ。背後へ向き直る間に届く
      // 目前の突きを、半歩外の早い空振りより先に受けて退く。
      const guardLead = Math.cos(toward - u.heading) < .5 ? 1.3 : .9;
      const reaches = soon <= guardLead && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) <= (e.reach || 2.8) + .6;
      // 次の突きに入る追手も空振りより先。長い溜めの間に距離を取る。
      const priority = reaches ? 2 : Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) <= (e.reach || 2.8) + 1.5 ? 1 : 0;
      if (priority > urgency || priority === urgency && (soon < soonest || !threat)) {
        threat = e; soonest = soon; urgency = priority;
      }
    }
    if (threat) {
      const e = threat;
      if (p.lock) inp.e.add('KeyQ');
      const toward = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      // 刃へ正面を向け、共通の道よけが選んだ一歩を前後左右の歩みに移す。
      // 八方向へ丸めると、近い騎馬の穂先から構えがずれる。
      p.yaw = toward;
      // 打ち込みの直前だけ受け、向き直る間も退路への歩みは保つ。
      // 指の構え直しには二分の一拍ほどかかる。連続した突きの前に受けを作る。
      // 指と体が横・背へ向き直る間も、追手の次の突きに備える。
      const guardLead = Math.cos(toward - u.heading) < 0.5 ? 1.3 : 0.9;
      // 遠い空振りに構え続けると、退く棒があっても駆け足にならない。
      // 突撃は手前から受け、普通の刃は一歩先の間合いから受ける。
      const distance = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      inp.guardHold = soonest <= guardLead &&
        (e.charging || distance <= (e.reach || 2.8) + .8);
      inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
      if (!atPost && walking) {
        const fw = Math.cos(walkYaw - p.yaw);
        const side = -Math.sin(walkYaw - p.yaw);
        // 八方向へ丸めると、追手が斜めにいる時に退路からそれる。
        const axis = b._mkRetreatAxis || (b._mkRetreatAxis = { x: 0, y: 0 });
        axis.x = side; axis.y = -fw; inp.axis = axis;
      }
      // 侍の連続突きには、廃止済みの回避を押す代わりに普通の駆け足で離れる。
      // 殿の印で止まっている時も気力を条件にせず、途中の兵と横槍まで調べる。
      const escaping = distance <= (e.reach || 2.8) + 1.5 &&
        retreatRunFromBlade(b, inp, null, !atPost && walking ? walkYaw : null);
      // 構えると駆け足が毎秒二歩へ落ちる。退路と出足の時間がある間に離れる。
      // 届く直前の刃・息切れ・塞がった退路と、離れ切れない長槍には受けを残す。
      if (escaping && !p.winded && p.sta > .5 &&
          (soonest > .35 || distance > (e.reach || 2.8) + .6) && retreatLeavesBlades(b, inp)) inp.guardHold = false;
      // 確かめた退路への駆け足を保つ。
      inp.runHeld = !!inp.axis && Math.hypot(inp.axis.x, inp.axis.y) > .5;
    }
    return;
  }
  inp.leftPressed = false; inp.guardHold = false; inp.chargeHold = false;
  inp.runHeld = false;
  // 先手を受ける持ち場は平手の槍列の後ろ。西の隊との隙間へ戻らない。
  // 開戦前も平手の陣に続く。赤備えの段では、選んだ受け方の印へ移る。
  const flank = F.step === 2 && F.mkFlank;
  const postX = F.step === 2 ? (flank ? 46 : PIKE_POST.x) : F.hirate.anchor.x + 3;
  const postZ = F.step === 2 ? (flank ? -44 : PIKE_POST.z) : F.hirate.anchor.z + 4;
  // 最寄りの兵を追わず、実際の打ち手へ構える。槍の列から前へ出ない。
  let attacker = null, ad = 10, impact = Infinity, threatN = 0;
  for (const o of b.army.threats || []) {
    if (!o.alive || o.fleeing || o.gone || o.woundOut || o.noTarget || o.isStruct || o.team === u.team || o.type === 'gun' || o.type === 'bow' ||
        Math.abs(o.pos.y - u.pos.y) >= 3 || b.army.wallBetween(u.pos, -1, o.pos)) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (d >= 10) continue;
    threatN++;
    const swing = o.swing && !o.swing.done && o.swing.target === u;
    const attack = o.atk && !o.atk.ranged && !o.atk.bow && o.atk.target === u;
    const charge = o.charging && o.target === u;
    // 味方への振りや遠い接近へ向き直ると、もう一人の突きに横を取られる。
    if (!swing && !attack && !charge) continue;
    const soon = charge ? 0 : swing ? Math.max(0, o.swing.dur * o.swing.at - o.swing.t) : o.atk.t;
    if (soon < impact || (soon === impact && d < ad)) { attacker = o; ad = d; impact = soon; }
  }
  const candidate = attacker || strikeTarget(b, F.step > 0 ? 12 : 6);
  const e = candidate && candidate.alive && !candidate.fleeing && !candidate.gone && !candidate.woundOut && !candidate.noTarget && !candidate.isStruct ? candidate : null;
  if (Math.hypot(u.pos.x - postX, u.pos.z - postZ) > (flank && !F.mkFlankArrived ? 3 : 6) ||
      (F.step === 1 && u.pos.z < F.hirate.anchor.z - 2)) {
    // 寄せる敵が見えても、列へ戻る足を止めない。敵に正面を向けて下がる。
    if (p.lock) inp.e.add('KeyQ');
    if (e) {
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      inp.guardHold = !!attacker;
      const dx = postX - u.pos.x, dz = postZ - u.pos.z;
      const fw = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw);
      const side = -dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw);
      if (Math.abs(fw) > 0.3) inp.k.add(fw > 0 ? 'KeyW' : 'KeyS');
      if (Math.abs(side) > 0.3) inp.k.add(side > 0 ? 'KeyD' : 'KeyA');
    } else goTo(p, inp, postX, postZ, 2);
    return;
  }
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 一人だけの長い振りかぶりには、突きが先に届く間だけ割り込む。
    patientStrike(p, inp, e, d, threatN === 1);
    // 届かない相手を見たまま止まらず、持ち場の中だけで間合いを詰める。
    // 届かない振りかぶりには構えたまま詰める。馬の突進と振り出した刃は追わない。
    const reach = p.weapon === 'sword' ? 1.9 : 2.8;
    // 手負いで届かない敵を追うと、退避の直後にまた横から突かれる。
    // 列へ戻る歩みと、持ち場まで届いた敵への反撃は続ける。
    if (u.hp > u.maxHp * 0.6 && !e.charging && !(e.swing && !e.swing.done) && d >= reach && F.step > 0) {
      const dx = e.pos.x - postX, dz = e.pos.z - postZ;
      const scale = Math.min(1, 5 / (Math.hypot(dx, dz) || 1));
      const next = b._mkBotPoint || (b._mkBotPoint = { x: 0, z: 0 });
      next.x = postX + dx * scale;
      next.z = postZ + dz * scale;
      if (F.step === 1) next.z = Math.max(F.hirate.anchor.z - 1, next.z);
      // 持ち場の五歩以内でも、平手の列が崩れた先へ一人で詰めない。
      // 侍二人の交互の突きへ入る前に、移る先で槍を合わせられる味方を見る。
      let supported = false;
      for (const mate of b.army.units) {
        if (mate === u || !mate.alive || mate.team !== u.team || mate.fleeing || mate.downed ||
            mate.noTarget || mate.isStruct || mate.woundOut || mate.rearWound || mate.group?.routed ||
            mate.group?.hidden || mate.type === 'porter' || !mate.sidearm && (mate.type === 'gun' || mate.type === 'bow')) continue;
        if (Math.abs(mate.pos.y - u.pos.y) < 3 && Math.hypot(mate.pos.x - next.x, mate.pos.z - next.z) < 8 &&
            !b.army.wallBetween(next, -1, mate.pos)) { supported = true; break; }
      }
      if (supported && !b.army.wallBetween(u.pos, -1, next)) {
        const face = p.yaw;
        goTo(p, inp, next.x, next.z, 0.5);
        // 構えは正面だけ。列の端を目指して横を向き、迫る槍を受け損ねない。
        if (inp.guardHold) {
          const walking = inp.k.has('KeyW');
          p.yaw = face; inp.k.delete('KeyW');
          if (walking) {
            const dx = next.x - u.pos.x, dz = next.z - u.pos.z;
            const fw = dx * Math.sin(face) + dz * Math.cos(face);
            const side = -dx * Math.cos(face) + dz * Math.sin(face);
            if (Math.abs(fw) > 0.3) inp.k.add(fw > 0 ? 'KeyW' : 'KeyS');
            if (Math.abs(side) > 0.3) inp.k.add(side > 0 ? 'KeyD' : 'KeyA');
          }
        }
      }
    }
    return;
  }
  goTo(p, inp, postX, postZ, 2);
};

// ---------------- 一つの戦を濃くする段（b_depth.js） ----------------
// 苦しい戦：前・左右・後ろから武田の大軍が包み込む。勝つことではなく、生き残ることが勝ち
// 11/20 夜 K466・K468（cloud-26・司令塔の許し）：崩れ・退きの段（crash・retreat）で、武田の将が旗本一〜三人のまま徳川の退く兵の四十m 内を進み、
//   近くに大きな武田の隊も無く一人で立った（act bot 3回：単騎の延べ 53〜83、四百秒過ぎの馬場・勝頼・内藤・小山田）。二秒ごとに、
//   ① 旗本（武将の組で武将のほかに立つ兵）が二人以下の武田の将（信玄を除く）は、組ごと信玄の本陣の脇へ帰す（帰る間は斬り合いに入らない）
//   ② 旗本が三〜七人の将の組へは、将の十m 後ろから後詰の足軽を十人まで足して組に入れる（本物の兵が二百三十を越える間は足さない・一つの組に四十五秒に一度）
//   窓の __k468m は前後の比べだけ（切ると前のまま）
function mkGuardTick(rt) {
  guardTick(rt, {
    off: '__k468m', key: '_mgT',
    active: (r) => r.phase === 'crash' || r.phase === 'retreat',
    skip: (u) => u.name === '武田信玄',
    home: (r, u, g) => { const sh = r.army.units.find((v) => v.alive && !v.gone && v.name === '武田信玄'); return sh && { x: sh.pos.x + (((g.id ?? 0) % 5) - 2) * 7, z: sh.pos.z - 10 }; },
    make: (r, n, at, facing, u) => enemyGroup(r, { faction: 'takeda', name: u.name + 'の後詰', anchor: at, facing, width: 4 }, dress([{ type: 'ashigaru', n }], TAKEDA)),
  });
}

const uS = (n) => ({ type: 'samurai', n }), uA = (n) => ({ type: 'ashigaru', n }), uG = (n) => ({ type: 'gun', n }), uC = (n) => ({ type: 'cavalry', n }), uB = (n) => ({ type: 'bow', n });
const aka = (list) => ({ faction: 'akazonae', flag: 'akazonae', armor: AR.akazonae, list: dress(list, AKA) });
// 鉄砲組：鉄砲だけの組は、並んで構え、号令で一斉に撃つ（units.js）
const gunLine = (name, from, n, o = {}) => ({ name, from, list: [uS(1), uG(n)], formation: 'line', seek: 70, mass: 90, kind: 'gun', ...o });
// 持ち場を支えたら次の下知へ。敵の全滅を待たず、敵の士気も一斉には落とさない。
const MK_PUSH = !/[?&]mkpush=0/.test(globalThis.location?.search || '');
const MK_1211 = !/[?&]k1211mk=0/.test(globalThis.location?.search || '');
function withstand(o) {
  // 寄せはこの戦の波の表だけで出す。共通の討ち取り数による補充を重ねると、
  // 下の時刻の上限で七分の補充終了にも届かず、予定外の新手が出続ける。
  // 共通の守備は残り三人の敵を士気十五へ落とす。武田の寄せを人数だけで崩さず、実戦の損害に任せる。
  const s = hold({ ...o, noRefill: true, realHold: true }), start = s.start, tick = s.tick;
  // 守らずに放置した時も、共通の時間切れで目標を失敗にして飛ばさない。
  // 共通の四分・七分の打ち切りも外す。守りの途中を時間だけで未達成にしない。
  s.idleAdvance = false; s.limit = Infinity; s.noHardCap = true;
  s.start = (rt, C, m, ctx) => {
    start(rt, C, m, ctx);
    C.own = mikataMark(rt); mikataShotHits(rt);
    // 守る判定と案内の到着範囲をそろえる。列の中から中心へ歩かせない。
    // 坂の別の道印にも同じ範囲を渡し、追手へ背を向ける矢印を残さない。
    for (const marker of rt.markers) if (marker.id === 'dp' || marker.id === 'retreat-way') {
      marker.guideArea = 'wait'; marker.guideRadius = C.botRadius;
    }
    if (o.cover) {
      // 本陣の旗本は先に通す。既存の退き口の守りは本人の隣で追手を受ける。
      const guard = rt.flags.shingariG;
      if (guard?.count && !guard.routed) {
        guard.anchor.x = C.at.x + 6; guard.anchor.z = C.at.z;
        guard.order = 'hold'; guard.facing = Math.PI; guard.formation = 'yari';
        // 殿は持ち場で追手と戦う。退く専用のままでは共通の敵探しが止まる。
        guard.aggro = 10; guard.retreatOnly = false;
      }
      C.coverGroups = [rt.flags.teppo, rt.flags.campA.guard, rt.flags.campA.general?.group]
        .filter((g) => g && g.count && !g.routed);
      C.coverPassedUnits = new Set();
      C.coverPassed = 0;
      C.coverSent = C.coverGroups.length > 0;
      // 支える列が着いたら先に通す。交戦から十二秒待つと、後ろの隊が坂を下りきれない。
      for (const g of C.coverGroups) retreatGroup(g);
      if (C.coverSent) rt.say('組頭', 'ここは我らが支える！　後ろの味方は今のうちに下れ！', 3);
    }
  };
  s.tick = (rt, C, m, ctx, el, dt) => {
    // 共通の「刻限後に敵の士気を落とす」処理へ入る前に下知を出す。
    const held = C.inT;
    tick(rt, C, m, ctx, Math.min(el, o.dur - 0.001), dt);
    // 討死後も戦場は動くが、倒れた位置を守備の実績や次の下知に使わない。
    if (!rt.player.u.alive) { C.inT = held; return false; }
    // 広い近似範囲にいるだけでは、持ち場を守った手柄にしない。
    const p = rt.player.u.pos;
    const inPost = Math.hypot(p.x - C.at.x, p.z - C.at.z) < (o.r || 14);
    // 11/16 iMac n-mikata（K340・bot「平手の二の列に着いても6秒なにも起きない」）：印の輪（十歩）に着いた時、
    //   敵がまだ遠ければ組頭が声をかけ、一番近い寄せ手の組をこちらへ詰めさせる（着いたら必ず何か起きる・K175）。
    if (!C.arrSaid && Math.hypot(p.x - C.at.x, p.z - C.at.z) < 10) {
      C.arrSaid = true;
      if (!rt.army.nearestEnemy(rt.player.u, 20)) {
        C.arrT = rt.t;   // 名の無い組頭の声は戦の中では出ない。右上の一行の進みを八秒「寄せ手が来る」に替える
        rt.say('組頭', o.arriveSay || '来たか！　列に入れ、武田が寄せて来るぞ！', 2.6);
        let best = null, bd = 1e9;
        for (const g of C.groups) if (!g.routed && !gone(g) && g.order !== 'attack') { const c = g.center(); const d = Math.hypot(c.x - C.at.x, c.z - C.at.z); if (d < bd) { bd = d; best = g; } }
        if (best) { best.order = 'attack'; best.seekRange = Math.max(best.seekRange || 0, 40); }
      }
    }
    // 11/16 クラウドさ（K175）：持ち場の印の十一歩内に初めて着いた時に一度だけ（声と寄せ）。着いて何も起きない間を作らない
    // 11/16 クラウドさ：持ち場の輪（r）に入った時に一度、さらに十歩内へ詰めた時に、前の声から四秒あれば二度目（輪の際で一度鳴って、後で十歩内へ入った時に何も起きない間を消す）
    if (o.onArrive) {
      const dA = Math.hypot(p.x - C.at.x, p.z - C.at.z);
      if (!C.arrived && dA < (o.r || 14)) { C.arrived = true; C.arrEl = el; o.onArrive(rt, C, 1); }
      if (C.arrived && !C.arrived2 && dA < 10) { C.arrived2 = true; if (el - C.arrEl > 4) o.onArrive(rt, C, 2); }
    }
    // 本人が不在の間に味方だけで退けた敵を、後から守った実績にしない。
    // 輪の反対側の敵も、本人から二十二歩より遠ければ接敵には数えない。
    if (inPost && !C.metEnemy) for (const g of C.groups) {
      if (g.routed) continue;
      // 倒れた兵や手当てへ離脱した兵を、今から寄せて来た敵として数えない。
      for (const u of g.units) if (u.alive && !u.fleeing && !u.gone && !u.dying && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget &&
          Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) < (o.r || 14) + 8 &&
          Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 22) { C.metEnemy = true; break; }
      if (C.metEnemy) break;
    }
    // 目標欄と同じく、遠くへ離れた寄せ手が残る間は守備時間を増やさない。
    // 持ち場に立つ間に寄せ手が全部味方に討たれた時も、守った秒に数える（act bot 一回：本人が着く前に旗本が討ち尽くし、
    //   本人の前に敵が一度も来ないまま刻限の百七十秒を待った）。持ち場を離れている間は数えない。
    let contact = inPost && (mikataHoldContact(C, rt.player.u) || C.waves.length === 0 && el >= 8 && (C.groups || []).every((g) => gone(g)));
    // 12/05 まとも（描いて遊ぶと、③の「押し返せ」で本人は持ち場の輪の少し前で寄せ手と斬り合い、輪の外なので守った秒が貯まらず、
    //   二の列の段が刻限＋九十秒＝二百二十五秒まで延びた）。持ち場から三十歩内で、寄せの組の兵と六歩内で向き合っている間も守った秒に数える（?mkpush=0 で前）
    if (!contact && !o.cover && MK_PUSH && Math.hypot(p.x - C.at.x, p.z - C.at.z) < (o.r || 14) + 16) {
      for (const g of C.groups || []) { if (g.routed) continue; for (const q of g.units) if (mikataFoeOk(q, rt.player.u.team) && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 6) { contact = true; C.metEnemy = true; break; } if (contact) break; }
    }
    C.inT = held + (contact ? dt : 0);
    const own = C.own || (C.own = { k0: C.k0 || 0, hit0: 0, act: 0 });
    if ((rt.player.u.swing || rt.player.u.atk) && Math.hypot(p.x - C.at.x, p.z - C.at.z) < (o.r || 14) + 16) own.act += dt;
    // 11/18 夜50-08（act bot：本陣の防ぎで本人が持ち場に立つのに寄せ手が遠くで味方と揉み、守りの秒が貯まらず
    //   刻限の百七十秒まで討ち取り0で待った）。持ち場で十秒、近くに敵が来なければ、一番近い寄せ手の組を本人へ詰めさせる。
    if (!inPost || contact) C.noContactT = 0;
    else if ((C.noContactT = (C.noContactT || 0) + dt) >= 10) {
      C.noContactT = 0;
      let best = null, bd = 1e9;
      for (const g of C.groups || []) if (!g.routed && !gone(g) && g.focus !== rt.player.u) {
        const c = g.center(); const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd) { bd = d; best = g; }
      }
      if (best) { best.order = 'attack'; best.focus = rt.player.u; best.seekRange = Math.max(best.seekRange || 0, 40); best.retreatOnly = false; }
    }
    if (o.cover && el >= (C.coverScanT || 0)) {
      C.coverScanT = el + 0.5;
      C.coverRemaining = 0; C.postThreats = 0;
      for (const g of C.coverGroups) for (const u of g.units) {
        // 実際に通った者だけ数える。逃げ足で下る者も含め、通過後の離脱で数を戻さない。
        if (u.alive && !u.gone && !u.dying && u.pos.z > 104) C.coverPassedUnits.add(u);
        // 深手で離脱した者や倒れた者は隊の道順で歩けない。通過した人数には足さず、待つ人数から外す。
        else if (u.alive && !u.gone && !u.dying && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget && !C.coverPassedUnits.has(u)) C.coverRemaining++;
      }
      for (const g of C.groups) if (!g.routed) for (const u of g.units)
        if (u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget &&
            Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) < (o.r || 14) + 8) C.postThreats++;
      C.coverPassed = C.coverPassedUnits.size;
      rt.flags.coverPassed = C.coverPassed;
    }
    // 待つ向きと味方の通過を示す。刻限は変えない。
    const coverHint = C.postThreats ? '北の追手へ構えよ' : C.waves.length ? '北へ構え、追手を討て' : '北へ構えよ';
    const coverState = !C.coverSent ? '下る味方はいない' : C.coverRemaining ? `味方はあと${C.coverRemaining}人`
      : C.coverPassed ? `味方${C.coverPassed}人が下った` : '下る味方はいない';
    // 操作の案内と残りの秒数は字で出さない（kaito 五の1）。場所と行いだけ。
    const returnHint = o.cover ? `坂の上へ戻れ。${coverState}` : '持ち場へ戻り、敵へ構えよ';
    // 12/11 kaito_play_1211 の19（札の入れ替わり）：持ち場の輪の縁で斬り合うと「持ち場へ戻り、敵へ構えよ」と「敵へ槍を向け、味方と列を保て」が
    //   数秒ごとに入れ替わった（描かずの bot 228〜253秒に六度）。一度入ったら輪の六歩外へ出るまで「戻れ」に替えない（札だけ・守りの数えは変えない・?k1211mk=0 で前）
    const dPost = Math.hypot(p.x - C.at.x, p.z - C.at.z);
    const inHud = MK_1211 ? (C.hudIn = inPost || !!C.hudIn && dPost < (o.r || 14) + 6) : inPost;
    rt.objProgress('main', !inHud ? returnHint : C.arrT != null && rt.t - C.arrT >= 0.6 && rt.t - C.arrT < 8.6 && !o.cover ? '寄せ手が来る。槍を構えよ' : o.cover
      ? `${coverState}。${coverHint}`
      : '敵へ槍を向け、味方と列を保て');
    // 寄せの組が尽きたら刻限を待たずに次へ（倒した瞬間に一行が替わる）。
    const cleared = C.waves.length === 0 && el >= 8 && C.groups.every((g) => gone(g));
    // 本人が守らずに刻限だけ過ぎても段を終えない。全滅による早仕舞いも達成に要る守りの時間を待つ。
    const defended = C.inT >= o.dur * 0.45;
    // 味方が一人下っただけで殿を解かない。刻限を過ぎても、生きて坂に残る味方を先に通す。
    const covered = !o.cover || C.coverRemaining === 0;
    const waitingAllies = o.cover && C.coverRemaining > 0;
    // 本人が何もしていない間は早仕舞いしない（下の刻限 cap・cap+90 は残し、その時は✕のまま進む）
    const did = C.did = mikataDid(rt, own, C.waves.length === 0 && (C.groups || []).every(gone));
    // 寄せ手が遠方に残っても、守りと味方の通過を果たした後は刻限で進める。
    // 本人が不在のまま、または下る味方を残したまま時間だけで終えない。
    // capFail：史実で必ず起きる段（平手の討死）は、本人が来なくても刻限で✕のまま物語を進める（11/11 クラウドは：act bot が囲みの外で斬り合い四百秒止まり時間切れで負けた）。
    if (o.cap && el >= o.cap && (defended || o.capFail) && covered) return true;
    // 11/14 クラウド：act bot で崖の東の道の段が 735→1080 秒終わらず刻限で失敗した（敵と触れて持ち場に居た秒だけを数え、追手が来ないと増えない）。上限＋九十秒で先へ（持ち場を守れなかった扱い）
    if (el >= (o.cap || o.dur) + 90 && covered) return true;
    // 12/05 まとも（描いて遊ぶ 393秒：寄せの組が味方に討ち尽くされ、野に敵が一人もいないまま本人が印へ歩くだけの間が刻限＋九十秒まで続いた）。
    //   波を出し終え寄せ手が尽きたら、二十秒で次へ（本人が寄せ手と一度でも向き合っていれば守った扱い・?mkpush=0 で前）
    if (MK_PUSH && !o.cover && did && cleared && el >= 20) { C.clearedEnd = true; return true; }
    //   刻限を過ぎて、残る寄せ手が持ち場の四十歩より遠くに散っている時も同じ（一人二人の離れた敵を待って野を空にしない）
    if (MK_PUSH && !o.cover && o.cap && el >= o.cap && C.waves.length === 0 &&
        !(C.groups || []).some((g) => !g.routed && g.units.some((q) => mikataFoeOk(q, rt.player.u.team) && Math.hypot(q.pos.x - C.at.x, q.pos.z - C.at.z) < 40))) { C.clearedEnd = true; return true; }
    return did && defended && covered && !waitingAllies && C.waves.length === 0 && (el >= o.dur || cleared || o.cover && C.inT >= 20 && el >= 26);
  };
  s.end = (rt, C, m) => {
    rt.unmark('dp'); rt.unzone('dp');
    const won = (C.inT >= o.dur * 0.45 || C.clearedEnd && C.metEnemy) && (!o.cover || C.coverRemaining === 0) && (!MK_OWN || !!C.did);
    if (won) { rt.objDone('dp'); if (o.reward) rt.award((t) => t.side.push(o.reward), o.reward); }
    else { rt.objFail('dp'); if (o.lost) rt.say(o.lost[0], o.lost[1], 3); }
    if (o.onEnd) o.onEnd(rt, m, won);
  };
  return s;
}
// 家康の本陣（HONJIN）へ寄せて構えさせる。城へ退き始めた隊は呼び戻さない。
function honjinGroup(g, dx = 0, dz = 0) {
  if (!g || !g.count || g.routed || g._mkEscort) return;
  // 道の下知（path）では総大将の組が歩き出さない事がある（11/10 流しで確かめた）。持ち場を本陣へ移し、そこへ歩かせる。
  g.path = null; g.order = 'hold'; g.retreatOnly = false; g.facing = Math.PI;
  g.anchor.x = HONJIN.x + dx; g.anchor.z = HONJIN.z + dz;
  for (const u of g.units) if (u.alive) { u._crouch = false; u._seat = null; u.moveTo = null; }
}
// 生き残った後方の隊を坂の手前へ。下り始めた隊は呼び戻さない。
function slopeGroup(g) {
  if (!g || !g.count || g.routed) return;
  const c = g.center();
  if (c.z >= SOUTH_SLOPE.z || g.order === 'path' && g.path?.[g.path.length - 1]?.[1] > SOUTH_SLOPE.z) return;
  g.path = [[SOUTH_SLOPE.x, SOUTH_SLOPE.z]]; g.pathIdx = 0;
  g.anchor.x = c.x; g.anchor.z = c.z;
  g.retreatOnly = true; g.order = 'path'; g.speed = 3;
  g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; };
}
// 退く段では、待ち伏せを追わせず、残った敵も時間だけで敗走させない。
function withdraw(o) {
  const s = move(o), start = s.start, tick = s.tick;
  // 到着していない主人公を、放置や刻限だけで到着・失敗にしない。
  s.idleAdvance = false; s.limit = Infinity; s.noHardCap = true;
  s.start = (rt, C, m, ctx) => {
    start(rt, C, m, ctx);
    if (o.onStart) o.onStart(rt);
    if (!o.keepFriends) for (const g of ctx.friends(rt)) {
      g.path = [[g.anchor.x, g.anchor.z]]; g.pathIdx = 0;
      const c = g.center(); g.anchor.x = c.x; g.anchor.z = c.z;
      g.retreatOnly = true; g.order = 'path'; g.speed = 3;
      g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI; };
    }
    // 鉄砲組も先に坂の上まで移す。殿の列が着いたら、ここから坂を下る。
    slopeGroup(rt.flags.teppo);
  };
  s.tick = (rt, C, m, ctx, el, dt) => {
    const done = tick(rt, C, m, ctx, el, dt);
    C.goal = C.at;
    // 到着は move の距離判定だけで決める。遠くで斬り合っている間は坂への下知を保つ。
    if (C.arr && !C.arrOrderShown) {
      C.arrOrderShown = true;
      renewOrders(rt);
      rt.obj('main', o.arrived || '坂に着いた。追手へ構えよ', 'main', true);
      if (!o.arrived) rt.say('組頭', '坂に着いた！　北の追手へ構え、味方を先に通せ！', 3);
    }
    const distance = Math.ceil(Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z));
    rt.objProgress('main', C.arr ? (o.arrived ? '' : '北の追手へ構え、味方を先に通せ')
      : `${o.obj || '南の坂'} ${distance}m`);
    // 坂では次の段で味方を守る。ここで待ち伏せを二十五秒受け続けない。
    return done || C.arr;
  };
  s.end = (rt, C) => {
    rt.unmark('dp'); rt.unzone('dp');
    if (C.arr) rt.objDone('dp'); else rt.objFail('dp');
  };
  return s;
}
// 共通の段が作る細かな札を主の札へ移す。表示する任務は一つにする。
// 刻限で進めてよい段だけ五秒の猶予を付ける。持ち場と味方の通過を待つ段は除く。
function capHolds(steps) {
  for (const st of steps) if (st.kind === 'hold' && st.max && !st.capped) {
    // 守りを果たすまで待つ段は、刻限の包みで勝手に終えない。
    if (st.idleAdvance === false || st.limit === Infinity) continue;
    const tk = st.tick, cap = st.max + 5;
    st.capped = true;
    st.tick = (rt, C, m, ctx, el, dt) => tk(rt, C, m, ctx, el, dt) || el > cap;
  }
}
function missionSteps(steps, orders) {
  return steps.map((s, i) => {
    const start = s.start;
    s.start = (rt, C, m, ctx) => {
      renewOrders(rt);
      start(rt, C, m, ctx);
      const task = rt.orderObjectives?.get('dp') || rt.objectives.find((q) => q.id === 'dp');
      const text = orders[i] || task?.text;
      if (text) {
        rt.obj('main', text, 'main', true);
        rt.objProgress('main', '');
      }
      rt.objRemove('dp');
    };
    return s;
  });
}
function mkCtx(rt) {
  const F = rt.flags;
  return { faction: 'takeda', flag: 'takeda', armor: AR.takeda, dmg: 1, calmRest: false, fixedSpawn: true, backing: false, scale: 1, mass: 260, look: (l) => depthLook(rt, l, TAKEDA),
    friends: () => [F.hirate, F.saku, F.toku].filter((g) => g && g.count && !g.routed),
    // 11/6 c0814（critic60・九2）：持ち場で槍を構えて待つのは務め。放置と見て味方の手を攻め出させると、徳川の手が五十歩前へ追い出て
    //   寄せ手をそこで受け止め、本人の持ち場へ敵が一人も来なかった（遊んで 60〜100 秒、最寄りの敵が四十 m）。守る段の持ち場の内は放置にしない。
    idleWait: (rt2, C) => C?.s?.kind === 'hold' && !!C.at && Math.hypot(rt2.player.u.pos.x - C.at.x, rt2.player.u.pos.z - C.at.z) < (C.s.r || 15) + 4 };
}
// A 先手の後：魚鱗の寄せ → 赤備えの気配
function mkA() {
  const at = { x: 260 / 16, z: LINE_Z };
  return [
    rest({ dur: 6, heal: 0, say: [['組頭', (rt) => gone(rt.flags.w1) ? '先手は退いた。息を整え、槍の隙間を詰めよ！' : '後詰が来る。味方の槍の隙間を詰めよ！']] }),
    // 持ち場を離れても後詰の寄せは進む。本人の守りの達成とは別に上限を置く。
    withstand({ at, dur: 96, cap: 140, r: 15, title: '武田の後詰', sub: '先手を支えても、次の備えが来る', label: '平手の陣', obj: '平手の槍列を守れ',
      say: [['組頭', '踏みとどまれ！　ここを破らせれば徳川殿の脇が空くぞ！']],
      waves: [
        // 大軍対大軍（kaito 10/31）：小山田の先手を中に、馬場（左）・山県（右）の手を両翼に並べ、一つの塊で同時に寄せる。
        // 鉄砲衆は塊のすぐ後ろ、勝頼の二の手は後詰めとして続けて押す。兵の数は同じ。
        { t: 0, foes: () => [
          { name: '小山田信茂の先手', from: { x: 20, z: LINE_Z - 32 }, list: [uS(3), uA(14)], formation: 'yari', mass: 400, noRout: 0 },
          { name: '馬場信春の手', from: { x: -4, z: LINE_Z - 30 }, off: { x: -8, z: 0 }, list: [uS(2), uA(11)], formation: 'yari', mass: 280 },
          { name: '山県昌景の手', from: { x: 44, z: LINE_Z - 28 }, off: { x: 8, z: 4 }, list: [uS(2), uA(10), uB(3)], formation: 'yari', mass: 260 }] },
        { t: 6, say: ['組頭', '鉄砲じゃ！　横へ避け、槍列を崩すな！'], foes: () => [gunLine('武田の鉄砲衆', { x: 22, z: LINE_Z - 46 }, 8)] },
        { t: 30, say: ['組頭', '勝頼の旗も寄せてきたぞ！　槍の列を崩すな！'], foes: () => [{ name: '武田勝頼の二の手', from: { x: 8, z: LINE_Z - 58 }, list: [uS(2), uA(11)], formation: 'yari', mass: 320 }] },
        // 11/7：魚鱗の二陣の中（内藤）も続けて押す。寄せは段を追って厚くなる（甲陽軍鑑の「魚鱗の厚み」）。
        { t: 56, say: ['物見', '内藤昌秀の旗だ！　新手が続くぞ！'], foes: () => [{ name: '内藤昌秀の手', from: { x: -2, z: LINE_Z - 56 }, list: [uS(2), uA(12)], formation: 'yari', mass: 340 }] },
      ],
      reward: '平手の陣で武田の寄せを支えた', lost: ['組頭', '押し込まれた……！　立て直せ！'] }),
  ];
}
// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（10/31 bushou_1_16）。敵の大将は討たれない（名簿で討死の人だけ討たれる）。
// 遊び手のそばの手へ足すと bot が負ける（10/31 の流しで二回とも）。家康の手と退き口の守りにだけ、四人まで。
// 榊原康政は鶴翼の先鋒の備（TOKUGAWA_JIN）に立つので、ここで二人目を足さない。
mikatagahara.bushou = ['大久保忠世', '鳥居元忠'].map((name) => ({ name, g: /徳川家康|徳川の手|退き口/, loose: false, horse: true }));   // K338：馬上（K293）
// 紙（battle_events_1101）の武田方：高坂昌信も頭上の名で武田の備に（ag_bushou_armor_v2 の残り。具足は kacchu_required.js）
// 三陣の自身の備だけに置く。大きい先手の隊へ割り当てると、開戦直後に目の前へ出てしまう。
mikatagahara.famous.push({ name: '高坂昌信', team: 1, g: /高坂昌信の備/, shared: true, loose: false, invuln: true, horse: true, line: '高坂昌信なり。台地の上から押し下れ！' });
// 段の表（stages.js）も右上の七つと同じ字・同じ順に（進みは missionOf）
STAGES.mikatagahara = mikatagahara.missions.map((t, k) => (k ? [t, (rt) => (rt.def.missionOf?.(rt) ?? 0) >= k] : [t]));
export { mikatagahara };

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more3.js
import { odaMore2 } from './oda_more3.js';
import { drainSteps } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { allyGroupK, enemyGroupK } from './bhelp.js';
import { campK } from './b_mid.js';
import { enemyJinK } from './enemy_jin.js';
import { castleBoardFenceK } from './props.js';
import { gotenK } from './castle_parts.js';
odaMore2(mikatagahara, 'mikatagahara');
