import { F84DOM } from './f84_leak.js';
import { monoHeading } from './k1212_mono.js';   // 12/12 物差し 問い1：任務を3〜6つにまとめる（?k1212mono=0 で前）
import { litWood } from './lit_wood.js';
import { honnoIdleLife } from './honno_idle.js';
import { askThen } from './b_opening.js';
import { fireGlow } from './fire_glow.js';
import { CollisionGrid } from './collision_grid.js';
// ======================================================================
// 織田家編　本能寺の変（天正十年六月二日）
// 明け方、明智光秀の一万余りの兵が京の本能寺を囲んだ。信長はわずかな供と戦い、奥に火をかけて自害した。
// 妙覚寺にいた嫡男・信忠は二条御所に移って戦い、ここでも自害した。
// 足軽（近習寄り）の流れ（kaito 10/2「寺の中で信長と一緒に戦いたい」）：本能寺の御殿に詰める者として、甲冑を着ない小袖の信長のそばで、
// 表門→本堂→御殿の奥へ退きながら戦い、退路を開いて信長を奥へ移す。最後は史実どおり本能寺は落ち、信長の命で裏門から出て二条御所へ
// 境内の形は honno_tera.js（docs/honnoji-1582-spec.md）。この戦だけ馬には乗れない（def.noHorse）
// 信長で遊ぶ時も、寺内で戦い奥へ退いて史実の終局を迎える。
// 向き：京の町の碁盤の目。南西（-x, +z）に本能寺、北東（+x, -z）に二条御所
// ======================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { P, MK } from './units_model.js';
import { umatsunagi, nobori as noboriAt, noboriClothLite, hut, kabukimon, tobira, tsuiji, kagaribi, castleMat, solidSeg, tateNarabi, makeKitBatch, finalizeKitBatch, makeSimpleBatch, finalizeSimpleBatch } from './props.js';
import { buildRoom, tomyo } from './interior_parts.js';
import { K0102HK, tsunagiTick, tsunagiOff } from './k0102_tsunagi.js';
import { Garan } from './temple1571.js';
import { allyCover } from './ally_cover.js';
import { coverGuide } from './cover_guide.js';
import { retreatThroughGap, retreatRunFromBlade } from './bot_retreat.js';
import { buildTera, buildTeraSteps, teraTick, breakNear, hallAt, TERA, inTera, GATES, CLIMB, PT, teraMoatDepth } from './honno_tera.js';
import { flagTexture } from './textures.js';
import { RANKS } from './state.js';
import { S as SETTINGS } from './settings.js';
import { isTouch } from './touch.js';
import { MEM_BUDGET, realCapOf } from './device_tier.js';   // 11/22 K564 本能寺の持ち主：記憶4GB 以下の携帯は本物の兵を記憶の予算（205・3GB は180）に収める
import { fujinRealN } from './fujin_layout.js';
import { sfx } from './audio.js';
import { makeWeapon, poseArms, buildHorse, horseStyleFor } from './units.js';
import { FL, addDeck, groundAt } from './floors.js';
import { battleEvent, EVENT_FIRE_START, EVENT_RETREAT } from './battle_events.js';
import { sightScreenUnit, cameraWallBlocked } from './battle_sight.js';
import { missionTarget as honMissionTarget } from './mission_pin_target.js';
import { goalTarget as honGoalTarget } from './goals5.js';

import { enemyGroup, allyGroup, nm, centerOf, unitPos, wallLine } from './bhelp.js';
import { sideGuard } from './guard_refill.js';
import { wallShooters } from './wall_volley.js';   // P7（K427）塀の上の明智の鉄砲衆
import { applyLook, DAWN, dress, gone } from './b_inabayama.js';

import { camp } from './b_mid.js';
import { wrap as k15Shizuka } from './honnoji/shizuka.js';   // 15分の構成：静かな本能寺
import { wrap as k15Zenya, eveResume } from './honnoji/zenya.js';   // 章0 前夜の茶会（docs/specs/honnoji_eve_req_1118.md）
import { wrap as k15Shuen } from './honnoji/shuen.js';   // 織田編の終わり（暗転・本能寺の変）
import { wrap as k15Omote } from './honnoji/omote.js';   // 表庭の踏み止まり
import { tick as hnItsuwa } from './honnoji/itsuwa.js';   // 12/10 クラウドか：本の逸話 弥助（表庭に居合わせた時だけ・?hnitsu=0 で前）
import { wrap as k15Kairo } from './honnoji/kairo.js';   // 火の回る回廊
import { wrap as k15En } from './honnoji/en.js';   // 本堂の縁（kaito 11/10 寺の中の応戦）
import { wrap as k15Saigo } from './honnoji/saigo.js';   // 信長の最後の防衛
import { wrap as k15Uradori } from './honnoji/uradori.js';   // 裏通りを落ちる
import { HONNOJI_DEPTH } from './honnoji/fujin.js';   // 布陣図どおりの明智の厚み（docs/fujin/honnoji.md）
import { k15WrapBot, k15Rout } from './oda15_kit.js';
import { isEn, addEn } from './i18n.js';
import { shooterNear, shootersNear } from './k745_shooter.js';
// K516 英語版：英語の時だけ本能寺の字の表を読む（日本語の時は読まない）
if (isEn()) import('./i18n_honnoji.js').then((m) => addEn(m.default)).catch(() => {});

// 回転後の八隅で地面を測り、薄い瓦も長い梁も一隅を土へ接する高さに置く。
// 燃え落ちる時に一度だけ使い、形と材質は使い回す。
function groundTempleRubble(W, pose) {
  pose.position.y = 0;
  pose.updateMatrix();
  const e = pose.matrix.elements;
  let y = -Infinity;
  for (let ix = -1; ix <= 1; ix += 2) for (let iy = -1; iy <= 1; iy += 2) for (let iz = -1; iz <= 1; iz += 2) {
    const x = e[12] + (e[0] * ix + e[4] * iy + e[8] * iz) * .5;
    const z = e[14] + (e[2] * ix + e[6] * iy + e[10] * iz) * .5;
    const dy = (e[1] * ix + e[5] * iy + e[9] * iz) * .5;
    y = Math.max(y, W.heightAt(x, z) - dy);
  }
  pose.position.y = y;
  pose.updateMatrix();
}

// 箕作と同じ箱の当たりで、束ねた面の測り直しを待たず壁・柱・戸の手前へ寄せる。
const K1212CB = !(typeof location !== 'undefined' && /[?&]k1212cb=0(&|$)/.test(location.search));
function protectTempleCamera(rt, T) {
  const W = rt.world, previous = W.cameraBlockFraction;
  const ray = new THREE.Ray(), end = new THREE.Vector3(), contact = new THREE.Vector3();
  const cameraBox = new THREE.Box3();
  const inverse = new THREE.Matrix4(), panelBox = new THREE.Box3(
    new THREE.Vector3(-.45, -.9, -.04), new THREE.Vector3(.45, .9, .04));
  W.cameraBlockFraction = function (from, to) {
    let nearest = previous?.call(this, from, to) ?? null;
    const length = end.copy(to).sub(from).length();
    if (length < .0001) return nearest;
    ray.set(from, end.multiplyScalar(1 / length));
    for (const hall of T.halls) {
      if (hall.rec.state === 2 || Math.max(from.x, to.x) < hall.x0 - 2 ||
          Math.min(from.x, to.x) > hall.x1 + 2 || Math.max(from.z, to.z) < hall.z0 - 2 ||
          Math.min(from.z, to.z) > hall.z1 + 2) continue;
      // 12/12 クラウド本能寺の持ち主（重さ・捨て物）：箱ごとに写して広げ intersectBox を呼び、200秒で 74MB の捨て物（割り当ての標本）。
      //   線の囲み（両端の最小〜最大）と三十五センチ広げた箱が重ならない箱は、線のどこも箱に入らない（当たりは1を越えるか無し）ので数だけで先に外す（答えは同じ）。?k1212cb=0 で前
      const lx0 = Math.min(from.x, to.x), lx1 = Math.max(from.x, to.x), ly0 = Math.min(from.y, to.y), ly1 = Math.max(from.y, to.y), lz0 = Math.min(from.z, to.z), lz1 = Math.max(from.z, to.z);
      for (const box of hall.cameraBoxes) {
        if (K1212CB && (lx1 < box.min.x - .35 || lx0 > box.max.x + .35 || ly1 < box.min.y - .35 || ly0 > box.max.y + .35 || lz1 < box.min.z - .35 || lz0 > box.max.z + .35)) continue;
        // 視線の中心だけでなく視点の幅も空け、近い柱が画面の端を大きく塞がないようにする。
        cameraBox.copy(box).expandByScalar(.35);
        const hit = cameraBox.containsPoint(from) ? 0 : ray.intersectBox(cameraBox, contact) ? from.distanceTo(contact) / length : null;
        if (hit !== null && hit <= 1 && (nearest === null || hit < nearest)) nearest = hit;
      }
    }
    // 戸の行列は開閉時に更新済み。破れた戸は止めず、開いた戸は引き先で止める。
    for (const panel of T.panels) {
      if (!panel.alive || !panel.cam || Math.hypot(panel.faceX - from.x, panel.faceZ - from.z) > length + 2) continue;
      panel.cam.getMatrixAt(panel.i, inverse); inverse.invert();
      // 襖にも柱と同じ視点の幅を空ける。実寸の違う戸でも世界の三十五センチを保ち、
      // 面の直前まで寄せた視点の端が紙や框へ埋まらないようにする。
      const e = inverse.elements;
      const px = .35 * Math.hypot(e[0], e[4], e[8]);
      const py = .35 * Math.hypot(e[1], e[5], e[9]);
      const pz = .35 * Math.hypot(e[2], e[6], e[10]);
      panelBox.min.set(-.45 - px, -.9 - py, -.04 - pz);
      panelBox.max.set(.45 + px, .9 + py, .04 + pz);
      ray.origin.copy(from).applyMatrix4(inverse);
      end.copy(to).applyMatrix4(inverse).sub(ray.origin);
      const localLength = end.length();
      if (localLength < .0001) continue;
      ray.direction.copy(end).multiplyScalar(1 / localLength);
      const hit = panelBox.containsPoint(ray.origin) ? 0
        : ray.intersectBox(panelBox, contact) ? ray.origin.distanceTo(contact) / localLength : null;
      if (hit !== null && hit <= 1 && (nearest === null || hit < nearest)) nearest = hit;
    }
    return nearest;
  };
}

// 足軽大将候補より上（信長で遊ぶ時は除く）：任務の文を「一手を預かる」者の役目に
const HI = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;

// 本能寺の位置：今の寺町御池でなく、1582年は油小路蛸薬師の一帯（今の元本能寺町）。HIST_B（推定復元）
// 建物の細かな位置は推定。両方の遊び方で honno_tera.js の寺を使う。
const HONNO = { x: (TERA.x0 + TERA.x1) / 2, z: (TERA.z0 + TERA.z1) / 2, h: 60 }; // 寺域の大きさと各棟の位置は推定。実測値ではない。
// 地面の区分は建物の外形に合わせる。地面の絵と頂点色で同じ境界を使う。
const COURT_BUILDINGS = [
  [-63, -47, 40, 52], [-73, -49, 80.2, 95], [-42, -33, 66, 74],
  [-46.3, -43.7, 52.5, 77], [-58, -45, 75.7, 78.3], [-69.2, -66.8, 52.5, 80.5],
  [-42, -34, 33, 39], [-41.5, -33.5, 81, 87], [-42, -34, 91, 97],
];
const COURT_GARDEN = { x: HONNO.x - 6, z: HONNO.z + 8, r: 6 };
function courtBuildingDistance(x, z) {
  let d = Infinity;
  for (const b of COURT_BUILDINGS) d = Math.min(d, Math.max(b[0] - x, x - b[1], b[2] - z, z - b[3]));
  return d;
}
function courtPaving(x, z) {
  return (x > -64 && Math.abs(z - 50) < 0.95) || (z > 38 && z < 80 && Math.abs(x + 64) < 0.95);
}
let courtShrubGeo, courtShrubMat;
function courtGarden(rt) {
  courtShrubGeo ||= new THREE.IcosahedronGeometry(1, 0);
  courtShrubMat ||= new THREE.MeshLambertMaterial({ color: 0x475535 });
  const shrubs = new THREE.InstancedMesh(courtShrubGeo, courtShrubMat, 18);
  const m = new THREE.Object3D();
  for (let i = 0; i < 18; i++) {
    const a = Math.floor(i / 3) * Math.PI / 3, r = 3.5 + (i % 3) * 0.65;
    const x = COURT_GARDEN.x + Math.cos(a) * r, z = COURT_GARDEN.z + Math.sin(a) * r;
    m.position.set(x, rt.world.heightAt(x, z) + 0.25, z);
    m.rotation.set(0, i * 1.7, 0); m.scale.set(0.8, 0.45 + (i % 3) * 0.08, 0.7);
    m.updateMatrix(); shrubs.setMatrixAt(i, m.matrix);
  }
  shrubs.receiveShadow = true;
  rt.scene.add(shrubs); rt.world.viewCull([shrubs], 0, 40);
}
function courtClashGround(rt) {
  if (rt.flags.courtClashGround) return;
  rt.flags.courtClashGround = true;
  // 門内の斬り合いと門外の人垣。それぞれ一度だけ、既存の上限内へ残す。
  rt.army.seedClashGround(-37, 50);
  rt.army.seedClashGround(-14, 50, true);
}

// 清洲の写真の粗い木組み・板囲いを、京の寺の軒仕事へ置き換える。
// 配置は推定。長期の攻城用の井楼・移動盾や田畑は洛中の急襲へ持ち込まない。
// 門の六歩の口、庭、回廊、避難路は空け、軒と築地の際だけに生活の道具を置く。
function honnoLife(...a) { return drainSteps(honnoLifeK(...a)); }
function* honnoLifeK(rt) {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const pole = new THREE.CylinderGeometry(1, 1, 1, 5);
  const hoop = new THREE.TorusGeometry(1, 0.035, 3, 12);
  const water = new THREE.CylinderGeometry(1, 1, 0.02, 12);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const pose = new THREE.Object3D(), color = new THREE.Color();
  // 全部で四つの描画。形と色は準備時に焼き込み、灯・影・毎コマの更新を増やさない。
  for (const [x, z, yaw, kind] of [
    [-32.6, 59, 0, 'gate'], [-32.6, 96, 0, 'kitchen'],
    [-77, 44, Math.PI / 2, 'store'], [69, -63, 0, 'gate'],
  ]) {
    yield 1; const parts = [];
    const part = (base, px, py, pz, sx, sy, sz, tint, rx = 0, ry = 0, rz = 0) => {
      const g = base.clone();
      pose.position.set(px, py, pz); pose.rotation.set(rx, ry, rz); pose.scale.set(sx, sy, sz); pose.updateMatrix();
      g.applyMatrix4(pose.matrix);
      const colors = new Float32Array(g.attributes.position.count * 3);
      color.setHex(tint);
      for (let i = 0; i < colors.length; i += 3) { colors[i] = color.r; colors[i + 1] = color.g; colors[i + 2] = color.b; }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); parts.push(g);
    };
    const bucket = (bx, bz, wet) => {
      // 桶は空洞。側板の隙間と二本の箍を近くで見せ、水面は低く沈める。
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        part(box, bx + Math.sin(a) * .24, .28, bz + Math.cos(a) * .24,
          .12, .5, .035, i % 3 ? 0x88704b : 0x9b825b, 0, a);
      }
      for (const h of [.12, .43]) part(hoop, bx, h, bz, .263, .263, .263, 0x4e4930, Math.PI / 2);
      part(water, bx, wet ? .32 : .055, bz, .218, 1, .218, wet ? 0x475c60 : 0x665237);
      part(box, bx, .65, bz, .58, .045, .06, 0x80643f);
      for (const side of [-1, 1]) part(box, bx + side * .25, .49, bz, .045, .34, .05, 0x80643f);
    };
    bucket(-.18, -.85, true); bucket(-.3, .08, kind !== 'store');
    // 無地の板柄杓。火事の前から使っていた道具で、戦闘用の遮蔽物にはしない。
    part(pole, -.18, .62, -.85, .028, 1.12, .028, 0xa08b61, 0, 0, -.36);
    part(water, .04, 1.13, -.85, .09, 5, .09, 0x8c754e);
    if (kind === 'gate') {
      // 塀際の控えの草履。庭の中央に散らして足元を埋めない。
      yield 1; for (let i = 0; i < 4; i++) {
        const bz = .85 + Math.floor(i / 2) * .4, bx = -.2 - (i % 2) * .23;
        part(box, bx, .04, bz, .16, .055, .3, 0x9e8b5d, 0, .18);
        part(pole, bx, .085, bz, .014, .17, .014, 0x645136, Math.PI / 2, 0, .45);
      }
    } else {
      // 薪は木口と樹皮を描き分け、横積みの竹は節と縄を付ける。
      yield 1; for (let i = 0; i < 9; i++) {
        const px = -.18 - (i % 3) * .16, py = .13 + Math.floor(i / 3) * .15;
        part(pole, px, py, 1.05, .08, 1.3, .08, i % 2 ? 0x66503a : 0x4d3e2c, Math.PI / 2);
        part(water, px, py, .39, .066, 1, .066, 0xad9265, Math.PI / 2);
      }
      for (let i = 0; i < 5; i++) {
        const px = -.15 - (i % 3) * .12, py = .13 + Math.floor(i / 3) * .12;
        part(pole, px, py, 2.6, .048, 1.5, .048, i % 2 ? 0x7c7949 : 0x9a9160, Math.PI / 2);
        for (let j = 0; j < 4; j++) part(pole, px, py, 2 + j * .36, .057, .035, .057, 0xb0a573, Math.PI / 2);
      }
      for (const bz of [2.12, 3.05]) part(hoop, -.26, .18, bz, .23, .18, .23, 0x69563b);
      // 一間だけの低い透かし垣。丸太の横桟と縄掛けを写真の木組みに寄せる。
      for (const bz of [.5, 3.5]) {
        part(pole, .03, .65, bz, .065, 1.3, .065, 0x57452f);
        for (const h of [.38, .95]) part(hoop, .03, h, bz, .085, .085, .085, 0x9a845c, 0, Math.PI / 2);
      }
      for (const h of [.38, .95]) part(pole, .03, h, 2, .045, 3.25, .045, 0x776344, Math.PI / 2);
      for (let i = 0; i < 13; i++) part(pole, .06, .6, .55 + i * .24, .018, 1.04, .018, i % 2 ? 0x8b8155 : 0x726c45);
    }
    const geometry = mergeGeometries(parts, false);
    for (const g of parts) g.dispose();
    // 一地点一個のまとまりを距離で落とす。遠くの小道具の描画は送らない。
    const mesh = new THREE.InstancedMesh(geometry, mat, 1);
    pose.position.set(x, rt.world.heightAt(x, z), z); pose.rotation.set(0, yaw, 0); pose.scale.setScalar(1); pose.updateMatrix();
    mesh.setMatrixAt(0, pose.matrix); mesh.receiveShadow = true;
    mesh.computeBoundingSphere(); rt.scene.add(mesh); rt.world.viewCull([mesh], 0, 36, false);
  }
  yield 1; box.dispose(); pole.dispose(); hoop.dispose(); water.dispose();
  // 11/18 クラウドし（K338②・本から取る物）：『戦国一統』4巻 VOL.28「門の外では笠の兵が板の置き盾を塀に並べて立てる」。
  //   表門の外、外堀の向こうの通りの際に、明智の置盾を門の口の左右へ二列ずつ並べる（表は寺へ向ける）。門の口と土橋の十歩は空ける
  for (const [z1, z0] of [[45.5, 37], [63, 54.5]]) {
    yield 1; const m = tateNarabi(rt.world, -24.6, z1, -24.6, z0, { sama: true });
    m.castShadow = false; m.receiveShadow = true; rt.scene.add(m);
  }
  honnoMorning(rt);
}
// 11/19 クラウドし（K380 段1〜3 の残り・要件書3「早朝の本能寺。平和。周辺に小姓・女房衆・馬・武具・信長・近習」）：
//   寺の内の表庭には馬も武具も無く、始めの見回りで「上様の宿所の朝」に見えなかった。表門の内の築地の際に、
//   ①北へ馬つなぎと上様の供の馬三頭（首を塀へ・当たりは塀際の細い一筋だけ）②南へ槍立て（槍十本）と具足櫃二つを置く。
//   門の六歩の口・門から本堂への道（z 47〜53）・宿坊の前は空ける。描画は馬三頭と槍立て一つ（材質は使い回し・一つにまとめる）。
//   門が破れて本人が表庭を離れたら（二十五歩より遠く）馬は見せない（厩の者が引いて落とした体・目の前では消さない）。置き場は推定
let morningRackGeo = null, morningRackMat = null;
function honnoMorning(rt) {
  const W = rt.world, F = rt.flags;
  const post = umatsunagi(W, -32.9, 62.9, Math.PI / 2, 6);
  rt.scene.add(post);
  F.morningHorses = [post];
  for (let i = 0; i < 3; i++) {
    const z = 60.9 + i * 2, x = -34.4 - (i % 2) * 0.25;
    const h = buildHorse(horseStyleFor(7 + i * 13, 1, 'oda'));
    h.position.set(x, W.heightAt(x, z), z); h.rotation.set(0, Math.PI / 2 + (i - 1) * 0.08, 0);   // 首を東の縄へ
    rt.scene.add(h); F.morningHorses.push(h);
  }
  if (K0102HK) F.morningTie = { hs: F.morningHorses.slice(1), one: null, next: 0 };
  solidSeg(-34.4, 60.2, -34.4, 65.6, 0.7);
  if (!morningRackGeo) {
    const parts = [], col = new THREE.Color();
    const add = (g, x, y, z, hex) => {
      g.translate(x, y, z);
      const c = new Float32Array(g.attributes.position.count * 3); col.setHex(hex);
      for (let i = 0; i < c.length; i += 3) { c[i] = col.r; c[i + 1] = col.g; c[i + 2] = col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(g.index ? g.toNonIndexed() : g);
    };
    // 槍立て：二本の柱に上下の横木、槍は穂を上に十本（局所の z に沿って並ぶ）
    for (const s of [-1.6, 1.6]) add(new THREE.BoxGeometry(0.12, 1.5, 0.12), 0, 0.75, s, 0x3a2c20);
    for (const y of [0.35, 1.25]) add(new THREE.BoxGeometry(0.1, 0.09, 3.4), 0, y, 0, 0x4a3828);
    for (let q = 0; q < 10; q++) {
      const z = -1.35 + q * 0.3, lean = q % 2 ? 0.05 : 0;
      add(new THREE.CylinderGeometry(0.022, 0.026, 3.6, 5), lean, 1.8, z, q % 3 ? 0x5a4630 : 0x2c2218);
      add(new THREE.ConeGeometry(0.035, 0.32, 4), lean, 3.76, z, 0x9a9a98);
    }
    // 具足櫃（黒漆の箱）二つ。槍立ての西に並べる
    for (const z of [-0.8, 0.4]) { add(new THREE.BoxGeometry(0.62, 0.55, 0.85), -0.9, 0.28, z, 0x161412); add(new THREE.BoxGeometry(0.66, 0.06, 0.9), -0.9, 0.58, z, 0x2a2420); }
    morningRackGeo = mergeGeometries(parts, false);
    for (const g of parts) g.dispose();
    morningRackMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  }
  const rack = new THREE.Mesh(morningRackGeo, morningRackMat);
  rack.position.set(-32.5, W.heightAt(-32.5, 42.6), 42.6);
  rack.castShadow = true; rack.receiveShadow = true;
  rt.scene.add(rack); W.viewCull?.([rack], 0, 40);
  solidSeg(-32.5, 41, -32.5, 44.2, 0.25);
}
// 11/19 持ち主 クラウド（act bot 0114 306秒 kyoto・夜50-10 592秒 end1：寺の東の外 (23,49) の『遠くの備』5人が hold・行き先無しで一点に重なる・散らしの9秒後もまた）：
//   築地の外の通りの奥の大軍（outerHost x:14）から本物にした備（depth_real の _fjN）の持ち場が、東の町家の区画（通り x=-22 と x=27 の間）の家の中に当たり、
//   兵が家の壁に押されて同じ一点へ寄った。持ち場を一番近い南北の通りへ移し（四十歩内・寺の内でない所）、本人から四十m より遠い兵は通りの上へ並べ直す（兵の数は変えない）
// 11/19 クラウドさ（kaito_now 2「寺の四方の通りを明智の本物の兵で埋め、地図の13,000人と画面を合わせる」）：
//   描かずの数え（寺の外の明智の本物）＝始め 北36・南36・東37・西62 → 160秒 北11・南7、260秒 北8・南5。
//   減った訳は上限の枠空け（depth_reserve.js pruneFar・本人から遠い名無しを外す）で、六十〜百三十秒に通りの備が三十六→五人に削られていた。
//   ①通りの備は一つに二十人（keepReal）を外さずに残す（寺の中の寄せ手の枠は残りで空ける）
//   ②本人が寺の内に居る間、半分より減った備は、本人から四十五m より遠く・兵の上限に六十の空きがあれば同じ持ち場へ立て直す（一つの備は四十秒に一度まで）
const STREET_KEEP = 20;
function honnoStreetRefill(rt) {
  const F = rt.flags, S = F._dReal, p = rt.player?.u?.pos;
  if (!S || !p || rt.G?.lord || rt.t < (F.stRefAt || 0)) return;
  F.stRefAt = rt.t + 1;
  for (const g of S.m.values()) {
    if (!g || g.team !== 1 || g.routed) continue;
    // ③通りの備は塀の内の織田の者に十八歩で寄せない（共通の engageNear が遠くの備の印 _far を見て待ちを解き、南の備が塀へ打ち掛かって百二十秒で三人に減っていた）。
    //   待ち（stay）は残す（全力の下知 all_out も動かさない）。寄せ手は台本の波が出す
    if (g._far && g.order === 'hold') g._far = false;
    let k = 0; for (const u of g.units || []) if (u.alive && !u.gone && u.keepReal) k++;
    for (const u of g.units || []) { if (k >= STREET_KEEP) break; if (u.alive && !u.gone && !u.keepReal && !u.name) { u.keepReal = true; k++; } }
  }
  if (!inTera(p.x, p.z) || rt.t < (F.stRef5 || 0)) return;
  F.stRef5 = rt.t + 5;
  let live = 0; for (const u of rt.army.units) if (u.alive && !u.gone) live++;
  if (live > (realCapOf(rt.def)) - 60) return;
  const R = F.stRefT || (F.stRefT = new Map());
  for (const [s, g] of S.m) {
    if (!g || g.team !== 1 || !s?.id || s.x == null || rt.t < (R.get(s) || 0)) continue;
    const n = (g.units || []).filter((u) => u.alive && !u.gone).length;
    if (n >= Math.max(6, (g.initial || g.count || 0) * 0.5)) continue;
    if (inTera(s.x, s.z, 3) || Math.hypot(s.x - p.x, s.z - p.z) < 45) continue;
    R.set(s, rt.t + 40); S.m.delete(s); rt._farNames?.delete(g._fjN);   // 残りの兵は今の持ち場のまま（同じ名の備を立て直せるよう名の覚えを外す）
    return;   // 一度に一つ
  }
}
// 12/19 13:30 UTC クラウド本能寺の持ち主（act bot --mobile 1318 506秒 kyoto ★★『溝尾茂朝の備』7人・07:50 の 411秒 hondo『藤田伝五の備』『溝尾茂朝の備』7人：
//   西の通り x=-170 の布陣の備が hold のまま、兵が皆遠くの考えの間引き（qualityAbstract＝押し合いを通らない）になり一点に重なる。散らしの一秒後も戻る）：
//   明智の布陣・通りの備（_fjN）が構えて立つ間は、斬り合っていない遠い兵の重なりを解く（army_move.js farSeparate・0.7秒に一度 0.25m・歩けて塀を跨がない所だけ・
//   持ち場は変えない＝有岡の後備えと同じ手）。数・強さ・持ち場は同じ。?k1219sp=0 で前
const K1219SP = !(typeof location !== 'undefined' && /[?&]k1219sp=0\b/.test(location.search));
function honnoStreetSep(rt) {
  if (!K1219SP || !rt.army.farSeparate) return;
  for (const g of rt.army.groups) {
    if (!g || g.team !== 1 || !g._fjN || g.routed || !g.count || g.order !== 'hold') continue;
    for (const u of g.units) if (u.alive && !u.gone && u.qualityAbstract && !u.fleeing && !u.atk && !u.perch && !u.climb && !u.downed) rt.army.farSeparate(u, true);
  }
  honnoStreetStack(rt);
}
// 12/19 16:40 UTC クラウド本能寺の持ち主（act bot 1455 592秒 goten ★★『藤田伝五の備』7人・西の通り (-171,28)：上の重なり解きを入れた後も残った。
//   farSeparate はほとんど止まった兵（速さ 0.3 未満）しか離さず、塀ぎわで持ち場へ押し続ける兵は速さがあるので解けない）：
//   明智の布陣・通りの備（_fjN・hold）の兵が皆本人から四十m より遠く、半分を超える組が 0.5m 内に重なったまま十秒、真ん中も動かない時は、
//   見えない時だけ（八十m 内で画面に見える時は移さない）真ん中の周りの歩ける所へ渦に並べ直し（warpedOnce）、その場を持ち場にして散らばって構える。
//   数・強さ・号令（hold）は同じ。?k1219st=0 で前
const K1219ST = !(typeof location !== 'undefined' && /[?&]k1219st=0\b/.test(location.search));
function honnoStreetStack(rt) {
  const F = rt.flags, me = rt.player?.u?.pos;
  if (!K1219ST || !me || rt.t < (F.hnStAt || 0)) return;
  F.hnStAt = rt.t + 2;
  const W = rt.world;
  for (const g of rt.army.groups) {
    if (!g || g.team !== 1 || !g._fjN || g.routed || !g.count || g.order !== 'hold') { if (g) g._hnSt = null; continue; }
    const al = g.units.filter((u) => u.alive && !u.gone && !u.isPlayer && !u.mounted && !u.fleeing && !u.downed && !u.climb && !u.perch);
    const n = al.length;
    if (n < 5 || al.some((u) => u.target || u.atk || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 40)) { g._hnSt = null; continue; }
    let close = 0, cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { cx += al[i].pos.x; cz += al[i].pos.z; for (let j = i + 1; j < n; j++) if ((al[i].pos.x - al[j].pos.x) ** 2 + (al[i].pos.z - al[j].pos.z) ** 2 < 0.25) close++; }
    cx /= n; cz /= n;
    if (close * 2 <= n) { g._hnSt = null; continue; }
    const K = g._hnSt;
    if (!K || Math.hypot(cx - K.x, cz - K.z) > 1.5) { g._hnSt = { x: cx, z: cz, t: rt.t }; continue; }
    if (rt.t - K.t < 10) continue;
    g._hnSt = null;
    if (K1225SW ? inFrameSpot(rt, cx, cz, 6) : al.some((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 80) && inViewSpot(rt, cx, cz, 6)) continue;
    const h0 = W.heightAt?.(cx, cz) ?? 0;
    let k = 0, ax = 0, az = 0, m = 0;
    for (const u of al) for (; k < n * 6; k++) {
      const rr = 1.3 * Math.sqrt(k + 0.5), a = k * 2.4, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      if (W.walkable?.(x, z) === false || inSolidRect(rt, x, z, 0.4) || Math.abs((W.heightAt?.(x, z) ?? h0) - h0) > 2) continue;
      u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt?.(x, z) ?? u.pos.y; u.moveTo = null; u._farWant = null; u._farSepO = null; u.warpedOnce = true; u._cpx = undefined; k++;
      ax += x; az += z; m++;
      break;
    }
    if (!m) continue;
    g.anchor = { x: ax / m, z: az / m }; g.dest = null; g.path = null; g.focus = null; g.depthFree = true;
    g.formation = 'loose';
  }
}
// 12/19 13:50 UTC クラウド本能寺の持ち主（act bot --mobile 1318 370秒 hondo・1328-2 666秒 goten：印「信長」に着いて六秒、任務札も段も台詞も変わらず敵も来ない）：
//   本堂（hp 4・5）と御殿（hp 7）の段で、本人が上様の十歩の内（か道案内の印の八歩の内）に居て、十五歩の内に敵が居ない間は、
//   五秒おきに近くの小姓か蘭丸が段に合う声を出す（四つを回す・一段に十二回まで）。数・敵の動き・段の進みは同じ。?k1219qc=0 で前
const K1219QC = !(typeof location !== 'undefined' && /[?&]k1219qc=0\b/.test(location.search));
// 12/24 08:40 クラウド本能寺の持ち主（act bot 294秒 gate：印「信長」に着いて六秒、札も台詞も変わらず黙る）：表門の段（hp 2・3）にも同じ声を回す（K1224QG）。?k1224qg=0 で前
const K1224QG = !(typeof location !== 'undefined' && /[?&]k1224qg=0\b/.test(location.search));
function honnoQuietCall(rt) {
  const F = rt.flags;
  if (!K1219QC || rt.G.lord || !(F.hp === 4 || F.hp === 5 || F.hp === 7 || K1224QG && (F.hp === 2 || F.hp === 3)) || rt.t < (F.qcAt || 0)) return;
  const me = rt.player?.u, NB = F.nb;
  if (!me?.alive || !NB?.alive) return;
  const p = me.pos, gd = F.hp === 7 ? F.guardGuide : F.hondoGuide;
  // 12/19 16:50 同じ持ち主（act bot 1634-2 653秒 goten：印「控えの間の口」に着いて六秒黙る＝上様から十歩より遠い控えの間の口で、道案内の印は消えていた）：
  //   御殿の段は控えの間（PT.hikae）の十歩の内も声の届く所に入れ、一段の声を十二回から二十回に。?k1219qh=0 で前
  const qh = !(typeof location !== 'undefined' && /[?&]k1219qh=0\b/.test(location.search));
  const near = Math.hypot(NB.pos.x - p.x, NB.pos.z - p.z) < 10 || gd && Math.hypot(gd.x - p.x, gd.z - p.z) < 8 ||
    qh && F.hp === 7 && Math.hypot(PT.hikae.x - p.x, PT.hikae.z - p.z) < 10;
  if (!near) return;
  F.qcAt = rt.t + 1;
  // 12/19 14:45 同じ持ち主（直した後の act bot 1444-3 743秒 goten：印「信長」に着いて六秒黙る＝御殿の段は襖と壁の向こうの寄せ手（holdFoes で止めた者）が十五歩に入り、声が出なかった）：
  //   御殿の段（hp 7）は敵の見張りを八歩に（壁越しの止まった者で黙らない）。?k1219qc8=0 で前
  const qcR = F.hp === 7 && !(typeof location !== 'undefined' && /[?&]k1219qc8=0\b/.test(location.search)) ? 8 : 15;
  if (rt.army.nearestEnemy?.(me, qcR)) return;
  if (F.qcHp !== F.hp) { F.qcHp = F.hp; F.qcN = 0; F.qcAt = rt.t + 5; return; }   // 段に入った初めの五秒は段の声に任せる
  if ((F.qcN || 0) >= (qh ? 20 : 12)) return;
  F.qcAt = rt.t + 5;
  const i = (F.qcN = (F.qcN || 0) + 1) - 1;
  const L = F.hp === 7
    ? ['御殿の奥の戸を固めよ、上様に近づけるな！', '煙が回るぞ、上様のお側を離れるな！', '廊下の向こうに足音じゃ、構えよ！', '一人も奥へ通すな！']
    : F.hp <= 3 ? ['表門へ走れ、門を固めよ！', '門の外に桔梗の旗じゃ、構えよ！', '閂を下ろせ、一人も入れるな！', '上様をお守りせい、表門じゃ！']
    : ['本堂の口を固めよ、寄せ手が来るぞ！', '上様の弓の届く所に居れ！', '東の戸の外に旗が見える、構えよ！', '槍を立てよ、上様をお守りせい！'];
  let rm = null; for (const o of rt.army.units) if (o.alive && o.name === '森蘭丸') { rm = o; break; }
  const sp = rm && Math.hypot(rm.pos.x - p.x, rm.pos.z - p.z) <= 20 ? '森蘭丸' : '織田信長';
  honnoSay(rt, sp, L[i % 4], 3);
}
function honnoStreetReserve(rt) {
  const F = rt.flags;
  if (rt.t < (F.streetRsvAt || 0)) return;
  F.streetRsvAt = rt.t + 2;
  const me = rt.player?.u?.pos;
  for (const g of rt.army.groups || []) {
    if (g.team !== 1 || !g._fjN || g.routed || g.order !== 'hold' || !g.units?.some((u) => u.alive)) continue;
    const c = g.center();
    if (inTera(c.x, c.z, 3)) continue;
    //   描かずの足取り（0130-2）：初めに通りへ移しても、後から持ち場が門の内 (-42,52) へ替えられ、塀と家に阻まれて区画の中で詰まった。
    //   寺の外に立つ組の持ち場が寺の内なら、そのたび通りへ戻す
    const inside = g.anchor && inTera(g.anchor.x, g.anchor.z, 3);
    if (g._honnoStreet && !inside) continue;
    // 11/20 クラウドわ：立てた備の兵は寺の南の外 (-88,160) から歩いて来るので、来る途中の真ん中で見ると通りの外と見なされ、持ち場が南の町家の裏 (-81,152) へ移されていた。
    //   持ち場が初めから通りの上なら、そのまま（兵はそこへ歩く）
    if (!inside && (onTownStreet(c.x, c.z, 2) || g.anchor && onTownStreet(g.anchor.x, g.anchor.z, 2))) { g._honnoStreet = true; continue; }
    let sx = null, sd = 40;
    for (const v of STREET_X) { const d = Math.abs(c.x - v); if (d < sd && !inTera(v, c.z, 3)) { sd = d; sx = v; } }
    if (sx == null) continue;
    g._honnoStreet = true; g.depthFree = true;
    g.anchor = { x: sx, z: c.z };
    const al = g.units.filter((u) => u.alive && !u.gone);
    al.forEach((u, i) => {
      u.moveTo = null;
      // 11/19 持ち主 クラウド（描かずの足取り：開戦2秒に斎藤利三の備・明智光忠の備の兵が9〜22m 一息に飛ぶ＝この並べ直し）：
      //   並べ直すのは本人から六十m より遠い（町家と築地の陰で見えない）兵だけにし、見えない所で一度だけ移した印（warpedOnce）を付ける。近い兵は歩かせる
      if (me && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 60) { u.moveTo = { x: sx + ((i % 3) - 1) * 1.3, z: c.z + ((i / 3 | 0) - (al.length / 6)) * 1.4 }; u.aiT = 3; return; }
      let x = sx + ((i % 3) - 1) * 1.3; const z = c.z + ((i / 3 | 0) - (al.length / 6)) * 1.4;
      if (inSolidRect(rt, x, z, 0.5)) x = sx;   // 12/05 クラウドか（K168）：通りの端の列が町屋の壁の内に掛かる所は真ん中の列へ
      u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.warpedOnce = true; u._cpx = undefined;   // 11/19 夜50-10：本人から四十m より遠い見えない所の並べ直しは「一息で飛んだ」に数えない（act bot 3回とも2秒 brief で★）
    });
  }
}
// 11/19 クラウドか（act bot ★★ 81秒 gate (-89,-45)・311秒 hondo・592/663秒 end1 (23,48)：明智の「遠くの備」五人が hold のまま一点に重なる）：
//   位置の記録で、共通の厚み（depth_real）が立てた備の兵が寺の塀の外に立ち、持ち場（塀の内 (-6,50)）へ歩こうとして東の塀ぎわ x=23.1 に
//   一列に押し付けられていた（散らしても0.6秒ごとに塀へ戻る）。持ち場から十二歩より離れて八秒ほとんど動かない備は、塀の外の今の所から
//   四歩下がった所を持ち場にして、寺の方を向いて構える（考えの側の持ち場へ引き戻さない＝depthFree）
function honnoFarWall(rt) {
  const F = rt.flags;
  if (rt.t < (F.hnFwAt || 0)) return;
  F.hnFwAt = rt.t + 2;
  for (const g of rt.army.groups) {
    // 11/20 クラウドわ：通りに立てた備（_honnoStreet）は除く。遅れて歩いて来る数人の真ん中（塀ぎわ (-103,104)）へ持ち場を移し、それが寺の内と見なされて
    //   honnoStreetReserve が表門の前の通り (-81,113) へ運び、南の通りの光秀の備が門の前で本人の組に斬られて五十秒で0人になっていた
    if (g.team !== 1 || !g._fjN || g.depthFree || g._honnoStreet || g.order !== 'hold' || g.routed || !g.count || !g.anchor) continue;
    const us = g.units.filter((u) => u.alive && !u.gone && !u.isPlayer);
    if (us.length < 3) continue;
    // 散らしが一人ずつ横へ動かすので、組の真ん中でなく兵ごとに見る：持ち場から十二歩より遠く、八秒で持ち場へ一歩半も近づいていない兵
    const k = g._hnFw || (g._hnFw = { t: rt.t, p: new Map() });
    if (rt.t - k.t < 8) { if (!k.p.size) for (const u of us) k.p.set(u, { x: u.pos.x, z: u.pos.z }); continue; }
    let n = 0, cx = 0, cz = 0;
    for (const u of us) {
      const o = k.p.get(u);
      const d1 = Math.hypot(g.anchor.x - u.pos.x, g.anchor.z - u.pos.z);
      if (!o || d1 < 12 || Math.hypot(g.anchor.x - o.x, g.anchor.z - o.z) - d1 > 1.5) continue;
      n++; cx += u.pos.x; cz += u.pos.z;
    }
    g._hnFw = null;
    if (n < 3) continue;
    cx /= n; cz /= n;
    const ax = g.anchor.x - cx, az = g.anchor.z - cz, ad = Math.hypot(ax, az) || 1;
    let nx = cx - ax / ad * 4, nz = cz - az / ad * 4;
    if (rt.world?.walkable?.(nx, nz) === false) { nx = cx; nz = cz; }
    g.depthFree = true; g.anchor = { x: nx, z: nz }; g.dest = null; g.focus = null;
    g.facing = Math.atan2(ax, az);
  }
}
// 12/19 クラウド本能寺の持ち主（act bot 0343 708秒 end1『斎藤利三の備』20人・0442 577秒 kyoto『溝尾茂朝』5人：寺の外の遠い備が
//   号令 move のまま一点に重なる。考えを間引いた遠い兵（qualityAbstract）は町家と塀に阻まれ、行き先へ九十m 残して詰まっていた）：
//   明智の組が move のまま十二秒で二m も進まず、生きた兵が皆本人から八十m より遠い（塀の向こうで見えない）時は、その場を持ち場にして構えさせ、
//   兵を真ん中の周りの歩ける所へ渦に並べ直す（見えない所で一度だけ・warpedOnce）。兵の数・強さは同じ。?k1219mv=0 で前
const K1219OM = !(typeof location !== 'undefined' && /[?&]k1219om=0\b/.test(location.search));
const K1219MV = !(typeof location !== 'undefined' && /[?&]k1219mv=0\b/.test(location.search));
const K1219KV = !(typeof location !== 'undefined' && /[?&]k1219kv=0\b/.test(location.search));
const K1219MN = !(typeof location !== 'undefined' && /[?&]k1219mn=0\b/.test(location.search));
// 12/23 クラウド本能寺の持ち主（act bot 1213 の 271秒 gate の段★：弥助が東の通り (14,10) から築地の内 (-37,12) へ一息に51m・三回）：
//   本人から九十m の内に居る名のある味方は、見えない時も置き直さず表門の外の口へ歩かせる（門の口まで塀に遮られる時だけ今まで通り）。?k1223yw=0 で前
const K1223SV = !(typeof location !== 'undefined' && /[?&]k1223sv=0\b/.test(location.search));
const K1223YW = !(typeof location !== 'undefined' && /[?&]k1223yw=0\b/.test(location.search));
const K1220FM = !(typeof location !== 'undefined' && /[?&]k1220fm=0\b/.test(location.search));
const K1223FT = !(typeof location !== 'undefined' && /[?&]k1223ft=0\b/.test(location.search));
const K1224ND = !(typeof location !== 'undefined' && /[?&]k1224nd=0\b/.test(location.search));
const K1224HD = !(typeof location !== 'undefined' && /[?&]k1224hd=0\b/.test(location.search));
const K1224FB = !(typeof location !== 'undefined' && /[?&]k1224fb=0\b/.test(location.search));
const K1224NP = !(typeof location !== 'undefined' && /[?&]k1224np=0\b/.test(location.search));
const K1224PA = !(typeof location !== 'undefined' && /[?&]k1224pa=0\b/.test(location.search));
const K1224KG = !(typeof location !== 'undefined' && /[?&]k1224kg=0\b/.test(location.search));   // 勝手口・脇門・裏門の外の者を置き直さず歩かせる
// 12/25 22:50 UTC クラウド本能寺の持ち主（act bot 2243 ★ 776秒：湯浅直宗・金森長則が南の勝手口の外の斜め (-52,109) から内 (-54,99) へ一息に十m 飛んだ＝口の内までの線が口の脇の塀に掛かり、下の置き直しへ落ちた）：
//   口の内まで塀に掛かる時は、口の外の一歩先（塀の外）へ歩かせ、口の正面に来てから内へ歩かせる。届きも八→十二m。?k1225ko=0 で前
const K1225KO = !(typeof location !== 'undefined' && /[?&]k1225ko=0\b/.test(location.search));
const K1227SW = !(typeof location !== 'undefined' && /[?&]k1227sw=0\b/.test(location.search));
const K1224ST = !(typeof location !== 'undefined' && /[?&]k1224st=0\b/.test(location.search));
function honnoFarMoveStall(rt) {
  const F = rt.flags, me = rt.player?.u?.pos;
  if (!K1219MV || !me || rt.t < (F.hnFmAt || 0)) return;
  F.hnFmAt = rt.t + 1;
  const W = rt.world;
  for (const g of rt.army.groups || []) {
    // 12/24 12:20 UTC クラウド本能寺の持ち主（act bot --mobile 1158 426秒 hondo ★★『なだれ込む明智勢』10人が寺の東の外 (32,46) で attack・行き先55m のまま
    //   一点に重なる・qualityAbstract9・散らし6秒前）：筋書きの寄せ手（akechi の path→attack）は move でないので測っていなかった。
    //   明智の寄せ手が path・attack のまま同じ決まり（十二秒で二m 進まず・刃を振らず・本人から四十m 外）で詰まった時も、見えない所で渦に並べ直す。
    //   一度目は下知を残して（門へ寄せ続ける）、二度目からは move と同じくその場を持ち場に構えさせる。?k1224pa=0 で前
    const pa = K1224PA && !!g && g.faction === 'akechi' && (g.order === 'attack' || g.order === 'path') && !g.interiorHold && !g.honnoRingGuard;
    if (!g || g.team !== 1 || (g.order !== 'move' && !pa) || g.routed || g.isPlayerSquad || !g.count) { if (g) g._hnFm = null; continue; }
    const al = g.units.filter((u) => u.alive && !u.gone && !u.isPlayer && !u.climb && !u.perch);
    // 12/19 05:40 クラウド本能寺の持ち主（act bot 0510-2 930秒 end1『斎藤利三の備』15人が寺の西の外 (-176,99) で move・行き先14m のまま一点に重なった。
    //   本人が裏門の側で八十m 内に入っていたので掛からなかった）：四十m より遠ければ測る。八十m 内で画面に見える時は移さず、その場を持ち場に構えさせる
    //   （兵は陣の並びへ歩いて散る）。?k1219mn=0 で前
    // 12/20 04:50 クラウド本能寺の持ち主（act bot --mobile 0430 930秒 defend ★★『六角の辻の備 一』9人が (-158,-42) で move・行き先無のまま一点に重なる）：
    //   布陣の表の付き従い（fujin_place.js）が十二秒の詰まりで十秒だけ構えさせ、また move に戻すのを繰り返していた（町家に阻まれた後備えの備）。
    //   通りの布陣の備（_fjN）は四十m 内でも測り、詰まって構えさせたら三十秒は付き従いへ戻さず、二度目からはその場を持ち場のままにする。?k1220fm=0 で前
    const fjN = K1220FM && !!g._fjN;
    const lim = K1219MN ? 40 : 80;
    // 12/23 クラウド本能寺の持ち主（act bot --mobile 0517 271秒 gate ★★『明智の大手』9人が通りの東 (66,50) で move・行き先無のまま一点に重なる・qualityAbstract7）：
    //   考えを間引いた遠い兵は討たれた相手・遠い相手を u.target に持ったままで（depth_reserve の散らしと同じ型）、『斬り合い中』と見て測らなかった。
    //   生きて立ち二十五m 内の相手だけを数える。?k1223ft=0 で前
    const busy = (u) => u.atk || (u.target && (!K1223FT || (u.target.alive !== false && !u.target.gone && !u.target.dying &&
      (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 25))));   // 12/23 mi-d：狙いが門・戸（pos の無い物）の時に pos.x で毎コマ落ちた（honnoji_flow_shot 223秒 TypeError）。pos の無い狙いは前と同じく『打っている最中』と見る
    // 12/24 クラウド本能寺の持ち主（act bot --mobile 0158 865秒 escape ★★『六角の辻の備 二』9人が (-158,-45) で move・行き先無のまま重なる・散らし29秒前）：
    //   二条の段で寺の通りの備が塞がれた持ち場へ歩き続け、共通の散らし（depth_reserve holdUnstack）が散らしても重なり直した。
    //   二十五m 内に生きた相手を狙う兵がいると『斬り合い中』と見て測らなかった（町家・塀の向こうの相手で、刃は振っていない）。
    //   刃を振る者（atk）が一人もいなければ、狙いがあっても三十秒動かない時は構えさせる（十二秒は今まで通り狙いの無い時だけ）。?k1224fb=0 で前
    const tgtOnly = K1224FB && !al.some((u) => u.atk);
    // 12/27 02:30 UTC クラウド本能寺の持ち主（act bot 0121 ★★ 885秒 end1『斎藤利三の備』12人が裏門の西の外 (-172,95) で move・行き先39m のまま重なる＝
    //   本人が四十m 内に居て測らなかった。その場で構えさせる手（K1227SN）は裏門の落ち口に備が残り本人を囲んだので取り消した）：
    //   寺を落ちる段（end1）で、本人の四十m 内でも十m より遠く、刃を振らない明智の move の備は測り、詰まったら本人から離れる向き（本人→備の真ん中の先）の
    //   歩ける所を持ち場にして歩かせる（跳ばさない・消さない・数同じ・落ち口を空ける）。?k1227sw=0 で前
    const sw = K1227SW && !fjN && rt.phase === 'end1' && g.faction === 'akechi' && g.order === 'move' && !al.some((u) => u.atk) &&
      !al.some((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 10);
    if (al.length < 3 || al.some((u) => (!fjN && !sw && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < lim) || (busy(u) && !tgtOnly && !sw))) { g._hnFm = null; continue; }
    const swNear = sw && al.some((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < lim);
    const hasT = al.some(busy);
    let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
    const K = g._hnFm;
    // 12/24 12:25 UTC クラウド本能寺の持ち主（act bot --mobile 1207 844秒 defend ★★『六角の辻の備 二』9人が (-159,-45) で move・行き先無のまま重なる・散らし15秒前＝
    //   04:36 の十二秒の手の後も三度目）：共通の散らしが兵を動かすと真ん中が二m ずれて十二秒の数えがやり直しになり、また重なっていた。
    //   行き先も道も無い move は歩く当てが無いので、数えを待たずにその場で構えさせる（四十m 外・刃を振らない時だけ・見えない時は渦に並べ直す）。?k1224np=0 で前
    let idle = K1224NP && g.order === 'move' && !g.dest && !g.path && !al.some((u) => u.atk);
    // 12/24 15:30 UTC クラウド本能寺の持ち主（act bot --mobile 1525 406秒 kyoto ★★『藤田伝五』の侍8人が寺の東の外 (75,46) で move・行き先無のまま重なる・
    //   qualityAbstract8・散らし1秒前）：組に古い行き先（g.dest）が残ると上の『当ての無い move』に当たらず、共通の散らしで真ん中が二m ずれて数えがやり直しになっていた。
    //   move のまま兵の半ばより多くが半m の内に重なり、刃を振らない時は、行き先が残っていても数えを待たずに構えさせる（四十m 外・見えない時は渦に並べ直す）。?k1224st=0 で前
    if (!idle && K1224ST && g.order === 'move' && !al.some((u) => u.atk)) {
      let close = 0;
      for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25) close++; }
      idle = close * 2 > al.length;
    }
    if (!idle && (!K || Math.hypot(cx - K.x, cz - K.z) > 2)) { g._hnFm = { x: cx, z: cz, t: rt.t }; continue; }
    // 12/24 05:00 クラウド本能寺の持ち主（act bot --mobile 0447 804秒 escape ★★『六角の辻の備 二』9人が (-158,-43) で move・行き先無のまま重なる・散らし30秒前＝上の三十秒の手の直後でも再び出た）：
    //   共通の散らしから三十秒で重なりの見張りが鳴り、三十秒待ちの手が間に合わなかった。行き先の無い move（g.dest 無し）は歩く当てが無いので、狙いがあっても十二秒で構えさせる。?k1224nd=0 で前
    if (!idle && rt.t - K.t < (hasT && (g.dest || !K1224ND) ? 30 : 12)) continue;
    g._hnFm = null;
    if (swNear) {
      const vx = cx - me.x, vz = cz - me.z, vl = Math.hypot(vx, vz) || 1;
      let ax = null, az = null;
      for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) {
        const a = Math.atan2(vx / vl, vz / vl) + da;
        for (const r of [55, 48, 62, 44]) {
          const x = me.x + Math.sin(a) * r, z = me.z + Math.cos(a) * r;
          if (W.walkable?.(x, z) === false || inSolidRect(rt, x, z, 1.2)) continue;
          ax = x; az = z; break;
        }
        if (ax !== null) break;
      }
      if (ax === null) { g._hnFm = null; continue; }
      g.order = 'hold'; g.anchor = { x: ax, z: az }; g.dest = null; g.onArrive = null; g.path = null; g.focus = null;
      g._fjMoving = false; g.keepMoveOrder = false; g._k712Walk = false; g.depthFree = true; g._k466Wt = rt.t + 30;
      g.facing = Math.atan2(me.x - ax, me.z - az);
      for (const u of al) { u.moveTo = null; u._farWant = null; }
      continue;
    }
    const h0 = W.heightAt?.(cx, cz) ?? 0;
    const near = fjN && al.some((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < lim);
    const seen = near || K1219MN && (K1225SW ? inFrameSpot(rt, cx, cz, 6) : al.some((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 80) && inViewSpot(rt, cx, cz, 6));
    let k = seen ? Infinity : 0;
    if (seen) g._k466Wt = rt.t + 10;   // 布陣の表の付き従い（fujin_place.js）がすぐ move に戻さない
    if (fjN) { g._hnFmN = (g._hnFmN || 0) + 1; g._k466Wt = g._hnFmN >= 2 ? Infinity : rt.t + 30; }
    for (const u of al) for (; k < al.length * 5; k++) {
      const rr = 1.3 * Math.sqrt(k + 0.5), a = k * 2.4, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      if (W.walkable?.(x, z) === false || inSolidRect(rt, x, z, 0.4) || Math.abs((W.heightAt?.(x, z) ?? h0) - h0) > 2) continue;
      u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt?.(x, z) ?? u.pos.y; u.moveTo = null; u._farWant = null; u.warpedOnce = true; u._cpx = undefined; k++;
      break;
    }
    if (pa && !(g._hnFmP = (g._hnFmP || 0) + 1, g._hnFmP >= 2)) continue;   // 一度目：並べ直しだけ（下知はそのまま）
    const d = g.dest; g.order = 'hold'; g.anchor = { x: cx, z: cz }; g.dest = null; g.onArrive = null; g.path = null; g.focus = null;
    g._fjMoving = false; g.keepMoveOrder = false; g._k712Walk = false; g.depthFree = true;
    if (d) g.facing = Math.atan2(d.x - cx, d.z - cz);
  }
}
// 12/25 04:45 UTC クラウド本能寺の持ち主（act bot --mobile 0422 411秒 hondo ★『宿坊から回る明智勢』の侍一人が寺の南西の外 (-85,113) で attack・
//   行き先 (-60,92)・間に塀・態[軽外・遠止箱]のまま二十秒。組の残りは二十三m 先で、組の真ん中は動くので上の組ごとの見張りに当たらなかった）：
//   考えを間引いた遠い明智の兵が一人で十二秒、箱（塀・建物）に塞がれて一m も進まず、本人から四十m より遠く、行き先も画面に見えず本人から二十五m より遠い時は、
//   行き先の周りの歩ける所へ見えない所で一度置き直す（数・強さ・行き先は同じ）。?k1225bx=0 で前
const K1225BX = !(typeof location !== 'undefined' && /[?&]k1225bx=0\b/.test(location.search));
const _hnBx = new WeakMap();   // 兵ごとの詰まりの数え（u に字を足さない）
function honnoBoxStall(rt) {
  const F = rt.flags, me = rt.player?.u?.pos;
  if (!K1225BX || !me || rt.t < (F.hnBxAt || 0)) return;
  F.hnBxAt = rt.t + 1;
  const W = rt.world;
  for (const u of rt.army.units || []) {
    const g = u.group;
    if (!u.alive || u.gone || u.team !== 1 || !g || g.faction !== 'akechi' || g.interiorHold || g.honnoRingGuard || g.routed ||
      !(g.order === 'attack' || g.order === 'path' || g.order === 'move') || !u.qualityAbstract || u._farWhy !== '箱' || !u.offscreen || u.atk) { _hnBx.delete(u); continue; }
    const fw = u._farWant;
    if (!fw || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 40) { _hnBx.delete(u); continue; }
    const K = _hnBx.get(u);
    if (!K || Math.hypot(u.pos.x - K.x, u.pos.z - K.z) > 1) { _hnBx.set(u, { x: u.pos.x, z: u.pos.z, t: rt.t }); continue; }
    if (rt.t - K.t < 12) continue;
    _hnBx.delete(u);
    if (Math.hypot(fw.x - me.x, fw.z - me.z) < 25 || seenSpot(rt, fw.x, fw.z, 6) || K1225SW && inFrameSpot(rt, u.pos.x, u.pos.z, 2)) continue;
    const h0 = W.heightAt?.(fw.x, fw.z) ?? 0;
    for (let k = 2; k < 40; k++) {
      const rr = 1.3 * Math.sqrt(k + 0.5), a = k * 2.4, x = fw.x + Math.cos(a) * rr, z = fw.z + Math.sin(a) * rr;
      if (W.walkable?.(x, z) === false || inSolidRect(rt, x, z, 0.4) || Math.abs((W.heightAt?.(x, z) ?? h0) - h0) > 2) continue;
      u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt?.(x, z) ?? u.pos.y; u.moveTo = null; u.warpedOnce = true; u._cpx = undefined; u._farWhy = null;
      break;
    }
  }
}
// 12/19 06:50 クラウド本能寺の持ち主（act bot 0627 736秒 goten で倒れ：受けた傷の多くは『明智光秀の備』131・『明智秀満の備』121。
//   四方の通りの布陣の備が号令 move・行き先 (-65,89)＝御殿の居室の口で寺の内へ入って来ていた）：全戦共通の全軍の寄せ（all_out.js・12/14「既定は前進」）が、
//   立つだけの通りの備を一番近い敵（寺の内の小姓衆）へ送っていた。本能寺は寺を囲んで通りに構えた（寺の内の寄せは筋書きの akechi が出す・10288行の決まり）ので、
//   寺の段（step 0）の間は明智の布陣・通りの備に「史実で留まる印」（histStay）を付け、全軍の寄せが触らない。もう寺の内へ送られた備は通りの持ち場へ戻す。
//   近くの斬り合い（ai.js の aggro）はそのまま。?k1219hs=0 で前
const K1219HS = !(typeof location !== 'undefined' && /[?&]k1219hs=0\b/.test(location.search));
const K1219HD = !(typeof location !== 'undefined' && /[?&]k1219hd=0\b/.test(location.search));
const K1219HS2 = !(typeof location !== 'undefined' && /[?&]k1219hs2=0\b/.test(location.search));
const K1219NH = !(typeof location !== 'undefined' && /[?&]k1219nh=0\b/.test(location.search));
// 12/23 11:40 UTC クラウド本能寺の持ち主（act bot 0935：段7『二条の西の門』九十秒で本人の討ち取り0。寄せ手は門の守り十二人とだけ斬り合い、本人まで届かなかった）：
//   御所へ寄せる手の一つおきは、本人が門の内に立ち命が三割半を超える時だけ本人へ向かう（数・波・刃は同じ）。?k1223nj=0 で前
const K1223NJ = !(typeof location !== 'undefined' && /[?&]k1223nj=0\b/.test(location.search));
const K1223SW = !(typeof location !== 'undefined' && /[?&]k1223sw=0\b/.test(location.search));   // 段7：寄せ手は門の外の軽い大軍をその場で本物に替える
function honnoStreetStay(rt) {
  const F = rt.flags;
  if (!K1219HS || rt.G.lord || (F.step || 0) !== 0 || rt.t < (F.hnHsAt || 0)) return;
  F.hnHsAt = rt.t + 1;
  for (const g of rt.army.groups || []) {
    if (!g || g.team !== 1 || !(g._fjN || g._fjR) || g.routed) continue;
    if (!g.histStay) g.histStay = true;
    // 12/19 07:00 同じ持ち主（act bot 0627-2 883秒 end1・uradori の西の通り (-170,86) で倒れ：『蛸薬師の備 五』の侍の一太刀42・『藤田伝五の寄せの頭』に九秒で110→0）：
    //   落ちのびる段（p8 から後）は、通りの布陣の備が本人に当たる一太刀を筋書きの『通りを見張る明智勢』と同じ半分に（備どうしの斬り合いは同じ）。?k1219hd=0 で前
    // 12/24 07:20 クラウド本能寺の持ち主（act bot --mobile 0646 422秒 kyoto で倒れ：本人と上様が表門の口 (-22,44) に立ち、受けた傷の多くは
    //   通りの備『油小路の備 一』72・『蛸薬師の備 二』71・『西洞院の備 四』36。0459 の448秒 kyoto も同じ型）：本堂の段（hp5）から、通りの備が本人に当たる
    //   一太刀を半分に（数・備どうしの斬り合い・筋書きの寄せ手の刃は同じ）。?k1224hd=0 で前
    if (K1219HD && F.hp >= (K1224HD ? 5 : 8) && g.dmgMultPlayer == null) { g.dmgMultPlayer = 0.5 * (g.dmgMult ?? 1); g._hnHsD = true; }
    const d = g._aoDest;
    // 12/19 07:05 同じ持ち主（act bot 0652 715秒 goten：上の印の後も『明智光秀の備』213 が御殿の中で本人を囲んだ＝全軍の寄せでない別の手が行き先か持ち場を寺の内に付けた）：
    //   寺の段の間は、全軍の寄せに限らず行き先（dest）か持ち場（anchor）が寺の内に付いた通りの備を、通りの持ち場へ戻す。?k1219hs2=0 で前
    const inD = K1219HS2 && ((g.dest && inTera(g.dest.x, g.dest.z, -1)) || (g.anchor && inTera(g.anchor.x, g.anchor.z, -1)));
    if (inD || (g._allOut != null && d && inTera(d.x, d.z, 4))) {
      const c = g.center(), out = !inTera(c.x, c.z, 2);
      g._allOut = null; g._aoDest = null; g._aoTgt = null; g.onArrive = null; g.dest = null; g.path = null; g.focus = null;
      g.order = 'hold'; g.keepMoveOrder = false; g._fjMoving = false;
      let h = g._fjR && !inTera(g._fjR.x, g._fjR.z, 2) ? g._fjR : out ? c : null;
      if (!h) {   // 戻す先が無い時は、塊の真ん中から一番近い築地の外（八m 先）
        const e = [[c.x - TERA.x0, TERA.x0 - 8, c.z], [TERA.x1 - c.x, TERA.x1 + 8, c.z], [c.z - TERA.z0, c.x, TERA.z0 - 8], [TERA.z1 - c.z, c.x, TERA.z1 + 8]];
        const m = e.reduce((a2, b2) => (b2[0] < a2[0] ? b2 : a2));
        h = { x: m[1], z: m[2] };
      }
      g.anchor = { x: h.x, z: h.z };
      if (g._aoStay) { g.stay = true; g._aoStay = false; }
    }
  }
}
// 11/20 クラウドか（K436）：御殿の段で裏門へ落ちる女房衆（被衣）。上様と本人が御殿へ着く前（p6 の初め）から、
//   控えの間の西の奥 (-67〜-69, 89) に立って控えさせる。目の前に急に湧かせない。
function honnoNyoboWait(rt) {
  const F = rt.flags;
  if (F.nyobo) return F.nyobo;
  const from = { x: -68, z: 89.2 };
  // 12/12 クラウド本能寺の持ち主（重さ）：御殿へ移る段（p6）の一コマで被衣の四人を組み 36ms・その一コマ 100ms（_f19 451.5秒）→一コマ二人ずつ（queue）。
  //   数・装束・置き場は同じ（揃った時に控えの間の奥へ置く。本人はまだ本堂の側で目の前には湧かない）。?k1212ny=0 で前
  const nyQ = !(typeof location !== 'undefined' && /[?&]k1212ny=0(&|$)/.test(location.search));
  const place = (q) => q.units.forEach((u, i) => {
    u.noTarget = true; u.dmg = 0; u.civ = true;
    if (nyQ && F.nyoboRun) return;   // 揃う前に歩き出した時は置き直さない（道の上の者を戻さない）
    u.pos.x = from.x - (i / 2 | 0) * 1.1; u.pos.z = from.z - 0.5 + (i % 2) * 1.0; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u.heading = Math.PI / 2;   u.warpedOnce = true;   // 12/19 組んだ時の置き場（作った所から控えの間の奥へ・見えない所）＝飛びに数えない
  });
  const g = allyGroup(rt, { fixed: true, fullStrength: true, name: '落ちる女房衆', anchor: from, facing: Math.PI / 2, formation: 'column', colW: 2,
    speed: 1.6, aggro: 0, civ: true, noRout: true, arriveNoncombat: true, ...(nyQ ? { queue: (q) => place(q) } : {}) },
    [[0x8a3a3e, 0x3a2420], [0xc9bfa6, 0x6a2a2a], [0x5a4a6e, 0x2a231c], [0xa0624a, 0x30251c]].map(([col, obi]) =>
      ({ type: 'ashigaru', n: 1, o: { flag: null, weapon: 'none', kosode: 1, kosodeCol: col, obi, cloth: col, hat: 'none', kazuki: 0xd8d0bc, armor: 0x3a342a, invuln: true } })));
  if (!g) return null;
  F.nyobo = g;
  g.noAI = true; g.order = 'hold';
  if (!nyQ) place(g);
  return g;
}
// 11/19 クラウドし（K380 段1〜3・要件書3「周辺に小姓・女房衆」）：朝の表庭に女房衆が二人、宿坊の前で立ち話をしている（本人の正面・門への道の南）。
//   鬨の声（P2）で宿坊の戸口へ小走りに入って消える（敵も味方も狙わない・着物の色は推定。御殿の段の落ちる女房衆とは別の二人）
function honnoMorningWomen(rt, early) {
  const F = rt.flags;
  if (F.morningWomen) return;
  // 12/05 クラウド K436「頭に布を巻いた者が急に湧き出す」：描く通し（k153_popwatch）で、この二人（被衣）が本人の十m 先・画面の中に一コマで湧いていた
  //   （寺の段から流した時は、本人が既に表庭の門の近くにいる）。本人（カメラ）が立ち話の所から三十五m 内なら作らない（戸口から出しても目の前の湧きは同じだった）
  const eye = rt.camera?.position || rt.player.u.pos;
  //   静かな本能寺の始め（明けの暗転・early）に先に作っておくので、ここで作らないのは段の途中から流した時だけ
  if (!early && Math.hypot(eye.x + 36.6, eye.z - 58) < 35) { F.morningWomen = { run: true, units: [] }; return; }
  const spots = [[-37.2, 57.6, -0.6], [-36.1, 58.5, 2.5]];
  const place = (g) => g.units.forEach((u, i) => {
    if (g.run) return;   // 揃う前に駆け出した時は置き直さない
    const [x, z, h] = spots[i] || spots[0];
    u.noTarget = true; u.dmg = 0; u.civ = true; u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.heading = h;
  });
  // 12/12 クラウド本能寺の持ち主（引っかかりゼロ）：目覚めの暗転の一コマで近臣三人と一緒に組み 150ms 前後止まった（_f19 135.6秒）。
  //   暗転の内（early）は一コマずつ組み（queue）、揃った時に立ち話の所へ置く。?k1212sz=0 で前
  const wq = early && !(typeof location !== 'undefined' && /[?&]k1212sz=0(&|$)/.test(location.search));
  const g = allyGroup(rt, { fixed: true, fullStrength: true, name: '朝の女房衆', anchor: { x: -36.6, z: 58 }, facing: 0, formation: 'column', colW: 2,
    speed: 1.8, aggro: 0, civ: true, noRout: true, arriveNoncombat: true, ...(wq ? { queue: place } : {}) },
    [[0xb8a68a, 0x5a2a2a], [0x6e4a5a, 0x2a231c]].map(([col, obi]) =>
      ({ type: 'ashigaru', n: 1, o: { flag: null, weapon: 'none', kosode: 1, kosodeCol: col, obi, cloth: col, hat: 'none', kazuki: 0xd8d0bc, armor: 0x3a342a, invuln: true } })));
  if (!g) return;
  F.morningWomen = g;
  g.noAI = true; g.order = 'hold';
  place(g);
}
function honnoMorningWomenRun(rt) {
  const g = rt.flags.morningWomen;
  if (!g || g.run) return;
  g.run = true; g.order = 'path'; g.path = [[-37.4, 63.2], [-37.6, 65.4]]; g.pathIdx = 0;
  const gone = (q) => { q.onArrive = null; for (const u of q.units) if (u.alive && !u.gone) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } } };
  g.onArrive = gone;
  // 12/05 クラウド K436：十二秒で道の途中の者まで一度に消していた（描く通しで本人の二十七m 先・画面の中で消えた）。戸口の二m 内に着いた者だけ消し、残りは二秒ごとに見直す（四十二秒で打ち切り）
  const tryGone = (k) => { if (!g.onArrive) return; let left = 0; for (const u of g.units) { if (!u.alive || u.gone) continue; if (Math.hypot(u.pos.x + 37.6, u.pos.z - 65.4) < 2 || k >= 15 && !(K1225HG && inFrameSpot(rt, u.pos.x, u.pos.z, 1.5))) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } else left++; } if (!left) g.onArrive = null; else rt.after(2, () => tryGone(k + 1)); };
  rt.after(12, () => tryGone(0));
}
function honnoMorningFade(rt) {
  const F = rt.flags;
  if (!F.morningHorses || !(F.hp >= 3)) return;
  const u = rt.player.u;
  if (Math.hypot(u.pos.x + 34, u.pos.z - 63) < 25) return;
  if (F.morningTie) { tsunagiOff(F.morningTie); F.morningTie = null; }
  for (const o of F.morningHorses) o.visible = false;
  F.morningHorses = null;
}
const NIJO = { x: 54, z: -54, h: 26 };      // 二条御所（11/17 kaito K352「本能寺の方が二条御所より大きいのはおかしい」：半幅17m（34m 四方）→26m（52m 四方）。御所の内の御殿・幟・門は中心からの寸法のまま）
const HONNO_GATE = GATES.main;      // 本能寺の東の門
const NIJO_GATE = { x: NIJO.x - NIJO.h, z: NIJO.z };          // 二条御所の西の門
const NIJO_BACK = { x: NIJO.x, z: NIJO.z - NIJO.h };          // 二条御所の北の口（落ちる口）
const OUT = { x: NIJO.x, z: -150 };                            // 落ちのびる先（上京の北の外れの木戸。11/1 kaito：京の町を抜けて外れまで）
// 京の町を北へ抜ける通り（御所の北の口から外れの木戸まで）。辻は二つ。町割りと道幅は遊びの推定
const KYO_ST = NIJO.x, KYO_TSUJI = [-100, -127];
// 御所の塀の東西の外で北へ向かう時、塀の北の角の外の点を q に入れて true（塀に掛からないように）。外でなければ false
function nijoCorner(p, q) {
  const dx = p.x - NIJO.x;
  if (Math.abs(dx) < NIJO.h - 0.5 || Math.abs(dx) > NIJO.h + 10 || p.z < NIJO_BACK.z - 1 || p.z > NIJO.z + NIJO.h + 2) return false;
  q.x = NIJO.x + Math.sign(dx) * (NIJO.h + 3); q.z = NIJO_BACK.z - 5;
  return true;
}
// 使者の家（外れの木戸の先の一軒）。戸口の前で知らせを渡す（kaito 11/1）
// 12/26 15:30 UTC クラウド本能寺の持ち主（act bot 1429 ★★：使者の段 972秒、本人が御所の北の口の外の東 (64,-84) で、北の通り（KYO_ST）の両脇の町屋
//   〔x 44〜50・58〜64、z -97〜-80〕の東の壁に掛かり、通りの向かいの町屋の中 (44,-86)〔段の頭の退く先〕へ押し続けた）：
//   本人の行き先がこの町屋の中なら通りの上へ移し、本人と行き先の間に町屋が挟まる時は、町屋の北の端（z -99）を回って通りへ入る（本人だけ）。?k1226nh=0 で前
// 12/26 21:40 UTC クラウド本能寺の持ち主（act bot 1933：門の段（2）で上様が御殿の角 (-62,89) で ord=path・行き先一m のまま百四十秒立った。
//   道の曲がり角は隊の芯が着いても角の狭さ（narrowTurn）で次の点へ進まず、上様一人の隊では抜け出す決まりが無かった）：K1226NS（?k1226ns=0 で前）
const K1226NS = !(typeof location !== 'undefined' && /[?&]k1226ns=0\b/.test(location.search));
const K1226NH = !(typeof location !== 'undefined' && /[?&]k1226nh=0(&|$)/.test(location.search));
const NH_Z0 = NIJO_BACK.z - 22, NH_Z1 = NIJO_BACK.z - 0.5;
let nhRects = null, nhSrc = null, nhLen = -1, nhN = 0, nhW = 0, nhE = 0;
const NH_Q = { x: 0, z: 0, botRadius: 1.2 };   // 本人だけが使う道の点
function nhHouses(army) {
  const S = army.solids || [];
  if (nhSrc === S && nhLen === S.length) return nhRects;
  nhSrc = S; nhLen = S.length;
  nhRects = S.filter((w) => w.k === 'r' && !w.struct && w.x1 > KYO_ST - 14 && w.x0 < KYO_ST + 14 && w.z0 > NH_Z0 && w.z1 < NH_Z1 + 1.5 && w.x1 - w.x0 < 12 && w.z1 - w.z0 < 12);
  nhN = Math.min(...nhRects.map((w) => w.z0)) - 2.2; nhW = Math.min(...nhRects.map((w) => w.x0)) - 1.8; nhE = Math.max(...nhRects.map((w) => w.x1)) + 1.8;
  return nhRects;
}
function nhSegBox(ax, az, bx, bz, w, m) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  if (Math.abs(dx) < 1e-9) { if (ax < w.x0 - m || ax > w.x1 + m) return false; }
  else { let s0 = (w.x0 - m - ax) / dx, s1 = (w.x1 + m - ax) / dx; if (s0 > s1) { const k = s0; s0 = s1; s1 = k; } t0 = Math.max(t0, s0); t1 = Math.min(t1, s1); if (t0 > t1) return false; }
  if (Math.abs(dz) < 1e-9) { if (az < w.z0 - m || az > w.z1 + m) return false; }
  else { let s0 = (w.z0 - m - az) / dz, s1 = (w.z1 + m - az) / dz; if (s0 > s1) { const k = s0; s0 = s1; s1 = k; } t0 = Math.max(t0, s0); t1 = Math.min(t1, s1); if (t0 > t1) return false; }
  return true;
}
function nhWay(army, u, want) {
  const hs = nhHouses(army);
  if (!hs.length) return null;
  let gx = want.x;
  const gz = want.z;
  for (const w of hs) if (gx > w.x0 - 0.6 && gx < w.x1 + 0.6 && gz > w.z0 - 0.6 && gz < w.z1 + 0.6) { gx = KYO_ST; break; }
  let hit = false;
  for (const w of hs) if (nhSegBox(u.pos.x, u.pos.z, gx, gz, w, 0.6)) { hit = true; break; }
  if (!hit && gx === want.x) return null;
  const q = NH_Q;
  if (!hit) { q.x = gx; q.z = gz; return q; }
  const lane = (x) => { const a = Math.abs(x - nhW), b = Math.abs(x - KYO_ST), c = Math.abs(x - nhE); return a < b && a < c ? nhW : c < b ? nhE : KYO_ST; };
  const L = lane(u.pos.x);
  if (u.pos.z > nhN + 1) { q.x = L; q.z = Math.abs(u.pos.x - L) > 1 ? u.pos.z : nhN; }
  else { const G = lane(gx); q.x = G; q.z = nhN; }
  return q;
}
const SHISHA = { x: NIJO.x - 8, z: -160 }, SHISHA_DOOR = { x: NIJO.x - 3.6, z: -160 };
const KYO_PATH = [[KYO_ST, NIJO_BACK.z - 6], [KYO_ST, KYO_TSUJI[0]], [KYO_ST, KYO_TSUJI[1]], [OUT.x, OUT.z]];
// 足軽でも信長でも、同じ控え棟を板縁から出入りできるようにする。
function buildNijoAnnex(rt) {
  // 用途・間取りは推定。客殿の平らな畳座敷・竿縁天井・柱と長押、共通の引き戸を使う。
  // 南の築地まで石段の余白を残し、主殿と西門の間の戦う庭を空ける。
  const garan = new Garan(rt);
  rt.flags.nijoAnnex = garan.build({ id: 'nijo_hikae', name: '御所の控え',
    kind: 'sobo', interiorKind: 'goten', profile: 'honnoji_kyakuden', enterable: true,
    x: NIJO.x - 6, z: NIJO.z + 10, w: 8, d: 5, h: 2.8, dist: 'near' });
  garan.finish();
}
// 京都市「本能寺跡」：北は六角、南は蛸薬師、東は西洞院、西は油小路。
// 寺域を囲む関係を再現する。道幅・距離は推定。堀の外に道を通す。
const STREET_X = [TERA.x0 - 13, -81, TERA.x1 + 9, 27, 81];
const STREET_Z = [-27, 27, 81, TERA.z1 + 13];
const onTownStreet = (x, z, margin = 4) => STREET_X.some((v) => Math.abs(x - v) < margin)
  || STREET_Z.some((v) => Math.abs(z - v) < margin);
// 12/05 クラウドか（K168）：その点が建物・塀の当たり（四角・円・線は外の箱）の内か。m は兵の半径の余り
const inSolidRect = (rt, x, z, m = 0.5) => (rt.army?.solids || []).some((w) => {
  if (x < w.x0 - m || x > w.x1 + m || z < w.z0 - m || z > w.z1 + m) return false;
  if (w.struct && (!w.struct.alive || w.struct.opened)) return false;
  if (w.k === 'r') { const dx = x - w.x, dz = z - w.z; return Math.abs(dx * w.c - dz * w.s) < w.hw + m && Math.abs(dx * w.s + dz * w.c) < w.hd + m; }
  if (w.k === 'c') return Math.hypot(x - w.x, z - w.z) < w.r + m;
  return false;
});
// 12/05 クラウドか（K168 clip_probe 本能寺 500秒：通りの列の塀ぎわの端 x≈-27 が、表門の外の明智の置盾の列〔x-24.6・z37〜45.5／54.5〜63・solids の線〕の
//   寺の側に置かれ、兵が置盾の裏表を跨いで湧き、盾の列を越えて歩いた）：通りの真ん中 (fx,fz) からその点までが線の当たりを跨ぐか、線の m 内なら true
const segX2 = (ax, az, bx, bz, cx, cz, dx, dz) => {
  const d1 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d2 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
  const d3 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d4 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
  return d1 * d2 < 0 && d3 * d4 < 0;
};
const K1212AP = !(typeof location !== 'undefined' && /[?&]k1212ap=0(&|$)/.test(location.search));   // 12/12 クラウド本能寺の持ち主：一コマ二人ずつの手を組めた順に置く
const K1212KJ = !(typeof location !== 'undefined' && /[?&]k1212kj=0(&|$)/.test(location.search));   // 12/12 クラウドせ：森蘭丸と近習を一コマ二人ずつ
const K1212WV = !(typeof location !== 'undefined' && /[?&]k1212wv=0(&|$)/.test(location.search));   // 12/12 クラウドせ：門の段の四つの手を一コマ一手ずつ
const behindSeg = (rt, fx, fz, x, z, m = 0.6) => !(typeof location !== 'undefined' && location.search.includes('nok168tate')) && (rt.army?.solids || []).some((w) => {
  if (w.k !== 's' || w.struct && (!w.struct.alive || w.struct.opened)) return false;
  if (Math.max(x, fx) < w.x0 - m || Math.min(x, fx) > w.x1 + m || Math.max(z, fz) < w.z0 - m || Math.min(z, fz) > w.z1 + m) return false;
  if (segX2(w.ax, w.az, w.bx, w.bz, fx, fz, x, z)) return true;
  const ex = w.bx - w.ax, ez = w.bz - w.az, l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - w.ax) * ex + (z - w.az) * ez) / l2));
  return (x - w.ax - ex * t) ** 2 + (z - w.az - ez * t) ** 2 < m * m;
});
// 11/3 見比べ：本能寺は下京の町の真ん中の一町で、四方の通りの向かいも町屋（京都市「本能寺跡」・上杉本洛中洛外図の下京の町並み）。
// 前は東と北東にしか町屋が無く、西（油小路）・南（蛸薬師）・北（六角）の向かいが野原に見えた。
// 通りの向かい側に、通りへ向けて町屋を一列ずつ並べる（明智の備えは通りの上にいるので、その外）。町屋の作りは既存の束ね（描く回数を増やさない）。
function teraStreetRows(...a) { return drainSteps(teraStreetRowsK(...a)); }
function* teraStreetRowsK(W, batch) {
  const put = (x, z, rot, k) => hut(W, x, z, 7 + (k % 3), 5, rot, { ita: true, wall: k % 2 ? 0x6e5a40 : 0x7b6448, h: 2.3 + (k % 2) * 0.2, batch, cullHidden: !globalThis.__apx?.nocull });
  let k = 0;
  for (let z = TERA.z0 - 4; z <= TERA.z1 + 4; z += 9) put(TERA.x0 - 22.5, z, Math.PI / 2, k++);       // 油小路の西
  for (let x = TERA.x0 - 4; x <= TERA.x1 + 2; x += 9) if (Math.abs(x - HONNO_ATTACK.honjin.x) > 22) put(x, TERA.z1 + 29, Math.PI, k++);   // 蛸薬師の南（光秀の本陣の所は空ける）
  yield 1; for (let x = TERA.x0 - 4; x <= -78; x += 9) put(x, TERA.z0 - 27, 0, k++);                         // 六角の北
}
// 洛中は城下や農村に替えず、既存の町屋と宿坊を使う。
// 寺域の根拠：京都市「本能寺跡」。民の在所と避難路は町割りに沿う遊びのための推定。
// https://www2.city.kyoto.lg.jp/html/somu/rekishi/fm/ishibumi/html/na149.html
// 囲まれた門前と二条への戦闘路を避ける。僧だけは内塀の口と裏門の土橋を通る。
const PEOPLE_BANDS = [
  { x: 27, z: 81, kinds: ['townsman', 'merchant', 'woman', 'child', 'elder'],
    route: [{ x: 45, z: 81 }, { x: 81, z: 81 }, { x: 81, z: 172 }] },
  { x: 27, z: 27, kinds: ['merchant', 'farmer', 'townsman', 'woman'],
    route: [{ x: 45, z: 27 }, { x: 81, z: 27 }, { x: 81, z: 81 }, { x: 172, z: 81 }] },
  { x: 27, z: -6, mode: 'inside', kinds: ['townsman', 'woman', 'child', 'elder'],
    route: [{ x: 27, z: -27 }, { x: 81, z: -27 }, { x: 81, z: -100 }, { x: 81, z: -172 }] },
  { x: 81, z: -81, kinds: ['townsman', 'merchant', 'woman', 'child'],
    route: [{ x: 81, z: -100 }, { x: 81, z: -172 }] },
  { x: -44, z: 36, mode: 'inside', kinds: ['monk', 'monk', 'monk'],
    route: [{ x: -79, z: 37 }, { x: -79, z: 76 }, { x: -91, z: 79 }, { x: -140, z: 76 },
      { x: -148, z: 76 }, { x: -158, z: 76 }, { x: -164, z: 76 }, { x: -164, z: -172 }] },
];
import { jinkeiBuild, jinkeiPoint } from './jinkei.js';
import { lostCauseNote } from './battle_lost_cause.js';
import { bindWound } from './wounds.js';
import { timeslipField } from './timeslip_field.js';
import { goalsTick } from './hud_goals.js';
import { STAGES, stageNow } from './stages.js';
import { readCheckpoint } from './battle_checkpoint.js';
import { playTalk } from './talk_scene.js';
import { fireVolley } from './fire_volley.js';
import { streetLife, farAttackRest } from './honnoji/kakomi_life.js';   // K435・K452 通りの明智勢を立ち尽くさせない
import { playAutoTalk } from './auto_talk.js';
import { inViewSpot, inFrameSpot } from './spawn_sight.js';   // 12/19 k1219mn：見える所の詰まった備は移さない
import { evRemoveUnseen } from './b_ev6.js';   // 12/25 映っている兵は消さない（K1225EV）
// 11/22 K564（本能寺 iPhone 高 門の段302秒の描く回数 351・幟の束 noboriBatch 28）：この戦の幟は 3.8〜6.6 の五つの高さで作られ、
//   幟の束が高さ×布三形×家（桔梗・織田・永楽）に割れていた。形は一つの高さ（6）で作り、丈は組の縦の伸び縮みで写す（見た目の高さは今まで通り）
const nobori = (W, x, z, kind, h = 6) => { const o = noboriAt(W, x, z, kind, 6); o.scale.y *= h / 6; return o; };

// 備えごとの人数・細かな持ち場は復元値。総勢とは別に本物の兵を増やさない。
// 名の伝わらない持ち場に架空の将を置かず、旗と紋は既存の家の物で示す。
function sonaePlan(name, team, honjin, facing, rows) {
  const sn = Math.sin(facing), cs = Math.cos(facing);
  return { name, team, honjin, facing, sonae: rows.map(([id, role, general, soldiers, x, z, face, flag, mon, count = 0, w = 14, d = 8]) => ({
    id, role, general, soldiers, at: { right: (x - honjin.x) * cs - (z - honjin.z) * sn, front: (x - honjin.x) * sn + (z - honjin.z) * cs },
    facing: face, flag, mon, count, w, d, bindOnly: count === 0,
  })) };
}

// 作るのは準備時の軽い備えだけ。台本の近い兵・前進・退去を優先する。
// 各口の軽い兵は実兵へ替える在庫。画質を下げても寄せ手を減らさない。
function buildSonae(...a) { return drainSteps(buildSonaeK(...a)); }
function* buildSonaeK(rt, plans) {
  const hosts = [];
  for (const plan of plans) jinkeiBuild(rt, plan, (s, at) => {
    const h = rt.world.addDistantArmy({ ...at, w: s.w, d: s.d, count: s.count, facing: s.facing,
      team: plan.team, armor: plan.team ? 0x34302a : 0x2a2622, flagTex: flagTexture(s.flag), mon: s.mon,
      kind: 'mixed', general: s.general === '名は伝わらない' ? undefined : s.general, seed: 15810 + hosts.length });
    h.honnoRole = s.id;
    h.army.noWake = true;
    h.army.jinkeiGuard = true;
    hosts.push(h);
    return h;
  });
  return hosts;
}

// 信長公記の明智勢一万余と信長の僅かな供。各口の将・人数は復元であり確定した布陣図ではない。
// 斎藤利三・明智秀満は明智の家中の備えとして配る。桔梗は明智方の共通旗。
// 11/6 布陣の照らし：光秀の本陣は蛸薬師の築地から十六歩の所にあり、寺に近すぎた。光秀は寺の外の後方にいて自ら斬り込まない（battle_refs）。
//   丹波から桂川を越えて来た西南（油小路と蛸薬師の辻の外）へ退け、御殿の上様から百歩余り離す。
const HONNO_ATTACK = sonaePlan('寺を囲む備え', 1, { x: -195, z: 140 }, Math.PI * 0.75, [
  ['honjin', '本陣', '明智光秀', 5000, -195, 140, Math.PI * 0.75, 'akechi', 'akechi', 60, 38, 14],   // 11/1：表門の外の大軍と庭の乱戦を足した分、表門から見えない西の本陣と裏門の封鎖を減らす（描く人数を保つ）
  ['north', '北の脇門への寄せ', '明智光秀の配下', 1500, -61, TERA.z0 - 16, 0, 'akechi', 'akechi', 120, 44, 10],
  ['west', '西の裏門の封鎖', '明智秀満', 2000, TERA.x0 - 9, 67, Math.PI / 2, 'akechi', 'akechi', 90, 10, 56],
  ['south', '南の勝手口の封鎖', '明智光秀の配下', 1500, -54, 117, Math.PI, 'akechi', 'akechi', 140, 44, 12],
  // 11/6 critic60：表門の段で先手と控えを使い切り、本堂の段の五十秒は寄せ手が一人も来なかった。表の二備えを厚くする（軽い兵）
  // 11/13 クラウドし（K281）：先手の備えは x-24.5 で奥行き32が築地の内へ七十八人はみ出し（寺の庭に明智が立つ）、外の兵が引けず、門の波が北の備えから九十歩回って来ていた。築地の外の通りへ出す
  ['east', '表門への先手', '斎藤利三', 2000, -8, 72, -Math.PI / 2, 'akechi', 'akechi', 150, 8, 32],
  ['reserve', '表門の控え', '明智光秀の配下', 1000, -14, 44, -Math.PI / 2, 'akechi', 'akechi', 170, 14, 16],
]);
// 供百人ほどを復元の目安にする。公記は上洛の小姓を二、三十人と記す。
// 信長と小姓は小袖のまま。旗は寺の置き旗を指し、各人に背旗を付けない。
const HONNO_DEFEND = sonaePlan('御殿と門の守り', 0, PT.nbRoom, Math.PI / 2, [
  ['nbG', '御殿の奥', '織田信長', 1, PT.nbRoom.x, PT.nbRoom.z, Math.PI / 2, 'oda', 'oda'],
  ['kosho', '控えの間', '森蘭丸・森坊丸・森力丸', 29, PT.hikae.x, PT.hikae.z, Math.PI / 2, 'oda', 'oda'],
  ['uma', '表門と庭の馬廻', '名は伝わらない', 70, PT.gateIn.x - 2, PT.gateIn.z, Math.PI / 2, 'oda', 'oda'],
]);

const ODA = { flag: 'oda' };
const AKECHI = { flag: 'akechi', armor: 0x24221f, lace: 0x2e2c2a, cloth: 0x4c5468, skin: 0xb88966 };   // 12/28 kaito の手本：黒い胴に青鼠の小袖と陣笠   // 11/8 critic60 四3：明智勢の具足と布を青から黒へ
// 公記の「六月二日早天」、言経卿記の卯刻に合わせ、月夜でなく明け方の薄明。
// 空の色・雲量・風向は推定。東北東（東は+x、北は-z）の低い光で、初夏の朝を示す。
// https://akechikai.or.jp/siryo_nenpyo/mitsuhide_after/
// 10/30 採点：昼の青空に見えた。卯刻の前の暗い藍の空に、東の低い所だけが白み始める色へ下げる。
// 日はまだ地平の下（低い白みの光だけ）。地の照り返しは寺の炎の橙に寄せる。
// 11/02 門の軒下・塀の陰が黒く潰れた（カメラは日の陰の側を見る）：空の光の青みを抜き、寺の火の橙の照り返しを強めて hI を上げる。
const HONNO_DAWN = { ...DAWN, sky: 0x4a5272, fog: 0x585d78, top: 0x222a48,
  sun: 0xf0d0b0, hs: 0x9a9aac, hg: 0x7a5840, sunI: 0.95, hI: 2.1, glow: 0.42, dir: [1, 0.48, -0.3] }; // 11/16 クラウドし：日が地平すれすれ（高さ約6度）で、立てた槍・幟の影が十数mの黒い棒になって庭を埋めた（gate4 中ほど）。白みの光の高さを約24度へ上げ、影を背丈の二倍ほどに収める // 10/31 明け方の低い日を少し強く・高く。白砂の照り返しは抑え、兵の顔と胴を日の側で読む。11/1 点付け「暗くて見えない」：日と空の光を一割ずつ上げる
// 共通の色調で霧が昼の灰へ寄るのを戻し、雲を暗い夜明け前の雲にする。applyLook の後に呼ぶ。
function honnoPreDawn(rt) {
  const W = rt.world, U = W.skyMat.uniforms;
  W.scene.fog.color.set(HONNO_DAWN.fog); U.bottom.value.set(0x62647a);
  U.glow.value.set(0x626b86); // 日の出前の地平は青白くし、寺の火だけを橙にする。
  if (U.cloudDark) U.cloudDark.value = 0.62;
  W.noMoon = true;   // 天正十年六月一日の夜は新月（sengoku_itto_03 答え5）。夜明け前の空に月を出さない
  W.setSkyPhoto?.('night'); // 夜の指定を夕焼けの写真で上書きしない。足元の明るさは既存の夜の持ち上げで保つ。
  W.updateEnv?.();
}

// 11/21 K564：小さな景物（井戸・木戸）は材質ごとに一つの形へまとめ、描く回数を減らす（見た目は同じ。当たりは取らない軽い物だけ）
function mergeByMaterial(g) {
  g.updateMatrixWorld(true);
  const by = new Map();
  for (const o of g.children) { if (!o.isMesh || Array.isArray(o.material) || o.children.length) continue; let L = by.get(o.material); if (!L) by.set(o.material, L = []); L.push(o); }
  for (const [mat, L] of by) {
    if (L.length < 2) continue;
    const geos = L.map((o) => { o.updateMatrix(); const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); q.applyMatrix4(o.matrix); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') q.deleteAttribute(k); return q; });
    const m = mergeGeometries(geos); if (!m) continue;
    for (const o of L) g.remove(o);
    const one = new THREE.Mesh(m, mat); one.castShadow = true; g.add(one);
  }
  return g;
}
// 井戸・木戸（蛸薬師通り一帯の細い路地の雰囲気。町家の合間に少しだけ。軽い形で当たりは取らない）
function well(W, x, z) {
  const y = W.heightAt(x, z), g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x7e7a70, roughness: 0.95 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a4230, roughness: 0.9 });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.65, 0.5, 10), stone); ring.position.y = 0.25; g.add(ring);
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 6), wood); p.position.set(sx * 0.6, 0.95, 0); g.add(p); }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.5, 4), wood); roof.position.y = 1.7; roof.rotation.y = Math.PI / 4; g.add(roof);
  g.position.set(x, y, z); g.traverse((o) => { o.castShadow = true; });
  return mergeByMaterial(g);
}
function kido(W, x, z, rot = 0) {
  const y = W.heightAt(x, z), g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0x4a3a28, roughness: 0.9 });
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.18), m); p.position.set(sx * 1.1, 1.1, 0); g.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 0.18), m); top.position.y = 2.15; g.add(top);
  // 町の木戸を柱だけの枠にしない。通りの口を空け、開いた板戸と両脇の板塀を残す。
  const board = new THREE.MeshStandardMaterial({ color: 0x66513b, roughness: 0.95 });
  const leafGeo = new THREE.BoxGeometry(0.07, 1.9, 1.02);
  const fenceGeo = new THREE.BoxGeometry(2, 1.8, 0.08);
  for (const sx of [-1, 1]) {
    const leaf = new THREE.Mesh(leafGeo, board); leaf.position.set(sx * 1.05, 0.95, 0.5); g.add(leaf);
    const fence = new THREE.Mesh(fenceGeo, board); fence.position.set(sx * 2.18, 0.9, 0); g.add(fence);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.09, 0.8), board); roof.position.y = 2.3; g.add(roof);
  // 12/06 クラウドか（K168 collide_audit 本能寺 疑い11 の全部が木戸の両脇の板塀・開いた板戸）：見た目だけで当たりが無く、
  // 兵も本人も板塀を素通りしていた。板塀と板戸に細い当たりを足す（口の 2.1m は空けたまま・?nok168kido で前）
  if (!(typeof location !== 'undefined' && location.search.includes('nok168kido'))) {
    const c = Math.cos(rot), s = Math.sin(rot), wx = (lx, lz) => x + lx * c + lz * s, wz = (lx, lz) => z - lx * s + lz * c;
    for (const sx of [-1, 1]) {
      solidSeg(wx(sx * 1.18, 0), wz(sx * 1.18, 0), wx(sx * 3.18, 0), wz(sx * 3.18, 0), 0.12);
      solidSeg(wx(sx * 1.05, 0), wz(sx * 1.05, 0), wx(sx * 1.05, 1.0), wz(sx * 1.05, 1.0), 0.1);
    }
  }
  g.position.set(x, y, z); g.rotation.y = rot; g.traverse((o) => { o.castShadow = true; });
  return mergeByMaterial(g);
}
// 京の外れの町木戸（上杉本洛中洛外図屏風の町の構えの木戸）：冠木に板葺きの小屋根、開いた二枚の板戸、両脇へ続く板塀。
// 11/6 critic60：柱二本の枠だけで、木戸にも町の境にも見えなかった
function machiKido(W, x, z) {
  const y = W.heightAt(x, z), g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0x3e3022, roughness: 0.92 });
  const board = new THREE.MeshStandardMaterial({ color: 0x5a4a38, roughness: 0.95 });
  const add = (geo, mat, px, py, pz, ry = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(px, py, pz); o.rotation.y = ry; g.add(o); return o; };
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.26, 3.2, 0.26), m, sx * 1.7, 1.6, 0);
  add(new THREE.BoxGeometry(4.4, 0.24, 0.3), m, 0, 2.9, 0);                       // 冠木
  const roof = add(new THREE.BoxGeometry(4.8, 0.08, 1.3), board, 0, 3.35, 0); roof.rotation.x = 0;
  for (const s of [-1, 1]) { const r = add(new THREE.BoxGeometry(4.8, 0.07, 0.75), board, 0, 3.28, s * 0.33); r.rotation.x = s * 0.32; }
  // 開いた板戸（内へ開く）
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.06, 2.4, 1.55), board, sx * 1.6, 1.25, 0.8);
  // 両脇の板塀（町の境）
  // 11/8 critic60 八1：野原の柱二本の枠に見えた。板塀を左右へ二十歩ずつ延ばし、町の境の線にする
  for (const sx of [-1, 1]) {
    add(new THREE.BoxGeometry(19, 2.1, 0.08), board, sx * 11.3, 1.05, 0);
    for (let i = 0; i < 10; i++) add(new THREE.BoxGeometry(0.14, 2.3, 0.14), m, sx * (2.4 + i * 2.1), 1.15, 0.08);
  }
  g.position.set(x, y, z); g.traverse((o) => { o.castShadow = true; });
  return mergeByMaterial(g);
}

function height(x, z) {
  // 洛中の数百メートルに山を盛らない。遠山はこの戦場の外にある。
  return 0.08 * Math.sin(x * 0.025) * Math.cos(z * 0.025);
}

// 四角の囲い（門の口を一つ空ける）。side：'e'|'w'|'n'|'s'
// batch を渡すと、築地塀の区画ごとの形を材質別に積むだけにして（描画は呼び手の finalizeKitBatch で一括）、
// 寺・御所二つ分の塀（区画数が多い）の描く回数を減らす
function compound(rt, c, gateSide, gw = 7, batch = null) {
  const { x, z, h } = c;
  const E = [[x + h, z + h], [x + h, z - h]], Wl = [[x - h, z - h], [x - h, z + h]], N = [[x + h, z - h], [x - h, z - h]], S = [[x - h, z + h], [x + h, z + h]];
  const sides = { e: E, w: Wl, n: N, s: S };
  const out = [];
  const wo = { team: 0, hp: 1e9, name: '築地塀', segLen: 6, mesh: tsuiji, meshOpt: { kawara: true, ...(batch ? { batch } : {}) } };
  for (const [k, [[ax, az], [bx, bz]]] of Object.entries(sides)) {
    if (k === gateSide || k === c.back) {
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      const g2 = (k === gateSide ? gw : 4) / 2;
      out.push(...wallLine(rt, [[ax, az], [mx - ux * g2, mz - uz * g2]], wo));
      out.push(...wallLine(rt, [[mx + ux * g2, mz + uz * g2], [bx, bz]], wo));
    } else out.push(...wallLine(rt, [[ax, az], [bx, bz]], wo));
  }
  for (const s of out) { s.noTarget = true; s.wall = true; s.h = 2.6; }
  return out;
}

// フロイス『日本史』の本能寺の記事と、1582年11月5日付年報のカリオンの報告。
// 近くの教会で銃声と火の手を知った話を使う。フロイス自身は現場にいない。
// 本文の紹介：https://nihonsizatugaku.net/senkyousi-honnouzinohen/
// 伝聞の確認：https://kutsukake.nichibun.ac.jp/obunsiryo/essay/20240807/
// 教会の寸法・細かな位置・十字架の置き方は推定。日本の家の形を借り、道と戦の持ち場を空ける。
const CHURCH = { x: 12, z: 100 };
const CROSS_GEO = new THREE.BoxGeometry(1, 1, 1);
function buildNearbyChurch(rt, batch) {
  const W = rt.world, { x, z } = CHURCH;
  hut(W, x, z, 8, 7, 0, { h: 3.8, wall: 0xb8ac90, roof: 0x49423a, batch });
  const wood = castleMat('wood'), y = W.heightAt(x, z) + 6.2;
  for (const [w, h, dy] of [[0.16, 1.6, 0], [0.95, 0.16, 0.3]]) {
    const m = new THREE.Mesh(CROSS_GEO, wood);
    m.scale.set(w, h, 0.16); m.position.set(x, y + dy, z); m.castShadow = true;
    rt.scene.add(m);
  }
  rt.addInteract('churchWitness', { x, z: z + 5 }, '見る　近くの教会', () => {
    honnoSay(rt, '足軽', '南蛮寺じゃ。鐘の音まで、銃声に消される', 3);
  }, { r: 3 });
}

// ---------------- 足軽の流れ：本能寺の内で、信長と共に戦う（docs/honnoji-1582-spec.md） ----------------
// 自分は御殿に詰める近習寄りの足軽。信長（甲冑なし・白い小袖・帯刀）のすぐそばで、門前→本堂→御殿の奥へ退きながら戦い、
// 退路を開いて信長を奥へ移す。最後は史実どおり本能寺は落ち、信長の命で裏門から落ちて二条御所（信忠）へ走る（第二幕）。
// P1 静かな寺 → P2 異変 → P3 門前防衛 → P4 本堂へ退く → P5 信長と共闘 → P6 別棟へ移る → P7 最終防衛 → P8 終局 → 二条御所
// 火は段で進む（1 表の宿坊 → 2 回廊 → 3 煙 → 4 本堂・宿坊（道が塞がる）→ 5 見通しが悪い → 6 御殿の広間（守る所が狭まる））
// 明智は入口ごとの隊で時間差に来る。築地の外に並ぶ兵を実兵へ替え、門・破れた塀・勝手口から入る
const IN = {
  // 最後尾まで門を抜けてから横に開く。門のすぐ内で止めると後列が築地に残る。
  main: [[-22, 50], [-28, 50], [-34, 50], [-42, 50]],
  side: [[GATES.side.x, GATES.side.z - 9], [GATES.side.x, GATES.side.z - 1], [GATES.side.x, GATES.side.z + 5]],
  climb: [[CLIMB.x, CLIMB.z - 9], [CLIMB.x, CLIMB.z - 1], [CLIMB.x, CLIMB.z + 5]],
  ura: [[GATES.ura.x - 11, GATES.ura.z], [GATES.ura.x - 1, GATES.ura.z], [GATES.ura.x + 3.5, GATES.ura.z]],
  katte: [[-47, 113], [-47, 104], [-47, 99]],
};
const HONDO_IN = { x: -51.5, z: 46 };       // 本堂の外陣
const K368NB_OFF = typeof location !== 'undefined' && /[?&]nok368nb(&|=|$)/.test(location.search);   // 12/23 K368：上様の北の壁の外からの戻りを前に戻す旗
// 持ち場が本堂の内（x<-47・z>41）で、上様が本堂の北の壁（z40）の外か東の縁（x-44.6）の外に居る＝真っ直ぐ戻ると壁・角に当たる所
// 12/24 直し2：?try=1 の時だけ効かせる（globalThis.__k71off('k368nb')）。mini の重さの関所で ✕ なら ?nok368nb か k368nb=0 で切る
let k368v; const k368On = () => (k368v ??= !K368NB_OFF && !(globalThis.__k71off?.('k368nb') ?? true));
const k368Out = (P, A) => k368On() && A && A.x < -47 && A.z > 41 && P.x > -62 && P.x < -36 && P.z > 26 && P.z < 52 && (P.z < 40.3 || P.x > -44.6);
const HONDO_FRONT = { x: -45.6, z: 46 };    // 本堂の東の縁
const HONDO_LOOK = { x: -51, z: 46, y: 4.6 }; // 本堂の東の軒先（庭から見上げる点）
// 開戦の視点の注視点：乱戦の向こう側。見下ろしは浅く（六度ほど）、高い視点から斬り合いが画面の真ん中に来る。
// 深く見下ろすと、共通の壁よけが下の段の視線を地面にかかったと数えて、肩口へ引き戻した（10/31）。
function courtLook(u, dx, dz, L, out, cam) {
  const k = Math.max(1, 7 / L), x = u.pos.x + dx * k, z = u.pos.z + dz * k;
  return out.set(x, cam.y - Math.hypot(x - cam.x, z - cam.z) * .1, z);
}
// 本堂から御殿へ移る道。出火した持ち場から出る区間は残すが、火元への再入場は避ける。
// 棟の向きに合わせて線分全体を調べる。中心に近い一点だけでは回廊の端の火を見落とす。
function routeBurning(T, pts) {
  for (const r of T.G.recs) {
    if (r.state < 1) continue;
    const c = Math.cos(r.rot || 0), s = Math.sin(r.rot || 0), w = r.w / 2 + 1, d = r.d / 2 + 1;
    const x0 = pts[0][0] - r.x, z0 = pts[0][1] - r.z;
    let leaving = Math.abs(x0 * c - z0 * s) < w && Math.abs(x0 * s + z0 * c) < d;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], ax = a[0] - r.x, az = a[1] - r.z, bx = b[0] - r.x, bz = b[1] - r.z;
      const x = ax * c - az * s, z = ax * s + az * c;
      const ex = bx * c - bz * s, ez = bx * s + bz * c;
      if (leaving) { leaving = Math.abs(ex) < w && Math.abs(ez) < d; continue; }
      const dx = ex - x, dz = ez - z;
      let lo = 0, hi = 1;
      if (Math.abs(dx) < 1e-8) { if (Math.abs(x) > w) continue; }
      else { const t0 = (-w - x) / dx, t1 = (w - x) / dx; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1)); }
      if (Math.abs(dz) < 1e-8) { if (Math.abs(z) > d) continue; }
      else { const t0 = (-d - z) / dz, t1 = (d - z) / dz; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1)); }
      // 出口の縁に触れるだけなら戻ったことにはしない。
      if (hi > lo && hi > 1e-6 && lo < 1 - 1e-6) return true;
    }
  }
  return false;
}
// 回廊の角（-45〜-46.3, 75.7〜77）は柱が四隅に立つ。(-52,77.5) から (-45.5,77) へまっすぐ引くと南の回廊の西の柱 (-46.3,77) をかすめ、
//   上様の道の検め（patrolClear）が先の点を見通せず、上様が (-52,77.5) に九十秒立ち止まった（11/11 クラウドさ act bot）。柱の間を通す二点。
//   同じ訳で (-45,64)→(-44,54) も東の柱 (-43.7,54.7) をかすめたので、その点は -44.6 に。
const KAIRO_CORNER = [[-48.4, 76.35], [-45.7, 76.35]];
const MOVES = {
  watari: { name: '渡り廊下を行く', note: '近い。ただ火が本堂から移りやすい', burn: ['watari'], pts: [[-55, 47], [-56, 49], [-56.9, 49.3], [-57.4, 50.6], [-61.5, 50.6], [-62.35, 50.2], [-62.4, 47.2], [-63.8, 46], [-66, 47], [-68, 51], [-68, 70], [-68, 79], [-68, 80.6], [-68, 82.2], [-67, 82.2], [-67, 85], [-67, 89], [-61, 89]] },
  niwa: { name: '中庭を突っ切る', note: '開けていて速い。ただ鉄砲に撃たれやすい', burn: ['kairo2'], pts: [[-50, 49], [-50, 51], [-50, 54], [-51, 66], [-52, 75], [-52, 80], [-52, 82.2], [-54, 82.2], [-54, 85], [-54, 89], [-61, 89]] },
  // 裏手：本堂の北壁（z=40）は外陣側の戸口から抜ける。内陣境の端柱へ向かわない。
  urate: { name: '裏手を回る', note: '遠回り。細い道で、少しずつしか来られない', burn: [], pts: [[-52, 44], [-53.5, 42], [-53.5, 38.5], [-62, 37], [-70, 38], [-70.5, 50], [-70.5, 70], [-70.5, 79], [-71, 80.6], [-71, 82.2], [-70.6, 82.2], [-70.6, 86.6], [-68, 86.6], [-67, 89], [-61, 89]] },
  shukubo: { name: '宿坊を抜ける', note: '狭い部屋を抜ける。火が迫っている', burn: ['shukuboA'], pts: [[-48, 46], [-44, 50], [-40, 58], [-35.5, 64.5], [-35.5, 68.5], [-38.5, 70], [-41, 70], [-44, 71.5], [-46.5, 80], [-47.5, 88], [-50.5, 88], [-55, 89]] },
  kairo: { name: '回廊を行く', note: '屋根があり守りやすい。詰まりやすい', burn: ['kairo1', 'kairo2'], pts: [[-48, 49.4], [-45.5, 53], [-45, 58], [-45, 70], ...[...KAIRO_CORNER].reverse(), [-52, 77.5], [-52, 80], [-52, 82.2], [-54, 82.2], [-54, 85], [-54, 89], [-61, 89]] },
};
// 御殿の西の口から裏門の土橋へ。案内と自動の歩き手で同じ道を使う。
// 11/18 持ち主 クラウド（長さ・描かずの足取り）：裏門の口 (-151,75) まで来た本人が、門の外の一点（九歩先・見張りの組の前）に
//   届かず門の内を十八秒行き来した。門の口を抜けた所で落ちのびたと見る。
// 11/21 クラウド（K582 の関所・act bot 1080秒の刻限負け）：門の口 (-150,77) に着いても x<-150.5 を半歩外れ、門の外の備に押されて六十秒さまよった。
//   門の口の内（敷居から二歩・門の幅の内）に入れば潜った事に数える。
const uraPassed = (p) => Math.hypot(p.x - PT.uraOut.x, p.z - PT.uraOut.z) < 6 || (p.x < GATES.ura.x + 2 && Math.abs(p.z - GATES.ura.z) < 4);
// 11/28 クラウド 本能寺の持ち主（K582・act bot 1218：落ちる段の下知の前に本人が裏門の北から寺の外 (-165,111) へ出たのに、fallen が裏門の口の近さだけを見て幕を移さず、
//   本人は見張りの印を追って寺の内へ戻り、落ちる段が三百二十秒かかった）：西の築地の外、または北の築地の外（西の半分）へ出ていれば落ちのびたと数える。
const escOut = (p) => uraPassed(p) || p.x < TERA.x0 - 1.5 || (p.z > TERA.z1 + 1.5 && p.x < -100);
// K1756-72（表門を守るのに門がほとんど写らない）：戸口の先の柱 (-51.5,78.3) に、x=-52 の道の点が九センチ掛かって「通れない」と数え、
//   行き先の印が戸口の手前へ戻り続けて表門へ出られなかった（描く遊び手で 205〜300秒の九十五秒）。戸口の二点だけを柱から離す。?k1756b1=0 で前
const HONNO_DOOR_X = /[?&]k1756b1=0(&|$)/.test(globalThis.location?.search || '') ? -52 : -52.25;
const HONNO_ESCAPE_PATHS = {
  h8: [[-61, 89], [-65, 89], [-70, 89.3], [-73, 89.3], [-75.5, 89.3], [-75.5, 79], [PT.ura.x, 79], [PT.ura.x, 76], [GATES.ura.x, 76], [PT.uraOut.x, 76]],
  h8n: [[-71, 81.7], [-71, 79.4], [-75.5, 79], [PT.ura.x, 79], [PT.ura.x, 76], [GATES.ura.x, 76], [PT.uraOut.x, 76]],
  // 11/19 クラウドさ（【難】K380 終局の残り①：最後の防衛（saigo）で命が細り本堂の側まで下がった本人に、p8 の道が御殿の居室の口 (-61,89) から始まり、
  //   印は見通しの無い (-61,89) と (-75.5,79) を行き来し、act bot は本堂の辺りで五百秒迷った）：本堂の側からは、燃える渡り廊下（p8 で火が付く）を通らず、
  //   中庭を北へ上がり御殿の南の口 (-52,82.2) から広間を抜けて居室の口へ出る（本堂へ退く時の中庭の道 HONDO_BOT_NIWA・GOTEN を逆にたどる）
  h8s: [[-51.5, 46], [-50, 49], [-50, 51], [-50, 54], [-51, 66], [HONNO_DOOR_X, 75], [HONNO_DOOR_X, 77.5], [HONNO_DOOR_X, 80], [-52, 82.2], [-54, 82.2], [-54, 85], [-54, 89],
    [-61, 89], [-65, 89], [-70, 89.3], [-73, 89.3], [-75.5, 89.3], [-75.5, 79], [PT.ura.x, 79], [PT.ura.x, 76], [GATES.ura.x, 76], [PT.uraOut.x, 76]],
};
// 御殿の口（最終防衛で明智が入ってくる所）
const GOTEN_IN = {
  north: [[-52, 72], [HONNO_DOOR_X, 80], [-52, 82.2], [-54, 86]],
  east: [[-44, 88], [-48, 88], [-50.5, 88], [-53, 88.5]],
  south: [[-61, 101], [-61, 96.5], [-61, 93]],
  west: [[-76, 86], [-75, 89.3], [-72, 89.3], [-70, 90]],
};
// 移る間（D）は寄せ手と斬り結ばず、奥へ急ぐ（間合い 5 だと堂の口で斬り合ったまま動けず、渡りの口が火で塞がった）。
const NBK = { A: 1.6, B: 4, C: 7.5, D: 1.8, E: 5.5 };   // 信長の間合い（状態ごと）
// 居室から控えの間の襖、北の廊下、回廊の順に出る。門へ直進すると御殿の壁に残る。
// 見回りも出口と曲がり角を順に通す。御殿の壁越しに表門へ直進させない。
// 寝込みを襲われる始まり：御殿の廊下（控えの間の前）から、廊下を東へ抜け、回廊を通って表門へ走る。
// 回廊の南の端は柱（-43.7, 52.5）の外を回る。(-45,54) から門へ斜めに切ると柱に掛かり、印が足元に残って止まった（11/11 クラウドさ）。
const PATROL_PATH = [[PT.start.x, 82.2], [-52, 82.2], [HONNO_DOOR_X, 80], [HONNO_DOOR_X, 77.5], ...KAIRO_CORNER, [-45, 54], [-44.8, 51.3], [-40, 50], [PT.gateIn.x, PT.gateIn.z], [GATES.main.x - 1.5, GATES.main.z]];
// 門へ着く前に退却の下知が出ても、御殿の出口と回廊を通って本堂の東の口へ向かう。
const HONDO_RETREAT_PATH = [...PATROL_PATH.slice(0, 7), [-42, 50], [-45.5, 46], [-48.5, 46], [HONDO_IN.x, HONDO_IN.z]];
// 書院の各間へ押し戻された人も、襖の開口へ寄ってから北の廊下へ出る。
// 廊下だけの道では、部屋の隅から合流できず、古い印が壁の向こうに残る。
const HONDO_ROOM_PATHS = [-54, -62, -67, -70.6].map((x) => [
  [x, 89], [x, 86.6], [x, 82.2], ...HONDO_RETREAT_PATH.slice(1),
]);
// 静かな夜明け前に表門の内から上様（御殿）へ戻る道：見回りの道を逆にたどる
// 道（角の並び）の上で、今いる所に一番近い角より先にあり、六歩より遠く、見通せる一番先の角。無ければ次の角
//   （足元の一歩先にピンを立てると、共通の印は「着いた」と見て消す）
function honAhead(rt, pts) {
  const F = rt.flags;   // 壁の検査は重いので、四分の一秒に一度だけ選び直す
  if (F.aheadPts === pts && rt.t < F.aheadT) return F.aheadRes;
  F.aheadPts = pts; F.aheadT = rt.t + .25;
  return (F.aheadRes = honAheadScan(rt, pts));
}
function honAheadScan(rt, pts) {
  const me = rt.player.u.pos;
  let k = 0, kd = Infinity;
  for (let i = 0; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - me.x, pts[i][1] - me.z); if (d < kd) { kd = d; k = i; } }
  for (let i = pts.length - 1; i > k; i--) {
    const [x, z] = pts[i];
    if (Math.hypot(x - me.x, z - me.z) > 6.1 && patrolClear(rt, x, z)) return pts[i];
  }
  if (k + 1 >= pts.length) return null;
  // 次の角が近すぎる時は、同じ向きのまま六歩半先へ延ばす（向きは変えず、消えないように）
  const [x, z] = pts[k + 1], d = Math.hypot(x - me.x, z - me.z);
  if (d >= 6.5 || d < 0.01) return pts[k + 1];
  const o = rt.flags.aheadFar || (rt.flags.aheadFar = [0, 0]);
  o[0] = me.x + (x - me.x) * 6.5 / d; o[1] = me.z + (z - me.z) * 6.5 / d;
  return o;
}
const QUIET_PATH = [...PATROL_PATH].reverse();
const PATROL_ROOM_PATHS = [-54, -62, -67, -70.6].map((x) => [
  [x, 89], [x, 86.6], [x, 82.2], ...PATROL_PATH.slice(1),
]);
// 足軽は表門の内側から見回る。回廊の遠回りで、最初の寄せ手とすれ違わせない。
// 始まりは回廊の東の表庭（屋根の外）。廊下の中では視点が柱と梁に囲まれ、黒い額縁に見えた（10/28）。
// 背の側も庭なので、肩越しの視点が外から境内と表門の方を見渡す。道案内は道の途中から合流する（pathGuide）。
// 10/31 kaito：持ち場は本堂を背にした表庭。開戦の向きは表門（明智が攻め寄せる方）。
const PATROL_START = { x: -40.5, z: 50.8, heading: Math.PI / 2 };
// 表門の口の外（通り）。開戦の視点は本人の後ろ（本堂の側）からここを見る。押し入る明智勢と迎える近習が画面の正面。
const GATE_LOOK = { x: -27, z: 50 };
// 開いた表門を抜けた少人数が、門の内側の持ち場へ寄せる。
// 外の備えから先鋒を替える。塀・宿坊・回廊の柱を横切らず、三〜七歩でぶつかる。
const PATROL_SKIRMISH = [[GATES.main.x - 2, GATES.main.z], [PT.gateIn.x, PT.gateIn.z], [-40, 50]];
// 少数の先手だけが回廊を奥へ進む。門内で全員を待たせ、廊下を歩く本人とすれ違わせない。
// 10/31：持ち場を表庭に移したので、先鋒は回廊の奥へ進めず、門の内の本人へ寄せる（PATROL_SKIRMISH）。

// 人の幅を含めて壁・柱・建物を確かめる。道案内だけ半秒ごとに使う。
function pointSegDistance(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}
const patrolSolidBuf = [];
// 12/01 K738 stall_kick 係 iMac（本能寺 alloc_prof で patrolSolids・patrolClear 30コマ 4.9MB）：length=0 で中の置き場を捨てて push で作り直し、
//   呼ぶ度に升の拾いの関数も作っていた。入れ物は捨てずに頭から上書きし、数は戻り値で返す（読む側は番号で読む。同じ順・同じ答え）
let patrolSO = null, patrolN = 0;
const patrolPick = (i) => { patrolSolidBuf[patrolN++] = patrolSO[i]; };
function patrolSolids(rt, ax, az, bx, bz) {
  const A = rt.army, SO = A.solids || [], out = patrolSolidBuf;
  patrolN = 0;
  if (!SO.length) return 0;
  const WG = A.solidCollision || (A.solidCollision = new CollisionGrid());
  WG.update(SO, A.time, false);
  const M = 3;
  patrolSO = SO;
  const ok = WG.forBox(Math.min(ax, bx) - M, Math.min(az, bz) - M, Math.max(ax, bx) + M, Math.max(az, bz) + M, patrolPick);
  patrolSO = null;
  if (!ok) { patrolN = 0; for (let i = 0; i < SO.length; i++) out[patrolN++] = SO[i]; return patrolN; }
  let FR = A._honnoFreeSolids;
  if (!FR || FR.list !== SO || FR.n !== SO.length) {
    FR = A._honnoFreeSolids = { list: SO, n: SO.length, ids: [] };
    for (let i = 0; i < SO.length; i++) if (!Number.isFinite(SO[i].x0 + SO[i].x1 + SO[i].z0 + SO[i].z1)) FR.ids.push(i);
  }
  for (let k = 0; k < FR.ids.length; k++) out[patrolN++] = SO[FR.ids[k]];
  return patrolN;
}
const K1212PC = !(typeof location !== 'undefined' && /[?&]k1212pc=0(&|$)/.test(location.search));
const patrolNearBuf = [];
(globalThis.__f18leakHooks ||= []).push(() => { if (F84DOM) patrolNearBuf.length = 0; });   // 12/28 F84 ?f84dom=1：戦を出る時に空ける（使い回しの並びが前の戦の障害物→InstancedMesh→onBeforeShadow の閉じ込め→World→戦を題でも次の戦でも掴んでいた）
function patrolStepHit(NB, nn, px, pz) {
  for (let k = 0; k < nn; k++) {
    const w = NB[k], r = w.naka != null ? 0.3 : 0.45;
    if (px < w.x0 - r || px > w.x1 + r || pz < w.z0 - r || pz > w.z1 + r) continue;
    if (w.k === 'r') {
      const dx = px - w.x, dz = pz - w.z, lx = dx * w.c - dz * w.s, lz = dx * w.s + dz * w.c;
      if (Math.hypot(lx - Math.max(-w.hw, Math.min(w.hw, lx)), lz - Math.max(-w.hd, Math.min(w.hd, lz))) < r) return true;
    } else if (w.k === 'c') {
      if (Math.hypot(px - w.x, pz - w.z) < w.r + r) return true;
    } else {
      const dx = w.bx - w.ax, dz = w.bz - w.az;
      const a = Math.max(0, Math.min(1, ((px - w.ax) * dx + (pz - w.az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(px - w.ax - dx * a, pz - w.az - dz * a) < w.r + r) return true;
    }
  }
  return false;
}
function patrolClear(rt, x, z, from = null) {
  const p = from || rt.player.u.pos, q = rt.flags.patrolProbe || (rt.flags.patrolProbe = { x: 0, y: 0, z: 0 });
  q.x = x; q.z = z; q.y = p.y;
  if (rt.army.wallBetween(p, -1, q)) return false;
  // 11/18 夜50-10（連絡帳 k365-cloud-12 の頼み・重さ）：兵ごとに全部の壁をなめていた。兵の当たりと同じ升（solidCollision）で道の囲み＋三 m の物だけ見る
  //   （升に入らない囲みの無い物は前どおり全部見る。当たりの式は同じ）
  const SL = patrolSolidBuf, SN = patrolSolids(rt, p.x, p.z, x, z);
  // 点を刻む検査だけでは、襖の端を斜めにかすめる道を見落とす。
  // 壁の線分は体の幅を足して、道全体との最短距離を調べる。
  for (let k = 0; k < SN; k++) {
    const w = SL[k];
    if (w.k !== 's' || (w.struct && (!w.struct.alive || w.struct.opened)) ||
        (w.yTop != null && p.y >= w.yTop - 0.05) || (w.yBot != null && p.y + (w.bodyOverlap ? 1.7 : 0) < w.yBot)) continue;
    const r = w.r + (w.naka != null ? 0.3 : 0.45);
    if (Math.max(p.x, x) < w.x0 - r || Math.min(p.x, x) > w.x1 + r ||
        Math.max(p.z, z) < w.z0 - r || Math.min(p.z, z) > w.z1 + r) continue;
    const dx = x - p.x, dz = z - p.z, wx = w.bx - w.ax, wz = w.bz - w.az;
    const along = Math.max(0, Math.min(1, ((p.x - w.ax) * wx + (p.z - w.az) * wz) / (wx * wx + wz * wz || 1)));
    const nx = p.x - w.ax - wx * along, nz = p.z - w.az - wz * along;
    // 押し合いで壁際へ寄った人には、壁から離れる道を残す。
    if (Math.hypot(nx, nz) < r && nx * dx + nz * dz > 1e-8) continue;
    const det = dx * wz - dz * wx;
    if (Math.abs(det) > 1e-8) {
      const ax = w.ax - p.x, az = w.az - p.z, t = (ax * wz - az * wx) / det, u = (ax * dz - az * dx) / det;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return false;
    }
    if (Math.min(pointSegDistance(x, z, w.ax, w.az, w.bx, w.bz), pointSegDistance(p.x, p.z, w.ax, w.az, w.bx, w.bz),
      pointSegDistance(w.ax, w.az, p.x, p.z, x, z), pointSegDistance(w.bx, w.bz, p.x, p.z, x, z)) < r) return false;
  }
  const steps = Math.max(1, Math.ceil(Math.hypot(x - p.x, z - p.z) / 0.25));
  if (K1212PC) {
    // 12/12 クラウドせ（重さ・本能寺だけ）：刻みごとに升の物を全部なめる二重の輪が、内の輪だけ途中で最適化されて刻みの終わりごとに取り消していた
    //   （trace-deopt 150〜175秒で「exit from OSR'd inner loop」452）。道の囲みに掛かり、この時に効く壁以外の物だけを先に拾い、刻みは小さな関数で見る（同じ式・同じ答え）。?k1212pc=0 で前
    const NB = patrolNearBuf, lx0 = Math.min(p.x, x), lx1 = Math.max(p.x, x), lz0 = Math.min(p.z, z), lz1 = Math.max(p.z, z);
    let nn = 0;
    for (let k = 0; k < SN; k++) {
      const w = SL[k];
      if (w.k === 's') continue;
      const r = w.naka != null ? 0.3 : 0.45;
      if (lx1 < w.x0 - r || lx0 > w.x1 + r || lz1 < w.z0 - r || lz0 > w.z1 + r ||
          (w.struct && (!w.struct.alive || w.struct.opened)) || (w.yTop != null && p.y >= w.yTop - 0.05) ||
          (w.yBot != null && p.y + (w.bodyOverlap ? 1.7 : 0) < w.yBot)) continue;
      NB[nn++] = w;
    }
    for (let j = 1; j <= steps; j++) {
      const px = p.x + (x - p.x) * j / steps, pz = p.z + (z - p.z) * j / steps;
      if (!rt.world.walkable(px, pz, p.y)) return false;
      if (nn && patrolStepHit(NB, nn, px, pz)) return false;
    }
    return true;
  }
  for (let j = 1; j <= steps; j++) {
    const px = p.x + (x - p.x) * j / steps, pz = p.z + (z - p.z) * j / steps;
    if (!rt.world.walkable(px, pz, p.y)) return false;
    for (let k = 0; k < SN; k++) {
      const w = SL[k];
      if (w.k === 's') continue; // 壁の線分は上で道全体を確認済み。
      const r = w.naka != null ? 0.3 : 0.45;
      if (px < w.x0 - r || px > w.x1 + r || pz < w.z0 - r || pz > w.z1 + r ||
          (w.struct && (!w.struct.alive || w.struct.opened)) || (w.yTop != null && p.y >= w.yTop - 0.05) ||
          (w.yBot != null && p.y + (w.bodyOverlap ? 1.7 : 0) < w.yBot)) continue;
      if (w.k === 'r') {
        const dx = px - w.x, dz = pz - w.z, lx = dx * w.c - dz * w.s, lz = dx * w.s + dz * w.c;
        if (Math.hypot(lx - Math.max(-w.hw, Math.min(w.hw, lx)), lz - Math.max(-w.hd, Math.min(w.hd, lz))) < r) return false;
      } else if (w.k === 'c') {
        if (Math.hypot(px - w.x, pz - w.z) < w.r + r) return false;
      } else {
        const dx = w.bx - w.ax, dz = w.bz - w.az;
        const a = Math.max(0, Math.min(1, ((px - w.ax) * dx + (pz - w.az) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(px - w.ax - dx * a, pz - w.az - dz * a) < w.r + r) return false;
      }
    }
  }
  return true;
}

// 表門から歩いて来る後続。閉門へ走る道の途中で、目前に兵を出さない。
// 門の近くで寄せ手が途切れた時だけ、外の備えから四人を替える。
function patrolReinforce(rt) {
  const p = rt.player.u.pos, guide = rt.flags.patrolGuide;
  // 閉門へ走る間は、御殿や回廊の目前に後続を出さない。
  // 表門に近づいてからだけ寄せ、同じ四人を倒すたびに道を塞がない。
  if (rt.flags.patrolDistance > 12 || rt.t < (rt.flags.patrolNext || 0)) return;
  let alive = 0;
  for (const u of rt.army.units) if (u.alive && !u.group?.honnoRingGuard) alive++;   // K449 の塀の外の囲み（据えた兵）は枠に数えない
  // 枠が埋まっている時は次の半秒で調べ直す。待ちの波を重ねて予約しない。
  if (alive + 4 > (isTouch ? 220 : 240)) return;   // 11/21 cloud-05（司令塔の判断 (a)）：携帯は上限250の三十手前で止める
  for (let i = PATROL_PATH.length - 1; i > 0; i--) {
    const a = PATROL_PATH[i - 1], b = PATROL_PATH[i];
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    // 門に近い側から探し、見回りの道を逆向きに来る先手として見せる。
    for (let along = length; along >= 0; along -= 2) {
      const x = a[0] + dx * along / length, z = a[1] + dz * along / length;
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < 6 || d > 10 || x >= GATES.main.x - 1.6 ||
          (x - p.x) * (guide.x - p.x) + (z - p.z) * (guide.z - p.z) <= 0 ||
          !patrolClear(rt, x - 0.4, z) || !patrolClear(rt, x + 0.4, z) ||
          !patrolClear(rt, x - 0.4, z - 1.4) || !patrolClear(rt, x + 0.4, z - 1.4)) continue;
      // 四人の先手。外の備えから人数を引き、開いた表門から入った先鋒に替える。
      const g = akechi(rt, '表門から寄せる明智の後続', [...PATROL_SKIRMISH, [x, z]], [uA(4)], { player: true });
      if (g) { rt.flags.scouts = g; rt.flags.patrolQuiet = 0; rt.flags.patrolNext = rt.t + 12; }
      return;
    }
  }
}

// 道を抜けた先手は、後列の到着待ちで止まらず近習へ打ちかかる。
// 塀越しの兵を数えず、相手が途切れた時だけ一隊を自分へ向ける。
const HONDO_PRESSURE_PATH = [...IN.main, [-42, 47], [-45.5, 46], [-48.5, 46], [-52, 46]];
function honnoGrounded(rt) {
  const F = rt.flags;
  const down = !rt.player.u.alive || rt.player.u.hp <= 0;
  if (rt.t < (F.honnoGroundAt || 0) && !(down && !F.honnoGroundDown)) return;
  F.honnoGroundAt = rt.t + 0.5;
  F.honnoGroundDown = down;
  // 押し合いなどで高い所へ出た兵も、寺の廊下・庭の足場へ戻す。二条の射座は対象外。
  // 重傷の直前にも戻す。死亡後の早戻りで補正を飛ばし、屋根に亡骸を残さない。
  for (const u of rt.army.units) {
    if (u.isStruct || u.gone || !inTera(u.pos.x, u.pos.z)) continue;
    const base = rt.world.heightAt(u.pos.x, u.pos.z);
    if (u.pos.y <= base + 1.8) continue;
    u.pos.y = groundAt(rt.world, u.pos.x, u.pos.z, base);
    u.mesh.position.y = u.pos.y;
  }
}
function honnoPressure(rt) {
  const F = rt.flags, P = rt.player.u, p = P.pos;
  if (rt.over || F.ending || !P.alive || rt.t < (F.honnoPressureAt || 0)) return;
  F.honnoPressureAt = rt.t + 0.5;
  const active = rt.G.lord ? F.lstep >= 1 && F.lstep < 3 : F.hp >= 2 && F.hp <= 7;
  if (!active) return;
  // 11/21 クラウド（K431 kaito「敵が自分を攻撃してこない」）：寺へ入った明智の備（通りの塊から出た兵も）は討たれて士気が一桁まで落ち、
  //   崩れない（noRout）まま『恐怖』で本人の一・五m 前に立つだけだった（描かずの通し 240〜360秒：三m 内に敵十人・本人を狙うのに二分で一太刀）。
  //   一万三千で百人を囲む明智勢は怯まない。本人に寄る寄せ手の士気を六割から下げない（数・一太刀の重さ・同時に打つ四人は変えない）
  for (const u of rt.army.units) {
    const g = u.group;
    if (!g || g.team === P.team || u.isStruct || !u.alive || g.morale >= 62) continue;
    if (Math.abs(u.pos.x - p.x) < 25 && Math.abs(u.pos.z - p.z) < 25) g.morale = 62;
  }
  let near = 0, first = null, d1 = 18;
  for (const g of F.foes || []) {
    if (g.honnoPlayerFocus) {
      g.focus = g.honnoSavedFocus?.alive ? g.honnoSavedFocus : null;
      g.honnoSavedFocus = null; g.honnoPlayerFocus = false;
    }
    if (g.gate?.alive || g.order === 'hold' || g.order === 'assault' || gone(g)) continue;
    let front = 18, atEnd = false;
    const end = g.path?.[g.path.length - 1];
    for (const u of g.units) {
      if (!u.alive || u.fleeing || u.woundOut || u.noTarget || u.type === 'gun' || u.type === 'bow') continue;
      const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
      if (d >= 18 || Math.abs(u.pos.y - p.y) > 3 || rt.army.wallBetween(p, -1, u.pos) || rt.army.terrainBlocks(p, u.pos)) continue;
      if (d <= 8) near++;
      front = Math.min(front, d);
      if (end && Math.hypot(u.pos.x - end[0], u.pos.z - end[1]) < 2) atEnd = true;
    }
    // 最後の曲がり角を通った先手が着いた時だけ隊を開く。門と塀の道順は飛ばさない。
    // 道の途中で詰まった隊（味方の体や襖の口で止まる・最後の点に届かない）、目の前に敵がいる隊も、そこで打ちかかる。
    //   道の終わりを待つと、壁の内で敵が並んで突っ立ったままになっていた（10/10 kaito「敵勢攻めてこない」）
    if (g.order === 'path' && end && g.onArrive && !atEnd) {
      let best = 1e9, close = false;
      for (const u of g.units) {
        if (!u.alive) continue;
        best = Math.min(best, Math.hypot(u.pos.x - end[0], u.pos.z - end[1]));
        // 廊下への先鋒は、門番を見ただけで進路を捨てない。
        // 本人と斬り結ぶ時か、廊下まで踏み込んだ時に隊を開く。
        if (!close && rt.army.nearestEnemy(u, 3.5, (o) => !o.fleeing && !o.woundOut &&
            !rt.army.wallBetween(u.pos, -1, o.pos) && !rt.army.terrainBlocks(u.pos, o.pos) &&
            (!g.honnoPatrolAdvance || o.isPlayer))) close = true;
      }
      const pr = g.honnoProg || (g.honnoProg = { d: best, t: rt.t });
      if (best < pr.d - 0.3) { pr.d = best; pr.t = rt.t; }
      if (close || (g.pathIdx >= g.path.length - 1 && rt.t - pr.t > 2.5)) atEnd = true;
    }
    if (g.order === 'path' && end && atEnd && g.onArrive) {
      const arrive = g.onArrive; g.onArrive = null; arrive(g);
    }
    if (g.order !== 'attack') continue;
    // 上様や供を狙う隊は、その相手を守る。全隊を自分へ向けると退き口が消える。
    if (!g.focus?.alive && front < d1) { first = g; d1 = front; }
  }
  // 退く最中は、供を追う隊まで自分へ向けて退路を塞がない。
  // 門へ走る間（hp 2）も、先鋒の一隊を丸ごと自分へ向けない。そばの兵は自分から打ちかかり、残りは馬廻と斬り合う。
  if (first && near < 6 && (rt.G.lord || (F.hp !== 2 && F.hp !== 4 && F.hp !== 6))) {
    first.honnoSavedFocus = first.focus; first.focus = P; first.honnoPlayerFocus = true;
  }
  // 本堂・御殿の守りで追撃が途切れた時だけ、通れる道の六〜十歩先へ外の備えを替える。
  // 四人とも柱・壁を避け、総数の枠と備えの在庫は akechi で守る。
  F.honnoQuiet = near >= 3 ? 0 : (F.honnoQuiet || 0) + 0.5;
  // 11/19 持ち主 クラウド（chu bot 0038-2 の★★：363秒 縁の段で上様のそばに着いて六秒、敵も台詞も来ない）：四秒待ってから六〜十歩先に出して歩かせると
  //   六秒空いた。縁の段（en・段の番は4）でも、御殿の守りと同じく一秒半の静けさで足軽四人の追手を出し、間を四秒半に（一太刀は縁の寄せ手と同じ 0.6）
  const goten = F.hp === 7, enQuick = F.k15stage === 'en';
  // 11/18 クラウドし act bot：中庭の回廊の段（kairo.js・段の番は 5 のまま）でも『寺内へ続く明智の追手』が八秒おきに足され、
  //   回廊の二波と重なって中庭で倒れた（556秒）。回廊の段は台本の二波だけが相手。
  if (rt.G.lord || (F.hp !== 5 && F.hp !== 7 && !enQuick) || F.k15stage === 'kairo' || F.honnoQuiet < (goten || enQuick ? 1.5 : 4) || rt.t < (F.honnoFollowAt || 0)) return;
  F.honnoFollowAt = rt.t + (goten || enQuick ? 4.5 : 8);
  let alive = 0, nearby = 0;
  for (const u of rt.army.units) {
    if (!u.alive || u.group?.honnoRingGuard) continue;   // K449 の囲みは数えない
    alive++;
    // 戸口の向こうや八歩より遠くの追手も数える。囲みの補充と二重に足さない。
    if (u.team !== P.team && !u.isStruct && !u.noTarget && !u.fleeing && !u.woundOut &&
        Math.abs(u.pos.y - p.y) < 3 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) <= 16) nearby++;
  }
  if (alive + 4 > (isTouch ? 220 : 240) || nearby + 4 > (goten ? 10 : 14)) return;   // 11/21 cloud-05（司令塔の判断 (a)）：携帯は上限250の三十手前で止める
  // 11/20 K439（kaito「敵が際限なく来て終わらない。信長の最期まで締まった流れに」）：静けさの度に四人ずつ足す追手は、段ごとに組の数を限る
  //   （御殿・縁は三組＝十二人、本堂は六組）。台本の各口の波は残し、討ち払えば静かになって次の段（上様の最期）へ進む。クラウドさ
  const fk = F.hp + '/' + (F.k15stage || ''), fc = F.followCnt || (F.followCnt = {});
  if ((fc[fk] || 0) >= (goten || enQuick ? 3 : 6)) return;
  const routes = F.hp <= 5 ? [HONDO_PRESSURE_PATH] : F.hp === 6
    ? (F.mv ? [MOVES[F.mv].pts] : []) : Object.values(GOTEN_IN);
  for (const route of routes) for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    if (!len) continue;
    for (let step = 0; step <= len; step += 2) {
      const x = a[0] + dx * step / len, z = a[1] + dz * step / len, d = Math.hypot(x - p.x, z - p.z);
      if (d < 6 || d > 10 || !inTera(x, z) || !patrolClear(rt, x - 0.4, z) || !patrolClear(rt, x + 0.4, z) ||
          !patrolClear(rt, x - 0.4, z - 1.4) || !patrolClear(rt, x + 0.4, z - 1.4)) continue;
      const g = akechi(rt, '寺内へ続く明智の追手', [[x, z], [p.x, p.z]], goten ? [uS(1), uA(3)] : [uA(4)], { entered: true, player: true, dmg: goten ? 1.2 : enQuick ? 0.6 : 1 });
      if (g) { F.honnoQuiet = 0; fc[fk] = (fc[fk] || 0) + 1; }
      return;
    }
  }
}

// 肩位置を選び直した後も軒裏・天井を越えない。本能寺の数個の箱だけを調べる。
// 柱や庭の通行は変えず、燃えて沈む高さも既存の棟の値から読む。
// 12/19 K451 の続き：本人から視点への線が、廊下の幅の向き（横切る向き）にどれだけ寄っているか（0＝廊下に沿う〜1＝ほぼ真横）。lx＝幅の向き・lz＝長さの向き
// 12/23 K451 の続き：前は四十五度で零・六十三度で一の急な坂で、斜め四十五度に横切ると視点が寄り引きを三往復した（本人の背まで〇・一七m）。
//   廊下からの角が二十五度〜六十度の間をなめらかに上げる（四十五度で〇・六）。描かずの写しの数え：四十五度 往復3→1・一コマ0.25m超の跳び 9→2・一番寄った距離 0.17→1.98m。?k1223dg=0 で前
// 12/23 クラウド本能寺の持ち主：本堂の段（kyoto）で上様の十歩の内へ着いた時の一言（?k1223nb=0 で前）
const K1223NB = !(typeof location !== 'undefined' && /[?&]k1223nb=0\b/.test(location.search));
const K1223NB_LINES = ['来たか。背は預けた。戸口を固めよ', '寄せ手は戸口から来る。そこで斬れ', '退くな。ここが堂の口ぞ'];
const K1223H5 = !(typeof location !== 'undefined' && /[?&]k1223h5=0\b/.test(location.search));
// 12/24 14:40 クラウド本能寺の持ち主（act bot 1414：達成でも門の段から本堂の内の段（269〜558秒）で本人の討ち取り0・「16分で13人」の★。
//   門が閉じている間、門の外の寄せ手が築地越しに二十五歩の内に数えられ、門へ詰める足しが出ず、門の内に斬る相手がいなかった）：
//   門の段（hp3）で門がまだ立ち、本人の十八歩の内に塀を隔てない寄せ手が三人より少ない時、近い築地から小さな組（侍1・足軽2）を越えさせる。
//   十秒に一度・この段で四組まで・本人の命が六割より多い時だけ。?k1224gc=0 で前
const K1224GC = !(typeof location !== 'undefined' && /[?&]k1224gc=0\b/.test(location.search));
const K1224GC_CALL = ['また塀を越えて来た！　門の内を固めよ！', '築地の上に明智の侍！　降りて来るぞ！', '塀を越えた者を斬れ！　門へ寄せるな！', '北の築地からも越えて来る！'];
const K1223DG = !(typeof location !== 'undefined' && /[?&]k1223dg=0\b/.test(location.search));
function rokaCrossK(lx, lz) {
  const ax = Math.abs(lx), az = Math.abs(lz);
  if (ax < 0.01) return 0;
  if (!K1223DG) return Math.min(1, Math.max(0, 2 * (ax - az) / ax));
  const t = Math.min(1, Math.max(0, (Math.atan2(ax, az) * 57.2958 - 25) / 35));
  return t * t * (3 - 2 * t);
}
function templeRoofFraction(T, a, p, ay, by, margin = 0) {
  if (!T.sightRoofs) return 1;
  let nearest = 1;
  for (const roof of T.sightRoofs) {
    const r = roof.rec;
    if (r.honnoRubble) continue;
    const k = r.collapseScale || 1;
    const ax = (a.x - r.x) * roof.cs - (a.z - r.z) * roof.sn;
    const az = (a.x - r.x) * roof.sn + (a.z - r.z) * roof.cs;
    const bx = (p.x - r.x) * roof.cs - (p.z - r.z) * roof.sn;
    const bz = (p.x - r.x) * roof.sn + (p.z - r.z) * roof.cs;
    let low = 0, high = nearest;
    for (let axis = 0; axis < 3; axis++) {
      const start = axis === 0 ? ax : axis === 1 ? ay : az;
      const delta = (axis === 0 ? bx : axis === 1 ? by : bz) - start;
      const bottom = (axis === 0 ? -roof.w : axis === 1 ? r.y0 + roof.bottom * k : -roof.d) - margin;
      const top = (axis === 0 ? roof.w : axis === 1 ? r.y0 + roof.top * k : roof.d) + margin;
      if (Math.abs(delta) < .00001) {
        if (start < bottom || start > top) { high = -1; break; }
      } else {
        const t0 = (bottom - start) / delta, t1 = (top - start) / delta;
        low = Math.max(low, Math.min(t0, t1)); high = Math.min(high, Math.max(t0, t1));
      }
      if (low > high) break;
    }
    if (low <= high) nearest = Math.min(nearest, low);
  }
  return nearest;
}

// 肩越しの補正で視点だけが回った後も、画面の左右と下知をそろえる。
// 見回し前の本人の向きではなく、実際に映した向きを使う。点は作らない。
function templeViewYaw(rt) {
  const q = rt.camera?.quaternion;
  if (!q) return rt.player.yaw + (rt.player.camYawOff || 0);
  const x = -2 * (q.x * q.z + q.w * q.y), z = 2 * (q.x * q.x + q.y * q.y) - 1;
  return Math.hypot(x, z) > .001 ? Math.atan2(x, z) : rt.player.yaw + (rt.player.camYawOff || 0);
}

// 戸口の実際の交点で、視点の通る幅と高さを確かめる。
// 開いた襖も滑った先の位置で調べる。鴨居と閉じた戸は残す。
function cameraDoorClear(hall, wall, cross, y) {
  if (y < hall.rec.y0 + 0.3 || y > hall.rec.y0 + 1.9) return false;
  const [ax, az, bx, bz, kind, doors] = wall;
  const alongX = Math.abs(bz - az) < 0.001, margin = 0.3;
  if (kind === 'wall') {
    for (const [mid, width] of doors) if (Math.abs(cross - mid) < width / 2 - margin) return true;
    return false;
  }
  // 柱のすぐ際は開口でも視点を通さない。
  if (cross < (alongX ? ax : az) + margin || cross > (alongX ? bx : bz) - margin) return false;
  for (const panel of hall.panels) {
    if (!panel.alive || !!panel.ax !== alongX ||
        Math.abs((alongX ? panel.z : panel.x) - (alongX ? az : ax)) > 0.15) continue;
    const slide = panel.open * panel.open * (3 - 2 * panel.open);
    const center = (alongX ? panel.x : panel.z) + slide * panel.slide * panel.pw * 0.96;
    if (Math.abs(cross - center) < panel.pw / 2 + margin) return false;
  }
  return true;
}

// 戸口の空いた幅を直進時と回り道で共用し、柱際を案内しない。
function routeDoorOpening(rt, hall, wall, cross) {
  const [ax, az, bx, bz] = wall, alongX = Math.abs(bz - az) < .001;
  let low = alongX ? ax : az, high = alongX ? bx : bz;
  if (wall[4] === 'wall') {
    for (const [mid, width] of wall[5]) if (Math.abs(cross - mid) < width / 2 - .3) {
      low = mid - width / 2; high = mid + width / 2; break;
    }
  } else for (const panel of hall.panels) {
    if (!panel.alive || !!panel.ax !== alongX ||
        Math.abs((alongX ? panel.z : panel.x) - (alongX ? az : ax)) > .15) continue;
    const slide = panel.open * panel.open * (3 - 2 * panel.open);
    const center = (alongX ? panel.x : panel.z) + slide * panel.slide * panel.pw * .96;
    if (center < cross) low = Math.max(low, center + panel.pw / 2);
    else high = Math.min(high, center - panel.pw / 2);
  }
  // 隣り合う戸が開いていても、壁一面でなく今くぐる口だけを囲む。
  const width = Math.min(2.4, high - low);
  const mid = Math.max(low + width / 2, Math.min(high - width / 2, cross));
  low = mid - width / 2; high = mid + width / 2;
  const opening = rt.flags.routeOpening || (rt.flags.routeOpening = {});
  opening.low = low; opening.high = high; opening.mid = (low + high) / 2;
  return opening;
}

function routeDoorFrame(rt, sign, hall, wall, opening) {
  const [ax, az, bx, bz] = wall, alongX = Math.abs(bz - az) < .001;
  sign.x = alongX ? opening.mid : ax;
  sign.z = alongX ? az : opening.mid;
  sign.dirX = alongX ? 0 : Math.sign(ax - rt.player.u.pos.x) || 1;
  sign.dirZ = alongX ? Math.sign(az - rt.player.u.pos.z) || 1 : 0;
  const frame = rt.flags.routeDoorFrame || (rt.flags.routeDoorFrame = Array.from({ length: 4 }, () => ({ x: 0, y: 0, z: 0 })));
  for (let i = 0; i < 4; i++) {
    const edge = i < 2 ? opening.low + .12 : opening.high - .12;
    frame[i].x = alongX ? edge : ax; frame[i].z = alongX ? az : edge;
    frame[i].y = hall.rec.y0 + (i === 1 || i === 2 ? 1.9 : .12);
  }
  sign.frame = frame;
}

function pathGuide(rt, pts, end, guide) {
  const p = rt.player.u.pos;
  let best = Infinity, bestJoin = Infinity, rest = 0;
  // 通れる道への合流点から門までを足す。角を通り過ぎても手前の点へ戻さない。
  for (let i = end; i > 0; i--) {
    const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const length = Math.hypot(dx, dz);
    if (!length) continue;
    const s = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (length * length)));
    const x = a[0] + dx * s, z = a[1] + dz * s, join = Math.hypot(p.x - x, p.z - z);
    const distance = join + length * (1 - s) + rest;
    if ((join < bestJoin - 0.01 || (Math.abs(join - bestJoin) <= 0.01 && distance < best)) && patrolClear(rt, x, z)) {
      const along = join < 1.2 && patrolClear(rt, b[0], b[1]);
      // 合流点が足元だと歩き手が止まる。角の先がまだ見えない時も、一歩先へ進める。
      // 11/28 クラウド 本能寺の持ち主（act bot 1237 の★：本堂へ退く段 411秒、本人が回廊の東の庭 (-41,70) に立つと、印が道へ真横に下ろした足 (-45,70) に止まり、
      //   四歩先のまま動かず命が88→34まで削られた）：道から五歩の内にいる時も、合流点を道の先へ二歩出して、印へ歩けば道に乗って進むようにする
      const ahead = join < 1.2 ? Math.min(1, s + 1.5 / length) : join < 5 ? Math.min(1, s + 2 / length) : s;
      const gx = along ? b[0] : a[0] + dx * ahead, gz = along ? b[1] : a[1] + dz * ahead;
      if ((distance > 0.5 && Math.hypot(gx - p.x, gz - p.z) < 0.4) || !patrolClear(rt, gx, gz)) { rest += length; continue; }
      best = distance; bestJoin = join;
      guide.x = gx; guide.z = gz;
      // 次の角から先の向きも渡し、閉じた襖へ直進する矢印にしない。
      const next = along && i < end ? pts[i + 1] : b;
      const nx = next[0] - gx, nz = next[1] - gz, span = Math.hypot(nx, nz);
      guide.dirX = span > .01 ? nx / span : dx / length;
      guide.dirZ = span > .01 ? nz / span : dz / length;
    }
    rest += length;
  }
  return best;
}

function escapeGuide(rt) {
  const F = rt.flags, pts = HONNO_ESCAPE_PATHS[F.escapePath];
  const distance = pathGuide(rt, pts, pts.length - 1, F.escapeGuide);
  if (Number.isFinite(distance)) { F.escapeDistance = distance; return; }
  // 11/18 夜50-10（act bot 1505：落ちる段で本人が御殿の西の小部屋 (-72,82〜88)（西は板壁 x=-73、南北は障子）に入ると、道のどの点も見通せず、
  //   印が前に居た所の古い点（板壁の向こうの (-75.5,79)）を指したまま残り、百秒その壁へ押して焼けた）：見通せる点が無い時は、
  //   板壁・塀（障子・襖でない壁）を越えずに行ける一番近い道の点を指す（障子は一振りで破れる）。退く道は二つ（h8・h8n）とも見る
  const p = rt.player.u.pos;
  let best = null, bd = Infinity;
  for (const key of ['h8', 'h8n', 'h8s']) for (const q of HONNO_ESCAPE_PATHS[key]) {
    const d = Math.hypot(q[0] - p.x, q[1] - p.z);
    if (d < bd && hardWallClear(rt, p, q[0], q[1])) { bd = d; best = q; }
  }
  if (best) { F.escapeGuide.x = best[0]; F.escapeGuide.z = best[1]; F.escapeDistance = bd + Math.hypot(best[0] - PT.uraOut.x, best[1] - PT.uraOut.z); return; }
  // 11/21 クラウド（本能寺の持ち主・K582：携帯の act bot 0615 落ちる段で本人が裏門の北の西の僧坊 (-144,86) に入り、
  //   道のどの点も板壁の向こうで印が古いまま残り、四十秒動けず時が切れた）：周りの一歩先（八方・二〜六 m）で、
  //   本人から壁を越えずに行けて、そこから道の点が見える所（＝建物の口）を指す。
  if (!(F.escGuideHopAt > rt.t)) {
    F.escGuideHopAt = rt.t + 1;
    let hop = null, hd = Infinity, remaining = 0;
    for (let a = 0; a < 16; a++) for (const r of [2, 3.5, 5, 6.5]) {
      const x = p.x + Math.cos(a * Math.PI / 8) * r, z = p.z + Math.sin(a * Math.PI / 8) * r;
      if (!hardWallClear(rt, p, x, z)) break;
      const q = { x, z };
      for (const key of ['h8', 'h8n', 'h8s']) for (const s of HONNO_ESCAPE_PATHS[key]) {
        const d = r + Math.hypot(s[0] - x, s[1] - z);
        if (d < hd && hardWallClear(rt, q, s[0], s[1])) { hd = d; hop = q; remaining = Math.hypot(s[0] - PT.uraOut.x, s[1] - PT.uraOut.z); }
      }
    }
    if (hop) { F.escapeGuide.x = hop.x; F.escapeGuide.z = hop.z; F.escapeDistance = hd + remaining; }
  }
}
// 板壁・塀（高さの区切り＝yBot の無い線の壁）だけを見て、p から (x,z) へ線が横切るか。障子・襖（yBot のある板・壊せる物）は通れる物とする
function hardWallClear(rt, p, x, z) {
  for (let k = 0, n = patrolSolids(rt, p.x, p.z, x, z); k < n; k++) {
    const w = patrolSolidBuf[k];
    if (w.k !== 's' || w.yBot != null || w.struct) continue;
    const dx = x - p.x, dz = z - p.z, wx = w.bx - w.ax, wz = w.bz - w.az, det = dx * wz - dz * wx;
    if (Math.abs(det) < 1e-8) continue;
    const ax = w.ax - p.x, az = w.az - p.z, t = (ax * wz - az * wx) / det, u = (ax * dz - az * dx) / det;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return false;
  }
  return true;
}

// 先に御殿へ着いても、主君を置いていかない。戻る時も同じ戸口と曲がり角を通す。
// 点と配列は道を決めた時の物を使い回す。遅れた人は前へ、先行した人は戻す。
function moveGuide(rt) {
  const F = rt.flags, pts = MOVES[F.mv].pts;
  let distance;
  if (F.escortShown) {
    const nb = F.nb.pos, p = rt.player.u.pos;
    let at = 0, best = Infinity, nbAlong = 0, playerAlong = 0, playerBest = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1];
      const s = Math.max(0, Math.min(1, ((nb.x - a[0]) * dx + (nb.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(a[0] + dx * s - nb.x, a[1] + dz * s - nb.z);
      if (d < best) { best = d; at = i; nbAlong = i - 1 + s; }
      const ps = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      const pd = Math.hypot(a[0] + dx * ps - p.x, a[1] + dz * ps - p.z);
      if (pd < playerBest) { playerBest = pd; playerAlong = i - 1 + ps; }
    }
    let end = 0;
    if (playerAlong <= nbAlong) {
      for (let i = 0; i < at; i++) F.mvReturnPts[end++] = pts[i];
    } else {
      for (let i = pts.length - 1; i >= at; i--) F.mvReturnPts[end++] = pts[i];
    }
    F.mvReturnPoint[0] = nb.x; F.mvReturnPoint[1] = nb.z;
    F.mvReturnPts[end] = F.mvReturnPoint;
    distance = pathGuide(rt, F.mvReturnPts, end, F.mvGuide);
  } else distance = pathGuide(rt, pts, pts.length - 1, F.mvGuide);
  if (Number.isFinite(distance)) F.moveDistance = distance;
}

function patrolGuide(rt) {
  const F = rt.flags;
  // K363 再開：本堂・縁から続ける時は p3 を流さないので、巡りの印の置き場が無い（F.patrolGuide が undefined で落ちた）。無ければここで作る
  if (!F.patrolGuide) { F.patrolGuide = { x: PT.gateIn.x, z: PT.gateIn.z }; F.patrolProbe = F.patrolProbe || { x: 0, y: 0, z: 0 }; F.patrolDistance = F.patrolDistance || 0; }
  const end = F.hp === 2 ? PATROL_PATH.length - 1 : PATROL_PATH.length - 2;
  let distance = pathGuide(rt, PATROL_PATH, end, F.patrolGuide);
  // 押されて控えの間へ入った時は、前の廊下の印を壁越しに残さない。
  if (!Number.isFinite(distance) && rt.player.u.pos.z > 80) {
    const probe = F.patrolRoomProbe || (F.patrolRoomProbe = { x: 0, z: 0 });
    for (const pts of PATROL_ROOM_PATHS) {
      const d = pathGuide(rt, pts, pts.length - (F.hp === 2 ? 1 : 2), probe);
      if (d < distance) { distance = d; F.patrolGuide.x = probe.x; F.patrolGuide.z = probe.z; F.patrolGuide.dirX = probe.dirX; F.patrolGuide.dirZ = probe.dirZ; }
    }
  }
  if (Number.isFinite(distance)) F.patrolDistance = distance;
}

function hondoGuide(rt) {
  const F = rt.flags;
  // 本堂で守る間も、押されて外へ出た人を壁越しの上様へ向かわせない。
  F.hondoDirect = F.hp === 5 && patrolClear(rt, F.nb.pos.x, F.nb.pos.z);
  if (F.hondoDirect) {
    F.hondoGuide.x = F.nb.pos.x; F.hondoGuide.z = F.nb.pos.z;
    F.hondoDistance = Math.hypot(rt.player.u.pos.x - F.nb.pos.x, rt.player.u.pos.z - F.nb.pos.z);
    return;
  }
  // 11/18 K358：中庭（-66,66 など）から東の戸の前（-42,50）が見通せる時は、回廊の角を通って御殿へ回らせず、そのまま戸の前へ（act bot が御殿へ回って上様から離れすぎた）
  const pp = rt.player.u.pos;
  if (F.hp === 5 && pp.z < 78 && patrolClear(rt, -42, 50)) {
    F.hondoGuide.x = -42; F.hondoGuide.z = 50; F.hondoDistance = Math.hypot(pp.x + 42, pp.z - 50) + 10; return;
  }
  let distance = pathGuide(rt, HONDO_RETREAT_PATH, HONDO_RETREAT_PATH.length - 1, F.hondoGuide);
  if (rt.player.u.pos.z > 80 && !Number.isFinite(distance)) {
    const probe = F.hondoRoomProbe || (F.hondoRoomProbe = { x: 0, z: 0 });
    for (const pts of HONDO_ROOM_PATHS) {
      const d = pathGuide(rt, pts, pts.length - 1, probe);
      if (d < distance) { distance = d; F.hondoGuide.x = probe.x; F.hondoGuide.z = probe.z; F.hondoGuide.dirX = probe.dirX; F.hondoGuide.dirZ = probe.dirZ; break; }
    }
  }
  // 12/05 クラウド持ち主（act bot 0438：門が破れた後の『本堂の上様のもとへ進む』で、本人が表庭 (-33,60) に立つと道のどの点も見通せず、
  //   印が下知の時の足元のまま残り、本人は着いた事になって百三十秒立ち尽くし百四十秒の上限で進んだ）：見通せる点が無い時は、
  //   板壁・塀を越えずに行ける道の点のうち、本堂の口に一番近い物（足元の二歩の内は外す）を指す（?nok380hon で前）
  if (!Number.isFinite(distance) && F.hp === 4 && !(typeof location !== 'undefined' && location.search.includes('nok380hon'))) {
    let best = null, bd = Infinity;
    for (let i = 0; i < HONDO_RETREAT_PATH.length; i++) {
      const q = HONDO_RETREAT_PATH[i], dp = Math.hypot(q[0] - pp.x, q[1] - pp.z);
      if (dp < 2 || !hardWallClear(rt, pp, q[0], q[1])) continue;
      let rest = 0;
      for (let j = i + 1; j < HONDO_RETREAT_PATH.length; j++) rest += Math.hypot(HONDO_RETREAT_PATH[j][0] - HONDO_RETREAT_PATH[j - 1][0], HONDO_RETREAT_PATH[j][1] - HONDO_RETREAT_PATH[j - 1][1]);
      if (dp + rest < bd) { bd = dp + rest; best = q; }
    }
    if (best) { F.hondoGuide.x = best[0]; F.hondoGuide.z = best[1]; F.hondoGuide.dirX = undefined; F.hondoGuide.dirZ = undefined; distance = bd; }
  }
  if (Number.isFinite(distance)) F.hondoDistance = distance;
}

// 書院の廊下と襖の口。壁越しの上様の印へ直進させず、開口を通って戻る。
// 少数の点と作業用の配列を使い回し、半秒に一度だけ調べる。
const GUARD_POINTS = [[-52, 77.5], [-52, 82.2], [-54, 82.2], [-62, 82.2], [-67, 82.2], [-70.6, 82.2],
  [-54, 85], [-54, 89], [-62, 85], [-62, 89], [-67, 85], [-67, 89], [-70.6, 86.6], [-68, 86.6],
  // 回廊の南の中庭（回廊の口の外）。11/11 クラウドわ act bot：中庭 (-57.5,74) から回廊の内の点が見通せず、
  //   戻る印が渡り廊下の南の端 (-68,51) に残って七十秒立ち尽くした。回廊の口の南に一点置き、口を通って御殿へ戻す。
  [-52, 72],
  // 渡り廊下の西へ押し出された人は、納屋の西を回り、御殿の北の戸口から戻す。
  // 廊下の横壁へ戻し続けると、上様が着いた後も護衛に合流できない。
  [-80, 50], [-80, 79], [-75.5, 79], [-71, 79.4], [-71, 81.7],
  [-68, 51], [-68, 70], [-68, 79], [-68, 80.6]];
const GUARD_EDGES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 7], [3, 8], [8, 9],
  [4, 10], [10, 11], [5, 12], [12, 13], [13, 11], [7, 9], [9, 11], [0, 14],
  [15, 16], [16, 17], [17, 18], [18, 19], [19, 5],
  [20, 21], [21, 22], [22, 23], [23, 4]];
// 戻る道は燃える広間を横切らない。中にいる時は、外への一方向の退避だけを許す。
function guardClear(rt, x, z, from = rt.player.u.pos) {
  if (!patrolClear(rt, x, z, from)) return false;
  const hot = rt.flags.heatZone;
  if (!hot) return true;
  const x0 = hot.x0 - 0.25, x1 = hot.x1 + 0.25, z0 = hot.z0 - 0.25, z1 = hot.z1 + 0.25;
  if (x > x0 && x < x1 && z > z0 && z < z1) return false;
  if (from.x > x0 && from.x < x1 && from.z > z0 && from.z < z1) return true;
  let lo = 0, hi = 1;
  for (let axis = 0; axis < 2; axis++) {
    const start = axis ? from.z : from.x, delta = (axis ? z : x) - start;
    const low = axis ? z0 : x0, high = axis ? z1 : x1;
    if (Math.abs(delta) < 0.0001) { if (start <= low || start >= high) return true; }
    else {
      const a = (low - start) / delta, b = (high - start) / delta;
      lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b));
      if (lo >= hi) return true;
    }
  }
  return false;
}
function guardGuide(rt, goal = rt.flags.nb.pos) {
  const F = rt.flags, p = rt.player.u.pos, nb = goal, q = F.guardGuide;
  F.guardDistance = Infinity;
  F.guardDirect = guardClear(rt, nb.x, nb.z);
  if (F.guardDirect) { q.x = nb.x; q.z = nb.z; F.guardDistance = Math.hypot(p.x - nb.x, p.z - nb.z); return; }
  const nodes = F.guardNodes, dist = F.guardDist, used = F.guardUsed, open = F.guardOpen;
  // 火の入った広間の中の点は道に使わない（戻る印が燃える広間を通ると、そこで焼かれる）。
  const Z = F.heatZone, hot = (n) => !!Z && n.x > Z.x0 && n.x < Z.x1 && n.z > Z.z0 && n.z < Z.z1;
  used.fill(0);
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]; n.y = p.y;
    dist[i] = !hot(n) && guardClear(rt, nb.x, nb.z, n) ? Math.hypot(n.x - nb.x, n.z - nb.z) : Infinity;
  }
  for (let i = 0; i < GUARD_EDGES.length; i++) {
    const [a, b] = GUARD_EDGES[i];
    open[i] = !hot(nodes[a]) && !hot(nodes[b]) && guardClear(rt, nodes[b].x, nodes[b].z, nodes[a]) ? 1 : 0;
  }
  for (let k = 0; k < nodes.length; k++) {
    let at = -1, best = Infinity;
    for (let i = 0; i < nodes.length; i++) if (!used[i] && dist[i] < best) { at = i; best = dist[i]; }
    if (at < 0) break;
    used[at] = 1;
    for (let i = 0; i < GUARD_EDGES.length; i++) {
      if (!open[i]) continue;
      const [a, b] = GUARD_EDGES[i], to = a === at ? b : b === at ? a : -1;
      if (to < 0 || used[to]) continue;
      const d = best + Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z);
      if (d < dist[to]) dist[to] = d;
    }
  }
  let best = Infinity;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i], d = Math.hypot(p.x - n.x, p.z - n.z);
    if (d < 0.4 || d + dist[i] >= best || hot(n) || !guardClear(rt, n.x, n.z)) continue;
    best = d + dist[i]; q.x = n.x; q.z = n.z;
  }
  // 広間の角からは出口を直接見通せない。中にいる人だけ、襖の口の手前を一度通って出す。
  // 外へ出た後はこの案内を使わず、燃える部屋へ戻さない。
  if (!Number.isFinite(best) && hot(p)) for (const n of nodes) {
    if (!hot(n) || !patrolClear(rt, n.x, n.z)) continue;
    for (let i = 0; i < nodes.length; i++) {
      const out = nodes[i];
      if (hot(out) || !Number.isFinite(dist[i]) || !guardClear(rt, out.x, out.z, n)) continue;
      const d = Math.hypot(p.x - n.x, p.z - n.z) + Math.hypot(n.x - out.x, n.z - out.z) + dist[i];
      if (d < best) { best = d; q.x = n.x; q.z = n.z; }
    }
  }
  if (Number.isFinite(best)) F.guardDistance = best;
  else if (F.mv) {
    const oldX = q.x, oldZ = q.z;
    const pts = MOVES[F.mv].pts, d = pathGuide(rt, pts, pts.length - 1, q);
    if (Number.isFinite(d) && guardClear(rt, q.x, q.z)) F.guardDistance = d;
    else { q.x = oldX; q.z = oldZ; }
  }
}

// 案内だけを切り替える。敵の動き・当たり・閉門の条件は変えない。
function gateFight(rt) {
  const F = rt.flags;
  if (rt.t >= (F.gateLookAt || 0)) {
    F.gateLookAt = rt.t + 0.25;
    F.gateEnemy = rt.army.nearestEnemy(rt.player.u, 5, (u) => !u.fleeing && !u.woundOut &&
      Math.abs(u.pos.y - rt.player.u.pos.y) < 3 && !rt.army.wallBetween(rt.player.u.pos, rt.player.u.team, u.pos));
    F.gateFight = !!F.gateEnemy;
    const enemy = F.gateEnemy;
    F.gateEnemyVisible = !!enemy && sightScreenUnit(rt, enemy);
    // 視界の外でも、通れる近い敵には道を示す。襖越しの敵は追わせない。
    F.gateApproach = enemy && !F.gateEnemyVisible &&
      !rt.def.sightBlocked(rt, rt.player.u.pos, enemy.pos, rt.player.u.pos.y + 1.2, enemy.pos.y + 1.2) ? enemy : null;
  }
  if (F.gateFight && F.hp < 4 && Math.hypot(rt.player.u.pos.x - GATES.main.x, rt.player.u.pos.z - GATES.main.z) < 18) courtClashGround(rt);
  return F.gateFight && F.gateEnemyVisible;
}

function patrolLabel() {
  // 行き先は場所の名だけ。門の口の人で下知を入れ替えない。
  return '表門';
}
// 門の内まで来て斬り結んでいる人を、距離の札だけで再び門へ走らせない。
function gateDefending(rt) {
  const p = rt.player.u.pos;
  return rt.flags.hp === 3 && (rt.flags.patrolDistance <= 10 ||
    p.x < GATES.main.x && Math.hypot(p.x - PT.gateIn.x, p.z - PT.gateIn.z) < 12 && gateFight(rt));
}
const NB_GATE_PATH = [[-67, 89], [-62, 89], [-62, 82.2], [-52, 82.2], [HONNO_DOOR_X, 80], [HONNO_DOOR_X, 77.5], ...KAIRO_CORNER, [-45, 64], [-44.6, 54], [-40, 50]];

// 段の切れ目の一息：寄せ手が途切れた間に、そばの小姓が布で傷を縛る（手当ての布を一枚使う）。
// 目の前に敵がいる時、布が無い時、傷が浅い時は縛らない。一撃の重さはそのまま。
// 段の切れ目：馬廻・小姓衆が自分の前の寄せ手へ斬り込み、数歩押し返す（兵は減らさない）。
// 押された兵は一瞬よろめき、狙いを外す。その間に上様と次の場へ移り、布を巻く。
// 11/20 クラウドし（K430・kaito「味方が20人ほどになったら、小姓たちはその場で戦って時を稼ぎ、主人公と2〜3人が上様を奥へ連れて行く」）：
//   寺の供（小姓・馬廻・持ち場）が二十人まで減ったら一度だけ、蘭丸と力丸の二人を上様に残し、ほかの小姓はその場に踏みとどまる組に分ける。
//   馬廻もその場で構え、後の段で上様の後ろへ付け直さない（F.k430Stay）。残る組は F.posts に入れ、供の数え・守りの重さは今までどおり。
function honnoK430(rt, NB) {
  const F = rt.flags;
  if (F.k430 || F.ending || rt.over || rt.G.lord || !NB?.alive || F.hp < 3 || F.hp > 6 || gone(F.kosho)) return;
  if ((F.k430Ck = (F.k430Ck || 0) - 1) > 0) return;
  F.k430Ck = 20;
  let ally = 0;
  for (const g of [F.kosho, F.uma, ...(F.posts || [])]) if (g) for (const u of g.units) if (u.alive) ally++;
  if (ally > 20) return;
  F.k430 = true;
  const keep = new Set(['森蘭丸', '森力丸']);
  const stay = F.kosho.units.filter((u) => u.alive && !keep.has(u.name));
  if (stay.length) {
    const c = { x: 0, z: 0 };
    for (const u of stay) { c.x += u.pos.x / stay.length; c.z += u.pos.z / stay.length; }
    const g = rt.army.addGroup({ team: 0, faction: F.kosho.faction, name: '踏みとどまる小姓衆', order: 'hold', anchor: c, facing: F.kosho.facing || 0, formation: 'line', width: 3, aggro: 12, noRout: true });
    g.historicalOrders = true; g.hideFlags = true; g.defMult = 1; g.dmgMult = F.kosho.dmgMult;
    // 12/24 20:45 UTC クラウド 本能寺の持ち主（act bot 2028-2：577〜637秒『踏みとどまる小姓衆』が (-84,21) で attack のまま塀に塞がれ六十秒＝
    //   hold で置いたのに共通の『一緒に突っ込む』『手の空いた味方を前へ』で寺の外の寄せ手へ出された。馬廻（K1224UH）と同じく建物の中の守りにして呼ばせない）。?k1224ks=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1224ks=0(&|$)/.test(location.search))) { g.interiorHold = true; g.noRescue = true; }
    for (const u of stay) {
      F.kosho.units.splice(F.kosho.units.indexOf(u), 1);
      u.group = g; u.slot = g.units.length; g.units.push(u); u.moveTo = null; u.aiT = 0;
    }
    for (let i = 0; i < F.kosho.units.length; i++) F.kosho.units[i].slot = i;
    g.leader = g.units[0]; g.initial = g.units.length;
    F.kosho.initial = F.kosho.units.length;
    (F.posts ||= []).push(g);
    F.k430G = g;
  }
  if (!gone(F.uma)) { F.uma.order = 'hold'; F.uma.anchor = { ...(F.uma.center?.() || F.uma.anchor) }; F.uma.aggro = 12; F.k430Stay = true; }
  const who = stay.find((u) => u.name)?.name || '小姓';
  honnoSay(rt, who, `ここはわれらが食い止める！　${nm(rt)}、上様を奥へお連れせよ！`, 3.4);
  rt.after(3.6, () => { if (!F.ending && !rt.over) honnoSay(rt, '森蘭丸', '……かたじけない。上様、こちらへ！', 2.8); });
}
// 12/05 クラウド持ち主（act bot 0510：221秒 回廊の守り（持ち場 -45,63）が斬り合いで回廊の角の東 (-40,76) まで出て、
//   持ち場へまっすぐ戻ろうとして板壁に塞がれ立ち尽くした＝持ち場へ歩けず）：持ち場の供の組が斬り合いを終えて持ち場から三m 余り離れ、
//   持ち場との間に壁がある時は、両方から見通せる道の点（門から本堂への道・回廊の角）を一度通って戻る（一秒ごと・?nohpway で前）
// 12/05 18:20 UTC クラウド 本能寺の持ち主（act bot 1736：501・536秒『馬廻と中間』が本堂の段で堂の内の持ち場 (-48.5,46) へ塀越しに歩けず立った。
//   道の点に堂の口が無く、どの点も堂の内を見通せなかった）：上様が堂へ入る道の点（東の縁の前・堂の口）を足す（?nok380hdw で前）
const POST_WAY = [...NB_GATE_PATH, [-45.7, 64], [-44.5, 50],
  ...(typeof location !== 'undefined' && location.search.includes('nok380hdw') ? [] : [[-42, 47], [-45.5, 46], [-36, 50], [-35, 57], [-35, 65]])];
function honnoPostWay(rt) {
  const F = rt.flags, A = rt.army;
  if (!F.posts || (typeof location !== 'undefined' && location.search.includes('nohpway'))) return;
  // 12/05 クラウド 本能寺の持ち主（act bot 1025：『馬廻と中間』も門の内へ付け直された時に (-37,72) から塀越しの持ち場へ歩けず立った）：馬廻も同じ道の点で戻す
  const list = F.uma && !(typeof location !== 'undefined' && location.search.includes('nok380uma')) ? [...F.posts, F.uma] : [...F.posts];
  // 12/05 18:50 UTC クラウド 本能寺の持ち主（act bot 1839：206秒『森蘭丸と小姓衆』が御殿の際 (-46,84) から塀越しの持ち場へ歩けず立った）：小姓衆も同じ道の点で戻す（?nok380ks で前）
  if (F.kosho && !list.includes(F.kosho) && !(typeof location !== 'undefined' && location.search.includes('nok380ks'))) list.push(F.kosho);
  for (const g of list) {
    if (g._via && g.anchor !== g._viaA) { g._via = null; g._viaA = null; }   // 段の付け直しで持ち場が替わった時は、前の持ち場へ戻さない
    if (gone(g) || g.order !== 'hold' || !g.anchor) continue;
    const live = g.units.filter((u) => u.alive && !u.gone);
    if (!live.length || live.some((u) => u.target || u.atk)) continue;
    const c = g.center ? g.center() : g.anchor, y = live[0].pos.y, P = (x, z) => ({ x, y, z });
    if (g._via) {
      if (Math.hypot(c.x - g._via.x, c.z - g._via.z) < 1.8 || rt.t > g._viaT) { g.anchor = g._home; g._via = null; g._viaA = null; }
      continue;
    }
    const home = g.anchor;
    if (Math.hypot(c.x - home.x, c.z - home.z) < 3.2 || !A.wallBetween(P(c.x, c.z), -1, P(home.x, home.z))) continue;
    let best = null, bd = 1e9;
    for (const [x, z] of POST_WAY) {
      const d = Math.hypot(x - c.x, z - c.z) + Math.hypot(x - home.x, z - home.z);
      if (d < bd && !A.wallBetween(P(c.x, c.z), -1, P(x, z)) && !A.wallBetween(P(x, z), -1, P(home.x, home.z))) { bd = d; best = { x, z }; }
    }
    // 12/05 18:45 UTC クラウド 本能寺の持ち主（act bot 1830：386秒『馬廻と中間』が寺の東の内 (-35,76) から本堂の持ち場へ歩けず立った＝
    //   両方から見通せる一つの点が無かった）：無ければ、今の所から見通せて持ち場に一番近い点へまず歩き、着いてから次の点を選び直す（?nok380hop で前）
    if (!best && !(typeof location !== 'undefined' && location.search.includes('nok380hop'))) {
      const d0 = Math.hypot(c.x - home.x, c.z - home.z);
      for (const [x, z] of POST_WAY) {
        const dh = Math.hypot(x - home.x, z - home.z);
        if (dh < d0 - 2 && Math.hypot(x - c.x, z - c.z) > 1.8 && dh < bd && !A.wallBetween(P(c.x, c.z), -1, P(x, z))) { bd = dh; best = { x, z }; }
      }
    }
    if (!best) continue;
    g._home = { x: home.x, z: home.z }; g._via = best; g._viaT = rt.t + 20; g.anchor = { ...best }; g._viaA = g.anchor;
  }
}
const KOSHO_WAY = [...POST_WAY, [-53.5, 37.5], [-53.5, 41.5], [-52, 44]];   // K1226KV：本堂の北の口を縦に通る点（上様の戻る道と同じ）を足す
function koshoWay(rt, g) {
  const A = rt.army, F = rt.flags;
  const live = g.units.filter((u) => u.alive && !u.gone);
  if (!live.length || live.some((u) => u.target || u.atk)) { F.koshoVia = null; return; }
  const c = g.center ? g.center() : g.anchor, y = live[0].pos.y, P = (x, z) => ({ x, y, z }), home = { x: g.anchor.x, z: g.anchor.z };
  const v = F.koshoVia;
  if (v) {
    if (Math.hypot(c.x - v.x, c.z - v.z) < 1.8 || rt.t > v.t) F.koshoVia = null;
    else { g.anchor.x = v.x; g.anchor.z = v.z; return; }
  }
  if ((F.koshoViaChk || 0) > rt.t) return;
  F.koshoViaChk = rt.t + 1;
  if (Math.hypot(c.x - home.x, c.z - home.z) < 3.2 || !A.wallBetween(P(c.x, c.z), -1, P(home.x, home.z))) return;
  let best = null, bd = 1e9;
  for (const [x, z] of KOSHO_WAY) {
    const d = Math.hypot(x - c.x, z - c.z) + Math.hypot(x - home.x, z - home.z);
    if (d < bd && Math.hypot(x - c.x, z - c.z) > 1.8 && !A.wallBetween(P(c.x, c.z), -1, P(x, z)) && !A.wallBetween(P(x, z), -1, P(home.x, home.z))) { bd = d; best = { x, z }; }
  }
  if (!best) {
    const d0 = Math.hypot(c.x - home.x, c.z - home.z);
    for (const [x, z] of KOSHO_WAY) {
      const dh = Math.hypot(x - home.x, z - home.z);
      if (dh < d0 - 2 && Math.hypot(x - c.x, z - c.z) > 1.8 && dh < bd && !A.wallBetween(P(c.x, c.z), -1, P(x, z))) { bd = dh; best = { x, z }; }
    }
  }
  if (!best) return;
  F.koshoVia = { x: best.x, z: best.z, t: rt.t + 15 };
  g.anchor.x = best.x; g.anchor.z = best.z;
}
function pushBack(rt, r, who, text) {
  const u = rt.player.u;
  let n = 0;
  for (const o of rt.army.units) {
    if (!o.alive || o.team === u.team || o.fleeing || o.isStruct || o.noTarget) continue;
    const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, d = Math.hypot(dx, dz);
    if (d > r || Math.abs(o.pos.y - u.pos.y) > 2.5) continue;
    const l = d || 1;
    o.push.x += dx / l * 5; o.push.z += dz / l * 5;
    o.stagger = Math.max(o.stagger || 0, 1.4);
    o.atk = null; o.swing = null; o.target = null; o.cd = Math.max(o.cd || 0, 1.6); o.aiT = 0.8;
    n++;
  }
  if (n && text) honnoSay(rt, who, text, 3);
  return n;
}
// 味方が口を支える間（sec 秒）、at から r の内の寄せ手の組はその場で斬り合い、追って来ない。兵は減らさない。
function holdFoes(rt, at, r, sec, aggro = 3, withReserve = false, back = 0) {
  const F = rt.flags, held = [];
  // 11/19 クラウドさ（【難】act bot 1520：end1 の始めに御殿の内へ流し込まれた共通の『新手』三十六人が F.foes の外で足止めされず、
  //   上様を見届ける十八秒の間に本人が命93→13まで斬られ、御殿の西の口を出るまで七十秒かかった）：withReserve の時は流し込まれた新手も止める
  // 12/05 クラウド持ち主（act bot 0417：裏門へ落ちる段 872→957秒、表門から流し込まれた一門衆『藤田伝五』の組九人が F.foes の外で足止めされず、
  //   御殿の西の口の外で本人を八十秒追い回した）：withReserve の時は流し込まれた一門衆（光忠・藤田・溝尾）の組も止める（?nok380esc で前）
  const kin = typeof location !== 'undefined' && location.search.includes('nok380esc') ? /^$/ : /^(明智光忠|藤田伝五|溝尾茂朝)$/;
  const list = withReserve ? [...F.foes, ...(rt.army.groups || []).filter((g) => g && g.team === 1 && (g.isReserve || g.name === '新手' || kin.test(g.name || '')) && !F.foes.includes(g))] : F.foes;
  for (const g of list) {
    if (gone(g) || g.order === 'hold') continue;
    const c = g.center ? g.center() : g.anchor; if (!c) continue;   // centerOf は関数を返す。そのまま使うと錨が undefined になり、追手の位置が NaN になっていた（11-11 クラウドす）
    if (Math.hypot(c.x - at.x, c.z - at.z) > r) continue;
    held.push({ g, aggro: g.aggro, focus: g.focus, order: g.order, anchor: g.anchor, out: !inTera(c.x, c.z) });
    // 11/21 クラウド（act bot 875秒 end1 の★：足止めした侍が本人のそばで六秒棒立ち）：back を渡した時は、本人から back 歩だけ下がった所で構え直す（道を空ける動き）
    const bd = back > 0 ? Math.hypot(c.x - at.x, c.z - at.z) || 1 : 0;
    g.order = 'hold'; g.anchor = back > 0 ? { x: c.x + (c.x - at.x) / bd * back, z: c.z + (c.z - at.z) / bd * back } : { x: c.x, z: c.z }; g.aggro = aggro; g.focus = null;
    for (const u of g.units) if (u.alive && u.target && !(u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) <= aggro)) u.target = null;
  }
  rt.after(sec, () => {
    for (const h of held) if (!gone(h.g) && h.g.order === 'hold') {
      // 道を歩いていた組は道へ戻す（11/13 クラウドわ act bot：築地の外を回る裏手の明智勢が足止めの後に attack で放され、
      //   持ち場が東の通り (-20,28) のまま残り、遅れた者が塀越しに持ち場へ寄せて (-17,37)・境内 (-56,45) で二十秒以上止まった＝39回）
      //   境内で止めた組は前のとおり attack で放す（道の終わりで揃うのを待って斬り合わない者が出た）。
      if (h.order === 'path' && h.out && h.g.path && h.g.pathIdx < h.g.path.length) { h.g.order = 'path'; h.g.aggro = h.aggro; continue; }
      if (h.order === 'assault' && h.g.gate?.alive) { h.g.order = 'assault'; h.g.anchor = h.anchor; h.g.aggro = h.aggro; continue; }
      h.g.order = 'attack'; h.g.aggro = h.aggro || 9; h.g.seekRange = 30; h.g.focus = h.focus?.alive ? h.focus : null;
    }
  });
}
// 寄せ手が途切れる数秒の間、半秒ごとに縛れるか見る。
function bindWindow(rt, hp, from, to, who) {
  for (let t = from; t <= to; t += 0.5) rt.after(t, () => { const F = rt.flags; if (F.hp === hp && !F.bound?.[hp] && koshoBind(rt, who)) (F.bound || (F.bound = {}))[hp] = true; });
}
function koshoBind(rt, who = '小姓', r = 4) {
  const p = rt.player, u = p.u, F = rt.flags;
  if (!u.alive || F.ending || rt.over || p.treatmentLeft <= 0) return false;
  if (u.hp >= u.maxHp * 0.6 && !(u.wounds?.bleed > 0.0001)) return false;
  let close = false;
  rt.army.forNear(u.pos.x, u.pos.z, r, (o) => { if (o.alive && o.team !== u.team && !o.fleeing && !o.isStruct && !o.noTarget && !(o.stagger > 0.3)) close = true; });
  if (close) return false;
  p.treatmentLeft--; p.bandaged = true; p.treatmentNext = rt.t + 45;
  bindWound(u);
  if (u.wounds) u.wounds.bleed = 0;
  u.hp = Math.max(u.hp, Math.min(u.maxHp * 0.6, u.hp + u.maxHp * 0.25));
  honnoSay(rt, who, `${nm(rt)}、傷を縛る。じっとしておれ！`, 2.5);
  rt.hud.flash(`${who}が布で傷を縛った（あと${p.treatmentLeft}回）`, 'dim');
  return true;
}
function nbSet(rt, st, o = {}) {
  const F = rt.flags, g = F.nbG;
  if (!g || !F.nb || !F.nb.alive) return;
  F.nbSt = st; F.nbGoal = null;
  g.aggro = NBK[st];
  // 移る間は弓を番えない（遠くの敵を狙って居室に立ち止まり、表へ出て来なくなる）
  const u = F.nb;
  u.range = st === 'C' && u.wpnKind === 'bow' ? 60 : 0;
  if (st !== 'C') { u.target = null; u.atk = null; }
  if (st === 'D') {
    g.order = 'path'; g.path = o.pts.map((p) => [p[0], p[1]]); g.pathIdx = 0; g.speed = 3.3;
    const last = o.pts[o.pts.length - 1];
    F.nbGoal = { x: last[0], z: last[1] }; F.nbDT = rt.t;
    g.onArrive = () => { nbSet(rt, o.then || 'E', { at: F.nbGoal }); if (o.done) o.done(); };
  } else { g.order = 'hold'; g.anchor = { x: o.at.x, z: o.at.z }; g.onArrive = null; if (o.facing != null) g.facing = o.facing; }
}
// 11/18 cloud-06（司令塔の決め (a)・kaito「少し軽く」）：本堂→本堂の内→移る→御殿の段の変わり目で、本人の命を半ばまで戻す（一息つく間）。
//   一太刀の重さ・敵の数・同時に打ってくる数は変えない。半ばより多ければそのまま
// 11/18 19:45 持ち主 クラウド（act bot 1921 の二回目：御殿を出て裏門へ落ちる段で、表の段に出た前を埋める新手十六人が御殿の西の口 (-61,92) に詰め、
//   本人が命6のまま六十秒囲まれ、落ちる段が二百五十秒かかった）。上様と退く段からは前を埋める新手を出さないので、寺の内に残った新手も
//   退く段の始めと御殿を出る時に片付ける：本人から二十歩より遠い者は消し、近い組は東の表門の外へ退かせる
function clearTeraReserve(rt) {
  const me = rt.player.u.pos;
  for (const g of rt.army.groups || []) {
    if (!g || g.team !== 1 || g.routed || !(g.isReserve || g.name === '新手')) continue;
    let near = false, inside = false;
    for (const u of g.units) if (u.alive && inTera(u.pos.x, u.pos.z, 3)) inside = true;
    // 11/19 クラウドし（【難】act bot 0825：470秒 end1 で新手十一人が attack のまま棒立ち）：築地の外の通りに残った前を埋める新手は、
    //   寺の内の本人を攻めの下知で狙い続けて塀に阻まれ立ち尽くす。本人から二十五歩より遠い組は、その場で寺を囲む二線として構えさせる（近づけば斬り合う）
    if (!inside) {
      let far = true;
      for (const u of g.units) if (u.alive && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) <= 25) { far = false; break; }
      if (far && g.order === 'attack') {
        const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.aggro = 4; g.focus = null;
        for (const u of g.units) if (u.alive) u.target = null;
      }
      continue;
    }
    for (const u of [...g.units]) if (u.alive) { if (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 20 && !(K1225FV && inFrameSpot(rt, u.pos.x, u.pos.z, 1.5))) rt.army.despawn(u); else near = true; }   // 12/25 映っている者は消さない（K1225FV）
    if (near) k15Rout(rt, g, { x: -5, z: g.center().z });
  }
}

function honnoBreath(rt) {
  const u = rt.player?.u;
  if (!u?.alive || rt.G?.lord) return;
  if (u.hp < u.maxHp * 0.5) u.hp = u.maxHp * 0.5;
}
// 名のある者の遠い声は共通の使番が運ぶ。無名の叫びは近い実兵だけ。
// 話し手が倒れたり、遠く離れたりした場合も、戦の進行自体は止めない。
function honnoSay(rt, speaker, text, duration = 4) {
  if (!speaker || speaker === '使番') { rt.say(speaker, text, duration); return; }
  const F = rt.flags, p = rt.player.u.pos;
  let from = null;
  for (const u of rt.army.units) {
    if (u.alive && u.name === speaker) { from = u; break; }
  }
  if (!from && speaker === '織田信長' && rt.G.lord && rt.player.u.alive) from = rt.player.u;
  if (from) {
    // 信長で遊ぶ時は共通の使番を使わないので、聞こえる範囲だけ。
    // 狭い寺の中。使番に運ばせず、叫び声として届く所（四十歩）までは、その場で聞こえる。
    const d = Math.hypot(from.pos.x - p.x, from.pos.z - p.z);
    if (rt.G.lord ? d <= 25 : d <= 12) rt.say(speaker, text, duration);
    else if (!rt.G.lord && d <= 40) rt.say(`${speaker}（遠くで）`, text, duration);
    return;
  }
  const group = speaker === '小姓' ? F.kosho
    : speaker === '門番' || speaker === '馬廻' ? F.uma
    : speaker === '御所の侍' || speaker === '御所の組頭' ? F.tada : null;
  let nearest = 25;
  for (const u of group?.units || rt.army.units) {
    if (!u.alive || u.isStruct || u.isPlayer || u.noTarget) continue;
    if (speaker === '明智の侍' ? u.team !== 1 : u.team !== 0) continue;
    // 名のある人物を、亡くなった別人の代わりの話し手にしない。
    if (!group && speaker !== '足軽' && speaker !== '明智の侍') continue;
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    if (d < nearest) { nearest = d; from = u; }
  }
  if (from) rt.say(speaker, text, duration);
}
const nbSay = (rt, s, t = 3) => honnoSay(rt, '織田信長', s, t);
// 11/20 K419：上様の横に着いたら、三つの台詞が順に自動で進む（上様は声の方へ向き直る）
function honnoK419(rt) {
  const F = rt.flags;
  if (F.k419T) return;
  F.k419T = rt.t;
  const nb = F.nb;
  if (nb?.alive) { const q = rt.player.u.pos; nb.heading = nb.facing = Math.atan2(q.x - nb.pos.x, q.z - nb.pos.z); }
  // 共通の部品（auto_talk.js）で流す（話し手の向き直しは上で済み・話す関数は honnoSay）
  playAutoTalk(rt, { who: null, face: false, say: (sp, t, d) => honnoSay(rt, sp, t, d), lines: [['織田信長', '何事か。……如何なる者の企てぞ', 0, 2.4], ['森蘭丸', '明智日向守の謀反にございます！', 2.6, 2.6], ['織田信長', '是非に及ばず', 2.8, 2.5]] }, () => F.hp === 1 && !F.ending);
}
// 得物と実際の射撃・間合いを一緒に替える。形は設営時に二つだけ用意する。
function nbWeapon(rt, kind) {
  const F = rt.flags;
  if (kind === 'sword' && !F.nbWeapons.sword) F.nbWeapons.sword = makeWeapon('sword');
  honnoArm(F.nb, kind, F.nbWeapons[kind]);
}
// 12/16 Kaito（kaito 12/16 の本能寺の信長の手本の写真 docs/kaito_refs_all/honnoji_nobunaga_1216_187〜190：縁で鉄砲を構え、槍を持って立ち、終いは刀を下げて立つ）：
//   手の得物を持ち替える（弓・鉄砲・槍・刀）。織田編の本能寺（信長公記の弓→槍→刀）と、もしも編の if06（鉄砲→槍→刀）で同じ手を使う
export function honnoArm(u, kind, w) {
  if (!u || !w) return;
  if (u.wpn) u.hand.remove(u.wpn);
  u.hand.add(w); u.wpn = w; u.wpnKind = u.lookWeapon = u.look.weapon = kind;
  u.type = kind === 'bow' ? 'bow' : kind === 'gun' ? 'gun' : 'samurai';
  u.range = kind === 'bow' ? 60 : kind === 'gun' ? 55 : 0; u.reach = kind === 'bow' ? 1.6 : kind === 'sword' ? 1.9 : kind === 'gun' ? 1.8 : 2.8;
  u.cdBase = kind === 'bow' ? 2.6 : kind === 'sword' ? 1.3 : kind === 'gun' ? 3.2 : 1.7; u.atk = null; u.target = null; u.sidearm = false; poseArms(u);
  if (kind === 'bow') u.arrowAmmo = 24;   // K380：射た数を数える元（二本で弦が切れる）
  if (kind === 'gun') u.gunAmmo = 6;
}

// 11/19 クラウドし（K380・要件書27「室内戦：長槍は使いにくい。刀・短槍。戦場が数mの廊下まで縮む」）：
//   寺の棟（本堂・御殿・控えの間）の内へ入って一秒足らずで、本人は槍を置いて刀を抜く（鞘走りの音と手の武器が絵の知らせ・字は出さない）。
//   棟を出て一秒半で槍へ戻す。棟の内で本人が自ら槍へ持ち替えたら、その後は替えない。初めの一度だけ近習が一言。
function honnoRoomSword(rt, dt) {
  const F = rt.flags, P = rt.player;
  if (!F.T || (F.step || 0) >= 3 || F.ending || !P?.switchWeapon || !P.hasKatana) return;
  if (P.weapon !== 'spear' && P.weapon !== 'sword') return;
  // 12/10 クラウドか（おかしい所 790「襲われる前〔137秒〕に蘭丸『槍は梁に閊える。刀を抜け！』」）：
  //   明け方の見回りで寺の棟に入っただけで持ち替えと台詞が出ていた。鬨の声（F.honnoShoutT）の前は替えない・言わない（?k790=0 で前）。
  if (F.honnoShoutT == null && !(typeof location !== 'undefined' && location.search.includes('k790=0'))) return;
  const p = P.u.pos, inside = !!hallAt(F.T, p.x, p.z);
  const R = F.roomSw || (F.roomSw = { inT: 0, outT: 0, auto: false, off: false });
  if (R.auto && inside && P.weapon !== 'sword') { R.auto = false; R.off = true; }   // 本人が自ら槍へ戻した
  if (!inside) R.off = false;
  R.inT = inside ? R.inT + dt : 0; R.outT = inside ? 0 : R.outT + dt;
  if (inside && !R.off && !R.auto && P.weapon === 'spear' && R.inT > 0.7) {
    P.switchWeapon('sword'); R.auto = P.weapon === 'sword';
    if (R.auto && !F.roomSwSaid) { F.roomSwSaid = true; honnoSay(rt, F.ran?.alive ? '森蘭丸' : '小姓', '槍は梁に閊える。刀を抜け！', 2.4); }
  } else if (!inside && R.auto && R.outT > 1.5) {
    R.auto = false; if (P.weapon === 'sword') P.switchWeapon('spear');
  }
}

// 寺の建物の中：まっすぐ行けない相手へは、壁・襖の口（戸の開き）の手前と向こうを順にたどる（army_think の doorVia）
function honnoDoor(rt, u, to) {
  const T = rt.flags.T;
  if (!T || !T.halls) return null;
  const inH = (h, p) => p.x > h.x0 - 1.5 && p.x < h.x1 + 1.5 && p.z > h.z0 - 1.5 && p.z < h.z1 + 1.5;
  let any = false;
  for (const h of T.halls) if (!h.blocked && (inH(h, u.pos) || inH(h, to))) { any = true; break; }
  if (!any || patrolClear(rt, to.x, to.z, u.pos)) return null;
  let best = null, bd = 1e9;
  for (const h of T.halls) {
    if (h.blocked || !(inH(h, u.pos) || inH(h, to))) continue;
    // 12/12 クラウド本能寺の持ち主（重さ・捨て物）：戸ごとに [-1, 1] の配列を作っていた → 数の輪に（同じ順・同じ答え）
    for (const d of h.doors) for (let s = -1; s <= 1; s += 2) {
      const x = d.x + (d.alongX ? 0 : s * 0.9), z = d.z + (d.alongX ? s * 0.9 : 0);
      const du = Math.hypot(x - u.pos.x, z - u.pos.z);
      if (du < 0.35) continue;
      const c = du + Math.hypot(to.x - x, to.z - z);
      if (c >= bd || !patrolClear(rt, x, z, u.pos)) continue;
      best = { x, z }; bd = c;
    }
  }
  return best;
}

// 踏み込む口のまわりで、口から壁・柱を越えずに行ける空いた所（近い順。人と人は 0.8m あける）
const ENTER_OFF = (() => { const L = []; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) L.push([i * 0.8, j * 0.8]); return L.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)); })();
function enteredSpot(rt, at, used) {
  const from = { x: at.x, y: rt.world.heightAt(at.x, at.z), z: at.z };
  const lim = rt.world.def.moveLim || 176;
  // K454：口の外から踏み込む組を、閉じた戸の向こう（別の建物・部屋の中）の空きへ散らさない
  const T = rt.flags.T, h0 = T ? hallAt(T, at.x, at.z) : null;
  for (const [dx, dz] of ENTER_OFF) {
    const x = at.x + dx, z = at.z + dz;
    if (Math.abs(x) > lim - 1 || Math.abs(z) > lim - 1 || !rt.world.walkable(x, z, from.y)) continue;
    if (T && hallAt(T, x, z) !== h0) continue;
    if (used.some((p) => Math.hypot(p.x - x, p.z - z) < 0.79)) continue;
    if (!patrolClear(rt, x, z, from)) continue;
    return { x, z };
  }
  return null;
}

// 11/20 kaito（K454・K436・K437 の続き）「戸が閉まっているのに中に兵が湧く。外から戸を開けて入ってくる形に」：
//   踏み込む組（o.entered）の出どころが本堂・御殿・書院・宿坊の中（hallAt）なら、その建物の外の戸の前（建物の外・本人から五 m より遠い）へ出どころを移し、
//   戸の外 → 戸 → 戸の内 → 元の出どころ → 元の行き先 の順に歩かせる。戸へ歩いて来た兵は自分で戸を横へ引いて入る（honno_tera.js npcOpenPanels）。
//   戸の外から戸までの間に壁があれば（建物の中の仕切りの戸）使わない。元の出どころに一番近い戸を選ぶ。
function doorEntry(rt, path) {
  const T = rt.flags.T, P = rt.player?.u;
  if (!T || !P || !path?.length) return path;
  if (typeof location !== 'undefined' && location.search.includes('nok454')) return path;   // 前の形と比べる時だけ（遊ぶ人の画面では使わない）
  const [sx, sz] = path[0], h = hallAt(T, sx, sz);
  if (!h || !h.panels?.length) return path;
  const W = rt.world, hx = (h.x0 + h.x1) / 2, hz = (h.z0 + h.z1) / 2;
  const inHall = (x, z) => T.halls.some((q) => x > q.x0 - 0.4 && x < q.x1 + 0.4 && z > q.z0 - 0.4 && z < q.z1 + 0.4);
  let best = null, bd = 1e9;
  for (const p of h.panels) {
    if (!p.alive || p.keepShut) continue;
    const nx = p.az, nz = p.ax, s = (p.x - hx) * nx + (p.z - hz) * nz >= 0 ? 1 : -1;
    for (let k = 2.1; k <= 4.9; k += 0.7) {
      const x = p.x + nx * s * k, z = p.z + nz * s * k;
      if (inHall(x, z)) continue;
      const y = W.heightAt(x, z);
      if (!inTera(x, z, -1) || !W.walkable(x, z, y) || Math.hypot(x - P.pos.x, z - P.pos.z) < 5) break;
      if (!patrolClear(rt, p.x + nx * s * 0.45, p.z + nz * s * 0.45, { x, y, z })) break;
      const d = Math.hypot(p.x - sx, p.z - sz) + k * 0.3 + (p.open > 0.5 ? 2.5 : 0);   // 閉じた戸を先に（開けて入る形を見せる）
      if (d < bd) { bd = d; best = { x, z, p, nx: nx * s, nz: nz * s }; }
      break;
    }
  }
  if (!best) return path;
  const { p, nx, nz } = best;
  return [[best.x, best.z], [p.x + nx * 0.5, p.z + nz * 0.5], [p.x - nx * 1.1, p.z - nz * 1.1], ...path];
}

// 囲みから同じ位置で実兵へ替える。既存の兵を使い切れば架空の新手を作らない。
function akechi(rt, name, path, list, o = {}) {
  const F = rt.flags;
  if (F.ending || o.active && !o.active()) return null;
  const n = list.reduce((v, q) => v + q.n, 0);
  let alive = 0;
  for (const u of rt.army.units) if (u.alive && !u.group?.honnoRingGuard) alive++;   // K449 の塀の外の囲み（据えた兵）は枠に数えない
  if (alive + n > 240) {
    // 枠が空くまで外の同じ備えで待つ。兵を捨てず、一秒に一度だけ試す。
    const hp = F.hp, step = F.step, stage = F.k15stage;
    rt.after(1, () => {
      if (!F.ending && !rt.over && rt.player.u.alive && F.hp === hp && F.step === step && F.k15stage === stage &&
          (rt.G.lord || F.step < 3)) akechi(rt, name, path, list, o);
    });
    return null;
  }
  if (!o.entered && inTera(path[0][0], path[0][1])) {
    const entry = path[0][1] > 90 ? IN.katte : IN.main;
    path = [...entry, ...path];
  }
  // K454：踏み込む組の出どころが建物の中なら、外の戸の前から戸を開けて入らせる
  if (o.entered && !o.hold) path = doorEntry(rt, path);
  const at = { x: path[0][0], z: path[0][1] };
  // 前の波や守り手の足元へ新手を重ねない。空きが無い間は外の備えで待つ。
  // 人数を引く前に調べ、待ち直しで囲みの兵を減らさない。
  const entrySpots = [];
  if (o.entered) {
    const y = rt.world.heightAt(at.x, at.z);
    const used = rt.army.units.filter((u) => u.alive && !u.isStruct &&
      Math.abs(u.pos.y - y) < 3 && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < 7).map((u) => u.pos);
    for (let i = 0; i < n; i++) {
      const spot = enteredSpot(rt, at, used);
      if (!spot) {
        const hp = F.hp, step = F.step, stage = F.k15stage;
        rt.after(1, () => {
          // 空き待ちの間に持ち場が変わったら、前の間へ新手を出さない。
          if (!F.ending && !rt.over && rt.player.u.alive && F.hp === hp && F.step === step && F.k15stage === stage &&
              (rt.G.lord || F.step < 3)) akechi(rt, name, path, list, o);
        });
        return null;
      }
      entrySpots.push(spot); used.push(spot);
    }
  }
  const role = o.role || (at.x < TERA.x0 ? 'west' : at.z < TERA.z0 ? 'north' : at.z > TERA.z1 ? 'south' : 'east');
  // 囲みの寄せ手（o.far）は、その方角の塀の外の備えから人数を引く（寺の奥からは百歩より遠い）
  const R = o.far || 100;
  // 外の備えの端が戦場をはみ出しても、実兵は移動できる範囲から選ぶ。
  const lim = rt.world.def.moveLim || 176;
  // 通りの遠景には町屋と重なる兵もいる。建物・柱・塀の中の者は実兵に替えない。
  const outside = (x, z) => {
    if (!Number.isFinite(x) || !Number.isFinite(z) || inTera(x, z) || Math.abs(x) > lim - 2 || Math.abs(z) > lim - 2) return false;
    const at = { x, y: rt.world.heightAt(x, z), z };
    return Number.isFinite(at.y) && patrolClear(rt, x, z, at);
  };
  let host = (F.aHost || []).find((h) => h.honnoRole === role && h.left(at.x, at.z, R) >= n)
    || (role === 'east' ? (F.aHost || []).find((h) => h.honnoRole === 'reserve' && h.left(at.x, at.z, R) >= n) : null);
  let pts = host ? host.take(at.x, at.z, n, R, null, outside) : [];
  // 囲みの寄せ手は、その方角が尽きれば、ほかの方角の備えから回す（塀の内に掛かる兵は数えない）
  // 口の備えが尽きた時は、ほかの備えの近い者から回す（寄せ手が来ないまま段を過ごさない）
  // 11/13 クラウドし（K281）：表門の波は門前の控え・先手から先に引く（北の備えから九十歩回って来ると、門の段の九十秒に通りが空いていた）
  const hostOrder = role === 'east' ? [...(F.aHost || [])].sort((a, b) => (b.honnoRole === 'reserve') - (a.honnoRole === 'reserve')) : (F.aHost || []);
  if (role === 'east' && pts.length && pts.length < n && !o.far) {
    const rs = (F.aHost || []).find((h) => h.honnoRole === 'reserve' && h !== host);
    if (rs) pts = pts.concat(rs.take(at.x, at.z, n - pts.length, R, null, outside));
  }
  if (!pts.length) for (const h of hostOrder) {
    if (h === host) continue;
    pts = h.take(at.x, at.z, n, o.far ? R : 1e9, null, outside);
    if (pts.length) { host = h; break; }
  }
  // 表庭の乱戦の組（o.fill）は、一つの備えで足りない分を、ほかの備えから足して人数をそろえる
  //   （10/30 測り：表門の先手の備えから4人しか引けず、表庭へ押し込む組が12人中4人・斬り合いの組は0人だった）
  if (o.fill && pts.length < n) for (const h of F.aHost || []) {
    if (h === host || pts.length >= n) continue;
    pts = pts.concat(h.take(at.x, at.z, n - pts.length, 1e9, null, outside));
  }
  // 御殿へ踏み込む組（o.entered）は口の内の空きに立つので、外の備えが尽きていても出す
  //   （11/11 クラウドわ act bot：八分余りの斬り合いで備えが尽き、御殿の段の寄せ手が一人も出ず、守りの秒が貯まらず時間切れ）。
  if (o.entered && pts.length < n) pts = pts.concat(entrySpots.slice(pts.length).map((s) => ({ x: s.x, z: s.z, yaw: 0 })));
  if (!pts.length) return null;
  // 寄せ手は具足と桔梗の指物。侍の兜と肩の具足を残し、小袖の供と形でも見分ける。
  const dressed = dress(list.map((s) => ({ ...s, o: {
    ...(s.type === 'samurai' ? { hat: 'kabuto_m', sode: true, saya: true } : {}), ...s.o,
  } })), AKECHI);
  // 12/12 クラウドせ（重さ）：o.q の組（門の段の四つの手）は一コマ二人ずつ組み（bhelp の queue）、揃った時に外の備えの立ち位置へ置く。?k1212wv=0 で前
  const qd = !!(o.q && K1212WV);
  // 12/12 クラウド本能寺の持ち主（act bot 0842 の★★ 246秒：揃ってから外の備えの立ち位置へ置き直すので、先に組めた一の手の兵が出た所から6〜9m 飛んだ）：
  //   組めた兵はその同じコマのうちに（段取りの update は兵の更新の後・honnoAkPlaceTick）立ち位置へ置く。揃った時は残りを置いて締める。?k1212ap=0 で前（揃ってから置く）
  const apNow = qd && K1212AP;
  const g = enemyGroup(rt, { ...(qd ? { queue: (gg) => { if (!rt.over) { if (apNow) { placeNew(gg); placeEnd(gg); gg._akDone = true; } else place(gg); } } } : {}), fixed: true, fullStrength: true, noGuard: true, faction: 'akechi', name, anchor: o.entered ? at : pts[0], facing: o.entered ? 0 : host.rotation.y,
    width: o.width || 4, aggro: o.aggro || 9, morale: 100, noRout: true, fleeDir: { x: 0, z: 1 }, dmgMult: o.dmg ?? 1,
    order: 'path', seekRange: 22, formation: 'column', colW: 2, spacing: 1.4 }, dressed);
  function placeNew(g) {
    for (const u of [...g.units]) {
      if (u._akP) continue;
      u._akP = true;
      const i = g._akN || 0; g._akN = i + 1;
      placeOne(u, i);
    }
  }
  function placeEnd(g) {
    if (g.honnoMainEntry) for (const u of g.units) u.honnoEntryWant = { x: 0, z: 0 };
  }
  function placeOne(u, i) {
    const q = pts[i];
    u.nanori = `敵の兵。明智が家来、${u.name || '参る'}！`;
    if (!q) { rt.army.despawn(u); return; }
    let x = q.x, z = q.z;
    if (o.entered) { const s = entrySpots[i]; x = s.x; z = s.z; }
    u.pos.set(x, rt.world.heightAt(x, z), z);
    u.heading = o.entered ? 0 : q.yaw;
    if (!o.entered) for (let k = 0; k < 8 && rt.army.solidBlocked(u, u.pos.x, u.pos.z); k++) rt.army.collide(u, 0.1);
  }
  function place(g) {
  for (let i = 0; i < g.units.length; i++) {
    const u = g.units[i], q = pts[i];
    u.nanori = `敵の兵。明智が家来、${u.name || '参る'}！`;
    if (!q) { rt.army.despawn(u); continue; }
    // 寺内の先鋒も外の備えから人数を引く。踏み込む口と同じ間（壁・柱の向こうでない所）に詰めて置く。
    //   前は口から北へ二列に並べ、御殿の北の壁の外に出た者が中へ入れず突っ立っていた（10/10 kaito「敵勢攻めてこない」）
    let x = q.x, z = q.z;
    if (o.entered) { const s = entrySpots[i]; x = s.x; z = s.z; }
    u.pos.set(x, rt.world.heightAt(x, z), z);
    u.heading = o.entered ? 0 : q.yaw;
    // 11/16 クラウドす（K168）：外の備えから引いた者が東の町家の中に立っていた（明智の二の手・三の手が (-14,74)・(0,74) の家の中）。家の外へ押し出す
    if (!o.entered) for (let k = 0; k < 8 && rt.army.solidBlocked(u, u.pos.x, u.pos.z); k++) rt.army.collide(u, 0.1);
  }
    if (g.honnoMainEntry) for (const u of g.units) u.honnoEntryWant = { x: 0, z: 0 };
  }
  g.honnoMainEntry = role === 'east' && !o.hold && !o.entered;
  g.honnoFollowPath = !!o.followPath;
  if (!qd) place(g);
  else if (apNow && !g._akDone) { placeNew(g); (F.akPend || (F.akPend = [])).push({ g, placeNew }); }
  // 北の口へ向かう組を東の備えから引いた時は、築地の北東の角の外を回らせる（11/11 クラウドさ：脇門の明智勢が東の築地の外 (-31,10) に
  //   突き当たったまま二十秒以上動かなかった。角を回る道が無く、脇門へ真っ直ぐ向かって塀に押し付けられていた）
  //   南東の角も同じ（11/11 クラウドか：門へ詰める明智勢が南東の角 (-33,103) に押し付けられ六人が重なって止まった）。
  //   北の塀へ寄せる組を西の備えから引いた時も北西の角 (-176,56 で重なって止まった)。備えと行き先が築地の別の辺なら、角の外を回す。
  let pre = null;
  if (!o.entered && pts.length) {
    const cx = pts.reduce((v, q) => v + q.x, 0) / pts.length, cz = pts.reduce((v, q) => v + q.z, 0) / pts.length;
    const side = (x, z) => {
      const d = { w: TERA.x0 - x, e: x - TERA.x1, n: TERA.z0 - z, s: z - TERA.z1 };
      let k = null, m = -2;
      for (const key in d) if (d[key] > m) { m = d[key]; k = key; }
      return k;
    };
    const C = { nw: [TERA.x0 - 6, TERA.z0 - 7], ne: [TERA.x1 + 6, TERA.z0 - 7], sw: [TERA.x0 - 6, TERA.z1 + 7], se: [TERA.x1 + 6, TERA.z1 + 7] };
    const corner = (p, q) => C[(p === 'n' || p === 's' ? p + q : q + p)];
    const hs = side(cx, cz), ts = side(at.x, at.z);
    if (hs && ts && hs !== ts) {
      const opp = { n: 's', s: 'n', w: 'e', e: 'w' };
      if (opp[hs] !== ts) pre = [corner(hs, ts)];
      else {
        // 向かいの辺：近い方の脇を回る
        const via = hs === 'n' || hs === 's' ? (cx + at.x) / 2 < (TERA.x0 + TERA.x1) / 2 ? 'w' : 'e'
          : (cz + at.z) / 2 < (TERA.z0 + TERA.z1) / 2 ? 'n' : 's';
        pre = [corner(hs, via), corner(via, ts)];
      }
    }
  }
  // 門を破った後も、口を通ってから敵を追う。塀越しに本堂へ直進させない。
  g.entryPath = path.map((p) => [p[0], p[1]]);
  g.path = o.gate?.alive ? [g.entryPath[0]] : g.entryPath; g.pathIdx = 0;
  if (pre) g.path = [...pre, ...g.path];   // 角は初めの一度だけ。門が破れた後の歩き直し（entryPath）には入れない
  // 一人ずつ道を踏む組（followPath）は、隊が着いて塀を打つ・斬り掛かる段になっても、塀の外に遅れた者を角を回る道で寄せる（moveWay）
  g.honnoRoute = o.followPath ? [...(pre || []), ...g.entryPath] : null;
  const arrive = (gg) => { if (o.gate?.alive) {
    // 塀（一間 6m）を打つ組は、縦隊の二筋のまま塀の一点へ寄せず、先に塀に沿って横一列に開いてから打つ
    //   （11/11 クラウドけ の bot：北の塀へ寄せる明智勢が塀の一点に重なって止まった）
    if (o.gate.seg && !gg._wallSpread) {
      gg._wallSpread = true; gg.order = 'hold'; gg.formation = 'line'; gg.spacing = 2; gg.width = Math.max(2, gg.count); gg.gate = o.gate;
      const sg = o.gate.seg, mx = (sg[0] + sg[2]) / 2, mz = (sg[1] + sg[3]) / 2;
      gg.anchor = { x: gg.anchor.x, z: gg.anchor.z }; gg.facing = Math.atan2(mx - gg.anchor.x, mz - gg.anchor.z);
      rt.after(2.5, () => { if (!rt.over && gg.gate === o.gate && o.gate.alive && gg.order === 'hold') { gg.order = 'assault'; gg.assault = hitGate(o.gate); } });
      return;
    }
    gg.order = 'assault'; gg.assault = hitGate(o.gate); gg.gate = o.gate; return; }
    // 歩く間に門や塀がほかの手で破れていたら、口の外（入口の一点目）で attack にせず、口を通る道を歩き直す
    //   （11/11 クラウドわ act bot：裏手の明智勢が塀の外 (-61,-16) で53m 先の上様へ寄せ、破れ目の脇の塀に張り付いて止まった）
    const last = gg.path?.[gg.path.length - 1], end = gg.entryPath[gg.entryPath.length - 1];
    if (o.gate && last && (last[0] !== end[0] || last[1] !== end[1])) { gg.order = 'path'; gg.path = gg.entryPath; gg.pathIdx = entryIdx(rt, gg); gg.gate = null; gg.assault = null; gg.onArrive = arrive; return; }
    gg.order = 'attack'; gg.formation = 'line'; gg.spacing = 1.5; gg.seekRange = o.seek || 24; if (o.player) gg.focus = rt.player.u; else if (o.nb && F.nb && F.nb.alive) gg.focus = F.nb; else if (o.foe?.alive) gg.focus = o.foe; };
  g.onArrive = arrive; g._honnoArrive = arrive;
  if (o.hold) { g.order = 'hold'; g.anchor = { x: at.x, z: at.z }; g.formation = 'line'; g.aggro = o.aggro || 30; }
  else g.order = 'path';
  if (o.player && g.order !== 'path') g.focus = rt.player.u;
  else if (o.nb && F.nb && F.nb.alive && g.order !== 'path') g.focus = F.nb;
  g.honnoHp = F.hp; F.foes.push(g);
  // 寺内の先鋒は異変の鬨と重ねない。後続も同じ鬨を続けて鳴らさない。
  if (!o.entered && rt.t - (F.honnoShoutT ?? -99) >= 8) {
    F.honnoShoutT = rt.t; rt.army.play('eshout', at, 1.2);
  }
  return g;
}
// 築地を乗り越えて境内へ飛び込む明智の小勢。塀の内側の通れる所に降り、上様を目がけて来る。
function climbIn(rt, pts, list, call, to) {
  const F = rt.flags;
  if (F.ending || rt.over) return null;
  const [x, z] = pts.find(([px, pz]) => rt.world.walkable(px, pz, rt.world.heightAt(px, pz))) || pts[0];
  const goal = to || (F.nb && F.nb.alive ? [F.nb.pos.x, F.nb.pos.z] : [PT.gateIn.x - 4, PT.gateIn.z]);
  const g = akechi(rt, '塀を越えた明智勢', [[x, z], goal], list, { entered: true, nb: true });
  if (!g) return null;
  // 近い塀の上から降り口へ移す。旗も人と一緒に降ろし、地上の道筋は保つ。
  for (let i = 0; i < g.units.length; i++) {
    const u = g.units[i];
    let nearest = null, best = 12 * 12;
    for (const wall of F.T.walls) {
      if (!wall.alive || !wall.seg) continue;
      const [ax, az, bx, bz] = wall.seg, dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((u.pos.x - ax) * dx + (u.pos.z - az) * dz) / (dx * dx + dz * dz || 1)));
      const wx = ax + dx * t, wz = az + dz * t, d = (wx - u.pos.x) ** 2 + (wz - u.pos.z) ** 2;
      if (d < best) { best = d; nearest = { x: wx, z: wz, y: rt.world.heightAt(wx, wz) + (wall.h || 2.6), start: rt.t + i * 0.22 }; }
    }
    u.honnoClimb = nearest;
  }
  rt.army.play('eshout', { x: x + 3, z }, 1.1);
  // 12/05 クラウド 本能寺の持ち主（K745 の残り）：撃ち手のいない硝煙は出さない。築地を越える足の土埃にする
  rt.world.dustCloud?.(x + 1.5, z, false);
  if (call) rt.bark(call, true);
  return g;
}
// ---- 囲まれる絵（kaito 10/10「敵勢にめっちゃ囲まれてやばいみたいな感じにして」） ----
// 塀の外を埋める桔梗の旗と松明。六十メートルの内では軽い兵の形は隠れるので、旗と火だけを二重の並びで立てる。
// 幟の竿・布・松明の竿・火をそれぞれ一つの InstancedMesh にまとめ、描く回数を四つに抑える。
// 11/14 クラウドす（K289 写真）：細く高い竿の先の円錐の火が、通りに並ぶ街灯に見えた。地に挿した松明の高さ（約2.6m）に下げ、
//   先に松の割り木を束ねた太い頭を付け、火は束の上で燃える形にする（形は一つにまとめ、描く回数は増やさない）。
const RING_POLE = mergeGeometries([
  new THREE.CylinderGeometry(0.04, 0.055, 2.3, 5).translate(0, 1.15, 0),
  new THREE.CylinderGeometry(0.11, 0.075, 0.6, 6).translate(0, 2.55, 0),
], false);
const RING_FLAME = new THREE.ConeGeometry(0.2, 0.8, 5).translate(0, 3.2, 0);
// 黒い竿は夜に鉄の街灯の柱に見える。割った竹・生木の明るい茶にする（11/14 クラウドさ）
const RING_POLE_MAT = litWood({ color: 0x6a5238 });
const RING_FLAME_MAT = new THREE.MeshBasicMaterial({ color: 0xff6418, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
// 松明の火の照り（丸くぼかした点。全部で一回の描画）
let RING_GLOW_MAT = null;
function ringGlowMat() {
  if (RING_GLOW_MAT) return RING_GLOW_MAT;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,150,60,1)'); gr.addColorStop(0.25, 'rgba(255,105,30,0.5)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  RING_GLOW_MAT = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 2.6, sizeAttenuation: true, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  return RING_GLOW_MAT;
}
// 12/28 kaito の手本：寺の周りを水色の幟が埋める。水色に変えたので灰色のビルの列には見えない。
const HONNO_RING_FLAGS = true;
function honnoRing(rt) {
  const W = rt.world, F = rt.flags;
  const proto = nobori(W, 0, 0, 'akechi', 6.4);
  // 竿は布の子。外側の子を使うと布を二重に描き、竿のない幟になる。
  const flagSrc = proto.userData.flag, staffSrc = flagSrc.children[0], yaw0 = proto.rotation.y;
  const rr = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.7) * 43758.5453; return v - Math.floor(v); };
  const flags = [], torches = [];
  // 四辺：[始まり, 終わり, 外向き]
  const sides = [[[TERA.x1, TERA.z0], [TERA.x1, TERA.z1], [1, 0]], [[TERA.x0, TERA.z0], [TERA.x0, TERA.z1], [-1, 0]],
    [[TERA.x0, TERA.z0], [TERA.x1, TERA.z0], [0, -1]], [[TERA.x0, TERA.z1], [TERA.x1, TERA.z1], [0, 1]]];
  for (const [[ax, az], [bx, bz], [nx, nz]] of sides) {
    const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len;
    for (const [off, shift, step] of [[3.6, 0, 4.4], [8.2, 2.2, 4.4], [13, 1.1, 6.5]]) {
      for (let s = 1.5 + shift; s < len - 1; s += step) {
        const j = rr(ax + s, az + off, 1);
        const along = s + (rr(ax + s, az + off, 2) - 0.5) * step * .7;
        const x = ax + tx * along + nx * (off + (j - 0.5) * 2.4), z = az + tz * along + nz * (off + (j - 0.5) * 2.4);
        // 10/29：塀の外を巡る三重の幟は、朝靄で灰の四角の列になり、地平に並ぶ高い建物（ビル）に見えた（東の側も同じ）。
        // 囲みの幟は立てず、松明の火の列で囲みを見せる。桔梗の旗は門前の寄せ手（P2）と備の旗だけ。
        if (HONNO_RING_FLAGS) flags.push([x, z, j]);
        // 11/14 クラウドす（K289 写真）：塀から2.4〜4.2m の列は外堀（塀から0.8〜4.8m）の水の中と表門の土橋の上に竿が立っていた。
        //   堀の外の岸（塀から6m 余り）へ出し、門・脇門の口の前（土橋と通り道）には立てない。
        const tPush = (px, pz) => {
          for (let k = 0; k < 4 && teraMoatDepth(px, pz) > 0; k++) { px += nx * 1.5; pz += nz * 1.5; }
          if (teraMoatDepth(px, pz) > 0) return;
          if ([...Object.values(GATES), { ...CLIMB, w: 4 }].some((g) => Math.hypot(px - g.x, pz - g.z) < g.w / 2 + 5)) return;
          // 11/14 クラウドさ（K289 写真）：岸の線に同じ間で並ぶと、まだ通りの街灯の列に見えた。
          //   三割ほど抜き、通りに沿って前後へ・岸から外へ散らして、手に持つ兵の群れの不揃いな火にする。
          const r1 = rr(px, pz, 8), r2 = rr(px, pz, 9);
          if (r1 < 0.3) return;
          px += tx * (r2 - 0.5) * 3.2 + nx * r1 * 2.2; pz += tz * (r2 - 0.5) * 3.2 + nz * r1 * 2.2;
          torches.push([px, pz]);
        };
        if (off < 4 && Math.round(s / step) % 2 === 0) tPush(x + tx * 1.6 + nx * 2.6, z + tz * 1.6 + nz * 2.6);
        if (off > 4 && off < 9 && Math.round(s / step) % 3 === 1) tPush(x - tx * 1.2, z - tz * 1.2);
      }
    }
  }
  const grp = new THREE.Group();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const inst = (geo, mat, list, f) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => { f(it, v, e, sc); q.setFromEuler(e); m.compose(v, q, sc); im.setMatrixAt(i, m); });
    im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false;
    grp.add(im); return im;
  };
  const place = ([x, z, j], P, E, S) => {
    P.set(x, W.heightAt(x, z), z);
    E.set((j - 0.5) * 0.08, yaw0 + (j - 0.5) * 0.3, (rr(x, z, 3) - 0.5) * 0.08);
    // 竿と布を同じ比率で縮め、塀の上の高さが揃った看板の列にしない。
    const width = .9 + j * .2;
    S.set(width, .72 + rr(x, z, 4) * .3, width);
  };
  if (flags.length) {
    inst(staffSrc.geometry, staffSrc.material, flags, place);
    inst(noboriClothLite(6.4), flagSrc.material, flags, place);
  }   // 囲みの幟は数が多いので、割りを減らした布
  // 挿した竿は少しずつ傾ける（真っ直ぐに揃うと街灯の列に見える）。照りの点も傾いた先に置く
  // 高さも 0.6〜1 倍に散らす（手に掲げる低い火と、地に挿した火が混じる）。照りの点も同じ倍率で置く
  const tilt = (x, z, E) => E.set((rr(x, z, 5) - 0.5) * 0.5, rr(x, z, 7) * 6.28, (rr(x, z, 6) - 0.5) * 0.5, 'YXZ');
  const tH = (x, z) => 0.6 + rr(x, z, 10) * 0.4;
  const tp = ([x, z], P, E, S) => { P.set(x, W.heightAt(x, z), z); tilt(x, z, E); const h = tH(x, z); S.set(1, h, 1); };
  inst(RING_POLE, RING_POLE_MAT, torches, tp);
  const flame = inst(RING_FLAME, RING_FLAME_MAT, torches, tp);
  rt.scene.add(grp);
  const gp = new Float32Array(torches.length * 3);
  torches.forEach(([x, z], i) => { tilt(x, z, e); v.set(0, 3.2 * tH(x, z), 0).applyEuler(e); gp[i * 3] = x + v.x; gp[i * 3 + 1] = W.heightAt(x, z) + v.y; gp[i * 3 + 2] = z + v.z; });
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3));
  const glow = new THREE.Points(gg, ringGlowMat()); glow.frustumCulled = false; grp.add(glow);
  F.ring = { grp, flame, glow };
  // 11/20 kaito（K425）「門の外だけでなく、塀の上の全周に明智の旗（桔梗）が見えれば囲まれた感じが出る」：
  //   堀の外の岸（塀から 5.6〜8m）に、桔梗の幟を二〜四本の組で四方に立てる。布は塀と平らに向け、境内から布の面と紋が見える。
  //   布の下は地から約 3.5m で、高さ 2.6m の築地の笠の上に布だけが出る。等間に並べると看板やビルの列に見えた（10/29）ので、
  //   組の間を 6〜14m 空け、組の中も前後・高さ・傾きを散らす。鬨の声（門の段）から六秒かけて四方に少しずつ立つ。
  const wf = [];
  for (const [[ax, az], [bx, bz], [nx, nz]] of sides) {
    const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len;
    for (let s = 3 + rr(ax, az, 11) * 5; s < len - 3;) {
      const k = 2 + Math.floor(rr(ax + s, az + s, 12) * 3);
      for (let i = 0; i < k; i++, s += 1.4 + rr(ax + s, az, 13) * 1.8) {
        const off = 5.6 + rr(ax + s, az + i, 14) * 2.4;
        const x = ax + tx * s + nx * off, z = az + tz * s + nz * off;
        if (teraMoatDepth(x, z) > 0) continue;
        if ([...Object.values(GATES), { ...CLIMB, w: 4 }].some((g) => Math.hypot(x - g.x, z - g.z) < g.w / 2 + 5)) continue;
        wf.push([x, z, rr(x, z, 15), Math.atan2(nx, nz)]);
      }
      s += 2.2 + rr(ax + s, az, 16) * 3.2;   // K449「全周を取り囲む・まだ薄い」：組の間を 6〜14m から 2〜5m に詰めて濃くする
    }
  }
  wf.sort((a, b) => rr(a[0], a[1], 17) - rr(b[0], b[1], 17));   // 立つ順は四方に散らす
  const wPlace = ([x, z, j, yaw], P, E, S) => {
    P.set(x, W.heightAt(x, z), z);
    E.set((j - 0.5) * 0.12, yaw + (rr(x, z, 18) - 0.5) * 0.7, (rr(x, z, 19) - 0.5) * 0.12);
    const width = .9 + j * .2;
    S.set(width, .82 + rr(x, z, 20) * .26, width);
  };
  const wGrp = new THREE.Group(); grp.add(wGrp);
  const wMesh = [inst(staffSrc.geometry, staffSrc.material, wf, wPlace), inst(noboriClothLite(6.4), flagSrc.material, wf, wPlace)];
  for (const im of wMesh) { grp.remove(im); wGrp.add(im); im.count = 0; }
  wGrp.visible = false;
  F.ring.wall = { grp: wGrp, mesh: wMesh, n: wf.length, t: -1, pts: wf, place: wPlace };
  // 門の開口から見える低い松明。塀の外の高い火だけでは内側に灯が届かない。
  for (const z of [GATES.main.z - 2.2, GATES.main.z + 2.2]) honnoTorch(rt, GATES.main.x + 4, z, 0.65);
}
// 一番大事な瞬間（仕様 docs/honnoji_spec_1109.md の最後・kaito 12/28 の手本）：表庭の幟と明智勢の背の間の低い所から、
// 燃える本堂の縁で槍を構える白い寝間着の上様を見上げる数秒の一枚。斬り合いの最中なら空くまで待ち、一度だけ出す。
function nbEngawaShot(rt, tries = 0) {
  const F = rt.flags, P = rt.player;
  if (F.engawaShot || F.ending || rt.over || !F.nb?.alive || F.hp !== 4) return;
  if (P.inCombatT > 0 || P.lock || P.aiming || P.camShot || P.lookIdle < 0.2) { if (tries < 8) rt.after(2.5, () => nbEngawaShot(rt, tries + 1)); return; }
  F.engawaShot = true;
  const nb = F.nb, fx = nb.pos.x + 11, fz = nb.pos.z + 1.5;   // 手前に表庭の幟と明智勢の背が入る所
  P.camShot = { t: 0, dur: 4.2, from: { x: fx, z: fz }, at: () => nb.pos, h: 1.1, lookH: 3.2, drift: 0.5, ang: Math.PI / 2 };
  if (nb.wpnKind === 'bow') nbWeapon(rt, 'spear');   // 信長公記：弓の弦が切れて槍に替えた（縁では槍を構える）
  nbSay(rt, '縁へは一人も上げるな！', 3);
}
// 門を破った明智勢が表庭に立てる水色の幟の林（kaito 12/28 の手本：燃える本堂の前を桔梗の幟と長槍が埋める）。
// 一つの InstancedMesh で竿と布を二回だけ描く。本堂の縁の前（x < -42）は戦う場所として空ける。
function keidaiFlags(rt) {
  const F = rt.flags, W = rt.world;
  if (F.keidaiFlags) return;
  const proto = nobori(W, 0, 0, 'akechi', 5.6);
  const flagSrc = proto.userData.flag, staffSrc = flagSrc.children[0], yaw0 = proto.rotation.y;
  const rr = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.7) * 43758.5453; return v - Math.floor(v); };
  const list = [];
  for (let x = GATES.main.x - 2.5; x > -41; x -= 2.6) {
    for (let z = GATES.main.z - 13; z < GATES.main.z + 13; z += 3.1) {
      const j = rr(x, z, 1);
      if (j < 0.38) continue;   // 隙間を残し、看板の格子にしない
      const px = x + (rr(x, z, 2) - 0.5) * 1.8, pz = z + (rr(x, z, 3) - 0.5) * 2.2;
      if (!W.walkable(px, pz, W.heightAt(px, pz))) continue;
      list.push([px, pz, j]);
    }
  }
  const grp = new THREE.Group();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  for (const [geo, mat] of [[staffSrc.geometry, staffSrc.material], [noboriClothLite(5.6), flagSrc.material]]) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, z, j], i) => {
      v.set(x, W.heightAt(x, z), z);
      e.set((j - 0.5) * 0.14, yaw0 + (rr(x, z, 5) - 0.5) * 0.7, (rr(x, z, 4) - 0.5) * 0.14);
      q.setFromEuler(e); sc.setScalar(0.85 + rr(x, z, 6) * 0.3);
      im.setMatrixAt(i, m.compose(v, q, sc));
    });
    im.frustumCulled = false; im.castShadow = false;
    grp.add(im);
  }
  rt.scene.add(grp);
  F.keidaiFlags = grp;
}

// 12/07 kaito「信長含めて諸々が寺の外に出てるし」：寺を出る段（hp 8〜）より前は、信長と名のある味方（小姓・客・寺の者）を寺の築地の内に留める。
//   一秒に一度、築地の 2m 内側より外に出た者を、その場から寺の真ん中の方へ戻し（持ち場も内へ）、歩みを止める。?keepin=0 で前
const KEEPIN = typeof location === 'undefined' || !/[?&]keepin=0\b/.test(location.search);
// 12/12 19:05 UTC 同じ持ち主：入れた後の act bot が本堂の段で二本倒れ（1836・1855）、?k1212kin=0 では達成（1859）＝関わりが晴れるまで既定は切る（?k1212kin=1 で入れる）
const KEEPIN_GATE = typeof location !== 'undefined' && /[?&]k1212kin=1\b/.test(location.search);
const K1212KW = typeof location === 'undefined' || !/[?&]k1212kw=0\b/.test(location.search);
// 12/13 クラウド本能寺の持ち主（act bot 0059-2 ★ 278秒：弥助が表門の東の通り (43,59) から門の内 (-37,58) へ一息に80m 飛んだ）：
//   表門の東の通りで門まで塀に遮られない者を歩いて戻す決まり（K1212KIN）の届きを 45m→100m に（遠くへ追って出た者も置き直さず歩かせる）。?k1213kf=0 で前
const K1213KF = typeof location === 'undefined' || !/[?&]k1213kf=0\b/.test(location.search);
const K1212KN = typeof location === 'undefined' || !/[?&]k1212kn=0\b/.test(location.search);
// 12/19 クラウド本能寺の持ち主（act bot 0442 290秒・0449 275秒★：森力丸が表門の北の築地の外 (-30,65)・(-23,65)＝門から十五〜十七m で、門の内 (-37,64) へ一息に置き直された）：
//   門の口へ歩いて戻す届きを 15m→25m に（塀に遮られない者だけ・遠い者は今まで通り）。?k1219kn=0 で前
const K1219KN = typeof location === 'undefined' || !/[?&]k1219kn=0\b/.test(location.search);
const K1226KN2 = typeof location === 'undefined' || !/[?&]k1226kn2=0\b/.test(location.search);
function honnoKeepIn(rt) {
  const F = rt.flags; if (!KEEPIN || F.hp >= 8 || F.ending || rt.over) return;
  if ((rt.t || 0) < (F._kinT || 0)) return; F._kinT = (rt.t || 0) + 1;
  const me = rt.player?.u?.team ?? 0, cx = (TERA.x0 + TERA.x1) / 2, cz = (TERA.z0 + TERA.z1) / 2;
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.isPlayer || u.team !== me || !u.name || u.isStruct || u.noTarget || u.fleeing || u.type === 'porter' || u.group?.routed) continue;   // 逃がす者・使者・崩れた者は外へ出してよい
    if (inTera(u.pos.x, u.pos.z, -2)) continue;
    // 12/12 18:40 UTC クラウド本能寺の持ち主（act bot 1824：301秒 弥助が表門の外の通り (-5,58) から門の内 (-37,57) へ一息に32m 飛ぶ）：表門の東の通りに居て、門の外まで塀に遮られない者は、
    //   門の外の口へ歩かせる（着けば下の門の口の決まり K1212KW で内へ歩く）。?k1212kin=0 で前
    if (KEEPIN_GATE && u.pos.x > GATES.main.x && Math.hypot(u.pos.x - GATES.main.x, u.pos.z - GATES.main.z) < (K1213KF ? 100 : 45) && !(Math.abs(u.pos.z - GATES.main.z) < GATES.main.w / 2 + 1 && u.pos.x < GATES.main.x + 6)) {
      const go = { x: GATES.main.x + 4, y: u.pos.y, z: GATES.main.z };
      if (!rt.army.wallBetween?.(u.pos, -1, go)) {
        u.moveTo = { x: go.x, z: go.z }; u.target = null; u.aiT = 2;
        const g = u.group; if (g && g.anchor && !inTera(g.anchor.x, g.anchor.z, -2)) { g.anchor = { x: PT.gateIn.x, z: PT.gateIn.z }; if (g.order === 'move' || g.order === 'attack') { g.order = 'hold'; g.dest = null; } }
        continue;
      }
    }
    // 12/12 23:50 UTC クラウド本能寺の持ち主（act bot 2337 ★ 347秒：森力丸が表門のすぐ外 (-29,45)・(-25,52) から門の内 (-37) へ一息に 8〜12m 飛んだ）：
    //   表門の外 15m の内（act bot 2350-3 の 538秒 小倉松寿・金森長則 (-26,60) も）で門の口まで塀に遮られない者は、置き直さず門の口へ歩かせる（口に着けば上の K1212KW で内へ歩く。遠い者は今まで通り）。?k1212kn=0 で前
    if (K1212KN && u.pos.x > GATES.main.x - 1 && Math.hypot(u.pos.x - GATES.main.x - 2, u.pos.z - GATES.main.z) < (K1219KN ? 25 : 15)) {
      const go = { x: GATES.main.x + 2, y: u.pos.y, z: Math.max(GATES.main.z - 2, Math.min(GATES.main.z + 2, u.pos.z)) };
      // 12/26 19:40 UTC クラウド本能寺の持ち主（17:19 の行の【未】「段5 で上様の兵の行き先が門の外 (-29,48) へ繰り返し引かれ x -30 で四十秒立つ」の元）：
      //   ここは門の口 (-29,z) へ歩かせる決まりだが、口に着いた者もまた口へ向け直して continue するので、下の K1212KW（口から門の内へ歩く）へ一度も届かなかった。
      //   口に着いた者（口の点から一・五m の内）はここを飛ばして K1212KW で門の内へ歩かせる。兵の数・出し入れ・描く物は触らない。?k1226kn2=0 で前
      if (K1226KN2 && Math.hypot(u.pos.x - go.x, u.pos.z - go.z) < 1.5) { /* 口に着いた＝下の K1212KW へ */ }
      else if (!rt.army.wallBetween?.(u.pos, -1, go)) {
        u.moveTo = { x: go.x, z: go.z }; u.target = null; u.atk = null; u.aiT = 2;
        const g = u.group; if (g && g.anchor && !inTera(g.anchor.x, g.anchor.z, -2)) { g.anchor = { x: PT.gateIn.x, z: PT.gateIn.z }; if (g.order === 'move' || g.order === 'attack') { g.order = 'hold'; g.dest = null; } }
        continue;
      }
    }
    // 12/24 16:50 UTC クラウド本能寺の持ち主（act bot 1446 ★ 773秒：湯浅直宗と金森長則が南の勝手口のすぐ外 (-48,106) から内 (-50,99) へ一息に七m 飛んだ＝下の置き直し）：
    //   表門のほかの口（勝手口・北の脇門・裏門）の外八m の内で、口の内まで塀に遮られない者は、置き直さず口の内へ歩かせる。?k1224kg=0 で前
    if (K1224KG) {
      let walk = null;
      for (const gk of ['katte', 'side', 'ura']) {
        const gt = GATES[gk]; if (Math.hypot(u.pos.x - gt.x, u.pos.z - gt.z) > (K1225KO ? 12 : 8)) continue;
        const ix = gt.side === 'w' ? gt.x + 3 : gt.side === 'e' ? gt.x - 3 : gt.x, iz = gt.side === 'n' ? gt.z + 3 : gt.side === 's' ? gt.z - 3 : gt.z;
        if (!rt.army.wallBetween?.(u.pos, -1, { x: ix, y: u.pos.y, z: iz })) { walk = { x: ix, z: iz }; break; }
        if (K1225KO) {
          const ox = gt.side === 'w' ? gt.x - 2.5 : gt.side === 'e' ? gt.x + 2.5 : gt.x, oz = gt.side === 'n' ? gt.z - 2.5 : gt.side === 's' ? gt.z + 2.5 : gt.z;
          if (Math.hypot(u.pos.x - ox, u.pos.z - oz) > 0.8 && !rt.army.wallBetween?.(u.pos, -1, { x: ox, y: u.pos.y, z: oz })) { walk = { x: ox, z: oz }; break; }
        }
      }
      if (walk) {
        u.moveTo = walk; u.target = null; u.atk = null; u.aiT = 3;
        const g = u.group; if (g && g.anchor && !inTera(g.anchor.x, g.anchor.z, -2)) { g.anchor = { x: walk.x, z: walk.z }; if (g.order === 'move' || g.order === 'attack') { g.order = 'hold'; g.dest = null; } }
        continue;
      }
    }
    const x = Math.max(TERA.x0 + 3, Math.min(TERA.x1 - 3, u.pos.x)), z = Math.max(TERA.z0 + 3, Math.min(TERA.z1 - 3, u.pos.z));
    const k = 3 / Math.max(1, Math.hypot(cx - x, cz - z));
    // 12/12 クラウド 本能寺の持ち主（act bot 1544・1801 ★★「兵が一息で飛んだ」：近臣の小倉松寿が表門の口 (-31〜-32,48〜52) から門の内 (-37) へ
    //   一息に5〜7m 飛んだ＝ここの置き直し）：築地の内の際か表門の口に居る者は、置き直さず門の内へ歩いて戻す（塀の外の遠い者は今まで通り）。?k1212kw=0 で前
    const gm = GATES.main, atGate = Math.abs(u.pos.z - gm.z) < gm.w / 2 + 1 && u.pos.x > gm.x - 3 && u.pos.x < gm.x + 6;
    if (K1212KW && (atGate || inTera(u.pos.x, u.pos.z))) {
      const tx = atGate ? PT.gateIn.x : x + (cx - x) * k, tz = atGate ? Math.max(gm.z - 2, Math.min(gm.z + 2, u.pos.z)) : z + (cz - z) * k;
      u.moveTo = { x: tx, z: tz }; u.target = null; u.atk = null; u.aiT = 3;
      const g = u.group; if (g && g.anchor && !inTera(g.anchor.x, g.anchor.z, -2)) { g.anchor = { x: tx, z: tz }; if (g.order === 'move' || g.order === 'attack') { g.order = 'hold'; g.dest = null; } }
      continue;
    }
    // 12/19 05:50 クラウド本能寺の持ち主（act bot 0538-2 269秒★ 弥助が東の通り (18,14) から築地の内 (-37,15) へ一息に55m）：
    //   元の所か置き直す所が画面に見える時は置き直さず、表門の外の口へ歩かせる（見えない時だけ今まで通り置き直す）。?k1219kv=0 で前
    const nx = x + (cx - x) * k, nz = z + (cz - z) * k;
    const pp = rt.player?.u?.pos;
    const nearMe = K1223YW && pp && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 90 && !rt.army.wallBetween?.(u.pos, -1, { x: GATES.main.x + 4, y: u.pos.y, z: GATES.main.z });
    if (nearMe || K1219KV && (seenSpot(rt, u.pos.x, u.pos.z, 2) || seenSpot(rt, nx, nz, 2))) {
      u.moveTo = { x: GATES.main.x + 4, z: GATES.main.z }; u.target = null; u.atk = null; u.aiT = 3;
      continue;
    }
    u.pos.x = nx; u.pos.z = nz; u.vel.x = u.vel.z = 0; if (u.mv) { u.mv.x = u.mv.z = 0; }
    u.moveTo = null; u.target = null; u.aiT = 0;
    const g = u.group; if (g && g.anchor && !inTera(g.anchor.x, g.anchor.z, -2)) { g.anchor = { x: u.pos.x, z: u.pos.z }; if (g.order === 'move' || g.order === 'attack') { g.order = 'hold'; g.dest = null; } }
  }
}

// K425：塀の外の四方の桔梗の幟を立て始める（鬨の声の時）。
function honnoWallFlags(rt) {
  const wl = rt.flags.ring?.wall;
  if (!wl || wl.t >= 0) return;
  wl.t = rt.t; wl.grp.visible = true;
  honnoWallGuard(rt, wl);
  // P7（K427・kaito 11/20「塀の上から明智の鉄砲隊が一斉に撃つ」）：鬨から十八秒で、外の築地の上の四方に明智の鉄砲・弓（携帯十九・パソコン二十四。撃たれて六割を切れば三度まで足す）を据え、
  //   境内へ揃えて撃ち込ませる（wall_volley.js。真田丸の塀の撃ち手と同じ据え方）。門・乗り越え口の上は空け、寺を出る段（⑧）で消す
  const F = rt.flags;
  // 12/07 kaito「こいつら全然打ってこないし味方も死なない」（門を守る段に塀の上の兵が立つだけで撃たなかった）：鬨から十八秒→六秒で撃ち手を据える
  if (!F.p7Wall) { F.p7Wall = true; rt.after(6, () => {
    if (rt.over || F.ending || F.hp >= 8 || !F.T?.walls) return;
    const cx = (TERA.x0 + TERA.x1) / 2, cz = (TERA.z0 + TERA.z1) / 2;
    F.p7Shooters = wallShooters(rt, {
      team: 1, faction: 'akechi', name: '塀の上の明智の鉄砲衆', n: isTouch ? 16 : 24, bow: 0.1,   // 11/21 cloud-31（司令塔）：鉄砲衆に寄せる（弓 三割→一割・人数は同じ）   // 11/20 cloud-05（司令塔：携帯の本物を250ほどへ・寺の内から削る）：携帯は十六人
      segs: F.T.walls.filter((w) => w.alive && w.seg && w.name === '築地塀').map((w) => w.seg),
      top: (x, z) => rt.world.heightAt(x, z) + 2.25,
      face: (x, z) => Math.atan2(cx - x, cz - z),
      skip: (x, z) => [...Object.values(GATES), { ...CLIMB, w: 4 }].some((g) => Math.hypot(x - g.x, z - g.z) < (g.w || 4) / 2 + 4),
      until: () => F.hp >= 8 || F.ending || rt.over,
      follow: () => (rt.player.u ? rt.player.u.pos : null),
      refill: 3,
      queue: true,   // 12/12 クラウド本能寺の持ち主（重さ）：十六人を一コマで組まず一コマ二人ずつ（wall_volley.js・?k1212wq=0 で前）
    });
    rt.army.play('eshout', { x: cx, z: TERA.z1 }, 0.9);
  }); }
}

// 11/20 kaito（K449「四方を全部、明智の旗で取り囲む（塀の外の全周。K425 の続き・まだ薄い）」・K391「部隊のいない旗は出さない」）：
//   K425 の塀の外の幟（堀の外の岸・塀から 6〜10m）の下に、本物の明智の兵（槍の足軽と侍・携帯 36・パソコン 56）を四方に分けて立てる。
//   兵は一人ごとに幟を四〜六本（携帯で約百八十本・前の K425 は持ち手なしで七十二本）。兵は塀へ向いて持ち場に据える（真田丸の塀の撃ち手と同じ u.perch・VAT で軽く描く。寄せない＝aggro 0）。
//   幟は持ち手の兵（三・二 m 内）のいる物だけ立て、持ち手が討たれる・消えると下げる。持ち手のいない幟は始めから立てない。
//   四方を一秒ずつずらして立てる（一度に多くの兵の形を作って一コマ止めない）。上様と寺を出る段（hp 9 から）・終わりで兵と幟を消す。
function honnoWallGuard(rt, wl) {
  const F = rt.flags, W = rt.world, pts = wl.pts || [];
  if (!pts.length || F.wallGuard) return;
  // ?nok449：前の形（持ち手のいない幟だけ）と比べる時（遊ぶ人の画面では使わない）
  if (typeof location !== 'undefined' && location.search.includes('nok449')) return;
  const nMen = isTouch ? 36 : 56;
  const rr = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.7) * 43758.5453; return v - Math.floor(v); };
  const nearGate = (x, z) => [...Object.values(GATES), { ...CLIMB, w: 4 }].some((g) => Math.hypot(x - g.x, z - g.z) < g.w / 2 + 5);
  // 四辺に沿って、周りの長さを兵の数で割った間（四分の三〜一・二五倍に散らす）ごとに一人。堀の外の岸（塀から 6.2〜7.8m）に幟、その半歩内に兵
  const sides = [[[TERA.x1, TERA.z0], [TERA.x1, TERA.z1], [1, 0]], [[TERA.x0, TERA.z0], [TERA.x0, TERA.z1], [-1, 0]],
    [[TERA.x0, TERA.z0], [TERA.x1, TERA.z0], [0, -1]], [[TERA.x0, TERA.z1], [TERA.x1, TERA.z1], [0, 1]]];
  const per = 2 * (TERA.x1 - TERA.x0 + TERA.z1 - TERA.z0) / nMen;
  const men = [];
  for (const [[ax, az], [bx, bz], [nx, nz]] of sides) {
    const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len;
    for (let d = per * (0.3 + rr(ax, az, 34) * 0.5); d < len - 2; d += per * (0.75 + rr(ax + d, az, 35) * 0.5)) {
      let ok = false, x = 0, z = 0, mx = 0, mz = 0;
      for (let off = 6.2 + rr(ax + d, az, 36) * 1.6; off < 10.5 && !ok; off += 1) {
        x = ax + tx * d + nx * off; z = az + tz * d + nz * off; mx = x - nx * 0.6; mz = z - nz * 0.6;
        ok = teraMoatDepth(x, z) <= 0 && teraMoatDepth(mx, mz) <= 0 && W.walkable(mx, mz, W.heightAt(mx, mz));
      }
      if (!ok || nearGate(x, z)) continue;
      const side = nx > 0 ? 'e' : nx < 0 ? 'w' : nz > 0 ? 's' : 'n';
      men.push({ fx: x, fz: z, x: mx, z: mz, nx, nz, yaw: Math.atan2(nx, nz), face: Math.atan2(-nx, -nz), side, u: null });
    }
  }
  // 一人の兵のまわり（左右一・三 m おき・外へ〇・三〜二・五 m）に幟を四〜六本。堀・門の口には立てない
  const fl = [], own = [];
  for (const m of men) {
    const k = 4 + Math.floor(rr(m.fx, m.fz, 31) * 3), tx = -m.nz, tz = m.nx;
    for (let j = 0; j < k; j++) {
      const al = (j - (k - 1) / 2) * 1.3 + (rr(m.fx + j, m.fz, 32) - 0.5) * 0.8, out = 0.3 + rr(m.fx, m.fz + j, 33) * 2.2;
      const x = m.fx + tx * al + m.nx * out, z = m.fz + tz * al + m.nz * out;
      if (teraMoatDepth(x, z) > 0 || nearGate(x, z)) continue;
      fl.push([x, z, rr(x, z, 15), m.yaw]); own.push(m);
    }
  }
  // 立つ順は四方に散らす（鬨から六秒かけて少しずつ）
  const ord = fl.map((_, i) => i).sort((a, b) => rr(fl[a][0], fl[a][1], 17) - rr(fl[b][0], fl[b][1], 17));
  wl.pts = ord.map((i) => fl[i]); wl.n = fl.length;
  // 幟の入れ物が足りなければ作り直す（形と材質は同じ物を使う）
  if (wl.mesh[0].instanceMatrix.count < fl.length) wl.mesh = wl.mesh.map((im) => {
    const nm2 = new THREE.InstancedMesh(im.geometry, im.material, fl.length);
    nm2.frustumCulled = false; nm2.castShadow = false; nm2.receiveShadow = false; nm2.count = 0;
    wl.grp.remove(im); wl.grp.add(nm2); return nm2;
  });
  F.wallGuard = { men, own: ord.map((i) => own[i]), groups: [] };
  ['e', 's', 'n', 'w'].forEach((sd, k) => rt.after(k * 1.0, () => {
    if (rt.over || F.ending || F.hp >= 9) return;
    const ms = men.filter((m) => m.side === sd);
    if (!ms.length) return;
    const nS0 = Math.max(1, Math.round(ms.length / 5));
    const list = dress([{ type: 'samurai', n: nS0, o: { hat: 'kabuto_m', sode: true, saya: true } }, { type: 'ashigaru', n: ms.length - nS0, o: { keep: true } }], AKECHI);
    // 12/12 クラウドせ（K365 重さ：一つの側の八〜九人を一コマで組み、描かず・iPhone 横の真似で 202.6 秒 34ms・203.6 秒 22ms の山）：
    //   一コマ二人ずつ組み（bhelp の o.queue）、組めた兵はその同じコマのうちに（段取りの def.update は兵の更新の後）塀の外の持ち場へ据える＝並びに一コマも立たない。
    //   人数・持ち場・向き・据えの印は前と同じ。?k1212wg=0 で前
    if (K1212WG) {
      const job = { ms, g: null, done: false };
      job.g = enemyGroup(rt, { team: 1, faction: 'akechi', name: '寺を囲む明智勢', anchor: { x: ms[0].x, z: ms[0].z }, fixed: true, facing: ms[0].face,
        width: 4, aggro: 0, noRout: true, morale: 100, noGuard: true, queue: () => { job.done = true; wallGuardPlace(rt, job); } }, list);
      job.g.keepReal = true; job.g.honnoRingGuard = true;
      // 12/28 クラウド 本能寺の持ち主（act bot 1832-2 の202秒 ★「兵が一息で飛んだ」(-164,9)→(-158,-10)）：一コマ二人ずつ組む兵は、隊の並び（anchor＝その側の一人目の
      //   持ち場の周り・幅四）に出てから塀の外の持ち場へ十〜二十m 置き直されていた。出す所（slotPos）をその兵の持ち場そのものにし、出たその場に立たせる。
      //   人数・持ち場・向きは同じ。?k1228wgs=0 で前
      if (K1228WGS && job.g.slotPos) { const sp0 = job.g.slotPos; job.g.slotPos = function (j, n, out) { const m = ms[j]; if (!m) return sp0.call(this, j, n, out); if (out) { out.x = m.x; out.z = m.z; return out; } return { x: m.x, z: m.z }; }; }
      F.wallGuard.groups.push(job.g);
      if (!job.done) (F.wallGuard.pend || (F.wallGuard.pend = [])).push(job);
      return;
    }
    const g = enemyGroup(rt, { team: 1, faction: 'akechi', name: '寺を囲む明智勢', anchor: { x: ms[0].x, z: ms[0].z }, fixed: true, facing: ms[0].face,
      width: 4, aggro: 0, noRout: true, morale: 100, noGuard: true }, list);
    g.keepReal = true; g.honnoRingGuard = true;
    g.units.forEach((u, i) => {
      const m = ms[i];
      if (!m) { rt.army.despawn(u); return; }
      const y = W.heightAt(m.x, m.z);
      u.pos.set(m.x, y, m.z); u.perch = { x: m.x, y, z: m.z }; u.perchVat = true;
      u.heading = m.face; u.speed = u.run = 0; u.keepReal = true;
      m.u = u;
    });
    F.wallGuard.groups.push(g);
  }, true));
}
// 11/20 K470（kaito「旗だけ立つ所を無くす」）：寺の内外に置いた幟（門前・築地の上・表庭の旗の林・寺の置き旗）は人の無い所に旗だけ立っていた
//   （描かずの通しで、立つ幟の半分ほどが四 m 内に誰もいない）。その側の兵が四・五 m 内にいる時だけ立て、いなくなれば下げる（四分の一秒ごと）。
//   前夜（beforeWar）は立てない。通りの奥から近づく旗（akApproach）と K449 の塀の外の幟は前のまま。
function looseFlag(rt, o, team) { (rt.flags.looseFlags ||= []).push([o, team]); o.visible = false; }
function looseFlagTick(rt) {
  const F = rt.flags, L = F.looseFlags;
  if (!L || rt.t < (F.looseFlagAt || 0)) return;
  F.looseFlagAt = rt.t + 0.25;
  const R2 = 4.5 * 4.5, live = !F.beforeWar && !rt.over;
  // K564 重さ：旗ごとに全兵の条件を見直さず、持ち手になれる兵の座標を一度だけ拾う（入れ物は使い回す）
  const P = F.looseFlagPos || (F.looseFlagPos = [[], []]), P0 = P[0], P1 = P[1];
  P0.length = P1.length = 0;
  if (live) for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.isStruct || u.isPlayer || (u.mesh && !u.mesh.visible) || (u.team !== 0 && u.team !== 1)) continue;
    const a = u.team === 0 ? P0 : P1; a.push(u.pos.x, u.pos.z);
  }
  for (let i = L.length - 1; i >= 0; i--) {
    const [o, team] = L[i];
    if (!o.parent) { L.splice(i, 1); continue; }
    let on = false;
    if (live) {
      const x = o.position.x, z = o.position.z, a = team === 0 ? P0 : P1;
      for (let k = 0; k < a.length; k += 2) {
        const dx = a[k] - x, dz = a[k + 1] - z;
        if (dx * dx + dz * dz < R2) { on = true; break; }
      }
    }
    if (o.visible !== on) o.visible = on;
  }
}
// 塀の外の幟を持ち手の兵に合わせて立てる・下げる（四分の一秒ごと）。鬨から六秒かけて少しずつ立つのは前のまま
const K1212WG = !(typeof location !== 'undefined' && /[?&]k1212wg=0\b/.test(location.search));
const K1228WGS = !(typeof location !== 'undefined' && /[?&]k1228wgs=0\b/.test(location.search));
// 12/12 クラウドせ：一コマ二人ずつ組んだ囲みの兵を、組めた順に塀の外の持ち場へ据える（前の一度に据える所と同じ中身。余りの兵は揃った時に外す）
function wallGuardPlace(rt, job) {
  const W = rt.world, G = rt.flags.wallGuard, g = job.g;
  if (!g) return;
  for (const u of g.units) {
    if (u._wgDone) continue;
    const m = job.ms[g._wgI || 0];
    if (!m) continue;
    g._wgI = (g._wgI || 0) + 1; u._wgDone = true;
    if (G?.gone) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } continue; }
    const y = W.heightAt(m.x, m.z);
    u.pos.set(m.x, y, m.z); u.perch = { x: m.x, y, z: m.z }; u.perchVat = true;
    u.heading = m.face; u.speed = u.run = 0; u.keepReal = true;
    m.u = u;
  }
  if (job.done) for (const u of [...g.units]) if (!u._wgDone) rt.army.despawn(u);
}
function honnoWallGuardTick(rt, wl) {
  const F = rt.flags, G = F.wallGuard;
  if (G?.pend?.length) { for (const job of G.pend) wallGuardPlace(rt, job); G.pend = G.pend.filter((j) => !j.done); }
  if (rt.t < (wl.tickAt || 0)) return;
  wl.tickAt = rt.t + 0.25;
  const end = rt.over || F.ending || F.hp >= 9;
  if (G && end && !G.gone) {
    G.gone = true;
    for (const g of G.groups) honnoHideGone(rt, g.units);   // 映っている者は外れてから（K1225HG）
  }
  const rise = Math.min(1, (rt.t - wl.t) / 6), lim = Math.ceil(wl.n * rise);
  const m = wl._m || (wl._m = new THREE.Matrix4()), q = wl._q || (wl._q = new THREE.Quaternion()), e = wl._e || (wl._e = new THREE.Euler()),
    v = wl._v || (wl._v = new THREE.Vector3()), sc = wl._s || (wl._s = new THREE.Vector3());
  let c = 0;
  // ?nok449 の比べ：前の形（持ち手を見ずに全部立てる）
  if (!G && !end && typeof location !== 'undefined' && location.search.includes('nok449')) c = lim;
  if (G && !end) for (let i = 0; i < lim; i++) {
    const o = G.own[i];
    if (!o || !o.u || !o.u.alive || o.u.gone) continue;
    wl.place(wl.pts[i], v, e, sc); q.setFromEuler(e); m.compose(v, q, sc);
    for (const im of wl.mesh) im.setMatrixAt(c, m);
    c++;
  }
  if (!G) { if (wl.mesh[0].count !== c) for (const im of wl.mesh) im.count = c; return; }
  if (wl.mesh[0].count !== c || c) for (const im of wl.mesh) { im.count = c; im.instanceMatrix.needsUpdate = true; }
}

// 前後左右から寄せる寄せ手。見通せる十六歩の内の敵を数え、足りない方角（空いた背・脇を先に）へ三、四人ずつ出す。
// 外の同じ方角の備えから人数を引き（akechi の far・role）、遠く置き去りの寄せ手は消して入れ替える（総数は二百四十まで）。
// [欲しい数, 出す近さ, 出す遠さ]。味方が減るほど近くへ出して、輪が狭まる。
const SUR = { 3: [11, 10, 15], 4: [8, 10, 15], 5: [14, 9.5, 14], 6: [6, 11, 16], 7: [10, 8, 12] };
const ALLY_FALL = ['供の者が討たれた！', '馬廻が一人、倒れた！', '中間が討たれた。輪が狭まる！', '味方がまた一人倒れた！', '宿直の侍が討たれた！', '供の者がまた討たれた。囲みが狭まる！'];
// 体力はギリギリで減る：七分で三割ほど残る線より削られていれば、寄せ手の太刀を浅くする（立ち止まれば、それでも討たれる）
//   11/16 クラウドし：一秒に一度だけ均すと、二割を切った直後の一太刀が前の秒の深さ（0.6）のまま入り、御殿で21から倒れた（act bot 744秒）。
//   段が変わった時はその場で均し直す。
function honnoGm(rt) {
  const F = rt.flags, P = rt.player.u;
  if (F.surT0 == null) return;
  const hpF = P.hp / P.maxHp, line = 1 - 0.7 * Math.min(1, (rt.t - F.surT0) / 420);
  // 11/17 kaito（K352）：命が減ると敵の太刀を六分まで弱めていた（敵が打ってこない・死なない）。弱める幅は七割までにし、囲まれれば討たれる
  const gm = hpF < line - 0.12 ? 0.7 : hpF < line ? 0.85 : hpF > line + 0.15 ? 1.4 : 1;
  if (gm === F.gmNow && rt.t < (F.gmAt || 0)) return;
  F.gmNow = gm; F.gmAt = rt.t + 1;
  // 11/18 クラウドし（act bot 0024：saigo の段 495〜549秒、段の始めに 30m の外にいた『廊下へ踏み込む』『追ってくる』『背から迫る』組が
  //   後から寄り、常の刃（一太刀35）のまま控えの間の口で斬った）。段の間に寄って来た組も、台本の二波と同じ刃 0.5 に揃える
  const saigo = F.k15stage === 'saigo';
  for (const g of F.foes) if (!gone(g)) {
    g.dmg0 ??= g.dmgMult ?? 1;
    // 11/18 21:25 持ち主 クラウド（act bot 2118：355秒 kyoto＝本堂の西 (-62,45) で、表庭の段で出た『背から迫る明智勢』が
    //   囲みの刃（1.2×命の多い時の1.4）のまま本堂の内まで付いて来て傷224で倒れた。2114・夜50-16・ア四も④⑤で倒れた）：表庭より前に出た囲みの組も④⑤では 0.5 に揃える
    if ((saigo || (F.hp === 4 || F.hp === 5) && g.surround && (g.honnoHp ?? F.hp) < 4) && g.dmg0 > 0.5) { const c = g.center(); if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 30) g.dmg0 = 0.5; }
    // 11/29 07:50 UTC クラウド 本能寺の持ち主（act bot 0738 444秒・0729 461秒 hondo で倒れた：縁の段で斬ったのは表門の段で出た『なだれ込む明智勢』（囲みでない組）の常の刃＝
    //   一太刀36〜42）：④⑤では前の段で出た組も、本人の三十歩の内なら縁の段の寄せ手と同じ刃 0.6 に揃える（数は変えない）
    // 11/29 10:40 UTC クラウド 本能寺の持ち主（act bot 1022 474秒 縁の段で倒れた：斬ったのは本堂へ退く段（④）の七秒目に出た『なだれ込む明智勢』＝honnoHp 4 で上の
    //   『前の段の組』に入らず、侍の一太刀30のまま縁の下で四太刀）：縁の段の間は④で出た組も、本人の三十歩の内なら縁の寄せ手と同じ刃 0.6 に揃える（数は変えない）
    else if ((F.hp === 4 || F.hp === 5) && ((g.honnoHp ?? F.hp) < 4 || F.k15stage === 'en') && g.dmg0 > 0.6) { const c = g.center(); if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 30) g.dmg0 = 0.6; }
    g.dmgMult = g.dmg0 * (g.surround ? gm : Math.min(1, gm));
  }
}
// 11/18 K365（cloud-06・司令塔の振り分けで本能寺の段4）：K352（kaito「囲まれても死なない」）で傷の手加減をやめた後、act bot が三回とも
//   本堂・京の町で四人に囲まれて倒れた（241・420・423秒）。敵は強いまま、本人が三人より多く囲まれたら、二十五 m 内の味方（森蘭丸ら小姓・馬廻・寺の侍衆）の
//   手の空いた者を六人まで、本人を囲む敵へ向かわせる（組は据えたまま・山崎・野田福島・賤ヶ岳と同じ「味方の厚み」の手）
function honnoRescue(rt, dt) {
  const F = rt.flags, P = rt.player.u;
  if (rt.G.lord || F.ending || rt.over || !P.alive || (F.hrT = (F.hrT || 0) - dt) > 0) return;
  F.hrT = 0.5;
  const p = P.pos, foes = [];
  for (const u of rt.army.units) if (u.alive && !u.gone && u.team !== P.team && !u.fleeing && !u.civ && Math.abs(u.pos.x - p.x) < 5 && Math.abs(u.pos.z - p.z) < 5 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 4.5) foes.push(u);
  // 11/18 司令塔の決め (b)：侍（一太刀が重い）が本人に寄った時は、二人でも小姓・近習が受け持ちに入る。侍を先に割り当てる
  const sams = foes.filter((e) => e.type === 'samurai' || e.type === 'busho');
  if (foes.length < 3 && !(sams.length && foes.length >= 2) && !sams.some((e) => e.target === P)) return;
  if (sams.length) foes.splice(0, foes.length, ...sams, ...foes.filter((e) => !sams.includes(e)));
  let k = 0;
  for (const u of rt.army.units) {
    if (k >= 6) break;
    if (!u.alive || u.gone || u.isPlayer || u.team !== P.team || u.civ || u.noTarget || u.fleeing || u.woundOut || u.type === 'gun' || u.type === 'bow' || u.isCourier || u.name === '織田信長') continue;
    if (u.target && u.target.alive && foes.includes(u.target)) { k++; continue; }
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    if (d > 25 || Math.abs(u.pos.y - p.y) > 2) continue;
    let best = null, bd = 1e9;
    for (const e of foes) { const de = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) + (sams.includes(e) ? 0 : 6); if (de < bd) { bd = de; best = e; } }
    if (!best) continue;
    u.target = best; u.moveTo = null; u.aiT = 2; k++;
  }
}
// 門・塀が破れて口を通る道（entryPath）を歩き直す時、もう道の先まで来ている組を道の初め（築地の外）へ戻さない
//   （11/18 クラウドし act bot 0054：脇門の明智勢6人が堂の内の終わりの点 (-52,44) に居るのに、行き先が29m 外の一点目へ戻され重なって止まった）
//   隊の真ん中から壁越しでなく見通せる一番近い道の点から歩く
function entryIdx(rt, g) {
  const P = g.entryPath; if (!P?.length) return 0;
  const c = g.center();
  let k = 0, bd = Infinity;
  for (let i = 0; i < P.length; i++) {
    const d = Math.hypot(P[i][0] - c.x, P[i][1] - c.z);
    if (d < bd && !rt.army.wallBetween(c, -1, { x: P[i][0], z: P[i][1] })) { bd = d; k = i; }
  }
  return k;
}
function honnoPathEnd(rt) {
  const F = rt.flags;
  // 道の終わり（堂の内）に着いても持ち場が本堂の壁の向こうで「着いた」にならず、path のまま口の内に六人重なって止まる
  //   （11/18 クラウドし act bot：脇門の明智勢 (-53,43)・406秒）。終わりの点で四秒経ったら着いた事にして斬り掛からせる
  for (const g of F.foes) {
    const e = g?.path?.[g.path.length - 1];
    // 隊の要は後列を待って止まる（行き先3m・pathIdx が終わりまで進まない）ので、隊の真ん中が終わりの点の四歩内に来たら数える
    const nearEnd = e && !gone(g) && (g.pathIdx >= g.path.length || g.pathIdx >= g.path.length - 1 && (() => { const c = g.center(); return Math.hypot(c.x - e[0], c.z - e[1]) < 4; })());
    // 11/18 クラウドし（act bot 0126 341秒）：門を打つ組は門で onArrive を使い切り、門が破れて道を歩き直す時（entryPath）は onArrive が無いまま
    //   終わりの点 (-52,44) で path のまま六人重なった。初めの arrive を取っておいて使う
    if (g && !g.onArrive && g._honnoArrive && g.order === 'path') g.onArrive = g._honnoArrive;
    if (gone(g) || g.order !== 'path' || !g.onArrive || !nearEnd) { if (g) g._honnoEndT = null; continue; }
    g._honnoEndT ??= rt.t;
    if (rt.t - g._honnoEndT > 4) { g._honnoEndT = null; const f = g.onArrive; g.onArrive = null; f(g); }
  }
  // 上様と並ぶ段（saigo）は F.hp が囲みの段の外でも、寄って来た組の刃を毎秒 0.5 に揃える（honnoGm）
  if (F.k15stage === 'saigo' && !rt.G.lord && !F.ending && !rt.over) honnoGm(rt);
}
// 11/21 cloud-05（司令塔の判断・act bot：門の段で近習・馬廻が尽き、本堂・京の段で本人が一人で囲まれて倒れる。K352 の供の脆さは残す）：
//   本堂の段と京の段の始めに、御殿の奥（納戸）から小袖の御殿衆（七人）が本人の脇へ駆け付ける。横を守るのは共通の sideGuard（update）。
//   携帯の本物の上限の内：駆け付ける前に、本人から遠い寺の外の後備え（油小路の西・町の通りの南）から同じ数だけ下げる（四方の通りの前の列は減らさない）
// 11/21 cloud-05（司令塔の判断 (a)・kaito_now ②「四方の通りが明智で埋まって見える」）：携帯の本物は上限250の内で、通りの明智を「本人のいる通り」へ厚く寄せる。
//   ①毎コマ本物を数える（HONNO_TRIM.live）。上限を越えた分は、本人から四十m より遠い明智の足軽を、見えていない通り→寺の内→本人の通りの順に片付ける
//   ②三秒ごとに、本人に一番近い通り（北・南・東・西）を決め、その通りに八十人の列を並べる。ほかの通りで構えている備（hold・将や名のある者のいない組・本人から三十m より遠い）を
//     その通りへ移し、本人の十三m 先から奥まで道幅いっぱいに五列で深く並べる（門の口の十m は空ける・寺の方を向く）。遠くで構える間は狙いの外（noTarget）で、本人が八m まで来たら斬りかかる
//     （act bot が遠くの列へ寄って段が延びた＝本能寺の達成 800→1050秒のため）。ほかの通りは十人まで減らす。角を曲がって通りが替わるか、本人が通りを二十五m 動けば並べ直す
const HONNO_TRIM = { live: 0 };
const HSIDE = (x, z) => (z < TERA.z0 ? 'N' : z > TERA.z1 ? 'S' : x < TERA.x0 ? 'W' : x > TERA.x1 ? 'E' : 'I');
const HSTREET = {
  N: { along: 'x', v: STREET_Z[0], lo: TERA.x0 - 13, hi: TERA.x1 + 9, face: 0 },
  S: { along: 'x', v: STREET_Z[3], lo: TERA.x0 - 13, hi: TERA.x1 + 9, face: Math.PI },
  W: { along: 'z', v: STREET_X[0], lo: STREET_Z[0], hi: STREET_Z[3], face: Math.PI / 2 },
  E: { along: 'z', v: STREET_X[2], lo: STREET_Z[0], hi: STREET_Z[3], face: -Math.PI / 2 },
};
function honnoFocusSide(p) {
  let best = 'E', bd = 1e9;
  for (const k in HSTREET) {
    const S = HSTREET[k], a = S.along === 'x' ? p.x : p.z, o = S.along === 'x' ? p.z : p.x;
    const d = Math.hypot(Math.max(S.lo - a, 0, a - S.hi), o - S.v);
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}
const K1212CT = !(typeof location !== 'undefined' && /[?&]k1212ct=0(&|$)/.test(location.search));
function honnoCapTrim(rt) {
  if (!isTouch && !MEM_BUDGET.real) return;   // 毎コマ数える（記憶の少ないパソコンも予算の内へ）（二百五十の一巡で軽い。波が一度に足しても次のコマで上限の内へ）
  const me = rt.player?.u; if (!me) return;
  const cap = realCapOf(rt.def), focus = rt.flags.hsFocus; let live = 0;
  // 12/12 クラウド本能寺の持ち主（重さ・捨て物）：上限の内でも毎コマ四十m 外の敵を全部 [距離, 兵] の組にして五つの列へ積み、
  //   200秒で 32MB の捨て物（割り当ての標本・_f19 の写し）になっていた → 先に生きた数だけ数え、上限を越えた時だけ列を作る（答えは同じ）。?k1212ct=0 で前
  if (K1212CT) {
    for (const u of rt.army.units) if (u.alive && !u.gone) live++;
    HONNO_TRIM.live = live;
    if (live <= cap) return;
    live = 0;
  }
  const st = { N: [], S: [], E: [], W: [], I: [] };
  for (const u of rt.army.units) {
    if (!u.alive || u.gone) continue; live++;
    if (u.team !== 1 || u.type === 'busho' || u.mustLive || u.named || u.name || u.isStruct) continue;
    const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (d <= 40) continue;
    if (K1225HG && inFrameSpot(rt, u.pos.x, u.pos.z, 1.5)) continue;   // 映っている者は上限でも消さない（K1225HG）
    st[HSIDE(u.pos.x, u.pos.z)].push([d, u]);
  }
  HONNO_TRIM.live = live;
  let over = live - cap; if (over <= 0) return;
  for (const k in st) st[k].sort((a, b) => a[0] - b[0]);
  const order = [...['N', 'S', 'E', 'W'].filter((k) => k !== focus).sort((a, b) => st[b].length - st[a].length).map((k) => [k, 10]), ['I', 0], [focus, 80], ...['N', 'S', 'E', 'W', 'I'].map((k) => [k, 0])];
  for (const [k, floor] of order) {
    const L = st[k]; if (!L) continue;
    while (over > 0 && L.length > floor) { const [, u] = L.pop(); try { rt.army.despawn(u); over--; } catch (e) { /* 消せなければそのまま */ } }
    if (over <= 0) break;
  }
  HONNO_TRIM.live = cap + Math.max(0, over);
}
const K1223GM = !(typeof location !== 'undefined' && /[?&]k1223gm=0\b/.test(location.search));
// 12/25 08:50 UTC クラウド本能寺の持ち主（act bot --mobile 0816 271・291秒『宿直の鉄砲』一人・401・421秒『寺の侍衆』一人が、
//   寺の北東の隅の内 (-34〜-37,-16) で attack のまま二十秒ずつ立ち尽くした＝表庭の持ち場から築地の外の明智へ寄せられ、塀に塞がれた）：
//   表庭の二組（宿直の鉄砲・寺の侍衆）が持ち場から十二m より離れ、狙いが塀の向こう（または狙い無し）のまま六秒過ぎたら、持ち場で待つへ戻す。?k1225wk=0 で前
// 12/25 11:40 UTC クラウド本能寺の持ち主（act bot --mobile 1127：246〜351秒『表庭の馬廻』一人が寺の北東の隅 (-37,-16)・276〜316秒『森蘭丸と近習』二人が (-57,8) で
//   attack・狙いのまま二十秒ずつ六度立ち尽くした＝K1225WK と同じ型で、持ち場から六十m・二十五m 離れ塀越しの明智へ寄せられていた）：表庭の馬廻と森蘭丸の近習（F.kinju）も同じ見張りに入れる。?k1225fk=0 で前
const K1225FK = !(typeof location !== 'undefined' && /[?&]k1225fk=0\b/.test(location.search));
const K1225WK = !(typeof location !== 'undefined' && /[?&]k1225wk=0\b/.test(location.search));
function honnoWallKeep(rt) {
  const F = rt.flags; if (!K1225WK || rt.t < (F._wkAt || 0)) return;
  F._wkAt = rt.t + 1;
  // 12/25 23:40 UTC クラウド本能寺の持ち主（act bot 2256-2 276〜316秒『表庭の馬廻』一人が同じ北東の隅 (-34〜-36,-16) で attack のまま四十秒立ち尽くした）：表庭の馬廻も同じく戻す。?k1225wf=0 で前
  const WF = !(typeof location !== 'undefined' && /[?&]k1225wf=0\b/.test(location.search));
  for (const g of [F.honnoGuns, ...(F.templeCourtiers || []), ...((WF || K1225FK) ? [F.frontGuard] : []), ...(K1225FK ? [F.kinju] : [])]) {
    if (!g || gone(g) || !g.anchor || g.order !== 'attack') { if (g) g._wkT = null; continue; }
    const live = g.units.filter((u) => u.alive && !u.gone); if (!live.length) continue;
    const c = g.center ? g.center() : live[0].pos;
    const stuck = Math.hypot(c.x - g.anchor.x, c.z - g.anchor.z) > 12 && live.every((u) => !u.target || !u.target.alive || rt.army.wallBetween(u.pos, -1, u.target.pos));
    if (!stuck) { g._wkT = null; continue; }
    if (g._wkT == null) { g._wkT = rt.t; continue; }
    if (rt.t - g._wkT < 6) continue;
    g._wkT = null; g.order = 'hold'; g.focus = null;
    for (const u of live) { u.target = null; u.moveTo = null; }
  }
  // 12/26 00:40 UTC クラウド本能寺の持ち主（act bot 2332 256〜481秒：『村の兵』二人が本堂の脇 (-59,58) で attack・狙い無し（foc=false）のまま
  //   塀に塞がれ二百二十秒立ち尽くした＝本人は表門・御殿の段へ進んだのに、号令 attack が残り付いて来なかった）：
  //   村の兵（kind tegei）が本人から八m より離れ、狙いが無いか塀の向こうのまま六秒過ぎたら、本人へ付く（follow）に戻す。兵は足さない・消さない。?k1226tg=0 で前
  if (K1226TG) for (const g of rt.army.groups || []) {
    if (g.kind !== 'tegei' || g.team !== 0 || gone(g) || g.order !== 'attack') { if (g) g._tgT = null; continue; }
    const me = rt.player?.u; if (!me?.alive) { g._tgT = null; continue; }
    const live = g.units.filter((u) => u.alive && !u.gone); if (!live.length) continue;
    const c = g.center ? g.center() : live[0].pos;
    const stuck = Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > 8 && live.every((u) => !u.target || !u.target.alive || rt.army.wallBetween(u.pos, -1, u.target.pos));
    if (!stuck) { g._tgT = null; continue; }
    if (g._tgT == null) { g._tgT = rt.t; continue; }
    if (rt.t - g._tgT < 6) continue;
    g._tgT = null; g.order = 'follow'; g.focus = null;
    for (const u of live) { u.target = null; u.moveTo = null; }
  }
}
const K1226TG = !(typeof location !== 'undefined' && /[?&]k1226tg=0\b/.test(location.search));
const K1882_OFF = typeof location !== 'undefined' && /[?&]k1882=0(&|$)/.test(location.search || '');
function honnoStreetFocus(rt) {
  const F = rt.flags, me = rt.player?.u;
  if (!me?.alive || rt.G.lord || F.ending || rt.over) return;
  const p = me.pos;
  // 寄せた列（遠くで構える間は狙いの外＝noTarget）に本人が八m まで近づいたら、その列は構えを解いて斬りかかる（半秒ごと）
  if (rt.t >= (F.hsRelAt || 0)) for (const g of rt.army.groups || []) {
    // 11/29 03:30 UTC クラウド 本能寺の持ち主（act bot 0314-2 315秒 gate★：『西洞院の備 三』が本人の三m 半内で号令 attack のまま六秒手を出さない）：
    //   塀の向こうの列は八m 内でも斬りかかれない（構えを解くと塀ぎわで立ち尽くす）。塀を挟まない者が八m 内に来た時だけ構えを解く
    // 12/23 21:10 UTC クラウド本能寺の持ち主（act bot 1840 444秒・2005 420秒 kyoto で倒れ：本人が表門の口 (-28,38〜48) へ一歩出た所で、
    //   ほかの通り（六角・町の通り）から寄せて並べた八十人の列が八m で構えを解き、四十三人が一度に本人へ掛かった）：寺の段（落ちのびる前）は、
    //   本人が築地の四m 内（門の口）に立つ間は列の構えを解かない（門の内へ寄せる波・近くの斬り合いはそのまま）。?k1223gm=0 で前
    if (K1223GM && (F.hp || 0) < 8 && inTera(p.x, p.z, 4)) break;
    if (g.team !== 1 || !g._hsFocus || g.routed || !g.units?.some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 8 && !rt.army.wallBetween(u.pos, -1, p))) continue;
    g._hsFocus = null; g.stay = false; g.order = 'attack'; g.aggro = Math.max(g.aggro || 0, 14);
    for (const u of g.units) u.noTarget = false;
  }
  if (rt.t >= (F.hsRelAt || 0)) F.hsRelAt = rt.t + 0.5;
  if (rt.t < (F.hsFocusAt || 0)) return;
  F.hsFocusAt = rt.t + 3;
  const focus = honnoFocusSide(p), S = HSTREET[focus];
  const cnt = { N: 0, S: 0, E: 0, W: 0, I: 0 };
  for (const u of rt.army.units) if (u.alive && !u.gone && u.team === 1 && !u.isStruct) cnt[HSIDE(u.pos.x, u.pos.z)]++;
  // 本人の通りの上の位置と、奥へ向かう向き（通りの長い方）
  const pa = S.along === 'x' ? p.x : p.z, dir = (S.hi - pa) >= (pa - S.lo) ? 1 : -1;
  const changed = F.hsFocus !== focus || Math.abs((F.hsPa ?? 1e9) - pa) > 25;
  F.hsFocus = focus;
  // 今の通りに既に並べた列（_hsFocus===focus）を数え、足りなければほかの通りで構える備を足す。本人が通りを十m 動いたら並べ直す
  const rows = (F.hsRows || []).filter((g) => g._hsFocus === focus && !g.routed && g.units.some((u) => u.alive && !u.gone));
  let have = rows.reduce((n, g) => n + g.units.filter((u) => u.alive && !u.gone).length, 0);
  if (!changed && have >= 80) return;
  const add = [];
  if (have < 80) {
    const cand = [];
    for (const g of rt.army.groups || []) {
      if (g.team !== 1 || g.routed || g.order !== 'hold' || g.honnoRingGuard || g.isGun || g._hsFocus === focus) continue;
      // 11/28 16:45 UTC クラウド 本能寺の持ち主（jump_trap：開戦3秒から何度も、後方の本陣 (-195,150) の『明智光秀の旗本』が通りの列へ百七十m 移されていた）：光秀の旗本は本陣に留める
      if (g.noAI || g === F.ehon?.guard || g === F.ehon?.general?.group) continue;
      const al = (g.units || []).filter((u) => u.alive && !u.gone);
      if (!al.length || al.some((u) => u.type === 'busho' || u.name || u.mustLive || u.isStruct)) continue;
      const c = g.center?.(); if (!c) continue;
      const side = HSIDE(c.x, c.z); if (side === 'I') continue;
      if (al.some((u) => Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 30)) continue;   // 本人の目の前の兵は飛ばさない
      // 11/21 持ち主 クラウド（act bot 2024 の★「兵が一息で飛んだ」：油小路の備が (-19,16)→(-84,54)）：塀をよじ登る途中の兵を通りへ移すと、
      //   次のコマに登りの続き（siege_ladder.js updateWallClimbs）が塀の上へ引き戻し、塀と通りを行き来して見えた。登っている組は寄せない
      if (al.some((u) => u.climb)) continue;
      cand.push({ g, al, side });
    }
    cand.sort((a, b) => cnt[b.side] - cnt[a.side]);
    for (const c of cand) { if (have >= 80) break; if (c.side !== focus && cnt[c.side] - c.al.length < 10) continue; add.push(c.g); have += c.al.length; cnt[c.side] -= c.al.length; }
  }
  const all = [...rows, ...add]; if (!all.length) return;
  F.hsPa = pa;
  // 並べる所：本人の十三m 先から奥へ、道幅いっぱいに五列（二・六m おき・両端は塀ぎわと町家の軒下）、二m ごとに一列ずつ深く。門の口の十m 内は空ける
  const slots = [];
  // 12/12 クラウドか（K365 重さ・本能寺だけ）：列の置き場の一つずつに、場の全部の当たり（solids）を二度なめ、門の並びも毎回作っていた
  //   （三秒ごとの一コマに 375 か所×全部の当たり・一回で約5MB の作り捨て）→この通りの帯（道幅＋余り）に掛かる当たりだけを先に一度選び、門の並びも一度だけ。
  //   帯の外の当たりは元の式でも必ず「掛からない」と出るので、置き場は前と同じ。?k1212hs=0 で前
  const HS_PICK = !(typeof location !== 'undefined' && /[?&]k1212hs=0(&|$)/.test(location.search));
  const gateList = Object.values(GATES);
  let stripSolids = null;
  if (HS_PICK) {
    const SO = rt.army?.solids || [], pad = 8;
    const bx0 = S.along === 'x' ? S.lo - pad : S.v - pad, bx1 = S.along === 'x' ? S.hi + pad : S.v + pad;
    const bz0 = S.along === 'x' ? S.v - pad : S.lo - pad, bz1 = S.along === 'x' ? S.v + pad : S.hi + pad;
    stripSolids = [];
    for (let i = 0; i < SO.length; i++) { const w = SO[i]; if (!(w.x1 < bx0 || w.x0 > bx1 || w.z1 < bz0 || w.z0 > bz1)) stripSolids.push(w); }
  }
  const srt = HS_PICK ? { army: { solids: stripSolids } } : rt;
  for (let k = 0, along = 13; slots.length < have + 10 && along < 150; along += 2) {
    const a = pa + dir * along; if (a < S.lo + 2 || a > S.hi - 2) break;
    for (let c = 0; c < 5; c++) {
      const across = (c - 2) * 2.6 + ((k++ * 0.37) % 0.6 - 0.3);
      const x = S.along === 'x' ? a : S.v + across, z = S.along === 'x' ? S.v + across : a;
      let nearGate = false;
      for (let gi = 0; gi < gateList.length; gi++) if (Math.hypot(x - gateList[gi].x, z - gateList[gi].z) < 10) { nearGate = true; break; }
      if (nearGate) continue;
      // 12/05 クラウドか（K168 clip_probe 本能寺 240秒：西の通りの列の端 x=-16.8 が町屋 (-14,20)・(-14,34) の壁の内へ置かれ、兵が家の中に立った 6件）：
      //   両端の列が町屋・塀の当たりに掛かる所は置かない（その分は奥の列へ回る）
      if (inSolidRect(srt, x, z, 0.5)) continue;
      if (behindSeg(srt, S.along === 'x' ? a : S.v, S.along === 'x' ? S.v : a, x, z)) continue;   // 12/05 クラウドか：置盾・柵の線の向こう（寺の側）と線の上は置かない（?nok168tate で前）
      slots.push({ x, z });
    }
  }
  let si = 0;
  for (const g of all) {
    const al = g.units.filter((u) => u.alive && !u.gone); if (!al.length) continue;
    let sx = 0, sz = 0, n = 0;
    for (const u of al) {
      if (u.climb) continue;   // 登りの途中の兵は動かさない（上の訳）
      if (u.tower && !K1882_OFF) continue;   // K1882（12/30・?k1882=0 で前）：井楼・走り櫓の上の鉄砲衆は通りへ移さない（体の描き場所は固定なので櫓に残り、移した先で映らない兵になる）
      const q = slots[si++]; if (!q) break;
      // 本人から三十m 内の兵は飛ばさず歩かせる（目の前で一息に飛ばない）
      //   12/23 22:20 クラウド本能寺の持ち主（act bot 2208 に位置の書き手の見張りを付けた：737秒に西洞院の備 三・四の二十余人が (-103,118)→(-164,35) へ八十m 一息に移る＝ここ）：
      //   元の所か置く所が画面に見える時も飛ばさず歩かせる（kaito 12/14「突然敵が生まれるのはやめて」・見えない時だけ今まで通り）。?k1223sv=0 で前
      if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 30 || K1223SV && (seenSpot(rt, u.pos.x, u.pos.z, 2) || seenSpot(rt, q.x, q.z, 2))) { u.moveTo = { x: q.x, z: q.z }; u.aiT = 3; }
      else {
        // 11/21 持ち主 クラウド（act bot 1518 の★「兵が一息で飛んだ」：油小路の備の足軽が (-19,71)→(-151,89)＝本人の十三m 先へ湧いた）：
        //   行き先が本人の三十五m 内なら、同じ列の通りの奥（三十五m より先）へ置いて、行き先まで歩かせる（目の前に湧かない）
        let wx = q.x, wz = q.z;
        if (Math.hypot(q.x - p.x, q.z - p.z) < 35) {
          const a2 = Math.max(S.lo + 2, Math.min(S.hi - 2, pa + dir * (36 + Math.random() * 14)));
          if (S.along === 'x') wx = a2; else wz = a2;
          // 12/05 クラウドか（K168）：奥へずらした先が町屋の壁の内なら、通りの真ん中へ寄せる
          if (inSolidRect(rt, wx, wz, 0.5)) { if (S.along === 'x') wz = S.v; else wx = S.v; }
          u.moveTo = { x: q.x, z: q.z }; u.aiT = 3;
        } else u.moveTo = null;
        u.pos.x = wx; u.pos.z = wz; u.pos.y = rt.world.heightAt(wx, wz); u.warpedOnce = true; u._cpx = undefined;
      }
      u.heading = S.face; u.noTarget = true; sx += q.x; sz += q.z; n++;
    }
    if (!n) continue;
    g.anchor = { x: sx / n, z: sz / n }; g.dest = null; g.path = null; g.focus = null; g.stay = true; g.order = 'hold';
    g._honnoStreet = true; g.depthFree = true; g._hsFocus = focus;
  }
  F.hsRows = all.filter((g) => g._hsFocus === focus);
}
function honnoGotenShu(rt) {
  const F = rt.flags, me = rt.player?.u;
  if (!me?.alive || rt.G.lord || F.ending || rt.over) return;
  if (F.gotenShu && F.gotenShu.units.some((u) => u.alive && !u.gone) && F.gotenShu.units.filter((u) => u.alive && !u.gone).length >= 4) return;
  const N = 7;
  let live = 0; for (const u of rt.army.units) if (u.alive && !u.gone) live++;
  let need = live + N - (realCapOf(rt.def));
  if (need > 0) for (const g of rt.army.groups || []) {
    if (need <= 0) break;
    if (g.team !== 1 || !/^(油小路の西の備|町の通りの備 [四五六七八])/.test(g.name || '')) continue;
    for (const u of g.units) { if (need <= 0) break; if (u.alive && !u.gone && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 60 && !(K1225FV && inFrameSpot(rt, u.pos.x, u.pos.z, 1.5))) { try { rt.army.despawn(u); need--; } catch (e) { /* 消せなければそのまま */ } } }
  }
  const look = (c) => ({ kosode: 1, honnoCloth: true, kosodeCol: c, obi: 0x30251c, flag: null, horse: false });
  // 12/12 クラウド本能寺の持ち主（引っかかりゼロ）：表門が破れた一コマ（gateDown→p4）で七人を一度に組み 127ms 止まった（_f19 312秒）。
  //   一コマ二人ずつ組む（queue・数・装束・持ち場は同じ。御殿の奥から駆け付けるので本人の目の前には湧かない）。?k1212gs=0 で前
  const gsQueue = !(typeof location !== 'undefined' && /[?&]k1212gs=0(&|$)/.test(location.search));
  const g = allyGroup(rt, { name: '御殿から駆け付けた小姓衆', anchor: { x: PT.oku.x, z: PT.oku.z }, facing: Math.PI / 2, width: 3, aggro: 12, seekRange: 20, noRout: true, fullStrength: true, ...(gsQueue ? { queue: true } : {}) },
    [{ type: 'samurai', n: 4, o: look(0x5a4a3a) }, { type: 'samurai', n: 3, o: look(0x46485a) }]);
  g.hideFlags = true; g.defMult = 1;
  g.anchor = { x: me.pos.x, z: me.pos.z }; g.order = 'attack'; g.stay = false;
  F.gotenShu = g; (F.gotenShuAll ||= []).push(g);   // 前の組の残りも本人に付いて来させる（下の honnoGotenFollow）
  honnoSay(rt, '小姓', '御殿の者も来たぞ！　上様を守れ！', 3);
}
// 12/05 11:30 クラウド 本能寺の持ち主（act bot 1111：裏門へ落ちる段 673〜713秒、『厩の中間衆』の残り一人が (-126,92) で敵を前に二十秒、
//   hold のまま、次に attack でも着いて待つで立った＝相手を一度だけ決め（厩へ押し入る明智勢の最初の一人）、その者が討たれると両方 hold で睨み合った）：
//   厩の斬り合いの間は二秒ごとに、互いの一番近い生きた者へ相手を付け直す（数・一太刀の重さは変えない・?nok380umaya で前）
const K380UMAYA = !(typeof location !== 'undefined' && location.search.includes('nok380umaya'));
const K1213FJ = !(typeof location !== 'undefined' && /[?&]k1213fj=0(&|$)/.test(location.search));
const K1213NG = !(typeof location !== 'undefined' && /[?&]k1213ng=0(&|$)/.test(location.search));
const K380WEST = !(typeof location !== 'undefined' && location.search.includes('nok380west'));
const NIJO_WEST_IN = { x: NIJO_GATE.x + 5, z: NIJO_GATE.z };   // 二条御所の西の門の内（落ちる段で塀の外の本人を門へ戻す）
const K380UMAYA2 = !(typeof location !== 'undefined' && location.search.includes('nok380umaya2'));
function honnoUmayaTick(rt) {
  const F = rt.flags, A = F.umayaOda, B = F.umayaG;
  if (!K380UMAYA || !A || !B || F.ending || rt.over || rt.t < (F._umayaT || 0)) return;
  F._umayaT = rt.t + 2;
  if (gone(B) && !gone(A) && !A.units.some((u) => u.alive && !u.gone && !u.noTarget)) { A.stay = true; A.fixed = true; A.order = 'hold'; A.focus = null; }
  if (gone(A) || gone(B)) return;
  // 12/05 12:40 同じ持ち主（act bot 1210-2：764〜804秒、中間衆が attack・相手ありのまま (-129,91) で『着いて待つ』＝決めた相手が厩の板壁の向こうで、
  //   太刀の届く相手にならず歩きもしなかった）：相手は壁越しでない者から選び直す。両方とも壁越しなら、明智勢の方を中間衆へ寄せる（?nok380umaya で前）
  const W = rt.army, walled = (u, o) => !!W.wallBetween?.(u.pos, u.team, o.pos);
  const near = (g, p, from) => { let best = null, bd = 1e9; for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) { const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2 + (from && walled(from, u) ? 1e6 : 0); if (d < bd) { bd = d; best = u; } } return best; };
  const a = A.units.find((u) => u.alive && !u.gone), b = B.units.find((u) => u.alive && !u.gone);
  if (!a || !b) return;
  if (!A.focus?.alive || A.focus.gone || walled(a, A.focus)) A.focus = near(B, a.pos, a);
  if (!B.focus?.alive || B.focus.gone || walled(b, B.focus)) B.focus = near(A, b.pos, b);
  if (A.focus && walled(a, A.focus)) { B.order = 'attack'; B.anchor = { x: a.pos.x, z: a.pos.z }; B.focus = near(A, b.pos); }
  // 12/05 13:00 同じ持ち主（POSLOG_X で兵ごとに見た 1238：699〜707秒、中間衆二人と明智勢五人が四 m で向き合い、どちらも太刀の相手無しで立った）：
  //   八 m 内に相手のいない兵へ、一番近い壁越しでない相手を兵ごとに付ける。寄せ手が厩を離れ、残りが深手の者だけになったら厩の場は終わり（筋書きの残り）
  // 12/05 18:30 同じ持ち主（act bot 1814：637〜673秒、中間衆の最後の一人が attack・相手無しで (-128,91) に『着いて待つ』＝明智勢が八〜十五 m の間にいて、
  //   下の『十五 m 内に明智勢がいれば厩の場を続ける』に掛かるのに、相手を付けるのは八 m 内だけだった）：相手を付ける輪も十五 m に揃える（?nok380pr で前）
  const PAIR_R2 = typeof location !== 'undefined' && location.search.includes('nok380pr') ? 64 : 225;
  const pair = (G, H) => { for (const u of G.units) if (u.alive && !u.gone && !u.noTarget && !u.fleeing && !u.target?.alive) { const o = near(H, u.pos, u); if (o && !o.noTarget && (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2 < PAIR_R2 && !walled(u, o)) u.target = o; } };
  pair(A, B); pair(B, A);
  // 12/05 13:25 同じ持ち主（狙いの消し所を兵ごとに記録した 1319：一番多いのが yari_awase.js の「後列は前の者の後ろで支える」＝
  //   横陣の後ろの列が、厩の狭い中で前の者の背に付いて相手を捨てて立った）：厩の斬り合いの両方の組は横陣の列を解き、散らばって各自が打ち合う（間は広げない）
  for (const G of [A, B]) if (G.formation !== 'loose') { G.formation = 'loose'; G.looseSpacing = 1; }
  //   次に多いのが army_think の「旗持ちは敵を追わない」（三本で345〜554回）：厩の中間衆は旗を見せない組（hideFlags）なのに、見えない隊旗の持ち手が
  //   一人決まり、目の前の明智勢を捨てて立った（act bot 1326・1327 の『着いて待つ』の残り一人）→見せない組の持ち手は旗を持たない者として斬り合う
  if (A.hideFlags) for (const u of A.units) if (u.alive && u.stdHeld) { u.stdHeld = false; u.aiT = 0; }
  // 12/05 14:30 同じ持ち主（act bot 1415：875〜935秒、寄せ手が厩を去った後も中間衆二人が attack・相手無しで (-129,91) に『着いて待つ』×4）：
  //   前は下の「hold なら attack へ」が、ここで終えた厩の場を毎回 attack へ戻していた。中間衆の誰の十五 m 内にも明智勢がいなければ厩の場を終えて持ち場で控える
  //   （深手の者だけ、の条件は外す）。明智勢がまた寄れば斬り合いへ戻す（?nok380umaya2 で前）
  const ac = A.center(), bNear = B.units.some((u) => u.alive && !u.gone && !u.fleeing && (K380UMAYA2
    ? A.units.some((o) => o.alive && !o.gone && (u.pos.x - o.pos.x) ** 2 + (u.pos.z - o.pos.z) ** 2 < 225)
    : (u.pos.x - ac.x) ** 2 + (u.pos.z - ac.z) ** 2 < 225));
  if (K380UMAYA2 && !bNear) {
    if (!A._umayaQuiet) { A._umayaQuiet = true; A.stay = true; A.fixed = true; A.order = 'hold'; A.focus = null; for (const u of A.units) if (u.alive && !u.gone) { u.target = null; u.moveTo = null; } }
    return;
  }
  if (A._umayaQuiet) { A._umayaQuiet = false; A.stay = false; A.fixed = false; }
  if (!K380UMAYA2 && !bNear && !A.units.some((u) => u.alive && !u.gone && !u.noTarget)) { A.stay = true; A.fixed = true; A.order = 'hold'; A.focus = null; }
  A.seekRange = Math.max(A.seekRange || 0, 16); B.seekRange = Math.max(B.seekRange || 0, 16);
  if (A.order === 'hold') A.order = 'attack';
}
// 12/05 クラウド 本能寺の持ち主（act bot 1025 三本とも：『御殿から駆け付けた小姓衆』の一〜七人が、来た時の本人の居場所 (-33,50)・(-58,89) などに
//   着いたまま、本人が先へ進んでも『着いて待つ』で立ち尽くした。足し直しの前の組の残りは誰も見ていなかった）：寄せ手のいない間は本人の脇へ付いて来る（?nok380gs で前）
const K380NBIN = !(typeof location !== 'undefined' && location.search.includes('nok380nbin'));
const K380GS = !(typeof location !== 'undefined' && location.search.includes('nok380gs'));
const K1224GS = !(typeof location !== 'undefined' && /[?&]k1224gs=0\b/.test(location.search));
const K1224NH = !(typeof location !== 'undefined' && /[?&]k1224nh=0\b/.test(location.search));
const K1224ED = !(typeof location !== 'undefined' && /[?&]k1224ed=0\b/.test(location.search));
// 12/25 クラウド本能寺の持ち主（act bot --mobile 2356 670秒 end1：本人の組の足軽が御殿の東 (-41,82) で行き先 (-138,79)＝裏門の外の本人へ付いて行けず、
//   塀を挟んで二十秒立ち尽くした。歩みの手直しも一度も掛からない）：落ちのびる段で本人から二十m より遠く、本人との間に塀を挟む組の者は、
//   付いて来させず「ここはわしらが防ぐ」の殿（しんがり）として、その場の建物の中の守り（interiorHold）に残す。二条へ移る時は組に戻らない（討死の扱いにしない・数は同じ）。?k1225sq=0 で前
const K1225FV = !(typeof location !== 'undefined' && /[?&]k1225fv=0\b/.test(location.search));
const K1225KY = !(typeof location !== 'undefined' && /[?&]k1225ky=0\b/.test(location.search));
const K1225YK = !(typeof location !== 'undefined' && /[?&]k1225yk=0\b/.test(location.search));
const K1225NW = !(typeof location !== 'undefined' && /[?&]k1225nw=0\b/.test(location.search));
const K1226NT = !(typeof location !== 'undefined' && /[?&]k1226nt=0\b/.test(location.search));
const K1226NG = !(typeof location !== 'undefined' && /[?&]k1226ng=0\b/.test(location.search));
const K1226G3 = !(typeof location !== 'undefined' && /[?&]k1226g3=0\b/.test(location.search));
const K1226G7 = !(typeof location !== 'undefined' && /[?&]k1226g7=0\b/.test(location.search));
const K1226KV = !(typeof location !== 'undefined' && /[?&]k1226kv=0\b/.test(location.search));
// 12/27 07:45 UTC クラウド本能寺の持ち主（act bot 0657-2 759・779秒『森蘭丸と小姓衆』n=4 が居室の口 (-66,88) で attack・着いて待つ＝
//   退く段・利三の段で蘭丸らは御殿の口で踏みとどまる筋書き（koshoStay）なのに、ai.js の「敵が間近、持ち場から打って出る」で attack に起こされ、
//   aggro 14 の内に相手が来ず口で立ち尽くした）：踏みとどまる間は建物の中の守り（interiorHold・hold）にして、口へ来た寄せ手（十四m 内）とだけ斬り合う。
//   兵の数・出し入れ・描く物は触らない。?k1227ki=0 で前
const K1227KI = !(typeof location !== 'undefined' && /[?&]k1227ki=0\b/.test(location.search));
const K1227GM = !(typeof location !== 'undefined' && /[?&]k1227gm=0\b/.test(location.search));
// 12/26 22:40 UTC クラウド本能寺の持ち主：K1226NP（下の『移る間に六秒動かない』の見張りの足し）。?k1226np=0 で前
const K1226NP = !(typeof location !== 'undefined' && /[?&]k1226np=0\b/.test(location.search));
const K1227GN2 = !(typeof location !== 'undefined' && /[?&]k1227gn2=0\b/.test(location.search));
const K1227NP2 = !(typeof location !== 'undefined' && /[?&]k1227np2=0\b/.test(location.search));
const K1226GN = !(typeof location !== 'undefined' && /[?&]k1226gn=0\b/.test(location.search));
const K1226N3 = !(typeof location !== 'undefined' && /[?&]k1226n3=0\b/.test(location.search));
const K1226GO = !(typeof location !== 'undefined' && /[?&]k1226go=0\b/.test(location.search));
const K1225NM = !(typeof location !== 'undefined' && /[?&]k1225nm=0\b/.test(location.search));
const K1225NS = !(typeof location !== 'undefined' && /[?&]k1225ns=0\b/.test(location.search));
const K1225NA = !(typeof location !== 'undefined' && /[?&]k1225na=0\b/.test(location.search));
const K1225SQ = !(typeof location !== 'undefined' && /[?&]k1225sq=0\b/.test(location.search));
// 12/25 14:50 UTC クラウド本能寺の持ち主（一番の禁止「映っている兵が消える」・13:45 の近づく試し 650秒『油小路の備 一』外し1）：
//   上限の片付け（honnoCapTrim）・御殿の段の一門衆の片付け・朝の女の時切れ・塀の守りの片付け・信忠の手の片付けが、距離か時だけで消していた。
//   映っている者は残し、一秒ごとに見直して画面の外へ出た者から消す（K1225HG）。映っているかは建物の陰を数えない枠と霧だけの inFrameSpot で見る
//   （町屋の陰でも旗と頭が覗く＝近づく試しで『町の通りの備 五』『油小路の西の備 八』が町屋の陰の扱いで消えていた。K1225FV の見張りも同じに正す）。?k1225hg=0 で前
const K1225HG = !(typeof location !== 'undefined' && /[?&]k1225hg=0\b/.test(location.search));
// 12/25 クラウド 本能寺の持ち主（K1225SW・一番の禁止「映っている兵が近づくと消える」の続き＝一息の置き直し）：組や兵を一息に置き直す見張り六か所（重なりの散らし・布陣の付き従い・遠い行き先の詰まり・
//   弥助の置き直し・通りの列の寄せ・御殿の道の無い組）が inViewSpot（町屋・堂の陰を「見えない」に数える）で見ていたため、建物の端から覗く兵が画面の中で跳んだ・消えた。
//   画面の枠の内なら陰でも置き直さず歩かせる（inFrameSpot）。八十m より遠い組を見ずに移す二か所も、枠の内なら移さない。?k1225sw=0 で前
const K1225SW = !(typeof location !== 'undefined' && /[?&]k1225sw=0\b/.test(location.search));
function seenSpot(rt, x, z, r) { return K1225SW ? inFrameSpot(rt, x, z, r) : inViewSpot(rt, x, z, r); }
function honnoHideGone(rt, us, n = 0) {
  const left = [];
  for (const u of us) if (u && u.alive && !u.gone) { if (K1225HG && !rt.over && n < 600 && rt.camera && inFrameSpot(rt, u.pos.x, u.pos.z, 1.5)) left.push(u); else { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } } }
  if (left.length) rt.after(1, () => honnoHideGone(rt, left, n + 1));
}
function honnoSquadRear(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!P?.alive || (F._k1225sqT || 0) > rt.t) return;
  F._k1225sqT = rt.t + 2;
  for (const g of rt.squadGroups || []) {
    for (const u of g.units.slice()) {
      if (!u.alive || u.gone || u === P || u.isPlayer || u.atk || u.swing) continue;
      if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) <= 20 || !rt.army.wallBetween(u.pos, -1, P.pos)) continue;
      // 一人ずつ自分の立つ所を持ち場にする（一つの持ち場へ集めると、また塀に当たって歩けない）
      const rg = allyGroup(rt, { fixed: true, name: '殿の組の衆', anchor: { x: u.pos.x, z: u.pos.z }, facing: Math.PI / 2, width: 1, aggro: 6, noRout: true }, []);
      if (!rg) return;
      rg.order = 'hold'; rg.interiorHold = true; rg.noRescue = true; rg.noPursue = true; rg.hideFlags = true;
      g.units = g.units.filter((q) => q !== u); u.group = rg; u.slot = rg.units.length; rg.units.push(u); rg.initial = rg.units.length;
      u.moveTo = null; u.target = null; u.aiT = 0;
    }
  }
}
const K1224GN = !(typeof location !== 'undefined' && /[?&]k1224gn=0\b/.test(location.search));
const K1227GR = !(typeof location !== 'undefined' && /[?&]k1227gr=0\b/.test(location.search));
const K1225GF = !(typeof location !== 'undefined' && /[?&]k1225gf=0\b/.test(location.search));
const K1224GV = !(typeof location !== 'undefined' && /[?&]k1224gv=0\b/.test(location.search));
function honnoGotenFollow(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!K380GS || !F.gotenShuAll || !P?.alive || F.ending || rt.over || !(F.hp >= 4 && F.hp <= 8)) return;
  // 12/05 20:00 同じ持ち主（act bot 1950：910秒 京を落ちる段の後、本人は寺の外なのに anchor を本人の居場所へ移し続け、七人が御殿の西 (-74,81) の壁に
  //   行き先105m のまま一点に重なった）：本人が寺の外にいる間は付いて行かせず、今いる所で控える（?nok380gs2 で前）
  const outside = !inTera(P.pos.x, P.pos.z) && !(typeof location !== 'undefined' && location.search.includes('nok380gs2'));
  // 12/27 06:50 UTC クラウド本能寺の持ち主（act bot 1227d の六本すべてで『御殿から駆け付けた小姓衆』の残り一〜二人が御殿・寺の庭で「着いて待つ」「敵が遠く歩けず」
  //   「行き先無し」の二十秒立ち（0629 (-76,86)・0630 (-73,95)・0639 (-83,96) ほか。12/24 からの道の点・移し・刻みの手を重ねても、一〜二人の組は真ん中＝自分なので
  //   持ち場が決まらず立ち尽くす形が残った）：寺の段で、一〜二人に減った小姓の組が六秒斬り合わなければ、その者を『森蘭丸と小姓衆』（上様と本人の脇に付く組）へ移す。
  //   移した者が持ち場から遠い間は honnoGotenLag の道の点で歩かせる（跳ばさない・消さない・数は同じ・描く物は触らない）。?k1227gm=0 で前
  if (K1227GM && !outside && F.kosho && !gone(F.kosho) && rt.t >= (F._gmT || 0)) {
    F._gmT = rt.t + 1;
    const K = F.kosho;
    for (const g of F.gotenShuAll) {
      if (gone(g) || g === K) { if (g) g._gmIdle = null; continue; }
      const al = g.units.filter((u) => u.alive && !u.gone && !u.dying);
      const busy = al.some((u) => u.atk || u.swing && !u.swing.done || u.target?.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3);
      if (al.length > 2 || busy) { g._gmIdle = null; continue; }
      if (g._gmIdle == null) { g._gmIdle = rt.t; continue; }
      if (rt.t - g._gmIdle < 6) continue;
      for (const u of al) { g.units = g.units.filter((q) => q !== u); u.group = K; u.slot = K.units.length; K.units.push(u); u.target = null; u.moveTo = null; u.aiT = 0; }
      if (K.initial != null) K.initial += al.length;   // 移した数だけ組の元の数も足す（「組の数が元より多い」の見張りに掛けない）
      g.focus = null; F._gmIn = true;
    }
  }
  if (K1227GM && F._gmIn && F.kosho && !gone(F.kosho) && K1225GL) honnoGotenLag(rt, F.kosho);
  for (const g of F.gotenShuAll) {
    if (gone(g) || !g.anchor || (g.order !== 'attack' && !g._gsStay)) continue;
    if (outside) {
      if (!g._gsStay) {
        const c = g.center(); g._gsStay = true; g.anchor.x = c.x; g.anchor.z = c.z;
        g.order = 'hold'; g.formation = 'loose'; g.focus = null; g.aggro = 6;
        for (const u of g.units) { u.target = null; u.moveTo = null; }
      }
      continue;
    }
    if (g._gsStay) { g._gsStay = false; g.order = 'attack'; }
    if (rt.t < (g._gsRouteAt || 0)) continue;
    g._gsRouteAt = rt.t + 1;
    const c = g.center(), from = { x: c.x, y: P.pos.y, z: c.z };
    // 12/25 21:30 UTC クラウド本能寺の持ち主（act bot 2040・2059：二〜四人が寺の西 (-84,14〜21) に attack・相手あり（foc=true）のまま六十〜百秒動かなかった＝
    //   相手が築地の向こうで届かず、上の道の点も移しも『相手なし』の時しか効かない）：組の真ん中が八秒ほぼ動かず、誰も斬り合っていなければ相手を手放し、
    //   本人へ付く道（下）に戻す。手放した後も動けなければ、下の見えない所への一度の移しに掛かる。?k1225gf=0 で前
    if (K1225GF) {
      const fighting = g.units.some((u) => u.alive && (u.atk || u.swing && !u.swing.done || u.target?.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3));
      const lc = g._gfC;
      if (!lc || fighting || Math.hypot(c.x - lc.x, c.z - lc.z) > 1.2) g._gfC = { x: c.x, z: c.z, t: rt.t };
      else if (rt.t - lc.t >= 8 && (g.focus || g.units.some((u) => u.target))) {
        g.focus = null; for (const u of g.units) { u.target = null; u.aiT = 0; }
        g._gfC = { x: c.x, z: c.z, t: rt.t };
      }
    }
    let x = P.pos.x, z = P.pos.z;
    if (!patrolClear(rt, x, z, from)) {
      let best = Infinity, next = null;
      for (const path of Object.values(GOTEN_IN)) for (const q of path) {
        const d = Math.hypot(q[0] - x, q[1] - z);
        if (d < best && d + 1 < Math.hypot(c.x - x, c.z - z) && patrolClear(rt, q[0], q[1], from)) { best = d; next = q; }
      }
      x = next ? next[0] : c.x; z = next ? next[1] : c.z;
      // 12/24 06:30 UTC クラウド本能寺の持ち主（act bot --mobile 0557 ★★ 416〜547秒 kyoto：七人が寺の北西 (-93,3) に attack・行き先3m で一点に重なった＝
      //   本人へ見通せる御殿の道の点が一つも無く、持ち場が自分の真ん中のまま。本人から遠いので考えも省かれ、百三十秒動かなかった）：
      //   道の点の無いまま六秒たち、本人から三十五m より遠く築地や堂の陰で見えない時は、本人から十二〜三十m の見えない道の点へ一度だけ移す（warpedOnce）。?k1224gs=0 で前
      if (!next && K1224GS) {
        g.gsNoRoute = (g.gsNoRoute || 0) + 1;
        // 12/24 14:40 UTC 同じ持ち主（act bot --mobile 1419-2：678〜738秒、三人が寺の北西 (-82,39) に attack・行き先0m のまま六十秒立った＝
        //   本人まで三十五m より近く（遠くの決まりに掛からず）、道の点も無い）：十五秒道の点が無ければ、近くても見えない所なら同じ手で移す。?k1224gn=0 で前
        const dP = Math.hypot(c.x - P.pos.x, c.z - P.pos.z), far = dP > 35 || K1224GN && g.gsNoRoute >= 15 && dP > 16;
        // 12/24 18:50 UTC 同じ持ち主（act bot --mobile 1819 ★★ 719秒 end1：六人が寺の南 (-91,103) に attack・行き先無で重なる／POSLOG 1830：三人が寺の北西の庭 (-131,34) に
        //   道の点無し二百秒・本人は御殿の内で九十m 先）：外の築地（wallBetween）は間に無く、御殿の壁で見通せないだけなので、上の『見えない所』に当たらず立ち尽くした。
        //   本人から三十五m より遠く、画面に映らない（inViewSpot で外れ・八十m より遠い）時も同じ手で移す。移す先も、築地の陰でなくても画面に映らない道の点でよい。?k1224gv=0 で前
        const hid = (x0, z0, r) => !seenSpot(rt, x0, z0, r);
        if (g.gsNoRoute >= 6 && far && (rt.army.wallBetween(P.pos, -1, from) || K1224GV && dP > 35 && (dP > 80 && !K1225SW || hid(c.x, c.z, 6)))) {
          let q = null, qd = Infinity;
          for (const pt of [...Object.values(GOTEN_IN).flat(), ...PATROL_PATH, ...HONDO_RETREAT_PATH]) {
            const d = Math.hypot(pt[0] - P.pos.x, pt[1] - P.pos.z);
            if (d < 12 || d > 30 || d >= qd) continue;
            const t = { x: pt[0], y: P.pos.y, z: pt[1] };
            if (rt.army.wallBetween(P.pos, -1, t) || K1224GV && hid(pt[0], pt[1], 2)) { q = pt; qd = d; }
          }
          if (q) {
            const al = g.units.filter((u) => u.alive && !u.gone);
            al.forEach((u, i) => { const ux = q[0] + ((i % 3) - 1) * 0.9, uz = q[1] + ((i / 3 | 0) - 1) * 0.9; u.pos.x = ux; u.pos.z = uz; u.pos.y = rt.world.heightAt(ux, uz); u.moveTo = null; u.target = null; u.aiT = 0; u.warpedOnce = true; u._cpx = undefined; });
            g.focus = null; x = q[0]; z = q[1]; g.gsNoRoute = 0;
          }
        }
        // 12/27 01:25 UTC クラウド本能寺の持ち主（act bot --mobile 0103 688秒 goten：『御殿から駆け付けた小姓衆』の残り一人が御殿の西 (-77,91) に
        //   attack・行き先無しで二十秒立った＝本人へ見通せる御殿の道の点が無く、本人が十六m 内で上の移しにも掛からず、持ち場が自分の真ん中のままなので
        //   下の honnoGotenLag（持ち場から二十五m より遠い者だけ）も効かない）：道の点の無いまま三秒たてば、寺の庭を六m ごとに刻んだ点から、
        //   組の真ん中から見通せて本人へ近づく点を持ち場にして歩かせる（跳ばさない・消さない・数は同じ）。?k1227gr=0 で前
        if (K1227GR && x === c.x && z === c.z && g.gsNoRoute >= 3 && dP > 4) {
          const q = honnoGotenLagGrid(rt, { pos: c }, from, P.pos, dP);
          if (q) { x = q[0]; z = q[1]; }
        }
      } else g.gsNoRoute = 0;
    }
    const dx = x - g.anchor.x, dz = z - g.anchor.z;
    if (dx * dx + dz * dz > 4) { g.anchor.x = x; g.anchor.z = z; }
    if (K1225GL) honnoGotenLag(rt, g);
  }
}
// 12/25 18:50 UTC クラウド本能寺の持ち主（POSLOG 1838：組の一〜二人が御殿の南 (-80,98)・(-84,104)・寺の南西 (-132,104) に行き先ありのまま四十〜七十秒立ち、
//   組の持ち場は本人の脇へ移っていた＝組の真ん中から見た道の点で持ち場を決めるので、組から三十m 余り離れて塀の陰に残った者には道が無い。act bot 1823 の『塀に塞がれ』『着いて待つ』も同じ者）：
//   持ち場から二十五m より遠く、相手と斬り合っておらず、四秒で一m も動けない者は、その者から見通せて持ち場へ近い御殿の道の点へ一人ずつ歩かせる（跳ばさない・消さない）。?k1225gl=0 で前
const K1225GL = !(typeof location !== 'undefined' && /[?&]k1225gl=0\b/.test(location.search));
function honnoGotenLag(rt, g) {
  const A = g.anchor;
  for (const u of g.units) {
    if (!u.alive || u.gone || u.atk || u.swing || u.target?.alive) { if (u) u.gsLag = null; continue; }
    const dA = Math.hypot(u.pos.x - A.x, u.pos.z - A.z);
    if (dA <= 25) { u.gsLag = null; continue; }
    const s = u.gsLag;
    if (!s || rt.t - s.t >= 4) {
      const stuck = s && Math.hypot(u.pos.x - s.x, u.pos.z - s.z) < 1;
      u.gsLag = { x: u.pos.x, z: u.pos.z, t: rt.t };
      if (!stuck) continue;
      const from = { x: u.pos.x, y: u.pos.y, z: u.pos.z };
      let best = Infinity, q = null;
      for (const pt of [...Object.values(GOTEN_IN).flat(), ...PATROL_PATH, ...HONDO_RETREAT_PATH]) {
        const dq = Math.hypot(pt[0] - A.x, pt[1] - A.z), du = Math.hypot(pt[0] - u.pos.x, pt[1] - u.pos.z);
        if (du < 1.5 || dq + 2 > dA) continue;
        const sc = du + dq;
        if (sc < best && patrolClear(rt, pt[0], pt[1], from)) { best = sc; q = pt; }
      }
      // 12/25 20時 K1225GN：奥の北（z 0 あたり）は御殿・回廊の道の点がどれも見通せず取り残された（act bot 1847 二つ目の組の一人 (-84,0) 605〜735秒）
      //   → 道の点が無い時は、寺の庭を六 m ごとに刻んだ点（堂の内を除く）から、見通せて持ち場へ近づく点へ歩かせる（跳ばさない・消さない・?k1225gn=0 で前）
      if (!q && K1225GN) q = honnoGotenLagGrid(rt, u, from, A, dA);
      if (q) { u.moveTo = { x: q[0], z: q[1] }; u.aiT = 3; }
    }
  }
}
const K1225GN = !(typeof location !== 'undefined' && /[?&]k1225gn=0\b/.test(location.search));
function honnoGotenLagGrid(rt, u, from, A, dA) {
  const F = rt.flags;
  if (!F.gsGrid) {
    F.gsGrid = [];
    for (let x = TERA.x0 + 3; x < TERA.x1 - 2; x += 6) for (let z = TERA.z0 + 3; z < TERA.z1 - 2; z += 6) {
      if (F.T && hallAt(F.T, x, z)) continue;
      F.gsGrid.push([x, z]);
    }
  }
  const C = [];
  for (const pt of F.gsGrid) {
    const dq = Math.hypot(pt[0] - A.x, pt[1] - A.z), du = Math.hypot(pt[0] - u.pos.x, pt[1] - u.pos.z);
    if (du < 2 || du > 30 || dq + 3 > dA) continue;
    C.push([du + dq, pt]);
  }
  C.sort((a, b) => a[0] - b[0]);
  for (let k = 0; k < C.length && k < 24; k++) if (patrolClear(rt, C[k][1][0], C[k][1][1], from)) return C[k][1];
  return null;
}
// 12/12 クラウド本能寺の持ち主：一コマ二人ずつ組む明智の手（akechi の o.q）の、組めた兵をその同じコマのうちに立ち位置へ置く
function honnoAkPlaceTick(rt) {
  const L = rt.flags.akPend;
  if (!L || !L.length) return;
  for (const j of L) if (!j.g._akDone && !rt.over) j.placeNew(j.g);
  rt.flags.akPend = L.filter((j) => !j.g._akDone && !rt.over);
}
function honnoSurround(rt, dt) {
  const F = rt.flags, P = rt.player.u, p = P.pos;
  honnoAkPlaceTick(rt);
  // K449：塀の外の幟は持ち手の兵のいる物だけ（終わりで兵と幟を消すので、下の戻りより先に）
  if (F.ring?.wall && F.ring.wall.t >= 0) honnoWallGuardTick(rt, F.ring.wall);
  looseFlagTick(rt);
  if (rt.G.lord || F.ending || rt.over || !P.alive) return;
  if (F.ring) {
    F.ring.flame.material.opacity = 0.72 + Math.sin(rt.t * 11.3) * 0.12 + Math.sin(rt.t * 23.7) * 0.08;
    F.ring.glow.material.opacity = 0.62 + Math.sin(rt.t * 7.1) * 0.1 + Math.sin(rt.t * 17.3) * 0.06;
    if (F.hp >= 9 && F.ring.grp.visible) F.ring.grp.visible = false;
    if (F.hp >= 9 && F.keidaiFlags?.visible) F.keidaiFlags.visible = false;
  }
  if (!(F.hp >= 3 && F.hp <= 7)) return;
  // 後続の発砲は少し遅れて同じ持ち場から響く。二挺を同時に鳴らさない。
  if (F.ambEchoT && rt.t >= F.ambEchoT) {
    F.ambEchoT = 0;
    rt.army.play('gun', F.ambEchoAt, 0.6);
  }
  // 塀の外から鉄砲・鬨の声・矢音。音の出所は塀の外の、四方のどこか
  if ((F.ambT = (F.ambT ?? 1) - dt) <= 0) {
    F.ambT = 1.4 + Math.random() * 2.6;
    // 距離だけで選ぶと御殿や本堂の中にも敵の声が出る。必ず外周の持ち場へ置く。
    const side = Math.floor(Math.random() * 4), along = Math.random();
    const at = F.ambAt || (F.ambAt = { x: 0, z: 0 });
    at.x = side < 2 ? (side === 0 ? TERA.x0 - 8 : TERA.x1 + 8) : TERA.x0 + (TERA.x1 - TERA.x0) * along;
    at.z = side < 2 ? TERA.z0 + (TERA.z1 - TERA.z0) * along : (side === 2 ? TERA.z0 - 8 : TERA.z1 + 8);
    const k = Math.random();
    if (k < 0.45) {
      rt.army.play('gun', at, 0.7 + Math.random() * 0.3);
      if (Math.random() < 0.5) {
        const echo = F.ambEchoAt || (F.ambEchoAt = { x: 0, z: 0 });
        echo.x = at.x + (side < 2 ? 0 : 3); echo.z = at.z + (side < 2 ? 3 : 0);
        F.ambEchoT = rt.t + 0.12 + Math.random() * 0.23;
      }
    }
    else if (k < 0.75) rt.army.play('eshout', at, 0.9);
    else { rt.army.play('arrow', at, 0.8); rt.army.play('string', at, 0.5); }
  }
  // K427 kaito 11/20「塀の上から明智の鉄砲隊が一斉に撃つ。鉄砲で味方がどんどん倒れる」：七〜十一秒おきに、本人に近い塀の上から一斉射。
  //   音と硝煙で見せ、近くの名の無い味方を一人倒す（六人まで。本人・上様・名のある者・供の組は倒さない。本人の命は変えない）
  if ((F.k427T = (F.k427T ?? 8) - dt) <= 0) {
    F.k427T = 7 + Math.random() * 4;
    const me = rt.player.u.pos, vx = Math.max(TERA.x0, Math.min(TERA.x1, me.x)), vz = Math.max(TERA.z0, Math.min(TERA.z1, me.z));
    const dx0 = Math.min(vx - TERA.x0, TERA.x1 - vx), dz0 = Math.min(vz - TERA.z0, TERA.z1 - vz);
    const q = dx0 < dz0 ? { x: vx - TERA.x0 < TERA.x1 - vx ? TERA.x0 : TERA.x1, z: vz } : { x: vx, z: vz - TERA.z0 < TERA.z1 - vz ? TERA.z0 : TERA.z1 };
    // 12/05 クラウド 本能寺の持ち主（K745 の残り）：塀の撃ち手が五十m 内にいない時は、音・塀の線の煙も出さない（倒しだけ止めて煙が残っていた）
    if (Math.hypot(q.x - me.x, q.z - me.z) < 45 && shooterNear(rt, q.x, q.z, 1, 50)) {
      rt.army.play('volley', q, 1.0);
      // 11/21 cloud-31（司令塔「本能寺の明智の鉄砲を天王寺の出来へ」）：合図の音と煙一つだけで、塀の上の撃ち手（P7）は別の刻に撃っていた。
      //   合図の所から五十m 内の込め終えた撃ち手が一緒に境内の味方へ放ち（筒先の火・弾・塀の上の煙）、煙は合図の一つでなく塀の線に沿って五つ立てる
      //   撃ち手は本人に付いて塀の上を入れ替わり、そのたび新しい組になる（F.p7Shooters は最初の組だけ）。同じ名の組を全部拾う
      if (F.p7Shooters && rt.army.scriptSalvo) {
        const pool = [];
        for (const g of rt.army.groups) if (g.name === '塀の上の明智の鉄砲衆' && g.count) for (const u of g.units) if (u.alive && !u.gone && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 50) pool.push(u);
        const near = { units: pool, count: pool.length, routed: false };
        try { rt.army.scriptSalvo(near, [F.kosho, F.uma, ...(F.posts || [])].filter(Boolean), 8, 60); } catch (e) { /* なし */ }
      }
      if (rt.army.smoke) {
        const alongX = q.z === TERA.z0 || q.z === TERA.z1;   // 南北の塀は東西に、東西の塀は南北に並べる
        const ix = (TERA.x0 + TERA.x1) / 2 - q.x, iz = (TERA.z0 + TERA.z1) / 2 - q.z, il = Math.hypot(ix, iz) || 1;   // 煙は境内の方へ噴く
        for (let k = -2; k <= 2; k++) rt.army.smoke(q.x + (alongX ? k * 3.5 : 0), rt.world.heightAt(q.x, q.z) + 2.6, q.z + (alongX ? 0 : k * 3.5), ix / il, iz / il, 1);
      }
      if ((F.k427Dead || 0) < 2) {   // 11/20 夜：P7 の塀の撃ち手と重なり味方が減りすぎたので六人→二人
        const v = rt.army.units.find((u) => u.alive && u.team === 0 && !u.isPlayer && u !== F.nb && !u.name && u.type !== 'busho' && !u.isStruct && !u.civ && !u.noTarget && !u.group?.isPlayerSquad &&
          Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 26 && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 3);
        if (v) { F.k427Dead = (F.k427Dead || 0) + 1; rt.army.kill(v, null); }   // K745：塀の明智の撃ち手が五十m 内にいる時だけ
      }
    }
  }
  honnoGm(rt);
  if (rt.t < (F.surAt || 0)) return;
  F.surAt = rt.t + 1;
  // 討たれた味方の知らせ（名のある小姓は名で）
  const dead = F.allyDead || (F.allyDead = new Set());
  for (const g of [F.kosho, F.uma, ...(F.posts || [])]) if (g) for (const u of g.units) {
    if (u.alive || dead.has(u)) continue;
    dead.add(u);
    if (u === F.ran || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 30 || rt.t - (F.fallSaidT ?? -99) < 6) continue;
    F.fallSaidT = rt.t;
    if (u.name && g === F.kosho) honnoSay(rt, '小姓', `${u.name}、討死……！`, 2.6);
    else { const i = (F.fallN = (F.fallN || 0) + 1) - 1; if (i < ALLY_FALL.length) rt.bark(ALLY_FALL[i], true); }
  }
  honnoToll(rt);
  honnoPostWay(rt);
  // 門・塀がまだ立つのに斬り掛かり（attack）へ変わった寄せ手は、門を打つ下知へ戻す
  //   （11/11 クラウドふ act bot：脇門の明智勢の侍が閉じた北の脇門 (-48,-16) の前で、門の向こう 50m の敵へ寄せたまま二十秒以上止まった・12回）
  for (const g of F.foes) if (g.gate?.alive && !g.gate.opened && g.order === 'attack' && !gone(g)) { g.order = 'assault'; g.assault = hitGate(g.gate); }
  // 置き去りの寄せ手を消す（波の入れ替え）
  for (const g of F.foes) {
    if (gone(g) || g.order === 'hold' || g.order === 'assault' || (!g.surround && (g.honnoHp ?? F.hp) >= F.hp)) continue;
    let far = true;
    for (const u of g.units) if (u.alive && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 38) { far = false; break; }
    if (far) for (const u of g.units) if (u.alive && !(K1225FV && inFrameSpot(rt, u.pos.x, u.pos.z, 1.5))) rt.army.despawn(u);   // 12/25 映っている者は消さない（K1225FV）
  }
  // 守る段では、門を抜けて戦い終えた組を近くの守り手へ寄せ直す。
  // 狙いのない後列は短い索敵距離のまま古い持ち場へ戻り、庭に散ってしまう。
  // 既存の兵だけを使い、移動中の退路・待機・侍との勝負は変えない。
  if (F.hp === 3 || F.hp === 5 || F.hp === 7) for (const g of F.foes) {
    if (gone(g) || g.order !== 'attack' || g.surround || g.honnoStand ||
        g.honnoHp == null || g.focus?.alive) continue;
    if (g.units.some((u) => u.alive && (u.target?.alive || u.atk || u.swing && !u.swing.done))) continue;
    const c = g.center();
    if (Math.hypot(c.x - p.x, c.z - p.z) > 28) continue;
    let foe = null, nearest = 28;
    for (const u of rt.army.units) {
      if (!u.alive || u.team !== 0 || u.isPlayer || u === F.nb || u.isStruct ||
          u.noTarget || u.fleeing || u.woundOut || u.rearWound || u.group?.hidden ||
          Math.abs(u.pos.y - p.y) > 3 || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 16) continue;
      const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z);
      if (d < nearest) { nearest = d; foe = u; }
    }
    // 壁の向こうの守り手へは、既存の戸口の案内を通って進む。
    if (foe) g.focus = foe;
  }
  const [want0, r0, r1] = SUR[F.hp];
  // 味方が減るほど寄せ手は多く、近い
  let ally = 0;
  for (const g of [F.kosho, F.uma, ...(F.posts || [])]) if (g) for (const u of g.units) if (u.alive) ally++;
  const press = Math.max(0, Math.min(1, 1 - ally / 22));
  // 供は一人ずつ討たれる：十四秒に一人ほどの割合より早く減れば固く、遅ければ脆くする（一度に崩れない）
  F.surT0 ??= rt.t;
  const due = Math.max(3, 22 - (rt.t - F.surT0) / 14);
  // 11/17 kaito（K352）「味方は甲冑を着ていない・敵は甲冑で守りが強い、その差が分からない・敵が七百減るのに味方は十人」：供の守りを減り具合で二十五倍まで上げていたのをやめ、
  //   寝間着・小袖の供は甲冑の明智勢より脆く（傷を一・二五倍）、打つ力も具足に阻まれて六割に（due は下の使いのため残す）
  void due;
  // 11/20 クラウドし（K429）：数の札が本物の数になったので、本物の味方が時計の目当て（初めの数×時計の割合）より三人より少なければ、供の傷を半分に（縁の段で六十三→十三と、時計の四十二より早く尽き、表門に七人だけ残った）
  const liveA = honnoAllyLive(rt), thinA = liveA < Math.round((F.kinjuShown ?? 100) * (F.allyLive0 || 100) / 100) - 3;
  for (const g of [F.kosho, F.uma, ...(F.posts || [])]) if (g) { g.defMult = thinA ? 2 : 1; g.dmgMult = Math.min(g.dmgMult ?? 1, 0.75); }   // 守り0.8・打つ力0.6では供が先に尽き、本人が一人で囲まれて act bot が四回続けて討たれた
  // 囲みの寄せ手が増えた分、上様が一太刀で崩れないように（上様を狙う台本の寄せ手は、これまでどおり手傷を負わせる）
  if (F.nbG && F.nb?.alive) F.nbG.defMult = F.nb.hp < F.nb.maxHp * 0.5 ? 10 : 4;
  // 鉄砲・矢は defMult を通らない。囲みの最中は上様の傷の進みを七分ほどに均す（離れて任せきりにすれば、それでも深手になる）
  if (F.nb?.alive) {
    const floor = F.nb.maxHp * Math.max(0.24, 1 - 0.76 * (rt.t - F.surT0) / 420);
    const dNb = Math.hypot(F.nb.pos.x - p.x, F.nb.pos.z - p.z);
    if (F.nb.hp < floor && dNb < 14) F.nb.hp += (floor - F.nb.hp) * 0.5;
  }
  // 体力はギリギリで減る：七分で三割ほど残る線より削られていれば、寄せ手の太刀を浅くする（立ち止まれば、それでも討たれる）
  honnoGm(rt);
  // 離れた供は戸口の押し合いを支えられない。本人と同じ側で戦える
  // 味方の数に合わせ、残り二人の所へ囲みの補充まで重ねない。
  let support = 0;
  for (const u of rt.army.units) {
    if (!u.alive || u === P || u.team !== P.team || u.isStruct || u.noTarget ||
        u.civ || u.group?.civ || u.type === 'porter' || u.type === 'dummy' ||
        u.fleeing || u.woundOut || u.rearWound || u.group?.hidden ||
        Math.abs(u.pos.y - p.y) > 3 || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 12 ||
        rt.army.wallBetween(p, -1, u.pos)) continue;
    support++;
  }
  const indoors = F.T && hallAt(F.T, p.x, p.z);
  // 味方が多くても、狭い堂内を補充の寄せ手だけで埋めない。台本の各口からの攻めは残す。
  const want = Math.min(want0 + Math.round(press * 4), (indoors ? 6 : 8) + support * 2, indoors ? 10 : 14);
  const cam = rt.camera, fw = F.surV || (F.surV = new THREE.Vector3());
  if (cam) cam.getWorldDirection(fw); else fw.set(Math.sin(P.heading || 0), 0, Math.cos(P.heading || 0));
  const fa = Math.atan2(fw.x, fw.z);
  const quad = [0, 0, 0, 0];
  let n = 0, alive = 0, all = 0;
  for (const u of rt.army.units) {
    if (!u.alive || u.group?.honnoRingGuard) continue;   // K449 の囲みは数えない
    alive++;
    if (u.team !== 1 || u.isStruct || u.fleeing || u.woundOut || u.noTarget) continue;
    const dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.hypot(dx, dz);
    if (d > 16 || Math.abs(u.pos.y - p.y) > 3) continue;
    all++;
    if (rt.army.wallBetween(p, -1, u.pos)) continue;
    n++;
    let a = Math.atan2(dx, dz) - fa; a = Math.atan2(Math.sin(a), Math.cos(a));
    quad[Math.round(a / (Math.PI / 2)) & 3]++;
  }
  F.surN = n;
  // 塀・壁の向こうに詰まった寄せ手も数え、近くを敵で溢れさせない
  // 本堂・御殿へ退く間は、各口から来る台本の兵だけを追手にする。
  // 密度を補う兵を重ねると、細い廊下の前後を塞いで合流できなくなる。
  // 一隊四人を足した後の数で判定し、台本の波と補充を重ねすぎない。
  // 上様と並ぶ段（saigo）は、広間と控えの間の口へ来る台本の二波が相手。囲みの補充を重ねると御殿で三十人余りに囲まれ、
  //   布を巻いても倒れた（11/16 クラウドし act bot：goten の段で 610秒・744秒に倒れる）。
  // 火の回る回廊（kairo）も、中庭と渡り廊下の口へ来る台本の二波が相手。補充が重なると背から八十余の傷を受け、
  //   退いて巻く間も追われて倒れた（11/16 クラウドし act bot 1736：kyoto の段 394秒）。11/16 クラウドす。
  // 11/18 K358（司令塔：倒れる段の敵を減らす）：⑤本堂の内でも密度の補充を重ねない（act bot が⑤で毎回倒れた。台本の『本堂へ踏み込む侍』と流し込みが相手）
  // 11/20 K439 クラウドさ：最後の御殿（7）も台本の五波と限りある追手だけが相手（囲みの補充が尽きず『際限なく来る』になっていた）。
  //   表門（3）の補充は十二組まで（尽きれば門の外の人垣と台本の突撃だけ）
  if (F.hp === 7 || (F.hp === 3 && (F.surK3 || 0) >= 12)) return;
  // 11/29 11:20 UTC クラウドさ（act bot 1045 410秒 gate で倒れた：命が四割を切った後も『背から迫る明智勢』が背に足され、二の手と挟まれて足軽74・侍37の傷）：
  //   表庭の段は、命が四割を切っている間は囲みを足さない（台本の一の手〜大手・築地越えはそのまま。退いて巻く間を作る）
  if (F.hp === 3 && P.hp < P.maxHp * 0.4) return;
  if (F.hp === 4 || F.hp === 5 || F.hp === 6 || F.k15stage === 'saigo' || F.k15stage === 'kairo' || n + 4 > want || all + 4 > want + 5 || alive + 4 > 236 || rt.t < (F.surSpawnAt || 0)) return;
  // 空いた方角を先に。同じ数なら背、左右、前の順
  const order = [2, 1, 3, 0].sort((a, b) => quad[a] - quad[b]);
  for (const qd of order) {
    for (const da of [0, -0.35, 0.35, -0.7, 0.7]) {
      const ang = fa + qd * Math.PI / 2 + da;
      for (let r = r1; r >= r0; r -= 1.5) {
        const x = p.x + Math.sin(ang) * r, z = p.z + Math.cos(ang) * r;
        if (!inTera(x, z, -1.5)) continue;
        // 密度を補う兵を、閉じた部屋へ突然出さない。堂や御殿に入る
        // 寄せ手は、各口から進む既存の隊に任せる。
        if (F.T && hallAt(F.T, x, z)) continue;
        if (F.nb?.alive && Math.hypot(x - F.nb.pos.x, z - F.nb.pos.z) < 7) continue;
        const Z = F.heatZone;
        if (Z && x > Z.x0 && x < Z.x1 && z > Z.z0 && z < Z.z1) continue;
        // 燃えている棟・廊の中や際には出さない（寄せ手を追って火の中へ誘い込まない）
        if (F.T?.G?.recs.some((r) => r.state === 1 && (() => { const c = Math.cos(r.rot || 0), sn = Math.sin(r.rot || 0), dx = x - r.x, dz = z - r.z; return Math.abs(dx * c - dz * sn) < r.w / 2 + 2 && Math.abs(dx * sn + dz * c) < r.d / 2 + 2; })())) continue;
        if (!patrolClear(rt, x, z) || !patrolClear(rt, x - 0.5, z) || !patrolClear(rt, x + 0.5, z) || !patrolClear(rt, x, z - 0.8) || !patrolClear(rt, x, z + 0.8)) continue;
        const cx = x - HONNO.x, cz = z - HONNO.z;
        const role = Math.abs(cx) > Math.abs(cz) ? (cx < 0 ? 'west' : 'east') : (cz < 0 ? 'north' : 'south');
        const k = F.surK = (F.surK || 0) + 1;
        const list = F.hp === 7 ? [uS(1), uA(2)] : k % 3 === 0 ? [uS(1), uA(1), uG(2)] : k % 3 === 1 ? [uS(1), uA(2), uG(1)] : [uS(1), uA(3)];   // 11/17 K352：囲みの寄せ手にも鉄砲を混ぜる
        // 自分を狙わない組は、近くの供（上様でない者）へ斬りかかる。供が一人ずつ討たれ、上様は囲みの寄せ手に狙わせない
        let foe = null, fd = 1e9;
        for (const ag of [F.kosho, F.uma, ...(F.posts || [])]) if (ag) for (const u of ag.units) {
          if (!u.alive) continue;
          const d = Math.hypot(u.pos.x - x, u.pos.z - z);
          if (d < fd) { fd = d; foe = u; }
        }
        const toMe = k % 3 === 0 || fd > 20;
        const g = akechi(rt, qd === 2 ? '背から迫る明智勢' : qd === 0 ? '前から迫る明智勢' : '脇から迫る明智勢', [[x, z], [p.x, p.z]], list,
          { entered: true, player: toMe, foe: toMe ? null : foe, role, far: 1e9, aggro: 12, seek: 26, dmg: 1.2 });
        if (!g) return;
        g.surround = true; g.honnoHp = F.hp;
        if (F.hp === 3) F.surK3 = (F.surK3 || 0) + 1;
        rt.world.dustCloud?.(x, z, false);   // K745 の残り：鉄砲の無い所の硝煙をやめ、駆け込む足の土埃に
        if (qd !== 0 && rt.t - (F.surCallT ?? -99) > 8) {
          F.surCallT = rt.t;
          const L = ['後ろからも来るぞ！', '横から回り込まれた！', '囲まれた！　四方から来る！', '背を取られるな！'];
          const i = (F.surCallN = (F.surCallN || 0) + 1) - 1;
          if (i < L.length) rt.bark(L[i], true);
        }
        F.surSpawnAt = rt.t + (n < want - 6 ? 0.8 : 1.6);
        return;
      }
    }
  }
}
// 寝間着の小袖（具足・笠・指物なし）
const HONNO_SKINS = [0xb58c68, 0xa47a58, 0xc29a78, 0x9a7052, 0xb98f6c, 0xa98260];   // 明け方の灯の下の肌（一人ずつ替える）
const NEMAKI = (col) => ({ kosode: 1, honnoCloth: true, kosodeCol: col, obi: 0x30251c, flag: null, hat: 'none', horo: 0 });
const nS = (n) => ({ type: 'samurai', n, o: NEMAKI(0x2e3440) }), nA = (n) => ({ type: 'ashigaru', n, o: NEMAKI(0x4a4038) });   // 灰茶（オリーブ寄りだと灯りで緑の甲冑に見える）
const uS = (n) => ({ type: 'samurai', n }), uA = (n) => ({ type: 'ashigaru', n }), uG = (n) => ({ type: 'gun', n }), uB = (n) => ({ type: 'bow', n });
// 奥での最期は姿を消す処理なので、通常の討死とは別に人数へ反映する。
// 既に戦闘で討たれた者は二度引かず、場面転換で片付ける生存者は引かない。
function honnoLoss(rt, u) {
  if (!u || u.honnoLossCounted || u.isPlayer || u.isStruct || u.civ || u.group?.civ || u.type === 'porter') return;
  const F = rt.flags;
  const key = u.team === 0 ? (!rt.G.lord && (F.step || 0) >= 3 ? 'lostA3' : 'lostA')
    : u.team === 1 ? 'lostB' : null;
  if (!key) return;
  u.honnoLossCounted = true;
  F[key] = (F[key] || 0) + 1;
}
// 門の扉（開いた二枚の扉。閉めると army の struct になる）
function openLeaves(W, x, z, w) {
  const g = tobira(W, x, z, w, Math.PI / 2, { h: 3.1 });
  g.userData.open();
  return g;
}
function gateBlocker(rt) {
  const gm = GATES.main;
  let ally = null;
  for (const u of rt.army.units) {
    if (!u.alive || u.isStruct || Math.abs(u.pos.x - gm.x) >= 1.2 || Math.abs(u.pos.z - gm.z) >= gm.w / 2) continue;
    if (u.team === 1) return u;
    if (!ally || u.isPlayer) ally = u;
  }
  return ally;
}
function closeGate(rt, by) {
  const F = rt.flags, W = rt.world, gm = GATES.main;
  if (F.gMain || F.ending || rt.over || F.hp !== 2) return;
  // K453（kaito 11/20「門が開いていたのに急に閉まる所がまだある」）：門は人が押して動く時だけ動く。本人が長押しで閉める時（me）と保存からの復元（ban）以外、
  //   門番の自動の閉門（other）で勝手に閉めない。開いている門は、寄せ手が来ても開いたままで迎える。
  if (by === 'other') { F.gateBreached = true; return; }
  // K424（kaito 11/20「破られた後に閉まるのは変。破られたら開いたまま」）：明智勢が門の口に入っていたら、門番は閂を下ろせない。
  //   押し出して急に閉めず、門は開いたまま寄せ手を迎える（自分で長押しした時だけ、口の者を押し出して閉める）。
  // K700：段の始めの閂（by 'k700'）は本人の閉門と同じく口の者を押し出して必ず閉める（夜の寺の門は閉じてある）
  if (by !== 'me' && by !== 'k700' && (F.gateBreached || gateBlocker(rt)?.team === 1)) { F.gateBreached = true; return; }
  // 11/6 critic60：口に人がいる間は閉まらず、「閉めよ」「口を空けよ」の下知が数秒ごとに入れ替わって、門は最後まで開いたままだった。
  //   閂を下ろす時は、門番と馬廻が口の者を押し出す。下知は出さない。
  //   11/11 クラウドわ：扉の線の向こうへ移すと人が扉を抜けて見える（すり抜けの数え 3）。今いる側の口の外へ押すだけにする。
  for (let k = 0, u; k < 40 && (u = gateBlocker(rt)); k++) {
    const out = u.pos.x > gm.x ? 1.6 : u.pos.x < gm.x ? -1.6 : u.team === 1 ? 1.6 : -1.6;
    u.pos.x = gm.x + out; u.moveTo = null; u.vel && (u.vel.x = u.vel.z = 0);
  }
  F.gMain = rt.army.addStruct({ seg: [gm.x, gm.z - gm.w / 2, gm.x, gm.z + gm.w / 2], hp: 1500, maxHp: 1500, armor: 0.5, team: 0, name: '表門' });
  F.gMain.mesh = gateDoors(W, gm.x, gm.z, gm.w, 0); rt.scene.add(F.gMain.mesh);
  if (F.leaves) F.leaves.visible = false;
  rt.uninteract('gate');
  rt.army.play('wood', gm, 1.2);

  F.gateClosedByMe = by === 'me';
  if (F.gateClosedByMe) { rt.award((t) => t.side.push('表門を閉めた'), '表門を閉めた'); honnoSay(rt, '森蘭丸', 'よう閉めた！　先手が止まった。今のうちに門の内へ！', 3); }
  else honnoSay(rt, '門番', '閂を下ろした！　門を押さえよ！', 2.5);
}
// K702：画面の▼を一人に絞る（毎コマ一度だけ選ぶ）。狙った相手・本人を狙う相手を先に、無ければ 25m 内の一番近い敵
function honnoNearFoe(rt) {
  const me = rt.player?.u, C = rt._k702 || (rt._k702 = { t: -1, u: null });
  if (!me || C.t === rt.t) return C.u;
  C.t = rt.t; C.u = null;
  const lock = rt.player.lock;
  if (lock?.alive && lock.team !== me.team && !lock.isStruct) return (C.u = lock);
  let best = 625, att = null, attD = 1e9;
  for (const v of rt.army.units) {
    if (!v.alive || v.isStruct || v.team === me.team || v.team > 1 || v.noTarget || v.gone || v.fleeing || v.mesh?.visible === false) continue;
    const d = (v.pos.x - me.pos.x) ** 2 + (v.pos.z - me.pos.z) ** 2;
    if ((v.target === me || v.atk?.target === me) && d < attD) { attD = d; att = v; }
    if (d < best) { best = d; C.u = v; }
  }
  if (att && attD < 144) C.u = att;
  return C.u;
}
function smallGate(rt, gd, hp) {
  const s = rt.army.addStruct({ seg: gd.side === 'n' || gd.side === 's' ? [gd.x - gd.w / 2, gd.z, gd.x + gd.w / 2, gd.z] : [gd.x, gd.z - gd.w / 2, gd.x, gd.z + gd.w / 2], hp, maxHp: hp, armor: 0.5, team: 0, name: gd.name });
  s.mesh = gateDoors(rt.world, gd.x, gd.z, gd.w, gd.side === 'n' || gd.side === 's' ? Math.PI / 2 : 0); rt.scene.add(s.mesh);
  return s;
}
// 門の狭い所だけ、討死の時に寝る場所を予約する。毎コマ探したり体を積み上げたりしない。
function honnoFall(rt, v) {
  const D = v.death, A = rt.army, g = GATES.main;
  if (!D || D.aid || v.mounted || v.gone) return;
  // 板床の上では手足も同じ床へ下ろす。庭では既存の地面を使う。
  if (D.floor) v.corpseFloorY = groundAt(rt.world, v.pos.x, v.pos.z, v.pos.y);
  if (D.floor || v.isPlayer || v.honnoRest ||
    Math.abs(v.pos.x - g.x) > 12 || Math.abs(v.pos.z - g.z) > 12) return;
  D.tw = (Math.random() - 0.5) * 2.7;
  const lie = Math.PI / 2 * 0.96;
  let rx = 0, rz = 0;
  if (D.kind === 'back') rx = -lie;
  else if (D.kind === 'forward' || (D.kind === 'crumple' && D.fwd)) rx = lie;
  // 横斬りも倒れ終わりは横へ寝る。寝場所の予約を実際の接地姿勢に合わせる。
  else rz = -D.side * lie;
  const axis = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(rx, v.heading + D.tw, rz, 'YXZ'));
  let firstX = D.sx || 0, firstZ = D.sz || 0, found = false;
  // 調べる点は本人から八歩の内だけ。塀や柱もその内の物だけを先に拾う（全部の当たりを六百回見て、一人の討死で 0.1 秒止まっていた。11/1）
  const near = [];
  for (const s of A.solids || []) {
    if (s.alive === false || (s.struct && (!s.struct.alive || s.struct.opened))) continue;
    if (s.x1 > v.pos.x - 8 && s.x0 < v.pos.x + 8 && s.z1 > v.pos.z - 8 && s.z0 < v.pos.z + 8) near.push(s);
  }
  for (let i = 0; i < 65; i++) {
    const r = i ? 0.5 * Math.sqrt(i) : 0, a = i * 2.399963 + v.heading;
    const sx = Math.sin(a) * r, sz = Math.cos(a) * r;
    const cx = v.pos.x + sx + axis.x * 0.85, cz = v.pos.z + sz + axis.z * 0.85;
    let open = true;
    // よろめく道と足から頭までを確認し、塀・門柱・堀へ寝かせない。
    for (let j = 0; j <= 8 && open; j++) {
      const k = Math.min(1, j / 4), body = Math.max(0, j - 4) * 0.425;
      const x = v.pos.x + sx * k + axis.x * body, z = v.pos.z + sz * k + axis.z * body;
      if (!A.aidWalkable(v, x, z)) { open = false; break; }
      for (const s of near) {
        if (x > s.x0 - 0.25 && x < s.x1 + 0.25 && z > s.z0 - 0.25 && z < s.z1 + 0.25) { open = false; break; }
      }
    }
    if (!open) continue;
    if (!found) { firstX = sx; firstZ = sz; found = true; }
    for (const u of A.dead) {
      if (u === v || u.gone || !u.honnoRest) continue;
      if ((cx - u.honnoRest.x) ** 2 + (cz - u.honnoRest.z) ** 2 < 2.4 ** 2) { open = false; break; }
    }
    if (open) { firstX = sx; firstZ = sz; break; }
  }
  D.sx = firstX; D.sz = firstZ; D.roll = null;
  v.honnoRest = { x: v.pos.x + D.sx + axis.x * 0.85, z: v.pos.z + D.sz + axis.z * 0.85 };
  // 空きが尽きた時も山にしない。重なる古い亡骸は共通の片付けで武具だけ残す。
  for (let i = A.dead.length - 1; i >= 0; i--) {
    const u = A.dead[i];
    if (u === v || u.isPlayer || u.death?.aid || !u.honnoRest || u.name && !u.isSub) continue;   // 11/20 K440：名のある者の亡骸は重なりの片付けで消さない
    if ((v.honnoRest.x - u.honnoRest.x) ** 2 + (v.honnoRest.z - u.honnoRest.z) ** 2 < 2.4 ** 2) A.clearCorpse(i);
  }
}

// 11/19 クラウドわ：近習を時計に合わせて倒す仕組みが二つ（honnoKinjuFall と honnoToll）重なり、0.7秒と二秒の二重で倒していた
//   → honnoToll 一つにまとめ、時計との差が大きいほど早く倒す（二秒→0.7秒まで）。要件書15 の倒れる順は honnoToll のまま。

// 小袖の袂を肘へたくし上げる。この戦の人に付いた形だけを複製し、手首を空ける。
// 骨付きの人も遠目の人も同じ直し。形の複製は初回だけで、次から共有する。
const HC_LAZY = !(typeof location !== 'undefined' && /[?&]k1212hc=0(&|$)/.test(location.search));
const HCM = !(typeof location !== 'undefined' && /[?&]k1217hcm=0(&|$)/.test(location.search));   // 12/17 クラウドか：小袖の材質を写さない（下の wrap）
function honnoClothes(rt, dt) {
  const F = rt.flags;
  F.clothesScan -= dt;
  if (F.clothesScan > 0) return;
  F.clothesScan = 0.5;
  // K365（12/12 kaito2 毎時・重さ）：寄せの兵は色だけ違う同じ形を一人ずつ持ち、形合わせ（袖・皺・継ぎ目の法線・指）を一つずつ計算し直していた
  //   （150 秒で 264 回・556ms。形は 19 通りだけ）。同じ形（色の他の全部が同じ）の二つ目からは、覚えた出来上がりを写して色だけ同じ手順で塗る。
  //   出来る形・色は前と同じ（?k365hc=2 で両方作って比べる）。骨付きの形は前の通り。?k365hc=0 で前
  const fit = (src, mesh, foreOnly = false) => {
    if (F.sleeveGeos.has(src)) return F.sleeveGeos.get(src);
    const key = HC_MODE && !src.attributes.skinIndex ? hcKey(src, foreOnly) : null;
    const tpls = F.sleeveTpl || (F.sleeveTpl = new Map()), T = key !== null ? tpls.get(key) : null;
    let g;
    if (T) {
      g = hcApply(T, src);
      if (HC_MODE === 2) { const slow = fit0(src, mesh, foreOnly, null); hcCompare(g, slow); g = slow; }
    } else {
      const rec = key !== null ? { ov: new Uint8Array(src.attributes.position.count), mul: new Float64Array(src.attributes.position.count).fill(1) } : null;
      g = fit0(src, mesh, foreOnly, rec);
      if (rec) tpls.set(key, hcTemplate(rec, src, g));
    }
    F.sleeveGeos.set(src, g); F.sleeveGeos.set(g, g);
    return g;
  };
  const fit0 = (src, mesh, foreOnly, rec) => {
    let g = src.clone();
    const p = g.attributes.position, skin = g.attributes.skinIndex, mtl = g.attributes.mtl, normal = g.attributes.normal;
    const cloth = (i) => !mtl || Math.floor(mtl.getX(i)) % 8 === MK.cloth;
    if (skin && mesh.skeleton) {
      // 部品をまとめた人は前腕の骨を目印にし、肘を支点に袖だけを縮める。
      const anchors = new Map();
      mesh.skeleton.bones.forEach((bone, i) => {
        if (!/^(Left|Right)ForeArm$/.test(bone.name)) return;
        const rest = mesh.skeleton.boneInverses[i].clone().invert();
        anchors.set(i, new THREE.Vector3().setFromMatrixPosition(rest));
      });
      for (let i = 0; i < p.count; i++) {
        const a = anchors.get(skin.getX(i));
        if (a && cloth(i)) {
          const dx = p.getX(i) - a.x, dy = p.getY(i) - a.y, dz = p.getZ(i) - a.z;
          p.setXYZ(i, a.x + dx * 0.85, a.y + dy * 0.8, a.z + dz * 0.85);
          if (normal) {
            const nx = normal.getX(i) / 0.85, ny = normal.getY(i) / 0.8, nz = normal.getZ(i) / 0.85;
            const len = Math.hypot(nx, ny, nz) || 1;
            normal.setXYZ(i, nx / len, ny / len, nz / len);
          }
          if (Math.hypot(dx, dy, dz) > 0.24) for (const name of ['color', 'col2']) {
            const c = g.attributes[name];
            if (c) c.setXYZ(i, c.getX(i) * 0.55, c.getY(i) * 0.55, c.getZ(i) * 0.55);
          }
        }
      }
    } else {
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        // 軽い腕の形では手の頂点を残す。袂だけを短く、薄くする。
        if (cloth(i) && (foreOnly || (y < -0.23 && y > -0.525 && Math.hypot(p.getX(i), p.getZ(i)) > 0.06))) {
          p.setXYZ(i, p.getX(i) * 0.9, -0.23 + (y + 0.23) * 0.8, p.getZ(i) * 0.85);
          // 袖の丸い陰影を保ち、縮めた向きにだけ法線を合わせる。
          if (normal) {
            const nx = normal.getX(i) / 0.9, ny = normal.getY(i) / 0.8, nz = normal.getZ(i) / 0.85;
            const len = Math.hypot(nx, ny, nz) || 1;
            normal.setXYZ(i, nx / len, ny / len, nz / len);
          }
        }
      }
    }
    // 既存の帯と合わせ襟を濃淡で立たせる。袖口も暗い縁で厚みを出す。
    const color = g.attributes.color, col2 = g.attributes.col2;
    const obi = new THREE.Color(0x392822), eri = new THREE.Color(0xaa9980), cuff = new THREE.Color(0x39342f);
    for (let i = 0; i < p.count; i++) {
      if (!cloth(i) || !color) continue;
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      let c = null;
      if (Math.abs(x) < 0.3 && Math.abs(z) < 0.28 && y > 0.935 && y < 1.025) c = obi;
      else if (z > 0.045 && y > 1.08 && y < 1.48 &&
        (Math.abs(x - (-0.052 + (1.472 - y) * 0.33)) < 0.018 ||
          (y > 1.25 && Math.abs(x - (0.052 - (1.472 - y) * 0.34)) < 0.018))) c = eri;
      else if (!skin && y > -0.43 && y < -0.4) c = cuff;
      if (c) {
        color.setXYZ(i, c.r, c.g, c.b);
        if (col2) col2.setXYZ(i, c.r, c.g, c.b);
        if (rec) rec.ov[i] = c === obi ? 1 : c === eri ? 2 : 3;
      }
    }
    // 腰より下の衣にひだを付ける。帯と襟の色は残し、平らな袋に見せない。
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), x = p.getX(i), z = p.getZ(i);
      // 帯へ寄る浅い皺。胸では弱くし、肩の丸みと襟を残す。
      if (cloth(i) && y > 1.025 && y < 1.37 && Math.abs(x) < 0.3 && Math.abs(z) < 0.25) {
        const th = Math.atan2(x, z), k = Math.sin((y - 1.025) / 0.345 * Math.PI);
        const crease = Math.sin(th * 9 + y * 7) * k;
        const fold = 1 + 0.025 * crease;
        p.setXYZ(i, x * fold, y, z * fold);
        for (const c of [color, col2]) if (c) c.setXYZ(i, c.getX(i) * (1 - 0.08 * Math.max(0, -crease)),
          c.getY(i) * (1 - 0.08 * Math.max(0, -crease)), c.getZ(i) * (1 - 0.08 * Math.max(0, -crease)));
        if (rec) rec.mul[i] = 1 - 0.08 * Math.max(0, -crease);
      }
      if (!cloth(i) || y < 0.58 || y > 0.94 || Math.abs(x) > 0.34 || Math.abs(z) > 0.32) continue;
      const k = (0.94 - y) / 0.36, fold = 1 + 0.065 * Math.cos(Math.atan2(x, z) * 10) * k;
      p.setXYZ(i, x * fold, y, z * fold);
    }
    // 袖・肩の継ぎ目の法線をそろえる。色や骨の割り当ては変えず、板状の陰をなくす。
    if (normal) {
      const seams = new Map(), keys = new Array(p.count);
      // 12/12 クラウドせ：鍵の字は一頂点に一度だけ作る（前は二度・同じ字）
      const key = (i) => keys[i] || (keys[i] = `${Math.round(p.getX(i) * 10000)},${Math.round(p.getY(i) * 10000)},${Math.round(p.getZ(i) * 10000)},${skin ? skin.getX(i) : 0}`);
      for (let i = 0; i < p.count; i++) {
        if (!cloth(i)) continue;
        const k = key(i), n = seams.get(k);
        if (n) { n.x += normal.getX(i); n.y += normal.getY(i); n.z += normal.getZ(i); }
        else seams.set(k, new THREE.Vector3(normal.getX(i), normal.getY(i), normal.getZ(i)));
      }
      for (let i = 0; i < p.count; i++) if (cloth(i)) {
        const n = seams.get(key(i));
        if (n.lengthSq() < 0.01) continue;
        n.normalize(); normal.setXYZ(i, n.x, n.y, n.z);
      }
    }
    g = honnoFingers(g, mesh);
    // 指をまとめる時に頂点番号が外れる。ここで法線を作り直すと、
    // 元の丸い肩・胴・袖まで三角形ごとの平面になるため、元の法線を残す。
    g.attributes.position.needsUpdate = true;
    if (g.attributes.normal) g.attributes.normal.needsUpdate = true;
    g.computeBoundingSphere();
    return g;
  };
  const wrap = (mesh, foreOnly = false) => {
    if (!mesh) return;
    // 小袖は透過の板にしない。共通材質を変えず、帯の頂点色と布の陰影を引き継ぐ。
    const old = mesh.material;
    // 12/17 02 UTC クラウドか（重さ・本能寺 6.3秒に一コマ 162〜213ms）：もう透けない共通材質（UNIT_MAT）まで写していた。写しは defines（UNIT_HQ）を引き継がず別の描き方になり、
    //   小袖の兵（本人も）の元の形・一人だけの束（unitBatch）の描き方が支度で組まれず戦の中で組まれていた。透けない材質はそのまま使い、写す時も defines を引き継ぐ（?k1217hcm=0 で前）
    if (!F.clothMats.has(old) && HCM && !old.transparent && old.opacity >= 1 && old.depthWrite !== false && !old.alphaHash && !(old.alphaTest > 0)) F.clothMats.set(old, old);
    if (!F.clothMats.has(old)) {
      const mat = old.clone();
      if (HCM && old.defines) mat.defines = old.defines;
      mat.onBeforeCompile = old.onBeforeCompile;
      mat.customProgramCacheKey = old.customProgramCacheKey;
      mat.transparent = false; mat.opacity = 1; mat.depthWrite = true;
      mat.alphaHash = false; mat.alphaTest = 0;
      F.clothMats.set(old, mat); F.clothMats.set(mat, mat);
    }
    mesh.material = F.clothMats.get(old);
    // 血の染みは既存の armorWear が胴・胸の骨へ付ける。布の奥行きで裏の染みを隠す。
    if (mesh.userData.honnoSleeve) return;
    mesh.userData.honnoSleeve = true;
    mesh.geometry = fit(mesh.geometry, mesh, foreOnly);
    const L = mesh.userData.lod;
    // 12/12 クラウドせ（重さ・本能寺の寄せ）：近くの細かい形（L[0]）を後で作る兵（units_flags.js lodSwapLazy）まで、ここで L[0] を読んで
    //   遠くの兵の分の名のある甲冑の細かい形を先に作り（getHi→namedArmorGeometry）、袖を合わせていた（134〜146秒で 0.2 秒余り）。
    //   まだ作っていない時は読まずに、作られて読まれた時に合わせる口へ替える（形は同じ）。?k1212hc=0 で前
    const lazyHi = L && HC_LAZY && L.peekHi && !L.peekHi() && Object.getOwnPropertyDescriptor(L, 0);
    if (lazyHi?.get) {
      Object.defineProperty(L, 0, {
        get() { const g = lazyHi.get(), f = fit(g, mesh, foreOnly); if (f !== g) lazyHi.set(f); return f; },
        set: lazyHi.set, enumerable: true, configurable: true,
      });
      L[1] = fit(L[1], mesh, foreOnly);
    } else if (L) { L[0] = fit(L[0], mesh, foreOnly); L[1] = fit(L[1], mesh, foreOnly); }   // 束へまとめる時も小袖の形で
    const before = mesh.onBeforeRender;
    // 形を入れ替える仕掛けの無い部品は、描く前の仕掛けを足さない（足すと兵の束へまとめられず、一つずつ描いていた）
    if (!L && before === THREE.Object3D.prototype.onBeforeRender && !mesh.isSkinnedMesh) return;
    mesh.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
      before.call(this, renderer, scene, camera, geometry, material, group);
      const g = this.geometry, f = fit(g, this, foreOnly);
      // 近づいて細かい形が描く前の手の中で作られた時は、覚えの側も合わせた形へ替える（次のコマから入れ替えの往復をしない）
      if (lazyHi && f !== g && L.peekHi() === g) L[0] = f;
      this.geometry = f;
    };
  };
  const fitSword = (mesh) => {
    const src = mesh.geometry;
    if (F.swordGeos.has(src)) { mesh.geometry = F.swordGeos.get(src); return; }
    src.computeBoundingBox();
    const length = src.boundingBox.max.z - src.boundingBox.min.z;
    let g = src;
    if (length > 1.05) { g = src.clone(); g.scale(1.05 / length, 1.05 / length, 1.05 / length); g.computeBoundingSphere(); }
    F.swordGeos.set(src, g); F.swordGeos.set(g, g); mesh.geometry = g;
  };
  // 一度に直すのは 6ms まで。残りの兵は次のコマへ回す（開戦で何十人分の形を一度に作り、0.5 秒止まっていた。11/1）
  const t0 = performance.now();
  for (const u of rt.army.units) {
    if (performance.now() - t0 > 6) { F.clothesScan = 0; break; }
    if ((u.wpnKind || u.lookWeapon) === 'sword' && u.wpn && !u.wpn.userData.honnoSword) {
      const mesh = u.wpn, before = mesh.onBeforeRender;
      mesh.userData.honnoSword = true; fitSword(mesh);
      const SL = mesh.userData.lod;
      if (SL) { for (const i of [0, 1]) { const tmp = { geometry: SL[i] }; fitSword(tmp); SL[i] = tmp.geometry; } }
      // 形を入れ替える仕掛けの無い刀には足さない（兵の束へまとめられる）
      if (SL || before !== THREE.Object3D.prototype.onBeforeRender) mesh.onBeforeRender = function (renderer, scene, camera, geometry, material, group) { before.call(this, renderer, scene, camera, geometry, material, group); fitSword(this); };
    }
    if (!u.look?.kosode) continue;
    u.honnoExpression = u.id % 4;
    wrap(u.body); wrap(u.armL); wrap(u.armR);
    const h = u.human;
    if (!h) continue;
    wrap(h.parts.armor);
    wrap(h.parts.upperP); wrap(h.parts.upperN);
    wrap(h.parts.foreP, true); wrap(h.parts.foreN, true);
    wrap(h.parts.torso); wrap(h.parts.hips);
    wrap(h.parts.handP); wrap(h.parts.handN);
  }
}

// K365：小袖の形合わせの早道（honnoClothes の fit）。0＝前の通り・1＝早道・2＝両方作って比べる（window.__hcv に数）
const HC_MODE = typeof location === 'undefined' ? 1 : /[?&]k365hc=0(&|$)/.test(location.search) ? 0 : /[?&]k365hc=2(&|$)/.test(location.search) ? 2 : 1;
const HC_COLORS = [null, new THREE.Color(0x392822), new THREE.Color(0xaa9980), new THREE.Color(0x39342f)];   // fit0 の obi・eri・cuff と同じ
// 色の他の全部（位置・法線・uv・材の札・三角の並び）が同じ形に同じ鍵を返す。配列を手放した形・変わった形は null（前の通りに作る）
function hcKey(src, foreOnly) {
  if (Object.keys(src.morphAttributes).length) return null;
  let h1 = 2166136261, h2 = 374761393;
  const mix = (A) => {
    const a = A.array;
    if (A.isInterleavedBufferAttribute || !a || !a.length || a.length !== A.count * A.itemSize) return false;
    if ((a.byteLength & 3) || (a.byteOffset & 3)) { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < b.length; i++) { h1 = Math.imul(h1 ^ b[i], 16777619); h2 = Math.imul(h2 + b[i], 2654435761) ^ (h2 >>> 15); } }
    else { const w = new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2); for (let i = 0; i < w.length; i++) { h1 = Math.imul(h1 ^ w[i], 16777619); h2 = Math.imul(h2 + w[i], 2654435761) ^ (h2 >>> 15); } }
    h1 = Math.imul(h1 ^ a.length, 16777619);
    return true;
  };
  let sig = foreOnly ? 'F' : '';
  for (const k of Object.keys(src.attributes).sort()) {
    const A = src.attributes[k];
    sig += '|' + k + ':' + A.array?.constructor.name + A.itemSize + (A.normalized ? 'n' : '');
    if (k === 'color' || k === 'col2') { if (A.isInterleavedBufferAttribute || !A.array || A.array.length !== A.count * A.itemSize) return null; continue; }
    if (!mix(A)) return null;
  }
  if (src.index && !mix(src.index)) return null;
  return sig + '|' + src.attributes.position.count + '|' + (src.index ? src.index.count : -1) + '|' + JSON.stringify(src.groups) + '|' + src.drawRange.start + ',' + src.drawRange.count + '|' + (h1 >>> 0) + '|' + (h2 >>> 0);
}
// 前の通りに作った出来上がりを自分の写しで覚える（出来上がりの配列は送った後に手放されるので、そちらは読まない）
function hcTemplate(rec, src, g) {
  const attrs = {};
  for (const [k, A] of Object.entries(g.attributes)) attrs[k] = { array: A.array.slice(), itemSize: A.itemSize, normalized: A.normalized };
  const merged = g.attributes.position.count !== src.attributes.position.count || !!g.index !== !!src.index;
  return { ov: rec.ov, mul: rec.mul, attrs, merged, index: g.index ? g.index.array.slice() : null,
    srcIndex: merged && src.index ? src.index.array.slice() : null, n0: src.index ? src.index.count : src.attributes.position.count,
    groups: g.groups.map((q) => ({ ...q })), drawRange: { ...g.drawRange }, bs: g.boundingSphere?.clone() || null, bb: g.boundingBox?.clone() || null };
}
const HC_PROBE = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
function hcApply(T, src) {
  const g = new THREE.BufferGeometry(), ov = T.ov, mul = T.mul, n = ov.length;
  if (!T.merged) g.name = src.name;
  if (T.index) g.setIndex(new THREE.BufferAttribute(T.index.slice(), 1));
  const hasColor = !!src.attributes.color;
  for (const [k, a] of Object.entries(T.attrs)) {
    if (k !== 'color' && k !== 'col2') {
      const arr = a.array.slice();
      // 足した指の材の札は、作る時の汚れの度合い（units_model.js の DIRT）を P が入れる。前と同じく今の値で入れ直す
      if (k === 'mtl' && T.merged && arr instanceof Float32Array && !a.normalized) { P(HC_PROBE, 0xb58c68, { mk: MK.skin, reg: 'skin' }); arr.fill(HC_PROBE.attributes.mtl.array[0], T.n0); }
      g.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize, a.normalized)); continue;
    }
    // 色は fit0 と同じ順（帯・襟・袖口を置く → 皺の陰を掛ける）・同じ口（setXYZ）で塗る
    const c = src.attributes[k].clone();
    if (hasColor) for (let i = 0; i < n; i++) { const o = ov[i]; if (o) { const q = HC_COLORS[o]; c.setXYZ(i, q.r, q.g, q.b); } }
    for (let i = 0; i < n; i++) { const m = mul[i]; if (m !== 1) c.setXYZ(i, c.getX(i) * m, c.getY(i) * m, c.getZ(i) * m); }
    if (!T.merged) { g.setAttribute(k, c); continue; }
    // 指を足した形：三角ごとに頂点をばらした並び（toNonIndexed）＋後ろに指。指の所は覚えた色のまま
    const out = a.array.slice(), ca = c.array, sz = a.itemSize, ix = T.srcIndex;
    for (let j = 0; j < T.n0; j++) { const i = ix ? ix[j] : j; for (let q = 0; q < sz; q++) out[j * sz + q] = ca[i * sz + q]; }
    g.setAttribute(k, new THREE.BufferAttribute(out, sz, a.normalized));
  }
  for (const q of T.groups) g.addGroup(q.start, q.count, q.materialIndex);
  g.drawRange.start = T.drawRange.start; g.drawRange.count = T.drawRange.count;
  g.boundingSphere = T.bs ? T.bs.clone() : null; g.boundingBox = T.bb ? T.bb.clone() : null;
  g.userData = T.merged ? { ...src.userData } : src.userData;
  return g;
}
function hcCompare(a, b) {
  const V = window.__hcv || (window.__hcv = { n: 0, bad: 0, why: [] });
  const bad = (w) => { V.bad++; if (V.why.length < 12) V.why.push(w); };
  const same = (x, y, w) => { if (!x !== !y) return bad(w + ' 有無'); if (!x) return; if (x.array.constructor !== y.array.constructor || x.itemSize !== y.itemSize || x.normalized !== y.normalized || x.array.length !== y.array.length) return bad(w + ' 型'); for (let i = 0; i < x.array.length; i++) if (x.array[i] !== y.array[i] && !(x.array[i] !== x.array[i] && y.array[i] !== y.array[i])) return bad(w + ' 値 ' + i); };
  V.n++;
  const ka = Object.keys(a.attributes).sort().join(), kb = Object.keys(b.attributes).sort().join();
  if (ka !== kb) return bad('名 ' + ka + ' / ' + kb);
  for (const k of Object.keys(a.attributes)) same(a.attributes[k], b.attributes[k], k);
  same(a.index, b.index, 'index');
  if (JSON.stringify(a.groups) !== JSON.stringify(b.groups)) bad('groups');
  if (JSON.stringify(a.userData) !== JSON.stringify(b.userData)) bad('userData');
  if (a.name !== b.name) bad('name');
  if (JSON.stringify([a.boundingSphere, a.boundingBox, a.drawRange]) !== JSON.stringify([b.boundingSphere, b.boundingBox, b.drawRange])) bad('bounds');
}

// 指は拳の表に四本を曲げて並べる。元の親指を残し、得物を握る形にする。
// 骨付きの兵は手の骨へ結び、軽い形は腕と一緒にまとめる。形を作るのは初回だけ。
function honnoFingers(g, mesh) {
  // 12/12 クラウドさ（重さ）：手の無い部位（胴・腰・上腕など）は捨てる非索引の写しを作らない（?k1212hf=0 で前）
  const HF0 = typeof location !== 'undefined' && /[?&]k1212hf=0(&|$)/.test(location.search);
  const skin = g.attributes.skinIndex, parts = HF0 ? [g.index ? g.toNonIndexed() : g] : [null];
  const hands = [];
  if (skin && mesh.skeleton) {
    mesh.skeleton.bones.forEach((b, i) => {
      if (!/^(Left|Right)Hand$/.test(b.name)) return;
      // 遠景など、手の頂点を持たない形には増やさない。
      let used = false;
      for (let j = 0; j < skin.count && !used; j++) used = skin.getX(j) === i;
      if (!used) return;
      const at = new THREE.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert());
      const fore = mesh.skeleton.bones.findIndex(v => v.name === b.name.replace('Hand', 'ForeArm'));
      if (fore < 0) return;
      const elbow = new THREE.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[fore].clone().invert());
      const down = at.clone().sub(elbow).normalize(), forward = new THREE.Vector3(0, 0, 1);
      forward.addScaledVector(down, -forward.dot(down)).normalize();
      const across = new THREE.Vector3().crossVectors(down, forward).normalize();
      hands.push({ i, at, down, forward, across });
    });
  } else {
    // 部位ごとの手、または軽い腕だけ。胴の形に指を足さない。
    g.computeBoundingBox();
    if (g.boundingBox.min.y < -0.53 && g.boundingBox.max.y < 0.15 && g.boundingBox.max.x - g.boundingBox.min.x < 0.4)
      hands.push({ at: new THREE.Vector3(0, -0.5, 0), down: new THREE.Vector3(0, -1, 0), forward: new THREE.Vector3(0, 0, 1), across: new THREE.Vector3(1, 0, 0) });
  }
  if (!HF0) { if (!hands.length) return g; parts[0] = g.index ? g.toNonIndexed() : g; }
  for (const h of hands) for (let f = 0; f < 4; f++) {
    const tip = new THREE.SphereGeometry(1, 6, 4);
    tip.scale(0.009, 0.025 - Math.abs(f - 1.5) * 0.003, 0.012);
    const basis = new THREE.Matrix4().makeBasis(h.across, h.down, h.forward);
    basis.setPosition(h.at.clone().addScaledVector(h.down, 0.071).addScaledVector(h.across, (f - 1.5) * 0.018).addScaledVector(h.forward, 0.043));
    tip.applyMatrix4(basis);
    const extra = P(tip, 0xb58c68, { mk: MK.skin, reg: 'skin' }).toNonIndexed();
    const n = extra.attributes.position.count;
    // 色は元の人が整数で持つこともある。型と正規化もそろえてから束ねる。
    // 値は読み書き用の口を通し、肌の色を保つ。手の骨に全頂点を結ぶ。
    for (const [name, a] of Object.entries(parts[0].attributes)) {
      const src = extra.attributes[name];
      if (src && src.array.constructor === a.array.constructor && src.itemSize === a.itemSize && src.normalized === a.normalized) continue;
      const data = new a.array.constructor(n * a.itemSize);
      if (name === 'skinIndex') for (let j = 0; j < n; j++) data[j * a.itemSize] = h.i;
      if (name === 'skinWeight') for (let j = 0; j < n; j++) data[j * a.itemSize] = 1;
      const dst = new THREE.BufferAttribute(data, a.itemSize, a.normalized);
      if (src) for (let j = 0; j < n; j++) {
        dst.setX(j, src.getX(j));
        if (a.itemSize > 1) dst.setY(j, src.getY(j));
        if (a.itemSize > 2) dst.setZ(j, src.getZ(j));
        if (a.itemSize > 3) dst.setW(j, src.getW(j));
      }
      extra.setAttribute(name, dst);
    }
    for (const name of Object.keys(extra.attributes)) if (!parts[0].attributes[name]) extra.deleteAttribute(name);
    parts.push(extra);
  }
  // 手指を足せない形でも、小袖を残して戦を続ける。
  const result = parts.length > 1 ? (mergeGeometries(parts) || g) : g;
  // 結合は形の付記を引き継がない。骨番号の並びを残し、胴まで再変換しない。
  if (result !== g) result.userData = { ...g.userData };
  return result;
}

// 門の陰でも板目と貫を残す。寺と御所だけの材質を設営時に共有する。
function templeGateWood(rt, gate) {
  const F = rt.flags;
  const mats = F.templeGateMats || (F.templeGateMats = new Map());
  gate.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.material.isMeshStandardMaterial) return;
    const old = mesh.material;
    if (!mats.has(old)) {
      const mat = old.clone();
      mat.map = F.templeWoodMap;
      mat.bumpMap = null; mat.bumpScale = 0; mat.roughness = .9;
      mat.emissive.set(0x594c38); mat.emissiveIntensity = .16;
      mats.set(old, mat);
    }
    mesh.material = mats.get(old);
  });
  return gate;
}

// この戦の壁と襖だけを清める。白い紙の材質は準備時に一度だけ作る。
function cleanTemple(...a) { return drainSteps(cleanTempleK(...a)); }
function* cleanTempleK(rt) {
  const T = rt.flags.T;
  // 堂の板間・畳は歩行床の表に入っていない。血の跡は描いた仕上げ面へ置く。
  // 焼け落ちた堂は土へ戻し、庭の跡を隣家の高い射座へ持ち上げない。
  rt.world.def.groundDetailAt = (W, x, z) => {
    let y = groundAt(W, x, z, W.heightAt(x, z));
    const hall = hallAt(T, x, z);
    if (hall && hall.rec.state !== 2) for (const [a, b, c, d, kind] of hall.H.floors) {
      if (x >= a && x <= c && z >= b && z <= d)
        y = Math.max(y, hall.rec.y0 + (kind === 'tatami' ? .101 : .095));
    }
    return y;
  };
  // 回廊の軒と、堂の張り出した天井。準備時だけ箱を作り、見通しと視点で共用する。
  T.sightRoofs = [];
  yield 1; for (const r of T.G.recs) if (r.kind === 'roka') T.sightRoofs.push({ rec: r,
    cs: Math.cos(r.rot || 0), sn: Math.sin(r.rot || 0), w: r.w / 2 + .8, d: r.d / 2 + .3,
    bottom: 2.7, top: 3.8 });
  for (const h of T.halls) T.sightRoofs.push({ rec: h.rec, cs: 1, sn: 0,
    w: (h.x1 - h.x0) / 2 + 1.4, d: (h.z1 - h.z0) / 2 + 1.4,
    bottom: h.H.H + .03, top: h.H.H + .09 });
  // 描いた柱を準備時に拾う。見通しと視点専用で、通行の当たりには足さない。
  T.sightPosts = [];
  for (const r of T.G.recs) {
    if (r.kind !== 'roka') continue;
    const c = Math.cos(r.rot || 0), s = Math.sin(r.rot || 0), n = Math.round(r.d / 2.3);
    for (let i = 0; i <= n; i++) for (let side = -1; side <= 1; side += 2) {
      const x = side * r.w / 2, z = -r.d / 2 + i * r.d / n;
      T.sightPosts.push({ rec: r, x: r.x + x * c + z * s, z: r.z - x * s + z * c });
    }
  }
  // 堂の戸口の柱も拾う。襖の開口だけでは、柱際へ回った視点が本人を隠す。
  yield 1; for (const hall of T.halls) for (const [ax, az, bx, bz, , doors] of hall.H.walls) {
    const alongX = Math.abs(bz - az) < .001;
    const add = (edge) => T.sightPosts.push({ rec: hall.rec,
      x: alongX ? edge : ax, z: alongX ? az : edge, radius: .12, cameraRadius: .4, height: hall.H.H });
    add(alongX ? ax : az); add(alongX ? bx : bz);
    for (const [mid, width] of doors) { add(mid - width / 2); add(mid + width / 2); }
  }
  // 本堂の独立柱と来迎柱は壁の一覧にない。通行用の円だけでは、
  // 柱の脇へ寄った視点を戻せず、守備中に柱が画面を覆っていた。
  // honno_tera.js の調度で描く六本を、見通しと視点にも登録する。
  yield 1; const hondo = T.halls.find((hall) => hall.H.id === 'hondo');
  if (hondo) for (const [x, z, radius, height] of [
    [-58, 42.4, .173, 2.8], [-58, 49.6, .173, 2.8],
    [-52, 42.4, .173, 2.8], [-52, 49.6, .173, 2.8],
    [-61.6, 43.2, .153, 3.18], [-61.6, 48.8, .153, 3.18],
  ]) T.sightPosts.push({ rec: hondo.rec, x, z, radius, cameraRadius: radius + .4, height });
  // 寺の高い床・登り道だけを無効にする。低い戸口や廊下、寺外の屋根の射座は残す。
  const W = rt.world;
  // 門から本堂、中庭から御殿へ通った跡。既存の地面の絵へ刻み、面を重ねない。
  yield 1; W.stampTrail([[-30, 50], [-37, 49.6], [-44, 50], [-48, 49]], 1.5, 32);
  W.stampTrail([[-44, 53], [-48, 58], [-50, 65], [-51, 72], [-52, 79]], 1.1, 22);
  W.stampTrail([[-42, 54], [-42, 61], [-42.5, 70], [-44, 75]], 0.85, 38);
  // 門前と灯籠の周りは広く踏まれ、中央から土が露出する。筋を等間隔に並べない。
  W.stampTrail([[-33, 49], [-37, 50.5], [-40, 49], [-44, 50]], 2.4, 54);
  W.stampTrail([[-43, 48], [-45, 46.5], [-48, 48], [-47, 51]], 1.65, 44);
  W.stampTrail([[-46, 55], [-49, 60], [-48, 66], [-51, 73], [-53, 78]], 1.7, 36);
  // 軒際と門前へ砂利・瓦片を偏らせる。一つの形と材質でまとめ、兵の通行は変えない。
  yield 1; const chips = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ roughness: 0.96 }), 168);
  const pose = new THREE.Object3D(), chipColor = new THREE.Color();
  let seed = 15820602;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 168; i++) {
    yield 1; const band = i % 3;
    const x = band === 0 ? -43.2 + rand() * 1.5 : band === 1 ? -47 + rand() * 11 : -55 + rand() * 7;
    const z = band === 0 ? 54 + rand() * 21 : band === 1 ? 48 + rand() * 4 : 72 + rand() * 3;
    const tile = i % 9 === 0, size = tile ? 0.11 + rand() * 0.09 : 0.025 + rand() * 0.055;
    pose.position.set(x, W.heightAt(x, z) + size * 0.22, z);
    pose.rotation.set(rand() * 0.35, rand() * Math.PI * 2, rand() * 0.25);
    pose.scale.set(size, size * 0.3, size * (tile ? 1.4 : 0.85));
    pose.updateMatrix(); chips.setMatrixAt(i, pose.matrix);
    chipColor.setHex(tile ? 0x47494a : i % 2 ? 0xa39a85 : 0x777064);
    chips.setColorAt(i, chipColor);
  }
  chips.receiveShadow = true; yield 1; chips.computeBoundingSphere(); rt.scene.add(chips);
  // 洛中の遠山は夜の霞へ隠す。信貴山と同じく、空へせり出す遠景の板を出さない。
  W.mountains.visible = false;
  for (const d of FL.decks) if (inTera(d.cx, d.cz) && d.y > W.heightAt(d.cx, d.cz) + 1.8) d.y = -1e6;
  for (let i = FL.ramps.length - 1; i >= 0; i--) {
    yield 1; const r = FL.ramps[i];
    if ((inTera(r.ax, r.az) && r.ya > W.heightAt(r.ax, r.az) + 1.8) ||
        (inTera(r.bx, r.bz) && r.yb > W.heightAt(r.bx, r.bz) + 1.8)) FL.ramps.splice(i, 1);
  }
  for (const l of FL.ladders) if (inTera(l.x, l.z) && l.y1 > W.heightAt(l.x, l.z) + 1.8) l.hp = 0;
  // 板目は細い長い筋にし、煤のような粒の絵を寺の木部だけから外す。
  const woodCanvas = document.createElement('canvas'); woodCanvas.width = woodCanvas.height = 256;
  const wood = woodCanvas.getContext('2d');
  wood.fillStyle = '#c6ad87'; yield 1; wood.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    yield 1; const x = i * 37 % 256;
    wood.strokeStyle = i % 3 ? 'rgba(86,60,32,0.1)' : 'rgba(247,226,192,0.16)';
    wood.lineWidth = 0.6; wood.beginPath(); wood.moveTo(x, 0);
    wood.bezierCurveTo(x + 3, 80, x - 3, 176, x, 256); wood.stroke();
  }
  const woodMap = new THREE.CanvasTexture(woodCanvas); woodMap.colorSpace = THREE.SRGBColorSpace;
  woodMap.wrapS = woodMap.wrapT = THREE.RepeatWrapping; woodMap.anisotropy = 4;
  rt.flags.templeWoodMap = woodMap;
  yield 1; for (const gate of rt.scene.children) if (gate.userData.kabuki) templeGateWood(rt, gate);
  // 土間の廊の敷石が一色の板に見えないよう、この寺だけ石の継ぎ目・一枚ずつの濃淡・湿りの斑を描く（一辺二メートル分を一枚）。
  const paveCanvas = document.createElement('canvas'); paveCanvas.width = paveCanvas.height = 256;
  const pave = paveCanvas.getContext('2d');
  let paveSeed = 7;
  const rnd = () => { paveSeed = (paveSeed * 16807) % 2147483647; return paveSeed / 2147483647; };
  // 10/30 採点：四角い薄青の方眼に見え、手本（境内の延段）と違った。幅半メートル・長さ一メートル前後の長い切石を
  // 四列にずらし、目地は砂利の暗い色、石は花崗岩の粒と一枚ずつの濃淡にする。
  pave.fillStyle = '#4c473d'; yield 1; pave.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row++) {
    yield 1; const y0 = row * 64;
    for (let x0 = -rnd() * 120; x0 < 256;) {
      const w = 104 + rnd() * 96, tone = 128 + rnd() * 34, warm = 4 + rnd() * 8;
      pave.fillStyle = `rgb(${tone + warm | 0},${tone + warm * 0.4 | 0},${tone - 8 | 0})`;
      const j = 2 + rnd() * 1.5;
      pave.fillRect(x0 + j, y0 + j, w - j * 2, 64 - j * 2);
      if (x0 + w > 256) pave.fillRect(x0 + j - 256, y0 + j, w - j * 2, 64 - j * 2);
      x0 += w;
    }
  }
  for (let i = 0; i < 2600; i++) {
    yield 1; pave.fillStyle = i % 3 === 0 ? 'rgba(38,34,30,.28)' : i % 3 === 1 ? 'rgba(235,228,214,.18)' : 'rgba(96,90,80,.2)';
    pave.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
  }
  for (let i = 0; i < 7; i++) {
    yield 1; const x = rnd() * 256, y = rnd() * 256, r = 14 + rnd() * 30;
    const g = pave.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, i % 3 ? 'rgba(70,64,52,.22)' : 'rgba(78,88,58,.2)'); g.addColorStop(1, 'rgba(70,64,52,0)');
    pave.fillStyle = g; pave.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const paveMap = new THREE.CanvasTexture(paveCanvas); paveMap.colorSpace = THREE.SRGBColorSpace;
  paveMap.wrapS = paveMap.wrapT = THREE.RepeatWrapping; paveMap.anisotropy = 4;
  yield 1; const paveMats = new Map();
  for (const b of T.G.buckets.values()) {
    if (!b.mesh || b.mk !== 'paving') continue;
    const old = b.mesh.material;
    if (!paveMats.has(old)) { yield 1; const mat = old.clone(); mat.map = paveMap; mat.color?.set(0xd2c6b2); paveMats.set(old, mat); } // 月明かりで青む分を石の灰茶へ戻す
    b.mesh.material = paveMats.get(old);
  }
  // 共有材質を変えず、この寺だけ夜の色と拭き込んだ艶にする。
  const nightMats = new Map();
  for (const b of T.G.buckets.values()) {
    yield 1; if (!b.mesh || !['plaster', 'wood', 'ita'].includes(b.mk)) continue;
    const old = b.mesh.material;
    if (!nightMats.has(old)) {
      yield 1; const mat = old.isMeshBasicMaterial
        ? new THREE.MeshStandardMaterial({ map: old.map, vertexColors: old.vertexColors, side: old.side, roughness: 0.95 })
        : old.clone();
      if (b.mk !== 'plaster') { mat.map = woodMap; mat.bumpMap = null; mat.bumpScale = 0; mat.roughness = 0.78; }
      mat.color.set(b.mk === 'plaster' ? 0xb8c3d2 : 0xcbd0d8);
      // 板床と戸口の木部に弱い明るさを残し、屋根の陰でも段と通り口を読めるようにする。
      mat.emissive.set(b.mk === 'plaster' ? 0x515e70 : b.mk === 'ita' ? 0x5a5044 : 0x594c38);
      // 板葺きの宿坊の屋根も ita。強い自照で生成りの布の幕に見えた（10/31）。古びた灰茶の板にし、自照は床の段が読める弱さまで。
      if (b.mk === 'ita') { yield 1; mat.color.set(0x8f877a); mat.roughness = 0.9; }
      mat.emissiveIntensity = b.mk === 'plaster' ? .25 : b.mk === 'ita' ? .22 : .38;
      nightMats.set(old, mat);
    }
    b.mesh.material = nightMats.get(old);
    // 柱の根元と漆喰の下端に雨染み。世界座標で変え、同じ板目の反復を崩す。
    if (b.mk === 'wood' || b.mk === 'plaster') {
      yield 1; const a = b.mesh.geometry.attributes.color, n = b.mesh.geometry.attributes.normal;
      const p = b.mesh.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const x = p.getX(i), z = p.getZ(i), h = p.getY(i) - W.heightAt(x, z);
        const base = Math.max(0, 1 - Math.max(0, h) / 1.3);
        const stain = base * (0.1 + 0.13 * (0.5 + 0.5 * Math.sin(x * 1.7 + Math.sin(z * 0.8))));
        const shade = b.mk === 'wood' ? n.getY(i) < -0.3 ? 0.64 : n.getX(i) > 0.3 ? 0.82 : 1 : 1;
        const k = shade * (1 - stain);
        a.setXYZ(i, a.getX(i) * k, a.getY(i) * k * (1 - stain * 0.04), a.getZ(i) * k * (1 - stain * 0.12));
      }
      a.needsUpdate = true;
    }
  }
  yield 1; const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#ede7d8'; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = 'rgba(90,80,65,0.07)'; c.lineWidth = 1;
  for (let i = 0; i < 160; i++) {
    yield 1; const x = (i * 73) % 256, y = (i * 47) % 256;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 7 + i % 9, y + i % 3); c.stroke();
  }
  // 円と垂れる筋に見えた略画を外し、淡い繊維だけの白い襖紙にする。
  // 11/21 クラウド35（kaito_now ② 本能寺の室内）：襖が模様の無い青灰の一枚板に見えた（御殿の広間の写真）。桃山の寺の客殿の襖は
  //   白地に雲母（きら）で文様を摺った唐紙（手本：京都 唐長の伝世の版木「亀甲」・西本願寺書院の唐紙襖）。丸い紋は前に「円」に見えたので使わず、
  //   線だけの亀甲（六角）を雲母の銀白で薄く摺る。地も月明かりの青を弱め、紙の白茶を残す
  // K698（kaito 11/26「この一印象も本当にくそ」：上の亀甲の唐紙が今の時代の壁紙に、灰の板に見えた）：
  //   亀甲をやめ、桃山の御殿の襖の作り（鳥の子紙に金砂子と金の霞・下に淡い土坡。手本：二条城二の丸御殿・西本願寺書院の金砂子の襖、
  //   docs/honnoji-k695-chakai-reference.md）に替える。どの襖にも同じ絵が並ぶので、絵柄は霞と砂子だけ（並んでも繰り返しに見えない）
  yield 1; { let sd = 698; const R = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;
    c.fillStyle = '#eadfc4'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 220; i++) { yield 1; c.strokeStyle = `rgba(${R() < .5 ? '255,250,232' : '150,132,100'},${.06 + R() * .06})`; c.lineWidth = 1; const x = R() * 256, y = R() * 256; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - .5) * 14, y + (R() - .5) * 5); c.stroke(); }
    // 上と下の金の霞（たなびく雲の帯）
    const band = (y0, h, k) => { c.fillStyle = `rgba(206,166,78,${k})`; c.beginPath(); c.moveTo(0, y0); for (let x = 0; x <= 256; x += 16) c.lineTo(x, y0 + Math.sin(x * .045 + y0) * h * .35); c.lineTo(256, y0 + h); for (let x = 256; x >= 0; x -= 16) c.lineTo(x, y0 + h + Math.sin(x * .05 + y0 * 2) * h * .3); c.closePath(); c.fill(); };
    yield 1; band(-6, 40, .55); band(212, 50, .5); band(96, 14, .18);
    // 金砂子（大小の金の粒・霞の際に寄せる）
    for (let i = 0; i < 900; i++) { yield 1; const y = R() < .6 ? (R() < .5 ? 20 + R() * 40 : 190 + R() * 40) : R() * 256; c.fillStyle = `rgba(${R() < .5 ? '222,184,96' : '184,142,60'},${.35 + R() * .45})`; const z = R() < .9 ? 1 : 2.5; c.fillRect(R() * 256, y, z, z); }
    // 下の淡い土坡と若松の墨（襖の裾だけ）
    c.fillStyle = 'rgba(120,108,80,.22)'; c.beginPath(); c.moveTo(0, 256); c.quadraticCurveTo(80, 214, 150, 236); c.quadraticCurveTo(210, 250, 256, 228); c.lineTo(256, 256); c.fill();
    c.strokeStyle = 'rgba(60,52,38,.45)'; c.lineWidth = 2; yield 1; c.beginPath(); c.moveTo(70, 240); c.quadraticCurveTo(74, 222, 66, 206); c.stroke();
    c.fillStyle = 'rgba(52,74,52,.35)'; for (const [x, y] of [[60, 206], [76, 214], [66, 220]]) { yield 1; c.beginPath(); c.ellipse(x, y, 12, 4, -.2, 0, 7); c.fill(); }
  }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  const mats = new Map();
  // 建具の束は「種:幅:高さ…」の鍵に分かれた（honno_tera.js）。種の名で全部の束を集める。
  const instOf = kind => Object.entries(T.inst || {}).filter(([k]) => k === kind || k.startsWith(kind + ':')).flatMap(([, v]) => v);
  for (const m of instOf('fusuma')) {
    if (!m.material.map || m.userData.camBlock) continue;
    // 11/22 K564（クラウドせ）：同じ見た目の襖紙は面（side）ごとに一つ（honno_tera.js の建具の束がこの寄せを前提に一つの束で描く）
    const fk = 'fusuma|' + m.material.side;
    if (!mats.has(fk)) mats.set(fk, new THREE.MeshStandardMaterial({ color: 0xffffff, map, roughness: 0.6, metalness: 0.08, side: m.material.side }));
    m.material = mats.get(fk);
  }
  yield 1; const paperCanvas = document.createElement('canvas'); paperCanvas.width = paperCanvas.height = 256;
  const paper = paperCanvas.getContext('2d');
  paper.fillStyle = '#f4f1e8'; paper.fillRect(0, 0, 256, 256);
  paper.strokeStyle = 'rgba(156,146,123,0.045)'; paper.lineWidth = 1;
  for (let i = 0; i < 100; i++) {
    yield 1; const x = i * 73 % 256, y = i * 47 % 256;
    paper.beginPath(); paper.moveTo(x, y); paper.lineTo(x + 5, y + 1); paper.stroke();
  }
  paper.fillStyle = '#795b3b';
  for (let x = 0; x < 256; x += 64) paper.fillRect(x - 2, 0, 4, 256);
  for (let y = 0; y < 256; y += 256 / 6) paper.fillRect(0, y - 1.5, 256, 3);
  const paperMap = new THREE.CanvasTexture(paperCanvas); paperMap.colorSpace = THREE.SRGBColorSpace;
  for (const m of instOf('shoji')) {
    if (!m.material.map || m.userData.camBlock) continue;
    const old = 'shoji';   // 11/22 K564（クラウドせ）：障子紙は全部同じ見た目なので一つの材質に（建具の束が一つで描ける）
    if (!mats.has(old)) {
      yield 1; const mat = new THREE.MeshStandardMaterial({ color: 0xe9edf2, map: paperMap, roughness: 0.95,
        side: THREE.DoubleSide, transparent: false, opacity: 1, depthWrite: true });
      mats.set(old, mat);
    }
    m.material = mats.get(old);
  }
  // 目前の戸板・柱・梁も共通の見通し処理で抜き、入口と戦う兵を映す。
  // 瓦の形と材質は使い回し、床や戦う兵の数・当たりは変えない。
  // この寺だけの材質を準備時に共有し、ほかの戦の見通し処理は変えない。
  const nearMats = new Map();
  // 回廊や堂の中では、画面の端に残る近い柱・梁・軒が黒い額縁に見えた（10/28）。
  // 木部と瓦だけ、目から四歩ほどの面を画面の端でも抜く。共通の見通し処理が材質を包んだ後に、半径だけを差し替える。
  const wideNear = (mat) => {
    let compile = mat.onBeforeCompile, key = mat.customProgramCacheKey;
    Object.defineProperty(mat, 'onBeforeCompile', { configurable: true,
      get: () => compile,
      set(fn) {
        compile = function (sh, renderer) {
          fn.call(this, sh, renderer);
          sh.fragmentShader = sh.fragmentShader.replace('camKeep = smoothstep(0.45, 2.4, length(vCamNear));',
            'camKeep = smoothstep(3.4, 4.4, length(vCamNear));');
        };
      } });
    Object.defineProperty(mat, 'customProgramCacheKey', { configurable: true,
      get: () => key,
      set(fn) { key = () => fn() + '|honno-wide-near'; } });
  };
  const solidNear = (mesh, roof = false, wide = false) => {
    if (!mesh || !mesh.userData.camNear || !mesh.material.visible || mesh.material.isShaderMaterial) return;
    const old = mesh.material;
    if (!nearMats.has(old)) {
      const mat = old.clone();
      mat.onBeforeCompile = old.onBeforeCompile;
      mat.customProgramCacheKey = old.customProgramCacheKey;
      mat.userData.camNearSolid = false;
      mat.userData.camNearRoof = roof;
      mat.userData.camNearSmooth = false;
      mat.transparent = false; mat.opacity = 1; mat.depthWrite = true; mat.alphaHash = false;
      mat.forceSinglePass = true;
      if (wide) wideNear(mat);
      nearMats.set(old, mat);
    }
    mesh.material = nearMats.get(old);
  };
  yield 1; for (const b of T.G.buckets.values()) {
    yield 1; solidNear(b.mesh, b.mk === 'tile', b.mk === 'wood' || b.mk === 'tile');
    // 壁・柱・梁も視点を止め、見通し処理に頼って壁を越えない。
    // 寺の既存の形と共通の升目検査を使い、新しい形や毎コマの割り当てを増やさない。
    if (b.mesh && (b.mk === 'wood' || b.mk === 'plaster')) { b.mesh.userData.camBlock = true; b.mesh.userData.r45q = 1; }   // r45q：12/29 立身 ?r45tq（player.js camGrid の 16bit の当たりの写し）
  }
  for (const meshes of Object.values(T.inst)) for (const mesh of meshes) solidNear(mesh);
  // 畳と室内の木部にも夜の光を受けさせ、灯そのものと光の床は残す。
  const decorMats = new Map();
  for (const hall of T.halls) hall.decor?.traverse((m) => {
    if (!m.isMesh || !m.material.isMeshBasicMaterial || m.material.transparent || m.material.color.getHex() === 0xffd08b) return;
    const old = m.material;
    if (!decorMats.has(old)) decorMats.set(old, new THREE.MeshStandardMaterial({ color: old.color,
      map: old.map, vertexColors: old.vertexColors, side: old.side, roughness: 0.95,
      emissive: 0x625740, emissiveIntensity: .45 }));
    m.material = decorMats.get(old);
  });
  // 廊下の端と各間に灯を置く。照らす光は近い二つだけ、影なしで使い回す。
  const F = rt.flags;
  yield 1; F.lampLights = [fireGlow(0xffd6a1, 0, 14, 1.5), fireGlow(0xffdfb5, 0, 14, 1.5)];
  F.lamps = [[-66.2, 93.6, 'goten'], [-51, 84.5, 'goten'], [-58.6, 43, 'hondo'],
    [-58.6, 49, 'hondo'], [-34, 67.2, 'shukuboA']].map(([x, z, id]) => ({ x, z, id,
      y: T.G.byId[id].y0 + 0.9 }));
  for (const [x, z, id] of [[-70, 80.6, 'goten'], [-61, 80.6, 'goten'], [-51, 80.6, 'goten'],
    [-61, 92, 'goten'], [-70.5, 86, 'goten'], [-49, 49, 'hondo'],
    [-68.7, 56, 'watari'], [-68.7, 68, 'watari'], [-45.8, 59, 'kairo1'], [-45.8, 71, 'kairo1']]) {
    yield 1; const rec = T.G.byId[id], floor = rec.y0;
    const fixture = tomyo();
    // 購入部品の原点が中央にあっても、足の底を床へそろえる。
    const bounds = new THREE.Box3().setFromObject(fixture);
    fixture.position.set(x, floor - bounds.min.y, z); rt.scene.add(fixture);
    F.lamps.push({ x, z, id, y: floor + 0.9, fixture });
  }
  // 庭の篝は障子の外。紙越しの暖色は紙の材質にも残す。
  for (const [x, z, id] of [[-61, 97, 'goten'], [-45, 44, 'hondo'], [-45, 48, 'hondo']]) {
    yield 1; honnoTorch(rt, x, z, 0.5);
    F.lamps.push({ x, z, id, y: rt.world.heightAt(x, z) + 1.4 });
  }
  for (const mat of mats.values()) {
    yield 1; mat.emissive.set(0x6b4927); mat.emissiveIntensity = 0.12;
  }
  rt.scene.add(...F.lampLights);
  // 11/18 クラウドし（本から取る物：『信長を殺した男』6巻・本城惣右衛門の覚書「本堂に入ると蚊帳が吊ってあるだけ」）：
  //   旧暦六月の寝所に、萌黄の麻の蚊帳を四隅の鉤から吊る。紅の縁。透ける布一枚と縁の細い棒だけ（材質は一度作る・当たりは持たない）。
  {
    const gy = T.G.byId.goten.y0 + 0.101, kx = -68.6, kz = 91.4, kw = 1.7, kd = 2.4, kh = 1.72;
    const net = new THREE.BoxGeometry(kw, kh, kd, 1, 1, 1);
    net.deleteAttribute('uv'); net.translate(0, kh / 2, 0);
    yield 1; { const ix = net.index.array, keep = []; for (let i = 0; i < ix.length; i += 6) if (i !== 18) keep.push(...ix.slice(i, i + 6)); net.setIndex(keep); }   // 底（-y の面）は開ける
    const netMat = new THREE.MeshLambertMaterial({ color: 0x7e9a62, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
    const kaya = new THREE.Group();
    const netMesh = new THREE.Mesh(net, netMat); netMesh.renderOrder = 2; kaya.add(netMesh);
    const hemMat = new THREE.MeshLambertMaterial({ color: 0x8c3426 });
    const hem = (w, d, y, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, d), hemMat); m.position.set(x, y, z); kaya.add(m); };
    yield 1; for (const y of [kh - 0.02, 0.02]) { yield 1; hem(kw, 0.03, y, 0, kd / 2); hem(kw, 0.03, y, 0, -kd / 2); hem(0.03, kd, y, kw / 2, 0); hem(0.03, kd, y, -kw / 2, 0); }
    // 四隅の吊り紐（鴨居の高さの鉤まで）
    const cordMat = new THREE.MeshLambertMaterial({ color: 0x3a3026 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.42, 3), cordMat); c.position.set(sx * (kw / 2 + 0.12), kh + 0.2, sz * (kd / 2 + 0.12)); c.rotation.set(sz * 0.3, 0, -sx * 0.3); kaya.add(c); }
    yield 1; kaya.position.set(kx, gy, kz); mergeByMaterial(kaya);
    rt.scene.add(kaya); F.kaya = kaya;
  }
  F.sleeveGeos = new WeakMap(); F.swordGeos = new WeakMap(); F.clothMats = new WeakMap(); F.clothesScan = 0;
  // 台本の出火と自然な延焼を同じ絵へ結ぶ。焼け落ちた棟では屋根の火を消す。
  // 広間だけが燃える間は控えの間と北の廊下を残す。御殿全体の火は下知で始める。
  T.G.byId.goten.noBurn = true;
  // 焼け落ちた屋根と壁を一枚の低い板として残さない。本能寺だけの瓦礫。
  // 形と材質は全棟で共用し、各棟が燃え落ちた時に一度だけ並べる。
  const rubbleGeo = new THREE.BoxGeometry(1, 1, 1);
  yield 1; const rubbleMat = new THREE.MeshStandardMaterial({ color: 0x292723, roughness: 1 });
  const rubblePose = new THREE.Object3D();
  const fallenRoof = (r) => {
    if (r.honnoRubble || !r.ranges.length || r.noBurn) return;
    r.honnoRubble = true;
    if (r.id === 'goten' && F.kaya) { F.kaya.visible = false; F.kayaGone = true; }   // 焼け落ちた御殿に蚊帳を残さない
    for (const range of r.ranges) {
      // 板葺き・茅葺きと潰れた木の壁も片付ける。瓦だけ消すと黒い台が残る。
      globalThis.__r45camQForget?.(range.b.mesh.geometry);   // 12/29 立身 ?r45tq：位置を書く前に当たりの写しを捨てる
      const pos = range.b.mesh.geometry.attributes.position;
      for (let j = range.start; j < range.start + range.count; j++) pos.setY(j, r.y0 - 2);
      if (pos.addUpdateRange) pos.addUpdateRange(range.start * 3, range.count * 3);
      pos.needsUpdate = true;
    }
    const count = Math.min(64, Math.max(16, Math.ceil(r.w * r.d / 3)));
    const rubble = new THREE.InstancedMesh(rubbleGeo, rubbleMat, count);
    const c = Math.cos(r.rot || 0), s = Math.sin(r.rot || 0);
    for (let i = 0; i < count; i++) {
      const x = (((i * 0.618034) % 1) - 0.5) * r.w;
      const z = (((i * 0.414214 + 0.23) % 1) - 0.5) * r.d;
      const wx = r.x + x * c + z * s, wz = r.z - x * s + z * c;
      const beam = i % 5 === 0;
      rubblePose.position.set(wx, 0, wz);
      rubblePose.rotation.set((i % 3 - 1) * 0.18, i * 2.4, (i % 7 - 3) * 0.07);
      rubblePose.scale.set(beam ? 1.6 : 0.35 + i % 4 * 0.13, beam ? 0.16 : 0.09, beam ? 0.13 : 0.45);
      groundTempleRubble(W, rubblePose); rubble.setMatrixAt(i, rubblePose.matrix);
    }
    rubble.receiveShadow = true;
    rt.scene.add(rubble);
  };
  yield 1; const ignite = T.fire.ignite.bind(T.fire), tick = T.fire.tick.bind(T.fire);
  T.fire.ignite = (id, why) => {
    if ((typeof id === 'string' ? id : id.id) === 'goten') T.G.byId.goten.noBurn = false;
    const lit = ignite(id, why);
    if (lit) blaze(rt, typeof id === 'string' ? id : id.id);
    return lit;
  };
  T.fire.tick = (dt) => {
    tick(dt);
    rt.flags.blazeScan = (rt.flags.blazeScan || 0) - dt;
    if (rt.flags.blazeScan <= 0) {
      rt.flags.blazeScan = 0.5;
      for (const r of T.G.recs) {
        if (r.state === 2) fallenRoof(r);
        if (r.state === 1 && (r.collapseScale || 1) >= 0.99) blaze(rt, r.id);
        else if (r.state === 2 || r.state === 1 && (r.collapseScale || 1) < 0.99) {
          const b = rt.flags.blazes?.[r.id];
          // 崩れ始めた屋根の固定の炎を消す。寺の共通の炎は屋根の沈みに追従する。
          if (b && !b.burnt) { b.burnt = true; b.stop(); }
        }
      }
    }
    templeGlow(rt);
    honnoGrade(rt, dt);
  };
  yield 1; rt.flags.fireGlow = fireGlow(0xff873c, 0, 18, 1.4);
  rt.scene.add(rt.flags.fireGlow);
  // 10/31：開戦25秒の画面に、燃える本堂の炎と黒煙。開戦二十五秒の視点の向きの先で、最初に当たる壁・軒の手前に火を付ける
  // （表庭からは本堂の正面、堂の中からは向こうの板戸と欄間が燃える）。壁が遠ければ三十歩先の屋根の上。
  // 見せるだけの火（延焼・熱の判定は台本の T.fire のまま）。火二つと煙の柱二本だけで、形と材質は共通の物を使う。一度だけ当たりを調べる。
  // 11/1：視点の向きでなく本人から表門への向きで測る（開戦の視点は門の向き優先。描かずに進めた時も同じ所に火が立つ）。
  //   火は兵の足と道（火よけ）を変えるので、付けるのは画面の直前（二十四・九秒）のまま。
  // 11/21 K365 クラウド34（kaito_now ② の空と灯）：前夜の章（茶会・能・就寝）と目覚めの章ができてから、この『開戦二十五秒の燃える本堂』が茶会の最中（25秒）に
  //   屋根へ火を付けていた（変の前に寺が燃えていた）。前夜と目覚めの章（beforeWar・k15stage）の間は待ち、戦が始まってから二十五秒後に付ける。前夜の無い遊び方は今まで通り
  const burnShow = () => {
    const F0 = rt.flags;
    if (rt.over) return;
    if (F0.beforeWar || F0.k15stage) { F0.burnWait = true; rt.after(1, burnShow); return; }
    if (F0.burnWait && F0.burnAt === undefined) F0.burnAt = rt.t + 24.9;
    if (F0.burnAt !== undefined && rt.t < F0.burnAt) { rt.after(Math.min(1, F0.burnAt - rt.t), burnShow); return; }
    const W = rt.world, u = rt.player?.u;
    if (!u || rt.over) return;
    const f = new THREE.Vector3(GATES.main.x - u.pos.x, 0, GATES.main.z - u.pos.z);
    if (f.lengthSq() < 1) return;
    f.normalize();
    const near = 6;
    const ray = new THREE.Raycaster(), d = new THREE.Vector3(), o = new THREE.Vector3(u.pos.x - f.x * 3.5, u.pos.y + 2, u.pos.z - f.z * 3.5), down = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
    const meshes = [];
    // 地面の大きな形は除く（平らな当たりは下で捨て、真上からの高さは heightAt で足りる。全部の三角を調べて 0.5 秒止まっていた。11/1）
    rt.scene.traverse((m) => { if (m.isMesh && m !== W.terrain && !m.isInstancedMesh && !m.isSkinnedMesh && m.visible && !m.material?.transparent && m.geometry?.attributes?.position) meshes.push(m); });
    // 当たりは一コマ 8ms ずつ調べる（二千の形を一度に調べ、iPad で 0.4 秒止まっていた。11/1）。線の元と向きは 24.9 秒の時のまま
    const job = (function* () {
    for (const [ang, s] of [[-0.18, 3.2], [0.22, 2.6]]) {
      d.set(f.x * Math.cos(ang) - f.z * Math.sin(ang), 0, f.z * Math.cos(ang) + f.x * Math.sin(ang));
      // 目の高さの線は低い視点（胸の高さ）だと築地・門の上を素通りした。少し見上げる線で屋根の面にも当てる（地面の平らな面は除く）。
      d.y = 0.12; d.normalize();
      ray.set(o, d); ray.near = near; ray.far = 60;
      const hits = [];
      ray.set(o, d); ray.near = near; ray.far = 60;
      for (const m of meshes) { try { m.raycast(ray, hits); } catch (e) { /* 形の無い板は飛ばす */ } yield; }
      const hit = hits.filter((h) => !(h.face && Math.abs(h.face.normal.y) > 0.95) && h.distance >= near).sort((a, b) => a.distance - b.distance)[0];
      // 11/1 採点「炎が平ら」：壁の前の宙（目の高さ）に火の板が浮き、門の屋根の上に黄色い四角が立っていた。
      //   当たった壁・軒の少し奥を真上から測り、その屋根・築地の天辺に火を載せる（燃える屋根）。当たりが無ければ置かない。
      if (!hit) continue;
      const dist = hit.distance + 0.7;
      const x = o.x + d.x * dist, z = o.z + d.z * dist, g = W.heightAt(x, z);
      down.set(x, o.y + 25, z); ray.set(down, DOWN); ray.near = 0; ray.far = 40;
      const tops = [];
      for (const m of meshes) { try { ray.set(down, DOWN); ray.near = 0; ray.far = 40; m.raycast(ray, tops); } catch (e) { /* 形の無い板は飛ばす */ } yield; }
      const top = tops.length ? Math.max(...tops.map((t) => t.point.y)) : g;
      const h = Math.max(0.2, Math.min(12, top - g - s * 0.2));
      // 大きな一枚の火は遠目に黄色い塊になった。棟に沿って小さな火を二つ並べ、炎の舌の形が読めるようにする。
      for (const k of [-1, 1]) W.addFire(x - d.z * k * s * 0.45, z + d.x * k * s * 0.45, { size: s * 0.5, h: h + (k > 0 ? 0.15 : 0), blackSmoke: true, smoke: k < 0 });
      W.addSmokeColumn?.(x, g + h + s * 1.6, z, { size: 4, black: true });
    }
    })();
    const step = () => {
      if (rt.over) return;
      const t0 = performance.now();
      while (performance.now() - t0 < 8) if (job.next().done) return;
      rt.after(0, step);
    };
    step();
  };
  yield 1; rt.after(24.9, burnShow);
  rt.after(0, () => {
    for (const u of rt.army.units) if (u.team === 0 && !u.isStruct && !u.isPlayer) u.nanori = `味方。織田が家来、${u.name || '上様を守る'}！`;
  });
}

// 空中に炎だけを置かず、共有の鉄籠と三本脚で支える。設営時だけ作る。
function honnoTorch(rt, x, z, size = 0.7) {
  rt.scene.add(kagaribi(rt.world, x, z));
  return rt.world.addFire(x, z, { torch: true, h: 1.35, size });
}

// 三つの持ち場で侍を押し返す。外の備えから人数を引き、道の口から踏み込ませる。
function samuraiStand(rt, n, path) {
  const F = rt.flags;
  const g = akechi(rt, ['表門へ踏み込む侍', '本堂へ踏み込む侍', '最後の間へ踏み込む侍'][n - 1], path,
    [uS(3), uA(3)], { entered: true, player: true, dmg: 1.1 });
  if (!g) return;
  g.honnoStand = n;
  F.stand = g;
  rt.bark(['一の守り。門の侍を押し返せ！', '二の守り。本堂の侍を押し返せ！', '三の守り。最後の間へ通すな！'][n - 1], true);
}

// 燃える棟の上に、屋根の棟に沿った大きな炎と煙の柱（world.addBlaze）。一棟に一度だけ。
function blaze(rt, id) {
  const F = rt.flags, r = F.T?.G.byId[id];
  if (!r || r.state !== 1 || (F.blazes ||= {})[id]) return;
  // 遠い延焼は共通の炎を使い、近い棟の追加の火も六棟までにする。
  if (r.x < -80 || (F.blazeCount || 0) >= 6) return;
  F.blazeCount = (F.blazeCount || 0) + 1;
  // 御殿は共通の上限の三つ、ほかの棟は二つの屋根の火。黒煙も共通の火と一緒に消す。
  // 本堂と御殿は屋根いっぱいの大きな炎（kaito 12/28 の手本：瓦屋根から噴き上がる火と黒煙）
  const big = id === 'goten' || id === 'hondo';
  const roofCount = big ? 3 : 2, w = r.w || 8, d = r.d || 6;
  const b = F.blazes[id] = rt.world.addBlaze(r.x, r.z, { w, d, h: r.top || 4, rot: r.rot || 0, n: roofCount, ...(big ? { size: Math.min(7, 3 + Math.sqrt(w * d) * 0.2) } : {}) });
  // 共通の屋根の火と、下の柱の火だけを残す。側面の大きな炎も戸口を覆うので除く。
  // addBlaze の最後の一つだけが戸口の炎。全部取り除くと屋根の火まで消えてしまう。
  rt.world.removeFire(b.fires.pop());
  // 屋根の上だけでなく、軒下の柱にも火を置く。室内から炎・煙・火の粉が見える高さ。
  const geo = F.charGeo ||= new THREE.BoxGeometry(0.18, 2.8, 0.18);
  // 火元の足元は七角の焼け跡と明るい縁。煙の中でも形で位置を読める。
  // 同じ形と材質を使い回し、熱・当たり・炎の大きさは変えない。
  const emberGeo = F.emberGeo ||= new THREE.RingGeometry(.42, .64, 7);
  const emberMat = F.emberMat ||= new THREE.MeshBasicMaterial({ color: 0xffda8b, side: THREE.DoubleSide });
  const scorchGeo = F.scorchGeo ||= new THREE.CircleGeometry(.64, 7);
  const scorchMat = F.scorchMat ||= new THREE.MeshBasicMaterial({ color: 0x1a100b, side: THREE.DoubleSide });
  const mat = F.charMat ||= new THREE.MeshStandardMaterial({ color: 0x281d16, emissive: 0x752607, emissiveIntensity: 0.12, roughness: 1 });
  const ca = Math.cos(r.rot || 0), sa = Math.sin(r.rot || 0);
  for (const side of [-1, 1]) {
    const lx = r.w >= r.d ? side * Math.min(r.w / 2 - 0.3, 8) : r.w / 2 - 0.2;
    const lz = r.w >= r.d ? r.d / 2 - 0.2 : side * Math.min(r.d / 2 - 0.3, 8);
    const x = r.x + lx * ca + lz * sa, z = r.z - lx * sa + lz * ca;
    const post = new THREE.Mesh(geo, mat); post.position.set(x, rt.world.heightAt(x, z) + 1.4, z); rt.scene.add(post); (b.posts ||= []).push(post);
    for (const [geometry, material, lift] of [[scorchGeo, scorchMat, .025], [emberGeo, emberMat, .03]]) {
      const mark = new THREE.Mesh(geometry, material);
      mark.rotation.x = -Math.PI / 2; mark.position.set(x, (r.y0 ?? rt.world.heightAt(x, z)) + lift, z);
      rt.scene.add(mark); b.posts.push(mark);
    }
    // 戸口の高さを越える炎の幕にせず、柱に沿う小さな火にする。延焼と熱の判定は変えない。
    b.fires.push(rt.world.addFire(x, z, { size: 0.9, h: 0.35 }));
  }
  // 11/17 kaito（K352）「室内が火に囲まれる感じが無い・火が天井にしか無い」：最後の御殿だけ、部屋の四隅の内側（戸口から離れた隅）にも腰の高さを越える火を立てる
  if (id === 'goten') for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const lx = sx * Math.max(0, (r.w || 8) / 2 - 1.1), lz = sz * Math.max(0, (r.d || 6) / 2 - 1.1);
    const x = r.x + lx * ca + lz * sa, z = r.z - lx * sa + lz * ca;
    const lift = r.y0 != null ? Math.max(0, r.y0 - rt.world.heightAt(x, z)) : 0;   // 床の上に立てる（地面の高さだと床下に埋まる）
    b.fires.push(rt.world.addFire(x, z, { size: 1.5, h: lift + 0.3 }));
  }
  const stop = b.stop;
  b.stop = () => { stop(); F.blazeCount--; for (const post of b.posts || []) rt.scene.remove(post); };
}
// 12/15 kaito の本能寺の手本の写真（docs 外・reports/ref_honnoji_1215）：夜明け前の青い暗がりで始まり、火が回るほど燃える本堂の橙の逆光と煙の茶に寄る。
//   鬨の声の後だけ、火の段（fireSt 0〜5）に合わせて空の光・地の照り返し・低い日・霧の色をゆっくり移す（明るさの強さは変えない・形も兵も足さない）。?hg1215=0 で前
const HG1215 = typeof location === 'undefined' || !/[?&]hg1215=0(&|$)/.test(location.search);
const HG_C = { a: new THREE.Color(), b: new THREE.Color() };
function honnoGrade(rt, dt) {
  const F = rt.flags, W = rt.world;
  if (!HG1215 || F.honnoShoutT == null || !W.hemi || !W.sun || F.k15stage === 'nijo' || F.hp >= 9) return;
  const want = Math.min(1, (F.fireSt || 0) / 5), k0 = F._hgK ?? 0;
  const k = F._hgK = k0 + Math.max(-dt * 0.08, Math.min(dt * 0.08, want - k0));
  honnoGradeAt(W, k);
}
// もしも編の本能寺（b_if06_honnoji.js）も同じ色の移ろいを使う（k＝0 青い暗がり〜1 燃える本堂）
export function honnoGradeAt(W, k) {
  if (!HG1215 || !W.hemi || !W.sun) return;
  const c = HG_C.b;
  W.hemi.color.set(0x7c8ab2).lerp(c.set(0x6a6c88), k);
  W.hemi.groundColor.set(0x3c3648).lerp(c.set(0xb05e2a), k);
  W.sun.color.set(0xaab8da).lerp(c.set(0xffa25e), k);
  W.scene.fog.color.set(0x414a66).lerp(c.set(0x5e4334), k * 0.85);
}
// 赤い光は火元に置く。壁の向こうで遊ぶ人の頭に明かりを付けない。
function templeGlow(rt) {
  const F = rt.flags, p = rt.player.u.pos, L = F.fireGlow;
  // 火の段が進むほど、大屋根の瓦が炎に照らされて赤く浮く（kaito 12/28 の手本）
  const rm = F.T?.roofMat;
  if (rm) { const want = Math.min(1, (F.fireSt || 0) * 0.22) * (0.9 + Math.sin(rt.t * 7.3) * 0.06 + Math.sin(rt.t * 13.1) * 0.04); rm.emissiveIntensity += (want - rm.emissiveIntensity) * 0.2; }
  if (!L) return;
  let first = null, second = null, d1 = 18 * 18, d2 = d1;
  for (const q of F.lamps) {
    const burnt = F.T.G.byId[q.id]?.state === 2;
    if (q.fixture) q.fixture.visible = !burnt;
    if (burnt) continue;
    const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
    if (d < d1) { second = first; d2 = d1; first = q; d1 = d; }
    else if (d < d2) { second = q; d2 = d; }
  }
  const a = F.lampLights[0], b = F.lampLights[1];
  a.intensity = first ? 4.4 : 0; b.intensity = second ? 3.2 : 0;
  if (first) a.position.set(first.x, first.y, first.z);
  if (second) b.position.set(second.x, second.y, second.z);
  let fire = null, near = 24 * 24;
  for (const f of rt.world.fires) {
    if (f.torch || !inTera(f.x, f.z, 1)) continue;
    const d = (f.x - p.x) ** 2 + (f.z - p.z) ** 2;
    if (d < near) { near = d; fire = f; }
  }
  if (!fire) { L.intensity = 0; return; }
  L.position.set(fire.x, fire.base + 0.8, fire.z);
  const sway = SETTINGS.reduceMotion ? 1 : 0.9 + 0.1 * Math.sin(rt.t * 2);
  L.intensity = Math.min(4.5, 1.5 + fire.size) * sway;
}
function gateBlaze(rt) {
  const F = rt.flags, g = GATES.main;
  if (F.gateBlaze) return;
  F.gateBlaze = true;
  // 門の内側の柱に火を見せ、通る口の中央は空ける。
  for (const z of [g.z - g.w / 2, g.z + g.w / 2]) rt.world.addFire(g.x - 0.4, z, { size: 2, h: 0.4 });
}
// 火の段（1〜6）
function fireStage(rt, n) {
  const F = rt.flags, T = F.T, W = rt.world;
  if ((F.fireSt || 0) >= n) return;
  F.fireSt = n;
  const ig = (id, why) => T.fire.ignite(id, why);
  if (n === 1) { ig('soboN', '出火の原因は不明'); rt.bark('表の宿坊から火が出た！', true); }
  if (n === 2) { ig('kairo1', '宿坊からの延焼'); ig('kairo2', '回廊からの延焼'); F.smoke = 1; rt.bark('火が回廊へ移った', true); rt.after(8, () => { if (!F.ending && F.hp === 4) rt.bark('回廊は熱い！　立ち止まらず、本堂へ退け', true); }); }
  if (n === 3) { ig('kuri', '回廊からの延焼'); F.smoke = 1; W.distMul = F.dm0 * 0.7; rt.bark('煙が境内に広がる。遠くが見えぬ'); }
  if (n === 4) {
    if (F.arrowBlaze) { F.arrowBlaze.stop(); F.arrowBlaze = null; } // 火矢の見た目の火は、本当の延焼の火に替える
    if (F.arrowVolley) { F.arrowVolley.stop(); F.arrowVolley = null; }
    W.addFire(-50.6, 81.7, { size: 1.2, h: 0.2 }); ig('hondo', '延焼'); ig('kairo2'); ig('shukuboA');
    W.addSmokeColumn(-53, 6, 89, { size: 1.6 });
    rt.bark('本堂に火が回った！　宿坊も燃えている', true);
  }
  if (n === 5) { F.smoke = 2; W.distMul = F.dm0 * 0.42; rt.bark('煙で、敵と味方の見分けがつかぬ'); }
  if (n === 6) {
    // 御殿の東の広間に火が入る：広間は熱で入れず、守る所は控えの間と居室だけになる
    F.heatZone = { x0: -57, x1: -49, z0: 83.2, z1: 95 };
    // 小さな出火から広間全体が熱くなるまで、下知を読み、襖の口まで退く間を残す。
    // 火の中へ戻れない判定と案内は、出火した瞬間から有効にする。
    F.heatAt = rt.t + 8;
    for (const [x, z] of [[-53, 86], [-51, 92], [-55, 93]]) W.addFire(x, z, { size: 1.6, h: 0.3, ceil: 3.2 });   // 11/21 K365 k365-cloud-33：広間の天井（3.2m）の下を煙が這う
    // 火は広間の柱に置く。退くよう命じる北の廊下には置かない。
    for (const z of [84, 94]) W.addFire(-50, z, { size: 1.5, h: 0.2, ceil: 3.2 });
    W.addSmokeColumn(-60, 3, 82, { size: 2.2 });
    W.addSmokeColumn(-53, 6, 89, { size: 2.5 });
    honnoFallenBeams(rt);
    // 広間の中から控えの間へ出る口は残す。再入場は道案内の熱の判定で避ける。
    if (F.hp === 7 && F.guardGuide) {
      guardGuide(rt);
      // 直線の距離でなく、襖と廊下を通る道の長さに合わせる。待ちを延ばすのは出火時の一度だけ。
      if (Number.isFinite(F.guardDistance)) F.heatAt = rt.t + Math.min(12, Math.max(8, F.guardDistance / 2 + 2));
      rt.obj('main', '広間を出よ。控えの間で上様を守れ', 'main', true);
      rt.marker('next', () => F.guardDirect && F.guardDistance < 2 ? null : F.guardGuide, '控えの間へ退く道',
        { h: 3, guidePriority: 200, guideAlways: true, alwaysDistance: true, routeDistance: () => F.guardDistance });
    }
    rt.bark('広間に火が入った！　控えの間まで退け', true);
  }
}
// 12/16 Kaito（kaito 12/16 の手本の写真 honnoji_nobunaga_1216_187：燃える堂の内に、焼けて落ちた梁が斜めに倒れ、その上を炎が這う）：
//   広間に火が入った時（fireStage 6・熱で入れない広間の内）に、天井から落ちた梁を二本斜めに置き、梁の上に火を足す。
//   箱二つと材質一つ（燃え焦げの黒）を一度だけ作る。当たりは持たせない（広間は熱で入れない所）。?k1216beam=0 で前
function honnoFallenBeams(rt) {
  if (typeof location !== 'undefined' && /[?&]k1216beam=0\b/.test(location.search)) return;
  const F = rt.flags, W = rt.world;
  if (F.fallenBeams) return;
  try {
    const mat = new THREE.MeshStandardMaterial({ color: 0x1c140e, roughness: 0.95, emissive: 0x3a1204, emissiveIntensity: 0.6 });
    const geo = new THREE.BoxGeometry(0.24, 0.26, 6.2);
    const grp = new THREE.Group();
    for (const [x, z, ry, tilt] of [[-54, 88.5, 0.5, 0.42], [-52, 91.5, -0.9, 0.3]]) {
      const m = new THREE.Mesh(geo, mat), g0 = W.heightAt(x, z);
      m.position.set(x, g0 + 1.3, z); m.rotation.set(tilt, ry, 0.08); m.castShadow = false; m.receiveShadow = false;
      grp.add(m);
      W.addFire(x + Math.sin(ry) * 1.2, z + Math.cos(ry) * 1.2, { size: 1.0, h: 0.9, ceil: 3.2 });
    }
    rt.scene.add(grp); F.fallenBeams = grp;
  } catch (e) { console.warn('本能寺 落ちた梁', e); }
}
function teleport(rt, x, z) {
  // K667：遠い移しは勝手にせず、書いたボタンを押した時だけ（近ければ今まで通り）
  askThen(rt, x, z, '二条御所へ向かう', () => teleportNow(rt, x, z), { must: true });
}
function teleportNow(rt, x, z) {
  const P = rt.player.u, W = rt.world, lim = W.def.moveLim || 176;
  const arrival = { x, y: W.heightAt(x, z), z }, occupied = [arrival];
  const spots = [];
  // 供が多い時も御所の奥へ横に広げ続けず、西門から通れる庭へ収める。
  // 幕替えの一度だけ調べる。建物・築地の向こうや同じ足元へ置かない。
  for (let px = NIJO.x - NIJO.h + 1.5; px < NIJO.x + NIJO.h - 1; px += 1.5)
    for (let pz = NIJO.z - NIJO.h + 1.5; pz < NIJO.z + NIJO.h - 1; pz += 1.5)
      spots.push({ x: px, z: pz });
  spots.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  const clear = (px, pz) => Math.abs(px) < lim - 2 && Math.abs(pz) < lim - 2 &&
    Math.abs(px - NIJO.x) < NIJO.h - 1 && Math.abs(pz - NIJO.z) < NIJO.h - 1 &&
    !occupied.some((p) => Math.hypot(p.x - px, p.z - pz) < 1.4) && patrolClear(rt, px, pz, arrival);
  // 幕の切替では、寺に残った供の離れ幅を持ち越さない。
  // 同じ距離を足すだけでは二条の外へ飛び、古い道や下知で寺へ戻っていた。
  const place = (u, px, pz) => {
    if (u !== P) {
      if (!clear(px, pz)) {
        const spot = spots.find((p) => clear(p.x, p.z));
        if (!spot) throw new Error('二条御所の到着地点に供の立つ場所がない');
        px = spot.x; pz = spot.z;
      }
      occupied.push({ x: px, z: pz });
    }
    u.pos.set(px, W.heightAt(px, pz), pz);
    u.mesh?.position.copy(u.pos);
    // 11/28 クラウド 本能寺の持ち主（act bot 1114 の★：901秒 二条へ移る時、供の侍が寺 (-84,94) から御所 (37,-54) へ「一息で飛んだ」）：
    //   本人がボタンを押して十町先へ移る幕替えの一度だけの置き直し。供にも筋書きの移しの印を付ける（本人は warpOk）
    u._cpx = undefined;   // 押し戻しの前の位置も捨てる（古い位置へ引き戻さない）
    if (u !== P) u.warpedOnce = true; else rt.warpOk = true;
    u.moveTo = null; u.target = null;
    if (u.vel) u.vel.x = u.vel.z = 0;
  };
  const placed = new Set([P]);
  let k = 0;
  for (const g of rt.squadGroups || []) {
    const ax = x + 3 + k * 1.5, az = z;
    let i = 0;
    for (const u of g.units) if (u.alive && !placed.has(u)) {
      place(u, ax + Math.floor(i / 3) * 1.5, az + (i % 3 - 1) * 1.5);
      placed.add(u); i++;
    }
    const lead = g.units.find((u) => u.alive && u !== P);
    if (g.anchor) { g.anchor.x = lead?.pos.x ?? x; g.anchor.z = lead?.pos.z ?? z; }
    g.order = 'follow'; g.dest = null; g.path = null; g.pathIdx = 0;
    g.onArrive = null; g.focus = null; g.pending = null;
    // 三人ずつの列が占める奥行きと、一列分の間を取る。
    // 隊ごとに三歩だけずらすと、十人の隊同士で四人が同じ所へ重なっていた。
    k += Math.ceil(i / 3) + 1;
  }
  let i = 0;
  for (const u of rt.tomoUnits || []) if (u.alive && !placed.has(u)) {
    place(u, x + 1.5, z + (++i % 2 ? -1 : 1) * Math.ceil(i / 2) * 1.5);
    placed.add(u);
  }
  place(P, x, z);
}

function honnoReturnLabel(rt) {
  switch (rt.flags.hp) {
    case 3: return '門の内で上様と合流';
    case 4:
    case 5: return '本堂の口で上様と合流';
    case 6:
    case 7: return '御殿で上様と合流';
    default: return '表門の内で上様と合流';
  }
}

// ---- 稲生の水準（reports/inou-standard.md 10/25）：右上は任務の一行・行き先はピン一本・敵は頭上の▼・寄せの頭は大きな▼ ----
// 守る段（表門・本堂・御殿・二条の西の門）は、近い敵がいれば一番近い一人へピンと▼。いなければ持ち場へピン。
// 退く段（本堂へ・御殿へ・裏門へ・北の口へ）は、今まで通りの道の印（戸口と曲がり角）を使う。
// 二条の守り：持ち場で支える秒と、退く下知までの秒（戦全体を四〜七分に収める）。
const HOLD_NEED = 24, HOLD_END = 40;   // 御所の門は四十秒（囲まれて倒れる前に北の口へ。11/1 京の町を抜ける段と使者の家を足したので縮める）
function nearPathEnd(pos, path) {
  if (!path) return false;
  for (let i = Math.max(0, path.length - 7); i < path.length; i++) {
    const q = path[i];
    if (Math.hypot(pos.x - q[0], pos.z - q[1]) < 4) return true;
  }
  return false;
}
const HON_DEFEND = new Set([2, 3, 5, 7]);
const honDefending = (rt) => !rt.G.lord && !rt.flags.k15on && !rt.flags.ending && !rt.over && (rt.flags.step === 4 || rt.flags.step < 3 && HON_DEFEND.has(rt.flags.hp));
const honFoeOk = (u) => !!u?.alive && !u.gone && !u.dying && !u.downed && !u.woundOut && !u.fleeing && !u.noTarget && !u.isStruct && !u.civ;
// 一番近い残りの敵（同じ床・壁の向こうでない者）。四分の一秒に一度だけ選び直す。
function honFoe(rt) {
  const F = rt.flags;
  if (!honDefending(rt)) return (F.honFoe = null);
  if (rt.t < (F.honFoeAt || 0) && (F.honFoe === null || honFoeOk(F.honFoe))) return F.honFoe;
  F.honFoeAt = rt.t + .25;
  const me = rt.player.u;
  const reach = rt.player.inRange && rt.player.rangeCueTarget;
  // 間合いの相手を優先する時も、襖の陰や別の床の敵へ印を渡さない。
  if (honFoeOk(reach) && reach.team !== me.team && Math.abs(reach.pos.y - me.pos.y) < 3 &&
      !rt.army.wallBetween(me.pos, me.team, reach.pos) &&
      !cameraWallBlocked(rt, me.pos, reach.pos, me.pos.y + 1.6, reach.pos.y + 2.1)) return (F.honFoe = reach);
  const u = rt.army.nearestEnemy(me, 14, (o) => honFoeOk(o) && Math.abs(o.pos.y - me.pos.y) < 3 &&
    !rt.army.wallBetween(me.pos, me.team, o.pos) &&
    !cameraWallBlocked(rt, me.pos, o.pos, me.pos.y + 1.6, o.pos.y + 2.1));
  // 11/10 関所3：襖・板壁の陰の敵は頭上の▼が出ない（goal_sign の見通し）。その敵を的にすると印が一つも無くなった
  //   （北の間へ迷い出て二十秒ピン無し）。見えない敵は外し、持ち場・道の印へ任せる。
  // 選んだ後で隠れた一人を捨てると、その奥に見える敵がいても印が持ち場へ戻る。
  // 見通せる者だけを候補にして、次に近い寄せ手へ印を渡す。
  return (F.honFoe = u);
}
// 守る段の持ち場（ピンを刺したまま、味方がそこに集まる所）。道の途中なら道の印に任せる。
function honPost(rt) {
  const F = rt.flags;
  if (F.step === 4) return F.nPost || null;
  if (F.hp === 3 && !(F.patrolDistance > 10)) return PT.gateIn;
  return null;
}

// 手前を抜く見通しは、屋根の下（回廊・堂の中）にいる時だけ使う。
// 庭でも十八歩先まで抜いていたので、表庭から見ると宿坊の壁と屋根が消え、畳だけが緑の板のように浮いた（10/28）。
function honnoNearFade(rt) {
  const T = rt.flags.T, p = rt.player?.u?.pos;
  if (!T?.sightRoofs || !p) return;
  let under = false;
  for (const roof of T.sightRoofs) {
    const r = roof.rec;
    if (r.honnoRubble) continue;
    const dx = p.x - r.x, dz = p.z - r.z;
    const x = dx * roof.cs - dz * roof.sn, z = dx * roof.sn + dz * roof.cs;
    if (Math.abs(x) < roof.w + 1.5 && Math.abs(z) < roof.d + 1.5) { under = true; break; }
  }
  rt.def.nearFade = under;
}

let honnoLive = null;
// 11/6 fix61（kaito 九1・十1・三1）：右上は目標①〜⑤を最初から全部並べ、済んだ物に印。途中で言い替えない。
//   並びは信長公記の順（表門→本堂→御殿→二条御所→京の外れ）。「敵を八人討つ」のような数の目標は置かない。
//   段の長さは史実の流れで決まるので、目標ごとの時切れの ✕ は付けない（sec 900）。
// 12/12 クラウド本能寺の持ち主（重さ・引っかかりゼロ）：二条の門の段の始め（arrive）に、隣の屋敷・御所を囲む大軍の絵・桔梗と永楽銭の幟・馬つなぎと馬四頭を
//   一コマで組み 34ms（_f19 835.9秒）。二条へ走る三秒の暗転の間に二つに分けて先に組む（形・置き場・数は同じ）。?k1212np=0 で前（arrive で組む）
const K1212NP = !(typeof location !== 'undefined' && /[?&]k1212np=0(&|$)/.test(location.search));
function nijoProps(rt, part) {
  const F = rt.flags, done = (F._nijoProps ||= [false, false]);
  if (done[part]) return;
  done[part] = true;
  if (part === 0) {
    const rx = NIJO_GATE.x - 12, rz = NIJO.z - 12, ry = rt.world.heightAt(rx, rz) + 4.4;
    hut(rt.world, rx, rz, 8, 10, 0, { h: 3 });
    addDeck({ x0: rx - 1, x1: rx + 1, z0: rz - 4, z1: rz + 4, y: ry, name: '隣の屋敷の屋根' });
    F.nHost = rt.world.addDistantArmy({ x: 26, z: -57, w: 12, d: 48, count: 150,   // 御所を囲む明智勢は数千、守る信忠の手は五百ほど（約十対一）
      facing: Math.PI / 2, team: 1, mon: 'akechi', flag: 'akechi', kind: 'mixed' });
    F.nHost.army.noWake = true;
    // 11/18 クラウドし（K295 図鑑「二条御所：明智の大軍に囲まれ鉄砲と弓で攻められる」・本能寺と同じ水色の桔梗の旗）：門の前を埋める大軍の後ろに、
    //   桔梗の幟を四本（門の道 z±3 と隣の屋敷 z-71〜-61 を避け、寄せる兵の湧く x24〜30 より後ろの x17）。当たりは無い飾り
    for (const z of [-49, -43, -37, -31]) rt.scene.add(nobori(rt.world, 17 - (z % 2), z, 'akechi', 6.5));
  } else {
    {
      const post = umatsunagi(rt.world, 34, -73, Math.PI / 2, 7.5);
      rt.scene.add(post);
      for (let i = 0; i < 4; i++) {
        const h = buildHorse(horseStyleFor(19 + i * 11, 1, 'oda')), z = -76.3 + i * 2.1;
        h.position.set(35.5, rt.world.heightAt(35.5, z), z); h.rotation.set(0, -Math.PI / 2, 0);   // 首を西の縄へ
        rt.scene.add(h);
      }
      rt.scene.add(nobori(rt.world, 33, -63, 'eiraku', 6), nobori(rt.world, 33, -45, 'eiraku', 6));
    }
  }
}
const HONNO_ORDER = ['brief', 'alarm', 'gate', 'hondo', 'kyoto', 'move', 'goten', 'end1', 'nijo', 'defend', 'escape', 'shisha', 'end'];
const honnoPast = (rt, phase) => HONNO_ORDER.indexOf(rt.flags.failedPhase ?? rt.phase) >= HONNO_ORDER.indexOf(phase);
const honnoWon = (rt) => rt.tracker?.main === true;
const K0102HF = !/[?&]k0102hf=0(&|$)/.test(globalThis.location?.search || '');
const HONNO_GOALS = [
  ['閉じた表門を、門の口で明智勢から守る', '表門', 'hondo'],
  ['本堂の口で上様を守る', '本堂', 'move'],
  ['渡り廊下を抜け、御殿の最後の間を守る', '御殿', 'end1'],
  ['二条御所の西の門を守る', '二条御所の西の門', 'escape'],
  ['京の外れの木戸まで逃げ、使者の家へ知らせる', '使者の家', null],
];
const HONNO_BOARD_CSS = `
html:root body #hud#hud#hud.honno-goals #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud.honno-goals #armybar .clock { visibility:hidden !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.honno-goals #armybar { visibility:hidden !important; }
html:root body #hud#hud#hud.honno-goals #h-prog#h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.honno-goals #h-prog#h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.honno-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;
}
html:root body #hud#hud#hud.honno-goals #h-prog#h-prog.goal-mode .pg-goals li { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.honno-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud.honno-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
html:root body #hud#hud#hud.honno-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.honno-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.honno-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3 b, li em) { display:none !important; }
#hud.honno-goals.ending #h-prog.goal-mode { display:none !important; }
html:root body #hud#hud#hud.honno-goals.honno-quiet #armybar { display:none !important; }
/* 12/09 クラウドし（根5）：静かな間も箱の札にした。箱の中の人数の棒（battle-order の #armybar#armybar）より強く隠す */
html:root body #hud#hud#hud#hud.battle-order.honno-goals.honno-quiet #h-prog#h-prog #armybar#armybar#armybar { display:none !important; }`;
// 共通の任務札は一行のまま（missionSingleLine）にし、その後に目標の札を重ねる（有岡・森部と同じ作り）
function honnoGoalBoard(rt) {
  const hud = rt.hud;
  if (!hud?.root || typeof document === 'undefined') return;
  hud.root.classList.add('honno-goals');
  rt.def.goalsHeadOnly = F72LEAK ? HONNO_HEAD_ONLY : (r) => r.flags.k15stage === 'zenya' || r.flags.k15stage === 'shizuka';   // 12/23 F72（?f72leak=1）：戦の定めは頁を閉じるまで残るので、この関数の入れ物（rt・hud）ごと前の戦を掴んでいた。同じ答えの外の関数にする
  const style = document.createElement('style');
  style.textContent = HONNO_BOARD_CSS;
  document.head.appendChild(style);
  const progress = hud.progress;
  hud.progress = function (battle) {
    const out = progress.call(this, battle);
    // 11/19 クラウドし（前夜の要件1・22）：前夜の茶席と静かな本能寺の間は、まだ誰も翌朝を知らない。
    //   右上に「表門を閉め、明智勢を防ぐ」と「敵 一万二千九百」を出すと謀反を先に明かすので、目標の札と両軍の人数を隠し、その段の任務の一行だけにする
    const quiet = rt.flags.k15stage === 'zenya' || rt.flags.k15stage === 'shizuka';
    this.root?.classList.toggle('honno-quiet', quiet && !rt.over);
    // 12/09 クラウドし（根5・okashii_1000 の793）：静かな間も札の形は箱のまま、行はその段の一行だけ（人数は honno-quiet で隠す・?k5keep=0 で前の帯）
    if (quiet) { if (!/[?&]k5keep=0/.test(location.search)) { if (battle === rt && this.prog) goalsTick(this.prog, rt, null, true); } else this.prog?.classList.remove('goal-mode'); return out; }
    if (battle === rt && this.prog && !rt.over) {
      const def = rt.def, one = def.missionSingleLine;
      def.missionSingleLine = false;
      try { goalsTick(this.prog, rt); } finally { def.missionSingleLine = one; }
    }
    return out;
  };
  const dispose = rt.dispose;
  rt.dispose = function (...args) {
    hud.progress = progress;
    if (hud.prog) hud.prog.classList.remove('goal-mode');
    hud.root.classList.remove('honno-goals', 'honno-quiet'); style.remove();
    return dispose.apply(this, args);
  };
}
// 11/19 クラウドさ（要件書 honnoji_spec_1109 の CP2〜CP3・台帳 149 の【難】）：寺の中の途中の保存。前は寺の中（段0）で倒れると最初からだった。
//   表門の守り（gate）・本堂（hondo）・御殿の最後の間（goten）の始まりを区切りにし、続ける時は前の段の関数を音もなく順に流して作り直す。
//   挟みの段（静かな本能寺・表庭・縁・回廊）は済んだ事にして流す。挟みの段の最中（F.k15stage）は書かない（続けた時に挟みの段で止まるため）。
//   二条御所より後（段3〜）から続ける時は、前のとおり寺を流さない。
const TERA_CP = ['gate', 'hondo', 'goten'];
function teraPlace(rt, x, z, nb) {
  const put = (u, px, pz) => { if (!u?.alive) return; u.pos.set(px, groundAt(rt.world, px, pz, u.pos.y), pz); u.mesh?.position.copy(u.pos); u.moveTo = null; u.target = null; };
  const u = rt.player.u, dx = x - u.pos.x, dz = z - u.pos.z;
  for (const q of rt.army.units) if (q.alive && !q.isPlayer && (q.group?.isPlayerSquad || (rt.tomoUnits || []).includes(q))) put(q, q.pos.x + dx, q.pos.z + dz);
  put(u, x, z);
  if (nb) put(rt.flags.nb, nb.x, nb.z);
}
function teraResume(def, rt, ph) {
  const cp = readCheckpoint();
  if (cp && typeof cp.step === 'number') return;   // 二条御所より後から続ける時は寺を流さない
  const F = rt.flags;
  if (ph === 'gate') {
    // 静かな本能寺（shizuka.js）の済みの所と同じ：近臣を戸口の守りに戻し、元の p1 から流す
    for (const g of F.templeCourtiers || []) { g.order = 'hold'; g.interiorHold = true; g.noAI = true; g.noPursue = true; g.aggro = 6; g.noLone = true; for (const u of g.units) u.noTarget = false; }
    F.shizukaDone = true; F.k15on = false; F.k15stage = null; F.k15at = null; rt.unmark('k15');
    def.p1(rt); def.p2(rt);
    // 保存の時に表門が閉まっていれば（閉めた者の印 gateClosedByMe が残る）、閉めてから門の守りへ。褒めの声は出さない
    if (cp?.flags && 'gateClosedByMe' in cp.flags) closeGate(rt, 'ban');
    def.p3(rt);
    teraPlace(rt, PT.gateIn.x - 2, PT.gateIn.z);
  } else if (ph === 'hondo') {
    F.gateHold = Math.max(F.gateHold || 0, 8); F.omoteDone = true; F.k15stage = null; F.k15on = false;
    def.gateDown(rt);
    teraPlace(rt, HONDO_IN.x + 2, HONDO_IN.z, { x: HONDO_IN.x, z: HONDO_IN.z });
  } else if (ph === 'en') {
    // 11/19 クラウドし（要件書 honnoji_spec_1109 CP3 信長負傷）：縁の段（上様が弓に肘を射られる）の始まりから。本堂の段は前の 'hondo' で作り直してある。
    //   御殿から続ける時は、ここを素通りする（縁の場面を始めると御殿の前に残るため）
    if (cp?.step !== 'tera-en') return;
    F.k15stage = null; F.k15on = false; F.enDone = false;
    teraPlace(rt, HONDO_IN.x + 2, HONDO_IN.z, { x: HONDO_IN.x, z: HONDO_IN.z });
    def.p5(rt);
  } else if (ph === 'goten') {
    F.k15stage = null; F.k15on = false; F.enDone = true; def.p5(rt);
    F.k15stage = null; F.k15on = false; F.kairoDone = true; def.p6(rt); def.p7(rt);
    teraPlace(rt, PT.hikae.x + 2.5, PT.hikae.z - 1.5, PT.hikae);
  }
}
// 控えの間の仕切りの戸口。本人と行き先が仕切りの両側（どちらも部屋の内）に分かれた時の寄り点を返す。そうでなければ null
const K0102HDW = !/[?&]k0102hd=0(&|$)/.test(globalThis.location?.search || '');
export function hikaeDoor(u, want, on = K0102HDW) {
  const p = u.pos, room = (z) => z > 83.3 && z < 94.2;
  if (!on || !room(p.z) || !room(want.z) || p.x < -65 || p.x > -49.2 || want.x < -65 || want.x > -49.2) return null;
  const east = p.x > -57;
  if (east === want.x > -57) return null;
  const q = u._hikaeDoor || (u._hikaeDoor = { x: 0, z: 89, botRadius: 0.5 });
  const lined = Math.abs(p.z - 89) < 0.45;
  q.x = east ? (lined ? -58.4 : -56) : (lined ? -55.6 : -58);
  return q;
}
const honnoji = {
  // 12/25 1.14 の実機の通し（iPhone 16 Pro・高）：頁を開いて約 450 秒、本堂の段の入り（戦の 344 秒）で WebContent が落ちた。
  //   表門の守りの段の入り（頁で約 280 秒）で一度読み直し、本堂の段を新しい頁で始める（main.js __cpStepHook・?k1225hr=0 で前の 720 秒）
  stepReloadSec: 200,
  // 12/12 クラウド 本能寺の持ち主：本人が寄る御殿の西の棟・厩の脇・表の宿坊の中を読み込みの間に組む（naka.js nakaPrepare・?nonakapre で前）
  // 12/12 22:50 UTC 同じ持ち主：終局の道でも本人が寄るたびに一棟ずつ組み一コマ 30〜60ms（_f19 の写し 624.7秒 物置・796.7秒 飼葉と馬具の蔵・797〜815秒 西の僧坊四棟）→その六棟も読み込みの間に（?k1212np2=0 で前）
  nakaPre: [[-58, 89], [-57, 72], [-42, 58], ...(/[?&]k1212np2=0(&|$)/.test(globalThis.location?.search || '') ? [] : [[-74, 44], [-100, 97], [-112, 88], [-143, 88], [-138, 60], [-138, 46]])],
  // 11/19 係（天王寺レベルの軍勢）：パソコンは四方の通りの明智の布陣の表（fujin_layout.js）の分を上限に足す＝寺の内の新手・通りの立て直しの空きは前と同じ。携帯は今まで（既定 250）
  realCap: isTouch ? 250 : 250 + fujinRealN('honnoji'),
  goals5: (rt) => rt.G.lord
    ? (STAGES.honnoji || []).slice(0, 2).map(([text], k) => ({ kind: 'stage', k, text, sec: 900,
      check: (q) => (q.over && honnoWon(q)) || (stageNow(q)?.i ?? 0) > k }))
    : HONNO_GOALS.map(([text, noun0, after], k) => ({ kind: 'stage', k, text, sec: 900,
      // 寺を落ちる間（end1）の行き先は裏門。寺のすぐ外で「二条御所の西の門 35m」と出していた（11/6 critic60）
      get noun() { return k === 3 && honnoLive?.phase === 'end1' ? '裏門' : noun0; },
      // 段の名前だけで済ませず、それぞれの持ち場で実際に守った時間も照らす。
      // 終了段や再開時にも、まだ守っていない目標へ達成印を付けない。
      check: (q) => k === 4 ? honnoWon(q)
        // 11/20 cloud-05（act bot 3回とも最後に「知らせは託したが、守りを果たせなかった：表門を閉め…」で失敗）：門を八秒支えて表門が崩れた（gDown・
        //   gateDown は gateHold 8 を要る）後は、門の口で討った印（gateEngaged）が無くても①は果たした事にする（門の十二歩内で一人も討たずに支えた回が落ちていた）
        //   さらに表門の戸の印（gMain）は本人が門を押して閉めた時だけ立つ（K453 で門番の自動の閉門を止めた）。押さずに門の口を支えて崩れた回も①は果たした事に
        : honnoPast(q, after) && (k === 0 ? (!!q.flags.gMain && q.flags.gateEngaged === true || !!q.flags.gDown) && (q.flags.gateHold || 0) >= 8
          : k === 1 ? (q.flags.hondoHold || 0) >= 8
          // 11/20 本能寺の通し（K441）：end1 に入っても上様が奥の間へ入る前は済にしない（546秒で上様の見送りの前に『④二条御所の西の門』が今の札になっていた）
          : k === 2 ? (q.flags.lastHold || 0) >= 10 && (!!q.flags.nbDeathSaid || (q.flags.step || 0) > 0)
          : q.flags.nEngaged === true && (q.flags.nHold || 0) >= HOLD_NEED),
      // 1/02 クラウド 本能寺の持ち主（RS0102-ME1・自動の目 338〜400 秒：札は「御殿の奥」なのに右上は②本堂の口のまま）：本堂の守りの八秒（hondoHold）は段5（hp 5）の中でしか
      //   数えず、七十二秒の刻限で段6（御殿へ退く）へ進むと、もう増えない。それでも②を今の行に残していたので、右上が本堂のまま御殿・二条まで遅れた。
      //   段6に入った時に八秒に届いていなければ、②を果たせなかった行（✕）にして右上を今の段へ進める（星と最後の決着＝win の unmet は今まで通り）。?k0102hf=0 で前
      fail: k === 1 && K0102HF ? (q) => (q.flags.hp || 0) >= 6 && (q.flags.hondoHold || 0) < 8 : undefined })),
  cameraVolumeView: true,
  // 戦の途中の保存（battle_checkpoint.js・K211 kaito「20〜30分の戦で途中が全部消えるのは最悪」）：寺（段0）を落ちた後は、
  //   二条御所（3）・西の門の守り（4）・京を落ちる（5）・使者の家（6）の始まりから続ける。寺の中は段0のまま（最初から）
  checkpointStep(rt) {
    const F = rt.flags;
    if (rt.G?.lord || F.step !== 0) return undefined;   // 寺を出た後と殿の版は段の番号（F.step）
    // 縁の段は始まりの二秒だけ書く（段の中ほどで書くと、続けた時に段の約束が早送りされる）。後の外陣（kyoto）の間も縁の始まりのまま
    if (F.k15stage === 'en' && !F.enDone && rt.t - (F.enAt ?? -1e9) < 2) return 'tera-en';
    return !F.k15stage && TERA_CP.includes(rt.phase) ? 'tera-' + rt.phase : undefined;
  },
  resumeSteps: [...['gate', 'hondo', 'en', 'goten'].map((ph) => ['tera-' + ph, function (rt) { teraResume(this, rt, ph); }]),
    [3, function (rt) { rt.flags.nTransition = true; this.toNijo(rt); }], [4, 'arrive'], [5, 'escape'],
    [6, function (rt) { rt.flags.tadaFallen = true; this.toShisha(rt); }]],
  // 続ける時の置き場：門の守りは門の内・落ちる段は御所の北の口の内・使者の家は京の外れの木戸を抜けた所
  resumeAt(rt, step) {
    if (typeof step === 'string') return null;   // 寺の中は teraResume で床の上へ置いた
    if (step === 3 || step === 4) return { x: NIJO_GATE.x + 5, z: NIJO_GATE.z + 2 };
    if (step === 5) return { x: NIJO_BACK.x, z: NIJO_BACK.z + 5 };
    if (step === 6) return { x: OUT.x, z: OUT.z - 3, heading: Math.PI };
    return null;
  },
  sightBlocked(rt, a, p, ay, by, postMargin = 0) {
    const T = rt.flags.T, posts = T?.sightPosts;
    if (!posts) return false;
    if (templeRoofFraction(T, a, p, ay, by) < 1) return true;
    const dx = p.x - a.x, dz = p.z - a.z, dy = by - ay, length2 = dx * dx + dz * dz;
    // 閉じた襖と白壁は印も遮る。移動用の線分だけでは、視点からの透視を防げない。
    for (const hall of T.halls) {
      if (hall.rec.state === 2) continue;
      // 12/12 クラウド本能寺の持ち主（重さ・捨て物）：壁ごとの [..] の分け取りが割り当ての標本で sightBlocked 128MB/200秒 → 番号読みに（同じ値）
      const HW = hall.H.walls;
      for (let wi = 0; wi < HW.length; wi++) {
        const wr = HW[wi], ax = wr[0], az = wr[1], bx = wr[2], bz = wr[3], kind = wr[4], doors = wr[5];
        const alongX = Math.abs(bz - az) < 0.001, delta = alongX ? dz : dx;
        if (Math.abs(delta) < 0.00001) continue;
        const t = ((alongX ? az - a.z : ax - a.x)) / delta;
        // 印が壁の面で終わる時も、その壁で隠す。終点だけ除くと襖へ矢印を貼ってしまう。
        if (t <= 0.001 || t > 1.001) continue;
        const cross = alongX ? a.x + dx * t : a.z + dz * t;
        if (cross < (alongX ? ax : az) || cross > (alongX ? bx : bz)) continue;
        const y = ay + dy * t - hall.rec.y0;
        if (y < 0.08 || y > hall.H.H) continue;
        if (y >= 2.15) return true;
        if (kind === 'wall') {
          let open = false;
          for (let di = 0; di < doors.length; di++) if (Math.abs(cross - doors[di][0]) < doors[di][1] / 2) { open = true; break; }
          if (!open) return true;
        }
      }
      for (const panel of hall.panels) {
        if (!panel.alive) continue;
        const slide = panel.open * panel.open * (3 - 2 * panel.open);
        const center = (panel.ax ? panel.x : panel.z) + slide * panel.slide * panel.pw * 0.96;
        const face = (panel.ax ? panel.z : panel.x) + slide * panel.depth;
        // 襖の厚みも調べる。面に平行な視線や、紙の中から始まる視線も通さない。
        let lo = .001, hi = .999;
        for (let axis = 0; axis < 3; axis++) {
          const start = axis === 0 ? (panel.ax ? a.x : a.z) : axis === 1 ? (panel.ax ? a.z : a.x) : ay;
          const delta = axis === 0 ? (panel.ax ? dx : dz) : axis === 1 ? (panel.ax ? dz : dx) : dy;
          const low = axis === 0 ? center - panel.pw / 2 : axis === 1 ? face - .04 : panel.y;
          const high = axis === 0 ? center + panel.pw / 2 : axis === 1 ? face + .04 : panel.y + 1.8 * panel.sy;
          if (Math.abs(delta) < .00001) { if (start < low || start > high) { hi = -1; break; } }
          else {
            const t0 = (low - start) / delta, t1 = (high - start) / delta;
            lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
          }
          if (lo > hi) break;
        }
        if (lo <= hi) return true;
      }
    }
    for (const post of posts) {
      if (post.rec.state === 2) continue;
      let low = 0.001, high = 0.999;
      const bottom = post.rec.y0 + 0.25, top = post.rec.y0 + (post.height ?? 2.75);
      if (Math.abs(dy) < 0.00001) { if (ay < bottom || ay > top) continue; }
      else {
        const t0 = (bottom - ay) / dy, t1 = (top - ay) / dy;
        low = Math.max(low, Math.min(t0, t1)); high = Math.min(high, Math.max(t0, t1));
        if (low > high) continue;
      }
      const x = a.x - post.x, z = a.z - post.z;
      // 六角柱の外接円。屋根の下すべてを壁にせず、柱の間は見通せる。
      // 本人を映す肩位置では体の幅も空ける。胸の中心だけ通る隙だと柱が半身を隠す。
      // 敵や道の印の見通しは、これまでどおり柱そのものの太さで調べる。
      const c = x * x + z * z - ((post.radius ?? .14) + postMargin) ** 2;
      if (length2 < 0.000001) { if (c <= 0) return true; continue; }
      const b = x * dx + z * dz, disc = b * b - length2 * c;
      if (disc < 0) continue;
      const root = Math.sqrt(disc);
      if (Math.max(low, (-b - root) / length2) <= Math.min(high, (-b + root) / length2)) return true;
    }
    return false;
  },
  civilianCrowd: { bands: PEOPLE_BANDS, fireSize: 1 },
  distanceUnit: 'ken',
  rangeCueClearCenter: true,
  standardClothScale: .72, // 寺の狭い庭と回廊では隊旗の布を控えめにし、隣の兵と刃を見せる。
  nearThreatWarning: true,
  sightFromCamera: true, // 本人に見えても、視点から柱・襖に隠れる人へ札を付けない。
  rearThreatFrame: true, // 見回した後も、敵の前後左右を画面の向きに合わせる。
  compactEnemyFrame: true, // 狙う敵は細い四隅と刀で示し、柱際を太い長方形で覆わない。
  meleeThreatRange: 9,
  meleeThreatHeight: 1.5,
  meleeApproachText: '上になぞって近づく', // 横になぞって向く案内は共通の仕組みで先に出す。
  releaseGuardForAttack: true,
  // すきと間合いに合う時だけ攻撃操作を教える。敵の強さや攻撃の判定は変えない。
  attackOpening(rt, enemy) {
    const P = rt.player, u = P.u;
    if (!enemy.alive || enemy.atk || enemy.swing && !enemy.swing.done || P.sta < 20 || P.guardBroken > 0 ||
        Math.abs(enemy.pos.y - u.pos.y) > 1.5 ||
        Math.hypot(enemy.pos.x - u.pos.x, enemy.pos.z - u.pos.z) > P.meleeReach(P.weapon === 'sword' ? 'slash' : 'thrust')) return false;
    for (const e of rt.army.units) {
      if (!e.alive || e.team === u.team || e.fleeing || e.woundOut || e.noTarget) continue;
      if ((e.atk?.target === u || e.swing?.target === u && !e.swing.done) &&
          Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 4.5) return false;
    }
    return true;
  },
  mapBack: true, mapRange: 170,   // 11/15 K338（天王寺の物差し・K315）：右上の地図を戻し、寺を囲む明智の陣と二条御所を点で見せる
  // 11/20 cloud-05（司令塔：携帯の本物の総数 274〜287 を250ほどへ。四方の通りは減らさず、寺の内へ寄せる新手を削る）：携帯の新手は一組十人（既定は十四人）
  frontFillSize: isTouch ? 20 : 28, reserveSize: isTouch ? 20 : 28,
  // 11/21 cloud-05（司令塔の判断 (a)）：携帯で本物が二百二十を越えている間は、前を埋める新手・奥の新手を出さない（上限250の三十手前で止める）
  get reserveNoEnemy() { return isTouch && HONNO_TRIM.live >= Math.min(250, MEM_BUDGET.real ?? 250) - 30; },   // 11/22 K564：記憶の予算（205）の時は175から
  lateUpdate: (rt) => honnoCapTrim(rt),   // 11/21 cloud-05：本物の上限250を一コマの終わりで守る（携帯）
  reserveLimit: 12, // 11/13 クラウドさ：新手を二十四組まで出すと、京の段（回廊）で出た新手が本人に重なり、act bot が 411 秒で倒れた（受けた傷の七割が新手）。半分に
  // 11/18 持ち主 クラウド（K281 thickness 90秒：本人から30〜60mの敵7人）：表門を閉めた後は門が本人と通りの間に立ち、塀の向こうの通りに新手を一組も置けなかった。
  //   寺の内（築地の内＋3m）は下の reserveOk が外すので、塀の向こう（通り）だけ置いてよい。新手は出さない（reserveRelease）ので通りに立つ二線のまま
  reserveWallOk: true, // 11/13 クラウドさ：寄せ手（明智）の新手は塀・部屋の向こうに置かない。寺の内の部屋 (-84,71)・北東の控えの間に置かれて止まり、act bot が控えの間で斬り合ったまま門の段が進まず「離れすぎ」で負けた
  // 11/13 MB係四：新手は寺を囲む明智の二線として通りの奥に立てて見せるだけで出さない（K116「寺を取り囲んでいない」）。
  //   出すと門の段で本人が門を離れて斬り合い 47→831 秒終わらず、京の段では受けた傷の半分が新手で 452 秒で倒れた（act bot）。寺の内の寄せは筋書きの波が受け持つ
  reserveRelease: () => false,
  // 11/20 クラウドさ（K439「終わらない」）：二条御所（段3）より後は共通の新手（待つ備・前を埋める備）を作らない。描かずの通しで二条の二百秒に新手が百十二人湧き、
  //   本人が門の外 (28,-30) の新手へ引かれて西の門の内の守りの秒が二十で止まり、段が終わらなかった。二条の寄せは台本の五波と御所を囲む大軍の絵が受け持つ
  reserveFold: (rt) => (rt.flags.step || 0) >= 3,
  // 11/15 クラウドせ：味方の新手（depth_reserve）は出さない。本能寺・二条に織田の援けは来ない（供百・二条五百・信長公記）。
  //   出すと御殿の段で表門の外の通り (-27,60) に味方の新手が立ち、行き先 (-19,60) の明智へ築地に阻まれ二十秒動かなかった（act bot 456秒）
  reserveNoAlly: () => true,
  // 11/13 クラウドせ（K115）：寄せ手の新手は寺の築地の内（表庭・本堂の前）に立てない。御殿の段で本人から46m先が表庭 (-44,50) に当たり、
  //   新手5人が一点に重なって立ち尽くした（act bot 446秒・★★）。寺の内の寄せは筋書きの波が受け持つ
  reserveBound: (p) => (p.x > TERA.x0 - 3 && p.x < TERA.x1 + 3 && p.z > TERA.z0 - 3 && p.z < TERA.z1 + 3 ? null : p),
  // 11/15 クラウドさ：前を埋める備（frontFill）は reserveBound を見ず、上様と奥へ退く段から寺の内（渡り廊下の北の端 (-68,82)）に新手を立て、
  //   本人が裏門へ落ちた後も築地の向こうの本人を追って二十秒動かなかった（act bot 789秒）。退く段（hp6）から寺を出るまでは前を埋める備を出さない
  //   （reserveOk を置くと frontFill の「印より遠くへ置かない」決まりが外れるので、出す段で絞る）
  // 11/15 クラウドか：門の段（128秒）でも前を埋める敵の新手が寺の内の北西 (-84,28) に立ち、塀と棟に阻まれて行き先 (-61,34) へ二十秒動かなかった（act bot ★★10回）。
  //   敵の新手は寺の築地の内（外へ3m）に置かない。置き場の決まりを置くと共通の「印より遠くへ置かない」が外れるので、同じ決まり（一番近い印から 65m か本人の距離＋10m まで）をここで持つ
  reserveOk: (r, p, enemySide) => {
    if (!enemySide) return true;
    if (inTera(p.x, p.z, 3)) return false;
    const me = r.player?.u?.pos; if (!me) return true;
    let best = null, bd = 1e9;
    for (const m of r.markers || []) { const q = typeof m.pos === 'function' ? m.pos() : m.pos; if (!q || !Number.isFinite(q.x)) continue; const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < bd) { bd = d; best = q; } }
    return !best || Math.hypot(p.x - best.x, p.z - best.z) <= Math.max(65, bd + 10);
  },
  // 11/18 19:30 持ち主 クラウド（act bot 1912：京を落ちる段で前を埋める新手（二十八人の組）が細い通りに二組出て、本人の二十五歩内に五十八人。
  //   木戸までの四十七歩に百十五秒かかり、行ったり戻ったりした）。京の町の厚みは軽い作り（辻の人だかり・斬り合い）と辻の見張り・追手が受け持つので、
  //   落ちる段（step 5）からは前を埋める新手を出さない
  frontFillWhen: (r) => { const F = r.flags, p = r.player?.u?.pos; if ((F.step || 0) >= 5) return false;
    // 同（act bot 1916：回廊の段で本人が表門の南の外 (-40,18) へ出て、前を埋める新手十七人と百四十秒斬り合い、中庭・渡り廊下の印が素通りした）。回廊の段も台本の二波だけが相手
    if (F.k15stage === 'kairo') return false;
    // 同 19:45（act bot 1921：本堂の内の段（hp5）で前を埋める新手十五人が堂の内へ入り、本人が命9まで削られ、討ち取りも増えないまま五十秒）。本堂の内の段からは出さない
    return (F.hp || 0) < 5 || !p || !(p.x > TERA.x0 - 3 && p.x < TERA.x1 + 3 && p.z > TERA.z0 - 3 && p.z < TERA.z1 + 3); },
  reserveFrom: 60, // 11/13 クラウドし（K281）：門の段（50秒〜）から通りの奥に新手の層を置く。九十秒で本人から30〜60mに寄せ手を厚く
  reserveCombatCues: true, // 間合い・気力の字に、上様の行き先を重ねない。
  nearAllyFadeRadius: 2.4,
  nearAllySolidBody: true, // 手前の味方だけ描く間避け、戸口と戦う相手への視界を空ける。
  nearFade: true, // 共通の見通し処理を有効にし、手前の柱・梁を抜いて進む口を見せる。
  // 11/18 cloud-05（200秒・画質高の写真で、カメラのすぐ脇の明智の兵の笠が画面の左三分の一を黒く塞いだ）：寺の内は狭く、
  //   カメラから一歩半の内の敵は描く間だけ避ける（本人の前で斬り合う敵はカメラから三歩より遠いので残る。当たり・攻めは変えない）
  nearEnemyFadeRadius: 1.5,
  nearSceneryScreenCut: false, // 柱・梁・床を画面中央の長方形で切らない。直近の面よけと寺の視点制限は残す。
  nearAllyWholeOcclusion: true, // 自分との間を塞ぐ一人も全身で避け、透けた顔や手を宙に残さない。
  woundEffectMin: .05, // 浅い打撲で護衛の案内を退避へ替えない。出血と深手は引き続き知らせる。
  woundRetreatNeeded(rt) {
    const F = rt.flags;
    // 燃える棟から退く下知は、けがの一時退避より先。曲がり角の道案内を残す。
    // 傷・出血・手当ての判定は変えず、持ち場で戦う間は共通の負傷案内に戻す。
    // 11/18 K358：④⑤で命が三割を切ったら、上様のそばの味方の後ろで手当てに退いてよい（命9のまま百秒斬られ続けて倒れていた）
    if (!rt.G.lord && (F.hp === 4 || F.hp === 5) && rt.player.u.hp < rt.player.u.maxHp * 0.3) return undefined;
    if (!rt.G.lord && F.step < 3 && !F.ending &&
        (F.hp === 4 || F.hp === 6 || F.hp === 8 || F.hp === 7 && F.heatZone)) return false;
    return undefined;
  },
  keepWoundRetreatReason: true, // 負傷時も、置いていない旗でなく足元の退避先を示す。
  nearHatFadeRadius: 0, // 笠と顔を別々に透かさず、全身の視点よけを使う。
  nearSpearFade: false, // 長柄を一律に縮めず、構えと間合いを読める姿で残す。
  keepPlayerWeapon: true, // 自分の槍は構えと間合いの目印。味方の長柄だけ視線を避ける。
  camLift: 0.6,
  camPull: 1.6, // 11/1 門の梁と屋根が画面をふさぐ：肩越しの目を後ろへ引く
  // 門前で戦う間、庭から本堂の方を向いた時は、大屋根の軒と縁の篝が画面に入る所まで目線を上げる。
  // 屋根の下（廊下・堂の中）では使わない。柱と梁の額縁を大写しにしない。
  camLookAt(rt, u) {
    const F = rt.flags;
    if (!F.T || (F.hp || 0) > 4 || rt.def.nearFade) return null;
    const d = Math.hypot(u.pos.x - HONDO_LOOK.x, u.pos.z - HONDO_LOOK.z);
    return d > 7 && d < 30 ? HONDO_LOOK : null;
  },
  footFrameMinDistance: 2.5, // 柱際で目元へ寄った時は、足を映すために真下を向かない。
  nearAllyFadeImportant: true,
  cameraBodyClear(rt, pos) {
    const u = rt.player.u;
    return !this.sightBlocked(rt, pos, u.pos, pos.y, u.pos.y + 1, .32);
  },
  // 壁の手前へ戻すだけでは、肩越しの視線が隣の襖へ向いたままになる。
  // 最後の注視点を決めた後、本人から見える戸口・上様への視線も確かめる。
  frameCamera(rt, pos, look) {
    const P = rt.player, F = rt.flags, u = P.u;
    // 10/29 採点：門で戦う間、門の外を見る画面には本堂の火も庭の寄せ手も写らなかった。
    // 門を閉める前に表庭に居る間は、本堂を背に表門を向く視点に置く（10/31 kaito）。
    if (F.hp === 2 && !F.gMain && u.alive && !rt.over && !P.aiming && !P.cine && !P.camShot && !rt.game?.photo &&
        // 本堂の東の縁（軒の下）を回る間も入れる（10/31：x>-45 では開戦25秒の本人が外れ、回廊の床を写した）。
        u.pos.x > -52 && u.pos.x < GATES.main.x - 1.2 && u.pos.z > 38 && u.pos.z < 76 &&
        // 回廊の軒の脇（屋根の外）を走る間も庭を見る。前は軒から一歩半の内で外れ、回廊の床を見下ろした（10/30・10/31）。
        courtBuildingDistance(u.pos.x, u.pos.z) > -0.2) {
      // 10/31 採点：開戦25秒の画面が石畳の道と板だけで、敵も味方も写らなかった。
      // 本人の後ろ上（本堂の側）から、表門の口（GATE_LOOK）を見る。押し入る明智勢と迎える近習・馬廻の斬り合いが正面（10/31 kaito）。
      // 真後ろが回廊や堂にかかる時は、左右へ振った位置を順に試す（視点が屋根・壁の中に入らず、本人が見え、共通の壁よけに戻されない所）。
      // 選び直しは四回／秒（壁よけの検査と同じ間合い）。間は選んだ向き・距離・高さを使い回す。
      const dx = GATE_LOOK.x - u.pos.x, dz = GATE_LOOK.z - u.pos.z, L = Math.hypot(dx, dz) || 1;
      const C = F.courtCam || (F.courtCam = { at: -1, x: 0, z: 0, a: 0, back: 0, up: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), look: new THREE.Vector3() });
      if (rt.t >= C.at || rt.t < C.at - .3 || Math.hypot(u.pos.x - C.x, u.pos.z - C.z) > .4) {
        C.at = rt.t + .25; C.x = u.pos.x; C.z = u.pos.z; C.back = 0;
        const base = Math.atan2(-dz, -dx);
        search: for (const wide of [0, 1]) for (const back of [6.2, 5, 3.6]) for (const turn of [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.5, -2.5]) {
          if ((Math.abs(turn) > 1.1) !== !!wide) continue; // 10/31 先に後ろ寄りの向きを高さも変えて試し、だめなら横・前へ（門の向きを見る視点を優先）
          const ang = base + turn, cx = u.pos.x + Math.cos(ang) * back, cz = u.pos.z + Math.sin(ang) * back;
          if (!(cx < GATES.main.x - 0.8 && courtBuildingDistance(cx, cz) > 1.6 && inTera(cx, cz, -1))) continue;
          const gy = rt.world.heightAt(cx, cz);
          // 本人が軒の下に居る時は、高い視点が軒にかかる。かからない高さまで下げる。
          for (const up of wide ? [3.2, 3.8, 4.4] : [3.2, 4.4, 6, 8]) {
            const y = Math.max(u.pos.y + up, gy + up - .4);
            if (this.sightBlocked(rt, { x: cx, z: cz }, u.pos, y, u.pos.y + 1, .32)) continue;
            C.from.set(u.pos.x, P.camTY ?? u.pos.y + 1.6, u.pos.z); C.to.set(cx, y, cz);
            if ((rt.world.cameraBlockFraction?.(C.from, C.to) ?? null) !== null) continue;
            // 共通の最後の当たり（軒・柱の形への線）にかかる所も使わない。かかると本人の目元まで引き戻された。
            // 選び直しの時だけ（四回／秒）、その場で線を引いて確かめる。
            const rays = P.camRayCount; P.camRayCount = 0;
            const hit = P.camBlockHitNow?.(C.from, C.to) ?? null;
            P.camRayCount = rays;
            if (hit !== null) continue;
            C.from.y = u.pos.y + 1.6;
            if (cameraWallBlocked(rt, C.from, C.to)) continue;
            courtLook(u, dx, dz, L, C.look, C.to);
            if (P.wallViewBlocked?.(C.to, C.look) > 5) continue;
            C.a = ang; C.back = back; C.up = up;
            break search;
          }
        }
      }
      if (C.back) {
        const cx = u.pos.x + Math.cos(C.a) * C.back, cz = u.pos.z + Math.sin(C.a) * C.back;
        pos.set(cx, Math.max(u.pos.y + C.up, rt.world.heightAt(cx, cz) + C.up - .4), cz);
        courtLook(u, dx, dz, L, look, pos);
        return;
      }
    }
    if (!F.T || !u.alive || rt.over || rt.G.lord || F.step >= 3 ||
        rt.game?.photo || rt.choice || P.aiming || P.cine || P.camShot || P.overHold ||
        P.fpWanted() || !SETTINGS.autoCam || (P.lookIdle || 0) <= 1.2 || !inTera(u.pos.x, u.pos.z)) return;
    // 敵へ注目している間も、本人に見える敵を襖の裏から映さない。
    // 敵が壁の向こうなら下の見通し検査で戻り、壁越しには追わない。
    const eye = F.templeCameraEye || (F.templeCameraEye = new THREE.Vector3());
    eye.set(u.pos.x, u.pos.y + 1.6, u.pos.z);
    let enemy = P.lock?.alive ? P.lock : null;
    // 壁の裏の注視相手で道案内を止めない。判定は五回／秒に留める。
    if (enemy) {
      if (F.templeLock !== enemy || rt.t >= (F.templeLockAt || 0)) {
        F.templeLock = enemy; F.templeLockAt = rt.t + .2;
        F.templeLockClear = !this.sightBlocked(rt, eye, enemy.pos, eye.y, enemy.pos.y + 1.2);
      }
      if (!F.templeLockClear) enemy = null;
    } else F.templeLock = null;
    // 戸口へ移る途中も、すぐ届く刃を先に映す。道案内のために背を向けさせない。
    if (!enemy) {
      if (rt.t >= (F.templeFoeAt || 0)) {
        F.templeFoeAt = rt.t + .25;
        F.templeFoe = rt.army.nearestEnemy(u, 9, other => !other.isStruct && !other.fleeing && !other.woundOut &&
          Math.abs(other.pos.y - u.pos.y) < 1.5 &&
          !this.sightBlocked(rt, eye, other.pos, eye.y, other.pos.y + 1.2));
      }
      if (F.templeFoe?.alive && Math.hypot(F.templeFoe.pos.x - u.pos.x, F.templeFoe.pos.z - u.pos.z) <= 4.5) enemy = F.templeFoe;
    }
    const route = !enemy && !SETTINGS.reduceGuidance && this.routeGuidePriority(rt) && rt.missionGuide?.marker
      ? rt.missionGuide.pos : null;
    const cue = rt.hud.retreatGuide;
    const retreat = !enemy && !route && cue?.active && cue.valid ? cue : null;
    // 構え中も、壁の裏の上様ではなく、退く印か目の前で戦う敵を映す。
    if (!enemy && !route && !retreat && F.templeFoe?.alive) enemy = F.templeFoe;
    const guard = enemy || route || retreat ? null : this.guardTarget(rt);
    // 角の先の案内点ではなく、画面の矢印と同じ、手前の開いた戸口を見る。
    const destination = route || retreat || guard?.pos;
    // 味方の陰や上様が襖の向こうにいる時も、見通せる戸口から映す。
    // 退避先をそのまま注視すると、見通し検査で補正をやめ、白壁の大写しに戻っていた。
    let point = enemy ? enemy.pos : destination ? this.routeSignPoint(rt, destination) : null;
    // 戸口に着いた瞬間は足元を見下ろさず、見通せる次の道へ向く。
    if (route && point && Math.hypot(point.x - u.pos.x, point.z - u.pos.z) < .6 &&
        !this.sightBlocked(rt, eye, route, eye.y, (route.y ?? u.pos.y) + 1.1)) point = route;
    // 戸口に着いて次の印が足元へ来ても、柱に隠れた本人を映し直す。
    if (!point || Math.hypot(point.x - u.pos.x, point.z - u.pos.z) < .6) {
      if (this.cameraBodyClear(rt, pos)) return;
      const forward = F.templeCameraForward || (F.templeCameraForward = new THREE.Vector3());
      let dx = look.x - pos.x, dz = look.z - pos.z;
      const length = Math.hypot(dx, dz);
      if (length < .001) { dx = Math.sin(u.heading); dz = Math.cos(u.heading); }
      else { dx /= length; dz /= length; }
      forward.set(eye.x + dx * 3, u.pos.y, eye.z + dz * 3);
      point = forward;
    }
    const target = F.templeCameraTarget || (F.templeCameraTarget = new THREE.Vector3());
    target.set(point.x, (point.y ?? u.pos.y) + 1.1, point.z);
    // 既存の壁・襖・柱の検査を五回／秒だけ使う。見えない上様へ壁越しに向けない。
    if (rt.t >= (F.templeCameraAt || 0) || F.templeCameraPoint !== point ||
        Math.hypot(target.x - (F.templeTargetX ?? Infinity), target.z - (F.templeTargetZ ?? Infinity)) > .35 ||
        Math.abs(target.y - (F.templeTargetY ?? Infinity)) > .2 ||
        Math.hypot(pos.x - (F.templeCameraX ?? Infinity), pos.z - (F.templeCameraZ ?? Infinity)) > .35) {
      F.templeCameraAt = rt.t + .2; F.templeCameraPoint = point;
      F.templeTargetX = target.x; F.templeTargetY = target.y; F.templeTargetZ = target.z;
      F.templeCameraX = pos.x; F.templeCameraZ = pos.z;
      F.templeCameraClear = !this.sightBlocked(rt, eye, target, eye.y, target.y);
      F.templeCameraBlocked = F.templeCameraClear && this.sightBlocked(rt, pos, target, pos.y, target.y);
      F.templeLookBlocked = this.sightBlocked(rt, pos, look, pos.y, look.y);
      // 行き先が見えていても、手前の柱が本人の胸を隠す肩位置は使わない。
      F.templeBodyBlocked = this.sightBlocked(rt, pos, u.pos, pos.y, u.pos.y + 1, .32);
    }
    // 移動中は戸口だけでなく本人も映す。手で見回す間の条件は上で守る。
    const travelling = !!(route || retreat);
    const crowdedDoor = this.routeGuidePriority(rt) && F.routeSign?.door;
    // 行き先が壁の向こうでも、襖だけを映す視線と、柱に隠れた本人を直す。
    if (!F.templeCameraClear && !F.templeBodyBlocked && !F.templeLookBlocked ||
        !travelling && !crowdedDoor && !F.templeCameraBlocked && !F.templeLookBlocked && !F.templeBodyBlocked) return;
    // 戸口へ向かう線の後ろから、壁を越えず最も遠く見渡せる所を選ぶ。
    // 空きがある限り肩越しを保ち、狭い角では目元まで寄せる。
    if (F.templeCameraBlocked || F.templeLookBlocked || F.templeBodyBlocked || travelling || crowdedDoor) {
      const candidate = F.templeCameraCandidate || (F.templeCameraCandidate = new THREE.Vector3());
      const length = Math.hypot(target.x - eye.x, target.z - eye.z);
      const dx = (target.x - eye.x) / length, dz = (target.z - eye.z) / length;
      const offset = F.templeCameraOffset || (F.templeCameraOffset = new THREE.Vector3());
      // 自分が止まっていても、敵や戸口が変われば、前の肩位置は使えない。
      if (rt.t >= (F.templeCameraFitAt || 0) ||
          Math.hypot(eye.x - (F.templeCameraFitX ?? Infinity), eye.z - (F.templeCameraFitZ ?? Infinity)) > .35 ||
          Math.abs(eye.y - (F.templeCameraFitY ?? Infinity)) > .2 ||
          Math.hypot(target.x - (F.templeCameraFitTX ?? Infinity), target.z - (F.templeCameraFitTZ ?? Infinity)) > .35 ||
          Math.abs(target.y - (F.templeCameraFitTY ?? Infinity)) > .2) {
        F.templeCameraFitAt = rt.t + .2;
        F.templeCameraFitX = eye.x; F.templeCameraFitY = eye.y; F.templeCameraFitZ = eye.z;
        F.templeCameraFitTX = target.x; F.templeCameraFitTY = target.y; F.templeCameraFitTZ = target.z;
        // 本人の背後も壁に阻まれた時だけ、本人の目元を使う。
        // 元の視点を初期値にすると、狭い戸口で襖の大写しへ戻ってしまう。
        offset.set(0, 0, 0);
        let best = -Infinity;
        // 真後ろが柱に重なる時は左右の肩も試す。目元まで寄る前に、通れる隙を使う。
        // 半秒より短い再検査でも、点・配列・形は増やさない。
        for (let i = 0; i < 15; i++) {
          // 背中と壁の間に余地がない時は、横から本人を映す位置も調べる。
          const distance = i >= 11 ? .3 : i === 0 ? 4.9 : i === 1 ? 3.6 : i === 2 ? 2 : i === 3 ? .9 : i === 4 ? .45 : i < 7 ? 3 : 2;
          const side = i >= 11 ? (i % 2 ? 1 : -1) * (i < 13 ? 1.5 : 2.5)
            : i < 5 ? 0 : (i % 2 ? 1 : -1) * (i < 9 ? .75 : 1.5);
          candidate.set(eye.x - dx * distance + dz * side, eye.y + .35, eye.z - dz * distance - dx * side);
          this.clampCamera(rt, candidate);
          // 横へ回って距離だけが増える候補より、本人の後ろに余裕がある位置を選ぶ。
          const behind = (eye.x - candidate.x) * dx + (eye.z - candidate.z) * dz;
          if (behind < (i >= 11 ? .05 : .2)) continue;
          const bodyDistance = Math.hypot(candidate.x - eye.x, candidate.z - eye.z);
          let score = behind - Math.abs(side) * .15;
          // 目元への接近より、体が収まる横の隙間を優先する。
          if (bodyDistance < 1.5) score -= 8;
          // 戸口まで重なる肩を避ける構図を選ぶ。兵の数・位置・攻撃は変えない。
          if (travelling || crowdedDoor) {
            const goal = crowdedDoor ? F.routeSign : target;
            const vx = goal.x - candidate.x, vz = goal.z - candidate.z, span = vx * vx + vz * vz;
            if (span > .01) for (const other of rt.army.units) {
              if (!other.alive || other === u || other === enemy || other.isStruct || Math.abs(other.pos.y - u.pos.y) > 1.5) continue;
              const ox = other.pos.x - candidate.x, oz = other.pos.z - candidate.z;
              const t = (ox * vx + oz * vz) / span;
              if (t > 0 && t < 1 && (ox - vx * t) ** 2 + (oz - vz * t) ** 2 < .75 ** 2) score -= 2;
            }
          }
          // 曲がり角の出口が肩から隠れるだけで、自分まで消さない。
          // 出口も見える肩を優先し、無ければ本人を映せる肩を残す。
          // 間近の戸板に隠れた遠い肩より、入口を見通せる近い肩を選ぶ。
          if (F.templeCameraClear && this.sightBlocked(rt, candidate, target, candidate.y, target.y)) score -= 20;
          if (score <= best || this.sightBlocked(rt, eye, candidate, eye.y, candidate.y) ||
              this.sightBlocked(rt, candidate, u.pos, candidate.y, u.pos.y + 1, .32)) continue;
          best = score; offset.copy(candidate).sub(eye);
        }
      }
      pos.copy(eye).add(offset);
      this.clampCamera(rt, pos);
    } else F.templeCameraFitAt = 0;
    if (!F.templeCameraClear) {
      // 見えない行き先へ壁越しに注目せず、映せるようになった本人へ戻す。
      look.set(u.pos.x, u.pos.y + 1.05, u.pos.z);
      return;
    }
    look.copy(target);
    if (travelling && !crowdedDoor) {
      // 遠い出口だけを中央に置かず、自分と戸口の間を見る。
      const length = Math.hypot(target.x - eye.x, target.z - eye.z);
      const ahead = Math.min(3, length * .5) / length;
      look.set(eye.x + (target.x - eye.x) * ahead, u.pos.y + 1.05, eye.z + (target.z - eye.z) * ahead);
    }
  },
  // 棟の外だけでなく、間仕切りの向こうへ回った視点も本人の側へ戻す。
  clampCamera(rt, pos) {
    const F = rt.flags, u = rt.player.u, T = F.T;
    if (!T || rt.game?.photo) return;
    // 寺外への退却と二条の守りも、同じ肩越しの距離と高さを保つ。
    // 寺の境で制限を外すと、本人が小さくなり屋根を見下ろす視点へ戻っていた。
    if (!rt.G.lord && u.alive) {
      const dx = pos.x - u.pos.x, dz = pos.z - u.pos.z, distance = Math.hypot(dx, dz);
      if (distance > 4.5) {
        pos.x = u.pos.x + dx * 4.5 / distance; pos.z = u.pos.z + dz * 4.5 / distance;
      }
      pos.y = Math.min(pos.y, u.pos.y + 2.7);
    }
    this.clampTempleCamera(rt, pos);
    // 回廊の柱には壁の当たりがない。柱の太さと画面端の余白を含めて
    // 本人から視点への線を測り、柱列の隙を抜けた視点も手前へ戻す。
    const dx = pos.x - u.pos.x, dz = pos.z - u.pos.z, a = dx * dx + dz * dz;
    if (a < 0.0001) return;
    let fraction = templeRoofFraction(T, u.pos, pos, u.pos.y + 1.3, pos.y, .2);
    // 棟の外や戸口の境でも、背後の壁を越えない。室内判定だけでは
    // 足が外へ出た瞬間に間仕切りの検査が抜け、視点が襖の裏へ回る。
    // 開口の高さと幅が足りる時は通す。戸口に立つ本人まで押し込めない。
    for (const hall of T.halls) {
      if (hall.rec.state === 2 || u.pos.y + 1.3 < hall.rec.y0 || u.pos.y > hall.rec.y0 + hall.H.H) continue;
      for (const wall of hall.H.walls) {
        // 12/12 クラウド本能寺の持ち主（重さ・捨て物）：配列の分け取り（[ax, …] = wall）は最適化される前の視点の寄せで毎回 iterator を作り、clampCamera が 200秒で 48MB の捨て物（割り当ての標本）→ 番号で読む（同じ値）
        const ax = wall[0], az = wall[1], bx = wall[2], bz = wall[3];
        const alongX = Math.abs(bz - az) < 0.001;
        const start = alongX ? u.pos.z - az : u.pos.x - ax;
        const delta = alongX ? dz : dx;
        if (Math.abs(delta) < 0.0001 || start * delta > 0) continue;
        const crossing = -start / delta;
        const doorCross = alongX ? u.pos.x + dx * crossing : u.pos.z + dz * crossing;
        if (cameraDoorClear(hall, wall, doorCross, u.pos.y + 1.3 + (pos.y - u.pos.y - 1.3) * crossing)) continue;
        const margin = Math.min(0.65, Math.abs(start));
        const t = (Math.abs(start) - margin) / Math.abs(delta);
        if (t > fraction) continue;
        const cross = alongX ? u.pos.x + dx * t : u.pos.z + dz * t;
        if (cross < (alongX ? Math.min(ax, bx) : Math.min(az, bz)) - 0.65 ||
            cross > (alongX ? Math.max(ax, bx) : Math.max(az, bz)) + 0.65) continue;
        fraction = t;
      }
    }
    // 11/20 K451（kaito「天井のある廊下を渡ると視界がガクガクする」）：回廊・渡り廊下の中を歩くと、二・三m おきの側柱の余白（〇・八五m）が
    //   廊下の幅の半分を越えて、後ろの視点が柱を過ぎるたびに本人の背まで畳まれ、体よけの斜め後ろと真後ろを〇・六秒おきに行き来した（回廊で十二秒に十九回）。
    //   本人がいる廊下の柱は、視点が上の内側の寄せで柱列の内に収まるので、柱そのものの太さ＋三十糎だけで測る
    // 12/19 K451 の続き（kaito2 毎時二）：廊下を「横切る」時（御殿から表口へ上様と渡る道）は、出た直後に柱の余白（〇・八五m）へ後ろの視点が掛かり、
    //   一度の横切りで寄る→引く→また寄るを二度くり返した（描かずの歩き：往復 4）。廊下のすぐ横にいて視線が幅の向きなら、その廊下の柱も太さ＋三十糎で測る
    let inRoka = null;
    const inHallNow = hallAt(T, u.pos.x, u.pos.z);
    for (const r of T.G.recs) {
      if (r.kind !== 'roka') continue;
      r.camThin = false;
      if (inHallNow || r.state === 2 || Math.abs(u.pos.y - r.y0 - 0.3) > 1.2) continue;
      const cs = Math.cos(r.rot || 0), sn = Math.sin(r.rot || 0);
      const lx = (u.pos.x - r.x) * cs - (u.pos.z - r.z) * sn, lz = (u.pos.x - r.x) * sn + (u.pos.z - r.z) * cs;
      if (Math.abs(lz) >= r.d / 2) continue;
      if (Math.abs(lx) < r.w / 2) { if (!inRoka) inRoka = r; }
      else if (Math.abs(lx) < r.w / 2 + 5) r.camThin = rokaCrossK(dx * cs - dz * sn, dx * sn + dz * cs) > 0.5;
    }
    for (const post of T.sightPosts || []) {
      const r = post.rec;
      if (r.state === 2) continue;
      // 終点が柱より高くても、途中で柱を横切る視線は止める。
      // 柱の高さに入る区間と、柱の周りに入る区間を重ねて調べる。
      const eyeY = u.pos.y + 1.3, dy = pos.y - eyeY;
      let low = 0, high = fraction;
      if (Math.abs(dy) < 0.0001) {
        if (eyeY < r.y0 + 0.25 || eyeY > r.y0 + (post.height ?? 2.75)) continue;
      } else {
        const bottom = (r.y0 + 0.25 - eyeY) / dy, top = (r.y0 + (post.height ?? 2.75) - eyeY) / dy;
        low = Math.max(low, Math.min(bottom, top)); high = Math.min(high, Math.max(bottom, top));
        if (low > high) continue;
      }
      const px = u.pos.x - post.x, pz = u.pos.z - post.z;
      const c = px * px + pz * pz - (r === inRoka || r.camThin ? (post.radius ?? .14) + .3 : (post.cameraRadius ?? .85)) ** 2;
      const b = px * dx + pz * dz;
      // 柱の余白の中から始まる時も、柱へ近づく視点は本人の側に留める。
      if (c <= 0 && b >= 0) continue;
      const disc = b * b - a * c;
      if (b >= 0 || disc < 0) continue;
      const root = Math.sqrt(disc), t = Math.max(low, (-b - root) / a);
      if (t <= Math.min(high, (-b + root) / a) && t < fraction) fraction = Math.max(0, t - 0.1 / Math.sqrt(a));
    }
    pos.x = u.pos.x + dx * fraction; pos.z = u.pos.z + dz * fraction;
    pos.y = u.pos.y + 1.3 + (pos.y - u.pos.y - 1.3) * fraction;
  },
  clampTempleCamera(rt, pos) {
    const T = rt.flags.T, u = rt.player.u;
    if (!T || rt.game?.photo) return;
    const h = hallAt(T, u.pos.x, u.pos.z);
    // 回廊には部屋の判定がない。本人が柱列の内にいる間は、視点も同じ内側へ収める。
    // 屋根だけの当たりでは、庭へ抜けた視点の目前を柱が覆ってしまう。
    if (!h) for (const r of T.G.recs) {
      if (r.kind !== 'roka' || r.state === 2 || Math.abs(u.pos.y - r.y0 - 0.3) > 1.2) continue;
      const cs = Math.cos(r.rot || 0), sn = Math.sin(r.rot || 0);
      const px = (u.pos.x - r.x) * cs - (u.pos.z - r.z) * sn;
      const pz = (u.pos.x - r.x) * sn + (u.pos.z - r.z) * cs;
      if (Math.abs(px) >= r.w / 2 || Math.abs(pz) >= r.d / 2) continue;
      const cx = (pos.x - r.x) * cs - (pos.z - r.z) * sn;
      const cz = (pos.x - r.x) * sn + (pos.z - r.z) * cs;
      let fraction = 1;
      const dx = cx - px, dz = cz - pz;
      // 12/19 K451 の続き：廊下を横切る時（視線が幅の向き）は、後ろの視点を柱列の内へ畳まず庭に残す。畳むと入った所で四・五m→一・一五m へ寄り、
      //   出口へ歩くと一・七m へ引き、出た所でまた寄った。幅の向きの度合い（0〜1）で内の枠をなめらかに広げる（廊下に沿って歩く時は今まで通り）
      const wide = rokaCrossK(dx, dz) * 6;
      const x0 = Math.min(-r.w / 2 + 0.65, px) - wide, x1 = Math.max(r.w / 2 - 0.65, px) + wide;
      const z0 = Math.min(-r.d / 2 + 0.65, pz), z1 = Math.max(r.d / 2 - 0.65, pz);
      // 11/20 K451：幅の向き（柱列）は線ごと畳まず、廊下の内へ横に寄せる。本人が柱列の際（内の枠の外）を歩くと、
      //   真後ろの視点が数糎外へ出ただけで割合が零になり、後ろの視点が本人の背と斜め後ろを〇・五秒おきに行き来した（廊下のガクガク）
      if (cz < z0) fraction = Math.min(fraction, (z0 - pz) / dz);
      if (cz > z1) fraction = Math.min(fraction, (z1 - pz) / dz);
      const lx = Math.min(x1, Math.max(x0, px + dx * fraction)), lz = pz + dz * fraction;
      pos.x = r.x + lx * cs + lz * sn;
      pos.z = r.z - lx * sn + lz * cs;
      pos.y = Math.min(pos.y, u.pos.y + 1.7, r.y0 + 2.2);
      break;
    }
    // 庭から振り向いた時も、横長の画面の端を棟の壁へ入れない。
    // 余白を足した箱の内側に本人が入ると、入口の判定が零になって壁を見逃す。
    // 棟そのものとの交点を測り、交点から視点の余白を引く。
    if (!h) {
      if (hallNear(T, u.pos.x, u.pos.z)) {
        const d = Math.hypot(pos.x - u.pos.x, pos.z - u.pos.z);
        if (d > 2.2) { pos.x = u.pos.x + (pos.x - u.pos.x) * 2.2 / d; pos.z = u.pos.z + (pos.z - u.pos.z) * 2.2 / d; }
        pos.y = Math.min(pos.y, u.pos.y + 1.7);
      }
      let fraction = 1;
      const length = Math.hypot(pos.x - u.pos.x, pos.y - u.pos.y - 1.3, pos.z - u.pos.z);
      // 庭にいる時も、背後の回廊へ視点を入れない。室内棟だけでは柱列と軒が画面を覆う。
      // 四つの回廊の箱を数値で調べる。本人が廊下の中にいる場合は上の内側の寄せに任せる。
      for (const r of T.G.recs) {
        if (r.kind !== 'roka' || r.state === 2) continue;
        const cs = Math.cos(r.rot || 0), sn = Math.sin(r.rot || 0);
        const px = (u.pos.x - r.x) * cs - (u.pos.z - r.z) * sn;
        const pz = (u.pos.x - r.x) * sn + (u.pos.z - r.z) * cs;
        if (Math.abs(px) < r.w / 2 && Math.abs(pz) < r.d / 2) continue;
        const cx = (pos.x - r.x) * cs - (pos.z - r.z) * sn;
        const cz = (pos.x - r.x) * sn + (pos.z - r.z) * cs;
        let lo = 0, hi = fraction;
        for (let axis = 0; axis < 3; axis++) {
          const start = axis === 0 ? px : axis === 1 ? u.pos.y + 1.3 : pz;
          const end = axis === 0 ? cx : axis === 1 ? pos.y : cz;
          const low = axis === 0 ? -r.w / 2 : axis === 1 ? r.y0 : -r.d / 2;
          const high = axis === 0 ? r.w / 2 : axis === 1 ? r.y0 + 3.8 : r.d / 2;
          const delta = end - start;
          if (Math.abs(delta) < 0.0001) { if (start < low || start > high) { hi = -1; break; } }
          else {
            const a = (low - start) / delta, b = (high - start) / delta;
            lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b));
          }
        }
        // 12/19 K451 の続き：横切って出た後の後ろの視点は、廊下の幅を抜けて向こうの庭にある。幅の向きの視線は柱の間を通る見通しなので、度合いの分だけ畳まない
        if (hi >= lo && hi > 0) { const box = Math.max(0, lo - 0.9 / Math.max(0.9, length)); if (box < fraction) fraction = box + (fraction - box) * rokaCrossK(cx - px, cz - pz); }
      }
      for (const hall of T.halls) {
        if (hall.rec.state === 2) continue;
        let lo = 0, hi = fraction;
        for (let axis = 0; axis < 3; axis++) {
          const start = axis === 0 ? u.pos.x : axis === 1 ? u.pos.y + 1.3 : u.pos.z;
          const end = axis === 0 ? pos.x : axis === 1 ? pos.y : pos.z;
          const low = axis === 0 ? hall.x0 : axis === 1 ? hall.rec.y0 : hall.z0;
          const high = axis === 0 ? hall.x1 : axis === 1 ? hall.rec.y0 + hall.H.H + 3 : hall.z1;
          const delta = end - start;
          if (Math.abs(delta) < 0.0001) { if (start < low || start > high) { hi = -1; break; } }
          else {
            const a = (low - start) / delta, b = (high - start) / delta;
            lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b));
          }
        }
        if (hi >= lo && hi > 0) fraction = Math.min(fraction, Math.max(0, lo - 0.9 / Math.max(0.9, length)));
      }
      pos.x = u.pos.x + (pos.x - u.pos.x) * fraction;
      pos.y = u.pos.y + 1.3 + (pos.y - u.pos.y - 1.3) * fraction;
      pos.z = u.pos.z + (pos.z - u.pos.z) * fraction;
      return;
    }
    if (!h || h.rec.state === 2 || Math.abs(u.pos.y - h.rec.y0) > 1.2) return;
    const margin = 0.65;
    const distance = Math.hypot(pos.x - u.pos.x, pos.z - u.pos.z);
    if (distance > 2.4) { pos.x = u.pos.x + (pos.x - u.pos.x) * 2.4 / distance; pos.z = u.pos.z + (pos.z - u.pos.z) * 2.4 / distance; }
    // 外壁の戸口を抜ける視線なら、箱の内へ押し込まない（戸口に立つと視点が本人に重なり、白壁しか映らなかった。10/20）。
    let throughDoor = false;
    {
      const dx0 = pos.x - u.pos.x, dz0 = pos.z - u.pos.z;
      for (const wall of h.H.walls) {
        const [ax, az, bx, bz] = wall, alongX = Math.abs(bz - az) < 0.001;
        const outer = alongX ? Math.abs(az - h.z0) < .01 || Math.abs(az - h.z1) < .01 : Math.abs(ax - h.x0) < .01 || Math.abs(ax - h.x1) < .01;
        const delta = alongX ? dz0 : dx0;
        if (!outer || Math.abs(delta) < 0.0001) continue;
        const t = (alongX ? az - u.pos.z : ax - u.pos.x) / delta;
        if (t <= 0 || t > 1) continue;
        const cross = alongX ? u.pos.x + dx0 * t : u.pos.z + dz0 * t;
        if (cameraDoorClear(h, wall, cross, u.pos.y + 1.3 + (pos.y - u.pos.y - 1.3) * t)) { throughDoor = true; break; }
      }
    }
    if (!throughDoor) {
      pos.x = Math.max(Math.min(h.x0 + margin, u.pos.x), Math.min(Math.max(h.x1 - margin, u.pos.x), pos.x));
      pos.z = Math.max(Math.min(h.z0 + margin, u.pos.z), Math.min(Math.max(h.z1 - margin, u.pos.z), pos.z));
    }
    // 間仕切りの開口を通す。鴨居・小壁と閉じた襖では手前に留める。
    const px = u.pos.x, pz = u.pos.z, dx = pos.x - px, dz = pos.z - pz;
    let fraction = 1;
    for (const wall of h.H.walls) {
      const [ax, az, bx, bz] = wall;
      const alongX = Math.abs(bz - az) < 0.001;
      const delta = alongX ? dz : dx;
      if (Math.abs(delta) < 0.0001) continue;
      const distance = (alongX ? az - pz : ax - px);
      const t = distance / delta;
      if (t <= 0 || t > fraction) continue;
      const cross = alongX ? px + dx * t : pz + dz * t;
      if (cross < (alongX ? ax : az) - margin || cross > (alongX ? bx : bz) + margin) continue;
      if (cameraDoorClear(h, wall, cross, u.pos.y + 1.3 + (pos.y - u.pos.y - 1.3) * t)) continue;
      fraction = Math.max(0, t - Math.min(margin, Math.abs(distance)) / Math.abs(delta));
    }
    pos.x = px + dx * fraction; pos.z = pz + dz * fraction;
    pos.y = Math.min(pos.y, u.pos.y + 1.7, h.rec.y0 + h.H.H - 0.55);
  },
  jinkei: [HONNO_ATTACK, HONNO_DEFEND],
  // 共通の「味方の小勢・敵の小勢」は足さない（kaito AQ・AT：見せかけの軍勢を出さない）。本能寺の織田方は信長の供百人ほどだけで、寺の中から味方が湧かない。
  frontlineDensity: false,
  // K830（12/09 クラウドす）：布陣の照らしの足し（fujin_fill.js）が、二条御所の信忠・村井の備（千百）を信長の脇＝寺の内に立てていた。二人は筋の段4で二条に出すので足さない
  fillSkip: ['織田信忠', '村井貞勝'],
  // K781（kaito 12/06「見渡すと左右にあまりいない・局地だけの再現は良くない」・12/07 クラウドわ）：左右の翼と奥は布陣の表の明智の五手（秀満・利三・光忠・藤田伝五・溝尾・安田）。
  //   光秀の本隊は四条の南に控えて寄せていない（二線・奥に立つだけ）。織田方は町屋から駆け付けた馬廻（湯浅甚介・小倉松寿ら）の小勢だけ（me＝一割強・味方の二線は無し）
  sayu: {
    first: /明智秀満|斎藤利三|明智光忠|藤田|溝尾|安田作兵衛|森蘭丸|湯浅|馬廻/,
    still: (name) => /明智光秀|本隊|織田信長|織田信忠|村井|二条/.test(name),
    me: 0.12,
  },
  uchisute: true, // 護衛と退却を優先し、首袋の案内を出さない。
  noticeOnce: true, // 同じ台詞と知らせは、この戦で一度だけ。
  immediatePhaseTasks: true, // 門を閉める下知と、門を守る下知を混ぜない。
  keepTaskLabel: true, // 退く下知を、近くの敵を倒す案内で上書きしない。
  keepGuardTaskLabel: true, // 槍の向きの案内でも、守る場所と退き口を残す。
  // 門の実物と画面端に同じ門形を使う。道の曲がり角は既存の経路で示す。
  destinationLandmark(rt) {
    const F = rt.flags;
    return !rt.G.lord && F.step < 3 && (F.hp === 2 || F.hp === 3) &&
      !gateFight(rt) && !gateDefending(rt) ? GATES.main : null;
  },
  destinationName(rt) {
    const F = rt.flags;
    if (!rt.G.lord && F.step < 3) {
      if (F.hp === 2 || F.hp === 3) return '表門';
      if (F.hp >= 4 && F.hp <= 7) return '信長';
    }
    return '';
  },
  namedGuideMarkers: true,
  // K1756-72（文句表 本能寺：能の場面で「ワキ」の名札が大きく浮く。意味が分からない）：能の役者の役の名は将の名ではないので、名札を出さない（描く数・重さは同じ）
  hideNameTag: (u) => /^(シテ|ワキ|笛方|小鼓方|大鼓方|太鼓方|地謡)$/.test(u?.name || ''),
  hideGuideSteps: true, // 道案内は次の旗と短い下知だけ。
  keepDestinationTask: true, // 戸口への短い案内を、遠い表門の案内に戻さない。
  routeDestinationSight: true, // 襖越しの床に到着の旗を貼らず、曲がり角の方向を示す。
  compactTravelArrow: true, // 道案内は一本。門とお堂の入口の印を主にする。
  moveGuideObstacles: rt => rt.flags.lamps, // 指と矢印を灯りから離す。
  openingFootSignOnly: true, // 開幕も足元の輪だけにし、本人を縦長の白枠で隠さない。
  guideArrowLength: 96, // 退避の線も足元の短い案内に収め、兵の列を横切らない。
  swipeArrowLength: 96,
  guideLinkLength: 48,
  routeFootsteps: true,
  routeTurnDistance: 6,
  floorArrowMaxPixels: 72, // 手前の床へ投影しても、兵より大きい矢印にしない。
  enemyCornerSign: true, // 描画側の指定に合わせ、狭い廊下の敵は細い四隅だけを示す。
  enemyFrameAtPosition: true, // 更新前の骨の位置で空の床を囲まず、敵の現在位置から測る。
  compactRetreatSign: true, // 狭い戸口では退避の旗と矢印を小さくし、足元を見せる。
  // 寺内の斬り合いを、なぞる練習の入力待ちで止めない。下知もすぐ見せ直す。
  pauseTurnPractice: false,
  dodgeTurnDuration: 3,
  dodgeTurnInterval: 24,
  treatmentControlInset: 224, // 携帯横では命の札の横へ置き、上の歩く輪とも重ねない。
  treatmentCrossSign: true, // 傷を止める場所は十字。護衛と退却の矢印と見分ける。
  namedDestinationLabel(rt, pos) {
    const F = rt.flags;
    return !rt.G.lord && F.step < 3 && (F.hp === 2 || F.hp === 3) &&
      !F.k15on && Math.hypot(pos.x - GATES.main.x, pos.z - GATES.main.z) < 8 ? '表門' : '';
  },
  // 道の先の床ではなく、最初にくぐる開口そのものへ矢印を置く。
  routeSignPoint(rt, goal) {
    if (!rt.G.lord && !rt.flags.k15on && rt.flags.step < 3 && (rt.flags.hp === 2 || rt.flags.hp === 3)) {
      gateFight(rt);
      if (rt.flags.gateApproach?.alive) goal = rt.flags.gateApproach.pos;
      // 庭から門へ直に通れるなら、途中の庭でなく表門そのものを示す。
      // 11/18 K365（クラウド12）：ピン・名前・札・本人が一コマに五〜六度呼ぶので、表門まで通れるかの確かめ（全ての壁をなめる）は同じコマ・同じ足もとでは一度だけ
      else if (rt.flags.entrancePos) {
        const E = rt.flags.entrancePos, p0 = rt.player.u.pos, C = rt.flags.entranceClear || (rt.flags.entranceClear = { t: -1 });
        if (C.t !== rt.t || C.x !== E.x || C.z !== E.z || C.px !== p0.x || C.pz !== p0.z) { C.t = rt.t; C.x = E.x; C.z = E.z; C.px = p0.x; C.pz = p0.z; C.ok = patrolClear(rt, E.x, E.z); }
        if (C.ok) goal = E;
      }
    }
    // 戻る入口の近くでは、外の供や縁側でなく堂内へ向ける。
    if (!rt.G.lord && !rt.flags.k15on && rt.flags.step < 3 && (rt.flags.hp === 4 || rt.flags.hp === 5) &&
        Math.hypot(rt.player.u.pos.x - HONDO_FRONT.x, rt.player.u.pos.z - HONDO_FRONT.z) < 24) goal = HONDO_IN;
    const p = rt.player.u.pos;
    let dx = goal.x - p.x, dz = goal.z - p.z;
    const sign = rt.flags.routeSign || (rt.flags.routeSign = { x: 0, z: 0 });
    if (sign.at > rt.t && sign.at <= rt.t + .5 && sign.gx === goal.x && sign.gz === goal.z &&
        Math.hypot(p.x - sign.px, p.z - sign.pz) < .4) return sign;
    sign.at = rt.t + .5; sign.gx = goal.x; sign.gz = goal.z; sign.px = p.x; sign.pz = p.z;
    sign.x = goal.x; sign.z = goal.z; sign.y = undefined; sign.door = false; sign.frame = null; sign.indoor = false; sign.corridor = false;
    // 共通の案内点は座標だけを写すため、元の道の角から向きを取り直す。
    const F = rt.flags;
    const route = F.hp <= 3 ? F.patrolGuide : F.hp <= 5 ? F.hondoGuide : F.hp === 6 ? F.mvGuide : F.hp === 7 ? F.guardGuide : F.escapeGuide;
    const direction = route && Math.hypot(route.x - goal.x, route.z - goal.z) < .01 ? route : goal;
    sign.dirX = direction.dirX; sign.dirZ = direction.dirZ;
    const halls = rt.flags.T?.halls;
    if (!halls) return sign;
    sign.indoor = halls.some(h => h.rec.state !== 2 && p.x > h.x0 && p.x < h.x1 && p.z > h.z0 && p.z < h.z1);
    // 曲がる床は開口探しで先へ飛ばさず、共通の折れ矢印へ渡す。
    const distance = Math.hypot(dx, dz);
    if (sign.indoor && distance > .6 && distance < 7 && Number.isFinite(sign.dirX) && Number.isFinite(sign.dirZ) &&
        Math.abs((dx * sign.dirZ - dz * sign.dirX) / distance) > .5 && patrolClear(rt, sign.x, sign.z) &&
        !this.sightBlocked(rt, p, sign, p.y + 1.2, p.y + 1.2)) {
      sign.y = goal.y ?? p.y;
      return sign;
    }
    // 角の床で案内を止めず、その先で最初にくぐる開口を探す。
    // 道の座標は動かさず、表示用の点だけを延ばす。
    if (sign.indoor && Math.hypot(dx, dz) < 7 && Number.isFinite(sign.dirX) && Number.isFinite(sign.dirZ)) {
      const ahead = F.routeSignAhead || (F.routeSignAhead = { x: 0, y: 0, z: 0 });
      ahead.x = goal.x + sign.dirX * 6; ahead.z = goal.z + sign.dirZ * 6; ahead.y = goal.y ?? p.y;
      goal = ahead; dx = goal.x - p.x; dz = goal.z - p.z;
    }
    // 庭から戻る時は東の入口を示し、横の壁の別の開口へ案内しない。
    if (goal === HONDO_IN && !sign.indoor && rt.flags.hondoFrame && p.x > -47) {
      sign.x = -46.9; sign.z = HONDO_FRONT.z;
      sign.y = rt.flags.hondoFrame[0].y - .12;
      sign.door = true; sign.frame = rt.flags.hondoFrame;
      sign.dirX = -1; sign.dirZ = 0;
      return sign;
    }
    const findExit = sign.indoor && !rt.G.lord && (rt.flags.hp === 2 || rt.flags.hp === 3 ||
      (rt.flags.hp === 4 || rt.flags.hp === 5) && p.z > 80);
    const probe = rt.flags.routeDoorProbe || (rt.flags.routeDoorProbe = { x: 0, y: 0, z: 0 });
    // 遠い戸口を斜めに見ると、背後の襖に肩位置を押され、本人が消える。
    // まず廊下に沿って角へ進み、戸口の前で庭へ向きを変える。
    if (findExit) for (const hall of halls) {
      if (hall.id !== 'goten' || hall.rec.state === 2 || p.x <= hall.x0 || p.x >= hall.x1 ||
          p.z <= hall.z0 || p.z >= 83.2) continue;
      const wall = hall.H.walls[0], x = -52, z = hall.z0;
      if (Math.abs(p.x - x) > 2.4) {
        probe.x = x; probe.z = 82.2; probe.y = hall.rec.y0;
        if (patrolClear(rt, probe.x, probe.z) && !this.sightBlocked(rt, p, probe, p.y + 1.2, probe.y + 1.2)) {
          sign.x = probe.x; sign.z = probe.z; sign.y = probe.y; sign.corridor = true;
          sign.dirX = Math.sign(x - p.x); sign.dirZ = 0;
          return sign;
        }
      }
      probe.x = x; probe.z = z + .55; probe.y = hall.rec.y0;
      if (Math.hypot(p.x - x, p.z - z) < .7 || !cameraDoorClear(hall, wall, x, p.y + 1.2) ||
          !patrolClear(rt, probe.x, probe.z) || this.sightBlocked(rt, p, probe, p.y + 1.2, probe.y + 1.2)) continue;
      const opening = routeDoorOpening(rt, hall, wall, x);
      if (opening.high - opening.low < .8 || !cameraDoorClear(hall, wall, opening.mid, hall.rec.y0 + 1.2)) continue;
      sign.x = x; sign.z = z; sign.y = hall.rec.y0; sign.door = true;
      routeDoorFrame(rt, sign, hall, wall, opening);
      return sign;
    }
    let nearest = 1;
    for (const hall of halls) {
      if (hall.rec.state === 2) continue;
      for (const wall of hall.H.walls) {
        const [ax, az, bx, bz] = wall, alongX = Math.abs(bz - az) < .001;
        // 外への札は、直線上でも間仕切りでなく外周の開口を指す。
        if (findExit && !(alongX ? az === hall.z0 || az === hall.z1 : ax === hall.x0 || ax === hall.x1)) continue;
        const delta = alongX ? dz : dx;
        if (Math.abs(delta) < .0001) continue;
        const t = ((alongX ? az - p.z : ax - p.x)) / delta;
        if (t <= .001 || t > nearest) continue;
        const cross = alongX ? p.x + dx * t : p.z + dz * t;
        if (cross < (alongX ? ax : az) || cross > (alongX ? bx : bz) ||
            !cameraDoorClear(hall, wall, cross, p.y + 1.2)) continue;
        const opening = routeDoorOpening(rt, hall, wall, cross);
        if (opening.high - opening.low < .8 || !cameraDoorClear(hall, wall, opening.mid, hall.rec.y0 + 1.2)) continue;
        const mid = opening.mid;
        const x = alongX ? mid : ax, z = alongX ? az : mid, d = Math.hypot(x - p.x, z - p.z);
        if (d > .7) {
          probe.x = x + (p.x - x) * .55 / d; probe.z = z + (p.z - z) * .55 / d; probe.y = hall.rec.y0;
          if (!patrolClear(rt, probe.x, probe.z) || this.sightBlocked(rt, p, probe, p.y + 1.2, probe.y + 1.2)) continue;
        }
        nearest = t; sign.x = x; sign.z = z;
        sign.y = hall.rec.y0; sign.door = true;
        routeDoorFrame(rt, sign, hall, wall, opening);
      }
    }
    // 直線が白壁へ当たる時は、手前から通れる開口を探す。
    // 兵の道や当たりは変えず、印だけを開いた襖・戸口へ寄せる。
    // 同じ間の味方や、目の前の曲がり角へ通れる時は、別の部屋の出口へ誘わない。
    // 廊下の次の角へ通れるなら、その道を保つ。外周の出口を探すために
    // 横の部屋へ印を移すと、視点まで襖へ向き、表門への合流が遅れる。
    if (!sign.door && (!patrolClear(rt, sign.x, sign.z) ||
        this.sightBlocked(rt, p, sign, p.y + 1.2, (sign.y ?? p.y) + 1.2))) {
      let best = Infinity;
      for (const hall of halls) {
        if (hall.rec.state === 2 || Math.abs(hall.rec.y0 - p.y) > 1.5) continue;
        for (const wall of hall.H.walls) {
          const [ax, az, bx, bz] = wall, alongX = Math.abs(bz - az) < .001;
          // 外周へ直接出られない時は、まず通れる間仕切りの戸口を示す。
          const low = alongX ? ax : az, high = alongX ? bx : bz;
          for (let cross = low + .5; cross < high - .4; cross += .6) {
            if (!cameraDoorClear(hall, wall, cross, hall.rec.y0 + 1.2)) continue;
            const opening = routeDoorOpening(rt, hall, wall, cross);
            if (opening.high - opening.low < .8 || !cameraDoorClear(hall, wall, opening.mid, hall.rec.y0 + 1.2)) continue;
            const x = alongX ? opening.mid : ax, z = alongX ? az : opening.mid;
            const d = Math.hypot(x - p.x, z - p.z);
            const score = d + Math.hypot(goal.x - x, goal.z - z);
            if (d < .7 || d > 24 || score >= best) continue;
            // 曲がり角の印が壁の手前で終わっても、その先の出口を示す。
            // 横や少し後ろにある戸口も候補にする。壁へ直進する代わりに、近い開口へ回る。
            if (sign.indoor && (score > Math.hypot(dx, dz) + 12 || d > Math.max(8, Math.hypot(dx, dz) + 4))) continue;
            // 開口の少し手前まで、人の幅で通れることを確かめる。
            probe.x = x + (p.x - x) * .55 / d; probe.z = z + (p.z - z) * .55 / d; probe.y = hall.rec.y0;
            if (!patrolClear(rt, probe.x, probe.z) || this.sightBlocked(rt, p, probe, p.y + 1.2, probe.y + 1.2)) continue;
            best = score; sign.x = x; sign.z = z; sign.y = hall.rec.y0; sign.door = true;
            // 回り道でも、空いた戸口の中央と幅に輪を合わせる。
            routeDoorFrame(rt, sign, hall, wall, opening);
          }
        }
      }
    }
    return sign;
  },
  // 寄せ手のいない庭へ逃げ続けず、戸口と曲がり角を通って護衛に戻る。
  routeGuidePriority(rt) {
    const F = rt.flags;
    if (rt.G.lord || F.step >= 3 || F.ending) return false;
    if (F.k15on) return !!F.k15at;
    // 守備の下知が先に出ても、まだ御殿や回廊にいる人には門までの道を残す。
    return !!((F.hp === 2 || F.hp === 3) && !gateFight(rt) && F.gateApproach?.alive ||
      F.hp === 1 || F.hp === 2 && !gateFight(rt) && (!F.gMain || F.patrolDistance > 10) ||
      F.hp === 3 && !gateDefending(rt) && !gateFight(rt) || F.escortShown || F.hp === 4 || F.hp === 6 || F.hp === 8 ||
      F.hp === 5 && (!F.hondoDirect || F.hondoDistance >= 6) ||
      F.hp === 7 && (!F.guardDirect || F.guardDistance >= 6 || !!F.heatZone));
  },
  // 曲がり角に着き、曲がった先まで通れる時だけ方向を教える。
  routeTurnReady(rt, sign = rt.flags.routeSign) {
    if (!sign || sign.door || !Number.isFinite(sign.dirX) || !Number.isFinite(sign.dirZ)) return false;
    const p = rt.player.u.pos, distance = Math.hypot(sign.x - p.x, sign.z - p.z);
    if (distance < .6 || distance > this.routeTurnDistance) return false;
    const ahead = rt.flags.turnGuideAhead || (rt.flags.turnGuideAhead = { x:0, y:0, z:0 });
    ahead.x = sign.x + sign.dirX * 2.5; ahead.z = sign.z + sign.dirZ * 2.5; ahead.y = sign.y ?? p.y;
    return patrolClear(rt, ahead.x, ahead.z) &&
      !this.sightBlocked(rt, p, ahead, p.y + 1.2, ahead.y + 1.2);
  },
  travelGuideLabel(rt, keepDestination = false) {
    const F = rt.flags;
    // 閉門後に門から離れても、済んだ閉門を命じ直さず守る場所と行いを示す。
    const gateTask = F.gMain ? '表門の内へ戻り、門の口で明智勢を防ぐ' : '表門へ走り、門を閉めて明智勢を入れない';
    if (F.step >= 5) return this.escapeGuideLabel(rt);
    if (F.step >= 3) return '御所の西の門へ';
    if ((F.hp === 2 || F.hp === 3) && gateFight(rt)) return '表門の口で明智勢を討て';
    // 戸口の枠と旗に添える札は、遠い門の行き先より先に示す。
    if (F.hp === 1) return F.k22 === 'look' ? '外の様子を確かめよ' : F.k22 === 'report' && !F.waitReached ? '上様へ急報せよ' : F.waitReached ? '上様のおそばで下知を聞け' : '上様のおそばに控えよ';
    if (F.hp === 4 || F.hp === 5) {
      if (F.hp === 4 && Math.hypot(rt.player.u.pos.x - HONDO_IN.x, rt.player.u.pos.z - HONDO_IN.z) < 6)
        return '本堂の東の縁で上様を守れ';
      const door = rt.nearestInteract();
      return door?.id === 'naka_tobira' && door.label !== '戸を開ける' ? '東の戸を通る' : '東の戸を開ける';
    }
    if (F.routeSign?.door && this.routeGuidePriority(rt)) return this.doorGuideLabel(rt);
    if ((F.hp === 2 || F.hp === 3) && F.gateApproach?.alive) return gateTask;
    if (gateDefending(rt)) return '表門の内で上様を守れ';
    if ((F.hp === 2 || F.hp === 3) && F.routeSign && !F.routeSign.indoor) return gateTask;
    if (F.routeSign?.corridor && this.routeGuidePriority(rt)) {
      return F.hp === 4 || F.hp === 5 ? '廊下の先から 本堂へ' : '廊下の先から 表門へ';
    }
    const sign = F.routeSign, p = rt.player.u.pos;
    if (sign && !sign.door && Number.isFinite(sign.dirX) && Number.isFinite(sign.dirZ)) {
      const dx = sign.x - p.x, dz = sign.z - p.z, distance = Math.hypot(dx, dz);
      if (this.routeTurnReady(rt, sign)) {
        const turn = (dx * sign.dirZ - dz * sign.dirX) / distance;
        if (Math.abs(turn) > .5) {
          const yaw = templeViewYaw(rt);
          const side = -sign.dirX * Math.cos(yaw) + sign.dirZ * Math.sin(yaw);
          return Math.abs(side) < .35 ? '角を曲がって進む' : side >= 0 ? '右へ曲がる' : '左へ曲がる';
        }
      }
    }
    if (sign?.indoor && !sign.door) {
      const yaw = templeViewYaw(rt);
      const dx = sign.x - p.x, dz = sign.z - p.z, distance = Math.hypot(dx, dz) || 1;
      const side = (-dx * Math.cos(yaw) + dz * Math.sin(yaw)) / distance;
      const forward = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / distance;
      if (forward < -.35) return side >= 0 ? '右へ向き直る' : '左へ向き直る';
      return side > .4 ? '右の角へ' : side < -.4 ? '左の角へ' : '旗まで進む';
    }
    // 印と任務札では同じ短い行き先を使う。
    if (!keepDestination) {
      if (F.hp === 6) return F.escortShown ? '御殿へ退く上様の所へ戻る' : '上様と御殿へ退く';
      if (F.hp === 8) return this.escapeGuideLabel(rt);
    }
    // 戸口の印にも行き先を添える。守りへの合流と退却を同じ「ここへ」にしない。
    if (F.hp === 2 || F.hp === 3) {
      const sign = F.routeSign;
      if (sign?.door) return this.doorGuideLabel(rt);
      if (sign && !sign.door && !sign.indoor) return gateTask;
      if (!(F.patrolDistance > 10 && sign?.indoor)) return gateTask;
      // 敵の増減で札を切り替えず、いま通る戸口の動作を短く保つ。
      return '次の印へ進む';
    }
    if (F.hp === 4 || F.hp === 5) return '本堂の上様のもとへ進む';
    if (F.hp === 6) return F.escortShown ? '御殿へ退く上様の所へ戻る' : '上様と御殿へ退く';
    if (F.hp === 7) return '奥の信長へ';
    if (F.hp === 8) return this.escapeGuideLabel(rt);
    return F.hp === 1 ? '上様のおそばへ進む' : '本能寺の境内を上様のもとへ';
  },
  doorGuideLabel(rt) {
    const hp = rt.flags.hp;
    if (hp <= 3) return '表門へ出る戸を通る';
    if (hp <= 5) return '本堂へ入る戸を通る';
    if (hp === 6) return '御殿へ退く戸を通る';
    if (hp === 7) return '御殿の奥へ通る';
    return '裏門へ退く戸を通る';
  },
  waitOrderLabel(rt, reached) {
    if (!rt.G.lord && rt.flags.hp === 1) return rt.flags.k22 === 'look' ? '外の様子を確かめよ' : rt.flags.k22 === 'report' && !reached ? '上様へ急報せよ' : reached ? '上様のおそばで下知を聞け' : '上様のおそばに控えよ';
  },
  escapeGuideLabel(rt, point = rt.missionGuide?.pos) {
    if (!rt.G.lord && rt.flags.step === 5) return '京の外れへ 逃げよ';
    if (!rt.G.lord && rt.flags.step >= 6) return '使者の家へ';
    if (!rt.G.lord && rt.flags.hp === 8) return '裏門から 外へ退け';
    const place = rt.flags.step >= 3 ? '二条御所の西の門' : rt.flags.hp === 1 ? '上様のおそば' : rt.flags.hp <= 3 ? '表門の内' : rt.flags.hp <= 5 ? '本堂の口' : '御殿の控えの間';
    if (!point) return `${place}へ退け`;
    const target = point;
    const p = rt.player.u.pos, yaw = templeViewYaw(rt);
    const side = -(target.x - p.x) * Math.cos(yaw) + (target.z - p.z) * Math.sin(yaw);
    return `${place}で${Math.abs(side) < .5 ? '旗へ逃げる' : side > 0 ? '右へ逃げる' : '左へ逃げる'}`;
  },
  // 退避先の共通の旗と同じ言葉で示す。
  dodgeLabel(rt) { return this.escapeGuideLabel(rt); },
  dodgeGuideLabel(rt, reached) { return reached ? '退避の印で構える' : this.escapeGuideLabel(rt); },
  treatmentGuideLabel(rt, cue) {
    const p = rt.player;
    if (p.treatmentReady) return p.treating ? '手当てを押し続ける' : '「手当て」を三秒長押し';
    if (!cue?.valid) return '敵から離れ、味方の後ろへ';
    if (Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius) return '十字まで戻ろう';
    if (!p.treatmentShelter(p.u.pos)) return '敵が近い。味方の後ろへ';
    if (p.treatmentNext > rt.t) return `次の手当てまで${Math.ceil(p.treatmentNext - rt.t)}秒`;
    if (p.u.lastHitT <= 6) return `足を止め、あと${Math.max(1, Math.ceil(6 - p.u.lastHitT))}秒待つ`;
    if (p.inCombatT > 0) return '構えを解き、戦いの息を整える';
    return '足を止め、攻撃をやめて手当て';
  },
  retreatGuideLabel(rt, reached) {
    const cue = rt.hud.retreatGuide;
    if (cue?.active && cue.valid && cue.treatment) return this.treatmentGuideLabel(rt, cue);
    if (reached) return '退避の印で構える';
    if (rt.flags.step >= 5) return this.escapeGuideLabel(rt, cue?.valid ? cue : undefined);
    if (rt.flags.step >= 3) return '西の門の内へ';
    if (rt.flags.hp === 8) return this.escapeGuideLabel(rt, cue?.valid ? cue : undefined);
    // 襖や部屋に入る下知と取り違えず、足元の退避印と行動を名指す。
    if (cue?.active && cue.valid) return this.escapeGuideLabel(rt, cue);
    return '味方の後ろへ';
  },
  distanceText(rt, distance) {
    if (!rt.G.lord && (rt.flags.hp === 4 || rt.flags.hp === 6)) return '';
    if (!rt.G.lord && rt.flags.hp === 1) return rt.flags.waitReached ? '輪に着いた' : '旗の輪へ進む';
    if (!rt.G.lord && rt.flags.hp === 2) return '';
    return '';
  },
  namedGuideTarget(rt) {
    const F = rt.flags;
    return !rt.G.lord && !F.k15on && F.step < 3 && !F.ending && F.nb?.alive ? F.nb : null;
  },
  // ---- 稲生の水準（10/25）。信長で遊ぶ時は今まで通り ----
  missionSingleLine: true,
  holdUnstack: true, // 11/19 り：章0の act bot 96秒 光秀の備13人が本陣 (-98,119) で hold のまま重なる★★。共通の渦の散らし（depth_reserve.js holdUnstack）
  stackAllAttack: true, // 11/18 そ：act bot 562秒 goten で明智光忠15人が attack のまま重なる★★。狙い無しで重なる attack 組を渦に散らす
  goalsAllRows: true, // 表門から使者の家まで、済んだ持ち場も含めて五つを並べる。
  goalsKeepCompleted: true, // 知らせを託した後も、締めが終わるまで達成印を残す。
  nameTagLimit: 5, // 五つの目標の札が出ても、上様と小姓衆の名を出す枠を残す。
  hideMissionDots: true,
  // 二条御所が落ちた後は一人で京を落ちる。御所に残って討死した村井貞勝らを組頭として呼び戻さない（kumi_lead.js）
  get kumiLead() { return !(honnoLive?.flags?.step >= 5); },
  goalSignUnitNoLabel: true, // 頭上の▼に「ここを攻める」などの字を添えない（kaito 10/23 字は使わない）
  goalSignNoLabel: true,
  enemyTriangleSigns: true, enemyTrianglesWithPin: true, // K422（kaito 11/20）：明智の兵の頭上に敵の赤い▼。行き先のピンの間も消さない
  // K702（kaito 11/26「境内に赤い三角が数十並ぶ」）：▼は一番近い相手（狙った相手・自分を斬りに来る相手を先に）一人だけ。頭上の交差刀（field_signs）も同じ一人
  quietFoeSigns: true, foeSignNear: { r: 25, n: 1 },
  // K698（kaito 11/26「この一印象も本当にくそ」：廊下でカメラが頭の真後ろに寄り、白い頭巾が画面の下半分を塞いだ）：
  //   壁に畳まれて頭から 1.05m 内まで寄ったら、頭と肩を描かない目（player_camera.js の closeFp）へ移す（前は 0.9m。1.3m では襖の前で一人称が長く続いた）
  closeFpNear: 1.05,
  enemySignVisible: (rt, u) => honnoNearFoe(rt) === u,
  nearbyAllySignLimit: 0,
  noDodgeCard: true,
  noPlayerFoot: true, // 足元の白い輪は出さない（ちらつきの元）。
  quietMiss: true, // 外れは音なし。当たりの音・よろけ・血しぶきだけで手応えを示す。
  mapMissionEnemy: true, // 小さな地図にも、狙う敵と寄せの頭の印を出す。
  missionPinFallback: true, // 退く段は今まで通りの道の印（戸口・曲がり角）へ任せる。
  missionPinCaption: '',
  missionDetail: () => '',
  missionStatus: () => '',
  // 段ごとの一行。討った・着いた瞬間に、いまの戦場から決め直す。
  missionHeading(rt) {
    const F = rt.flags;
    if (rt.G.lord || F.ending || rt.over) return '';
    if (F.k15on) return rt.objectives.find(o => o.id === 'main' && !o.state)?.text || '';
    // 目標は場所と行い。敵の▼は頭上の印に任せ、右上の一行は場所を言い続ける（kaito BM）
    if (F.step === 4) return '二条御所の西の門を守れ';
    if (F.step === 5) return '京の北の木戸へ逃げろ';
    if (F.step >= 6) return '使者の家へ';
    if (F.step >= 3 || F.hp >= 9) return '二条御所へ向かえ';
    return ({ 1: '表の庭で明智勢へ構えよ', 2: F.gMain ? '表門で明智勢を防げ' : '表門を閉めて守れ', 3: '表門で明智勢を防げ', 4: '本堂の信長のもとへ', 5: '本堂で信長を守れ',
      6: '信長と御殿の奥へ退け', 7: '御殿の奥で信長を守れ', 8: '裏門から京へ逃げろ' })[F.hp] || '';
  },
  // 寄せの頭（侍）が近い時は、その人へ大きな▼。
  commanderTarget(rt) {
    const u = honFoe(rt);
    if (!u?.group) return null;
    if (u.type === 'samurai' || u.type === 'busho') return u;
    const me = rt.player.u.pos;
    for (const o of u.group.units) if (honFoeOk(o) && (o.type === 'samurai' || o.type === 'busho') &&
      Math.hypot(o.pos.x - me.x, o.pos.z - me.z) < 10) return o;
    return null;
  },
  missionSignTarget(rt) { return honFoe(rt); },
  // 11/10 関所3：行き先のピンを始めから終わりまで切らさない。任務の印も目標の表も行き先を持たない間（門が破れた直後の表庭・
  //   堂の口で寄せ手が途切れた間など。描かずの通しで十〜四十秒ピン無し）は、本能寺の段は表門の内か上様の居場所へ立てる。
  goalSignTarget(rt) {
    const d = honMissionTarget(rt);
    if (d && !d.enemy && Number.isFinite(d.x)) return d;
    const g = honGoalTarget(rt);
    if (g) return g;
    const F = rt.flags, me = rt.player?.u?.pos;
    if (!me || rt.over || F.ending || rt.G.lord || F.step >= 3 || F.hp >= 8) return null;
    const nb = F.nb, q = F.honLast || (F.honLast = { x: 0, z: 0 });
    const p = F.hp >= 4 && nb?.alive && !nb.gone ? nb.pos : PT.gateIn;
    if (Math.hypot(p.x - me.x, p.z - me.z) < 3) return null;
    q.x = p.x; q.z = p.z;
    return q;
  },
  // 守る段：近い敵がいれば一番近い一人へ、いなければ持ち場へ刺したまま。退く段は道の印へ任せる（undefined）。
  missionPin(rt) {
    const F = rt.flags;
    // 11/10 関所3：静かな夜明け前（上様のおそばに控えよ）は任務の印が手引きに拾われず、ピンが寺の外の一番近い明智勢（178m）を指していた。
    //   上様へ、寺の中の道（見回りの道を逆に）に沿って立てる。
    // 11/19 クラウドせ（章0 前夜）：茶席の座・寝床へ、その場の印をそのまま
    if (F.k15stage === 'zenya' && F.k15at?.at && rt.player.u.alive) {
      const p = F.k15at.at(), q = F.honEve || (F.honEve = { x: 0, z: 0 });
      q.follow = q.fire = q.gate = q.footRing = q.treatment = q.area = q.turn = q.passage = q.enemy = q.defend = q.waiting = q.arrived = false;
      q.doorFrame = null; q.y = undefined; q.defensePoint = null; q.unit = null; q.r = q.hide = 1.2;
      q.x = p.x; q.z = p.z; q.route = false; q.dirX = q.dirZ = undefined;
      return q;
    }
    if (F.k15stage === 'shizuka' && F.nb?.alive && rt.player.u.alive && !rt.G.lord) {
      const me = rt.player.u.pos, nb = F.nb.pos, q = F.honQuiet || (F.honQuiet = { x: 0, z: 0 });
      q.follow = q.fire = q.gate = q.footRing = q.treatment = q.area = q.turn = q.passage = q.enemy = q.defend = q.waiting = q.arrived = false;
      q.doorFrame = null; q.y = undefined; q.defensePoint = null; q.unit = null; q.r = q.hide = 4;
      const pick = Math.hypot(nb.x - me.x, nb.z - me.z) >= 8 && !patrolClear(rt, nb.x, nb.z) ? honAhead(rt, QUIET_PATH) : null;
      if (pick) { q.x = pick[0]; q.z = pick[1]; } else { q.x = nb.x; q.z = nb.z; }
      q.route = false; q.dirX = q.dirZ = undefined;
      return q;
    }
    // 11/10 関所3：上様と御殿へ退く段は、道の印が足元の一歩先に立って「着いた」と見て消え、bot が本堂と渡りの間で迷って火に巻かれた。
    //   退く道（MOVES）の上で、見通せる一番先の角へ立てる。
    const escPts = F.hp === 8 && F.step < 3 && HONNO_ESCAPE_PATHS[F.escapePath];
    if ((F.hp === 6 && F.mv && MOVES[F.mv] || escPts) && !F.ending && !F.k15on && rt.player.u.alive && !rt.G.lord) {
      const pts = escPts || MOVES[F.mv].pts, end = pts[pts.length - 1], me = rt.player.u.pos, q = F.honMove || (F.honMove = { x: 0, z: 0 });
      q.follow = q.fire = q.gate = q.footRing = q.treatment = q.area = q.turn = q.passage = q.enemy = q.defend = q.waiting = q.arrived = false;
      q.doorFrame = null; q.y = undefined; q.defensePoint = null; q.unit = null; q.r = q.hide = 4; q.route = false; q.dirX = q.dirZ = undefined;
      const guide = escPts ? F.escapeGuide : F.mvGuide;
      const pick = guide || honAhead(rt, pts) || end;
      q.x = guide ? pick.x : pick[0]; q.z = guide ? pick.z : pick[1];
      return q;
    }
    // 11/19 cloud-06（中学生 bot 1310：落ちる段で印は木戸の71m 先・近くに敵なしのまま三十秒迷った。この戦は字幕も声の無い台詞も出ない）：
    //   京の通りの上で、本人より北の次の辻を印にする（絵で道を示す）。木戸が近ければ木戸
    if (F.step === 5 && !F.ending && rt.player.u.alive && !rt.G.lord) {
      const me5 = rt.player.u.pos, q5 = F.escPin || (F.escPin = { x: 0, z: 0 });
      q5.follow = q5.fire = q5.gate = q5.footRing = q5.treatment = q5.area = q5.turn = q5.passage = q5.enemy = q5.defend = q5.waiting = q5.arrived = false;
      q5.doorFrame = null; q5.y = undefined; q5.defensePoint = null; q5.unit = null; q5.r = q5.hide = 5; q5.route = false; q5.dirX = q5.dirZ = undefined;
      const pts5 = [[KYO_ST, -82], [KYO_ST, KYO_TSUJI[0]], [KYO_ST, KYO_TSUJI[1]], [OUT.x, OUT.z]];
      const nx5 = pts5.find((w) => w[1] < me5.z - 8) || [OUT.x, OUT.z];
      q5.x = nx5[0]; q5.z = nx5[1];
      // 御所の内では、棟の西の脇を北へ回って北の口へ（moveWay と同じ道）
      if (K380WEST && me5.x < NIJO_GATE.x + 1 && Math.abs(me5.z - NIJO.z) < NIJO.h + 6) {
        q5.x = NIJO_WEST_IN.x; q5.z = NIJO_WEST_IN.z;
      } else if (Math.abs(me5.x - NIJO.x) < NIJO.h && Math.abs(me5.z - NIJO.z) < NIJO.h) {
        if (me5.z > NIJO_BACK.z + 6) { if (me5.x > NIJO.x - 12) { q5.x = NIJO.x - 14; q5.z = me5.z; } else { q5.x = NIJO.x - 14; q5.z = NIJO_BACK.z + 4; } }
        else { q5.x = NIJO_BACK.x; q5.z = NIJO_BACK.z - 3; }
      } else if (K1225NS && Math.abs(me5.x - NIJO.x) < NIJO.h + 0.5 && me5.z >= NIJO.z + NIJO.h - 0.5 && me5.z < NIJO.z + NIJO.h + 15) {
        // 12/25 23:55 UTC クラウド本能寺の持ち主（act bot --mobile 2332 1189〜1960秒：本人が御所の南の築地の外 (47〜65,-28) に出て、印が北の辻 (54,-82)＝御所の中を真っ直ぐ指し、
        //   塀に当たったまま十三分進めず切り上げ）：南の塀の外では、塀に沿って西の角の外まで歩かせ、そこから角の外の道（nijoCorner）で北の口へ回す。?k1225ns=0 で前
        q5.x = NIJO.x - NIJO.h - 4; q5.z = NIJO.z + NIJO.h + 1.5;
      } else nijoCorner(me5, q5);
      return q5;
    }
    if (!honDefending(rt) || !rt.player.u.alive) return undefined;
    const me = rt.player.u.pos, q = F.honPin || (F.honPin = { x: 0, z: 0, r: 5, hide: 5 });
    q.follow = q.fire = q.gate = q.footRing = q.treatment = q.area = q.turn = q.passage = false;
    q.doorFrame = null; q.y = undefined; q.defensePoint = null; q.unit = null; q.enemy = false; q.defend = false;
    q.waiting = false; q.arrived = false;
    const u = honFoe(rt);
    if (u) {
      // 槍の届く近さでは頭上の▼に任せ、足元にピンを重ねない。
      if (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 5) return null;
      q.unit = u; q.enemy = true; q.x = u.pos.x; q.z = u.pos.z; q.r = q.hide = 3;
      return q;
    }
    const post = honPost(rt);
    if (!post) return undefined;
    q.x = post.x; q.z = post.z; q.r = q.hide = 5; q.defend = true;
    q.waiting = true; q.arrived = Math.hypot(me.x - post.x, me.z - post.z) < 5;
    return q;
  },
  taskLabel(rt, text) {
    const F = rt.flags;
    if (rt.G.lord || F.step >= 3 || F.k15on) return text;
    if (F.hp === 6) return F.escortShown ? '御殿へ退く上様の所へ戻る' : '上様と御殿へ退く';
    // 火の知らせを一時の台詞だけに任せず、熱を受けている間は行き先と一緒に残す。
    if (F.T?.heatWarm > 0 && F.hp >= 4 && F.hp <= 8) {
      return this.routeGuidePriority(rt) ? this.travelGuideLabel(rt) : '火から離れろ';
    }
    // 補足が畳まれても、離れたままで失敗するまでの猶予を主の札に残す。
    if (F.escortShown && F.hp <= 7) return F.hp === 7 ? '御殿の上様の所へ戻る' : F.hp >= 4 ? '本堂の上様の所へ戻る' : '表門の上様の所へ戻る';
    // 門番が口の者を押し出して閉められる。敵の近さで閉門の案内を隠さない。
    if (F.hp === 2 && !F.gMain && rt.nearestInteract()?.id === 'gate') return '門を閉める';
    const enemy = rt.guideEnemy?.alive ? rt.guideEnemy : rt.missionGuide?.closeEnemy;
    if (F.hp >= 2 && !this.routeGuidePriority(rt) && !F.heatZone &&
        enemy?.alive && !enemy.gone && !enemy.woundOut && !enemy.fleeing &&
        Math.hypot(enemy.pos.x - rt.player.u.pos.x, enemy.pos.z - rt.player.u.pos.z) < 4.5)
      return '目の前の明智勢を討て';
    if (F.hp === 7 && F.heatZone) {
      const p = rt.player.u.pos, Z = F.heatZone;
      return p.x > Z.x0 && p.x < Z.x1 && p.z > Z.z0 && p.z < Z.z1
        ? '火から離れ、控えの間へ退け' : '上様を守れ';
    }
    if ((F.hp === 2 || F.hp === 3) && gateFight(rt)) return '表門の口で明智勢を討て';
    if (F.hp >= 2 && this.routeGuidePriority(rt)) return this.travelGuideLabel(rt, true);
    if (F.hp === 2) {
      if (F.gMain) return '門の内を守る';
      if (Math.hypot(rt.player.u.pos.x - GATES.main.x, rt.player.u.pos.z - GATES.main.z) > 6) return this.travelGuideLabel(rt, true);
      return '門を閉める';
    }
    return ({ 1: F.k22 === 'look' ? '外の様子を確かめよ' : F.k22 === 'report' && !F.waitReached ? '上様へ急報せよ' : F.waitReached ? '上様のおそばで下知を聞け' : '上様のおそばに控えよ', 3: '上様を守れ', 4: this.travelGuideLabel(rt, true), 5: !F.hondoDirect || F.hondoDistance >= 6 ? this.travelGuideLabel(rt, true) : '上様を守れ',
      6: this.travelGuideLabel(rt, true), 7: '上様を守れ', 8: this.escapeGuideLabel(rt) })[F.hp] || text;
  },
  taskTimeLabel: () => '', // 稲生の水準：残り秒の字は出さない（失敗までの猶予は変えない）。
  retryAdvice(rt, info) {
    // 傷で倒れた時は共通の手当ての助言を残す。護衛失敗では実際の役目を示す。
    if (info.down || rt.G.lord) return '';
    const F = rt.flags;
    if (F.step === 5) return '辻の敵と斬り合わず、京の外れの木戸へ走ろう';
    if (F.step >= 6) return '使者の家へ知らせを届けよう';
    if (F.step >= 3) return '御所の西の門の内で、信忠様を守ろう';
    if (F.hp === 6) return '渡り廊下を通り、上様と御殿へ退こう';
    if (F.hp === 8) return '御殿の西の口を抜け、裏門から逃げよう';
    return `${honnoReturnLabel(rt)}しよう`;
  },
  escortGuideTarget(rt) {
    const F = rt.flags;
    return !rt.G.lord && F.step < 3 && F.hp === 6 && !F.ending ? F.nb : null;
  },
  placeFrame(rt) {
    // 本堂の入口も道の旗で示す。同じ下知の札と大枠を重ねない。
    return null;
  },
  // 二条は守備の七十秒と退却の九十秒で締める。
  // 寺からの移動が遅れても、共通の八分制限で守備の下知を打ち切らない。
  pacingWait: (rt) => !!rt.flags.ending || (!rt.G.lord && (rt.flags.hp === 9 || rt.flags.step >= 3)),
  // 11/21 持ち主 クラウド（K582 の関所）：要件書 honnoji_req_1118.md 48「通常15分を超えてよい・推奨17〜20分」なのに、共通の打ち切り十八分（1080秒）で
  //   寺を落ちる段（hp8）の途中に刻限負けが三回に一回出た（act bot 1066・1080・1090秒）。段の長さは詰めず、打ち切りだけを二十一分へ（越前・賤ヶ岳と同じ）
  // 本能寺の終局に千百秒を要した場合も、裏門から二条へたどり着く時間を残す。
  pacingCap: 1500,
  missionDangerText(rt) {
    if (rt.flags.step >= 5) return '危ない！ 足を止めず木戸へ';
    if (rt.flags.step >= 3) return '危ない！ 西の門の内で守れ';
    if (rt.flags.escortShown) return '上様と離れた！ そばへ戻って守れ';
    if (rt.flags.hp === 2) return '危ない！ 近い敵を払い、表門へ';
    if (rt.flags.hp === 4) return this.travelGuideLabel(rt);
    if (rt.flags.hp === 6) return '危ない！ 上様と御殿の奥へ退け';
    return '危ない！ 上様の前の敵を払え';
  },
  introPlace: '京 本能寺（油小路蛸薬師）',
  introTaskFirst: true,
  // 11/6 fix61（kaito 五4）：始まりの札は戦の名・年・味方対敵・二三行だけ。人物の説明は出さない。
  introSides: { a: '織田方 約百', b: '明智勢 一万三千' },
  introPeople: [],
  introText: (rt) => rt.G.lord ? '夜明け前、明智勢が寺を囲んだ。寄せ手を防ぎ、御殿の奥へ退け。'
    : '六月二日の夜明け前、御殿の廊下で鬨の声と鉄砲の音に目を覚ます。',
  introGoal: '表門から御殿の奥まで上様を守り、京を落ちて知らせを託す',
  battleVoices: { lines: {
    ally: { encircle1: ['敵が回り込む。上様の前を守れ'], encircle2: ['上様の前の敵を斬り、囲みを抜けよ'], ambient: ['煙を吸うな。口を袖で覆え', '火が迫る。仲間の退く道を空けよ', '倒れた者がおる。残る者で口を支えよ'] },
    enemy: { ambient: ['門を押せ！　信長は寺の中じゃ！'], nanori: ['明智の先手じゃ！　参る！'],
      waver: ['退け、退け！'], breaking: ['退け、退け！'],
      push: ['門を押せ！'], pushing: ['奥へ踏み込め！'] },
  } },
  armySignals: false, // 不意の襲撃。各隊の自動合図は止め、場面の突撃・退却だけ台本で鳴らす。
  noAllyReports: true, // 寺の中の声は使番に運ばせない（遅れて届く「○○殿より」を出さない）。
  // 11/10 関所4：一万三千の寄せ手の一波が退いただけで「敵の隊が崩れた」の大きな見出しを出さない（明智は崩れない）。
  bannerAllowed: (rt, t) => !/隊が崩れた/.test(t),
  noWake: true, // 寺の各口へ出す波だけを実兵にし、外の囲みと自動増援を重ねない。
  noFujinWake: true, // 11/20（cloud-05 の数え・honnoji_street_count_1120.md）：全戦共通の K457 の起こし（fujin_wake.js）が四方の通りの備（六角ほか）を起こして寺へ寄せ、北の通りが空いた。通りの備は台本の波以外では動かさない
  enemyTactics: { flank: false }, // 狭い境内では野戦の大回りで塀の外へ出ず、各口から攻める。
  // 01/02 15:30 UTC クラウド本能寺の持ち主（K582 alarm「表門」・escape「京の外れ」に着いて六秒なにも起きない の根を次の回で取るため）：
  //   bot の「着いて何も起きない」の行に、段の秒・門との間・門へ移る数え・京の外れとの間を書く（遊びには効かない・読むだけ）
  arriveNote(rt) {
    const F = rt.flags, p = rt.player.u.pos, r = (v) => Math.round(v * 10) / 10;
    const dg = Math.min(Math.hypot(p.x - PT.gateIn.x, p.z - PT.gateIn.z), Math.hypot(p.x - GATES.main.x, p.z - GATES.main.z));
    return `hp${F.hp} step${F.step} 段${r(rt.t - (F.pT || 0))}秒 本人(${r(p.x)},${r(p.z)}) 門${r(dg)} 門の数え${r(F.gateNearT || 0)} 見回り${r(F.patrolDistance ?? -1)} gMain${F.gMain ? 1 : 0}` +
      (F.step === 5 ? ` 外れ${r(Math.hypot(p.x - OUT.x, p.z - OUT.z))} 信忠${F.tadaFallen ? 1 : 0} 着${F.outReached ? 1 : 0}` : '');
  },
  guideMarker(rt) {
    const F = rt.flags;
    if (rt.G.lord) return F.lstep >= 3 ? 'fire' : F.lstep === 2.5 ? 'rishi' : F.lstep === 2 ? 'oku' : F.lstep === 1.5 ? 'court' : 'gE';
    if (F.k15on) return F.k15at ? 'k15' : null;
    if (F.hp === 1 && F.k22 === 'look') return null; // 要件書25：表門で旗を見ている間は、上様の輪を指さない
    if (F.step >= 3) return F.step >= 6 ? 'shisha' : F.step === 5 ? 'out' : 'ng';
    if ((F.hp === 2 || F.hp === 3) && !gateFight(rt) && F.gateApproach?.alive) return 'next';
    if ((F.hp === 2 && F.gMain && F.patrolDistance <= 10) || ((F.hp === 2 || F.hp === 3) && gateFight(rt))) return null;
    if (F.hp === 7 && F.heatZone) return 'next';
    // 壁越しの上様より、実際に通れる口を指す。近づいたら人の印へ戻す。
    if (F.hp === 3 && !gateDefending(rt)) return 'next';
    if (F.hp === 5 && (!F.hondoDirect || F.hondoDistance >= 6)) return 'next';
    if (F.hp === 7 && (!F.guardDirect || F.guardDistance >= 6)) return 'next';
    return F.hp === 1 || F.hp === 2 || F.hp === 4 || F.hp === 6 || F.hp === 8 ? 'next' : 'nb';
  },
  guardLabel: () => '信長を守ろう',
  guardName: () => '織田信長',   // 11/8 critic60：守る相手の名を他の名札と同じ書き方に
  keraiSpearOnly: true,   // 11/8 critic60 七1：寝間着の家臣に鉄砲を持たせない
  // 寺の供も共通の兵種配分で鉄砲・弓へ替えない。二条の鉄砲組と明智の射手は各配置で指定する。
  keepMix: true,
  guardTarget(rt) {
    const F = rt.flags;
    if (F.k15on || F.ending || rt.over || !rt.player.u.alive) return null;
    // 遠い主君を指す盾で戸口の道案内を隠さない。合流してから護衛の印へ替える。
    const close = gateDefending(rt) ||
      F.hp === 5 && F.hondoDirect && F.hondoDistance < 6 ||
      F.hp === 7 && F.guardDirect && F.guardDistance < 6 && !F.heatZone;
    if (rt.G.lord || F.step >= 3 || !close || !F.nb?.alive) return null;
    const p = rt.player.u.pos, nb = F.nb.pos;
    // 門を守っていても、まだ襖の奥にいる上様へ盾を重ねない。
    if (Math.hypot(nb.x - p.x, nb.z - p.z) >= 12) return null;
    // 札と視点から繰り返し呼ばれても、壁の検査は五回／秒まで。
    if (!(F.guardSightAt > rt.t)) {
      F.guardSightAt = rt.t + .2;
      // 本人に見えても、肩越しの視点では柱や襖が上様を隠すことがある。
      // その時は壁へ盾を貼らず、既存の道案内を使う。
      const camera = rt.camera.position;
      F.guardSightClear = !this.sightBlocked(rt, p, nb, p.y + 1.6, nb.y + 1.2) &&
        !this.sightBlocked(rt, camera, nb, camera.y, nb.y + 1.2);
    }
    return F.guardSightClear ? F.nb : null;
  },
  botOrders: true, // 守り・退き口の道を、人ごとの突進で上書きしない。
  // 矢玉への横歩きも、専用の退路と同じく炎・襖・柱を横切らない。
  botCoverBlocked: (rt, from, to) => !guardClear(rt, to.x, to.z, from),
  // 本堂から御殿、二条の守備と退却は専用の道を使う。離れた味方への共通の退避で持ち場を離れない。
  botEvacuating: (rt) => !rt.G.lord && ((rt.flags.hp >= 4 && rt.flags.hp <= 8) || (rt.flags.step >= 3 && rt.flags.step <= 6)),
  prelude: false,   // 静かな寺に突然の襲撃：溜めない（prelude.js）
  spawn: { x: PATROL_START.x, z: PATROL_START.z, heading: PATROL_START.heading },
  maxFramedFov: 60, // 10/28 始まりの廊下で視点が壁に寄り画角が百度まで広がって、柱と梁が額縁に見えた。広げる上限を六十度に。
  quietOpen: (G) => !G.lord,   // 11/19 前夜の章から始まるので、開戦の法螺と陣太鼓は朝の鉄砲の後に鳴らす（zenya.js）
  noHorse: true,   // 本能寺の変だけは馬に乗れない（kaito 10/2。寺の中で戦う）
  playerGunAmmo: 59,   // K639 ⑨（kaito 11/22「途中から火縄銃が使えなくなる」）：本人の弾を二十→六十に（倒れた鉄砲足軽から拾う道は残す）
  mapBack: true, mapRange: 170,   // 11/15 K338（天王寺の物差し・K315）：右上の地図を戻し、寺を囲む明智の備と二条御所も点で見せる
  cornerEnemyGuide: true, // 敵の四隅と刀の印で、戸口の旗と見分ける。
  playerFootSignOnly: true, // 自分は白い足元の輪、狙う敵は頭上の矢印で見分ける。
  groundGuideRings: true,
  softGuideRings: true, // 任務の輪は地面に沿う淡い光。任務の意味は既存の札で示す。
  smallTaskAreas: true, // 狭い堂内を白い大輪で覆わず、足元に小さな印を残す。判定の広さは保つ。
  compactGuardGuide: true, // 護衛の盾を小さくし、上様の顔と近い兵の刃を見せる。
  noFieldMap: true,   // 稲生の標準：小さな地図は出さず、行き先のピンと敵の印に絞る
  mapBack: true, mapRange: 170,   // 11/16 K338 クラウドせ（天王寺の物差し・K315）：右上の角に地図を据え、寺を囲む明智の陣と二条への道も点で見せる
  // 11/1 点付け（本能寺：bot が六回に六回倒れた）：一太刀の重さ（kaito 11/1 C）は残し、満ちた命から一秒の内に二の太刀が続けて入って
  //   討たれるのを止める。刃が入った後の八秒は次の刃が通らない（構え直して退く間）。矢玉と火傷は別。
  // 11/1 京の町を抜ける段と使者の家を足した（戦が一分ほど長くなる）：足軽の筋では、刃の後の間を十二秒に（信長の筋は八秒のまま）
  burnFloor: 0.08, // 11/1：燃える御殿・町の火の熱だけでは倒れない（寺の火・広間の火と同じ一割弱）。熱と咳と画面の赤みは残す
  // 11/18 K358：本堂の縁の場面（上様が弓を引き、中庭を埋める明智勢が縁へ押し寄せる三分）は、命三倍の寄せ手が十歩の内に三十〜百人群がり、
  //   act bot が毎回この段で倒れた。寄せ手の数（K352：寺の中を明智でいっぱいに）は変えず、この場面の間だけ受ける傷を六割に（刻を稼ぐ場面。外の段の重さは変えない）
  // 一太刀の床（構えずに受けた侍の刃は命の六割）も、本堂の籠城の間だけ同じ六割を掛ける（66→40。二太刀で深手・三太刀で倒れる）
  floorMult(rt) { return honnoji.takenMult(rt); },
  takenMult(rt) { const F = rt.flags, p = rt.player?.u?.pos; return !rt.G?.lord && (F.hp >= 4 && F.hp <= 7 || F.hp === 8 && p && inTera(p.x, p.z) || F.k15stage === 'en' || F.k15stage === 'kairo' || F.k15stage === 'omote' || F.k15stage === 'uradori') ? (F.hp === 4 || F.hp === 5 ? 0.5 : 0.6) : 1; },   // 12/05 kaito2 毎時 K439（act bot 0717：裏門を出た西の通りの段で、見張りの三人でなく通りに残る油小路・六角・溝尾の備の鉄砲と足軽に四十秒で囲まれ865秒で倒れた＝寺を出た所で加減が切れていた）：裏通りの段も六割   // 12/05 クラウド 本能寺の持ち主（act bot 0339：表庭の段だけ籠城の加減が抜け、門の段の傷のまま本堂の西の隅で囲まれ371秒で倒れた）：表庭（omote）も六割   // 11/19 クラウドせ（act bot 0359：end1 619秒、上様が戸を立てた後の御殿の控えの間で明智光忠の侍の一太刀53が四秒おきに二度＝籠城の加減が⑧で切れていた）：⑧も寺の内に居る間は同じ籠城の加減（寺を出た京の通りは今まで通り）   /* ④⑤（縁・本堂の内）は五割：侍の一太刀33・四太刀で倒れる */   // 表門が破れた後の籠城（④〜⑦）。司令塔 11/18：難しさの側で整える（寄せを遅らせ・敵を減らし・供を厚くしたのと合わせて）。侍の一太刀66→40で、三太刀で倒れる重さは残す
  noMissionCall: true, // 任務の文は右上の札だけ（左上の知らせに同じ文を重ねない）
  attackWarningDelay: 1, // 11/18 K358：打たれる前に迫る向きを1秒知らせ、構える・退く間を残す（一太刀の重さ・囲まれたら死ぬ強さは変えない。姉川・三方ヶ原と同じ）
  meleeGrace: { rate: 1, burst: 1, interval: 3.5, kaito: true },   // 11/18 kaito「少し軽く」：猶予を三秒半に戻す（kaito の決めなので共通の限り一秒八を掛けない）   // 二秒半では act bot が三回続けて討たれた（明智を強くした後）。四秒＝敵の中で立ち止まれば十秒ほどで討たれる   // 11/17 kaito（K352）「敵百人に囲まれても打たれない・死なない」：刃の後の猶予を十二秒（大名は八秒）から共通の二秒半へ
  //   （前の値：get interval() { return honnoLive && !honnoLive.G?.lord ? 12 : 8; }）
  // 命の戻りは一秒に一割（共通の下限は三分）。この戦は五分あまり堂・御殿で斬り合い続け、三分では一太刀ごとの傷が戻り切らず削り倒された。
  playerRegen: 0.1,   // 稲生の標準：戦っていない間は命が戻り、血も止まる（player_hurt.js）
  playerTaken: 0.8,   // 11/18 kaito「少し軽く」：傷を八割に戻す（共通の下限と同じ）。明智の数と寺の中の兵の多さは保つ   // 11/17 kaito（K352）「敵が攻撃してこない・囲まれても死なない・自分は甲冑を着ていない」：傷を五割に減らすのをやめる（寝間着・小袖の者は守りが薄い）
  // 身の回りの当時の場（timeslip_field.js）。天正十年六月二日は今の六月末・梅雨の晴れ間の明け方。
  // 乾いた砂利の境内と町の通りに、明智勢の矢・倒れた槍・脱げた陣笠・桔梗の旗。堂の中と町家の中には置かない。
  timeslip: {
    // 新暦六月二十一日・梅雨の晴れ間の明け方。乾いた砂埃でなく、夜露と前夜の雨で湿った土と小さな水たまり。
    wet: 0.4, dust: 0.1, trample: 0.08, debris: 0.9, arrows: 1,
    grass: 0x7e9452, grassTints: [0xffffff, 0xe0e6c0], grassH: 0.7, tallGrass: 0.15,
    flagColors: [0x6a88b0, 0xe8e4d8, 0x1e1c1a],
    fights: [...Object.values(GATES).filter(g => g && g.x != null).map(g => [g.x, g.z, 18]), [HONNO.x, HONNO.z, 40], [NIJO_GATE.x, NIJO_GATE.z, 16]],
    skip: (x, z) => inTera(x, z) ? (courtBuildingDistance(x, z) < 1.6 || !inTera(x, z, -2.5)) :
      !(STREET_X.some(s => Math.abs(x - s) < 2.6) || STREET_Z.some(s => Math.abs(z - s) < 2.6)),
  },
  world: {
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物（MB係四）
    // 西南の光秀本陣とその後方の退路も、地面と移動の範囲に収める。
    groundHalf: 240,
    moveLim: 230,
    lowHumanDetail: 16, // 門と室内の斬り合いは保ち、遠い兵の細部だけ軽くする。
    noArrowRain: true, // 数人の弓に数十本の追加矢を重ねない。実際に射た矢と壁・屋根の遮蔽は残す。
    roundedFire: true,
    contactShadows: true, // 画質「高」でも味方と本人の足元に共用の柔らかな陰を残す。
    contactDust: true, // 近い押し合いだけ低い砂埃。共通の毎秒四つの上限を使う。
    fireLightLift: 1.35, // 既存の灯りの枠で、燃える柱と近い人への照り返しを残す。
    gravelCourt: { x0: TERA.x0, x1: TERA.x1, z0: TERA.z0, z1: TERA.z1, color: /[?&]honsand=old/.test(globalThis.location?.search || '') ? [.62, .60, .55] : [.46, .44, .40],   // 11/19 K365 クラウド34：夜明け前の寺の火と空の回り光（hI 2.1）の下で、0.62 でもまだ庭一面が白く飛んでいた。湿った砂ほどへ（?honsand=old で前）
        // 11/18 K365 クラウド34：0.80 は新雪ほどの白さで、旧暦二日（月の無い夜明け前）の庭が曇りの昼の明るさに見えた。白砂の照り返しほどへ
    pathZ: 50, pathX: -64, pathWidth: 0.95, buildings: COURT_BUILDINGS, garden: COURT_GARDEN },
    opaqueCorpses: true, // 亡骸は床に残し、片付ける時まで薄くしない。
    bloodScale: 0.6, // 11/19 クラウドし（写真の目 874×402・40秒）：門の段で本人の足もとの砂利に二歩幅の赤い染みが三つ並び、赤い塗り板に見えた。要件書37（血より手・背中・炎）に合わせ跡を六割に
    allyPersonalSpace: 1.25,
    noboriBand: 3, noboriScale: 2.2, noboriFactions: ['akechi'],   // 11/14 クラウドせ（K292・K295 図鑑「水色の桔梗の旗が塀を越えて入る」）：寄せる明智の足軽三人に一人を高い幟に。織田の小姓・馬廻は今のまま
    ordinaryFlagStride: 2, // 11/14 クラウドし（K295 図鑑「水色の桔梗の旗が塀を越えて入る」）：三人に一本では関所の写真に桔梗の旗がほぼ写らず、二人に一本へ。隊旗と名のある者の旗は残す。
    fallenHelmets: true,
    variedMarch: true, livingSpearHedge: true, // 列と人数を保ち、歩調・呼吸・押し返す手元を一人ずつずらす。
    fallPaceSpread: 0.35, groundedFalls: true, // 膝が折れる間をずらし、横倒しの胴と槍を地面で支える。
    settleSideFalls: true, settleFallenLimbs: true, settleFallenBody: true, // 遠目の亡骸も腰と胸を支え、手足だけ接地した宙の胴を残さない。
    contactFalls: true, // 胴が地へ着いてから音と低い埃。板床では土煙を出さない。
    seed: 1582 + 6,
    noKisetsu: true,     // K1895：御殿の中の戦なので舞う物は出さない
    time: 'night',       // 11/8 critic60 八1：夜明け前の闇から始める（二条へ移る時に朝の光へ）
    wind: [0.4, -1],
    // 11/8 critic60 八1：境内も庭も苔の斑の迷彩に見えた。寺の境内と通りは草を置かず、掃いた土の庭にする
    grassMix: (x, z, pd) => inTera(x, z) || pd < 2.5 ? 0 : 0.5,
    gateRoofBacking: true,   // 11/8 critic60 八1：表門の屋根を内から見て垂木だけの骨組みに見えた。野地板を通す
    nightLift: 1.8,    // 携帯でも足もとと門が見える明るさ（夜の持ち上げの下限の少し上）
    fogFar: 200,
    // 11/20 クラウドわ（kaito_now 2『四方の通りを明智の本物の兵で埋める』）：夜と煙で見通し（world.vis）が八十 m に縮み、寺の内から百 m 先の通りの兵は体が消え、
    //   百十 m まで出る指物だけが通りに並んでいた（50秒 指物 670 本のうち体の無い物 455）。四方の通りまで体を描く（遠い兵は軽い兵の束＝IMP で描く）
    bodySight: 130,
    muddy: 0,
    // 通りは境内と堀の手前で切り、寺の庭を町の道が横切らないようにする。
    paths: [...STREET_X.flatMap((s) => s > TERA.x0 - 4 && s < TERA.x1 + 4 ? [[[s, -170], [s, TERA.z0 - 4]], [[s, TERA.z1 + 4], [s, 170]]] : [[[s, -170], [s, 170]]]),
      ...STREET_Z.flatMap((s) => s > TERA.z0 - 4 && s < TERA.z1 + 4 ? [[[-170, s], [TERA.x0 - 4, s]], [[TERA.x1 + 4, s], [170, s]]] : [[[-170, s], [170, s]]]),
      [[KYO_ST, NIJO_BACK.z - 2], [KYO_ST, -175]], ...KYO_TSUJI.map((z) => [[0, z], [110, z]])],
    height,
    // 先頭の道だけでは後列が塀へ斜めに寄る。各兵も表門の芯を通す。
    moveWay(army, u, want) {
      // 1/2 kaito2：控えの間の仕切り（x −57）は戸口（z 89）一つ。「寝床で休め」で寝床の印が仕切り越しに真っすぐ指し、遊び手が襖を押し続けて前夜が進まなかった。
      //   仕切りの向こうへ行く時だけ、戸口の手前 → 向こうを踏む（本人だけ。矢印 hud_route.js も同じ道）。紙 docs/specs/k2_honno_door_0102.md・?k0102hd=0 で前
      if (u?.isPlayer && want) { const q = hikaeDoor(u, want); if (q) return q; }
      if (K1226NH && u?.isPlayer && want && u.pos.z > NH_Z0 && u.pos.z < NH_Z1 && Math.abs(u.pos.x - KYO_ST) < 16) { const q = nhWay(army, u, want); if (q) return q; }
      // 11/19 cloud-06（中学生 bot 1501：落ちる段で本人が二条御所の内 (50,-45) から北の (54,-82) へ真っ直ぐ向かい、御殿の棟（中心 56,-56）の西の壁に掛かって150秒止まった）：
      //   本人が御所の内に居て行き先が御所より北の時だけ、棟の西の脇を北へ回り、北の口から出る。ほかの兵は触らない
      if (u?.isPlayer && want && want.z < NIJO_BACK.z - 2 && Math.abs(u.pos.x - NIJO.x) < NIJO.h && Math.abs(u.pos.z - NIJO.z) < NIJO.h) {
        const q = u._nijoOut || (u._nijoOut = { x: 0, z: 0, botRadius: 2 });
        if (u.pos.z > NIJO_BACK.z + 6) {
          if (u.pos.x > NIJO.x - 12) { q.x = NIJO.x - 14; q.z = u.pos.z; } else { q.x = NIJO.x - 14; q.z = NIJO_BACK.z + 4; }
        } else { q.x = NIJO_BACK.x; q.z = NIJO_BACK.z - 3; }
        return q;
      }
      // 11/22 クラウド 本能寺の持ち主（act bot 0640：落ちる段で本人が御所の西の塀の外 (24〜28,-68〜-78) から北の通りへ真っ直ぐ向かい、塀に掛かって百秒足踏み）：
      //   本人が御所の塀の東西の外に居て行き先が御所より北の時は、塀の角の外を回る
      if (u?.isPlayer && want && want.z < NIJO_BACK.z - 2) { const q = u._nijoCorner || (u._nijoCorner = { x: 0, z: 0, botRadius: 2 }); if (nijoCorner(u.pos, q)) return q; }
      // 12/05 クラウドし（act bot 0225：前夜から来た「外の様子を確かめよ」で寝床 (-61,89) から表門へ真っ直ぐ向かい、書院の廊下 (-55〜-62,81) の南の壁に
      //   二十秒掛かって門の三十m 手前で打ち切り）：本人が書院の内に居て行き先が南の時だけ、部屋の襖の口 → 廊下 → 南の壁の口 (-52/-68/-71) を踏む。
      if (u?.isPlayer && want && want.z < 79 && u.pos.x > -72.8 && u.pos.x < -49.2 && u.pos.z > 80.4 && u.pos.z < 94.8) {
        const q = u._gotenOut || (u._gotenOut = { x: 0, z: 0, botRadius: 0.7 });
        const near = (xs) => xs.reduce((a, b) => Math.abs(b - want.x) < Math.abs(a - want.x) ? b : a);
        if (u.pos.z > 83.5) { const ox = u.pos.x < -65 ? near([-70.6, -67]) : u.pos.x < -57 ? -62 : -54; q.x = ox; q.z = 82.3; }
        else { q.x = near([-71, -68, -52]); q.z = 78.8; }
        return q;
      }
      // 上様は隊の先の点へまっすぐ寄らず、移る道の点を一つずつ踏む。角を省くと渡り廊下の壁に掛かって止まる。
      const g = u.group;
      if (g?.honnoFollowPath && g.order === 'path' && g.path && !u.target && !u.atk && !u.swing) {
        if (u._honnoWayPath !== g.path) { u._honnoWayPath = g.path; u._honnoWayI = 0; }
        let i = u._honnoWayI;
        // 今より先の点で一番近い点へ（押されて道を外れても、後ろの点へ戻らない）。踏めば次へ。
        const last = Math.min(g.pathIdx, g.path.length - 1);
        let best = i, bd = i <= last ? Math.hypot(g.path[i][0] - u.pos.x, g.path[i][1] - u.pos.z) : 0;
        const prt = u._honnoPrt || (u._honnoPrt = { army, world: army.world, flags: {} });
        for (let j = i + 1; j <= last; j++) { const d = Math.hypot(g.path[j][0] - u.pos.x, g.path[j][1] - u.pos.z); if (d < bd && patrolClear(prt, g.path[j][0], g.path[j][1], u.pos)) { bd = d; best = j; } }
        const next = Math.min(best + 1, g.pathIdx, g.path.length - 1);
        i = bd < 1.2 && patrolClear(prt, g.path[next][0], g.path[next][1], u.pos) ? next : best;
        while (i < last) {
          const a = g.path[i], n = g.path[i + 1];
          if (Math.hypot(n[0] - u.pos.x, n[1] - u.pos.z) < Math.hypot(n[0] - a[0], n[1] - a[1]) - 0.3 && patrolClear(prt, n[0], n[1], u.pos)) i++; else break;
        }
        u._honnoWayI = i;
        if (i < g.pathIdx && i < g.path.length) {
          // 見通せる一番先の点（三つ先まで）へ。人や柱で点に寄れなくても、角の先が見えれば進む。
          // どの点も見えない時は隊の持ち場へ任せる（壁越しの点を追って、別の口から外へ出て行かない）。
          for (let j = Math.min(g.pathIdx, i + 3, g.path.length - 1); j >= i; j--) {
            if (!patrolClear(prt, g.path[j][0], g.path[j][1], u.pos)) continue;
            // 今の点に立ったまま先の点が棟の陰で見えない時は、先を歩く隊の要へ寄る（11/13 クラウドわ：裏手の明智勢の遅れた足軽が
            //   北の破れ目の内 (-66,-11) に立ち、次の点 (-58,37) が棟の陰で、隊が去った後も二十秒以上その点に立っていた）
            if (j === i && j < g.pathIdx && Math.hypot(g.path[j][0] - u.pos.x, g.path[j][1] - u.pos.z) < 1.5
              && g.anchor && Math.hypot(g.anchor.x - u.pos.x, g.anchor.z - u.pos.z) > 3 && patrolClear(prt, g.anchor.x, g.anchor.z, u.pos)) return want;
            const q = u._honnoWayWant || (u._honnoWayWant = { x: 0, z: 0 });
            q.x = g.path[j][0]; q.z = g.path[j][1];
            // 狭い道も全員を同じ一点へ集めない。通れる時だけ左右の列を保つ。
            if (g.units.length > 1) {
              const dx = q.x - u.pos.x, dz = q.z - u.pos.z, length = Math.hypot(dx, dz);
              if (length > 0.1) {
                const side = u.slot % 2 ? 0.45 : -0.45;
                const x = q.x + dz / length * side, z = q.z - dx / length * side;
                if (patrolClear(prt, x, z, u.pos)) { q.x = x; q.z = z; }
              }
            }
            return q;
          }
          // 寺の外の町屋の間に押し出され、道の点がどれも家の向こうの時は、近い通りへ出る。通りからは角が見通せる
          //   （11/11 クラウドし act bot：脇門の明智勢の遅れた足軽が東の町屋の間 (-17,37) で北東の角が見えず二十秒以上止まった）。
          if (!inTera(u.pos.x, u.pos.z, 3) && !onTownStreet(u.pos.x, u.pos.z, 1.5)) {
            let sx = u.pos.x, sz = u.pos.z, sd = Infinity;
            for (const v of STREET_X) { const d = Math.abs(u.pos.x - v); if (d < sd && patrolClear(prt, v, u.pos.z, u.pos)) { sd = d; sx = v; sz = u.pos.z; } }
            for (const v of STREET_Z) { const d = Math.abs(u.pos.z - v); if (d < sd && patrolClear(prt, u.pos.x, v, u.pos)) { sd = d; sx = u.pos.x; sz = v; } }
            if (sd < 30) { const q = u._honnoWayWant || (u._honnoWayWant = { x: 0, z: 0 }); q.x = sx; q.z = sz; return q; }
          }
          return want;
        }
      }
      // 隊が着いた後（塀を打つ・斬り掛かる）も、塀の外に遅れた者は隊の持ち場へ真っ直ぐ寄らず、角を回る道の点を踏む
      //   （11/11 クラウドわ act bot：裏手の明智勢の遅れた侍が東の通り (-21,32) から北の塀へ直に寄せ、東の築地に押し付けられて止まった）
      // 北の築地の破れ目の際（塀の線から六歩の内）に残った者も同じ（11/11 21時 クラウドか act bot：隊が着いて attack になった後、
      //   遅れた侍が破れ目 (-64,-16) で41m 先の上様へ直に寄せ、境内の棟に阻まれて二十秒以上止まった）。
      if (g?.honnoRoute && g.order !== 'path' && !u.target && !u.atk && !u.swing
        && (!inTera(u.pos.x, u.pos.z, 4) || u.pos.z < TERA.z0 + 6)
        && ((g.anchor && Math.hypot(g.anchor.x - u.pos.x, g.anchor.z - u.pos.z) > 8
          && !patrolClear(u._honnoPrt || (u._honnoPrt = { army, world: army.world, flags: {} }), g.anchor.x, g.anchor.z, u.pos))
          // 持ち場は見えても、寄せる先（遠い敵）が築地の向こうの時も同じ（11/11 クラウドふ：東の築地の外 (-31,-8) で塀越しの敵へ寄せて止まった）
          || (!inTera(u.pos.x, u.pos.z) && Math.hypot(want.x - u.pos.x, want.z - u.pos.z) > 8
            && !patrolClear(u._honnoPrt || (u._honnoPrt = { army, world: army.world, flags: {} }), want.x, want.z, u.pos)))) {
        // 隊の持ち場が築地の向こう（見通せない）で、塀から四歩より外の時だけ。塀の口の前で持ち場と道の点を行き来させない
        //   （四歩の内まで寄せると、破れ目 (-66,-16) の内外で行き来して六人が重なった）。
        const R = g.honnoRoute, prt = u._honnoPrt;
        let i = u._honnoRouteI || 0;
        // 塀の内へ入った者は、外の道の点（角・塀の外）へ戻さない
        if (inTera(u.pos.x, u.pos.z)) while (i < R.length - 1 && !inTera(R[i][0], R[i][1])) i++;
        while (i < R.length - 1 && Math.hypot(R[i][0] - u.pos.x, R[i][1] - u.pos.z) < 1.5) i++;
        for (let j = Math.min(R.length - 1, i + 3); j > i; j--) if (patrolClear(prt, R[j][0], R[j][1], u.pos)) { i = j; break; }
        // 塀の外へ押し戻されて今の点が築地の向こうになった時は、見える手前の点（角）へ戻る
        if (!inTera(u.pos.x, u.pos.z) && !patrolClear(prt, R[i][0], R[i][1], u.pos)) for (let j = i - 1; j >= 0; j--) if (patrolClear(prt, R[j][0], R[j][1], u.pos)) { i = j; break; }
        u._honnoRouteI = i;
        const q = u._honnoWayWant || (u._honnoWayWant = { x: 0, z: 0 });
        q.x = R[i][0]; q.z = R[i][1];
        return q;
      }
      // 南の勝手口の外（築地の線より南）から境内の敵へ寄る明智勢は、口の芯を通す。真っ直ぐ寄ると口の東の築地に押し付けられる
      //   （11/11 クラウドさ act bot：門が破れた後、宿坊から回る明智勢が口の東 (-43〜-45,104) で十四歩先の敵へ寄せたまま止まった）。
      if (g && g.honnoHp != null && g.order !== 'assault' && !g.gate?.alive && u.pos.z > TERA.z1 - 0.6
        && Math.abs(u.pos.x - GATES.katte.x) < 10 && want.z < TERA.z1 - 0.5 && want.x > TERA.x0 && want.x < TERA.x1) {
        const q = u._honnoKatteWant || (u._honnoKatteWant = { x: 0, z: 0 });
        const off = Math.abs(u.pos.x - GATES.katte.x);
        q.x = GATES.katte.x + (off > 0.9 ? Math.sign(u.pos.x - GATES.katte.x) * 0.3 : 0);
        q.z = off > 0.9 ? TERA.z1 + 1.5 : TERA.z1 - 3;
        return q;
      }
      if (!u.group?.honnoMainEntry || u.pos.x < GATES.main.x - 1.6 || want.x >= GATES.main.x) return want;
      const q = u.honnoEntryWant || (u.honnoEntryWant = { x: 0, z: 0 });   // 後から組へ入った者（騎馬の先手など）も持つ（11/16 クラウドし act bot：80秒で落ちた）
      q.z = GATES.main.z + (u.slot % 2 ? 0.6 : -0.6);
      // 塀の内側へ押された後列も、まず塀沿いに門の口へ寄る。
      // ここで内へ斜めに向かうと、東の宿坊の壁（-33、66〜74）へ突っ込む。
      q.x = Math.abs(u.pos.z - q.z) > 0.8
        // 築地の線の上（-31.6〜-31）に押し付けられた者も、塀から三歩離れて沿う（11/11 クラウドは act bot：(-31,13) で十八回止まった）
        ? (u.pos.x > GATES.main.x - 0.6 ? GATES.main.x + 3 : u.pos.x)
        : GATES.main.x - 3;
      return q;
    },
    tint(x, z, h, c) {
      // 灰白の砂利、暗い石畳、軒際一・五メートルの踏まれた土。
      if (inTera(x, z)) {
        const v = 0.025 * Math.sin(x * 0.19) * Math.cos(z * 0.23);
        const garden = Math.hypot(x - COURT_GARDEN.x, z - COURT_GARDEN.z);
        if (garden < COURT_GARDEN.r + 1) c.setRGB(0.34 + v, 0.39 + v, 0.25 + v);
        else if (courtPaving(x, z)) c.setRGB(0.43 + v, 0.42 + v, 0.38 + v);
        else if (courtBuildingDistance(x, z) < 1.5) c.setRGB(0.48 + v, 0.40 + v, 0.29 + v);
        else {
          // 広い境内が一色の板に見えないよう、夜露の湿りの斑・掃き目の筋・粗い粒の点を重ねる（設営時だけ）。
          const damp = Math.sin(x * 0.31 + z * 0.17) * Math.sin(z * 0.27 - x * 0.11);
          const sweep = Math.sin(x * 1.7 + z * 2.3) * Math.cos(x * 2.1 - z * 1.3);
          const grit = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
          const k = 0.07 * damp + 0.03 * sweep + (grit - 0.5) * 0.08;
          // 中庭は掃き清めた白砂（10/28）。灰の砂利に見えないよう地の色を上げ、斑は残す。
          c.setRGB(0.74 + v + k, 0.71 + v + k * 0.95, 0.64 + v + k * 0.85); // 雪に見えない灰の混じる白砂（手本の境内の砂利）
        }
        return;
      }
      // 御所の囲い内も掃き清めた土。緑の地色から庭一面の草が生えないようにする。
      if (Math.abs(x - NIJO.x) < NIJO.h && Math.abs(z - NIJO.z) < NIJO.h) {
        const v = 0.47 + 0.025 * Math.sin(x * 0.7) * Math.cos(z * 0.9);
        c.setRGB(v + 0.05, v, v - 0.07); return;
      }
      const onSt = onTownStreet(x, z);
      if (onSt) c.lerp({ r: 0.52, g: 0.47, b: 0.38 }, 0.5);
    },
    clear: (x, z) => inTera(x, z, 6) || onTownStreet(x, z) || (Math.abs(x) < 130 && Math.abs(z) < 150),
    trees: 160,
    tufts: 1400,
    treeDensity: (x, z) => (inTera(x, z, 6) ? 0 : Math.abs(x) < 140 && Math.abs(z) < 160 ? 0.02 : 0.6),
    // 境内が雪原のように地平まで空かないよう、本堂の脇と北の宿坊の手前に古木を数本（手本 docs/layout-ref/honnoji/01）。道と堂の口は外す。
    groves: [{ x: HONNO.x - 6, z: HONNO.z + 8, r: 6, n: 6 }, { x: NIJO.x + 6, z: NIJO.z + 6, r: 6, n: 6 },
      // 12/05 19:40 クラウド 本能寺の持ち主（K421 の前後の写真・前夜の能：この林の一本 (-55.5,63.1) が地謡座の床に、(-52.5,60.1) が舞台の屋根の際に立ち、
      //   松が能舞台を突き抜けて見えた）：林の芯を舞台と回廊の間の空きへ東に三 m 寄せ、東西を半分に詰める（本数・乱数の使い方は同じ。木は当たりを持たない）
      { x: -50, z: 63, r: 3, n: 3, sx: 0.5 }, { x: -38, z: 26, r: 3, n: 3 }],
    camPull: 1.0,
    // 11/18 クラウドさ（⑥写真の悪い所・60秒）：頭を打たれて落ちた陣笠が持ち主から離れて表庭に一枚だけ残り、夜の篝の下で黒い円盤（穴）に見えた。一宮・小田原と同じく落とさない
    hatDropRate: 0,
    fleeOut: (x, z) => Math.abs(x) > 170 || Math.abs(z) > 170,
  },

  *setup(rt) {   // K112：段の間で一コマ返す（yield。battle.js finishBuild）
    honnoLive = rt; { const _r = honnoLive; _r?.cleanupTasks?.add?.(() => { if (honnoLive === _r) honnoLive = null; }); }   // K481 cloud-28：戦を閉じたら手放す（残ると次の戦の間も兵・地形が丸ごと残った）
    // 段が変わる時の中央の青い札（右上の任務と同じ字）が 874×402 で画面の4割を食っていた（11/11 クラウドけの見回り）。
    // 天王寺岡山と同じく青い札は出さず、残る中央の知らせは任務の札の左の細い帯に置く。この戦だけに効かせる。
    if (typeof document !== 'undefined' && !document.getElementById('honno-cc-style')) {
      const st = document.createElement('style'); st.id = 'honno-cc-style';
      st.textContent = `
html:root body #hud:has(#h-prog[data-battle="honnoji"]) #center-call { left:30vw; right:auto; top:calc(48px + env(safe-area-inset-top,0px)); width:32vw; }
html:root body #hud:has(#h-prog[data-battle="honnoji"]) #center-call .cc.blue { display:none !important; }
html:root body #hud:has(#h-prog[data-battle="honnoji"]) #center-call .cc { max-width:100%; box-sizing:border-box; padding:4px 6px; font-size:16px; line-height:1.35; letter-spacing:0; }`;
      yield 1; document.head.appendChild(st);
    }
    // 戦を出たら手放す（持ったままだと戦がまるごと残った。11/8 docs/crash_1108.md）
    rt.cleanupTasks?.add(() => { if (honnoLive === rt) honnoLive = null; });
    // 11/1 点付け（本能寺：bot が六回に六回倒れた）：共通の既定（kaito 11/1 C）は二十六歩の内の十人が本人へ走る。この戦は寺の塀の内の
    //   狭い庭と堂で、表庭の明智勢のほぼ全員が馬廻を素通りして本人へ集まり、侍の一太刀（命の六割）を続けて浴びた。本人へ寄るのは
    //   十四歩の内の、表庭で三人・堂と御殿で五人まで。ほかは馬廻・近習と斬り合う（乱戦の見た目と寄せ手の数は変えない）。
    if (rt.army) {
      const pull = () => { const hp = rt.flags.hp || 0; return hp === 2 || hp === 3 ? 3 : 5; };
      const A = rt.army, base = {};   // 大名の戦（lord）は共通の値のまま
      yield 1; Object.defineProperty(A, 'playerPullMax', { configurable: true, get: () => rt.G?.lord ? base.pull : pull(), set(v) { base.pull = v; } });
      Object.defineProperty(A, 'playerReach', { configurable: true, get: () => rt.G?.lord ? base.reach : 14, set(v) { base.reach = v; } });
    }
    // 11/2：共通（player_pressure.js）は戦の定めでなく world の定め（def.world の写し）から playerAtkMax を読む。戦の定めの二人までが届かず四人のままだった。
    // 11/21 クラウド（K431 kaito「敵が自分を攻撃してこない」）：侍・足軽は本人の二・二m から打ちかかる（刃の届く上限 reach+0.6 の内。共通の既定 reach×0.92 では一・七〜二・四m で回るだけだった）
    if (rt.world?.def && !rt.G.lord) rt.world.def.playerReachPlus = 0.5;
    yield 1; if (rt.world?.def) Object.defineProperty(rt.world.def, 'playerAtkMax', { configurable: true, get: honnojiAtkMax });   // 手は外で作る（設営の中の手は戦を抱え、閉じた戦が残った。11/17 記憶の測り）
    // 初めの札は下知を切らず、本文だけ指や鍵で送れるようにする。この戦を出たら外す。
    const hud = document.getElementById('hud'), introStyle = document.createElement('style');
    hud?.setAttribute('data-honnoji', '');
    introStyle.textContent = `
#hud[data-honnoji] #intro:has(#intro-go) > .card { display:flex; flex-direction:column; align-items:stretch; }
#hud[data-honnoji] #intro .intro-reading p { margin:8px 0; }
#hud[data-honnoji] #intro .intro-reading .date { letter-spacing:.08em; line-height:1.6; text-wrap:balance; }
#hud[data-honnoji] #intro .intro-reading .ttl { font-size:clamp(28px, 4vw, 48px); margin:8px 0; }
#hud[data-honnoji] #intro .intro-reading .rule { margin:8px auto; }
#hud[data-honnoji] #intro .intro-reading { width:100%; min-height:0; flex:1 1 auto; overflow-y:auto; touch-action:pan-y; pointer-events:auto; overscroll-behavior:contain; }
#hud[data-honnoji] #intro-go { flex-shrink:0; }
#hud[data-honnoji] #objectives .destination-distance { font-size:20px; line-height:1.4; }
/* 右上の目標の一行は、頭上の▼が出ていても消さない（kaito BM「目標が出ない」） */
html body #hud[data-honnoji] #h-prog#h-prog, html body #hud[data-honnoji].action-guide #h-prog#h-prog { display:block !important; }
html:root body #hud#hud#hud[data-honnoji].jk #h-prog#h-prog#h-prog:not(.goal-mode) > .pg-st { display:block !important; }
/* 印は一つだけ（kaito AS・AT）：行き先は頭上の▼（#goal-sign）に任せ、古い道案内の矢印とピンは描かない。火付け・話す札は残す。 */
html body #hud[data-honnoji]:has(#goal-sign:not([hidden])) #mission-goal:not(.fire-action):not(.talk-action) svg { display:none !important; }
/* 携帯横でも危険の下知を二行で読める。日付より今の行動を先に見せる。 */
@media (max-height:500px) {
  html body #hud[data-honnoji] #battle-notices:not(.choosing) #objectives:not(.expand) li.cur :is(.obj-text,.obj-now),
  html body #hud[data-honnoji] #battle-notices:not(.choosing) #objectives:not(.expand) .battle-action:not([hidden]) {
    font-size:max(24px, calc(24px * var(--text-scale, 1))) !important;
    line-height:1.4 !important;
  }
  html body #hud[data-honnoji] #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
    max-height:min(33vh, calc(100% - var(--notice-top, 64px) - var(--notice-floor, 96px))) !important;
  }
  html body #hud[data-honnoji] #battle-notices #battle-message .battle-notice.warn {
    font-size:max(15px, calc(15px * var(--text-scale, 1))) !important; line-height:1.45 !important;
  }
  #hud[data-honnoji] #battle-notices:has(.battle-notice.warn:not([hidden])) #situation { display:none !important; }
}
/* 大きい画面では地図の左に知らせを置き、北の門と退き道の印を空ける。 */
@media (min-width:901px) and (min-height:501px) {
  html:not(.touch) body #hud[data-honnoji] #battle-notices:not(.choosing),
  html:not(.touch) body #hud[data-honnoji].mission-visible #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
    left:auto !important; right:calc(216px + env(safe-area-inset-right, 0px)) !important;
    top:calc(16px + env(safe-area-inset-top, 0px)) !important; bottom:auto !important;
    width:min(320px, 28vw) !important; max-height:calc(100% - 216px) !important;
  }
  html:not(.touch) body #hud[data-honnoji] #battle-notices #objectives:not(.expand) :is(li.cur,.obj-text,.obj-now,.battle-action) {
    font-size:max(20px, calc(20px * var(--text-scale, 1))) !important;
    white-space:normal !important; overflow-wrap:anywhere; line-height:1.4 !important;
  }
}
`;
    yield 1; document.head.appendChild(introStyle);
    honnoGoalBoard(rt);
    const dispose = rt.dispose;
    rt.dispose = function (...args) {
      introStyle.remove(); hud?.removeAttribute('data-honnoji');
      const waitRing = this.flags.waitRing;
      if (waitRing) { this.scene.remove(waitRing); waitRing.geometry.dispose(); waitRing.material.dispose(); this.flags.waitRing = null; }
      return dispose.apply(this, args);
    };
    // この戦では倒れた者を即座に担ぎ起こして戦線へ戻さない。
    yield 1; lostCauseNote(rt, rt.G.lord ? '寄せ手を防ぎ、奥へ退け' : '上様を守り、退く下知に従え');
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 数の減りを知らせる共通の台詞も、今の持ち場へ言い換える。
    // 御所を守る最中に、離れた旗へ戻れと命じない。
    const say = rt.say.bind(rt);
    rt.say = (who, text, ...args) => {
      if (who === '組頭' && /^味方が(?:もう持たぬ！|討ち減らされておる。)/.test(text)) text = this.missionDangerText(rt);
      // 共通の「横槍が入ったぞ！敵が崩れる！」は言わせない：この日、横を突く味方の手は無く、崩れたのは織田方（11/6 流しで寺を落ちる時に出た）
      if (typeof text === 'string' && /横槍/.test(text)) return false;
      return say(who, text, ...args);
    };
    // 稲生の水準：指図の知らせ（〜へ退け・印を追え・長押し）は字で出さない。行き先はピン、敵は▼で示す。
    // 火・討死・寄せ手の出来事を伝える知らせは残す。
    yield 1; const bark = rt.bark.bind(rt);
    rt.bark = (text, ...args) => {
      if (!rt.G.lord && /退け|進め|寄れ|払え|守れ|下がれ|離れろ|しよう|印|長押し|急げ|通すな|押し返せ|斬り合わず/.test(String(text ?? ''))) return;
      // 11/10 関所4：起きていない事を知らせない。静かな夜明け前に悲鳴・組の遅れ・足軽の呟き、火の出る前に「火が迫る」「煙を吸うな」が出ていた
      const s = String(text ?? '');
      if (rt.phase === 'brief' && /^悲鳴|組が遅れている|^(味方|敵)の(足軽|兵)「/.test(s)) return;
      if (!(rt.flags.fireSt > 0) && /火が迫る|煙を吸うな/.test(s)) return;
      return bark(text, ...args);
    };
    rt.flags.rescued = true; rt.firstBattle = false;
    rt.flags.patrolProbe = { x: 0, y: 0, z: 0 };
    // 馬には乗れない（信長で遊ぶ時も）。降ろして、空馬も取らせない
    const P0 = rt.player;
    yield 1; const finish = rt.finish.bind(rt);
    rt.finish = (...args) => {
      // 深手のやり直し札を待つ間も、動けない本人へ護衛・退却の道案内を残さない。
      // 少し前へ戻す時は、既存の写しから任務と印も戻る。
      if (args[0]?.down && !rt.G.lord) {
        rt.flags.ending = true;
        for (const id of ['next', 'nb', 'amb', 'flank', 'out', 'nExit', 'north', 'chase']) rt.unmark(id);
        for (const id of ['gz', 'hz', 'gt', 'ng', 'out']) rt.unzone(id);
        rt.uninteract('gate'); rt.objRemove('escort'); rt.objRemove('flank');
        rt.obj('main', args[0].dead ? '討死した。やり直すか、結果へ進む' : '深手を負った。やり直すか、結果へ進む', 'main', true);
      }
      // 終戦で操作が止まる前に、構え・溜め・振りの途中を解く。生存した本人の腕を伸ばしたまま残さない。
      if (P0.u.alive) {
        P0.guard = P0.aiming = P0.charging = false;
        P0.draw = P0.chargeT = 0; P0.pending = P0.swingImpact = null;
        P0.u.atk = P0.u.swing = null; P0.u.target = null;
        P0.u.guard = false; P0.u.guarding = P0.u.guardFlash = P0.u.pAtk = 0;
        poseArms(P0.u);
      }
      return finish(...args);
    };
    yield 1; if (P0.mounted) { rt.army.setMounted(P0.u, false); P0.mounted = false; }
    P0.canRide = false; P0.updateTake = () => {};
    // 寺の供の衣を少数の色で共有する。小姓は灯のそばでも肌と衣を見分けられる色にする。
    const spawnHonno = rt.army.spawn;
    // 11/6 fix61（kaito 四3）：草色（0x59694e）とオリーブ（0x5e5440）は明け方の灯で緑の衣に見えた。藍・鉄紺・灰茶・焦茶の四つに。
    // 11/18 クラウドさ（⑥写真③・60秒）：藍・鉄紺も篝の橙の灯で茶に寄り、近習・馬廻が皆同じ茶の小袖に見えた。
    //   色の差を明るさでも付ける：濃い藍・生成りの灰白（上様の白より暗い）・柿渋の赤茶・墨・灰茶の五つ。五つ飛ばしで並びが偏らない。
    const colors = [0x22324e, 0x8e887a, 0x6e4430, 0x26262a, 0x6a5e50];
    let clothesN = 0;
    rt.army.spawn = function (group, list, ...rest) {
      const varied = list.flatMap(q => {
        if (q.o?.kosode && q.o.name && q.type === 'samurai') {
          const col = new THREE.Color(q.o.kosodeCol || 0x78634d).multiplyScalar(0.8).getHex();
          // 11/8 critic60 四4：名のある小姓・馬廻が皆同じ橙の肌に見えた。名ごとに肌の色を少しずつ替える
          let hsh = 7; for (const ch of q.o.name) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
          return [{ ...q, o: { ...q.o, kosodeCol: col, skin: q.o.skin ?? HONNO_SKINS[hsh % HONNO_SKINS.length] } }];
        }
        if (!q.o?.kosode || q.o.name || q.n < 1) return [q];
        const out = [];
        for (let i = 0; i < q.n; i++) {
          // 六色を三つ飛ばしに選ぶと二色だけに偏る。指定済みの肌色があっても衣の順は進める。
          const index = clothesN++;
          out.push({ ...q, n: 1, o: { ...q.o, kosodeCol: colors[index % colors.length], skin: q.o.skin ?? HONNO_SKINS[(index + 1) % HONNO_SKINS.length] } });
        }
        return out;
      });
      return spawnHonno.call(this, group, varied, ...rest);
    };
    // 境内の白砂に箒目（掃き清めた平行の筋）を目の近くだけ描く。灰の板・雪に見せない。
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 遠くや斜めで筋が画素より細くなる所は消して縞を出さない。石畳・軒際の土・踏み荒らした跡には描かない。
    yield 1; {
      const mat = rt.world.terrain?.material;
      if (mat && !mat.userData.honnoRake) {
        mat.userData.honnoRake = true;
        const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat);
        mat.customProgramCacheKey = () => (key ? key() : '') + '|honno-rake3';
        mat.onBeforeCompile = function (sh, renderer) {
          compile?.call(this, sh, renderer);
          // 表門から御殿への石畳が、同じ大きさの灰の板と黒い目地の方眼に見えた（10/28）。
          // 列ごとに石の長さと継ぎ目の位置をずらし、目地を砂の色に、石ごとの濃淡と縁の摩り減りを足す。面は増やさない。
          // 10/30 採点：手本（境内の延段）と違った。幅四メートルの敷き詰めをやめ、砂利の中を通る幅二メートル弱の細い延段にする。
          // 長い切石を道の向きに三列ずらして並べ、両の縁は一回り濃い縁石で砂利と分ける（御殿へ折れる道も道の向きに石を向ける）。
          sh.fragmentShader = sh.fragmentShader
            .replace('vec2 paveUv = vec2(vWP.x / 1.25 + mod(floor(vWP.z / 0.8), 2.0) * 0.5, vWP.z / 0.8);', `
          float pvNS = step(abs(vWP.x + 64.0), 1.2) * step(38.0 + 0.95, vWP.z);
          vec2 pvP = mix(vWP.xz, vWP.zx, pvNS);
          float pvC = pvP.y - mix(50.0, -64.0, pvNS);
          float pvRow = floor((pvC + 0.95) / 0.633);
          float pvRh = fract(sin(pvRow * 91.7 + 3.1) * 43758.5453);
          vec2 paveUv = vec2(pvP.x / (1.05 + pvRh * 0.8) + pvRh * 7.3, (pvC + 0.95) / 0.633);`)
            .replace('vec3 paveColor = mix(vec3(0.16, 0.145, 0.12), vec3(0.43, 0.42, 0.38) * mix(0.83, 1.12, paveSeed), paveFace);', `
          float pvWear = smoothstep(0.0, 0.16, min(jointD.x * 1.4, jointD.y));
          float pvSeed2 = fract(paveSeed * 17.31 + 0.27);
          vec3 pvStone = vec3(0.50, 0.49, 0.46) * mix(0.8, 1.12, paveSeed) * mix(vec3(0.97, 1.0, 1.03), vec3(1.04, 1.0, 0.95), pvSeed2);
          float pvKerb = smoothstep(0.78, 0.84, abs(pvC));
          pvStone *= mix(1.0, 0.8, pvKerb);
          vec3 paveColor = mix(vec3(0.42, 0.40, 0.36), pvStone * mix(0.88, 1.0, pvWear), paveFace);`)
            .replace('col = mix(col, court, courtK);', `
          float rkU = vWP.z * 2.4 + sin(vWP.x * 0.21) * 0.6;
          float rkAA = fwidth(rkU);
          float rkLine = smoothstep(0.15, 0.85, abs(fract(rkU) - 0.5) * 2.0);
          float rkK = (1.0 - smoothstep(16.0, 28.0, length(vWP.xz - cameraPosition.xz))) * (1.0 - smoothstep(0.3, 0.7, rkAA))
            * (1.0 - paveBand) * (1.0 - buildingSoil) * (1.0 - scuffed);
          court *= mix(1.0, mix(0.8, 1.05, rkLine), rkK);
          col = mix(col, court, courtK);`);
        };
        mat.needsUpdate = true;
      }
    }
    yield 1; if (rt.G.lord) { this.lordSetup(rt); return; }
    const W = rt.world;
    const F = rt.flags;
    F.step = 0; F.hp = 0; F.ek = 0; F.ak = 0; F.foes = []; F.dm0 = W.distMul || 1;
    // 11/1：寺・二条・京の町・使者の家と段を通す長い戦なので、討たれる一太刀の後、三十秒に一度だけ、そばの供が斬り込んで庇う
    //   （命は一割半に戻る。次の刃で討たれる。決着の後と火の広間の深手の決着は共通のまま）
    const downHonno = rt.playerDown.bind(rt);
    rt.playerDown = function () {
      const P0 = rt.player.u;
      if (P0.alive && !rt.over && !F.ending && !rt.retryOpen && rt.t - (F.saveT ?? -99) > 15) {
        F.saveT = rt.t; P0.hp = P0.maxHp * 0.3;   /* 11/18 kaito「本能寺は少し軽く」：三十秒に一度・一割半 → 十五秒に一度・三割（ヌ三） */
        pushBack(rt, 5, F.step >= 3 ? '御所の侍' : '小姓', F.step >= 3 ? `${nm(rt)}を討たせるな！` : `${nm(rt)}、下がれ！　ここはわしが！`);
        return;
      }
      return downHonno();
    };
    F.bossName = '森蘭丸';   // 寺の中の上役（褒め・叱りの声）。二条御所では信忠
    // ---- 京の町並み：通りに面して町屋を並べる（境内と二条御所の中は空ける） ----
    // 11/6 fix61（kaito 八1）：下京の町屋は石置きの板葺き（上杉本洛中洛外図屏風）。茅葺きの農家に見えた屋根を板葺き（ita）に。
    const inCompound = (x, z) => inTera(x, z, 6) || (Math.abs(x - NIJO.x) < NIJO.h + 8 && Math.abs(z - NIJO.z) < NIJO.h + 8);
    // 町屋が何十も並ぶ所なので、材質ごとの BatchedMesh にまとめて描く回数を減らす
    yield 1; const hutBatch = makeSimpleBatch();
    let k = 0;
    for (const sx of [-54, 0, 54]) for (const sz of [-54, 0, 54]) {
      for (const [dx, dz, r] of [[-14, -20, 0], [0, -20, 0], [14, -20, 0], [-14, 20, Math.PI], [0, 20, Math.PI], [14, 20, Math.PI], [-20, -6, Math.PI / 2], [-20, 8, Math.PI / 2], [20, -6, -Math.PI / 2], [20, 8, -Math.PI / 2]]) {
        const x = sx + dx, z = sz + dz;
        if (inCompound(x, z) || onTownStreet(x, z, 7)) continue;
        hut(W, x, z, 7 + (k % 3), 5, r + Math.PI, { ita: true, wall: k % 2 ? 0x6e5a40 : 0x7b6448, h: 2.4, batch: hutBatch, cullHidden: !globalThis.__apx?.nocull });
        k++;
      }
      if (sz === 54) yield;   // K626：町屋の列ごとに一コマ返す
    }
    yield;   // K626：町屋を並べた後に一コマ返す（読み込みの止まりを割る）
    yield 1; yield* teraStreetRowsK(W, hutBatch);
    yield;   // K626
    // 御所の北から外れの木戸まで、通りの両側に町屋を詰めて並べる（辻は空ける）。木戸の先に使者の家と数軒
    for (const z of [-84, -92.5, -108, -116.5, -135, -143.5]) for (const sd of [-1, 1]) {
      hut(W, KYO_ST + sd * 7, z, 7 + (k % 2), 5, sd < 0 ? Math.PI / 2 : -Math.PI / 2, { ita: true, wall: k % 2 ? 0x6e5a40 : 0x7b6448, h: 2.4, batch: hutBatch, cullHidden: !globalThis.__apx?.nocull }); k++;
    }
    hut(W, SHISHA.x, SHISHA.z, 7, 6, Math.PI / 2, { ita: true, wall: 0x75603f, h: 2.6, batch: hutBatch, cullHidden: !globalThis.__apx?.nocull });
    yield 1; for (const [x, z] of [[KYO_ST + 8, -160], [KYO_ST + 8, -169], [KYO_ST - 8, -169.5]]) hut(W, x, z, 7, 5, x < KYO_ST ? Math.PI / 2 : -Math.PI / 2, { ita: true, wall: 0x6e5a40, h: 2.3, batch: hutBatch, cullHidden: !globalThis.__apx?.nocull });
    rt.scene.add(machiKido(W, OUT.x, OUT.z + 1), well(W, KYO_ST + 3.5, -152));
    rt.scene.add(well(W, -8, 62), kido(W, -27, 40, Math.PI / 2), well(W, -74, 57));
    // 寺の周りの路地：町ごとの木戸（夜は閉まる）と共同の井戸を、蛸薬師通りの両側に足す
    yield 1; rt.scene.add(kido(W, TERA.x0 - 7, 36, 0), kido(W, TERA.x0 - 7, 96, 0), kido(W, -27, 78, Math.PI / 2), kido(W, -27, 104, Math.PI / 2), kido(W, TERA.x0 - 13, 66, 0), kido(W, -10, 90, Math.PI / 2));
    rt.scene.add(well(W, TERA.x0 - 14, 44), well(W, TERA.x0 - 16, 90), well(W, -24, 96), well(W, -30, 20));
    // ---- 本能寺の境内（築地・門・伽藍・中のある建物）と二条御所 ----
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 11/14 クラウドし（K295）：二条御所の外に堀と土橋（西の門・北の口）
    F.T = yield* buildTeraSteps(rt, { nijo: { x: NIJO.x, z: NIJO.z, h: NIJO.h, gates: [{ side: 'w', w: 7.4 }, { side: 'n', w: 4 }] } }); yield 1; protectTempleCamera(rt, F.T); yield 1; yield* cleanTempleK(rt); yield 1; courtGarden(rt); yield 1; yield* honnoLifeK(rt);
    // 11/6 critic60：渡り廊下が先に燃え、上様が御殿の外の裏手を回って外の門で斬り合った。目標③の「渡り廊下を抜け」の通り、御殿へ入るまで渡りは燃やさない
    yield 1; if (F.T.G.byId.watari) F.T.G.byId.watari.noBurn = true;
    yield;   // K626：読み込みの一続きの止まりを割る（一コマ返す）
    yield* timeslipFieldK(rt);   // 身の回りの矢・倒れた槍と旗・明け方の土埃（def.timeslip）
    rt.army.doorVia = (u, to) => honnoDoor(rt, u, to);
    F.leaves = templeGateWood(rt, openLeaves(W, GATES.main.x, GATES.main.z, GATES.main.w)); yield 1; rt.scene.add(F.leaves);
    F.gSide = smallGate(rt, GATES.side, 900);
    F.gKatte = smallGate(rt, GATES.katte, 700);
    F.gUra = smallGate(rt, GATES.ura, 700);   // K448：裏門も開いたままだった。落ちのびる段（p8）の始めに開ける
    NIJO.back = 'n';
    // 二条御所の塀も材質ごとの BatchedMesh にまとめ、描く回数を減らす
    yield;   // K626：読み込みの一続きの止まりを割る（一コマ返す）
    const wallBatch = makeKitBatch();
    yield 1; F.nwall = compound(rt, NIJO, 'w', 7.4, wallBatch);
    yield 1; yield* finalizeKitBatchK(rt, wallBatch);
    yield 1; rt.scene.add(templeGateWood(rt, kabukimon(W, NIJO_GATE.x, NIJO_GATE.z, 7.4, Math.PI / 2)));
    // 二条御所は戦国期の御殿。後の二条城の天守・石垣は置かない。広間と奥の間は推定。
    yield;   // K626：読み込みの一続きの止まりを割る（一コマ返す）
    yield 1; F.nijoRoom = yield* buildRoomK(rt, NIJO.x + 2, NIJO.z - 2, { w: 16, d: 11, kind: 'goten', profile: 'honnoji_nijo', rot: -Math.PI / 2, night: true });
    yield 1; F.nijoRoom.inside.name = '二条御所'; F.nijoRoom.inside.where = '二条御所の奥の間'; F.nijoRoom.inside.keepExterior = 90;   // 遠くでも主殿の壁と柱を描く（屋根だけ浮かない）
    { // 90歩より遠い時は、主殿の作りの代わりに漆喰の壁と縁の軽い箱を一つ（描く回数1・三角形12）。屋根は元のまま
      // 本物の主殿と同じ見え方（室内の部品は光を受けない絵の色）に合わせ、漆喰の壁の色・長押の黒い帯・縁の板をそろえる（90歩で切り替わっても色が跳ねない）
      const R = F.nijoRoom.root, w0 = F.nijoRoom.w - 0.2, d0 = F.nijoRoom.d - 0.2, shell = new THREE.Group();
      const sb = (w, h, d, y, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c })); m.position.y = y; shell.add(m); };
      yield 1; sb(w0, 2.75, d0, 1.375, 0x978a6a); sb(w0 + 0.06, 0.12, d0 + 0.06, 2.45, 0x2e2016); sb(w0 + 0.9, 0.08, d0 + 0.9, 0.06, 0x7a5a3a);
      shell.position.set(R.position.x, R.position.y, R.position.z); shell.rotation.y = R.rotation.y; shell.visible = false; rt.scene.add(shell);
      F.nijoRoom.inside.farShell = shell; }
    yield;   // K626：読み込みの一続きの止まりを割る（一コマ返す）
    buildNijoAnnex(rt);
    buildNearbyChurch(rt, hutBatch);
    yield;   // K626：読み込みの一続きの止まりを割る（一コマ返す）
    yield 1; yield* finalizeSimpleBatchK(rt, hutBatch);
    yield 1; for (const [x, z] of [[NIJO.x - 10, NIJO.z - 6], [NIJO.x - 10, NIJO.z + 6], [NIJO.x + 10, NIJO.z + 10]]) rt.scene.add(nobori(W, x, z, 'oda', 6));
    // 置き旗は回廊の出口と退く道を避け、築地・外庭の脇へ。近くの兵を大きな布で覆わない。
    for (const [x, z, k] of [[-33, 62, 'oda'], [-42, 101, 'eiraku']]) { yield 1; const o = nobori(W, x, z, k, 3.8); rt.scene.add(o); looseFlag(rt, o, 0); }   // K470：持ち手（寺の者）のそばでだけ立つ
    // ---- 外周を封じる明智の大軍（軽い作り）。築地の外の通りを埋める ----
    yield;   // K626：読み込みの一続きの止まりを割る（一コマ返す）
    F.aHost = yield* buildSonaeK(rt, [HONNO_ATTACK]);
    honnoRing(rt);
    yield 1; F.ehon = yield* campK(rt, { x: -195, z: 140, facing: Math.PI * 0.75, team: 1, faction: 'akechi', mon: 'akechi', armor: 0x2a2a30, general: { name: '明智光秀', hat: 'kabuto_m', haori: 0 }, guard: 15, reserve: 0, runTo: { x: -215, z: 150 } });
    yield 1; for (const [x, z] of [[-24, 40], [-24, 62], [TERA.x0 - 5, 50], [TERA.x0 - 5, 95], [-60, 112], [-40, TERA.z0 - 8]]) honnoTorch(rt, x, z);
    // 11/19 前夜の章（zenya.js）の間は隠すので覚えておく（前夜の通りに桔梗の旗は無い）
    F.akNobori = [[-20, 56], [TERA.x0 - 7, 60], [-50, 114], [-62, TERA.z0 - 8]].map(([x, z]) => { const o = nobori(W, x, z, 'akechi', 6); rt.scene.add(o); looseFlag(rt, o, 1); return o; });
    if (F.ehon.general?.mounted) rt.army.setMounted(F.ehon.general, false);
    if (F.ehon.general) F.ehon.general._crouch = true;   // 光秀は寺の外の本陣で床几に腰を下ろす（自ら斬り込まない）
    // 総大将の光秀は寺の外の本陣を動かない（kaito AR3・AT3）。大将の頭に任せると旗本ごと境内へ入って来た（11/3 測り：百五十秒で御殿の前）。
    yield 1; for (const g of [F.ehon.general?.group, F.ehon.guard]) if (g) { g.noAI = true; g.order = 'hold'; g.aggro = 3; g.seekRange = 4; g.noPursue = true; }
    // ---- 寺の中の者：信長・小姓衆・馬廻と中間・僧 ----
    // 01/02 自動の目「始めの札で信長 死・不在」の根：ここで信長を続けて二度作っていた（allyGroupK の一人目は F.nbG を上書きされて持ち主が無く、死んだ写しで army に残った）→ 一人だけ作る
    F.nbG = allyGroup(rt, { fixed: true, name: '織田信長', anchor: jinkeiPoint(HONNO_DEFEND, HONNO_DEFEND.sonae[0]), facing: Math.PI / 2, width: 1, aggro: NBK.A, noRout: true, fullStrength: true },
      [{ type: 'busho', n: 1, o: { name: '織田信長', kosode: 1, honnoCloth: true, kosodeCol: 0xf8f6f0, obi: 0x2e3448, flag: null, horse: false, keep: true } }]);
    F.nb = F.nbG.units[0];
    F.nbG.hideFlags = true; // 寝所から出た上様に本陣の大旗を背負わせない。
    F.nbG.honnoFollowPath = true;
    if (F.T) {
      F.T.keepUnits = [F.nb];
      // 御殿へ移る間と最後の間を守る間は、選んだ道の通る棟の口を開けておく（上様の後から来る自分が締め出されない。11/1 渡りの口で締め出された）。
      F.T.keepOpen = (h) => (F.hp === 6 || F.hp === 7) && !!F.mv && MOVES[F.mv].pts.some(([x, z]) => x > h.x0 - 0.5 && x < h.x1 + 0.5 && z > h.z0 - 0.5 && z < h.z1 + 0.5);
    }
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 小袖の一人の人として、通常の傷を受ける。名前で体力を増やさない。
    F.nbG.defMult = 1;
    F.nb.maxHp = F.nb.hp = 125; F.nb.dmg = 13; F.nb.isOfficer = false; F.nb.isLord = false;
    // 11/18 持ち主 クラウド（act bot 0833：169秒 本堂の縁の段で上様が三割の手前から一太刀で討たれ「護衛を果たせなかった」で負けた）：
    //   毎コマの「三割で刃が通らない・二割で止める」は一太刀の後に効くので、侍の重い一撃（上様の命の半ば）で飛び越えていた。
    //   戦いの間（最期の段の前）は、上様に届く一太刀を命の二割までで止める（傷は受ける・深手の声も出る。K115 kaito「信長は戦いの間は死なない」）
    { const H = rt.army.hooks, prev = H.rescueDamage;
      H.rescueDamage = (u, a) => { a = prev ? prev(u, a) : a; return u === F.nb && F.hp < 8 && !F.ending && a > 0 ? Math.min(a, Math.max(0, u.hp - u.maxHp * 0.2)) : a; }; }
    // 11/20 K429（kaito「味方の数と見える兵が合わない…各所で上様を守らせる」・庭に味方がいない）：描かずの通しで、表門の後わずか五十秒で
    //   寺の味方が四十八→〇になり（鉄砲・矢は defMult を通らない・御殿や回廊の守りは供の倍率の外）、縁と中庭の段に一人もいなかった。
    //   寺に立つ本物の味方が時計の目当て（初めの数×時計の割合）を割っている間は、味方の受ける傷を三分の一強にし、命の一割五分で止める。
    //   目当てより多い分は今までどおり honnoToll が斬り合いの中で討たせるので、数は時計に沿って段ごとに減り、各所に守り手が残る
    { const H = rt.army.hooks, prev = H.rescueDamage;
      H.rescueDamage = (u, a) => {
        a = prev ? prev(u, a) : a;
        if (!(a > 0) || u.team !== 0 || u.isPlayer || u === F.nb || F.ending || rt.G.lord || (F.hp | 0) >= 9 || F.allyLive0 == null) return a;
        if (F.allyLiveAt !== rt.t) { F.allyLiveAt = rt.t; F.allyLiveNow = honnoAllyLive(rt); }
        if (F.allyLiveNow >= Math.round((F.kinjuShown ?? 100) * F.allyLive0 / 100)) return a;
        return Math.min(a * 0.35, Math.max(0, u.hp - u.maxHp * 0.15));
      }; }
    yield 1; F.nbWeapons = { bow: makeWeapon('bow'), spear: makeWeapon('spear', 0, 'su') };
    nbWeapon(rt, 'bow');
    F.nb.range = 0;   // 寝所では弓を番えない（表へ出て、門の内で射る）
    F.kosho =yield* allyGroupK(rt, { fixed: true, name: '森蘭丸と小姓衆', anchor: jinkeiPoint(HONNO_DEFEND, HONNO_DEFEND.sonae[1]), facing: Math.PI / 2, width: 3, aggro: 7, noRout: true, fullStrength: true },
      [{ type: 'samurai', n: 1, o: { name: '森蘭丸', kosode: 1, honnoCloth: true, kosodeCol: 0x5a3a2e, obi: 0x6a2a24, flag: null, horse: false } },
        { type: 'samurai', n: 1, o: { name: '森坊丸', kosode: 1, honnoCloth: true, kosodeCol: 0x46485a, obi: 0x30251c, flag: null, horse: false } },
        { type: 'samurai', n: 1, o: { name: '森力丸', kosode: 1, honnoCloth: true, kosodeCol: 0x78634d, obi: 0x30251c, flag: null, horse: false } },
        { type: 'samurai', n: 1, o: { name: '高橋虎松', kosode: 1, honnoCloth: true, kosodeCol: 0x6e5a40, obi: 0x30251c, flag: null, horse: false } },
        { type: 'samurai', n: 1, o: { name: '菅屋角蔵', kosode: 1, honnoCloth: true, kosodeCol: 0x6e5a40, obi: 0x30251c, flag: null, horse: false } }]);
    F.kosho.defMult = 1;
    F.kosho.hideFlags = true;
    F.ran = F.kosho.units[0];
    yield 1; F.uma = yield* allyGroupK(rt, { fixed: true, name: '馬廻と中間', anchor: jinkeiPoint(HONNO_DEFEND, HONNO_DEFEND.sonae[2]), facing: Math.PI / 2, width: 6, aggro: 8, noRout: true, fullStrength: true },
      dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 5, o: { ...NEMAKI(0x4a4038), keep: true } }, { type: 'ashigaru', n: 5, o: { ...NEMAKI(0x5a5244), keep: true } }], ODA));   // 11/18 K358（司令塔）：信長公記の供は百ほど。寄せ手の数に比べて供が少なく、④で本人が一人になった。馬廻と中間を八→十三人（宿直の侍三人だけが具足）   // 具足は宿直の侍二人だけ。ほかは寝間着の小袖に槍
    yield 1; F.uma.defMult = 1;
    F.uma.hideFlags = true;
    // 12/24 01:30 UTC クラウド 本能寺の持ち主（act bot 0111 401秒・2208 617秒『馬廻と中間』十人が寺の内 (-97,33) で attack・行き先77m のまま一点に重なる）：
    //   描かずの足跡＝224秒に共通の『一緒に突っ込む』（ally_charge.js）が本人の斬り合いに合わせて馬廻を attack にし、狙いが寺の外 (-157,3) の寄せ手に付いて塀に塞がれた。
    //   馬廻は持ち場の供（筋書きで本堂・御殿・裏門へ付け直す）なので、持ち場の供と同じく建物の中の守りにして呼ばせない（裏門の見張りへ斬りかかる下知は筋書きのまま）。?k1224uh=0 で前
    yield 1; if (!(typeof location !== 'undefined' && /[?&]k1224uh=0(&|$)/.test(location.search))) { F.uma.interiorHold = true; F.uma.noRescue = true; }   // 361秒の『手の空いた味方を前へ』（army_relief.js idleAllies）にも出さない
    // 供の者はそれぞれ持ち場（本堂の縁・回廊・御殿の廊下の口・勝手口の内）に詰め、そこで戦って倒れる。上様の後ろに固まらない。
    yield 1; F.posts = [
      // 11/18 K358：持ち場の供を十三→二十三人（寝込みで具足は揃わず、ほとんど寝間着に槍）
      ['本堂の縁の守り', { x: -44.5, z: 42.8 }, Math.PI / 2, [uS(3), nA(7)]],   // 11/18 K358 司令塔：倒れる段（縁〜本堂の内）の供の組を一つ厚く
      ['回廊の守り', { x: -45, z: 63 }, Math.PI / 2, [nA(4)]],
      ['御殿の廊下の守り', { x: -55, z: 77 }, Math.PI, [nS(1), nA(4)]],
      ['勝手口の守り', { x: -47, z: 98 }, 0, [nA(3)]],
    ].map(([name, anchor, facing, list]) => {
      const g = allyGroup(rt, { fixed: true, name, anchor, facing, width: 3, aggro: 8, noRout: true, fullStrength: true, formation: 'line' }, dress(list, ODA));
      g.defMult = 1;
      g.hideFlags = true;
      // 12/05 クラウド 本能寺の持ち主（act bot 0941：止まり7件のうち3件が回廊・御殿の廊下の守りの持ち場の待ち）：持ち場の供は建物の中の守り。
      //   総掛かりの移し（all_out.js）で持ち場を空けず、塀越しの敵を前に待つのを止まりに数えない（持ち場へ戻す道は honnoPostWay）
      g.interiorHold = true;
      return g;
    });
    // 武器を持たない僧は民の仕組みで置き、兵の名簿・人数・戦功へ入れない。
    // 自分の組は、狭い寺の中なので四人まで（室内に一度に入れる数を絞る）
    yield 1; const n = RANKS[rt.G.rank].squad;
    // 自分の組も寝込みを襲われた者：具足を着る間は無く、寝間着の小袖に槍だけを取って飛び出す
    yield 1; if (n) {
      const spawn0 = rt.army.spawn;
      rt.army.spawn = (g, list, ...rest) => spawn0.call(rt.army, g, list.map((q) => ({ ...q, o: { ...(q.o || {}), ...NEMAKI(0x3e3a34) } })), ...rest);
      try { rt.makeSquad({ x: -60, z: 77.5 }, Math.PI / 2, [{ kind: 'spear', n: Math.min(n, 4) }]); } finally { rt.army.spawn = spawn0; }
      for (const g of rt.squadGroups) g.hideFlags = true;
    }
    // 自分も寝間着の小袖のまま（具足も笠も指物も無い）。刀と槍だけを取った
    // 11/20 クラウドし（K450 kaito「采配のような、棒の先に白い物が付いた物を持つ者がいる。小姓に持たせない」）：本人の位の装い（侍大将の left: saihai・武将の軍配）を小姓の小袖で外す
    yield 1; rt.after(0, () => { const u = rt.player.u; u.look = { ...u.look, kosode: 1, honnoCloth: true, sohei: 1, soheiV: null, kosodeCol: 0x3a3a40, armor: 0x5a5244, lace: 0x4a4038, hat: 'none', haori: 0, menpo: 0, horo: 0, sode: false, trim: 0, real: 0, flag: null, pole: false, left: null }; });
    // 寺の外の通りを行き交う伝令の騎馬は出さない（明け方の京の路地は明智勢が塞いでいる。境内に馬はいない）
    rt.after(0, () => { for (const c of rt.couriers || []) rt.scene.remove(c.m); if (rt.couriers) rt.couriers.length = 0; });
    // 同時の打ち込みは共通の二人まで。寄せ手は複数で迫り、味方だけに任せて無傷では済まない。
    // 敵の総大将（光秀）の仕組みは使わない：寺の中に閉じ込められた戦で、味方の組が本陣へ斬り込んで勝ちになってしまう
    yield 1; rt.after(0.05, () => { rt.taisho = null; });
    if (F.ehon?.general?.mounted) rt.army.setMounted(F.ehon.general, false);
    applyLook(rt, HONNO_DAWN); honnoPreDawn(rt);
    W.timeKey = 'morning'; // 明け方の薄明を保ち、共通の夕暮れ・夜の遠景制限に入れない。
    rt.setPhase('brief');
    this.p1(rt);
  },

  // P1 寝込みを襲われる：明け方の御殿の廊下。物音、鬨の声、鉄砲。「是非に及ばず」（信長公記）
  p1(rt) {
    const F = rt.flags;
    F.hp = 1; F.pT = rt.t;
    // 町への騒ぎは襲撃から数える。見回り中に時刻を迎えて消えてしまわないようにする。
    [[34, -60, -90], [48, 100, 10], [62, -30, 130], [80, 130, -70]].forEach(([t, x, z], i) => rt.after(t, () => {
      if (F.ending || rt.over) return;
      sfx('kane', 0.28); rt.army.play('eshout', { x, z }, 0.8);
      if (i === 0) rt.bark('遠くの町で鐘が鳴り、人の叫びが広がる');
    }));
    // 11/21 k365-cloud-18 要件書22・25・26：前夜から来た時（F.k22）は、表門で旗を見てから自分で上様へ急報する
    rt.obj('main', F.k22 ? '外の様子を確かめよ' : '上様のおそばに控えよ', 'main', true);
    F.waitReached = false; F.k419T = 0;
    // 待つ輪は表庭の始まりから表門の方へ三歩（屋根の外）。御殿の廊下に置くと、始まってすぐ廊下へ戻って
    // 視点が柱と梁の黒い額縁に囲まれていた（10/28 点付け）。表門と桔梗の旗を正面に見て待つ。
    const WAIT = { x: PATROL_START.x + 2.6, z: PATROL_START.z - 0.6 };
    // 11/20 K419（kaito「上様のおそばに控えよで上様の所へ行くと、何事か→明智の謀反にございます→是非に及ばずと自動で進む」）：
    //   待つ輪は上様の横（居室の上様から一歩半）に置き、着いたら（来なければ鬨から十八秒で）三つの台詞を順に流す。前は表門の近くの輪で待たせ、上様の台詞は時刻で遠くに流れていた。
    if (F.nb?.alive && !rt.G.lord) { const q = rt.player.u.pos, d = Math.hypot(q.x - F.nb.pos.x, q.z - F.nb.pos.z) || 1; WAIT.x = F.nb.pos.x + (q.x - F.nb.pos.x) / d * 1.5; WAIT.z = F.nb.pos.z + (q.z - F.nb.pos.z) / d * 1.5; }
    F.waitOff = null;   // K438：待つ所は上様に付いて動く（毎コマの所）
    const wait = F.waitPlace = { x: WAIT.x, z: WAIT.z, y: groundAt(rt.world, WAIT.x, WAIT.z, rt.player.u.pos.y) };
    const ring = F.waitRing = rt.ring(wait.x, wait.z, 1.1, 0xfff3ba, .65, 48, false);
    ring.position.y = wait.y + .09;
    ring.material.depthTest = true; // 床に沿わせ、人の体の向こうには描かない。
    rt.marker('next', wait, () => F.waitReached ? '上様のおそばで下知を聞け' : '上様のおそばに控えよ', { guideArea: 'wait', h: .1, guideRadius: 1.1, waitArrived: () => F.waitReached, waitGuide: () => F.waitReached ? `待っている・あと${Math.max(1, Math.ceil(14 - (rt.t - F.pT)))}秒` : '' });
    const at = (s, f) => rt.after(s, () => { if (F.hp === 1 && !F.ending && !rt.over) f(); });
    honnoMorningWomen(rt);
    // 供は百ほど。寺の外には一万三千の明智勢。まだ誰も知らない
    // 11/18 クラウドし（K380 段1〜3・要件書4「明智旗を徐々に見せる」）：前は門の段（14秒）で桔梗の旗が門前に六本いっぺんに立った。
    //   見回りの間に、開いた表門の口の向こう（通りの奥）へ旗が遠くから二本・三本・四本と近づき、蘭丸が「……明智？」と気づいてから鬨の声と鉄砲。
    //   旗は門の口の筋（z 48〜52.5）に立て、築地の陰にせず門の口から見せる。人は出さない（K285 本物の兵だけ）。門の段の旗六本はそのまま。
    const approach = (list, h) => { F.akApproach = F.akApproach || []; for (const [x, z] of list) { const o = nobori(rt.world, x, z, 'akechi', h); rt.scene.add(o); F.akApproach.push(o); } };
    at(0.8, () => approach([[24, 49.2], [27, 51.6]], 6.6));
    at(1.2, () => { rt.army.play('wood', { x: GATES.main.x, z: GATES.main.z }, 0.7); rt.bark('表の方で、物音がした'); });
    // 11/18 要件書12・18：初めは味方の軍勢と思わせる（中国へ下る明智の手勢が京を通ると聞いていた）。桔梗の旗が見えて「あいつが？」となる
    at(1.6, () => honnoSay(rt, '小姓', '馬の音……中国へ下る日向守様の御手勢か', 1.4));
    at(2.6, () => approach([[9, 48.6], [11, 51.2], [13.5, 52.4]], 6.2));
    at(3.1, () => honnoSay(rt, '小姓', '表が騒がしゅうござる。下々の喧嘩か', 1.2));
    at(4.0, () => approach([[-6, 48.2], [-4.5, 50.6], [-7.5, 52.6], [-2.5, 49.4]], 5.8));
    at(4.3, () => honnoSay(rt, F.k22 ? '門番' : '森蘭丸', '……通りに旗。水色の桔梗……明智？', 2.0));
    at(5.4, () => {
      rt.army.play('eshout', { x: -20, z: 50 }, 1.7); F.honnoShoutT = rt.t;
      rt.after(0.5, () => { if (F.hp === 1 && !F.ending && !rt.over) rt.army.play('volley', { x: -22, z: 50 }, 0.9); });
      rt.bark('鬨の声じゃ！　表から鉄砲じゃ！', true);
      if (F.k22) { F.k22 = 'report'; rt.obj('main', '上様へ急報せよ', 'main', true); rt.objProgress('main', '明智の旗を見た。奥の上様のもとへ走れ'); }
      else { rt.obj('main', '表から鉄砲じゃ。上様の下知を聞け', 'main', true);
      rt.objProgress('main', /[?&]k1211hn=0(&|$)/.test(globalThis.location?.search || '') ? '供のそばで上様の下知を待て。下知が出たら表門へ走れ' : '上様のおそばへ走れ'); }   // 12/11 クラウド（kaito_play_1211 の7）：待ての字を行いへ
    });
    // K423 kaito 11/20「『敵襲！』などの声が欲しい」：鬨の直後に、番の者が叫ぶ
    at(6.0, () => { honnoSay(rt, '門番', '敵襲！　敵襲じゃ！', 1.6); rt.army.play('eshout', { x: -18, z: 50 }, 1.2); });
    // K419：上様との三つの台詞は、上様の横に着いてから流す（下の毎コマの所・honnoK419）

    F.patrolGuide = { x: PT.gateIn.x, z: PT.gateIn.z };
    F.patrolProbe = { x: 0, y: 0, z: 0 };
    F.patrolDistance = 0; F.patrolScan = 0;
    patrolGuide(rt);
    rt.player.yaw = rt.player.u.heading = Math.PI / 2;
    // 待つ輪と上様の位置を用意し、今の行き先は共通の仕組みで一つだけ出す。
    rt.marker('nb', unitPos(F.nb), '信長', { h: 2.3, person: true, guidePerson: () => F.nb, guideName: '信長' });
    // 門へ着けば異変が起きる。見回りが遅れても襲撃を一分以上待たせない。
  },
  // P2 異変：鬨の声と鉄砲。信長が起き出す
  p2(rt) {
    const F = rt.flags;
    if (F.hp >= 2) return;
    F.hp = 2; F.pT = rt.t;
    const gate = GATES.main, y = groundAt(rt.world, gate.x, gate.z, rt.player.u.pos.y);
    F.entrancePos = { x: gate.x, y, z: gate.z };
    F.entranceFrame = [
      { x: gate.x, y: y + .12, z: gate.z - gate.w / 2 }, { x: gate.x, y: y + 3, z: gate.z - gate.w / 2 },
      { x: gate.x, y: y + 3, z: gate.z + gate.w / 2 }, { x: gate.x, y: y + .12, z: gate.z + gate.w / 2 }
    ];
    F.defenseFrame = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([dx, dz]) => {
      const x = PT.gateIn.x + dx, z = PT.gateIn.z + dz;
      return { x, z, y: groundAt(rt.world, x, z, y) + .12 };
    });
    if (F.waitRing) {
      rt.scene.remove(F.waitRing); F.waitRing.geometry.dispose(); F.waitRing.material.dispose(); F.waitRing = null;
    }
    rt.objRemove('lostcause'); // 心得は見回り中に読む。襲撃後は門と退き道の下知を優先する。
    F.akSayT = rt.t; // 最初の下知を寄せ手の叫びで隠さない。
    rt.setPhase('alarm');
    rt.unmark('next');
    rt.army.play('eshout', { x: -18, z: 50 }, 1.6);
    F.honnoShoutT = rt.t;
    rt.after(0.4, () => rt.army.play('gun', { x: -20, z: 50 }, 0.8));
    honnoMorningWomenRun(rt);
    rt.after(1.2, () => { sfx('bellRapid', 0.5); });
    rt.bark('表門で門番の叫び。「桔梗の旗じゃ！　明智の兵が門の前に！」', true);
    honnoWallFlags(rt);
    // 門の外に桔梗の旗の列と松明（B115）
    for (const dz of [-12, -7, -3, 3, 7, 12]) { const o = nobori(rt.world, -23.5 + Math.abs(dz) * 0.15, 50 + dz, 'akechi', 5.5); rt.scene.add(o); looseFlag(rt, o, 1); }
    // 門の正面は兵が二列で通る。篝の脚を口の真ん中へ置かない。
    for (const dz of [-9, -4.5, 9]) honnoTorch(rt, -26, 50 + dz);
    rt.banner('明智光秀、謀反', '供は百ほど。寺を囲む明智勢は一万三千');
    rt.obj('main', '閉じた表門を、門の口で明智勢から守る', 'main', true);
    // K700（kaito 11/26「なんで扉空いてるところから始まるの　扉閉まって明智兵が扉をぶち壊す感じで」）：夜の寺の表門は閂を下ろして閉じてある。
    //   開けた門を本人が閉める段はやめ、閉じた門を明智勢が掛矢と丸太で打ち破る（下の honnoGateRam・破れは共通の structFall で扉が倒れる）
    F.gateBreached = false; closeGate(rt, 'k700');
    // 閉じた門は表門の段（③）で破れるよう厚くする（寄せ手が着いてすぐ破れると、丸太で打つ所も門の内で支える所も見えない）。破れの締めは今のまま gateDown（③の五十秒）
    if (F.gMain) F.gMain.hp = F.gMain.maxHp = 20000;
    rt.objProgress('main', '閉じた表門を明智勢が打ち破りに来る。破って入る敵を門の内で突け');
    patrolGuide(rt); F.patrolScan = 0;
    rt.marker('next', () => F.patrolDistance < 12 && patrolClear(rt, F.entrancePos.x, F.entrancePos.z) ? F.entrancePos : F.patrolGuide, () => patrolLabel(rt), { h: .2, entrance: true, guideDestination: () => F.entrancePos, guidePriority: 200, guideAlways: true, alwaysDistance: true, routeDistance: () => F.patrolDistance });
    F.scouts = akechi(rt, '塀を越えた明智の先鋒', PATROL_SKIRMISH, [uS(1), uA(3)], { entered: true, player: true });
    if (F.scouts) {
      F.scouts.honnoPatrolAdvance = true;
      F.scouts.honnoFollowPath = true;
      F.scouts.roadColumn = true;
    }
    // 寄せ手の組は 0.3 秒ずつずらして作る（六十人ほどを一コマで作り、1 秒あまり止まっていた。11/1）
    const later = (s, f) => rt.after(s, () => { if (F.hp === 2 && !F.ending && !rt.over) f(); });
    later(0.3, () => akechi(rt, '表門へ続く明智勢', PATROL_SKIRMISH, [uS(3), uA(5)]));
    // 10/30 採点：25秒の画面で兵がまばら。表庭で寄せ手の群れと馬廻が押し合う乱戦にする。
    //   （10/31 kaito で替えた：視点は本人の後ろから表門を見る。下の群れは門の口から押し入る）
    //   本人と本堂の縁の間（画面の正面）で、門へ走る道（-40,50）から二、三歩外した庭の南に置く。上様へは向かわせず（nb を付けない）、近くの馬廻・近習と斬り合う。
    // 10/31 kaito「小隊対小隊はチープ・敵は本人を多く狙う」：表庭の寄せ手は一つの群れとして、本人を目がけて押し寄せる（honnoTick）。
    // 10/31 kaito：寄せ手の群れは表門の口から押し入る（通りから門を抜けて表庭へ）。本人は本堂を背に門を向くので、画面の正面。
    F.courtMob = [];
    later(0.6, () => F.courtMob?.push(akechi(rt, '表門から押し入る明智勢', [[-25, 48.5], [-29, 48.8], [-33, 48.5], [-36.5, 47.5]], [uS(4), uA(16)], { entered: true, fill: true, seek: 10 })));
    later(0.9, () => F.courtMob?.push(akechi(rt, '表門の口の斬り合い', [[-24, 51.5], [-29, 51.2], [-33, 51.5], [-36, 52.5]], [uS(3), uA(15)], { entered: true, fill: true, seek: 10 })));
    rt.after(7, () => { if (F.hp === 2 && !F.ending) F.courtMob.push(akechi(rt, '表門へ続く明智勢', [[-24, 50], [-29, 50], [-34, 49.5]], [uS(2), uA(8)], { entered: true, fill: true, seek: 10 })); });
    // 味方の新手は見える所に出すと guardSpawn（battle.js）が四十歩先へずらし、本堂の向こうから走って来た。noGuard でその場に立たせる。
    // 12/12 クラウド本能寺の持ち主（重さ）：表門の段の始めに馬廻六人を一コマで組み 18ms（_f19 203秒・その一コマ 61ms）→一コマ二人ずつ（数・装束・並びは同じ）。?k1212fg=0 で前
    const K1212FG = !(typeof location !== 'undefined' && /[?&]k1212fg=0(&|$)/.test(location.search));
    later(0.15, () => {
      F.frontGuard = allyGroup(rt, { fixed: true, noGuard: true, name: '表庭の馬廻', anchor: { x: -37, z: 49.5 }, facing: Math.PI / 2, width: 4, aggro: 8, noRout: true, fullStrength: true, formation: 'line', ...(K1212FG ? { queue: true } : {}) },
        dress([{ type: 'samurai', n: 1, o: NEMAKI(0x4a3a2c) }, nA(5)], ODA));   // 11/6 critic60：境内が織田の小袖で埋まり明智がかわいそうに見えた。表庭の馬廻は六人（供は寺じゅうで百ほど）
      F.frontGuard.defMult = 1;
      F.frontGuard.hideFlags = true;
    });
    F.patrolQuiet = 0;
    // 10/31 mini の点付け：開戦25秒の画面の奥に大軍が無い。門の外の通りを埋める明智勢（軽い遠景・桔梗の旗）を門の段より先に見せる。
    F.streetMob = rt.world.addDistantArmy({ x: -14, z: 50, w: 9, d: 26, count: 90, facing: -Math.PI / 2, team: 1, armor: 0x34302a, flagTex: flagTexture('akechi'), mon: 'akechi', kind: 'mixed', flagRate: 0.35, seed: 15897 });
    if (F.streetMob?.army) F.streetMob.army.noWake = true;
    // 11/1 点付け（本能寺66：敵の大軍・乱戦が薄い）：25秒の画面は本人の後ろから表門を見る。門の右（庭の東の端・築地の内）は兵がまばらだった。
    //   門の右で、塀を越えて入った明智勢と馬廻が押し合い斬り合う（軽い作り。本人とカメラから十二歩より近い軽い兵は描かれないので、門から十二歩あまり離す）。
    //   築地の外の通りの奥には、旗を立てた明智の大軍を厚く置き、塀の上に旗と頭の列が並ぶようにする。
    //   本物の兵の数・道・当たりは変えない。門の段が済めば（F.hp > 2）庭の押し合いは馬廻が崩れて消える。
    // 11/1：軽い兵が本人の 16m の外から描かれるようになった。25秒の持ち場（本堂の東の縁、-50,52 の辺り）から 18〜22 歩の所にも置く。
    //   南東は表庭の南（門の道 z50 と南の棟の間）、北北西は本堂の裏庭（bot の通る -51 の道から八歩外す）。カメラが門・裏庭のどちらを向いても真ん中に写る。
    F.yardClashes = [[-36, 63, 6, 15852], [-36, 43, 7, 15854, Math.PI / 2], [-61, 68, 8, 15855, -0.6]].map(([x, z, w, seed, facing = Math.PI / 2]) => {
      const C = rt.world.addClash({ x, z, facing, w, bw: 2.6, gap: 1.6, seed, rt,
        play: (k, q, v) => rt.army.play(k, q, v), smoke: (x1, y1, z1, ax, az) => rt.army.smoke(x1, y1, z1, ax, az),
        noRout: true, noWake: true, killRate: 0.004, maxDrift: 0.6, host: false, corpses: 6, realNear: 12, nearHide: 0,
        A: { flag: 'oda', armor: 0x2a2622, count: 24, flagRate: 0.15 },
        B: { flagTex: flagTexture('akechi'), armor: 0x34302a, count: 30, flagRate: 0.3 } });
      C?.go?.();
      return C;
    }).filter(Boolean);
    // 11/1：近くの乱戦（上の二つ）に人を回すため、築地の外の通りの奥の大軍を 120 から 80 に
    F.outerHost = rt.world.addDistantArmy({ x: 14, z: 50, w: 70, d: 14, count: 80, facing: -Math.PI / 2, team: 1, armor: 0x34302a, flagTex: flagTexture('akechi'), mon: 'akechi', kind: 'mixed', flagRate: 0.35, seed: 15853, terrainRanks: true, yose: false, host: false });
    if (F.outerHost?.army) F.outerHost.army.noWake = true;
    // 民と僧は、近づく兵や火を民の仕組みで調べて逃げる。
    // 信長が起き出し、回廊を抜けて表へ（B 警戒 → D 移る）
    nbSet(rt, 'B', { at: PT.nbRoom });
    F.kosho.order = 'hold';
    // 11/20 K420（クラウドし）：「是非に及ばず」の後、上様は本人を連れて表口へ出る。すぐに歩き出し、本人が後ろで六歩より離れれば待つ（下の毎コマ・二十秒まで）
    rt.after(0.8, () => { if (F.hp === 2) { nbSet(rt, 'D', { pts: NB_GATE_PATH, then: 'C' }); F.k420 = { wait: 0 }; nbSay(rt, '表へ出る。供をせい', 2.4); } });
    rt.after(2.4, () => honnoSay(rt, '森蘭丸', `${nm(rt)}、表門じゃ！　門を閉めねば、なだれ込まれる！`, 3.5));
    // 11/28 クラウド 本能寺の持ち主（act bot 1912 の★★：218秒 印「表門」に着いて6秒なにも起きない＝前夜から来て御殿の奥から表門へ戻る間、
    //   蘭丸の下知の後は門まで台詞も敵も無かった）：表門の二十歩より遠くにいる間は、回廊を抜ける間に小姓と上様の声を一つずつ足す（数・道・時刻はそのまま）
    const farGate = () => F.hp === 2 && !F.ending && !rt.over && Math.hypot(rt.player.u.pos.x - PT.gateIn.x, rt.player.u.pos.z - PT.gateIn.z) > 20;
    rt.after(6.5, () => {
      if (!farGate()) return;
      const p = rt.player.u.pos, kosho = (F.kosho?.units || []).some((u) => u.alive && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 25);
      honnoSay(rt, kosho ? '小姓' : '織田信長', '回廊を抜けて表へ！　塀を越えた明智の兵がおるぞ！', 3);   // 近くに小姓がいなければ、連れ立つ上様の声
    });
    rt.after(12, () => { if (farGate()) nbSay(rt, '門の口で食い止めよ。わしもすぐ参る', 3); });
    // 明智の先手が門へ寄る（開いたままなら、なだれ込む）
    rt.after(6, () => { F.van = akechi(rt, '明智の先手', IN.main, [uS(2), uA(5)], { nb: false }); });
    // 11/20 K415・K428（クラウドさ）：火は始めからつけない。鬨の直後の本堂の大屋根の火矢は、門の段で明智が『火をかけよ』と下知してから射込む（下の roofArrows）。
    F.roofArrows = () => {
      if (F.arrowBlaze || F.ending || rt.over) return;
      const r = F.T?.G.byId.hondo;
      // 11/20 P6（K428）：明智の「火をかけよ」の後、築地の外から火矢が弧を描いて大屋根へ飛び、当たった所から燃え出す（fire_volley.js）
      F.arrowVolley = fireVolley(rt, { from: [{ x: -24, z: 44 }, { x: -24, z: 52 }, { x: -25, z: 58 }], at: [{ x: -49, z: 46, h: 3.6 }, { x: -57, z: 45, h: 3.6 }, { x: -53, z: 49, h: 3 }], n: 12, over: 3.5, max: 6, spread: 1, size: 1.3,
        onLand: () => {
          if (!r || F.arrowBlaze || F.ending || rt.over) return;
          F.arrowBlaze = rt.world.addBlaze(-53, 46, { w: 16, d: 12, h: 3.8, n: 3 }); // 庭側の軒と大屋根の流れに火（棟より上に浮かせない）
          // 11/1 点付け（炎が板で平ら）：戸口の小さな火（-53,52）は本堂の縁を歩く本人のカメラの三〜四歩先に立ち、壁の前の大きな黄色い楕円の板に見えた。屋根の火だけ残す。
          const door = F.arrowBlaze?.fires?.pop?.();
          if (door) rt.world.removeFire(door);
          rt.bark('本堂の大屋根にも火矢が立った！', true);
        } });
    };
    // 南の宿坊の脇の塀を越えた明智勢が、本堂の縁へ攻め込む。表庭から本堂を見る向きの手前で縁の守りと斬り合う（庭に寄せ手の群れ）。
    // 北から庭を横切らせると、門へ走る本人を途中の斬り合いへ引き込み、門も本堂も写らなかった（10/29）。
    // 10/30 採点：十秒半後では25秒の画面に間に合わず、庭に寄せ手が二人しか写らなかった。異変のすぐ後に塀を越えさせる。
    rt.after(2, () => {
      if (F.hp !== 2 || F.ending || rt.over) return;
      F.courtRush = akechi(rt, '庭へ攻め込む明智勢', [[-44.5, 37.5], [-43.5, 42], [-43, 46.5], [HONDO_FRONT.x + 0.6, HONDO_FRONT.z - 2]], [uS(3), uA(8)], { entered: true, nb: true });
    });
    // 先の組は縁の守りに討たれて数人に減る。後から同じ塀を越える組が続き、本堂の前の庭は寄せ手の群れのまま。
    rt.after(10, () => {
      if (F.hp !== 2 || F.ending || rt.over) return;
      akechi(rt, '庭へなだれ込む明智勢', [[-44.5, 37.5], [-43.5, 42], [-42.5, 45], [HONDO_FRONT.x + 1.5, HONDO_FRONT.z - 1]], [uS(2), uA(8)], { entered: true, nb: true });
    });
    // 10/30 採点：庭の本人が一人で突っ立って見えた。本堂の縁から飛び出した近習が本人の前に付き、庭の寄せ手と斬り結ぶ（持ち場は update で本人の前へ動かす）。
    // 12/12 クラウド本能寺の持ち主とクラウドせが同じ直し（一コマ二人ずつ）を二つ入れ、合わさって文法の誤りに→一つに（12/12 クラウドさ）
    // 12/12 クラウドせ（重さ・本能寺だけ）：近習五人を一コマで組み 68ms（_f19 の 206.1秒）→一コマ二人ずつ（数・顔ぶれ・持ち場は同じ）。?k1212kj=0 で前
    F.kinju = allyGroup(rt, { fixed: true, noGuard: true, name: '森蘭丸と近習', anchor: { x: PATROL_START.x + 3, z: PATROL_START.z }, facing: Math.PI / 2, width: 3, aggro: 9, noRout: true, fullStrength: true, formation: 'line', ...(K1212KJ ? { queue: true } : {}) },
      dress([{ type: 'samurai', n: 1, o: NEMAKI(0x4a3a2c) }, nA(4)], ODA));
    F.kinju.defMult = 1;
    F.kinju.hideFlags = true;
    // 南の塀を乗り越える組を、本人と本堂の間（庭から本堂を見る画面の正面）へなだれ込ませる。
    rt.after(13, () => {
      if (F.hp !== 2 || F.ending || rt.over) return;
      const u = rt.player.u, dx = GATE_LOOK.x - u.pos.x, dz = GATE_LOOK.z - u.pos.z, L = Math.hypot(dx, dz) || 1;
      const tx = Math.max(-44, Math.min(-35, u.pos.x + dx / L * 5)), tz = Math.max(40, Math.min(58, u.pos.z + dz / L * 5));
      climbIn(rt, [[-44.5, 37.5], [-42, 38.5]], [uS(2), uA(7)], '', [tx, tz]);
    });
    rt.after(18, () => {
      if (F.hp !== 2 || F.ending || rt.over) return;
      if (!F.gMain && Math.hypot(rt.player.u.pos.x - PT.gateIn.x, rt.player.u.pos.z - PT.gateIn.z) < 10) closeGate(rt, 'other');
      F.gateTryAt = rt.t + 2;
    });
  },
  // P3 門前防衛：門を閉め、押し返し、狭い門の口で斬り合う。鉄砲と弓が撃ち込まれる。少数で大軍を防ぐ
  p3(rt) {
    const F = rt.flags;
    if (F.hp >= 3) return;
    F.hp = 3; F.pT = rt.t;
    if (F.k420 && !F.k420.done) { F.k420.done = true; if (F.nbG) F.nbG.speed = 3.3; }   // K420：門の段で待ちを残さない
    rt.setPhase('gate');
    rt.uninteract('gate'); // 閉め損ねた門は寄せ手が押さえる。効かない閉門操作を残さない。
      samuraiStand(rt, 1, [[-34, 50], [-40, 50]]);
    rt.unmark('next');
    patrolGuide(rt); F.patrolScan = 0;
    rt.marker('next', () => F.gateApproach?.alive ? F.gateApproach.pos : F.patrolDistance > 10 ? F.patrolGuide : null, '門の内へ戻る道',
      { h: 3, guidePriority: 200, guideAlways: true, alwaysDistance: true, routeDistance: () => F.patrolDistance });
    nbSay(rt, '弓を持て！　門の口で迎え撃つ', 3.5);
    rt.obj('main', F.gMain?.alive ? '表門の内で、上様を明智勢から守る' : '破られた表門の口で、上様を明智勢から守る', 'main', true);
    // 寄せ手の突撃は門外から。寺の守り手への号令と取り違えない。
    rt.army.playFar('sig_kakari', HONNO_GATE, 0.8);
    rt.objProgress('main', '門外の法螺貝と陣太鼓の早打ち＝明智勢の突撃。門の口を守れ');
    rt.zone('gz', PT.gateIn.x, PT.gateIn.z, 7);
    F.uma.order = 'hold'; F.uma.anchor = { x: PT.gateIn.x + 1, z: PT.gateIn.z }; F.uma.aggro = 9;
    const at = (s, f) => rt.after(s, () => { if (F.hp === 3 && !F.ending) f(); });
    const wave = (name, list, o = {}) => akechi(rt, name, IN.main, list, { gate: F.gMain, ...o });
    // 門の外：明智の人垣が通りを埋めて押し寄せる。鬨の声と鉄砲、松明の火が、門の隙・屋根越しに見える
    const W3 = rt.world;
    if (F.streetMob) { F.streetMob.visible = false; F.streetMob = null; }
    F.gateMob = W3.addDistantArmy({ x: -14, z: 50, w: 9, d: 30, count: 120, facing: -Math.PI / 2, team: 1, armor: 0x34302a, flagTex: flagTexture('akechi'), mon: 'akechi', kind: 'mixed', seed: 15899 });
    F.gateMob.army.noWake = true;
    at(6, () => courtClashGround(rt));
    for (const z of [43, 57]) honnoTorch(rt, -25.5, z);
    for (const z of [42, 46.5, 51, 55.5, 60]) { const o = nobori(W3, -27.5 - (z % 3), z, 'akechi', 6.5); rt.scene.add(o); looseFlag(rt, o, 1); }   // 築地の上に桔梗の幟が並んで見える
    rt.bark('門の外に明智の旗が押し寄せる！　鬨の声じゃ', true);
    const roar = (n) => rt.after(3.2 + (n % 3) * 1.1, () => {
      if (F.hp !== 3 || F.ending || rt.over) return;
      rt.army.play('eshout', { x: -27, z: 46 + (n * 5) % 9 }, 1.1);
      if (n % 2) rt.army.play('gun', { x: -26, z: 44 + (n * 3) % 12 }, 0.9);
      roar(n + 1);
    });
    roar(0);
    // 自分で閉めた門は先手を八秒止める。門の内で構える間を作る。
    // 10/31 一の手・二の手・三の手・大手を順に出さない。通りを埋めた明智勢が一斉に門へ押し寄せる。
    // 二の手と大手は、門を破ったら本人を目がけて斬り込む。
    // 12/12 クラウドせ（重さ・本能寺だけ）：門の段の四つの手（一の手・二の手・三の手・大手 計約六十人）を同じ一コマで組み 109ms（addUnit 57・_f19 の 245.7秒）。
    //   一コマ一手ずつ組む（数・顔ぶれ・号令は同じ・二つ目からは門の段のままの時だけ）。?k1212wv=0 で前
    at(F.gateClosedByMe ? 9 : 1, () => {
      const WL = [
        () => wave('明智の一の手', [{ type: 'busho', n: 1, o: { name: '明智秀満', horse: true, hat: 'kabuto_m', invuln: true, mustLive: true } }, { type: 'samurai', n: 4, o: { horse: true, forceHorse: true } }, uS(1), uA(11)], { q: true }),   // K639 ⑨（kaito 11/22「騎馬の突撃が弱い」）：秀満に騎馬武者四騎を付け、表門から騎馬で押し込む   // 11/15 K338（布陣図：秀満は表門の先手）：名のある将が馬で一の手を率いる。11/18 史実で秀満（坂本で自害）・作兵衛（1597年没）は本能寺で死なない＝討たれず手傷で退く
        () => wave('明智の二の手', [uS(3), uA(12)], { player: true, q: true }),
        () => wave('明智の三の手', [uS(3), uA(12)], { q: true }),
        () => wave('明智の大手', [{ type: 'busho', n: 1, o: { name: '安田作兵衛', horse: false, hat: 'kabuto_m', invuln: true, mustLive: true } }, uS(4), uA(14)], { player: true, q: true }),   // 11/15 K338：大手の先頭は安田作兵衛（寄せ手の侍・境内へ徒で斬り込む。利三は寺の北の備に馬で居り、同じ名を二つにしない）
      ];
      if (!K1212WV) { for (const f of WL) f(); return; }
      const step = (k) => { if (k >= WL.length || (k && (F.hp !== 3 || F.ending || rt.over))) return; WL[k](); rt.after(0.01, () => step(k + 1)); };
      step(0);
    });
    // 11/19 クラウドし K380（要件書21「信長側にも少数の鉄砲。弾薬・火縄に限界。数発撃つ。敵が近づく。鉄砲を置く。槍・刀へ」）：
    //   表庭の馬廻の後ろ（縁の前）に宿直の鉄砲三挺。一挺三発で玉が尽き、鉄砲を地に置いて脇差へ（army_think の drawSidearm）。寝間着のまま
    at(1.5, () => {
      if (F.honnoGuns) return;
      const g = F.honnoGuns = allyGroup(rt, { fixed: true, noGuard: true, name: '宿直の鉄砲', anchor: { x: -40.5, z: 50 }, facing: Math.PI / 2, width: 3, aggro: 22, noRout: true, fullStrength: true, formation: 'line' },
        dress([{ type: 'gun', n: 3, o: NEMAKI(0x3a3630) }], ODA));
      if (!g) return;
      g.defMult = 1; g.hideFlags = true; g.order = 'hold';
      for (const u of g.units) u.gunAmmo = 8;   // K639 ⑨：宿直の鉄砲の玉を三→八発（すぐ撃てなくならないように）
      honnoSay(rt, '宿直の侍', '鉄砲を持て！　玉は少ない、引きつけて撃て', 2.6);
      const out = () => rt.after(1, () => {
        if (F.ending || rt.over || !g.units.some((u) => u.alive)) return;
        if (g.units.every((u) => !u.alive || u.gunAmmo === 0 || u.sidearm)) { if (F.hp === 3) honnoSay(rt, '宿直の侍', '玉が尽きた！　鉄砲を捨てよ、刀を抜け！', 2.6); return; }
        out();
      });
      out();
    });
    at(6, () => { F.guns = akechi(rt, '築地の外の鉄砲', [[-23, 42], [-23, 42]], [uG(10), uB(3)], { hold: true, aggro: 40 }); /* 11/17 kaito（K352）「鉄砲隊が寺を囲んで撃つべき・鉄砲が少ない」：四挺→十挺 */ honnoSay(rt, '馬廻', '敵の陣太鼓に続いて鉄砲じゃ！　頭を下げよ！', 3); });
    // 塀の外から門と屋根へ火矢。三本目で火が付き、門は燃えて倒れる
    // 11/20 K428（クラウドさ）：明智の下知『火をかけよ』→火矢が門へ（9秒）→本堂の大屋根へ（14秒）→宿坊から火（16秒）と、あちこちに火がつく。
    at(7.5, () => honnoSay(rt, '明智の侍', '寺に火をかけよ！　火矢を放て！', 2.4));
    at(14, () => F.roofArrows?.());   // 札は火矢が屋根に着いた時（fire_volley の onLand）
    at(9, () => {
      const g = akechi(rt, '火矢を射込む弓', [[-23, 57], [-23, 57]], [uB(4)], { hold: true, aggro: 40 });
      if (g) g.fireArrows = true;
      F.fireBows = g;
      // 11/20 P6：門の柱へ火矢が飛び、着いてから門が燃え出す
      fireVolley(rt, { from: [{ x: -23, z: 54 }, { x: -23, z: 60 }], at: [{ x: -31.4, z: 47, h: 2.2 }, { x: -31.4, z: 53, h: 2.2 }], n: 6, over: 2, max: 0 });
      rt.after(2.4, () => { if (!rt.over) gateBlaze(rt); });
      rt.bark('火矢じゃ！　門に火矢が射込まれる！', true);
    });
    // 門だけでなく、表の築地を乗り越えて次々と入って来る
    // 01/02 13時 クラウド本能寺の持ち主 K0102GC（act bot 1328 210秒 gate・11:08 209秒の★★「印『門の内へ戻る道』に着いて六秒なにも起きない」）：
    //   門の段の初めの十二秒は寄せ手が閉じた門の外に溜まり、本人が門の内へ着いても二十m 内に敵が来ず、台詞も無かった。
    //   本人が門の内（六m）に着き、二十m 内に敵がいなければ、築地を越える一組をその場で出す（一度だけ・着かなければ十二秒のまま・数と中身は同じ）。?k0102gc=0 で前
    const climbN = () => { if (F.gcClimbDone) return; F.gcClimbDone = true; climbIn(rt, [[-34, 44], [-34, 40]], [uS(1), uA(2)], '築地を越えて来たぞ！　門の内へ入られた！'); };
    F.gcClimbDone = false;
    if (!/[?&]k0102gc=0(&|$)/.test(globalThis.location?.search || '')) for (let s = 1; s < 12; s += 0.5) at(s, () => {
      const me = rt.player.u;
      if (!F.gcClimbDone && me?.alive && Math.hypot(me.pos.x - PT.gateIn.x, me.pos.z - PT.gateIn.z) < 6 && !rt.army.nearestEnemy(me, 20)) climbN();
    });
    at(12, climbN);
    at(14.8, () => { const r = F.T?.G.byId.soboN; if (r) fireVolley(rt, { from: [{ x: -24, z: 60 }, { x: -24, z: 66 }], at: [{ x: r.x, z: r.z, h: 3 }], n: 4, over: 1, max: 0 }); });   // 11/20 P6：宿坊へも火矢が飛んでから火が出る
    at(16, () => fireStage(rt, 1));
    at(28, () => climbIn(rt, [[-34, 58], [-34, 62]], [uS(1), uA(2)], '南の塀からも越えて来る！　上様のお側を固めよ！'));
    at(40, () => {
      // 信長公記：弓を取って戦ったが、弦が切れて槍に替えた
      if (F.nb.alive && F.nb.wpnKind === 'bow') { nbWeapon(rt, 'spear'); nbSay(rt, '弦が切れた。槍を持て！', 2.8); }
    });
    // 11/18 クラウドし K380（要件書11「信長、弓。一射、二射。弦が切れる」）：時刻で切らず、上様が二本目を放って一秒で弦が切れ、弦の音と共に槍へ。
    //   四十秒は、門の口に射る的が来ない時の控え。
    const tsuru = () => rt.after(0.25, () => {
      const NB = F.nb;
      if (F.hp !== 3 || F.ending || rt.over || !NB?.alive || NB.wpnKind !== 'bow') return;
      if (24 - (NB.arrowAmmo ?? 24) < 2) { tsuru(); return; }
      rt.after(1.1, () => {
        if (F.hp !== 3 || F.ending || rt.over || !NB.alive || NB.wpnKind !== 'bow') return;
        rt.army.play('string', NB.pos, 1);
        nbWeapon(rt, 'spear'); nbSay(rt, '弦が切れた。槍を持て！', 2.8);
      });
    });
    tsuru();
    at(50, () => climbIn(rt, [[-34, 40], [-34, 44]], [uS(2), uA(2)], '塀の上に桔梗の旗！　まだ来るぞ！'));
    // 外塀を乗り越えて来る（北の築地の裏手）。塀の一間が崩れる
    at(32, () => {
      const s = F.T.walls.filter((w) => w.alive && Math.hypot((w.seg[0] + w.seg[2]) / 2 - CLIMB.x, (w.seg[1] + w.seg[3]) / 2 - CLIMB.z) < 4.5);
      const wall = s[0];
      if (wall) { wall.hp = wall.maxHp = 350; wall.noTarget = false; }
      akechi(rt, '北の塀へ寄せる明智勢', [...IN.climb, [-58, 37], [-46, 41]], [uS(2), uA(4)], { gate: wall });
      honnoSay(rt, '小姓', '北の塀にも寄せて来たぞ！　裏手からじゃ！', 3);
      nbSay(rt, '裏へ回るな！　ここを守れ。……門が破られれば、どこも同じじゃ', 3.5);
    });
    at(58, () => { honnoSay(rt, '門番', '門がきしむ！　内側で支えよ！', 3); });
    // 門を守り切っても延焼で持ち場を移す。敵の全滅待ちで止めない。
    // 討ち取りは任務ではない。門内で八秒支えた働きで退き、撃破を待って止めない。
    const down = () => {
      if (F.gDown || F.ending || rt.over || F.hp !== 3) return;
      if ((F.gateHold || 0) >= 8) this.gateDown(rt, true);
      // 守備八秒に届かず退却を保留した時も、守り直した後に延焼の判定を続ける。
      if (!F.gDown) rt.after(4, down);
    };
    at(72, down);
  },
  gateDown(rt, burned = false, breached = false) {
    const F = rt.flags;
    if (F.gDown) return;
    // 門番の閉門だけで①を済ませず、本人が門の内で口を支えてから退く。
    if ((F.gateHold || 0) < 8 && !breached) return;
    F.gDown = true;
    const g = F.gMain;
    if (g && g.alive) { g.hp = 0; g.alive = false; rt.army.structFall(g); }
    if (F.gateMob) { F.gateMob.visible = false; F.gateMob = null; }   // 門の外の人垣は、実の兵になって入る
    rt.army.play('eshout', { x: -30, z: 50 }, 1.4);
    rt.unzone('gz'); rt.uninteract('gate');
    rt.banner(burned ? '火と寄せ手で表門が崩れる' : '表門、破らる', '明智勢が境内へなだれ込む');
    if ((F.gateHold || 0) >= 8) rt.award((t) => t.side.push('上様と共に表門を守った'), '表門で時を稼いだ');   // 「破らる」と同時に「守った」と出さない（11/10 関所4）
    this.p4(rt);
  },
  // P4 本堂へ退く：表庭は開けて危ない。本堂の縁と堂の中で迎える（室内と室外の往復）
  p4(rt) {
    const F = rt.flags;
    if (F.hp >= 4) return;
    F.hp = 4; F.pT = rt.t;
    rt.setPhase('hondo');
    honnoGotenShu(rt);   // 11/21 cloud-05：御殿衆が本人の脇へ
    // 12/05 クラウド 本能寺の持ち主（act bot 1015：表庭の近習の残り一人が、本堂の段の後に総掛かりの移しで寄せ手を追って
    //   本堂の奥 (-64,46)・縁 (-44,47) を行き先無しのまま立ち尽くした）：表庭を捨てる時、近習も本堂の東の縁へ退き、縁の口を守る（?nok380kin で前）
    if (F.kinju && !gone(F.kinju) && !(typeof location !== 'undefined' && location.search.includes('nok380kin'))) {
      const g = F.kinju;
      g.order = 'hold'; g.interiorHold = true; g.noPursue = true; g.focus = null;
      g.anchor = { x: HONDO_FRONT.x + 2.2, z: HONDO_FRONT.z + 1.5 }; g.facing = Math.PI / 2;
    }
    // 12/05 11:40 クラウド 本能寺の持ち主（act bot 1118：表庭の『宿直の鉄砲』の残り一人が、本堂の段の後に attack のまま
    //   門の内 (-31,42) で637〜718秒立ち尽くした）：近習と同じく、表庭を捨てる時に本堂の東の縁の南へ退き、縁から撃つ（?nok380gun で前）
    if (F.honnoGuns && !gone(F.honnoGuns) && !(typeof location !== 'undefined' && location.search.includes('nok380gun'))) {
      const g = F.honnoGuns;
      g.order = 'hold'; g.interiorHold = true; g.noPursue = true; g.focus = null;
      g.anchor = { x: HONDO_FRONT.x + 2.2, z: HONDO_FRONT.z - 1.5 }; g.facing = Math.PI / 2;
    }
    // 11/17 kaito（K352）「寺の中が明智でいっぱいになっていない・寺の外へ出られる余裕がある」：表門が破れたら、門の外の通りで待っていた
    //   新手と一門衆（光忠・藤田・溝尾）の供を表門から境内へなだれ込ませ、本堂の前へ押し寄せる（将の当人は通りに残る）。
    const pourIn = () => {
      if (F.ending || rt.over || F.hp < 4 || F.hp >= 8) return;
      rt.after(8, pourIn);
      // 11/18 持ち主 クラウド（act bot 0510・0515：移る段で、流し込んだ組が渡りの口と御殿の口に詰まり、上様が百五十秒で御殿へ着かず火が回った）：移る段（⑥）の間は流し込まない
      if (F.hp === 6 || F.k15stage === 'kairo' || F.k15stage === 'saigo') return;   // 回廊と御殿の最後の防衛は、それぞれの段の寄せ手を相手にする。
      // 11/18 K358：流し込みが止まらず、本堂の内で本人の十歩の内に八十〜百人が詰まり、何をしても十数秒で倒れた（act bot 9回とも）。
      //   境内に明智勢が六十人いる間は次の組を門の外で待たせる（寺の中は明智でいっぱいのまま。減れば流し込む）。
      let inside = 0;
      for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.isStruct && !u.fleeing && inTera(u.pos.x, u.pos.z)) inside++;
      if (inside >= (F.k15stage === 'en' ? 0 : F.hp === 5 ? 25 : 40)) return;   // 縁の場面は中庭を埋める大勢が出所（流し込みは止める）・本堂の内（⑤）は四十人まで   // 縁の場面は中庭を埋める寄せ手（三十人余り）が別に出るので、流し込みは三十人まで
      for (const g of rt.army.groups) {
        if (g.team !== 1 || !g.count || g.routed || g.civ || g.order === 'path' && g.pourIn) continue;
        if (!/^(新手|明智光忠|藤田伝五|溝尾茂朝)$/.test(g.name || '')) continue;
        // 11/18 K358（司令塔：倒れる段の敵を減らす）：④⑤の間は新手だけを流し込み、一門衆の供（名のある侍の組）は⑥から（本堂の内で本人が一門衆に討たれ続けた）
        if (F.hp < 6 && g.name !== '新手') continue;
        const c = g.center ? g.center() : g.anchor;
        if (inTera(c.x, c.z)) continue;
        for (const u of g.units) if (u.type === 'busho') u.group === g && (u.noTarget = true);
        g.stay = false; g.fixed = false; g.noAI = false; g.retreatOnly = false; g.calm = false;
        g.path = [...IN.main.map((q) => [q[0], q[1]]), [-42, 47]]; g.pathIdx = 0; g.order = 'path'; g.speed = 3.6;
        g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.seekRange = 45; q.aggro = 20; };
        g.aggro = 8; g.pourIn = true;
      }
    };
    rt.after(2, pourIn);
    keidaiFlags(rt);   // 破れた門から入った明智勢の幟が表庭を埋める
    // 火矢の火が本堂の裏の大屋根へ回り、表庭から燃え上がる本堂が見える（kaito 12/28 の手本。見た目の火だけで、堂の道は火の段のまま）
    if (!F.hondoBackBlaze) { F.hondoBackBlaze = rt.world.addBlaze(-59, 46, { w: 10, d: 12, h: 6.8, n: 2, size: 5.5 }); rt.world.removeFire(F.hondoBackBlaze.fires.pop()); }
    nbEngawaShot(rt);
    // 門が破れた直後、馬廻が門の内で踏みとどまり、目の前の寄せ手を押し返す。その数秒で本堂へ退き、布を巻く。
    pushBack(rt, 8, '馬廻', '門の口はわしらが支える！　本堂へ退け！');
    bindWindow(rt, 4, 2, 8, '中間');
    nbSay(rt, '退き太鼓じゃ！　本堂へ退け。堂の口で迎え撃つ', 3);
    // 自動の合図を止めた戦なので、守り手の退却だけここで鳴らす。
    rt.army.playFar('sig_nobiki', PT.gateIn, 0.7);
    rt.obj('main', '本堂の上様のもとへ進む', 'main', true);
    rt.objProgress('main', '');
    const floor = F.T.G.byId.hondo.y0;
    F.hondoFrame = [
      { x: -46.9, y: floor + .12, z: 44.8 }, { x: -46.9, y: floor + 2.7, z: 44.8 },
      { x: -46.9, y: floor + 2.7, z: 47.2 }, { x: -46.9, y: floor + .12, z: 47.2 }
    ];
    F.hondoGuide = { x: rt.player.u.pos.x, z: rt.player.u.pos.z };
    F.hondoDistance = 0; F.hondoScan = 0;
    hondoGuide(rt);
    rt.marker('next', F.hondoGuide, '本堂の上様のもとへ進む', { h: .2, guideGoal: () => HONDO_IN, guidePriority: 200, guideAlways: true, alwaysDistance: true, routeDistance: () => F.hondoDistance });
    rt.bark('三分以内に、お堂で上様と合流しよう', true);
    const approach = F.nbSt === 'D' && F.nb.pos.z > 60 ? F.nbG.path.slice(F.nbG.pathIdx) : [];
    nbSet(rt, 'D', { pts: [...approach, [-42, 47], [-45.5, 46], [-48.5, 46], [HONDO_IN.x, HONDO_IN.z]], then: 'E' });
    if (!F.k430Stay) { F.uma.order = 'hold'; F.uma.anchor = { x: HONDO_FRONT.x + 0.5, z: HONDO_FRONT.z }; F.uma.aggro = 7; }   // K430：踏みとどまった馬廻は付け直さない
    rt.zone('hz', HONDO_FRONT.x - 2, HONDO_FRONT.z, 6);
    const at = (s, f) => rt.after(s, () => { if (F.hp === 4 && !F.ending) f(); });
    // 11/18 クラウドし（K338②・『戦国一統』4巻 VOL.29「表庭は殺し間」）：門が破れて本堂へ退く時、表庭の左右の築地の際から明智の鉄砲が十字に撃つ。
    //   本人は狙わず、庭に残る名の無い中間・馬廻を三人まで倒す（庭を横切る怖さを絵で見せる。本人の命は変えない）
    at(3, () => {
      // K745：築地の際に生きた明智の鉄砲兵がいる側だけ鳴らし、倒すのもその数まで（いなければ音・煙・倒しとも無し）
      let live = 0;
      for (const q of [{ x: -38, z: 37.5 }, { x: -38, z: 62.5 }]) { const k = shootersNear(rt, q.x, q.z, 1, 40, 3); if (!k) continue; live += k; rt.army.play('volley', q, 1.1); if (rt.army.smoke) rt.army.smoke(q.x, 2, q.z, 0, q.z < 50 ? 0.5 : -0.5, 2.4); }
      let n = 0;
      for (const u of rt.army.units) {
        if (n >= Math.min(3, live)) break;
        if (!u.alive || u.team !== 0 || u.isPlayer || u === F.nb || u.name || u.type === 'busho' || u.isStruct || u.civ || u.noTarget || u.group?.isPlayerSquad) continue;
        if (u.pos.x > -33 || u.pos.x < -44 || u.pos.z < 40 || u.pos.z > 60) continue;
        n++; rt.army.kill(u, null);
      }
      honnoSay(rt, '小姓', '庭の左右から鉄砲じゃ！　庭に留まるな、縁へ走れ！', 3);
    });
    at(7, () => akechi(rt, 'なだれ込む明智勢', IN.main, [uS(3), uA(10)]));
    at(8, () => fireStage(rt, 2));
    // 宿坊の方（勝手口）からも回り込む：止めなければ回廊を伝って本堂の横へ
    at(12, () => {
      F.flank = akechi(rt, '宿坊から回る明智勢', [...IN.katte, [-44, 90], [-44, 76], [-44, 60], [-46, 52]], [uS(1), uA(5)], { gate: F.gKatte });
      honnoSay(rt, '小姓', '宿坊から回り込むぞ！　本堂へ退け！', 3);
      if (F.flank) {
        rt.marker('flank', centerOf(F.flank), '回り込む明智勢', { red: true, h: 2.3, group: F.flank });
      }
    });
    at(16, () => climbIn(rt, [[-42, 60], [-44, 56]], [uS(1), uA(3)], '回廊の塀を越えて来た！　本堂の横じゃ！'));
    at(24, () => akechi(rt, '明智の新手', IN.main, [uS(3), uA(9)]));
    at(34, () => climbIn(rt, [[-44, 56], [-42, 60]], [uS(2), uA(2)], 'また塀を越えて来る！　きりがない！'));
  },
  // P5 信長と共闘：本堂の外陣で、信長が横で斬る。北の口と脇門からも来る
  p5(rt) {
    const F = rt.flags;
    if (F.hp >= 5) return;
    F.hp = 5; F.pT = rt.t;
    rt.setPhase('kyoto');
    honnoGotenShu(rt);   // 11/21 cloud-05：減っていれば御殿衆をもう一度
    clearTeraReserve(rt);
    honnoBreath(rt);   // 11/18 司令塔の決め (a)：段の変わり目で命を半ばまで戻す
    // 11/18 クラウドし（act bot 2026-11-17-2222：kyoto の段 551秒で倒れた。受けた傷の弓70は全部『火矢を射込む弓』）：表門の外 (-23,57) の
    //   火矢の弓と鉄砲は、門を焼く役。本堂の内の本人を築地越しに射続けない（屋根・堂と味方の侍へは射る）。
    for (const g of [F.fireBows, F.guns]) if (g) { g.playerAimAt = 1e9; for (const u of g.units) if (u.target === rt.player.u) u.target = null; }
    // 11/18 cloud-06（cloud-05 の act bot：361秒 本堂の回廊 (-66,36) で、縁へ上がる侍と本堂へ踏み込む侍が同時に本人へ重なり倒れた）：
    //   二の守りの侍は、縁へ上がる侍が本人の十五歩の内から退くか倒れるまで（長くて二十秒）待って踏み込む。数と一太刀の重さは変えない（時差だけ）
    const t0 = rt.t, wait = () => {
      if (rt.over || F.ending || F.hp !== 5) return;
      const P = rt.player.u.pos;
      const busy = rt.army.groups.some((g) => g.name === '縁へ上がる明智の侍' && !g.routed && g.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 15));
      if (busy && rt.t - t0 < 20) { rt.after(1, wait); return; }
      samuraiStand(rt, 2, [[-46, 46], [-50, 46]]);
    };
    wait();
    rt.unmark('next'); rt.unzone('hz');
    hondoGuide(rt); F.hondoScan = 0;
    rt.marker('next', () => F.hondoDirect && F.hondoDistance < 6 ? null : F.hondoGuide, '本堂の上様のもとへ進む',
      { h: 3, guidePriority: 200, guideAlways: true, alwaysDistance: true, routeDistance: () => F.hondoDistance });
    nbSay(rt, F.enDone ? '堂の内で迎え撃つ。……者ども、続け' : 'まだ退くな！　ここで一息に押し返す。……者ども、続け', 3.5);
    rt.obj('main', '本堂の内で上様を守り、明智勢を通すな', 'main', true);
    // 戦が長いので、本堂の僧が手当ての布を一枚渡す（三枚まで）。堂の奥は味方の陰で巻ける。
    if (rt.player.treatmentLeft < 3) {
      rt.player.treatmentLeft++;
      rt.after(4, () => { if (F.hp === 5 && !F.ending) rt.bark('堂の僧が布を一枚くれた。傷は上様の後ろ、味方の陰で縛れ', true); });
    }
    bindWindow(rt, 5, 1, 6, '堂の僧');
    nbWeapon(rt, 'spear');
    nbSet(rt, 'E', { at: { x: -50.5, z: 46 } });
    if (!F.k430Stay) F.uma.anchor = { x: -48.5, z: 46 };
    fireStage(rt, 3);
    const at = (s, f) => rt.after(s, () => { if (F.hp === 5 && !F.ending) f(); });
    // 北の塀がまだ崩れていなければ、先に塀を打ち崩してから入る（11/11 クラウドか：塀の外 (-65,-15) で六人が重なって止まった）
    // 裏手の組は東の備えから引くと北東の角を回る。遅れた者が隊の持ち場へ真っ直ぐ寄ると東の築地の外 (-31,13)・通り (-15,37) で
    //   塀に押し付けられて止まった（11/11 クラウドわ act bot）。一人ずつ道の点（角）を踏ませる（followPath）。
    at(3, () => { const cw = F.T.walls.find((w) => w.alive && Math.hypot((w.seg[0] + w.seg[2]) / 2 - CLIMB.x, (w.seg[1] + w.seg[3]) / 2 - CLIMB.z) < 4.5);
      if (cw && cw.noTarget) { cw.hp = cw.maxHp = 350; cw.noTarget = false; }
      akechi(rt, '裏手から来る明智勢', [...IN.climb, [-58, 37], [-53.5, 38], [-53.5, 41.5], [-52, 44]], [uS(1), uA(5)], cw ? { nb: true, gate: cw, followPath: true } : { nb: true, followPath: true }); honnoSay(rt, '森蘭丸', '北の口から！　上様のお背中じゃ！', 3); });
    // 脇門の組も東の備えから引くと北東の角を回る。門が破れて斬り掛かる段で、遅れた者が東の通り (-16〜-18,37) から
    //   北の脇門の先の敵へ真っ直ぐ寄せ、東の築地に押し付けられて二十秒以上止まった（11/11 クラウドし act bot・23回）。裏手の組と同じく道の点を踏ませる。
    // 11/18 クラウドし act bot：脇門の明智勢が本堂の北の口の外 (-50,38) で二十秒止まった＝最後の点 (-52,41.5) へは北の壁 (z40・x-52.3〜-47) の端を
    //   かすめて見通せない。口（x-54.7〜-52.3）の芯 -53.5 を縦に通す（裏手の組も同じ）。
    //   口を通れるようになって上様の背の重さが上がり act bot が北の口で侍に倒れ続けた（6回で4回）。kaito 11/18「少し軽く」に合わせ、
    //   北の二組の侍を二人→一人にし、人数は足軽で保つ（K352 の寺の中の明智の多さは変えない）。
    //   11/18 クラウドし act bot 416秒：口の内の一点 (-53.5,41.5) が道の終わりで、六人が口に詰まって重なり止まった。口を抜けた堂の内 (-52,44) まで歩かせる。
    at(14, () => { akechi(rt, '脇門の明智勢', [...IN.side, [-50, 38], [-53.5, 38], [-53.5, 41.5], [-52, 44]], [uS(1), uA(6)], { gate: F.gSide, followPath: true }); honnoSay(rt, '小姓', '北の脇門を打っておる！', 2.5); });
    // 11/15 クラウドさ：北の脇門は九百の堅さで、打つ七人が門の前 (-48,-17) の一点に重なって止まった（act bot 271秒・★★）。着いて二十秒で門が破れ、口を通って入る
    at(34, () => { const g = F.gSide; if (g?.alive && !g.opened) { g.hp = 0; g.alive = false; rt.army.structFall(g); rt.army.play('eshout', GATES.side, 1); } });
    // 11/18 クラウド（本能寺の持ち主）act bot：北の二組を一人にした後も、回廊 (-43〜-49,44〜47) で『上様を狙う明智の侍』と
    //   『本堂へ踏み込む侍』の一太刀42を重ねて受け 494秒で倒れた（侍の傷137）。この組の侍を三人→二人にし、人数は足軽で保つ。
    at(26, () => akechi(rt, '上様を狙う明智の侍', [...IN.main, [-42, 46], [-46, 46]], [uS(2), uA(4)], { nb: true }));
    // 11/18 ウ四・難（K380・要件書22・23「信長負傷をカットシーンだけにしない」）：肘の槍傷は命の棒が半分を切った時だけの知らせだった
    //   （守りが良いと起きない）。本堂の内で戦う最中の決まった出来事にする：上様が一瞬よろめく→蘭丸「上様！」→本人が六歩の内へ寄る
    //   （寄らなければ四秒）→信長「まだよい。」→数秒後に奥へ退く下知。字の知らせ（bark）は足さない。
    at(30, () => {
      const NB = F.nb; if (!NB?.alive || F.nbElbow) return;
      F.nbElbow = true; F.nbHurtSaid = true;
      NB.stagger = Math.max(NB.stagger || 0, 1.4); NB.atk = null; NB.swing = null; NB.cd = Math.max(NB.cd || 0, 1.6);
      if (NB.hp > NB.maxHp * .8) NB.hp = NB.maxHp * .8;
      rt.army.play('eshout', NB.pos, .8);
      honnoSay(rt, '森蘭丸', '上様！', 1.6);
      const t0 = rt.t;
      const yoi = () => {
        if (F.ending || rt.over || !NB.alive || F.nbElbowSaid) return;
        const me = rt.player.u.pos;
        if (rt.t - t0 >= 4 || (rt.t - t0 >= 1.4 && Math.hypot(me.x - NB.pos.x, me.z - NB.pos.z) < 6)) { F.nbElbowSaid = true; nbSay(rt, 'まだよい。', 2.6); return; }
        rt.after(.4, yoi);
      };
      rt.after(1.4, yoi);
    });
    at(38, () => {
      if (F.nb.hp < F.nb.maxHp) honnoSay(rt, '小姓', '上様がお怪我じゃ。奥への道を空けよ！', 3);
      at(2.6, () => { if (!rt.over) nbSay(rt, '蘭丸、奥の間へ退くぞ', 3.5); });
    });
  },
  // P6 別棟へ移る：本堂に火。燃えていない道を選び、信長を御殿へ
  p6(rt) {
    const F = rt.flags;
    if (F.hp >= 6) return;
    F.hp = 6; F.pT = rt.t;
    rt.setPhase('move');
    honnoNyoboWait(rt);   // K436：落ちる女房衆は御殿の奥に先に控えさせる（湧かせない）
    clearTeraReserve(rt);
    honnoBreath(rt);   // 11/18 司令塔の決め (a)：段の変わり目で命を半ばまで戻す
    fireStage(rt, 4);
    pushBack(rt, 9, '馬廻', '堂の口はわしらが押し返す！　上様をお連れせよ！');
    // 馬廻が堂の口で食い止める十四秒：本堂に詰めた寄せ手はその場の馬廻と斬り合い、すぐには追って来ない（兵は減らさない）。
    holdFoes(rt, HONDO_FRONT, 16, 14);
    nbSay(rt, '火が回る、奥へ！　御殿へ移るぞ', 3.5);
    const burning = (id) => { const r = F.T.G.byId[id]; return r && r.state >= 1; };
    const ok = Object.entries(MOVES).filter(([, m]) => !m.burn.some(burning) && !routeBurning(F.T, m.pts)).map(([k]) => k);
    // 棟の中の道が全て燃えていても、築地沿いの裏手（建物の外）は残る。遠回りでも退く。
    if (!ok.length) ok.push('urate');
    const keys = ok.slice(0, 3);
    F.mvKeys = keys;
    // 足軽が主君の進路を決めず、上役の下知に従う。火の回らぬ渡り廊下が近い。
    // 裏手は築地の狭い口を抜ける遠回りで、列が詰まる間に煙の中の寄せ手に囲まれる。渡りが燃えている時だけ裏手へ。
    // 渡りが通れる間は寺の内を通る。火が道を塞いだ時だけ、残る道へ回る。
    this.p6go(rt, ok.includes('watari') ? 'watari' : ok.includes('urate') ? 'urate' : ok[0]);
  },
  p6go(rt, key) {
    const F = rt.flags;
    if (F.mv) return;
    const M = MOVES[key];
    F.mv = key; F.pT = rt.t;
    // 守りを離れた後も包囲用の全隊で一人を追わず、殿の供と斬り結ばせる。
    // 近くの兵の攻撃と、道の途中へ入る台本の追手は残す。
    for (const g of F.foes) {
      if (!g.surround || g.focus !== rt.player.u || gone(g)) continue;
      const c = g.center();
      let cover = null, nearest = 18;
      for (const ag of [F.kosho, F.uma, ...(F.posts || [])]) if (ag) for (const u of ag.units) {
        if (!u.alive || u.fleeing || u.woundOut || u.noTarget) continue;
        const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z);
        if (d < nearest && !rt.army.wallBetween(c, -1, u.pos)) { cover = u; nearest = d; }
      }
      if (cover) { g.focus = cover; continue; }
      // 11/14 クラウドか（K295 act bot 2026-11-14-1556）：守る供が近くに居ない囲みの組が本人を追い続け、退き始めの十数秒で
      //   侍の33の傷を三度受けて倒れていた（渡りの口 (-58,45) で四十秒囲まれ・二条へ届かず）。馬廻が堂の口を支える間と同じく、
      //   本人から8mより遠い組はその場で斬り合いに留め（十四秒）、近い組も刃を常の重さへ戻す。放した後は本人を名指しで追わない。
      g.dmgMult = Math.min(g.dmgMult ?? 1, 1);
      const pd = Math.hypot(c.x - rt.player.u.pos.x, c.z - rt.player.u.pos.z);
      if (pd > 8) {
        const aggro = g.aggro;
        g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.aggro = 3; g.focus = null;
        for (const u of g.units) if (u.alive && u.target === rt.player.u) u.target = null;
        rt.after(14, () => { if (!gone(g) && g.order === 'hold') { g.order = 'attack'; g.aggro = aggro || 9; g.seekRange = 30; } });
      }
    }
    honnoSay(rt, '森蘭丸', `${M.name.replace(/を.*$/, '')}じゃ！　${nm(rt)}、先に立って道を開け！`, 3);
    rt.obj('main', '上様と奥へ退く', 'main', true);
    rt.objProgress('main', key === 'urate' ? '本堂の南の口を出て、西の裏手へ。火の中で止まるな' : '本堂を出て、渡り廊下から御殿へ。火の中で止まるな');
    F.mvGuide = { x: M.pts[0][0], z: M.pts[0][1] };
    F.mvReturnPts = new Array(M.pts.length + 1); F.mvReturnPoint = [0, 0];
    F.moveDistance = pathGuide(rt, M.pts, M.pts.length - 1, F.mvGuide);
    rt.marker('next', F.mvGuide, '上様と退く道', { h: 3, guidePriority: 200, guideAlways: true, alwaysDistance: true, routeDistance: () => F.moveDistance });
    // 11/18 持ち主 クラウド（act bot 2026-11-18-0418：回廊の段の後、上様は中庭 (-59,59) に居るのに道を本堂の内 (-55,47) から歩かせ、
    //   戻る途中で寄せ手と四十秒斬り結び、御殿へ着く前に百五十秒の火で負けた）：上様が既に本堂の外に居る時は、見通せる一番先の道の点から歩かせる
    let nbPts = M.pts;
    const NB0 = F.nb;
    if (NB0?.alive && F.kairoDone) {
      for (let i = M.pts.length - 1; i > 0; i--) {
        if (Math.hypot(M.pts[i][0] - NB0.pos.x, M.pts[i][1] - NB0.pos.z) < 22 && patrolClear(rt, M.pts[i][0], M.pts[i][1], NB0.pos)) { nbPts = M.pts.slice(i); break; }
      }
      if (nbPts !== M.pts) { NB0.target = null; NB0.atk = null; NB0.moveTo = null; }
    }
    nbSet(rt, 'D', { pts: nbPts, then: 'E', done: () => this.p7(rt) });
    // 11/18 クラウドケ五（act bot 0022・0028：移り始めの印に近い間、六秒なにも起きない）：蘭丸の下知から四秒で、道の先を示す声を一つ入れる。
    rt.after(4.5, () => { if (F.hp === 6 && !F.ending) honnoSay(rt, '森蘭丸', key === 'urate' ? '上様に続け！　南の口から西の裏手へ！' : '上様に続け！　渡り廊下から御殿へ！', 3); });
    rt.after(11, () => { if (F.hp === 6 && !F.ending) honnoSay(rt, '森蘭丸', '火が迫る！　足を止めるな、先へ！', 2.5); });
    rt.after(16, () => { if (F.hp === 6 && !F.ending) honnoSay(rt, '小姓', '煙で目が……上様、お早く！', 2.5); });
    // 道の途中へ、煙の中から明智勢（築地の外の近い口から入る）
    const mid = M.pts[Math.floor(M.pts.length * 0.55)];
    // 11/21 クラウド（本能寺の持ち主・act bot 0421：506秒『煙の中から来る明智勢』六人が裏門の口 (-151,75) で一点に重なって止まった）：
    //   K448 で裏門の戸は落ちのびる段（p8）まで閉じたのに、渡り廊下の道の寄せ手だけ裏門から入らせていた。戸が閉まっている間は南の勝手口から入る
    const uraShut = !!F.gUra?.alive;
    const from = key === 'urate' ? IN.climb : key === 'watari' ? (uraShut ? IN.katte : IN.ura) : key === 'shukubo' ? IN.katte : IN.side;
    bindWindow(rt, 6, 1, 7, '小姓');
    // 馬廻が堂の口を支える数秒で、先に渡りへ入る。煙の中の寄せ手は道の半ばで待ち受ける。
    rt.after(7, () => { if (F.hp === 6) { const g = akechi(rt, '煙の中から来る明智勢', [...from, mid], [uS(2), uA(4)]); if (g) rt.marker('amb', centerOf(g), '道を塞ぐ明智勢', { red: true, h: 2.3, group: g }); honnoSay(rt, '小姓', '煙の中から来るぞ！', 2.5); } });
    rt.after(18, () => { if (F.hp === 6) { fireStage(rt, 5); akechi(rt, '追ってくる明智勢', [...IN.main, [-42, 47], [-47, 47]], [uS(3), uA(8)], { nb: true }); } });
    if (key === 'niwa') rt.after(6, () => { if (F.hp === 6) { akechi(rt, '中庭を撃つ鉄砲', [[-44, 110], [-46, 103.5], [-44, 96]], [uG(8)], { hold: true, aggro: 40 }); rt.bark('勝手口の方から鉄砲！　中庭は早く抜けよ', true); } });
  },
  // P7 最終防衛：御殿の中。襖が破れ、別の部屋から回り込まれる。広間に火が入って、守る所が狭まる
  p7(rt) {
    const F = rt.flags;
    if (F.hp >= 7) return;
    F.hp = 7; F.pT = rt.t;
    rt.setPhase('goten');
    honnoGotenShu(rt);   // 11/21 cloud-05（cloud-40 の act：御殿の段で横・背から囲まれて倒れた）：御殿の段でも小姓衆を本人の脇へ
    honnoBreath(rt);   // 11/18 司令塔の決め (a)：段の変わり目で命を半ばまで戻す
    pushBack(rt, 8, '小姓', '追手を押し返した！　襖を立てよ！');
    holdFoes(rt, rt.player.u.pos, 18, 8);
    // 御殿の小姓が、残りの布を一枚分ける（三枚まで）。
    if (rt.player.treatmentLeft < 3) { rt.player.treatmentLeft++; rt.after(3, () => { if (F.hp === 7 && !F.ending) rt.bark('小姓が布を一枚くれた', true); }); }
    // 11/18 ヌ三（act bot 885秒 end1：藤田伝五の備8人が門前の通り (-176,30) の一点に重なって止まった）：御殿の段では本人から遠い一門衆の備（表門の外で構えたまま）は片付ける
    for (const g of rt.army.groups || []) if (g && g.team === 1 && /^(明智光忠|藤田伝五|溝尾茂朝)$/.test(g.name || '')) honnoHideGone(rt, g.units.filter((u) => u.alive && u.type !== 'busho' && Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) > 40));   // 映っている者は外れてから（K1225HG）
    // 11/19 クラウドし（【難】act bot 0931：593秒 goten で溝尾茂朝が attack のまま六秒何もしない）：上の片付けで供を消すと、将の当人だけが
    //   門の外の通りに残り、寺の内の本人を攻めの下知で狙い続けて塀に阻まれる。二十五歩より遠く残った一門衆は、その場で寺を囲んで構える（近づけば斬り合う）
    for (const g of rt.army.groups || []) {
      if (!g || g.team !== 1 || g.routed || !/^(明智光忠|藤田伝五|溝尾茂朝)$/.test(g.name || '') || g.order !== 'attack') continue;
      const me = rt.player.u.pos, alive = g.units.filter((u) => u.alive);
      if (!alive.length || alive.some((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) <= 25)) continue;
      const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.aggro = 4; g.focus = null; g.onArrive = null;
      for (const u of alive) u.target = null;
    }
    samuraiStand(rt, 3, [[-62, 82.2], [-62, 86]]);
    rt.unmark('next'); rt.unmark('amb');
    rt.award((t) => t.side.push('上様を御殿へお移しした'), '上様を御殿へ移した');
    nbSet(rt, 'E', { at: { ...PT.hikae } });
    F.guardGuide = { x: rt.player.u.pos.x, z: rt.player.u.pos.z };
    F.guardNodes = GUARD_POINTS.map(([x, z]) => ({ x, z, y: 0 }));
    F.guardDist = new Float64Array(GUARD_POINTS.length); F.guardUsed = new Uint8Array(GUARD_POINTS.length);
    F.guardOpen = new Uint8Array(GUARD_EDGES.length); F.guardDistance = 0;
    guardGuide(rt);
    rt.marker('next', () => F.guardDirect && F.guardDistance < 6 ? null : F.guardGuide, '上様へ戻る道',
      { h: 3, guidePriority: 200, guideAlways: true, alwaysDistance: true, routeDistance: () => F.guardDistance });
    nbSay(rt, '……ここが最後の間じゃ。一人も通すな', 3);
    rt.obj('main', '控えの間の口で上様を守り、明智勢を通すな', 'main', true);
    // 11/18 クラウドし（K338②・本から取る物：当代記・『信長を殺した男』6巻 35話「女房衆に三度『退け』と言って奥へ入る」）：
    //   御殿の段の初めに、上様が女房衆を退かせ、小袖の女房衆が北の間から渡りの道を裏門へ落ちて行く（敵も味方も狙わない・着物の色は推定）
    // 11/20 クラウドか（K436「頭に布を巻いた者が急に湧き出す」）：前は御殿の段の二秒半後に、被衣の女房衆四人を控えの間（本人の着く所）へ
    //   その場で生んでいた。今は御殿へ移る段（p6）の初めから控えの間の西の奥に控えさせ（honnoNyoboWait）、ここでは歩かせるだけ。
    rt.after(2.5, () => {
      if (F.hp !== 7 || F.ending || F.nyoboRun) return;
      nbSay(rt, '女どもは退け。……退けと申すに。裏門から落ちよ', 3);
      const g = F.nyobo || honnoNyoboWait(rt);
      if (!g) return;
      F.nyoboRun = true;
      // 11/21 クラウド（本能寺の持ち主・K437「扉をすり抜ける」・K448）：裏門の戸は落ちのびる段（p8）まで閉じてあるのに、女房衆は門の外まで歩かせていた。
      //   閉じた戸の前で七十秒立ち尽くすか戸を抜けて見えた。戸が閉まっている間は門の内（裏門の脇の陰）まで歩かせ、着いたら消す（御殿の本人から九十m 先・堂の陰）
      const pts = HONNO_ESCAPE_PATHS.h8.slice(2);
      g.noAI = true; g.order = 'path'; g.path = (F.gUra?.alive ? pts.slice(0, -2) : pts).map((q) => [q[0], q[1]]); g.pathIdx = 0;
      // 裏門の外（戸が閉まっている間は門の内）へ着いたら消す（西の通りの明智の備へ歩いて行かない）
      const gone2 = (q) => { q.onArrive = null; for (const u of q.units) if (u.alive && !u.gone) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } } };
      g.onArrive = gone2; rt.after(70, () => gone2(g));   // 道で詰まっても七十秒で消す
    });
    rt.zone('gt', PT.hikae.x + 3, PT.hikae.z, 7);
    if (!F.k430Stay) { F.uma.order = 'hold'; F.uma.anchor = { x: -55, z: 86 }; }
    const at = (s, f) => rt.after(s, () => { if (F.hp === 7 && !F.ending && !F.k15on) f(); });
    // 廊下の北の口（障子の向こう）から、目の前へ明智の兵が踏み込んで斬りかかる
    // 御殿へ入った直後は、小姓衆が襖を立てる数秒だけ息を整えられる（布を巻くならこの間）。
    at(1.5, () => { if (!F.bound?.[7]) honnoSay(rt, '小姓', '襖を立てた！　今のうちに息を整えよ。すぐ来るぞ', 3); });
    bindWindow(rt, 7, 1, 6, '小姓');
    at(6, () => { akechi(rt, '廊下へ踏み込む明智勢', [[-52, 81.8], [-58, 82.2]], [uA(2)], { entered: true, player: true, dmg: 1.2 }); rt.bark('廊下に敵が踏み込んだ！', true); });
    at(7.5, () => akechi(rt, '廊下へ続く明智の侍', [[-52, 81.8], [-58, 82.2]], [uS(1)], { entered: true, player: true, dmg: 1.2 }));
    at(8, () => { akechi(rt, '廊下から来る明智勢', GOTEN_IN.north, [uS(2), uA(2)]); honnoSay(rt, '小姓', '北の廊下から来る！', 2.5); });
    at(15, () => { akechi(rt, '東の口の明智勢', GOTEN_IN.east, [uS(1), uA(3)], { nb: true }); honnoSay(rt, '森蘭丸', '襖を破って来るぞ！　広間じゃ！', 2.5); });
    at(26, () => { akechi(rt, '縁側から来る明智勢', GOTEN_IN.south, [uS(2), uA(2), uB(1)]); honnoSay(rt, '小姓', '縁側の障子が破られた！', 2.5); });
    at(36, () => { if (F.k15stage === 'saigo') return; fireStage(rt, 6); nbSet(rt, 'E', { at: { ...PT.kyoshitsu } }); nbSay(rt, '火が回る、奥へ！　控えの間で防げ', 3); rt.zone('gt', PT.hikae.x, PT.hikae.z, 5); });
    // 01/02 11時 クラウド本能寺の持ち主 K0102GW（act bot 0907 647秒・1053 649秒の★★「印『信長』に着いて六秒なにも起きない」＝二本に一本）：
    //   三十六秒に上様が奥へ移り、本人が追って着いても、次の寄せ手（裏から）は四十六秒まで出ず、その間は台詞も敵も無かった。
    //   奥へ移った後、本人が上様の六m 内に着いたら、裏からの寄せ手をその場で出す（一度だけ・出なければ四十六秒のまま・数と中身は同じ）。?k0102gw=0 で前
    const westWave = () => { if (F.gtWestDone) return; F.gtWestDone = true; akechi(rt, '裏から入った明智勢', GOTEN_IN.west, [uS(2), uA(3)], { nb: true }); honnoSay(rt, '森蘭丸', '裏からも！　居室の口を固めよ！', 3); };
    F.gtWestDone = false;
    if (!/[?&]k0102gw=0(&|$)/.test(globalThis.location?.search || '')) for (let s = 38; s < 46; s += 0.5) at(s, () => {
      const me = rt.player.u, nb = F.nb;
      if (!F.gtWestDone && me?.alive && nb?.alive && F.k15stage !== 'saigo' && Math.hypot(me.pos.x - nb.pos.x, me.pos.z - nb.pos.z) < 6) westWave();
    });
    at(46, westWave);
  },
  // P8 終局：本能寺は落ちる。信長は奥へ入り、火をかける。自分は信長の命で裏門から出る
  p8(rt) {
    const F = rt.flags;
    if (F.hp >= 8) return;
    F.hp = 8; F.pT = rt.t;
    { const g = F.gUra; if (g?.alive) { g.opened = true; g.hp = 0; g.alive = false; rt.army.structFall(g); } }   // K448：裏門の戸を開けて落ちのびる
    rt.setPhase('end1');
    // 11/6 fix61（常識）：蘭丸は御殿に残って信長と討死する。落ちる間と二条への道で、蘭丸の褒めの声を出さない（battle.js の上役の褒め）
    rt.praiseT = 1e9;
    pushBack(rt, 8, '小姓', 'ここはわしらが防ぐ！　行け！');
    // 御殿の寄せ手は居室の口の小姓衆に掛かりきりになる。脇を抜けて落ちる足軽まで追わない。
    // 11/18 クラウドし（act bot 2026-11-17-2244：end1 の段 1017秒で倒れた）：上様を見届ける十八秒の直後に足止めが切れ、御殿の西の口へ
    //   退く道（広間を抜ける）で『上様を狙う明智の侍』『藤田伝五』『縁側から来る』組に斬られ続けた。退く道を歩き抜ける間（十八秒＋十八秒）まで止める。
    holdFoes(rt, rt.player.u.pos, 30, 36, 1.2, true);
    bindWindow(rt, 8, 1, 6, '小姓');
    rt.unmark('next');
    rt.unzone('gt');
    if ((F.lastHold || 0) >= 10) rt.award((t) => t.side.push('最後の間で上様をお守りした'), '最後の間を守り抜いた');
    nbSet(rt, 'A', { at: { ...PT.oku } });
    F.nbG.aggro = 1.2;
    nbSay(rt, 'もはやこれまでじゃ。女どもは苦しからず、急ぎ罷り出よ', 4);
    rt.after(4.2, () => honnoSay(rt, '小姓', '西の口から裏門へ！　戸を開けて落ちよ！', 3));
    // 11/19 クラウドし（K380・要件書39「脱出中。さっきまで一緒にいた近習たちが倒れている」）：裏門へ落ちる道（御殿の西の口〜z79 の通り）の脇に、
    //   寝間着の小姓・近習四人が先に討たれて倒れている。道（z76〜79）からは一歩余り外し、本人の足を塞がない。人数の数には入れない（もう引いた者）。
    rt.after(0.5, () => {
      if (F.hp !== 8 || F.ending || F.escDead) return;
      F.escDead = true;
      const spots = [[-73.9, 87.6, 2.2], [-90, 80.7, 0.4], [-111, 77.2, -2.4], [-136, 80.6, 1.1]];
      const cols = [0x46485a, 0x78634d, 0x5c5248, 0x3e4652];
      // 12/12 クラウド本能寺の持ち主（重さ）：終局の始めに寝間着の四人を一コマで組み 20ms（_f19 702.7秒）→一コマ二人ずつ（queue）。揃った時に道の脇へ置いて倒す（数・姿・置き場は同じ）。?k1212kd=0 で前
      const kdQ = !(typeof location !== 'undefined' && /[?&]k1212kd=0(&|$)/.test(location.search));
      const lay = (q) => q.units.forEach((u, i) => laid(u, i));
      const laid = (u, i) => {
        const s = spots[i % spots.length];
        u.pos.x = s[0]; u.pos.z = s[1]; u.pos.y = rt.world.heightAt(s[0], s[1]);
        u.facing = u.heading = s[2]; u.noTarget = true; u.honnoLossCounted = true;
        u.lastHit = { from: i % 2 ? 'back' : 'front', severity: 0.6 };
        rt.army.kill(u, null);
      };
      // 12/12 18時 クラウド本能寺の持ち主（act bot 1808 ★「兵が一息で飛んだ」698秒：四人が一つ目の置き場 (-74,88) に組まれてから (-90,81)・(-111,77) へ移った）：
      //   一つの組みで出すと全員が一つ目の置き場に組まれる → 一人ずつ自分の置き場を持ち場にして組む（数・姿・置き場は同じ・?k1212kd1=0 で前）
      const kd1 = kdQ && !(typeof location !== 'undefined' && /[?&]k1212kd1=0(&|$)/.test(location.search));
      const list = dress(cols.map((c, i) => ({ type: i < 2 ? 'samurai' : 'ashigaru', n: 1, o: { ...NEMAKI(c), horse: false } })), ODA);
      const one = (k, lst, fn) => allyGroup(rt, { fixed: true, fullStrength: true, name: '討たれた小姓衆', anchor: { x: spots[k][0], z: spots[k][1] }, facing: 0, width: 2, aggro: 0, noRout: true, ...(kdQ ? { queue: fn } : {}) }, lst);
      const gs = kd1 ? list.map((s, k) => one(k, [s], (q) => q.units.forEach((u) => laid(u, k)))) : [one(0, list, (q) => lay(q))];
      if (!gs[0]) return;
      for (const g of gs) if (g) { g.hideFlags = true; g.noAI = true; }
      if (!kdQ) lay(gs[0]);
    });
    // 11/19 クラウドし（K380・要件書28「蘭丸を信長のすぐ近くで最後まで残す。敵。負傷。主人公に『上様を。』程度。その後倒れる」・29「信長が主人公へ短く『戸を守れ。』」）：
    //   蘭丸は戸を立てに奥へ消えていた。終局の始めに本人のそばで手傷を負い、一言だけ残して倒れる（update の ranLast）。戸は上様が自ら立てる。
    if (F.ran?.alive) F.ranLast = { t0: rt.t };
    const bo = F.kosho?.units?.find((u) => u.alive && u.name === '森坊丸');
    rt.after(9.4, () => { if (!F.ending) honnoSay(rt, F.ran?.alive ? '森蘭丸' : bo?.alive ? '森坊丸' : '小姓', '御殿に火を！　……上様のお首は、明智に渡しませぬ', 4); });
    // 紙（battle_events_1101）：同じ時に、妙覚寺の信忠へ知らせが走る。信長の最期を奥の戸の前で見届けてから落ちる。
    rt.after(6.6, () => { if (!F.ending) honnoSay(rt, '小姓', '妙覚寺の信忠様へ、使いが走った！', 2.6); });
    // 12/24 14:50 UTC クラウド本能寺の持ち主（act bot --mobile 1437-2 ★★ 771秒 end1：印「信長」に着いて六秒、札も台詞も変わらない＝上様の最後の言葉（13.5秒）の後、
    //   戸が立つ（本人が居室へ入るか二十七秒）までの間が黙っていた）：戸が立つ前なら十九秒と二十三秒に小姓の声を一つずつ（?k1224ed=0 で前）
    if (K1224ED) for (const [t, line] of [[19, '居室の戸口へ！　上様の最期を見届けよ'], [23, '戸が閉まるぞ、上様のお姿を目に焼き付けよ！']]) rt.after(t, () => { if (F.hp === 8 && !F.okuDoors && !F.ending && !rt.over) honnoSay(rt, '小姓', line, 3); });
    rt.after(13.5, () => { if (!F.ending) nbSay(rt, F.ran?.alive ? '蘭丸、戸を閉めよ。……そなたらは生きて、信忠に伝えよ' : `${nm(rt)}、戸を守れ。……そなたは生きて、信忠に伝えよ`, 4); });
    // 11/6 critic60：上様は奥の間の戸の内で最期を迎える（信長公記「殿中奥深く入り給ひ、内よりも御南戸の口を引立て」）。
    //   戸を閉めた後は、上様と蘭丸を戸の奥へ入れ、外を走って斬り合う姿を見せない。
    // 11/18 クラウド ウ四・難（K352「見届けないうちに次へ進む・扉が閉まる動きで」）：描かずの足取りで、本人は控えの間 (-60,87) に立ったまま、
    //   上様は四秒で納戸に入り、戸は居室の襖の壁（x -65）の向こうで閉まっていた（戸が閉まる所が本人から見えない）。居室の口の小姓衆も戸の前に並んでいた。
    //   戸を立てるのは、十七秒半を過ぎて本人が居室に入り戸口が見える時（update の okuWitness）。来なければ二十七秒で立てる。
    F.okuShut = () => {
      if (F.ending || rt.over || F.okuDoors) return;
      // 奥で最期を迎えた時に数へ反映する。裏門への到着を待たない。
      honnoLoss(rt, F.nb);
      honnoLoss(rt, F.ran);
      for (const u of F.nbG?.units || []) if (u.alive) rt.army.despawn(u);
      if (F.ran?.alive) rt.army.despawn(F.ran);
      // 台詞と音だけで済ませず、納戸の東口と北口の襖を実際に閉める。
      // 戸口に人が残る時は通常の建具の安全処理で開き、空いてから閉め直す。
      F.okuDoors = F.T.panels.filter((p) => p.hall === 'goten' && p.doorway &&
        (Math.abs(p.x + 69.4) < .01 && p.z > 85.9 && p.z < 87.3 ||
         Math.abs(p.z - 83.2) < .01 && p.x > -71.4 && p.x < -69.8));
      F.okuClosing = true;
      rt.army.play('wood', PT.oku, 1);
    };
    if (F.T.G.byId.watari) F.T.G.byId.watari.noBurn = false;
    // 戸の前（居室の口から納戸の東の戸口への見通し）を空け、小姓衆は居室の北寄りに控える。戸が立ったら居室の口へ戻って防ぐ。
    F.kosho.order = 'hold'; F.kosho.anchor = { x: -67.2, z: 92 }; F.koshoStay = true;
    // 11/17 kaito（K352）「信長が切腹するのを見届けないうちに次へ進む・切腹は見たくないので部屋に閉じこもり扉が閉まる動きで」：
    //   戸を立てるまでの十八秒は、奥の間へ入る上様を見届ける。戸が閉まる時はカメラを奥の間へ向け、その後に裏門への下知と道の印を出す。
    rt.obj('main', '奥の間へ入られる上様を見届けよ', 'main', true);
    rt.marker('nbOku', () => (F.nb?.alive ? F.nb.pos : PT.oku), '上様', { h: 2.5, guidePriority: 200, guideAlways: true });
    F.okuSeen = (late) => {
      if (F.ending || rt.over || !rt.player.u.alive) return;
      const me = rt.player.u.pos;
      if (Math.hypot(me.x - PT.oku.x, me.z - PT.oku.z) < 30) rt.player.cine = { x: PT.oku.x, z: PT.oku.z, t: 6, encounter: true };
      rt.banner('上様、奥の間へ', F.ranFell ? '上様が自ら戸を立てられた。戸の内に、もう声はない' : '蘭丸が戸を立てた。戸の内に、もう声はない');
      F.kosho.anchor = { ...PT.kyoshitsu };
      // 遅れて戸が立った時は、退く道を歩き抜ける間の足止めを同じだけ延ばす。
      if (late > .5) holdFoes(rt, me, 30, 18.5, 1.2);
    };
    F.okuNext = () => {
      if (F.ending || rt.over || F.hp !== 8) return;
      // 見送りの間に倒れ、同じ場で起き上がった時も退路の下知を失わない。
      if (!rt.player.u.alive) { rt.after(0.5, F.okuNext, true); return; }
      clearTeraReserve(rt);
      rt.unmark('nbOku');
      // 11/21 クラウド 本能寺の持ち主（K439 の長さ・枝 cloud/honnoji-k439-flank を 11/28 main へ）：落ちよの下知の後も東の『回り込む明智勢』の赤い印が残り、
      //   本人が裏門（西）と逆の宿坊の脇 (-31,104) へ斬りに行き、裏門まで百秒余りかかった → 落ちる下知と同時に印を消す
      rt.unmark('flank');
      rt.obj('main', '御殿の西の口を出て、裏門から落ちのびよ', 'main', true);
      // 12/05 クラウド持ち主（act bot 0417：落ちよの下知の時に end1 の始めの足止め〔三十六秒〕が切れ、御殿の内の寄せ手が西の口まで追って八十秒斬り合った）：
      //   小姓衆が居室の口で防ぐ間（信長公記：御殿の内で小姓衆が討死）、本人の三十歩内の寄せ手は五歩下がって二十二秒構える＝裏門まで七十余歩を走り抜ける間
      if (!(typeof location !== 'undefined' && location.search.includes('nok380esc'))) holdFoes(rt, rt.player.u.pos, 30, 22, 1.2, true, 5);
      const p = rt.player.u.pos;
      F.escapePath = p.z < 70 ? 'h8s' : p.z < 83.4 && p.x < -58 ? 'h8n' : 'h8';
      const first = HONNO_ESCAPE_PATHS[F.escapePath][0];
      F.escapeGuide = { x: first[0], z: first[1] }; F.escapeDistance = 0;
      escapeGuide(rt);
      rt.marker('next', F.escapeGuide, '裏門へ退く道', { h: 2.5, guidePriority: 200,
        guideAlways: true, alwaysDistance: true, routeDistance: () => F.escapeDistance });
    };
    battleEvent(rt, EVENT_RETREAT, PT.uraOut, F.uma, 0, true, '信長の命で、裏門から落ちのびる');
    F.uraG = akechi(rt, '裏門を見張る明智勢', [[PT.uraOut.x - 3, 78], [PT.uraOut.x - 3, 78]], [uS(1), uA(4)], { hold: true, aggro: 11, cap: 999 });
    // 生き残りの馬廻が先に裏門の見張りへ斬りかかり、口を開ける。
    if (F.uraG && F.uma && !gone(F.uma)) { F.uma.order = 'attack'; F.uma.focus = F.uraG.units.find((u) => u.alive) || null; F.uma.seekRange = 40; F.uma.aggro = 12; }
    if (F.uraG) rt.marker('uraG', centerOf(F.uraG), '裏門の外の見張り', { red: true, h: 2.3, group: F.uraG });
    // 11/6 fix61（kaito 二3・一3・四6）：裏門へ落ちる西の区画が、敵も火も無い空き地だった。
    //   信長公記：厩では矢代勝介ら四人が斬って出て討死し、中間衆二十四人も討たれた。西の口からも明智勢が押し入っている。
    //   落ちる道（z 76〜79）の北、馬舎の前で中間衆と明智勢が斬り合い、西の僧坊に火が移る。本人の道は塞がない（寄せ手は馬舎の前に留まる）。
    if (!F.umayaFight) {
      F.umayaFight = true;
      // 12/12 19:50 UTC クラウド本能寺の持ち主（重さ）：中間衆五人を一コマで組み 23ms（_f19 611〜621秒）→一コマ二人ずつ（queue・数・装束・並びは同じ）。
      //   明智勢の狙い（矢代勝介）は揃った時に付ける（三コマ・0.15秒）。?k1212um=0 で前
      const K1212UM = !(typeof location !== 'undefined' && /[?&]k1212um=0(&|$)/.test(location.search));
      F.umayaOda = allyGroup(rt, { fixed: true, name: '厩の中間衆', anchor: { x: -128, z: 91 }, facing: Math.PI, width: 5, aggro: 10, noRout: true, order: 'hold', ...(K1212UM ? { queue: (g) => { if (F.umayaG && !F.umayaG.focus?.alive) F.umayaG.focus = g.units[0] || null; } } : {}) },
        dress([{ type: 'samurai', n: 1, o: { name: '矢代勝介', kosode: 1, honnoCloth: true, kosodeCol: 0x3e4652, obi: 0x30251c, flag: null, horse: false } },
          { type: 'ashigaru', n: 4, o: { ...NEMAKI(0x4a4038), keep: true } }], ODA));
      F.umayaOda.hideFlags = true;
      // 12/24 22:45 UTC クラウド 本能寺の持ち主（act bot 2234：673〜693秒『厩の中間衆』の残り一人が (-128,91) で attack・相手無し・行き先無しで二十秒＝
      //   明智勢が十五 m 内にいるのに厩の板壁越しで相手に付けられなかった）：中間衆は厩の中の守り（馬廻・踏みとどまる小姓衆と同じ interiorHold）。
      //   厩から寺の外へ引き出されず、壁越しの時は明智勢の方が寄る（上の honnoUmayaTick）。?k1224um=0 で前
      if (!(typeof location !== 'undefined' && /[?&]k1224um=0(&|$)/.test(location.search))) F.umayaOda.interiorHold = true;
      F.umayaG = akechi(rt, '厩へ押し入る明智勢', [[-131, 88], [-128, 91]], [uS(1), uA(5)], { entered: true, hold: true, aggro: 14, seek: 10, role: 'west', fill: true });
      if (F.umayaG) { F.umayaG.focus = F.umayaOda.units[0] || null; F.umayaG.seekRange = 10; }
      F.umayaOda.focus = F.umayaG?.units.find((u) => u.alive) || null;
      rt.after(2, () => { if (!F.ending && !gone(F.umayaOda)) honnoSay(rt, '矢代勝介', '厩の者ども、斬って出よ！　上様の馬を渡すな！', 3); });
      rt.after(7, () => { if (!F.ending) for (const id of ['sobo_w4', 'sobo_w5']) F.T.fire.ignite(id, '御殿から移った火'); });
      // 11/19 クラウドせ（K380 要件書18「火によって退路が消える・厩通路消失」）：西の僧坊の火が厩と飼葉の蔵へ移り、
      //   馬で落ちる道が燃えて消える。本人の落ちる道（z 76〜79）は厩の南の十五歩先なので塞がない。
      rt.after(15, () => {
        if (F.ending || rt.over) return;
        let lit = false;
        for (const id of ['kura_w', 'umaya']) if (F.T.fire.ignite(id, '僧坊から移った火')) lit = true;
        if (lit) rt.bark('厩に火が移った！　馬の道はもう通れぬ。裏門へ走れ', true);
      });
    }
  },
  fallen(rt) {
    const F = rt.flags;
    // 裏門まで実際に退いてから場面を移す。奥の戸を閉める下知も最後まで聞かせる。
    // 戸が立つ前（本人が見届けに来るのを待つ間・遅くとも二十七秒）は幕を移さない。
    if (F.hp !== 8 || !rt.player.u.alive || !F.escapePath || rt.t - F.pT < 17.5 || !F.okuDoors ||
        !escOut(rt.player.u.pos)) return;
    F.hp = 9;
    honnoLoss(rt, F.nb);
    honnoLoss(rt, F.ran);
    rt.obj('main', '町へ退き、織田の者と合流せよ', 'main', true);
    rt.unmark('next'); rt.unmark('uraG'); rt.unmark('nb');
    // 12/04 クラウドわ（K380・act bot --mobile 1558：裏門を出て幕替えまでの五秒、行き先のピンが一つも無く、本人が西の通りを南へ三十四歩
    //   (-142,75)→(-151,42) 流れ、町の通りの備（敵百余り）に囲まれ 777秒で倒れた）：幕替えまでも裏門の外（西の通りの段の始まり）を指し続ける
    rt.marker('next', PT.uraOut, '裏門の外', { h: 3, guideAlways: true });
    rt.unzone('gz'); rt.unzone('hz'); rt.unzone('gt'); rt.unzone('ng'); rt.uninteract('gate');
    rt.award((t) => t.side.push('本能寺から落ちのびた'), '本能寺から落ちのびた');
    sfx('kane', 0.5);
    rt.banner('本能寺、炎上', '御殿からは、もう声が聞こえない');
    if (!F.nbDeathSaid) honnoSay(rt, '', '――信長は奥へ入り、火の中で自害したと伝わる', 4);
    rt.army.play('eshout', { x: -60, z: 70 }, 1.3);
    rt.after(1.5, () => rt.bark('振り返れば、御殿の屋根が炎に包まれている。寺の内の鬨の声が、勝ち鬨に変わった'));
    rt.after(5, () => { rt.unmark('next'); this.toNijo(rt); });
  },

  // 第二幕：二条御所（信忠）。場面を移して、御所の門を守り、北の口から落ちる
  toNijo(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive) { rt.scene.visible = true; return; }
    if (F.step >= 3) return;
    if (!F.nTransition) {
      F.nTransition = true; rt.scene.visible = false;
      // 11/6 critic60：一瞬で二条へ飛んだように見えた。寺から二条は十町（約一キロ）・一刻ほど後の事なので、暗い間を三秒取り、時が過ぎた事を見せる
      rt.banner('裏通りを抜け、二条御所へ', '十町ほど北東の二条御所へ走った。一刻ほどの後、信忠の手は御所に籠った');
      if (K1212NP) { rt.after(0.8, () => { if (!F.ending && !rt.over) nijoProps(rt, 0); }); rt.after(1.6, () => { if (!F.ending && !rt.over) nijoProps(rt, 1); }); }
      rt.after(3, () => this.toNijo(rt)); return;
    }
    F.step = 3; F.stepT = rt.t; F.pkNijo = F.pk || 0; F.nijoT = rt.t;
    for (const g of rt.squadGroups) g.hideFlags = false;
    rt.setPhase('nijo');
    F.bossName = '織田信忠';
    rt.praiseT = rt.t;   // 二条では上役の信忠の声に戻す（一分は空ける）
    rt.world.setTime('morning');
    rt.world.distMul = F.dm0; F.smoke = 0;
    // 場面が切り替わる間だけ、前幕の実兵を整理する。討死の加算はしない。
    for (const b of Object.values(F.blazes || {})) b.stop();
    // 11/29 10:55 UTC クラウド 本能寺の持ち主（act bot 1032-3 ★★ 966秒 defend：寺の段で出た『御殿から駆け付けた小姓衆』7人が二条の段でも寺の (-77,81) に hold のまま重なった）：寺の組と一緒に片付ける
    for (const g of [F.nbG, F.kosho, F.uma, F.frontGuard, F.honnoGuns, F.kinju, F.umayaOda, F.gotenShu, ...(F.gotenShuAll || []), ...(F.templeCourtiers || []), ...(F.posts || []), ...F.foes]) if (g) for (const u of g.units) if (u.alive) rt.army.despawn(u);
    F.foes.length = 0; F.gotenShu = null; F.gotenShuAll = null;
    // 11/15 クラウドせ：寺の段の新手（depth_reserve の「新手」「味方の新手」）も消す。残すと寺の西の外れ (-172,11) で
    //   二十秒斬り合いのまま立ち尽くし（act bot 682秒 defend・★★6回）、二条の段まで本物の兵の数と重さを食っていた
    for (const g of rt.army.groups || []) if (g && (g.isReserve || g.name === '新手' || g.name === '味方の新手')) for (const u of g.units) if (u.alive) rt.army.despawn(u);
    // 11/17 kaito（K352）「なんで明智光忠が二条御所の中にいるんだよ」：本能寺の表門の前に立てた一門衆（光忠・藤田・溝尾。omote.js evPerson）の組は片付けずに残っていた。
    //   表門が破れた後は寺の中へ流し込むので（pourIn）、二条へ移る時に一緒に片付ける（二条を攻める明智勢は二条の段の組だけ）
    for (const g of rt.army.groups || []) if (g && g.team === 1 && /^(明智光忠|藤田伝五|溝尾茂朝)$/.test(g.name || '')) for (const u of g.units) if (u.alive) rt.army.despawn(u);
    if (F._dr) { F._dr.E.length = 0; F._dr.A.length = 0; if (F._dr.F) F._dr.F.length = 0; }
    // 11/20 クラウドさ（K439「終わらない」）：寺の四方の通りに立てた明智の本物の備（布陣の表 F._fj・depth_real の F._dReal。パソコンは二千人ほど）が
    //   二条へ移っても残り、門の波の「全部の兵が二百四十人より少ない時だけ寄せる」が一度も満ちず、寄せ手が来ないまま守りの秒が数えられず段が終わらなかった。
    //   寺から十町離れた通りの備は二条の場面で片付ける（立て直しの待ちも空に）。二条を攻める明智勢は二条の段の組と御所を囲む大軍の絵だけ（depthReal も二条では止める）
    for (const g of [...(F._fj || []), ...(F._dReal ? F._dReal.m.values() : [])]) if (g && g.units) for (const u of g.units) if (u.alive) rt.army.despawn(u);
    F._fjPend = [];
    teleport(rt, NIJO_GATE.x + 5, NIJO_GATE.z + 2);
    rt.after(1.2, () => { rt.scene.visible = true; });
    rt.banner('二条御所の西の門を守れ', '信忠様は妙覚寺から二条御所へ移り、明智を迎え撃つ');   // 時が飛ぶので、真ん中に次の目標を出す（kaito AT7）
    // 門番のすぐ後ろに控える。御所の奥へ固まると、傷を負った本人が門前で孤立する。
    // 12/12 クラウド本能寺の持ち主（重さ）：幕替えの黒の間に十六人を一コマで組み 107ms（943秒）→一コマ二人ずつ（queue・数・装束・並びは同じ）。
    //   信忠の強さと不死は揃った時に付ける（幕が開く 1.2秒・門の守りの段 2秒より前に揃う）。?k1212td=0 で前
    const tdQueue = !(typeof location !== 'undefined' && /[?&]k1212td=0(&|$)/.test(location.search));
    const tadaSet = (g) => {
      F.tadaU = g.units[0];
      if (!F.tadaU) return;
      F.tadaU.maxHp = F.tadaU.hp = 75; F.tadaU.dmg = 13; F.tadaU.isOfficer = false; F.tadaU.isLord = false;
      F.tadaU.invuln = true;   // 信忠は御所の奥で最期を迎える（史実）。門の守りの間に倒れて戦が止まらないように
    };
    F.tada = allyGroup(rt, { fixed: true, name: '織田信忠の手', anchor: { x: NIJO_GATE.x + 10, z: NIJO_GATE.z - 6 }, facing: -Math.PI / 2, width: 5, aggro: 4, noRout: true, fullStrength: true, ...(tdQueue ? { queue: tadaSet } : {}) },
      dress([{ type: 'busho', n: 1, o: { name: '織田信忠', hat: 'kabuto_m', haori: 0, horse: false } }, { type: 'samurai', n: 1, o: { name: '村井貞勝', hat: 'kabuto_w', horse: false } }, { type: 'samurai', n: 1, o: { name: '斎藤利治', hat: 'kabuto_m', horse: false } }, { type: 'samurai', n: 1, o: { name: '菅屋長頼', hat: 'kabuto_w', horse: false } }, { type: 'samurai', n: 6 }, { type: 'ashigaru', n: 6 }], ODA));   // 信忠の周りは馬廻の侍（kaito O）
    F.tada.defMult = 1;
    if (!tdQueue) tadaSet(F.tada);
    rt.after(2, () => this.arrive(rt));
  },
  arrive(rt) {
    const F = rt.flags;
    // 幕替えの二秒待ちの間に討たれても、守備隊や次の下知を出さない。
    if (F.step !== 3 || F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 4; F.stepT = rt.t; rt.objRemove('escort');
    rt.setPhase('defend');
    honnoSay(rt, '織田信忠', '……上様が。逃げ道はあるまい。御所で戦う。西の門を守れ', 5);
    rt.after(5.2, () => { if (F.step === 4 && !F.ending && !rt.over) honnoSay(rt, '村井貞勝', '親王様は禁裏へお移りあそばした。西の門の内で支えよ！', 4); });
    rt.obj('main', HI(rt) ? '二条の西の門の内へ。一手を率いて信忠様を守れ' : '二条の西の門の内へ。御所の侍と支え、信忠様を守れ', 'main', true);
    F.tada.order = 'hold'; F.tada.aggro = 4;
    // 町を抜ける間に時が過ぎた。御所の者が布を一枚分け、寄せ手の来る前に傷を縛る（三枚まで）。
    if (rt.player.treatmentLeft < 3) rt.player.treatmentLeft++;
    for (let t = 1; t <= 4; t += 0.5) rt.after(t, () => { if (F.step === 4 && !F.nBound && !F.ending) F.nBound = koshoBind(rt, '御所の者'); });
    // 12/12 クラウド本能寺の持ち主（重さ）：門の守り十二人・鉄砲組十一人・屋根の鉄砲四人を一コマで組み 75ms（945秒）→門の守りと鉄砲組は一コマ二人ずつ（数・並び・持ち場は同じ）。?k1212td=0 で前
    const ngQ = !(typeof location !== 'undefined' && /[?&]k1212td=0(&|$)/.test(location.search)) ? { queue: true } : {};
    F.nGuard = allyGroup(rt, { fixed: true, fullStrength: true, name: '御所の門の守り', anchor: { x: NIJO_GATE.x + 4, z: NIJO.z }, facing: -Math.PI / 2, width: 6, formation: 'line', aggro: 8, ...ngQ }, dress([uS(2), uA(10)], ODA));
    F.ngun = allyGroup(rt, { fixed: true, name: '御所の鉄砲組', anchor: { x: NIJO_GATE.x + 9, z: NIJO_GATE.z + 10 }, facing: -Math.PI / 2, width: 5, aggro: 4, noRout: true, formation: 'line', ...ngQ },
      dress([{ type: 'samurai', n: 1 }, { type: 'gun', n: 10 }], ODA));
    // 11/19 クラウドし（act bot 1035 622秒 defend ★★：門の守り十二人が攻めの下知のまま御所の内 (62,-54) の一点に重なる。描かずの通しで、
    //   580秒に崩れた隊を助ける共通の仕組み（army_relief.js send）が門の守りを寺の段の残りの方 (-5,-31) へ押し出し、攻めの下知のまま門を離れていた）。
    //   門の守りと鉄砲組は持ち場の隊（stay）にして、助けや全力の押し出しに使わせない（十二歩の内に来た寄せ手とは斬り合う。army_think.js）
    F.nGuard.stay = true; F.ngun.stay = true;
    // 12/28 09:30 UTC クラウド本能寺の持ち主（act bot 0825 784秒 defend ★★：門の守り十二人が号令 attack のまま御所の内の南東 (67,-79) に重なる）：
    //   根＝全戦共通の全軍の寄せ（all_out.js 264・375 行）が、開戦二十秒の後と隣の隊の斬り合いの時に stay を外し（stayFirm だけ残す）、sendFront で寄せて着けば attack に替えていた。
    //   門の守りと鉄砲組は崩さぬ持ち場（stayFirm）にする（十二歩の内に来た寄せ手との斬り合いは同じ）。?k1228ngf=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1228ngf=0(&|$)/.test(location.search))) { F.nGuard.stayFirm = true; F.ngun.stayFirm = true; }
    // 近衛屋敷の正確な寸法・射座は不明。西隣の屋根に少人数の射座を復元する。
    const rx = NIJO_GATE.x - 12, rz = NIJO.z - 12, ry = rt.world.heightAt(rx, rz) + 4.4;
    nijoProps(rt, 0); nijoProps(rt, 1);   // 12/12 クラウド本能寺の持ち主：暗転の間に組み済みなら何もしない
    F.roof = enemyGroup(rt, { fixed: true, fullStrength: true, noGuard: true, faction: 'akechi', name: '隣の屋根の鉄砲', anchor: { x: rx, z: rz }, facing: Math.PI / 2, formation: 'line', width: 4, spacing: 1.4, aggro: 40, order: 'hold' }, dress([uG(4)], AKECHI));
    for (const u of F.roof.units) u.pos.y = ry;
    F.roof.fire = false; rt.after(30, () => { if (!F.ending && !rt.over && F.step === 4) { F.roof.fire = true; rt.bark('西隣の近衛屋敷の屋根から鉄砲じゃ！　門の脇の塀へ寄れ', true); } });
    rt.marker('ng', { x: NIJO_GATE.x + 3, z: NIJO_GATE.z }, '二条御所の西の門', { h: 2.5 });
    F.nHold = 0; F.nEngaged = false; F.nRepelled = false; rt.zone('ng', NIJO_GATE.x, NIJO_GATE.z, 18);
    // 押し返した知らせは、門で迎えた寄せ手が実際に途切れた時だけ出す。
    // 東門の突破はまだ作られていないので、時刻だけで突破したと知らせない。
    const nSay = (sec, who, text, d = 3) => rt.after(sec, () => { if (F.step === 4 && !F.ending && !rt.over) honnoSay(rt, who, text, d); });
    rt.after(24, () => {
      if (F.step === 4 && !F.ending && !rt.over && !gone(F.nNorth))
        honnoSay(rt, '使番', '北の口にも明智勢！　桔梗の旗が見える！', 3.2);
    });
    // 12/04 K494（クラウド18・名場面）：上様に仕えた弥助は本能寺の後に二条へ移り、信忠の手で戦った（イエズス会の年報）
    nSay(15, '御所の侍', '本能寺から弥助殿も駆け付けた！　門で太刀を取っておる', 3.4);
    nSay(29, '織田信忠', '西の門を固めよ！　ここで止める！', 3.2);
    F.nWaves = [4, 13, 22, 31, 40]; // 四〜七分に収める（兵の数は同じ五波・五十人。間を詰める）
    // 信忠の三度の出撃。門番は持ち場を守り、信忠と既存の馬廻だけが門外へ出て戻る。
    // 新しい兵は足さず、通れる西の門を往復する。退く段に入った後は動かさない。
    for (const sec of [6, 21, 36]) rt.after(sec, () => {
      if (F.step !== 4 || F.ending || rt.over || !F.tadaU?.alive) return;
      F.nSallies = (F.nSallies || 0) + 1;
      F.nSallyActive = true;
      const g = F.tada;
      g.order = 'path'; g.formation = 'column'; g.colW = 2;
      g.path = [[NIJO_GATE.x + 4, NIJO_GATE.z], [NIJO_GATE.x - 3, NIJO_GATE.z]];
      g.pathIdx = 0;
      g.onArrive = () => { g.order = 'hold'; g.anchor = { x: NIJO_GATE.x - 3, z: NIJO_GATE.z }; };
      honnoSay(rt, '織田信忠', '門を開けよ！　馬廻、我に続け！', 3);
      rt.after(8, () => {
        if (F.step !== 4 || F.ending || rt.over || !F.tadaU?.alive) return;
        g.order = 'path';
        // 列の後れで八秒後も門の内にいる場合がある。帰路にも門外の点を残し、
        // 出撃の途中を帰還の命令で消して、門を出ずに引き返させない。
        g.path = [[NIJO_GATE.x - 3, NIJO_GATE.z], [NIJO_GATE.x + 4, NIJO_GATE.z], [NIJO_GATE.x + 10, NIJO_GATE.z - 6]];
        g.pathIdx = 0;
        g.onArrive = () => { F.nSallyActive = false; g.order = 'hold'; g.formation = 'line'; g.anchor = { x: NIJO_GATE.x + 10, z: NIJO_GATE.z - 6 }; };
      });
    });
    // 11/18 クラウド（要件書43「二条は騎馬・旗・ある程度組織的。こっちならまだ勝てるかもしれない」）：本能寺の寺の内には無かった物を見せる。
    //   ①御所の西の築地の内側に馬廻の馬つなぎと馬四頭（当たりも乗る仕組みも無い飾り・この戦は def.noHorse）②門の守りの両脇に永楽銭の旗二本。
    //   置き場は門の道 z-54 と北の口へ退く道（御殿の東の側）を避けた北西の隅（x34・z-70〜-76）。形は使い回し（buildHorse・umatsunagi）
    F.nNorth = enemyGroup(rt, { fixed: true, name: '北の口の明智勢', faction: 'akechi', anchor: { x: NIJO_BACK.x, z: NIJO_BACK.z - 16 }, facing: 0, width: 6, order: 'hold', aggro: 9 }, dress([uS(2), uA(6)], AKECHI));
  },
  // 二条御所の北の口から落ち、明智の兵で埋まった京の町を北の外れまで抜ける（kaito 11/1 ③）
  escape(rt) {
    const F = rt.flags;
    if (F.step >= 5) return;
    F.step = 5; F.stepT = rt.t; F.tadaFallen = false; F.outReached = false;
    rt.setPhase('escape');
    for (const g of rt.squadGroups) g.order = 'follow';
    // 11/18 19:35 持ち主 クラウド（act bot 1916：御所の段で出た前を埋める新手十一人が、落ちる通りまで本人を追って斬り合い、命110→28）。
    //   落ちる時、本人から二十歩より遠い新手は片付け、近い組はその場に留める（追わない）。京の町の厚みは辻の人だかりと見張りが受け持つ
    { const me = rt.player.u.pos;
      for (const g of rt.army.groups || []) if (g && g.team === 1 && (g.isReserve || g.name === '新手')) {
        let near = false;
        for (const u of [...g.units]) if (u.alive) { if (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 20 && !(K1225FV && inFrameSpot(rt, u.pos.x, u.pos.z, 1.5))) rt.army.despawn(u); else near = true; }   // 12/25 映っている者は消さない（K1225FV）
        if (near) { const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.focus = null; g.aggro = 3; }
      } }
    // 11/19 持ち主 クラウド（chu bot 0044 二回とも：738・794秒 落ちる段で福富秀勝の組十五人が攻めの下知のまま御所の内 (62,-56) の一点に九組重なって止まる）：
    //   落ちる時、福富の組はその場で横に開いて構え直す（近い寄せ手とは斬り合う）
    if (F.fukuG && !gone(F.fukuG)) { const g = F.fukuG, c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.formation = 'line'; g.spacing = 1.6; g.focus = null; g.aggro = 6; }
    rt.unzone('ng'); rt.unmark('ng');
    const W = rt.world;
    W.addFire(NIJO.x + 4, NIJO.z - 4, { h: 2.4 }); W.addSmokeColumn(NIJO.x + 4, 9, NIJO.z - 4, { size: 3 });
    // 町の通りにも火が移る（燃える町屋の軒と黒煙。火は既存の作りを使い回す）
    for (const [x, z] of [[KYO_ST - 7, -92.5], [KYO_ST + 7, -116.5]]) W.addFire(x, z, { size: 1.6, h: 2.2, blackSmoke: true });
    W.addSmokeColumn(KYO_ST + 7, 7, -116.5, { size: 2.4, black: true });
    // 紙：信忠も明智勢と戦い、御所の奥で腹を切る。最期の下知を聞いてから北の口へ。
    rt.banner('もはやこれまで', '御所に火が回る。信忠の最期の下知を聞き、北の口へ退け');
    rt.praiseT = 1e9;   // 上役の信忠・村井は御所で死ぬ。一人で落ちる間に、上役の褒めの声を出さない（battle.js）
    honnoSay(rt, '織田信忠', '腹を切る。介錯は要らぬ。……そなたはここを出ろ。羽柴へ伝えよ。上様とわしは討たれ、光秀が謀反、京は明智の手に落ちた、と', 5.5);
    rt.after(5, () => { if (F.step === 5 && !F.ending && !rt.over) honnoSay(rt, '斎藤利治', '殿のお供をいたす。最後の一人まで門を支えるぞ！', 3.5); });
    if (F.tadaU && F.tadaU.alive) { F.tadaU.noTarget = true; F.tada.order = 'hold'; F.tada.anchor = { x: NIJO.x + 2, z: NIJO.z - 2 }; }
    // 11/18 22:40 持ち主 クラウド（act bot 2234：落ちる段 829秒、門の守り十二人が攻めの下知のまま行き先無しで御所の内 (60,-52) の一点に重なり止まった）：
    //   門の守りは門の内で横に構え直す（兵は消さない・木戸へ着いたら今まで通り片付ける）
    // 12/13 クラウド本能寺の持ち主（act bot 0656・0720-3・2356-3：落ちる段で本人が西の門の内 (31,-55) で動かず、木戸へ着かず時間切れ。
    //   門の守り十二人が本人の立つ持ち場 (30〜31,-54) のすぐ東 (32,-54) に南北八 m の列で構え直し、本人を門と列の間に挟んで北の口への道を塞いでいた）：
    //   列は門の口の南寄り（z を六 m 南）に構え、北の口へ向かう側を空ける（人数・向き・下知は同じ・?k1213ng=0 で前）
    if (F.nGuard && !gone(F.nGuard)) { const g = F.nGuard; g.order = 'hold'; g.focus = null; g.aggro = 6; g.formation = 'line'; g.width = 8; g.anchor = { x: NIJO_GATE.x + 4, z: NIJO.z + (K1213NG ? 6 : 0) }; for (const u of g.units) { u.target = null; u.moveTo = null; } }
    // 11/6 fixc0939：落ちる本人の後ろを信忠が付いて来て、使者の家に名札が映った。信忠は最期の下知の後、御所の奥へ入る（見せない）
    rt.after(4.8, () => { const u = F.tadaU; if (u?.alive) { u.invuln = false; evRemoveUnseen(rt, { units: [u] }); } });   // 12/25 映っている間は消さない（K1225EV）
    rt.after(8.5, () => { if (F.step === 5 && !F.ending && !rt.over) honnoSay(rt, '御所の組頭', '門は持たぬ。残る者が口を支える。北へ退け！', 3.5); });
    rt.after(16.5, () => { if (F.step === 5 && !F.ending && !rt.over) honnoSay(rt, '御所の組頭', '長益様は北の口から落ちられた。そなたも続け！', 3.2); });
    rt.after(12, () => { if (F.step === 5 && !F.ending && !rt.over) { F.tadaFallen = true; honnoLoss(rt, F.tadaU); honnoSay(rt, '', '――信忠は御所の奥で自害した。二十六の若さであった', 4); } });

    rt.obj('main', '明智の兵を抜け、京の外れの木戸まで逃げよ', 'main', true);
    // 12/05 クラウド持ち主（act bot 1518-2：西の門を守る段の終わりに本人が門の外の堀の際 (27,-67) にいて、落ちる段で京の外れの印へ真っすぐ寄り、
    //   御所の西の塀の外に400秒詰まった）。本人が西の塀の外にいる間は、印を西の門の内へ置き、門を入ってから北の口・京の外れへ（?nok380west で前）
    const westOut = () => { const q = rt.player.u.pos;
      return K380WEST && q.x < NIJO_GATE.x + 1 && Math.abs(q.z - NIJO.z) < NIJO.h + 6 ? NIJO_WEST_IN : OUT; };
    rt.marker('out', westOut, '京の外れ', { h: 2 });
    // 11/19 cloud-06（中学生 bot：落ちる段で迷った）：御所の小者三人が本人の少し前から京の通りを北の木戸へ駆け、落ちる道を絵で見せる（戦わない）
    try {
      const pp = rt.player.u.pos;
      F.escRun = allyGroup(rt, { name: '落ちる御所の小者', fullStrength: true, anchor: { x: KYO_ST + 2, z: Math.min(pp.z - 6, NIJO.z - NIJO.h - 4) }, facing: Math.PI, width: 2, aggro: 0, seekRange: 0, order: 'path', speed: 3.9, noAI: true, noRout: true },
        [{ type: 'ashigaru', n: 3, o: { flag: null, kosode: 1, honnoCloth: true, hat: 'none' } }]);
      F.escRun.path = [[KYO_ST + 2, KYO_TSUJI[0]], [KYO_ST + 2, KYO_TSUJI[1]], [OUT.x + 2, OUT.z + 4]]; F.escRun.pathIdx = 0;
      F.escRun.arriveNoncombat = true;
      F.escRun.onArrive = (q) => { q.anchor = { x: OUT.x + 2, z: OUT.z + 4 }; q.order = 'hold'; q.path = null; q.onArrive = null; };
      for (const u of F.escRun.units) { u.noTarget = true; u.invuln = true; }
    } catch (e) { /* 小者 */ }
    rt.zone('out', OUT.x, OUT.z, 10);
    F.north = F.nNorth;
    // 北の口の明智勢は一つ目の辻の東の口に構える（細い通りを塞ぎ切らず、斬り抜ける隙を西に残す）
    if (F.nNorth && !gone(F.nNorth)) { F.nNorth.anchor = { x: KYO_ST + 5, z: KYO_TSUJI[0] }; F.nNorth.order = 'hold'; }
    rt.marker('north', centerOf(F.north), '北の口の明智勢', { red: true, h: 2.3, group: F.north });
    F.tada.order = 'hold'; F.tada.aggro = 4;
    // 最後の出撃の帰路・到着処理を残すと、最期の下知の後も門外へ動く。
    F.tada.path = null; F.tada.pathIdx = 0; F.tada.dest = null; F.tada.onArrive = null;
    for (const u of F.tada.units) { u.moveTo = null; u.target = null; }
    // 京の町は明智の兵でびっしり。辻ごとの人だかりと斬り合いは軽い作り（実兵にしない）。実兵は辻の見張りと追手だけ
    const host = (x, z, w, d, count, facing, seed) => W.addDistantArmy({ x, z, w, d, count, facing, team: 1, mon: 'akechi', flag: 'akechi', kind: 'mixed', seed, host: false });
    const clash = (x, z, facing, seed) => {
      const C = W.addClash({ x, z, facing, w: 7, bw: 3, gap: 1.4, seed, rt,
        play: (k, q, v) => rt.army.play(k, q, v), smoke: (x1, y1, z1, ax, az) => rt.army.smoke(x1, y1, z1, ax, az),
        noRout: true, noWake: true, killRate: 0.004, maxDrift: 0.6, host: false, corpses: 6, realNear: 0, nearHide: 0,
        // 11/17 kaito（K352）「なんで織田の旗を持った奴らが囲んでくるの」：辻で斬り合う織田方は数人の供だけ（旗を負わず、数も少なく）。囲むのは桔梗の明智勢
        A: { flag: 'oda', armor: 0x2a2622, count: 6, flagRate: 0 },
        B: { flagTex: flagTexture('akechi'), armor: AKECHI.armor, count: 24, flagRate: 0.3 } });
      C?.go?.(); return C;
    };
    F.kyoHosts = [host(KYO_ST - 20, KYO_TSUJI[0], 7, 16, 40, Math.PI / 2, 1601), host(KYO_ST + 20, KYO_TSUJI[1], 7, 16, 40, -Math.PI / 2, 1602)];
    F.kyoClash = [clash(KYO_ST + 15, KYO_TSUJI[0], -Math.PI / 2, 1611), clash(KYO_ST - 15, KYO_TSUJI[1], Math.PI / 2, 1612)];
    F.kyoFoes = [F.nNorth];
    const tsuji = enemyGroup(rt, { fixed: true, noGuard: true, name: '辻を固める明智勢', faction: 'akechi', anchor: { x: KYO_ST - 5, z: KYO_TSUJI[1] }, facing: Math.PI / 2, width: 4, order: 'hold', aggro: 8 }, dress([uS(1), uA(4)], AKECHI));
    F.kyoFoes.push(tsuji); F.foes.push(tsuji);
    // 落ちる者を追う明智の手（徒。この戦に馬は出さない）
    rt.after(10, () => {
      if (F.step !== 5 || F.ending || rt.over || !rt.player.u.alive) return;
      F.chase = enemyGroup(rt, { fixed: true, noGuard: true, name: '追ってくる明智勢', faction: 'akechi', anchor: { x: KYO_ST, z: NIJO_BACK.z + 4 }, facing: Math.PI, width: 3, order: 'attack', aggro: 14 }, dress([uS(1), uA(5)], AKECHI));
      F.chase.seekRange = 70; F.kyoFoes.push(F.chase); F.foes.push(F.chase);
      rt.marker('chase', centerOf(F.chase), '追ってくる明智勢', { red: true, h: 2.3, group: F.chase });
      honnoSay(rt, '明智の侍', '御所の裏から落ちる者がおるぞ！　逃がすな！', 3);
      rt.army.play('eshout', { x: KYO_ST, z: NIJO_BACK.z }, 1.2);
    });
  },
  // 京の外れの木戸を抜けた。追手は木戸の内で足を止め、町の一軒（使者の家）へ（kaito 11/1 ④）
  toShisha(rt) {
    const F = rt.flags;
    // 木戸へ早着しても、信忠の最期の知らせを飛ばして使者の場面へ進めない。
    if (F.step !== 5 || !F.tadaFallen || F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 6; F.stepT = rt.t;
    rt.setPhase('shisha');
    rt.unmark('out'); rt.unmark('north'); rt.unmark('chase'); rt.unzone('out');
    rt.award((t) => t.side.push('明智の囲みを抜け、京の外れまで落ちのびた'), '京の囲みを抜けた');
    // 追手は今いる辻で足を止める。寺と御所の残兵まで木戸の一点へ集めない。
    for (const g of new Set([...(F.kyoFoes || []), ...(F.foes || [])])) if (g && !gone(g)) {
      const c = g.center();
      g.order = 'hold'; g.focus = null; g.aggro = 2; g.seekRange = 4;
      g.anchor = { x: c.x, z: c.z };
      for (const u of g.units) { u.target = null; u.moveTo = null; }
    }
    // 11/15 クラウドせ：御所に残った信忠の手は御所で討死した（史実）。木戸まで落ちた後も門の前 (44,-59) に十五人が重なって残っていた（act bot 683秒 end）
    // 11/29 クラウド 本能寺の持ち主（act bot --mobile 0820：使者の段 895秒、福富秀勝の組十四人が攻めの下知のまま御所の内 (37,-56) で動けず止まった）：
    //   福富秀勝も二条御所で討死（『信長公記』巻十五）。信忠の手と同じく、木戸を抜けたら片付ける
    for (const g of [F.tada, F.nGuard, F.ngun, F.fukuG]) if (g) honnoHideGone(rt, g.units);   // 映っている者は外れてから（K1225HG）
    F.shisha = allyGroup(rt, { fixed: true, name: '使者', anchor: { ...SHISHA_DOOR }, facing: Math.PI / 2, width: 1, aggro: 0, noRout: true, order: 'hold' },
      [{ type: 'porter', n: 1, o: { name: '使者', kosode: 1, kosodeCol: 0x544a3e, obi: 0x30251c, flag: null, horse: false, invuln: true } }]);
    F.shishaU = F.shisha.units[0];
    if (F.shishaU) { F.shishaU.invuln = true; F.shishaU.noTarget = true; }
    // 11/18 クラウド（要件書47「使者が馬で駆け出す」）：戸口の脇の通りに使者の馬を一頭繋いでおく（この戦は def.noHorse なので飾りの形だけ。乗せて駆けさせる手は、描かずの流しで使者が会話の間に家の脇を歩き回り、乗れずに残った＝次の持ち主へ）
    F.shishaHorse = buildHorse(horseStyleFor(7, 1, 'oda'));
    F.shishaHorse.position.set(KYO_ST + 1.6, rt.world.heightAt(KYO_ST + 1.6, SHISHA.z - 1.5), SHISHA.z - 1.5); F.shishaHorse.rotation.set(0, Math.PI, 0);
    rt.scene.add(F.shishaHorse);
    rt.obj('main', '町の使者の家へ行き、知らせを渡せ', 'main', true);
    rt.marker('shisha', SHISHA_DOOR, '使者の家', { h: 2 });
    rt.zone('shisha', SHISHA_DOOR.x, SHISHA_DOOR.z, 10);
    honnoSay(rt, '町の者', 'こちらじゃ！　早う、この家へ！', 3);
  },
  // 使者の家の戸口：会話の場面で知らせを渡す。使者は備中高松へ駆け出し、織田家編が終わる
  shishaTalk(rt) {
    const F = rt.flags;
    if (F.step !== 6 || F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 7; F.stepT = rt.t;
    rt.unmark('shisha'); rt.unzone('shisha');
    rt.player.u.invuln = true;
    const go = () => {
      if (F.step !== 7 || F.ending || rt.over || !rt.player.u.alive || F.shishaGo) return;
      F.shishaGo = true;
      // 知らせを託した後は、結末まで同じ行に進み具合を出す。守りの未達があれば win で失敗にする。
      rt.objProgress('main', '知らせを託した。使者を見送れ');
      honnoSay(rt, '使者', '承知した。備中高松の羽柴筑前守様の陣へ走る！', 3.5);
      const g = F.shisha;
      if (g && !gone(g)) { g.order = 'path'; g.path = [[KYO_ST, SHISHA.z], [KYO_ST, -172], [0, -174]]; g.pathIdx = 0; g.speed = 5.5; g.run = true;
        // 12/05 12:45 持ち主 クラウド（act bot 1210-2：1127秒、駆け去った使者が道の終わり (1,-174) で『行き先無し』のまま立った）：着いたら町の外へ消えた者として片付ける
        g.arriveNoncombat = true; g.onArrive = (q) => { q.onArrive = null; q.path = null; q.order = 'hold'; q.stay = true; q.fixed = true; for (const u of q.units) if (u.alive && !u.isPlayer) { if (u.mounted && F.shishaHorse) F.shishaHorse.visible = false; rt.army.despawn(u); } }; }
      // 11/19 クラウド（要件書47「馬が走る」）：繋いでおいた馬に使者を乗せて駆け出させる。この戦は def.noHorse なので、
      //   乗せる一度だけ外して元に戻す（本人や他の兵は乗れないまま）。乗せられない時は走って行く（前のまま）
      // 11/19 持ち主 クラウド（歴史好き bot 0837 の★「兵が一息で飛んだ」646秒 使者 (42,-156)→(55,-161)）：会話の間に使者が戸口から
      //   十三歩離れていても、乗せる所へ一息に置き直していた。遠ければ先に馬の脇まで歩かせ、二歩の内へ来てから乗せる（六秒で着かなければ走って行く）。
      const su = F.shishaU, def = rt.world.def, hx = KYO_ST + 0.8, hz = SHISHA.z - 1.5;
      const mount = () => {
        if (!su?.alive || !F.shishaHorse || su.mounted || !su.mesh) return;
        const nh = def.noHorse;
        try { def.noHorse = false; su.pos.x = hx; su.pos.z = hz; rt.army.setMounted(su, true, F.shishaHorse); if (su.mounted && g) g.speed = 11; } catch (e) { /* 乗れなければ走る */ } finally { def.noHorse = nh; }
      };
      if (su?.alive && F.shishaHorse && !su.mounted) {
        if (Math.hypot(su.pos.x - hx, su.pos.z - hz) < 2) mount();
        else {
          if (g && !gone(g)) g.path.unshift([hx, hz]);
          const t0 = rt.t;
          const near = () => { if (!su.alive || su.mounted || rt.t - t0 > 6) return; if (Math.hypot(su.pos.x - hx, su.pos.z - hz) < 2) { mount(); return; } rt.after(0.2, near); };
          rt.after(0.2, near);
        }
      }
      rt.after(4.5, () => this.win(rt));
    };
    const G = typeof window !== 'undefined' ? window.__game : null;
    const was = G ? G.paused : false;
    if (G && G.battle === rt) G.paused = true;
    const talk = {};
    playTalk('honnoji_shisha', 'a', () => { if (G && G.battle === rt) G.paused = was; go(); }, { flat: true, full: true, me: nm(rt), thumb: 'honnoji', ctl: talk });
    // 11/17 kaito（K352）「使者の家に知らせたのに段が終わらない」：会話の終わりの合図が来ないと止めたまま進まなかった。三十秒（実の時間）で止めを解いて進める
    //   11/21 クラウド11（織田編の章の通し・携帯 描かず）：三十秒で進めても会話の札（使者「……その血、本能寺の方か」）が閉じず、勝ちの結果・後日譚・
    //   『織田家編 これまでの道』・題の画面の上に被さり続けた。進める時は札も閉じる（閉じると会話の終わりの合図で go が呼ばれる。go は二度目を受けない）
    setTimeout(() => { if (F.step === 7 && !F.shishaGo && !F.ending && !rt.over) { if (G && G.battle === rt) G.paused = was; try { talk.end?.(); } finally { go(); } } }, 30000);
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive) return;
    // 使者との会話だけで、守っていない持ち場まで達成にしない。
    if (F.step !== 7) return;
    const unmet = this.goals5(rt).slice(0, 4).find((goal) => !goal.check(rt));
    // 戻れない持ち場が未達なら、無敵のまま使者の家で止めず理由を示して決着する。
    if (unmet) { this.nbFail(rt, `知らせは託したが、守りを果たせなかった：${unmet.text}`, true); return; }
    F.ending = true;
    rt.setPhase('end'); rt.objRemove('escort');
    rt.unmark('out'); rt.unmark('nExit'); rt.unmark('north'); rt.unmark('chase'); rt.unmark('shisha'); rt.unzone('out'); rt.unzone('shisha');
    rt.objDone('main');
    rt.tracker.main = true;
    // 紙の勝ち：最期まで戦い、信長と信忠の最期を見届け、囲みを抜けて知らせを使者に託す（kaito 11/1）
    rt.award((t) => { t.main = true; t.special = { label: '本能寺と二条御所で最期まで戦い、知らせを使者に託した', pts: 24 }; }, '任務達成・知らせを託した');
    sfx('kane', 0.5);
    rt.banner('知らせは西へ', '使者は備中高松の羽柴の陣へ走った');
    honnoSay(rt, '', '――信長は本能寺で、信忠は二条御所で自害した。二人は帰らなかった', 5);
    rt.after(5.2, () => honnoSay(rt, '', '知らせは備中高松の秀吉へ。あなたも西へ向かう。道は、ここから続く', 5));
    rt.player.u.invuln = true;
    rt.after(10.5, () => rt.finish({ scriptedEnd: true }, 3));
  },
  // 上様を守れなかった（深手で倒れられた）
  nbFail(rt, reason = '', settled = false) {
    // 使者に託した後は持ち場へ戻れない。失敗の猶予中でも結末を止めない。
    if (!settled && !rt.canFailMission()) return;
    const F = rt.flags;
    if (F.ending) return;
    // 失敗の終了段へ移っても、まだ守っていない本堂・御殿・二条を達成にしない。
    F.failedPhase = rt.phase;
    F.ending = true;
    rt.setPhase('end'); rt.objRemove('escort');
    const why = reason || '護衛の持ち場を失った';
    rt.obj('main', why, 'main', true); rt.objFail('main');
    for (const id of ['next', 'nb', 'amb', 'flank', 'out', 'nExit', 'north', 'chase', 'shisha']) rt.unmark(id);
    for (const id of ['gz', 'hz', 'gt', 'ng', 'out', 'shisha']) rt.unzone(id);
    rt.uninteract('gate'); rt.objRemove('flank');
    rt.tracker.main = false;
    rt.player.u.invuln = true;
    rt.banner('守りを果たせず', reason || (F.step >= 3 ? '御所の守りが崩れた' : '上様を奥へお守りできなかった'));
    if (F.step < 3) {
      nbSet(rt, 'A', { at: PT.oku });
      if (F.nb) { F.nb.invuln = true; F.nb.target = null; }
      F.T.fire.ignite('goten', '信長の命の火'); blaze(rt, 'goten');
      rt.after(4, () => {
        if (F.nb?.alive) rt.army.despawn(F.nb);
        rt.banner('上様の最期', '上様は奥へ入り、火の中で自害したと伝わる');
        rt.say('', '上様の首は、明智には渡らなかった', 5);
      });
    }
    rt.finish({ scriptedEnd: true, failureReason: why }, 14);
  },

  update(rt, dt) {
    if (rt.flags.morningTie) tsunagiTick(rt, rt.flags.morningTie);   // ?k0102hk=1：表庭の繋いだ馬三頭を一つに束ねて描く
    eveResume(rt);   // K1541：続きから始めた時、開き直された前夜を閉じる
    honnoGrounded(rt);
    // 12/13 クラウド本能寺の持ち主（act bot 0059-2・0106-3 ★★ 758・900秒 defend：寺の南の通りの『蛸薬師の備 五』十〜十九人が二条の段でも
    //   寺の西の外れ (-195,135) に move・行き先無しのまま一点に重なった）：二条へ移る時（toNijo）に布陣の表の備は片付けるが、
    //   後から立てる列（_fjNext・_fjHeld）が残っていて、二条の段に入ってから寺の通りに立っていた。二条より後は、布陣の表から立った備を一秒ごとに片付ける（?k1213fj=0 で前）
    if (K1213FJ && rt.flags.step >= 3 && rt.flags.step <= 6 && rt.flags._fj && (rt.flags._k1213fjAt || 0) <= rt.t) {
      const F = rt.flags; F._k1213fjAt = rt.t + 1; F._fjNext = []; F._fjHeld = []; F._fjPend = [];
      // 12/25 クラウド本能寺の持ち主（一番の禁止「映っている兵が消える」）：画面に映っている者は消さず、カメラの外・霧の奥・建物の陰の者だけ片付ける（次の一秒で見直す）。?k1225fv=0 で前
      for (const g of F._fj) if (g && g.units) for (const u of g.units) if (u.alive && !(K1225FV && inFrameSpot(rt, u.pos.x, u.pos.z, 1.5))) rt.army.despawn(u);
    }
    // 12/25 クラウド本能寺の持ち主（flow の写真 201秒：カメラが寝所の蚊帳の中・際に入り、画面の大半が萌黄の布一枚になった）：カメラが蚊帳の一m 内に入る間は蚊帳を描かない。?k1225ky=0 で前
    if (K1225KY && rt.flags.kaya && !rt.flags.kayaGone && rt.camera) {
      const k = rt.flags.kaya, c = rt.camera.position, dx = Math.abs(c.x - k.position.x), dz = Math.abs(c.z - k.position.z);
      k.visible = !(dx < 0.85 + 1 && dz < 1.2 + 1 && c.y < k.position.y + 2.8);
    }
    hnItsuwa(rt, { say: honnoSay });   // 12/10 クラウドか：本の逸話 弥助（honnoji/itsuwa.js）
    honnoGateRam(rt, dt);
    // K702（kaito 11/26「この密度で人間同士が戦えない・ギチギチ」）：境内（屋根の外）で斬り合う間は、徒歩の兵どうしの体の間を 1.8m 空ける
    //   （一人ずつ刀を振れる間・既存の押し合い army_move.js の meleeBodySpace）。堂・御殿・廊下の中は狭いので今の間合いのまま
    {
      const W = rt.world, p = rt.player?.u?.pos;
      if (W?.def && p && (rt.flags._k702At || 0) <= rt.t) {
        rt.flags._k702At = rt.t + 0.5;
        const court = (rt.flags.hp || 0) >= 2 && (rt.flags.hp || 0) <= 4 && inTera(p.x, p.z) && courtBuildingDistance(p.x, p.z) > 0.5;
        W.def.meleeBodySpace = court ? 1.8 : 0;
      }
    }
    honnoNearFade(rt);
    streetLife(rt, dt, HONNO);
    farAttackRest(rt);
    honnoIdleLife(rt, dt);   // K452：行き先・持ち場を持ったまま五秒超 動かない明智勢三組を動かす（?nok452=0 で前）
    // 11/21 cloud-05（司令塔の判断）：本堂・京・渡り・御殿の段で、本人が命四割五分以下・三歩半内に敵三人以上なら、四十五m 内の味方の組（御殿衆ほか）が横へ寄る（共通の sideGuard・十二秒に一度）
    // 12/05 06:20 UTC クラウド 本能寺の持ち主（act bot 0610：496〜562秒『勝手口の守り』『馬廻と中間』が (-36,82) で号令 attack のまま七十秒止まった＝塀に塞がれ・敵が遠く歩けず）：
    //   勝手口の内の組まで本人の所へ呼ばれ、宿坊と本堂の間の塀に当たって立ち尽くしていた。本人との間に塀を挟む組は呼ばない（持ち場で戦わせる）
    // 12/19 クラウド本能寺の持ち主（act bot 0438 373秒：表庭の段で門の内 (-36,51) に立つ本人が溝尾茂朝の供・一の手に囲まれ、命108→0を二十四秒で倒れた。
    //   表庭は段 gate のままなので横を守る寄せが掛からなかった）：表庭の段（k15stage omote）でも、命四割五分以下で囲まれたら近くの味方の組が横へ寄る。?k1219om=0 で前
    sideGuard(rt, { key: '_honSgT', cd: 12, active: (r) => ['hondo', 'kyoto', 'move', 'goten', 'end1'].includes(r.phase) || (K1219OM && r.flags.k15stage === 'omote'),
      // 12/25 クラウド本能寺の持ち主（act bot 2356 336秒・前の回の 321秒：表庭の弥助が ord=attack・持ち場を本人の所へ書き換えられて (-40,46)・(-30,36) で『着いて待つ』『歩けず』＝
      //   横を守る寄せ（sideGuard）が弥助の組の持ち場と下知を書き換え、逸話の「持ち場へ戻る」（honnoji/itsuwa.js）と引き合っていた）：弥助の組は寄せない。?k1225yk=0 で前
      skipGroup: (g) => { if (K1225YK && g === rt.flags.hnYasuke?.g) return true; const c = g.center?.(); return !!(c && rt.player?.u && rt.army.wallBetween(c, -1, rt.player.u.pos)); } });
    honnoWallKeep(rt);
    honnoStreetFocus(rt);
    if (K1225SQ && rt.phase === 'end1') honnoSquadRear(rt);
    // 11/21 cloud-05：御殿の段と最後の段（end1）は近くに味方の組が残らず sideGuard が寄せる者がいない。命が半ばを切ったら御殿衆を足し直す（二十秒に一度・四人以上残っていれば足さない）
    if ((rt.phase === 'goten' || rt.phase === 'end1') && rt.player?.u?.alive && rt.player.u.hp <= (rt.player.u.maxHp || 110) * 0.5 && (rt.flags._honGsT || 0) <= rt.t) { rt.flags._honGsT = rt.t + 20; honnoGotenShu(rt); }
    // 11/19 cloud-06（司令塔・中学生 bot 1419：御殿の渡りで藤田伝五の一太刀42を三度、命54→13→12で倒れた）：
    //   本人の命が半分を切り、名のある明智の侍が本人を狙って三歩内にいる間、十五歩内の近習（小姓衆・馬廻）一人がその侍へ割って入る。
    //   十秒に一度・近くの者だけ・新しく湧かせない・敵の刃は変えない
    {
      const F = rt.flags, me = rt.player.u;
      if (me?.alive && !rt.G.lord && me.hp < me.maxHp * 0.5 && rt.t > (F.koshoCutT || 0) && (F.koshoCutCk = (F.koshoCutCk || 0) - 1) <= 0) {
        F.koshoCutCk = 10;
        let foe = null;
        for (const u of rt.army.units) {
          // 名の無い侍も一太刀30〜42（中学生 bot 1436：本堂で明智の一の手の侍に87→42→9）。侍・武将なら割って入る
          if (!u.alive || u.gone || u.team === me.team || !(u.name || u.type === 'samurai' || u.type === 'busho') || u.fleeing || u.target !== me) continue;
          if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 3) { foe = u; break; }
        }
        if (foe) {
          let best = null, bd = 15;
          for (const g of [F.kosho, F.uma]) for (const o of g?.units || []) {
            if (!o.alive || o.gone || o.isPlayer || o.fleeing || o.woundOut) continue;
            const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
            if (d < bd) { bd = d; best = o; }
          }
          if (best) {
            best.target = foe; best.moveTo = null; best.aiT = 2;
            foe.target = best; foe.aiT = 1.5;
            F.koshoCutT = rt.t + 10;
          }
        }
      }
    }
    // 火や倒れ込みで本人だけが倒れた場合も、護衛の下知を残して進み続けない。
    // やり直しの札と、信長の最期の待ち時間は既存の決着に任せる。
    if ((!rt.player.u.alive || rt.player.u.hp <= 0) && !rt.over && !rt.retryOpen &&
        (!rt.G.lord || !rt.flags.ending)) {
      if (rt.G.lord) this.lordDown(rt); else rt.playerDown();
      return;
    }
    // 11/19 kaito「刀を持った状態で、敵に囲まれた状態で、能を見るとかが始まっちゃう」：前夜の章（flags.beforeWar・zenya.js）の間は明智の寄せ・通りの備・囲みの手を一つも動かさない
    if (rt.flags.beforeWar) { honnoClothes(rt, dt); honnoKeepIn(rt); return; }
    honnoKeepIn(rt);
    honnoPressure(rt);
    honnoPathEnd(rt);
    honnoSurround(rt, dt);
    honnoRescue(rt, dt);
    honnoClothes(rt, dt);
    honnoMorningFade(rt);
    honnoStreetReserve(rt);   // 持ち場が家の中・寺の内の備を通りへ（先に）
    honnoStreetRefill(rt);    // 減った四方の通りの備を立て直す（kaito_now 2）
    honnoFarWall(rt);
    honnoFarMoveStall(rt);
    honnoBoxStall(rt);
    honnoStreetStay(rt);
    honnoStreetSep(rt);
    honnoQuietCall(rt);
    // 表庭の段は、視点の向く先の十歩で斬り合わせる。押し合いは表庭の内に置く（本堂の中へ引き込まない）。
    // 11/19 クラウドか：塀の外で持ち場を受け取った遠くの備（honnoFarWall・depthFree）は寄せない（寄せると持ち場が塀の内 (-39,46) に戻り、塀ぎわに重なり続けた）
    if (!rt.G.lord) heroFrontClash(rt, dt, { foeD: 12, allyD: 7, foeN: 30, allyN: 24, active: (r) => (r.flags.hp || 0) <= 2, skip: (g) => !!(g._fjN && g.depthFree),
      clamp: (x, z, foe) => ({ x: Math.max(-46, Math.min(foe ? -29 : -34, x)), z }) });
    if (rt.G.lord) { this.lordTick(rt, dt); return; }
    const F = rt.flags;
    if (!rt.player.u.alive) return;
    // 11/1：七分の長い戦（寺・二条・京の町・使者の家）なので、共通の「一度だけ立て直す間」（battle_danger.js）を段が変わるごとに一度ずつ戻す
    if (F.rescuePh !== rt.phase) { F.rescuePh = rt.phase; const P0 = rt.player.u; if (P0.rescueUntil !== undefined && rt.t >= P0.rescueUntil) P0.rescueUntil = undefined; }
    for (let i = rt.markers.length - 1; i >= 0; i--) { const m = rt.markers[i]; if (m.group && gone(m.group)) rt.unmark(m.id); }
    honnoRoomSword(rt, dt);
    // 11/18 クラウド ウ四・難（K352「部屋に閉じこもり扉が閉まる動きで」）：描かずの足取りで、上様は十一秒で納戸に入るのに、蘭丸は居室の口 (-66,88) に
    //   立ったまま十七秒半に本人の目の前で消えていた（「蘭丸が戸を立てた」の見出しと絵が合わない）。「蘭丸、戸を閉めよ」（十三秒半）の少し前から、
    //   蘭丸を納戸の東の戸口へ歩かせ、敷居をまたいで内へ入れる。戸はその後ろで閉まる。
    // 11/19 クラウドし（K380・要件書28）：蘭丸の最期。本人の一歩半の脇（上様の側）へ寄り、近い明智の兵へ向いて手傷を負い、「上様を。」と言って倒れる。
    //   寄れなくても六秒で言う。討死の知らせ（小姓の『蘭丸様、討死』）は重ねない（過剰に見せない）。
    if (F.hp === 8 && F.ranLast && !F.ranLast.done && F.ran?.alive && !F.ending) {
      const R = F.ran, L = F.ranLast, me = rt.player.u.pos, s = rt.t - L.t0;
      const nbp = F.nb?.alive ? F.nb.pos : PT.oku;
      const dx = nbp.x - me.x, dz = nbp.z - me.z, dl = Math.hypot(dx, dz) || 1;
      const side = { x: me.x + dx / dl * 1.4, z: me.z + dz / dl * 1.4 };
      if (!L.hurtT) {
        R.cover = { x: side.x, z: side.z, t: rt.army.time + 1 }; R.aiT = Math.min(R.aiT || 0, .2);
        if (s > 2 && (Math.hypot(R.pos.x - me.x, R.pos.z - me.z) < 3.2 || s > 6)) {
          L.hurtT = rt.t;
          let foe = null, fd = 9;
          for (const o of rt.army.units) if (o.alive && !o.gone && o.team === 1 && !o.isStruct) { const d = Math.hypot(o.pos.x - R.pos.x, o.pos.z - R.pos.z); if (d < fd) { fd = d; foe = o; } }
          if (foe) { R.facing = Math.atan2(foe.pos.x - R.pos.x, foe.pos.z - R.pos.z); foe.facing = Math.atan2(R.pos.x - foe.pos.x, R.pos.z - foe.pos.z); }
          R.hp = Math.min(R.hp, R.maxHp * .2); R.cd = Math.max(R.cd || 0, 3);
          rt.army.play('hit', R.pos, .8);
          R.facing = Math.atan2(me.x - R.pos.x, me.z - R.pos.z);
          honnoSay(rt, '森蘭丸', `……${nm(rt)}、上様を。`, 2.4);
        }
      } else if (rt.t - L.hurtT > 1.8) {
        L.done = true; F.ranFell = true; F.ranDead = true;
        R.cover = null; R.hp = 0; rt.army.kill(R, null);
        honnoLoss(rt, R);
      } else { R.cover = { x: R.pos.x, z: R.pos.z, t: rt.army.time + 1 }; }
    }
    if (F.hp === 8 && F.step < 3 && !F.okuDoors && F.ran?.alive && rt.t - F.pT > 11) {
      const R = F.ran;
      // 戸口の前（敷居の東一歩）まで来たら、そのまま真西へ敷居をまたぐ（一度向いたら戻さない）。
      if (!F.ranIn && R.pos.x < -67.6 && Math.abs(R.pos.z - 86.6) < .8) F.ranIn = true;
      const inDoor = !!F.ranIn;
      // 兵ごとの行き先（旗本の cover）を借りる。組の持ち場（居室の口）へ引き戻されない。
      R.cover = { x: inDoor ? -70.5 : -68.6, z: 86.6, t: rt.army.time + 1 };
      R.aiT = Math.min(R.aiT || 0, .2);
    }
    // 戸を立てる時：十七秒半を過ぎ、本人が居室の内（納戸の東の戸口が見える所）にいる時。来なければ二十七秒で立てる。
    if (F.hp === 8 && F.step < 3 && F.okuShut && !F.okuDoors) {
      const s8 = rt.t - F.pT, me = rt.player.u.pos;
      const sees = me.x < -65.3 && me.x > -69.4 && me.z > 83.4 && me.z < 94.8;
      // 11/18 ウ四・難（K380・要件書34「信長、奥の部屋。主人公、入口。目が合う。信長『誰にも渡すな。』ここで主人公が理解。戸を閉める」）：
      //   戸が立つ二秒半前に、戸口の内の上様が本人へ向き直って一言だけ言う。その後に戸が閉まる（K352 の「扉が閉まる動きで」は変えない）。
      if (s8 >= 17.5 && (sees || s8 >= 27) && !F.okuWordT) {
        F.okuWordT = rt.t;
        const NB = F.nb;
        if (NB?.alive) { NB.facing = Math.atan2(me.x - NB.pos.x, me.z - NB.pos.z); NB.cd = Math.max(NB.cd || 0, 3); nbSay(rt, '誰にも渡すな。', 2.4); }
      }
      // 11/19 クラウドし（K380・要件書35〜37 OPTION B の静かな形・K352「切腹は見たくない・扉が閉まる動きで」と両立）：
      //   一言の後、上様は本人に背を向け、奥の間の内で静かに腰を下ろす（刀を握る手・上様の背中・炎で見せ、切腹そのものは見せない）。
      //   その背中を一秒余り見せてから戸が閉まる。QTE・選ぶ画面・字は足さない。
      if (F.okuWordT && !F.okuSitT && rt.t - F.okuWordT >= 1.3) {
        F.okuSitT = rt.t;
        const NB = F.nb;
        if (NB?.alive) {
          const west = -Math.PI / 2;   // 戸口（東）から見て奥（西）を向く＝本人に背を向ける
          if (F.nbG) { F.nbG.aggro = 0; F.nbG.facing = west; }
          NB.target = null; NB.atk = null; NB.moveTo = null; NB.facing = west; NB._crouch = true;
          NB.cd = Math.max(NB.cd || 0, 4);
        }
      }
      if (F.okuWordT && rt.t - F.okuWordT >= 3.4) {
        F.okuShut(); F.okuSeen(s8 - 20);
        // 11/20 クラウドし（K441「信長の最期は一番大切な場面。ゆっくり見せる。死ぬ前に次の段が出ないように順を直す」）：
        //   戸が閉まって一秒で「裏門から落ちのびよ」が出て、上様の自害の知らせは裏門を出てから（二条の段の直前）だった。
        //   戸が閉まった後、奥の間を六秒見せ（寄せ手は止める）、上様の最期を先に告げてから退く下知を出す。
        F.nbDeathSaid = true;
        if (rt.player.u.alive) holdFoes(rt, rt.player.u.pos, 30, 8, 1.2, true);
        rt.after(2.4, () => { if (!F.ending && !rt.over) honnoSay(rt, '', '――戸の内で、上様は自ら腹を召された', 3.6); });
        rt.after(6.2, () => F.okuNext());
        // 奥の戸を閉めてから火を放つ。退く下知と同時に奥まで燃やさない。
        rt.after(3, () => { if (!F.ending && !rt.over) { F.T.fire.ignite('goten', '信長の命の火'); blaze(rt, 'goten'); } });
      }
    }
    if (F.okuClosing && F.step < 3 && rt.t >= (F.okuCloseAt || 0)) {
      F.okuCloseAt = rt.t + .5;
      F.okuClosing = false;
      for (const p of F.okuDoors) {
        if (!p.alive || p.open === 0) continue;
        F.okuClosing = true;
        p.want = 0; p.keepShut = true;
        if (p.saved) Object.assign(p.solid, p.saved);
        F.T.sliding.add(p);
      }
    }
    if (F.T) { F.T.fire.tick(dt); teraTick(rt, F.T, dt); }
    honnoGotenFollow(rt);
    honnoUmayaTick(rt);
    // 深手（五割を切る）の自分へ打ち込む明智の兵には、そばの小姓・馬廻・御所の者が向き直って斬り結ぶ（一人の敵に一人まで）。
    // 門の守りから二条まで。決着の後の退き（追手の残る間）も同じ。
    if (F.hp >= 3 && (!rt.over || rt.withdrawal)) allyCover(rt, rt.player.u);
    // 表庭の近習は、門へ走る本人の二、三歩前（本堂の側）に付いて斬り結ぶ。門を閉めた後は門の内に残る。
    if (F.hp === 2 && F.kinju && !gone(F.kinju)) {
      const u = rt.player.u, dx = GATE_LOOK.x - u.pos.x, dz = GATE_LOOK.z - u.pos.z, L = Math.hypot(dx, dz) || 1;
      // 門から離れた時（十四歩より遠い）は、本人と門の間の六歩前に出て、押し寄せる寄せ手と本人の正面で当たる。
      const ahead = L > 14 ? 6 : 2.6;
      if (L > 6) { F.kinju.anchor.x = u.pos.x + dx / L * ahead; F.kinju.anchor.z = u.pos.z + dz / L * ahead; }
    }
    if (F.ending || rt.over) return;
    // 寺の熱で体力が尽きたコマは、護衛失敗や次の段より先に重傷の決着へ渡す。
    if (!rt.player.u.alive || rt.player.u.hp <= 0) {
      if (!rt.retryOpen) rt.playerDown();
      return;
    }
    for (const g of F.foes || []) if (g.gate && !g.gate.alive && !gone(g)) {
      g.order = 'path'; g.path = g.entryPath; g.pathIdx = entryIdx(rt, g); g.assault = null; g.focus = null; g.gate = null;
    }

    if (F.hp && F.hp < 9) { honnoTick(this, rt, dt); return; }
    const p = rt.player.u.pos;
    if (F.step === 4) {
      if (F.tadaU && !F.tadaU.alive) { this.nbFail(rt, '信忠様が倒れ、御所の守りが崩れた'); return; }
      const t = rt.t - F.stepT;
      const post = F.nPost || (F.nPost = { x: NIJO_GATE.x + 3, y: rt.world.heightAt(NIJO_GATE.x + 3, NIJO_GATE.z), z: NIJO_GATE.z });
      // 門の周りの全兵と壁を毎コマ調べず、半秒ごとに調べ直す。
      const scan = F.nPostScan || (F.nPostScan = { at: 0, friend: 0, helper: false, enemy: false });
      if (rt.t >= scan.at) {
        scan.at = rt.t + 0.5; scan.friend = 0; scan.helper = false; scan.enemy = false;
        for (const u of rt.army.units) {
          if (!honFoeOk(u)) continue;
          if (Math.hypot(u.pos.x - NIJO_GATE.x - 3, u.pos.z - NIJO_GATE.z) > 18 ||
              Math.abs(u.pos.y - post.y) > 3 || rt.army.wallBetween(u.pos, -1, post)) continue;
          if (u.team === 0) {
            scan.friend++;
            if (!u.isPlayer && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 4 &&
                !rt.army.wallBetween(u.pos, -1, p)) scan.helper = true;
          } else if (u.team === 1) scan.enemy = true;
        }
      }
      const friend = scan.friend, helper = scan.helper, enemyAtPost = scan.enemy;
      // 門の内で味方と斬り合っている間も守備。敵が一人入っただけで時計を止めない。
      const atPost = p.x > NIJO_GATE.x && Math.hypot(p.x - NIJO_GATE.x, p.z - NIJO_GATE.z) < 18 &&
        Math.abs(p.y - post.y) < 3 && !rt.army.wallBetween(p, -1, post);
      if (atPost) F.nPostSince ??= rt.t;
      else F.nPostSince = null;
      // 寄せ手が門へ届く前の待ち時間を守備に数えない。一度迎えた後の波の間も持ち場を守る。
      // 通常の守備時間を過ぎたら、門番の討死や出撃隊の立ち往生で任務を詰ませない。
      // 本人が門の内で敵を迎え、必要な二十四秒を守る条件は残す。
      const canHold = friend >= 2 || t > HOLD_END;
      // 味方が減っていても、門に来た敵を本人が迎えた事は記録する。
      // 守備の秒は従来どおり味方か刻限の条件を満たしてから数える。
      if (atPost && enemyAtPost) F.nEngaged = true;
      if (atPost && canHold) {
        if (F.nEngaged) F.nHold += dt;
        if (F.nEngaged && !enemyAtPost && !F.nRepelled) {
          F.nRepelled = true;
          const speaker = F.tada.units.some((u) => u.alive && u.name === '斎藤利治') ? '斎藤利治' : '御所の侍';
          honnoSay(rt, speaker, '押し返したぞ！　門の口は持つ！', 3);
        }
      }
      // 守備の途中にも、そばの味方が傷を縛る。敵の届く間は巻けず、二度まで。
      // 半秒に一度だけ調べ、布が無い時も一枚ずつ分ける。
      if (atPost && helper && rt.player.u.hp < rt.player.u.maxHp * 0.4 &&
          (F.nAid || 0) < 2 && rt.t >= (F.nAidAt || 0) && rt.t >= (F.nBindAt || 0)) {
        F.nBindAt = rt.t + 0.5;
        if (rt.player.treatmentLeft <= 0 && (F.nAidGiven || 0) < 2) {
          rt.player.treatmentLeft = 1; F.nAidGiven = (F.nAidGiven || 0) + 1;
        }
        if (koshoBind(rt, '御所の門番')) { F.nAid = (F.nAid || 0) + 1; F.nAidAt = rt.t + 35; }
      }
      let live = 0, pressing = 0;
      // 門や建物は兵の上限に数えない。残った建物で上限に達すると寄せ手が出ず、守備が始まらない。
      for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct) live++;
      // 本能寺に残った敵は二条の寄せ手に数えない。遠くの生き残りで新手が止まると、門を守る段が進まない。
      // 門から離れて取り残された兵は、門へ寄せる人数に数えない。実兵の全体上限は live で守る。
      for (const g of F.foes) if (g.name === '御所へ寄せる明智勢') for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.noTarget && Math.hypot(u.pos.x - NIJO_GATE.x, u.pos.z - NIJO_GATE.z) < 55) pressing++;
      // 本人が門に着く前に味方が五波を退けた場合、控えから一波だけ送り、守る機会を残す。
      if (atPost && !F.nEngaged && !F.nWaves.length && !pressing && !F.nLateWave) {
        F.nLateWave = true; F.nWaves.push(t);
      }
      // 前の手が残る間は後続を門外で待たせる。五波と守備の期限は保ち、二十人が一度に本人を囲まない。
      while (F.nWaves.length && t >= F.nWaves[0] && live < 240 && pressing <= 12 && rt.t >= (F.nWaveRetryAt || 0)) {
        // 七人以上残っても後続を止め切らず、空いた人数だけ四人以上の小隊で送る。
        // 各波の残りを覚え、五波・計五十人と同時十六人の上限を保つ。
        const count = Math.min(F.nWaveLeft || 10, 16 - pressing, 240 - live);
        // 前の波が道に残る時は足元へ重ねず、空いた場所の人数だけ送り出す。
        // 囲みの人数を引く前に場所を確保し、空き待ちで兵を失わない。
        const used = rt.army.units.filter((u) => u.alive && !u.gone && !u.isStruct).map((u) => u.pos);
        const spots = [];
        // 12/23 20:10 UTC クラウド本能寺の持ち主（act bot 1955 の段7：寄せ手は門の内 x30 に組まれ、全戦共通の「見える所に湧かせない」決まり（spawn_hide）が
        //   北の端の陣 (27,+60) へ移していた＝門まで 115m を五十秒歩き、着いた所で崩れて逃げ、守りの九十秒に本人へ一人も届かなかった）：
        //   門の外を埋める明智の大軍（軽い作り F.nHost・開戦の前から立つ）の門に近い者を、その場で本物に替えて門へ寄せる（kaito 12/14 の「軽い群れから本物が抜け出る」入れ替え・g._swapIn）。
        //   数・波・刃・道は同じ。軽い群れに門の外の空きが無い時は今まで通り。?k1223sw=0 で前
        let swapPts = null;
        if (K1223SW) {
          const canS = (x, z) => x < NIJO_GATE.x - 1.5 && rt.world.walkable(x, z) !== false;
          const got = F.nHost.take(NIJO_GATE.x - 3, NIJO_GATE.z, count, 30, null, canS);
          if (got.length) { swapPts = got; for (const q of got) { const sp = enteredSpot(rt, q, used) || { x: q.x, z: q.z }; spots.push(sp); used.push(sp); } }
        }
        if (!swapPts) for (let i = 0; i < count; i++) {
          const at = { x: 30 - Math.floor(i / 2) * 1.4, z: NIJO_GATE.z + (i % 2 ? .7 : -.7) };
          const spot = enteredSpot(rt, at, used);
          if (!spot) break;
          spots.push(spot); used.push(spot);
        }
        // 門外が混んでいる間、毎コマ全兵の配列と候補を作り直さない。
        if (!spots.length) { F.nWaveRetryAt = rt.t + 1; break; }
        const pts = swapPts || F.nHost.take(26, -54, spots.length, 80);
        if (!pts.length) { F.nWaveRetryAt = rt.t + 1; break; }
        live += pts.length; pressing += pts.length;
        F.nWaveLeft = (F.nWaveLeft || 10) - pts.length;
        if (!F.nWaveLeft) F.nWaves.shift();
        const g = enemyGroup(rt, { fixed: true, noGuard: true, faction: 'akechi', name: '御所へ寄せる明智勢', anchor: { x: 26, z: -54 }, facing: Math.PI / 2, formation: 'column', colW: 2, spacing: 1.4, width: 4, order: 'path', aggro: 4 }, dress([uS(Math.min(2, pts.length)), uA(Math.max(0, pts.length - 2))], AKECHI));
        // 控えの大軍は隣家の屋根と重なる。実兵は屋敷の南の道へ整列してから門へ寄せる。
        for (let i = 0; i < g.units.length; i++) {
          const u = g.units[i], { x, z } = spots[i];
          u.pos.set(x, rt.world.heightAt(x, z), z);
        }
        if (swapPts) g._swapIn = true;
        g.path = [[NIJO_GATE.x - 3, NIJO_GATE.z], [NIJO_GATE.x + 4, NIJO_GATE.z]]; g.pathIdx = 0;
        g.onArrive = (q) => { q.order = 'attack'; q.formation = 'line'; q.seekRange = 22; };
        // 一つおきの手は本人を狙う（門を抜けて塀の無い所から、本人が十歩の内なら門の守りより本人へ打ち込む。army_think の focusMeFirst）
        { const me = rt.player.u, mp = me.pos;
          F.nArrN = (F.nArrN || 0) + 1;
          if (K1223NJ && F.nArrN % 2 === 1 && me.alive && me.hp > me.maxHp * 0.35 && mp.x > NIJO_GATE.x && Math.hypot(mp.x - NIJO_GATE.x, mp.z - NIJO_GATE.z) < 18) { g.focus = me; g.focusMeFirst = true; g.focusMeRange = 10; } }
        F.foes.push(g);
      }
      // 携帯では補足が省かれる。持ち場と必要な守備時間は任務そのものへ出す。
      const holdLeft = Math.max(0, Math.ceil(HOLD_NEED - F.nHold));
      const task = !atPost ? '西の門の内へ戻れ。御所の侍と口を支えよ'
        : !canHold ? '門の内の御所の侍へ寄れ。一緒に口を支えよ'
        : !F.nEngaged ? '二条御所の西の門で、明智勢を迎えよ'
        : holdLeft > 0 ? `西の門の内で、あと${holdLeft}秒守れ`
        : HOLD_END > t ? `門を支えた。あと${Math.ceil(HOLD_END - t)}秒防げ` : '門を支えた。寄せ手を押し返せ';   // 01/02 RS0102-36：四十秒の後、打って出た組の帰りを待つ間（最大二十秒）「あと0秒防げ」のままだった
      if (F.nTask !== task) { F.nTask = task; rt.obj('main', task, 'main', true); }
      rt.objProgress('main', F.nHold >= HOLD_NEED
        ? HOLD_END > t ? `門を支えた。あと${Math.ceil(HOLD_END - t)}秒、寄せ手を防げ` : '門を支えた。寄せ手を押し返せ'
        : !atPost
        ? '二条御所の西の門へ戻り、御所の侍と口を支えよ'
        : !canHold ? '門の内の御所の侍へ寄れ。一人では守りを支えられぬ'
        : !F.nEngaged ? '二条御所の西の門で、明智勢を迎えよ'
        : `西の門の内で支えよ。守りの務めはあと${Math.max(0, Math.ceil(HOLD_NEED - F.nHold))}秒`);
      // 門外で一人討っただけでは守備を果たさない。札に出した時間、門の内で寄せ手を迎えてから退く。
      // 三度目の出撃は三十六秒から。四十秒で切ると、八秒後の帰還前に
      // 最期の下知へ移ってしまう。帰陣を待ち、詰まった時だけ二十秒で区切る。
      if (t > HOLD_END && F.nHold >= HOLD_NEED && (!F.nSallyActive || t > HOLD_END + 20)) this.escape(rt);
      // 寄せ手が門に届かない、または持ち場へ戻れない時も、御所の陥落で退く。
      // 守備の達成判定は変えず、果たしていない目標に印を付けない。
      else if (t > 120 && (!atPost || rt.t - F.nPostSince > 60)) {
        // 12/19 07:50 UTC クラウド本能寺の持ち主（act bot 0720 934秒『知らせは託したが、守りを果たせなかった：二条御所の西の門を守る』で任務失敗：
        //   本人は命満ちたまま門の内 (32,-53) に六十秒余り立ち続けたが、寄せ手が一人も門の内の十八歩へ届かず（nEngaged が立たず）守りの秒が数えられなかった）：
        //   門の内に六十秒続けて立って持ち場を守り通した時は、寄せ手が届かなかったのは本人の落ち度でないので守りを果たした事にする（離れていた時は今まで通り未）。?k1219nh=0 で前
        if (K1219NH && atPost && F.nHold < HOLD_NEED) { F.nEngaged = true; F.nHold = HOLD_NEED; F.nHeldByPost = true; }
        this.escape(rt);
      }

    }
    if (F.step === 5) {
      const d = Math.hypot(p.x - OUT.x, p.z - OUT.z), t = rt.t - F.stepT;
      rt.objProgress('main', `あと ${Math.max(0, Math.round(d))}歩`);
      // 囲みの中の太刀は、深手ほど浅く（寺から退く段と同じ線。兵の数と寄せは変えない）
      const hpF = rt.player.u.hp / rt.player.u.maxHp, gm = hpF < 0.22 ? 0.08 : hpF < 0.4 ? 0.35 : hpF < 0.6 ? 0.7 : 1;
      // 深手になった直後も古い太刀の深さが一秒残り、囲まれて続けて倒れるのを防ぐ。
      if (gm !== F.kyoGmNow || !(F.kyoGmAt > rt.t)) {
        F.kyoGmNow = gm; F.kyoGmAt = rt.t + 1;
        for (const g of F.kyoFoes || []) if (g && !gone(g)) { g.dmg0 ??= g.dmgMult ?? 1; g.dmgMult = g.dmg0 * gm; }
      }
      if (d >= 10 && t > 40 && !F.outCall) { F.outCall = true; honnoSay(rt, '御所の侍', '木戸はこの先じゃ！　足を止めるな、町を抜けよ！', 3.5); }
      // 信忠の知らせより先に木戸を抜けても、到着を覚えておく。
      // そのまま先へ歩いた人を、知らせの後に木戸へ引き返させない。
      if (d < 10) F.outReached = true;
      if (F.outReached && rt.player.u.alive) this.toShisha(rt);
      // 試し遊びも木戸まで歩いて抜ける。時間だけで本人と供を移すと、
      // 通し確認で兵が飛び、退路が詰まる不具合も見逃してしまう。
    }
    if (F.step === 6) {
      const d = Math.hypot(p.x - SHISHA_DOOR.x, p.z - SHISHA_DOOR.z);
      rt.objProgress('main', `あと ${Math.max(0, Math.round(d))}歩`);
      if (F.shishaU?.alive) F.shishaU.heading = Math.atan2(p.x - F.shishaU.pos.x, p.z - F.shishaU.pos.z);
      // 戸口は町屋の壁際にある。印に着いた範囲で知らせを渡し、壁に阻まれて待ち続けない。
      if (d < 10) this.shishaTalk(rt);
    }
  },

  onKill(rt, v, killer) {
    const F = rt.flags;
    if (v.isStruct || v.civ || v.group?.civ || v.type === 'porter') return;
    // 11/8 critic60 十二1：倒れた数を両軍の数から引く（ずっと百と一万三千のままだった）
    honnoLoss(rt, v);
    // 表門と二条も、守備の走査より先に寄せ手を討ち払うことがある。
    // 倒れた本人の位置で迎撃を残し、次の走査で敵が消えていても守備を続ける。
    if (!rt.G.lord && v.team === 1 && !v.noTarget && !v.fleeing && !v.woundOut) {
      if (F.hp === 3 && Math.hypot(v.pos.x - GATES.main.x, v.pos.z - GATES.main.z) <= 12 &&
          Math.abs(v.pos.y - rt.world.heightAt(GATES.main.x, GATES.main.z)) < 3) F.gateEngaged = true;
      if (F.step === 4) {
        const post = F.nPost || (F.nPost = { x: NIJO_GATE.x + 3, y: rt.world.heightAt(NIJO_GATE.x + 3, NIJO_GATE.z), z: NIJO_GATE.z });
        if (Math.hypot(v.pos.x - post.x, v.pos.z - post.z) <= 18 &&
            Math.abs(v.pos.y - post.y) <= 3 && !rt.army.wallBetween(v.pos, -1, post)) F.nEngaged = true;
      }
    }
    // 毎コマの守備判定より先に寄せ手を討った時も、実際に口で迎えた事を残す。
    // 生存者だけを後から探すと、最後の一人を討ち払った守備ほど未達になっていた。
    if (!rt.G.lord && v.team === 1 && !v.noTarget && !v.fleeing && !v.woundOut && F.nb?.alive &&
        honnoAtPost(rt, v, F.nb.pos)) {
      if (F.hp === 5) F.hondoEngaged = true;
      if (F.hp === 7) F.lastEngaged = true;
    }
    honnoFall(rt, v);
    if (v.team === 1 && v.group?.honnoStand && v.type === 'samurai' && killer?.isPlayer) {
      const n = v.group.honnoStand;
      if (!F.standMerit?.[n]) {
        (F.standMerit ||= {})[n] = true;
        const label = ['表門の侍を斬り払った', '本堂の侍を斬り払った', '最後の間の侍を斬り払った'][n - 1];
        rt.award((t) => t.side.push(label), label);
        if (n === 2 || n === 3) honnoSay(rt, '小姓', n === 2
          ? '本堂の侍を斬った！　残る敵を払い、上様の退く間を作れ！'
          : '寄せ手の足が鈍った！　残る敵を払い、奥の支度を守れ！', 3);
      }
    }
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
    if (v.team === 1 && killer?.isPlayer) F.pk = (F.pk || 0) + 1;
    // 寺の中の味方が一人、また一人と倒れる。名のある者は名を、無名の者は供が減る様子を、声で伝える。
    // 名のある小姓の討死は囲みの知らせに任せ、同じ死を二度叫ばない。
    if (v.team === 0 && !v.isPlayer && F.hp >= 2 && F.hp <= 8 && !F.ending && v !== F.nb &&
        !(v.group === F.kosho && v.name) && rt.t - (F.lossSaidT ?? -99) >= 12) {
      F.lossSaidT = rt.t;
      (F.allyDead ||= new Set()).add(v);
      const where = v.group?.name?.endsWith('の守り') ? `${v.group.name.replace('の守り', '')}が破られる！　` : '';
      const lines = v.name && v.name !== '森蘭丸' && (v.group === F.kosho || (rt.squadGroups || []).includes(v.group))
        ? [`${v.name}、討死！`]
        : [`${where}また一人倒れた……供が減ってゆく`, `${where}味方が討たれた！　寺の内の供が、また一人減った`];
      rt.bark(lines[(F.lossN = (F.lossN || 0) + 1) % lines.length], true);
    }
  },

};

// 本能寺の段の毎コマ（P1〜P8）
// 10/31 mini の点付け：開戦25秒の本人の位置と向きは流すたびに変わり、決まった所に置いた押し合いが画面から外れた。
// 開戦から win 秒の間、本人の前（カメラの向く先）の foeD 歩へ近い敵の組を、allyD 歩へ味方の組を寄せ続け、
// 画面の正面で斬り合わせる。兵は足さず、瞬間移動もしない（歩いて寄る）。時が過ぎたら元の下知へ戻す。
function heroFrontClash(rt, dt, o = {}) {
  const F = rt.flags, P = rt.player.u;
  const H = F._hfc || (F._hfc = { t: 0, t0: rt.t, saved: new Map() });
  if (H.done || (H.t -= dt) > 0) return;
  H.t = 0.5;
  if (rt.t - H.t0 > (o.win ?? 50) || rt.over || F.ending || !P?.alive || (o.active && !o.active(rt))) {
    for (const [g, s] of H.saved) { g.order = s.order; g.path = s.path; g.pathIdx = s.pathIdx; g.noAI = s.noAI; g.aggro = s.aggro; }
    H.saved.clear(); H.done = true; return;
  }
  const e = rt.camera?.matrixWorld?.elements;
  let fx = e ? -e[8] : 0, fz = e ? -e[10] : 0, L = Math.hypot(fx, fz);
  if (L < 0.3) { fx = Math.sin(P.heading); fz = Math.cos(P.heading); L = 1; }
  fx /= L; fz /= L;
  // 戦の視点が決まった向き（例：表門）を見る時は、その向きを使う
  const D = o.dir && o.dir(rt);
  if (D) { const l = Math.hypot(D.x, D.z) || 1; fx = D.x / l; fz = D.z / l; }
  const pick = (foe, want, d) => {
    let x = P.pos.x + fx * d, z = P.pos.z + fz * d;
    if (o.clamp) ({ x, z } = o.clamp(x, z, foe));
    // 前が塀・柵の向こうなら、本人の手前の側（壁の内）まで縮める
    for (let k = 0; k < 3 && rt.army.wallBetween(P.pos, -1, { x, y: P.pos.y, z }); k++) { d *= 0.6; x = P.pos.x + fx * d; z = P.pos.z + fz * d; if (o.clamp) ({ x, z } = o.clamp(x, z, foe)); }
    const list = [];
    for (const g of rt.army.groups) {
      if ((g.team !== P.team) !== foe || g.isPlayerSquad || g.routed || g.count < 2 || (o.skip && o.skip(g, foe))) continue;
      if (g.assault || g.siegeAI || g.units.some((u) => u.alive && (u.type === 'busho' || u.isLord || u === rt.flags.nb))) continue;
      const c = g.center(), r = Math.hypot(c.x - x, c.z - z);
      // 塀・柵・門の向こうの組は寄せない（壁に詰まって突っ立つ）
      if (r < (o.reach ?? 70) && !rt.army.wallBetween({ x: c.x, y: P.pos.y, z: c.z }, -1, { x, y: P.pos.y, z })) list.push([r, g]);
    }
    list.sort((a, b) => a[0] - b[0]);
    const out = []; let n = 0;
    for (const [, g] of list) { if (n >= want) break; out.push(g); n += g.count; }
    out.forEach((g, k) => {
      if (!H.saved.has(g)) H.saved.set(g, { order: g.order, path: g.path, pathIdx: g.pathIdx, noAI: g.noAI, aggro: g.aggro });
      const side = (k - (out.length - 1) / 2) * 6 + (foe ? 0 : 1.5);
      g.order = 'hold'; g.noAI = true; g.aggro = Math.max(g.aggro || 0, 9);
      if (g.focus && g.focus !== P) g.focus = null;
      let ax = x + fz * side, az = z - fx * side;
      // 隊を横へずらした後にも表庭の範囲を守る。中心だけの制限では門外へ出ていた。
      if (o.clamp) ({ x: ax, z: az } = o.clamp(ax, az, foe));
      g.anchor.x = ax; g.anchor.z = az;
      g.facing = foe ? Math.atan2(-fx, -fz) : Math.atan2(fx, fz);
    });
  };
  pick(true, o.foeN ?? 22, o.foeD ?? 15);
  pick(false, o.allyN ?? 16, o.allyD ?? 9);
}
// 時計だけで段を進めない。自分で閉門した働きも数え、門内で守る人を足踏みさせない。
const honPlayed = (rt) => rt.stats.kills > 0 || rt.stats.dist >= 20 || rt.flags.gateClosedByMe === true;
// 本堂・御殿も、壁の向こうの兵や到着前の待ち時間だけで守備を果たさない。
function honnoAtPost(rt, u, post) {
  const dx = u.pos.x - post.x, dz = u.pos.z - post.z;
  return dx * dx + dz * dz <= 144 && Math.abs(u.pos.y - post.y) < 3 &&
    !rt.army.wallBetween(u.pos, -1, post);
}
function honnoPostEngaged(rt, post) {
  for (const u of rt.army.units) {
    if (!honFoeOk(u) || u.team === rt.player.u.team) continue;
    if (honnoAtPost(rt, u, post)) return true;
  }
  return false;
}
function honnoTick(def, rt, dt) {
  const F = rt.flags, P = rt.player.u, p = P.pos, NB = F.nb, T = F.T;
  const t = rt.t - F.pT;
  const dNb = NB && NB.alive ? Math.hypot(p.x - NB.pos.x, p.z - NB.pos.z) : 0;
  // 11/29 02:55 クラウド 本能寺の持ち主（K582 act bot 0243 の★★ 246秒：表門の印に着いても、閉じた門の向こうの明智勢が寄らず六秒なにも起きない）：
  //   表門を守る段で本人が門の口の八m 内にいて斬り合いが無い間は、四〜五秒ごとに門の外の鬨と門を打つ声を響かせ、守りの者の声を入れ替えて掛ける
  if ((F.hp === 2 || F.hp === 3) && P.alive && !rt.over && Math.hypot(p.x - HONNO_GATE.x, p.z - HONNO_GATE.z) < 8 && !F.gateFight &&
      rt.t >= (F.gateWaitAt || 0)) {
    F.gateWaitAt = rt.t + 4 + Math.random();
    rt.army.play('eshout', { x: HONNO_GATE.x + 6, z: HONNO_GATE.z }, 1.1);
    const L = ['門を打っておる！　閂を押さえよ！', '外は桔梗の旗ばかりじゃ！　門を破らせるな！', '槍を揃えよ！　門が破れたら突け！'];
    honnoSay(rt, '寺の侍', L[(F.gateWaitN = ((F.gateWaitN ?? -1) + 1) % L.length)], 2.6);
  }
  // 11/18 持ち主 クラウド（act bot 0545 の★：寄せ手の鉄砲が脇差を抜かず本人の1.7m で六秒何もしない）：
  //   寺の内で本人の三歩の内（同じ床の高さ・壁越しでない）に寄った明智の鉄砲・弓は、筒・弓を置いて脇差で本人へ斬り掛かる（半秒に一度だけ調べる）
  if (P.alive && (F._sideT = (F._sideT || 0) - dt) <= 0) {
    F._sideT = 0.5;
    for (let ui = 0, US = rt.army.units; ui < US.length; ui++) { const u = US[ui]; if (u.alive && u.team !== P.team && (u.type === 'gun' || u.type === 'bow') && !u.sidearm && !u.perch &&
        !u.fleeing && !u.downed && !u.woundOut && !u.isStruct && !u.mounted && !u.group?.routed &&
        Math.abs(u.pos.x - p.x) < 3 && Math.abs(u.pos.z - p.z) < 3 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 3 &&
        Math.abs(u.pos.y - p.y) < 1.5 && !rt.army.wallBetween(u.pos, -1, p)) {
      try { rt.army.drawSidearm(u); u.target = P; u.watch = null; } catch (e) { /* 抜けなければそのまま */ }
    } }
    // 11/19 持ち主 クラウド（夜50-10 の★：294秒 hondo で明智の鉄砲が本人の2.6m で撃てる構えのまま六秒立つ）：
    //   本人が堂の床の上（高さの差1.5m 以上）か壁の向こうだと上の脇差に掛からず、四m 内では撃てず、退く先も塞がれて立ち尽くした。
    //   四m 内で斬り合いも振りも無いまま二秒半立つ鉄砲・弓は、脇差を抜いて同じ床の近くの供へ（居なければ判断し直して段から堂へ上がる）
    for (let ui = 0, US = rt.army.units; ui < US.length; ui++) {
      const u = US[ui];
      if (!u.alive || u.team === P.team || (u.type !== 'gun' && u.type !== 'bow') || u.sidearm || u.perch || u.fleeing || u.downed ||
          u.woundOut || u.isStruct || u.mounted || u.group?.routed || Math.abs(u.pos.x - p.x) > 4 || Math.abs(u.pos.z - p.z) > 4 ||
          (u.atk && !u.atk.ranged && !u.atk.bow) || u.swing) { if (u._gunStuckT) u._gunStuckT = 0; continue; }
      // 構えたまま（狙いの atk が残る）でも四m 内では放てないので、二秒半で数える
      if ((u._gunStuckT = (u._gunStuckT || 0) + 0.5) < 2.5) continue;
      u._gunStuckT = 0;
      try {
        rt.army.drawSidearm(u);
        u.target = rt.army.nearestEnemy(u, 8, (o) => !o.isStruct && !o.fleeing && !o.downed && !o.isPlayer &&
          Math.abs(o.pos.y - u.pos.y) < 1.2 && !rt.army.wallBetween(u.pos, -1, o.pos)) || null;
        u.watch = null; u.aiT = 0;
      } catch (e) { /* 抜けなければそのまま */ }
    }
    // 11/18 持ち主 クラウド（act bot 1518 の★★：230秒 hondo で明智光忠の侍・新手の足軽が号令 attack のまま本人のそばで六秒何もしない・3回）：
    //   本人の二歩半の内（同じ床・壁越しでない）で、斬り合いの相手も振りも無いまま三秒立つ攻めの寄せ手は、本人を相手にする
    for (let ui = 0, US = rt.army.units; ui < US.length; ui++) {
      const u = US[ui];
      if (!u.alive || u.team === P.team || u.fleeing || u.downed || u.woundOut || u.isStruct || u.mounted || u.group?.routed ||
          u.group?.order !== 'attack' || (!u.sidearm && (u.type === 'gun' || u.type === 'bow')) ||
          Math.abs(u.pos.x - p.x) > 3.5 || Math.abs(u.pos.z - p.z) > 3.5) { if (u._idleNearT) u._idleNearT = 0; continue; }
      // 11/18 20:45 持ち主 クラウド（act bot 2033 の★：557秒 goten で『背から迫る明智勢』の侍が本人のそばで六秒立つ）：相手が三歩より遠い（壁の向こうの供など）時も立っているとみなす
      if ((u.target && u.target.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3) || u.atk || u.swing || Math.abs(u.pos.y - p.y) >= (u.target ? 1.5 : 3) || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > (u.target ? 2.5 : 3.4)) { u._idleNearT = 0; continue; }   // 11/19 クラウド（act bot 0522 の★：399秒 kyoto で新手の足軽が相手無しのまま本人の三歩の内で六秒立つ）：相手の無い者は三歩半弱まで見る
      // 11/19 持ち主 クラウド（act bot 0724 の★：349秒 kyoto で新手の足軽が相手無しのまま本人のそばで六秒立つ。上の床の高さ 1.5m・壁越しの外で数えられなかった）：
      //   相手の無い者は、床の高さの差三m まで・襖や壁の向こうでも本人を相手にする（壁越しは戦の側の口の道 doorVia が回り込ませる）
      if ((u._idleNearT = (u._idleNearT || 0) + 0.5) >= 3 && (!u.target || !rt.army.wallBetween(u.pos, -1, p))) { u.target = P; u.watch = null; u.aiT = 0; u._idleNearT = 0; }
    }
  }
  // 表庭の寄せ手の群れは、門の段まで本人を目がけて押し寄せる（本人が深手・十五歩より遠い・庭の外の時は近くの供へ）。
  if (F.courtMob && (F._courtT = (F._courtT || 0) - dt) <= 0) {
    F._courtT = 0.5;
    // 開戦の押し合い（heroFrontClash）の間は、寄せ手を本人一人へ集めない（馬廻の列と斬り合わせる。集めると bot が堂の奥へ退き、画面が壁になった）。
    const on = F.hp === 2 && !F.ending && P.alive && P.hp > P.maxHp * 0.4 && p.x < GATES.main.x - 1 && !(F._hfc && !F._hfc.done);
    for (const g of F.courtMob) {
      if (!g || !g.count) continue;
      const c = g.center(), near = on && Math.hypot(c.x - p.x, c.z - p.z) < 15;
      if (near) g.focus = P; else if (g.focus === P) g.focus = null;
    }
    if (F.hp > 2) { for (const g of F.courtMob) if (g?.focus === P) g.focus = null; F.courtMob = null;
      for (const C of F.yardClashes || []) C.rout?.('A', { hideAfter: 30, from: 0 });
      F.yardClashes = null; }
  }
  // 11/15 クラウドさ：退く段より前に寺の内へ立った前を埋める備（新手）は、本人が離れて築地の向こうへ去ると追えず立ち尽くす。退く段からは35m 離れた者を消す
  if ((F.hp || 0) >= 6 && F._ff?.groups?.length && (F._ffCullT = (F._ffCullT || 0) - dt) <= 0) {
    F._ffCullT = 2;
    for (const g of F._ff.groups) for (const u of g.units || []) if (u.alive && !u.gone && u.team !== P.team &&
      u.pos.x > TERA.x0 - 3 && u.pos.x < TERA.x1 + 3 && u.pos.z > TERA.z0 - 3 && u.pos.z < TERA.z1 + 3 &&
      Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 35 && !(K1225FV && inFrameSpot(rt, u.pos.x, u.pos.z, 1.5))) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
  }
  for (let ui = 0, US = rt.army.units; ui < US.length; ui++) { const u = US[ui]; if (u.honnoClimb) {
    const c = u.honnoClimb, t = Math.max(0, Math.min(1, (rt.t - c.start) / 1.2));
    if (!u.alive || t >= 1) { u.honnoClimb = null; continue; }
    if (u.mesh) u.mesh.position.set(c.x + (u.pos.x - c.x) * t, c.y + (u.pos.y - c.y) * t * t, c.z + (u.pos.z - c.z) * t);
  } }
  if (P.hp < P.maxHp * 0.65 && rt.army.threats?.length && rt.t - (F.guardHelpT ?? -99) >= 12) {
    F.guardHelpT = rt.t;
    const hit = rt.player.lastHit;
    const sources = F.coverSources || (F.coverSources = []);
    sources.length = 0;
    for (let ui = 0, US = rt.army.units; ui < US.length; ui++) { const u = US[ui]; if (u.alive && u.team !== P.team && !u.fleeing && !u.woundOut &&
        (!u.sidearm && (u.type === 'gun' || u.type === 'bow') || u.atk?.bow || u.atk?.ranged) &&
        Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 45) sources.push(u); }
    const cover = coverGuide(rt, sources);
    F.coverHelpUntil = cover ? rt.t + 4 : 0;
    rt.bark(cover ? rt.coverGuide.label : hit?.guardBroken || hit?.exhausted
      ? '仲間の後ろで休もう'
      : hit?.back || hit?.side
      ? '敵の方を向こう'
      : '敵を向いて構えよう', true);
  }
  honnoK430(rt, NB);
  // 小姓衆は信長の後ろに付く（終局では居室の口に残る）
  if (!gone(F.kosho) && !F.koshoStay && NB.alive && F.hp >= 2) {
    F.kosho.order = 'hold';
    let h = F.nbG.facing || 0, back = 1.8;
    // 11/18 夜50-10（act bot 0610 の三回とも「火が回った」：上様が渡り廊下を百五十秒で三十歩ほどしか進めない）：移る間（D）の向き（facing）は前の持ち場の向きのまま残り、
    //   「後ろ」が道の先になって小姓衆が狭い廊下の前を塞いでいた。移る間は道の次の点へ向かう向きの後ろ三歩に付ける
    if (F.nbSt === 'D' && F.nbG.path?.length) {
      const q = F.nbG.path[Math.min(F.nbG.path.length - 1, F.nbG.pathIdx || 0)], dx = q[0] - NB.pos.x, dz = q[1] - NB.pos.z;
      if (dx * dx + dz * dz > 0.25) { h = Math.atan2(dx, dz); back = 3; }
    }
    F.kosho.anchor.x = NB.pos.x - Math.sin(h) * back; F.kosho.anchor.z = NB.pos.z - Math.cos(h) * back;
    // 11/18 K365（cloud-06・司令塔の決め (a)）：本堂の共闘（段4・kyoto）で本人が上様から六歩より離れて斬り合う間は、小姓衆が本人の脇（上様の側へ二歩）に付いて来る。
    //   K352 の敵の重さはそのまま、本人ひとりが四人に囲まれて倒れる形をなくす（act bot 三回とも段4で倒れた）
    const pp = rt.player.u.pos, dp = Math.hypot(pp.x - NB.pos.x, pp.z - NB.pos.z);
    // 11/18 cloud-06（cloud-05 の act bot 690秒：段5 の中庭の回廊で倒れ）：回廊の段（kairo）では本人が中庭・渡り廊下へ出るので、上様からの間に関わらず小姓衆が本人の脇へ付いて行く
    if (F.k15stage === 'kairo' && rt.player.u.alive) { F.kosho.anchor.x = pp.x - Math.sin(rt.player.u.heading || 0) * 2; F.kosho.anchor.z = pp.z - Math.cos(rt.player.u.heading || 0) * 2; }
    // 11/18 夜50-10：移る段で本人が上様より先（御殿の側）に居る時に小姓衆が本人へ付きに行くと、狭い渡り廊下で上様を前から押し戻した。その時は上様の後ろのまま
    else if (F.hp >= 4 && F.hp <= 7 && rt.player.u.alive && dp > 6 && !(F.hp === 6 && F.nbSt === 'D' && F.nbGoal && Math.hypot(pp.x - F.nbGoal.x, pp.z - F.nbGoal.z) < Math.hypot(NB.pos.x - F.nbGoal.x, NB.pos.z - F.nbGoal.z))) {   // 11/18 司令塔の決め (b)：本堂（4）・御殿（7）も同じ。移る段（6）も同じ（act bot が移る道で囲まれ二度倒れた）
      F.kosho.anchor.x = pp.x + (NB.pos.x - pp.x) / dp * 2; F.kosho.anchor.z = pp.z + (NB.pos.z - pp.z) / dp * 2;
    }
    // 12/26 16:30 UTC クラウド本能寺の持ち主（act bot 1533 482秒：『森蘭丸と小姓衆』が本堂の北の壁の外 (-45,35) で「持ち場へ歩けず」二十秒＝
    //   小姓衆の持ち場は毎コマ上様・本人の脇へ書き直すので、honnoPostWay の道の点（_via）が次のコマで消え、壁越しの持ち場へ真っ直ぐ押し続けた）：
    //   持ち場が壁の向こうで三m より遠い間だけ、POST_WAY と本堂の北の口の点から両方を見通せる点（無ければ持ち場に近づく見通せる点）を一つ選び、
    //   着くか十五秒までそこを持ち場にする。兵の数・出し入れは触らない。?k1226kv=0 で前
    if (K1226KV && !F.koshoStay) koshoWay(rt, F.kosho);
  }
  if (F.ran && !F.ran.alive && !F.ranDead) { F.ranDead = true; honnoSay(rt, '小姓', '蘭丸様、討死……！', 3); }
  // 寄せ手の叫び：討つ相手を名指しせず、寺への攻め声にする
  if ((F.hp === 3 || F.hp === 5 || F.hp === 7) && (F.akSayN || 0) < 5 && rt.t - (F.akSayT ?? -99) >= 14) {
    F.akSayT = rt.t;
    const L = ['奥へ踏み込め！　押し込め！', '寺に火をかけよ！', '奥じゃ、奥へ踏み込め！', '一人も逃がすな！', '桔梗の旗に続け！　御殿はあちらじゃ！'];
    honnoSay(rt, '明智の侍', L[F.akSayN || 0], 2.4); F.akSayN = (F.akSayN || 0) + 1;
  }
  // 信長の傷は回復しない。深手（二割）まで負えば護衛失敗。
  if (NB.alive) {
    let near = 0;
    rt.army.forNear(NB.pos.x, NB.pos.z, 5, (o) => { if (o.alive && o.team === 1 && !o.fleeing) near++; });
    if (near >= 3 && rt.t - (F.nbPressT || -99) > 14 && (F.nbPressN || 0) < 3 && F.hp >= 3 && F.hp <= 7) { F.nbPressT = rt.t; const nbl = ['上様が囲まれた！　${nm}、お助けせよ！', '上様の周りに敵が寄っておる！　${nm}、斬り払え！', 'このままでは上様が……！　${nm}、早う！']; honnoSay(rt, '森蘭丸', nbl[(F.nbPressN = (F.nbPressN || 0) + 1) - 1].replace('${nm}', nm(rt)), 3); }   // 三回まで・言い換え（B114）
    if (NB.hp < NB.maxHp * 0.5 && !F.nbHurtSaid) { F.nbHurtSaid = true; rt.bark('上様が肘に槍傷を負われた！　そばの敵を払え', true); honnoSay(rt, '織田信長', '……蘭丸、奥へ退くぞ', 3); }
    // 深手の手前：もう一太刀で上様が討たれる
    if (NB.hp < NB.maxHp * 0.35 && !F.nbDireSaid && F.hp < 8) { F.nbDireSaid = true; honnoSay(rt, '森蘭丸', `上様の血が止まらぬ！　${nm(rt)}、上様の前に立て！`, 3); }
    // 中庭の回廊の段は段の決まりで本人を上様から離す。その間は堂の口の小姓・馬廻が支え、深手の手前で止める。
    if (F.k15stage === 'kairo' && NB.hp < NB.maxHp * 0.36) NB.hp = NB.maxHp * 0.36;
    // 11/13 クラウドし（K115・kaito 11/4「信長は戦いの間は死なない・最期は物語で」）：深手で任務失敗にせず、
    //   三割を切れば寄せ手の刃が通らなくなり（invuln）、小姓衆が割って入って押し返す。最期は奥の間の物語で見せる。
    //   （act bot が 707 秒で「上様が深手を負い、奥へ退けなかった」と負けていた）
    if (NB.hp < NB.maxHp * 0.3 && !NB.invuln) {
      NB.invuln = true;
      if (F.hp >= 3 && F.hp <= 7) pushBack(rt, 6, '小姓', '上様に寄せるな！　我らが盾じゃ！');
      honnoSay(rt, '織田信長', '寄るな、下郎！　まだ倒れぬ', 3);
      // 12/16 Kaito（kaito の手本の写真：終いは返り血の小袖で刀を下げて立つ）：深手で槍を捨て、刀を抜く（?k1216nb=0 で前）
      if (NB.wpnKind === 'spear' && !(typeof location !== 'undefined' && /[?&]k1216nb=0\b/.test(location.search))) nbWeapon(rt, 'sword');
    }
    if (NB.hp < NB.maxHp * 0.2) NB.hp = NB.maxHp * 0.2;
  } else if (F.hp < 8) { def.nbFail(rt, '上様が倒れ、護衛を果たせなかった'); return; }
  // 11/29 06:40 クラウドさ（K582 act bot --mobile 0615：本堂の縁の段 428〜464秒、命が十三〜三十九のまま上様を狙う『押し寄せる明智勢』に
  //   囲まれ続け、手当てもできずに倒れた）→ ④⑤で命が三割を割っている間は、上様を狙う組（focus＝上様）の本人の五歩の内の者は本人を捨てて上様へ向かう
  //   （寄せ手の狙いは上様の首。上様は三割で刃が通らず二割より下がらない。命が三割を超えれば元のまま本人とも斬り合う）
  if (!rt.G.lord && (F.hp === 4 || F.hp === 5) && NB?.alive && P.alive && P.hp < P.maxHp * 0.3) {
    rt.army.forNear(p.x, p.z, 5, (o) => { if (o.alive && o.team !== P.team && o.target === P && o.group?.focus === NB) { o.target = NB; o.watch = null; } });
  }
  // 堂の口・最後の間で踏みとどまる間、手負いの自分が囲まれかけたら、小姓衆・馬廻が斬り込んで押し返す（十二秒に一度）。
  // 門の内・本堂へ退く間・御殿へ移る間も同じ（狭い口で囲まれた背を、供の者が支える）。
  // 兵の数は減らさない。押し返した一息に、そばの者が布で傷を縛る。
  if (F.hp >= 3 && F.hp <= 7 && P.hp < P.maxHp * 0.6 && rt.t >= (F.rallyAt || 0)) {
    let close = 0;
    rt.army.forNear(p.x, p.z, 5, (o) => { if (o.alive && o.team !== P.team && !o.fleeing && !o.isStruct && !o.noTarget) close++; });
    if (close >= 3) {
      F.rallyAt = rt.t + 12;
      const n = (F.rallyN = (F.rallyN || 0) + 1);
      const moving = F.hp === 4 || F.hp === 6;
      pushBack(rt, 6, n % 2 ? '小姓' : '馬廻', n % 2 ? `${nm(rt)}を囲ませるな！　斬り込め！` : moving ? '押し返せ！　退く道を空けよ！' : '押し返せ！　上様の前を空けよ！');
      for (const t of [0.4, 0.9, 1.4]) rt.after(t, () => { if (F.hp >= 3 && F.hp <= 7 && !F.rallyBound?.[n]) { if (koshoBind(rt, '小姓', 2.5)) (F.rallyBound || (F.rallyBound = {}))[n] = true; } });
    }
  }
  // 移る間に上様が一秒半も進めなければ、行く手の襖・障子を蹴破る（閉じた襖の前で立ち往生しない）。
  // 移る間に寄せ手と小突き合い（目当てが付いたり外れたり）を続けると、上の一秒半の見張りが働かず、
  // 渡りの口の手前 (-58,45) で四十秒止まり、先に御殿へ着いた本人が「離れすぎ」で負けた（11/11 クラウドか act bot）。
  // 道の点へ四秒近づけなければ、目当てを外して行く手の戸を破る。
  if (NB.alive && F.nbSt === 'D' && F.nbG.speed > 0 && F.nbG.path?.length) {
    const wi = Math.min(NB._honnoWayI ?? F.nbG.pathIdx ?? 0, F.nbG.path.length - 1), q = F.nbG.path[wi];
    const dq = Math.hypot(q[0] - NB.pos.x, q[1] - NB.pos.z);
    if (wi !== F.nbWayI || dq < (F.nbWayBest ?? Infinity) - 0.5) { F.nbWayI = wi; F.nbWayBest = dq; F.nbNoProg = 0; }
    else F.nbNoProg = (F.nbNoProg || 0) + dt;
    if (F.nbNoProg > 4) {
      F.nbNoProg = 0; F.nbWayBest = Infinity;
      NB.target = null; NB.atk = null;
      // 11/16 クラウドせ（K338 act bot 2026-11-16-0259：渡りの道の点を飛ばし、御殿の南の壁 (-60,80) に押し付けられて
      //   壁の向こうの終点 (-61,89) を九十秒狙い続け「退路を開けるのが遅れ、火が回った」で負けた）：
      //   今の点が壁の向こうなら、見通せる一番近い前の点まで戻して、戸口の点から歩き直す。
      if (!patrolClear(rt, q[0], q[1], NB.pos)) {
        let back = -1, bd = Infinity;
        for (let j = wi - 1; j >= 0; j--) {
          const p2 = F.nbG.path[j], d2 = Math.hypot(p2[0] - NB.pos.x, p2[1] - NB.pos.z);
          if (d2 < bd && patrolClear(rt, p2[0], p2[1], NB.pos)) { bd = d2; back = j; }
        }
        if (back >= 0) { NB._honnoWayI = back; F.nbWayI = back; }
      }
      const h = Math.atan2(q[0] - NB.pos.x, q[1] - NB.pos.z);
      breakNear(rt, T, NB.pos.x + Math.sin(h) * 1.1, NB.pos.z + Math.cos(h) * 1.1, 1.2, 2);
    }
  } else { F.nbWayI = -1; F.nbNoProg = 0; }
  if (NB.alive && F.nbSt === 'D' && F.nbG.speed > 0 && !NB.target) {
    if (Math.hypot(NB.vel.x, NB.vel.z) < 0.3) F.nbStuckT = (F.nbStuckT || 0) + dt; else F.nbStuckT = 0;
    if (F.nbStuckT > 1.5) {
      F.nbStuckT = 0;
      const q = F.nbG.path?.[Math.min(NB._honnoWayI ?? F.nbG.pathIdx, F.nbG.path.length - 1)];
      const h = q ? Math.atan2(q[0] - NB.pos.x, q[1] - NB.pos.z) : NB.heading || 0;
      breakNear(rt, T, NB.pos.x + Math.sin(h) * 1.1, NB.pos.z + Math.cos(h) * 1.1, 1.2, 2);
    }
  }
  // 上様は持ち場（堂の口・最後の間）から七歩より先へ敵を追わない。追って堂の外へ出ると、移る道へ戻れなくなる。
  // 11/18 K358：④⑤（本堂の縁・本堂の内）でも上様は持ち場から敵を追って出ない（境内の外 z13 まで追い、本人が「離れすぎ」で負けた）
  if (NB.alive && F.nbG.order === 'hold' && F.nbG.anchor && (F.nbSt === 'C' || F.nbSt === 'E' || F.hp === 4 || F.hp === 5)) {
    // 最後の間（E）は狭い。四歩半より先や、火の入った広間へは追わない（後を追う供が火と群れに巻かれる）。
    const Z = F.heatZone, hotNb = !!(Z && NB.target?.pos && NB.target.pos.x > Z.x0 && NB.target.pos.x < Z.x1 && NB.target.pos.z > Z.z0 && NB.target.pos.z < Z.z1);
    const far = Math.hypot(NB.pos.x - F.nbG.anchor.x, NB.pos.z - F.nbG.anchor.z) > (F.nbSt === 'E' ? 4.5 : 7) || hotNb;
    F.nbG.aggro = far ? 1.5 : NBK[F.nbSt];
    // 最後の間から御殿の外（西の口の先）まで出た時は、目の前の敵とも斬り結ばず、持ち場へ戻る。
    // 本堂の共闘も E を使う。御殿の範囲を本堂へ当てると、届く敵との攻撃まで毎回取り消してしまう。
    const outGoten = F.hp === 7 && F.nbSt === 'E' && (NB.pos.x < -73 || NB.pos.x > -49 || NB.pos.z < 80.2 || NB.pos.z > 95);
    // 近い敵でも持ち場の外までは追わない。二歩以内を例外にすると、退く敵に付いて御殿の外や炎の中へ出続けた。
    if ((far || outGoten) && NB.target) { NB.target = null; NB.atk = null; NB.moveTo = null; }
    // 11/18 クラウドし：回廊の段の始めに本堂の段の組を東の門へ退かせると、上様が逃げる兵を追って持ち場から東へ十余歩（-36,44）流れ、
    //   移る段で渡り廊下から四十歩離れて「離れすぎ」になった。④⑤では逃げる兵を追わない。
    if ((F.hp === 4 || F.hp === 5) && NB.target?.fleeing) { NB.target = null; NB.atk = null; NB.moveTo = null; }
    // 11/18 K358：④⑤では敵を追わなくても、群れに押されて持ち場から境内の外（z −13）まで流された。六歩より離れたら持ち場へ歩いて戻る
    // 12/23 kaito2 毎時二（K368・act bot 0958：段5 で上様が本堂の北の壁の外 (-48,39) に 464〜482秒 立ったまま＝持ち場から七 m で、
    //   下の「十 m より離れたら道で戻る」に届かず、ここの真っ直ぐの戻りが北の壁 (z40) に当たっていた。測り _k368_nb.mjs でも北東の角 (-44,41) に自然に居た）：
    //   北の壁・東の縁の外では真っ直ぐ戻さず、下の北の口・東の縁の戸口の道へ任せる（?nok368nb で前）
    const k368N = F.nbSt === 'E' && k368Out(NB.pos, F.nbG.anchor);
    if ((F.hp === 4 || F.hp === 5) && !NB.target && !k368N && Math.hypot(NB.pos.x - F.nbG.anchor.x, NB.pos.z - F.nbG.anchor.z) > 6) {
      NB.moveTo = { x: F.nbG.anchor.x, z: F.nbG.anchor.z }; NB.aiT = Math.min(NB.aiT || 0, 0.4);
    }
  }
  // 11/18 K365（cloud-06・司令塔の決め）：段3の終わり〜段4で、上様が「持ち場で待つ（E）」のまま本堂の持ち場から三十〜六十 m 外れていた
  //   （act bot の跡：(-76,42)・(-53,18)・(-84,-15)。群れに押され、外れたまま戻らない）。十 m より離れたら持ち場へ歩いて戻る（着けば待つに戻す）
  if (NB.alive && F.nbSt === 'E' && F.nbG.anchor && (F.hp === 4 || F.hp === 5) && !F.ending) {
    const A = F.nbG.anchor, dA = Math.hypot(NB.pos.x - A.x, NB.pos.z - A.z);
    if ((dA > 10 || dA > 3 && k368Out(NB.pos, A)) && F.nbG.order === 'hold') {   // 12/23 K368：本堂の北・東の壁の外は三 m から（上の訳）
      F.nbG.order = 'move'; F.nbG.dest = { x: A.x, z: A.z }; F.nbG.speed = 3.6;
      NB.target = null; NB.atk = null; NB.moveTo = null;
      F.nbG.onArrive = (q) => { q.order = 'hold'; q.onArrive = null; q._homePath = false; if (K1225NA) q.anchor = { x: A.x, z: A.z }; };
      F.nbHomeA = { x: A.x, z: A.z };
      // 11/18 持ち主 クラウド（act bot 2026-11-18-0309：上様が本堂の東の外 (-36〜-42,41〜44) で「戻る」のまま 266〜391秒 動けなかった）：
      //   堂の外から持ち場へ真っ直ぐ歩くと本堂の東の壁に当たる。堂の東にいる時は東の縁の戸口を通って入る
    }
    //   同じく act bot 0324：本堂の北の外 (-54,26) から真っ直ぐ戻ると北の壁 (z40) に当たり 486〜531秒 止まった→北の口（x-53.5）を縦に通る
    const D = F.nbG.dest, eastOut = NB.pos.x > HONDO_FRONT.x + 1, northOut = NB.pos.z < 39.5 && NB.pos.x > -62 && NB.pos.x < -40;
    if (F.nbG.order === 'move' && D && D.x < -47 && D.z > 41 && (eastOut || northOut)) {
      F.nbG.order = 'path'; F.nbG._homePath = true; F.nbG.pathIdx = 0;
      F.nbG.anchor = { x: NB.pos.x, z: NB.pos.z };
      // 12/05 18:40 UTC クラウド 本能寺の持ち主（act bot 1830：396〜541秒、上様が寺の東の築地の外 (-21〜-29,65〜72) から
      //   本堂へ『戻る』のまま、築地に当たって四度二十秒ずつ立った＝表門を通らず真っすぐ (-41,46) へ向かった）：築地の外（x が -31 より東）なら
      //   表門の外と内 (-26,50)・(-36,50) を先に通る（?nok380gate で前）
      const outE = NB.pos.x > TERA.x1 - 0.5 && !(typeof location !== 'undefined' && location.search.includes('nok380gate'));
      F.nbG.path = eastOut
        ? [...(outE ? [[GATES.main.x + 5, GATES.main.z], [GATES.main.x - 5, GATES.main.z]] : []), ...(!outE && (NB.pos.z < 44 || NB.pos.z > 48) ? [[-41, 46]] : []), [HONDO_FRONT.x, HONDO_FRONT.z], [D.x, D.z]]
        : [[-53.5, 37.5], [-53.5, 41.5], [-52, 44], [D.x, D.z]];
    }
    // 11/19 持ち主 クラウド（描かずの跡 0627：段4〜5 で上様が御殿の内 (-50〜-54,80〜94) に残り、本堂の持ち場 (-46,46) へ「戻る」のまま
    //   百五十秒動けず、本人は本堂で上様の居ない所を守った＝要件書12「主人公は信長のすぐ数m前」が崩れる）：南（中庭・御殿）の側から戻る時は、
    //   中庭を斜めに抜けて東の縁の戸口から入る道にする（御殿の内に居る時は北の口 (-54,80.6) を先に通る）
    const southSide = NB.pos.z > 51.5 && NB.pos.x > -75 && NB.pos.x < -36;
    if (F.nbG.order === 'move' && D && D.x < -43 && D.z > 40 && southSide && !eastOut) {
      F.nbG.order = 'path'; F.nbG._homePath = true; F.nbG.pathIdx = 0;
      F.nbG.anchor = { x: NB.pos.x, z: NB.pos.z };
      F.nbG.path = [...(NB.pos.z > 79.5 ? [[-54, 80.6], [-54, 76]] : []), [-48, 57], [-41, 50], [-41, 46], [HONDO_FRONT.x, HONDO_FRONT.z], [D.x, D.z]];
    }
    // 戻る道でも十二秒で二歩も持ち場へ近づかず、本人が二十歩より遠く壁の向こう（見えない）なら、道の次の点へ置き直す（兵は減らさない）
    if (F.nbG._homePath && F.nbG.order === 'path' && F.nbG.path) {
      const hk = F.nbHomeK || (F.nbHomeK = { d: dA, t: rt.t });
      if (dA < hk.d - 2) { hk.d = dA; hk.t = rt.t; }
      else if (rt.t - hk.t > 12 && dNb > 20) {
        const q = F.nbG.path[Math.min(F.nbG.path.length - 1, F.nbG.pathIdx || 0)], qp = { x: q[0], y: NB.pos.y, z: q[1] };
        if (rt.army.wallBetween(p, -1, qp) && rt.army.wallBetween(p, -1, NB.pos)) { NB.pos.x = q[0]; NB.pos.z = q[1]; NB.warpedOnce = true; NB._cpx = undefined; NB.moveTo = null; NB.target = null; NB.atk = null; }
        hk.d = Math.hypot(NB.pos.x - A.x, NB.pos.z - A.z); hk.t = rt.t;
      }
    } else F.nbHomeK = null;
    if (F.nbG._homePath && F.nbG.order === 'path') {
      F.nbG.aggro = 1.5;
      if (NB.target && (!NB.target.alive || Math.hypot(NB.target.pos.x - NB.pos.x, NB.target.pos.z - NB.pos.z) > 2.5)) { NB.target = null; NB.atk = null; NB.moveTo = null; }
    }
    // 11/18 クラウドし act bot：戻る間（move）は間合い五歩半のまま近くの敵に付いて斬り合い、持ち場から十七 m の中庭 (-58,63) で
    //   追い続けた（本人も付いて行って囲まれ倒れた）。戻る間は目の前（二歩半）の敵とだけ斬り結び、離れた敵は追わない。
    if (F.nbG.order === 'move' && F.nbG.dest && Math.hypot(F.nbG.dest.x - A.x, F.nbG.dest.z - A.z) < 0.5) {
      F.nbG.aggro = 1.5;
      if (NB.target && (!NB.target.alive || Math.hypot(NB.target.pos.x - NB.pos.x, NB.target.pos.z - NB.pos.z) > 2.5)) { NB.target = null; NB.atk = null; NB.moveTo = null; }
    }
    // 12/24 14:45 UTC クラウド本能寺の持ち主（act bot --mobile 1430：kyoto の段 413〜452秒、上様が持ち場 (-50.5,46) へ戻る道のまま表門の口 (-19〜-29,44〜48) で
    //   寄せ手と二歩半の内で斬り結び続け、本人も付いて門の口で囲まれ448秒で倒れた＝門から次々入る寄せ手が目の前に絶えず、戻る道が一歩も進まない。
    //   本人が近いので上の「置き直し」にも掛からない）：戻る道の終わりへ十秒で二歩も近づかなければ、八秒だけ斬り結ばずに道を歩かせる（?k1224nh=0 で前）
    //   （probe：戻る下知は道（path）でなく真っ直ぐの move のことが多い。どちらにも掛ける）
    // 12/25 09:00 UTC クラウド本能寺の持ち主（act bot --mobile 0830 486・506秒：上様が表門の口の外 (-29,51) で ord=move・行き先無し・持ち場の印が今の足元（anch 0）のまま
    //   二十秒ずつ立ち、小姓衆五人も脇で止まった＝戻る道（path）へ切り替える時に持ち場を今の足元へ書き換え、行き先が外れた後は戻る先が無くなっていた）：
    //   ①着いた時に持ち場を本堂の持ち場へ戻す ②move のまま行き先が三秒無ければ、覚えた本堂の持ち場を行き先に戻す。?k1225na=0 で前
    if (K1225NA && F.nbHomeA && (F.hp === 4 || F.hp === 5) && F.nbG.order === 'move' && !F.nbG.dest) {
      if (F.nbNaT == null) F.nbNaT = rt.t;
      else if (rt.t - F.nbNaT > 3) { F.nbNaT = null; F.nbG.dest = { ...F.nbHomeA }; F.nbG.anchor = { ...F.nbHomeA }; NB.moveTo = null; NB.target = null; NB.atk = null; }
    } else F.nbNaT = null;
    // 12/25 10:40 UTC クラウド本能寺の持ち主（act bot --mobile 1018：446秒 上様が持ち場 (-51,46) で ord=attack・狙い無し・行き先無しのまま二十秒、
    //   501秒 (-52,41) で ord=path・道の終わりを過ぎ行き先無し（restThreat）のまま二十秒立った＝攻めの下知や終わった道が残り、持ち場の待ちに戻らない）：
    //   段④⑤で上様が六秒一歩も動かず狙いも無い時、攻め（狙う組無し）・終わった道なら持ち場の待ちへ戻し、持ち場から一歩半より離れていれば歩かせる。?k1225nw=0 で前
    // 12/26 02:00 UTC クラウド本能寺の持ち主（act bot --mobile 0141 487秒：上様が本堂の持ち場 (-50,46) で ord=attack・狙う組無し・兵の行き先ありのまま二十秒＝
    //   築地の向こうの遠い相手（NB.target）を持ったまま歩みが付かず、下の見張りが「狙い無し」の時だけなので掛からなかった）：相手が三m より遠い（斬り結べない）時も
    //   狙い無しと同じに数え、六秒動かなければ相手を手放して持ち場の待ちへ戻す。?k1226nt=0 で前
    const nbTgFar = K1226NT && NB.target && (!NB.target.alive || !NB.target.pos || Math.hypot(NB.target.pos.x - NB.pos.x, NB.target.pos.z - NB.pos.z) > 3);
    if (K1225NW && (F.hp === 4 || F.hp === 5) && !F.ending && (!NB.target || nbTgFar) && !NB.atk && !NB.swing) {
      const w = F.nbNw || (F.nbNw = { x: NB.pos.x, z: NB.pos.z, t: rt.t });
      if (Math.hypot(NB.pos.x - w.x, NB.pos.z - w.z) > 1) { w.x = NB.pos.x; w.z = NB.pos.z; w.t = rt.t; }
      else if (rt.t - w.t > 6) {
        const g = F.nbG, H = F.nbHomeA || g.anchor, pathDone = g.order === 'path' && (!g.path || (g.pathIdx || 0) >= g.path.length);
        // 12/25 23:45 UTC クラウド本能寺の持ち主（act bot 2256 426・451秒：上様が表門の口の内 (-29,47〜48) で ord=move・本人の行き先無しのまま二十秒ずつ立った＝
        //   move の行き先は残るのに歩みが付かず、上の二つ（攻め・終わった道）にも掛からない）：move のまま六秒動かない時も持ち場の待ちへ戻して歩かせる。?k1225nm=0 で前
        const mvStuck = K1225NM && g.order === 'move' && !NB.moveTo;
        // 12/26 09:00 UTC クラウド本能寺の持ち主（act bot 0843 497・517秒：上様が本堂の東の縁の外 (-40〜-41,44) で ord=hold・持ち場の印が足元（anch 0）のまま
        //   四十秒立った＝戻る道へ移す時に持ち場を足元へ書き換え、道が切れて待ちに戻ると、そこが持ち場になっていた）：待ちの持ち場が本堂の持ち場から三m より外れて
        //   六秒動かない時も、本堂の持ち場へ戻す。?k1226ng=0 で前
        const holdOff = K1226NG && g.order === 'hold' && F.nbHomeA && g.anchor && Math.hypot(g.anchor.x - F.nbHomeA.x, g.anchor.z - F.nbHomeA.z) > 3;
        if (H && (g.order === 'attack' && !g.focus?.alive || pathDone || mvStuck || holdOff)) {
          g.order = 'hold'; g.dest = null; g.path = null; g._homePath = false; g.onArrive = null; g.anchor = { x: H.x, z: H.z };
          if (nbTgFar) { NB.target = null; NB.moveTo = null; }
          // 12/26 08:50 UTC クラウド本能寺の持ち主（act bot 0154-2 432〜477秒：上様が本堂の北の外 (-46〜-47,36) で持ち場 (-50.5,46) へ真っ直ぐ歩かされ、
          //   本堂の北の壁に当たって四十五秒立った＝この見張りは兵の行き先を直に書くので、上の『北の口・東の縁の戸口を通る道』に掛からなかった）：
          //   持ち場から一歩半より離れていれば、戻る下知（move）にして上の道の組み立てに渡す（堂の外なら口を通る）。?k1226ng=0 で前
          if (Math.hypot(NB.pos.x - H.x, NB.pos.z - H.z) > 1.5) {
            if (K1226NG) {
              const A = { x: H.x, z: H.z };
              g.order = 'move'; g.dest = { ...A }; g.speed = 3.6; NB.moveTo = null;
              g.onArrive = (q) => { q.order = 'hold'; q.onArrive = null; q._homePath = false; q.anchor = { ...A }; };
            } else { NB.moveTo = { x: H.x, z: H.z }; NB.aiT = 0; }
          }
        }
        w.t = rt.t;
      }
    } else F.nbNw = null;
    const homeGo = F.nbG._homePath && F.nbG.order === 'path' && F.nbG.path?.length ? F.nbG.path[F.nbG.path.length - 1]
      : F.nbG.order === 'move' && F.nbG.dest ? [F.nbG.dest.x, F.nbG.dest.z] : null;
    if (K1224NH && F.hp === 5 && homeGo) {
      const E = homeGo, dE = Math.hypot(NB.pos.x - E[0], NB.pos.z - E[1]);
      const hb = F.nbHB || (F.nbHB = { d: dE, t: rt.t });
      if (dE < hb.d - 2) { hb.d = dE; hb.t = rt.t; }
      else if (rt.t - hb.t > 10 && dE > 6) { F.nbBreakT = rt.t + 8; hb.d = dE; hb.t = rt.t; }
      if (rt.t < (F.nbBreakT || 0)) { F.nbG.aggro = 0; NB.target = null; NB.atk = null; }
    } else F.nbHB = null;
  }
  // 12/26 09:45 UTC クラウド本能寺の持ち主（act bot --mobile 0924-2 262秒：表門の段（F.hp 3）で上様が門の口の内 (-36,46) に ord=attack・狙う組無し・兵の狙い無しのまま
  //   二十秒立った（0154 の 282・357秒 (-28,52) も同じ形）＝上の見張りは段④⑤だけで、表門の段は見ていなかった）：段3でも、攻めの下知で狙う組が無く
  //   兵の相手も無い（三m より遠い）まま六秒動かなければ、表門の内の持ち場 (-40,50)（NB_GATE_PATH の終わり）の待ちへ戻して歩かせる。?k1226g3=0 で前
  // 12/26 09:55 UTC 同じ持ち主（act bot 0938-2 623秒 (-58,83)・0938-3 683秒 (-61,88)：御殿の段（F.hp 7）でも上様が ord=attack・狙い無しのまま二十秒）：
  //   段7 も見る。戻る先は段7 で最後に持っていた待ちの持ち場（控えの間・居室）。?k1226g7=0 で前
  if (F.nbG && F.nbG.order === 'hold' && F.nbG.anchor && F.hp === 7) F.nbHold7 = { x: F.nbG.anchor.x, z: F.nbG.anchor.z };
  if (K1226G3 && NB.alive && F.nbG && (F.hp === 3 || K1226G7 && F.hp === 7 && F.nbHold7) && !F.ending && F.nbG.order === 'attack' && !F.nbG.focus?.alive && (!NB.target?.alive || !NB.target.pos || Math.hypot(NB.target.pos.x - NB.pos.x, NB.target.pos.z - NB.pos.z) > 3) && !NB.atk && !NB.swing) {
    const w3 = F.nbG3 || (F.nbG3 = { x: NB.pos.x, z: NB.pos.z, t: rt.t });
    if (Math.hypot(NB.pos.x - w3.x, NB.pos.z - w3.z) > 1) { w3.x = NB.pos.x; w3.z = NB.pos.z; w3.t = rt.t; }
    else if (rt.t - w3.t > 6) {
      const G3 = NB_GATE_PATH[NB_GATE_PATH.length - 1], A3 = F.hp === 7 ? { ...F.nbHold7 } : { x: G3[0], z: G3[1] }, g = F.nbG;
      g.order = 'hold'; g.focus = null; g.dest = null; g.path = null; g.onArrive = null; g.anchor = { ...A3 };
      NB.target = null; NB.atk = null; NB.moveTo = Math.hypot(NB.pos.x - A3.x, NB.pos.z - A3.z) > 1.5 ? { ...A3 } : null; NB.aiT = 0;
      w3.t = rt.t;
    }
  } else F.nbG3 = null;
  // 12/26 16:45 UTC クラウド本能寺の持ち主（act bot 1633 の跡 POSLOG：表門の段（F.hp 3）で本人は表門の内 (-36,50) に居るのに、上様が ord=attack のまま
  //   寄せ手を追って北の脇門の外 (-61,-16) まで六十m 余り流れ、九十秒ほど一人で斬り合った＝本堂も本人の脇も空き、「離れすぎ」の負けの手前（四十二m）を出入りした。
  //   G3 は狙い無しの時だけなので掛からない）：段3で上様が表門の内の持ち場 (-40,50) から二十m より離れて攻めの下知なら、相手を手放して持ち場の待ちへ戻して歩かせる
  //   （八秒に一度まで・戻る間は二歩半の内の刃だけ受ける）。兵の数・湧き・出し入れは触らない。?k1226n3=0 で前
  if (K1226N3 && NB.alive && F.nbG && F.hp === 3 && !F.ending && F.nbG.order === 'attack' && rt.t > (F.nbN3T || 0)) {
    const G3 = NB_GATE_PATH[NB_GATE_PATH.length - 1];
    if (Math.hypot(NB.pos.x - G3[0], NB.pos.z - G3[1]) > 20) {
      const g = F.nbG, A3 = { x: G3[0], z: G3[1] };
      g.order = 'hold'; g.focus = null; g.dest = null; g.path = null; g.onArrive = null; g.anchor = { ...A3 };
      NB.target = null; NB.atk = null; NB.moveTo = { ...A3 }; NB.aiT = 0;
      F.nbN3T = rt.t + 8; F.nbN3Back = rt.t + 8;
    }
  }
  if (K1226N3 && F.hp === 3 && rt.t < (F.nbN3Back || 0) && NB.alive && NB.target && (!NB.target.alive || !NB.target.pos || Math.hypot(NB.target.pos.x - NB.pos.x, NB.target.pos.z - NB.pos.z) > 2.5)) { NB.target = null; NB.atk = null; NB.moveTo = { x: F.nbG.anchor.x, z: F.nbG.anchor.z }; }
  // 12/26 17:50 UTC クラウド本能寺の持ち主（act bot 1537・1626・1639・1640 の 470〜490秒：上様が表門の口の外 (-28,48) で行き先 (-40,50)（表門の内）のまま
  //   六十秒余り立った＝段3 の終わりに寄せ手を追って門の外へ出て、真っ直ぐ戻る線が門の柱の脇に当たり、上の戻る道（dest.x<-47）にも掛からない）：
  //   段3〜5 で上様が寺の東の築地の外（x>-31）に居て、行き先・持ち場が寺の内なのに六秒一歩も動かなければ、門の外の口→門の内の道で戻す。
  //   門が閉まっていて通れない時だけ、本人から見えない時に限って門の内へ置き直す（映っている所では動かさない）。兵の数・湧き・出し入れは触らない。?k1226go=0 で前
  if (K1226GO && NB.alive && F.nbG && F.hp >= 3 && F.hp <= 5 && !F.ending && NB.pos.x > TERA.x1 + 0.5 && NB.pos.z > TERA.z0 && NB.pos.z < TERA.z1 && !NB.atk && !NB.swing && !(NB.target?.alive && NB.target.pos && Math.hypot(NB.target.pos.x - NB.pos.x, NB.target.pos.z - NB.pos.z) <= 3)) {
    const g = F.nbG, D = g.order === 'move' && g.dest ? g.dest : g.order === 'path' && g.path?.length ? { x: g.path[g.path.length - 1][0], z: g.path[g.path.length - 1][1] } : g.anchor;
    const wo = F.nbGo || (F.nbGo = { x: NB.pos.x, z: NB.pos.z, t: rt.t });
    if (Math.hypot(NB.pos.x - wo.x, NB.pos.z - wo.z) > 2.5) { wo.x = NB.pos.x; wo.z = NB.pos.z; wo.t = rt.t; }
    else if (D && D.x < TERA.x1 - 0.5 && rt.t - wo.t > 6) {
      wo.t = rt.t;
      const gIn = { x: GATES.main.x - 5, z: GATES.main.z };
      // 道を渡しても門の口で押し返されて動けない時（跡 1752 の段5：門の口の寄せ手の流れに押され x -30 で四十秒）も、見えない時に限り門の内へ置き直す
      wo.n = (wo.n || 0) + 1;
      if (F.gMain?.alive || wo.n >= 2) {
        if (!inFrameSpot(rt, NB.pos.x, NB.pos.z, 1.5) && !inFrameSpot(rt, gIn.x, gIn.z, 1.5)) { NB.pos.x = gIn.x; NB.pos.z = gIn.z; NB.warpedOnce = true; NB._cpx = undefined; NB.moveTo = null; NB.target = null; NB.atk = null; }
      } else {
        const keepA = g.anchor && g.anchor.x < TERA.x1 - 0.5 ? { x: g.anchor.x, z: g.anchor.z } : { x: D.x, z: D.z };
        g.order = 'path'; g.pathIdx = 0; g._homePath = true; g.focus = null; g.dest = null;
        g.path = [[GATES.main.x + 3, GATES.main.z], [gIn.x, gIn.z], [D.x, D.z]];
        g.onArrive = (q) => { q.order = 'hold'; q.onArrive = null; q._homePath = false; q.path = null; q.anchor = { ...keepA }; };
        NB.target = null; NB.atk = null; NB.moveTo = null; NB.aiT = 0;
      }
    }
  } else F.nbGo = null;
  // 門と上様の間は三十歩ほど開く。護衛失敗と戻る案内で同じ持ち場の幅を使う。
  const escortLimit = F.hp === 3 ? 42 : F.hp === 5 || F.hp === 6 ? 34 : F.hp === 7 ? 42 : 26;   // 12/05 クラウド 本能寺の持ち主（act bot 0348：奥へ退く段（6）で中庭の斬り合いが二十六歩より広がり、784秒「離れすぎ」で負けた）：退く段も本堂と同じ三十四歩   // 11/18 K365：本堂の共闘（5）は三十四歩・御殿（7）は表の斬り合いが広がるので四十二歩（ヌ三）
  // 11/18 クラウドし act bot：移る段（6）で本人が先に御殿の奥 (-70,103) へ着き、斬り合いながら渡り廊下を来る上様 (-62,61) を待つ間に
  //   「離れすぎ」で負けた。本人が行き先（御殿）へ上様より近い間は、上様が追い付きに歩くので離れすぎに数えない。
  const aheadMv = F.hp === 6 && F.nbSt === 'D' && NB?.alive && F.nbGoal && Math.hypot(p.x - F.nbGoal.x, p.z - F.nbGoal.z) < Math.hypot(NB.pos.x - F.nbGoal.x, NB.pos.z - F.nbGoal.z);
  // 11/18 持ち主 クラウド（act bot 2026-11-18-0410：445秒 段4 上様が寺の東の外 (53,53) まで流れ、持ち場へ歩いて戻る間に本人が本堂の口 (-37,45) に居たまま
  //   「離れすぎ」で負けた）：本堂の段（5）で上様が持ち場から十歩より外れて戻る間は、本人の落ち度ではないので離れすぎに数えない
  const nbAway = F.hp === 5 && NB?.alive && F.nbSt === 'E' && F.nbG?.anchor && Math.hypot(NB.pos.x - F.nbG.anchor.x, NB.pos.z - F.nbG.anchor.z) > 10;
  if (F.hp >= 3 && F.hp <= 7 && F.hp !== 4 && !F.k15stage && dNb > escortLimit && !aheadMv && !nbAway) {
    F.farT = (F.farT || 0) + dt;
    if (F.farT > 8 && rt.t - (F.farSaidT || -99) > 20) { F.farSaidT = rt.t; honnoSay(rt, '森蘭丸', `${nm(rt)}！　上様のそばへ戻れ！　離れたままでは護衛を果たせぬ！`, 3); }
    if (F.farT > 60) { def.nbFail(rt, '上様から離れすぎ、護衛の持ち場を失った'); return; }
  } else F.farT = 0;
  // 戻る案内を一つにまとめる。入る距離と消す距離を分け、二秒は文を保つ。
  // 門の見回り・閉門と本堂への退却は、その段の行き先を優先する。
  const escorting = F.hp >= 3 && F.hp <= 7 && F.hp !== 4;
  const escortNeed = escorting && (dNb > escortLimit || (F.nbSt === 'D' && dNb > (F.escortShown ? 14 : 22)));
  F.escortShown = escortNeed;
  // 移る間：自分が遠すぎれば、信長は待つ（その先で一人で戦わない）
  // 11/18 クラウドし act bot：本人が渡り廊下の先 (-72,87) で道を開けている間、上様が本堂の西 (-62,50) で待ち続け、六十秒で「離れすぎ」の負け。
  //   待つのは本人が後ろに残った時だけ。本人が行き先（御殿）へ上様より近ければ、上様は追い付きに歩く。
  const ahead = F.nbGoal && Math.hypot(p.x - F.nbGoal.x, p.z - F.nbGoal.z) < Math.hypot(F.nb.pos.x - F.nbGoal.x, F.nb.pos.z - F.nbGoal.z);
  // 11/19 持ち主 クラウド（act bot 0317：487秒「退路を開けるのが遅れ、火が回った」。上様の記録で、移る段の上様は歩き（2.3）のまま秒速1〜2m。
  //   上様が持ち場から五歩遅れると組の要が歩みを落とし、要が遅いので上様も歩き続ける待ち合いで、本堂の口から御殿まで九十秒かかった）：
  //   火の中を退く移る段（6）だけ、上様は持ち場から一歩半より離れれば駆ける（共通の allOutRun。ほかの段は今のまま）
  //   駆けるだけでは足りず（記録：allOutRun でも秒速1.4）、上様が十歩遅れると要が止まり、要が止まると兵の足は「要の速さ＋足元の近さ」で
  //   秒速1.4に抑えられた。移る段だけ、要が待つ列の遅れの幅（共通の tailTol）を十四歩足して、要が先を歩き続け上様が駆けて付いて行くようにする
  if (F.nbG) { const mv6 = F.nbSt === 'D' && F.hp === 6; F.nbG.allOutRun = mv6; F.nbG.tailTol = mv6 ? 14 : 0; }
  if (F.nbSt === 'D') { const wait = dNb > 20 && F.hp >= 6 && !ahead && (F.waitAcc || 0) < 10; if (wait) F.waitAcc = (F.waitAcc || 0) + dt; F.nbG.speed = wait ? 0 : 3.3; }
  // 11/18 cloud-06（act bot 722秒「上様から離れすぎ」）：上様が本堂の北の外 (-61,34) へ押し出されたまま移る段に入り、道の最初の点 (-55,47) へ
  //   本堂の北の壁越しに押し続けて六十秒止まった。待ちでないのに六秒で一歩も進まなければ、道の点のうち壁を挟まず近い点から歩き直す。
  //   それでも十二秒動けなければ、本人から二十歩より遠い時に限り、その点へ移す（見えない所で道へ戻す）
  // 11/18 cloud-06（act bot 588秒「退路を開けるのが遅れ、火が回った」：移る段で上様が敵を狙って追い、寺の南西の外 (-84,0) まで流れた）：
  //   移る間（D）は、三歩より遠い敵を追わない（目の前の刃だけ受ける）
  // 11/18 クラウドし（act bot 0431・620秒 火が回った）：目の前の刃と斬り結ぶと渡り廊下を三十秒で十六歩しか進まなかった。
  //   本人が二十歩より遠い間（道を開ける手が居ない間）は、目の前の敵とも斬り結ばず歩く
  // 11/18 夜50-10（act bot 0511・547秒 火が回った）：本人が十歩の内でも、退く段の九十秒を過ぎたら上様は斬り結ばず歩く（渡りで本人と二人して足止めされた）
  if (F.nbSt === 'D' && F.nb?.alive && F.nb.target && (!F.nb.target.alive || dNb > 20 || rt.t < (F.nbNoFightUntil || 0) || F.hp === 6 && rt.t - (F.pT || 0) > 90 || Math.hypot(F.nb.target.pos.x - F.nb.pos.x, F.nb.target.pos.z - F.nb.pos.z) > 3)) { F.nb.target = null; F.nb.atk = null; F.nb.moveTo = null; }
  if (F.nbSt === 'D' && F.nbG.speed > 0 && F.nbG.path) {
    const NBu = F.nb, k = F.nbStuck || (F.nbStuck = { x: NBu.pos.x, z: NBu.pos.z, t: rt.t });
    if (Math.hypot(NBu.pos.x - k.x, NBu.pos.z - k.z) > 1) { k.x = NBu.pos.x; k.z = NBu.pos.z; k.t = rt.t; }
    else if (rt.t - k.t > 6) {
      const pts = F.nbG.path; let bi = -1, bd = 1e9;
      // 11/18 持ち主 クラウド（act bot 0836：622秒 火が回った。上様が渡り廊下の口 (-65,72) で、壁を挟まない一番近い点＝道の始め (-66,47) へ
      //   歩き直そうとして三十五秒止まった）：歩き直しの点は、今の点の一つ手前より先から選ぶ（道を後ろへ戻らない）
      for (let i = Math.max(0, (F.nbG.pathIdx || 0) - 1); i < pts.length; i++) { const d = Math.hypot(pts[i][0] - NBu.pos.x, pts[i][1] - NBu.pos.z); if (d < bd && !rt.army.wallBetween(NBu.pos, -1, { x: pts[i][0], y: NBu.pos.y, z: pts[i][1] })) { bd = d; bi = i; } }
      // 足元（二歩の内）の点は着いた物として次の点へ（11/18 クラウドせ：同じ点を選び直して止まり続けない）
      while (bi >= 0 && bi < pts.length - 1 && bd < 2 && !rt.army.wallBetween(NBu.pos, -1, { x: pts[bi + 1][0], y: NBu.pos.y, z: pts[bi + 1][1] })) { bi++; bd = Math.hypot(pts[bi][0] - NBu.pos.x, pts[bi][1] - NBu.pos.z); }
      if (bi >= 0 && bi !== F.nbG.pathIdx) F.nbG.pathIdx = bi;
      // 12/26 22:40 UTC クラウド本能寺の持ち主（act bot 1933：段2（門の段）に上様が御殿の (-62,89)＝NB_GATE_PATH の二つ目の点で ord=path・行き先一m のまま
      //   百四十秒立った＝足元の点の次 (-62,82.2) が襖越し（壁に数える）なので上の『足元の点は着いた物として次へ』が進めず、本人が二十歩の内なので
      //   下の置き直しにも掛からず、戸を破る見張りも今の点（足元）の方へ振るので次の点の方の襖を破らなかった）：八秒動かず足元（二歩半の内）の点に居れば、
      //   次の点へ進め、その方の襖・障子を破る。兵の数・出し入れ・描く物は触らない
      // 12/27 18:30 UTC クラウド本能寺の持ち主（act bot 1116・1647-2：門の段 227〜287秒に上様が御殿の (-63,88)＝道の二つ目の点で ord=path・着いて待つのまま八十秒＝
      //   本人が門へ走って二十歩より外にいると上の足元の点の進めが襖越しで進めず、下の『二十歩より外』の寄せも今の点（足元）へ寄せるだけで動かなかった）：
      //   本人の遠近によらず、足元の点で八秒止まれば次の点へ進め襖を開ける。?k1227np2=0 で前
      else if (K1226NP && rt.t - k.t > 8 && (dNb <= 20 || K1227NP2)) {
        const i0 = Math.min(pts.length - 1, F.nbG.pathIdx || 0), q0 = pts[i0];
        if (i0 < pts.length - 1 && Math.hypot(q0[0] - NBu.pos.x, q0[1] - NBu.pos.z) < 2.5) {
          const q1 = pts[i0 + 1], h = Math.atan2(q1[0] - NBu.pos.x, q1[1] - NBu.pos.z);
          F.nbG.pathIdx = Math.max(F.nbG.pathIdx || 0, i0 + 1); NBu.moveTo = null; NBu.target = null; NBu.atk = null;
          // 次の点への線の上で一番手前の閉じた戸を引き開ける（戸へ歩いて当たった者が開けるのと同じ横滑り）。無ければ目の前を破る
          const sx = q1[0] - NBu.pos.x, sz = q1[1] - NBu.pos.z, sl = Math.hypot(sx, sz) || 1;
          let dp0 = null, da = Infinity;
          for (const pn of T?.panels || []) {
            if (!pn.alive || pn.want || pn.open > 0.3 || pn.faceX == null) continue;
            const ox = pn.faceX - NBu.pos.x, oz = pn.faceZ - NBu.pos.z, al = (ox * sx + oz * sz) / sl;
            if (al < -0.3 || al > sl + 0.3 || Math.abs(ox * sz - oz * sx) / sl > 0.9) continue;
            if (al < da) { da = al; dp0 = pn; }
          }
          if (dp0) { dp0.want = 1; T.sliding?.add(dp0); rt.army.play?.('wood', { x: dp0.faceX, z: dp0.faceZ }, 0.3); }
          else breakNear(rt, T, NBu.pos.x + Math.sin(h) * 1.1, NBu.pos.z + Math.cos(h) * 1.1, 1.2, 2);
          k.t = rt.t;
        }
      }
      else if (rt.t - k.t > 12 && dNb > 20) {
        const q = pts[Math.min(pts.length - 1, Math.max(F.nbG.pathIdx || 0, 0))];
        // 11/18 持ち主 クラウド（act bot 0812：147秒 本堂へ退く段で上様が (-30,57)→(-51,46) と二十歩を一息に飛んだ）：
        //   壁を挟まなければ道の点へ五歩ずつ寄せる。壁越しの時だけ置き直し（見えない所での置き直しとして飛びに数えない）
        const qx = q[0] - NBu.pos.x, qz = q[1] - NBu.pos.z, ql = Math.hypot(qx, qz) || 1, st = Math.min(5, ql);
        const nx = NBu.pos.x + qx / ql * st, nz = NBu.pos.z + qz / ql * st;
        if (!rt.army.wallBetween(NBu.pos, -1, { x: nx, y: NBu.pos.y, z: nz })) { NBu.pos.x = nx; NBu.pos.z = nz; k.x = nx; k.z = nz; k.t = rt.t - 11; }   // 一秒おきに次の五歩
        else { NBu.pos.x = q[0]; NBu.pos.z = q[1]; NBu.warpedOnce = true; NBu._cpx = undefined; }
        NBu.moveTo = null;
      }
      if (rt.t - k.t > 12) k.t = rt.t;
    }
  } else F.nbStuck = null;
  // 11/18 持ち主 クラウド（act bot 2026-11-18-0510：695秒 火が回った。上様が渡りの口 (-64〜-69,47〜54) で寄せ手の中を五十秒小刻みに揺れ、
  //   一歩半ずつは動くので止まりにも数えられず、御殿の口の本人 (-67,85) から三十九歩離れたまま）：行き先への近さで進みを測る。
  //   十秒で二歩も行き先へ近づかず、本人が二十歩より遠い（見えない）間は、道の次の点へ移す（兵は減らさない）
  if (F.hp === 6 && F.nbSt === 'D' && F.nb?.alive && F.nbGoal && F.nbG?.path && F.nbG.speed > 0) {
    const NBu = F.nb, dg = Math.hypot(NBu.pos.x - F.nbGoal.x, NBu.pos.z - F.nbGoal.z), pr = F.nbProg || (F.nbProg = { d: dg, t: rt.t });
    if (dg < pr.d - 2) { pr.d = dg; pr.t = rt.t; }
    else if (rt.t - pr.t > 10) {
      pr.t = rt.t; pr.d = dg;
      // 11/18 持ち主 クラウド（act bot 0848：674秒 火が回った。上様が御殿の口の四歩手前 (-68,83) で四十秒止まった）：
      //   行き先の七歩の内で十秒進まなければ、着いた事にする（御殿の段へ）
      if (dg < 7 && F.nbG.onArrive) { const f = F.nbG.onArrive; F.nbG.onArrive = null; f(F.nbG); }
      if (dNb > 20) {
        const pts = F.nbG.path; let bi = 0, bd = Infinity;
        for (let i = 0; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - NBu.pos.x, pts[i][1] - NBu.pos.z); if (d < bd) { bd = d; bi = i; } }
        // 一息で飛ばない（6m 超の跳びに見えない）よう、次の点へ向けて五歩まで
        const q = pts[Math.min(pts.length - 1, bi + 1)], qx = q[0] - NBu.pos.x, qz = q[1] - NBu.pos.z, ql = Math.hypot(qx, qz) || 1, st = Math.min(5, ql);
        NBu.pos.x += qx / ql * st; NBu.pos.z += qz / ql * st; NBu.moveTo = null; NBu.target = null; NBu.atk = null;
        F.nbG.pathIdx = Math.min(pts.length - 1, bi + 1);
      } else {
        // 本人が近い（見える）間は跳ばさない：上様が槍で四歩の内の寄せ手を押し退け、八秒は斬り結ばずに道を歩く（act bot 0541：(-72,76) で追手と三十秒斬り合い火が回った）
        F.nbNoFightUntil = rt.t + 8;
        for (const o of rt.army.units) {
          if (!o.alive || o.team === NBu.team || o.fleeing || o.isStruct || o.noTarget || Math.abs(o.pos.y - NBu.pos.y) > 2.5) continue;
          const dx = o.pos.x - NBu.pos.x, dz = o.pos.z - NBu.pos.z, d = Math.hypot(dx, dz);
          if (d > 4) continue;
          o.push.x += dx / (d || 1) * 5; o.push.z += dz / (d || 1) * 5;
          o.stagger = Math.max(o.stagger || 0, 1.4); o.atk = null; o.swing = null; o.target = null; o.cd = Math.max(o.cd || 0, 1.6); o.aiT = 0.8;
        }
        NBu.target = null; NBu.atk = null; NBu.moveTo = null;
        { // 押し退けた後は、道の一番近い点の次の点へ向けて歩き直す（後ろの点を目指したまま揺れない）
          const pts = F.nbG.path; let bi = 0, bd = Infinity;
          for (let i = 0; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - NBu.pos.x, pts[i][1] - NBu.pos.z); if (d < bd) { bd = d; bi = i; } }
          F.nbG.pathIdx = Math.max(F.nbG.pathIdx || 0, Math.min(pts.length - 1, bi + 1));
        }
        if (rt.t >= (F.nbShoveSayAt || 0)) { F.nbShoveSayAt = rt.t + 20; honnoSay(rt, '織田信長', '退け！　道を開けよ！', 2.5); }
      }
    }
  } else F.nbProg = null;
  // 襖・障子：自分の一振りで破れる。押し寄せた敵も破って入る
  if (P.strikeT > 0.12 && !F.brkHit) { F.brkHit = true; const h = P.heading || 0; breakNear(rt, T, p.x + Math.sin(h) * 1, p.z + Math.cos(h) * 1, 1.0, 1); }
  if (!(P.strikeT > 0.12)) F.brkHit = false;
  F.brkT = (F.brkT || 0) - dt;
  if (F.brkT <= 0) {
    F.brkT = 0.1;
    // 信長と近習も、実際の一振りで襖を破り、隣の間へ進める。
    for (const u of rt.army.units) {
      if (!u.alive || u.isPlayer || u.noTarget || u.fleeing || u.woundOut || !u.swing || u.swing.t > u.swing.dur ||
          u.type === 'gun' || u.type === 'bow' || (!hallAt(T, u.pos.x, u.pos.z) && !hallNear(T, u.pos.x, u.pos.z))) continue;
      if (u._honFusumaSwing === u.swing) continue;
      u._honFusumaSwing = u.swing;
      const h = u.heading || 0;
      if (breakNear(rt, T, u.pos.x + Math.sin(h), u.pos.z + Math.cos(h), 0.75, 1) && u.team === 1 && rt.t - (F.brkSaidT || -99) > 10) { F.brkSaidT = rt.t; rt.bark('襖が破れた！　隣の間から来るぞ', true); }
    }
  }
  // 火元から風下へ煙が流れる。燃えていない退路には無作為に煙を置かない。
  if (F.smoke) {
    F.smT = (F.smT || 0) - dt;
    if (F.smT <= 0) {
      F.smT = F.smoke > 1 ? 0.35 : 0.7;
      const burning = T.fire.burning();
      if (burning.length) {
        const r = burning[Math.floor(Math.random() * burning.length)];
        const wind = rt.world.def.wind, wx = wind?.[0] || 0, wz = wind?.[1] || 0;
        const length = Math.hypot(wx, wz) || 1, drift = F.smoke > 1 ? 4 + Math.random() * 10 : Math.random() * 4;
        const x = r.x + (Math.random() - 0.5) * r.w + wx / length * drift;
        const z = r.z + (Math.random() - 0.5) * r.d + wz / length * drift;
        rt.world.gunSmoke(x, z, 0x4a4642);
      }
    }
  }
  // 煙は上の火元と風下から出す。燃えていない退き口へ本人を追う煙を足さない。
  // 広間の火（第六段）：入れば熱い
  const Z = F.heatZone;
  if (Z && rt.t >= F.heatAt && p.x > Z.x0 && p.x < Z.x1 && p.z > Z.z0 && p.z < Z.z1 && P.alive) {
    F.hzT = (F.hzT || 0) - dt;
    if (F.hzT <= 0) { F.hzT = 0.5; const damage = Math.min(Math.max(0, P.hp - P.maxHp * 0.08), P.maxHp * 0.035 * (rt.def.playerTaken ?? 1));   /* 11/1：火だけでは倒れない（寺の火と同じ） */ P.hp = Math.max(0, P.hp - damage); rt.stats.taken += damage; rt.stats.fireTaken = (rt.stats.fireTaken || 0) + damage; const hit = rt.player.lastHit || (rt.player.lastHit = {}); hit.kind = 'fire'; hit.type = 'fire'; hit.name = '広間の火'; hit.t = rt.t; hit.amount = damage; hit.ranged = false; hit.mounted = false; hit.back = false; hit.side = false; hit.guardBroken = false; hit.exhausted = false; hit.mobbed = false; hit.blocked = false; if (P.hp <= 0) rt.army.kill(P, null); if (rt.t - (F.heatSaidT || -99) > 8) { F.heatSaidT = rt.t; rt.bark('広間は火の中じゃ！　控えの間へ退け', true); } }
  }
  // 火で倒れた直後は、新しい下知や敵の波を始めない。
  if (!P.alive || rt.over || F.ending) return;
  // ---- 段の進み ----
  // 挟んだ防衛の間は、その段の持ち場と任務を保つ。元の段の下知で上書きしない。
  if (F.k15on) return;
  if (F.hp >= 1 && F.hp <= 3 && ((F.patrolScan = (F.patrolScan ?? 0) - dt) <= 0)) {
    F.patrolScan = 0.5; patrolGuide(rt);
  }
  if ((F.hp === 4 || F.hp === 5) && (F.hondoScan -= dt) <= 0) {
    F.hondoScan = 0.5; hondoGuide(rt);
  }
  if (F.hp === 1) {
    // 11/21 クラウド 本能寺の持ち主（K438「『上様の横』のピンが一か所に固定されている。上様に付いて動く」）：
    //   待つ所は段の初めの上様の位置から一歩半で決め打ちだった。上様が起き出して動くと、ピンと輪が空の床に残った。
    //   上様が三十cm より動いたら、同じ向きの一歩半へ待つ所（ピン・輪・着いたかの判定）を付けて動かす。
    if (F.nb?.alive && !rt.G.lord && F.waitPlace) {
      const w = F.waitPlace, nx = F.nb.pos.x, nz = F.nb.pos.z;
      if (!F.waitOff) F.waitOff = { x: w.x - nx, z: w.z - nz, nx, nz };
      if (Math.hypot(nx - F.waitOff.nx, nz - F.waitOff.nz) > 0.3) {
        F.waitOff.nx = nx; F.waitOff.nz = nz;
        w.x = nx + F.waitOff.x; w.z = nz + F.waitOff.z; w.y = groundAt(rt.world, w.x, w.z, F.nb.pos.y);
        if (F.waitRing) F.waitRing.position.set(w.x, w.y + .09, w.z);
      }
    }
    if (F.waitPlace) F.waitReached = Math.hypot(p.x - F.waitPlace.x, p.z - F.waitPlace.z) <= 1.1 && Math.abs(p.y - F.waitPlace.y) < .6;   // K363 再開：待つ所は p1 が置く。続けた直後は無い
    if (F.waitRing) {
      F.waitRing.material.color.setHex(F.waitReached ? 0xfff3ba : 0xc2a25a);
      // 中では輪を太くし、ゆっくり明暗をつける。動きを減らす時も太さで分かる。
      const vertices = F.waitRing.geometry.attributes.position;
      if (F.waitRing.userData.arrived !== F.waitReached) {
        F.waitRing.userData.arrived = F.waitReached;
        const inner = F.waitReached ? .82 : .98;
        for (let i = 0; i <= 48; i++) {
          const a = i / 48 * Math.PI * 2;
          vertices.setXYZ(i, Math.cos(a) * inner, 0, -Math.sin(a) * inner);
        }
        vertices.needsUpdate = true;
      }
      F.waitRing.material.opacity = F.waitReached ? SETTINGS.reduceMotion ? .9 : .8 + Math.sin(rt.t * 3) * .12 : .65;
    }
    rt.objProgress('main', F.k22 ? (t < 5.4 ? '表門の向こう、通りを見よ' : F.k419T ? '上様の下知を聞け' : '明智の旗を見た。奥の上様のもとへ走れ')
      : t < 5.4 ? '明け方。上様は奥の居室でお休みじゃ' : F.k419T ? '上様の下知を聞け' : '上様のおそばへ。下知を聞け');
    // K419：鬨の後、上様の横に着くか（来なければ十八秒で）、上様「何事か」→蘭丸「明智の謀反」→上様「是非に及ばず」と自動で進む
    //   前夜から来た時（要件書26）は表門から奥まで自分で走るので、待つのは三十六秒まで
    if (!F.k419T && t >= 5.8 && (F.waitReached || F.nb?.alive && Math.hypot(p.x - F.nb.pos.x, p.z - F.nb.pos.z) <= 3.5 || t >= (F.k22 ? 36 : 24))) { if (F.k22) F.k22 = 'done'; honnoK419(rt); }
    if (F.k419T ? rt.t - F.k419T >= 8.4 : t >= (F.k22 ? 52 : 40)) def.p2(rt); // 謀反の知らせと下知は最後まで聞かせてから表門の段へ。
  } else if (F.hp === 2) {
    if (F.patrolScan === 0.5 && !F.gMain) {
      const blocker = gateBlocker(rt);
      const nearGate = Math.hypot(p.x - GATES.main.x, p.z - GATES.main.z) <= 6;
      // 門を敵に押さえられたまま、閉門の下知を四十秒も残さない。
      F.gateOccupied = nearGate && blocker?.team === 1 ? (F.gateOccupied || 0) + 0.5 : 0;
      // 11/6 critic60：下知を数秒ごとに言い替えない。目標①の言葉のまま。
      rt.obj('main', '閉じた表門を、門の口で明智勢から守る', 'main', true);
      rt.objProgress('main', nearGate ? '「門を閉める」を長押し' : F.k420 && !F.k420.done ? '上様と共に表口へ。おそばを離れるな' : '上様も表へ出られる。表門の内側へ走れ');
    }
    // 門へ着く前も、見通せる敵が三人未満なら四秒で後続を寄せる。
    // 逃げる負傷兵や壁の向こうの兵は、斬り合いの相手に数えない。
    if (F.patrolScan === 0.5) {
      let near = 0;
      rt.army.forNear(p.x, p.z, 8, (o) => {
        if (o.alive && o.team === 1 && !o.isStruct && !o.noTarget && !o.fleeing && !o.woundOut &&
            Math.hypot(o.pos.x - p.x, o.pos.z - p.z) <= 8 &&
            Math.abs(o.pos.y - p.y) < 3 && !rt.army.wallBetween(p, -1, o.pos)) near++;
      });
      F.patrolQuiet = near >= 3 ? 0 : (F.patrolQuiet || 0) + 0.5;
      if (!F.gMain && F.patrolQuiet >= 4) patrolReinforce(rt);
    }
    // K420：上様と表口へ。本人が上様の後ろ（表口から上様より遠い側）で六歩より離れれば上様は立ち止まって待つ。待つのは合わせて二十秒まで（物語は止めない）
    // K1226NS：門の段で上様が表口への道（D）のまま、斬り結ばず・待たずに八秒一 m も動かなければ、隊の芯が角に着いていれば次の点へ進め、
    //   歩みを考え直させる。十六秒動かず本人から見えない（塀の向こう・二十歩より遠い）時だけ、今の道の点へ置き直す（兵の数・出し入れ・描く物は触らない）
    if (K1226NS && F.nbSt === 'D' && F.nbG?.order === 'path' && F.nbG.path && F.nb?.alive && F.nbG.speed > 0 && !F.nb.target && !F.nb.atk && !F.nb.swing) {
      const NBu = F.nb, g = F.nbG, w = F.nbNs || (F.nbNs = { x: NBu.pos.x, z: NBu.pos.z, t: rt.t, n: 0 });
      if (Math.hypot(NBu.pos.x - w.x, NBu.pos.z - w.z) > 1) { w.x = NBu.pos.x; w.z = NBu.pos.z; w.t = rt.t; w.n = 0; }
      else if (rt.t - w.t > 8) {
        const i = Math.min(g.path.length - 1, g.pathIdx || 0), q = g.path[i];
        if (w.n === 0) {
          if (q && Math.hypot(g.anchor.x - q[0], g.anchor.z - q[1]) < 1.2 && i < g.path.length - 1) g.pathIdx = i + 1;
          NBu.moveTo = null; NBu.aiT = 0; w.n = 1;
        } else if (rt.t - w.t > 16 && q) {
          const qp = { x: q[0], y: NBu.pos.y, z: q[1] }, dNb = Math.hypot(p.x - NBu.pos.x, p.z - NBu.pos.z);
          if (dNb > 20 && rt.army.wallBetween(p, -1, NBu.pos) && rt.army.wallBetween(p, -1, qp)) {
            NBu.pos.x = q[0]; NBu.pos.z = q[1]; NBu._cpx = undefined; NBu.moveTo = null; NBu.warpedOnce = true;
            g.anchor.x = q[0]; g.anchor.z = q[1]; if (i < g.path.length - 1) g.pathIdx = i + 1;
          }
          w.x = NBu.pos.x; w.z = NBu.pos.z; w.t = rt.t; w.n = 0;
        }
      }
    } else F.nbNs = null;
    if (F.k420 && !F.k420.done && F.nbG) {
      const NBu = F.nb, G = NB_GATE_PATH[NB_GATE_PATH.length - 1];
      if (!NBu?.alive || F.nbSt !== 'D' || Math.hypot(NBu.pos.x - G[0], NBu.pos.z - G[1]) < 6) { F.k420.done = true; F.nbG.speed = 3.3; }
      else {
        const dp = Math.hypot(p.x - NBu.pos.x, p.z - NBu.pos.z), behind = Math.hypot(p.x - G[0], p.z - G[1]) > Math.hypot(NBu.pos.x - G[0], NBu.pos.z - G[1]);
        const wait = behind && dp > 6 && F.k420.wait < 20;
        if (wait) F.k420.wait += dt;
        F.nbG.speed = wait ? 0 : 3.3;
      }
    }
    if (!F.gMain && F.gateTryAt && rt.t >= F.gateTryAt) {
      F.gateTryAt = rt.t + 2;
      if (Math.hypot(p.x - PT.gateIn.x, p.z - PT.gateIn.z) < 10) closeGate(rt, 'other');
    }
    // 上様の着くのを待たずに門前の守りへ移る（上様は後から加わる）。門を閉められぬままでも、四十秒で押し入られる。
    // 本人が閉め損ねても、門の守りへ移る時は門番と馬廻が閂を下ろす（門は閉まってから破られる）。
    if (!F.gMain && F.gateOccupied >= 6) F.gateBreached = true;   // K424：門の口を六秒押さえられた＝破られた。閉めずに開いたまま
    if (!F.gMain && t > 40) closeGate(rt, 'other');
    // 11/21 持ち主 クラウド（act bot 2044 の★★：217秒 印「表門」に着いて6秒なにも起きない＝門の口に寄せ手がいて閉められず、四十秒の締めを待っていた）：
    //   本人が門の内か表門の印の十歩の内に三秒いれば、閉まっていなくても門の守りの段へ移す（K175）
    // 12/26 23:45 UTC クラウド本能寺の持ち主（act bot --mobile 2321 ★★ 214秒 alarm「印『表門』に着いても六秒なにも起きない」）：印が門の手前の道の点（表庭の -45,54 あたり）に
    //   立ったまま、本人が印の十歩の内でも門の内から十歩より外だと上の数えが進まなかった。門の内から十八歩の内で、見えている印の十歩の内に居れば、同じく三秒で門の守りへ移す。
    //   門から遠い時は、着いた印で門番が表門を呼ぶ（十秒に一度）。兵の数・出し入れ・描く物は触らない。?k1226gn=0 で前
    const dGate = Math.min(Math.hypot(p.x - PT.gateIn.x, p.z - PT.gateIn.z), Math.hypot(p.x - GATES.main.x, p.z - GATES.main.z));
    let atPin = false;
    if (K1226GN && dGate >= 10) {
      const pin = F.patrolDistance < 12 && F.entrancePos && patrolClear(rt, F.entrancePos.x, F.entrancePos.z) ? F.entrancePos : F.patrolGuide;
      atPin = !!pin && Math.hypot(p.x - pin.x, p.z - pin.z) <= 10;
      if (atPin && dGate >= 18 && rt.t >= (F.k1226gnSay || 0)) { F.k1226gnSay = rt.t + 10; rt.bark('門番「表門じゃ！　閂を下ろせ、こちらへ！」'); }
    }
    // 12/27 18:30 UTC クラウド本能寺の持ち主（act bot 1811 ★★ 211秒 alarm「印『表門』に着いても六秒なにも起きない」＝印が門から十八歩より外の道の点に立つ時、
    //   着いても門番の呼び声だけで段が進まなかった）：見えている印の十歩の内に三秒居れば、門から遠くても門の守りへ移す（t>40 の締めを早めるだけ・数と出し入れは触らない）。?k1227gn2=0 で前
    F.gateNearT = dGate < 10 || atPin && (dGate < 18 || K1227GN2) ? (F.gateNearT || 0) + dt : 0;
    if ((F.gMain && Math.hypot(p.x - PT.gateIn.x, p.z - PT.gateIn.z) < 8) || F.gateOccupied >= 6 || F.gateNearT >= 3 || t > 40) def.p3(rt);
  } else if (F.hp === 3) {
    const g = F.gMain;
    if (F.gateEngaged && p.x < GATES.main.x && Math.hypot(p.x - PT.gateIn.x, p.z - PT.gateIn.z) <= 7 &&
        Math.abs(p.y - rt.world.heightAt(PT.gateIn.x, PT.gateIn.z)) < 3 &&
        !rt.army.wallBetween(p, -1, PT.gateIn)) F.gateHold = (F.gateHold || 0) + dt;
    // 波と波の間も、門前に十人ほどの敵がいる厚さを保つ（減れば門の外から次の寄せ手が詰める）
    if (t > 8 && (F.topScan = (F.topScan || 0) - dt) <= 0) {
      F.topScan = 1;
      let near = 0;
      rt.army.forNear(p.x, p.z, 25, (o) => { if (o.alive && o.team === 1 && !o.isStruct && !o.fleeing && !o.noTarget && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) <= 25) near++; });   // 11/21 cloud-05：通りに並べた狙いの外の列（noTarget）は数えない（数えると門へ詰める寄せ手が出ず、門の段が百五十秒に延びた）
      // 別の持ち場で本人を追う敵ではなく、表門に届いた寄せ手を迎えてから守備を数える。
      if (!F.gateEngaged) {
        const gateY = rt.world.heightAt(GATES.main.x, GATES.main.z);
        rt.army.forNear(GATES.main.x, GATES.main.z, 12, (o) => {
          if (o.alive && o.team === 1 && !o.isStruct && !o.noTarget && !o.fleeing && !o.woundOut &&
              Math.hypot(o.pos.x - GATES.main.x, o.pos.z - GATES.main.z) <= 12 &&
              Math.abs(o.pos.y - gateY) < 3) F.gateEngaged = true;
        });
      }
      if (near < 10 && rt.t >= (F.topAt || 0) && (F.topN || 0) < 10) {
        F.topAt = rt.t + 6; F.topN = (F.topN || 0) + 1;
        akechi(rt, '門へ詰める明智勢', IN.main, [uS(1), uA(5)], g && g.alive ? { gate: F.gMain } : {});
      }
      if (K1224GC && g && g.alive && t > 14 && (F.gcN || 0) < 4 && rt.t >= (F.gcAt || 0) && rt.player.u.hp > rt.player.u.maxHp * .6 && inTera(p.x, p.z)) {
        let inner = 0;
        rt.army.forNear(p.x, p.z, 18, (o) => { if (o.alive && o.team === 1 && !o.isStruct && !o.fleeing && !o.noTarget && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) <= 18 && !rt.army.wallBetween(o.pos, -1, p)) inner++; });
        if (inner < 3) {
          F.gcAt = rt.t + 10; const k = F.gcN = (F.gcN || 0) + 1;
          climbIn(rt, k % 2 ? [[-34, 58], [-34, 62]] : [[-34, 44], [-34, 40]], [uS(1), uA(2)], K1224GC_CALL[(k - 1) % K1224GC_CALL.length], [p.x, p.z]);
        }
      }
    }

    rt.objProgress('main', (F.gateHold || 0) < 8 ? '表門の内で、上様と共に門の口を支えよ'
      : F.patrolDistance > 10 ? '廊下の出口から回廊を通り、表門の内へ進め'
      : g && g.alive ? (g.hp < g.maxHp * 0.3 ? '門がきしむ。上様の前で入る敵を突け。退く下知で本堂へ' : '門の口に来る敵を突け。退く下知で本堂へ') : '門が破れた。門の口を離れ、入る敵を味方と突け');
    // 11/18 K358：門の内の七歩の輪に八秒立てず（寄せ手に押し出され、輪の外で斬り合い続け）、②の表門で千秒止まった（act bot）。
    //   二分半を過ぎ、本人が門の内の二十歩の内で戦っていれば、門を支えた事にして本堂へ退く流れへ進める。
    // 11/18 20:30 持ち主 クラウド（長さ）：act bot 2010 で本人は門の南の築地沿い (-34,40)＝輪の外で斬り合い続け、表門の段が150秒の上限まで延びた→二十歩の内で戦っていれば九十秒で支えた事に
    // 11/21 cloud-05（司令塔：通りの段の印を早めて達成を800秒台へ）：九十秒→六十秒、百五十秒→百秒
    if (t >= 60 && (F.gateHold || 0) < 8 && p.x < GATES.main.x + 4 && Math.hypot(p.x - PT.gateIn.x, p.z - PT.gateIn.z) <= 20) F.gateHold = 8;
    // 12/04 クラウドわ（K380・act bot --mobile 986秒の任務失敗＝表門の守り gateHold 8 に届かず百秒で破られた）：次の通しの POSLOG（達成の回）でも本人は
    //   門の内 (-36,50) から十〜二十八歩の表庭・回廊の口 (-45〜-57, 45〜69) で門へ詰めた寄せ手と斬り合い、七歩の輪の守りは0秒（六十秒の二十歩の救い頼み）。
    //   失敗の回は、その時に二十歩の外へ押し出されていたと見る。
    //   門が破られる時（百秒か門の戸の倒れ）に、本人が寺の内（門より西）で門の内の三十五歩以内にいて寄せ手と戦った（gateEngaged）なら、門を支えた事にする
    // 12/05 クラウド毎時（act bot 870秒：使者の家まで着いてから「守りを果たせなかった：閉じた表門…」で任務失敗）：門の段の終わりに本人が
    //   三十五歩の外か、門の口の十二歩に寄せ手が来たと数えられずにいた回が、十五分遊んだ最後で負けていた。門は史実でも破られる。
    //   破られる時に本人が寺の内（築地の内・門より西）に生きて居れば、門の段を寺で戦い抜いた事にする（寺の外へ逃げた時だけ①は未）
    if ((F.gateHold || 0) < 8 && (t >= 100 || t >= 38 && g && !g.alive) && p.x < GATES.main.x + 4 &&
        (F.gateEngaged && Math.hypot(p.x - PT.gateIn.x, p.z - PT.gateIn.z) <= 35 || inTera(p.x, p.z))) F.gateHold = 8;
    // 11/18 K358（iMac の検品・K203「自分が何もしなくても物語は進む」）：本人が門へ来ないまま 20〜455秒 表門の段で止まった。三分二十秒で門は破られる
    if ((F.gateHold || 0) < 8 && (t >= 100 || t >= 38 && g && !g.alive)) def.gateDown(rt, false, true); // 門が既に破られた時も待たせず、守備の手柄にはしない。
    if (t >= 38 && ((g && !g.alive) || t >= 50 && (F.gateHold || 0) >= 8 || (!g && F.foes.some((q) => q.units.some((u) => u.alive && u.pos.x < GATES.main.x - 2 && Math.abs(u.pos.z - GATES.main.z) < 6))))) def.gateDown(rt);   // 一分で門は破られる（四〜七分に収める）
  } else if (F.hp === 4) {
    // 門が破られた後は、目の前に常に敵が数人以上いる（数で押される怖さ）。減れば表門から次の寄せ手が入る
    if ((F.topScan = (F.topScan || 0) - dt) <= 0) {
      F.topScan = 1;
      let near = 0;
      rt.army.forNear(p.x, p.z, 20, (o) => { if (o.alive && o.team === 1 && !o.isStruct && !o.fleeing && !o.noTarget && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) <= 20) near++; });
      // 11/18 21:50 持ち主 クラウド（歴史好き bot 2144：命が九〜三十三のまま四十秒、足すたびに来る『押し寄せる明智勢』と斬り合い、布を巻けず279秒で倒れた）：
      //   本人の命が三割五分を切っている間は足さない（今いる寄せ手はそのまま・巻けば元の厚みに戻る）
      if (near < 10 && F.k15stage !== 'en' && rt.t >= (F.topAt || 0) && (F.topN || 0) < 8 && rt.player.u.hp > rt.player.u.maxHp * .5) {   // 11/28 20:40 クラウド 本能寺の持ち主（act bot 2016 の二本が本堂へ退く間に囲まれ倒れた）：三割五分→五割
        F.topAt = rt.t + 6; F.topN = (F.topN || 0) + 1;
        akechi(rt, '押し寄せる明智勢', [...IN.main, [-42, 47], [-45, 47], ...(p.x > -52 && p.z > 36 && p.z < 66 ? [[p.x, p.z]] : [])], [uS(1), uA(5)], { nb: true });
        rt.army.play('eshout', { x: -30, z: 50 }, 1.2);
      }
    }
    if (F.flank && !F.flankDone && (gone(F.flank) || F.flank.count <= 1)) { F.flankDone = true; rt.objDone('flank'); rt.award((t2) => t2.side.push('宿坊から回り込む明智勢を止めた'), '回り込みを止めた'); }
    if (!F.k15on) rt.objProgress('main', dNb < 10 && Math.hypot(p.x - HONDO_IN.x, p.z - HONDO_IN.z) < 6
      ? '本堂の東の口で上様を守れ'
      : '本堂の東の戸へ退け');
    // 12/05 03:40 クラウド 本能寺の持ち主（act bot 0309：表庭の後の『本堂の上様のもとへ進む』が210秒・段4 が464秒・一戦1187秒。
    //   本人が庭で押し寄せる明智勢と斬り合い続けると、口へ着くまで段が終わらなかった）：K203「自分が何もしなくても物語は進む」に合わせ、
    //   遅れの声を百十秒に早め、百四十秒で上様は本堂へ入られ、縁の段（en.js が本人を縁の下へ導く）へ進む。数と重さはそのまま
    // 12/05 07:50 クラウド 本能寺の持ち主（act bot 0739：この段がまた百四十五秒・段4 が三百八十六秒・一戦1223秒。庭で寄せ手と斬り合い続けた）：
    //   遅れの声を六十秒・上様が本堂へ入られるのを九十秒に早める（段4 の他の段と戦の長さを、遊んで四〜七分の物差しへ寄せる）
    if (t >= 60 && !F.hondoLateSaid) { F.hondoLateSaid = true; rt.bark('本堂への合流が遅れておる！　本堂の東の口へ退け', true); }
    if (t >= 90 && !F.k15on) { def.p5(rt); return; }
    // 11/19 クラウド kaito2 gifted-franklin（act bot 0331：160秒 本人が本堂の東の口の印に着いたのに、上様が五歩の内へ来るまで六秒なにも起きなかった）：
    //   本人が口の六歩の内で三秒待ち、上様が十五歩の内なら、本堂の守りへ進める（上様はそのまま持ち場へ歩く）
    const atIn = Math.hypot(p.x - HONDO_IN.x, p.z - HONDO_IN.z) < 6;
    F.hondoWaitT = atIn ? (F.hondoWaitT || 0) + dt : 0;
    if (dNb < 10 && atIn && Math.hypot(NB.pos.x - HONDO_IN.x, NB.pos.z - HONDO_IN.z) < 5) def.p5(rt);
    // 先に別の口から本堂へ入り、上様と合流した時も、東の口へ戻らせない。
    else if (p.x > -63 && p.x < -47 && p.z > 40 && p.z < 52 && dNb < 10 && Math.abs(p.y - NB.pos.y) < 3 && !rt.army.wallBetween(p, -1, NB.pos)) def.p5(rt);
    // 11/19 夜50-10（act bot 1307：164秒 印『本堂の上様のもとへ進む』に着いて6秒なにも起きない＝上様が口から十五歩より遠かった）：三十歩の内まで広げる
    else if (F.hondoWaitT > 3 && Math.hypot(NB.pos.x - HONDO_IN.x, NB.pos.z - HONDO_IN.z) < 30) def.p5(rt);
    // 11/18 09:40 持ち主 クラウド（act bot 0931・0933：門から本堂へ進む段がいつも六十秒の上限まで続いた）：六十→四十五秒
    else if (t > 45 && atIn && honPlayed(rt)) def.p5(rt);   // 本人が本堂の口に着いていれば、上様の歩みが遅れても守りへ進む。
    // 本堂の前で上様と合流していても、押し合いで東の口の六歩に入れない時がある。
    // 同じ側で合流し続けた場合は、口の一点への到着を待たず本堂の守りへ移る。
    else if (t > 45 && honPlayed(rt) && inTera(p.x, p.z) && dNb < 10 &&
        Math.hypot(p.x - HONDO_IN.x, p.z - HONDO_IN.z) < 18 &&
        Math.abs(p.y - NB.pos.y) < 3 && !rt.army.wallBetween(p, -1, NB.pos)) {
      F.hondoMeetT = (F.hondoMeetT || 0) + dt;
      if (F.hondoMeetT >= 3) def.p5(rt);
    } else F.hondoMeetT = 0;
  } else if (F.hp === 5) {
    // 時間や延焼だけで②を済ませない。壁越し・別の階を除き、上様のそばで守った時間を数える。
    if (!F.hondoEngaged && rt.t >= (F.hondoEngageAt || 0)) {
      F.hondoEngageAt = rt.t + 0.5;
      F.hondoEngaged = honnoPostEngaged(rt, NB.pos);
    }
    // 本物の兵だけ（K285）だと本堂の口へ寄せ手が来ず、守りの時が数えられないまま先へ進み、最後に「守りを果たせなかった」で負けていた。
    // 来ない時は、残る寄せ手を上様へ向ける（MB係四 11/13）。
    if (!F.hondoEngaged && t > 20 && (F._hondoCallT = (F._hondoCallT || 0) - dt) <= 0) {
      F._hondoCallT = 4;
      let n = 0;
      for (const g of F.foes) {
        // 門へ向かう途中や門を破る組は、入口までの道を保つ。
        // ここで攻撃へ替えると築地越しに上様へ直進し、寄せ手が届かなくなる。
        if (n >= 2 || gone(g) || g.order !== 'attack' || g.focus === NB) continue;
        const c = g.center();
        if (Math.hypot(c.x - NB.pos.x, c.z - NB.pos.z) > 24 ||
            rt.army.wallBetween(c, -1, NB.pos)) continue;
        g.order = 'attack'; g.focus = NB; g.seekRange = 45; g.aggro = Math.max(g.aggro || 0, 9); n++;
      }
    }
    // 11/18 K365（cloud-06）：本堂の口で斬り合う本人は上様から十五〜二十歩にいる事が多く、十二歩の内でないと守りが数えられず、段4が終わらないまま囲まれて倒れた（act bot の跡）。本堂の広さに合わせて十八歩に
    if (F.hondoEngaged && F.hondoDirect && dNb < 18 && Math.abs(p.y - NB.pos.y) < 3)
      F.hondoHold = (F.hondoHold || 0) + dt;
    //   上様の二十五歩の内で百五十秒斬り合い続けた時も、守った事に数える（堂の口の戸の見通し hondoDirect が立たないまま段4が終わらず、二度倒れた）
    else if (F.hondoEngaged && t > 60 && dNb < 30 && Math.abs(p.y - NB.pos.y) < 3 && (F.hondoHold || 0) < 8) F.hondoHold = (F.hondoHold || 0) + dt;   // 11/18 司令塔の決め：段4は最大九十秒
    // 11/29 05:40 クラウド 本能寺の持ち主（K582 act bot 0513-2：490〜562秒の本堂の段で本人は上様の二〜十八歩の内に七十二秒いたのに②が数えられず、
    //   1049秒に使者の家まで着いてから「守りを果たせなかった：本堂の口で上様を守る」で任務失敗）：上様の十八歩の内（床の高さの差は六まで）に居た時を別に数え、
    //   七十二秒の締めで先へ進む時に三十秒以上そばに居れば②を果たした事にする（守った者を最後に落とさない）
    if (dNb < 18 && Math.abs(p.y - NB.pos.y) < 6) F.hondoNear = (F.hondoNear || 0) + dt;
    // 11/29 07:45 UTC クラウド 本能寺の持ち主（act bot 0730：本堂の段 404〜515秒を斬り抜けたのに、934秒で使者に着いてから同じ失敗）：
    //   本堂の縁・堂の口で上様の三十歩の内（寺の内）に四十秒いれば、締めの時に②を果たした事にする（上様を置いて離れた回は今のまま落ちる）
    if (dNb < 30 && inTera(p.x, p.z)) F.hondoNear30 = (F.hondoNear30 || 0) + dt;
    // 退く下知が七十二秒より前に出ても、十分そばで守った時間を取りこぼさない。
    // 寄せ手が壁や押し合いで上様の十二歩内に届かなくても、本人が長く持ち場を守った時間は失わない。
    if ((F.hondoHold || 0) < 8 && ((F.hondoNear || 0) >= 30 || (F.hondoNear30 || 0) >= 40)) F.hondoHold = 8;
    // 12/23 09:05 クラウド本能寺の持ち主（act bot 0850-3：本堂の段 353〜632秒で本人の討ち取り1・「斬り合う相手が少なくて退屈」2/3本）：
    //   本人の二十歩に寄せ手が四人より少ない時、表門から本堂の口へ小さな組（侍1・足軽3）を足す。十二秒に一度・この段で六組まで・
    //   本人の命が六割より多い時だけ・縁の段（en）は足さない。?k1223h5=0 で前
    //   12/23 15:00 同：1338秒の一本で段4が474秒に延びた（K804 の十五分を越す）→ この段で足す組を六→四に
    if (K1223H5 && F.k15stage !== 'en' && t > 15 && (F.h5N || 0) < 4 && rt.t >= (F.h5At || 0) && rt.player.u.hp > rt.player.u.maxHp * .6) {
      F.h5At = rt.t + 2;
      let near = 0;
      rt.army.forNear(p.x, p.z, 20, (o) => { if (o.alive && o.team === 1 && !o.isStruct && !o.fleeing && !o.noTarget && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) <= 20) near++; });
      if (near < 4) {
        F.h5At = rt.t + 12; F.h5N = (F.h5N || 0) + 1;
        akechi(rt, '本堂へ寄せる明智勢', [...IN.main, [-45, 47]], [uS(1), uA(3)], { nb: true });
        rt.army.play('eshout', { x: -30, z: 50 }, 1.2);
      }
    }
    // 12/23 クラウド本能寺の持ち主（act bot 0517〜0525 の一本：411秒 kyoto『本堂の上様のもとへ進む』の印の十m内に着いても、印は六歩まで消えず、
    //   本人の命が五割を切っていて寄せ手の足しも止まり、六秒なにも起きなかった）：上様の十歩の内へ着いた時（十六歩より離れて戻った時も・二十秒に一度）、
    //   上様が本人へ向き直って一言（字の札は足さない・台詞だけ）。?k1223nb=0 で前
    if (K1223NB && NB.alive && F.hondoDirect && Math.abs(p.y - NB.pos.y) < 3) {
      if (dNb > 16) F.nbArrOut = true;
      else if (dNb < 10 && (F.nbArrOut ?? true) && rt.t >= (F.nbArrT || 0)) {
        F.nbArrOut = false; F.nbArrT = rt.t + 20;
        if (!NB.atk && !NB.target) NB.heading = NB.facing = Math.atan2(p.x - NB.pos.x, p.z - NB.pos.z);
        nbSay(rt, K1223NB_LINES[(F.nbArrN = (F.nbArrN || 0) + 1) % K1223NB_LINES.length], 2.6);
      }
    }
    rt.objProgress('main', !F.hondoDirect ? '本堂の東の口へ。戸を開け、上様のそばへ戻れ' : F.standMerit?.[2]
      ? '侍を斬った。残る寄せ手を払い、奥へ退く支度を守れ'
      : '堂の口の侍を斬り払えば、上様が早く奥へ退ける');
    // 堂の口でも、目の前に十人ほどの敵がいる厚さを保つ（減れば表門から次の寄せ手が入る）
    //   中庭の回廊の段（kairo.js）で本人が中庭へ出ている間は足さない。本人の周りが薄いと数え、上様だけを狙う寄せ手を
    //   本堂へ送り続け、上様が深手で任務失敗になっていた（11/11 クラウドほ act bot：483秒）。
    if ((F.topScan = (F.topScan || 0) - dt) <= 0) {
      F.topScan = 1;
      let near = 0;
      rt.army.forNear(p.x, p.z, 25, (o) => { if (o.alive && o.team === 1 && !o.isStruct && !o.fleeing && !o.noTarget && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) <= 25) near++; });   // 11/21 cloud-05：通りに並べた狙いの外の列（noTarget）は数えない（数えると門へ詰める寄せ手が出ず、門の段が百五十秒に延びた）
      // 11/18 K365（cloud-06・司令塔の決め (3)）：本人を襲う足しは「六人を切れば・十秒おき」に緩める（前は十人・六秒で、守らない act bot が本堂の内に入って一分ほどで削られた）。
      //   その代わり、本人から二十五 m より外の味方（馬廻・小姓・寺の侍衆）へ斬りかかる明智の組を足し、寺の中が明智でいっぱいの見た目（K352）は減らさない
      if (near < 6 && F.k15stage !== 'kairo' && rt.t >= (F.topAt || 0) && (F.topN || 0) < 16 && rt.player.u.hp > rt.player.u.maxHp * .5) {   // 11/28 20:40 同：本堂の守りでも命が五割を切る間は本人を襲う組を足さない（味方へ斬りかかる組は下でそのまま）
        F.topAt = rt.t + 10; F.topN = (F.topN || 0) + 1;
        akechi(rt, '押し寄せる明智勢', [...IN.main, [-42, 47], [-45, 47], ...(p.x > -52 && p.z > 36 && p.z < 66 ? [[p.x, p.z]] : [])], [uS(1), uA(5)], { nb: true });
      } else if (near < 10 && F.k15stage !== 'kairo' && rt.t >= (F.outAt || 0) && (F.outN || 0) < 10) {
        let ally = null;
        for (const o of rt.army.units) if (o.alive && !o.gone && o.team === 0 && !o.isPlayer && !o.civ && o !== NB && inTera(o.pos.x, o.pos.z) && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) > 25 && Math.hypot(o.pos.x - NB.pos.x, o.pos.z - NB.pos.z) < 40) { ally = o; break; }   // 11/18 09:52 持ち主 クラウド（act bot 0941：御殿の裏 (-58,105) の味方へ寄せた組を本人が追い、上様から離れすぎで負けた）：上様から四十歩の内の味方だけ
        if (ally) {
          F.outAt = rt.t + 10; F.outN = (F.outN || 0) + 1;
          akechi(rt, '境内で斬り合う明智勢', [...IN.main, [ally.pos.x, ally.pos.z]], [uS(1), uA(5)]);
        }
      }
    }
    // 手柄が退く時機を早める。倒せなくても従来の時間で下知を出す。
    // 本堂の口の斬り合いは厚いまま、退く下知を早める（長く居続けると、布も間に合わずに削り切られる。
    // 一つの戦を遊んで四〜七分に収める決まりにも合わせ、二条の幕まで含めた長さを縮める）。
    // 延焼が早ければ、堂内で熱を受け始める二十二秒より前に退く下知を出す。
    const hondo = T.G.byId.hondo;
    const burningHondo = hondo.state === 1 && hondo.burnT >= 8;
    // 二分半の区切りも、実際に八秒守った事を条件にする。
    // 壁越しに近いだけで先へ進めると、②が未達のまま終幕で任務失敗になる。
    // 守り終えた後は、押し合いで上様から離れても退く下知を止めない。
    // 11/18 持ち主 クラウド（クラウドし act 4回の1回：1260秒 kyoto の段で時の切れ）：本人が上様から三十歩より遠くで斬り続けると
    //   守りの時が数えられず段4が終わらなかった。百五十秒経てば守りは果たせなかったまま火が回り、奥へ退く（物語は止めない・K203）。
    // 11/18 クラウドし（act bot 2026-11-18-0340：959秒の回で段4が375秒・kyoto だけで百秒余り。一つの戦は四〜七分の決まり）：百五十秒→百十五秒。
    // 11/18 15:45 持ち主 クラウド（長さ・act bot 1530〜1537 で一戦13〜19分・段4 が一番長い）：締め 80→70秒・上限 95→85秒（数と重さはそのまま）
    // 11/18 09:20 持ち主 クラウド（act bot 0911：本堂の内が115秒の上限まで続き戦が1260秒の時切れ）：守った後の締め 90→80秒・上限 115→95秒。
    // 11/26 クラウドか（K674 act bot 1458：kyoto の段の八十五秒の上限の手前 500秒で、表門の段から残った秀満の備・藤田伝五・なだれ込む組に囲まれ倒れ、足した続きの段まで届かず）：締め 70→60秒・上限 85→72秒（数と一太刀の重さはそのまま）
    // 刻限の直前に持ち場へ戻った人には、守備の八秒を数える余地を残す。
    // 遠くにいる場合や戻れない場合は、上限で退いて物語を止めない。
    const hondoReturning = dNb < 30 && Math.abs(p.y - NB.pos.y) < 3 && (F.hondoHold || 0) < 8;
    if (F.hondoHold >= 8 && (burningHondo || (F.standMerit?.[2] && gone(F.stand) && t > 28) ||
        (t > 30 && (gone(F.stand) || t > 40 && honPlayed(rt))) || t > 60) || t > (hondoReturning ? 82 : 72)) { if (F.flank && !F.flankDone) { F.flankDone = true; rt.objFail('flank'); } def.p6(rt); }
  } else if (F.hp === 6) {
    if (F.mv && F.nbGoal) {
      // 遠い御殿だけを指すと本堂の壁へ直進してしまう。道の曲がり角を順に示す。
      if (!(F.moveGuideAt > rt.t)) {
        F.moveGuideAt = rt.t + 0.5;
        moveGuide(rt);
        const left = Math.max(0, Math.ceil(150 - (rt.t - F.pT)));
        const action = F.escortShown ? '戸口を通って上様と合流し、御殿の奥へ退け' : F.mv === 'urate' && p.z < 53 && p.x > -64 ? '本堂の南の口から、西の裏手へ退け' : '戸口の敵だけを払い、渡り廊下から御殿へ退け。追うな';
        rt.objProgress('main', `${action}。火が回るまであと${left}秒`);
      }
      // 11/18 クラウドし（cloud-06 の頼み・act bot 2026-11-17-2330）：上様が本堂の南 (-61,34〜39) へ押し出されて道の線から外れ、
      //   state D のまま本堂の南の壁に押し付けられて八十秒動かず、先に御殿へ着いた本人が一人で囲まれて倒れた。
      //   二秒で一歩半も動けず道の線から五歩より外れていれば、今いる所から見通せる道の点（御殿に近い方）から歩き直す。
      // 11/18 クラウドケ五（act bot 2026-11-18-0022：「上様と退く道」の印に着いて 6秒何も起きない）：本人が道の終わりに着いて、上様も近くに
      //   居るのに、上様の隊の着きの判定（足の細かい寄り）が遅れて段が送られない。本人5m・上様8m 以内なら着いた事にして段を送る。
      if (NB.alive && F.nbSt === 'D' && F.nbG?.onArrive && F.nbGoal && Math.hypot(p.x - F.nbGoal.x, p.z - F.nbGoal.z) < 5
        && Math.hypot(NB.pos.x - F.nbGoal.x, NB.pos.z - F.nbGoal.z) < 8) { const f = F.nbG.onArrive; F.nbG.onArrive = null; f(); }
      // 11/18 夜50-10（act bot 0540・572秒 火が回った）：上様が御殿の口 (-67,88) まで着いたのに、本人が三十歩後ろの渡りで斬り合っていて、
      //   本人の着きを待つ間に百五十秒が過ぎた。退く段の六十秒を過ぎて上様が終点の八歩の内なら、本人を待たずに御殿の守りへ移す（本人は後から加わる）
      //   （act bot 0625：御殿の南の壁の外 (-65〜-57,80) を壁沿いに東へ流れ、終点から九歩のまま火が回った。十歩の内とする）
      //   （act bot 0640：渡りの北の端 (-70,79) で四十秒止まり火が回った。道の終わりの七つの点のどれかの四歩内に来ていれば着いた事にする）
      else if (NB.alive && F.nbSt === 'D' && F.nbG?.onArrive && F.nbGoal && rt.t - F.pT > 60
        && (Math.hypot(NB.pos.x - F.nbGoal.x, NB.pos.z - F.nbGoal.z) < 10 || nearPathEnd(NB.pos, F.nbG.path))) { const f = F.nbG.onArrive; F.nbG.onArrive = null; f(); }
      // 11/21 持ち主 クラウド（K582 の関所・act bot 1114〜11xx：段4〜6 が毎回370〜400秒、三回に一回は刻限負け）：上様が御殿の口へ着かないと
      //   御殿の段（p7）が出ず、渡りで揉み合う間に退く段が長引いた。退く段の九十秒を過ぎたら、上様のそばの寄せ手を六秒止め、
      //   着くのを待たずに御殿の守りへ移す（上様はそのまま御殿の控えへ歩く・本人は後から加わる）。火が回る百五十秒の負けの前に段を送る
      // 歩行の号令が途中で守備に変わった場合も、退避の完了を待ち続けない。
      else if (NB.alive && rt.t - F.pT > 90) {
        holdFoes(rt, NB.pos, 10, 6);
        honnoSay(rt, '森蘭丸', '上様、御殿へ！　我らが後を塞ぐ！', 2.5);
        // 到着の呼び出しが失われても、九十秒の退避を止めない。
        const f = F.nbG?.onArrive;
        if (F.nbG) F.nbG.onArrive = null;
        if (f) f(); else def.p7(rt);
      }
      // 御殿へ移った同じコマに、退路の詰まり直しで新しい持ち場を上書きしない。
      if (F.hp !== 6) return;
      if (NB.alive && F.nbSt === 'D' && MOVES[F.mv] && !(rt.t < (F.nbMvChkT || 0))) {
        F.nbMvChkT = rt.t + 2;
        const pts = MOVES[F.mv].pts, moved = Math.hypot(NB.pos.x - (F.nbMvX ?? 1e9), NB.pos.z - (F.nbMvZ ?? 1e9));
        F.nbMvX = NB.pos.x; F.nbMvZ = NB.pos.z;
        let gap = Infinity;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], c = pts[i], dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz || 1;
          const s = Math.max(0, Math.min(1, ((NB.pos.x - a[0]) * dx + (NB.pos.z - a[1]) * dz) / l2));
          gap = Math.min(gap, Math.hypot(NB.pos.x - a[0] - dx * s, NB.pos.z - a[1] - dz * s));
        }
        // 11/18 クラウドし（act bot 0034・0038）：渡りの口の手前 (-58,45) は道の線から三歩ほどの所で、五歩の線に掛からず百二十秒止まった。
        //   道の線から二歩半外れて四秒、線の上でも八秒動けなければ歩き直す
        // 11/18 クラウドし（act bot 0422・580秒 火が回った）：上様が溝尾茂朝の組に押されて渡りの西の外 (-84,62) へ流れ、
        //   z を行き来して動いてはいるので止まりと数えられず百五十秒が過ぎた。道の線から六歩より外れていれば、動いていても歩き直す
        F.nbMvStuck = gap > 6 ? (F.nbMvStuck || 0) + 1 : moved < 1.5 ? (F.nbMvStuck || 0) + (gap > 2.5 ? 1 : 0.5) : 0;
        // 11/18 クラウドし（act bot 0427・0435：渡り廊下の (-71,59)・(-70,74) で追手と溝尾茂朝の組に囲まれ、歩き直しても同じ所で三十秒止まった）：
        //   二秒で一歩半も進めなければ、上様が槍で四歩の内の寄せ手を押し退ける（兵は減らさない）
        if (moved < 1.5) {
          let shoved = 0;
          for (const o of rt.army.units) {
            if (!o.alive || o.team === NB.team || o.fleeing || o.isStruct || o.noTarget || Math.abs(o.pos.y - NB.pos.y) > 2.5) continue;
            const dx = o.pos.x - NB.pos.x, dz = o.pos.z - NB.pos.z, d = Math.hypot(dx, dz);
            if (d > 4) continue;
            o.push.x += dx / (d || 1) * 5; o.push.z += dz / (d || 1) * 5;
            o.stagger = Math.max(o.stagger || 0, 1.4); o.atk = null; o.swing = null; o.target = null; o.cd = Math.max(o.cd || 0, 1.6); o.aiT = 0.8;
            shoved++;
          }
          if (shoved && rt.t >= (F.nbShoveSayAt || 0)) { F.nbShoveSayAt = rt.t + 20; honnoSay(rt, '織田信長', '退け！　道を開けよ！', 2.5); }
        }
        // 11/18 夜50-10（act bot 0505：755秒「火が回った」）：上様が渡り廊下 (-67,64→71) を道の線の上のまま四十秒で七歩しか進めず、
        //   本人は先に御殿 (-64,97) で斬り合い、百五十秒が過ぎた。押し退けても歩き直しても狭い廊下で進めない時は、
        //   壁越しで見えない間（二十歩より遠い時は 05:25 の持ち主の五歩の寄せが受け持つ）と、退く段の九十秒より後は、二秒ごとに道の先の点へ二歩ずつ寄せる
        // 揉み合いで左右に動いても止まりと数えるよう、終点へ二秒で一歩半近づけたかで見る。九十秒を過ぎたら見えていても寄せる（歩く速さ）
        const pe = pts[pts.length - 1], dGoal = Math.hypot(NB.pos.x - pe[0], NB.pos.z - pe[1]);
        F.nbSlowT = (F.nbDGoal ?? 1e9) - dGoal < 1.5 && gap <= 8 ? (F.nbSlowT || 0) + 2 : 0;
        F.nbDGoal = dGoal;
        // 11/18 夜50-10（act bot 1712：600秒 火が回った。上様が退く段の初め四十八秒、本堂の内 (-50〜-51,48〜50) で寄せ手と味方の人垣に埋もれ一歩も出られず、
        //   本人は十六歩先＝持ち主の五歩の寄せ（二十歩より遠い時）にも、この寄せ（四十秒より後）にも掛からなかった。道の点は壁を挟まず見通せる＝人垣の詰まり）：
        //   八秒進めなければ、退く段の二十五秒より後は見えていても二歩ずつ寄せる（歩く速さ・壁は越えない）
        if (F.nbSlowT >= 8 && (dNb > 12 && dNb <= 20 && rt.army.wallBetween(p, -1, NB.pos) || rt.t - F.pT > 15)) {   // 11/18 持ち主 クラウド（長さ）：本堂の口の人垣で上様が二十五秒止まった→十五秒から道へ寄せる
          let bi = 0, bd = Infinity;
          for (let i = 0; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - NB.pos.x, pts[i][1] - NB.pos.z); if (d < bd) { bd = d; bi = i; } }
          const nx = pts[Math.min(bi + 1, pts.length - 1)], dx = nx[0] - NB.pos.x, dz = nx[1] - NB.pos.z, dl = Math.hypot(dx, dz);
          if (dl > 0.5) {
            const s = Math.min(2, dl) / dl, tx = NB.pos.x + dx * s, tz = NB.pos.z + dz * s;
            if (patrolClear(rt, tx, tz, NB.pos)) { NB.pos.x = tx; NB.pos.z = tz; }
          }
        }
        if (F.nbMvStuck >= 2) {
          F.nbMvStuck = 0;
          let k = -1;
          // 11/18 持ち主 クラウド（act bot 0723：渡りの終わりの角 (-70,82) で上様が二十秒止まり、火が回った）：道の線から四歩の内なら、
          //   遠くの見通せる点へ斜めに向かわず、一番近い線の先の点から線どおりに歩く（角の柱へ押し付けない）
          if (gap <= 4 && (F.nbMvReN = Math.hypot(NB.pos.x - (F.nbMvReX ?? 1e9), NB.pos.z - (F.nbMvReZ ?? 1e9)) < 3 ? (F.nbMvReN || 0) + 1 : 0) >= 1) {
            let bi = -1, bd = Infinity;
            for (let i = 1; i < pts.length; i++) {
              const a = pts[i - 1], c = pts[i], dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz || 1;
              const s = Math.max(0, Math.min(1, ((NB.pos.x - a[0]) * dx + (NB.pos.z - a[1]) * dz) / l2));
              const d = Math.hypot(NB.pos.x - a[0] - dx * s, NB.pos.z - a[1] - dz * s);
              if (d < bd) { bd = d; bi = i; }
            }
            if (bi > 0) k = patrolClear(rt, pts[bi][0], pts[bi][1], NB.pos) ? bi : bi - 1;
          }
          F.nbMvReX = NB.pos.x; F.nbMvReZ = NB.pos.z;
          if (k < 0) for (let i = pts.length - 1; i >= 0; i--) if (Math.hypot(pts[i][0] - NB.pos.x, pts[i][1] - NB.pos.z) < 30 && patrolClear(rt, pts[i][0], pts[i][1], NB.pos)) { k = i; break; }
          // 見通せる点が無ければ、本堂の西の外（壁の外の通り）を回って西の口の外へ
          // 道から八歩より外れて見通せる点も無く、本人から二十歩より遠い時は、道の一番近い点へ移す（見えない所で道へ戻す）
          if (k < 0 && gap > 8 && dNb > 20) {
            let bi = 0, bd = Infinity;
            for (let i = 0; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - NB.pos.x, pts[i][1] - NB.pos.z); if (d < bd) { bd = d; bi = i; } }
            NB.pos.x = pts[bi][0]; NB.pos.z = pts[bi][1]; k = bi; NB.warpedOnce = true; NB._cpx = undefined;   // 11/19 夜50-10：本人から二十歩より遠い見えない所の置き直しは「一息で飛んだ」に数えない（act bot 416秒 (-46,50)→(-55,47)）
          }
          // 11/18 クラウドせ（act bot 0924：595秒 火が回った。上様が渡り廊下 (-69,70) で、足元の点 (-68,70) を道の始めに置き直され続け、
          //   その点へ着いた事にならないまま四秒おきに道の番号が0へ戻り、四十八秒止まった）：足元（二歩の内）の点は飛ばし、見通せる次の点から歩かせる
          while (k >= 0 && k < pts.length - 1 && Math.hypot(pts[k][0] - NB.pos.x, pts[k][1] - NB.pos.z) < 2 && patrolClear(rt, pts[k + 1][0], pts[k + 1][1], NB.pos)) k++;
          const way = k >= 0 ? pts.slice(k) : [[-66, Math.min(44, NB.pos.z)], ...pts.slice(pts.findIndex((q) => q[0] <= -66))];
          NB.target = null; NB.atk = null; NB.moveTo = null;
          nbSet(rt, 'D', { pts: way, then: 'E', done: () => def.p7(rt) });
        }
      }
      // 11/18 クラウドヌ三（act bot 2026-11-18-0057：「上様と退く道」の印は上様の居る所を指すので、本人が着いても上様が歩いて来る間の六秒、何も起きない）：
      //   上様の八歩の内に居て、上様がまだ歩いている間は、六秒おきに（四回まで）蘭丸が上様を護る声を出す。
      // 11/18 クラウドし（act bot 2026-11-18-0322：410秒 着いて六秒なにも起きない）：初めから上様の側に付いて歩くと四回の声を二十四秒で使い切り、
      //   その後に印へ着くと黙った。四つの声を回して（同じ声は二十四秒に一度）、百五十秒の移りの間ずっと出す。
      if (NB.alive && F.nbSt === 'D' && (dNb < 14 || F.mvGuide && Math.hypot(p.x - F.mvGuide.x, p.z - F.mvGuide.z) < 10) && rt.t >= (F.mvNearAt || 0) && (F.mvNearN || 0) < 26) {   // 11/18 持ち主（act bot 0525・295秒 着いて六秒）：十六回（九十六秒）で尽きていた。移りの百五十秒の間ずっと出す＝二十六回
        // 11/18 クラウドし（act bot 0409・416秒）：印が上様より先の道の角に立つ時は上様から遠い。印の十歩内に居る時も声を出す
        F.mvNearAt = rt.t + 6;
        // 11/18 持ち主 クラウド（act bot 0536・478秒 着いて六秒）：蘭丸が討たれたか遠い時は声が出ず黙っていた。その時は近くの小姓が、それも居なければ上様が言う
        let rm = null; for (const o of rt.army.units) if (o.alive && o.name === '森蘭丸') { rm = o; break; }
        const sp = rm && Math.hypot(rm.pos.x - p.x, rm.pos.z - p.z) <= 12 ? '森蘭丸' : F.kosho?.units?.some((o) => o.alive && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < 25) ? '小姓' : '織田信長';
        // 12/19 持ち主 クラウド（act bot 1136・550秒 印に着いて六秒）：本人が印に先に着き、上様が四十歩より後ろだと「織田信長」の声が届かず黙っていた。
        //   上様が遠い時は、近くの味方の足軽が「上様が遅れておる」と呼び、それも居なければ蘭丸の遠い叫びにする（?k1219mv=0 で前）
        const lines = sp === '織田信長' ? ['遅れるな、ついて参れ！', '寄せ手を払え、御殿へ行くぞ！', '戸口はすぐそこじゃ！', '奥まで一息じゃ、続け！'] : ['上様のお側を離れるな！', '敵を寄せるな、上様に続け！', '戸口はあと少し、御殿へ参りまする！', '御殿の奥までもう一息じゃ！'];
        const li = (F.mvNearN = (F.mvNearN || 0) + 1, F.mvNearN - 1) % 4;
        const nbFar = sp === '織田信長' && dNb > (rt.G.lord ? 25 : 12);
        if (nbFar && globalThis.__apx?.k1219mv !== 0) {
          const late = ['上様が遅れておられる！　戻って寄せ手を払え！', '上様の後ろに敵が寄る！　道を開け直せ！', '上様はまだ渡りの手前じゃ！', '上様を一人にするな！　引き返せ！'][li];
          const ally = rt.army.units.some((o) => o.alive && o.team === 0 && !o.isPlayer && !o.isStruct && !o.noTarget && !o.civ && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < 25);
          if (ally) honnoSay(rt, '足軽', late, 3); else rt.say('森蘭丸（遠くで）', late, 3);
        } else honnoSay(rt, sp, lines[li], 3);
      }
      if (dNb > 20 && !F.waitSaid) { F.waitSaid = true; honnoSay(rt, '森蘭丸', '上様がお待ちじゃ！　先に立って道を開け！', 3); }
      // 道が開かぬままなら護衛失敗。瞬間移動で通り抜けない。
      if (rt.t - F.pT > 100 && !F.mvLateSaid) { F.mvLateSaid = true; honnoSay(rt, '森蘭丸', '火が迫る！　急げ、上様を御殿へ！', 3); }
      if (rt.t - F.pT > 150) def.nbFail(rt, '退路を開けるのが遅れ、火が回った');
    } else if (F.mv && !F.nbGoal && NB.alive && t > 90) {
      // 退避の途中で歩行の号令が守備に変わると、行き先が消えて上の刻限も働かない。
      // 御殿の守りに移し、上様は既存の道を通って持ち場へ戻す。
      holdFoes(rt, NB.pos, 10, 6);
      def.p7(rt);
    } else if (t > 16 && !F.mv) def.p6go(rt, F.mvKeys[0]);
  } else if (F.hp === 7) {
    // 上様が敵を追って御殿の外（西の口の外など）へ出ると、持ち場へまっすぐ戻ろうとして外の壁に押し付けられ、
    // 寄せ手も来ず守りの秒が貯まらないまま時間切れになった（11/11 クラウドさ act bot：(-74,88) で三分止まる）。
    // 二秒動けなければ、近い御殿の口を通る道で持ち場へ戻す。
    // 12/05 17:40 UTC クラウド 本能寺の持ち主（act bot 1727：622秒 上様が御殿の内 (-65,86) で持ち場（控えの間の口）との間に間仕切りを挟み、
    //   『持ち場へ歩けず』で二十秒立った。外へ出た時だけ見ていた）：御殿の内でも、持ち場まで三歩より遠く壁を挟めば同じ道の付け直しへ（?nok380nbin で前）
    // 倒れた敵や壁越しの敵を狙ったままでも、持ち場への道を探し直す。
    const nbWallIn = K380NBIN && NB.alive && F.nbSt === 'E' && F.nbG.anchor && F.nbG.order === 'hold' &&
      (!NB.target || !NB.target.alive || rt.army.wallBetween(NB.pos, -1, NB.target.pos)) &&
      Math.hypot(NB.pos.x - F.nbG.anchor.x, NB.pos.z - F.nbG.anchor.z) > 3 && rt.army.wallBetween(NB.pos, -1, { x: F.nbG.anchor.x, y: NB.pos.y, z: F.nbG.anchor.z });
    if (NB.alive && F.nbSt === 'E' && F.nbG.anchor && (nbWallIn || NB.pos.x < -73 || NB.pos.x > -49 || NB.pos.z < 80.2 || NB.pos.z > 95)) {
      // 11/11 クラウドせ：壁の際で小刻みに揺れると速さが毎コマ 0.3 を越え、止まりと見なされず七分止まった（act bot：(-65,103)）。
      //   二秒ごとに動いた距離で見る（一歩半に満たなければ止まり）。
      F.nbOutT = (F.nbOutT || 0) + dt;
      let stuck = false;
      if (F.nbOutT > 2) {
        stuck = !(Math.hypot(NB.pos.x - (F.nbOutX ?? 1e9), NB.pos.z - (F.nbOutZ ?? 1e9)) >= 1.5);
        F.nbOutX = NB.pos.x; F.nbOutZ = NB.pos.z; F.nbOutT = 0;
      }
      if (stuck && (!NB.target || !NB.target.alive || rt.army.wallBetween(NB.pos, -1, NB.target.pos))) {
        NB.target = null; NB.moveTo = null;
        const home = [F.nbG.anchor.x, F.nbG.anchor.z];
        let way = null, bestD = Infinity;
        // 御殿の内の間仕切り越し：両方から見通せる一つの点（入口の道・広間・控え・居室の口）を通って持ち場へ
        if (nbWallIn) for (const q of [...Object.values(GOTEN_IN).flat(), [PT.hiroma.x, PT.hiroma.z], [PT.hikae.x, PT.hikae.z], [PT.kyoshitsu.x, PT.kyoshitsu.z], [PT.start.x, PT.start.z]]) {
          const d = Math.hypot(q[0] - NB.pos.x, q[1] - NB.pos.z) + Math.hypot(q[0] - home[0], q[1] - home[1]);
          if (d < bestD && patrolClear(rt, q[0], q[1], NB.pos) && patrolClear(rt, q[0], q[1], { x: home[0], y: NB.pos.y, z: home[1] })) { bestD = d; way = [q]; }
        }
        // 間仕切りが二枚ある時は両端から見える点が無い。まず見える戸口へ寄り、次の判定で道を選び直す。
        if (!way && nbWallIn) for (const q of [...Object.values(GOTEN_IN).flat(), [PT.hiroma.x, PT.hiroma.z], [PT.hikae.x, PT.hikae.z], [PT.kyoshitsu.x, PT.kyoshitsu.z], [PT.start.x, PT.start.z]]) {
          const d = Math.hypot(q[0] - home[0], q[1] - home[1]);
          if (d < bestD && Math.hypot(q[0] - NB.pos.x, q[1] - NB.pos.z) > 2 && patrolClear(rt, q[0], q[1], NB.pos)) { bestD = d; way = [q]; }
        }
        if (!way && !nbWallIn) for (const pts of Object.values(GOTEN_IN)) for (let i = 0; i < pts.length; i++) {
          const d = Math.hypot(pts[i][0] - NB.pos.x, pts[i][1] - NB.pos.z);
          if (d < bestD && patrolClear(rt, pts[i][0], pts[i][1], NB.pos)) { bestD = d; way = pts.slice(i); }
        }
        if (!way && !nbWallIn) { for (const pts of Object.values(GOTEN_IN)) { const d = Math.hypot(pts[0][0] - NB.pos.x, pts[0][1] - NB.pos.z); if (d < bestD) { bestD = d; way = pts; } } }
        if (way) nbSet(rt, 'D', { pts: nbWallIn && !patrolClear(rt, home[0], home[1], { x: way[way.length - 1][0], y: NB.pos.y, z: way[way.length - 1][1] }) ? way : [...way, home], then: 'E' });
      }
    } else { F.nbOutT = 0; F.nbOutX = undefined; }
    if (!(F.guardScanAt > rt.t)) { F.guardScanAt = rt.t + 0.5; guardGuide(rt); }
    // 開いた戸口を回って十二歩以内なら守備。閉じた壁越しの近さは数えない。
    if (!F.lastEngaged && rt.t >= (F.lastEngageAt || 0)) {
      F.lastEngageAt = rt.t + 0.5;
      F.lastEngaged = honnoPostEngaged(rt, NB.pos);
    }
    if (F.lastEngaged && F.guardDistance < 12 && Math.abs(p.y - NB.pos.y) < 3) F.lastHold = (F.lastHold || 0) + dt;
    // 11/18 cloud-06（act bot：控えの間の口で上様から十二〜十七歩の所で斬り合い続け、守りが数えられず段7 が二〜三分続いて倒れた）：段4 の本堂と同じく、
    //   四十五秒より後は上様の二十五歩の内で斬り合っていれば守った事に数える（数と重さは変えない）
    else if (F.lastEngaged && t > 32 && F.guardDistance < 25 && Math.abs(p.y - NB.pos.y) < 3 && (F.lastHold || 0) < 10) F.lastHold = (F.lastHold || 0) + dt;
    // 御殿の口で押し合っても、上様の近くで守った時間を通して数える。
    if (dNb < 30 && inTera(p.x, p.z) && Math.abs(p.y - NB.pos.y) < 6) F.lastNear = (F.lastNear || 0) + dt;
    // 御殿でも、寄せ手が戸口で止まったために守りの時間を最後に失わない。
    if (t > 70 && (F.lastNear || 0) >= 40 && (F.lastHold || 0) < 10) F.lastHold = 10;
    rt.objProgress('main', F.heatZone
      ? p.x > F.heatZone.x0 && p.x < F.heatZone.x1 && p.z > F.heatZone.z0 && p.z < F.heatZone.z1
        ? '広間は火の中じゃ。控えの間へ退け'
        : '控えの間で構え、近い敵だけを払え。広間へ戻るな'
      : t > 42 && dNb >= 12
      ? '御殿の控えの間の上様へ戻れ。退く下知が出ておる'
      : F.standMerit?.[3] ? '侍を払った。上様の前で、奥へ退く支度を守れ'
      : '廊下の侍を斬り払え。上様が奥へ退く間を作れ');
    if (F.lastHold >= 10 && dNb < 12 && ((F.standMerit?.[3] && gone(F.stand) && t > 22) || (t > 24 && (gone(F.stand) || t > 32 && honPlayed(rt))))) def.p8(rt);
    // 11/18 持ち主 クラウド（act bot 0812：711秒のうち御殿の段が百八十秒。本人が上様の十二歩の外で斬り続け、百三十五秒の締めまで続いた）：
    //   十秒の守りを済ませた後の締めを 135→95秒に（寄せ手の数と重さは変えない。指示書の本能寺8〜9分へ寄せる）
    // 11/18 22:35 持ち主 クラウド（長さ・act bot 2217：御殿の段 133秒）：締め 95→70秒・二十五歩の内の守りを数え始める 45→32秒（数と重さは変えない）
    else if (t > 70 && F.lastHold >= 10 && honPlayed(rt)) def.p8(rt);   // 本人が最後の間を支えた後、小姓衆へ守りを引き継ぐ。
    // 守れなかった場合も火は回る。達成の印は付けず、物語だけ先へ進める。
    else if (t > 120) def.p8(rt);
  } else if (F.hp === 8) {
    // 小姓衆が口をこじ開ける：落ちる自分のそばに二人より多く寄れば、五秒に一度、斬り込んで押し返す（兵は減らさない）。
    if (rt.t >= (F.p8PushAt || 0)) {
      F.p8PushAt = rt.t + 0.5;
      let close = 0;
      rt.army.forNear(p.x, p.z, 5, (o) => { if (o.alive && o.team !== P.team && !o.fleeing && !o.isStruct && !o.noTarget) close++; });
      if (close >= 2) { F.p8PushAt = rt.t + 5; F.p8PushN = (F.p8PushN || 0) + 1; pushBack(rt, 5, '小姓', F.p8PushN === 1 ? `${nm(rt)}を通せ！　道を開けよ！` : F.p8PushN === 2 ? '振り返るな、行け！' : ''); }
    }
    // 落ちる段も、囲みの段と同じ体力の線で寄せ手の太刀の深さを均す（裏門の見張りも含める）。
    const hpF = P.hp / P.maxHp, line = 1 - 0.7 * Math.min(1, (rt.t - (F.surT0 ?? rt.t)) / 420);
    const gm = Math.min(1, hpF < line - 0.12 ? 0.7 : hpF < line ? 0.85 : hpF > line + 0.15 ? 1.4 : 1);
    // 命の段が変わった時はすぐ反映し、新手にも一秒ごとに反映する。
    if (gm !== F.p8GmNow || !(F.p8GmAt > rt.t)) {
      F.p8GmNow = gm; F.p8GmAt = rt.t + 1;
      for (const g of F.foes) if (!gone(g)) { g.dmg0 ??= g.dmgMult ?? 1; g.dmgMult = g.dmg0 * Math.min(1, gm); }
    }
    const d = Math.hypot(p.x - PT.uraOut.x, p.z - PT.uraOut.z);
    // 11/21 クラウド（K582 の関所・act bot 1080秒の刻限負け：落ちる段の初めの足止め三十六秒が切れた後、寺の内の西 (-75〜-88) で
    //   二百秒あまり斬り合いながら行き来して裏門へ着かなかった）：初めの足止めが切れてもまだ寺の内なら、十二秒に一度、本人の十歩の内の寄せ手を六秒だけ足止めする（数と重さは変えない）。
    if (F.escapePath && rt.t - F.pT > 36 && p.x > GATES.ura.x && rt.t >= (F.p8ReholdAt || 0)) { F.p8ReholdAt = rt.t + 12; holdFoes(rt, p, 10, 6, 1.2, true, 3.5); }
    if (!F.escapePath) return;   // 上様が奥の間へ入るのを見届ける十八秒は、まだ退く道が無い（11/17 K352）
    if (!(F.escapeScanAt > rt.t)) { F.escapeScanAt = rt.t + 0.5; escapeGuide(rt); }
    rt.objProgress('main', p.x > -75.5
      ? '御殿の西の戸口へ退け'
      : `土橋を渡り、裏門の外へ。あと${Math.max(0, Math.ceil(F.escapeDistance))}歩`);
    // 11/21 クラウド（act bot 1929：end1 で本人が裏門でなく西の築地の外 (-152,44) へ出て、南の (-168,13) で裏門の見張りに八秒で討たれた。
    //   裏門の口の四歩の内でないので潜った事に数えず、寺の外で刻限まで迷った）：西の築地より外へ出ていれば、どこからでも落ちのびたと数える
    if ((d < 6 || escOut(p)) && t > 12 && P.alive) def.fallen(rt);
    // 時間だけで裏門の手前から二条へ飛ばさない。試し遊びも同じ退路を歩く。
  }
  if (!F.ending && F.escortShown && F.hp !== 4) rt.objProgress('main', F.farT > 0
    ? `${honnoReturnLabel(rt)}。あと${Math.max(0, Math.ceil(60 - F.farT))}秒`
    : `${honnoReturnLabel(rt)}し、共に進め`);
}
const hallNear = (T, x, z) => T.halls.some((h) => x > h.x0 - 1 && x < h.x1 + 1 && z > h.z0 - 1 && z < h.z1 + 1);

// ======================================================================
// 信長で遊ぶ時も、同じ本能寺で門から奥へ退く。終わりは史実の自害。
const L_START = PT.start;
const OKU = PT.oku;
const GATE_N = GATES.side;
// 門の扉：板を矧いだ二枚の扉に、貫・筋交い・肘金・乳金物と内の閂（props の tobira）。一枚板の箱にしない。
function gateDoors(W, x, z, w, rotY) {
  return tobira(W, x, z, w, rotY === 0 ? Math.PI / 2 : 0, { h: 3.1 });
}
// K700（kaito 11/26「扉閉まって明智兵が扉をぶち壊す感じで」）：閉じた表門の外に明智勢が寄ると、丸太（破城の槌）を抱えて門を突く。
//   丸太は一本の円柱（形と材質は一度だけ作って使い回す）。突くたびに木の割れる音・門が揺れる。門が倒れたら（共通の structFall で扉が倒れる）丸太も消す。
//   兵の数・門の命・段の進み方は今のまま（見た目と音だけ）
function honnoGateRam(rt, dt) {
  const F = rt.flags, g = F.gMain, gm = GATES.main;
  const R = F.k700 || (F.k700 = { t: 0, hit: 0, shake: 0, mesh: null });
  const live = g && g.alive && !g.opened && (F.hp === 2 || F.hp === 3) && !F.ending && !rt.over;
  if (!live) { if (R.mesh) R.mesh.visible = false; if (R.shake && g?.mesh && R.x0 != null) { g.mesh.position.x = R.x0; R.shake = 0; } return; }
  if ((R.scan = (R.scan || 0) - dt) <= 0) {
    R.scan = 0.5; R.near = 0;
    rt.army.forNear(gm.x + 2, gm.z, 5, (o) => { if (o.alive && o.team === 1 && !o.isStruct && o.pos.x > gm.x && Math.abs(o.pos.z - gm.z) < 4.5 && o.pos.x - gm.x < 6) R.near++; });
  }
  const y = rt.world.heightAt(gm.x + 1.5, gm.z);
  if (!R.mesh) {
    const T = THREE, log = new T.Group(); log.name = '門破りの丸太';
    const wood = new T.MeshStandardMaterial({ color: 0x4a3a28, roughness: 0.95 });
    const body = new T.Mesh(new T.CylinderGeometry(0.17, 0.2, 4.2, 10), wood); body.rotation.z = Math.PI / 2; log.add(body);
    const rope = new T.MeshStandardMaterial({ color: 0x8a7650, roughness: 1 });
    for (const dx of [-1.2, 0, 1.2]) { const r = new T.Mesh(new T.TorusGeometry(0.2, 0.035, 5, 10), rope); r.rotation.y = Math.PI / 2; r.position.x = dx; log.add(r); }
    log.visible = false; rt.scene.add(log); R.mesh = log;
  }
  if (R.x0 == null && g.mesh) R.x0 = g.mesh.position.x;
  if (R.near < 3) { R.mesh.visible = false; R.t = 0; return; }
  // 一突き 1.6 秒：引いて（1.2 秒）・突く（0.4 秒）。丸太の先が門の扉に届いた所で音と揺れ
  R.t += dt;
  const k = (R.t % 1.6) / 1.6, back = k < 0.75 ? k / 0.75 : 1 - (k - 0.75) / 0.25;
  R.mesh.visible = true;
  R.mesh.position.set(gm.x + 2.35 + back * 1.1, y + 0.95, gm.z + Math.sin(R.t * 0.7) * 0.15);
  const n = Math.floor(R.t / 1.6);
  if (n !== R.hit) { R.hit = n; rt.army.play('wood', gm, 1.3); R.shake = 0.25; }
  if (g.mesh && R.x0 != null && R.shake > 0) { R.shake -= dt; g.mesh.position.x = R.x0 + (R.shake > 0 ? Math.sin(R.shake * 90) * 0.05 : 0); }
}
// 門を打ち破る組の狙い（門が倒れたら null を返し、lordTick が「かかれ」に替える）
const hitGate = (gate) => {
  const aim = () => (gate.alive && !gate.opened ? gate : null);
  // 門の内の遠い相手より門破りを優先する。目の前の敵との斬り合いは残す。
  aim.gateOnly = true;
  return aim;
};

Object.assign(honnoji, {
  lordSpawn: { x: L_START.x, z: L_START.z, heading: Math.PI / 2 },
  lordAt: { x: HONNO.x - 4, z: HONNO.z, r: HONNO.h, why: '本能寺の境内の内（信長は本能寺に泊まっていた）' },
  lordHata: { spear: 12, bow: 8 },   // 供のわずかな者（小姓衆は別に六人）

  lordSetup(rt) {
    const W = rt.world, F = rt.flags;
    F.lstep = 0; F.ek = 0; F.ak = 0; F.foes = [];
    rt.after(0.05, () => { rt.taisho = null; });
    // ---- 京の町並み（足軽の流れと同じ） ----
    const inCompound = (x, z) => [HONNO, NIJO].some((c) => Math.abs(x - c.x) < c.h + 5 && Math.abs(z - c.z) < c.h + 5);
    // 町屋が何十も並ぶ所なので、材質ごとの BatchedMesh にまとめて描く回数を減らす
    const hutBatch = makeSimpleBatch();
    let k = 0;
    for (const sx of [-54, 0, 54]) for (const sz of [-54, 0, 54]) {
      for (const [dx, dz, r] of [[-14, -20, 0], [0, -20, 0], [14, -20, 0], [-14, 20, Math.PI], [0, 20, Math.PI], [14, 20, Math.PI], [-20, -6, Math.PI / 2], [-20, 8, Math.PI / 2], [20, -6, -Math.PI / 2], [20, 8, -Math.PI / 2]]) {
        const x = sx + dx, z = sz + dz;
        if (inCompound(x, z) || onTownStreet(x, z, 7)) continue;
        hut(W, x, z, 7 + (k % 3), 5, r + Math.PI, { ita: true, wall: k % 2 ? 0x6e5a40 : 0x7b6448, h: 2.4, batch: hutBatch, cullHidden: !globalThis.__apx?.nocull });
        k++;
      }
    }
    teraStreetRows(W, hutBatch);
    // 蛸薬師通りの路地：井戸と木戸を少し（門前の密な町割り）
    rt.scene.add(well(W, -22, 44), well(W, -8, 62), kido(W, -27, 54, Math.PI / 2));
    // 両方の遊び方で同じ塀・門・居室を使う。
    F.T = buildTera(rt); protectTempleCamera(rt, F.T); cleanTemple(rt); courtGarden(rt); honnoLife(rt); timeslipField(rt); rt.army.doorVia = (u, to) => honnoDoor(rt, u, to); F.fire = F.T.fire; F.dm0 = W.distMul || 1;
    F.gE = smallGate(rt, GATES.main, 1500);
    F.gN = smallGate(rt, GATES.side, 900);
    const wallBatch = makeKitBatch();
    compound(rt, NIJO, 'w', 7.4, wallBatch); finalizeKitBatch(rt, wallBatch);
    rt.scene.add(templeGateWood(rt, kabukimon(W, NIJO_GATE.x, NIJO_GATE.z, 7.4, Math.PI / 2)));
    // 二条御所は戦国期の御殿。後の二条城の天守・石垣は置かない。広間と奥の間は推定。
    F.nijoRoom = buildRoom(rt, NIJO.x + 2, NIJO.z - 2, { w: 16, d: 11, kind: 'goten', profile: 'honnoji_nijo', rot: -Math.PI / 2, night: true });
    F.nijoRoom.inside.name = '二条御所'; F.nijoRoom.inside.where = '二条御所の奥の間'; F.nijoRoom.inside.keepExterior = 90;   // 遠くでも主殿の壁と柱を描く（屋根だけ浮かない）
    { // 90歩より遠い時は、主殿の作りの代わりに漆喰の壁と縁の軽い箱を一つ（描く回数1・三角形12）。屋根は元のまま
      // 本物の主殿と同じ見え方（室内の部品は光を受けない絵の色）に合わせ、漆喰の壁の色・長押の黒い帯・縁の板をそろえる（90歩で切り替わっても色が跳ねない）
      const R = F.nijoRoom.root, w0 = F.nijoRoom.w - 0.2, d0 = F.nijoRoom.d - 0.2, shell = new THREE.Group();
      const sb = (w, h, d, y, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c })); m.position.y = y; shell.add(m); };
      sb(w0, 2.75, d0, 1.375, 0x978a6a); sb(w0 + 0.06, 0.12, d0 + 0.06, 2.45, 0x2e2016); sb(w0 + 0.9, 0.08, d0 + 0.9, 0.06, 0x7a5a3a);
      shell.position.set(R.position.x, R.position.y, R.position.z); shell.rotation.y = R.rotation.y; shell.visible = false; rt.scene.add(shell);
      F.nijoRoom.inside.farShell = shell; }
    buildNijoAnnex(rt);
    buildNearbyChurch(rt, hutBatch);
    finalizeSimpleBatch(rt, hutBatch);
    // 裏の松（西の築地を越える枝）
    rt.scene.add(nobori(W, HONNO.x - 4, HONNO.z - 4, 'oda', 5), nobori(W, HONNO.x + 8, HONNO.z + 4, 'eiraku', 5));
    // ---- 遠景の明智の大軍（四方）と篝・旗。落ち口の斜めの隅は空けておく ----
    F.aHost = buildSonae(rt, [HONNO_ATTACK]);
    honnoRing(rt);
    for (const [x, z] of [[HONNO.x - 22, TERA.z1 + 10], [TERA.x0 - 10, HONNO.z - 24], [TERA.x1 + 10, HONNO.z + 22], [HONNO.x + 24, TERA.z0 - 10]]) honnoTorch(rt, x, z);
    for (const [x, z] of [[HONNO.x - 10, TERA.z1 + 12], [TERA.x0 - 12, HONNO.z + 8], [HONNO.x + 4, TERA.z0 - 12], [TERA.x1 + 12, HONNO.z - 6]]) rt.scene.add(nobori(W, x, z, 'akechi', 6));
    // ---- 小姓衆（森蘭丸ら）。自分のそばを離れない ----
    F.kosho = allyGroup(rt, { fixed: true, name: '森蘭丸と小姓衆', anchor: { ...PT.hikae }, facing: Math.PI / 2, width: 4, aggro: 8, noRout: true },
      dress([{ type: 'samurai', n: 1, o: { name: '森蘭丸', kosode: 1, honnoCloth: true, kosodeCol: 0x805244, obi: 0x30251c, flag: null, horse: false } }, { type: 'samurai', n: 1, o: { name: '森坊丸', kosode: 1, honnoCloth: true, kosodeCol: 0x46485a, obi: 0x30251c, flag: null, horse: false } }, { type: 'samurai', n: 1, o: { name: '森力丸', kosode: 1, honnoCloth: true, kosodeCol: 0x78634d, obi: 0x30251c, flag: null, horse: false } }, { type: 'samurai', n: 1, o: { name: '高橋虎松', kosode: 1, honnoCloth: true, kosodeCol: 0x6e5a40, obi: 0x30251c, flag: null, horse: false } }, { type: 'samurai', n: 1, o: { name: '菅屋角蔵', kosode: 1, honnoCloth: true, kosodeCol: 0x6a795c, obi: 0x30251c, flag: null, horse: false } }], ODA));
    F.kosho.defMult = 1;
    F.ran = F.kosho.units[0]; F.bo = F.kosho.units[1]; F.riki = F.kosho.units[2];
    // 供のわずかな者（槍と弓。自分の組として付いて来る）
    rt.makeSquad({ x: L_START.x - 2, z: L_START.z + 4 }, Math.PI / 2, [{ kind: 'spear', n: 12 }, { kind: 'bow', n: 8 }]);
    F.ehon = camp(rt, { x: -195, z: 140, facing: Math.PI * 0.75, team: 1, faction: 'akechi', mon: 'akechi', general: { name: '明智光秀', haori: 0 }, guard: 15, reserve: 0, runTo: { x: -215, z: 150 } });
    if (F.ehon?.general?.mounted) rt.army.setMounted(F.ehon.general, false);
    // 信長で遊ぶ時も、光秀と旗本は寺へ斬り込まず後方の本陣に留まる。
    if (F.ehon.general) F.ehon.general._crouch = true;
    for (const g of [F.ehon.general?.group, F.ehon.guard]) if (g) { g.noAI = true; g.order = 'hold'; g.aggro = 3; g.seekRange = 4; g.noPursue = true; }
    applyLook(rt, HONNO_DAWN); honnoPreDawn(rt);
    W.timeKey = 'morning'; // 明け方の薄明を保ち、共通の夕暮れ・夜の遠景制限に入れない。
    // 寝入っていたところを急襲された信長：具足を着ける間が無い。小袖（肌着）のまま、兜も羽織も無しで戦い出す
    // （applyLord が戦の始めに具足一式を着せるので、その後の最初のコマで剥ぐ。rishi の段で簡単な羽織だけ足す）
    // 写真で見返すと、肌着のはずの信長がいつもの旗指物を背負ったままだった（直す：寝入りを襲われた体では指物を立てる間が無い）
    rt.after(0, () => { const u = rt.player.u; u.look = { ...u.look, kosode: 1, honnoCloth: true, sohei: 1, soheiV: null, kosodeCol: 0xebe5d6, armor: 0xcfc4a8, lace: 0x8a7a5a, hat: 'none', haori: 0, menpo: 0, horo: 0, sode: false, trim: 0, real: 0, flag: null, pole: false, left: null }; });
    rt.setPhase('brief');
    rt.obj('main', '何事か、確かめよ', 'main', true);
    rt.after(1.8, () => { if (F.lstep === 0 && !F.ending && !rt.over) {
      rt.army.play('volley', { x: HONNO.x + 26, z: HONNO.z }, 0.8);
      rt.objProgress('main', '表から鉄砲の斉射。寺の外が騒がしい');
    } });
    rt.after(3, () => rt.army.play('eshout', { x: HONNO.x + 24, z: HONNO.z }, 1.6));
    // 銃声、敵の名、下知を順に聞かせる。同時に三つの台詞を積まない。
    const at = (s, f) => rt.after(s, () => { if (F.lstep === 0 && !F.ending && !rt.over) f(); });
    at(3.6, () => honnoSay(rt, '織田信長', '……下々の喧嘩か。是は謀叛か。如何なる者の企てぞ', 2.2));
    at(6.2, () => honnoSay(rt, '森蘭丸', '上様！　明智が者と見え申し候！', 3));
    at(9.5, () => honnoSay(rt, '織田信長', '是非に及ばず。……弓を持て', 2.5));
    at(12.5, () => this.lordDefend(rt));
  },

  // ① 弓と槍で表門を防ぐ
  lordDefend(rt) {
    const F = rt.flags;
    if (F.lstep >= 1) return;
    F.lstep = 1; F.stepT = rt.t;
    rt.setPhase('defend');
    sfx('bellRapid', 0.5);
    rt.banner('明智光秀、謀反', '桔梗の旗が本能寺を囲む');
    honnoWallFlags(rt);
    rt.obj('main', '表門の内で、弓と槍を取り、寄せる明智勢を防ぐ', 'main', true);
    rt.marker('gE', { x: HONNO_GATE.x, z: HONNO_GATE.z }, '表門', { h: 3 });
    rt.army.playFar('sig_kakari', HONNO_GATE, 0.8);
    rt.objProgress('main', '門外の法螺貝と陣太鼓の早打ち＝明智勢の突撃。門の内で防げ');
    honnoSay(rt, '森蘭丸', '敵の陣太鼓じゃ！　弓は門の内、槍は門の脇で迎えよ！', 3.5);
    const E = (dx, dz) => ({ x: HONNO_GATE.x + 16 + dx, z: HONNO_GATE.z + dz });
    rt.after(3, () => this.lordWave(rt, '明智の先手', E(0, -4), F.gE, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 14 }]));
    rt.after(10, () => this.lordWave(rt, '築地の外の鉄砲', E(-4, 9), null, [{ type: 'gun', n: 5 }, { type: 'bow', n: 3 }], { order: 'hold', aggro: 26 }));
    rt.after(22, () => this.lordWave(rt, '明智の二の手', E(4, 4), F.gE, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 14 }, { type: 'gun', n: 2 }]));
    rt.after(34, () => { this.lordWave(rt, '裏門へ回った明智勢', { x: GATE_N.x + 6, z: GATE_N.z - 14 }, F.gN, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 12 }]); honnoSay(rt, '小姓', '裏門にも寄せてまいりました！', 3); rt.marker('gN', { x: GATE_N.x, z: GATE_N.z }, '北の脇門', { h: 3 }); });
    rt.after(48, () => this.lordWave(rt, '明智の三の手', E(0, 0), F.gE, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 16 }]));
    // 門が持つ間も、明智勢は切れ目なく寄せる（大きな波）
    rt.after(66, () => { if (F.lstep === 1) { this.lordWave(rt, '明智の四の手', E(2, -6), F.gE, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 14 }, { type: 'gun', n: 3 }]); honnoSay(rt, '森蘭丸', '通りは桔梗の旗ばかりじゃ！　矢を惜しむな！', 3); } });
    rt.after(84, () => { if (F.lstep === 1) this.lordWave(rt, '築地を越えようとする明智勢', { x: HONNO.x + HONNO.h + 6, z: HONNO.z + 12 }, null, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }], { order: 'hold', aggro: 20 }); });
    rt.after(100, () => { if (F.lstep === 1) this.lordWave(rt, '明智の五の手', E(0, 4), F.gE, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 16 }]); });
    rt.after(122, () => { if (F.lstep === 1) { this.lordWave(rt, '明智の大手', E(-2, 0), F.gE, [{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 16 }]); honnoSay(rt, '小姓', '門の閂が、もう持ちませぬ！', 3); } });
  },
  // 明智の一隊（門があれば門を打ち、無ければ寺の内へ討ち入る）
  lordWave(rt, name, at, gate, list, o = {}) {
    const F = rt.flags;
    if (F.ending) return null;
    if (gate && !gate.alive) gate = null;
    if (!gate && o.order !== 'hold' && F.gE?.alive) gate = F.gE;
    let entry = gate === F.gN ? [[GATE_N.x, GATE_N.z - 8], [GATE_N.x, GATE_N.z + 4]] : [[HONNO_GATE.x + 8, HONNO_GATE.z], [HONNO_GATE.x - 4, HONNO_GATE.z]];
    if (!gate && o.order !== 'hold') entry = [...entry, ...MOVES.niwa.pts];
    if (o.order === 'hold') entry = [[at.x, at.z]];
    return akechi(rt, name, entry, list, { gate, hold: o.order === 'hold', aggro: o.aggro });
  },
  lordGateDown(rt, gate) {
    const F = rt.flags;
    if (gate.downDone) return;
    gate.downDone = true;
    if (gate.alive) { gate.hp = 0; gate.alive = false; rt.army.structFall(gate); }
    rt.unmark(gate === F.gE ? 'gE' : 'gN');
    rt.banner(`${gate.name}、破らる`, gate === F.gE ? '明智勢が境内へなだれ込む' : '裏からも明智勢が入ってくる');
    for (const g of F.foes) if (g.gate === gate) { g.order = 'path'; g.path = g.entryPath; g.pathIdx = entryIdx(rt, g); g.gate = null; g.assault = null; }
    if (gate === F.gE) this.lordCourt(rt);
  },
  // 判断②：表門が破られた。自ら槍を取るか、すぐ奥へ下がるか
  lordCourt(rt) {
    const F = rt.flags;
    if (F.lstep >= 1.5) return;
    F.lstep = 1.5; F.stepT = rt.t;
    rt.obj('main', '奥へ退くか、境内で押し返すか決めよ', 'main', true);
    honnoSay(rt, '森蘭丸', '上様、表門が破られました！　奥へお下がりを！', 3);
    rt.choose('表門が破られた。どうする？', [
      { label: '自ら槍を取り、境内で明智勢を押し返す', note: '供の者が奮い立つ。ただ、手傷を負うおそれ' },
      { label: '蘭丸らに任せ、すぐに奥へ下がる', note: '火を放つ支度が早くできる。ただ、小姓衆が削られる' },
    ], (i) => {
      if (i === 1) {
        this.lordBack(rt);
        return;
      }
      F.court = rt.t;
      honnoSay(rt, '織田信長', '槍を持て！　……蘭丸、そばの者も槍を持て', 3);
      rt.obj('main', '境内で、表門から入った明智勢を味方と押し返す', 'main', true);
      rt.marker('court', { x: HONNO.x + 8, z: HONNO.z - 2 }, '境内', { h: 2 });
      for (const g of rt.squadGroups) { g.order = 'hold'; g.anchor = { x: HONNO.x + 6, z: HONNO.z - 12 }; g.aggro = 10; }
      this.lordWave(rt, '境内へなだれ込む明智勢', { x: HONNO_GATE.x + 10, z: HONNO_GATE.z + 4 }, null, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }]);
      rt.after(28, () => { if (F.lstep === 1.5) { this.lordWave(rt, '門から続く明智の新手', { x: HONNO_GATE.x + 12, z: HONNO_GATE.z - 4 }, null, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }]); honnoSay(rt, '小姓', '新手が門から！　上様、もう十分にございます！', 3); } });
    }, 16);
  },

  // ② 奥へ下がる
  lordBack(rt) {
    const F = rt.flags;
    if (F.lstep >= 2) return;
    if (F.court) { rt.unmark('court'); if (!F.ending && (F.courtSupport || 0) >= 8) rt.award((t) => t.side.push('自ら槍を取り、境内で明智勢を押し返した'), '自ら槍を振るった'); }
    F.lstep = 2; F.stepT = rt.t;
    rt.setPhase('back');
    honnoSay(rt, '森蘭丸', '退き太鼓じゃ！　上様、我らが防ぐ間に奥へお下がりを！', 3.5);
    rt.army.playFar('sig_nobiki', PT.hikae, 0.7);
    rt.obj('main', '御殿の裏の奥の印まで、信長と退く', 'main', true);
    rt.objProgress('main', '守り手の法螺貝と間を空けた二つ打ち＝退け。奥の印へ');
    rt.marker('oku', OKU, '奥', { h: 2 });
    rt.zone('oku', OKU.x, OKU.z, 3.6);
    // 蘭丸らは御殿の前で踏みとどまる
    F.kosho.anchor = { x: PT.hikae.x + 3, z: PT.hikae.z }; F.kosho.aggro = 14; F.koshoStay = Infinity;
    if (K1227KI) { F.kosho.order = 'hold'; F.kosho.interiorHold = true; F.kosho.focus = null; }
    // 供の者は御殿の北の庭で踏みとどまる（狭い奥へ皆で押し込むと、火を放つ所まで行けない）
    for (const g of rt.squadGroups) { g.order = 'hold'; g.anchor = { x: -52, z: 77.5 }; g.facing = Math.PI / 2; g.dest = null; }
    // 境内の明智勢は、蘭丸らに阻まれてしばし足が止まる

    rt.after(14, () => this.lordWave(rt, '境内へ討ち入る明智勢', { x: HONNO_GATE.x + 14, z: HONNO_GATE.z }, null, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 12 }]));
    F.moreT = rt.t + 26;
  },
  // ②' 御殿の縁で、斎藤利三の手を防ぐ（明智の大きな波。蘭丸らと並んで、火を放つ間を稼ぐ）
  lordRishi(rt) {
    const F = rt.flags;
    if (F.lstep >= 2.5) return;
    F.lstep = 2.5; F.stepT = rt.t; F.moreT = rt.t + 999;
    rt.setPhase('rishi');
    rt.unmark('oku'); rt.unzone('oku');
    rt.army.playFar('sig_kakari', { x: -44, z: 88 }, 0.8);
    rt.banner('御殿へ寄せる明智勢', '廊下の口で寄せ手を討て');
    honnoSay(rt, '森蘭丸', '敵の陣太鼓！　廊下に明智の新手じゃ！　奥へ通すな！', 3.5);
    honnoSay(rt, '織田信長', '火の支度を守る。廊下へ向き、ここで防げ', 3.5);
    rt.obj('main', '御殿の口の輪の内で、明智勢を防ぐ', 'main', true);
    rt.objProgress('main', '敵の突撃だ。廊下の口で寄せ手を討て');
    rt.marker('rishi', PT.kyoshitsu, '供と守る御殿の口', {}); rt.zone('rishi', PT.kyoshitsu.x, PT.kyoshitsu.z, 12);
    F.kosho.anchor = { ...PT.kyoshitsu }; F.kosho.aggro = 14; F.koshoStay = Infinity;
    if (K1227KI) { F.kosho.order = 'hold'; F.kosho.interiorHold = true; F.kosho.focus = null; }
    for (const g of rt.squadGroups) { g.order = 'hold'; g.anchor = { x: -61, z: 89 }; g.aggro = 12; g.dest = null; }

    // 先手の名や本人の突入位置は確定できないため、無名の寄せとする。
    const g = this.lordWave(rt, '御殿へ寄せる明智勢', { x: HONNO.x + 12, z: HONNO.z - 13 }, null,
      [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 7 }], { dmgMult: 0.5 });
    if (g) F.rishi = g;
    rt.after(34, () => { if (F.lstep === 2.5) { this.lordWave(rt, '明智の新手', { x: HONNO.x + 12, z: HONNO.z + 8 }, null, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }], { dmgMult: 0.5 }); honnoSay(rt, '小姓', '南の縁からも敵が来るぞ！', 3); } });
    rt.after(72, () => { if (F.lstep === 2.5) { this.lordWave(rt, '御殿の縁へ回る明智勢', { x: HONNO.x + 10, z: HONNO.z - 14 }, null, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }], { dmgMult: 0.5 }); honnoSay(rt, '森蘭丸', 'もう少しにござる！　持ちこたえよ！', 3); } });
    rt.bark('御殿の縁で踏みとどまれ。しのげば、火を放つ支度が整う');
  },
  // ③ 御殿に火を放つ
  lordFireStep(rt) {
    const F = rt.flags;
    if (F.lstep >= 3) return;
    F.lstep = 3; F.stepT = rt.t;
    rt.setPhase('fire');
    rt.unmark('oku'); rt.unzone('oku'); rt.unmark('rishi'); rt.unzone('rishi');
    rt.marker('fire', OKU, '御殿に火を放つ', { h: 2 });
    honnoSay(rt, '織田信長', '……女どもは苦しからず、急ぎ罷り出よ。蘭丸、奥へ退く', 3.5);
    rt.obj('main', '御殿に火を放て', 'main', true);
    rt.addInteract('fire', { x: OKU.x, z: OKU.z }, '御殿に火を放つ', () => this.lordBurn(rt), { r: 5.5, hold: 1.2, prio: 6 });
    // 小姓は持ち場を守り、敵の強さや士気は変えない。
    F.moreT = rt.t + 22;
    rt.bark('奥の印のそばで長押しすると、御殿に火を放つ');   // 奥は供の者で混み合うので、少し離れていても火を放てる
  },
  lordBurn(rt) {
    const F = rt.flags;
    if (F.burnT || F.ending || rt.over || !rt.player.u.alive || F.lstep !== 3) return;
    F.burnT = rt.t;
    rt.uninteract('fire'); rt.unmark('fire');
    battleEvent(rt, EVENT_FIRE_START, OKU, F.kosho, 0, true, '御殿から火の手が上がった');
    // 御殿（本堂）に火がかかる。周りの棟へは makeTempleFire が少しずつ燃え移らせる（一度に伽藍を燃やさない）
    F.fire.ignite('goten', '御殿の火');
    rt.banner('本能寺、炎上', '御殿から火の手が上がった');
    sfx('kane', 0.5);
    rt.award((t) => t.side.push('御殿に火を放った'), '御殿に火を放った');
    this.lordEnd(rt, 'fire');
  },
  // 史実どおりの最期（討たれた・炎に呑まれた）
  lordEnd(rt, how) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end'); rt.objRemove('escort');
    const me = rt.player.u;
    me.hp = 0; me.alive = false; me.fall = 1; me.deadT = 0;
    rt.tracker.main = false; // 自害は軍事的な勝利にはしない。
    rt.banner('是非に及ばず', how === 'fire' ? '炎が御殿を包んだ' : '織田信長、本能寺に死す');
    honnoSay(rt, '', how === 'fire' ? '――信長は奥の間に入り、火の中で自害したと伝わる。享年四十九' : '――明智勢を防ぎきれず、信長は倒れた', 5);
    rt.after(5, () => honnoSay(rt, '', '――遺体は見つからなかった。十一日後、羽柴秀吉が山崎で明智光秀を破る', 5));
    rt.finish({ down: true }, 10);
  },

  lordTick(rt, dt) {
    const F = rt.flags;
    if (!rt.player.u.alive) return;
    for (let i = rt.markers.length - 1; i >= 0; i--) { const m = rt.markers[i]; if (m.group && gone(m.group)) rt.unmark(m.id); }
    if (F.fire) F.fire.tick(dt);
    if (F.T) {
      teraTick(rt, F.T, dt);
      if (!rt.player.u.alive || rt.player.u.hp <= 0) { this.lordDown(rt); return; }
      if (rt.player.u.strikeT > 0.12 && !F.brkHit) { F.brkHit = true; breakNear(rt, F.T, rt.player.u.pos.x, rt.player.u.pos.z, 1.6, 1); }
      if (!(rt.player.u.strikeT > 0.12)) F.brkHit = false;
    }
    for (const g of F.foes || []) if (g.gate && !g.gate.alive && !gone(g)) { g.order = 'path'; g.path = g.entryPath; g.pathIdx = entryIdx(rt, g); g.gate = null; g.assault = null; }
    if (F.ending) return;
    const u = rt.player.u, p = u.pos;
    // 小姓衆は自分のそばに付く（奥へ下がる間は、蘭丸らが御殿の前で踏みとどまる）
    if (!gone(F.kosho) && !(F.koshoStay > rt.t)) { F.kosho.order = 'hold'; F.kosho.anchor.x = p.x - Math.sin(u.heading || 0) * 2.5; F.kosho.anchor.z = p.z - Math.cos(u.heading || 0) * 2.5; }
    if (F.ran && !F.ran.alive && !F.ranDead) { F.ranDead = true; honnoSay(rt, '小姓', '蘭丸様、討死……！', 3); }
    if (F.lstep === 1) {
      const t = rt.t - F.stepT;

      rt.objProgress('main', '表門の内で迎え撃て。火の手に気をつけよ');
      if (!F.gE.alive) this.lordGateDown(rt, F.gE);
      else if (t >= 90) {
        F.fire.ignite('soboN', '出火の原因は不明'); gateBlaze(rt);
        // 火と寄せで門も崩れる。後続を閉じた門の外に残さない。
        F.gE.hp = 0; F.gE.alive = false; F.gE.downDone = true; rt.army.structFall(F.gE);
        rt.unmark('gE');
        rt.banner('火と寄せ手で表門が崩れる', '御殿へ退いて迎え撃て');
        this.lordBack(rt);
      }
    }
    if (F.lstep === 1.5 && F.court) {
      if (Math.hypot(p.x - HONNO.x - 8, p.z - HONNO.z + 2) < 14 && !gone(F.kosho)) F.courtSupport = (F.courtSupport || 0) + dt;
      const left = Math.max(0, 45 - (rt.t - F.court));
      rt.objProgress('main', /[?&]k1211hn=0(&|$)/.test(globalThis.location?.search || '') ? '門の内で寄せを受けよ。奥へ退く合図を待て' : `門の内で寄せを受けよ。あと${Math.ceil(left)}秒`);   // 12/11 クラウド（kaito_play_1211 の7）：待ての字でなく守る残りの秒を
      if (left <= 0) this.lordBack(rt);
    }
    if (F.gN.alive === false && !F.gNDown) { F.gNDown = true; if (F.lstep < 4) this.lordGateDown(rt, F.gN); }
    else if (F.gN.alive === false) F.gNDown = true;
    if (F.lstep === 2) {
      const d = Math.hypot(p.x - OKU.x, p.z - OKU.z);
      rt.objProgress('main', `奥まで ${Math.max(0, Math.round(d))}歩`);
      if (d < 6) this.lordRishi(rt);
    }
    if (F.lstep === 2.5) {
      const atMouth = Math.hypot(p.x - PT.kyoshitsu.x, p.z - PT.kyoshitsu.z) < 12;
      // 供が倒れても、本人が口を守れば火を放つ段へ進める。
      if (atMouth) F.rishiSupport = (F.rishiSupport || 0) + dt;
      const left = Math.max(0, 90 - (rt.t - F.stepT));
      const holdLeft = Math.max(0, Math.ceil(45 - (F.rishiSupport || 0)));
      rt.objProgress('main', !atMouth ? '御殿の口の輪へ戻れ。離れた間は守りに数えぬ'
        : holdLeft > 0 ? `廊下へ向いて防げ。守りの務めはあと${holdLeft}秒`
        : `口を守り続けよ。火の支度はあと${Math.ceil(left)}秒`);
      if (left <= 0 && (F.rishiSupport || 0) >= 45) this.lordFireStep(rt);
    }
    if (F.lstep === 3 && rt.t - F.stepT > 28 && Math.hypot(p.x - OKU.x, p.z - OKU.z) < 6) { honnoSay(rt, '小姓', '火は我らが！　……上様、お早く！', 3); this.lordBurn(rt); }
    // 新手（境内へ討ち入る）
    if (F.lstep >= 2 && F.lstep < 3 && F.moreT && rt.t > F.moreT) {
      F.moreT = rt.t + 18;
      const n = 10;
      const g = this.lordWave(rt, '境内へ討ち入る明智勢', { x: HONNO_GATE.x + 14, z: HONNO_GATE.z + (Math.random() - 0.5) * 10 }, null, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n }], { dmgMult: F.lstep >= 4 ? 0.85 : 0.72 });
    }
  },
});
honnoji.lordDown = (rt) => honnoji.lordEnd(rt, 'down');

// 信長の自動操作も表門から奥へ退く。落ちのびる分岐はない。
const LORD_BOT_GATE = [[-52, 82.2], [-52, 80], [-52, 77.5], ...KAIRO_CORNER, [-45, 64], [-44.6, 54], [-37, 50]];
const LORD_BOT_OKU = [...MOVES.urate.pts, [OKU.x, OKU.z]];
function lordBot(b, inp, goTo, patientStrike) {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyE');
  inp.guardHold = false;
  if (!u.alive || F.ending) return;
  const fight = (r) => {
    const e = b.army.nearestEnemy(u, r, (o) => !o.fleeing && !o.noTarget && !o.invuln && !o.isStruct &&
      !o.woundOut && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos));
    if (!e) return false;
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    const reach = p.weapon === 'sword' ? 1.7 : 2.6;
    goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85);
    if (d <= reach) p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    patientStrike(p, inp, e, d);
    return true;
  };
  const follow = (key, pts) => {
    if (b.botPath !== key) { b.botPath = key; b.botWp = 0; }
    const w = pts[Math.min(b.botWp, pts.length - 1)];
    if (Math.hypot(w[0] - u.pos.x, w[1] - u.pos.z) < 2.2 && b.botWp < pts.length - 1) b.botWp++;
    goTo(p, inp, w[0], w[1], 1);
  };
  const step = F.lstep || 0;
  if (step < 2) { if (fight(4)) return; follow('gate', LORD_BOT_GATE); return; }   // 御殿の北を回って表門の内へ
  if (step === 2) { if (fight(1.8)) return; follow('oku', LORD_BOT_OKU); return; }
  if (step === 2.5) { if (fight(2.6)) return; goTo(p, inp, OKU.x + 1, OKU.z - 5, 1.5); return; }   // 小姓衆の後ろで構え、寄ってきた者とだけ斬り合う
  if (step === 3) { const it = b.nearestInteract(); if (!it || it.id !== 'fire') { goTo(p, inp, OKU.x, OKU.z, 1); return; } inp.k.add('KeyE'); return; }   // 斬りかかられても、火を放つ手は止めない

}

// 両軍の総勢（京にいた織田の者 千五百ほど。明智 一万三千ほど。数には諸説ある）
// 11/18 K380 段1〜3（要件書 13・15「人数そのものが時計」）：寺の中の味方は討死の数だけでは百から三十ほどしか減らず、
//   奥の間でもまだ七十余りと出ていた。段（F.hp）ごとに目当ての数を置き、そこへ一人ずつ（一秒ほどに一人）減らす。
//   門の段 80 → 門が破れて 60 → 縁 42 → 回廊 30 → 奥 18 → 最後 8。討たれた数がそれより多ければそちらを出す（hud の liveForce が見える兵の数より下げない）
const HONNO_CLOCK = [100, 100, 96, 80, 60, 42, 30, 18, 8];
function honnoClock(rt) {
  const F = rt.flags, tgt = HONNO_CLOCK[Math.min(8, F.hp | 0)] ?? 100;
  if (F.kinjuShown == null) { F.kinjuShown = 100; F.kinjuT = rt.t; }
  const gap = F.kinjuShown - tgt;
  if (gap <= 0) { F.kinjuT = rt.t; return F.kinjuShown; }
  const every = Math.max(0.35, 1.1 - gap * 0.03);   // 離れているほど少し早く。まとめて消さない
  while (F.kinjuShown > tgt && rt.t - F.kinjuT >= every) { F.kinjuShown--; F.kinjuT += every; }
  return F.kinjuShown;
}
// 11/19 K380 段1〜3 の残り（要件書15「門・厩の一般近習 → 庭の小姓衆 → 回廊の森兄弟の一部 → 蘭丸と数名と主人公」）：
//   人数の時計（honnoClock）が下がっても寺に立つ味方が多いと、hud は見える兵より下げず数が止まっていた。
//   立つ味方が時計より五人より多ければ、二秒に一人、名の無い近習・中間から先に、次に名の無い小姓、最後に名のある小姓（蘭丸は除く）を討たせる。
//   明智の者と斬り合っている者を、その者の手で討たせる。斬り合っていなければ本人から十六歩より遠い者だけ（目の前で急に倒さない）。
//   本人の組・上様・蘭丸は数えるが討たせない。奥の段でも六人は残す。
function honnoToll(rt) {
  const F = rt.flags, p = rt.player.u.pos;
  if (rt.t < (F.tollAt || 0)) return;
  // 11/20 クラウドし（K429）：数の札は本物の兵の数（honnoji.force）。時計（百人の割合）を初めの本物の数に掛けた所まで、本物の味方を減らす
  const shown = Math.round((F.kinjuShown ?? 100) * (F.allyLive0 || 100) / 100);
  let alive = 0, best = null, bestScore = -Infinity, bestFoe = null;
  for (const u of rt.army.units) {
    if (!u.alive || u.team !== 0 || u.isPlayer || u.isStruct || u.civ || u.noTarget || u.gone || u.dying) continue;
    alive++;
    if (u === F.nb || u === F.ran || u.group?.isPlayerSquad || u.type === 'busho' || /^森(坊|力)丸$/.test(u.name || '')) continue;   // 11/19 クラウドわ：森兄弟は回廊の段（力丸）と最後（坊丸）で台本どおりに
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    const t = u.target?.alive && u.target.team !== 0 && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3.5 ? u.target : null;
    if (!t && d < 16) continue;
    const tier = u.group === F.kosho ? (u.name ? 0 : 1) : 2;
    const score = tier * 100 + (t ? 50 : 0) + Math.min(d, 40);   // 11/20 クラウドし（K429）：斬り合う者を先に。奥の持ち場（御殿・勝手口）で上様を待つ供を遠いからと先に倒さない
    if (score > bestScore) { bestScore = score; best = u; bestFoe = t; }
  }
  if (!best || alive <= Math.max(6, shown)) return;
  F.tollAt = rt.t + Math.max(0.7, 2 - (alive - shown) * 0.1);
  rt.army.kill(best, bestFoe);
}
// 11/20 クラウドし（K429 kaito「味方の数（40何人）と見える兵が合わない。数も減らない。数字＝本物の兵にし、各所で上様を守らせる」）：
//   寺の中の味方の数は、百人からの時計（honnoClock）を出していたので、本物の味方が六十余りの時に八十・九十六と出ていた。
//   味方の数は、いま寺に立つ本物の味方（本人を除く）を数えて出す。満ちは戦の間に見た一番多い数。時計は honnoToll が本物を減らす目当てにだけ使う。
function honnoAllyLive(rt) {
  let n = 0;
  for (const u of rt.army.units) {
    if (!u.alive || u.team !== 0 || u.isPlayer || u.isStruct || u.civ || u.group?.civ || u.gone || u.dying || (u.noTarget && !u.name) || u.type === 'dummy' || u.type === 'porter') continue;
    n++;
  }
  return n;
}
// 12/10 クラウドわ（おかしい所 792「660→681秒 味方の数が4人から497人に急に増える。場所が変わった事が分からない」）：
//   二条の守り五百は寺の供の生き残りではなく、信忠の手に加わった数。暗転の間に一度で五百へ飛ばさず、御所が見えてから
//   寺から落ちた数（F.allyLast）から六秒かけて数え上げ、棒が伸びて「信忠の手に加わった」と絵で分かるようにする（?k792=0 で前）
const K792 = !/[?&]k792=0(&|$)/.test(globalThis.location?.search || '');
const K1212NL = !/[?&]k1212nl=0(&|$)/.test(globalThis.location?.search || '');   // ?k1212nl=0 で前（信忠の手の名のある四人を温めない）
honnoji.force = (rt) => {
  const F = rt.flags, n = !rt.G.lord && F.step >= 3;
  if (n) {
    const full = Math.max(0, 500 - (F.lostA3 || 0));
    let a = full;
    if (K792 && Number.isFinite(F.nijoT)) {
      const k = Math.min(1, Math.max(0, (rt.t - F.nijoT - 1.2) / 6));
      a = Math.min(full, Math.round((F.allyLast || 0) + (full - (F.allyLast || 0)) * k * k * (3 - 2 * k)));
      if (k < 1) F.forceShowUntil = Math.max(F.forceShowUntil || 0, rt.t + 3);
    }
    return { a, a0: 500, b: Math.max(0, 13000 - (F.lostB || 0)), b0: 13000 };
  }
  honnoClock(rt);
  const a = honnoAllyLive(rt);
  F.allyLast = a;
  F.allyLive0 = Math.max(F.allyLive0 || 0, a);
  // 1/2 kaito2：寺の中の味方は本物を数えた値（K429「数字＝本物の兵」）。HUD の「初めに見た数が上限・20 人以下の増えは足さない」（hud_army.js utareta）を通すと、
  //   前夜の置き直しの途中の 50・47 が天井になり、本物 60 でも札が動かなかった。味方だけ「本物」の印を付けて上限を通さない。?k0102kz=0 で前
  return { a, a0: F.allyLive0 || a, b: Math.max(0, 13000 - (F.lostB || 0)), b0: 13000, casualtiesCounted: true, honmonoA: !/[?&]k0102kz=0(&|$)/.test(globalThis.location?.search || '') };
};
honnoji.sides = { a: { name: '織田軍', mon: 'oda' }, b: { name: '明智軍', mon: 'akechi' } };
// 12/12 クラウド本能寺の持ち主（引っかかりゼロ）：門の段で出る名のある将（馬の秀満・徒の作兵衛）の形を支度の内に温めて取り置く
//   （army_reserve.js warmNamedLater・def.namedLater）。姿の鍵は出る時と同じ（明智の黒い具足 AKECHI・家 akechi）。?apx nof41busho で前
honnoji.namedLater = [
  { faction: 'akechi', type: 'busho', o: { ...AKECHI, name: '明智秀満', horse: true, hat: 'kabuto_m', invuln: true, mustLive: true } },
  { faction: 'akechi', type: 'busho', o: { ...AKECHI, name: '安田作兵衛', horse: false, hat: 'kabuto_m', invuln: true, mustLive: true } },
];
// 史実でこの戦にいた名のある武将（battle.js の placeFamous が、その家の隊に加える。敵は名乗り、討てば手柄）
honnoji.famous = [];
// 12/12 クラウド 本能寺の持ち主（全アカウント最優先・重さ）：門の段の明智秀満（馬つき・26ms）と、表門が破れた後の一門衆三将（明智光忠 29・藤田伝五 15・溝尾茂朝 27ms）の
//   一人目の形づくり（named_kacchu の具足・馬の形）を、支度で温めて取り置く（army_reserve.js warmNamedLater・def.namedLater）。姿・数・強さ・出る刻は同じ。?apx nof41busho で前
honnoji.namedLater = [
  { type: 'busho', faction: 'akechi', o: { name: '明智秀満', horse: true, hat: 'kabuto_m', invuln: true, mustLive: true } },
  ...['明智光忠', '藤田伝五', '溝尾茂朝'].map((name) => ({ type: 'busho', faction: 'akechi', o: { name, invuln: true, flag: 'akechi', horse: true } })),   // 門の外の通り＝塀の外なので出る時は addUnit が馬に乗せる（autoHorse）。見本も馬ごと
  // 12/12 21 UTC クラウド本能寺の持ち主（重さ）：二条へ移った直後（幕が開く間）に『織田信忠の手』の名のある四人の具足の形（namedArmorGeometry）を
  //   一人ずつ作り、一コマ 44〜141ms が続いた（_f19 の写し 805.0〜805.2秒・CPU の標本で namedArmorGeometry 71ms）→支度で温める（姿・数・出る刻は同じ）
  ...(K1212NL ? [
    { type: 'busho', team: 0, faction: 'oda', o: { ...ODA, name: '織田信忠', hat: 'kabuto_m', haori: 0, horse: false } },
    ...[['村井貞勝', 'kabuto_w'], ['斎藤利治', 'kabuto_m'], ['菅屋長頼', 'kabuto_w']].map(([name, hat]) => ({ type: 'samurai', team: 0, faction: 'oda', o: { ...ODA, name, hat, horse: false } })),
  ] : []),
];
honnoji.namedKeepMax = K1212NL ? 8 : 4;   // 明智の四将の取り置きを外さない（五人以上は温めるだけになるので上限を八に）
// 軍議の図（K327・docs/fujin/honnoji.md の表どおり）：寺を四方から囲む明智の五手と、二条御所へ向かう光忠。
// 寺の内の信長と小姓衆・厩の中間衆、二条御所の信忠と村井貞勝。北は -z・東は +x（二条御所が寺の北東）。持ち場は推定
honnoji.introFujin = [
  { team: 1, name: '明智光秀', x: (TERA.x0 + TERA.x1) / 2, z: TERA.z1 + 50, men: 3000 },
  { team: 1, name: '明智秀満', x: GATES.main.x + 30, z: GATES.main.z, men: 3000 },
  { team: 1, name: '斎藤利三', x: (TERA.x0 + TERA.x1) / 2, z: TERA.z0 - 30, men: 3000 },
  { team: 1, name: '藤田伝五', x: TERA.x0 - 26, z: 30, men: 1000 },
  { team: 1, name: '溝尾茂朝', x: GATES.ura.x - 26, z: GATES.ura.z + 8, men: 1000 },
  { team: 1, name: '明智光忠', x: NIJO.x - 40, z: NIJO.z - 4, men: 2000 },
  { team: 0, name: '織田信長', x: -58, z: 60, men: 60 },
  { team: 0, name: '森蘭丸', x: -42, z: 50, men: 30 },
  { team: 0, name: '矢代勝介', x: -60, z: 90, men: 10 },
  { team: 0, name: '織田信忠', x: NIJO.x + 4, z: NIJO.z, men: 1000 },
  { team: 0, name: '村井貞勝', x: NIJO_GATE.x + 4, z: NIJO_GATE.z + 6, men: 300 },
];
// 11/9 二巡（徳川D）：命懸けの戦場（lethal.js）と、この戦の怖さ（囲まれた寺の内・逃げ場の無い炎）
honnoji.lethal = honnoji.lethal ?? true;
honnoji.fearKind = honnoji.fearKind || { kind: '囲まれた寺', note: '四方の門から寄せる一万三千', w: { flank: 1.4, iso: 1.4 }, line: '囲まれたぞ、上様をお守りせよ！' }; // 小姓は設営時に置く。敵将は囲みの後ろで指揮し、寺内の波へ混ぜない。
honnoji.date = (rt) => `天正十年六月二日　${!rt.G.lord && rt.flags.step >= 3 ? '二条の別の守備隊へ・' : ''}夏・${!rt.G.lord && rt.flags.step >= 3 ? '朝' : '明け方'}`;
// 12/08 kaito「本能寺は実際の戦までスキップできるように、スキップボタンで」：前夜・静かな寺・急報の間は右下の一つのボタンで表門の守り（段 gate）の始まりへ。
//   それより後（敵の行軍や出火の時刻）は早送りしない。信長で遊ぶ時は出さない
honnoji.canSkip = (rt) => { const F = rt.flags; return !rt.G.lord && !F.ending && !rt.over && !(F.hp >= 3) && !F.skipWarDone && rt.t > 1 ? '門の戦いへ' : ''; };
honnoji.skip = (rt) => {
  const F = rt.flags;
  if (rt.G.lord || F.ending || rt.over || F.hp >= 3 || F.skipWarDone) return;
  F.skipWar = true;
  if (F.k15stage === 'zenya') { F.nohSkip = null; if (!F.zenyaSkip) { F.zenyaSkip = true; F.zenyaEnd?.(true); } return; }   // 暗転の後、静かな寺の始まりで続きを呼ぶ（shizuka.js）
  F.skipWarDone = true;
  for (const g of F.templeCourtiers || []) { g.order = 'hold'; g.interiorHold = true; g.noAI = true; g.noPursue = true; g.aggro = 6; g.noLone = true; for (const u of g.units) u.noTarget = false; }
  F.shizukaDone = true; F.k15on = false; F.k15stage = null; F.k15at = null; if (F.k22) F.k22 = 'done'; rt.unmark('k15');
  honnoji.p1(rt); honnoji.p2(rt); honnoji.p3(rt);
  teraPlace(rt, PT.gateIn.x - 2, PT.gateIn.z);
};
honnoji.history = '天正十年（1582）六月二日の明け方、中国の毛利攻めに向かうはずだった明智光秀の軍一万三千ほどが、京の本能寺を囲んだ。わずかな供と泊まっていた織田信長は、明智の謀反と知って「是非に及ばず」と言い、自ら弓や槍を取って戦った。傷を負って奥へ入り、火を放って自害したと『信長公記』は伝える。森成利（蘭丸）ら小姓衆も討ち死にした。近くの妙覚寺にいた嫡男の信忠は、村井貞勝らと二条御所（二条新御所）に移り、誠仁親王を御所の外へ移してから戦った。明智勢は隣の近衛前久の屋敷の屋根から鉄砲を撃ちかけ、信忠も自害した。信長の遺体は見つからなかった。十一日後、中国から引き返した羽柴秀吉が山崎の戦いで光秀を破る。この戦の主人公と組頭の甚兵衛は、遊びのための人物である。兵の数には諸説ある。 宣教師ふろいすの『日本史』にも本能寺の変が記されている。ただし本人は京におらず、近くの教会にいたかりおんらの知らせを使った。宣教師の報告では銃声と火の手が教会にも伝わり、信長は背に矢、腕に銃弾を受けたとされる。傷や最期の描写は『信長公記』と異なり、一つの確かな姿とは決められない。教会の細かな位置、建物の形、十字架の置き方は遊びのための推定である。台詞は史料の意味を短く言い直したもので、本文の引用ではない。『武功夜話』は後の時代の作で、成立や内容に疑いがあるため、今回の景色や台詞の根拠には使っていない。 本能寺の供百人ほど、二条の守り五百人ほどは諸説のある目安で、同じ兵の生き残りではない。主人公は門の守りに加わる一人とし、主君の進路を決めたり史料にない使者へ任命されたりしない。信長で遊ぶ時も奥の間の自害で終わる。二条御所への移動は時間と距離を省いた場面転換である。寺域の百二十歩四方と各棟の位置は推定で、実測の復元ではない。発掘では内部を区切る幅四歩以上と約六歩の堀、南側の幅二歩以上の堀が見つかった。外周が堀で囲まれていたとする発掘報告に沿い、外周と内部の堀を別に作っている。天文法華の乱（1536）の後、京の法華の寺は堀・土塁・塀で囲んで要害を兼ねたとされ、北東の櫓、西の区画を分ける内の塀、講堂・方丈・馬舎の位置もその考えに沿った推定である。外周の幅四歩の形、土橋と各門の位置は推定である。襲撃の時刻は『信長公記』の早天と『言経卿記』の卯刻に合わせ、明け方として描いている。天気、空の色、風向、通りの幅と距離は推定である。寺の北に六角通、南に蛸薬師通、東に西洞院通、西に油小路通を置く関係は京都市の本能寺跡の解説による。各備えの兵数と将ごとの細かな持ち場は、家中の組み方と地形から復元した目安で、史料に確かな布陣図が伝わるという意味ではない。';
honnoji.history += '\n当代記は、厩から出た屋代勝介ら中間衆も討死し、信長は女房衆に三度「退け」と言ってから奥へ入り、亡骸は見つからなかったと書く。奈良の多聞院日記は届いた知らせとして、信長父子のほかに小姓衆五、六百が死んだと記す。噂は数が大きくなりやすい（docs/sources/todaiki.md・tamonin_nikki.md）。';   // K323 一次史料の照らし合わせ（docs/sources/）

// 道の点は使い回し、歩くたびに配列を作らない。
// 本堂へ退く時、北（御殿の側）にいれば、燃える回廊（x=-45）を通らず中庭を下る。
const HONDO_BOT_NIWA = [[-52, 77.5], [-52, 75], [-51, 66], [-50, 54], [-50, 51], [-50, 49], [HONDO_IN.x, HONDO_IN.z]];
// 本堂の守り（hp 5）で御殿の中へ押し込まれた時の戻り道：御殿の東の間 → 南の廊下 → 南の口 → 中庭 → 本堂（11/16 クラウドす）
const HONDO_BOT_GOTEN = [[-54, 89], [-54, 85], [-54, 82.2], [-52, 82.2], [-52, 80], ...HONDO_BOT_NIWA];
const HONNO_BOT_PATHS = {
  h8: HONNO_ESCAPE_PATHS.h8,
  h8n: HONNO_ESCAPE_PATHS.h8n,
  h8s: HONNO_ESCAPE_PATHS.h8s,
  d: [[NIJO_GATE.x + 5, NIJO.z - 12], [NIJO.x, NIJO.z - 13], [NIJO_BACK.x, NIJO_BACK.z + 2], ...KYO_PATH],
};

// 素直な遊び手：表門を閉めて守り、本堂で上様と戦い、御殿へ移して守り抜き、裏門から落ちる → 二条御所の門を守り、北の口から落ちる
function honnoRetreatStepAllowed(b, step) {
  const p = b.player, from = p.u.pos;
  return (step.x - from.x) * Math.sin(p.yaw) + (step.z - from.z) * Math.cos(p.yaw) >= -.25 &&
    guardClear(b, step.x, step.z);
}

function honnoRetreatDodgeAllowed(b, step) {
  return guardClear(b, step.x, step.z);
}

// 11/1 点付け（本能寺72：壁・建物が画面をふさぐ）：表庭で門を守る間（異変の後・門を閉める前）、bot が共通の退き癖（survive）で
//   回廊を抜け、本堂の南の白壁と回廊に挟まれた内庭へ下がり、25秒の画面が白壁の大写しになった。命が六割を超える間は表庭で受けて突く
//   （この戦の頭は、門へ走り抜けず馬廻の後ろで届く敵だけを受ける）。遊ぶ人の操作・敵と味方の数は変えない。
const K1219OB = !(typeof location !== 'undefined' && /[?&]k1219ob=0(&|$)/.test(location.search));
Object.defineProperty(honnoji, 'botDefendsFort', { get() {
  const rt = honnoLive, u = rt?.player?.u;
  if (!rt || rt.def !== honnoji || rt.over || !u || rt.G?.lord) return false;
  const F = rt.flags;
  // 12/19 22:15 UTC クラウド本能寺の持ち主（act bot 2036 の任務失敗・2153 の位置の跡）：表庭の段（k15stage omote）で、本人が表門の口の内 (-33,51) に
  //   五十秒立ち止まり（速さ0・共通の退き癖の『避』のまま）、門から入る明智光忠・藤田伝五の供と明智の大手に塀も無い一歩半で斬られ続け、一人も討たず
  //   K780 の見張り（持ち場で一人も討たず）で負けた。門の段と同じく、命が六割を超える間は退き癖を使わず段の頭（k15Bot）で斬り返す。?k1219ob=0 で前
  if (K1219OB && F.k15stage === 'omote' && u.hp > u.maxHp * 0.6) return true;
  return F.hp === 2 && !F.gMain && u.hp > u.maxHp * 0.6;   // 深手（六割を切る）なら共通の退き癖で味方へ下がる
} });
// 11/1 点付け（本能寺：bot が六回に六回倒れた）：共通の既定（player_pressure.js・kaito 11/1 C）は四人が同時に打ち、侍の一太刀で命の六割が減る。
//   表庭の段（異変〜門）は門から押し入る明智勢の只中で、四方の刃を浴びて開戦五十秒で倒れた。本人へ同時に打ち込むのは二人まで
//   （ほかは周りで順を待つ）。寄せてくる数・一太刀の重さ・乱戦の見た目は変えない。
function honnojiAtkMax() { return honnoji.playerAtkMax; }
Object.defineProperty(honnoji, 'playerAtkMax', { configurable: true, get() {
  const rt = honnoLive;
  if (!rt || rt.def !== honnoji || rt.G?.lord) return undefined;
  return 4;   // 11/18 kaito「同時に打ってくる敵の数は今のまま」   // 11/17 kaito（K352）「敵百人に囲まれても打たれない」：同時に打ち込むのを二人から共通の既定の四人へ
} });
// 11/18 K358：④本堂の縁〜⑤本堂の内で深手になると、bot が退く先を探して御殿の奥（-60,85 あたり）まで逃げ、
//   明智勢五十〜七十人を連れて行って一人で囲まれ、上様からも離れた（act bot 9回とも）。この二段の間は上様から十四歩の内でだけ退く。
honnoji.botRetreatStepAllowed = (b, step) => {
  const F = b.flags, nb = F.nb;
  if (b.G?.lord || !(F.hp >= 3 && F.hp <= 5) || !nb?.alive) return true;   // ③表門の段から御殿へ退き、そのまま⑤で離れすぎた回があったので③も
  return Math.hypot(step.x - nb.pos.x, step.z - nb.pos.z) < 14;
};
honnoji.botBrain = (b, inp, { goTo, patientStrike, strikeTarget }) => {
  if (b.G.lord) { lordBot(b, inp, goTo, patientStrike); return; }
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
  if (!u.alive || F.ending) return;
  // 11/18 K365（cloud-06・司令塔の決め (2)）：本堂の共闘（hp5）で三人より多く囲まれたら、上様の後ろ（寄せ手と反対の側・二歩半）へ下がる。
  //   遊ぶ人と同じく、囲まれたまま立ち続けない（全戦共通の act の退く頭はこの戦の頭では効いていなかった）
  // 11/18 cloud-06（kaito「少し軽く」の後も act bot が段4〜5で3回中1〜2回倒れる）：遊ぶ人と同じく、命が半ばを切って手当て（布）が残っていれば、
  //   上様の後ろ六歩（寄せ手と反対）へ退いて布を巻く。敵の数・重さは変えない（試し役の頭だけ）
  // 11/18 夜50-10（act bot 0535 の三回とも段4〜5で倒れた：布を使い切った後、命一割のまま四人の中で突き続けた）：
  //   布が無くても命が三割を切り、八歩の内に敵が二人より多ければ、遊ぶ人と同じく上様の後ろへ下がる（敵の数・重さは変えない・試し役の頭だけ）
  const lowNoCloth = u.hp < u.maxHp * 0.3 && !(p.treatmentLeft > 0 && !p.bandaged);
  if (F.hp >= 4 && F.hp <= 7 && F.nb?.alive && (u.hp < u.maxHp * 0.5 && p.treatmentLeft > 0 && !p.bandaged || lowNoCloth) && !p.mounted) {
    if (p.treatmentReady && !lowNoCloth) { inp.k.add('KeyE'); return; }
    let n = 0, ex = 0, ez = 0;
    for (const o of b.army.units) if (o.alive && o.team !== u.team && !o.fleeing && Math.abs(o.pos.x - u.pos.x) < 8 && Math.abs(o.pos.z - u.pos.z) < 8) { n++; ex += o.pos.x; ez += o.pos.z; }
    const skipLow = lowNoCloth && n < 3;
    const NB = F.nb.pos;
    let bx = NB.x, bz = NB.z;
    if (n) { const cx = ex / n - NB.x, cz = ez / n - NB.z, cl = Math.hypot(cx, cz) || 1; bx = NB.x - cx / cl * 6; bz = NB.z - cz / cl * 6; }
    if (!skipLow && !b.army.wallBetween(NB, -1, { x: bx, y: NB.y, z: bz }) && Math.hypot(bx - u.pos.x, bz - u.pos.z) > 1.2) { inp.guardHold = true; goTo(p, inp, bx, bz, 1); return; }
  }
  if (F.hp === 5 && F.nb?.alive) {
    let n = 0, ex = 0, ez = 0;
    for (const o of b.army.units) if (o.alive && o.team !== u.team && !o.fleeing && Math.abs(o.pos.x - u.pos.x) < 5 && Math.abs(o.pos.z - u.pos.z) < 5 && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 4.5) { n++; ex += o.pos.x; ez += o.pos.z; }
    if (n >= 3) {
      const NB = F.nb.pos, cx = ex / n - NB.x, cz = ez / n - NB.z, cl = Math.hypot(cx, cz) || 1;
      const bx = NB.x - cx / cl * 2.5, bz = NB.z - cz / cl * 2.5;
      if (Math.hypot(bx - u.pos.x, bz - u.pos.z) > 1.5) { inp.guardHold = true; goTo(p, inp, bx, bz, 1); return; }
    }
  }
  // 11/2：二秒半で一歩も進めていないか（道を塞ぐ兵・選んだ戸口の前で止まる時の手当てに使う）
  if (!(b.t - (b.prgT ?? -9) <= 2.5)) { b.noProg = Math.hypot(u.pos.x - (b.prgX ?? 1e9), u.pos.z - (b.prgZ ?? 1e9)) < 0.8; b.prgT = b.t; b.prgX = u.pos.x; b.prgZ = u.pos.z; if (b.noProg && b.door) { b.badDoor = b.door; b.badDoorT = b.t + 6; } }

  // 行き先が壁の向こうにしか無い時（押されて堂の外へ出た等）は、見える堂・御殿の口のうち、行き先へ近い口を先に通る。
  // 半秒に一度だけ調べる。
  const goVia = (x, z, stop) => {
    // 火の入った広間の中へは行き先を置かない。上様や敵が広間の際にいても、控えの間の側で待つ。
    const HZ = F.heatZone;
    if (HZ && x > HZ.x0 - 0.8 && x < HZ.x1 && z > HZ.z0 && z < HZ.z1) x = HZ.x0 - 1.2;
    if (!(b.t - (b.doorT ?? -9) < 0.5) || Math.hypot(x - (b.doorX ?? 1e9), z - (b.doorZ ?? 1e9)) > 1) {
      b.doorT = b.t; b.doorX = x; b.doorZ = z; b.door = null;
      // 11/2：三歩半より近い点は、壁そのものが無ければ直に行く。体の幅を足した検査だけで狭い渡りの口を塞がれたと見ると、祖師堂の口と行き来して止まる。
      const near = Math.hypot(x - u.pos.x, z - u.pos.z) < 3.5 && !b.army.wallBetween(u.pos, -1, { x, y: u.pos.y, z });
      if (F.hp >= 4 && !near && !patrolClear(b, x, z)) {
        let bd = 1e9;
        for (const h of F.T?.halls || []) for (const d of h.doors) {
          const dd = Math.hypot(d.x - u.pos.x, d.z - u.pos.z);
          if (dd < 0.5 || dd > 14 || h.blocked || d === b.badDoor && b.t < b.badDoorT || !patrolClear(b, d.x, d.z)) continue;
          const v = dd + Math.hypot(x - d.x, z - d.z);
          if (v < bd) { bd = v; b.door = d; }
        }
      }
    }
    if (b.door) goTo(p, inp, b.door.x, b.door.z, 0.3);
    else goTo(p, inp, x, z, stop);
  };
  // 道の点を順にたどる
  const follow = (key, pts) => {
    // 一番近い点が壁の向こうだと、壁に向かって歩き続ける。見通せる点から選び、二秒進まなければ選び直す。
    const stuck = b.botPath === key && b.t - (b.botWpT ?? b.t) > 2 && Math.hypot(u.pos.x - b.botWpX, u.pos.z - b.botWpZ) < 0.6;
    if (b.botPath !== key || stuck) {
      // 詰まって選び直す時は、今の点より先の点だけを見る（後ろの点へ戻ると、燃える回廊を引き返してしまう）。
      const stuckWp = b.botWp ?? -1;
      let bi = -1, bd = 1e9;
      // 見える次の点が無くても、二巡目に通過済みの点へ戻らない。
      // 今の角まで来ていない時は、その角を戸口経由で目指し直す。
      const first = b.botPath === key ? Math.max(0, stuckWp) : 0;
      b.botPath = key;
      // 11/11 クラウドさ act bot：落ちる段で押されて御殿の西の口の南の庭 (-83,99) へ出ると、先の点は皆「内の塀」の向こうで、
      //   見えない先の点へ百秒押し続けて時間切れになった。先の点が一つも見えない時だけ、見える手前の点へ戻ってから続ける。
      //   火の堂と回廊を引き返さないよう、この戻りは落ちる段の道（寺の外の庭）だけ。
      const back = key === 'h8' || key === 'h8n';
      for (let pass = 0; pass < 3 && bi < 0; pass++) pts.forEach((w, i) => {
        if (pass === 1 && !back) return;
        if (i < first && pass !== 1) return;
        const d = Math.hypot(w[0] - u.pos.x, w[1] - u.pos.z);
        if (d < bd && (pass === 2 || patrolClear(b, w[0], w[1])) && !(stuck && i === stuckWp && pass < 2)) { bd = d; bi = i; }
      });
      b.botWp = bi < 0 ? first : bi;
    }
    if (!(b.t - (b.botWpT ?? -9) <= 2)) { b.botWpT = b.t; b.botWpX = u.pos.x; b.botWpZ = u.pos.z; }
    let w = pts[Math.min(b.botWp, pts.length - 1)];
    // 御殿の口は幅二歩。手前で曲がると、廊下から壁の角を横切ってしまう。
    // 口の中央まで寄ってから次の点へ向き、停止の間合いは到着の判定より小さくする。
    if (Math.hypot(w[0] - u.pos.x, w[1] - u.pos.z) < 0.5 && b.botWp < pts.length - 1) w = pts[++b.botWp];
    goVia(w[0], w[1], 0.3);
  };
  // 退く段では反撃の待ちで止まらず、道へ歩きながら先に届く刃を受ける。
  const guardMove = () => {
    // 道の点が見えても、戸口の兵の体で足が止まる。道へ戻れる横の隙間を通す。
    // 壁と火を横切らず、退路を引き返さない一歩だけを選ぶ。
    // 深手や振りの直前だけでなく、退き始めから追手の刃へ近づく足を除く。
    // 火の中では隙間探しで止めず、従来の出口への歩みを保つ。
    const heat = F.heatZone;
    // 角の点を越えた壁まで調べると、まだ通れる戸口の手前から横へそれてしまう。
    if (!(heat && u.pos.x > heat.x0 && u.pos.x < heat.x1 && u.pos.z > heat.z0 && u.pos.z < heat.z1))
      retreatThroughGap(b, inp, honnoRetreatStepAllowed,
        p._gtGoal ? Math.hypot(p._gtGoal.x - u.pos.x, p._gtGoal.z - u.pos.z) : 1.5, true);
    const walk = p.yaw, moving = inp.k.has('KeyW');
    let face = null, soonest = Infinity;
    let firstAngle = null, leftAngle = 0, rightAngle = 0, crossed = false, imminent = false;
    for (const o of b.army.threats || []) {
      if (!o.alive || o.team === u.team || o.fleeing || o.woundOut || o.noTarget ||
          Math.abs(o.pos.y - u.pos.y) >= 3) continue;
      const atk = o.atk?.target === u && !o.atk.ranged && !o.atk.bow;
      const swing = o.swing?.target === u && !o.swing.done;
      if (!atk && !swing && !(o.charging && o.target === u)) continue;
      const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (d > 8 || b.army.wallBetween(o.pos, -1, u.pos,
          (o.wpnKind || o.lookWeapon) === 'spear' && d <= o.reach + 0.3)) continue;
      // 届かない空振りへの構えは駆け足を毎秒二歩へ落とす。離れた刃は追わず、
      // 目前の打ち手を受ける。間合いへ飛び込む突撃は遠くても見続ける。
      if (!o.charging && d > (o.reach || 2.8) + .6) continue;
      const soon = o.charging ? 0 : swing ? Math.max(0, o.swing.dur * o.swing.at - o.swing.t) : o.atk.t;
      // 遠い空振りの残り時間だけで、目前へ届く刃への向き直りや回避を奪わない。
      const reaches = soon <= .65 && d <= (o.reach || 2.8) + .6;
      if (reaches && !imminent || reaches === imminent && soon < soonest) {
        face = o; soonest = soon; imminent = reaches;
      }
      if (reaches) {
        const angle = Math.atan2(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
        if (firstAngle === null) firstAngle = angle;
        else {
          // 正面の一人だけとの比較では、左右から挟む二本の刃を見落とす。
          // 向きの折り返しをそろえ、届く刃全体の開きで退く判断をする。
          const turn = Math.atan2(Math.sin(angle - firstAngle), Math.cos(angle - firstAngle));
          leftAngle = Math.min(leftAngle, turn); rightAngle = Math.max(rightAngle, turn);
          if (rightAngle - leftAngle > Math.PI / 3) crossed = true;
        }
      }
    }
    // 振りの切れ目にも、間合いまで来た追手へ背を向けない。順番待ちや壁越しの兵は除く。
    if (!face) {
      let nearest = Infinity;
      for (const o of b.army.units) {
        if (!o.alive || o.team === u.team || o.fleeing || o.woundOut || o.rearWound || o.noTarget ||
            o.isStruct || o.group?.hidden || o.playerQueue || o.target !== u ||
            (!o.sidearm && (o.type === 'gun' || o.type === 'bow')) || Math.abs(o.pos.y - u.pos.y) >= 3) continue;
        const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
        if (d >= nearest || d > (o.reach || 2.8) + 1.5 || b.army.wallBetween(o.pos, -1, u.pos,
            (o.wpnKind || o.lookWeapon) === 'spear' && d <= o.reach + .3)) continue;
        nearest = d; face = o;
      }
    }
    inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = false; inp.guardHold = false;
    if (p.lock) inp.e.add('KeyQ');
    // 傷や気力で駆け足は制限されない。追手が離れても出口まで走る。
    // 息を戻すのは退路の途中ではなく、安全な待ち場に着いてから。
    if (!face) {
      inp.runHeld = moving;
      return;
    }
    // 構え・回避は廃止済み。追手を待ち受けず、戸口まで調べた道を駆ける。
    // 向き直っても退路への棒を保ち、背や横の刃から離れる。
    inp.runHeld = moving;
    const uncovered = p.guardBroken > 0 ||
      Math.cos(Math.atan2(face.pos.x - u.pos.x, face.pos.z - u.pos.z) - u.heading) <= .25;
    // 追うだけの兵へ構え続けると、長い退路で歩みと気力を失う。
    // 向きは追手へ残し、刃が届く前だけ構える。背や横には向き直る余裕を取る。
    const guardLead = Math.cos(Math.atan2(face.pos.x - u.pos.x, face.pos.z - u.pos.z) - u.heading) < .5 ? 1.3 : .9;
    inp.guardHold = soonest <= guardLead;
    p.yaw = Math.atan2(face.pos.x - u.pos.x, face.pos.z - u.pos.z);
    if (moving) {
      inp.k.delete('KeyW');
      // 八方向へ丸めると、追手へ向くたびに退路からそれ、狭い戸口の柱へ寄ってしまう。
      // 棒の角度をそのまま保ち、刃を受けながら道の点へ下がる。
      const axis = b.honnoGuardAxis || (b.honnoGuardAxis = { x: 0, y: 0 });
      axis.x = Math.sin(p.yaw - walk); axis.y = -Math.cos(walk - p.yaw);
      inp.axis = axis;
    }
    // 構え歩きは毎秒二歩。調べた退路と出足の余裕があれば、追手を向いたまま駆けて離れる。
    // 届く直前の刃・息切れ・塞がった退路では受けを残す。
    if (moving && !p.winded && p.sta > .5 && soonest > .35) inp.guardHold = false;
    // 戸口で止まっても、追手が次の突きへ入る前に空いた側へ離れる。
    // 振りの切れ目を安全とみなさず、順番待ちの兵では待ち場を離れない。
    const closing = face.target === u && !face.playerQueue &&
      Math.hypot(face.pos.x - u.pos.x, face.pos.z - u.pos.z) <= (face.reach || 2.8) + 1;
    if (!moving && (imminent || closing) && retreatRunFromBlade(b, inp, honnoRetreatDodgeAllowed)) return;
    // 二方向の刃や深手の一撃には、道の側で刃と兵を避ける隙間を探す。
    // 回避とその気力制限は廃止済み。通常の駆け足で、柱・壁・炎を避けて離れる。
    if ((crossed || uncovered || u.hp <= u.maxHp * .35) && soonest <= .35 &&
        Math.hypot(face.pos.x - u.pos.x, face.pos.z - u.pos.z) <= (face.reach || 2.8) + .6 &&
        !p.mounted && !u.climb && !(p.knockT > 0)) {
      retreatRunFromBlade(b, inp, honnoRetreatDodgeAllowed, moving ? walk : null);
    }
  };
  const fight = (r, post = null) => {
    // 追う半径と、受ける刃の届く範囲は分ける。深手の時の半径一歩半でも、三歩先の槍を受ける。
    // 味方へ振る兵へ向き直らず、自分へ先に届く刃を受ける。
    let attacker = null, impact = Infinity;
    for (const o of b.army.threats || []) {
      if (!o.alive || o.team === u.team || o.fleeing || o.woundOut || o.noTarget || o.isStruct ||
          Math.abs(o.pos.y - u.pos.y) >= 3) continue;
      const atk = o.atk?.target === u && !o.atk.ranged && !o.atk.bow;
      const swing = o.swing?.target === u && !o.swing.done;
      const charge = o.charging && o.target === u;
      if (!atk && !swing && !charge) continue;
      const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (d > 8 || b.army.wallBetween(o.pos, -1, u.pos,
          (o.wpnKind || o.lookWeapon) === 'spear' && d <= o.reach + .3)) continue;
      const soon = charge ? 0 : swing ? Math.max(0, o.swing.dur * o.swing.at - o.swing.t) : o.atk.t;
      if (soon < impact) { attacker = o; impact = soon; }
    }
    // 構えを解いて反撃する間は、届く相手を保つ。別の兵への向き直りで突きを取り消さない。
    const e = attacker || strikeTarget(b, r);
    if (!e) return false;
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 火の入った広間の中の敵は、届く所まで来た時だけ受ける。追って火の中へ入らない。
    const HZ = F.heatZone;
    if (!attacker && HZ && d > 2.4 && e.pos.x > HZ.x0 - 0.5 && e.pos.x < HZ.x1 && e.pos.z > HZ.z0 && e.pos.z < HZ.z1) return false;
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    const reach = p.weapon === 'sword' ? 1.3 : 2.4;
    if (!attacker && d > reach) {
      // 守りの輪から出て敵を追わない。門の外へ出ると、後続の槍に囲まれる。
      const outside = F.step >= 3 ? e.pos.x <= NIJO_GATE.x : e.pos.x >= GATES.main.x;
      if (post && (outside || Math.hypot(e.pos.x - post.x, e.pos.z - post.z) > 7)) {
        goTo(p, inp, post.x, post.z, 2);
        return true;
      }
      goTo(p, inp, e.pos.x, e.pos.z, reach);
    }
    // 構えと連打を重ねると、気力の重い払いになり、受ける力もなくなる。
    // 振りかぶりを受け、隙には構えを解いてから軽い突きを出す。
    patientStrike(p, inp, e, d);
    return true;
  };
  // 移る道：人と同じ道の印（見通せる角を順に示す）をたどる。二秒進まなければ道の点を見通しで選び直す。
  const moveRoute = () => {
    // 上様より先に着いたら、着き場の口に立ち塞がらず、部屋の奥（道の先へ二歩半）で待つ。
    const pts = MOVES[F.mv].pts, end = pts[pts.length - 1], prev = pts[pts.length - 2];
    if (Math.hypot(u.pos.x - end[0], u.pos.z - end[1]) < 6 && NB?.alive && Math.hypot(NB.pos.x - end[0], NB.pos.z - end[1]) > 4) {
      const l = Math.hypot(end[0] - prev[0], end[1] - prev[1]) || 1;
      goTo(p, inp, end[0] + (end[0] - prev[0]) / l * 2.5, end[1] + (end[1] - prev[1]) / l * 2.5, 0.5);
      return;
    }
    const g = F.mvGuide;
    if (!(b.t - (b.mvT ?? -9) <= 2)) { b.mvStuck = Math.hypot(u.pos.x - (b.mvX ?? 1e9), u.pos.z - (b.mvZ ?? 1e9)) < 0.6; b.mvT = b.t; b.mvX = u.pos.x; b.mvZ = u.pos.z; }
    if (!b.mvStuck && g && Math.hypot(g.x - u.pos.x, g.z - u.pos.z) > 0.6) goVia(g.x, g.z, 0.3);
    else {
      follow('m6' + F.mv, MOVES[F.mv].pts);
      // 11/1：渡りの口で二秒進めない時は、行く手の障子・襖を一振りで破る（上様と同じ。寺から落ちる段の詰まりと同じ手）
      if (b.mvStuck) { const w = pts[Math.min(b.botWp ?? 0, pts.length - 1)]; p.yaw = Math.atan2(w[0] - u.pos.x, w[1] - u.pos.z); inp.leftPressed = p.cd <= 0; }
    }
  };
  inp.guardHold = false;
  const NB = F.nb, hp = F.hp || 0;
  // 移る間に上様が寄せ手を追って道を外れたら（道の線から五歩より先）、上様の方へは下がらず道をたどる。
  // 一人で道の外へついて行くと、築地の際で囲まれる。上様は道へ戻れば後から来る。
  // 落ちる段の道：北の廊下（または御殿の北）にいれば、廊下の北の口から外へ出て裏門へ。居室の中なら西の口から。
  // 一度決めた道は変えない（口の際で二つの道を行き来しない）。
  if (hp === 8 && (!b.h8Key || F.escapePath && b.h8Key !== F.escapePath)) b.h8Key = F.escapePath || (u.pos.z < 83.4 && u.pos.x < -58 ? 'h8n' : 'h8');   // 道が決まったら印と同じ道（h8s は本堂の側から）
  const h8Key = b.h8Key || 'h8';
  let nbOff = false;
  if (hp === 6 && F.mv && NB?.alive) {
    const pts = MOVES[F.mv].pts;
    let gap = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], c = pts[i], dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz || 1;
      const s = Math.max(0, Math.min(1, ((NB.pos.x - a[0]) * dx + (NB.pos.z - a[1]) * dz) / l2));
      gap = Math.min(gap, Math.hypot(NB.pos.x - a[0] - dx * s, NB.pos.z - a[1] - dz * s));
    }
    nbOff = gap > 5;
  }
  // 御殿への合流は遊ぶ人と同じ戻る印をたどる。西の庭から廊下の横壁へ引き返さない。
  if (hp === 7 && NB?.alive && Math.hypot(NB.pos.x - u.pos.x, NB.pos.z - u.pos.z) > 14 && Number.isFinite(F.guardDistance)) {
    if (b.noProg && fight(2.6)) return;
    inp.leftPressed = false; inp.chargeHold = false;
    if (p.lock) inp.e.add('KeyQ');
    goVia(F.guardGuide.x, F.guardGuide.z, 0.3); guardMove(); return;
  }
  // 11/2（bot だけ）：渡り廊下の道は本堂の西の通路（須弥壇と西の壁の間）を抜ける。来迎柱（-61.6, 48.8）の角で道の点を見通しと誤り、
  //   柱へ向かって押し続けて燃える本堂に取り残された（上様は通れる）。本堂の西半分では柱の北→西の通路→西の口の順に歩く。
  if ((hp === 6 || hp === 7) && F.mv === 'watari' && u.pos.x < -57 && u.pos.x > -63.4 && u.pos.z > 40 && u.pos.z < 52.5) {
    const q = u.pos.x > -61.9 ? (u.pos.z > 47.6 ? [-62.35, 50.4] : u.pos.z < 44 ? [-62.4, 42.6] : [-57.6, 50.6]) : u.pos.z > 47.2 ? [-62.4, 46.8] : [-64.4, 46.4];
    inp.leftPressed = false; inp.chargeHold = false; inp.guardHold = false;
    if (p.lock) inp.e.add('KeyQ');
    b.botPath = null;   // 本堂を出たら、道の点を今いる所から選び直す（本堂の中で決めた先の点へ引き返さない）
    goTo(p, inp, q[0], q[1], 0.2); return;
  }
  //   本堂の西の口を出た後も、口の外から渡り廊下の南の端へ、廊下の中は北の端まで道の線の上を歩く（戸口探しで廊下の西へそれた）。
  const nbFar = NB?.alive && Math.hypot(NB.pos.x - u.pos.x, NB.pos.z - u.pos.z) > 6;
  if ((hp === 6 || hp === 7) && F.mv === 'watari' && nbFar && u.pos.x <= -63.4 && u.pos.x > -71 && u.pos.z > 43 && u.pos.z < 80.2) {
    const inRoka = u.pos.x > -69.4 && u.pos.x < -66.6 && u.pos.z > 51.2;
    const q = inRoka ? [-68, 80.6] : u.pos.x > -67.2 && u.pos.z < 50 ? [-67.6, 50.4] : [-68, 53.5];
    // 11/11（bot だけ）：狭い廊下に立つ敵へ押し付けたまま六十秒止まり「上様から離れすぎ」で負けた。進めない時は届く敵を斬って道を開ける。
    if (b.noProg && fight(2.6)) return;
    inp.leftPressed = false; inp.chargeHold = false; inp.guardHold = false;
    if (p.lock) inp.e.add('KeyQ');
    b.botPath = null;
    goTo(p, inp, q[0], q[1], 0.2); return;
  }
  // 11/2（bot だけ）：上様が御殿へ着いた時（段7）に本人がまだ本堂にいると、御殿の守りの点が一つも見通せず、戻る点が本堂の中を行き来して
  //   燃える本堂で六十秒立ち尽くして「上様から離れすぎ」で負けた。移る段の道の点をたどって御殿へ入る。
  if (hp === 7 && F.mv && MOVES[F.mv] && NB?.alive && Math.hypot(NB.pos.x - u.pos.x, NB.pos.z - u.pos.z) > 20 && u.pos.z < 70) {
    inp.leftPressed = false; inp.chargeHold = false;
    if (p.lock) inp.e.add('KeyQ');
    const pts = MOVES[F.mv].pts;
    if (!(b.t - (b.m7T ?? -9) <= 2)) { b.m7Stuck = Math.hypot(u.pos.x - (b.m7X ?? 1e9), u.pos.z - (b.m7Z ?? 1e9)) < 0.6; b.m7T = b.t; b.m7X = u.pos.x; b.m7Z = u.pos.z; }
    follow('m7' + F.mv, pts);
    // 二秒進めない時は、移る段と同じく行く手の障子・襖を一振りで破る。
    if (b.m7Stuck) { const w = pts[Math.min(b.botWp ?? 0, pts.length - 1)]; p.yaw = Math.atan2(w[0] - u.pos.x, w[1] - u.pos.z); inp.leftPressed = p.cd <= 0; return; }
    guardMove(); return;
  }
  // 炎の広間では斬り合いや手当てより先に退く。火の中で止まって体力を失わない。
  const heatZone = F.heatZone;
  if (hp === 7 && heatZone && u.pos.x > heatZone.x0 && u.pos.x < heatZone.x1 && u.pos.z > heatZone.z0 && u.pos.z < heatZone.z1) {
    guardGuide(b);
    inp.leftPressed = false; inp.runHeld = false; inp.chargeHold = false;
    if (p.lock) inp.e.add('KeyQ');
    // 炎の中でも壁へ直進せず、見える戸口を通って駆け出す。
    goVia(F.guardGuide.x, F.guardGuide.z, 0.3); guardMove(); return;
  }
  // 味方の陰で布を巻ける時は、退く段でも先に巻く（退く段は共通の退避を使わないため、ここで押す）。
  if (p.treatmentReady && u.hp < u.maxHp * 0.6 && !(F.T?.heatWarm > 0)) {
    inp.leftPressed = false; inp.runHeld = false; inp.chargeHold = false;
    inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
    if (p.lock) inp.e.add('KeyQ');
    inp.k.add('KeyE'); return;
  }
  // 歩き続けると手当ての札が出ない。守りの持ち場の味方の陰だけで、被弾後の六秒を待つ。
  // 移る途中・裏門への退路・火の中では止まらず、待ちも十秒で切り上げる。
  const restKey = hp * 10 + (F.step || 0);
  const restPost = (hp === 5 || hp === 7) && NB?.alive ? NB.pos
    : (F.step === 3 || F.step === 4) ? F.nPost : null;
  const canRest = restPost && u.hp < u.maxHp * .6 && p.treatmentLeft > 0 && p.treatmentNext <= b.t &&
    !(F.T?.heatWarm > 0) && !(heatZone && u.pos.x > heatZone.x0 && u.pos.x < heatZone.x1 &&
      u.pos.z > heatZone.z0 && u.pos.z < heatZone.z1) &&
    Math.hypot(u.pos.x - restPost.x, u.pos.z - restPost.z) < (F.step >= 3 ? 18 : 6) &&
    !b.army.nearestEnemy(u, 8, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !o.civ &&
      Math.abs(o.pos.y - u.pos.y) <= 3 && !b.army.wallBetween(u.pos, -1, o.pos)) &&
    b.army.units.some((o) => o !== u && o.alive && o.team === u.team && !o.fleeing && !o.noTarget &&
      !o.isStruct && !o.civ && !o.woundOut && !o.rearWound && !o.downed && !o.group?.hidden &&
      !o.group?.routed && o.type !== 'porter' && o.type !== 'dummy' && o.hp >= o.maxHp * .35 &&
      Math.abs(o.pos.y - u.pos.y) <= 2.5 && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 6 &&
      !b.army.wallBetween(u.pos, -1, o.pos));
  if (canRest && !(b.honnoRestNext > b.t)) {
    if (b.honnoRestKey !== restKey) { b.honnoRestKey = restKey; b.honnoRestUntil = b.t + 10; }
    if (b.t < b.honnoRestUntil) {
      inp.leftPressed = false; inp.runHeld = false; inp.chargeHold = false;
      if (p.lock) inp.e.add('KeyQ');
      return;
    }
    b.honnoRestNext = b.t + 15;
  }
  b.honnoRestKey = null;
  // 燃える堂・回廊の中で一秒半熱を受け続けたら、斬り合いと上様の陰で足を止めず、道の点を走って火の外へ出る。
  // 熱は構えで受けられない。近い敵へ反撃して足を止めず、道へ退きながら刃を受ける。
  const Z = F.heatZone;
  const inZone = !!(Z && u.pos.x > Z.x0 && u.pos.x < Z.x1 && u.pos.z > Z.z0 && u.pos.z < Z.z1);
  const hot = (F.T?.heatWarm || 0) > 0 || inZone;
  if (!hot) b.botHotAt = 0; else if (!b.botHotAt) b.botHotAt = b.t;
  // 広間の火は一秒に七分を削る。入ったらすぐ出る。
  // 終局の退路は下の詰まり判定も通す。火の中で先に戻ると、障子を破る操作や道の印への迂回が働かない。
  if (hot && b.t - b.botHotAt > (inZone ? 0.3 : 1.5) && (hp === 4 || hp === 6 && F.mv || hp === 7)) {
    inp.leftPressed = false; inp.chargeHold = false; inp.guardHold = false;
    const inKairo = u.pos.x > -46.5 && u.pos.x < -43.5 && u.pos.z > 52 && u.pos.z < 78;
    if (hp === 4) follow(u.pos.z > 58 && !inKairo ? 'h4n' : 'h4', u.pos.z > 58 && !inKairo ? HONDO_BOT_NIWA : HONDO_RETREAT_PATH);
    else if (hp === 6) follow('m6' + F.mv, MOVES[F.mv].pts);
    // 遊ぶ人に出す道の印と同じ出口へ。廊下から燃える広間の固定点へ戻らない。
    // 11/2：上様が御殿へ入った後も渡りの火の中に取り残された時は、御殿の中の印（壁の向こう）でなく、移る道の続きをたどって火の外へ。
    else if (hp === 7 && F.mv && NB?.alive && Math.hypot(NB.pos.x - u.pos.x, NB.pos.z - u.pos.z) > 14) follow('m7' + F.mv, MOVES[F.mv].pts);
    else if (hp === 7) goVia(F.guardGuide.x, F.guardGuide.z, 0.3);
    guardMove();
    return;
  }
  // 二人に同時に打ち込まれたら、構えたまま味方の側へ下がる（共通の退き方を二秒使う）。
  // 寺の中は狭く、二方向の一撃は構えで受けきれない。
  let pair = 0;
  for (const o of b.army.threats || []) {
    if (!o.alive || o.team === u.team || o.fleeing || o.noTarget || o.type === 'gun' || o.type === 'bow' ||
        !(o.atk?.target === u && !o.atk.bow || o.swing?.target === u && !o.swing.done) ||
        Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) > 3.5) continue;
    if (++pair >= 2) { b.botSurviveUntil = b.t + 2; break; }
  }
  // 深手の時は道を開けに先へ出ず、上様の陰（寄せ手の反対側）で届く敵だけを受ける。
  // 一人で前へ出ると、裏手や廊下の寄せ手に深手のまま囲まれる。
  // 本堂で上様の前に立つ間（hp 5）は、侍の列へ斬り込まず、上様のそばで寄る者だけを払う。
  // 移る間は、寄る敵へ向いて構えたまま道の印へ下がり続ける。
  if (hp === 6 && F.mv && NB?.alive) {
    // 主君から離れた時は、前進用の終点や待ち場より戻る道の印を優先する。
    // 11/2：道を塞ぐ兵の前で構えたまま止まると、上様に置いて行かれる。進めない時は届く敵を斬り払う。
    if (b.noProg && fight(2.6)) return;
    if (F.escortShown) { goVia(F.mvGuide.x, F.mvGuide.z, 0.3); guardMove(); return; }
    moveRoute(); guardMove(); return;
  }
  // 11/1：御殿へ移り終えた後も渡りの口に取り残された時は、上様の通った道をたどって御殿へ入る（壁越しに上様へ直に寄って詰まらない）
  // 11/2：移る間の道（m6）の続きの番号を引き継ぐと、押し戻された所から先の点しか選べず、渡りの口の壁に向かって止まる。別の鍵で見える点から選び直す。
  if (hp === 7 && F.mv && NB?.alive && Math.hypot(NB.pos.x - u.pos.x, NB.pos.z - u.pos.z) > 14) { if (b.noProg && fight(2.6)) return; follow('m7' + F.mv, MOVES[F.mv].pts); guardMove(); return; }
  // 11/16 クラウドす（bot だけ）：本堂の守り（hp 5）の始めに御殿の東 (-50,82) に居て、寄せ手に囲まれたまま構えて受け続け（命は満ちたまま）、
  //   六十秒動けず「上様から離れすぎ」で負けた（act bot 1752）。上様から十四歩より遠い間は戻る印へ歩き、二秒半進めない時は届く敵を斬って道を開ける。
  if (hp === 5 && NB?.alive && Math.hypot(NB.pos.x - u.pos.x, NB.pos.z - u.pos.z) > 14) {
    // 11/18 クラウドし（act bot 0122：御殿の南の口の内 (-58,81) で寄せ手と斬り合い続け、七十秒戻れず「離れすぎ」）：
    //   斬って道を開けるのは四秒まで。その後の三秒は斬らずに戻る道を押して進む。
    if (b.t > (b.h5PushUntil || 0)) {
      if (b.noProg && fight(2.6)) { if (!(b.t - (b.h5FightLast ?? -9) < 1)) b.h5FightAt = b.t; b.h5FightLast = b.t; if (b.t - b.h5FightAt > 4) b.h5PushUntil = b.t + 3; return; }
    }
    inp.leftPressed = false; inp.chargeHold = false;
    if (p.lock) inp.e.add('KeyQ');
    // 御殿の中では戻る印が東の間の柱の列と南の廊下の間で行き来し、四十五秒うろついた（描かずの確かめ）。決まった道の点をたどる。
    if (u.pos.z > 77) {
      follow('h5g', HONDO_BOT_GOTEN);
      // 戸口探し（体の幅を足した検査）は南の口 (-52,80.2) の柱を塞ぎと見て奥の間の戸へ回り、北の縁まで押し出された。壁の無い点へは直に歩く。
      const w = HONDO_BOT_GOTEN[Math.min(b.botWp ?? 0, HONDO_BOT_GOTEN.length - 1)];
      if (!b.army.wallBetween(u.pos, -1, { x: w[0], y: u.pos.y, z: w[1] })) { b.door = null; goTo(p, inp, w[0], w[1], 0.3); }
      guardMove(); return;
    }
    goVia(F.hondoGuide.x, F.hondoGuide.z, 0.3); guardMove(); return;
  }
  if ((hp === 5 || hp === 7 && u.hp < u.maxHp * 0.6) && NB?.alive) {
    const foe = b.army.nearestEnemy(NB, 12, (o) => !o.fleeing && !o.noTarget && !o.isStruct);
    let x = NB.pos.x, z = NB.pos.z;
    if (foe) { const dx = NB.pos.x - foe.pos.x, dz = NB.pos.z - foe.pos.z, l = Math.hypot(dx, dz) || 1; x += dx / l * 2.5; z += dz / l * 2.5; }
    // 二人に打ち込まれたか深手で上様から離れた時は、斬り合いを続けず、構えたまま上様の陰へ下がる。
    // 寄せ手の厚い所で一人で受け続けると、横と背から削られる。
    // 御殿の中は壁越しの上様へ直に下がらず、襖の口を通る道の印へ。
    if (hp === 5 && !F.hondoDirect) {
      goTo(p, inp, F.hondoGuide.x, F.hondoGuide.z, 0.3); guardMove(); return;
    }
    // 上様までは通れても、敵と反対へずらした待ち場との間には本堂の柱がある。
    // 本堂でも待ち場そのものを調べ、柱へ押し続けず通れる案内へ戻す。
    const guide = hp === 5 ? F.hondoGuide : F.guardGuide;
    const viaGuide = !guardClear(b, x, z);
    if (viaGuide) { x = guide.x; z = guide.z; }
    const far = Math.hypot(x - u.pos.x, z - u.pos.z);
    if ((b.botSurviveUntil > b.t || u.hp < u.maxHp * 0.4) && far > 2) {
      // 御殿では塀越しの敵へ構えて直進せず、見える戸口を通って陰へ退く。
      goVia(x, z, 0.5); guardMove(); return;
    }
    if (fight(1.8, NB.pos)) return;
    goTo(p, inp, x, z, viaGuide ? 0.3 : 1); return;
  }
  if (hp === 1 && F.waitPlace) { goTo(p, inp, F.waitPlace.x, F.waitPlace.z, 0.3); return; }
  // 門の内へ入った先鋒の中を一人で門まで走り抜けない。馬廻の後ろ（門から九歩）で構え、
  // 届く敵だけを受ける。門は近くの者が閉める。
  // 10/31 mini の点付け：表庭の段で bot が本堂・回廊の奥へ敵を追い込み、開戦25秒の画面が堂の中の壁になった。表庭（本堂の縁の外）から出ない。
  if (hp === 2 && u.pos.x < -45.5) { goTo(p, inp, -40, 52, 1); return; }
  if (hp === 2 && F.patrolDistance <= 12 && F.scouts && !gone(F.scouts) && F.scouts.units.some((o) => o.alive && !o.fleeing && !o.woundOut &&
      Math.abs(o.pos.y - u.pos.y) < 3 && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 10 &&
      !b.army.wallBetween(u.pos, -1, o.pos))) {
    // 下がる先は回廊の軒の外（x -44 は回廊の柱の内で、視点が軒と柱に囲まれていた）。
    if (fight(1.8)) return; goTo(p, inp, -40, 56, 1.5); return;
  }
  if (hp === 2) { if (fight(3)) return; if (!F.gMain && Math.hypot(u.pos.x - (GATES.main.x - 1.5), u.pos.z - GATES.main.z) < 2.5) { inp.k.add('KeyE'); return; } goTo(p, inp, F.patrolGuide.x, F.patrolGuide.z, 0.3); return; }
  // 深手で門の口に立ち続けると、次の寄せ手に押し包まれる。門の内の奥へ下がり、届く敵だけを受ける。
  if (hp === 3 && u.hp < u.maxHp * 0.45 && F.patrolDistance <= 10) { if (fight(1.8)) return; goTo(p, inp, -45, 54, 1.5); return; }
  if (hp === 3) { if (fight(F.patrolDistance > 10 ? 1.8 : 11, PT.gateIn)) return; goTo(p, inp, F.patrolGuide.x, F.patrolGuide.z, 0.3); return; }
  if (hp === 4) {
    // 退く下知では、近い敵への反撃で道順と詰まりの確認を飛ばさない。
    // 口の手前でも足を止めず、道の点へ歩きながら追手の刃を受ける。
    // 印へ歩いても二秒進まない時（人や柱に掛かった・燃える回廊の中）は、本堂への道の点をたどり直す。
    if (!(b.t - (b.h4T ?? -9) <= 2)) { b.h4Stuck = Math.hypot(u.pos.x - (b.h4X ?? 1e9), u.pos.z - (b.h4Z ?? 1e9)) < 0.6 && Math.hypot(u.pos.x - F.hondoGuide.x, u.pos.z - F.hondoGuide.z) > 1; b.h4T = b.t; b.h4X = u.pos.x; b.h4Z = u.pos.z; }
    if (u.pos.z > 80) { goTo(p, inp, F.hondoGuide.x, F.hondoGuide.z, 0.3); guardMove(); return; }
    if (u.pos.z > 58) { follow('h4n', HONDO_BOT_NIWA); guardMove(); return; }
    if (b.h4Stuck) { follow('h4', HONDO_RETREAT_PATH); guardMove(); return; }
    goTo(p, inp, F.hondoGuide.x, F.hondoGuide.z, 0.3); guardMove(); return;
  }
  if (hp === 5) { if (fight(8, NB.pos)) return; goTo(p, inp, NB.pos.x + 1.5, NB.pos.z, 2.5); return; }
  // 道が決まるまでは上様のそばで待ち、遠い寄せ手を追わない。
  if (hp === 6) { goTo(p, inp, NB.pos.x, NB.pos.z, 2.5); guardMove(); return; }
  if (hp === 7) { if (fight(F.guardDirect && F.guardDistance < 12 ? 7 : 1.8, NB.pos)) return; goTo(p, inp, F.guardGuide.x, F.guardGuide.z, F.guardDirect ? 2 : 0.3); return; }
  // 落ちる段：口を塞ぐ者だけ斬り払い、ほかは振り切って裏門の外へ走る。
  if (hp === 8) {
    // 12/10 クラウドす（おかしい所 797「信長の最期〔奥の間〕が映らない」）：退く道が出る前（上様が奥の間へ入り戸を立てるまでの見届け）に
    //   遊び手は h8 の道で居室を素通りして西の口へ抜け、戸が立つ時に誰も見ていなかった。遊ぶ人が「上様」の印へ寄るのと同じく、
    //   見届けの間は居室の戸口の見える所（sees の枠の内）に立ち、納戸の戸の方を向いて待つ。斬りかかる者だけ受ける。?k797=0 で前
    if (!F.escapePath && !(typeof location !== 'undefined' && location.search.includes('k797=0'))) {
      if (fight(2)) return;
      if (Math.hypot(u.pos.x + 66.6, u.pos.z - 88.4) > 0.8) { goVia(-66.6, 88.4, 0.5); return; }
      p.yaw = Math.atan2(-70 - u.pos.x, 86.6 - u.pos.z); return;
    }
    // 口の敵は馬廻へ任せ、毎回道順と詰まりを確かめながら退く。
    // 構えた退き足だけで先に戻ると、詰まりの判定も襖を破る操作も通らない。
    follow(h8Key, HONNO_BOT_PATHS[h8Key]); guardMove();
    // 一秒半進めない時は、行く手の襖・障子を一振りで破る（閉じた襖の前で立ち止まり、火に巻かれない）。
    if (!(b.t - (b.h8T ?? -9) <= 1.5)) { b.h8Stuck = Math.hypot(u.pos.x - (b.h8X ?? 1e9), u.pos.z - (b.h8Z ?? 1e9)) < 0.5; b.h8N = b.h8Stuck ? (b.h8N || 0) + 1 : 0; b.h8T = b.t; b.h8X = u.pos.x; b.h8Z = u.pos.z; }
    // 11/17 クラウド（本能寺の持ち主）act bot 2026-11-17-2309：御殿の北の間 (-72,94) で道の点 (-73,89.3) へ壁越しに押し続け、
    //   襖を叩きながら二十五秒焼けて時間切れ。三秒続けて詰まったら、四秒は遊ぶ人と同じ「裏門へ退く道」の印（戸口をたどる）へ歩く。
    // 11/18 20:40 持ち主 クラウド（act bot 2020：御殿の西の小部屋の口 (-72,82) で印が本人の足元に重なり、詰まるたびに四秒の印歩きを掛け直して
    //   障子を破る一振りが一度も出ず、命9のまま八十秒立ち尽くした）：印歩きは四秒やったら次の四秒は道の点へ構えて破る方に譲る・印が足元（一歩半の内）なら印歩きにしない
    if (b.h8N >= 2 && !(b.t < (b.h8GuideT ?? -9) + 4) && F.escapeGuide && Math.hypot(F.escapeGuide.x - u.pos.x, F.escapeGuide.z - u.pos.z) > 1.5) b.h8GuideT = b.t + 4;
    if (b.t < (b.h8GuideT ?? -9) && F.escapeGuide) { inp.leftPressed = false; b.botPath = null; goVia(F.escapeGuide.x, F.escapeGuide.z, 0.3); inp.runHeld = true; return; }
    if (b.h8Stuck) { const w = HONNO_BOT_PATHS[h8Key][Math.min(b.botWp, HONNO_BOT_PATHS[h8Key].length - 1)]; p.yaw = Math.atan2(w[0] - u.pos.x, w[1] - u.pos.z); inp.leftPressed = p.cd <= 0; }
    else if (!b.army.nearestEnemy(u, 5, (o) => !o.fleeing && !o.noTarget && !o.isStruct)) inp.runHeld = true;
    return;
  }
  // 深手でも守備の十八歩以内で門の味方の後ろへ。御殿の奥まで退くと守備の時計が止まる。
  if ((F.step === 3 || F.step === 4) && u.hp < u.maxHp * 0.6) {
    const x = NIJO_GATE.x + 9, z = NIJO_GATE.z - 9;
    if (Math.hypot(u.pos.x - x, u.pos.z - z) > 2) {
      // 近い敵だけへ向く退き方では、横から先に届く刃を受け損なう。
      // 寺内と同じく、見える口を通り、実際の打ち手へ構えながら下がる。
      goVia(x, z, 1.5); guardMove(); return;
    }
    if (fight(2, F.nPost)) return;
    goTo(p, inp, x, z, 1.5); guardMove(); return;
  }
  if (F.step === 3 || F.step === 4) { if (fight(5, F.nPost)) return; goTo(p, inp, NIJO_GATE.x + 3, NIJO_GATE.z, 2); return; }
  // 北の口へ落ちる下知では、追手への反撃で道順を止めない。
  // 寺から退く時と同じく、先に届く刃を受けながら北の口へ歩く。
  if (F.step === 5) {
    // 西門の外から退く時は、遊ぶ人の印と同じく先に門を通る。
    // 北の道の点を先に選ぶと、塀の向こうへ押し続けることがある。
    if (K380WEST && u.pos.x < NIJO_GATE.x + 1 && Math.abs(u.pos.z - NIJO.z) < NIJO.h + 6) {
      goVia(NIJO_WEST_IN.x, NIJO_WEST_IN.z, 0.5); guardMove();
      if (!inp.guardHold) inp.runHeld = true;
      return;
    }
    // 辻の見張りに道を塞がれて一秒半進めない時は、目の前の敵を斬り払ってから道へ戻る
    if (!(b.t - (b.s5T ?? -9) <= 1.5)) { b.s5Stuck = Math.hypot(u.pos.x - (b.s5X ?? 1e9), u.pos.z - (b.s5Z ?? 1e9)) < 1; b.s5T = b.t; b.s5X = u.pos.x; b.s5Z = u.pos.z; }
    // 11/18 cloud-06（cloud-05 の act bot：辻の東 (65,-106) で北の口の明智勢と斬り合い続け、1260秒で切り上げ）：
    //   辻の見張りは東の口に構え、西に斬り抜ける隙を残す作り。止まって四秒たてば、斬り合いをやめて通りの西の端を北へ抜ける（遊ぶ人と同じ）
    if (b.s5Stuck) b.s5StuckAcc = (b.s5StuckAcc || 0) + (b.t - (b.s5LastT ?? b.t)); else b.s5StuckAcc = 0;
    b.s5LastT = b.t;
    if (u.pos.z < NIJO_BACK.z - 2 && (b.s5StuckAcc > 4 || b.s5WestUntil > b.t)) {
      // 11/29 クラウド 本能寺の持ち主（act bot 0337-3：834秒から木戸の印の五十三m 手前で八百秒行き詰まり、時が切れた）：
      //   西の端へ抜けても止まったままなら、次は東の端を試す（同じ壁へ押し続けない）
      if (!(b.s5WestUntil > b.t)) { b.s5WestUntil = b.t + 4; b.s5StuckAcc = 0; b.s5Side = b.s5Side === -2 ? 2 : -2; }
      // 町屋の壁に寄せず通りの内側を通る。御所の内では北の口の道順を優先する。
      goVia(KYO_ST + b.s5Side, u.pos.z - 6, 0.5); inp.runHeld = true; inp.guardHold = false; return;
    }
    if (b.s5Stuck && b.army.nearestEnemy(u, 3.5, (o) => !o.fleeing && !o.noTarget && !o.isStruct) && fight(3.5)) return;
    follow('d', HONNO_BOT_PATHS.d); guardMove();
    if (!inp.guardHold) inp.runHeld = true;
  }
  // 京の外れの先：使者の家の戸口へ歩く
  if (F.step === 6) { goTo(p, inp, SHISHA_DOOR.x, SHISHA_DOOR.z, 1.5); inp.runHeld = true; }
};

// 15分の構成（docs/oda15_plan_1108.md 32）：段は prototype/src/honnoji/ に一段一ファイル
// 12/05 クラウド K436：朝の女房衆は静かな本能寺の始め（目覚めの暗転・戦の始め）に作る（p1 で作ると本人の目の前に湧いた）
honnoji.morningWomen = (rt) => honnoMorningWomen(rt, true);
k15Shizuka(honnoji); k15Zenya(honnoji); k15Shuen(honnoji);
{ const K15 = { akechi, uS, uA, uG, nbSet, nbWeapon, guardGuide, guardClear, pushBack, holdFoes, say: honnoSay }; k15Omote(honnoji, K15); k15En(honnoji, K15); k15Kairo(honnoji, K15); k15Saigo(honnoji, K15); k15Uradori(honnoji, K15); }
honnoji.botBrain = k15WrapBot(honnoji.botBrain);
// 12/19 22:30 UTC クラウド本能寺の持ち主（act bot 2217-3：縁の段（en）で段の頭が二十二m 内の敵を追い、本人が表門の外の東 (-9,40) の通りへ出て、
//   続く京の段の始め 446秒 (-24,43) で囲まれて倒れた）：縁・回廊の段で本人が門の外へ二歩出て、二歩半の内に自分へ打ち込む敵が居ない時は段の印へ戻る（bot だけ）。?k1219oc=0 で前
// 12/20 00:10 UTC クラウド本能寺の持ち主（act bot 2026-12-20-0001：表庭の段（omote）で段の頭が門の外の敵を追い、本人が (-21,43) の通りへ出たまま
//   段が終わり、本堂の段（hondo・段の名の無い間）344〜372秒 (-24,43) で六角・斎藤利三・大手に囲まれて倒れた）：表庭の段と本堂の段の間も、
//   本人が門の外へ二歩出たら、打ち込む敵が居ても門の内（表門の内）へ退く（bot だけ。人は本堂の印が案内する）。?k1220oc=0 で前
{ const K1220OC = !(typeof location !== 'undefined' && /[?&]k1220oc=0(&|$)/.test(location.search));
  const k15c = honnoji.botBrain;
  honnoji.botBrain = (b, inp, h) => {
    const F = b.flags, u = b.player?.u;
    if (K1220OC && u?.alive && !F.ending && u.pos.x > GATES.main.x + 2 && u.pos.x < GATES.main.x + 30 && Math.abs(u.pos.z - GATES.main.z) < 25 &&
        ((F.k15on && F.k15stage === 'omote') || (b.phase === 'hondo' && !F.k15stage))) {
      inp.leftPressed = false; inp.chargeHold = false; inp.guardHold = false;
      if (b.player.lock) inp.e.add('KeyQ');
      h.goTo(b.player, inp, PT.gateIn.x, PT.gateIn.z, 1.5);
      return;
    }
    return k15c(b, inp, h);
  };
}
{ const K1219OC = !(typeof location !== 'undefined' && /[?&]k1219oc=0(&|$)/.test(location.search));
  const k15b = honnoji.botBrain;
  honnoji.botBrain = (b, inp, h) => {
    const F = b.flags, u = b.player?.u;
    if (K1219OC && u?.alive && F.k15on && (F.k15stage === 'en' || F.k15stage === 'kairo') && u.pos.x > GATES.main.x + 2 &&
        !(b.army.threats || []).some((o) => o.alive && o.team !== u.team && (o.atk?.target === u || o.swing?.target === u && !o.swing.done) && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 2.5)) {
      const at = F.k15at?.at?.() || PT.omote;
      inp.leftPressed = false; inp.chargeHold = false; inp.guardHold = false;
      if (b.player.lock) inp.e.add('KeyQ');
      h.goTo(b.player, inp, at.x, at.z, 2);
      return;
    }
    return k15b(b, inp, h);
  };
}
// 11/18 K358（司令塔：構えの自動化を試す）：表門が破れた後は、侍・武将の刃が届く直前（0.6秒）に構える。
//   act bot は退く時しか構えず、本堂の内で侍の一太刀（構えずに受けると命の六割）を受け続けて倒れていた。人が遊ぶ時と同じく、届く刃は受けてから突く。
{
  const brain0 = honnoji.botBrain;
  honnoji.botBrain = (b, inp, h) => {
    const r = brain0(b, inp, h);
    const F = b.flags, u = b.player?.u;
    if (!u?.alive || b.G?.lord || (F.hp || 0) < 4) return r;
    for (const o of b.army.threats || []) {
      if (!o.alive || o.team === u.team || o.fleeing || o.noTarget || (o.type !== 'samurai' && o.type !== 'busho') || Math.abs(o.pos.y - u.pos.y) >= 3) continue;
      const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (d > (o.reach || 2.8) + 0.8) continue;
      const swing = o.swing && !o.swing.done && o.swing.target === u;
      const atk = o.atk && !o.atk.bow && !o.atk.ranged && o.atk.target === u;
      if (!swing && !atk) continue;
      const soon = swing ? Math.max(0, o.swing.dur * o.swing.at - o.swing.t) : o.atk.t;
      if (soon > 0.6) continue;
      b.player.yaw = Math.atan2(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      inp.guardHold = true; inp.leftPressed = false; inp.chargeHold = false;
      break;
    }
    return r;
  };
}
// 12/26 14:40 UTC クラウド本能寺の持ち主（act bot 0854-3：町へ退く段（F.hp 9・shisha）で本人が moveLim の南東の隅 (230,230) に千秒貼り付き、
//   使者の家（北の (50,-160)）へ戻らず時が切れた。1424・0955 などでは出ず、どの頭が隅を指したかは跡から取れない）：
//   この段で本人が戦場の隅（縦横とも端から十二m 内）に入り、四m 内に敵が居なければ、どの頭よりも先に使者の家の戸口へ歩かせる。?k1226sm=0 で前
const K1226SM = !(typeof location !== 'undefined' && /[?&]k1226sm=0\b/.test(location.search));
{
  const brain0 = honnoji.botBrain;
  honnoji.botBrain = (b, inp, h) => {
    const F = b.flags, u = b.player?.u, lim = b.world?.def?.moveLim || 230;
    // 12/26 14:50 足し（act bot 1438：使者の段で気力が尽き〔dpBack・退き〕、追う木戸の明智勢から逃げ続けて (44,-95)→(172,-68)→(230,17)→(229,122) と
    //   町の東の外（段の敵はみな x 60 より西）へ二百m 流れた）：北の口から先の段（F.step 5〜）で町の東の外（x 125 より東）か戦場の端（十二m 内）へ出たら、
    //   命が四割あるうちは八秒続けて使者の家の戸口の方へ戻す（境で行き来しないよう八秒保つ）
    const edge = Math.abs(u?.pos.x) > lim - 12 || Math.abs(u?.pos.z) > lim - 12 || u?.pos.x > 125;
    if (K1226SM && u?.alive && !b.G?.lord && F.hp === 9 && (F.step || 0) >= 5 && edge && u.hp >= u.maxHp * 0.4) F.k1226smUntil = b.t + 8;
    const back = K1226SM && u?.alive && !b.G?.lord && F.hp === 9 && !b.over && !F.ending && F.k1226smUntil > b.t;
    if (back || K1226SM && u?.alive && !b.G?.lord && F.hp === 9 && !b.over && !F.ending &&
        Math.abs(u.pos.x) > lim - 12 && Math.abs(u.pos.z) > lim - 12 &&
        !b.army.nearestEnemy(u, 4, (o) => !o.fleeing && !o.noTarget && !o.isStruct)) {
      inp.k.clear(); inp.leftPressed = false; inp.guardHold = false; inp.chargeHold = false; inp.quickCmd = null;
      if (b.player.lock) inp.e.add('KeyQ');
      h.goTo(b.player, inp, SHISHA_DOOR.x, SHISHA_DOOR.z, 1.5); inp.runHeld = true;
      F.k1226smN = (F.k1226smN || 0) + 1;
      return true;
    }
    return brain0(b, inp, h);
  };
}
// 12/26 15:00 足し（act bot 1444-2：使者の段の段の頭〔b_depth の dp.on〕の間は playbot がこの戦の botBrain を通さず depthBot だけを回すので、
//   上の戻しが一度も効かず、本人が (-229,-229) の北西の隅で塀越しの明智勢へ押し続けて九百秒・時切れ）：町の外か端に出た時だけ botBrainDepth を立て、
//   この戦の頭（上の戻し）を通す。ふだんの段の間は今まで通り depthBot（b_k11_sanadamaru.js と同じ形）。?k1226sm=0 で前
Object.defineProperty(honnoji, 'botBrainDepth', { configurable: true, enumerable: true, get() {
  const rt = honnoLive, F = rt?.flags, u = rt?.player?.u;
  if (!K1226SM || !F || !u?.alive || rt.G?.lord || F.hp !== 9 || (F.step || 0) < 5) return false;
  const lim = rt.world?.def?.moveLim || 230;
  if ((Math.abs(u.pos.x) > lim - 12 || Math.abs(u.pos.z) > lim - 12 || u.pos.x > 125) && u.hp >= u.maxHp * 0.4) F.k1226smUntil = rt.t + 8;
  return F.k1226smUntil > rt.t;
} });
honnoji.depth = (rt) => (rt.G?.lord ? null : HONNOJI_DEPTH);   // 寺を囲む明智一万三千（軽い備）
// 12/12 物差し（docs/specs/all_battles_friend_rules_1212.md 問い1）：細かい段の札を、まとめた任務の名で出す（段の判定・ピンは変えない）
const K1212_GROUPS = [
  [/茶席|能を|おそばに控え|寝床|外の様子|急報|何事か|下知を聞け/, '上様のおそばに控え、異変を知らせる'],
  [/表門|表庭|表の庭|門の口|境内/, '表門で明智勢を防ぐ'],
  [/本堂|回廊|渡り廊下|奥へ退く|控えの間|奥の間|広間|御殿の口|御殿の奥|奥の印|火を放て|信長のもとへ|信長を守れ|信長と/, '御殿の奥で上様を守る'],
  [/裏門|西の口|町へ退き|西の通り|二条|西の門|門を支えた|織田の者|御所の侍/, '裏門から落ち、二条で信忠様を守る'],
  [/木戸|使者|追手|先手|鉄砲組|辻/, '京の町を抜け、知らせを届ける'],
];
honnoji.missionGroups = K1212_GROUPS;
if (honnoji.missionHeading) honnoji.missionHeading = monoHeading(K1212_GROUPS, honnoji.missionHeading);
export { honnoji };
// 12/08 クラウドし（K781 もしも編 if06 本能寺、信長の脱出）：京の町並み・本能寺の境内・二条御所の塀と主殿だけを建てる（織田編の setup の組み立てと同じ並び）。
//   台本・明智の寄せ・火・上様の動き・門の扉は作らない（もしも編の軽い型が段を出す）。門は開いたまま（裏門から寺の外へ出られる）
export function* honnoSceneBuild(rt) {
  const W = rt.world, F = rt.flags;
  const inCompound = (x, z) => inTera(x, z, 6) || (Math.abs(x - NIJO.x) < NIJO.h + 8 && Math.abs(z - NIJO.z) < NIJO.h + 8);
  const hutBatch = makeSimpleBatch(), cull = !globalThis.__apx?.nocull;
  let k = 0;
  for (const sx of [-54, 0, 54]) for (const sz of [-54, 0, 54]) {
    for (const [dx, dz, r] of [[-14, -20, 0], [0, -20, 0], [14, -20, 0], [-14, 20, Math.PI], [0, 20, Math.PI], [14, 20, Math.PI], [-20, -6, Math.PI / 2], [-20, 8, Math.PI / 2], [20, -6, -Math.PI / 2], [20, 8, -Math.PI / 2]]) {
      const x = sx + dx, z = sz + dz;
      if (inCompound(x, z) || onTownStreet(x, z, 7)) continue;
      hut(W, x, z, 7 + (k % 3), 5, r + Math.PI, { ita: true, wall: k % 2 ? 0x6e5a40 : 0x7b6448, h: 2.4, batch: hutBatch, cullHidden: cull });
      k++;
    }
    if (sz === 54) yield;
  }
  teraStreetRows(W, hutBatch);
  yield;
  for (const z of [-84, -92.5, -108, -116.5, -135, -143.5]) for (const sd of [-1, 1]) {
    hut(W, KYO_ST + sd * 7, z, 7 + (k % 2), 5, sd < 0 ? Math.PI / 2 : -Math.PI / 2, { ita: true, wall: k % 2 ? 0x6e5a40 : 0x7b6448, h: 2.4, batch: hutBatch, cullHidden: cull }); k++;
  }
  rt.scene.add(machiKido(W, OUT.x, OUT.z + 1), well(W, KYO_ST + 3.5, -152), well(W, -8, 62), well(W, -74, 57));
  yield;
  F.T = yield* buildTeraSteps(rt, { nijo: { x: NIJO.x, z: NIJO.z, h: NIJO.h, gates: [{ side: 'w', w: 7.4 }, { side: 'n', w: 4 }] } });
  try { protectTempleCamera(rt, F.T); } catch (e) { console.warn('if06 寺のカメラ', e); }
  yield;
  const wallBatch = makeKitBatch();
  F.nwall = compound(rt, NIJO, 'w', 7.4, wallBatch);
  finalizeKitBatch(rt, wallBatch);
  rt.scene.add(templeGateWood(rt, kabukimon(W, NIJO_GATE.x, NIJO_GATE.z, 7.4, Math.PI / 2)));
  yield;
  F.nijoRoom = buildRoom(rt, NIJO.x + 2, NIJO.z - 2, { w: 16, d: 11, kind: 'goten', profile: 'honnoji_nijo', rot: -Math.PI / 2, night: true });
  F.nijoRoom.inside.name = '二条御所'; F.nijoRoom.inside.where = '二条御所の奥の間'; F.nijoRoom.inside.keepExterior = 90;
  buildNijoAnnex(rt);
  yield;
  finalizeSimpleBatch(rt, hutBatch);
}
// もしも編の軽い型が使う地面（moveWay は織田編の段に結ばれているので写さない）
export const honnoWorldLite = () => { const d = Object.getOwnPropertyDescriptors(honnoji.world); delete d.moveWay; return Object.defineProperties({}, d); };
// bot の足跡に御殿の守りの数を足す（E 守りに掛かった・h 守った秒・g 上様への道のり・k 今の段の作り）
honnoji.botDbg = (b) => { const F = b.flags; if (F.hp === 6) { const u = b.player.u, e = b.army.nearestEnemy(u, 12); return `G${F.mvGuide ? F.mvGuide.x.toFixed(0) + ',' + F.mvGuide.z.toFixed(0) : '-'}d${(F.moveDistance ?? -1).toFixed(0)}m${u.moveTo ? 'M' : ''}e${e ? Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z).toFixed(1) + (e.group?.name || '') : '-'}k${F.k15stage || ''}ng${F.nbG?.order || ''}${F.nbG?.pathIdx ?? ''}`; } return F.hp === 7 ? `${F.lastEngaged ? 'E' : ''}h${(F.lastHold || 0).toFixed(0)}g${(F.guardDistance ?? -1).toFixed(0)}${F.k15stage || ''}f${(F.foes || []).reduce((n, g) => n + (g.units || []).filter((u) => u.alive).length, 0)}` : (F.k15stage || '') + (F.k15at ? ':' + F.k15at.id : F.k15fight ? ':track' : ''); };
// 11/19 クラウドさ（kaito_now 2「寺の四方の通りを明智の本物の兵で埋める」）：携帯は備ごとに 9 人で、四方の通りが数人ずつにしか見えなかった。
//   携帯も備ごとに史料の 0.8%・24 人まで（六つの備で百四十余り。本物の上限 250 は同じ・寺の中の兵の枠は先に取る）
honnoji.depthRealTouch = { rate: 0.008, max: 24 };
// 11/20 クラウドわ（kaito_now 2）：寺を囲む通りの備は初めから通りに居る。見える所に湧かせない共通の出し方（guardSpawn）が南の通りの光秀の備を
//   町家の列の裏 (-88,160) へずらし、兵が家の列に詰まって重なり（描かずの記録 15秒 重なり23組）、持ち場も家の裏へ移されていた。通りの持ち場にそのまま立てる
honnoji.depthRealNoGuard = true;
honnoji.noWallFlagRing = true;   // P7：塀の外の桔梗の幟は K425（honnoRing の wall）が先に立てる。共通の幟（wall_volley.js wallFlagRing）は重ねない
honnoji._k454 = { doorEntry, akechi, uS, uA };   // 確かめ用（prototype/tools/_k449_probe.mjs の戸を開けて入る写真）
honnoji.siegeNoDrops = true;   // K432（kaito 11/20「兵もいないのに門から岩のような物が流れてくる」）：城攻め共通（siege_feel.js drop）の門の石と矢は、櫓も塀の上の守りも無い寺の表門から湧いて見えた
// 11/29 02:40 クラウド 本能寺の持ち主（K582 act bot 0219 の倒れ 612秒：本堂の段で本人が築地の内 (-54,45) にいる時、油小路の西の後備え（x=-196 の通り）の
//   「油小路の西の備 七・四」が本人に斬りかかり倒した）：共通の後からの付け直し（fujin_place.js lateAttach・11/28）が通りの後備えを寺へ入る明智の将に付け、
//   付いた塊が将の寄せに付いて築地の内まで来ていた。寺の内の寄せは筋書き（akechi）が出すので、布陣の明智の塊は将に付いて動かず通りの持ち場で囲む
honnoji.fujinFollowHold = (rt, g) => g?.team === 1;
honnoji.volleyHoldSafe = true;   // 四方の通りで待つ明智の備を塀の上から撃たない（siege_feel.js volley・kaito_now 2）
// 11/20 クラウドさ（K439）：二条御所（段3）より後は、寺を囲む備を本物にしない（toNijo で片付けた通りの備を二条の場面に立て直さない）
honnoji.depthReal = (rt) => !(rt.flags.step >= 3);

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more2.js
import { odaMore2 } from "./oda_more2.js";
import { F72LEAK } from './f72_rows.js';
import { drainSteps } from './setup_steps.js';
import { buildRoomK } from './interior_parts.js';
import { finalizeSimpleBatchK, finalizeKitBatchK } from './props.js';
import { campK } from './b_mid.js';
import { timeslipFieldK } from './timeslip_field.js';
import { allyGroupK } from './bhelp.js';
const HONNO_HEAD_ONLY = (r) => r.flags.k15stage === 'zenya' || r.flags.k15stage === 'shizuka';   // 12/23 F72（?f72leak=1）：下の honnoGoalBoard の訳
odaMore2(honnoji, 'honnoji', (rt) => { const F = rt.flags; return !(F.ending || rt.over || !rt.player.u.alive) && F.step === 7 && !honnoji.goals5(rt).slice(0, 4).find((g) => !g.check(rt)); });
