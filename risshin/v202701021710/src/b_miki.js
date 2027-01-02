// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { maeKatta } from './cleared.js';
import { kokugen } from './kokugen.js';
import { litWood } from './lit_wood.js';
import { retreatRunFromBlade, retreatAttacker, retreatLeavesBlades } from './bot_retreat.js';
import { loneGeneralTick } from './lone_general.js';   // K468（11/30 kaito2 毎時二）：単騎の敵将を自分の組の真ん中へ
import { isTouch } from './touch.js';
import { tedoMemCap } from './tedorigawa/yasumi.js';   // K659 携帯の本物の兵の間引き（共通・上限を越える時だけ）
import { fujinRealN } from './fujin_layout.js';
import { aheadOf, inStage } from './scene_beats.js';
import { useTerrain } from './asset_manifest.js';
import { demSample } from './dem.js';
import { fireGlow } from './fire_glow.js';
// 三木城・平田と大村の合戦（天正七年九月十日）。城外の兵糧搬入阻止。
// 城は南東、平田・大村は北西、平井山の本陣は本丸の東北東。局地の兵数は復元。
import { rosterPlan, rosterBuild } from './jinkei_roster.js';
import { nobori, hut, yagura, tawara, takataba, jinmaku, shogi, dorui, umatsunagi, hyoro, village, kabukimon, makeSimpleBatch, pushSimpleBatch, finalizeSimpleBatch, kitIndex, packAttr, palisade, castleBoardFence, hatazao, jindaiko, solidCircle, solidRect, solidSeg, SOLIDS } from './props.js';
import * as THREE from 'three';
import { isEn, addEn } from './i18n.js';
if (isEn()) import('./i18n_miki.js').then((m) => addEn(m.default)).catch(() => {});   // K516 英語の時だけ三木の字の表を読む
const MK_V = new THREE.Vector3();   // 逃げ残りが画の外かを見る使い回しの点
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { nabe, paintGeo, farFireDots } from './props.js';
import { bodyGeometry, UNIT_NIGHT } from './units_model.js';
import { rockShape, rockTuftShape, groundRocks } from './rock_shape.js';
import { dirtTex, mudTex, leafTex } from './nature.js';
import { lookKey } from './units_look.js';
import { lodSwap, flagMaterial } from './units_flags.js';
import { WIND_STATE } from './world.js';
import { setCastleMask } from './castle_mask.js';
import { monomi, horiboriHeight } from './castle_parts.js';
import { denseCamp } from './castle_bldg.js';
import { gradeOf, copyGrade } from './grade.js';
import { MIKI_JO, MIKI_KURUWA, MIKI_HONJIN_OFFSET, MIKI_ROAD, TSUKESHIRO_CHAIN, MIKI_BRANCHES, MIKI_HORI, MIKI_FORTS as BASE_FORTS, K1991M } from './castles/miki.js';
import { placeGroup } from './b_opening.js';
import { RANKS } from './state.js';
import { weatherSees } from './weather_gameplay.js';
import { jikanOn, jikanPin } from './k780_jikan.js';
import { retryClockOnTimeUp } from './battle_retry.js';
import { S as SETTINGS, MEM_TIGHT } from './settings.js';
import { gauss, enemyGroup, allyGroup, nm, ringWall, wallLine } from './bhelp.js';
import { wallShooters } from './wall_volley.js';   // K499 12/05 kaito2 毎時：平田の井楼の上から鉄砲が撃つ
import { dress, gone as groupGone } from './b_inabayama.js';
import { sightScreenUnit } from './battle_sight.js';
import { seenSpot } from './spawn_sight.js';
// 15分の段（kaito 11/8 夜・docs/oda15_plan_1108.md の 26）：段の中身は miki/ に一段一ファイル
import * as MK_OPEN from './miki/kaimaku.js';
import * as MK_YOIN from './miki/yoin.js';
import * as MK_DESHIRO from './miki/deshiro.js';
import { NAKA } from './naka.js';
import * as MK_KIGA from './miki/kiga.js';
// 深手で戦えない兵だけが残っても、敵の寄せが続くとは数えない。
const gone = (g) => groupGone(g) || g.units.every((u) => !u.alive || u.hp <= 0 || u.gone || u.dying || u.fleeing || u.woundOut || u.noTarget);
import { camp } from './b_mid.js';
import { timeslipField } from './timeslip_field.js';
import { dressStage } from './stage_dress.js';
import { makeKakoi, advanceDay, campWear, kakoiEvent } from './kakoi.js';
import { VIEW } from './viewport.js';
import { chargeFujinBlocks } from './mass_charge.js';   // K467
import { sideGuard } from './guard_refill.js';   // 11/17 K365：innerWidth を毎コマ読まない（札を書き換えた後の配置のやり直しを避ける）
const MIKI_LONE_OPTIONS = { noJoin: true };
const MIKI_SIDE_OPTIONS = { key: '_mikiSgT', cd: 15, hp: 0.7 };

const MIKI = { x: 70, z: 30 };
// 写真の裏方小屋・井楼の足元。道具は陣内の後ろへ寄せ、門と荷駄道には置かない。
// 近景の小物は結合し、遠景には既存の俵を残す。支度時だけ形を作る。
function mikiCampStores(rt) {
  const W = rt.world, material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 5);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const hoop = new THREE.TorusGeometry(1, .035, 3, 10);
  const pose = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  const parts = [];
  const piece = (shape, x, y, z, sx, sy, sz, color, rot = 0) => {
    pose.position.set(x, y, z); pose.rotation.set(0, rot, 0); pose.scale.set(sx, sy, sz); pose.updateMatrix();
    parts.push(paintGeo(shape, color).applyMatrix4(pose.matrix));
  };
  const beam = (ax, ay, az, bx, by, bz, radius, color) => {
    dir.set(bx - ax, by - ay, bz - az);
    pose.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    pose.quaternion.setFromUnitVectors(up, dir.clone().normalize());
    pose.scale.set(radius, dir.length(), radius); pose.updateMatrix();
    parts.push(paintGeo(cylinder, color).applyMatrix4(pose.matrix));
  };
  // 薪の木口、予備の竿、縄の輪、桶の板と箍。小物の形は二つの陣で使い回す。
  for (let row = 0; row < 3; row++) for (let j = 0; j < 5 - row; j++) {
    const x = -1.25 + j * .17 + row * .085, y = .12 + row * .14;
    beam(x, y, -.8, x + .04, y + .03, .35 + (j % 2) * .14, .085, j % 2 ? 0x67513b : 0x847057);
  }
  for (let i = 0; i < 5; i++) beam(-1.7 + i * .13, .1, -.9,
    -1.6 + i * .13, .52, -3.7 + (i % 2) * .2, .035, 0x9d8c62);
  piece(box, -.5, .11, -1.6, 1.4, .16, .7, 0x69513a);
  for (let i = 0; i < 8; i++) piece(box, -.5 + i * .17, .22, -1.6, .14, .07, .72, 0xa18c61);
  for (let i = 0; i < 3; i++) {
    const g = paintGeo(hoop, 0x8b7b56); g.rotateX(Math.PI / 2);
    g.scale(.29 + i * .025, 1, .29 + i * .025); g.translate(-.45, .28 + i * .035, -1.6); parts.push(g);
  }
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    piece(box, .7 + Math.sin(a) * .27, .28, -1.6 + Math.cos(a) * .27,
      .13, .5, .055, i % 2 ? 0x8c7654 : 0x786042, a);
  }
  for (const y of [.12, .42]) {
    const g = paintGeo(hoop, 0x484336); g.rotateX(Math.PI / 2);
    g.scale(.29, 1, .29); g.translate(.7, y, -1.6); parts.push(g);
  }
  const geometry = mergeGeometries(parts); parts.forEach(g => g.dispose());
  cylinder.dispose(); box.dispose(); hoop.dispose();
  const pot = nabe(W, 0, 0, { fire: false }); pot.position.set(1.3, 0, .3);
  for (const [x, z] of [[HIRATA.x - 3, HIRATA.z - 9], [HONJIN.x - 7, HONJIN.z - 13]]) {
    const lod = new THREE.LOD(), near = new THREE.Group();
    const stores = new THREE.Mesh(geometry, material); stores.receiveShadow = true;
    // 鍋は道具置き場の原点から離れる。斜面でも焚き火と同じ足元へ据える。
    const ground = W.heightAt(x, z), potGround = W.heightAt(x + 1.3, z + .3);
    const cooking = pot.clone(); cooking.position.y = potGround - ground;
    near.add(stores, cooking); lod.addLevel(near, 0); lod.addLevel(new THREE.Group(), 65);
    lod.position.set(x, ground, z); rt.scene.add(lod);
    // 炎上ではなく炊事の細い煙。既存の風・煙の共有枠へ二本だけ入れる。
    W.addSmokeColumn(x + 1.3, potGround + .15, z + .3, { size: .22 });
    const f = W.addFire(x + 1.3, z + .3, { h: .08, size: .16, lightRadius: 2, smoke: false });
    W.batchFireFlames(f.flame, f.inner);
  }
}

// 刈田の縁に残る株と稲束。田の中央・畦・街道を空け、戦う兵の数も密度も保つ。
function mikiHarvest(rt) {
  const W = rt.world, material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const stalk = new THREE.CylinderGeometry(.018, .027, 1, 3);
  const parts = [], pose = new THREE.Object3D();
  for (const [cx, cz, w, d] of HARVEST_FIELDS) {
    for (let row = 0; row < 3; row++) for (let i = 0; i < 24; i++) {
      const x = cx - w / 2 + 3 + (w - 6) * i / 23, z = cz - d / 2 + 3 + row * .65;
      if (ROADS.some(pts => pts.some((p, j) => j && lineDistance(x, z, ...pts[j - 1], ...p) < 5))) continue;
      for (let k = 0; k < 3; k++) {
        const h = .16 + .035 * ((i + row + k) % 4);
        pose.position.set(x + k * .065 - cx, W.heightAt(x, z) - W.heightAt(cx, cz) + h / 2, z - cz);
        pose.rotation.set(.12 * k, i, .1 * row); pose.scale.set(1, h, 1); pose.updateMatrix();
        parts.push(paintGeo(stalk, (i + k) % 2 ? 0x8c8053 : 0xafa06d).applyMatrix4(pose.matrix));
      }
    }
    // 天日干しの小さな束。大きな藁山を作らず、田の隅に三束だけ置く。
    for (let bundle = 0; bundle < 3; bundle++) {
      const x = cx + w / 2 - 4 - bundle * 1.2, z = cz + d / 2 - 4;
      if (ROADS.some(pts => pts.some((p, j) => j && lineDistance(x, z, ...pts[j - 1], ...p) < 5))) continue;
      for (let k = 0; k < 9; k++) {
        const a = k * Math.PI * 2 / 9;
        pose.position.set(x - cx + Math.sin(a) * .14, W.heightAt(x, z) - W.heightAt(cx, cz) + .42, z - cz + Math.cos(a) * .14);
        pose.rotation.set(Math.cos(a) * .26, 0, -Math.sin(a) * .26);
        pose.scale.set(2, .85, 2); pose.updateMatrix();
        parts.push(paintGeo(stalk, k % 2 ? 0xa49765 : 0x85754b).applyMatrix4(pose.matrix));
      }
    }
    const geometry = mergeGeometries(parts); parts.forEach(g => g.dispose()); parts.length = 0;
    const lod = new THREE.LOD(), mesh = new THREE.Mesh(geometry, material); mesh.receiveShadow = true;
    lod.addLevel(mesh, 0); lod.addLevel(new THREE.Group(), 85);
    lod.position.set(cx, W.heightAt(cx, cz), cz); rt.scene.add(lod);
  }
  stalk.dispose();
}
// 持ち場の道の足もとに散る藁くず・小石。平らな泥に細かな凸凹を足す（当たり無し・一つに合わせる）。
function mikiRoadLitter(rt) {
  const W = rt.world, sp = miki.spawn, pose = new THREE.Object3D(), parts = [];
  const straw = new THREE.BoxGeometry(.34, .012, .018), stone = new THREE.IcosahedronGeometry(.07, 0);
  let seed = 7919; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 520; i++) {
    const a = rnd() * Math.PI * 2, r = 3 + Math.sqrt(rnd()) * 38, x = sp.x + Math.cos(a) * r, z = sp.z + Math.sin(a) * r;
    if (roadBlend(x, z) < .5) continue;
    const y = W.heightAt(x, z);
    if (i % 3) {
      pose.position.set(x, y + .012, z); pose.rotation.set(0, rnd() * 6.28, 0); pose.scale.set(.6 + rnd(), 1, 1);
      pose.updateMatrix(); parts.push(paintGeo(straw, [0xb59f64, 0x9a8650, 0xc2ad72][i % 3]).applyMatrix4(pose.matrix));
    } else {
      const sc = .5 + rnd() * 1.1;
      pose.position.set(x, y + .02 * sc, z); pose.rotation.set(rnd() * 3, rnd() * 3, 0); pose.scale.set(sc, sc * .6, sc);
      pose.updateMatrix(); parts.push(paintGeo(stone, [0x6b6358, 0x4e463c, 0x7d7466][i % 3]).applyMatrix4(pose.matrix));
    }
  }
  if (!parts.length) return;
  const geometry = mergeGeometries(parts); parts.forEach(g => g.dispose());
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true })); mesh.receiveShadow = true;
  const lod = new THREE.LOD(); lod.addLevel(mesh, 0); lod.addLevel(new THREE.Group(), 70); rt.scene.add(lod);
  straw.dispose(); stone.dispose();
}
// 三木だけの見た目の補修。川床・浅瀬・兵の道は変えない。
function mikiScenery(W) {
  // 出陣札で時間が止まっている間も、山の霞を夜の空へ合わせる。
  W.mountU.hazeCol.value.copy(W.scene.fog.color);
  W.mountU.vis.value = W.look.vis;
  W.prepareNight();
  // 遠い杉は一枚の全木の形。枝一本の絵を縦に伸ばさず、幹はそのまま残す。
  // 葉だけを頂点処理で視点へ向け、横から見た細い三角板も避ける。
  const farCedar = W.farTreeMeshes?.[0];
  if (farCedar) {
    const mat = farCedar.material, compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.map = leafTex('treeCedar');
    mat.onBeforeCompile = function (sh, renderer) {
      compile.call(this, sh, renderer);
      sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          if (uv.x >= 0.0) {
            mat4 cedarWorld = modelMatrix * instanceMatrix;
            vec3 cedarEye = cameraPosition - cedarWorld[3].xyz;
            vec2 cedarFacing = vec2(dot(cedarEye, normalize(cedarWorld[0].xyz)), dot(cedarEye, normalize(cedarWorld[2].xyz)));
            cedarFacing /= max(length(cedarFacing), 0.001);
            transformed.xz = vec2(cedarFacing.y, -cedarFacing.x) * position.x;
          }
        #endif`);
    };
    mat.customProgramCacheKey = () => key + '|miki-whole-cedar';
    mat.needsUpdate = true;
  }
  // 葉の透過光を月夜の量へ落とす。幹・葉・遠い写しで同じ夜の値を使い、
  // 未明の杉だけが白い氷柱のように光らないようにする。朝は元の受光へ戻る。
  const treeMaterials = new Set();
  for (const mesh of [...(W.treeMeshes || []), ...(W.farTreeMeshes || [])]) {
    const mat = mesh.material;
    if (!mat || treeMaterials.has(mat)) continue;
    treeMaterials.add(mat);
    const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.onBeforeCompile = function (sh, renderer) {
      compile.call(this, sh, renderer);
      sh.uniforms.mikiTreeNight = W.nightU;
      sh.fragmentShader = 'uniform float mikiTreeNight;\n' + sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight *= mix(1.0, 0.32, mikiTreeNight);\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = () => key + '|miki-tree-night';
    mat.needsUpdate = true;
  }
  // 月明かりのある未明。既存の星を間引き、空一面の粒を雪のように見せない。
  if (W.stars) {
    W.stars.geometry.setDrawRange(0, 240);
    W.stars.material.size = 1; W.stars.material.opacity = .24;
  }
  for (const st of W.def.streams || []) {
    const geo = st.mesh.geometry, p = geo.attributes.position, flow = geo.attributes.waterFlow;
    const bank = new Float32Array(p.count);
    const surface = st.surface, rows = surface.length / 3;
    for (let row = 0; row < rows; row++) {
      const before = Math.max(0, row - 1) * 3, after = Math.min(rows - 1, row + 1) * 3;
      const dx = surface[after] - surface[before], dz = surface[after + 1] - surface[before + 1];
      const len = Math.hypot(dx, dz) || 1, x = surface[row * 3], z = surface[row * 3 + 1];
      // 折れ目の前後の向きをつなぎ、岸の幅もゆるく揺らす。判定の川幅の内側に収める。
      const width = st.w - .18 - .12 * Math.sin(x * .31 + z * .13);
      // 坂の川床は中央より岸寄りが低い。描いた三角形の低い所も調べ、腰まで水に埋めない。
      // 頂点の間も半歩ずつ調べる。準備時だけ行い、描く高さと深さの判定を同時に下げる。
      let level = surface[row * 3 + 2];
      for (let along = -4; along <= 4; along++) for (let across = -6; across <= 6; across++) {
        const sx = x + dx / len * along * .5 - dz / len * st.w * across / 6;
        const sz = z + dz / len * along * .5 + dx / len * st.w * across / 6;
        const shallow = st.fords?.some(f => Math.abs(sx - f.x) <= f.w - 4);
        level = Math.min(level, W.heightAt(sx, sz) + (shallow ? .35 : .95));
      }
      surface[row * 3 + 2] = level;
      for (let side = 0; side < 2; side++) {
        const i = row * 2 + side, sign = side ? -1 : 1;
        p.setXYZ(i, x - dz / len * width * sign, level, z + dx / len * width * sign);
        flow.setXY(i, dx / len, dz / len);
        bank[i] = sign;
      }
    }
    // 行の間の谷底も調べる。端だけを下げても、斜めの水面が低い川床を覆ってしまう。
    // 両端を同じ量だけ下げれば、描く三角形と深さの判定を一致させたまま補える。
    for (let row = 1; row < rows; row++) {
      const a = (row - 1) * 3, b = row * 3;
      const dx = surface[b] - surface[a], dz = surface[b + 1] - surface[a + 1];
      const len = Math.hypot(dx, dz) || 1;
      let drop = 0;
      for (let along = 0; along <= 8; along++) for (let across = -12; across <= 12; across++) {
        const t = along / 8, off = st.w * across / 12;
        const x = surface[a] + dx * t - dz / len * off;
        const z = surface[a + 1] + dz * t + dx / len * off;
        const shallow = st.fords?.some(f => Math.abs(x - f.x) <= f.w - 4);
        const level = surface[a + 2] * (1 - t) + surface[b + 2] * t;
        drop = Math.max(drop, level - W.heightAt(x, z) - (shallow ? .35 : .95));
      }
      if (drop > 0) {
        surface[a + 2] -= drop; surface[b + 2] -= drop;
        for (const r of [row - 1, row]) for (let side = 0; side < 2; side++) p.setY(r * 2 + side, surface[r * 3 + 2]);
      }
    }
    geo.setAttribute('mikiBank', new THREE.BufferAttribute(bank, 1));
    p.needsUpdate = flow.needsUpdate = true;
    geo.computeVertexNormals(); geo.computeBoundingSphere();
    // 既存のさざ波・流れ・岸の泡へ、細かな波頭を同じ描画の中で足す。
    const mat = st.mesh.material, compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + '|miki';
    mat.onBeforeCompile = function (sh, renderer) {
      compile.call(this, sh, renderer);
      // 川の両端だけを湿った土色へ寄せ、細かな入り組みで直線の切り口を崩す。
      // 川床・水深・浅瀬の判定は保ち、形や描画の回数は増やさない。
      sh.vertexShader = 'attribute float mikiBank; varying float vMikiBank;\n' + sh.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n vMikiBank = mikiBank;');
      sh.fragmentShader = 'varying float vMikiBank;\n' + sh.fragmentShader;
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float mikiBankDistance = (1.0 - abs(vMikiBank)) * ${st.w.toFixed(2)};
        float mikiBankNoise = texture2D(tMacro, vWPw.xz * 0.7).r;
        if (mikiBankDistance < 0.06 + mikiBankNoise * 0.3) discard;
        diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.65, 0.64, 0.53), diffuseColor.rgb,
          smoothstep(0.15, 0.9, mikiBankDistance));
        float mikiAlong = dot(vWPw.xz, normalize(vWaterFlow + vec2(0.00001)));
        float mikiAcross = dot(vWPw.xz, vec2(-vWaterFlow.y, vWaterFlow.x));
        float mikiWave = sin(mikiAlong * 6.3 - uTime * 2.4 + sin(mikiAcross * 3.7));
        float mikiNear = 1.0 - smoothstep(25.0, 100.0, length(vWPw - cameraPosition));
        diffuseColor.rgb *= 1.0 + mikiWave * mikiNear * 0.09;
      `);
    };
    // 厚みのある川石の中心を水面へ合わせ、上半分だけを出す。形は作り直さない。
    if (st.rockMesh) {
      const rocks = st.rockMesh.geometry, rp = rocks.attributes.position;
      const sample = new THREE.SphereGeometry(1, 8, 5);
      const count = sample.index.count; sample.dispose();
      for (let start = 0; start < rp.count; start += count) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
        const end = Math.min(start + count, rp.count);
        for (let i = start; i < end; i++) {
          minX = Math.min(minX, rp.getX(i)); maxX = Math.max(maxX, rp.getX(i));
          minY = Math.min(minY, rp.getY(i)); maxY = Math.max(maxY, rp.getY(i));
          minZ = Math.min(minZ, rp.getZ(i)); maxZ = Math.max(maxZ, rp.getZ(i));
        }
        const x = (minX + maxX) / 2, z = (minZ + maxZ) / 2, depth = W.waterDepthAt(x, z);
        if (depth <= .02) continue;
        const drop = W.heightAt(x, z) + depth - (minY + maxY) / 2;
        for (let i = start; i < end; i++) rp.setY(i, rp.getY(i) + drop);
      }
      rp.needsUpdate = true; rocks.computeBoundingSphere();
    }
  }
  // 三層の山肌の色だけ変える。霞を弱めると、夜の谷の上へ黒い板が浮いて見える。
  const colors = [0x293c30, 0x40554d, 0x5b6d68];
  for (let layer = 0; layer < W.mountains.children.length; layer++) {
    const mountain = W.mountains.children[layer], mat = mountain.material;
    mat.color.setHex(colors[layer]);
    // 頂点の奥行きを変えると、視点の後ろの山まで手前の切断面を越えて伸びる。
    // 切断は通常の投影に任せ、描いた画素だけ背景の深さに置く。
    // 実際の地面と木立は手前に保ち、空へ垂れる三角形を作らない。
    mat.extensions.fragDepth = true;
    mat.fragmentShader = mat.fragmentShader.replace('gl_FragColor =', 'gl_FragDepthEXT = 0.99999; gl_FragColor =');
    const p = mountain.geometry.attributes.position, crest = mountain.geometry.attributes.crest;
    const uv = mountain.geometry.attributes.uv;
    // 夜空に細い鋸歯を足さず、既存の尾根を隣の三列ずつとつなぐ。準備時だけ行う。
    let rows = 1;
    while (rows < p.count && crest.getX(rows) > 0) rows++;
    const columns = p.count / rows - 1, tops = new Float32Array(columns);
    for (let col = 0; col < columns; col++) tops[col] = p.getY(col * rows + rows - 1);
    for (let col = 0; col <= columns; col++) {
      let top = 0;
      for (let off = -3; off <= 3; off++) top += tops[(col + off + columns) % columns] * (4 - Math.abs(off)) / 16;
      const base = p.getY(col * rows);
      for (let row = 0; row < rows; row++) {
        const i = col * rows + row, y = base + (top - base) * Math.pow(crest.getX(i), .85);
        p.setY(i, y); uv.setY(i, y);
      }
    }
    p.needsUpdate = uv.needsUpdate = true;
    mountain.geometry.computeVertexNormals(); mountain.geometry.computeBoundingSphere();
    mat.needsUpdate = true;
  }
}
// この二戦だけの固定物。竹束・土俵の形を使い回し、兵も毎コマの処理も増やさない。
export function siegeApproach(...a) { return drainSteps(siegeApproachK(...a)); }
export function* siegeApproachK(rt, pts, batch, soften = false) {
  const W = rt.world, last = pts[pts.length - 1];
  const bale = tawara(W, pts[0][0] + 4, pts[0][1], 0, 6);
  rt.scene.add(bale);
  let shieldMaterial;
  for (let i = 1; i < pts.length; i++) {
    yield 1; const [x, z] = pts[i], [ax, az] = pts[i - 1];
    const len = Math.hypot(x - ax, z - az), nx = -(z - az) / len, nz = (x - ax) / len;
    // 道の両肩へ掘った土を積む。中央の四歩は歩けるまま。
    for (const side of [-1, 1]) dorui(W, [ax + nx * 2 * side, az + nz * 2 * side, x + nx * 2 * side, z + nz * 2 * side], nx * side, nz * side, { h: .65, w: 1.4, capEnds: soften, closeBack: soften, batch });
    const shield = takataba(W, x + 4, z - 2);
    if (soften) shield.material = shieldMaterial || (shieldMaterial = mikiCoverMaterial(shield.material, 'bamboo'));
    rt.scene.add(shield);
    const m = bale.clone(); m.position.set(x + 4, W.heightAt(x + 4, z + 1), z + 1); rt.scene.add(m);
  }
  // 後ろの竹の虎落。入口を空け、夜討ちが道の横から回り込むのを防ぐ。
  yield 1; const [x, z] = pts[0], bamboo = new THREE.CylinderGeometry(1, 1, 1, 5);
  const fence = new THREE.InstancedMesh(bamboo, litWood({ color: 0x7c7847 }), 34);
  const pose = new THREE.Object3D(); let n = 0;
  for (const side of [-1, 1]) {
    yield 1; for (let j = 0; j < 15; j++) {
      const px = x + side * (4 + j * .5), pz = z + 5;
      pose.position.set(px, W.heightAt(px, pz) + .8, pz); pose.rotation.set(.2, 0, 0); pose.scale.set(.065, 1.8, .065); pose.updateMatrix(); fence.setMatrixAt(n++, pose.matrix);
    }
    for (const y of [.5, 1.2]) {
      const px = x + side * 7.5, pz = z + 5;
      pose.position.set(px, W.heightAt(px, pz) + y, pz); pose.rotation.set(0, 0, Math.PI / 2); pose.scale.set(.05, 7, .05); pose.updateMatrix(); fence.setMatrixAt(n++, pose.matrix);
    }
    rt.army.addStruct({ seg: [x + side * 4, z + 5, x + side * 11, z + 5], nx: 0, nz: 1, h: 1.8, hp: 1e9, team: 0, noTarget: true, wall: true, name: '夜討ちを防ぐ竹の柵' });
  }
  fence.castShadow = true; yield 1; rt.scene.add(fence);
  // 土を掘る足軽（本 天正の一枚）。屈んだ胴・鍬の柄・畚を固定で置く。兵ではなく景物なので毎コマの処理は無い。
  const dig = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x5c5440 }), 36);
  const dp = new THREE.Object3D(); let dn = 0;
  for (let k = 0; k < 6; k++) {
    yield 1; const t = .15 + k * .13, px = pts[0][0] + (pts[1][0] - pts[0][0]) * t - 3.2, pz = pts[0][1] + (pts[1][1] - pts[0][1]) * t + (k % 2 ? 1 : -1) * .8, gy = W.heightAt(px, pz), ry = .4 + k * .7;
    const put = (ox, oy, oz, sx, sy, sz, rx, rz) => { dp.position.set(px + ox, gy + oy, pz + oz); dp.rotation.set(rx || 0, ry, rz || 0); dp.scale.set(sx, sy, sz); dp.updateMatrix(); dig.setMatrixAt(dn++, dp.matrix); };
    put(0, .5, 0, .38, .6, .28, .5, 0);       // 屈んだ胴
    put(0, .95, .1, .2, .2, .2, 0, 0);        // 頭
    put(.3, .6, .35, .05, 1.2, .05, .9, 0);   // 鍬の柄
    put(.3, .12, .75, .3, .08, .12, 0, 0);    // 鍬の刃
    put(-.7, .14, .2, .45, .28, .35, 0, 0);   // 畚
  }
  dig.count = dn; dig.castShadow = true; yield 1; rt.scene.add(dig);
  // 築山は高さの関数で盛る。矢倉は城道の外側へ置く。
  rt.scene.add(yagura(W, last[0] + 11, last[1] - 5,
    soften ? { logFrame: true, height: 6.6, boarded: false } : {}));
}
// 竹束だけは近くで透かす。土の法面は深度を残し、下の空洞を見せない。
function mikiCoverMaterial(base, kind) {
  const mat = base.clone(), compile = base.onBeforeCompile;
  mat.transparent = kind === 'bamboo'; mat.depthWrite = kind !== 'bamboo';
  if (kind !== 'bamboo') mat.userData.camNearSolid = true;
  // 土まで明るく自発光させると陰と雨筋が消え、斜面が一枚の板に見える。
  if (mat.emissive) { mat.emissive.setHex(0x514735); mat.emissiveIntensity = kind === 'bamboo' ? .12 : .025; }
  mat.onBeforeCompile = function (sh, renderer) {
    compile.call(this, sh, renderer);
    // 前の戦の切り抜きを、法面にも小屋の土台にも残さない。
    if (kind !== 'bamboo' && sh.uniforms.camNearFade) sh.uniforms.camNearFade = { value: 0 };
    sh.vertexShader = 'varying vec3 vMikiCover;\n' + sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n vMikiCover = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vMikiCover;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      ${kind === 'bamboo' ? `float grain = fract(sin(dot(floor(vMikiCover * 24.0), vec3(12.9, 78.2, 37.7))) * 43758.5);
      diffuseColor.rgb *= mix(0.88, 1.12, grain);` : ''}
      ${kind === 'bamboo' ? `float joint = smoothstep(0.88, 0.98, fract(vMikiCover.y * 2.8));
      diffuseColor.rgb *= 1.0 - joint * 0.22;` : ''}
      ${kind === 'bamboo' ? 'diffuseColor.a *= mix(0.15, 1.0, smoothstep(1.5, 4.5, length(vMikiCover - cameraPosition)));' : ''}
    `);
    if (kind !== 'bamboo') {
      // 土粒・草の斑・雨筋の明暗を保ったまま、道と近い黄褐色へ寄せる。
      // 明るさの下限を持つ単色への置換と細かな乱数の粒は、土の絵を白く均していた。
      sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', `
        diffuseColor.rgb *= vec3(1.02, 0.99, 0.94);
        #include <alphamap_fragment>
      `);
    }
  };
  mat.customProgramCacheKey = () => base.customProgramCacheKey() + '_miki_' + kind;
  return mat;
}
function mikiFinishBatch(...a) { return drainSteps(mikiFinishBatchK(...a)); }
function* mikiFinishBatchK(rt, batch) {
  // 両面の草土の法面だけにかける。土の絵を貼る既存の処理も残す。
  for (const [mat, list] of Array.from(batch.byMat)) {
    if (!mat.vertexColors || mat.side !== THREE.DoubleSide || mat.userData.camNearSolid === false) continue;
    batch.byMat.delete(mat); batch.byMat.set(mikiCoverMaterial(mat, 'earth'), list);
  }
  yield* finalizeSimpleBatchK(rt, batch);
}
// 三木の板葺きは風雨で灰色になった古板に茶褐色の差し替え板を混ぜる。
// 既存の頂点色だけで描き、瓦指定と低い画質の形は共通部品に任せる。
function mikiHut(W, x, z, w, d, rot, o) {
  // 束だけで支えた舞台にせず、低い側の土台下を地面へ閉じる。
  // 土を突き固めた裾の外形は復元。城道と建物の当たり・床高は変えない。
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const ground = (px, pz) => W.heightAt(x + px * cs + pz * sn, z - px * sn + pz * cs);
  let floor = W.heightAt(x, z);
  for (const px of [-w / 2, w / 2]) for (const pz of [-d / 2, d / 2]) floor = Math.max(floor, ground(px, pz));
  const pos = [], uv = [];
  const vertex = (px, py, pz) => {
    const wx = x + px * cs + pz * sn, wz = z - px * sn + pz * cs;
    pos.push(wx, py, wz); uv.push((Math.abs(px) >= w / 2 ? pz : px) * 2, py * 2);
  };
  for (const [ax, az, bx, bz] of [[-w/2,-d/2,w/2,-d/2], [w/2,-d/2,w/2,d/2],
    [w/2,d/2,-w/2,d/2], [-w/2,d/2,-w/2,-d/2]]) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az));
    for (let i = 0; i < n; i++) {
      const px = ax + (bx - ax) * i / n, pz = az + (bz - az) * i / n;
      const qx = ax + (bx - ax) * (i + 1) / n, qz = az + (bz - az) * (i + 1) / n;
      const a = ground(px, pz) - .12, b = ground(qx, qz) - .12, top = floor + .15;
      for (const v of [[px,top,pz], [qx,b,qz], [px,a,pz], [px,top,pz], [qx,top,qz], [qx,b,qz]]) vertex(...v);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
  const mat = W.mikiHutBaseMaterial || (W.mikiHutBaseMaterial = mikiCoverMaterial(new THREE.MeshLambertMaterial({
    color: 0x81735b, map: dirtTex(), side: THREE.DoubleSide,
  }), 'foundation'));
  mat.userData.camNearSolid = true;
  if (o.batch) pushSimpleBatch(o.batch, geo, mat);
  else W.scene.add(new THREE.Mesh(geo, mat));
  // 小屋の壁・妻・屋根は、本人とカメラの間だけ共通の視界確保に従う。
  // 板を常に残すと、軒下で壁と屋根が画面を塞ぐ（全戦通しの三木・終盤）。
  // 元の束へ戻すので描画の区画数は増やさない。床下の土台は残す。
  const houseBatch = o.batch ? makeSimpleBatch() : null;
  const house = hut(W, x, z, w, d, rot,
    { ...o, ...(houseBatch ? { batch: houseBatch } : {}), boardRoof: true, weatheredBoards: true });
  if (houseBatch) for (const [source, list] of houseBatch.byMat) {
    const material = mikiWoodMaterial(W, source, true);
    for (const entry of list) pushSimpleBatch(o.batch, entry.geo, material, entry.part);
  }
  else if (house) mikiSolidWood(W, house, false, true);
  return house;
}
// 付城の番所・蔵も写真の低い横長の姿にする。敷地の長辺へ棟を通し、
// 元の南の庭へ長手の板戸を向ける。外周寸法・当たり・低い画質は保つ。
function mikiFortHut(W, x, z, w, d, rot, o) {
  if (w <= d) return mikiHut(W, x, z, w, d, rot, o);
  return mikiHut(W, x, z, d, w, rot - Math.PI / 2, { ...o, nagayaDoors: true });
}
const MIKI_WOOD_SOURCE = new WeakMap();
function mikiWoodMaterial(W, source, nearFrame = false) {
  const k = mikiKido(W);
  const materials = nearFrame ? k.frameMaterials : k.gateMaterials;
  let mat = materials.get(source);
  if (!mat) {
    mat = source.clone();
    // 原本は戦をまたいで共有され、二度目の戦では共通の見通し（camNear）と火の照りを巻いた後で来る。
    // 初めて見た時の処理と鍵を覚えて写し、写しへ後から同じ処理が付くようにして描き方を組み直さない（11/22 K564）。
    let first = MIKI_WOOD_SOURCE.get(source);
    if (!first) MIKI_WOOD_SOURCE.set(source, first = { compile: source.onBeforeCompile, key: source.customProgramCacheKey() });
    const compile = first.compile, key = first.key;
    mat.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      // 木戸だけは前の戦の透かしも止める。井楼は共有の視界確保へ従う。
      if (!nearFrame && shader.uniforms.camNearFade) shader.uniforms.camNearFade = { value: 0 };
      // 軒下を真っ黒な面にせず、土と空の弱い照り返しを板の色へ戻す。
      // 木目・頂点色を通した色を使い、朝には補いを半分にする。灯りは増やさない。
      shader.uniforms.mikiWoodNight = W.nightU;
      shader.fragmentShader = 'uniform float mikiWoodNight;\n' + shader.fragmentShader.replace(
        '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * mix(0.08, 0.16, mikiWoodNight);');
    };
    // 火の照りの印は最後に置く（照り付きの原本から写した物と、写しに後から照りを足した物を同じ鍵にし、
    // 二度目の戦で並びの違う描き方を組み直さない。11/22 K564 mem_cycle miki のプログラム 212→224）。
    const fire = (key.match(/\|fire-fill(-ground)?/) || [''])[0], plain = fire ? key.replace(fire, '') : key;
    mat.customProgramCacheKey = () => plain + (nearFrame ? '|miki-frame-near-fill' : '|miki-gate-solid-fill') + fire;
    mat.userData.camNearSolid = !nearFrame;
    materials.set(source, mat);
  }
  return mat;
}
function mikiSolidWood(W, root, frameOnly = false, allowNear = frameOnly) {
  // 建物の板は残す。門と井楼は近い木組みが視線を塞ぐ時だけ共通の透かしを許す。
  // 門と井楼の写しを分け、旗の布や他の戦の共有材質へ持ち越さない。
  root.traverse(mesh => {
    if (!mesh.isMesh || frameOnly && !mesh.userData.camBlock) return;
    mesh.material = mikiWoodMaterial(W, mesh.material, allowNear);
  });
}
function mikiLookout(rt, x, z, o) {
  const lookout = monomi(rt, x, z, o);
  mikiSolidWood(rt.world, lookout.mesh, true);
  return lookout;
}
function mikiGate(W, x, z, w, roof = true) { // 屋根を外しても、控柱と板扉は残す。
  // 板扉を内へ直角に開き、既存の門口と南北の通路を空ける。
  const k = mikiKido(W);
  const gate = kabukimon(W, x, z, w, 0, { doors: true, openFlat: true,
    groundedGate: true, slopeDoorBottom: true, roof, roofBackingMaterial: k.backing });
  mikiSolidWood(W, gate, false, true);
  k.gates.push(new THREE.Vector3(x, W.heightAt(x, z) + 2.4, z + .9));
  for (const side of [-1, 1]) {
    // 兵の通り道は変えず、見通しだけ描いた本柱・控柱の寸法へ合わせる。
    const px = x + side * (w / 2 + .17), base = W.heightAt(x, z);
    k.sightPosts.push({ x: px, z, half: .2, bottom: W.heightAt(px, z) - .3, top: base + 3.5 });
    k.sightPosts.push({ x: px, z: z - 1.6, half: .12, bottom: W.heightAt(px, z - 1.6) - .2, top: base + 2.5 });
    const depth = w / 2 - .05;
    Object.assign(solidRect(x + side * (w / 2 - .02), z - .1 - depth / 2, .26, depth + .12),
      { missileH: 3, missileType: 'wood' });
    // 篝は門の内側の脇へ。南の道に置くと、開戦位置と肩越しの視点の間へ
    // 炎が入り、本人の足が燃えているように見える。門口の幅は保つ。
    mikiFenceFire(W, x + side * (w / 2 + 1.3), z - 2.2, false);
  }
  return gate;
}
// 野地板の下面に垂木と木目を一枚だけ描き、全ての木戸で共有する。
function mikiKido(W) {
  if (W.mikiKido) return W.mikiKido;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = '#a78b62'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 32; i++) {
    g.fillStyle = i % 3 ? '#96805e' : '#baa17b';
    g.fillRect((i * 37) % 128, 0, 1, 128);
  }
  g.fillStyle = '#59422b'; g.fillRect(0, 0, 5, 128);
  g.fillStyle = '#705236'; g.fillRect(5, 0, 18, 128);
  g.fillStyle = '#c0a274'; g.fillRect(5, 0, 3, 128);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace;
  const backing = new THREE.MeshLambertMaterial({ map, emissive: 0x6c4c2a, emissiveIntensity: .12 });
  // 木戸の数だけ点光を増やさず、近い門の中央へ一つを付け替える。影の描き直しも増やさない。
  const light = fireGlow(0xffbe82, 0, 10, 1);
  W.scene.add(light);
  return W.mikiKido = { backing, light, gateMaterials: new Map(), frameMaterials: new Map(), gates: [], sightPosts: [], fires: [], stands: [], timer: 0 };
}
function mikiFenceFire(W, x, z, torch = true) {
  // 開始時に本人の足元へ炎を重ねない。柵や通り道は動かさない。
  if ((x - miki.spawn.x) ** 2 + (z - miki.spawn.z) ** 2 < 9 || unseen(x, z)) return;
  const k = mikiKido(W), h = torch ? 1.8 : 1.25;
  const f = W.addFire(x, z, { torch, nightOnly: true, h, size: torch ? .28 : .45, smoke: false });
  // 高画質でも既存の炎の束へ入れ、何百本の松明を二回で描く。
  W.batchFireFlames(f.flame, f.inner);
  k.fires.push(f); k.stands.push([x, W.heightAt(x, z), z, h, torch]);
}
// 柵の実際に残った区間だけに十メートル間隔で置く。門口・道・川へは出さない。
function mikiFenceTorches(W, segments) {
  let next = 5;
  for (const [ax, az, bx, bz] of segments) {
    const len = Math.hypot(bx - ax, bz - az);
    for (; next < len; next += 10) {
      const x = ax + (bx - ax) * next / len, z = az + (bz - az) * next / len;
      if (!W.inWaterAt(x, z) && !crossesRoad([x - .15, z, x + .15, z])) mikiFenceFire(W, x, z);
    }
    next -= len;
  }
}
function mikiFireStands(rt) {
  const W = rt.world;
  const k = mikiKido(W), pose = new THREE.Object3D();
  const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .055, 1, 6),
    new THREE.MeshLambertMaterial({ color: 0x94714a }), k.stands.length);
  for (let i = 0; i < k.stands.length; i++) {
    const [x, y, z, h] = k.stands[i];
    pose.position.set(x, y + h / 2 - .1, z); pose.scale.set(1, h + .2, 1);
    pose.updateMatrix(); mesh.setMatrixAt(i, pose.matrix);
  }
  W.scene.add(mesh); W.viewCull([mesh], 0, 100, false);
  // 棒の先から火だけを浮かせず、松明の燃える束と門前の篝籠を付ける。
  // 金物は一つの束へまとめ、昼も支えを残す。準備時だけ形を作る。
  const heads = makeSimpleBatch(), iron = new THREE.MeshLambertMaterial({ color: 0x302b24 });
  const wood = new THREE.MeshLambertMaterial({ color: 0x493020 });
  for (const [x, y, z, h, torch] of k.stands) {
    if (torch) {
      const bundle = new THREE.CylinderGeometry(.085, .055, .3, 6);
      bundle.translate(x, y + h - .08, z); pushSimpleBatch(heads, bundle, wood);
    } else {
      // 底の受け皿と六本の籠目。炎の根元を囲み、上は開けておく。
      const base = new THREE.CylinderGeometry(.15, .12, .06, 6);
      base.translate(x, y + h - .22, z); pushSimpleBatch(heads, base, iron);
      for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3, bar = new THREE.CylinderGeometry(.012, .012, .27, 4);
        bar.rotateZ(-.4); bar.rotateY(-a);
        bar.translate(x + Math.cos(a) * .19, y + h - .08, z + Math.sin(a) * .19);
        pushSimpleBatch(heads, bar, iron);
      }
      const rim = new THREE.TorusGeometry(.24, .015, 3, 12);
      rim.rotateX(Math.PI / 2); rim.translate(x, y + h + .04, z); pushSimpleBatch(heads, rim, iron);
    }
  }
  finalizeSimpleBatch(rt, heads);
  // 夜間の共通更新が可視状態を戻した後、炎の束を詰める直前に距離で省く。
  const before = W.scene.onBeforeRender;
  W.scene.onBeforeRender = function (renderer, scene, camera, target) {
    const p = rt.player.u.pos;
    for (const f of k.fires) {
      const visible = f.lit && (f.x - p.x) ** 2 + (f.z - p.z) ** 2 < 10000;
      f.flame.visible = f.inner.visible = visible;
    }
    before.call(this, renderer, scene, camera, target);
  };
}
function mikiKidoLight(rt, dt) {
  const W = rt.world, k = W.mikiKido;
  if (!k || (k.timer -= dt) > 0) return;
  k.timer = .5;
  const p = rt.player.u.pos;
  let nearest = null, distance = 10000;
  for (const gate of k.gates) {
    const d = (gate.x - p.x) ** 2 + (gate.z - p.z) ** 2;
    if (d < distance) { nearest = gate; distance = d; }
  }
  if (nearest) k.light.position.copy(nearest);
  k.light.intensity = nearest ? 2.4 * Math.max(W.nightAmount(), W.duskAmount()) : 0;
}
// 曲輪の両脇に屋敷と蔵をまとめる。平山城の既存の段を使い、空堀と城道には建てない。
// 配置・屋敷の外形は推定。板葺きの低い長屋を結合し、兵の数や毎コマの処理は増やさない。
function mikiResidences(...a) { return drainSteps(mikiResidencesK(...a)); }
function* mikiResidencesK(rt, q, batch) {
  const W = rt.world;
  for (const side of [-1, 1]) {
    yield 1; const x = MIKI.x + q.dx + side * q.cw * .26, z = MIKI.z + q.dz - q.cd * .2;
    const corners = [[x-13,z-5],[x+13,z-5],[x+13,z+19],[x-13,z+19]];
    const y = W.heightAt(x, z);
    if (corners.some(([px,pz], i) => Math.abs(W.heightAt(px,pz)-y) > .7 ||
      crossesRoad([px,pz,...corners[(i+1)%4]]))) continue;
    // 高画質の長屋は短辺を屋根の勾配に使う。外周の十八×七は保ち、棟を長手へ通す。
    // 妻の戸口は東の庭へ向く。旧形の棟高約七から約四・六へ下がる。
    const high = true;
    mikiHut(W, x, z, high ? 7 : 18, high ? 18 : 7, high ? Math.PI / 2 : 0,
      { ita: true, h: 2.8, wall: 0x786956, batch });
    mikiHut(W, x - 8, z + 11, 7, 5, 0, { ita: true, h: 2.3, wall: 0x665844, batch });
    // 屋敷前の板塀は中央を開け、戸口から曲輪の広場へ出られる。
    for (const [a,b] of [[-13,-3],[3,13]]) {
      for (const wall of wallLine(rt, [[x+a,z+18],[x+b,z+18]], {
        team: 1, hp: 1e9, name: '屋敷の板塀', h: 2.2, mesh: castleBoardFence,
        meshOpt: { h: 2.2, boardCap: high, plainBoards: high, batch, boardW: MEM_TIGHT ? .42 : 0 }, segLen: 10,
      })) { wall.noTarget = true; wall.wall = true; }
    }
    if (high) {
      // 写真の屋敷は主屋と小さな蔵が庭を囲む。東の蔵は戸を北へ向け、
      // 主屋の東妻から南の六歩の門口へ抜ける庭の中央を空ける。
      // 十棟までの低い板蔵を既存の束へ結合する。位置と外形は推定。
      yield 1; mikiHut(W, x + 8, z + 11, 4, 5, Math.PI,
        { ita: true, h: 2.2, wall: 0x71614e, batch });
      // 写真の屋敷構えのように、庭の脇と背にも低い柵を回す。
      // 正面の六歩の口と東妻の戸口は空ける。塀と当たりは同じ線でまとめる。
      for (const edge of [[[x-13,z+18],[x-13,z-5]], [[x-13,z-5],[x+13,z-5]],
        [[x+13,z-5],[x+13,z+18]]]) {
        for (const wall of wallLine(rt, edge, {
          team: 1, hp: 1e9, name: '屋敷囲いの柵', h: 1.5, mesh: palisade,
          meshOpt: { h: 1.5, batch }, segLen: 12,
        })) { wall.noTarget = true; wall.wall = true; }
      }
    }
    // 別所の紋は未確認なので、従来の丸の代用旗を曲輪ごとにそろえる。
    // 蔵の軒を貫かず、門脇の塀の内へ寄せる。
    rt.scene.add(nobori(W, x + 10, z + (high ? 15 : 10), BESSHO_MON, 5));
  }
}
// 城外の既存の持ち場を保ち、東・南・西にも囲みを巡らす。個々の位置は遊びの復元。
const OUTER_CHAIN = [TSUKESHIRO_CHAIN[4], [650, 420], [620, 700], [280, 715], [-100, 600], [-150, 340], TSUKESHIRO_CHAIN[0]];
const MIKI_FORTS = [...BASE_FORTS, ...OUTER_CHAIN.slice(1, -1).map(([x, z]) => ({ x, z, r: 13 }))];
// 遠い遮断線は二つの形・一つの材質でまとめる。兵・壊せる建物・毎コマの判定を増やさない。
function outerFence(rt) {
  const W = rt.world, spans = [];
  let postCount = 0;
  for (let i = 1; i < OUTER_CHAIN.length; i++) {
    const [ax, az] = OUTER_CHAIN[i - 1], [bx, bz] = OUTER_CHAIN[i];
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 12);
    for (let j = 0; j < n; j++) {
      const seg = [ax + (bx - ax) * j / n, az + (bz - az) * j / n,
        ax + (bx - ax) * (j + 1) / n, az + (bz - az) * (j + 1) / n];
      if (crossesRoad(seg) || W.inWaterAt((seg[0] + seg[2]) / 2, (seg[1] + seg[3]) / 2)) continue;
      if (unseen((seg[0] + seg[2]) / 2, (seg[1] + seg[3]) / 2)) { Object.assign(solidSeg(seg[0], seg[1], seg[2], seg[3], .15), { missileH: 2.3, missileType: 'wood' }); continue; }
      const count = Math.ceil(Math.hypot(seg[2] - seg[0], seg[3] - seg[1]) / 1.5);
      spans.push({ seg, count }); postCount += count + 1;
    }
  }
  const material = new THREE.MeshLambertMaterial({ color: 0x75634c });
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(.09, .12, 2.3, 5), material, postCount);
  const rails = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .14, .14), material, spans.length * 2);
  const dummy = new THREE.Object3D();
  let pi = 0, ri = 0;
  for (const { seg: [ax, az, bx, bz], count } of spans) {
    const ay = W.heightAt(ax, az), by = W.heightAt(bx, bz), dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
    for (let j = 0; j <= count; j++) {
      const x = ax + dx * j / count, z = az + dz * j / count;
      dummy.position.set(x, W.heightAt(x, z) + 1.05, z); dummy.updateMatrix(); posts.setMatrixAt(pi++, dummy.matrix);
    }
    dummy.rotation.set(0, -Math.atan2(dz, dx), Math.atan2(by - ay, len));
    dummy.scale.set(Math.hypot(len, by - ay), 1, 1);
    for (const h of [.7, 1.6]) {
      dummy.position.set((ax + bx) / 2, (ay + by) / 2 + h, (az + bz) / 2);
      dummy.updateMatrix(); rails.setMatrixAt(ri++, dummy.matrix);
    }
    Object.assign(solidSeg(ax, az, bx, bz, .15), { missileH: 2.3, missileType: 'wood' });
  }
  posts.castShadow = rails.castShadow = true;
  posts.computeBoundingSphere(); rails.computeBoundingSphere();
  rt.scene.add(posts, rails);
  W.viewCull([posts], 0); W.viewCull([rails], 0);
  mikiFenceTorches(W, spans.map(s => s.seg));
}
// 三木の使番だけを着せ替える。共通の姿・共有された形は書き換えない。
function mikiHoro(rt) {
  // 母衣を着けない使番には、布や骨の形も作らない。
  if (!rt.couriers.some(c => c.u.look.horo)) return;
  const vertices = [], indices = [], bones = [];
  const segments = 24, rows = 6;
  const radius = t => 0.035 + 0.095 * Math.sin(t * Math.PI * 0.8);
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2;
      // 六つのひだ。下の口は閉じず、後ろへ流れる布の裾にする。
      const r = radius(t) * (1 + 0.08 * Math.cos(a * 6));
      vertices.push(Math.sin(a) * r, -0.30 * t + 0.008 * t * t * Math.sin(a * 3),
        Math.cos(a) * r * 0.65 - 0.035 * t);
      if (j < rows && i < segments) {
        const n = j * (segments + 1) + i;
        indices.push(n, n + 1, n + segments + 1, n + 1, n + segments + 2, n + segments + 1);
      }
    }
  }
  // 布の表に沿う竹の縦骨と二つの輪。裾から骨が見える。
  const point = (a, t) => [Math.sin(a) * (radius(t) * 1.08 + 0.003), -0.30 * t,
    Math.cos(a) * (radius(t) * 1.08 + 0.003) * 0.65 - 0.035 * t];
  for (const t of [0.35, 0.9]) for (let i = 0; i < segments; i++)
    bones.push(...point(i / segments * Math.PI * 2, t), ...point((i + 1) / segments * Math.PI * 2, t));
  for (let i = 0; i < 6; i++) for (let j = 0; j < rows; j++)
    bones.push(...point(i / 6 * Math.PI * 2, j / rows), ...point(i / 6 * Math.PI * 2, (j + 1) / rows));
  // 肩から留める緒。白い布を背に直接突き刺さない。
  for (const side of [-1, 1]) bones.push(side * 0.14, 0.015, 0.14, side * 0.03, 0, 0);
  const clothGeometry = new THREE.BufferGeometry();
  clothGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  clothGeometry.setIndex(indices); clothGeometry.computeVertexNormals();
  const frameGeometry = new THREE.BufferGeometry();
  frameGeometry.setAttribute('position', new THREE.Float32BufferAttribute(bones, 3));
  const frameMaterial = new THREE.LineBasicMaterial({ color: 0x8a7047 });
  rt.flags.horoCloths = [];
  for (const c of rt.couriers) {
    if (!c.u.look.horo) continue;
    const look = { ...c.u.look, horo: 0 }, key = lookKey(look);
    // 近く用と遠く用の両方から旧い袋を除く。頭・手足・馬・旗はそのまま。
    lodSwap(c.u.body, bodyGeometry(key, look, true, 'nohead'), bodyGeometry(key, look, false, 'nohead'));
    c.u.body.userData.lookKey = key;
    const group = new THREE.Group(); group.position.set(0, 1.46, -0.36);
    const cloth = new THREE.Mesh(clothGeometry, new THREE.MeshLambertMaterial({ color: c.u.look.horo, side: THREE.DoubleSide }));
    cloth.castShadow = true;
    group.add(cloth, new THREE.LineSegments(frameGeometry, frameMaterial));
    c.u.body.add(group); rt.flags.horoCloths.push(cloth);
  }
}
// K1756-80 12/30 クラウド aimi：始まりを番所の壁の脇から木戸の内の開けた所へ（一枚目に奥の付城と篝火）・大村坂に散らばる青黒い板（刈田の水路の板が坂に載った物）を敷かない。?k1756mk=0 で前
const K1756MK = !/[?&]k1756mk=0(&|$)/.test(globalThis.location?.search || '');
const HIRATA = { x: -80, z: -64, r: 14 };
const OMURA = { x: -64, z: -118, r: 22 };
// 11/14 クラウド：act bot が九百秒たっても甚太夫に止めを刺せず負けた（守りで味方の傷は一割五分を残す）。大村へ懸かって四分たてば守りを解く
// ④（三太夫の勢）がまだ残るか。懸かりの前も残るに数える（甚太夫の命を味方に削らせない間）。
function mikiFourLeft(F) {
  // 12/25 JPjoy ⑱の十五：討つ目標に入らない別所吉親（omuraFoe が外す名のある将）まで「残り」に数え、吉親が坂に居る間は甚太夫の命が六割で止まって
  //   討てず、刻限で負けた（描かずの通し三つの種とも）。数えるのは三太夫と名の無い兵だけ（?k1325mkr=0 で前）
  return !F.omuraGo || !F.reserve || !F.reserve.units.every(u => u === F.jint || !u.alive || SAN_FLED.has(u) || (K1325MKR && u.name && u.name !== '別所三太夫') ||
    (!u.name && (u.fleeing || u.noTarget || u.woundOut || u.evacuatedWound || u.gone || u.dying || u.hp <= 0)));
}
// 11/28 12:00 クラウド 三木の持ち主（act bot --mobile 3本に2本で⑤が296・405秒続いた：輪で味方は甚太夫を狙わず、本人と甚太夫は二〜五m で打ち合わない）：
//   ⑤が九十秒続いたら輪を解き、近くの味方の槍が甚太夫へ懸かり、味方が討っても討ち取りに数える（強さ・数は同じ）
// 12/05 13:45 UTC クラウド 三木の持ち主（act bot --mobile 5本のうち2本で⑤が百秒＝甚太夫が本人の二m で命六割のまま、本人は受け続けて息0〜15・互いに傷0／
//   本人が坂の西 (-95,-71) で印の無いまま甚太夫は二十〜三十八m 先に六十秒）：⑤の刻を詰める＝甚太夫が寄る四十→十五秒・味方が囲む九十→五十秒・秀吉の手の締め百→六十秒（数・強さは同じ）
// 12/26 15:40 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1521：⑤「甚太夫を自分で討つ」が 372→433秒、本人は息11 で大村から百六十m 東 (93,-79) に居て討0 のまま、
//   六十秒の締めで秀吉の手が甚太夫を討って段が進んだ＝kaito 12/06「何もしなくても段が進むは不可」・K1497）：K1226JE＝味方が囲んで討つ五十秒・秀吉の手の締めの刻は、
//   本人が甚太夫の四十五m 内に居る間だけ進める（離れている間は止まる・甚太夫が寄る十五・四十秒は今まで通り・兵の数と強さは同じ・?k1226je=0 で前）
const K1226JE = !/[?&]k1226je=0(&|$)/.test(globalThis.location?.search || '');
const K1226JW = !/[?&]k1226jw=0(&|$)/.test(globalThis.location?.search || '');
const K1226JG = !/[?&]k1226jg=0(&|$)/.test(globalThis.location?.search || '');   // ⑤で甚太夫が戦場から外れた・戦えないまま締めが効かない時の抜け（12/26 21 UTC）
function mk5El(rt) { const F = rt.flags; return K1226JE ? (F.mk5E || 0) : rt.t - (F.mk5At ?? rt.t); }
function mikiJintLong(rt) { const F = rt.flags; return !!(F.mk5Seen && F.mk5At != null && mk5El(rt) >= 50); }
// 11/28 22:50 UTC クラウド三木（位置の記録：⑤の百十六秒後も甚太夫が命45のまま生き、味方の傷の下限と倒しの止めが残って締めが効かず戦730秒）：
//   秀吉の手の締め（mkJintEnd）の後は守りを解く
function mikiJintOpen(rt) { const F = rt.flags; return !!(F.mkJintEnd || F.omuraGo && F.omuraGoT != null && rt.t - F.omuraGoT > 240); }
// 12/25 JPjoy ⑱の十五：大村の段の刻限で負けた後の「この任務からやり直す」は、負けの十秒余り前の写し（battle_retry.js）へ戻るので、同じ刻限でまた負け続けた。
//   刻限の負けから戻した時だけ、戻した刻から段の始めと同じ猶予（懸かれの前 300秒・後 330秒）を置き直す。手を出さなければまた負ける。?k1325mkr=0 で前
const K1325MKR = !(typeof location !== 'undefined' && /[?&]k1325mkr=0(&|$)/.test(location.search));
const MK_TIMEUP = new WeakMap();   // 戦ごとの刻限の負けの刻と返した刻限。写しの外に置くので、戦を戻しても消えない
const BATTLE_LIMIT = 600;   // 11/6 fixc1901_miki（二2）：大村坂の決戦まで遊んで五〜七分（11/8 15分の段：荷駄の段から数えて十分）
// 搬入を止める間の持ち場。遠景の城域まで一人で走り抜けさせない。
const CONVOY_BOUNDS = { minX: -155, maxX: 35, minZ: -160, maxZ: 10, pushBack: 2 };
const HONJIN = { x: MIKI.x + MIKI_JO.honmaru.dx + MIKI_HONJIN_OFFSET.dx,
  z: MIKI.z + MIKI_JO.honmaru.dz + MIKI_HONJIN_OFFSET.dz };
const GATE = { x: HIRATA.x, z: HIRATA.z + HIRATA.r + 6 };
// 11/4 jin（kaito の物差し 一2）：秀吉は前線の横に立たせない。
// 11/7 fix4_miki（専門家の目・二1）：夜明け前の秀吉は平井山（城の北東）にいて、平田の陣にはいない。
//   床几の陣を平田の東に置くのをやめ、馬廻は東の道の遠く（霧の内）から、急を聞いて西へ駆ける（史実：平井山から千余騎で駆けつける）。
const HIDE_SEAT = { x: 190, z: -118 };
const HIDE_ON_ROAD = { x: 24, z: -136 };   // 東の付城の北を回り、大村へ駆けつける道の途中
// 騎馬の進路も柵の開口・草木の除外に使う。下知だけ通して柵を残さない。
// 東の田の端で止めず、合流範囲の内側まで道を通す。後列も同じ道を歩き、柵や草木は道幅の外へ置く。
// 東の付城（20, -110・半径13）は南だけが入口。中を横切ると柵と蔵で救援が止まるため、北の外を二列で回る。
const HIDE_PATH = [[HIDE_SEAT.x, HIDE_SEAT.z], [120, -120], [44, -136], [HIDE_ON_ROAD.x, HIDE_ON_ROAD.z], [-4, -136], [-20, -104], [-48, -98]];
// 11/4 jin（三2・BK4）：行き先は固定。荷駄の護衛を討つ所（大村道の西）と大村坂。
const ESCORT_AT = { x: -112, z: -54 };
// 10/31 iPhone の記憶の上限：持ち場（平田〜大村）から霧の果て（fogFar 420）より遠い付城・柵・松明は形を作らない。
// 遠い東と北の囲いの柵だけで頂点が二百万を超え、本人からは一度も見えなかった。
const PLAY_C = { x: -70, z: -80 }, SEEN_R = 460;
const unseen = (x, z) => Math.hypot(x - PLAY_C.x, z - PLAY_C.z) > SEEN_R;
const CASTLE_ROAD = MIKI_ROAD.map(([x, z]) => [MIKI.x + x, MIKI.z + z]);
const LANE = [[-190, -82], [-130, -74], [-104, -44], [-30, -40], [10, -26], [50, -8], [70, 10]];
const SALLY_PATH = [[10, -26], [10, -40], [-30, -40], [GATE.x + 8, GATE.z]];
const RESERVE_PATH = [[-80, -100], [-94, -78], [-100, -64], [-94, -50], [GATE.x - 8, GATE.z]];
const OMURA_TURNS = [{ x: -104, z: -48 }, { x: -100, z: -64 }, { x: -94, z: -78 }, { x: -80, z: -84 }, { x: -64, z: -100 }];   // 終いは大村坂の下（OMURA_FOOT）
// 城下は既存の西麓、百姓は北西の刈田側。民の人数・在所・避難路は推定復元。
// 雲龍寺と別所氏の関わり：https://www.city.miki.lg.jp/soshiki/83/2955.html
// 当時の堂の姿は確定しないため、西麓の寺の避難所を小さな仮小屋で表す。
const PEOPLE_VILLAGE = { x: -202, z: -112 };
const PEOPLE_TEMPLE = { x: -62, z: 230 };
const PEOPLE_TOWN = { x: MIKI.x + MIKI_JO.jokamachi.dx, z: MIKI.z + MIKI_JO.jokamachi.dz };
const PEOPLE_ROUTES = {
  village: [{ x: -194, z: -132 }, { x: -218, z: -158 }, { x: -232, z: -192 }],
  fields: [{ x: -130, z: -184 }, { x: -186, z: -202 }, { x: -232, z: -214 }],
  town: [{ x: -110, z: 250 }, { x: -120, z: 286 }, { x: -112, z: 310 }],
  temple: [{ x: -68, z: 235 }, { x: -72, z: 245 }, { x: -110, z: 250 }, { x: -120, z: 286 }, { x: -112, z: 310 }],
};
const PEOPLE_BANDS = [
  { x: -183, z: -120, kinds: ['farmer', 'farmer', 'woman', 'child', 'elder'], route: PEOPLE_ROUTES.village },
  { x: -130, z: -153, kinds: ['farmer', 'woman', 'child', 'farmer'], route: PEOPLE_ROUTES.fields },
  { x: PEOPLE_TOWN.x + 2, z: PEOPLE_TOWN.z - 25, kinds: ['townsman', 'merchant', 'woman', 'child', 'elder', 'townsman'], route: PEOPLE_ROUTES.town, routeEnd: 'wait' },
  { x: PEOPLE_TEMPLE.x - 2, z: PEOPLE_TEMPLE.z - 11, kinds: ['monk', 'monk', 'woman', 'child'], route: PEOPLE_ROUTES.temple, routeEnd: 'wait' },
];
// 木の当たりで避難路を塞がない。形と材質は共通の民の仕組みを使い回す。
function peopleClear(x, z) {
  if (Math.hypot(x - PEOPLE_VILLAGE.x, z - PEOPLE_VILLAGE.z) < 28 ||
      Math.hypot(x - PEOPLE_TEMPLE.x, z - PEOPLE_TEMPLE.z) < 18 ||
      Math.hypot(x - PEOPLE_TOWN.x, z - PEOPLE_TOWN.z) < 34) return true;
  for (const g of PEOPLE_BANDS) {
    let ax = g.x, az = g.z;
    for (const p of g.route) {
      if (lineDistance(x, z, ax, az, p.x, p.z) < 4) return true;
      ax = p.x; az = p.z;
    }
  }
  return false;
}
// 11/6 fixc1901_miki（九1・十1）：右上の五つ（goals5.js の miki と同じ字）。場所と行いで書き、戦の間ずっと変えない
// 11/17 iMac の検品（874×402）：②④の札が二行に収まらず「…」で切れた。携帯の札の二行に収まる短い字に
// 11/21 K564 三木（iPhone の記憶）：束に入らない城の中の建物・門・小屋（索引の無い形・約42万頂点・法線は浮動小数）を、
//   iPhone（MEM_TIGHT）だけ組み終えた後に同じ頂点を一つにまとめた索引付きの形へ替え、法線と色を 8 ビットで持つ（props.js kitIndex・packAttr）。
//   描く三角と見た目は同じ。頂点を後から動かす形（地面・刈田・水）や骨・形の変わる物は触らない
function mikiTightIndex(rt) {
  const done = new Map();
  rt.scene.traverse((o) => {
    if (!o.isMesh || o.isBatchedMesh || o.isInstancedMesh || o.isSkinnedMesh || o.morphTargetInfluences) return;
    if (o.userData.noFreeze || o.userData.timeslip) return;
    const g = o.geometry; if (!g || g.index || g.morphAttributes?.position || g.userData?.dynamic) return;
    if (done.has(g)) { o.geometry = done.get(g); return; }
    const p = g.attributes.position; if (!p || p.count < 1500 || !(p.array instanceof Float32Array)) return;
    if (Object.values(g.attributes).some((a) => a.isInterleavedBufferAttribute || a.usage !== THREE.StaticDrawUsage)) return;
    if (Object.keys(g.attributes).some((k) => !(k in { position: 1, normal: 1, uv: 1, color: 1 }))) return;
    const n = kitIndex(g); if (n === g || !n.index) { done.set(g, g); return; }
    if (n.attributes.position.count > p.count * 0.8) { n.dispose(); done.set(g, g); return; }
    n.groups = g.groups.map((x) => ({ ...x })); n.drawRange = { ...g.drawRange };
    if (n.attributes.normal) packAttr(n, 'normal', Int8Array);
    const c = n.attributes.color; if (c && !c.normalized && c.array.every((v) => v >= 0 && v <= 1)) packAttr(n, 'color', Uint8Array);
    n.name = g.name; n.userData = g.userData; done.set(g, n); o.geometry = n;
  });
  for (const [g, n] of done) if (g !== n) g.dispose();
}
// kaito_play_1211 の7・8（待つ任務・合流の仕方が分からない任務はやめる）：③は「秀吉の手と並ぶ」（待つ）でなく、坂を下りて来る別所の物見を討つ。
//   懸かり（④）は物見を片付けてから（九十秒の救いは残す）。?k1211m=0 で前
const K1211M = typeof location === 'undefined' || !/[?&]k1211m=0(&|$)/.test(location.search);
const K1219SK_OFF = typeof location !== 'undefined' && /[?&]k1219sk=0(&|$)/.test(location.search);   // 12/19 15 UTC ③の間は組の外の味方の刃も四分の一
const K1223R = !/[?&]k1223r=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 04 UTC 囲まれた本人へ味方の割り込み
const K1219SF_OFF = typeof location !== 'undefined' && /[?&]k1219sf=0(&|$)/.test(location.search);   // 12/19 15 UTC 物見の組を毎コマ探さない
const K1227SH = !/[?&]k1227sh=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 立て直した物見を本人の三十〜五十m の画の外へ
const K1219SC_OFF = typeof location !== 'undefined' && /[?&]k1219sc=0(&|$)/.test(location.search);   // 12/19 ③の物見の置き直し（scoutKumiTick）
const K1220J5_OFF = typeof location !== 'undefined' && /[?&]k1220j5=0(&|$)/.test(location.search);   // 12/20 ④の間に本人が甚太夫を討った時の組頭の一言
const K1220JL_OFF = typeof location !== 'undefined' && /[?&]k1220jl=0(&|$)/.test(location.search);   // 12/20 懸かれの前の甚太夫は坂の三十m 内へ戻す
const K1220G_OFF = typeof location !== 'undefined' && /[?&]k1220g=0(&|$)/.test(location.search);   // 12/20 ②は城兵が尽きても本人の木戸の二討ちを待つ（毎コマの大村への移りの抜け道を塞ぐ）
const K1219AO_OFF = typeof location !== 'undefined' && /[?&]k1219ao=0(&|$)/.test(location.search);   // 12/19 20 UTC 懸かれの前は大村の別所勢・三太夫の先手を全力の寄せ（all_out）に使わない
export const GOAL_LINES = ['大村道で、荷駄の護衛を討つ', '平田の木戸で、別所勢を止める', K1211M ? '大村坂の下で、別所の物見を討つ' : '大村坂の下で、秀吉の隊に加わる', '大村坂で、別所三太夫の隊を討つ', '大村坂で、別所甚太夫を自分で討つ'];
const OMURA_FOOT = { x: -64, z: -100 };   // 大村坂の下（味方が並ぶ所）
const MERIT_HINT = '俵を押さえれば戦功が増す。槍組と平田を守り、大村で寄せ手を退けよ。';
// 柵の外を北西から南の口へ回る足場。遮断線との間に歩ける幅を残す。
const HIRATA_PATH = [[-80, -84], [-94, -78], [-100, -64], [-94, -50], [-80, -44]];
const HIRATA_TURNS = HIRATA_PATH.map(([x, z]) => ({ x, z }));
// 開始位置から南の合流口へ。荷駄道から外れていた足元も同じ坂でつなぐ。
const ASSEMBLY_PATH = [[-40, -48], [-60, -44], [-82, -44], [-104, -48]];
const ASSEMBLY_TURNS = ASSEMBLY_PATH.map(([x, z]) => ({ x, z }));
const INNER_ROADS = MIKI_BRANCHES.map(pts => pts.map(([x, z]) => [x + MIKI.x, z + MIKI.z]));
const FORT_ROADS = MIKI_FORTS.map(q => [[q.x, q.z + 24], [q.x, q.z + 13], [q.x, q.z + 5], [q.x - 6, q.z + 5], [q.x - 6, q.z + 3]]);
// 南の木戸から城の北側へ出て、川の東端を回り、従来の下知・荷駄道へつなぐ。
// 城の曲輪と堀、川の深い所を横切らず、戦う場所の合流口は動かさない。
const HONJIN_PATH = [[HONJIN.x, HONJIN.z], [HONJIN.x, HONJIN.z + 28], [HONJIN.x, 50],
  [540, 50], [540, -65], [260, -100], [120, -120], [20, -110], [-28, -60]];
const HONJIN_ROOM = [[HONJIN.x, HONJIN.z + 8], [HONJIN.x - 10, HONJIN.z + 8], [HONJIN.x - 10, HONJIN.z - 1]];
// 井楼の梯子と蔵の前まで、主殿を避けて平場の内側を通す。
const SERVICE_ROADS = MIKI_KURUWA.flatMap(q => {
  const x = MIKI.x + q.dx, z = MIKI.z + q.dz, left = x - q.cw / 2 + 20;
  return [[[x + 7, z + q.cd / 2 - 20], [left, z + q.cd / 2 - 20], [left, z - q.cd / 2 + 25], [left - 5, z - q.cd / 2 + 17.9]],
    [[x + 7, z + q.cd / 2 - 20], [x + q.cw / 2 - 20, z + q.cd / 2 - 20], [x + q.cw / 2 - 20, z - q.cd / 2 + 25], [x + q.cw / 2 - 15, z - q.cd / 2 + 18]],
    [[left, z + q.cd / 2 - 20], [x - q.cw / 2 + 16, z + q.cd / 2 - 12]]];
});
const SHIYORI = [[-8, -88], [8, -80], [-2, -68], [16, -60], [8, -50]];
const SHIYORI_CUT = horiboriHeight(SHIYORI, { depth: .65, width: 4 });
const ROADS = [LANE, CASTLE_ROAD, SALLY_PATH, HIRATA_PATH, ASSEMBLY_PATH, ...INNER_ROADS, ...FORT_ROADS, HONJIN_PATH, HONJIN_ROOM, [[-80, -54], [-85, -58], [-85, -65]], SHIYORI, HIDE_PATH, ...SERVICE_ROADS];
const DITCHES = MIKI_HORI.map(pts => horiboriHeight(pts.map(([x, z]) => [x + MIKI.x, z + MIKI.z]), { depth: 2.4, width: 5 }));
// 本の足軽装束：黒漆の胴に、織田方は茶の着物（味方に紺を使わない。10/29）、弁柄の陣笠。形と材質の数は増やさない。
// 10/31：夜明けの青い光と夜の補光で胴と着物が青灰の一色に沈み、青い味方に見えた。家の色の範囲で、褪せた茶の着物・
//   黒茶の漆の胴・朱の陣笠に寄せる（別所は柿渋の赤茶、毛利は焦げ茶。紺・灰の布は使わない）。
// 11/4 jin（kaito の物差し 四3・AV1）：胴と陣笠は黒漆に揃える（赤茶・茶の笠と胴は「変な足軽」）。着物の褪せた茶は残す。
// 三木を囲むのは羽柴の手。織田の家臣でも自分の手は自分の旗（鳥取・山崎とそろえて五三桐。11/5 鳥取の係の頼み）
// 1/02 K1984（docs/specs/shijitsu/miki.md の違いの表）：別所の旗を丸の代用から左三つ巴へ（二次の多数説・battle_mon.js の別所と同じ。?k0102tm=0 で丸）
const BESSHO_MON = /[?&]k0102tm=0(&|$)/.test(globalThis.location?.search || '') ? 'maru' : 'tomoe3';
const ODA = { flag: 'kiri53', armor: 0x1f1c19, hatColor: 0x1c1a17, lace: 0x5a4a36, cloth: 0x5a4630, haori: 0 },
  BESSHO = { flag: BESSHO_MON, armor: 0x221e1a, hatColor: 0x1e1b18, lace: 0x6a5238, cloth: 0x6a4028, haori: 0 },
  MORI = { flag: 'mori', armor: 0x1d1a17, hatColor: 0x1b1916, lace: 0x5c4a36, cloth: 0x4a3426, haori: 0 };
// 原点を移したため、旧原点の標高素材を混ぜない。古図との照合は調査表に残す。
const HARVEST_FIELDS = [[-158, -90, 36, 28], [-48, -110, 32, 28], [-122, -122, 28, 24]];
function fieldEdge(x, z) {
  let edge = -Infinity;
  for (const [cx, cz, w, d] of HARVEST_FIELDS) edge = Math.max(edge, Math.min(w / 2 - Math.abs(x - cx), d / 2 - Math.abs(z - cz)));
  return edge;
}
// 刈田の稲架（はさ）：刈った稲束を横木に掛けて干す。九月十日（今の十月）の播磨の刈田の景（10/28）。
// 形は推定。当たりは持たせず、本数は少なく（柱と横木と稲束を三つの束ねで一度に描く）。
// 平田の付城の中（持ち場から西を見た手前）：兵糧の俵と筵掛けの山・幟・踏み荒らした土の斑と轍。当たりは外して兵の道を変えない。
function mikiHirataYard(rt) {
  const W = rt.world, s0 = SOLIDS.length;
  // 荷を庭いっぱいに積まず、蔵の脇に縄の見える俵を一山だけ置く。
  // 後から足される木箱・叺も門前へ出さない。
  rt.scene.add(tawara(W, HIRATA.x - 11, HIRATA.z - 2, -.2, 3));
  for (const [dx, dz] of [[-6, 4], [-12, 6], [-2, -6]]) rt.scene.add(nobori(W, HIRATA.x + dx, HIRATA.z + dz, 'oda', 5.2));
  SOLIDS.splice(s0);
  const pos = [], col = [], c = new THREE.Color();
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const patch = (x, z, r, hex) => {
    const n = 10, rs = []; for (let i = 0; i < n; i++) rs.push(r * (.65 + rnd() * .5));
    c.setHex(hex);
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      const ax = x + Math.cos(a0) * rs[i], az = z + Math.sin(a0) * rs[i] * .7, bx = x + Math.cos(a1) * rs[(i + 1) % n], bz = z + Math.sin(a1) * rs[(i + 1) % n] * .7;
      pos.push(x, W.heightAt(x, z) + .04, z, bx, W.heightAt(bx, bz) + .04, bz, ax, W.heightAt(ax, az) + .04, az);
      for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b);
    }
  };
  for (let i = 0; i < 40; i++) {
    const a = rnd() * Math.PI * 2, r = rnd() * (HIRATA.r + 8);
    patch(HIRATA.x + Math.cos(a) * r, HIRATA.z + Math.sin(a) * r, 1.4 + rnd() * 2.6, rnd() < .5 ? 0x1c1a16 : 0x5d5a50);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  mesh.receiveShadow = true; rt.scene.add(mesh);
  const dispose = rt.dispose;
  rt.dispose = function () { g.dispose(); mesh.material.dispose(); return dispose.call(this); };
}
function mikiHasa(rt) {
  const W = rt.world, racks = [];
  // 南の斜面の刈田にも稲架を立てる（持ち場の左手に見える）。
  for (const [cx, cz, w, d] of [...HARVEST_FIELDS, ...SLOPE_FIELDS]) {
    for (const side of [-1, 1]) {
      const r = [cx - w * .22, cz + side * (d / 2 - 2.2), Math.min(10, w * .4)];
      // 道の五メートル内には立てない（荷駄と兵の道を塞がない）
      if ([0, .5, 1].some(t => ROADS.some(pts => pts.some((p, j) => j && lineDistance(r[0] + r[2] * t, r[1], ...pts[j - 1], ...p) < 5)))) continue;
      racks.push(r);
    }
  }
  if (!racks.length) return;
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .06, 2.2, 5), new THREE.MeshLambertMaterial({ color: 0x5e4b36 }), racks.length * 5);
  const rails = new THREE.InstancedMesh(new THREE.CylinderGeometry(.035, .035, 1, 5), litWood({ color: 0x6b583f }), racks.length * 2);
  const sheaf = new THREE.InstancedMesh(new THREE.BoxGeometry(.32, .95, .3), new THREE.MeshLambertMaterial({ color: 0x9a8550 }), racks.length * 40);
  const m = new THREE.Object3D(), col = new THREE.Color();
  let pi = 0, ri = 0, si = 0;
  for (const [x0, z, len] of racks) {
    for (let k = 0; k <= 4; k++) {
      const x = x0 + len * k / 4, y = W.heightAt(x, z);
      m.position.set(x, y + 1.0, z); m.rotation.set(0, 0, (k % 2 ? .05 : -.04)); m.scale.set(1, 1, 1); m.updateMatrix(); posts.setMatrixAt(pi++, m.matrix);
    }
    const ym = W.heightAt(x0 + len / 2, z);
    for (const h of [1.85, 1.15]) {
      m.position.set(x0 + len / 2, ym + h, z); m.rotation.set(0, 0, Math.PI / 2); m.scale.set(1, len + .3, 1); m.updateMatrix(); rails.setMatrixAt(ri++, m.matrix);
    }
    const n = Math.min(40, Math.floor(len / .26));
    for (let k = 0; k < n; k++) {
      const x = x0 + .15 + (len - .3) * k / (n - 1), y = W.heightAt(x, z);
      m.position.set(x, y + 1.5 - (k % 3) * .03, z + (k % 2 ? .06 : -.06)); m.rotation.set((k % 2 ? .12 : -.12), 0, Math.sin(k * 1.7) * .06);
      m.scale.set(1, .9 + (k % 4) * .05, 1); m.updateMatrix(); sheaf.setMatrixAt(si, m.matrix);
      sheaf.setColorAt(si++, col.setHex(0x9a8550).multiplyScalar(.85 + (k % 5) * .05));
    }
  }
  posts.count = pi; rails.count = ri; sheaf.count = si;
  for (const g of [posts, rails, sheaf]) { g.castShadow = true; g.receiveShadow = true; g.instanceMatrix.needsUpdate = true; }
  sheaf.instanceColor.needsUpdate = true;
  rt.scene.add(posts, rails, sheaf);
  const dispose = rt.dispose;
  rt.dispose = function () { for (const g of [posts, rails, sheaf]) { g.geometry.dispose(); g.material.dispose(); } return dispose.call(this); };
}
// 持ち場から西を見た奥の付城（平田と同じ造り：土塁・柵・井楼・番所と蔵）。持ち場の外なので当たりは持たせず、
// 一つの束で描く。形と位置は遊びの復元。
// 一つ目は持ち場の正面（西）に大きく見える所まで寄せる（取りまとめ 10/28「付城を画面の奥に大きく」）。道・荷の囲い・戦う輪の外。
// 25秒の画面の真ん中（南西の斜面・持ち場から 70m）へ据え、塀と井楼を高くして奥でも大きく見せる。
// 持ち場（木戸の外）から荷の護衛へ向かう先の奥（南西・70m）にも大きな付城を一つ。25秒の時のカメラの正面に入る（10/28 採点）。
// 四つ目は25秒の視線（持ち場から南南東・約70m）の真ん中。塀と二つの井楼が奥に大きく入る（10/29 採点「奥の櫓は小さく遠い」）。
// 10/31 採点 72「付城が小さい」：一つ目を開戦の視線（木戸前から北東）の上で 52m→37m へ寄せ、井楼を高くする。南の縁は城兵の出る道（z-40）から十歩空ける。
const FAR_FORTS = [{ x: -62, z: -16, r: 12, big: true, lit: true, tall: true }, { x: -150, z: -4, r: 14, big: true }, { x: -146, z: -104, r: 13, big: true }, { x: -224, z: -12, r: 12 }];
const FAR_FORT_GATE_A = 4.5 / 14 * Math.PI * 2;   // 遠景の付城の柵の輪の口（十四間の四つ目・東）の向き
function mikiFarFort(...a) { return drainSteps(mikiFarFortK(...a)); }
function* mikiFarFortK(rt, q) {
  const W = rt.world, batch = makeSimpleBatch(), n = 14;
  for (let i = 0; i < n; i++) {
    yield 1; const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
    // 口は東（持ち場の側）へ一間だけ開ける
    if (i === Math.round(n / 4)) continue;
    const seg = [q.x + Math.sin(a0) * q.r, q.z + Math.cos(a0) * q.r, q.x + Math.sin(a1) * q.r, q.z + Math.cos(a1) * q.r];
    const am = (a0 + a1) / 2;
    // 12/05 クラウドか（K168）：遠景の付城の柵の輪は描くだけで当たりが無く、(-62,-16) の付城の脇を通る兵が柵を素通しした
    //   （collide_audit で三木の疑い78の多くがこの輪）。柵ごとに細い当たりを付ける（口の一間は空けたまま）
    palisade(W, seg, { solid: true, h: q.tall ? 3.8 : q.big ? 3.2 : 2.4, batch, noKnots: MEM_TIGHT, simplePost: MEM_TIGHT, tieStep: MEM_TIGHT ? 3 : 1, tieEdgeStep: MEM_TIGHT ? 2 : 1 });
    dorui(W, seg, -Math.sin(am), -Math.cos(am), { h: q.big ? 1.4 : .9, w: 2.4, capEnds: true, closeBack: true, batch });
    // 横矢の折れ（本 sengoku_tensho_09_yomi1：折れのある土塁）。三つに一つ、角から外へ短い土塁を張り出して横から射る
    if (q.big && i % 3 === 0) {
      yield 1; const sx = Math.sin(a0), cz = Math.cos(a0), px = q.x + sx * q.r, pz = q.z + cz * q.r;
      dorui(W, [px, pz, px + sx * 4.5, pz + cz * 4.5], -cz, sx, { h: 1.2, w: 2, capEnds: true, closeBack: true, batch });
    }
  }
  // 接近できる奥の番所にも、平田と同じ土台と視界確保を使う。
  for (const [x, z, w, d] of [[-6, -2, 7, 4], ...(q.big ? [] : [[5, 4, 6, 4]]), [-3, 7, 5, 3.5], [4, -6, 5, 3.5]]) mikiHut(W, q.x + x, q.z + z, w, d, 0, { ita: true, batch });
  mikiFinishBatch(rt, batch);
  // 大きな付城の口に板の櫓門（冠木門の上に板壁の渡櫓・板葺きの屋根）。柵と井楼だけの囲いが箱と棒に見えた（10/31 採点 近道1・形は推定）。
  yield 1; if (q.big) {
    const am = (Math.round(n / 4) + 0.5) / n * Math.PI * 2;
    // 11/7 miki_re（critic 寺のような御殿）：反った屋根の櫓門は奥で寺の楼門に見えた。急ぎの陣城の口は屋根の無い冠木門の木戸だけ
    rt.scene.add(kabukimon(W, q.x + Math.sin(am) * q.r, q.z + Math.cos(am) * q.r, 3.6, am, { doors: true, openFlat: true, roof: false }));
    // 11/6 fixc1901_miki（四5・十一2）：石の台の二重櫓（寺の御殿に見えた）はやめる。急ぎの陣城に石垣と二重の櫓は無い
  }
  // 11/6 fixc1901_miki（四5・十一2）：井楼は土の櫓台の上の低い物（人の五倍ほど）。十五倍の格子の塔を二本立てない
  // 12/12 23:30 UTC クラウド 三木の持ち主（act bot --mobile 2259：sally2 の三百秒、本人が南西の付城 (-146,-104) の柵の内で、その井楼の上の「物見櫓の守り」(敵の弓二人) に射られ続け、
  //   東の柵に押し付けられて木戸へ戻れず「守り切れず」で負けた）：井楼の中の守りは共通の naka.js が三十五m 内の待ちの組の側で決めるため、織田の付城の井楼に
  //   近くの毛利の搬入の護衛（敵）の弓が上がっていた。付城の井楼は織田方と決める（兵の数・強さは同じ）。?k1212y=0 で前
  yield 1; const tower = yagura(W, q.x + 2, q.z - 1, { logFrame: true, kind: 'ro', height: q.tall ? 8.5 : 7.5, boarded: true, ...(K1212Y ? { team: 0 } : {}) });
  // 接近できる遠景の井楼にも、視点を塞ぐ木組みの透かしを適用する。
  mikiSolidWood(W, tower, false, true);
  rt.scene.add(tower, jinmaku(W, q.x - 4, q.z - 7, 5, 4, 3, { mon: 'oda' }));
  for (const [x, z] of [[q.x + 11, q.z - 6], [q.x + 11, q.z + 6], [q.x - 8, q.z + 10], ...(q.big ? [[q.x + 4, q.z + 13], [q.x - 12, q.z - 4]] : [])]) rt.scene.add(nobori(W, x, z, 'oda', q.big ? 7.5 : 6));
  // 夜でも奥の付城が黒い影だけにならないよう、持ち場に向く東の口と井楼の上に篝火（光源は足さない）。
  yield 1; if (q.big) for (const [x, z, h, sz] of [[q.r + 2, -4, .15, 1.1], [q.r + 2, 4, .15, 1.1], [q.r - 3, -9, .15, .9], [q.r - 3, 9, .15, .9], [2, -1, 7.6, .7], [-2, 1, .15, 1.3]])
    W.addFire(q.x + x, q.z + z, { h: h + (q.tall && h > 5 ? 1 : 0), size: sz, nightOnly: true, smoke: false });
  // 25秒の視線の真ん中の付城だけ、霧の奥でも塀と櫓の面が読めるよう、持ち場に向く北の塀の外の篝火に灯りを持たせる（二つだけ）。
  if (q.lit) for (const [x, z] of [[-6, -(q.r + 3)], [7, -(q.r + 3)]])
    W.addFire(q.x + x, q.z + z, { torch: true, h: 1.3, size: 1, nightOnly: true, smoke: false, lightRadius: 26, lightColor: 0xffa060, lightStrength: 2.4, lightDecay: 0 });
}
// 南の斜面の刈田：藁色の刈り跡の筋と黒い畦。地面に沿う薄い帯を一枚にまとめる（当たり無し）。
// 付城（-150, -4）の囲いには田を重ねない。
const SLOPE_FIELDS = [[-118, -14, 24, 22], [-190, 16, 30, 20], [-145, 21, 34, 16]];
function mikiSlopeFields(rt) {
  const W = rt.world, pos = [], col = [], c = new THREE.Color();
  const nearRoad = (x, z) => ROADS.some(pts => pts.some((p, j) => j && lineDistance(x, z, ...pts[j - 1], ...p) < 4));
  for (const [cx, cz, w, d] of SLOPE_FIELDS) {
    const nx = Math.round(w / 2), nz = Math.round(d / .7);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      let x0 = cx - w / 2 + w * i / nx, x1 = cx - w / 2 + w * (i + 1) / nx;
      let z0 = cz - d / 2 + d * j / nz, z1 = cz - d / 2 + d * (j + 1) / nz;
      if (W.inWaterAt((x0 + x1) / 2, (z0 + z1) / 2) || nearRoad((x0 + x1) / 2, (z0 + z1) / 2)) continue;
      // 端の一列は畦。内側は土の隙間を残し、刈り跡を帯につながない。
      const edge = j === 0 || j === nz - 1 || i === 0 || i === nx - 1;
      if (!edge) {
        const x = (x0 + x1) / 2 + .22 * Math.sin(i * 2.3 + j * 1.7);
        const z = (z0 + z1) / 2 + .08 * Math.sin(i * 1.1 - j * 2.1);
        const halfW = .24 + .06 * Math.sin(i * 1.7 + j), halfD = .13;
        x0 = x - halfW; x1 = x + halfW; z0 = z - halfD; z1 = z + halfD;
      }
      // 行ごとの黄黒の交互色をやめ、株ごとの僅かな濃淡だけにする。面数は増やさない。
      c.setHex(edge ? 0x5f5139 : 0x8b7954).multiplyScalar(.96 + .04 * Math.sin(i * 1.7 + j * .9));
      for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) { pos.push(x, W.heightAt(x, z) + (edge ? .09 : .05), z); col.push(c.r, c.g, c.b); }
    }
  }
  if (!pos.length) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 }));
  mesh.receiveShadow = true; rt.scene.add(mesh);
  const dispose = rt.dispose;
  rt.dispose = function () { geo.dispose(); mesh.material.dispose(); return dispose.call(this); };
}
function fieldBank(x, z) {
  const edge = fieldEdge(x, z);
  return Math.max(0, Math.min(1, edge / .5, (2 - edge) / .5));
}
// 幅三メートルの土手を約十一メートル間隔の地形へ載せると、
// 拾われた頂点だけが持ち上がり、門の外に大きな三角の突起ができる。
// 柵の根元は既存の細かい土塁で盛り、道・曲輪・空堀の高さはそのまま使う。
// 国土地理院の標高（dem_miki・城の中心が原点・実 ±400m）。ゲームの 1 を実の 1.6m とみて、台地・付城の丘・谷の起伏を
// 遊ぶ所の中まで足す（平田を基準の 0 にし、実の高さの 0.35 倍）。城の縄張り（castleBlend）の内と格子の縁では手書きへ戻す。
// 付城・本陣の床と道の高さは読み込んだ時に作り直す（mikiRelevel）。読めない時は手書きの地形のまま。
let mikiDem = null, mikiDemRef = 0;
const MIKI_DEM_XY = 1.6, MIKI_DEM_K = .35;
useTerrain('dem_miki', (data) => {
  mikiDem = data;
  if (data) mikiDemRef = demSample(data, (HIRATA.x - MIKI.x) * MIKI_DEM_XY, (HIRATA.z - MIKI.z) * MIKI_DEM_XY);
  mikiRelevel();
});
function mikiDemLift(x, z) {
  if (!mikiDem) return 0;
  const sx = (x - MIKI.x) * MIKI_DEM_XY, sz = (z - MIKI.z) * MIKI_DEM_XY, r = (mikiDem.n - 1) / 2 * mikiDem.step;
  const edge = Math.max(0, Math.min(1, (r - Math.max(Math.abs(sx), Math.abs(sz))) / 60));
  if (!edge) return 0;
  return (demSample(mikiDem, sx, sz) - mikiDemRef) * MIKI_DEM_K * edge * edge * (3 - 2 * edge);
}
function height(x, z) { return heightBase(x, z) + SHIYORI_CUT(x, z) + .25 * fieldBank(x, z) * (1 - roadBlend(x, z)); }
function castleBlend(x, z) {
  const q = MIKI_JO.sotogamae;
  const r = Math.hypot((x - MIKI.x - q.dx) / (q.w / 2), (z - MIKI.z - q.dz) / (q.d / 2));
  return Math.max(0, Math.min(1, (1.04 - r) / 0.04));
}
function rawTerrain(x, z) {
  let h = 0.5 * Math.sin(x * 0.03 + 0.3) * Math.cos(z * 0.028) + 0.3 * Math.sin(z * 0.07 + x * 0.02);
  h += mikiDemLift(x, z);
  // 三木城の台地（南東）、平井山（北東の本陣）、大村坂の丘
  // K1991（docs/specs/shijitsu/miki.md の「城」）：平井山の本陣は標高 約145m で本丸 58.2m を見下ろす（三木市・城郭放浪記の要約）。前は本陣が本丸より低かった。?k1991m=0 で前（18）
  h += 16 * gauss(x, z, MIKI.x, MIKI.z, 5000) + (K1991M ? 35 : 18) * gauss(x, z, HONJIN.x, HONJIN.z, 3000) + 10 * gauss(x, z, OMURA.x + 20, OMURA.z - 20, 1600);
  // 北・東・西は切岸、南へ続く台地は尾根道で登る。石垣や天守は置かない。
  const k = castleBlend(x, z);
  h += (22 - (z - MIKI.z) * 0.009 - h) * k;
  // 平田の推定の盛り土。約十一歩の格子で五歩の肩を拾うと一本だけ尖るため、
  // 低い盛り土と十二歩の丸い肩へ緩める。柵・木戸・道の位置は保つ。
  const hirataShoulder = Math.max(0, Math.min(1, (HIRATA.r + 10 - Math.hypot(x - HIRATA.x, z - HIRATA.z)) / 12));
  h += 1.5 * hirataShoulder * hirataShoulder * (3 - 2 * hirataShoulder);
  h += yaguraDai(x, z, HIRATA.x + 8, HIRATA.z - 3);
  h += 2.4 * gauss(x, z, 19, -55, 36); // 仕寄り先の築山。位置と断面は復元。
  // 狭い堀も一頂点だけの深い切れ込みにしない。深さ・中心線・南の土橋は保つ。
  if (!(z > HIRATA.z && Math.abs(x - HIRATA.x) < 7)) h -= 1.2 * Math.max(0, 1 - Math.abs(Math.hypot(x - HIRATA.x, z - HIRATA.z) - HIRATA.r - 4) / 5);
  // 美嚢川の谷。旧河道と浅瀬の位置は未確定なので縮尺の復元。
  const rz = -32 + 9 * Math.exp(-((x - 90) ** 2) / 9000);
  h -= 5 * Math.exp(-((z - rz) ** 2) / 130);
  return h;
}
// 二期の付城（天正七年）の主郭は櫓台を備えた土塁囲み（三木市「付城跡群」）。井楼の足元だけを低い土の壇にする。
function yaguraDai(x, z, cx, cz) {
  const k = Math.max(0, Math.min(1, (3.6 - Math.hypot(x - cx, z - cz)) / 1.4));
  return 1.2 * k * k * (3 - 2 * k);
}
// 五曲輪の平場と急な土の法面。三木は平山城なので山城の盛り上げを加えない。
let FORT_LEVELS = MIKI_FORTS.map(q => rawTerrain(q.x, q.z) + 1.8);
let HONJIN_LEVEL = rawTerrain(HONJIN.x, HONJIN.z);
function terrainHeight(x, z) {
  let h = rawTerrain(x, z), best = 0, level = h;
  for (const q of MIKI_KURUWA) {
    const d = Math.max(Math.abs(x - MIKI.x - q.dx) - q.cw / 2, Math.abs(z - MIKI.z - q.dz) - q.cd / 2);
    const k = Math.max(0, Math.min(1, 1 - d / 3.5));
    if (k > best) { best = k; level = q.level; }
  }
  h += (level - h) * best;
  for (let i = 0; i < MIKI_FORTS.length; i++) {
    const q = MIKI_FORTS[i], d = Math.hypot(x - q.x, z - q.z);
    const k = Math.max(0, Math.min(1, (q.r + 4 - d) / 4));
    h += (FORT_LEVELS[i] - h) * k + yaguraDai(x, z, q.x + 6, q.z - 6);
    // 付城の外の浅い空堀。南の土橋を残す（位置・断面は推定）。
    if (!(z > q.z && Math.abs(x - q.x) < 5)) h -= 1.6 * Math.max(0, 1 - Math.abs(d - q.r - 4) / 2.2);
  }
  // 恒久化した平井山本陣の平場と空堀。断面は推定、南の木戸と下知の道は土橋でつなぐ。
  const hx = x - HONJIN.x, hz = z - HONJIN.z, hr = Math.hypot(hx, hz);
  h += (HONJIN_LEVEL - h) * Math.max(0, Math.min(1, (22 - hr) / 4));
  if (!(hz > 0 && Math.abs(hx) < 7)) h -= 2 * Math.max(0, 1 - Math.abs(hr - 26) / 3);
  for (const dip of DITCHES) h += dip(x, z);
  return h;
}
// 道の端の高さは最初にだけ作る。毎コマ配列や物を作らず、道幅の中を緩い坂にする。
const ROAD_HEIGHTS = ROADS.map((pts) => pts.map(([x, z]) => terrainHeight(x, z)));
function mikiRelevel() {
  FORT_LEVELS = MIKI_FORTS.map(q => rawTerrain(q.x, q.z) + 1.8);
  HONJIN_LEVEL = rawTerrain(HONJIN.x, HONJIN.z);
  ROADS.forEach((pts, i) => pts.forEach(([x, z], j) => { ROAD_HEIGHTS[i][j] = terrainHeight(x, z); }));
}
// 曲輪の南の踊り場を同じ床高にそろえる。短い門前だけで六メートル登る坂を作らない。
for (let i = 0; i < MIKI_KURUWA.length; i++) for (let j = 1; j < ROAD_HEIGHTS[5 + i].length; j++) ROAD_HEIGHTS[5 + i][j] = MIKI_KURUWA[i].level;
function roadBlend(x, z) { return roadHeight(x, z, 0, true); }
// 道の線分ごとの「道幅 half だけ広げた箱」を最初に一度だけ作る。箱の外は距離が half 以上＝何も足さないので飛ばす（答えは同じ）
let ROAD_SEGS = null;
function roadSegs() {
  if (ROAD_SEGS) return ROAD_SEGS;
  ROAD_SEGS = [];
  for (let j = 0; j < ROADS.length; j++) {
    const pts = ROADS[j], half = j >= ROADS.length - SERVICE_ROADS.length || j >= 5 && j < 5 + INNER_ROADS.length + FORT_ROADS.length ? 3 : 7;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      ROAD_SEGS.push({ j, i, half, ax: a[0], az: a[1], dx: b[0] - a[0], dz: b[1] - a[1], x0: Math.min(a[0], b[0]) - half, x1: Math.max(a[0], b[0]) + half, z0: Math.min(a[1], b[1]) - half, z1: Math.max(a[1], b[1]) + half });
    }
  }
  return ROAD_SEGS;
}
// 11/21 クラウド 三木の持ち主（K564 読み込み：roadHeight が地面の頂点ごとに道の線分を全部見て、iPad の見なしの支度で自分だけ0.1秒）：
//   十六m の升ごとに、その升に掛かる線分の番号（小さい順）を一度だけ並べ、点の升の分だけ見る（見る順は前と同じ＝答えも同じ）
const ROAD_CELL = 16;
let ROAD_GRID = null;
function roadGrid() {
  if (ROAD_GRID) return ROAD_GRID;
  ROAD_GRID = new Map();
  const segs = roadSegs();
  for (let s = 0; s < segs.length; s++) {
    const g = segs[s];
    for (let cx = Math.floor(g.x0 / ROAD_CELL); cx <= Math.floor(g.x1 / ROAD_CELL); cx++)
      for (let cz = Math.floor(g.z0 / ROAD_CELL); cz <= Math.floor(g.z1 / ROAD_CELL); cz++) {
        const k = cx * 4096 + cz; let l = ROAD_GRID.get(k);
        if (!l) ROAD_GRID.set(k, l = []);
        l.push(s);
      }
  }
  return ROAD_GRID;
}
const ROAD_NONE = [];
function roadHeight(x, z, base, weightOnly = false) {
  let best = 0, sum = 0, weight = 0;
  const segs = roadSegs(), cell = roadGrid().get(Math.floor(x / ROAD_CELL) * 4096 + Math.floor(z / ROAD_CELL)) || ROAD_NONE;
  for (let c = 0; c < cell.length; c++) {
    const g = segs[cell[c]];
    if (x < g.x0 || x > g.x1 || z < g.z0 || z > g.z1) continue;
    const dx = g.dx, dz = g.dz;
    const t = Math.max(0, Math.min(1, ((x - g.ax) * dx + (z - g.az) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - g.ax - dx * t, z - g.az - dz * t);
    const half = g.half;
    const k = Math.max(0, Math.min(1, (half - d) / 1.5));
    best = Math.max(best, k);
    if (!weightOnly && d < half) {
      // 曲がり角・合流では近い道の高さを混ぜ、道幅内に段差を作らない。
      const w = (half - d) * (half - d);
      sum += (ROAD_HEIGHTS[g.j][g.i - 1] * (1 - t) + ROAD_HEIGHTS[g.j][g.i] * t) * w;
      weight += w;
    }
  }
  return weightOnly ? best : weight > 0 ? base + (sum / weight - base) * best : base;
}
function heightBase(x, z) { return roadHeight(x, z, terrainHeight(x, z)); }

function lineDistance(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}
// 中点が道の外でも、柵の端は道へ突き出す。準備時に線全体と道幅を比べる。
// K666：二つの線分が交わるか
function segCross(s, t) {
  const cr = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
  const d1 = cr(s[0], s[1], s[2], s[3], t[0], t[1]), d2 = cr(s[0], s[1], s[2], s[3], t[2], t[3]);
  const d3 = cr(t[0], t[1], t[2], t[3], s[0], s[1]), d4 = cr(t[0], t[1], t[2], t[3], s[2], s[3]);
  return d1 * d2 < 0 && d3 * d4 < 0;
}
function crossesRoad(seg) {
  const [ax, az, bx, bz] = seg, dx = bx - ax, dz = bz - az;
  for (const pts of ROADS) for (let i = 1; i < pts.length; i++) {
    const [cx, cz] = pts[i - 1], [ex, ez] = pts[i];
    const rx = ex - cx, rz = ez - cz, det = dx * rz - dz * rx;
    if (Math.abs(det) > 1e-8) {
      const t = ((cx - ax) * rz - (cz - az) * rx) / det;
      const s = ((cx - ax) * dz - (cz - az) * dx) / det;
      if (t >= 0 && t <= 1 && s >= 0 && s <= 1) return true;
    }
    // 道の幅に、土塁の半幅と徒歩・馬の体の幅を加える。
    if (Math.min(lineDistance(ax, az, cx, cz, ex, ez), lineDistance(bx, bz, cx, cz, ex, ez),
      lineDistance(cx, cz, ax, az, bx, bz), lineDistance(ex, ez, ax, az, bx, bz)) < 8.7) return true;
  }
  return false;
}

// 平田の柵は南だけが開く。射手の前の持ち場へも、柵を横切らず口へ回る。
function hirataWay(army, u, want) {
  const x = u.pos.x - HIRATA.x, z = u.pos.z - HIRATA.z;
  const gx = want.x - HIRATA.x, gz = want.z - HIRATA.z;
  const r = Math.hypot(x, z), gr = Math.hypot(gx, gz);
  // 12/12 23:30 UTC クラウド 三木の持ち主（act bot --mobile 2259：sally2 で本人が南西の付城 (-146,-104) の柵の輪の内に入り、木戸の印へ真っすぐ向かって
  //   東の柵に二百五十秒押し付けられた）：遠景の付城（mikiFarFort・柵の輪の口は東に一間）の内から外の行き先へは、まず口の内へ寄り、口から外へ出す（印と兵の歩みで同じ）。?k1212y=0 で前
  if (K1212Y) for (const f of FAR_FORTS) {
    const fx = u.pos.x - f.x, fz = u.pos.z - f.z, fr = Math.hypot(fx, fz);
    if (fr >= f.r - .3 || Math.hypot(want.x - f.x, want.z - f.z) <= f.r) continue;
    const q = u._hirataWay || (u._hirataWay = { x: 0, z: 0 }), da = Math.abs(((Math.atan2(fx, fz) - FAR_FORT_GATE_A + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const k = fr > f.r - 4 && da < .3 ? f.r + 4 : f.r - 3;
    q.x = f.x + Math.sin(FAR_FORT_GATE_A) * k; q.z = f.z + Math.cos(FAR_FORT_GATE_A) * k;
    return q;
  }
  // 1/02 04:50 UTC クラウド 三木の一時間の持ち主（1/02 03:50 の行の【未】平田の井楼の囲いと北の袋で味方の兵が十八〜三十九秒止まる）：描かずの当たりの図を
  //   solidAt（体の幅の込み）で〇・二五m 目に引き直した＝井楼の囲い（x -80.5〜-74.5・z -72〜-66）は口が南（z -66 の側）に二m 余り開く U の字で、
  //   その東の小屋（x -73.5〜-70・z -68.75〜-65.25）は戸口が体より狭い。囲いの北や小屋の北から南の口の内へ真っすぐ向かうと壁に当たる。
  //   通れる筋は三つ＝囲いの西の二m の隙（x -81.1）・小屋の東の開け（x -68.9）・囲いの口（x -77.5）。兵だけ、その筋の点を順に通す（兵の数・強さ・行き先は同じ・?k0102hw=0 で前）
  if (K0102HW && !u.isPlayer && want.z > -65.5) {
    // 行き先の点は筋の先の遠い所に置く（近い点だと着いたと見なして筋の手前で止まる・0448 の (-69.4,-69.7) で十二回）
    const X = u.pos.x, Z = u.pos.z, q = u._hirataWay || (u._hirataWay = { x: 0, z: 0 });
    const inU = (px, pz) => px > -80.3 && px < -74.7 && pz > -71.5 && pz < -66.3;
    if (inU(X, Z) && !inU(want.x, want.z)) { if (Math.abs(X + 77.5) < .7) { q.x = -77.5; q.z = -60; } else { q.x = X < -77.5 ? -74 : -81; q.z = Z; } return q; }
    if (want.z > Z + 3) {
      if (X > -81 && X < -77.5 && Z >= -74 && Z <= -71) { q.x = -84; q.z = -73.2; return q; }
      if (X >= -82 && X <= -81 && Z >= -74 && Z < -65.6) { q.x = -81.1; q.z = -60; return q; }
      if (X >= -77.5 && X < -74.3 && Z >= -74 && Z <= -71.9) { q.x = -65; q.z = -72.9; return q; }
      if (X >= -74.3 && X < -69.6 && Z >= -74 && Z <= -68.6) { q.x = -66.5; q.z = -69.9; return q; }
      if (X >= -69.6 && X <= -67 && Z >= -70.5 && Z <= -65 && want.x < -70) { q.x = -68.9; q.z = -60; return q; }
    }
  }
  // 12/24 09:50 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0358-2 の (-51,-21)・0503 の (-57,-20) の跡：③の三〜四百秒、本人が平田の北の付城 (-62,-16) の
  //   東の口で、西の行き先へ柵の輪を真っすぐ抜けようとして口を出入りし、輪の内で足踏みした＝「大村へ集まれず」の負け）：付城の外に居て、行き先への真っすぐの線が
  //   柵の輪を横切る時は、輪の外の横（近い側）を回る（印と兵の歩みで同じ・兵の数・強さは同じ・?k1224ff=0 で前）
  if (K1224FF) for (const f of FAR_FORTS) {
    const fx = f.x - u.pos.x, fz = f.z - u.pos.z, fr = Math.hypot(fx, fz);
    if (fr < f.r - .3 || fr > 60 || Math.hypot(want.x - f.x, want.z - f.z) <= f.r + 1) continue;
    const dx = want.x - u.pos.x, dz = want.z - u.pos.z, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl;
    const t = fx * ux + fz * uz;
    if (t <= 0 || t >= dl) continue;
    const side = fx * uz - fz * ux;   // 輪の中心が線のどちら側か
    if (Math.abs(side) >= f.r + 2) continue;
    const s = side >= 0 ? -1 : 1, q = u._hirataWay || (u._hirataWay = { x: 0, z: 0 });
    q.x = f.x + uz * s * (f.r + 4.5); q.z = f.z - ux * s * (f.r + 4.5);
    return q;
  }
  // 川の北側から蔵へ戻る時は、深みへ直進せず東の浅瀬を渡る。
  // 案内と兵の移動で同じ角を使い、渡り終えるまで斜めに深みへ戻さない。
  const riverZ = u.pos.x < -100 ? -35 : u.pos.x < 0 ? -28 + u.pos.x * .07
    : u.pos.x < 100 ? -28 + u.pos.x * .06 : -22 - (u.pos.x - 100) * .1;
  if (u.pos.z <= -42) u._hirataFord = 0;
  if (gr < HIRATA.r && r >= HIRATA.r &&
      // 11/18 19:58 クラウド kaito2（中学生 bot：蔵へ向かう本人が川の線の上 (-72,-33) に立っただけで、東の浅瀬 (10,-12) へ九十m 回らされた）：
      //   川の線から三歩より北へ渡った時だけ浅瀬へ回す
      (u._hirataFord || u.pos.z >= riverZ + 3 && u.pos.x >= -230 && u.pos.x <= 230)) {
    const q = u._hirataWay || (u._hirataWay = { x: 0, z: 0 });
    if (!u._hirataFord) u._hirataFord = 1;
    if (u._hirataFord === 1 && Math.hypot(u.pos.x - 10, u.pos.z + 12) < 2) u._hirataFord = 2;
    q.x = 10; q.z = u._hirataFord === 1 ? -12 : -44;
    return q;
  }
  // 12/05 クラウド 三木の持ち主（act bot --mobile の位置の記録：③〜⑤の二百秒、本人が川の北の岸 (-109,-31) に立ったまま、
  //   印「西の曲がり角」(-104,-48) へ膝より深い流れを真っすぐ渡れず、⑤「甚太夫を自分で討つ」も百秒の締めまで進まなかった）：
  //   川の北の岸から南の行き先へは、深みを避けて一番近い浅い所（西 -123・中 -61・東 -15 より東）を渡る。案内の印と兵の歩みで同じ所を使う
  if (u.pos.z > -36 && u.pos.z < -18 && want.z < -38 && u.pos.x > -200 && u.pos.x < -20) {
    const W = army.world;
    let deep = u._mkFordX != null;
    if (!deep && W?.walkable) {
      const lx = want.x - u.pos.x, lz = want.z - u.pos.z, ll = Math.hypot(lx, lz) || 1;
      for (let s = 1; s <= 12 && !deep; s += 1) { const sx = u.pos.x + lx / ll * s, sz = u.pos.z + lz / ll * s; if (sz < -36) break; if (W.walkable(sx, sz) === false) deep = true; }
    }
    // 12/05 10:00 UTC クラウド 三木の持ち主（act bot --mobile 0947 の 215秒 omura★：『羽柴の備 平野の西 5 二』の足軽が態[外]のまま川の北の岸 (-120,-32) で
    //   南の行き先 (-89,-88) へ二十秒＝真っすぐの四歩の見では深みと分からず、流れの縁で止まった）：岸の帯で六秒〇・六m も進めない兵も浅い所へ回す
    if (!deep) { const T = army.time ?? 0, m = u._mkRvS;
      if (!m) u._mkRvS = { x: u.pos.x, z: u.pos.z, t: T }; else if (Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 0.6) { m.x = u.pos.x; m.z = u.pos.z; m.t = T; } else if (T - m.t > 6) deep = true; }   // 12/19 15 UTC 重さ：動くたびに新しい箱を作らず同じ箱を書き換える（同じ答え）
    if (deep) {
      if (u._mkFordX == null) {
        let best = -15, bd = Infinity;
        for (const fx of [-123, -61, -15]) { const d = Math.abs(u.pos.x - fx) + Math.abs(want.x - fx) * 0.5; if (d < bd) { bd = d; best = fx; } }
        u._mkFordX = best;
      }
      const q = u._hirataWay || (u._hirataWay = { x: 0, z: 0 });
      q.x = u._mkFordX;
      q.z = Math.abs(u.pos.x - u._mkFordX) > 3 ? -28 : -40;
      return q;
    }
  } else if (u._mkFordX != null) u._mkFordX = null;
  // 柵の内側の一メートルを外と扱うと、外向きに柵へ押し付け続ける。
  const inside = r < HIRATA.r, goalInside = gr < HIRATA.r;
  // 番所と蔵の西にいる兵は、南の木戸へ斜めに進むと蔵の角で止まる。
  // 蔵の西側を南へ回ってから木戸へ向かう（本人の案内は変えない）。
  // 12/05 18:00 UTC クラウド 三木の持ち主（act bot --mobile 1748 の 257秒 omura★：『羽柴の備 平野の西 4 二』の足軽が同じ行き止まり (-87,-67) で
  //   態[軽外・遠止箱]のまま口の内 (-80,-53) へ二十秒＝16:58 の横へずらす手でも蔵の角を抜けない）：行き止まりの中の兵も、本人と同じく
  //   まず番所の戸口の外の西へ出す（兵の数・強さ・行き先は同じ）
  // 12/12 07:20 UTC クラウド 三木の持ち主（act bot --mobile 0705-2 の 343秒 omura★：『平野の西 5 二』の足軽が (-87,-67) で態[軽・遠止箱]のまま口の内 (-80,-53) へ二十秒）：
  //   描かずの当たりの図で、番所の西の戸口は z=-68 の一m 幅だけ開き（x -88 の壁）、上の (-91.5,-67.5) へ斜めに向かうと戸口の北の柱に当たっていた。
  //   番所の中の兵は、まず中の戸口の筋 (-86,-68) へ寄り、そこから真西 (-91.5,-68) へ出す（兵の数・強さ・行き先は同じ）
  if (!u.isPlayer && inside && x > -10.3 && x < -5 && z > -6.5 && z < -1.9 && gz > z) { const q = u._hirataWay || (u._hirataWay = { x: 0, z: 0 }); const inHut = x > -8;
    if (inHut && Math.abs(z + 4) > 0.3) { q.x = HIRATA.x - 6; q.z = HIRATA.z - 4; } else { q.x = HIRATA.x - 11.5; q.z = inHut ? HIRATA.z - 4 : HIRATA.z - 3.5; } return q; }
  // 12/28 15:45 UTC クラウド 三木の一時間の持ち主（act bot --mobile 描かず POSLOG_X 1533・1534 の三本に二本：本人の組の足軽が番所 (-89〜-85,-66〜-62) の中 (-86,-63) で
  //   歩こうとしたまま十六〜二十七秒動かず。描かずの当たりの図で、この番所の戸口は東の壁 x -85 の z -64 の一m 幅だけ＝口の内 (-80,-53) へ斜めに向かうと北の壁に当たる）：
  //   この番所の中の兵は、まず戸口の筋 (-86.5,-64) へ寄り、筋に乗ったら東へ真っすぐ出す（兵の数・強さ・行き先は同じ・?k1228bn=0 で前）
  if (K1228BN && !u.isPlayer && inside && x > -8.9 && x < -5.2 && z > -1.9 && z < 1.9 && !(gx > -8.9 && gx < -5.2 && gz > -1.9 && gz < 1.9)) {
    const q = u._hirataWay || (u._hirataWay = { x: 0, z: 0 });
    if (Math.abs(z) > 0.35) { q.x = HIRATA.x - 6.3; q.z = HIRATA.z; } else { q.x = HIRATA.x - 1; q.z = HIRATA.z; }
    return q;
  }
  if (!u.isPlayer && inside && x < -6 && z < 5 && gz > z && gx > x) {
    const q = u._hirataWay || (u._hirataWay = { x: 0, z: 0 });
    q.x = HIRATA.x - 11; q.z = HIRATA.z + 6;
    return q;
  }
  // 12/05 08:50 UTC クラウド 三木の持ち主（act bot --mobile 描かず 0823・0828 の位置の記録：本人が番所の西の戸口と蔵の南の間の行き止まり (-87,-67) に入り、
  //   口の内 (-80,-53) へ真っすぐ向かって蔵の角に当たり、開幕の「西の槍組に加われ」で百秒・続きの段で百六十秒立ったまま）：
  //   本人も兵と同じく蔵の西を回る。行き止まりからはまず番所の戸口の外の西へ出て、蔵の西の縁を北へ上がってから口へ（ピンも同じ道を指す）
  if (u.isPlayer && inside && (!goalInside || gz > 2)) {
    // 12/08 釣り合い②：印の三歩手前で「着いた」になると行き止まりから出ないので、本人の印は少し西へ・切り替えは東寄りで
    // 12/12 08:50 UTC クラウド 三木の持ち主（台帳 07:35 の残り）：番所の中（u.naka の付いた本人）を描かずで試すと、土間まで来ても戸口の上の壁（床＋1.65m）が
    //   体の丈（1.7m＋余り）に当たり十二秒出られなかった（props.js で三木の内法を1.9m に）。番所の戸口は西の低い側（床から地面まで二m）から東へ向け直した。
    //   中では、その建物の戸口の筋の内側の点を通る線の六m 先を印にし、土間で筋に乗ったら外へ真っすぐ（兵・敵・戸の当たりは変えない）
    const I = u.naka ? NAKA.list.find(o => o.id === u.naka - 1) : null;
    if (I?.doorOut && /^平田/.test(I.name || '')) {
      const q = u._hirataWay || (u._hirataWay = { x: 0, z: 0 });
      let nx = I.doorOut.x - I.x, nz = I.doorOut.z - I.z; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      const hd = (I.levels?.[0]?.d || 4) / 2, px = u.pos.x - I.x, pz = u.pos.z - I.z;
      const along = px * nx + pz * nz, side = px * nz - pz * nx;
      if (along > hd - 1.1 && Math.abs(side) <= .2) { q.x = I.x + nx * (hd + 6); q.z = I.z + nz * (hd + 6); return q; }
      const ax = I.x + nx * (hd - .5), az = I.z + nz * (hd - .5);
      const dx = ax - u.pos.x, dz = az - u.pos.z, l = Math.hypot(dx, dz) || 1;
      q.x = ax + dx / l * 6; q.z = az + dz / l * 6; return q;
    }
    if (x > -9.8 && x < -5 && z > -6.5 && z < -1.9) { const q = u._hirataWay || (u._hirataWay = { x: 0, z: 0 }); q.x = HIRATA.x - 12.8; q.z = HIRATA.z - 3.5; return q; }
    // 12/12 12:55 UTC クラウド 三木の持ち主（描かずの当たりの図：井楼の北の袋 (-75〜-68,-76〜-67.5) は西を蔵の裏の壁、南を井楼の脚に塞がれ、
    //   口の内 (-80,-53) へ真っすぐ向かうと袋の西の壁で止まった。開けているのは東の柵沿いの二m の通り道 (x -70〜-69) だけ）：
    //   袋の中の本人は、まず東の通り道へ寄り、そこを南へ抜けてから口へ（兵・敵・当たりは変えない）。?k1212c=0 で前
    if (K1212C && x > 5 && x < 12 && z > -12.5 && z < -3.5 && !(gx > 5 && gx < 12 && gz > -12.5 && gz < -3.5)) {
      const q = u._hirataWay || (u._hirataWay = { x: 0, z: 0 });
      q.x = HIRATA.x + 10.5; q.z = x < 9 ? HIRATA.z - 6 : HIRATA.z + .5; return q;
    }
    if (x <= -9.8 && z > -6.5 && z < 2.5) { const q = u._hirataWay || (u._hirataWay = { x: 0, z: 0 }); q.x = HIRATA.x - 11; q.z = HIRATA.z + 6; return q; }
  }
  if (inside && goalInside) return want;
  const dx = gx - x, dz = gz - z;
  const t = Math.max(0, Math.min(1, -(x * dx + z * dz) / (dx * dx + dz * dz || 1)));
  if (!inside && !goalInside && Math.hypot(x + dx * t, z + dz * t) > HIRATA.r + 2) return want;
  const q = u._hirataWay || (u._hirataWay = { x: 0, z: 0 });
  if (inside) {
    // 内側から斜めに口の外を目指すと柵を横切る。まず口の内側へ寄る。
    q.x = HIRATA.x;
    // 12/08 釣り合い②：本人は口の内の印の少し脇（真ん中から1.2〜3m）で「着いた」になり、次の印へ替わらず四百秒立って「大村へ集まれず」で負けた。
    //   本人だけ、口の幅の内（半幅3m）なら外の印へ替える
    const atGate = u.isPlayer ? Math.hypot(x, z - (HIRATA.r - 3)) < 3.4 || Math.abs(x) <= 2.8 && z >= HIRATA.r - 4.2 : Math.abs(x) <= 1.2 && z >= HIRATA.r - 4.2;
    q.z = HIRATA.z + (atGate ? HIRATA.r + 5 : HIRATA.r - 3);
    return q;
  }
  const a = Math.atan2(x, z);
  if (goalInside && Math.abs(a) < 0.18) return want;
  const goal = goalInside ? 0 : Math.atan2(gx, gz);
  const turn = ((goal - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  // まず柵から離す。短い弧の弦でも柵に触れない余白を取る。
  // 12/05 14:55 UTC クラウド 三木の持ち主（act bot --mobile 位置の記録：③で本人が柵の外の三歩内 (-93,-74) に来ると、印が本人の真外の二・六m 先に固まり、
  //   着いたと見て二十〜三十秒立ったまま、坂の下へ着かず九十秒の刻限で懸かりになった）：本人だけは柵から離す時も行き先の側へ少し回した所を示す（兵の歩みは同じ）
  const next = r < HIRATA.r + 3 ? a + (u.isPlayer ? Math.max(-0.25, Math.min(0.25, turn)) : 0) : a + Math.max(-0.45, Math.min(0.45, turn));
  q.x = HIRATA.x + Math.sin(next) * (HIRATA.r + 5);
  q.z = HIRATA.z + Math.cos(next) * (HIRATA.r + 5);
  return q;
}

// 一戦の目安は両軍の備え表で統一。城内の者と搬入側の兵を分ける。
// 全体の総数・各備の内訳は史料で確定しない。撃破一人を数十人へ換算しない。
// 11/4 jin（四1・AF）：歩いて近づける持ち場（平田〜大村坂・秀吉の陣）の軽い兵の塊は描かない（近づくと消える見せかけ）。
//   数は表に残す。描くのは城・平井山の本陣・南の付城など、動ける所から遠い陣だけ。
const JIN = [
  rosterPlan('羽柴の囲み', 0, HONJIN, Math.PI, [
    ['honjin', '本陣の備え', '羽柴秀吉の陣（留守役は不明）', 14400, HONJIN.x, HONJIN.z, 'oda', 'oda', 100, { w: 20, d: 14 }],
    // 11/7 miki_jin：駆けつけた秀吉の手は千余騎（ミキのレキシ）。残りは平井山の本陣に置く。付城の名は方角を誤らない呼び名に
    ['hide', '大村への手（千余騎）', '羽柴秀吉', 1000, -28, -60, 'oda', 'oda', 0, { bind: 'hide' }],
    ['hirata', '平田の持ち場', '谷大膳（谷衛好）の手', 200, HIRATA.x, HIRATA.z, 'oda', 'oda', 0, { bind: 'hirata' }],
    ['west', '大村道の付城', '羽柴の配下（名は不明）', 150, -160, -140, 'oda', 'oda', 0],
    ['south', '城下の付城', '羽柴の配下（名は不明）', 150, -100, 90, 'oda', 'oda', 60, { w: 8, d: 6 }],
    ['north', '平井山道の付城', '羽柴の配下（名は不明）', 150, 20, -110, 'oda', 'oda', 0],
    ['east', '東の付城', '羽柴の配下（名は不明）', 150, TSUKESHIRO_CHAIN[4][0], TSUKESHIRO_CHAIN[4][1], 'oda', 'oda', 60, { w: 8, d: 6 }],
    ['reserve', '本陣の後備え', '羽柴の配下（名は不明）', 2000, HONJIN.x + 34, HONJIN.z + 20, 'oda', 'oda', 100],
    ['road', '道を押さえる手', '羽柴の配下（名は不明）', 1800, -126, -26, 'oda', 'oda', 0],
  ], '総勢二万は復元の目安。秀長の当日の留守役は確定しない'),
  rosterPlan('城の守りと搬入の手', 1, MIKI, Math.PI, [
    ['nagaharu', '本陣', '別所長治', 1000, MIKI.x + MIKI_JO.honmaru.dx, MIKI.z + MIKI_JO.honmaru.dz, BESSHO_MON, BESSHO_MON, 0, { bind: 'ehon' }],
    ['ni', '二の丸', '別所の配下（名は不明）', 375, MIKI.x + MIKI_JO.ninomaru.dx, MIKI.z + MIKI_JO.ninomaru.dz, BESSHO_MON, BESSHO_MON, 40, { w: 6, d: 4 }],
    ['shinjo', '新城', '別所の配下（名は不明）', 375, MIKI.x + MIKI_JO.shinjo.dx, MIKI.z + MIKI_JO.shinjo.dz, BESSHO_MON, BESSHO_MON, 50, { w: 6, d: 4 }],
    ['takao', '鷹尾山城', '別所の配下（名は不明）', 375, MIKI.x + MIKI_JO.takao.dx, MIKI.z + MIKI_JO.takao.dz, BESSHO_MON, BESSHO_MON, 50, { w: 6, d: 4 }],
    ['miyanoue', '宮の上要害', '別所の配下（名は不明）', 375, MIKI.x + MIKI_JO.miyanoue.dx, MIKI.z + MIKI_JO.miyanoue.dz, BESSHO_MON, BESSHO_MON, 50, { w: 6, d: 4 }],
    // 別所吉親の約三千が城を出て平田・大村へ（Wikipedia 三木合戦）
    ['sally', '城からの出撃（平田・大村）', '別所吉親', 3000, -30, -48, BESSHO_MON, BESSHO_MON, 0, { bind: 'sally' }],
    // K1984（docs/specs/shijitsu/miki.md）：『播磨別所記』は大村坂を越えた先陣を生石中務とする。?k1984=0 で前
    ['supply', '兵糧隊の護衛', (!/[?&]k1984=0(&|$)/.test(globalThis.location?.search || '')) ? '生石中務（『播磨別所記』）' : '搬入側の将（名は不明）', 2000, -154, -82, 'mori', 'mori', 0, { bind: 'escort' }],
  ], '城方五千五百と搬入側二千、合計七千五百は復元の目安。荷を担ぐ者は含めない'),
];
function move(g, x, z, then = 'hold') {
  if (gone(g)) return;
  g.order = 'move'; g.dest = { x, z }; g.march = false;
  g.onArrive = (q) => { q.order = then; q.onArrive = null; };
}
const K1219ESC = !/[?&]k1219esc=0(&|$)/.test(globalThis.location?.search || '');
function flee(g, x, z) {
  g.routed = true; g.order = 'flee'; g.fleeDir.x = x; g.fleeDir.z = z;
  for (const u of g.units) { u.fleeing = true; u.target = null; }
}
// 11/18 夜50-32（act bot「無傷で18〜24人」・描かずの数え：本人の8m内に敵が10人いても、ほとんどが味方の槍組を的にし、本人へ振る者が出なかった）：
//   本人から二十五歩内で打ち合う敵の組を二つまで本人へ向ける（越前・樫井の huntPlayer と同じ形）。命が半ばを切ったら・崩れたら・塀の向こうは放す。
//   荷駄の担ぎ手と討つ目標の将は数に入れず、敵の数と強さは変えない
function mikiHunt(rt, dt) {
  const F = rt.flags;
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player.u;
  const on = P?.alive && !F.ending && !rt.over && P.hp >= P.maxHp * 0.5;
  let n = 0;
  for (const g of rt.army.groups) if (g.team === 1 && g.focus === P && g._mkHunt) n++;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.civ || !g.count) continue;
    const mine = g.focus === P && g._mkHunt;
    if (g.focus && !mine) continue;
    const c = g.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
    // 12/12 16:40 UTC クラウド 三木の持ち主（act bot --mobile 1615 の 437〜614秒 omura：本人が逃げ足のまま走る間、「兵糧隊の護衛」7人が本人を的にしたまま
    //   大村坂の西 (-128,-173) から東の端 (141,163) まで四百m余り付いて回り、本人は大村の持ち場へ戻れず「大村へ集まれず」で負けた）：
    //   本人へ向けた組は、向けた所から七十m より離れたら的を外し、その所へ戻す（二十五秒は向け直さない。兵の数・強さは同じ）。?k1212l=0 で前
    const leash = K1212L && mine && g._mkPost && Math.hypot(c.x - g._mkPost.x, c.z - g._mkPost.z) > 70;
    const ok = on && !leash && !g.routed && g.order === 'attack' && !g.noAI && d < (mine ? 40 : 25) && rt.t >= (g._mkLeashT || 0) && !rt.army.wallBetween(c, -1, P.pos, false) &&
      g.units.some(u => u.alive && !u.fleeing && u.type !== 'gun' && u.type !== 'bow');
    if (mine && !ok) {
      g.focus = null; g._mkHunt = false; n--;
      if (leash) { g._mkLeashT = rt.t + 25; for (const u of g.units) { u.target = null; u.watch = null; } move(g, g._mkPost.x, g._mkPost.z, 'attack'); }
    }
    else if (!mine && ok && n < 2) { g.focus = P; g._mkHunt = true; g._mkPost = { x: c.x, z: c.z }; n++; }
  }
}
// 前の兵が敵に触れたら戦う下知へ移す。後列全員の整列を待って棒立ちにしない。
function pressFront(rt, g, at, reach = 8) {
  if (gone(g)) return;
  // 大村への縦隊は、先頭が接敵しても後列の回り道を消さない。
  // 道順を保ったまま各兵が近い敵を受け、到着後の下知で槍列へ戻す。
  if (g.order === 'path' && g.followColumnRoad && g.path?.length) return;
  let hasFront = false, contact = false;
  for (const u of g.units) {
    if (!u.alive || u.fleeing || u.woundOut || u.noTarget) continue;
    if ((u.pos.x - at.x) ** 2 + (u.pos.z - at.z) ** 2 >= 14 * 14) continue;
    hasFront = true;
    // 組頭一人の間合いだけでは、翼や前列が打たれていても待機へ戻ってしまう。
    // 近くの兵だけを調べ、目標は各兵の索敵へ任せる。
    rt.army.forNear(u.pos.x, u.pos.z, reach, (enemy) => {
      if (contact || enemy.team === g.team || enemy.isStruct || !enemy.alive || enemy.fleeing || enemy.woundOut || enemy.noTarget) return;
      if ((enemy.pos.x - at.x) ** 2 + (enemy.pos.z - at.z) ** 2 > 24 * 24 ||
          (enemy.pos.x - u.pos.x) ** 2 + (enemy.pos.z - u.pos.z) ** 2 >= reach * reach) return;
      if (rt.army.wallBetween(u.pos, g.team, enemy.pos) ||
          !weatherSees(rt.world, u.pos, enemy.pos) || rt.army.terrainBlocks(u.pos, enemy.pos)) return;
      contact = true;
    });
    if (contact) break;
  }
  if (!hasFront) {
    g.focus = null;
    // 打ち合いで持ち場から離れた隊だけを戻す。浅瀬・柵の回り道の下知は保つ。
    if (g.order === 'attack') {
      for (const u of g.units) { u.target = null; u.watch = null; }
      move(g, at.x, at.z, 'hold');
    }
    return;
  }
  if (!contact) {
    g.focus = null;
    if (g.order === 'attack') {
      g.order = 'hold';
      for (const u of g.units) { u.target = null; u.watch = null; }
    }
    return;
  }
  g.order = 'attack'; g.march = false; g.dest = null; g.onArrive = null;
  // 接敵は隊への合図だけ。一人を全員の目標にすると後列まで列を離れ、同じ所へ団子になる。
  // 共通の索敵に任せ、前列は近い敵、後列は手の届く敵を受ける。
  g.formation = 'yari'; g.seekRange = reach; g.focus = null;
}
// 着いた持ち場の大きな札は畳む。離れた時は同じ印へ戻れる。
function placeLabel(rt, at, text, radius = 6) {
  // 曲がり角の案内が消えた後に札が更新されても、空の行き先を読まない。
  if (!at) return '';
  const p = rt.player.u.pos;
  return Math.hypot(p.x - at.x, p.z - at.z) < radius ? '' : text;
}
// 守る兵を川へよけさせない。すでに水中なら、岸へ向けて浅くなる道だけ残す。
function mikiGuidePointAllowed(rt, point) {
  const W = rt.world, p = rt.player.u.pos;
  const depth = W.waterDepthAt(point.x, point.z);
  return depth <= .02 || depth < W.waterDepthAt(p.x, p.z);
}
function mikiFighting(u) {
  return !!u?.alive && u.hp > 0 && !u.gone && !u.dying && !u.downed && !u.fleeing &&
    !u.woundOut && !u.evacuatedWound && !u.rearWound && !u.noTarget && !u.isStruct && !u.civ;
}
function mikiHaulerReady(u) {
  // 担ぎ手は非戦闘員。倒れる途中や重傷の者に俵を持ち上げさせない。
  return !!u?.alive && u.hp > 0 && !u.gone && !u.dying && !u.downed && !u.fleeing &&
    !u.woundOut && !u.evacuatedWound && !u.rearWound;
}
// 今の段に出ている実兵だけ。城内の長治や、まだ川を渡らない控えへは走らせない。
function mikiNearestFoe(rt) {
  const F = rt.flags, p = rt.player.u.pos;
  // 兵糧の確認と締めでは、済んだ大村の残兵へ討ち取りの案内を戻さない。
  if (F.step >= 4 || F.mkYoin || F.ending || rt.over) { F.mikiFoe = null; return null; }
  const mode = F.step >= 3 ? F.step : F.step === 2 ? 2 : F.dropped || gone(F.escort) ? 1 : 0;
  if (F.mikiFoeMode === mode && rt.t >= F.mikiFoeAt && rt.t < F.mikiFoeAt + .25 &&
      mikiFighting(F.mikiFoe) && !gone(F.mikiFoe.group)) return F.mikiFoe;
  F.mikiFoeAt = rt.t; F.mikiFoeMode = mode;
  let nearest = null, best = Infinity;
  // 二度目の出撃では、大村で倒れた組でなく今寄せる城兵を探す。
  for (const g of (F.step === 3 ? F.mkSally?.waves : F.foes) || []) {
    if (gone(g)) continue;
    if (mode === 1 && !g.sortieStarted && g !== F.reserve) continue;
    if (mode === 0 && g !== F.escort && g !== F.egun) continue;
    if (F.step < 2 && g === F.reserve && !g.sortieStarted && g.order !== 'attack' && g.order !== 'path') continue;
    for (const u of g.units) {
      if (!mikiFighting(u)) continue;
      const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
      if (d < best) { nearest = u; best = d; }
    }
  }
  F.mikiFoe = nearest;
  return nearest;
}
// 11/6 fix61_miki（九1・九3・十二1）：共通の戦の札（battle-order）は右上を今の一行にし、①〜⑤の並びと両軍の数の棒を隠す。
//   箕作と同じ作りで、この戦の間だけ目標の五つ（goals5 の miki）を最初から並べ、上の両軍の数の棒を出し、四十メートル内の見える敵全員に赤い▼を付ける。
//   11/7 miki_re：共通の札が今の一件だけ（「目標を開く」）になり、数の棒も金の▼が出る間は隠れたので、この戦では五つ全部と数の棒を出したままにする。
const MIKI_BOARD_CSS = `
html body:has(#hud.miki-goals) #tc .mzone { background:none !important; box-shadow:none !important; border:0 !important; }
/* 五件の下へ共通の任務本文をもう一段出さない。下知の字幕と選択の札は残す。 */
html:root body #hud#hud#hud.miki-goals:has(#h-prog.goal-mode) #battle-notices:not(.choosing) #objectives#objectives { display:none !important; }
/* 下知の字幕は親枠ごと共通の任務札で隠されるため、三木の表示中だけ戻す。選ばれていない札は出さない。 */
html:root body #hud#hud#hud.miki-goals:not(.photo) #battle-notices:not([hidden]) { display:flex !important; }
html:root body #hud#hud#hud.miki-goals:not(.photo) #subtitle:not([hidden]):not(.notice-muted) { display:block !important; }
/* 11/19 クラウド11（K374・1600×900・iPad 1180×820）：右上は目標の札、その下へ地図が下がり、知らせと台詞の帯が地図の頭へ53〜69px重なった。背の高い画面では左上（止める・保存の列の右）へ */
@media (min-height:501px) { html:root body #hud#hud#hud#hud.miki-goals #battle-notices:not(.choosing) { top:calc(12px + env(safe-area-inset-top,0px)) !important; left:calc(76px + env(safe-area-inset-left,0px)) !important; right:auto !important; } }
html:root body #hud#hud#hud#hud#hud.miki-goals:not(.photo):not(.ending) #armybar#armybar#armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
/* 共通の任務札は人数だけを残すため、三木では一本の残兵の棒も表示する。 */
html:root body #hud#hud#hud#hud.miki-goals #armybar#armybar#armybar .gauge.one { display:block !important; grid-column:1 / -1; width:100%; }
html:root body #hud#hud#hud#hud.miki-goals #h-prog#h-prog.goal-mode .pg-goals li { display:flex !important; }
html:root body #hud#hud#hud.miki-goals #h-prog#h-prog.goal-mode .pg-goals .goals-toggle { display:none !important; }
html:root body #hud#hud#hud.miki-goals #armybar .clock { visibility:hidden !important; }
/* 専用の強い表示指定も、中断・地図・語り・結果の札を開く間は隠す。 */
html:root body:is(:has(#intro:not([hidden]) > .card),:has(#pause:not([hidden])),:has(#screen:not([hidden])),:has(#cine.on)) #hud#hud#hud#hud#hud.miki-goals :is(#armybar#armybar#armybar,#h-prog#h-prog,.miki-foe-marks) { visibility:hidden !important; }
html:root body #hud#hud#hud#hud#hud.miki-goals:is(.photo,.ending,:has(#bigmap:not([hidden]))) :is(#armybar#armybar#armybar,#h-prog#h-prog,.miki-foe-marks) { visibility:hidden !important; }
html:root body #hud#hud#hud.miki-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.miki-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.miki-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(400px, 44vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;
}
html:root body #hud#hud#hud.miki-goals #h-prog#h-prog.goal-mode .pg-goals li { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.miki-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud.miki-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
html:root body #hud#hud#hud.miki-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.miki-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.miki-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3 b, li em.tm) { display:none !important; }`;
function mikiGoalBoard(rt) {
  const hud = rt.hud;
  if (!hud?.root || typeof document === 'undefined') return;
  hud.root.classList.add('miki-goals');
  const style = document.createElement('style');
  style.textContent = MIKI_BOARD_CSS;
  document.head.appendChild(style);
  // 五件の表示は上の専用指定で保つ。任務の計算は共通の十分の一秒ごとの更新に任せ、
  // 共通処理が休むコマで同じ札を再計算しない。
  // 印は使い回し、見通しの保存は共通の処理を使う。
  const foeMarks = hud.foeMarks, tris = [], box = document.createElement('div'), v = new THREE.Vector3();
  box.className = 'miki-foe-marks';
  // 印の原点だけ置く。全画面の箱にすると、空の部分まで札の重なり・占有面積に数えられる。
  box.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none';
  box.setAttribute('aria-hidden', 'true');
  hud.root.appendChild(box);
  hud.foeMarks = function (battle) {
    const out = foeMarks.call(this, battle);
    if (battle !== rt) return out;
    const me = rt.player.u;
    const on = me.alive && !rt.over && !rt.flags.ending && !rt.game.paused && !rt.choice && !this.introWaiting && !rt.player.camShot && !this.bigmap && !this.root.hidden && !this.root.classList.contains('photo') && !this.root.classList.contains('ending');
    let n = 0;
    // 11/18 22:30 クラウド持ち主 ⑥（120秒 大村坂の写真：坂の上の別所勢の頭上に▼が十数並び、兵より印の列が目立った）：
    //   岩石城・根白坂と同じく、本人を狙う敵と三十m 内の近い六人だけに▼。遠くの軍勢は旗と姿で見せる。
    const near = this._mikiNear || (this._mikiNear = new Set()), cand = this._mikiCand || (this._mikiCand = []);
    near.clear(); cand.length = 0;
    if (on) {
      const p = me.pos;
      // 11/19 00:30 クラウド持ち主 ⑥（110秒 平田の木戸の写真：本人を狙う敵が十二人いて坂の道に▼が十二並んだ）：
      //   本人を狙う者も同じ候補に入れ、近い順に七つまで。四十m より遠い狙い手は外す（00:50 坂の上の鉄砲に▼が五つ横並び）。
      for (let ui = 0, UA = rt.army.units; ui < UA.length; ui++) { const u = UA[ui]; if (!u.alive || u.team === me.team || u.team > 1 || u.isStruct || u.civ) continue; const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2; const aim = u.target === me || u.atk?.target === me || u.swing?.target === me; if (d < 900 || (aim && d < 1600)) cand.push(aim ? d * 0.5 : d, u); }
      // 順位が同じ時の順を保ち、取り除いた要素の配列を毎コマ作らない。
      for (let k = 0; k < 7 && cand.length; k++) {
        let bi = 0;
        for (let j = 2; j < cand.length; j += 2) if (cand[j] < cand[bi]) bi = j;
        near.add(cand[bi + 1]);
        for (let j = bi + 2; j < cand.length; j++) cand[j - 2] = cand[j];
        cand.length -= 2;
      }
    }
    // 11/19 06:30 クラウド持ち主 ⑥（125秒 大村坂の写真：坂を下りる物見の頭上に▼が九つ塊になり、兵より印が目立った）：
    //   共通の近くの印（field_signs の _nearSignOn・最大四つ）とこの戦の▼が別々に数えて足し合わさっていた。合わせて六つまで
    let budget = 6;
    // 12/01 K738 stall_kick 係 Mac（三木 alloc_prof の next ← hud.foeMarks 172〜241KB／30コマ）：上の候補とこの数えの全兵の巡りを番号読みに（同じ順・同じ答え）
    if (on) for (let ui = 0, UA = rt.army.units; ui < UA.length; ui++) { const u = UA[ui]; if (u._nearSignOn && u.alive && u.team !== me.team && (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2 < 144) budget--; }   // 共通の印は十二m 内だけ（外へ出た兵の古い印の旗は数えない）
    if (on) for (const u of near) {
      if (n >= budget) break;
      // 倒れた兵と後送済みの兵は外す。一時的に傷を庇って下がる敵は戦いへ戻るので印を残す。
      if (!u.alive || u.hp <= 0 || u.gone || u.dying || u.downed || u.woundOut || u.evacuatedWound || u.noTarget || u.isStruct || u.civ || u.team === me.team || u.team > 1 || u._nearSignOn ||
          u.mesh?.visible === false || u.camHidden) continue;
      v.set(u.pos.x, u.pos.y + (u.mounted ? 3.2 : 2.25), u.pos.z).project(rt.camera);
      if (v.z < -1 || v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;
      // 11/18 クラウド k365-cloud-07（K374 提出前の画面の崩れ潰し）：▼が画面の上や左右の端からはみ出す所には出さない（丈20px・幅の半分）
      { const ex = (v.x + 1) * VIEW.w / 2, ey = (1 - v.y) * VIEW.h / 2; if (ey < 22 || ex < 12 || ex > VIEW.w - 12) continue; }
      // 画面外には印を描かないので、壁・霧・地形の確認は画面内だけ。
      if (!sightScreenUnit(rt, u)) continue;
      let el = tris[n];
      if (!el) {
        el = tris[n] = document.createElement('span');
        el.textContent = '▼';
        el.style.cssText = 'position:absolute;left:0;top:0;color:#ff4a2e;font-size:18px;line-height:1;-webkit-text-stroke:1px #2a0d06;text-shadow:0 1px 2px #000;pointer-events:none';
        box.appendChild(el);
      }
      n++;
      if (el.hidden) el.hidden = false;
      const transform = `translate(${((v.x + 1) * VIEW.w / 2).toFixed(1)}px,${((1 - v.y) * VIEW.h / 2).toFixed(1)}px) translate(-50%,-100%)`;
      if (el.style.transform !== transform) el.style.transform = transform;
    }
    for (let i = n; i < tris.length; i++) if (!tris[i].hidden) tris[i].hidden = true;
    return out;
  };
  const dispose = rt.dispose;
  rt.dispose = function () {
    hud.foeMarks = foeMarks; box.remove();
    // 11/23 クラウドわ K626：hud は戦をまたいで使い回す。▼の候補（_mikiNear・_mikiCand）が前の戦の兵を持ち、Battle・Scene が残った（mem-retain 三木 Battle 1・Scene 2）
    hud._mikiNear?.clear(); if (hud._mikiCand) hud._mikiCand.length = 0;
    if (hud.prog) hud.prog.classList.remove('goal-mode');
    hud.root.classList.remove('miki-goals'); style.remove();
    return dispose.call(this);
  };
}
const miki = {
  // 11/19 係（天王寺レベルの軍勢）：パソコンは布陣の表（fujin_layout.js）の分を上限に足す。携帯は今まで
  realCap: isTouch ? 250 : 250 + fujinRealN('miki'),
  // 12/19 20:50 UTC クラウド 三木の一時間の持ち主（act bot --mobile 2034：④「大村坂で、別所三太夫の隊を討つ」が始まった 244秒に討0のまま済み、⑤も四秒で済んだ。
  //   位置の記録：坂の上で待つはずの「大村の別所勢」が②の 77秒に全戦共通の前線張り（all_out.js frontSpread・持ち場の stay を開戦二十秒で外す）で平田へ寄せ、
  //   131〜157秒に三太夫と雑兵二十六人が味方に討たれ尽くしていた＝④は本人がやらずに済んでいた〔kaito 12/06〕）：
  //   懸かれ（omuraGo）の前は、大村の別所勢と三太夫の先手を全力の寄せに使わない（懸かれの後は今のまま・兵の数と強さは同じ・?k1219ao=0 で前）
  allOutSkip(rt, g) { const F = rt.flags; return !K1219AO_OFF && !F.omuraGo && (g === F.reserve || g === F.sakite); },
  quietArmyCalls: true, // 11/18 K358（写真）：備ひとつの崩れで「味方が追撃に移った」「敵が総崩れ」を出さない（戦の途中の任務と食い違う）
  // 両軍の数は史実の規模で（kaito 11/3・11/6 K196：百数十人と出さない）。羽柴方の総勢二万・別所方の七千五百は備の表（1214・1224 行）と同じ復元の目安なので「仮」を付ける
  force(rt) {
    const F = rt.flags;
    // 11/18 K358（写真）：「仮20,000人」の仮の字が読めず、敵の数が新手の度に増えて見えた。戦場で倒れた数だけ減らし、増やさない
    const c = rt.hud?.countedForce?.(rt), fo = F.mikiForce || (F.mikiForce = { a: 20000, b: 7500, a0: 20000, b0: 7500, casualtiesCounted: true });
    // 11/22 クラウド 三木の持ち主：描かずの通しで敵が 100 秒から終わりまで「1人」、味方が 20,000→141人に減り続けた。
    //   本物の兵は討たれると新手に入れ替わるので、討死の数（onKill の F.ak・F.ek）に一人二十人を掛けると尽きる。
    //   減りは討死の数で上限に近づく曲線にする（味方は多くて三千・別所方は六千五百まで。史実も羽柴方の損は少なく、別所方は大きく崩れた）
    if (c) { fo.a = Math.min(fo.a, Math.round(20000 - 3000 * (1 - Math.exp(-(F.ak || 0) / 500)))); fo.b = Math.min(fo.b, Math.max(c.b ? 1 : 0, Math.round(7500 - 6500 * (1 - Math.exp(-(F.ek || 0) / 700))))); }
    return fo;
  },
  reserveDmgMult: 0.35,   // 11/14 クラウドる：④大村坂で新手の騎馬が一太刀40ずつで本人が464秒倒れ（K281 の待つ備・既定0.7）。河田・八王子と同じく弱める
  reserveFrom: 30,   // 陣の厚み（K281）：大村道の段から待つ備を立てる（90 秒で 30〜60m の敵が 28→38 人（40 秒から）→52 人（30 秒から）。11/13 MB係四）
  // 大村では既存の別所勢と戦う。待つ備を本人の先へ置き直すと、坂へ向かわず新手を追い続ける。
  reserveFold: (rt) => (rt.flags.step || 0) >= 2,
  reserveRelease: (rt) => (rt.flags.step || 0) < 2,
  // 11/28 クラウド 三木の持ち主（act bot --mobile 3本に1本：229秒 omura ⑤で命37→0。和らぎ（dmgMultPlayer 0.3）の間も甚太夫の一太刀が26＝一太刀の床が半分止まり）：
  //   和らぎ（命が六割を切った間）だけ床の下限を0.3まで下げる（数・強さ・味方への刃は変えない）
  floorGmMin: (rt) => (rt.flags.wsLow ? 0.3 : undefined),
  // 11/28 クラウド 三木の持ち主（K582・K564）：信長で出陣の時、百人の旗本鉄砲が平田の口の乱戦で百秒で討ち減らされ、一割五分を切って「本陣崩る」で負けた（段1のまま）。鳥取・田野と同じく槍の供十二人にし、兵の枠も守る
  lordHata: { spear: 12 },
  resumeSteps: [[1, 'convoy'], [2, 'omura']],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  jinkei: JIN, noWake: true, noTaishoRaid: true, noDistantBattle: true,
  noFrontFill: true,      // 11/4 jin（AR7・AF）：作り物の乱戦・奥の軽い列を足さない
  noTaishoGuard: true,   // 11/4 jin（四1・一6）：将の周りの軽い作りの輪（秀吉に豊臣の旗）を付けない。旗本は本物の組と lord_retinue の供回り
  noAvHost: true, noFoeNear: true,   // 11/4 jin（四1・一6）：隊の後ろの軽い段・本人の前へ寄せる敵の後詰めを出さない（近づくと替わる・1579年に豊臣の旗）
  noHatamotoMass: true,   // 11/4 jin（AF・四1）：将の後ろの軽い作りの備を置かない（近づける所の兵は全部本物）
  // 稲生と同じ共通表示。古い任務の本文や歩数を重ねない。
  // 11/4 jin（三3）：右上に番号つきの目標五つ（goals5.js の miki）を戦の間ずっと出す。一行だけの任務札はやめる
  // 行き先の印が出ている間も、共通の省略処理で武将名と両軍の数を隠さない。
  hideMissionDots: true, enemyTriangleSigns: true, keepBattleSigns: true,
  nearbyAllySignLimit: 0, noDodgeCard: true, hideGuideSteps: true,
  noPlayerFoot: true, quietMiss: true, missionPinCaption: '',
  missionDetail: () => '', missionStatus: () => '',
  goalSignNoLabel: true,     // 11/4 jin（三1・五1）：▼の上に字を出さない
  goalSignOnly: true, // 11/3 p100_miki（AV15・⑧）：持ち場の旗・輪・枠を重ねず、頭上の金の▼一つだけ
  // 画面外でも▼を回転させない。共通の印が読む指定で形をそろえる。
  goalSignTriangle: true, keepTaskLabel: true, // 木戸の守備を「門へ進め」「ここを攻める」に読み替えない。
  // 下知と討死の知らせは、音を切っていても字幕で読める。
  battleDialogue: true,
  // 三太夫だけの討死で「三太夫の勢」を済みにせず、残兵と合流は戦の判定に任せる。
  namedKillCompletesObjectives: false,
  bannerAllowed: (rt) => rt.over || !!rt.flags.ending,
  flagEra: { oda: 'kiri53' },   // 三木の寄せ手は羽柴の手だけ。旗・幟・陣幕は羽柴の五三桐（織田の木瓜でない。11/6 共通の係）
  // 11/3 p100_miki（AR1・AW3）：どこで何をするかを言う。抽象の「集まれ・倒せ」をやめる
  // 11/6 fixc1901_miki（九1・十1・三1）：右上の一行は goals5 の五つと同じ字・同じ番号。途中で言い替えない（「持ち場へ戻れ」をやめる）
  missions: GOAL_LINES,
  // 共通の目標欄は既定で一件分しか作らない。表示の指定だけでなく五件分の行を作る。
  goalVisibleRows: 5, goalRowsAhead: true, goalsAllRows: true, goalsKeepCompleted: true,
  goalCountLabel: '討ち取り',
  // 11/6 fixc1901_miki（一2）：主人公は平田の付城の槍組の足軽。夜の付城の守りは徒歩（馬に乗り降りしない）
  noHorse: true,
  // 11/4 jin（三2・三3）：右上の五つは goals5.js の miki。行き先は固定の三か所
  mikiAt: { escort: ESCORT_AT, gate: GATE, foot: OMURA_FOOT, omura: OMURA },
  // 今の目標の番号（0〜4）：①荷駄の護衛 → ②木戸の城兵 → ③大村坂で秀吉の手と並ぶ → ④三太夫の勢 → ⑤甚太夫
  omuraFoe(u) {
    // 吉親など翌年まで城に残る将は、この坂で討つ目標に含めない。
    return !u.name || u.name === '別所三太夫' || u.name === '別所甚太夫';
  },
  omuraDefeated(u) {
    // 後送・退場した無名の兵を探させない。二将は討死まで達成に数えない。
    // rearWound は十四秒ほど下がって戦いへ戻る状態。後送の完了とは分ける。
    return !u.alive || SAN_FLED.has(u) || (!u.name && (u.fleeing || u.noTarget || u.woundOut || u.evacuatedWound || u.gone || u.dying || u.hp <= 0));
  },
  missionOf(rt) {
    const F = rt.flags;
    if (!F.step || (F.step === 1 && !F.dropped)) return 0;
    if (F.step === 1) return 1;
    if (!F.omuraGo) return 2;
    if (F.mkResPend && !F.mk5Seen) return 3;   // K1224RF：懸かれでそろえる坂の兵が立ち終わるまでは④
    if (F.mk5Seen) return 4;   // 11/22 クラウド 三木の持ち主：⑤へ一度進んだら④へ戻して見せない（戻った雑兵は下の update で城へ逃がす）
    // ④の達成条件とそろえる。名のある将は対象から外れただけでは討ち取りにならない。
    if (!F.reserve.units.every(u => !this.omuraFoe(u) || u.name === '別所甚太夫' || this.omuraDefeated(u))) return 3;
    return 4;
  },
  missionHeading(rt) {
    // 大村坂の五件を果たした後は、使番が知らせた新たな下知を示す。
    // 討ち取り済みの甚太夫を、木戸や蔵へ進む間も討つよう案内し続けない。
    if (!rt.flags.step || rt.flags.step >= 3) return rt.objectives.find(o => o.id === 'main' && !o.state)?.text || '';
    return '①②③④⑤'[this.missionOf(rt)] + GOAL_LINES[this.missionOf(rt)];
  },
  // 城内にいる敵の大将は印だけ。荷の道を守る任務を城主討ちへ替えない。
  commanderSignTarget(rt) {
    const u = rt.flags.ehon?.general;
    return !rt.over && !rt.flags.ending && mikiFighting(u) ? u : null;
  },
  commanderTarget(rt) {
    const u = mikiNearestFoe(rt);
    return u?.name && Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 24 ? u : null;
  },
  namedGuideTarget(rt) { return this.commanderTarget(rt); },
  missionSignTarget(rt) {
    if (rt.over || rt.flags.ending || !rt.flags.step) return null;
    return mikiNearestFoe(rt);
  },
  missionPin(rt) {
    const F = rt.flags, me = rt.player.u.pos;
    if (rt.over || F.ending || !rt.player.u.alive) return null;
    // 12/19 クラウド三木の持ち主（act bot --mobile 0713・0713-2：終の後の「取って返す新手」の間、この missionPin が平田の蔵を指したままで、
    //   bot は新手から離れて蔵へ歩き（91m→132m）、着いて「六秒なにも起きない」★★。画面のピンは共通の jikanPin＝新手の一番近い兵）：
    //   逆寄せの間は越前と同じく新手の一番近い兵を指し、波の間は出さない。?k1219mp=0 で前
    if (K1219MP && jikanOn(rt)) return jikanPin(rt);
    // 接敵中も、到着して下知を聞く間も、持ち場の印を消さない。
    const q = F.mikiPin || (F.mikiPin = { x: 0, z: 0, r: 5, hide: 5, always: true });
    // 共通の頭上印も到着地点で残す。always だけでは六歩以内で隠れる。
    q.hideDistance = 0;
    const stage = this.missionOf(rt);
    // 集合先は出発地点でなく、実際に待つ西の槍組。下知と同じ列へ案内する。
    // 11/4 jin（三2・BK4）：討つ段も行き先は固定（大村道の西・大村坂）。敵は頭上の赤い▼で示す
    // 最後の三十秒も、下知を聞いた蔵の持ち場を示す。城へ逃げる敵を追わせない。
    // 蔵の座標は呼ぶたびに作られる。同じ文脈を使い、蔵を道の俵と取り違えない。
    const ctx = this.mkCtx(rt);
    const ip = MK_OPEN.pin(rt, ctx) || MK_DESHIRO.pin(rt, ctx) || MK_KIGA.pin(rt, ctx) ||
      (F.mkYoin || F.step >= 4 ? ctx.store : F.step === 3 ? ctx.gate : null);
    if (ip) {
      // 井楼・蔵へも南の木戸を通す。後半の下知だけ柵越しへ直進させない。
      const at = hirataWay(rt.army, rt.player.u, ip);
      q.unit = null; q.enemy = false; q.route = at !== ip; q.waiting = false;
      // 任務文から「護衛」「俵」だけを抜き出さず、実際に指す場所を呼ぶ。
      q.label = q.route ? '平田の木戸への道'
        : F.mkOpen && !F.mkOpen.done ? F.mkOpen.atLook ? '大村道の西の槍組' : '平田の井楼'
          : ip === ctx.gate ? '平田の木戸' : ip === ctx.store ? '平田の蔵' : '大村道の俵';
      q.x = at.x; q.z = at.z; q.r = q.hide = q.route ? .8 : 4;
      if (F.mkYoin && !q.route) { q.waiting = true; q.hide = 0; }
      q.arrived = !q.route && Math.hypot(me.x - q.x, me.z - q.z) < q.r;
      q.label = '';
      return q;
    }
    let at = stage === 0 ? ESCORT_AT : stage === 1 ? GATE : stage === 2 ? OMURA_FOOT : OMURA;
    q.unit = null; q.enemy = false; q.waiting = false; q.arrived = false; q.route = false;
    // 守る間は着いても持ち場のピンを残す。同じ槍組がここへ歩いて集まる。
    q.waiting = stage !== 2;
    // 柵を挟む時は既存の曲がり角を使い、残敵へ直進して壁で止まらない。
    if (F.routeAt && (stage === 3 || rt.army.wallBetween(me, -1, at))) {
      at = F.routeAt; q.route = true; q.waiting = false; q.unit = null; q.enemy = false;
    } else if (stage <= 1 && F.roadTurn >= 0 && rt.army.wallBetween(me, -1, at)) {
      at = ASSEMBLY_TURNS[F.roadTurn]; q.route = true; q.unit = null; q.enemy = false;
    } else if (K1211M && stage <= 1 && rt.army.wallBetween(me, -1, at)) {
      // 12/11 kaito_play_1211 の19（印のずれ）：開幕の井楼へ入った本人には、①の印が西の柵越しに真っすぐ荷駄 (-112,-54) を指し、
      //   印へ歩くと柵に当たったまま出られなかった（描かずの通し：柵の内で百二十秒）。柵を挟む間は南の木戸（口）を指し、出たら元の印へ。?k1211m=0 で前
      const via = hirataWay(rt.army, rt.player.u, at);
      const inFort = Math.hypot(me.x - HIRATA.x, me.z - HIRATA.z) < HIRATA.r + 3;
      const to = via !== at && Math.hypot(via.x - at.x, via.z - at.z) > 1 ? via : inFort ? GATE : null;
      if (to) { at = to; q.route = true; q.waiting = false; q.unit = null; q.enemy = false; }
    }
    q.x = at.x; q.z = at.z; q.r = q.hide = q.route ? 3 : q.enemy ? 2.5 : stage >= 3 ? OMURA.r : 5;
    // 同じ印を使い回すため、前の段の地名も毎回更新する。
    q.label = q.route ? stage <= 1 ? '平田の木戸への道' : '大村坂への道'
      : stage === 0 ? '大村道' : stage === 1 ? '平田の木戸' : stage === 2 ? '大村坂の下' : '大村坂';
    q.arrived = q.waiting && Math.hypot(me.x - q.x, me.z - q.z) < q.r;
    // 11/17 iMac の検品：ピンの下の地名の札（平田の木戸）が蜂須賀正勝の名札に重なった。行き先はピンだけで示す（字は武将の名前と人数だけ）
    q.label = '';
    return q;
  },
  introTaskFirst: true, compactIntro: true, compactRescueGuide: true, compactGuardGuide: true,
  introPeopleFolded: true, // 人物と砦の説明は、下知を読んでから開ける。
  compactCombatGuides: true, // 敵へ向ける矢印を細く短くし、槍と胴を覆わない。
  // 実旗の頭上へ囲み・矢印・別の旗を重ねず、合流先の足元へ小さく示す。
  groundFlagGuides: true, footFlagGuides: true, compactFlagGuide: true, compactHoldGuide: true,
  // 曲がり角は実物の隊旗ではない。画面外も短い矢印で示す。
  routeGuideArrowOnly: true, directionalDestinationArrow: true,
  goalFlagScale: .55,
  destinationPointerScale: .55, // 見切れた行き先の補助旗にも同じ縮尺を使う。
  // 描画前の骨の古い位置を混ぜず、今の足元と背丈で相手を示す。
  positionPersonGuide: true, bodyHeightGuides: true, enemyCornerSign: true,
  enemySignOnly: true, enemyFootRingRadius: .4,
  // 囲みを測る入口にも指定する。描画待ちの骨と今の足元を混ぜない。
  positionFrameGuides: true,
  // 出陣直後は足元だけを示し、敵へ寄る時も大きな札を重ねない。
  openingFootSignOnly: true, compactApproachGuide: true,
  // 木戸の柱の向こうへ敵の印を出さない。共通の見通しから呼ばれる。
  sightBlocked(rt, a, p, ay, by) {
    const posts = rt.world.mikiKido?.sightPosts;
    if (!posts) return false;
    const dx = p.x - a.x, dz = p.z - a.z, dy = by - ay;
    for (const post of posts) {
      let low = .001, high = .999;
      if (Math.abs(dx) < .00001) { if (Math.abs(a.x - post.x) > post.half) continue; }
      else {
        const t0 = (post.x - post.half - a.x) / dx, t1 = (post.x + post.half - a.x) / dx;
        low = Math.max(low, Math.min(t0, t1)); high = Math.min(high, Math.max(t0, t1));
      }
      if (Math.abs(dz) < .00001) { if (Math.abs(a.z - post.z) > post.half) continue; }
      else {
        const t0 = (post.z - post.half - a.z) / dz, t1 = (post.z + post.half - a.z) / dz;
        low = Math.max(low, Math.min(t0, t1)); high = Math.min(high, Math.max(t0, t1));
      }
      if (Math.abs(dy) < .00001) { if (ay < post.bottom || ay > post.top) continue; }
      else {
        const t0 = (post.bottom - ay) / dy, t1 = (post.top - ay) / dy;
        low = Math.max(low, Math.min(t0, t1)); high = Math.min(high, Math.max(t0, t1));
      }
      if (low <= high) return true;
    }
    return false;
  },
  keepCombatTask: true, keepCombatTaskDetail: true,
  keepCombatTaskHeading: true, // 接敵中も、護衛を退ける目的と味方の人数を残す。
  keepTaskPanel: true, keepApproachTaskPanel: true, // 接敵や移動でも下知は同じ欄に残す。
  taskLabelMinFont: 16, // 横持ちの十六画素を共通処理で二十画素へ戻し、末尾一字を折り返さない。
  keepOpeningTaskLabel: true,
  // 五件の目標と別の「旗へ行け」を作らず、同じ場所と行いを示す。
  taskLabel: (rt) => rt.def.missionHeading(rt),
  // 敵一人の手ほどきで、木戸の守りや味方へ戻る下知を消さない。
  keepTaskLabel: true, keepGuardTaskLabel: true, keepDestinationTask: true,
  // 携帯で構える釦を出す間も、持ち場と残る味方を任務欄へ残す。
  keepTaskWithGuard: true,
  // 回避の最中も任務札を知らせの枠に数え、味方の残る人数を残す。
  keepTaskWithRain: true, keepTaskWithDodge: true,
  // 包囲全体の旗でなく、今いる持ち場の生きた列を知らせる。
  missionDangerText(rt) {
    const F = rt.flags;
    return F.step === 2 ? '！ 味方が崩れかけた。大村坂の列を支えよ'
      : gone(F.guard) ? '！ 西の槍組が退いた。平田で味方と共に城兵を受けよ'
        : gone(F.hirata) ? '！ 平田の守りが退いた。西の槍組と道を守れ'
          : F.dropped ? '！ 味方が崩れかけた。平田の木戸で城兵を受けよ'
            : '！ 味方が崩れかけた。西の槍組で護衛を押し返せ';
  },
  // 11/4 jin（五1・BH6）：「敵をたおせ」の札と敵を指す矢印は出さない。敵は頭上の▼で分かる
  meleeGuide: () => false,
  meleeApproachLabel: (rt) => rt.objectives.find(o => o.id === 'main' && !o.state)?.text || '味方の列で構えよ',
  // 敵への一歩を「旗へ進む」と呼ばず、任務と同じ持ち場を伝える。
  meleeApproachText: (rt) => rt.objectives.find(o => o.id === 'main' && !o.state)?.text || '味方の列で構えよ',
  // 列を離れた時は敵の囲みより道の印を優先する。接敵中の構えは残す。
  routeGuidePriority: (rt) => !!rt.flags.withdrawGuide || !!rt.flags.joinGroup ||
    !!rt.flags.routeAt && Math.hypot(rt.player.u.pos.x - rt.flags.routeAt.x, rt.player.u.pos.z - rt.flags.routeAt.z) > 10,
  // 槍組へ加わる下知と「にげる」を競わせず、実際に示す足元の印を呼ぶ。
  dodgeLabel: (_rt, direction, rain) => direction ? direction.replace(/にげる/g, 'よける')
    : rain ? '矢の外へよけよ' : '足元の印へよけよ',
  dodgeGuideLabel: (_rt, reached, rain) => reached ? 'ここで敵へ槍を向けよ'
    : rain ? '矢の外の印へよけよ' : '足元の印へよけよ',
  // 退く案内でも「ここへ」だけに置き換えず、誰の列へ戻るかを残す。
  keepRetreatReason: true,
  keepWoundRetreatReason: true,
  retreatStepsNewLine: true,
  // 浅い打撲だけで持ち場の下知を退避札に替えない。出血・深手の案内は残す。
  woundEffectMin: .05,
  // 空中の大旗と長い線で戦列を覆わず、足元の小旗と短い矢印で退く先を示す。
  compactRetreatArea: true, compactGroundGoalRing: true, singleRetreatArrow: true,
  // 木戸の守備範囲を白黒の大輪で囲わず、足元の小旗へまとめる。
  // 到着・守備の判定は既存の半径のまま。退く線も兵一人ほどの長さに収める。
  smallTaskAreas: true, smallRetreatAreas: true, taskAreaFootRing: true,
  compactGuardArea: true, compactRouteGuide: true,
  swipeArrowLength: 64, guideArrowLength: 72, directionArrowLength: 72,
  retreatGuideLabel(rt, reached) {
    const p = rt.player, u = p.u;
    const reason = u.wounds?.bleed > .0001 ? '出血している'
      : u.hp < u.maxHp * .3 ? '傷が深い'
        : u.woundSlow > this.woundEffectMin ? '足にけが'
          : u.armWound > this.woundEffectMin ? '腕にけが'
            : u.mobbed ? '囲まれるぞ'
              : p.sta < 20 ? '息切れ' : '';
    const action = reached ? 'ここで構えて休め'
      : rt.hud.retreatGuide?.ally ? '味方の後ろへ下がれ' : '足元の印へ下がれ';
    return reason ? `${reason}。${action}` : action;
  },
  dodgePointAllowed: mikiGuidePointAllowed,
  retreatPointAllowed: mikiGuidePointAllowed,
  botRetreatStepAllowed: mikiGuidePointAllowed,
  // 傷ついた一人の救援中も、槍組・木戸・大村の下知を任務欄に残す。
  keepRescueTaskLabel: true,
  // 肩越しで本人が見えるため、斜面と兵の上に重なる太い白輪は使わない。
  hidePlayerSign: true,
  // 姿と無関係な白い人形の線を重ねず、肩越しの本人と道の印を見せる。
  noUnitContrast: true,
  // 二つの持ち場を守る下知を、一人の救援札で隠さない。救援の猶予と被害は変えない。
  guardGuideAllowed: () => false,
  guardLabel: (rt, guard) => guard.name ? `${guard.name}を守れ` : '傷ついた味方を守れ',
  introSides: { b: '別所の兵と荷の護衛' },
  introText: '夜明け前、毛利の荷駄が迫る。大村道で槍組と共に護衛を討て。平田の木戸で城兵を止めよ。大村坂では秀吉の隊と別所勢を破れ。',  // 11/4 jin（五4）：二三行に
  // 包囲内の城下・寺の民は城下の退避所に留まり、包囲外の百姓だけが西へ逃げる。
  // 11/6 fixc1901_miki（九6・十5）：夜の付城の間を百姓の群れが歩かない（近くで首の無い紫の人に見えていた）。村は留守の家だけ
  // 合図は任務の単語から推測せず、実際に下知が変わった時だけ鳴らす。
  commandSignal(rt, kind, text) {
    const F = rt.flags;
    F.mikiCue = text; F.mikiCueT = rt.t;
    const task = rt.objectives.find(o => o.id === 'main');
    if (task) rt.signalCue(task);
    rt.army.playFar('sig_' + kind, F.hideU.pos, .9);
  },
  // 視点へ食い込む味方は全身で避ける。笠だけ消して顔や首布を大写しにしない。
  // 隣の戦列は濃く残し、既存の描画時だけの処理を使う。
  // 下の遮蔽処理で視界を空ける。兵を避けて視点を本人の胴へ押し込まない。
  // 11/19 クラウド kaito2（200秒の写真 874×402：視点のすぐ前の谷大膳の組の笠と胴が画の真ん中を塞いだ）：1.1→4（伊賀・有岡と同じ形）
  nearAllyFadeRadius: 4, nearAllySolidBody: true, nearAllyWholeOcclusion: true,
  nearHatFadeRadius: 0, nearAllyHorseFade: true,
  // 携帯の狭い視野へ横から入る旗と長柄は、既存の遮蔽処理で描く間だけ避ける。
  // 三間半の長柄は、持ち手が四歩半より外でも肩越しへ差し込む。
  nearFlagFadeRadius: 6, nearLongWeaponRadius: 10,
  // 持ち主から離れた落ち槍も、肩越しの視線を横切る間だけ描くのを避ける。
  // 視線より下を横切る柄も拾う。描いた後は戻し、拾える物や当たりは変えない。
  nearGroundSpearRadius: 10, nearGroundSpearClearance: 3,
  // 木戸・大村への下知と目前の危険を、古い任務の十秒待ちで隠さない。
  immediateTaskChanges: true, immediatePhaseTasks: true,
  avoidWaymarkThreats: true, // 前方の危険札は、道の印の名・距離・矢印を避ける。
  noAllyReports: true, // 遠い武将の賞賛を使番で運び直さず、そばの組頭が声をかける。
  // 旧い botBrain（11/14 クラウドす）は後ろの miki.botBrain（3651 あたり）が上書きして効かないので 11/17 ロ三が外した
  botOrders: true, // 下知待ち・柵の回り道・反撃を、性格の突進や持ち替えで上書きしない。
  frontlineDensity: { phases: ['convoy', 'omura'], scoutAdvance: true },
  battleVoices: { lines: {
    ally: { ambient: ['隣と槍をそろえよ', '柵の口を空けるな', '兵糧の道を守れ'] },
    enemy: { ambient: ['荷を城へ通せ', '城の手と共に押せ', '付城の口へ寄せよ'] },
  } },
  taisho: { a: { name: '羽柴秀吉', def: true }, b: { name: '別所長治', def: true } },
  attackWarningDelay: 1, // 打たれる前に迫る向きを知らせ、構える間を残す。
  // 身の回りの当時の場（timeslip_field.js）。天正七年九月十日は今の十月末・稲を刈った後の夜明け前。
  // 乾いた刈田と畦に夜露、尾花の混じる枯れ草。毛利の兵糧入れの道には、荷駄から落ちた俵と倒れた槍・旗。
  timeslip: {
    wet: 0.2, dust: 0.3, trample: 0.25, debris: 1, arrows: 0.5,
    mudColor: 0x7a6c5c, grassLift: 0.12, grass: 0x8e8a5c, grassTints: [0xffffff, 0xe0d2a0, 0xbfb890], grassH: 1.1, tallGrass: 0.55,
    flagColors: [0xe6dfcc, 0x24211e, 0x6a3a2c],
    fights: [[-130, -74, 30], [HIRATA.x, HIRATA.z, 28], [OMURA.x, OMURA.z, 34], [GATE.x, GATE.z, 20]],
    skip: (x, z) => castleBlend(x, z) > 0 || peopleClear(x, z),
    sets: [
      { k: 'tawara', x: -122, z: -72, rot: 0.4, n: 4 },
      { k: 'tawara', x: -104, z: -50, rot: -0.8, n: 3 },
    ],
  },
  // 川岸でなく合流道の中央から。槍組の後ろで前進の手ほどきを受ける。
  // 平田の木戸の外から。25秒の時のカメラが木戸の柱と土塁に寄って右をふさがない（10/28 採点）。
  spawn: { x: -82, z: -41, heading: -Math.PI / 2 },
  // 11/21 クラウド 三木の持ち主（K582 携帯の act bot 6回に2回の失敗）：自動の進軍（march_open.js marchAuto）が敵の重心（東の城）の反対＝
  //   西の大村道を七十二m さかのぼり、本人を毛利の荷駄の列の真ん中（-140,-75・二十五m 内に敵四十）に置いていた。倒れる・坂を守れず退くの元。
  //   一年半守る付城の番なので、平田の付城の内の道（FORT_ROADS）から木戸を出て持ち場へ歩く（井楼の足元から始まる）
  marchIn: { road: K1756MK ? [[-80.5, -58], [-80, -51], [-81, -42]] : [[-86, -61], [-80, -59], [-80, -51], [-81, -42]], name: '平田の番の列', column: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 8 }], facing: -Math.PI / 2, behind: 5 },
  // 木戸の前でも、本人が選んだ視点を共通の肩越しカメラへ任せる。
  // 今の持ち場を優先する。城の馬印や済んだ俵へ案内を戻さない。
  guideMarker(rt) {
    const F = rt.flags;
    // 片方の持ち場が退いたら、空の木戸より残る味方の列へ案内する。
    if (F.step === 1 && F.joinGroup && (gone(F.guard) || F.dropped && gone(F.hirata))) {
      const at = this.spearAt(F.joinGroup);
      if (at && !rt.army.wallBetween(rt.player.u.pos, -1, at)) return 'join';
      if (F.routeAt) return 'route';
    }
    // 敵の赤い印は道案内の対象外。木戸か味方への案内を保ち、残敵は札で知らせる。
    // 木戸へ着いたら、孤立した者には壁を挟まない味方の列を示す。
    if (F.joinGroup && F.routeAt === GATE && Math.hypot(rt.player.u.pos.x - GATE.x, rt.player.u.pos.z - GATE.z) < 10) {
      const at = this.spearAt(F.joinGroup);
      if (at && !rt.army.wallBetween(rt.player.u.pos, -1, at)) return 'join';
    }
    // 大村への回り道では曲がり角を先に示す。南で戦う味方へ印を戻すと、
    // 「北へ進め」の札と逆向きになり、柵の南で足踏みを続けてしまう。
    if (F.step === 2 && F.routeAt && (F.routeIndex || 0) < 4) return 'route';
    // 坂の口まで進んだら、柵を挟まない生きた味方の列へ合流する。
    if (F.step === 2 && F.joinGroup && !F.foes.every(gone)) {
      const at = this.spearAt(F.joinGroup);
      if (at && !rt.army.wallBetween(rt.player.u.pos, -1, at)) return 'join';
    }
    if (F.routeAt) return 'route';
    if (F.roadTurn >= 0) return 'road-turn';
    if (F.step === 2 && F.foes.every(gone)) return 'omura';
    if (F.joinGroup) return 'join';
    return F.step === 2 ? 'omura' : F.dropped ? 'hirata' : 'road';
  },
  // 曲がり角は既存の小旗と矢印で示す。足元から空まで伸びる投影の実線は描かない。
  // 通る角・兵の進路・到着の判定は保つ。
  routeGoalRadius: .8,
  // 片方の組が退いた後も、案内・受ける場所・自動操作で同じ生きた列を目指す。
  regroupAt(rt) {
    const F = rt.flags;
    // 槍組が退いても、残る鉄砲組・大将の手へ合流する。空の槍列へ戻さない。
    if (F.step === 2 && !this.omuraGuard(rt)) {
      const group = this.omuraSupport(rt), at = group && this.spearAt(group);
      return at && !rt.army.wallBetween(rt.player.u.pos, -1, at) ? at : F.routeAt || OMURA;
    }
    if (F.step !== 1) return null;
    const group = gone(F.guard) && !gone(F.hirata) ? F.hirata
      : F.dropped && gone(F.hirata) && !gone(F.guard) ? F.guard : null;
    if (!group) return null;
    const at = this.spearAt(group);
    return at && !rt.army.wallBetween(rt.player.u.pos, -1, at) ? at : F.routeAt || GATE;
  },
  // 西の組が退いた時は、平田から退く同じ兵が大村の先手を務める。
  omuraGuard(rt) {
    const F = rt.flags;
    return !gone(F.guard) && this.spearAt(F.guard) ? F.guard
      : !gone(F.hirata) && this.spearAt(F.hirata) ? F.hirata : null;
  },
  omuraSupport(rt) {
    const F = rt.flags;
    return this.omuraGuard(rt) || (!gone(F.hgun) && this.spearAt(F.hgun) ? F.hgun
      : !gone(F.hide) && !F.hideRetired && this.spearAt(F.hide) ? F.hide : null);
  },
  // 生き残った列の中央に最も近い兵を指す。空いた整列位置へ印を残さない。
  mkCtx(rt) {
    const F = rt.flags;
    return F.mkCtx || (F.mkCtx = {
      look: { x: HIRATA.x + 8, z: HIRATA.z - 3 },
      spearAt: () => this.spearAt(F.guard),
      spearMark: (r) => r.marker('road', () => this.spearAt(F.guard), '西の槍組', { guideAlways: true }),
      // 城の二度目の出撃（miki/deshiro.js）
      // 俵の運び手が荷を下ろす蔵前を指す。六歩奥の建物寄りへ呼び込まない。
      castle: MIKI, gate: GATE, store: { x: HIRATA.x, z: HIRATA.z + 10 }, sallyFrom: { x: 24, z: -14 }, sallyPath: SALLY_PATH, bessho: BESSHO, gone, flee: (g) => flee(g, 1, 0.4),
      rally: () => {
        // 大村への古い曲がり角を、平田へ戻る案内へ持ち越さない。
        F.routeAt = null; F.joinGroup = null; F.withdrawGuide = false; F.roadTurn = -1;
        // 11/28 10:30 クラウド 三木の持ち主（K582・act bot 341秒 sally2：秀吉の手の侍が塀を挟んで二十秒止まった）：
        //   秀吉の手の行き先（木戸の四歩東・十二歩南）は平田の柵の輪の内（中心から九歩）で、西から回ると柵に阻まれた。
        //   木戸の東の外（輪の外・中心から二十二歩）へ移し、木戸の前を通って行く。
        // 1/02 06:50 UTC クラウド 三木の一時間の持ち主（act bot --mobile 描かず 0633・0638 の二本とも：sally2〜kiga で「羽柴の鉄砲組」9人が path のまま
        //   (-77,-48) で百四十〜二百秒止まった）：行き先（木戸の八歩東・六歩南 (-72,-50)）に縦に並ぶ横列の南の半分が平田の柵の輪の内（中心から十三m）に入り、
        //   着いた数（六割）に届かず onArrive が起きなかった。行き先を木戸の八歩東・四歩北 (-72,-40) へ（列の全部が輪の外・秀吉の手 (-66,-45) と重ならない・?k0102hg=0 で前）
        for (const [g, dx, dz] of [[F.guard, 0, -4], [F.hirata, -8, -2], [F.hgun, 8, K0102HG ? 4 : -6], [F.hide, 14, -1]]) {
          if (gone(g)) continue;
          g.noRout = false; g.order = 'path'; g.march = true; g.dest = null; g.formation = 'line';
          g.path = [[-80, -84], [-94, -78], [-100, -64], [-94, -50], ...(g === F.hide ? [[GATE.x - 4, GATE.z + 1], [GATE.x + 6, GATE.z + 1]] : []), [GATE.x + dx, GATE.z + dz]]; g.pathIdx = 0;
          g.onArrive = (q) => { q.order = 'hold'; q.march = false; q.facing = Math.PI / 2; q.onArrive = null; q.seekRange = 30; q.aggro = 14; };
        }
      },
    });
  },
  spearAt(g) {
    // 倒れた直後や後送中の兵を、合流できる戦列の代わりにしない。
    let x = 0, z = 0, n = 0;
    for (const u of g.units) {
      if (!mikiFighting(u)) continue;
      x += u.pos.x; z += u.pos.z; n++;
    }
    if (!n) return null;
    x /= n; z /= n;
    // 12/28 10:55 UTC クラウド 三木の一時間の持ち主（act bot --mobile 描かず 1049 の「行けず：82秒 味方の槍組（歩けない地面）」(-89,-36)）：
    //   真ん中に一番近い兵が柵の際・歩けない地面に立つと、道しるべのピンが寄れない所に立った。歩ける所に立つ兵を先に選び、
    //   居ない時だけ今まで通り（田野の tanoNearestFoe と同じ手・組の動きと数は同じ・?k1228sa=0 で前）
    let soldier = null, best = Infinity, any = null, anyBest = Infinity;
    const w = K1228SA ? mikiLive?.world : null;
    for (const u of g.units) {
      if (!mikiFighting(u)) continue;
      const d = (u.pos.x - x) ** 2 + (u.pos.z - z) ** 2;
      if (d < anyBest) { any = u; anyBest = d; }
      if (d < best && (!w || w.walkable?.(u.pos.x, u.pos.z) !== false)) { soldier = u; best = d; }
    }
    return (soldier || any).pos;
  },
  // 11/2 oda_bot_1102：win_1101 の刃の守り三つ（一太刀の倍・刃の後の間・同時に二人まで）がこの戦だけ抜けていた。
  //   bot（アクション好き）が大村の乱戦で続けての刃に倒れて負けた。敵の数・強さは変えない
  // 11/19 クラウド kaito2（act bot『ちょっと簡単すぎる』：七分で33人斬って受けた傷40）：城から出た小勢と物見の一太刀を 0.45→0.6 に（数は変えない）
  cutFloor: 0.8,   // 11/19 クラウド kaito2：受ける傷の床0.8倍の決まり（K360⑦）に合わせる（前は 0.6・act bot『歯ごたえがない』）
  // 11/19 クラウド kaito2：戦ごとの刃の猶予（meleeGrace）は外し、共通の猶予にする（kaito『敵の手加減は外す』）
  playerRegen: 0.02,   // 戦っていない間（四秒当たらない間）は命が少しずつ戻る（有岡・伊賀と同じ）
  world: {
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物（MB係四）
    // 11/21 kaito2（司令塔・03 の見つけ）：playerAtkMax: 2 を外し、共通の四人に揃える（倒れは sideGuard の脇の味方で受ける）
    // この戦の景物だけを結合。壊れる柵の窓口と近い形は保つ。
    compactScenery: true,
    mergeStaticBatches: true,
    // 城域と東の付城を地面の内に収める。共通地形の頂点数は増やさない。
    seed: 15799, groundHalf: 780, moveLim: 750, time: 'night', nightLift: 3.3, nightFill: .48, fogFar: 420,
    // 夜明け前：東の空の下だけが白み、天頂はまだ紺。月でなく東の低い薄明かりから照らす（真夜中の空に見えていた。10/28）
    nightLight: { sky: 0x2c3650, top: 0x101a30, glow: 0x9a7a86, glowK: 0.42, sunPos: [130, 30, -40], vis: 240, sun: 0xc9b4a4, hemiGround: 0x2a2620 },   // 白み始めの空で、奥の付城の井楼と篝火の並びまで見通す（10/28）
    // 既存の丸い炎を使い、門前に三角の札のような火を立てない。
    roundedFire: true,
    // 松明の暖色を粗い地形の頂点から広げず、火の届く足元だけへ描く。
    smoothGroundFire: true,
    // 指物で敵の胴と穂先を覆わない。隊旗・名のある兵・自分の組の旗は残す。
    ordinaryFlagStride: 3,
    // 胴や骨の縮尺を刺さった矢へ重ねず、動いた後も実寸を保ち、長い棒にしない。
    lifeSizePinnedArrows: true, pinnedArrowAxisScale: true,
    unitNightScale: .4, // 月光の明るさは保ち、兵の縁だけ青白く光る補光を弱める。
    // 描かれた斜面と足・視点の高さをそろえる。播磨の低い丘陵に留める。
    terrainTriangles: true, mountainScale: .58,
    // 近い視点へ切り替えた直後も、手前の四隅を実際に描く坂の上へ戻す。
    // 地面の裏から空を映さず、歩行の高さ・地形の面数は変えない。
    terrainContactView: true,
    // 携帯も足場と同じ格子で描く。粗い地面に木戸の裾や土塁・兵の足を埋めない。
    keepTerrainGrid: true,
    // 丸太組みを指定した三木の井楼だけ、垂直の四本柱と交互の横木を使う。
    // 高画質の共通部品の入口へ指定を渡し、ほかの戦の櫓は変えない。
    lookoutLogFrame: true,
    // 木戸の葺き板の下を閉じ、下から見た屋根に空の筋を残さない。
    gateRoofBacking: true,
    // 低画質の徒歩の脚を蹴り上げすぎず、列の全員が同じ姿で跳ねるのも避ける。
    strideLimit: .6, variedMarch: true,
    // 既存の六組の貸し具足と、前後列の腰・膝の踏ん張りを使う。戦う人数と強さは保つ。
    variedInfantry: true, variedLoanArmor: true, variedHeadgear: true, infantryWeight: true, contactDust: true,
    // 既存の足合わせと後列の構えを使い、坂で足を浮かせず、前列の頭越しに槍を送る。
    meleeGroundedFeet: true, rearSpearSupport: true,
    // 三木の川肩の乱戦だけ、笠と胴が重なる前に既存の押し合いで間を取る。
    meleeBodySpace: 1.15, allyPersonalSpace: 1.25,
    contactShadows: true, darkFootprints: true,
    // 広い地形の頂点間へ火の色を引き延ばさず、炎の近くの地肌だけを照らす。
    smoothGroundFire: true,
    // 携帯でも倒れた胴と落とした道具を川肩の坂へ合わせる。生きた兵の足場は変えない。
    terrainContactFalls: true, slopeContactFalls: true, slopeLitter: true,
    // 既存の杉の枝先を崩す。林の本数と毎コマの処理は増やさない。
    layeredNeedles: true, raggedNeedles: true,
    // 低画質の葉房を斜めに張り、細長い刃が立ち並ぶような輪郭を弱める。
    cedarBoughPitch: .65, cedarBoughWidth: 1.2,
    // 急な川岸に水平の丸い影を浮かせない。背後の警告と足音は既存のまま。
    noLowBlobShadows: true,
    // 四人の弓組から数十本の黒棒を増やさない。細い矢を未明の霧へなじませる。
    naturalArrowRain: true, arrowRainPerBow: 1,
    // 外れ矢を庭へ積み重ねない。飛ぶ矢と兵・木へ当たる矢は残す。
    noGroundArrows: true,
    // 槍も持ち主の可視状態で束ねる。別の写しを残すと、視界を空けた後に柄だけ浮く。
    attachedFarSpears: true,
    // 味方の矢は本人に当たらない。無害な斉射で槍組から退かせず、敵の矢だけ警告する。
    enemyArrowWarnings: true,
    // 肩越しの視線全体を検索する。避けるのは下の細い遮蔽範囲だけ。
    nearAllyFadeRadius: 4,
    // 岩の下縁を坂へ埋め、斜面をまたぐ黒い影の板を省く。根草も葉の束にする。
    groundedSlopeRocks: true, curvedRockTufts: true,
    // 根草の裏を黒い刃にせず、岩と葉を実際に描く坂へ据える。
    rockDrawGround: true, litRockTufts: true, rockBuriedRim: true,
    // 西の荷駄道・東北東の本陣から城域と東の付城まで。遠景の広さと遊べる端を分ける。
    playerBounds: { minX: -245, maxX: 720, minZ: -255, maxZ: 720 },
    playerBoundsAt: (rt) => rt.flags.step === 1 && !rt.flags.dropped && !rt.flags.ending && !rt.over ? CONVOY_BOUNDS : null,
    autumn: true, muddy: 0.08, paths: ROADS, patchyGround: true,
    // 10/31：道と刈田の土が茶の一色に見えた。播磨の刈田の土の写真（CC0・共用の土と入れ替えるだけで絵の数は同じ）。泥も同じ写真。
    groundPhoto: { dirt: 'paddy_soil', mudFromSoil: true, scale: 0.2, contrast: 1.3 },
    // 茶色の頂点色だけで野まで裸地にしない。道と刈田は土、ほかは枯れ草を混ぜる。
    // 既存の地表の絵の配分だけを変え、房や描画の回数は増やさない。
    grassMix: (x, z) => roadBlend(x, z) > .1 || fieldEdge(x, z) > 0 ? 0
      : .5 + .18 * Math.sin(x * .09) * Math.cos(z * .07),
    // 槍衾の段と密度は保ち、息と押し返しで手元が動く間だけ一人ずつずらす。
    livingSpearHedge: true,
    // 膝の折れる速さをばらし、横斬りの肩は倒れ切る時に坂へ寝かせる。
    // 寝た胴の厚みと、落ちた槍・指物の向きは保つ。
    fallPaceSpread: .35, settleSideFalls: true,
    groundedFalls: true, crumpledFlags: true,
    // 胴が地へ着く一度だけ具足を鳴らし、既存の粒の枠から低い土煙を出す。
    // 雨・水中では土煙を出さず、人数・攻撃の間・威力には触れない。
    contactFalls: true,
    // 秋の刈田。道・付城・川床には田を重ねない（区画は復元）。
    paddy: (x, z) => roadBlend(x, z) < .1 && fieldEdge(x, z) > 0 ? 1 : 0,
    tint: (x, z, h, c) => {
      if (roadBlend(x, z) > .1) c.setRGB(.46, .40, .30);
      else if (fieldBank(x, z) > 0) c.setRGB(.22, .20, .15);
      else if (fieldEdge(x, z) > 0) {
        const row = Math.abs(x / 1.2 - Math.round(x / 1.2)) < .07 ? .62 : 1;
        c.setRGB(.5 * row, .42 * row, .26 * row);
      } else {
        const n = Math.sin(x * .23) * Math.cos(z * .19) * .035;
        c.setRGB(.30 + n, .31 + n, .21);
      }
    },
    // 三木は膝より深い流れへ踏み込ませない。浅瀬の三十五センチは渡れる。
    // 移動・押し合い・浅瀬への迂回で同じ上限を使う。ほかの戦は従来のまま。
    height, moveWay: hirataWay, moveWayOnMountain: true, riverCross: true, wadeDepth: .45,
    blockedHint: (rt) => rt.player.u.pos.z > -35 ? '川は東の浅瀬を渡れ。平田は南の口へ回れ' : rt.flags.step === 2 ? '大村へは柵の外を西へ回れ。大村坂を登れ' : '南の道から西の槍組へ加われ。柵の口は南じゃ',
    streams: [{ pts: [[-230, -35], [-100, -35], [0, -28], [100, -22], [230, -35]], w: 6, depth: 1.2, surfaceDrop: 0.95, // 水面を下げる：岸と浅瀬の兵の胴が水に隠れ、首だけが水面に並んで見えた（10/29 撮り）
      fords: [{ x: 10, w: 9 }] }],
    clear: (x, z) => (x < 30 && z > -150 && z < 30) || castleBlend(x, z) > 0 || roadBlend(x, z) > 0 || peopleClear(x, z),
    fieldStage: 'stubble', trees: 360, tufts: 3600,
    treeDensity: (x, z) => castleBlend(x, z) > 0 || roadBlend(x, z) > 0 || peopleClear(x, z) ? 0 : x < 30 && z > -150 && z < 30 ? 0.12 : 1,
    groves: [{ x: -120, z: -110, r: 12, n: 16 }, { x: -38, z: -154, r: 12, n: 16 }],
    fleeOut: (x, z, team) => team === 1 && (x < -215 || x > 215),
  },
  prelude: false, // この戦の使番と下知で開戦を伝え、共通の待ちを重ねない。
  *setup(rt) {   // K112：段の間で一コマ返す（yield。battle.js finishBuild）
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); return s && !s.isStruct && !m && d > 0 ? d * k : d; }; }   // 刃の一太刀を def.cutFloor 倍に（この戦だけ）
    const W = rt.world, F = rt.flags;
    mikiGoalBoard(rt);
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの刈田・夜露・落ちた俵と槍（def.timeslip）
    yield 1; setCastleMask(W, MIKI_KURUWA.map(q => {
      const x = MIKI.x + q.dx, z = MIKI.z + q.dz, w = q.cw / 2, d = q.cd / 2;
      return [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]];
    }));
    // 三木城の曲輪に長屋・小屋・蔵と櫓の種類を、本の CG の密度で（兵を置いた後に縁へ並べる。castle_bldg.js）
    denseCamp(rt, { name: '三木城', year: 1579, kuruwa: MIKI_KURUWA.map((q, i) => {
      const x = MIKI.x + q.dx, z = MIKI.z + q.dz, w = q.cw / 2, d = q.cd / 2;
      return { id: i ? 'k' + i : 'hon', kind: i ? undefined : 'hon', poly: [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]] };
    }), paths: ROADS.map((pts) => ({ pts })) }, 0, 0, { cap: 60 });
    // パソコンも本文を読む高さを先に確保する。自動の高さでは
    // 縮められる本文が一行未満になり、出陣の釦だけの札になる。
    // 横持ちでは下の指定で画面の高さへ合わせ、出陣の釦は残す。
    yield 1; const root = rt.hud.root, layout = document.createElement('style');
    root.dataset.miki = '';
    layout.textContent = `
      /* 出陣待ちの最初の一枚でも、戦場の名札を題字の上に残さない。 */
      html body #hud[data-miki]:has(#intro:not([hidden])) :is(.field-names,#goal-sign,#markers,#h-prog) {
        visibility:hidden !important; pointer-events:none !important;
      }
      html body #hud[data-miki] #intro:has(#intro-go) > .card.card {
        display:flex; flex-direction:column; align-items:stretch; gap:8px;
        width:min(600px, calc(100vw - 32px)); height:min(620px, 72dvh); max-height:min(620px, 72dvh);
      }
      #hud[data-miki] #intro .intro-reading { display:block; flex:1 1 auto; min-height:0; box-sizing:border-box; width:100%; overflow-y:auto; touch-action:pan-y; overscroll-behavior:contain; padding-bottom:16px; scroll-padding-bottom:16px; }
      #hud[data-miki] #intro-go { flex-shrink:0; }
      #hud[data-miki] #intro .intro-people summary {
        box-sizing:border-box; min-height:44px; margin-top:8px; padding:10px 8px;
        color:var(--washi); font-size:max(15px, calc(15px * var(--text-scale, 1))); line-height:1.6;
        text-decoration:underline; cursor:pointer;
      }
      #hud[data-miki] #intro .intro-people summary:focus-visible {
        outline:3px solid var(--kin); outline-offset:-3px; box-shadow:0 0 0 2px #14120f;
      }
      #hud[data-miki] #intro .card .sides { letter-spacing:0; }
      /* 負傷の長い文でも列を押し広げず、残量と目盛りを墨の下地へ収める。 */
      html body #hud[data-miki] .bl #h-hp.hp {
        grid-template-columns:minmax(0,1fr) minmax(0,1fr) !important;
        width:min(264px,calc(100vw - 40px)); min-width:0; max-width:100%;
      }
      html body #hud[data-miki] .bl #h-hp.hp > * { min-width:0; max-width:100%; }
      html body #hud[data-miki] .bl #h-hp.hp em {
        font-size:max(16px,calc(16px * var(--text-scale,1))) !important;
        white-space:normal; word-break:normal; overflow-wrap:anywhere;
      }
      html body #hud[data-miki] .bl #h-hp.hp em small { font-size:inherit; white-space:normal; }
      html body #hud[data-miki] .bl #h-hp.hp em svg { width:18px; height:22px; }
      /* 任務の一行・ピンは稲生と同じ共通配置へ任せる。 */
      @media (orientation:landscape) and (max-height:500px) {
        html body #hud[data-miki] #intro:has(#intro-go) > .card.card {
          display:flex; flex-direction:column; align-items:stretch; gap:8px;
          width:min(680px, calc(100vw - 32px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)));
          height:calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
          max-height:calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important;
          padding:12px 16px;
        }
        #hud[data-miki] #intro .intro-reading { padding:4px 8px 16px; }
        #hud[data-miki] #intro .intro-reading .date { margin-bottom:4px; }
        #hud[data-miki] #intro .intro-reading .rule { margin:6px auto; }
      }`;
    yield 1; document.head.appendChild(layout);
    const dispose = W.dispose;
    W.dispose = function (...args) {
      layout.remove(); delete root.dataset.miki;
      return dispose.apply(this, args);
    };
    mikiScenery(W);
    // 使番は戦の支度後に作られる。着せ替えは生成後の一回だけ行う。
    F.horoCloths = [];
    rt.after(0, () => mikiHoro(rt));
    // 視点が馬上の胴へ入る時は、腰を濃く残す透かしでは前が見えない。
    // 三木だけ、体の中と本人までの視線を塞ぐ味方を描く間避ける。
    // 距離だけで脇の列まで消さず、坂の高低も含めて肩越しの細い範囲を調べる。
    // 共通の後処理で元へ戻り、探索の範囲と兵の当たりは変えない。
    const player = rt.player;
    // 遮ると判定された旗だけ、竿も含めて描く間避ける。
    // 半透明の白い四角を空に残さず、描画後は既存の仕組みで元へ戻す。
    player.fadeNearFlag = function (flag) { this.hideNearFlag(flag); };
    player.nearAllyVisit = (u) => {
      const cam = player.nearAllyCam;
      if (!cam || u === player.u || !u.alive || u.isStruct) return;
      const dx = u.pos.x - cam.position.x, dz = u.pos.z - cam.position.z;
      const inside = dx * dx + dz * dz <= (u.mounted ? 1.8 * 1.8 : 1.35 * 1.35) &&
        cam.position.y >= u.pos.y - .2 && cam.position.y <= u.pos.y + (u.mounted ? 4 : 2.4);
      // 敵は視点が体へ入った時だけ、骨の人・馬・武器も一緒に避ける。
      // 本人と視点の間を通るだけの敵は残し、打ち合う相手を消さない。
      if (u.team !== player.u.team && !inside) return;
      const p = player.u.pos, vx = p.x - cam.position.x, vz = p.z - cam.position.z;
      const vy = p.y + 1.4 - cam.position.y, lengthSq = vx * vx + vy * vy + vz * vz;
      // 馬の胴から騎手の頭までを一本の範囲で拾う。胴の中心だけでは、
      // 坂で見上げた騎手の胸と顔が視線の上へ外れてしまう。
      const horizontalSq = vx * vx + vz * vz;
      const along = horizontalSq > .01 ? Math.max(0, Math.min(1, (dx * vx + dz * vz) / horizontalSq)) : 0;
      const bodyY = Math.max(u.pos.y + (u.mounted ? .6 : .5),
        Math.min(u.pos.y + (u.mounted ? 3.6 : 1.8), cam.position.y + vy * along));
      const dy = bodyY - cam.position.y;
      const t = lengthSq > .01 ? (dx * vx + dy * vy + dz * vz) / lengthSq : -1;
      const acrossSq = (dx - vx * t) ** 2 + (dy - vy * t) ** 2 + (dz - vz * t) ** 2;
      if (!inside && !(t > 0 && t < .9 && acrossSq < (u.mounted ? 1.1 * 1.1 : .85 * .85))) return;
      // 12/19 F12（1.11 近づくと消える兵・三木の夜の開幕：本人の 1m 脇の味方の弓衆がカメラの 3m 前で視線を塞ぐとして丸ごと消え、開幕 8 秒で 22 コマ）：
      //   kaito 12/15「体ごと避けるのはカメラが体の中に入る近さだけ」に合わせ、?f12bnear=1 の時は味方は体の中（inside）の時だけ避ける。既定は切＝前の通り
      if (F12BNEAR && !inside && u.team === player.u.team) return;
      player.hideNearFlag(u.mesh); player.hideNearFlag(u.human?.root);
      player.hideNearFlag(u.horse); player.hideNearFlag(u.wpn);
    };
    W.terrain.material.userData.camNearSolid = true;
    // この戦は柵の外の木戸を守る。柵の内から突く共通の手ほどきは出さない。
    F.hintFence = true;
    // 「護衛を退けよ」「城兵を退けよ」は敵を押し返す下知。味方の退却音にしない。
    // 道案内が書き替わっても、直前の合図は任務札に三十秒残す。
    rt.signalCue = (o) => {
      if (o.kind !== 'main') return;
      o.cue = F.mikiCue || ''; o.cueT = F.mikiCueT ?? -99;
    };
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 敵の一隊が崩れた時の共通の声も、最後の寄せ手が退いた後は追撃を命じない。
    const say = rt.say;
    rt.say = function (who, text, ...args) {
      if (who === '羽柴秀吉' && F.step === 2 && !F.ending && F.foes.every(gone) &&
        /ひと押し|続こう|声を合わせて進め/.test(text)) {
        text = '深追いはするな。大村坂の持ち場で列を固めよ';
      }
      return say.call(this, who, text, ...args);
    };
    // 矢の危険も共通の印へ任せ、任務と別の指図の字幕を足さない。
    // 今の道しるべだけを遠くにも出す。ほかの名札は二十四歩以内で見せる。
    const marker = rt.marker;
    rt.marker = function (...args) {
      marker.apply(this, args);
      const m = this.markers[this.markers.length - 1], pos = m.pos;
      m.pos = () => {
        const q = pos();
        return q && (m.id === miki.guideMarker(rt) ||
          Math.hypot(q.x - rt.player.u.pos.x, q.z - rt.player.u.pos.z) <= 24) ? q : null;
      };
    };
    // 共通の接地影は月明かりでも残す。坂への傾きと馬の長さは共通部品に任せる。
    yield 1; if (rt.army.blobMat) {
      // 高画質の共通接地影は既に横半径 0.35m。補助の円板も同じ大きさへ収める。
      rt.army.blobGeo.scale(.35 / .45, 1, .35 / .45);
      const mat = rt.army.blobMat;
      mat.color.setHex(0x302b23); mat.opacity = .3;
      mat.customProgramCacheKey = () => 'miki-contact';
      mat.onBeforeCompile = sh => {
        sh.vertexShader = 'varying vec2 vMikiContact;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMikiContact = uv;');
        sh.fragmentShader = 'varying vec2 vMikiContact;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= 1.0 - smoothstep(0.15, 0.5, length(vMikiContact - 0.5));');
      };
      mat.needsUpdate = true;
    }
    // 三木の夜だけ、既存の半球光の下側にも中立色の照り返しを回す。
    // 青い輪郭光で沈む縅の赤・茶を見せ、朝には既存の明るさへ戻す。
    const prepareNight = W.prepareNight;
    yield 1; const clothFill = new THREE.Color(0xaaa18c), dawnSky = new THREE.Color(0x8e7c66);
    const lookOf = W.lookOf;
    W.lookOf = function (key) {
      const look = lookOf.call(this, key);
      if (key === 'night') {
        look.sun.lerp(clothFill, .28);
        look.hemiSky.lerp(clothFill, .22);
        // 10/31：空の青い返り（半球光）が東の薄明かりの三倍あり、兵の胴・着物・笠が同じ青灰の一色に潰れた。
        //   空の返りを白み始めの灰茶へ寄せて二割弱め、東の低い光を強める（受光面と陰の差で胴と着物を分ける。光の数は同じ）。
        look.hemiSky.lerp(dawnSky, .45); look.hemiI *= .9; look.sunI *= 2.2;
        // 10/31：夜の仕上げ（色を二割抜き、陰を青く）で胴・陣笠の朱と茶が灰になっていた。三木の夜明けだけ色を残し、陰の青みを弱め、少し明るく。
        const g = look.grade = copyGrade(gradeOf('night'));
        g.saturation = .93; g.exposure = 1.4; g.shadow.set(.96, .98, 1.01); g.light.set(1.01, 1.0, .98);
      } else if (key === 'morning') {
        // 11/7 miki_re（critic 二2・九7）：未明から四分ほどの戦。真昼の白い空にせず、日の出すぐの低い光と朝靄のまま
        look.sky.lerp(dawnSky, .35); look.fog.lerp(dawnSky, .3); look.top.lerp(dawnSky, .25);
        look.sunI *= .75; look.hemiI *= .85; look.vis = Math.min(look.vis, 360); look.cloud *= .6;
      }
      return look;
    };
    yield 1; W.applyLook(W.lookOf(W.timeKey));
    // 10/31：夜の兵の面の補光（共通の下限 0.36）は、夜の増感と重なって三木の夜明けでは兵の胴・着物・笠を同じ青灰に
    //   塗り潰していた（補光を切ると黒漆と茶の布が分かれる）。三木の戦の間だけ半分に弱め、代わりに東の低い光を強める。
    //   ほかの戦（rt が今の戦でない時）は元の値のまま。入れ物と光の数は増やさない。
    mikiNightFill();
    W.mikiDawnFill = .5;
    W.prepareNight = function () {
      const night = prepareNight.call(this);
      this.nightFill.intensity += .04 * night; // 10/31 布色の補光が強すぎて兵が灰色に平らだった。東の薄明かりの陰影を残す
      this.nightFill.color.lerp(clothFill, .65 * night);
      this.nightFill.groundColor.lerp(clothFill, .35 * night);
      return night;
    };
    // 別所の家名が共通の表にないため、この戦の呼び声だけ名を補う。
    const soldierCall = rt.soldierCall;
    rt.soldierCall = (key, pos, speaker, ...args) => soldierCall.call(rt, key, pos,
      speaker === '敵の兵' ? '別所の兵' : speaker, ...args);
    F.blockades = []; F.step = 0; F.taken = 0; F.massRetired = [false, false];
    F.bossName = '組頭'; F.nextSortie = 64; F.sortie = 0; F.routeAt = null;
    F.frontKills = [0, 0]; F.frontMerit = [false, false]; F.foeSpoken = 0;
    yield 1; yield* kCall(this, 'dressRoad', rt);
    yield 1; mikiHasa(rt);
    mikiHirataYard(rt);
    rt.marker('ford', { x: 10, z: -26 }, '浅瀬', { h: 1.5 });
    // 根拠のある出来事・推定の復元・遊びの補いを内部で分ける。画面には英字を出さない。
    F.hist = { siege: 'HIST_A', supplyBattle: 'HIST_A', taniDeath: 'HIST_A', honjinSite: 'HIST_A', hanbeiDeath: 'HIST_A', surrender: 'HIST_A',
      castleShape: 'HIST_B', honjinDitch: 'HIST_B', forts: 'HIST_B', roads: 'GAME_C',
      foodDays: 'GAME_C', moraleShock: 'GAME_C', blockadeRepair: 'GAME_C' };
    // 長い囲みで蓄えが減った状態を復元。九月十日の戦闘中には日を送らない。
    // 経過日と残る兵糧は復元の目安。長陣の重みを持たせ、今日だけで城を落とさない。
    yield 1; F.kakoi = makeKakoi({ day: 520, foodDays: 45, morale: 72 });
    advanceDay(F.kakoi, 30);
    const batch = makeSimpleBatch();
    // ---- 平田の付城（柵の囲い。口は南） ----
    yield 1; const hirataWalls = ringWall(rt, HIRATA.x, HIRATA.z, HIRATA.r, { gapAt: 0, gapW: 0.5, team: 0, hp: 1e9, name: '柵', segLen: 5 });
    yield 1; mikiFenceTorches(W, hirataWalls.map(wall => wall.seg));
    for (const s of hirataWalls) { s.noTarget = true; s.wall = true; }
    // 12/12 クラウド 三木の持ち主：番所・兵糧蔵の戸口は西の低い側（床から地面まで二m）で外へ出られなかった。東の高い側へ向け直す（形・材質の数は同じ）
    yield 1; mikiFortHut(W, HIRATA.x - 5, HIRATA.z - 4, 6, 4, Math.PI, { ita: true, batch, interior: { name: '平田の番所', kind: 'bansho', profile: 'miki', team: 0 } });
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 井楼は柵内の奥へ据え、門前の打ち合いと肩越しの視界から横木を離す。
    F.hirataTower = mikiLookout(rt, HIRATA.x + 8, HIRATA.z - 3, { logFrame: true, height: 8.8, boarded: true,
      fieldFrame: true, barkPosts: true, fieldDetail: true, fieldLashings: true,
      crossLashings: true, fieldBraces: true, mon: 'oda', team: 0 });
    // 10/29 採点：開戦の肩越しの視点の左を木戸の屋根と板がふさいだ。平田の口は屋根も扉板も無い冠木の口にして低くする。
    yield 1; rt.scene.add(mikiGate(W, HIRATA.x, HIRATA.z + HIRATA.r, 6, false));   // 屋根付きは瓦の反った屋根で寺の門に見えた（11/6 写真）。急ぎの付城は屋根の無い冠木の口
    for (const [x, z] of [[HIRATA.x - 6, HIRATA.z + 8], [HIRATA.x + 6, HIRATA.z + 8]]) rt.scene.add(nobori(W, x, z, 'oda', 6));
    // 主郭の土塁は付城をつなぐ土塁（高さ約1m）より高く厚くする（docs/battle_refs/miki.md）。
    for (const wall of hirataWalls) dorui(W, wall.seg, wall.nx, wall.nz, { h: 1.05, w: 2.8, capEnds: true, closeBack: true, batch });
    // 兵糧蔵は番所の脇の奥へ寄せ、持ち場の肩越しの右を板壁でふさがない（10/28 資料との差）。
    yield 1; mikiFortHut(W, HIRATA.x - 7, HIRATA.z, 5, 4, Math.PI, { ita: true, batch, interior: { name: '平田の兵糧蔵', kind: 'kura', profile: 'miki', team: 0 } });
    // 11/22 10:40 クラウド 三木の持ち主（K582・act bot --mobile 3本に1本：番所の東の壁と陣幕の西の幕の間が一m しか無く、村の兵が挟まり百五十秒から終わりまで止まった）：
    //   陣幕を幅六→五m にし、西の幕だけを一m 東へ（番所との間を二m）。東の幕は元の所のまま
    //   （10:50 東へ半m 出した時、櫓の下 (-74,-69) から口へ戻る羽柴の足軽が東の幕の角に当たり二十秒止まった）
    rt.scene.add(jinmaku(W, HIRATA.x + 2.5, HIRATA.z - 5, 5, 5, 3, { mon: 'oda' }));
    // 俵は mikiHirataYard の蔵脇の一山だけ。南の木戸寄りへ重ねて積まない。
    yield 1; yield* siegeApproachK(rt, SHIYORI, batch, true);
    // 東・南・西の付城も柵と土塁・南の木戸・番所と兵糧蔵・井楼を備える。
    yield 1; for (const q of MIKI_FORTS) {
      yield 1; if (unseen(q.x, q.z)) continue;
      yield 1; const walls = ringWall(rt, q.x, q.z, q.r, { gapAt: 0, gapW: .65, team: 0, hp: 1e9, name: '付城の柵', segLen: 5, meshOpt: { batch } });
      yield 1; mikiFenceTorches(W, walls.map(wall => wall.seg));
      for (const wall of walls) {
        wall.noTarget = true; wall.wall = true;
        dorui(W, wall.seg, wall.nx, wall.nz, { h: .8, w: 2, capEnds: true, closeBack: true, batch });
      }
      rt.scene.add(mikiGate(W, q.x, q.z + q.r, 7));
      mikiFortHut(W, q.x - 6, q.z, 6, 4, 0, { ita: true, batch, interior: { name: '付城の番所', kind: 'bansho', profile: 'miki', team: 0 } });
      mikiFortHut(W, q.x + 6, q.z + 2, 5, 4, 0, { ita: true, batch, interior: { name: '付城の兵糧蔵', kind: 'kura', profile: 'miki', team: 0 } });
      rt.scene.add(jinmaku(W, q.x, q.z - 3, 5, 5, 3, { mon: 'oda' }));
      monomi(rt, q.x + 6, q.z - 6, { logFrame: true, height: 8.8, boarded: true, mon: 'oda', team: 0 });
      rt.scene.add(tawara(W, q.x - 6, q.z + 3, 0, 4));
      rt.scene.add(nobori(W, q.x - 4, q.z + 7, 'oda', 6));
      // 平田の木戸の外から川越しに北を向くと正面の奥に入る付城（-100, 90）：高い板張りの井楼と南の口の篝火・大きな幟で、
      // 霧の奥でも塀と櫓の姿を読ませる（10/28 採点「付城は小さく暗い」。光源は足さない・当たりなし）。
      if (q.x < 0 && q.z > 50) {
        yield 1; rt.scene.add(yagura(W, q.x - 3, q.z - 2, { logFrame: true, kind: 'ro', height: 7.5, boarded: true, ...(K1212Y ? { team: 0 } : {}) }));
        for (const [x, z] of [[q.x - 9, q.z + q.r + 1], [q.x + 9, q.z + q.r + 1], [q.x + 12, q.z + 6]]) rt.scene.add(nobori(W, x, z, 'oda', 8));
        for (const [x, z, h, sz] of [[-4, q.r + 2, .15, 1.2], [4, q.r + 2, .15, 1.2], [-q.r + 2, 4, .15, .9], [q.r - 2, 4, .15, .9], [-3, -2, 6.8, .8]])
          W.addFire(q.x + x, q.z + z, { h, size: sz, nightOnly: true, smoke: false });
      }
    }
    // 平場の縁。道と戸口への枝道は全幅を開け、土塁・柵・当たりを同じ線へ置く。
    yield 1; for (const q of MIKI_KURUWA) {
      yield 1; const x = MIKI.x + q.dx, z = MIKI.z + q.dz, far = unseen(x, z);
      // 本丸・二の丸は瓦葺き礎石建物と瓦の出土に合わせる。建物の姿・位置は復元。
      // https://www.city.miki.lg.jp/site/mikirekishishiryokan/13387.html
      // 主殿も短辺を屋根の勾配に使う。外周寸法と南の城道は保ち、棟を東西へ通す。
      // 長手の板戸と柱立ちの庇を南へ向ける。外形と建具の位置は推定。
      const high = true;
      if (!far) mikiHut(W, x, z, high ? q.d : q.w, high ? q.w : q.d, high ? -Math.PI / 2 : 0, { ita: true,
        nagayaDoors: high, eaveGallery: high,
        tileRoof: q === MIKI_JO.honmaru || q === MIKI_JO.ninomaru, batch, interior: { name: `${q.name}の主殿`, kind: 'goten', profile: 'miki', team: 1 } });
      const pts = [[x-q.cw/2,z-q.cd/2],[x+q.cw/2,z-q.cd/2],[x+q.cw/2,z+q.cd/2],[x-q.cw/2,z+q.cd/2]];
      const south = [];   // K666：南の辺（門の辺）に建てた塀の区画の x の範囲
      for (let i = 0; i < 4; i++) {
        const a = pts[i], b = pts[(i+1)%4], n = Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12);
        for (let j = 0; j < n; j++) {
          const seg = [a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,a[0]+(b[0]-a[0])*(j+1)/n,a[1]+(b[1]-a[1])*(j+1)/n];
          if (crossesRoad(seg) || unseen((seg[0]+seg[2])/2, (seg[1]+seg[3])/2)) continue;
          const len = Math.hypot(seg[2]-seg[0], seg[3]-seg[1]);
          const nx = -(seg[3]-seg[1])/len, nz = (seg[2]-seg[0])/len;
          dorui(W, seg, nx, nz, { h: .8, w: 2, capEnds: true, closeBack: true, batch });
          // 北・東と南の門の脇は狭間のある板塀。ほかは丸太柵を残して土の城の姿にする。
          if (i === 2) south.push([Math.min(seg[0], seg[2]), Math.max(seg[0], seg[2])]);
          const board = i < 2 || (i === 2 && Math.abs((seg[0]+seg[2])/2-x-7) < 26);
          const wallH = board ? 2.6 : 2.1;
          // 板塀は笠板を掛けて杭の尖りを収める。柵の形と当たりは保つ。
          for (const wall of wallLine(rt, [[seg[0],seg[1]],[seg[2],seg[3]]], { team: 1, hp: 1e9, name: board ? '曲輪の板塀' : '曲輪の柵', h: wallH, segLen: 12, mesh: board ? castleBoardFence : palisade, meshOpt: { h: wallH, boardCap: board && true, batch, noKnots: MEM_TIGHT, simplePost: MEM_TIGHT, tieStep: MEM_TIGHT ? 3 : 1, tieEdgeStep: MEM_TIGHT ? 2 : 1, boardW: MEM_TIGHT ? .42 : 0 } })) { wall.noTarget = true; wall.wall = true; }
        }
      }
      if (far) continue;
      rt.scene.add(mikiGate(W, x + 7, z + q.cd/2, 7));
      // K666（kaito 11/25「城とか砦系はこういう隙間がないか全部チェック」）：道の 8.7m 内の区画を丸ごと外したので、門の両脇が十数m 空き、
      //   門が平場に独りで立っていた。門の柱から両脇の塀の端まで、同じ土塁と板塀を延ばす（道は門を通る。ほかの道を横切る所は延ばさない）。
      //   当たりは本人だけ（兵の通り道と段の運びは今までどおり）
      for (const sd of [-1, 1]) {
        const g0 = x + 7 + sd * 3.75, zz = z + q.cd/2, edge = x + sd * q.cw / 2;
        const ends = south.map(([a, b]) => sd < 0 ? b : a).filter((e) => sd * (e - g0) > 0.3);
        const e = ends.length ? (sd < 0 ? Math.max(...ends) : Math.min(...ends)) : edge;
        // 十二m ほどの区画に分け、ほかの道が横切る区画だけ空ける（前は辺の東が六十m あまり丸ごと空いていた＝二の丸）
        const n = Math.max(1, Math.ceil(Math.abs(e - g0) / 12));
        for (let j = 0; j < n; j++) {
          const p0 = g0 + (e - g0) * j / n, p1 = g0 + (e - g0) * (j + 1) / n;
          if (Math.abs(p1 - p0) < 0.3) continue;
          const seg = sd < 0 ? [p0, zz, p1, zz] : [p1, zz, p0, zz];   // 南の辺の区画と同じ向き（-x）。土塁は内（-z）へ
          if (ROADS.some((r) => r.some((pt, k) => k > 0 && segCross(seg, [r[k-1][0], r[k-1][1], pt[0], pt[1]])))) continue;
          dorui(W, seg, 0, -1, { h: .8, w: 2, capEnds: true, closeBack: true, batch });
          const m = yield* castleBoardFenceK(W, seg, { h: 2.6, boardCap: true, batch, noKnots: MEM_TIGHT, simplePost: MEM_TIGHT, boardW: MEM_TIGHT ? .42 : 0 });
          if (m && !m.isBatchedPart) rt.scene.add(m);
          Object.assign(solidSeg(seg[0], seg[1], seg[2], seg[3], .35), { yTop: W.heightAt((p0 + p1) / 2, zz) + 3.4, playerOnly: true });
        }
      }
      monomi(rt, x - q.cw/2 + 15, z - q.cd/2 + 4, { logFrame: true, height: q === MIKI_JO.honmaru ? 10 : 8.8, boarded: false, mon: BESSHO_MON, team: 1 });
      mikiHut(W, x + q.cw/2 - 15, z - q.cd/2 + 15, 6, 4, 0, { ita: true, batch, interior: { name: `${q.name}の番所`, kind: 'bansho', profile: 'miki', team: 1 } });
      mikiHut(W, x - q.cw/2 + 16, z + q.cd/2 - 15, 7, 4, 0, { ita: true, batch, interior: { name: `${q.name}の控え小屋`, kind: 'nagaya', profile: 'miki', team: 1 } });
      yield 1; yield* mikiResidencesK(rt, q, batch);
    }
    // 11/18 クラウド35（K365 城の見た目）：付城の陣から、夜の三木城の曲輪の火が一つも見えず、囲んだ城が黒い台地だけだった（干殺しの籠城の夜）。
    //   各曲輪の門の脇と四隅に、遠くでも見える小さな橙の火の点を置く（props.js の farFireDots・光源は増やさない）
    yield 1; { const fp = [];
      for (const q of MIKI_KURUWA) { yield 1; const x = MIKI.x + q.dx, z = MIKI.z + q.dz; for (const [px, pz] of [[x + 3, z + q.cd / 2 - 2], [x + 11, z + q.cd / 2 - 2], [x - q.cw / 2 + 3, z - q.cd / 2 + 3], [x + q.cw / 2 - 3, z - q.cd / 2 + 3], [x - q.cw / 2 + 3, z + q.cd / 2 - 3], [x + q.cw / 2 - 3, z + q.cd / 2 - 3]]) fp.push([px, W.heightAt(px, pz) + 1.6, pz]); }
      rt.scene.add(farFireDots(fp)); }
    // かんかん井戸。径約３．６の井桁を共通形で作る。深さは歩行地形へ穴を開けず暗い水面で表す。
    const wx = MIKI.x + MIKI_JO.honmaru.dx - 11, wz = MIKI.z + MIKI_JO.honmaru.dz, wy = W.heightAt(wx, wz);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, .75, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0x746b56, side: THREE.DoubleSide }));
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    rim.position.set(wx, wy + .375, wz);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.65, 12), new THREE.MeshLambertMaterial({ color: 0x171d17 }));
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    water.rotation.x = -Math.PI/2; yield 1; water.position.set(wx, wy + .04, wz);
    rt.scene.add(rim, water); solidCircle(wx, wz, 1.85);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    for (const [x, z] of [[MIKI.x + MIKI_JO.honmaru.dx - 8, MIKI.z + MIKI_JO.honmaru.dz + 20], [MIKI.x + MIKI_JO.honmaru.dx + 8, MIKI.z + MIKI_JO.honmaru.dz + 20]]) rt.scene.add(nobori(W, x, z, BESSHO_MON, 7));
    // 城の守りと寄せ手の囲みを分ける。台地の外を付城と柵で一周する。
    // 城下（町屋）と、付城をつなぐ土塁・木柵の遮断線（兵糧の道を断つ網。付城は城下まで遠巻きに囲む）
    yield 1; rt.scene.add(village(W, PEOPLE_TOWN.x, PEOPLE_TOWN.z, { n: MIKI_JO.jokamachi.n, r: MIKI_JO.jokamachi.r, rot: 0.1, fields: 5, bamboo: 0, smoke: 0, seed: 1579 }));
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; rt.scene.add(village(W, PEOPLE_VILLAGE.x, PEOPLE_VILLAGE.z, { n: 3, r: 12, fields: 0, bamboo: 0, smoke: 0, seed: 157910, groundedHomes: true }));
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    const templeStart = SOLIDS.length;
    mikiHut(W, PEOPLE_TEMPLE.x, PEOPLE_TEMPLE.z, 6, 4, 0, { ita: true, batch, interior: { name: '城下の寺の本堂', kind: 'hondo', profile: 'miki', team: 1 } });
    for (let i = templeStart; i < SOLIDS.length; i++) SOLIDS[i].civilianSite = 'temple';
    const torchSegments = [];
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; for (let i = 0; i < TSUKESHIRO_CHAIN.length - 1; i++) {
      yield 1; let [ax, az] = TSUKESHIRO_CHAIN[i], [bx, bz] = TSUKESHIRO_CHAIN[i + 1];
      // 囲いの中心まで延びていた翼の柵は、周回路の外から始める。
      // 見える柵・土塁・当たりを一緒に置き直し、南だけが開く囲いは保つ。
      const span = Math.hypot(bx - ax, bz - az), apron = HIRATA.r + 11;
      if (ax === HIRATA.x && az === HIRATA.z) { ax += (bx - ax) / span * apron; az += (bz - az) / span * apron; }
      else if (bx === HIRATA.x && bz === HIRATA.z) { bx += (ax - bx) / span * apron; bz += (az - bz) / span * apron; }
      const len = Math.hypot(bx - ax, bz - az), nseg = Math.max(2, Math.round(len / 10));
      const nx = -(bz - az) / len, nz = (bx - ax) / len;
      for (let k = 0; k < nseg; k++) {
        const s0 = k / nseg, s1 = (k + 1) / nseg;
        const seg = [ax + (bx - ax) * s0, az + (bz - az) * s0, ax + (bx - ax) * s1, az + (bz - az) * s1];
        // 川を柵で横断しない。荷駄道にも道幅ぶんの口を残す。
        const mx = (seg[0] + seg[2]) / 2, mz = (seg[1] + seg[3]) / 2;
        // 11/6 fixc1901_miki：大村坂（決戦の場）を柵で二つに割らない。坂の上の別所勢が柵の向こうに残り、討てずに止まっていた
        if (unseen(mx, mz) || W.inWaterAt(mx, mz) || crossesRoad(seg) || Math.hypot(mx - OMURA.x, mz - OMURA.z) < OMURA.r + 14) continue;
        torchSegments.push(seg);
        for (const wall of wallLine(rt, [[seg[0], seg[1]], [seg[2], seg[3]]], { team: 0, hp: 180, name: '付城の柵', meshOpt: { mound: true, batch, noKnots: MEM_TIGHT, simplePost: MEM_TIGHT, tieStep: MEM_TIGHT ? 3 : 1, tieEdgeStep: MEM_TIGHT ? 2 : 1 } })) {
          wall.noTarget = true; wall.wall = true;
          const q = { wall, x: (wall.seg[0] + wall.seg[2]) / 2, z: (wall.seg[1] + wall.seg[3]) / 2, broken: false, damage: 0 }; F.blockades.push(q);
          const id = 'repair' + F.blockades.length;
          rt.addInteract(id, () => q.broken && !F.ending ? q : null, '付城の柵を直す', () => {
            if (!q.broken || F.ending || rt.over || !rt.player.u.alive) return;
            q.broken = false; q.damage = 0; wall.opened = false; wall.wall = true;
            if (wall.mesh) wall.mesh.visible = true;
            rt.bark('柵は直ったぞ。荷を城へ通すな');
          }, { r: 3, hold: 6 });
        }
        dorui(W, seg, nx, nz, { h: 0.5, w: 2, capEnds: true, closeBack: true, batch });
        // 11/6 fix61_miki（二3・battle_refs の二期）：付城の間は多重の土塁。柵の後ろ（城と逆の側）にもう一重の低い土塁を置く。
        //   道・平田の木戸・大村坂の口には置かない（持ち場の道を塞がない）。見た目だけで当たりは増やさない（人の背より低い）
        const away = Math.sign(nx * (mx - MIKI.x) + nz * (mz - MIKI.z)) || 1, off = 6 * away;
        const back = [seg[0] + nx * off, seg[1] + nz * off, seg[2] + nx * off, seg[3] + nz * off];
        const bmx = (back[0] + back[2]) / 2, bmz = (back[1] + back[3]) / 2;
        if (!crossesRoad(back) && !W.inWaterAt(bmx, bmz) && Math.hypot(bmx - GATE.x, bmz - GATE.z) > 16 &&
          Math.hypot(bmx - HIRATA.x, bmz - HIRATA.z) > HIRATA.r + 10) dorui(W, back, nx * away, nz * away, { h: 0.7, w: 2.4, capEnds: true, closeBack: true, batch });
      }
    }
    yield 1; outerFence(rt);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    mikiFenceTorches(W, torchSegments);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; yield* mikiFinishBatchK(rt, batch);
    // 近い破損だけ一枚の札で示す。区画ごとの札を増やさない。
    yield 1; rt.marker('repair', () => F.step === 1 && !F.ending && F.repairAt?.broken ? F.repairAt : null, '破れた柵', { h: 1.5 });
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    for (const [x, z] of TSUKESHIRO_CHAIN) if (!unseen(x, z)) rt.scene.add(nobori(W, x, z, 'oda', 7));
    // 11/4 jin（一2・AR3・AV7）：総大将の秀吉は平田の東の後ろの陣で床几に座り、馬廻（騎馬）と旗本に囲まれる。本人だけ突っ込ませない。
    yield 1; F.hide = yield* allyGroupK(rt, { fixed: true, fullStrength: true, name: '羽柴秀吉の手', anchor: { x: HIDE_SEAT.x, z: HIDE_SEAT.z }, facing: -Math.PI / 2, width: 6, aggro: 5, noRout: true },
      dress([{ type: 'busho', n: 1, o: { name: '羽柴秀吉', invuln: true, horse: true } }, { type: 'samurai', n: 16, o: { horse: true } }], ODA));   // 11/7 fix4_miki：駆けつけたのは騎馬（千余騎）。徒歩を混ぜず馬の速さで来る
    yield 1; F.hideU = F.hide.units[0]; F.hideU.allyOk = true;
    F.guard = yield* allyGroupK(rt, { fixed: true, fullStrength: true, name: '羽柴の槍組', anchor: { x: -42, z: -62 }, facing: -Math.PI / 2, formation: 'yari', aggro: 12 }, dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 24 }], ODA));
    yield 1; F.hgun = yield* allyGroupK(rt, { fixed: true, fullStrength: true, name: '羽柴の鉄砲組', anchor: { x: -24, z: -84 }, facing: -Math.PI / 2, formation: 'line', width: 6, aggro: 5 }, dress([{ type: 'samurai', n: 1 }, { type: 'gun', n: 12 }], ODA));
    F.hirata = yield* allyGroupK(rt, { fixed: true, fullStrength: true, name: '平田の付城の守り', anchor: { x: HIRATA.x, z: HIRATA.z + 4 }, facing: 0, formation: 'yari', aggro: 9 }, dress([{ type: 'samurai', n: 1, o: { name: '谷大膳' } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 14 }, { type: 'bow', n: 4 }], ODA));
    // 11/6 fixc1901_miki（二1・十一4）：谷大膳は平田の木戸で城兵と戦い、討たれる（播磨別所記）。目の前で討死を見せる
    yield 1; F.taniU = F.hirata.units.find(u => u.name === '谷大膳');
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    const n = RANKS[rt.G.rank].squad;
    if (n) rt.makeSquad({ x: -74, z: -48 }, -Math.PI / 2, [{ kind: 'spear', n }]);
    // 平井山は美嚢川の北東側。留守役を秀長と断定せず、護衛の備だけ置く。
    yield 1; F.honjin = yield* campK(rt, { ...HONJIN, compact: true, facing: Math.PI, team: 0, faction: 'oda', mon: 'kiri53', guard: 8, reserve: 0, runTo: { x: -28, z: -60 } });
    yield 1; const honjinBatch = makeSimpleBatch(), honjinSeen = !unseen(HONJIN.x, HONJIN.z);
    yield 1; if (honjinSeen) for (const wall of ringWall(rt, HONJIN.x, HONJIN.z, 20, { gapAt: 0, gapW: 0.7, team: 0, hp: 1e9, name: '本陣の柵', segLen: 8, meshOpt: { batch: honjinBatch } })) { yield 1; wall.noTarget = true; wall.wall = true; dorui(W, wall.seg, wall.nx, wall.nz, { h: .8, w: 2, capEnds: true, closeBack: true, batch: honjinBatch }); }
    mikiFinishBatch(rt, honjinBatch);
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 板葺きの控え小屋を陣幕の西へ収める。
    const honjinHouses = makeSimpleBatch();
    if (honjinSeen) mikiFortHut(W, HONJIN.x - 13.5, HONJIN.z - 5, 8, 5, 0, { ita: true, batch: honjinHouses, interior: { name: '平井山本陣の控え小屋', kind: 'nagaya', profile: 'miki', team: 0 } });
    yield 1; if (honjinSeen) mikiFortHut(W, HONJIN.x + 9, HONJIN.z - 7, 6, 4, 0, { ita: true, batch: honjinHouses, interior: { name: '平井山本陣の番所', kind: 'bansho', profile: 'miki', team: 0 } });
    yield* finalizeSimpleBatchK(rt, honjinHouses);
    if (honjinSeen) rt.scene.add(mikiGate(W, HONJIN.x, HONJIN.z + 20, 8));
    mikiCampStores(rt);
    mikiHarvest(rt);
    mikiRoadLitter(rt);
    yield 1; for (const q of FAR_FORTS) yield* mikiFarFortK(rt, q);
    yield 1; mikiSlopeFields(rt);
    mikiFireStands(rt);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; mikiKidoLight(rt, 0);
    // 円い柵の弦から、梯子の足と一歩手前まで離す。
    if (honjinSeen) {
      monomi(rt, HONJIN.x - 14, HONJIN.z + 10, { logFrame: true, height: 10, boarded: false, mon: 'oda', team: 0 });
      rt.scene.add(hyoro(W, HONJIN.x - 8, HONJIN.z + 8, 0), umatsunagi(W, HONJIN.x + 10, HONJIN.z + 8, 0, 8));
      rt.scene.add(hatazao(W, HONJIN.x + 11, HONJIN.z - 3, 0, 5, 'oda'),
        jindaiko(W, HONJIN.x + 6, HONJIN.z + 4, Math.PI / 2));
    }
    yield 1; F.ehon = yield* campK(rt, { x: MIKI.x + MIKI_JO.honmaru.dx + 22, z: MIKI.z + MIKI_JO.honmaru.dz + 18, facing: Math.PI, team: 1, faction: 'bessho', armor: 0x35382c, mon: BESSHO_MON, general: { name: '別所長治' }, guard: 8, reserve: 0, runTo: { x: MIKI.x + MIKI_JO.honmaru.dx, z: MIKI.z + MIKI_JO.honmaru.dz + 30 } });
    yield 1; F.ehon.general.allyOk = true;
    F.ehon.general._crouch = true;   // 11/4 jin（一2）：城主の長治は本丸の陣で床几に座る
    // 城内の本陣は出撃させない。城外への追撃・救援で陣幕の端へ全員が寄るのを防ぐ。
    yield 1; for (const g of [F.ehon.general.group, F.ehon.guard]) {
      g.noAI = true; g.stay = true; g.noRescue = true;
    }
    // 共通の陣は旗本を十五人より減らさない。遠い二つの陣だけ、組頭を残して八人に詰める（10/31 iPhone の記憶）。
    for (const c of [F.honjin, F.ehon]) { yield 1; const g = c.guard; let k = 0; for (const u of g.units) if (u !== g.leader && ++k > 7) rt.army.despawn(u); }
    // 開始時に全員を置く。段が変わっても同じ兵が歩き、損失を保つ。
    // 先手は荷より先に坂へ出ている。道の手前で槍列をそろえ、南の合流口へ向ける。
    yield 1; F.escort = yield* enemyGroupK(rt, { fixed: true, faction: 'mori', name: '荷駄の護衛', anchor: { x: -118, z: -58 }, facing: Math.atan2(16, 16), formation: 'yari', width: 8, aggro: 12, morale: 90, fleeDir: { x: -1, z: 0 } }, dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 28 }], MORI));
    yield 1; F.egun = yield* enemyGroupK(rt, { fixed: true, faction: 'mori', name: '荷駄を守る鉄砲組', anchor: { x: -174, z: -98 }, facing: Math.PI / 2, formation: 'line', width: 6, aggro: 8, fleeDir: { x: -1, z: 0 } }, dress([{ type: 'samurai', n: 1 }, { type: 'gun', n: 8 }], MORI));
    // 両名は『播磨別所記』の当日記事に見える。担当する組と声は遊びの復元。
    // 既存の侍一人ずつに名を付け、人数・体力・武器は増やさない。
    // 二十一人を七人ずつに分ける（10/31 iPhone の記憶：本物の兵を百五十人ほどに）。浅瀬で長い列の最後尾を待ち続けない。
    F.sallies = [0, 1, 2].map(i => {
      const g = enemyGroup(rt, { fixed: true, faction: 'bessho', name: '城から出た別所勢',
        anchor: { x: 18 + i * 6, z: -14 }, facing: -Math.PI / 2, formation: 'column', colW: 3,
        spacing: 1.1, roadColumn: true, arriveCount: 2, arriveRadius: 4, aggro: 12, fleeDir: { x: 1, z: 0.4 } },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 11 }], BESSHO));
      g.sortiePath = [[g.anchor.x, g.anchor.z], ...SALLY_PATH.map(pt => pt.slice())];
      g.sortieStarted = false;
      // 10/31 渡り切った城兵は、まず本人を目がけて寄せる（真ん中の組は近い敵から）。
      // 11/6 fixc1901_miki（九2・BQ）：木戸に着いた城兵は木戸の守り（本人・谷大膳）へ打ち掛かる。遠くで戦わない
      g.sortieArrive = q => { q.order = 'attack'; q.formation = 'yari'; q.march = false; q.onArrive = null; q.seekRange = Math.max(q.seekRange || 0, 40);
        q.focus = i === 1 && F.taniU?.alive ? F.taniU : rt.player.u.alive ? rt.player.u : null; };
      return g;
    });
    F.sally = F.sallies[0];
    // 11/6 fixc1901_miki（二1・三4）：別所吉親の手の甚太夫・三太夫は大村坂で秀吉に討たれた（播磨別所記）。二人とも大村の控えに置き、退かずに戦う
    yield 1; F.reserve = yield* enemyGroupK(rt, { fixed: true, faction: 'bessho', name: '大村の別所勢', anchor: { x: OMURA.x, z: OMURA.z }, facing: 0, formation: 'yari', aggro: 12, noRout: true, fleeDir: { x: (MIKI.x - OMURA.x) / Math.hypot(MIKI.x - OMURA.x, MIKI.z - OMURA.z), z: (MIKI.z - OMURA.z) / Math.hypot(MIKI.x - OMURA.x, MIKI.z - OMURA.z) } }, dress([{ type: 'samurai', n: 1, o: { name: '別所三太夫', horse: true } }, { type: 'samurai', n: 1, o: { name: '別所甚太夫', horse: true } }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 24 }, { type: 'bow', n: 4 }], BESSHO));
    // 自分で討つ目標の相手は、味方の攻撃で弱らせてもとどめを残す。
    yield 1; F.jint = F.reserve.units.find(u => u.name === '別所甚太夫');
    // 12/27 19:35 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1908 の位置の記録：甚太夫の命は 75＝本人 110 より低く、段5 は二十秒の床〔K1227DU〕で削りを止めているだけで
    //   床が解けた二〜三太刀で討てる＝打ち合いの中身が無い・K1497）：K1227JH＝名のある将の甚太夫の命を 75→150 に（床・止めは皆割合なのでそのまま・兵の数は同じ・?k1227jh=0 で前）
    //   12/27 20:55 重さの帳（budget.mjs gate）がクラウドの箱で測れず関所を通っていないので、既定は前のまま・?k1227jh=1 の時だけ（iMac で gate が通ったら既定へ）
    //   12/31 Kaito：命の数だけの直し（兵・形・描く物は同じ＝重さの帳に響かない）なので既定へ。関所の重さの帳（budget gate）で確かめる・?k1227jh=0 で前
    if (F.jint && !/[?&]k1227jh=0(&|$)/.test(globalThis.location?.search || '')) { F.jint.maxHp = Math.max(F.jint.maxHp, 150); F.jint.hp = F.jint.maxHp; }
    // 11/18 クラウド kaito2（④の歯ごたえ）：坂の上の別所勢の前に三太夫の先手を置く。懸かりの合図で本人の正面へ真っ先に打ち掛かる。
    // 味方の槍組が先に討ち尽くして、③〜⑤で本人の前に敵が0〜4人しかいなかった（docs/journey/miki.md）。④の目標の数には入れない。
    F.sakite = yield* enemyGroupK(rt, { fixed: true, faction: 'bessho', name: '三太夫の先手', anchor: { x: OMURA.x, z: OMURA.z + 7 }, facing: 0, formation: 'yari', aggro: 12, noRout: true, fleeDir: F.reserve.fleeDir }, dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 9 }], BESSHO));
    const finishCap = rt.army.heroFinishCap;
    rt.army.heroFinishCap = function (target, amount, source) {
      if (K1224JP && target === F.jint && source === rt.player.u && mikiFourLeft(F)) amount = Math.max(0, Math.min(amount, target.hp - target.maxHp * .6));
      // 12/24 11:30 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0938-2：④が済んだ二秒で本人が命六割の甚太夫を討ち、⑤「甚太夫を自分で討つ」が二秒で済んだ）：
      //   ⑤に入って十二秒は、本人の刃でも甚太夫の命を六割から刻に応じて下げる分までしか削らない（一騎打ちを十二秒より短くしない・強さ・数は同じ・?k1224du=0 で前）
      // 12/27 02 UTC クラウド 三木の一時間の持ち主（act bot --mobile 2210・2223・2343・2347・2354・0211 の六本とも段5「甚太夫を自分で討つ」が 12〜14秒＝十二秒の床で必ず止まり、
      //   bot の感想は六本とも「簡単すぎる・もっと強い奴と斬り合いたい」・K1497）：名のある将の一騎打ちの床を十二→二十秒に（甚太夫の強さ・兵の数・本人の刃は同じ・?k1227du=0 で前）
      if (K1224DU && target === F.jint && source === rt.player.u && !mikiFourLeft(F)) { const el = rt.t - (F.mk5At ?? rt.t), DU = K1227DU ? 20 : 12; if (el < DU) amount = Math.max(0, Math.min(amount, target.hp - target.maxHp * .6 * (1 - el / DU))); }
      if (target === F.jint && source === rt.player.u) F.jintByMe = (F.jintByMe || 0) + Math.max(0, Math.min(amount, target.hp));
      // 12/19 21 UTC クラウド 三木の一時間の持ち主（act bot --mobile 2046 の位置の記録：坂の上で待つ三太夫が③の 161〜176秒に味方の手で討たれ、④「三太夫の隊を討つ」が大将の居ないまま始まった）：
      //   懸かれの前は、味方の刀槍・弾で三太夫の命を六割より下げない（本人の刃・三太夫の強さ・兵の数は同じ・?k1219ao=0 で前）
      if (!K1219AO_OFF && !F.omuraGo && target?.name === '別所三太夫' && source !== rt.player.u && target.group === F.reserve) return Math.max(0, Math.min(amount, target.hp - target.maxHp * .6));
      // 12/19 21:55 UTC クラウド 三木の一時間の持ち主（act bot --mobile 2130 の位置の記録：③の 200〜376秒に坂の上の雑兵が秀吉の手・平野の西 3〜6 の刃で十六人討たれ、
      //   懸かれの時 別所勢 30→19 人＝④の相手が先に減っていた）：懸かれの前は、味方の刃・弾の大村の別所勢と先手への傷を四分の一に（斬り合いは見える。
      //   討つのは懸かれの後の本人と味方。兵の数・強さ・本人の刃は同じ・?k1219ao=0 で前）
      if (!K1219AO_OFF && !F.omuraGo && source && source !== rt.player.u && source.team === rt.player.u.team && (target?.group === F.reserve || target?.group === F.sakite)) amount *= .25;
      // 12/24 14:55 UTC クラウド 三木の一時間の持ち主（13:20 の行の［未］「④で本人の討は1・別所勢の多くは味方の槍組が討つ」）：
      //   ④（懸かれの後・⑤の前）は、本人の二十五m 内に居る別所勢と先手への味方の刃・弾の傷を四分の一に（斬り合いは見える。とどめは本人に回る。
      //   遠くの敵は今のまま討てるので④は止まらない・兵の数・強さ・本人の刃は同じ・?k1224me=0 で前）
      // 12/27 11 UTC クラウド 三木の一時間の持ち主（09:50 の行の【未】act bot --mobile 0935-3：④「三太夫の隊を討つ」で別所三太夫を本人の二十一m 先で味方が討ち、名のある将の本人の討が0）：
      //   K1227SD＝④（懸かれの後・⑤の前）の百二十秒までは、本人が五十m 内に居る間、味方の刃・弾・倒しで三太夫の命を一割五分より下げない（とどめは本人に回る。
      //   離れている時と百二十秒の後は今のまま討てるので④は止まらない・三太夫の強さ・兵の数・本人の刃は同じ・?k1227sd=0 で前）
      if (mikiSanHold(rt, F, target, source)) return Math.max(0, Math.min(amount, target.hp - target.maxHp * .15));
      if (K1224ME && F.omuraGo && !F.mk5Seen && source && source !== rt.player.u && source.team === rt.player.u.team && (target?.group === F.reserve || target?.group === F.sakite) && rt.player.u.alive) {
        const pu = rt.player.u, dx = target.pos.x - pu.pos.x, dz = target.pos.z - pu.pos.z;
        if (dx * dx + dz * dz < 625) amount *= .25;
      }
      // 12/24 05:00 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0341〜0407 の八本：段5「甚太夫を自分で討つ」が 0〜4秒で済む。0358-2 の位置の記録で、
      //   本人は③の坂の下（563秒・討22→26）で坂の持ち場の甚太夫を先に討ち、懸かれの五秒後に④⑤が一度に済んで段6 へ飛んだ）：懸かれの前は、本人の刃でも
      //   甚太夫の命を六割より下げない。④（三太夫の勢）が残る間も同じ（0451：④の七秒で本人が甚太夫を討ち⑤が0秒）。上の本人の傷の数え（jintByMe）より先に削る（⑤を本人の一騎打ちに残す・甚太夫の強さ・兵の数・味方の刃は同じ・?k1224jp=0 で前）
      if (target === F.jint && source !== rt.player.u && rt.player.u.alive && !mikiJintOpen(rt)) {
        // 11/21 クラウド 三木 持ち主（act bot 0417・0421：④の間に味方が甚太夫を命の一割五分まで削り、⑤「甚太夫を討つ」が 1秒・0秒で済んだ）：
        //   ④（三太夫の勢）が残る間は、味方の刀槍で甚太夫の命を六割より下げない。⑤は本人と甚太夫の一騎打ちになる（本人の与える傷・甚太夫の強さは変えない）
        return Math.max(0, Math.min(amount, target.hp - target.maxHp * (mikiFourLeft(F) ? .6 : .15)));
      }
      return finishCap.call(this, target, amount, source);
    };
    // 騎馬の衝突や失血は通常の傷の上限を通らない。とどめの直前でも本人を待つ。
    const kill = rt.army.kill;
    rt.army.kill = function (target, source) {
      if (!K1219AO_OFF && !F.omuraGo && target?.name === '別所三太夫' && target.alive && source !== rt.player.u && target.group === F.reserve && rt.player.u.alive && !F.ending) { target.hp = Math.max(1, target.hp); return; }
      if (K1224JP && mikiFourLeft(F) && target === F.jint && target.alive && !F.ending) { target.hp = Math.max(1, target.hp); return; }
      if (mikiSanHold(rt, F, target, source) && target.alive && !F.ending) { target.hp = Math.max(1, target.hp); return; }
      if (target === F.jint && target.alive && source !== rt.player.u && rt.player.u.alive && !F.ending && !mikiJintOpen(rt)) {
        target.hp = Math.max(1, target.hp);
        return;
      }
      return kill.call(this, target, source);
    };
    const disposeFinish = rt.dispose;
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    rt.dispose = function () {
      rt.army.heroFinishCap = finishCap;
      rt.army.kill = kill;
      return disposeFinish.call(this);
    };
    // 12/08 釣り合い②（任務の時間）：荷の歩みを 1.2→0.85。初めての人が柵の口を回って護衛へ着く前に、三百秒で荷が抜けて負けた
    yield 1; F.carts = yield* enemyGroupK(rt, { fixed: true, faction: 'bessho', name: '兵糧を担ぐ者', anchor: { x: -142, z: -74 }, facing: Math.PI / 2, formation: 'column', colW: 2, speed: 0.85, aggro: 0, civ: true, noRout: true, arriveNoncombat: true, fleeDir: { x: -1, z: 0 } }, [{ type: 'porter', n: 6, o: { flag: null } }]);
    for (const u of F.carts.units) { u.noTarget = true; u.dmg = 0; }
    F.cartArrived = new Uint8Array(F.carts.units.length); F.delivered = 0;
    // 回収役も開始時から置く。戦う列から兵を抜かず、俵一つずつを南の口へ運ぶ。
    F.loadTaken = [false, false]; F.storedLoads = 0;
    const solidStart = SOLIDS.length;
    yield 1; const sack = tawara(W, 0, 0, 0, 1);
    SOLIDS.splice(solidStart); // 運べる俵に、元の場所へ残り続ける当たりを作らない。
    F.sacks = Array.from({ length: 8 }, (_, i) => {
      const mesh = i ? sack.clone() : sack;
      mesh.visible = false; rt.scene.add(mesh);
      return { mesh, load: Math.floor(i / 4), worker: null, stored: false };
    });
    F.haulers = [0, 1].map(i => {
      const x = HIRATA.x + (i ? 1 : -1), z = HIRATA.z + 10;
      const g = allyGroup(rt, { fixed: true, fullStrength: true, name: '俵の運び手', anchor: { x, z },
        facing: 0, width: 1, speed: 1.2, aggro: 0, civ: true, noAI: true, arriveNoncombat: true, arriveRadius: 1.5 },
      [{ type: 'porter', n: 1, o: { flag: null } }]);
      const u = g.units[0]; u.noTarget = true; u.dmg = 0;
      const h = { g, u, sack: null, carrying: false, paused: false,
        out: [[x, GATE.z + 4], [-104, -44], [0, 0]],
        back: [[-104, -44], [x, GATE.z + 4], [x, z]], store: { x, z } };
      h.arrive = () => this.haulArrive(rt, h);
      return h;
    });
    F.foes = [F.escort, F.egun, ...F.sallies, F.reserve];
    F.oda = [F.hide, F.guard, F.hgun, F.hirata];
    // 川肩の二段横隊は端が水際と柵へはみ出す。人数を変えず三段に収める。
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 浅瀬を渡る九人組の三列縦隊と、射手の段数はそのまま。
    yield 1; for (const g of [F.guard, F.hirata, F.escort, F.reserve, F.sakite]) {
      g.yariRanks = 3;
      // 横幅は保ち、接触して詰まる時も後列の胴が前列の背へ入り込まない。
      g.rankSpacing = 1.25;
    }
    placeGroup(rt, F.guard, -90, -48);
    placeGroup(rt, F.hgun, -70, -42);
    placeGroup(rt, F.hide, HIDE_SEAT.x, HIDE_SEAT.z);
    // 11/7 fix4_miki：平田の東の床几の陣（夜明け前の秀吉がいない所）はやめた。秀吉の手は東の道の遠くから駆けつける
    // 下知の道が決まる隊は、別の回り込みを同時に探さない。索敵と実戦は続ける。
    for (const g of [...F.oda, ...F.foes, F.carts]) g.noAI = true;
    yield 1; for (const g of F.oda) campWear(g, 30, 80);
    for (const g of [...F.sallies, F.reserve, F.sakite]) campWear(g, 50, F.kakoi.morale);
    F.sakite.noAI = true;
    // 11/21 クラウド 三木 持ち主（act bot 0447 の位置の記録：三太夫の先手八人が開幕の三十〜六十秒に平田の鉄砲に撃たれ、七人が坂で倒れて④に一人しか残らなかった）：
    //   懸かりの合図までは味方の的にしない（懸かりで外す）。兵は足さない
    for (const u of F.sakite.units) u.noTarget = true;
    const hosts = rosterBuild(rt, JIN);
    F.castleHost = hosts[1].shinjo;
    F.jinHosts = hosts;   // 11/7 fix4_miki（十二2）：遠くの付城の兵も戦の形に合わせて動かす
    // 既存の兵を軽い控えで厚く見せる。新しい戦う兵は出さない。
    // 11/3 p100_miki（AA・AF・AP9・AQ6）：近づける所の見せかけ（軽い大軍の後列・作り物の押し合い）は全部やめる。
    //   人数は本物の兵（荷駄の護衛・城兵・秀吉の旗本）を増やして見せる。呼ぶ所が多いので、何もしない入れ物だけ残す
    const noFake = () => ({ go() {}, rout() {}, retreat() {}, follow() {}, army: {} });
    yield 1; F.escortMass = noFake(); F.sallyMass = noFake(); F.hideMass = noFake();
    F.roadClash = noFake(); F.fortClash = noFake();
    rt.setPhase('brief');
    // 打ち込む直前の向きを知らせる。威力や振りかぶる時間は変えない。
    const windup = rt.army.hooks.onWindup;
    rt.army.hooks.onWindup = (enemy, target) => {
      if (windup) windup(enemy, target);
      if (target !== rt.player.u || F.ending || rt.over || !target.alive || rt.t < (F.dangerSaidT ?? -24) + 24) return;
      const dx = enemy.pos.x - target.pos.x, dz = enemy.pos.z - target.pos.z;
      const len = Math.hypot(dx, dz) || 1;
      const front = (dx * Math.sin(target.heading) + dz * Math.cos(target.heading)) / len;
      const side = dx * Math.cos(target.heading) - dz * Math.sin(target.heading);
      const dir = front > 0.7 ? '前' : front < -0.7 ? '後ろ' : side > 0 ? '右' : '左';
      F.dangerSaidT = rt.t;
      F.dangerCount = (F.dangerCount || 0) + 1;
      rt.bark(F.dangerCount <= 2 ? `敵が${dir}から来るぞ！　味方の列で受けよ`
        : `${dir}を向け！　槍をそろえて受けよ`, true);
    };
    yield 1; rt.obj('main', '平田の井楼から、城の門と大村道を見張れ', 'main');
    rt.banner('一年半続く三木の囲み', '夜明け前、付城を守れ。兵糧の道を断て');
    rt.say('組頭', maeKatta(rt, 'kizugawa') ? '木津川口で兵糧船を止めた目じゃ。平田の井楼へ上がり、荷駄と城兵を探せ' : '平田の井楼へ上がれ。荷駄と城兵を探せ', 5);   // 01/01 K1832 ④：前の戦に勝った人にだけ中身を替える（数・出る時は同じ・?k1832m=0 で前）
    rt.after(140, () => {
      if (!F.ending && !rt.over && !F.step) rt.say('組頭', '西の槍組に加われ。城兵は平田の木戸で受けよ', 5);
    });
    // 11/6 fixc1901_miki（十4）：六月に没した竹中半兵衛はこの場で喋らせない
    // 城内の飢え：毛利の兵糧が入らず、城兵は痩せている。
    rt.after(40, () => { if (!F.ending && !rt.over) rt.say('物見', '城兵は痩せておる。兵糧も残り少ないそうじゃ', 4); });
    // 接敵する頃に景物の説明を重ねない。竹束の役目は戦の記録にも残してある。
    yield 1; rt.marker('road', () => this.spearAt(F.guard), '西の槍組', { guideAlways: true });
    rt.marker('hirata-foe', () => F.hirataFoe?.pos, '敵の城兵を退けよ', { red: true, guideAlways: true });
    // 最初の前進と道しるべをそろえ、槍組の脇から川へ歩き出させない。
    const firstSpear = this.spearAt(F.guard);
    if (firstSpear) rt.player.yaw = rt.player.u.heading = Math.atan2(firstSpear.x - rt.player.u.pos.x, firstSpear.z - rt.player.u.pos.z);
    this.roadTurn(rt);
    rt.objProgress('main', '大村道の西の槍組に加われ');
    // 番号の墨書きを外し、既存の織田の家紋で味方の指物を揃える。
    // 隊の番号は進行用に残し、旗の材質だけを共有された家紋へ戻す。
    yield 1; for (const u of rt.army.units) if (u.team === 0 && u.flag && u.look?.flag) u.flag.material = flagMaterial(u.look.flag);
    MK_OPEN.install(rt, this.mkCtx(rt));   // 開幕の段（miki/kaimaku.js）：約2分40秒で荷駄の段へ
    rt.unmark('road');
    // 木戸の外（持ち場から荷の護衛へ向かう所）の地面を一色にしない：踏み荒らした土の筋と湿った泥、半ば埋めた石と捨てた俵（10/28）。
    dressStage(rt, { at: { x: -84, z: -38 }, heading: 2.6, flag: false, huts: 0, fence: false, yagura: false, clutter: 4, rocks: 7, fire: false, wet: 0.9, trodden: 0.9, radius: 40 });
    yield 1; if (MEM_TIGHT) mikiTightIndex(rt);
  },
  dressRoad: kStep(function* (rt) {
    const W = rt.world, dummy = new THREE.Object3D();
    // 並ぶ丸い斑は泥の絵の窪み・足形にも含まれる。三木だけ、粒と土色の絵を共用する。
    // 高画質でも読み込み待ちの単色を使わず、細粒の土を準備時に一度だけ描く。
    W.groundU.tDirt.value = dirtTex(true, true);
    W.groundU.tMud.value = mudTex(true);
    const pos = W.terrain.geometry.attributes.position, road = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) road[i] = roadBlend(pos.getX(i), pos.getZ(i));
    W.terrain.geometry.setAttribute('mikiRoad', new THREE.BufferAttribute(road, 1));
    // 明るすぎる地肌を秋の茶と灰緑へ寄せ、道と足元の濃淡を残す。
    yield 1; W.terrain.material.color.setRGB(.56, .54, .5);
    // 地形の絵と凹凸は活かし、三木だけ月の青と脱色を弱める。
    const mat = W.terrain.material, compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + '|miki-harvest';
    mat.onBeforeCompile = function (sh, renderer) {
      compile.call(this, sh, renderer);
      sh.vertexShader = 'attribute float mikiRoad; varying float vMikiRoad;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vMikiRoad = mikiRoad;');
      sh.fragmentShader = 'varying float vMikiRoad;\n' + sh.fragmentShader;
      sh.fragmentShader = sh.fragmentShader.replace('uNight * 0.16', 'uNight * 0.10');
      // 土塊の外の溝を升全体へ広げると、升ごとの乱数の段差が敷石に見える。
      // 溝を土塊の縁だけへ収め、乾いた道の凹凸は浅くする。地形・当たりは保つ。
      sh.fragmentShader = sh.fragmentShader.replace(
        'float crustCrease = (1.0 - smoothstep(0.0, 0.18, clod))',
        'float crustCrease = smoothstep(0.0, 0.08, clod) * (1.0 - smoothstep(0.0, 0.18, clod))'
      ).replace(
        'float crustHeight = (crustTop * mix(0.035, 0.085, clodSeed) - crustCrease * 0.018) * crustK;',
        'float crustHeight = (crustTop * mix(0.010, 0.025, clodSeed) - crustCrease * 0.006) * crustK;'
      );
      // 既存の地表の斑を使って草地を崩し、岸の湿土と斜面の露出土を分ける。
      // 絵の読み出し・地形の高さ・歩行の判定は増やさない。
      sh.fragmentShader = sh.fragmentShader.replace('vec3 w = vSplat;', `vec3 w = vSplat;
        float mikiSlope = smoothstep(0.025, 0.22, 1.0 - abs(gN.y));
        float mikiPatch = smoothstep(0.34, 0.67, macro2);
        float mikiBare = w.x * mikiPatch * (0.22 + mikiSlope * 0.42);
        w.x -= mikiBare; w.y += mikiBare;
        dirt *= mix(vec3(0.78, 0.72, 0.62), vec3(1.12, 1.03, 0.88), mikiPatch);
        grass *= mix(vec3(0.72, 0.81, 0.65), vec3(1.04, 0.98, 0.8), mikiPatch);
      `);
      // 頂点色は共通処理で草・土の割合に変わるため、細い刈り株の縞は世界座標でも描く。
      // 遠い縞は平均色へ溶かす。追加の絵の読み出しや描画は要らない。
      sh.fragmentShader = sh.fragmentShader.replace('vec3 col = grass * w.x + dirt * w.y + mud * w.z;', `
        float mikiRoadK = smoothstep(0.1, 0.75, vMikiRoad);
        // 明るい土粒の上限を保ち、刈り田と畦にも暗い土粒の濃淡を残す。
        float mikiSoilGrain = clamp(dot(dirt, vec3(0.3333)) / 0.36, 0.32, 1.35);
        // 草・湿土・斜面の割合を残す。単色への置換で川岸まで砂地にしない。
        vec3 col = grass * w.x + dirt * w.y + mud * w.z;
        vec3 mikiRoadSoil = mix(dirt, mud, w.z) * vec3(0.78, 0.76, 0.72)
          * mix(0.86, 1.08, mikiPatch);
        col = mix(col, mikiRoadSoil, mikiRoadK);
        float mikiFieldEdge = -10000.0;
        ${HARVEST_FIELDS.map(([cx, cz, w, d]) => `mikiFieldEdge = max(mikiFieldEdge, min(${w / 2}.0 - abs(vWP.x - (${cx}.0)), ${d / 2}.0 - abs(vWP.z - (${cz}.0))));`).join('\n')}
        float mikiFieldK = smoothstep(0.0, 0.3, mikiFieldEdge) * (1.0 - mikiRoadK);
        float mikiBankK = 1.0 - smoothstep(0.5, 2.5, mikiFieldEdge);
        // 連続した黄黒の線にせず、株ごとに切れて揺らぐ刈り跡にする。
        float mikiRowPhase = vWP.x / 1.2 + sin(vWP.z * 0.7) * 0.035;
        float mikiRowAA = max(0.015, fwidth(mikiRowPhase));
        float mikiRow = 1.0 - smoothstep(0.055, 0.055 + mikiRowAA, abs(fract(mikiRowPhase + 0.5) - 0.5));
        mikiRow *= (1.0 - smoothstep(0.12, 0.5, mikiRowAA)) * (1.0 - smoothstep(24.0, 65.0, length(vWP - cameraPosition)));
        mikiRow *= smoothstep(0.22, 0.48, fract(vWP.z * 2.1 + sin(vWP.x * 1.7) * 0.3));
        vec3 mikiStubble = vec3(0.44, 0.38, 0.27) * (1.0 - mikiRow * 0.16) * mikiSoilGrain;
        col = mix(col, mix(mikiStubble, vec3(0.36, 0.32, 0.24) * mikiSoilGrain, mikiBankK), mikiFieldK);
        // 11/18 23:40 クラウド（写真⑥③「地面が一色の茶で起伏が読みにくい」）：夜明けの薄明かりでは陰影が平らになる。
        //   ならした法線で、平らな所は乾いた枯れ草の明るさ・坂の面は湿った濃い灰緑・東を向く面は朝の明るみを少し。道と刈田は除く。
        float mikiReliefK = (1.0 - mikiRoadK) * (1.0 - mikiFieldK) * (1.0 - smoothstep(0.1, 0.5, surfaceWater));
        float mikiSteep = smoothstep(0.04, 0.3, 1.0 - gNs.y);
        float mikiEast = clamp(gNs.x * 2.2, -1.0, 1.0) * mikiSteep;
        // 11/19 00:45 クラウド（125秒の写真：西を向く付城の土塁の法が日陰と重なって真っ黒な壁になり、画の右四割を塞いだ）：
        //   坂の暗みを浅くし、日陰の西向きの面は空の照り返しで少し持ち上げる（東向きの明るみはそのまま）。
        vec3 mikiRelief = mix(vec3(1.07, 1.03, 0.94), vec3(0.84, 0.88, 0.79), mikiSteep) * (1.0 + max(mikiEast, 0.0) * 0.12 - min(mikiEast, 0.0) * 0.22);
        col *= mix(vec3(1.0), mikiRelief, mikiReliefK);
      `);
    };
    mat.needsUpdate = true;
    // 畦の土色は上の地表へ直接描く。二十五センチ浮く暗い板を重ねない。
    // 草と細い水路だけ既存の形へまとめ、兵の当たりは増やさない。
    yield 1; const bankGrass = rockTuftShape(true), bankNormals = bankGrass.attributes.normal;
    // 岩の根草と同様、細い葉は空の光を受ける。裏面を黒い三角の刃にしない。
    // 設営時に法線だけそろえ、房数・葉の面数・揺れの処理は増やさない。
    for (let i = 0; i < bankNormals.count; i++) bankNormals.setXYZ(i, 0, 1, 0);
    const bankMaterial = new THREE.MeshLambertMaterial({ color: 0x73755c, side: THREE.DoubleSide });
    bankMaterial.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <lights_lambert_vertex>',
        '#include <lights_lambert_vertex>\n#ifdef DOUBLE_SIDED\nvLightBack = vLightFront;\nvIndirectBack = vIndirectFront;\n#endif');
    };
    bankMaterial.customProgramCacheKey = () => '三木の川肩の草';
    yield 1; const banks = new THREE.InstancedMesh(bankGrass, bankMaterial, 540);
    const CH_B3 = !/[?&]k1756b3=0(&|$)/.test(globalThis.location?.search || '');
    // 刈った後の田は水を落とす：用水は空を映す青緑でなく湿った土の茶（形・枚数は同じ）
    const channels = new THREE.InstancedMesh(new THREE.PlaneGeometry(.6, 2), new THREE.MeshLambertMaterial({ color: CH_B3 ? 0x80705a : 0x879e99, side: THREE.DoubleSide }), 80);
    let sn = 0, bn = 0, wn = 0;
    for (const [cx, cz, w, d] of HARVEST_FIELDS) {
      yield 1; for (let x = cx - w / 2 + 1; x < cx + w / 2; x += 2) for (let z = cz - d / 2 + 1; z < cz + d / 2; z += 2) {
        if (W.def.paddy(x, z) < .5 || W.inWaterAt(x, z)) continue;
        const sz = (W.heightAt(x, z + 1) - W.heightAt(x, z - 1)) / 2;
        sn++;
        dummy.scale.set(1, 1, 1);
        if (Math.abs(x - cx) > w / 2 - 3 || Math.abs(z - cz) > d / 2 - 3) {
          dummy.rotation.set(0, sn * 2.4, 0);
          dummy.position.set(x, W.heightAt(x, z) - .025, z); dummy.updateMatrix(); banks.setMatrixAt(bn++, dummy.matrix);
          if (x < cx - w / 2 + 3 && !K1756MK) {
            // 12/30 b3（K1756-80「地面に青黒い四角い板」・?k1756b3=0 で前）：傾きの向きが地面と逆で、板の片端が沈み片端が浮き、角ばった四角が飛び飛びに見えていた。地面の法線に沿わせる（色・寸法・枚数は同じ）
            if (CH_B3) dummy.rotation.set(-Math.PI / 2 - Math.atan(sz), -Math.atan((W.heightAt(x + .3, z) - W.heightAt(x - .3, z)) / .6), 0);
            else dummy.rotation.set(-Math.PI / 2 + Math.atan(sz), 0, 0);
            dummy.position.y = W.heightAt(x, z) + .035; dummy.updateMatrix(); channels.setMatrixAt(wn++, dummy.matrix);
          }
        }
      }
    }
    // 広い遠景へ散った草を増やさず、歩く野と畦の脇へ同じ房を足す。
    yield 1; for (let i = 0; i < 1800 && bn < 540; i++) {
      // 同じ房数を川肩と斜面の群落へ寄せる。整数の格子状には並べない。
      yield 1; const clump = Math.floor(i / 9), a = i * 2.39996, r = .6 + i % 9 * .31;
      const cx = -184 + ((clump * 73.37) % 202), cz = -143 + ((clump * 47.71) % 102);
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (W.inWaterAt(x, z) || roadBlend(x, z) > .1 || Math.hypot(x - HIRATA.x, z - HIRATA.z) < HIRATA.r + 2) continue;
      dummy.position.set(x, W.heightAt(x, z) - .025, z);
      dummy.rotation.set(0, a, 0); dummy.scale.set(.8 + i % 5 * .16, .65 + i % 7 * .13, .8 + i % 5 * .16);
      dummy.updateMatrix(); banks.setMatrixAt(bn++, dummy.matrix);
    }
    yield 1; for (const [mesh, count] of K1756MK ? [[banks, bn]] : [[banks, bn], [channels, wn]]) {
      yield 1; mesh.count = count; mesh.receiveShadow = true; mesh.computeBoundingSphere(); rt.scene.add(mesh);
      W.viewCull([mesh], 0);
    }
    // 刈り取った稲を束ねて立てる。六角の束と結び目を一つの形・材質へまとめる。
    // 畦と藁束をそれぞれまとめ、遠い束は送らない。
    // 12/12 クラウド 三木の持ち主（物差し⑥ 200秒の大村坂の写真：稲束が平らな色の砂時計の壺に見えた）：
    //   根元が開き・六割の高さを縄で締め・上の穂が膨らんで垂れる束の形と、藁の筋（面ごとの明暗）・根元と穂の色の違いに（束の数・置き場は同じ。一つ112三角×42）
    const sheafGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 8);
    sheafGeo.translate(0, .5, 0);
    const sheaf = [[0, .3], [.125, .24], [.5, .14], [.56, .1], [.625, .13], [.75, .23], [.875, .2], [1, .06]];
    yield 1; for (let i = 0, P = sheafGeo.attributes.position; i < P.count; i++) {
      yield 1; const y = P.getY(i), x0 = P.getX(i), z0 = P.getZ(i), a = Math.atan2(z0, x0), r0 = Math.hypot(x0, z0);
      let R = sheaf[sheaf.length - 1][1];
      for (let k = 1; k < sheaf.length; k++) if (y <= sheaf[k][0]) { const [ya, ra] = sheaf[k - 1], [yb, rb] = sheaf[k]; R = ra + (rb - ra) * (y - ya) / (yb - ya); break; }
      const jit = 1 + .1 * Math.sin(a * 3 + 1.3) + (y > .66 ? .1 * Math.sin(a * 5) : 0);
      const droop = y > .8 ? (y - .8) * .3 : 0;   // 穂の先が片側へ垂れる
      P.setXYZ(i, Math.cos(a) * r0 * R * jit + droop, y * .95 - (y > .9 ? (y - .9) * .4 : 0), Math.sin(a) * r0 * R * jit);
    }
    // 面ごとに色を分ける（藁の筋が交互に明るく・暗く見える。縄の帯・根元・穂の色も面で切る）
    yield 1; const bundleGeo = sheafGeo.toNonIndexed(); sheafGeo.dispose();
    const bundleColors = new Float32Array(bundleGeo.attributes.position.count * 3);
    for (let f = 0, P = bundleGeo.attributes.position; f < P.count; f += 3) {
      yield 1; let y = 0, x = 0, z = 0; for (let j = 0; j < 3; j++) { y += P.getY(f + j) / 3; x += P.getX(f + j) / 3; z += P.getZ(f + j) / 3; }
      const yn = y / .95, seg = Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 8)) % 3, s = [1.1, .92, .8][seg];
      const c = yn > .5 && yn < .6 ? [.24, .19, .12] : yn > .64 ? [.62, .5, .26] : yn < .1 ? [.34, .28, .17] : [.5, .42, .26];
      for (let j = 0; j < 3; j++) bundleColors.set([c[0] * s, c[1] * s, c[2] * s], (f + j) * 3);
    }
    yield 1; bundleGeo.setAttribute('color', new THREE.BufferAttribute(bundleColors, 3));
    bundleGeo.computeVertexNormals();
    const bundles = new THREE.InstancedMesh(bundleGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), 42);
    bundles.name = "miki_inetaba";
    let bundleCount = 0;
    for (let field = 0; field < HARVEST_FIELDS.length; field++) {
      yield 1; const [cx, cz, w, d] = HARVEST_FIELDS[field], target = bundleCount + 14;
      for (let i = 0; i < 96 && bundleCount < target; i++) {
        const x = cx - w / 2 + 3 + ((i * 7.37) % (w - 6));
        const z = cz - d / 2 + 3 + ((i * 11.13) % (d - 6));
        if (roadBlend(x, z) > .05 || W.inWaterAt(x, z)) continue;
        dummy.rotation.set(0, i * 2.39996, (i % 3 - 1) * .07);
        const scale = .85 + i % 4 * .1;
        dummy.scale.set(scale, scale, scale); dummy.position.set(x, W.heightAt(x, z) + .01, z);
        dummy.updateMatrix(); bundles.setMatrixAt(bundleCount++, dummy.matrix);
      }
    }
    bundles.count = bundleCount; bundles.receiveShadow = true; yield 1; bundles.computeBoundingSphere(); rt.scene.add(bundles);
    W.viewCull([bundles], 0, 80);
    // 円錐の飾りを減らし、割れと苔のある岩を一つの束にする。中心を土面へ埋める。
    // 一個の面数を減らし、合計の三角形数は元の四十八個と同じに保つ。
    // 石の色は頂点にある。さらに茶を掛けて未明の川肩を黒い破片にしない。
    const stones = new THREE.InstancedMesh(rockShape(.45, false, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), 108);
    let stoneCount = 0;
    for (let i = 0; i < 2200 && stoneCount < 108; i++) {
      yield 1; const cluster = Math.floor(i / 7), a = i * 2.39996;
      const cx = -184 + ((cluster * 61.73) % 211);
      const cz = i % 3 === 0 ? -43 - ((cluster * 3.13) % 7) : -140 + ((cluster * 37.39) % 92);
      const x = cx + Math.cos(a) * (i % 7) * .65, z = cz + Math.sin(a) * (i % 7) * .65;
      if (W.inWaterAt(x, z) || roadBlend(x, z) > .1 || Math.hypot(x - HIRATA.x, z - HIRATA.z) < HIRATA.r + 2) continue;
      // 小礫を主体に、川肩だけ土へ半ば埋まる露岩を混ぜる。当たりは作らない。
      const sc = i % 11 === 0 ? 1.1 + i % 4 * .22 : .16 + (i % 7) * .085;
      dummy.position.set(x, W.heightAt(x, z) - .03 * sc, z);
      dummy.rotation.set((i % 3 - 1) * .12, i * 2.4, (i % 5 - 2) * .06);
      dummy.scale.set(sc * (1.1 + (i % 3) * .17), sc * (i % 3 === 0 ? .4 : .55), sc * (.85 + (i % 5) * .09));
      dummy.updateMatrix(); stones.setMatrixAt(stoneCount++, dummy.matrix);
    }
    stones.count = stoneCount; stones.castShadow = true; stones.receiveShadow = true;
    yield 1; groundRocks(W, stones, .45);
    rt.scene.add(stones);
    W.viewCull([stones], 0);
    // 荷駄道の端を低い杭で示す。縄で道全体を囲わず、兵の出入りを見て分かるようにする。
    // 準備時に一つの束へまとめる。道・当たり・浅瀬の目印は動かさない。
    const stakePoints = [];
    for (const pts of [LANE, HIRATA_PATH]) for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
      for (let d = 0; d < len; d += 14) for (const side of [-1, 1]) {
        const x = a[0] + dx * d + dz * side * 4, z = a[1] + dz * d - dx * side * 4;
        if (!W.inWaterAt(x, z)) stakePoints.push([x, z]);
      }
    }
    yield 1; const stakes = new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .06, .45, 5), litWood({ color: 0x796044 }), stakePoints.length);
    for (let i = 0; i < stakePoints.length; i++) {
      yield 1; const [x, z] = stakePoints[i];
      dummy.rotation.set(0, 0, (i % 3 - 1) * .045); dummy.scale.set(1, 1, 1);
      dummy.position.set(x, W.heightAt(x, z) + .175, z);
      dummy.updateMatrix(); stakes.setMatrixAt(i, dummy.matrix);
    }
    stakes.castShadow = true; stakes.receiveShadow = true; stakes.computeBoundingSphere(); rt.scene.add(stakes);
    W.viewCull([stakes], 0);
    dummy.scale.set(1, 1, 1);
    // 水中でも高さが分かる杭を、渡れる幅の両端に置く。川を渡る道はこの一か所だけ。
    yield 1; const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(.12, .16, 2.4, 5), new THREE.MeshLambertMaterial({ color: 0xb5a278 }), 4);
    for (let i = 0; i < 4; i++) {
      yield 1; const x = i % 2 ? 14 : 6, z = i < 2 ? -32 : -20;
      dummy.position.set(x, W.heightAt(x, z) + 1.1, z); dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix(); posts.setMatrixAt(i, dummy.matrix);
    }
    posts.computeBoundingSphere(); rt.scene.add(posts);
  }),
  sendSortie(g) {
    if (gone(g) || g.sortieStarted) return false;
    g.sortieStarted = true; g.order = 'path'; g.path = g.sortiePath; g.pathIdx = 0; g.march = false;
    g.speed = Math.max(g.speed || 0, 3.2);   // 11/6 fixc1901_miki（九2）：城兵は駆けて木戸へ寄せる（二分も散歩させない）
    g.onArrive = g.sortieArrive;
    return true;
  },
  sortieTick(rt) {
    const F = rt.flags;
    if (K1223ES) this.escortKumiTick(rt);   // 木戸の刃の弱めより先に元へ戻す（覚えた刃が重ならない）
    if (K1212G) this.gateKumiTick(rt);
    // 目前の城兵を退けた後は、次の組を長く待たせない。人数と同時の寄せは保つ。
    if (F.step === 1 && F.dropped && F.sallies.some(g => g.sortieStarted) &&
      F.sallies.every(g => !g.sortieStarted || gone(g)) && F.sortie + 1 < F.sallies.length) {
      F.nextSortie = Math.min(F.nextSortie, rt.t + 8);
    }
    // 12/24 03:50 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0023-2：②「平田の木戸で、別所勢を止める」が百二十一秒・本人の討0 のまま、
    //   木戸の六十m 内の城兵を味方の列が討ち尽くして「木戸の辺りに敵が居ない」の逃げ道で③へ進んだ＝kaito 12/06「任務は本人がやらないと進まない」）：
    //   荷を落として百十秒の内で本人が二人討つ前に木戸の六十m 内に敵が無くなれば、布陣の別所の塊を二つ木戸へ走り込ませ、四十五秒はその逃げ道で進めない
    //   （兵は足さない・数と強さ同じ・二十秒おきに二度まで・二百秒の上限はそのまま＝止まらない・段6 の K1224DR と同じ手・?k1224gr=0 で前）
    // 12/27 04:40 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0416：②が 147→267秒の百二十秒・本人の討0。本人は木戸 (-77〜-83,-45) に立ち、二十五m 内の敵は
    //   「別所の城下の備」の一人だけ＝木戸の六十m 内に一人でも残ると下の走り込ませが効かず、K1225GT も組ごとに一度で尽き、百二十秒の大村へ移る道で進んだ〔K1497 立っただけの達成〕）：
    //   木戸の六十m 内の敵が二人以下なら「居ない」と同じに見て布陣の塊を走り込ませる（兵は足さない・数と強さ・二度まで・二百秒の上限は同じ・?k1227gr=0 で前）
    if (K1224GR && K1212G && F.step === 1 && F.dropped && (F.gateK || 0) < 2 && rt.t - F.droppedT < 110 && (F.grN || 0) < 2 &&
      rt.t - (F.grT ?? -99) >= 20 && !(rt.t < (F.gateWaitT ?? 0)) && rt.army.units.filter((u) => u.alive && !u.gone && !u.fleeing && u.team === 1 && !u.civ && !u.isStruct &&
        Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) < 60).length <= (K1227GR ? 2 : 0)) {
      F.grT = rt.t;
      if (chargeFujinBlocks(rt, GATE, { n: 2, min: 4, maxD: 320 })) { F.grN = (F.grN || 0) + 1; F.gateWaitT = rt.t + 45; }
    }
    // 12/25 09:00 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0835-2：②が百五十秒余り、本人は木戸 (-91,-47) に立ったまま二十五m 内の敵0・討0 で二百秒の上限まで待った
    //   ＝木戸の六十m 内に構えたままの別所の塊が残り「木戸の辺りに敵が居ない」の逃げ道は効かず、寄せても来ない〔K1497 立っただけの達成〕）：
    //   ②の間、本人が木戸の三十m 内に居て二十m 内に敵が二十秒居なければ、木戸の六十m 内に残る敵の組を本人へ懸からせる（組ごとに一度・兵は足さない・数と強さ同じ・?k1225gt=0 で前）
    if (K1225GT && K1212G && F.step === 1 && F.dropped && (F.gateK || 0) < 2) {
      const me = rt.player.u, mp = me.pos;
      if (me.alive && Math.hypot(mp.x - GATE.x, mp.z - GATE.z) < 30) {
        const near = rt.army.units.some((u) => u.alive && !u.gone && !u.fleeing && u.team === 1 && !u.civ && !u.isStruct && Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) < 20);
        if (near) F.gtIdleT = null;
        else if ((F.gtIdleT ??= rt.t) <= rt.t - 20) {
          F.gtIdleT = null;
          const gs = new Set();
          for (const u of rt.army.units) if (u.alive && !u.gone && !u.fleeing && u.team === 1 && !u.civ && !u.isStruct && u.group && !u.group._gtGo && Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) < 60) gs.add(u.group);
          for (const g of gs) { g._gtGo = true; g.stay = false; g.order = 'attack'; g.dest = null; g.path = null; g.onArrive = null; g.focus = me; g.seekRange = Math.max(g.seekRange || 0, 60); g.aggro = Math.max(g.aggro || 0, 12); }
        }
      } else F.gtIdleT = null;
    }
    // 11/28 クラウド三木（③木戸の段が106〜165秒で揺れた）：先へ進む判定を三十五秒ごとの寄せの拍から外し、毎コマ見る。
    //   最後の城兵を退けてから大村への下知まで最大三十五秒待たず、百三十秒の上限も寄せの最中に越えない。
    if (F.step === 1 && F.dropped && (F.sallies.every(gone) ||
      rt.t - F.droppedT >= 130 && rt.player.u.alive && Math.hypot(rt.player.u.pos.x - GATE.x, rt.player.u.pos.z - GATE.z) < 45) &&
      (!K1212G || (F.gateK || 0) >= 2 || rt.t - F.droppedT >= 200 || !(rt.t < (F.gateWaitT ?? 0)) && !rt.army.units.some((u) => u.alive && !u.gone && !u.fleeing && u.team === 1 && !u.civ && !u.isStruct &&
        Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) < 60))) {
      if (F.gateKumi) { for (const [g, m] of F.gateKumi) g.dmgMult = m; F.gateKumi = null; }
      if (F.gateAlly) { for (const [g, m] of F.gateAlly) g.dmgMult = m; F.gateAlly = null; }
      for (const q of F.sallies) if (!gone(q)) { q.noRout = false; q.morale = 0; q.order = 'flee'; q.focus = null; q.onArrive = null; }
      if (!F.clashRetired) { F.clashRetired = true; F.roadClash.rout(F.sallies.every(gone) ? 'B' : 'A', { hideAfter: 10 }); }
      this.omura(rt);
      return;
    }
    if (rt.t < F.nextSortie) return;
    F.nextSortie = rt.t + 35;
    if (K1211M && F.step === 1 && !F.dropped) { /* 残る組は本人が荷を止めるまで城の口で控える */ } else F.sortie++;
    if (F.step === 1 && F.sortie < F.sallies.length && !(K1211M && !F.dropped)) {
      if (this.sendSortie(F.sallies[F.sortie])) rt.bark('浅瀬から新手じゃ！　平田の木戸で受けよ！', true);
    }
    if (!F.sallies.every(gone) && !gone(F.hirata)) {
      // ここは槍同士の押し合い。鉄砲のない列から斉射音と硝煙を出さない。
      F.roadClash.go();
    } else if (!F.clashRetired) { F.clashRetired = true; F.roadClash.rout(F.sallies.every(gone) ? 'B' : 'A', { hideAfter: 10 }); }
    // 11/6 fixc1901_miki（二1）：大村の別所勢（吉親の手）は大村坂に構えたまま。平田へは来ない（大村坂の決戦で戦う）
    {
      const g = F.step === 2 ? (F.omuraGo ? F.reserve : null) : F.sallies.find(q => q.sortieStarted && !gone(q));
      if (g && !gone(g)) {
        // 浅瀬の道を歩く間は下知を壊さない。前線へ着いた兵だけ寄せ直す。
        const at = F.step === 2 ? OMURA : GATE;
        if (g.order !== 'path' && !g.focus) move(g, at.x, at.z, 'attack');
        const said = F.step === 2 ? 'omuraSaid' : 'hirataSaid';
        F[said] = (F[said] || 0) + 1;
        // 同じ寄せ直しは二度まで。三度目は短い下知に替え、以後は印で示す。
        if (F[said] <= 3) rt.bark(F[said] === 3 ? '槍列を崩すな。持ち場で押し返せ'
          : F.step === 2 ? '城兵がまた来るぞ！　大村の旗へ集まれ'
            : '城兵が浅瀬から寄せるぞ！　平田の木戸を守れ', true);
      }
      // 11/21 kaito2：段の始めから130秒で残る城兵を退かせて大村へ＝上の毎コマの判定へ移した。
    }
    // 味方の射手も近い実兵だけを狙う。弾込めや射線の判定は既存の仕組みに任せる。
    if (!gone(F.hgun) && F.hgun.order === 'hold') { F.hgun.order = 'attack'; F.hgun.seekRange = 45; }
  },
  routeTick(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    let at = null, text = '';
    // 柵内から外周の曲がり角を示すと、北西の柵へ突き当たる。
    // 守備中も大村への移動中も、まず唯一の開いた南の木戸へ戻す。
    // 陣内の道は中央から南へ通っており、小屋と陣幕を横切らない。
    let insideHirata = p.z < HIRATA.z + HIRATA.r - 1 &&
      Math.hypot(p.x - HIRATA.x, p.z - HIRATA.z) < HIRATA.r - 1;
    // 12/11 クラウドか（kaito_play_1211 残り：描かずの通しで③の間、本人が南の木戸の敷居 (-76,-51〜-52) で
    //   「木戸から外へ戻れ」と「西の道の印へ」が一〜五秒ごとに入れ替わり、柵の際に七十秒押し付けられて大村へ出られなかった）：
    //   一度「木戸へ戻れ」になったら、木戸の三歩南へ抜けるまで木戸の印を保つ（敷居の一m で行き先を替えない）
    if (K1211M) {
      if (insideHirata && (F.step === 1 && F.dropped || F.step === 2)) F.gateExit = true;
      else if (F.gateExit && (p.z > HIRATA.z + HIRATA.r + 3 || Math.hypot(p.x - HIRATA.x, p.z - HIRATA.z) > HIRATA.r + 6)) F.gateExit = false;
      if (F.gateExit) insideHirata = true;
    }
    if ((F.step === 1 && F.dropped || F.step === 2) && insideHirata) {
      if (F.step === 2) F.routeIndex = 0;
      at = GATE; text = '南の木戸から外の道へ戻れ';
    } else if (F.step === 1 && F.dropped) {
      at = GATE;
      // 南の道に着いた者を同じ曲がり角へ戻さない。壁のない道から木戸へ送る。
      const south = OMURA_TURNS[0];
      if (Math.hypot(p.x - south.x, p.z - south.z) < 7 && p.z > -55) F.hirataSouthReached = true;
      const direct = F.hirataSouthReached && p.z > -55 && !rt.army.wallBetween(p, -1, GATE);
      if (!direct && p.x < -98) { at = south; text = '南の道を回り、東の平田の木戸へ進め'; }
      else if (!direct && p.z < -52) { at = HIRATA_TURNS[p.x < HIRATA.x ? 3 : 4]; text = '柵の外を南へ回れ。木戸へ進め'; }
      else text = Math.hypot(p.x - GATE.x, p.z - GATE.z) < 10
        ? '木戸の前で城兵を退けよ' : '道に沿って平田の木戸へ進め';
    } else if (F.step === 2 && (!F.foes.every(gone) || Math.hypot(p.x - OMURA.x, p.z - OMURA.z) >= OMURA.r)) {
      // 敵が退いても、柵を横切る直線へ案内を戻さない。帰りも同じ道の印を使う。
      let i = F.routeIndex || 0;
      // すでに坂の北へ出ている者を、南の口へ戻さない。
      // 後の角へ直接着いた場合も拾う。緯度だけの判定では坂の口から前の角へ戻される。
      for (let j = i + 1; j < OMURA_TURNS.length; j++) {
        if (Math.hypot(p.x - OMURA_TURNS[j].x, p.z - OMURA_TURNS[j].z) < 7) i = j;
      }
      // 12/26 16:45 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1617 の位置の記録：③の 203→220秒、本人が坂の曲がり角「大村の坂」(-80,-84) の
      //   八m 手前 (-86,-79) で速0 のまま十五秒立ち、七m の着きに届かず印が替わらなかった〔15:53 の ★★「行き先の印に着いても六秒なにも起きない」大村の坂 と同じ形〕）：
      //   坂の下の手前の最後の曲がり角（四つ目・柵の南の外）だけは十m 内で着いたとして次の坂の下へ印を進める（柵を横切らない所・兵の数と強さは同じ・?k1226tr=0 で前）
      while (i < 4 && (Math.hypot(p.x - OMURA_TURNS[i].x, p.z - OMURA_TURNS[i].z) < (K1226TR && i === 3 ? 10 : 7) || p.z < OMURA_TURNS[i].z - 8)) i++;
      // 12/25 17:05 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1556 の位置の記録：③の間、本人が (-97,-50) で印「柵の西側」(-100,-64) の十四m 手前に
      //   速さ0のまま四百五十秒止まり、坂の下へ着かないので九十秒の救いも出ず 614秒で任務失敗）：懸かれの前、本人が今の曲がり角へ四十秒で二m も近づかず
      //   三十五m 内に居れば、その角を飛ばして次の角を印にする（四つ目の坂の下は飛ばさない・兵の数・強さは同じ・?k1225rs=0 で前）
      if (K1225RS && !F.omuraGo && i < 4) {
        const d = Math.hypot(p.x - OMURA_TURNS[i].x, p.z - OMURA_TURNS[i].z);
        if (F.rsI !== i || d < F.rsD - 2) { F.rsI = i; F.rsD = d; F.rsT = rt.t; }
        else if (rt.t - F.rsT > 40 && d < 35 && i < 3) { i++; F.rsI = i; F.rsD = Math.hypot(p.x - OMURA_TURNS[i].x, p.z - OMURA_TURNS[i].z); F.rsT = rt.t; }
      }
      F.routeIndex = i; at = OMURA_TURNS[i];
      text = i === 0 ? '西の道の印へ。柵の外で集まれ' : i < 3 ? '西の柵沿いを北へ進め' : i === 3 ? '坂の曲がり角へ進め。大村坂は先じゃ'
        : F.foes.every(gone) ? '大村の印へ集まれ。列を固めよ' : '大村の旗で、味方と共に寄せ手を退けよ';
    }
    const routeName = at === GATE ? '平田の木戸' : F.step === 1 ? '南の道'
      : at === OMURA_TURNS[4] ? '大村の持ち場' : at === OMURA_TURNS[3] ? '大村の坂'
        : at === OMURA_TURNS[0] ? '西の曲がり角' : '柵の西側';
    // 木戸の東や柵際から西の角へ直進させない。兵と同じ迂回を印にも通す。
    // 迂回点の入れ物は他の案内と共有せず、座標だけ更新して使い回す。
    if (at) {
      const via = hirataWay(rt.army, rt.player.u, at);
      if (via !== at) {
        const q = F.mikiRouteWay || (F.mikiRouteWay = { x: 0, z: 0 });
        q.x = via.x; q.z = via.z; at = q;
      }
    }
    if (at === F.routeAt && text === F.routeText && routeName === F.routeName) return;
    F.routeAt = at; F.routeText = text; F.routeName = routeName;
    rt.unmark('route');
    if (at) {
      rt.marker('route', () => F.routeAt, () => placeLabel(rt, F.routeAt, F.routeName), { guideAlways: true });
      // 12/11 kaito_play_1211 の19：道の折れごとに右上の札が「西の柵沿いを北へ進め」等へ一瞬替わり、同じ秒に任務の字へ戻っていた（ちらつき）。道は印だけで示す。?k1211m=0 で前
      if (!K1211M) rt.obj('main', text, 'main');
    }
  },
  // 12/11 kaito_play_1211 の15（味方が急に湧く）：井楼の鉄砲は①の始まりに、開幕で本人が立つ井楼の真上（五m）へ湧いていた→開戦の時から上に立たせる（update の頭）。?k1211m=0 で前（①の始まり）
  towerShoot(rt) {
    const F = rt.flags;
    const HT = F.hirataTower;
    if (!F.hirataTowerShoot && HT && HT.loopSpots && HT.topY != null) {
      const tsp = [...HT.loopSpots.map(q => [q.x, q.z]), [HT.x, HT.z]];
      F.hirataTowerShoot = wallShooters(rt, { team: 0, faction: 'oda', name: '平田の井楼の鉄砲', n: 4, bow: 0, spots: tsp,
        segs: [[HT.x - 2, HT.z, HT.x + 2, HT.z]], top: () => HT.topY, face: (x, z) => Math.atan2(GATE.x - x, GATE.z - z) }) || 1;
      // 井楼の上は柵の外の槍の的にしない（撃ち返しの玉は当たる）
      if (F.hirataTowerShoot.units) for (const u of F.hirataTowerShoot.units) { u.noTarget = true; u.tower = true; }
    }
  },
  convoy(rt) {
    const F = rt.flags;
    if (F.step || F.ending || rt.over || !rt.player.u.alive) return;
    // 下知を受けて開幕を飛ばした時も、井楼への古い案内を残さない。
    if (F.mkOpen) F.mkOpen.done = true;
    F.step = 1; F.stepT = rt.t; F.battleT = rt.t; F.nextSortie = rt.t + 59; rt.setPhase('convoy');
    F.roadGoal = { x: -104, z: -48 };
    rt.marker('road', () => F.roadGoal, () => placeLabel(rt, F.roadGoal, '味方の槍組', 9), { guideAlways: true });
    rt.obj('main', '大村道で、荷駄の護衛を討て', 'main');
    this.commandSignal(rt, 'kakari', '合図：法螺貝と陣太鼓の早打ち。西の道をふさげ');
    // 11/7 fix4_miki（専門家の目）：夜明け前の平田で下知するのは平田の守将の谷大膳（秀吉は平井山にいる）
    rt.say('谷大膳', '槍組、懸かれ！　荷を城へ通すな！', 5);
    // 十二2：南西の付城の兵は、城兵の出撃に備えて平田の後ろの土塁線へ寄せる（遠景のまま。持ち場へは入らない）
    F.jinHosts?.[0]?.south?.moveTo?.(-98, 58, 50);
    // 平田の急は平井山へ。秀吉の馬廻は東の道を西へ駆けはじめる（大村の段で坂の下へ）
    rt.after(12, () => {
      if (F.ending || rt.over || F.step !== 1 || gone(F.hide)) return;
      F.hide.speed = Math.max(F.hide.speed || 0, 5);   // 馬の駆け足（走る兵よりはっきり速い。一8）
      // march を重ねると実際の隊形が march に替わり、column 用の曲がり角の持ち場が使われない。
      // 馬の速さは保ち、後列も同じ道をたどる二列縦隊で駆けつける。
      F.hide.order = 'path'; F.hide.march = false; F.hide.dest = null;
      F.hide.formation = 'column'; F.hide.colW = 2; F.hide.roadColumn = true; F.hide.followColumnRoad = true;
      // 道の途中で全騎の整列を待つと、後列の遅れだけで大村への救援が止まる。
      // 急報を受けた同じ列を、初めから坂の下まで走らせる。
      F.hide.path = F.hidePath = HIDE_PATH.slice(); F.hide.pathIdx = 0;
      F.hide.onArrive = (q) => { q.order = 'hold'; q.march = false; q.formation = 'line'; q.facing = Math.PI; q.onArrive = null; };
    });
    rt.after(2.2, () => {
      if (!F.ending && !rt.over && rt.player.u.alive && F.step === 1 && !gone(F.guard)) {
        rt.army.play('toki', this.spearAt(F.guard), .8);
      }
    });
    F.carts.order = 'path'; F.carts.path = LANE.slice(1); F.carts.pathIdx = 0;
    // 守備兵を小屋の前の整列位置に残さず、開いた南の口へ歩かせる。
    // 柵内からの道は既存の hirataWay を通り、人数・増援・勝敗の条件は変えない。
    move(F.hirata, GATE.x, GATE.z - 2);
    // K499（12/05 kaito2 毎時・砦のある全戦）：守りの兵が木戸へ出た後も、平田の井楼の上（床の窓の二か所と真ん中）から鉄砲が浅瀬と木戸へ寄せる城兵を撃つ。
    //   天王寺砦の櫓と同じ形（u.perch・P7 の wallShooters）。大村の段で下ろす。柵の下からは撃たせない：描かずの数え（12/05）で、
    //   柵の際〇・七m でも内四・五m でも、寄せ手が木戸から柵の内へ入って三歩半の内に来るため、六人とも脇差を抜いて四百秒で鉄砲0発だった。
    //   井楼の上からは百五十秒で鉄砲9発。弓は上から一本も放たなかったので鉄砲だけ。組の人数は戦の割合で減るので四で頼んで三人
    this.towerShoot(rt);
    // 道の手前から約二十三歩。下知の後すぐに槍列が合流口へ届く。
    // 北へ外れた位置で後列の到着を待たず、味方の持ち場まで先手を進める。
    move(F.escort, -104, -44, 'attack');
    F.escort.march = true;
    F.escort.onArrive = (q) => { q.order = 'attack'; q.formation = 'yari'; q.march = false; q.dest = null; q.onArrive = null; };
    // 11/18 夜50-32（act bot「無傷で20〜24人」・描かずの数え：鉄砲組は -136,-86 に立ち、本人の斬り合う道の口（-102,-58）まで43m で一発も届かなかった）：
    //   護衛の槍列の後ろ二十歩余りへ寄せ、本人を的に撃たせる（荷駄の鉄砲が寄せ手の目立つ者を狙う）。兵の数・強さは変えない
    move(F.egun, -124, -74);
    if (!gone(F.egun) && rt.player.u.alive) F.egun.focus = rt.player.u;
    // 槍組は南西の道、鉄砲組はその後ろへ。北の柵際へ分断しない。
    for (const [g, path, then] of [
      [F.guard, [[-104, -48], [-108, -48]], 'attack'],
      [F.hgun, [[-90, -42]], 'hold'],
    ]) {
      if (gone(g)) continue;
      g.order = 'path'; g.path = path; g.pathIdx = 0; g.march = true;
      g.onArrive = (q) => { q.order = then; q.march = false; q.onArrive = null; };
    }
    // 11/6 fixc1901_miki（九2・二2）：城兵は荷駄と同時に打って出る（挟み撃ち）。護衛を退けた頃に木戸へ着く
    rt.after(2, () => {
      if (F.ending || F.step !== 1 || rt.over) return;
      // 城からの出撃は搬入と同時。三木城の手前で新兵を作らない。
      // 10/31 城兵を一組ずつ順に出さない。三組二十七人が一斉に浅瀬を渡り、すぐ後に大村の控えも西の坂から寄せる。
      if (!F.sallies.every(gone)) {
        // kaito_play_1211 の17（何もしないのに済む任務）：三組とも荷駄と同時に出すと、本人が①の護衛を退ける前に味方が城兵を討ち尽くし、
        //   ②「平田の木戸で、別所勢を止める」が同じ秒で済んで③へ飛んだ（描かずの通し 264秒）。始めは一組だけ（挟み撃ちの絵は残す）、
        //   残る二組は本人が荷を止めた時に浅瀬を渡って来る（数は同じ二十七人）。?k1211m=0 で前
        if (K1211M) { this.sendSortie(F.sallies[0]); F.sortie = 0; F.nextSortie = rt.t + 35; }
        else { for (const g of F.sallies) this.sendSortie(g);
        F.sortie = F.sallies.length - 2; F.nextSortie = rt.t + 6; }
        // 11/21 クラウド kaito2（K467：act の数えで三木の布陣の塊の寄せが二の寄せの後＝360秒より後だけだった）：城兵の一斉の出撃と一緒に、
        //   布陣の表の別所の小さな塊（四〜五人）を本人に近い順に五つ、平田の口へ走り込ませる（兵は足さない）
        // 12/12 20:15 UTC クラウド 三木の持ち主：走り込ませる前の持ち場を覚え、③の始めに戻す（下の omura）
        const fjHome = K1212W ? new Map(rt.army.groups.filter(g => g._fjR && g.team === 1 && !g._charge).map(g => [g, { x: g.anchor.x, z: g.anchor.z }])) : null;
        chargeFujinBlocks(rt, GATE, { n: 5, min: 4, maxD: 200 });
        if (fjHome) F.fjCharged = [...fjHome].filter(([g]) => g._charge).map(([g, at]) => ({ g, at }));
      }
      rt.say('組頭', F.dropped ? '城兵が来る！　平田の木戸で受けよ！'
        : '浅瀬に城兵！　味方と共に荷駄の護衛を退けよ', 4);
      if (F.dropped) rt.marker('hirata', GATE, () => placeLabel(rt, GATE, '平田の木戸'), {});
    });
    // 大村の別所勢は坂の上で槍を構えて待つ（突っ立たない）
    F.reserve.order = 'hold'; F.reserve.formation = 'yari'; F.reserve.facing = 0; F.reserve.stay = true;
    F.sakite.order = 'hold'; F.sakite.formation = 'yari'; F.sakite.facing = 0; F.sakite.stay = true;
  },
  roadTurn(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    // 合流前、南の道を歩く時だけ折れ目を示す。柵の内側へ横切らせない。
    let turn = -1;
    if (F.step <= 1 && !F.dropped && p.z > -52 && p.z < -36 && p.x > -82 && p.x < -30) {
      turn = p.x > -56 ? 1 : 2;
      if (Math.hypot(p.x - ASSEMBLY_TURNS[turn].x, p.z - ASSEMBLY_TURNS[turn].z) < 5) turn++;
      if (turn >= ASSEMBLY_TURNS.length - 1) turn = -1;
    }
    if (turn === F.roadTurn) return;
    F.roadTurn = turn;
    rt.unmark('road-turn');
    if (turn >= 0) rt.marker('road-turn', ASSEMBLY_TURNS[turn], '南の曲がり道', {});
  },
  dropLoads(rt) {
    const F = rt.flags;
    if (F.dropped || F.supplyThrough) return;
    F.dropped = true; F.droppedT = rt.t; F.supplyBlocked = true;
    if (K1211M && F.sallies) { for (const g of F.sallies) this.sendSortie(g); F.sortie = F.sallies.length - 1; F.nextSortie = rt.t + 35; }
    // 12/23 05:40 UTC クラウド 三木の一時間の持ち主（act bot 0440-2：①が百八十秒と長く、荷を落とした時には城を出た組が尽き、木戸の六十m 内に敵も無く、
    //   ②「平田の木戸で、別所勢を止める」が一度も出ずに③へ飛んだ）：荷を落とした時に城兵が一人も残っていなければ、布陣の別所の塊を二つ木戸へ走り込ませ
    //   （兵は足さない・数と強さ同じ）、四十五秒は「木戸の辺りに敵が居ない」の逃げ道で進めない（本人の二討ちか、二百秒の上限で進む＝止まらない）。?k1223gw=0 で前
    if (K1223GW && F.sallies && F.sallies.every(gone)) {
      if (chargeFujinBlocks(rt, GATE, { n: 2, min: 4, maxD: 320 })) F.gateWaitT = rt.t + 45;
    }
    F.loadClosed = [false, false];
    this.roadTurn(rt);
    // 西の護衛を退けた同じ槍組を木戸へ戻す。西の旧い持ち場に留めない。
    if (!gone(F.guard)) {
      F.guard.order = 'path'; F.guard.march = true; F.guard.dest = null; F.guard.focus = null;
      F.guard.path = [[-104, -44], [GATE.x, GATE.z]]; F.guard.pathIdx = 0;
      for (const u of F.guard.units) { u.target = null; u.watch = null; }
      F.guard.onArrive = q => { q.order = 'hold'; q.march = false; q.onArrive = null; };
    }
    rt.unmark('road');
    rt.marker('hirata', GATE, () => placeLabel(rt, GATE, '平田の木戸'), {});
    rt.obj('main', '平田の木戸で、城兵を止めよ', 'main');
    rt.award((t) => t.side.push('護衛を退け、兵糧を止めた'), '城への兵糧を止めた');
    // 阻止は追加の補給がない事。城の既存の兵糧を四日分消す処理は呼ばない。
    const c = F.carts.center();
    flee(F.carts, -1, 0);
    rt.say('組頭', '荷は止めた！　柵を回り、平田の木戸を守れ！', 4);
    F.loads = [{ x: c.x - 3, z: c.z + 2 }, { x: c.x + 4, z: c.z - 3 }];
    // 俵の回収は任意。五つの目標と別の任務札を増やさない。
    F.loads.forEach((q, i) => {
      for (let j = 0; j < 4; j++) {
        const mesh = F.sacks[i * 4 + j].mesh;
        const x = q.x + (j % 2) * 1.2, z = q.z + Math.floor(j / 2) * 1.2;
        mesh.position.set(x, rt.world.heightAt(x, z), z); mesh.visible = true;
      }
      rt.marker('ld' + i, q, () => placeLabel(rt, q, i === 0 ? '一束目の俵' : '二束目の俵', 3), { h: 2 });
      rt.addInteract('ld' + i, q, '俵を押さえる', () => this.take(rt, i), { r: 3, hold: 1.4 });
    });
  },
  loadAvailable(rt, i) {
    const F = rt.flags, q = F.loads[i];
    for (let j = 0; j < 4; j++) {
      const s = F.sacks[i * 4 + j];
      if (!s.stored && s.mesh.parent === rt.scene &&
        Math.hypot(s.mesh.position.x - q.x, s.mesh.position.z - q.z) < 4) return true;
    }
    return false;
  },
  take(rt, i) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive || !F.dropped || F.step !== 1 || !Number.isInteger(i) || i < 0 || i >= F.loads.length || F.loadTaken?.[i] || F.loadClosed[i] || !this.loadAvailable(rt, i)) return;
    if (!F.loadTaken) F.loadTaken = [false, false];
    F.loadTaken[i] = true; F.taken++;
    rt.uninteract('ld' + i); rt.unmark('ld' + i);
    const label = i === 0 ? '一束目の兵糧を押さえた' : '二束目の兵糧を押さえた';
    rt.award((t) => t.side.push(label), label);
  },
  haulArrive(rt, h) {
    const F = rt.flags, s = h.sack;
    if (!s || F.ending || rt.over || !mikiHaulerReady(h.u)) return;
    if (!h.carrying) {
      // 要だけの到着では運ばない。本物の担ぎ手が俵の所へ来た時だけ持ち上げる。
      if (Math.hypot(h.u.pos.x - s.mesh.position.x, h.u.pos.z - s.mesh.position.z) > 2.5) {
        h.g.onArrive = h.arrive; return;
      }
      h.carrying = true; rt.scene.remove(s.mesh); h.u.mesh.add(s.mesh);
      s.mesh.position.set(0, 1.05, 0.15); s.mesh.rotation.y = 0;
      s.mesh.scale.set(1 / h.u.mesh.scale.x, 1 / h.u.mesh.scale.y, 1 / h.u.mesh.scale.z);
      h.g.path = h.back; h.g.pathIdx = 0; h.g.onArrive = h.arrive;
    } else {
      if (Math.hypot(h.u.pos.x - h.store.x, h.u.pos.z - h.store.z) > 2) {
        h.g.onArrive = h.arrive; return;
      }
      h.u.mesh.remove(s.mesh); rt.scene.add(s.mesh);
      s.mesh.scale.set(1, 1, 1);
      const n = F.storedLoads++;
      const x = HIRATA.x - 2 + (n % 4) * 1.1, z = HIRATA.z + 7 + Math.floor(n / 4) * 1.1;
      s.mesh.position.set(x, rt.world.heightAt(x, z), z);
      s.stored = true; s.worker = null; h.sack = null; h.carrying = false;
      h.g.order = 'hold'; h.g.onArrive = null;
    }
  },
  haulLoads(rt) {
    const F = rt.flags;
    if (!F.dropped) return;
    for (const h of F.haulers) {
      if (!mikiHaulerReady(h.u)) {
        if (h.sack) {
          const s = h.sack;
          if (h.carrying) {
            h.u.mesh.remove(s.mesh); rt.scene.add(s.mesh); s.mesh.position.copy(h.u.pos); s.mesh.scale.set(1, 1, 1);
          }
          s.worker = null; h.sack = null; h.carrying = false; h.paused = false;
        }
        continue;
      }
      // 寄せ手が近い間は運搬を止める。回収待ちを勝敗の条件にしない。
      let danger = false;
      // 大村の決戦後に出る城兵も含める。倒れた敵のそばで待ち続けない。
      for (const u of rt.army.units) {
        if (u.team === 1 && mikiFighting(u) &&
          Math.hypot(u.pos.x - h.u.pos.x, u.pos.z - h.u.pos.z) < 14) { danger = true; break; }
      }
      if (danger) { if (h.sack) { h.g.order = 'hold'; h.paused = true; } continue; }
      if (h.paused) { h.paused = false; if (h.sack) h.g.order = 'path'; }
      if (h.sack) continue;
      // 荷を止めたら回収を始める。本人の手柄の操作を待って立ち尽くさない。
      for (const s of F.sacks) {
        if (s.stored || s.worker) continue;
        h.sack = s; s.worker = h;
        h.out[2][0] = s.mesh.position.x; h.out[2][1] = s.mesh.position.z + 1;
        h.g.order = 'path'; h.g.path = h.out; h.g.pathIdx = 0; h.g.march = true; h.g.onArrive = h.arrive;
        break;
      }
    }
    // 運び去った俵の場所へ戻らせない。回収済みの荷は本人の戦功に数えない。
    // 12/25 F84（K564・K727）：段の記録から続けると flags の真偽（loadsRetired）だけ戻り、荷の並び（loads）が無いまま読んで毎コマ投げた。並びが無い間は見ない
    if (F.loadsRetired || !Array.isArray(F.loads)) return;
    for (let i = 0; i < F.loads.length; i++) {
      if (F.loadTaken?.[i] || F.loadClosed[i] || this.loadAvailable(rt, i)) continue;
      F.loadClosed[i] = true;
      rt.unmark('ld' + i); rt.uninteract('ld' + i);
    }
    if (F.taken < 2 && F.loads.every((q, i) => F.loadTaken?.[i] || F.loadClosed[i])) {
      F.loadsRetired = true; rt.objRemove('loads');
    }
  },
  omura(rt) {
    const F = rt.flags;
    if (F.step !== 1 || F.ending || rt.over || !rt.player.u.alive) return;
    F.step = 2; F.stepT = rt.t; rt.setPhase('omura');
    mikiReserveFill(rt);   // K1224RF：上限150 で削れた大村の別所勢・三太夫の先手の兵を③の始めに坂の上へ足す
    // 12/11 kaito_play_1211 の15（味方が急に消える）：井楼の上の三人を本人の十八m で一度に消していた→大村の段でも井楼に残す（狙われない・数は同じ）
    if (!K1211M) for (const g of [F.hirataTowerShoot]) if (g?.units) for (const u of g.units) if (u.alive && !u.gone) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }   // K499 平田の井楼の撃ち手を下ろす
    // 出撃済みの新手は待つ備の一覧から外れているため、組の印から拾って城へ退かせる。
    // 本来の大村の別所勢は残す。兵の位置や命は書き換えない。
    for (const g of rt.army.groups) if (g.isReserve && g.team === 1 && !g.routed) {
      g.noRout = false; g.stay = false; g.fire = false; g.focus = null;
      flee(g, 1, .4);
      for (const u of g.units) { u.watch = null; u.aiT = 0; }
    }
    // 12/05 11:55 UTC クラウド 三木の持ち主（K582 一戦の長さ：位置の記録で、秀吉の手は 119・130秒に坂の下へ着くのに、本人は平田の北で
    //   「城から出た別所勢」の残り（move のまま九〜二十二人）を追って回り、坂の下へ着くのが 188・217秒）：使番の「平田の城兵は退いた」の通り、
    //   ③の始めに平田の出撃の残りを城へ退かせる（兵の数・強さは同じ。討たずに残った者は城へ逃げる）
    for (const g of F.sallies || []) if (!gone(g)) { g.noRout = false; g.focus = null; g.onArrive = null; flee(g, 1, .4); }
    // 12/12 20:15 UTC クラウド 三木の持ち主（act bot --mobile 1954 の位置の記録：②で平田の口へ走り込ませた布陣の塊（毛利の搬入の護衛 1 一・二 ほか三十余人）が
    //   ③の後も口の前 (-93,-75) に構えたまま居座り、大村坂への道で本人が寄られて退き（避）、③が二百十秒・本人の討0）：
    //   「平田の城兵は退いた」の通り、③の始めに元の持ち場へ歩いて戻す（討たず・消さず・兵の数と強さは同じ・道では打ち合わない・?k1212w=0 で前）
    if (K1212W) for (const { g, at } of F.fjCharged || []) if (!gone(g) && !g.routed) {
      g._charge = false; g.allOutRun = false; g._fjGo = false; g.focus = null; g.noEngage = true; g.seekRange = 0; g.aggro = 0;
      for (const u of g.units) { u.target = null; u.watch = null; }
      move(g, at.x, at.z);
    }
    // 12/23 04:30 UTC クラウド 三木の一時間の持ち主（12/23 01:55 の行の［未］：act bot 0118 の失の回、③の間に本人が平田の付城の柵の内 (-79,-71) で
    //   「別所の城下の備 1〜5」二十五〜三十人に三百秒寄られ続け、大村へ集まれず負け。城下の備は布陣の塊なので上の fjCharged に入らず、
    //   全力の寄せ・布陣の起こしが掛かったまま平田に残っていた。歩いて戻すと本人の脇を通り、また起こされた＝12/23 01:55 の試し）：
    //   使番の「平田の城兵は退いた」の通り、③の始めに平田の百m 内に残る城下の備を城兵と同じく城へ退かせる（討たず・消さず・数と強さは同じ。
    //   退く組は routed なので全力の寄せ・布陣の起こしに拾われない・?k1223jk=0 で前）
    if (K1223JK) for (const g of rt.army.groups) {
      // 12/23 07:20 UTC 同じ持ち主（act bot --mobile 0652-2 の失：③の三百秒、本人は平田の木戸の前 (-67,-26) で命1まで削られ、
      //   「毛利の搬入の護衛 1 一・二」十〜十六人に寄られて避けたまま平田の周りを逃げ回り、大村へ集まれず負け。0652 も③が二百二十七秒）：
      //   木戸へ走り込ませた毛利の護衛の塊も、城下の備と同じく③の始めに退かせる（討たず・消さず・数と強さは同じ・?k1223mr=0 で前）
      if (g.team !== 1 || g.routed || gone(g) || !(K1223MR ? /城下の備|毛利の搬入の護衛/ : /城下の備/).test(g.name || '')) continue;
      const c = g.center();
      if (Math.hypot(c.x - GATE.x, c.z - GATE.z) > 100) continue;
      g.noRout = false; g.focus = null; g.onArrive = null; g.stay = false; g._charge = false; g.allOutRun = false;
      flee(g, 1, .4);
    }
    // 11/18 クラウド kaito2（陣の厚み）：大村の段で兵糧隊の護衛（毛利の搬入の手・本物の兵）が西の百歩先に立ったまま遊び、
    //   本人の30〜60m の敵が4人まで痩せた。大村坂の西の脇へ寄せ、別所勢と並んで秀吉の手に当たらせる（兵は足さない）。
    const supplyGuard = rt.army.groups.find((g) => g.team === 1 && g.name === '兵糧隊の護衛' && !g.routed && !gone(g));
    if (supplyGuard) { supplyGuard.stay = false; supplyGuard.held = false; move(supplyGuard, OMURA.x - 22, OMURA.z - 2, 'attack'); }
    // 未明の搬入阻止から朝の反撃へ。兵の損失と手傷は持ち越す。
    rt.world.setTime('morning');
    // 西の坂で列を立て直す間に夜が明ける。共通の空の移ろいを使い、光を追加しない。
    if (rt.world.fade) rt.world.fade.dur = 240;   // 11/6 fixc1901_miki（二2・九7）：朝靄の白みを長く。三分で真昼にしない
    F.routeIndex = 0;
    rt.unmark('road'); rt.unmark('hirata'); rt.unmark('hirata-foe'); F.hirataFoe = null;
    F.loadsRetired = true; rt.objRemove('loads');
    for (const id of ['ld0', 'ld1']) { rt.unmark(id); rt.uninteract(id); }
    rt.obj('main', GOAL_LINES[2], 'main');
    this.routeTick(rt);
    this.commandSignal(rt, 'nobiki', '合図：低い法螺貝と間を空けた退き太鼓。大村へ退け');
    rt.marker('omura', OMURA, () => placeLabel(rt, OMURA, '大村の持ち場', OMURA.r), {});
    // 12/26 03 UTC クラウド 三木の一時間の持ち主（01:00 の行の【未】0054-2：物見の逃げ待ちの四十秒、本人に印が無く坂の下で立ち尽くし、
    //   立て直した物見にも自分から向かえず討0）：懸かれの前、本人が坂の下に着いて物見をまだ一人も討っていない間は、坂の下の六十m 内の
    //   物見（逃げる者も含む）の一番近い者に赤い印を出す（平田の城兵の印と同じ型・半秒ごとに選び直し・兵の数と強さは同じ・?k1226sm=0 で前）
    if (K1226SM) rt.marker('mk-scout', () => mikiScoutPin(rt), '別所の物見', { red: true, guideAlways: true });
    // K1226JW：⑤「別所甚太夫を自分で討つ」の間、甚太夫が戦える形で本人から十五m より遠い時は甚太夫に赤い印（物見の印と同じ型・兵の数と強さは同じ・?k1226jw=0 で前）
    if (K1226JW) rt.marker('mk-jin', () => { const jin = F.jint, P = rt.player.u; return F.step === 2 && F.mk5Seen && !F.jintTaken && P?.alive && mikiFighting(jin) && Math.hypot(jin.pos.x - P.pos.x, jin.pos.z - P.pos.z) > 15 ? jin.pos : null; }, '別所甚太夫', { red: true, guideAlways: true });
    // 行き先は missionPin の金の▼一つ。地面の輪を重ねない。
    // 到着・勝敗は下の更新で引き続き OMURA.r を使う。
    rt.say('使番', F.taniDead ? '谷大膳様、討死！　大村坂の下の味方へ退け！' : '平田の敵は退いた！　大村坂の下で味方に加われ！', 5);
    // 谷大膳は見せている組と別の持ち場。見える兵を秒数で殺さない。
    // 討死の知らせを受ける近くの組だけが動揺する。損失を戻さず、西の道への後退と再集結へつなぐ。
    for (const g of [F.guard, F.hgun, F.hirata]) {
      if (gone(g)) continue;
      g.morale = Math.max(0, g.morale - 8);
    }
    // 柵を横切る直線の下知を避け、槍・鉄砲・大将の順で西の坂へ回る。
    // 11/6 fixc1901_miki（一5・九4・二4）：味方は隊のまま坂の下（OMURA_FOOT）へ走って並ぶ。懸かるのは秀吉が着いてから（omuraTick）
    // 駆けつけの途中なら、まだ通っていない曲がり角から続ける。
    // 平田が早く決着した時も東の道を飛ばさず、十二秒後の下知を待たずに騎馬の速さで来る。
    // 縦隊の後列は通り過ぎた道もたどる。前半を切ると後列の持ち場が道から外れ、到着待ちが続く。
    for (const [g, x, z, then] of [
      // 11/18 23:45 クラウド（写真⑥②「坂に味方の塊が写らない」）：槍組・平田の守り・秀吉の手は坂の下の線より三〜四歩坂の側へ並べ、
      //   坂を見上げる本人の肩越しの画に味方の列が入るように（後ろ・横に隠さない）。鉄砲は一歩後ろのまま
      [F.guard, OMURA_FOOT.x + 2, OMURA_FOOT.z - 3, 'hold'],
      [F.hirata, OMURA_FOOT.x - 9, OMURA_FOOT.z - 1, 'hold'],
      [F.hgun, OMURA_FOOT.x + 12, OMURA_FOOT.z + 6, 'hold'],
      [F.hide, OMURA_FOOT.x + 14, OMURA_FOOT.z - 2, 'hold'],   // 秀吉は合流範囲内の東で馬廻と指揮する。進路は HIDE_PATH とそろえる。
    ]) {
      if (gone(g) || g === F.hide && F.hideRetired) continue;
      // 既に坂へ向かう救援はそのまま続ける。着いた列を古い角へ引き返させない。
      // 障害物を避ける点が追加されても、同じ救援の経路なら先頭へ巻き戻さない。
      if (g === F.hide && F.hidePath && g.path === F.hidePath) continue;
      const formation = g === F.hide ? 'line' : g.formation;
      // 行軍の並びでは後列が角を直進し、平田の柵際で止まる。
      // 坂の下までは二列縦隊で同じ道をたどり、着いてから元の陣形へ戻す。
      g.order = 'path'; g.march = false; g.dest = null;
      g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true;
      // 秀吉の手は東の陣から坂の東を回って大村坂の後ろへ（柵を挟まない）
      // 木戸からの区間を残す。西の角を始点にすると、縦隊の後列の持ち場が
      // 次の区間の逆向き（川側）へ延び、角に残った兵が列へ戻れなくなる。
      g.path = g === F.hide ? HIDE_PATH.slice()
        : [[GATE.x, GATE.z], [-104, -48], [-100, -64], [-94, -78], [-80, -84], [x, z]];
      // 12/12 17:00 UTC クラウド 三木の持ち主（act bot --mobile 1652 の位置の記録：③の始めに秀吉の手が平田の東 (-35,-63) にいても、道の始め＝平井山の陣 (190,-118) から
      //   歩き直し、383〜466秒に東の (98〜109,-70) へ戻って「羽柴秀吉の手」6人が重なって止まった★★。本人も付いて東へ行き、懸かりが 597秒・一戦 1163秒まで延びた）：
      //   陣から六十m より離れている時は、今の所から一番近い道の区間へつなぐ（兵は移さず歩かせる。道は既存の HIDE_PATH・?k1212h=0 で前）
      if (g === F.hide && K1212H) {
        const c = g.center();
        if (Number.isFinite(c.x) && Math.hypot(c.x - HIDE_SEAT.x, c.z - HIDE_SEAT.z) > 60) {
          let next = 1, nearest = Infinity;
          for (let i = 1; i < HIDE_PATH.length; i++) { const d = lineDistance(c.x, c.z, ...HIDE_PATH[i - 1], ...HIDE_PATH[i]); if (d < nearest) { nearest = d; next = i; } }
          g.path = [[c.x, c.z], ...HIDE_PATH.slice(next)];
        }
      }
      if (g === F.hide) F.hidePath = g.path;
      g.pathIdx = 0;
      if (g === F.hide) g.speed = Math.max(g.speed || 0, 5);
      g.onArrive = (q) => { q.order = then; q.march = false; q.formation = formation; q.facing = Math.PI; q.onArrive = null; };
    }
    // 同じ後列を槍組に続かせる。位置の入れ物は一度だけ作り、毎コマ使い回す。
    const rear = { x: 0, z: 0, facing: 0 };
    F.hideMass.follow(() => {
      const guard = this.omuraGuard(rt);
      if (F.ending || rt.over || !guard) return null;
      let x = 0, z = 0, n = 0;
      for (const u of guard.units) {
        if (!u.alive || u.fleeing || u.woundOut || u.noTarget) continue;
        x += u.pos.x; z += u.pos.z; n++;
      }
      if (!n) return null;
      rear.x = x / n; rear.z = z / n; rear.facing = guard._face ?? guard.facing;
      return rear;
    }, { gap: 18 });
    // 大村の別所勢は坂の上で構えて待つ。懸かるのは omuraTick（秀吉の手が並んでから）
    if (false) {
      F.reserve.order = 'attack'; F.reserve.formation = 'yari';
      F.reserve.focus = null; F.reserve.dest = null; F.reserve.onArrive = null;
      F.reserve.aggro = 12; F.reserve.seekRange = 24;
      for (const u of F.reserve.units) { u.target = null; u.watch = null; }
      // 平田まで寄せた控えも、味方と同じ柵の外を回る。柵へ直進して取り残さない。
      if (Math.hypot(F.reserve.anchor.x - OMURA.x, F.reserve.anchor.z - OMURA.z) > 24) {
        F.reserve.order = 'path'; F.reserve.march = true;
        F.reserve.path = [[GATE.x - 8, GATE.z], [-104, -48], [-100, -64], [-94, -78], [-80, -84], [OMURA.x, OMURA.z]];
        F.reserve.pathIdx = 0;
        F.reserve.onArrive = q => { q.order = 'attack'; q.march = false; q.onArrive = null; };
      }
    }
  },
  // 谷大膳の討死（平田の木戸で城兵と戦い、討たれる）。目の前で見せ、知らせを出す
  taniTick(rt) {
    const F = rt.flags, u = F.taniU;
    if (!u || F.taniDead) return;
    if (!u.alive) {
      F.taniDead = true;
      // 大村へ移った後の討死で、済んだ木戸の守備へ呼び戻さない。
      rt.say('組頭', F.step === 1
        ? '谷大膳様、討死！　平田の木戸を守り抜け！'
        : '谷大膳様、討死！　大村坂で味方と列を保て！', 4);
      for (const g of [F.guard, F.hirata]) if (!gone(g)) g.morale = Math.max(0, g.morale - 6);
      return;
    }
    if (F.step !== 1) return;
    // 討死の場面も実際に刃が届く所だけ。木戸の近くにいるだけの敵や柵越しの敵に討たせない。
    let killer = null, kd = Infinity;
    for (const g of F.sallies) for (const e of g.units) {
      // 倒れる途中や後送中の城兵に、谷大膳を討たせない。
      if (!mikiFighting(e) || e.type === 'gun' || e.type === 'bow') continue;
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > Math.min(3.2, (e.reach || 1.8) + .4) || Math.abs(e.pos.y - u.pos.y) > 1.5 ||
        rt.army.terrainBlocks(e.pos, u.pos) || rt.army.wallBetween(e.pos, e.team, u.pos)) continue;
      if (d < kd) { kd = d; killer = e; }
    }
    if (!killer) { F.taniNearT = null; return; }
    if (F.taniNearT == null) F.taniNearT = rt.t;
    if (rt.t - F.taniNearT > 20 || gone(F.hirata)) {
      u.fleeing = false; u.invuln = false; u.hp = 0; rt.army.kill(u, killer);
      // この直後の城兵の確認で大村へ移る場合も、討死の記録と知らせを先に済ませる。
      if (!u.alive) this.taniTick(rt);
    }
  },
  // 12/12 20:45 UTC クラウド 三木の持ち主（台帳 9560 の［未］：②「平田の木戸で、別所勢を止める」が本人の討0のまま進んだ＝kaito 12/06「任務は本人がやらないと進まない」）：
  //   ②は、本人が木戸の六十m 内で敵を二人討ってから進む（城を出た組が尽きても、城下の備が木戸の六十m 内に残る間は待つ。
  //   木戸の辺りに敵が居ない時と、荷を落として二百秒たった時は今までどおり進む＝止まらない）。本人が二人を討つまでは
  //   本人の組の刃を四分の一に（③の物見と同じ手・組は受け止めて、討つのは本人。兵の数・強さ・寄せは同じ）。?k1212g=0 で前
  // 12/23 05:00 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0420・0420-3：①「大村道で、荷駄の護衛を討つ」が本人の討0 のまま済んだ。
  //   羽柴の槍組と本人の組が護衛を討ち尽くし、gone(F.escort) で荷が落ちる＝kaito 12/06「任務は本人がやらないと進まない」）：
  //   ②の木戸と同じ手。本人が①の間に敵を二人討つまでは、羽柴の槍組の刃を半分・本人の組の刃を四分の一に（受け止めて、討つのは本人。
  //   兵の数・強さ・寄せは同じ）。①が始まって二百秒たてば元へ（止まらない）。三分の一では 0433 で槍組が崩れて荷が抜けた（失）ので半分に。?k1223es=0 で前
  escortKumiTick(rt) {
    const F = rt.flags;
    if (F.step === 1 && F.escT == null) F.escT = rt.t;
    const live = F.step === 1 && !F.dropped && !F.supplyThrough && (F.escK || 0) < 2 && !gone(F.escort) && rt.t - F.escT < 200;
    if (live && !F.escKumi) {
      F.escKumi = new Map();
      for (const g of rt.army.groups) if (g.team === 0 && (g.isPlayerSquad || g === F.guard)) { F.escKumi.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * (g === F.guard ? 0.5 : 0.25); }
    } else if (!live && F.escKumi) {
      for (const [g, m] of F.escKumi) g.dmgMult = m;
      F.escKumi = null;
    }
    // 12/26 11:15 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1107-2：①「大村道で、荷駄の護衛を討つ」が八十四秒・本人の討0 のまま荷が落ちた。
    //   本人は護衛の二十五m 内に二十四〜三十一人と居たが、刃を弱めていたのは本人の組と西の槍組だけで、ほかの味方の組が護衛を二十人討ち崩した〔K1497・kaito 12/06「任務は本人がやらないと進まない」〕）：
    //   ①の間、護衛の九十m 内に居る本人の組でも西の槍組でもない味方の組の刃を四割に（②の K1225GA と同じ型・二秒おきに寄った組も足す・①が済むか二百秒で元へ・兵の数と強さは同じ・?k1226ea=0 で前）
    if (K1226EA) {
      if (live && !(rt.t - (F.eaT ?? -9) < 2)) {
        F.eaT = rt.t;
        F.escAlly ??= new Map();
        const c = F.escort.units.find((x) => x.alive && !x.gone && !x.fleeing)?.pos;
        if (c) for (const g of rt.army.groups) {
          if (g.team !== 0 || g.isPlayerSquad || g === F.guard || g.civ || F.escAlly.has(g)) continue;
          const u = g.units?.find((x) => x.alive && !x.gone);
          if (u && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 90) { F.escAlly.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * 0.4; }
        }
      } else if (!live && F.escAlly) {
        for (const [g, m] of F.escAlly) g.dmgMult = m;
        F.escAlly = null;
      }
    }
  },
  gateKumiTick(rt) {
    const F = rt.flags;
    const live = F.step === 1 && F.dropped && (F.gateK || 0) < 2;
    if (live && !F.gateKumi) {
      F.gateKumi = new Map();
      for (const g of rt.army.groups) if (g.isPlayerSquad && g.team === 0) { F.gateKumi.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * 0.25; }
    } else if (!live && F.gateKumi) {
      for (const [g, m] of F.gateKumi) g.dmgMult = m;
      F.gateKumi = null;
    }
    // 12/25 09:40 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0854・0854-2：②「平田の木戸で、別所勢を止める」が八十〜百秒・本人の討0
    //   ＝刃を四分の一にしていたのは本人の組だけで、木戸の周りの他の味方の組〔護りの組・寄せの列〕が城兵を先に討ち尽くした〔K1497・kaito 12/06「任務は本人がやらないと進まない」〕）：
    //   ②の間、木戸の九十m 内に居る本人の組でない味方の組の刃を四割に（段6 の deshiro.js の allyMult と同じ型・二秒おきに寄って来た組も足す・②が済めば元へ・兵の数と強さは同じ・?k1225ga=0 で前）
    if (K1225GA) {
      if (live && !(rt.t - (F.gaT ?? -9) < 2)) {
        F.gaT = rt.t;
        F.gateAlly ??= new Map();
        for (const g of rt.army.groups) {
          if (g.team !== 0 || g.isPlayerSquad || g.civ || F.gateAlly.has(g)) continue;
          const u = g.units?.find((x) => x.alive && !x.gone);
          if (u && Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) < 90) { F.gateAlly.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * 0.4; }
        }
      } else if (!live && F.gateAlly) {
        for (const [g, m] of F.gateAlly) g.dmgMult = m;
        F.gateAlly = null;
      }
    }
    // 12/25 08:50 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0600-3：②「平田の木戸で、別所勢を止める」が百二十一秒・本人の討0〔K1497 走っただけ・味方任せの達成〕。
    //   位置の記録 w1_pos3 の 219〜294秒で本人は木戸の南 (-76,-71) で命0〜15・息1〜2 のまま避けに入り、二〜五人に囲まれ続けて刃が振れなかった＝城を出た組が皆本人へ向く囲ませ過ぎ。段6 の K1225TW2 と同じ手）：
    //   ②の間、本人の息が三十を切ったら城を出た組の狙いを本人から外し（元は sortieArrive の本人）、息が五十へ戻れば本人へ戻す（数・強さ・刻は同じ・?k1225gt=0 で前）
    if (K1225GT && F.sallies) {
      const me = rt.player.u, sta = rt.player.sta ?? 100;
      if (live && me.alive && sta < 30 && !F.gtOff) {
        F.gtOff = [];
        for (const g of F.sallies) if (!gone(g) && g.focus === me) { g.focus = null; F.gtOff.push(g); }
      } else if (F.gtOff && (!live || !me.alive || sta >= 50)) {
        for (const g of F.gtOff) if (live && me.alive && !gone(g) && g.focus == null && g.order === 'attack') g.focus = me;
        F.gtOff = null;
      }
    }
  },
  // 大村坂：実際に秀吉の手が着き、本人も坂の下に並んでから懸かる。
  // 11/19 04:25 クラウド持ち主（act bot 3回：③の物見八人の本人の討ち取り 1・1・0。物見は本人へ掛かるが、本人の組の足軽が先に斬り伏せる）：
  //   物見が坂の下に生きている間だけ、本人の組の刃を四分の一に（組は受け止めて、討つのは本人。物見が消えれば元の刃へ）
  scoutKumiTick(rt) {
    const F = rt.flags;
    // 11/19 04:30 同じ回（位置の記録）：物見は本人から二十m余りで本人を狙うが、組の足軽に当たると相手を組へ替え、本人の横で組と斬り合ったまま三十秒で逃げた
    //   →物見は本人が三十m 内なら組より本人へ打ち込み（focusMeFirst・田野と同じ）、三十秒でなく四十五秒は留まる（beats の life）
    // 12/19 15 UTC クラウド 三木の持ち主（重さ）：毎コマ全組を filter して物見の組を探していた（一コマごとに配列を作る）→組の数が変わった時と一秒ごとだけ探し直す（同じ組・同じ答え・?k1219sf=0 で前）
    const GA = rt.army.groups;
    if (K1219SF_OFF || rt._mkScoutGN !== GA.length || !(rt.t - (rt._mkScoutGT ?? -9) < 1)) {
      rt._mkScoutGN = GA.length; rt._mkScoutGT = rt.t;
      rt._mkScouts = GA.filter((g) => g.isBeat && g.name === '坂を下りた別所の物見');
    }
    const scouts = rt._mkScouts;
    for (const g of scouts) if (!g.focusMeFirst && rt.player.u) { g.focusMeFirst = true; g.focusMeRange = 30; g.focus = rt.player.u; }
    // 12/27 22:45 UTC クラウド 三木の一時間の持ち主（K1497・act bot --mobile 描かず 2218：③の物見七人のうち本人が一人討つと残りが恐れで背を向けて逃げ、
    //   ③が本人の討1 で済んだ。2223 の POSLOG_X でも着いて七秒で本人が三人討つと四人が逃げ、物見の斬り合いは七秒）：
    //   本人が物見を三人討つまでは物見の組を不退転（noRout）にし、四人目からは元どおり崩れる（人数・強さ・刻・場面の八十秒と九十秒の救いは同じ・?k1227sp=0 で前）
    if (K1227SP) for (const g of scouts) {
      const hold = F.step === 2 && !F.omuraGo && (F.scoutPK || 0) < 3;
      if (hold && !g.noRout) { g.noRout = true; g._mkSP = true; }
      else if (!hold && g._mkSP) { g.noRout = false; g._mkSP = false; }
    }
    // 1/02 08:40 UTC クラウド 三木の一時間の持ち主（act bot --mobile 描かず 0814・0820・0827 の三本とも③「大村坂の下で、別所の物見を討つ」が本人の討0 のまま済んだ。
    //   POSLOG_X で討った者を数えると、立て直した物見七人のうち四人を三〜十秒で「羽柴の備 平野の西 4 二」ほか味方の足軽が討ち、半ば討たれて場面の札が崩れ（scene_beats の st2）、
    //   残りは逃げ消えた＝味方の刃を四分の一にしても、名の無い兵への一太刀の下限〔army_combat の severity〕で四太刀で倒れ、囲む味方が多いと数秒で尽きた）：
    //   本人が物見を三人討つまで（K1227SP と同じ間）、物見の一人一人を「本人の手で」（takeNonPlayer 0＝味方の刃は受け止めるだけ）にし、四人目からは元へ
    //   （兵の数・強さ・本人の刃・場面の刻〔八十秒〕と九十秒の救いは同じ・毎コマの仕事は組の印を見るだけ・?k0102sn=0 で前）
    if (K0102SN) for (const g of scouts) {
      const hold = F.step === 2 && !F.omuraGo && (F.scoutPK || 0) < 3;
      if (hold && !g._mkSN) { g._mkSN = true; for (const u of g.units) u.takeNonPlayer = 0; }
      else if (!hold && g._mkSN) { g._mkSN = false; for (const u of g.units) u.takeNonPlayer = undefined; }
    }
    // 12/19 03 UTC クラウド 三木の持ち主（act bot --mobile 3本で③「大村坂の下で、別所の物見を討つ」が討0のまま九十秒の救いで進んだ。
    //   位置の記録 POSLOG：物見八人は持ち場 (-93,-126) のまま、兵だけが坂の五百m 南 (-135,-608) に立ち、毎秒二m で歩いて来て六十秒たっても坂の下へ着かなかった）
    //   →物見の兵が坂の下から百m より遠い時は、見えない時に限り坂の上（坂の下より三十m 北）へ置き直し、本人へ下りて来させる（数・強さ・刻は同じ・?k1219sc=0 で前）
    // 12/27 08:30 UTC クラウド 三木の一時間の持ち主（05:00 の行の【未】0450-3 の POSLOG_X：③の物見を立て直すと、新しい七人は spawnGuard で画の外の
    //   坂の百二十m 余り奥に湧き、坂の上は本人に見えているので下の置き直しも効かず、本人は坂の下で四十四〜五十秒ピンも敵も無く立ち尽くした）：
    //   立て直した物見の組が本人から五十m より遠ければ、組の居る所も行く先も画に映っていない時に限り、本人の三十〜五十m の画の外（北・東西を先に）へ
    //   一度だけ置き直し、本人へ寄せる（同じ人数・同じ強さ・湧かせる兵は足さない・映っている兵は動かさない・?k1227sh=0 で前）
    if (K1227SH && F.step === 2 && !F.omuraGo && (F.scoutReArm || F.scoutReArm2 || F.scoutReArm3 || F.scoutReArm4) && rt.player.u?.alive) {
      const P = rt.player.u.pos;
      for (const g of scouts) {
        if (g._mkSH || !g.isBeat) continue;
        const al = g.units.filter((u) => u.alive && !u.gone && !u.fleeing);
        if (!al.length) continue;
        let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
        if (Math.hypot(cx - P.x, cz - P.z) <= 50) { g._mkSH = true; continue; }
        if (seenSpot(rt, cx, cz, 10)) continue;
        let q = null;
        for (const r of [32, 42, 52]) { for (const a of [0, 35, -35, 70, -70, 105, -105, 140, -140, 180]) {
          const t = a * Math.PI / 180, x = P.x + Math.sin(t) * r, z = P.z - Math.cos(t) * r;   // 0°＝北（坂の上・別所の側）
          if (rt.world?.walkable?.(x, z) === false || seenSpot(rt, x, z, 8)) continue;
          if (rt.army.wallBetween && rt.army.wallBetween(P, -1, { x, z })) continue;
          q = { x, z }; break;
        } if (q) break; }
        if (!q) continue;
        al.forEach((u, i) => {
          const x = q.x + (i % 4 - 1.5) * 1.6, z = q.z + Math.floor(i / 4) * 1.6;
          if (rt.world?.walkable?.(x, z) === false) return;
          u.pos.x = x; u.pos.z = z; u.warpedOnce = true;
          if (u.moveTo) { u.moveTo.x = P.x; u.moveTo.z = P.z; }
        });
        g.anchor = { x: q.x, z: q.z }; g.order = 'attack'; g.dest = null; g.focus = rt.player.u; g._mkSH = true; g._mkNear = true;
        F._mkShN = (F._mkShN || 0) + 1;
      }
    }
    if (!K1219SC_OFF && F.step === 2 && !F.omuraGo) for (const g of scouts) {
      if (g._mkNear) continue;
      const al = g.units.filter((u) => u.alive && !u.gone && !u.fleeing);
      if (!al.length) continue;
      let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
      if (Math.hypot(cx - OMURA_FOOT.x, cz - OMURA_FOOT.z) <= 100) { g._mkNear = true; continue; }
      const top = { x: OMURA_FOOT.x, z: OMURA_FOOT.z - 30 };
      if (seenSpot(rt, top.x, top.z, 8) || seenSpot(rt, cx, cz, 8)) continue;
      al.forEach((u, i) => {
        const x = top.x + (i % 4 - 1.5) * 1.6, z = top.z - Math.floor(i / 4) * 1.6;
        if (rt.world?.walkable?.(x, z) === false) return;
        u.pos.x = x; u.pos.z = z; u.warpedOnce = true;
        if (u.moveTo) { u.moveTo.x = OMURA_FOOT.x; u.moveTo.z = OMURA_FOOT.z; }
      });
      g.anchor = { x: top.x, z: top.z }; g.order = 'attack'; g.dest = null; g.focus = rt.player.u; g._mkNear = true;
      (F._mkScoutWarp = (F._mkScoutWarp || 0) + 1);
    }
    // 12/26 09:40 UTC クラウド 三木の一時間の持ち主（07:45 の行の【未】0731-3 の位置の記録：③の 145→300秒、平田の木戸の外に「城から出た別所勢」の attack 一人が
      //   百五十秒居残り、本人にも味方にも寄らず立っていた＝③の始めの退きの後に分かれた組か立ち直った組）：懸かれの前、二秒ごとに平田の木戸の百二十m 内で
      //   崩れていない「城から出た別所勢」を城へ退かせる（討たず・消さず・兵の数と強さは同じ・?k1226sl=0 で前）
    if (K1226SL && F.step === 2 && !F.omuraGo && rt.t - (F._slT || 0) >= 2) {
      F._slT = rt.t;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || g.routed || g.isBeat || gone(g) || !/^城から出た別所勢/.test(g.name || '')) continue;
        const c = g.center();
        if (!Number.isFinite(c.x) || Math.hypot(c.x - GATE.x, c.z - GATE.z) > 120) continue;
        g.noRout = false; g.focus = null; g.onArrive = null; g.stay = false; g._charge = false; g.allOutRun = false;
        flee(g, 1, .4);
      }
    }
    // 12/25 21 UTC クラウド 三木の一時間の持ち主（act bot --mobile 2046 の位置の記録：本人が坂の下へ着く前に物見八人の内六人が味方に討たれ、③が本人の討0）：
    //   懸かれの前、本人が坂の下から四十五m より遠い間は物見を味方の的にしない（本人が近づけば元へ・兵の数・強さは同じ・?k1225sn=0 で前）
    if (K1225SN && F.step === 2 && !F.omuraGo && rt.player.u) {
      const P = rt.player.u.pos, far = Math.hypot(P.x - OMURA_FOOT.x, P.z - OMURA_FOOT.z) > 45;
      for (const g of scouts) for (const u of g.units) if (u.alive && !u.gone && !u.woundOut && !u.evacuatedWound) {
        if (far) { u.noTarget = true; u._mkSN = true; } else if (u._mkSN) { u.noTarget = false; u._mkSN = false; }
      }
    } else if (K1225SN && F.omuraGo && !F.mkSNDone) {
      F.mkSNDone = true;
      for (const g of scouts) for (const u of g.units) if (u._mkSN) { u.noTarget = false; u._mkSN = false; }
    }
    let live = false;
    if (F.step === 2) for (let gi = 0; gi < scouts.length && !live; gi++) { const UA = scouts[gi].units; for (let i = 0; i < UA.length; i++) { const u = UA[i]; if (u.alive && !u.gone && !u.fleeing) { live = true; break; } } }
    if (live) F.scoutsSeen = true;
    // 12/24 18:15 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1810 の位置の記録：③の 179〜220秒、物見二人が本人の一〜二m に四十秒居たが、
    //   本人は傍の坂の別所勢と斬り合って物見を討てず、物見は場面の刻（八十秒）が尽きて逃げ消え、③の物見の討0）：
    //   懸かれの前に限り、本人の八m 内に生きた物見が居る間は場面の刻を止める（延ばすのは合わせて六十秒まで・懸かれは今の九十秒の救いのまま・?k1224sl=0 で前）
    if (K1224SL && live && F.step === 2 && !F.omuraGo && rt.player.u?.alive) {
      const BS = F._beats, bi = (rt.def.beats || []).findIndex((b) => b.name === '坂を下りた別所の物見'), bs = BS && bi >= 0 ? BS.s[bi] : null;
      const P = rt.player.u.pos, dt = rt.t - (F._mkSlT ?? rt.t);
      if (bs && bs.st === 1 && dt > 0 && dt < 1 && (F._mkSlAdd || 0) < 60 && scouts.some((g) => g.units.some((u) => u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 8))) {
        bs.t0 += dt; F._mkSlAdd = (F._mkSlAdd || 0) + dt;
      }
    }
    F._mkSlT = rt.t;
    if (live && !F.scoutKumi) {
      F.scoutKumi = new Map(); F.scoutKumiT = rt.t;
      // 12/19 15 UTC クラウド 三木の持ち主（ledger 11438 の残り：物見が本人の三十m まで来ても、組の外の味方〔秀吉の手・槍組〕に三人討たれて崩れ、③が本人の討0で済んだ）：
      //   物見が生きている間は、組の外の味方も物見への刃を四分の一に（受け止めて、討つのは本人。物見が消えれば元へ。?k1219sk=0 で前）
      for (const g of rt.army.groups) if (g.team === 0 && (g.isPlayerSquad || !K1219SK_OFF && !g.civ)) { F.scoutKumi.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * 0.25; }
    } else if (!live && F.scoutKumi) {
      for (const [g, m] of F.scoutKumi) g.dmgMult = m;
      F.scoutKumi = null;
    }
    // 12/27 04:50 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0434-2 の位置の記録 POSLOG_X：③の 283→297秒、坂の下へ下りた物見七人が十四秒で本人の討0 のまま皆討たれた。
    //   物見の傍に居たのは「味方の新手」と羽柴秀吉の手＝刃を四分の一にするのは物見が湧いた時に居た組だけで、後から湧いた味方の新手は元の刃のまま〔K1497・kaito 12/06「任務は本人がやらないと進まない」〕）：
    //   物見が生きている間は二秒ごとに、後から湧いた味方の組も同じく四分の一に足す（②の K1225GA と同じ型・物見が消えれば元へ・兵の数と強さは同じ・?k1227sn=0 で前）
    else if (K1227SN && live && F.scoutKumi && !K1219SK_OFF && !(rt.t - (F._mkSnT ?? -9) < 2)) {
      F._mkSnT = rt.t;
      for (const g of rt.army.groups) if (g.team === 0 && !g.civ && !F.scoutKumi.has(g)) { F.scoutKumi.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * 0.25; }
    }
  },
  // 12/25 10:00 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0930・0930-2：④「大村坂で、別所三太夫の隊を討つ」が六十〜百五十秒・本人の討0
  //   ＝懸かれの後は坂の味方の手が皆元の刃で、三太夫の雑兵を本人より先に討ち尽くした〔K1497・kaito 12/06「任務は本人がやらないと進まない」〕）：
  //   懸かれから九十秒の内で④が残る間、坂の下の百m 内に居る味方の刃を四割（本人の組は四分の一）に（③の scoutKumi と同じ型・二秒おきに寄った組も足す・
  //   九十秒を過ぎれば元へ＝百五十秒の締めと刻限はそのまま・数と強さは同じ・?k1225fk=0 で前）
  fourKumiTick(rt) {
    if (!K1225FK) return;
    const F = rt.flags;
    const live = F.step === 2 && F.omuraGo && !F.mk5Seen && rt.t - (F.omuraGoT ?? rt.t) < 90 && this.missionOf(rt) === 3;
    if (live && !(rt.t - (F.fkT ?? -9) < 2)) {
      F.fkT = rt.t;
      F.fourKumi ??= new Map();
      for (const g of rt.army.groups) {
        if (g.team !== 0 || g.civ || F.fourKumi.has(g)) continue;
        const u = g.units?.find((x) => x.alive && !x.gone);
        if (u && Math.hypot(u.pos.x - OMURA_FOOT.x, u.pos.z - OMURA_FOOT.z) < 100) { F.fourKumi.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * (g.isPlayerSquad ? 0.25 : 0.4); }
      }
    } else if (!live && F.fourKumi) {
      for (const [g, m] of F.fourKumi) g.dmgMult = m;
      F.fourKumi = null;
    }
  },
  omuraTick(rt) {
    const F = rt.flags;
    this.fourKumiTick(rt);
    this.scoutKumiTick(rt);
    mikiOmuraChaseLeash(rt);
    if (F.step !== 2 || F.omuraGo) return;
    mikiSakiteLeash(rt);
    const p = rt.player.u.pos;
    const here = Math.hypot(p.x - OMURA_FOOT.x, p.z - OMURA_FOOT.z) < 18;   // 坂の下の田の畦まで（十六歩で並んで待ち続けた。11/8 bot）
    if (here && F.footT == null) {
      F.footT = rt.t;
      if (!F.hideArrived) rt.say('使番', K1211M ? '坂を下る別所の物見を討て！' : '秀吉様が来るまで、坂の上の別所勢を見張れ！', 4);   // 着いて六秒何も起きない所を無くす（K175）
    }
    // 秀吉（組の頭）か馬廻の誰かが坂へ着けば着いたとする。組の真ん中だけで見ると、田の東に残った者に引かれて
    //   着いても「着かない」ままになり、懸かりが始まらず期限で負けた（11/8 bot：頭は着き、真ん中は x 33 に残った）
    // 命が尽きた直後や後送中の騎馬は、まだ alive が残っていても援軍の到着に数えない。
    const hideHere = F.hide.units.some((u) => mikiFighting(u) &&
      Math.hypot(u.pos.x - OMURA_FOOT.x, u.pos.z - OMURA_FOOT.z) < 42);
    // 本人が待つ間に救援の持ち場だけが先へ進んでも、到着扱いにはしない。
    // 本人の到着前から見張り、三十秒進めない列は生きた先手の足元から既存の道へ組み直す。
    // 兵そのものは移さず、付城の北を回って実際に歩いて合流させる。
    if (!hideHere && !F.hideArrived) {
      let lead = null, distance = Infinity;
      for (const u of F.hide.units) if (mikiFighting(u)) {
        const d = Math.hypot(u.pos.x - OMURA_FOOT.x, u.pos.z - OMURA_FOOT.z);
        if (d < distance) { lead = u; distance = d; }
      }
      if (lead) {
        if (F.reliefProgressT == null || distance < F.reliefDistance - 3) {
          F.reliefDistance = distance; F.reliefProgressT = rt.t;
        } else if (rt.t - F.reliefProgressT >= 30) {
          let next = 1, nearest = Infinity;
          for (let i = 1; i < HIDE_PATH.length; i++) {
            const a = HIDE_PATH[i - 1], b = HIDE_PATH[i];
            const d = lineDistance(lead.pos.x, lead.pos.z, ...a, ...b);
            if (d < nearest) { nearest = d; next = i; }
          }
          const g = F.hide;
          g.anchor.x = lead.pos.x; g.anchor.z = lead.pos.z;
          g.order = 'path'; g.march = false; g.dest = null; g.focus = null;
          g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true;
          g.path = F.hidePath = [[lead.pos.x, lead.pos.z], ...HIDE_PATH.slice(next)];
          g.pathIdx = 1; g._fitAt = 0;
          g.onArrive = q => { q.order = 'hold'; q.march = false; q.formation = 'line'; q.facing = Math.PI; q.onArrive = null; };
          F.reliefDistance = distance; F.reliefProgressT = rt.t;
        }
      }
    }
    // 別所勢が先に崩れても、未着の騎馬や倒れている馬廻を到着の代わりにしない。
    // 実際に着いた知らせは保持する。合流を待つ六秒の間に馬廻が動いても、到着前へ戻さない。
    if (!F.hideArrived) {
      // 12/08 釣り合い②：本人が坂の下で六十秒待っても秀吉の手の道が詰まって着かない時は、後詰を待たずに懸かる（着いていた本人が刻限で負けた）
      const reliefDelayed = !hideHere && here && F.footT != null && rt.t - F.footT > 60;
      if (!hideHere && !reliefDelayed) return;
      F.hideArrived = true; F.hideArrivedT = rt.t;
      rt.say('使番', K1211M ? (reliefDelayed ? '大村坂の下で、別所の物見を討て！' : '秀吉様じゃ！　大村坂の下の物見を討て！') : reliefDelayed ? '大村坂の下で列をそろえ、秀吉様を待て！' : '大村坂の下で、秀吉様の隊に加われ！', 5);
      return;
    }
    // 12/05 クラウド 三木の持ち主（act bot の位置の記録：秀吉の手は 150秒に着き、本人は 190秒に坂の下へ着いたが、下りて来た物見と斬り合って
    //   坂の下から二十二m へ出た途端に「まだ着かない」扱いへ戻り、懸かりが 226秒まで止まった。③は五本とも討0のまま七十五〜百十秒）：
    //   一度坂の下へ着いた後は、坂の下から四十m の内（物見と斬り合う所）にいれば並んだとみなす
    const joined = here || (F.footT != null && Math.hypot(p.x - OMURA_FOOT.x, p.z - OMURA_FOOT.z) < 40);
    // 本人が離れたまま時間だけで懸かると、坂へ戻る前に味方が崩れてしまう。
    if (rt.t - F.hideArrivedT < 6 || !joined) return;
    // 11/19 04:35 クラウド持ち主（位置の記録：物見は坂の上から歩いて下り、本人の十m 内に着いた頃に懸かりとなって、本人は坂へ駆け上がり物見を討たずに離れた）：
    //   物見が坂の下に生きている間は、秀吉の手が着いて三十秒まで懸かりを待つ（本戦の前の小競り合いを本人の刀で片付けてから懸かる）
    // 11/19 07:55 クラウド持ち主（位置の記録：物見が着いて十六秒、本人が二人討った所で三十秒の刻限が来て懸かり、③の討ち取り 0・0・1 のまま）：
    //   物見が下りて来てから二十五秒は斬り合わせる（秀吉の手の到着から五十五秒まで）
    // 11/19 08:45 同じ回：秀吉の手が先に着いている回は、本人が坂の下に着いた途端に懸かり、物見が下りる前に済んだ→着いて十秒は物見を待つ
    // 12/24 04:05 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0341・0351：③「大村坂の下で、別所の物見を討つ」が本人の討0 のまま坂の下へ着いて十秒で懸かった。
    //   位置の記録で、物見の小競り合いは本人が坂の下の五十m 余り手前に居る間に湧き、本人が坂の下に着く前に崩れて消え〔場面の札 st3〕、物見は一度も「生きて坂の下に居る」と数えられなかった）：
    //   本人が坂の下に着いても物見を一度も見ず、物見の場面が使い切られていれば、その場面を一度だけ立て直し（同じ八人・同じ強さ・坂の上から下りる）、着いて二十五秒までは懸からずに待つ（?k1224sr=0 で前）
    if (K1224SR && !F.scoutsSeen && F.footT != null) {
      const BS = rt.flags._beats, bi = (rt.def.beats || []).findIndex((b) => b.name === '坂を下りた別所の物見'), bs = BS && bi >= 0 ? BS.s[bi] : null;
      if (bs && bs.st === 3 && !F.scoutReArm) { F.scoutReArm = true; bs.st = 0; bs.g = null; bs.why = undefined; }
      if (F.scoutReArm && rt.t - F.footT < 25) return;
    }
    // 12/24 21:50 UTC クラウド 三木の一時間の持ち主（act bot --mobile 2124・2134 で③が本人の討0。位置の記録 2141：物見四人は本人が坂の下の五十m 手前に居る間に
    //   湧いて討たれ・逃げ消え〔seen は立つので上の K1224SR の立て直しが効かない〕、本人は坂の下に着いても物見に会えなかった）：
    //   本人が坂の下に着いた時、本人が物見を一人も討っておらず生きた物見も居なければ、物見の場面を一度だけ立て直す（同じ八人・同じ強さ・着いて二十五秒は懸からず待つ・?k1224sa=0 で前）
    if (K1224SA && F.scoutsSeen && !F.scoutPK && F.footT != null && rt.t - F.footT < 30 && !F.scoutReArm2) {   // 着いて三十秒の内だけ（2149：本人が息切れで離れた四百秒過ぎに立て直り③が四百六十秒に延びた）
      const BS = rt.flags._beats, bi = (rt.def.beats || []).findIndex((b) => b.name === '坂を下りた別所の物見'), bs = BS && bi >= 0 ? BS.s[bi] : null;
      const alive = (rt._mkScouts || []).some((g) => g.units.some((u) => u.alive && !u.gone && !u.fleeing));
      if (bs && bs.st === 3 && !alive) { F.scoutReArm2 = true; F.scoutReArm2T = rt.t; bs.st = 0; bs.g = null; bs.why = undefined; }
    }
    if (F.scoutReArm2 && !F.scoutPK && rt.t - F.scoutReArm2T < 25) return;
    // 12/26 00:40 UTC クラウド 三木の一時間の持ち主（23:55 の行の【未】：act bot --mobile 2345・2346 で③が本人の討0 のまま済んだ＝物見が場面の刻か九十秒の救いで逃げ消え、
    //   着いて三十秒を過ぎていたので K1224SA の立て直しも効かなかった）：物見の逃げ消えを③の済みに数えない。懸かれの前、本人が坂の下の四十五m 内に居て、
    //   物見を一人も討たず生きた物見も居なければ、物見の場面を一度だけ立て直し（同じ八人・同じ強さ）、本人が一人討つか四十秒たつまで懸からず待つ（?k1226se=0 で前）
    if (K1226SE && F.scoutsSeen && !F.scoutPK && F.footT != null && !F.scoutReArm3 && rt.player.u?.alive) {
      const P = rt.player.u.pos;
      const BS = rt.flags._beats, bi = (rt.def.beats || []).findIndex((b) => b.name === '坂を下りた別所の物見'), bs = BS && bi >= 0 ? BS.s[bi] : null;
      const alive = (rt._mkScouts || []).some((g) => g.units.some((u) => u.alive && !u.gone && !u.fleeing));
      if (bs && !alive && Math.hypot(P.x - OMURA_FOOT.x, P.z - OMURA_FOOT.z) < 45) {
        if (bs.st === 3) { F.scoutReArm3 = true; F.scoutReArm3T = rt.t; bs.st = 0; bs.g = null; bs.why = undefined; }
        // 12/26 03:30 UTC クラウド 三木の一時間の持ち主（01:00 の行の【未】0054-2：逃げる物見一人が四十秒近く居残り、その間本人はピンも敵も無く立ち尽くした）：
        //   逃げる物見しか居なければ、逃げ消えるのを待たずにすぐ立て直す（逃げる者はそのまま走らせ、場面の札から外すので場面の刻で消さない・?k1226sw=0 で前）
        else if (bs.st === 2 && K1226SW) { F.scoutReArm3 = true; F.scoutReArm3T = rt.t; bs.st = 0; bs.g = null; bs.why = undefined; }
        else if (bs.st === 2) return;   // 0046 の位置の記録：物見が崩れて逃げる間（場面の札 st2・二十五秒まで）に懸かれが出て、立て直しが間に合わなかった→逃げ消えるまで待つ
      }
    }
    if (F.scoutReArm3 && !F.scoutPK && rt.t - F.scoutReArm3T < 40) return;
    // 1/02 11:40 UTC クラウド 三木の一時間の持ち主（11:15 の行の残り・act bot --mobile 1103：本人が物見を一人討った所で物見が尽き〔場面の刻か逃げ〕、
    //   上の立て直しはどれも「本人の討0」の時だけなので効かず、scoutPK 1 のまま大村の合図で④へ＝K0102SN の三人討つまでの間が外れた）：
    //   本人の討ちが一〜二人で生きた物見が居なければ物見の場面を一度だけ立て直し、坂の下に着いて九十秒（今の救いと同じ刻）までは、三人討つまで合図を待つ
    //   （兵の数・強さは同じ・毎コマの仕事は組の印を見るだけ・?k0102sw=0 で前）
    //   1/02 13:25 K0102SX：九十秒の門が立て直しの後の四十秒の待ちを切っていた（1310：着いて55秒で立て直し→90秒で門が閉じ scoutPK 2 のまま合図）→待ちは門の外でも守る
    const mkWin = F.footT != null && rt.t - F.footT < 90, mkReWait = K0102SX && F.scoutReArm4 && rt.t - F.scoutReArm4T < 60 && rt.t - F.footT < 150;   // 立て直しの後は生きた物見が居る間六十秒まで待つ（着いて百五十秒で必ず閉じる）
    if (K0102SW && F.scoutPK > 0 && F.scoutPK < 3 && F.footT != null && (mkWin || mkReWait) && rt.player.u?.alive) {
      const alive = (rt._mkScouts || []).some((g) => g.units.some((u) => u.alive && !u.gone && !u.fleeing));
      // 1/02 13:10 UTC K0102SX：立て直しは一度きりだと、立て直した物見を一〜二人しか討てずに再び尽きると九十秒の前でも合図が出た（12:15 の行）
      //   →二度まで立て直す（同じ八人・同じ強さ・九十秒の門は同じ・?k0102sx=0 で一度きり）
      if (!alive && (mkWin || mkReWait) && (F.scoutReArm4n || 0) < (K0102SX ? 2 : 1) && (!F.scoutReArm4 || rt.t - F.scoutReArm4T >= 8)) {
        const BS = rt.flags._beats, bi = (rt.def.beats || []).findIndex((b) => b.name === '坂を下りた別所の物見'), bs = BS && bi >= 0 ? BS.s[bi] : null;
        if (bs && (bs.st === 3 || bs.st === 2)) { F.scoutReArm4 = true; F.scoutReArm4T = rt.t; F.scoutReArm4n = (F.scoutReArm4n || 0) + 1; bs.st = 0; bs.g = null; bs.why = undefined; }
      }
      if (alive && (mkWin || mkReWait) || F.scoutReArm4 && rt.t - F.scoutReArm4T < 40) return;
    }
    if (!F.scoutsSeen && F.footT != null && rt.t - F.footT < 10) return;
    if (F.scoutKumi && (rt.t - F.hideArrivedT < 30 || (rt.t - F.scoutKumiT < 25 && rt.t - F.hideArrivedT < 55))) return;
    // kaito_play_1211 の17：物見が坂の下に生きている間は懸からない（任務③を本人がやらずに済ませない）。九十秒で救う
    if (K1211M && F.scoutKumi && rt.t - F.scoutKumiT < 90) return;
    F.omuraGo = true; F.omuraGoT = rt.t;
    mikiReserveFill(rt, 'mkResFill2');   // K1224RF：③の間に坂の兵が味方に減っていたら、懸かれで④の相手をもう一度そろえる
    rt.obj('main', GOAL_LINES[3], 'main');
    rt.say('羽柴秀吉', '者ども、懸かれ！　大村坂の別所勢を押し返せ！', 4);
    this.commandSignal(rt, 'kakari', '合図：法螺貝と陣太鼓の早打ち。大村坂へ懸かれ');
    // 味方の槍組は退かずに坂を攻め上る（大村坂の決戦）。秀吉の手は坂の下で構えて指揮する
    for (const g of [F.guard, F.hirata]) {
      if (gone(g)) continue;
      g.noRout = true; g.morale = Math.max(g.morale, 70);
      g.seekRange = 60;
      // 後列が平田の柵を回る途中なら、坂の下までの道順を保つ。
      // 突撃で直進へ替えると、遅れた弓兵が柵の脇に取り残される。
      if (g.order === 'path' && g.path) {
        g.onArrive = q => { move(q, OMURA.x, OMURA.z, 'attack'); };
        continue;
      }
      move(g, OMURA.x, OMURA.z, 'attack');
    }
    if (!gone(F.hide)) {
      F.hide.noRout = true; F.hide.seekRange = 30;
      // 11/18 ス五（本 VOL.98〜99）：秀吉の手は正面へ詰めず、土塁の陰（坂の西）を回って敵の横腹へ先回りしてから懸かる
      const h = F.hide, lead = h.units.find(u => mikiFighting(u));
      if (lead && h.order !== 'path') {
        h.order = 'path'; h.march = false; h.dest = null; h.focus = null; h.formation = 'column'; h.colW = 3;
        h.path = [[lead.pos.x, lead.pos.z], [-88, -92], [-92, -108], [OMURA.x - 14, OMURA.z + 4]];
        h.pathIdx = 1; h._fitAt = 0;
        h.onArrive = q => { q.onArrive = null; q.formation = 'yari'; move(q, OMURA.x, OMURA.z, 'attack'); };
      }
    }
    // 十二2：南西の付城の兵は城への戻り道（南）を塞ぐ所へ寄せる（遠景のまま）
    F.jinHosts?.[0]?.south?.moveTo?.(-96, 44, 30);
    if (!gone(F.hgun)) {
      const g = F.hgun;
      g.seekRange = 50;
      // 鉄砲組も柵の外の道を歩き切ってから射撃へ移る。途中で攻撃へ替えると平田に残る。
      if (g.order === 'path' && g.path) {
        const arrive = g.onArrive;
        g.onArrive = q => { if (arrive) arrive(q); q.order = 'attack'; };
      } else g.order = 'attack';
    }
    F.reserve.order = 'attack'; F.reserve.formation = 'yari'; F.reserve.seekRange = 40; F.reserve.aggro = 14; F.reserve.stay = false;
    for (const u of F.reserve.units) { u.target = null; u.watch = null; }
    // 甚太夫は本人の方へ打ち掛かる（目標⑤を自分で果たせるように）
    const jin = F.reserve.units.find(u => u.name === '別所甚太夫');
    if (jin && rt.player.u.alive) { jin.target = rt.player.u; jin.focusPlayer = true; }
    // 三太夫の先手は本人を的にして坂を駆け下りる（味方の槍組より先に本人とぶつかる）
    // 懸かりまで的から外していた先手を戻す（gone は noTarget を倒れた者に数えるので、その前に外す）
    for (const u of F.sakite?.units || []) if (u.noTarget && !u.woundOut && !u.evacuatedWound) u.noTarget = false;
    if (!gone(F.sakite)) {
      const s = F.sakite;
      s.noAI = false; s.order = 'attack'; s.formation = 'yari'; s.stay = false; s.seekRange = 40; s.aggro = 14;
      s.focus = rt.player.u.alive ? rt.player.u : null;
      for (const u of s.units) { u.target = null; u.watch = null; }
    }
  },
  victoryReady(rt) {
    const F = rt.flags;
    // 坂へ着いただけでは合流にならない。懸かりの合図と本人の討ち取りまで待つ。
    return F.step === 2 && !!F.omuraGo && !!F.jintTaken &&
      F.reserve.units.every(u => !this.omuraFoe(u) || this.omuraDefeated(u));
  },
  end(rt, won, reason) {
    // 荷の到着・両持ち場の崩れ・退く下知は決着。近くの敵との打ち合いで先延ばしにしない。
    const F = rt.flags;
    if (F.ending || rt.over) return;
    if (won && !F.mkYoinDone && !this.victoryReady(rt)) return;
    if (won && !F.mkYoinDone) { if (F.step === 2) MK_DESHIRO.start(rt, this.mkCtx(rt)); else if (!F.mkYoin) MK_YOIN.start(rt, this.mkCtx(rt)); return; }   // 大村坂の後は城の二度目の出撃、その後に三十秒の余韻
    if (won && !F.mkYoin && F.mkKiga?.done) { MK_YOIN.start(rt, this.mkCtx(rt)); return; }   // 続きの段の後に三十秒足らずの余韻（上の update の 11/28 16:40）
    if (!won && F.mkYoin) return;
    F.ending = true;
    if (!F.clashRetired) { F.clashRetired = true; F.roadClash.rout(won ? 'B' : 'A', { hideAfter: 8 }); }
    for (const h of F.haulers) { h.g.order = 'hold'; h.g.onArrive = null; }
    rt.setPhase('end'); rt.objProgress('main', '');
    rt.objRemove('loads');
    for (const id of ['road', 'road-turn', 'route', 'ford', 'hirata', 'hirata-foe', 'omura', 'join', 'ld0', 'ld1', 'hide-retreat', 'repair']) rt.unmark(id);
    rt.unzone('omura');
    rt.uninteract('ld0'); rt.uninteract('ld1');
    rt.tracker.main = won;
    if (won) {
      // 11/4 jin（三4・史実）：別所甚太夫・三太夫は秀吉の追い討ちで討たれた（播磨別所記）。逃げ延びたまま勝ちにしない
      rt.objDone('main');
      rt.award((t) => { t.main = true; }, '兵糧の道を守った');
      rt.banner('大村坂の勝ち', '荷は城に届かず、淡河弾正も退く途中で果てた。囲みは続く');   // 11/6 fix61_miki（二2）：淡河定範の最期（自害とも討死とも）を語る
      rt.say('組頭', '組の者と陣へ戻れ。次の下知を待て', 4);
      // 勝敗はすでに決まっている。結果の画面へ移る前に、後日の結末（三木の干し殺し）を伝える。
      // 決着（finish）の後は戦の時計が止まる。後日の語りは決着の前に流し、終わってから結果へ渡す。
      // 11/4 jin（三3・BD）：全部果たしたらその場で締め、数秒で勝利。後日の語りは一枚に詰める
      rt.after(2.5, () => rt.banner('翌年正月十七日、長治自害して開城', '長治の辞世と伝わる歌「今はただ恨みもあらじ諸人の命に代わる我が身と思えば」'));   // K494 12/11 クラウド：名場面の辞世（別所長治記）。前の文「兵糧は尽き、長治は城兵の命と引き換えに切腹した」の中身は歌が言う
    } else {
      rt.obj('main', reason, 'main'); rt.objFail('main');
      rt.banner('持ち場を保てなかった', F.supplyThrough ? `荷を担ぐ者が${F.delivered}人、城へ入った。囲みを立て直す` : reason);
      rt.say('組頭', '味方と持ち場を守れ。槍をそろえ、敵の隙を突け', 4);
      move(F.hide, -20, -100); move(F.guard, -32, -92); move(F.hgun, -8, -104); move(F.hirata, -44, -92);
    }
    // 決着の理由を、結果待ちの被弾で上書きしない。手傷は戻さない。
    rt.player.u.invuln = true;
    if (won) rt.after(5, () => {
      rt.finish({ scriptedEnd: true }, 6);
      // 決着前に新手が返した時は、終幕のまま兵の更新を止めない。
      if (!rt.over && rt._k780j && !rt._k780j.done && (rt._k780j.wave || rt._k780j.gap != null)) rt.setPhase('kiga');
    });
    else rt.finish({ scriptedEnd: true, failureReason: reason }, 8);
  },
  // 持ち場で本人が先手を崩すと、そばの味方が踏みとどまる。各山場で一度だけ。
  // 士気だけを変え、死者・傷・弾・兵糧を戻さない。手柄がなくても任務は進む。
  onKill(rt, v, k) {
    const F = rt.flags;
    // 両軍の数（force）の討死の数え：戦場で討たれた本物の兵だけ
    if (!v.civ && !v.isStruct && !v.isPlayer && v.type !== 'dummy' && v.type !== 'porter') { if (v.team === rt.player.u.team) F.ak = (F.ak || 0) + 1; else if (v.team <= 1) F.ek = (F.ek || 0) + 1; }
    // 守りが解ける前に味方が討った場合も討死を記録する（史実も秀吉の手が討った）。
    if (v === F.jint) F.jintTaken = true;
    if (F.ending || rt.over || !rt.player.u.alive || k !== rt.player.u || v.civ || v.isStruct) return;
    if (v === F.jint) F.jintTaken = true;
    if (v.group?.name === '坂を下りた別所の物見') F.scoutPK = (F.scoutPK || 0) + 1;   // K1224SA：③の物見を本人が討った数
    // 12/20 04 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0402-2：④「三太夫の勢を討つ」の間に本人が甚太夫を先に討ち、⑤「甚太夫を自分で討つ」が
    //   一度も出ないまま 310秒に「平田の付城へ戻り」へ飛んだ＝⑤を果たしたと分からない）：④の間に本人が甚太夫を討ったら、組頭が⑤を果たした事と残る④を告げる（?k1220j5=0 で前）
    if (!K1220J5_OFF && v === F.jint && F.step === 2 && F.omuraGo && !F.mk5Seen) rt.say('組頭', mikiFourLeft(F) ? '甚太夫を討ち取ったぞ！　残る三太夫の勢を崩せ' : '甚太夫を討ち取ったぞ！', 5);
    // 木戸へ寄せるのは城を出た組と城下の備（K780 の寄せ）の両方。木戸から六十m の内で本人が討った敵を数える
    if (K1223ES && F.step === 1 && !F.dropped && v.team !== k.team) F.escK = (F.escK || 0) + 1;
    if (K1212G && F.step === 1 && F.dropped && v.team !== k.team && Math.hypot(k.pos.x - GATE.x, k.pos.z - GATE.z) < 60) F.gateK = (F.gateK || 0) + 1;
    const stage = F.step - 1;
    if (stage < 0 || stage > 1 || F.frontMerit[stage]) return;
    const foe = stage === 0 ? F.escort : F.reserve;
    const at = stage === 0 ? F.guard.anchor : OMURA;
    if (v.group !== foe || Math.hypot(v.pos.x - at.x, v.pos.z - at.z) > 24 ||
      Math.hypot(k.pos.x - at.x, k.pos.z - at.z) > 24) return;
    if (++F.frontKills[stage] < 3) return;
    F.frontMerit[stage] = true;
    if (!gone(foe)) foe.morale = Math.max(0, foe.morale - 8);
    if (!gone(F.guard)) F.guard.morale = Math.min(100, F.guard.morale + 6);
    const label = stage === 0 ? '兵糧の道で槍組の先手を務めた' : '大村で味方の反撃を支えた';
    rt.award((t) => t.side.push(label), label);
    rt.say('組頭', stage === 0 ? 'よう踏み込んだ！　槍組、この者に続け！'
      : 'よう戦った！　槍をそろえ、坂の敵を押し返せ！', 3);
  },
  update(rt, dt) {
    mikiSquadRally(rt);
    // 12/01 K738 stall_kick 係 Mac（三木 alloc_prof：update b_miki.js 4.5MB・next ← update 694KB／30コマ）：この update の毎コマの巡り（荷・組・柵・持ち場・近い兵・荷の見え）の for…of と小さな配列を番号読みに（同じ順・同じ答え）
    // 11/30 stall_kick 係 Mac（K659）：携帯だけ、本物の兵が 250 を越える間は本人とカメラから遠く待つ名の無い兵から外す（森部・稲生と同じ共通の手・パソコンは動かない）
    // 11/30 クラウドか（K659・描かずの数え 2〜10秒 全部 257＝戦う兵 250＋荷を担ぐ者と俵の運び手 7）：運び手は任務の者で外せないので、その数だけ戦う兵の上限を下げる
    { const F = rt.flags; let pn = 0; const cU = F.carts?.units, hU = F.haulers; if (cU) for (let i = 0; i < cU.length; i++) { const u = cU[i]; if (u.alive && !u.gone) pn++; } if (hU) for (let i = 0; i < hU.length; i++) { const h = hU[i]; if (h.u?.alive && !h.u.gone) pn++; } tedoMemCap(rt, dt, 250 - pn); }
    mkFarBoxWay(rt);
    if (K1225M2) mkMore2Tw(rt);
    if (K1211M && !rt.flags.hirataTowerShoot && !rt.flags.step && rt.t > 0.3 && !rt.resumingCp) this.towerShoot(rt);   // 12/11：井楼の鉄砲は開戦から上に
    // K468（11/30 kaito2 毎時二・描かずの数え 300秒）：大村坂の別所吉親が組の兵より前へ一人で出て、十五m 内の味方二人以下のまま敵の前に61コマ立った。
    //   自分の組の真ん中へ戻るか三十m 退く（他の組へは移さない・金ヶ崎と同じ共通の手）。崩れて城へ退く間は共通の手が触らない
    if (!rt.over && rt.player?.u?.alive) loneGeneralTick(rt, MIKI_LONE_OPTIONS);
    // 11/21 kaito2（司令塔：act 626秒・二度目の出撃の段で大村の別所勢の侍・武将の一太刀53に倒れた）：共通の sideGuard で、命が七割を切り
    //   三歩半内に敵が三人以上の時、近くの味方の組を本人の横へ寄せる（敵は弱めない・兵は足さない・同時に打ちかかるのは既定の二人のまま）
    if (rt.flags.step >= 1) sideGuard(rt, MIKI_SIDE_OPTIONS);
    // 11/21 23:40 クラウド 三木 持ち主（act bot 3回とも：本人が平田の蔵へ寄った後、知行の村の兵が番所 (-84,-67) の板壁に塞がれ三百秒そこに残った）：
    //   ついて来る先が柵の内に入る間は、番所・蔵・陣幕の無い口の内の広場に留める（兵は足さない・消さない）
    { const cg = rt.realm && rt.realm.chigyo && rt.realm.chigyo.units && rt.realm.chigyo.units[0] && rt.realm.chigyo.units[0].group;
      if (cg && cg.order === 'follow' && cg.anchor && Math.hypot(cg.anchor.x - HIRATA.x, cg.anchor.z - HIRATA.z) < HIRATA.r + 1) {
        cg.anchor.x = HIRATA.x + 1; cg.anchor.z = HIRATA.z + 8;
      }
      // 戦の初めに本人の後ろ七歩へ湧いた村の兵が、番所・蔵の板壁の内に入っている時は、湧いた時に一度だけ口の内の広場へ置き直す（湧きの所の直し）
      const CU = rt.realm && rt.realm.chigyo && rt.realm.chigyo.units;
      if (CU && !rt.flags._mikiChigyoPut) {
        rt.flags._mikiChigyoPut = true; let k = 0;
        for (const u of CU) {
          if (!u.alive) continue;
          const inHut = Math.hypot(u.pos.x - (HIRATA.x - 5), u.pos.z - (HIRATA.z - 4)) < 4.2 || Math.hypot(u.pos.x - (HIRATA.x - 7), u.pos.z - HIRATA.z) < 3.8;
          if (!inHut) continue;
          u.pos.x = HIRATA.x - 2 + (k % 4) * 1.6; u.pos.z = HIRATA.z + 7 + Math.floor(k / 4) * 1.6; k++;
          if (u.moveTo) { u.moveTo.x = u.pos.x; u.moveTo.z = u.pos.z; }
        }
      } }
    // 11/21 クラウド 三木 持ち主（act bot 0425：④の間に甚太夫の命が 60→17 に落ちた＝兵の傷の血は止まらず、上限を通らない）：
    //   ④が残る間と懸かりの前は、甚太夫の傷の血を止める（本人の与える傷はそのまま）
    { const RF = rt.flags, J = RF.jint;
      if (J && J.alive && !RF.ending && mikiFourLeft(RF)) {
        if (J.wounds && J.wounds.bleed) J.wounds.bleed = 0;
        // act bot 0429：鉄砲の玉と落馬の傷は上限を通らず、懸かりの前に 53→19 へ落ちた。本人の与えた傷の分だけを残し、ほかは六割まで戻す
        const keep = J.maxHp * 0.6 - (RF.jintByMe || 0);
        if (J.hp < keep) J.hp = keep;
      } }
    // 11/19 クラウド kaito2（司令塔：敵の手加減は外し、中学生が勝てる手は味方の割り込み・命の戻りに寄せる）：伊賀・高遠と同じ。
    //   手負い（命七割五分未満）で五歩内に二人以上の斬り手が寄り、八歩内に味方の槍がいる時、九秒に一度、寄せる者を押し返す（兵の数と一撃の重さは変えない）
    { const P = rt.player.u, RF = rt.flags;
      if (P.alive && !RF.ending && P.hp < P.maxHp * 0.75 && rt.t >= (RF.rallyAt2 || 0) && rt.t >= (RF.rallyCheckT || 0)) {
        // 味方が近くにいない間も毎コマ壁と周囲の兵を調べ続けない。
        RF.rallyCheckT = rt.t + 0.5;
        let close = 0, mate = false;
        rt.army.forNear(P.pos.x, P.pos.z, 8, (o) => {
          if (!o.alive || o.isPlayer || o.fleeing || o.isStruct || o.noTarget || o.woundOut || o.downed || o.rearWound || o.group?.hidden || o.group?.routed ||
              Math.abs(o.pos.y - P.pos.y) > 2.5 || rt.army.wallBetween(o.pos, -1, P.pos, false)) return;
          const d = Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z);
          if (o.team !== P.team) { if (d < 5 && (o.sidearm || o.type !== 'gun' && o.type !== 'bow')) close++; }
          else if (o.type !== 'porter' && o.type !== 'gun' && o.type !== 'bow') mate = true;
        });
        if (mate && close >= 2) {
          RF.rallyAt2 = rt.t + 9;
          rt.army.forNear(P.pos.x, P.pos.z, 5, (o) => {
            if (!o.alive || o.team === P.team || o.fleeing || o.isStruct || o.noTarget || o.woundOut ||
                Math.abs(o.pos.y - P.pos.y) > 2.5 || rt.army.wallBetween(o.pos, -1, P.pos, false)) return;
            const dx = o.pos.x - P.pos.x, dz = o.pos.z - P.pos.z, l = Math.hypot(dx, dz) || 1;
            if (l > 5) return;
            o.push.x += dx / l * 4; o.push.z += dz / l * 4;
            o.stagger = Math.max(o.stagger || 0, 1.2);
            o.atk = null; o.swing = null; o.target = null; o.cd = Math.max(o.cd || 0, 1.4); o.aiT = 0.8;
          });
          rt.bark('ここは味方が守る！　槍組の後ろへ下がれ', true);
        }
        // 12/23 04 UTC クラウド 三木の持ち主（12/23 01:55 の失：③の間、本人が平田の付城の柵の内で命2〜15のまま三百秒、城下の備二十五〜三十人に寄られて出られず。
        //   八歩内に味方が無く上の押し返しが効かなかった）：司令塔の型（味方の割り込み）。命三割未満で五歩内に二人以上が寄り、味方の無いまま十二秒続いたら、
        //   一番近い味方の槍・太刀の組（崩れていない・本人の組の外）を本人の所へ走らせる（四十秒に一度・敵の数と強さは変えない）。?k1223r=0 で前
        if (K1223R && !mate && close >= 2 && P.hp < P.maxHp * 0.3) {
          RF.pinT = (RF.pinT || 0) + 0.5;
          if (RF.pinT >= 12 && rt.t >= (RF.rescueAt || 0)) {
            let best = null, bd = 1e9;
            for (const g of rt.army.groups) {
              if (g.team !== P.team || g.isPlayerSquad || g.routed || g.civ || g.hidden || gone(g)) continue;
              const u0 = g.units.find((u) => u.alive && !u.gone);
              if (!u0 || u0.type === 'porter' || u0.type === 'gun' || u0.type === 'bow') continue;
              const d = Math.hypot(u0.pos.x - P.pos.x, u0.pos.z - P.pos.z);
              if (d < bd && d < 160) { bd = d; best = g; }
            }
            if (best) {
              RF.rescueAt = rt.t + 40; RF.pinT = 0;
              best.stay = false; best.held = false; best.noEngage = false; best.focus = null;
              move(best, P.pos.x, P.pos.z, 'attack');
              rt.bark('助けに参る！　持ちこたえよ', true);
            }
          }
        } else if (RF.pinT) RF.pinT = Math.max(0, RF.pinT - 0.5);
      } }
    // 11/22 01:20 クラウド 三木の持ち主（K582・今の main の act bot --mobile 2本に1本：163秒 omura で命104→45→0。
    //   大村の別所勢・坂を下りた物見・毛利の護衛に囲まれ、八歩内に味方の槍が無く上の押し返しが効かなかった）：
    //   河田・木津川口と同じ形。命が四割を切った間だけ、敵の刃と弾の本人への倍を三割に（数・強さ・味方への刃は変えない）。五割まで戻れば元へ
    { const P = rt.player.u, RF = rt.flags;
      // 12/26 03:35 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0329：①の五十三秒、命100 に鉄砲39 が入り、半秒の見直しを待つ間に荷駄の護衛の武将の崩しの一太刀53 が素のまま入り倒れた）：
      //   本人が傷を受けたコマは半秒を待たずにその場で見直す（入りと戻りの線・三割の倍は同じ・?k1226ws=0 で前）
      if (K1226WS && P && RF.wsHp != null && P.hp < RF.wsHp - 0.5) RF.wsT = 0;
      if (K1226WS && P) RF.wsHp = P.hp;
      if ((RF.wsT = (RF.wsT || 0) - dt) <= 0) {
        RF.wsT = 0.5;
        // 11/22 10:50 クラウド 三木の持ち主（act bot --mobile 3本に1本：171秒 omura で命59（四割を少し上）に大村の別所勢の侍の一太刀53が入り倒れた）：
        //   入りを四割→五割、戻りを五割→六割へ（数・強さ・味方への刃は変えない）
        // 11/29 10:40 クラウド 三木の持ち主（K582・act bot --mobile 3本に1本：388秒 sally2 の木戸で命64（五割八分）に城から出た別所勢の侍の一太刀53が素のまま入り、続けて倒れた）：
        //   入りを五割→六割（同時に打ち込む敵の三人までと同じ線）、戻りを六割→七割へ（数・強さ・味方への刃は変えない）
        // 大村坂で命が七割ほど残っていても侍の連続した大きな一太刀で倒れたため、手負いの守りを早めに整える。
        const low = P.alive && !RF.ending && (RF.wsLow ? P.hp < P.maxHp * 0.8 : P.hp < P.maxHp * 0.75);
        RF.wsLow = low;
        // 11/22 10:00 クラウド 三木の持ち主（K582・act bot --mobile 9本に2本：sally2 の木戸で城から出た手・後備え・城下の備に三方から囲まれ倒れた）：
        //   道明寺・高遠と同じ形。命が六割を切った間だけ、本人へ同時に打ち込む敵を三人まで（共通の既定は四人・数と強さは変えない）
        if (rt.world?.def) rt.world.def.playerAtkMax = P.alive && !RF.ending && P.hp < P.maxHp * 0.6 ? 3 : undefined;
        for (let gi = 0, GA = rt.army.groups; gi < GA.length; gi++) { const g = GA[gi];
          if (g.team === P.team) continue;
          if (low) {
            if (!g._mkWs) { g._mkWs = true; g._mkWsPrev = g.dmgMultPlayer; }
            g.dmgMultPlayer = Math.min(0.3, g.dmgMult ?? 1, g._mkWsPrev ?? 1);
          } else if (g._mkWs) { g._mkWs = false; g.dmgMultPlayer = g._mkWsPrev; g._mkWsPrev = undefined; }
        }
      }
      // 11/28 07:30 クラウド 三木の持ち主（act bot --mobile 3本に1本：148秒 omura で命76→7 を侍の一太刀53、命7のまま十一秒囲まれ、和らいだ一太刀16で倒れた。八歩内に味方の槍が無く押し返しも効かず）：
      //   司令塔の型（命の戻り）。和らぎの間に命が三割を切っていれば、一秒に命の二分半ずつ三割まで戻す（数・強さ・味方への刃は変えない）
      if (RF.wsLow && P.alive && !RF.ending && P.hp < P.maxHp * 0.3) P.hp = Math.min(P.maxHp * 0.3, P.hp + P.maxHp * 0.025 * dt);
    }
    // 11/22 02:00 クラウド 三木の持ち主（act bot --mobile 3本に2本：kiga で「羽柴の備 平野の西 1 一」12人が attack・行き先無のまま (-155,-108) に重なって止まる★★。
    //   兵は皆考えを間引いた遠くの兵（qualityAbstract）で、共通の散らしの行き先は代表の考えで消され戻らない）：
    //   五秒ごとに、味方の攻めの組で、兵が皆考えを間引かれ、二十五歩内に敵が無く、半分より多く重なっている時は、その場の待ち（hold）へ移す（持ち場の並びに広がる）
    // 12/26 18:50 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1810-2 の 296〜386秒 omura：「羽柴の槍組」5人が path の縦隊のまま、坂の曲がり角の手前 (-87,-80) で
    //   速0 のまま九十秒止まった。兵の行き先 (-88,-74) は平田の柵の輪の内〔塀あり〕で、縦隊の持ち場が柵の向こうに置かれ届かなかった＝★「行き先があるのに20秒動かない兵」）：
    //   味方の道を歩く組が二十五秒で一m半も動かず、十五m 内に敵が無い時は、今の組の真ん中を道の始めにして、一番近い道の区間から先をたどり直す
    //   （兵は移さず歩かせる・道の角と行き先・着いた後の下知は同じ・兵の数と強さは同じ・?k1226ps=0 で前）
    if (K1226PS && rt.t - (rt.flags.mkPathStkT || 0) >= 5) {
      rt.flags.mkPathStkT = rt.t;
      for (const g of rt.army.groups) {
        if (g.team !== 0 || g.order !== 'path' || !g.path || g.path.length < 2 || g.isPlayerSquad || g.civ || gone(g)) { g._mkPS = null; continue; }
        const lead = g.units.find((u) => u.alive && !u.fleeing && !u.woundOut);
        if (!lead) continue;
        const c = g.center();
        if (!Number.isFinite(c.x)) continue;
        const s = g._mkPS && Math.hypot(c.x - g._mkPS.x, c.z - g._mkPS.z) < 1.5 ? g._mkPS : (g._mkPS = { x: c.x, z: c.z, t: rt.t });
        if (rt.t - s.t < 25 || rt.army.nearestEnemy(lead, 15, (o) => o.alive && !o.fleeing && !o.isStruct && !o.civ)) continue;
        let next = g.path.length - 1, nearest = Infinity;
        for (let i = 1; i < g.path.length; i++) { const d = lineDistance(c.x, c.z, ...g.path[i - 1], ...g.path[i]); if (d < nearest) { nearest = d; next = i; } }
        // 12/28 14:50 UTC クラウド 三木の一時間の持ち主（act bot --mobile 描かず 1441-2・1444 の POSLOG_X：蜂須賀正勝ら「羽柴の槍組」の後ろの兵の持ち場 (-88,-74)・(-86,-71) が
        //   平田の柵の輪の内＝★「行き先があるのに20秒動かない兵」四本に一本）：根＝道を真ん中から切り直すと、縦隊の後列の持ち場（units_group.js の道沿いの並び）は
        //   道の始め（組の真ん中）より後ろを一直線に延ばし、坂の曲がり角 (-80,-84) を斜めに切って柵の内へ出た。通った道の角を前に残し、組の真ん中は今の区間の上へ寄せて差し込む
        //   （後列は通った角を折れてたどる・兵は移さない・道の先と着いた後の下知は同じ・?k1228pp=0 で前）
        if (K1228PP) {
          const [ax, az] = g.path[next - 1], [bx, bz] = g.path[next], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
          const t = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.z - az) * dz) / l2)), px = ax + dx * t, pz = az + dz * t;
          g.path = [...g.path.slice(0, next), [px, pz], ...g.path.slice(next)]; g.pathIdx = next + 1;
          g.anchor.x = px; g.anchor.z = pz; g._waitT = 0; g._fitAt = 0;
          g._mkPS = { x: c.x, z: c.z, t: rt.t };
          continue;
        }
        g.path = [[c.x, c.z], ...g.path.slice(next)]; g.pathIdx = 0;
        g.anchor.x = c.x; g.anchor.z = c.z; g._waitT = 0; g._fitAt = 0;
        g._mkPS = { x: c.x, z: c.z, t: rt.t };
      }
    }
    if (rt.t - (rt.flags.mkStackT || 0) >= 5) {
      rt.flags.mkStackT = rt.t;
      for (const g of rt.army.groups) {
        const strandedMove = g._fjR && g.order === 'move' && !g.dest && (!g.path || !g.path.length);
        // 12/05 12:30 UTC クラウド 三木の持ち主（act bot --mobile 3本に1本：76秒 convoy「別所の城下の備 3 二」5人が hold・行き先無のまま重なって止まる★★。
        //   この並べ直しは味方の組だけだった）：敵の待ちの組も、二十五歩内に本人の味方がいない時だけ、同じくその場で並べ直す（兵の数・強さ・持ち場は同じ）
        // 12/05 13:55 UTC クラウド 三木の持ち主（act bot --mobile 3本に1本：161秒 omura「別所の城下の備 3 二」5人が attack・行き先無のまま (-144,-97) に重なる★★）：
        //   敵の攻めの組も、十秒同じ所に重なり二十五歩内に本人の味方がいない時は、同じくその場の待ちへ移して並べ直す（兵の数・強さ・持ち場は同じ）
        // 12/05 14:35 UTC クラウド 三木の持ち主（act bot --mobile 位置の記録：④の押し出しの後、坂の下で十秒動かなかった「大村の別所勢」が上の直しで攻め→待ちへ移され、
        //   263〜329秒に十三〜十五人が坂で構えたまま④が 12/27 から進まず、百五十秒の刻限まで延びた）：筋書きで動かす大村の別所勢と三太夫の先手は外す（数・強さは同じ）
        const foeHold = g.team === 1 && (g.order === 'hold' || g.order === 'attack' || g.order === 'move') && g !== rt.flags.reserve && g !== rt.flags.sakite;
        if (g.team !== 0 && !foeHold || g.isPlayerSquad || g.routed || g.civ || g.order !== 'attack' && g.order !== 'hold' && g.order !== 'move' || gone(g)) continue;
        const al = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.downed && !u.woundOut && !u.mounted);
        // 11/22 03:30 クラウド 三木の持ち主（act bot --mobile 3本に1本：441秒「平野の西 1 二」12人が (-153,-109) に重なる★★。12人の内11人だけ間引かれ、一人が残って『皆』を外れた）：
        //   四人に三人より多く間引かれていれば足りる
        // 12/12 16:50 UTC クラウド 三木の持ち主（act bot --mobile 1638 の 276秒 convoy★★：「羽柴の備 平野の西 5 二」19人が move・行き先無のまま (-62,-29) に重なる。
        //   十五人は間引かれていたが、敵に触れた端の一人二人が太刀を振る（atk）だけで組の全部が並べ直しを外れていた）：振る者が四人に一人までなら、振る者はその場に残し、ほかを並べ直す（兵の数・強さ同じ・?k1212s=0 で前）
        const atkN = al.filter((u) => u.atk).length;
        if (al.length < 5 || (K1212S ? atkN > al.length * 0.25 : atkN > 0) || al.filter((u) => u.qualityAbstract).length < al.length * 0.75) continue;
        let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
        let close = 0;
        for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25) close++; }
        if (close <= al.length * 0.5) { g._mkStk = null; continue; }
        // 12/05 04:30 UTC クラウド 三木の持ち主（act bot --mobile 3本に1本：241秒 omura「羽柴の備 平野の西 1 一」12人が move・行き先無のまま (-151,-106) に重なって止まる★★。
        //   _fjR の無い組・敵が二十五歩内にいる時は上の直しを外れていた）：同じ所で十秒重なったままなら、号令と敵の近さに関わらず下の並べ直しへ（兵の数・強さは同じ）
        const stk = g._mkStk && Math.hypot(cx - g._mkStk.x, cz - g._mkStk.z) < 1.5 ? g._mkStk : (g._mkStk = { x: cx, z: cz, t: rt.t });
        const longStk = rt.t - stk.t >= 10;
        if (g.team === 1 && (g.order === 'attack' || g.order === 'move') && !longStk) continue;
        // 12/26 20 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1939 の 789秒 end★★：「味方の新手」7人が move・行き先まで四m のまま (-82,29) に重なって止まる。
        //   皆が間引かれた遠い兵で、下の並べ直しの後も move の号令が毎回持ち場へ引き戻した）：味方の組が行き先の六m 内で十秒重なったまま（着いた後の下知が無い時だけ）は、着いたとして待ちへ移し並べ直す（兵の数・強さ同じ・?k1226ma=0 で前）
        const arrivedMove = K1226MA && g.team === 0 && g.order === 'move' && g.dest && !g.onArrive && Math.hypot(cx - g.dest.x, cz - g.dest.z) < 6;
        const lostMove = g.order === 'move' && (!g.dest && (!g.path || !g.path.length) || arrivedMove);   // 行き先へ歩く組（秀吉の手の寄せ）は止めない
        // 12/05 04:40 行き先へ歩く組でも、十秒同じ所に重なったままなら号令と行き先は変えずに、その場で並べ直すだけにする（301秒 omura の★★）
        if (g.order === 'move' && !strandedMove && !longStk) continue;
        if ((foeHold || !(longStk && (g.order === 'hold' || lostMove))) && rt.army.nearestEnemy(al[0], 25, (o) => o.alive && !o.fleeing && !o.isStruct && !o.civ)) continue;
        if (longStk && lostMove && !strandedMove) { g.order = 'hold'; g.anchor = { x: cx, z: cz }; g.path = null; g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; }
        for (const u of g.units) if (!u.atk) { u.target = null; u.watch = null; }
        // 11/22 10:40 クラウド 三木の持ち主（act bot --mobile 3本に1本：371秒「平野の西 1 二」12人が hold のまま (-153,-110) に重なる★★。
        //   12人の内11人が間引かれ、待ちへ移しても散らしの行き先へ歩かない）：待ちの組は、その場で一m半おきの四列へ並べ直す（一人の動きは四m 未満・兵の数は同じ）
        if (strandedMove) {
          g.order = 'hold'; g.anchor = { x: cx, z: cz }; g.path = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false;
        }
        if (g.order === 'hold' || longStk && g.order === 'move') {
          const f = g.facing || 0, cs = Math.cos(f), sn = Math.sin(f);
          al.forEach((u, i) => {
            const a = (i % 4 - 1.5) * 1.5, b = (Math.floor(i / 4) - (Math.ceil(al.length / 4) - 1) / 2) * 1.5;
            const x = cx + a * cs - b * sn, z = cz - a * sn - b * cs;
            if (u.atk || rt.world?.inWaterAt?.(x, z) || rt.world?.walkable?.(x, z) === false) return;
            // 11/22 14:30 クラウド 三木の持ち主（act bot --mobile 376秒 kiga：「平野の西 2 一」の足軽が (-99,-4)→(-88,-5) と一息に十一m 跳んだ★。
            //   重なりから離れた者が真ん中を引いて、並べ直しの先が遠くなった）：四m より遠い者は置かずに歩かせる
            if ((x - u.pos.x) ** 2 + (z - u.pos.z) ** 2 > 16) { if (u.moveTo) { u.moveTo.x = x; u.moveTo.z = z; } return; }
            u.pos.x = x; u.pos.z = z;
            if (u.moveTo) { u.moveTo.x = x; u.moveTo.z = z; }
          });
          continue;
        }
        move(g, cx, cz, 'hold');
      }
    }
    const F = rt.flags;
    if (mikiLive !== rt) { mikiLive = rt; const _r = rt; _r?.cleanupTasks?.add?.(() => { if (mikiLive === _r) mikiLive = null; }); }   // K481 cloud-28：戦を閉じたら手放す（残ると次の戦の間も兵・地形が丸ごと残った）
    mikiHunt(rt, dt);
    // 11/18 04:45 クラウド kaito2（act bot 700秒：逃げた味方の侍二人が西の端 (-751,250) の外へ出た）：一秒ごとに、戦場の端（moveLim）の二歩内へ
    //   引き戻し、行き先も端の内へ収める（忍城 b_t10_oshi.js と同じ形。本人は動かさない）
    if (rt.t - (F.edgeT || 0) >= 1) {
      F.edgeT = rt.t;
      // 11/18 15:40 クラウド kaito2（act bot 675秒 kiga：味方の侍二人が (746,-751)＝一秒の間に端の二歩を駆け抜けた）：引き戻す線を端の八歩内へ
      const L = (rt.world?.def?.moveLim || 176) - 8;
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || !u.pos || u.isPlayer || u.isStruct) continue;
        // 11/18 05:50 クラウド 三木（act bot 477秒：逃げた味方の侍二人が南の端 (-435,-751)）：逃げ足は一秒の間に端の外へ戻る。
        //   端の二十歩内まで逃げた名の無い兵は、戦場を去った事にする（討たれた数には入れない。units.js の despawn）
        // 11/18 14:50 クラウド kaito2（act bot 501秒で決着・511秒に味方の侍二人が南の端 (-408,-751)）：決着の後は update が回らず、二十歩の帯では十秒の逃げ足で抜けた。
        //   本人から百m より遠い逃げ足は、端の八十歩内で戦場を去った事にする
        const band = Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) > 100 ? 80 : 20;
        if (u.fleeing && !u.name && (Math.abs(u.pos.x) > L - band || Math.abs(u.pos.z) > L - band)) { rt.army.despawn(u); continue; }
        // 11/19 06:55 クラウド持ち主（描かずの数え：崩れた荷駄の護衛三人が「逃げ」のまま百二十秒、本人の三十m 内を離れなかった＝逃げたのに傍でうろつく）：
        //   名の無い敵が四十秒逃げても戦場に残るなら、画の外（カメラの後ろ・左右の外）に出た時に戦場を去った事にする（討たれた数には入れない）
        if (u.team === 1 && !u.name && !u.civ) {
          if (!u.fleeing) u._mkFleeT = null;
          else if (u._mkFleeT == null) u._mkFleeT = rt.t;
          else if (rt.t - u._mkFleeT > 40 && rt.camera) {
            const q = MK_V.set(u.pos.x, u.pos.y + 1, u.pos.z).project(rt.camera);
            if (q.z > 1 || q.z < -1 || Math.abs(q.x) > 1.15 || Math.abs(q.y) > 1.15) { rt.army.despawn(u); continue; }
          }
        }
        for (let mi = 0; mi < 2; mi++) { const m = mi ? u._farWant : u.moveTo; if (m && Number.isFinite(m.x) && (Math.abs(m.x) > L - 1 || Math.abs(m.z) > L - 1)) { m.x = Math.max(1 - L, Math.min(L - 1, m.x)); m.z = Math.max(1 - L, Math.min(L - 1, m.z)); } }
        const x = Math.max(-L, Math.min(L, u.pos.x)), z = Math.max(-L, Math.min(L, u.pos.z));
        if (x !== u.pos.x || z !== u.pos.z) { u.pos.x = x; u.pos.z = z; u.warpedOnce = true; }
      }
      // 崩れた味方の組（羽柴の槍組など）は、敵から遠ざかる向きのまま西の端まで六百m余り逃げていた（描かずの通し 556秒 (-256,163)）。
      //   崩れた味方は秀吉の本陣（平井山の方・東）へ逃げ戻る。決着の後も端へ着かない
      for (const g of rt.army.groups) {
        if (g.team !== 0 || !g.routed || g.civ || g._mkHome || !g.fleeDir || gone(g)) continue;
        const c = g.center(), dx = HIDE_SEAT.x - c.x, dz = HIDE_SEAT.z - c.z, d = Math.hypot(dx, dz) || 1;
        g.fleeDir.x = dx / d; g.fleeDir.z = dz / d; g._mkHome = true;
      }
      // 一人ずつ逃げる味方も、本人から百二十mより離れたら東の本陣へ向ける（そばで逃げる姿はそのまま）
      const me = rt.player.u.pos;
      for (const u of rt.army.units) {
        if (u.team !== 0 || !u.fleeing || !u.alive || u.isPlayer || !u.moraleFleeDir || u._mkHome || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 120) continue;
        const dx = HIDE_SEAT.x - u.pos.x, dz = HIDE_SEAT.z - u.pos.z, d = Math.hypot(dx, dz) || 1;
        u.moraleFleeDir = { x: dx / d, z: dz / d }; u._mkHome = true;
      }
    }
    // 11/18 17:40 クラウド kaito2（④の討ち取り0〜3）：POSLOG で大村坂の懸かりの後、本人を的にする別所勢が十四〜十九人・十m内に十八人。
    //   本人は構えで受け続けて息が尽き（傷0のまま息3）、一太刀も合わせられなかった。大村の段は、本人を的にするのを近い五人までにし、
    //   残りは本人のそばの味方へ斬りかかる（兵の数・強さは変えない。囲みの外で味方と斬り合う姿が増える）
    // 11/19 03:35 クラウド持ち主（act bot の位置の記録：④で坂の弓兵が本人と六m を保ったまま東へ二百m余り下がり、本人が百二十秒追って坂を離れ、討ち取り0のまま段が二百五十秒）：
    //   懸かりの後、坂から七十m より遠くへ出た別所の雑兵は城へ逃げ帰る（名のある将は残る）。坂の外で本人を引き回さない
    // 12/23 08:40 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0823 の位置の記録：③の 207〜272秒、本人は平田の木戸 (-72,-43) で
    //   「別所の城下の備 2 二」八〜十一人に寄られて避けたまま坂へ向かえず、③が百五十四秒・討1。③の始めの退かせ（k1223jk）の後に、
    //   百m の外から寄せて来た城下の備が木戸で本人に打ち掛かっていた）：③で本人が坂の下へ着く前は、一秒ごとに、木戸の百m 内で
    //   本人の四十m 内へ来た城下の備・毛利の護衛の塊も同じく城へ退かせる（討たず・消さず・数と強さは同じ・?k1223kg=0 で前）
    //   続き（act bot --mobile 0830 の失：④の 344〜425秒、本人が息切れで木戸 (-73,-51) へ下がり、城下の備 3 二・毛利の護衛 1 一 の二十八人に命4まで寄られ、
    //   そのまま坂を離れて五百秒さまよい刻限で負け）：坂の下へ着いた後と懸かれの後も、大村の段の間は同じく退かせる
    if (K1223KG && K1223JK && F.step === 2 && rt.t - (F.kgT || 0) >= 1 && rt.player.u.alive) {
      F.kgT = rt.t;
      const me = rt.player.u.pos;
      if (Math.hypot(me.x - GATE.x, me.z - GATE.z) < 100) for (const g of rt.army.groups) {
        if (g.team !== 1 || g.routed || gone(g) || !/城下の備|毛利の搬入の護衛/.test(g.name || '')) continue;
        const c = g.center();
        if (Math.hypot(c.x - me.x, c.z - me.z) > 40) continue;
        g.noRout = false; g.focus = null; g.onArrive = null; g.stay = false; g._charge = false; g.allOutRun = false;
        flee(g, 1, .4);
      }
    }
    if (F.step === 2 && F.omuraGo && rt.t - (F.leashT || 0) >= 1) {
      F.leashT = rt.t;
      // 12/24 15:15 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1504・1504-2 の位置の記録：④の間 本人が息切れで坂を下ると、本人を追った別所勢が
      //   大村から七十m を越えた所でこの綱で逃げ、逃げた兵は「討ち取った」に数えられて④が本人の討0 のまま六〜十八秒で済んだ）：
      //   ④の間（⑤の前）は、本人の二十五m 内で本人に懸かる者は綱で逃がさない（離れた者は今のまま・兵の数・強さは同じ・?k1224ln=0 で前）
      const P = rt.player.u, keep = K1224LN && !F.mk5Seen && P.alive;
      for (const u of F.reserve.units) if (u.alive && !u.name && !u.fleeing && Math.hypot(u.pos.x - OMURA.x, u.pos.z - OMURA.z) > 70 && !(keep && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 25)) { u.fleeing = true; u.target = null; u.watch = null; u.aiT = 0; }
      // 12/24 21:30 UTC クラウド 三木の一時間の持ち主（18:38 の行の【未】act bot 1830：④の間 本人が息切れで坂を離れると、上の綱で残した二十五m 内の別所勢が
      //   本人を追って南へ (-68,-200) まで付いて行き、大村坂の持ち場が空いた）：本人が大村から百十m より離れたら、付いて来た別所勢は的を外し
      //   逃がさず（討ちに数えない）大村坂へ戻す（二十秒に一度・兵の数・強さは同じ・?k1224bk=0 で前）
      // 12/25 12:30 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1219・1219-2 の位置の記録：④の百五十秒、本人は命が満ちたまま息切れで坂の北の
      //   (-63,-35)・(-46,-18)〔大村から八十〜百m〕を走り回り、別所勢と先手が付いて来て斬り合いにならず、④の本人の討は 1・1。百十m の戻しに届かなかった）：
      //   坂を守る別所勢は平田の陣の際まで追わない＝本人が大村から七十五m より離れたら、大村から五十五m を越えて付いて来た者を坂へ戻す（?k1225bn=0 で前）
      const BN = K1225BN, bnFar = BN ? 75 : 110, bnU = BN ? 55 : 70;
      if (K1224BK && keep && Math.hypot(P.pos.x - OMURA.x, P.pos.z - OMURA.z) > bnFar && rt.t - (F.mkBackT ?? -Infinity) >= 20) {
        let back = 0;
        for (const u of F.reserve.units) if (u.alive && !u.name && !u.fleeing && Math.hypot(u.pos.x - OMURA.x, u.pos.z - OMURA.z) > bnU) { u.target = null; u.watch = null; u.aiT = 0; back++; }
        if (back) { F.mkBackT = rt.t; move(F.reserve, OMURA.x, OMURA.z, 'attack'); }
        // 12/25 11:20 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1100-2 の位置の記録：④の初めに息切れの本人が坂を離れると、三太夫の先手三人が
        //   本人を追って (-233,-34) まで百七十m 付いて行き、④⑤が本人の討0 のまま済んだ。上の戻しは大村の別所勢だけで先手は追い続けた）：
        //   先手も同じく、大村から七十m を越えて付いて来た者は的を外し大村坂へ戻す（逃がさず・討ちに数えない・兵の数・強さは同じ・?k1225sk=0 で前）
        if (K1225SK && F.sakite && !gone(F.sakite)) {
          let sb = 0;
          for (const u of F.sakite.units) if (u.alive && !u.name && !u.fleeing && Math.hypot(u.pos.x - OMURA.x, u.pos.z - OMURA.z) > bnU) { u.target = null; u.watch = null; u.aiT = 0; sb++; }
          if (sb) { F.mkBackT = rt.t; F.sakite.focus = null; move(F.sakite, OMURA.x, OMURA.z + 7, 'attack'); }
        }
      }
    }
    // 11/29 03:50 UTC クラウド 三木の持ち主（K582・K313 描かずの通し：倒れて直前から再開した後、④「三太夫の勢を討つ」が四百秒進まず残った。
    //   ふだんは懸かれから三〜二十五秒で済む）：百五十秒後は残る雑兵を退かせ、三太夫に味方を向かわせる。本物の一撃が届かなければ頼み直す。
    // 12/26 15:55 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1536 の位置の記録：④の 223→306秒、息切れの本人は大村の七十m 西 (-135,-109) へ退いて討0 のまま、
    //   懸かれから百五十秒の締めで④が済んだ＝K1497）：K1226JF＝この百五十秒は本人が大村の七十m 内に居る間だけ数える（離れている間は止まる・兵の数と強さは同じ・?k1226jf=0 で前）
    if (K1226JF && F.step === 2 && F.omuraGo && !F.mk5Seen) {
      const dt = rt.t - (F.mk4ET ?? rt.t); F.mk4ET = rt.t;
      if (dt > 0 && dt < 1 && rt.player.u.alive && Math.hypot(rt.player.u.pos.x - OMURA.x, rt.player.u.pos.z - OMURA.z) < 70) F.mk4E = (F.mk4E || 0) + dt;
    }
    if (F.step === 2 && F.omuraGo && !F.mk5Seen && rt.t - (F.mk4CapT ?? -Infinity) >= 10 && (K1226JF ? (F.mk4E || 0) : rt.t - (F.omuraGoT ?? rt.t)) >= 150 && this.missionOf(rt) === 3) {
      F.mk4Cap = true;
      F.mk4CapT = rt.t;
      F.mk4Cap0 ??= rt.t;
      const P = rt.player.u;
      for (const u of F.reserve.units) {
        if (!u.alive || !this.omuraFoe(u) || this.omuraDefeated(u) || u.name === '別所甚太夫') continue;
        if (!u.name) { u.fleeing = true; u.target = null; u.watch = null; u.aiT = 0; continue; }
        let killer = null, kd = Infinity;
        rt.army.forNear(u.pos.x, u.pos.z, 60, (o) => {
          if (!mikiFighting(o) || o === P || o.isPlayer || o.team !== P.team || o.isStruct) return;
          const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
          if (d < kd) { kd = d; killer = o; }
        });
        u.fleeing = false; u.invuln = false; u.noTarget = false; rt.army.kill(u, killer);
        if (u.alive && killer) { killer.target = u; killer.watch = null; killer.aiT = 0; }
        if (u.alive && mikiFighting(u)) {
          if (u.group) { u.group.noAI = false; u.group.stay = false; u.group.order = 'attack'; u.group.seekRange = Math.max(u.group.seekRange || 0, 60); }
          u.target = killer || P; u.watch = null; u.aiT = 0;
        }
        // 12/23 06:10 UTC クラウド 三木の一時間の持ち主（act bot 0548-2：④が二百九十二秒・⑤が二百十二秒続き一戦が二十一分。締めの倒しは K708 で本物の一撃を待ち、
        //   味方の刃が届かず百秒余り空回りした）：締めから三十秒たっても立つ名のある者は命を一割へ（次の一撃で倒れる。数・寄せは同じ・?k1223cp=0 で前）
        if (K1223CP && u.alive && u.name && u.maxHp && rt.t - F.mk4Cap0 >= 30) u.hp = Math.min(u.hp, u.maxHp * 0.1);
        // 12/23 08:50 UTC 同じ持ち主（act bot --mobile 0830 の失：三太夫は命一割（8）のまま締めから四百秒立ち、味方の刃が届かず④が六百秒で刻限の負け）：
        //   締めから九十秒たっても立つ三太夫は、手負いのまま城へ落ちる（倒さない・K708 のまま。落ちた者は④の討ち済みに数え、⑤へ進む・?k1223sf=0 で前）
        if (K1223SF && u.alive && u.name === '別所三太夫' && rt.t - F.mk4Cap0 >= 90) {
          SAN_FLED.add(u); u.fleeing = true; u.target = null; u.watch = null; u.aiT = 0; u.focusPlayer = false;
          rt.say('組頭', '三太夫は手負いで城へ落ちた！　残るは甚太夫じゃ', 5);
        }
      }
    }
    // 12/05 05:40 UTC クラウド 三木の持ち主（K582 ④の間延び：位置の記録で④の雑兵が残り二〜四人になった後も、三太夫は本人から三十六〜四十一m の坂の上に
    //   命35のまま立ち、本人は坂の下で四十五秒 討0のまま待った）：雑兵が残り六人以下になったら三太夫が自ら本人へ打ち掛かり、
    //   本人から三十m より遠い残りの雑兵は崩れて城へ退く（兵の数・強さは変えない。勢が尽きて大将が自ら槍を取る形）
    if (F.step === 2 && F.omuraGo && !F.mk5Seen && rt.t - (F.mk4LastT || 0) >= 1 && this.missionOf(rt) === 3 && rt.player.u.alive) {
      F.mk4LastT = rt.t;
      const P = rt.player.u;
      const foot = F.reserve.units.filter(u => !u.name && !this.omuraDefeated(u));
      if (foot.length <= 6) {
        const san = F.reserve.units.find(u => u.name === '別所三太夫' && u.alive);
        if (san && !san.fleeing && !san.woundOut && !san.downed) {
          if (san.group) san.group.noAI = false;
          if (san.target !== P) { san.target = P; san.focusPlayer = true; san.aiT = 0; }
        }
        for (const u of foot) if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 30) { u.fleeing = true; u.target = null; u.watch = null; u.aiT = 0; }
      }
    }
    if (F.step === 2 && F.omuraGo && rt.t - (F.crowdT || 0) >= 0.5 && rt.player.u.alive) {
      F.crowdT = rt.t;
      const P = rt.player.u, on = [];
      for (const u of rt.army.units) if (u.alive && !u.fleeing && u.team !== P.team && u.target === P && !u.name) on.push([Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z), u]);
      if (on.length > 5) {
        on.sort((a, b) => a[0] - b[0]);
        for (let i = 5; i < on.length; i++) {
          const u = on[i][1];
          const mate = rt.army.nearestEnemy(u, 16, (o) => !o.isPlayer && !o.fleeing && !o.isStruct && !o.civ);
          if (!mate) continue;
          u.target = mate; u.pullUntil = 0; u.aiT = Math.max(u.aiT || 0, 1.5);
        }
      }
    }
    // 近くは実兵だけ。主人公を追う四方の遠景軍勢を作らない。
    mikiKidoLight(rt, dt);
    // 空の色のしきい値だけで星が一斉に消えないよう、夜明けに合わせて薄くする。
    if (rt.world.stars) {
      const night = rt.world.nightAmount();
      rt.world.stars.material.opacity = .24 * night;
      rt.world.stars.visible = night > .02;
    }
    // 布だけを風で揺らす。骨は固定し、形と材質は準備時のものを使い回す。
    for (let i = 0; i < F.horoCloths.length; i++) {
      const cloth = F.horoCloths[i], wave = Math.sin(WIND_STATE.t * 3 + i * 1.7);
      cloth.rotation.x = 0.04 + wave * 0.025 * Math.min(2, WIND_STATE.gust);
      cloth.rotation.z = wave * 0.025;
    }
    if (F.ending || rt.over || !rt.player.u.alive) return;
    F.poll = (F.poll || 0) - dt;
    if (F.poll > 0) return;
    F.poll = 0.5;
    this.haulLoads(rt);
    this.roadTurn(rt);
    if (F.mkYoin) { if (MK_YOIN.tick(rt)) { F.mkYoinDone = true; this.end(rt, true); } return; }   // 余韻の三十秒（miki/yoin.js）
    if (!F.step) { if (MK_OPEN.tick(rt, this.mkCtx(rt))) this.convoy(rt); return; }
    if (F.step === 3) {
      // 木戸の目前で接敵した寄せ手は、後列の到着を待たず戦う。
      // 浅瀬までの道順は保ち、壁越しには下知を切り替えない。
      for (const g of F.mkSally.waves) if (g.order === 'path') pressFront(rt, g, GATE);
      // 戻る道に時間が掛かっても、帰着後の守備に三分を残す。
      const sallyLimit = Math.max(F.mkSally.t0 + 300, (F.mkSally.arrivedT ?? F.mkSally.t0) + 180, F.mkSally.until ?? 0);
      if (!F.mkSally.retreatOrdered) kokugen(rt, sallyLimit - rt.t);   // 刻限の赤い線（kokugen.js）
      if (MK_DESHIRO.tick(rt, this.mkCtx(rt))) MK_KIGA.start(rt, this.mkCtx(rt));
      // 期限内に城兵を退かせたなら、退却を見送る八秒の間に敗北させない。
      else if (rt.t >= sallyLimit && !F.mkSally.retreatOrdered) {
        // 刻限の負けから戻した時は、戻した刻から段の始めと同じ三百秒（寄せの出る刻 t0 は変えない。battle_retry.js retryClockOnTimeUp・?retryseg=0 で前）
        retryClockOnTimeUp(rt, (r) => { const S = r.flags.mkSally; if (S) { S.until = r.t + 300; S.deadlineSaid = false; } });
        this.end(rt, false, '平田の木戸を守り切れず、囲みを立て直す');
      }
      else if (rt.t >= sallyLimit - 60 && !F.mkSally.deadlineSaid) {
        F.mkSally.deadlineSaid = true;
        rt.say('組頭', F.mkSally.arrived ? '平田の木戸を守れ！　城兵を食い止めよ！' : '城兵がまた来るぞ！　平田の木戸へ急げ！', 4);
      }
      return;
    }   // 出撃を退けたら、止めた兵糧と飢える城（miki/kiga.js）
    // 11/28 16:40 クラウド 三木の持ち主（K582 流れ：余韻の勝鬨と「追うな」の後に続きの四段の戦いが始まり、話が逆になっていた・描かずの通し 674秒）：
    //   兵糧の確かめが済んだら続きの段へ入り（mkYoinDone＝続きの段へ入ってよい印）、余韻は続きの段が尽きた後の締めにする（end の下）
    if (F.step === 4) { if (MK_KIGA.tick(rt, this.mkCtx(rt))) { F.mkYoinDone = true; this.end(rt, true); } return; }
    // 持ち場を移す前に討死を拾い、最後の城兵と相討ちでも知らせを失わない。
    this.taniTick(rt);
    this.sortieTick(rt);
    if (F.step !== 1 && F.stepT === rt.t) return;
    this.routeTick(rt);
    // 敵将の声は、姿と声が届く距離で各一度だけ。遠くの城主に叫ばせない。
    const speakerBit = F.step === 2 ? 2 : 1;
    const speaker = (F.step === 2 ? F.reserve : F.sally).units[0];
    if (!(F.foeSpoken & speakerBit) && speaker.alive && !speaker.fleeing && !speaker.woundOut &&
      Math.hypot(speaker.pos.x - rt.player.u.pos.x, speaker.pos.z - rt.player.u.pos.z) < 24 &&
      weatherSees(rt.world, rt.player.u.pos, speaker.pos) && !rt.army.terrainBlocks(rt.player.u.pos, speaker.pos) &&
      !rt.army.wallBetween(rt.player.u.pos, -1, speaker.pos)) {
      F.foeSpoken |= speakerBit;
      rt.say(speaker.name || '別所の侍', F.step === 2 ? 'この坂は譲らぬ。城の者を飢えさせぬ！'
        : '城へ兵糧を届けるぞ！　平田の木戸を抜け！', 4);
    }
    if (F.step === 1) {
      pressFront(rt, F.escort, F.guard.anchor);
      // 11/18 15:35 クラウド kaito2（act bot 15:19：荷駄の護衛三十一人が本人と槍組に触れて十二秒で崩れ、段1 の本人の討ち取り2・受けた傷0「簡単すぎ」）：
      //   護衛の先頭が本人の十二m内に来てから二十五秒は、士気を三十六より下げない（出城の寄せ手と同じ型・崩れなくはしない）。人数・強さは変えない
      if (!F.dropped && !gone(F.escort)) {
        const pu = rt.player.u;
        if (F.escortMetT == null && F.escort.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < 12)) F.escortMetT = rt.t;
        if (F.escortMetT != null && rt.t - F.escortMetT < 25 && !F.escort.routed) F.escort.morale = Math.max(F.escort.morale || 0, 36);
      }
      // 12/19 クラウド三木の持ち主（act bot --mobile POSLOG 04:51：①の護衛が 22/29 で止まり、本人が討ち続けても残りが二百秒崩れず、319秒で刻限の負け）：
      //   護衛が四分の一まで減り、四十秒だれも欠けない時は、残りは荷を捨てて西へ退く（崩れ）。四分の三は本人と味方の槍組が討った後だけ。?k1219esc=0 で前
      if (K1219ESC && !F.dropped && !gone(F.escort)) {
        let left = 0;
        for (const u of F.escort.units) if (u.alive && u.hp > 0 && !u.fleeing && !u.woundOut && !u.noTarget && !u.gone) left++;
        if (left !== F.escLeft) { F.escLeft = left; F.escLeftT = rt.t; }
        else if (left <= Math.ceil(F.escort.units.length * 0.25) && rt.t - F.escLeftT > 40) flee(F.escort, -1, 0);
      }
      // 味方も先頭が接敵すれば受ける。柵の回り道は目前の敵に届くまで保つ。
      pressFront(rt, F.guard, F.dropped ? GATE : F.guard.anchor, 8);
      pressFront(rt, F.hirata, GATE, 8);
      // 出撃の下知を受けた組だけ動かす。川の浅瀬までの道は保つ。
      for (const g of F.sallies) if (g.sortieStarted) pressFront(rt, g, GATE);
      // 11/6 fixc1901_miki：大村の別所勢は平田の木戸へ呼ばない（大村坂に構えたまま）
    } else if (F.step === 2 && F.omuraGo) {
      // 最後の寄せでは本人を追う下知を保つ。坂の整列へ戻すと残兵が来なくなる。
      if (!F.lastStand) pressFront(rt, F.reserve, OMURA);
      // 攻め上る槍組に守備用の接敵待ちを掛けない。八歩先に敵がいなくても坂へ進む。
      // 後列が回り道を歩いている間は道順と到着後の攻撃命令を保つ。
      for (let gi = 0; gi < 2; gi++) { const g = gi ? F.hirata : F.guard; if (!gone(g) && g.order === 'hold') move(g, OMURA.x, OMURA.z, 'attack'); }
    }
    const hit = rt.player.lastHit;
    if (hit && rt.t - hit.t < 2 && rt.player.u.alive && rt.t >= (F.dangerSaidT ?? -24) + 24) {
      F.dangerSaidT = rt.t;
      F.dangerCount = (F.dangerCount || 0) + 1;
      rt.bark(hit.ranged
        ? '矢玉じゃ！　柵の陰へ下がれ！'
        : hit.back || hit.side
          ? '脇を取られたぞ！　向き直れ、味方の列へ下がれ！'
          : hit.guardBroken || hit.exhausted
            ? '構えが崩れたぞ！　味方の後ろで息を整えよ！'
            : F.dangerCount <= 2 ? '正面を守れ！　味方の列で受けよ' : '隣と槍をそろえよ！　列を離れるな', true);
    }
    if (gone(F.escort) && gone(F.egun) && !F.massRetired[0]) { F.massRetired[0] = true; F.escortMass.retreat(30, 20); }
    if (F.sallies.every(gone) && !F.massRetired[1]) { F.massRetired[1] = true; F.sallyMass.retreat(30, 20); }
    // 11/6 fixc1901_miki（十4）：秀吉は大村で傷を負っていない。手傷で退く筋はやめた（秀吉は invuln）
    this.omuraTick(rt);
    // 持ち場が押し破られた所だけ開く。修復すると同じ柵と当たりへ戻す。
    let opening = false, repairDistance = 12;
    F.repairAt = null;
    for (let qi = 0, QA = F.blockades; qi < QA.length; qi++) { const q = QA[qi];
      if (q.broken) {
        opening = true;
        const d = Math.hypot(rt.player.u.pos.x - q.x, rt.player.u.pos.z - q.z);
        if (d < repairDistance) { repairDistance = d; F.repairAt = q; }
        continue;
      }
      const push = mikiFenceTally(rt, q);   // 寄せ手の数 − 味方の数（下の小さな関数へ出した・同じ順・同じ答え）
      q.damage = push > 0 ? q.damage + push * 0.5 : Math.max(0, q.damage - 0.5);
      if (q.damage >= 12) {
        q.broken = true; opening = true; q.wall.opened = true; q.wall.wall = false;
        if (q.wall.mesh) q.wall.mesh.visible = false;
        if (rt.t >= (F.fenceSaidT ?? -8) + 8) {
          F.fenceSaidT = rt.t;
          rt.bark(F.step === 2 ? '平田の柵が破れた！　戻らず大村で列を固めよ'
            : F.dropped ? '柵が破れた！　木戸で味方と共に城兵を受けよ'
              : '柵が破れた！　まず荷を止めよ。余裕があれば柵を直せ');
        }
      }
    }
    if (!F.dropped && !F.supplyThrough) {
      // 柵の持ち場が残る間は合流口で荷を止める。隙が開けば搬入を再開する。
      // 12/12 21:30 クラウド三木（act bot 2033 の 300秒 失：味方の槍組が崩れた後、本人が護衛と斬り合う目の前で荷が口を抜けた）：
      //   本人が荷の二十m 内で道を塞いでいる間は、槍組が崩れても荷を合流口で止める（兵の数・強さ・道は同じ・?k1212p=0 で前）
      let mkBlock = false;
      if (K1212P && rt.player.u.alive && F.carts.anchor.x > -125 && F.carts.anchor.x < -85) {
        for (let i = 0, A = F.carts.units; i < A.length; i++) { const u = A[i];
          if (u.alive && !u.fleeing && Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 20) { mkBlock = true; break; }
        }
      }
      if (mkBlock || (F.carts.anchor.x > -108 && F.carts.anchor.x < -90 && !opening && !gone(F.hirata))) {
        if (F.carts.order === 'path') { F.carts.order = 'hold'; F.convoyHeld = true; }
      } else if (F.convoyHeld) { F.carts.order = 'path'; F.convoyHeld = false; }
      // 先頭の荷も見落とさず、一度通った荷だけを搬入分に数える。
      for (let i = 0; i < F.carts.units.length; i++) {
        const u = F.carts.units[i];
        if (F.cartArrived[i] || !u.alive || u.fleeing || u.woundOut || u.pos.x <= 60 || u.pos.z <= 0) continue;
        F.cartArrived[i] = 1; F.delivered++;
      }
      if (F.delivered > 0) {
        F.supplyThrough = true; kakoiEvent.supplyThrough(F.kakoi, 5 * F.delivered / F.carts.units.length);
        return this.end(rt, false, '兵糧の荷が城の口を抜けた');
      }
      // 12/23 07:20 UTC 同じ持ち主（act bot --mobile 0645・0658 の失：①が三百秒余り、護衛は 117秒に二十五人中十九人討たれた所で止まり、
      //   残る四〜七人は荷の脇を歩くだけ。本人は寄せる城下の備・毛利の護衛を五十余人討ちながら護衛に届かず、荷が口を抜けて負け）：
      //   本人がもう二人以上討っていて、護衛が三分の一以下まで痩せて四十五秒たてば、残りの護衛も崩れて退く（討たず・消さず・?k1223eb=0 で前）
      if (K1223EB && (F.escK || 0) >= 2 && !gone(F.escort)) {
        let n = 0; for (const u of F.escort.units) if (u.alive && !u.gone && !u.fleeing && !u.woundOut) n++;
        if (n <= Math.ceil(F.escort.units.length / 3)) { F.escLowT ??= rt.t; if (rt.t - F.escLowT >= 45) flee(F.escort, 1, .4); }
      }
      // 槍の護衛が崩れれば、鉄砲組も荷を捨てて退く。遠い射手の全滅を待たせない。
      if (gone(F.escort)) {
        // 11/18 夜50-32：鉄砲組は槍の護衛が崩れても、込めた一放ちを本人へ撃ってから退く（十二秒）。崩れと同時に背を向け、一発も撃たずに消えていた
        F.egunLeaveT ??= rt.t + 12;
        this.dropLoads(rt);
      }
    }
    // 荷を止めると上の判定には戻らないため、鉄砲組の退却はその後も確かめる。
    if (F.egunLeaveT != null && rt.t >= F.egunLeaveT) {
      if (!gone(F.egun)) flee(F.egun, -1, 0);
      F.egunLeaveT = null;
    }
    // 自分の体力とは別に、二つの持ち場を守る戦。退く前から残る戦える兵を知らせる。
    let guardLeft = 0, hirataLeft = 0;
    for (let i = 0, A = F.guard.units; i < A.length; i++) { const u = A[i]; if (u.alive && !u.fleeing && !u.woundOut && !u.noTarget) guardLeft++; }
    for (let i = 0, A = F.hirata.units; i < A.length; i++) { const u = A[i]; if (u.alive && !u.fleeing && !u.woundOut && !u.noTarget) hirataLeft++; }
    const omuraGuard = F.step === 2 ? this.omuraGuard(rt) : null;
    const omuraLeft = omuraGuard === F.hirata ? hirataLeft : guardLeft;
    const omuraSupport = F.step === 2 ? this.omuraSupport(rt) : null;
    let supportLeft = 0;
    if (omuraSupport) for (let i = 0, A = omuraSupport.units; i < A.length; i++) { const u = A[i];
      if (u.alive && !u.fleeing && !u.woundOut && !u.noTarget) supportLeft++;
    }
    // 三分の一まで減ってからでは列を支える間がない。六割で最初の警告を出す。
    // 警告だけを早め、敗北の条件・兵の強さ・士気は変えない。
    const guardThin = F.step === 2 ? !omuraGuard || omuraLeft <= omuraGuard.units.length * .6 || omuraGuard.morale <= 25
      : gone(F.guard) || guardLeft <= F.guard.units.length * .6 || F.guard.morale <= 25;
    const hirataThin = gone(F.hirata) || hirataLeft <= F.hirata.units.length * .6 || F.hirata.morale <= 25;
    // 平田を捨てて大村へ移った後は、古い持ち場を敗北の条件にしない。
    // 11/6 fixc1901_miki（十二3・二1）：平田の守りが崩れても負けにしない。史実どおり平田は一時落ち、秀吉が駆けつけて大村坂で戦う
    // 12/23 05:55 UTC クラウド 三木の一時間の持ち主（act bot 0539-2：①が 13→120秒と長く、羽柴の槍組と平田の守りが崩れた同じ秒に荷を落とし、
    //   ②「平田の木戸で、別所勢を止める」が一度も出ずに③へ飛んだ）：荷を落として百二十秒の内で本人が木戸で二人討つ前は、ここで大村へ移さず
    //   ②を出したまま（城兵の寄せは下の sortieTick のとおり・二討ちか二百秒の上限で進む＝止まらない・?k1223gw=0 で前）
    if (F.step === 1 && F.dropped && gone(F.guard) && gone(F.hirata) &&
      !(K1223GW && K1212G && (F.gateK || 0) < 2 && rt.t - F.droppedT < 120)) {
      for (const g of F.sallies) if (!gone(g)) flee(g, 1, 0.4);
      return this.omura(rt);
    }
    // 12/05 11:35 UTC クラウド 三木の持ち主（act bot --mobile 描かず 1126 の 283秒〔失〕：④で槍組が持ち場（spearAt）から外れただけで「列が無い」と数え、
    //   鉄砲組と秀吉の手が崩れた所で負けになった）→ 負けは槍組・平田の守りも本当に崩れた時だけ（持ち場から外れて戦う列は残る列に数える。兵の数・強さは同じ）
    // 12/08 釣り合い②（本人の手と関わり無く味方の列が尽きて負けない）：「大村へ退いた味方の列も崩れた」の即の負けは外す。
    //   坂へ遅れる・寄せ手を退けられない負けは③④の刻限が裁く
    if (F.step === 2 && guardThin && !F.omuraGuardWarned) {
      F.omuraGuardWarned = true;
      rt.say('組頭', !omuraGuard ? '大村の槍組が退いた！　残る味方の列へ下がれ！'
        : '大村の槍組が危うい！　坂の味方へ下がれ！', 5);
    } else if (F.step === 1 && guardThin && !F.guardWarned) {
      F.guardWarned = true;
      rt.say('組頭', gone(F.guard) ? '西の槍組が退いた！　平田の木戸で城兵を止めよ！'
        : '西の槍組が危うい！　味方の旗へ寄り、列を支えよ！', 5);
    } else if (F.step === 1 && hirataThin && !F.hirataWarned) {
      F.hirataWarned = true;
      rt.say('組頭', gone(F.hirata) ? '平田の守りが退いた！　残る槍組と道を守れ！'
        : '平田の守りが薄い！　南の木戸で城兵を受けよ！', 5);
    }
    // 11/14 クラウド：act bot で大村の合図が 278 秒・甚太夫を討つのが 460 秒前後になり、三回中二回が十分の期限（600）に掛かって負けた。大村へ懸かってからは最低 330 秒を持たせる
    //   （合図が早くても、三太夫の勢と甚太夫を自分で討つ段が六百秒に収まらず三回とも 621 秒で負けた。懸かった後は九百秒まで）
    // 荷駄と平田の戦いに時間が掛かっても、大村への移動と合流に独立した猶予を残す。
    const back = MK_TIMEUP.get(rt);
    if (back && back.lostT != null && rt.t < back.lostT) {   // 刻が巻き戻った＝写しへ戻した
      back.until = rt.t + (F.omuraGo ? 330 : 300); back.lostT = null; F.deadlineSaid = false;
    }
    const limit = Math.max(F.omuraGo && F.omuraGoT != null ? Math.max(900, F.omuraGoT - F.battleT + 330)
      : F.step === 2 ? Math.max(BATTLE_LIMIT, F.stepT - F.battleT + 300) : BATTLE_LIMIT, back?.until != null ? back.until - F.battleT : 0);
    const left = Math.max(0, Math.ceil(limit - (rt.t - F.battleT)));
    const deadline = left <= 60 ? `。退く下知まで${left}秒。持ち場へ戻れ` : '';
    let guide = '';
    if (F.step === 1) guide = F.dropped
      ? F.sallies.every(gone) ? '荷は止めた。大村へ移れ' : '柵の外を南へ回れ。平田で城兵を退けよ'
      : '大村道の槍組に加わり、荷駄の護衛を退けよ';
    // 12/20 02 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0146 の位置と討った者の記録：②の56〜136秒、本人は木戸の東で討0・
    //   城を出た組と城下の備は平野の西の備・番の列・物見櫓の守りが七十人余り討ち、城兵が尽きた所でこの行が 12/12 の「本人が木戸で二人討つまで待つ」
    //   （sortieTick）を飛ばして大村へ移していた）→ 城兵が尽きた時の大村への移りは sortieTick の判定だけに任せる（二人・二百秒・木戸の六十m 内に敵無し
    //   のどれかで進む＝止まらない）。城兵が尽きた後は、木戸の六十m 内に残る敵を印にする（下・?k1220g=0 で前）
    if (F.step === 1 && F.dropped && F.sallies.every(gone) && (K1220G_OFF || !K1212G)) this.omura(rt);
    F.hirataFoe = null;
    if (F.step === 1 && F.dropped) {
      let castleSoldiers = 0, nearest = 32;
      const p = rt.player.u.pos;
      // 浅瀬の小隊だけでなく、西の坂から加わった城兵も見届ける。
      // 同じ敵隊の一覧を使い、寄せる前の控えは門の近くへ来るまで印にしない。
      for (let gi = 0, GA = F.foes; gi < GA.length; gi++) { const g = GA[gi]; for (let ui = 0, UA = g.units; ui < UA.length; ui++) { const u = UA[ui];
        if (!g.sortieStarted) continue;
        if (!u.alive || u.fleeing || u.woundOut || u.noTarget) continue;
        castleSoldiers++;
        if (Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) > 24) continue;
        const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
        if (d >= nearest || !weatherSees(rt.world, p, u.pos) ||
          rt.army.terrainBlocks(p, u.pos) || rt.army.wallBetween(p, -1, u.pos)) continue;
        nearest = d; F.hirataFoe = u;
      } }
      F.castleLeft = castleSoldiers;
      // 12/20 上の行の続き：城兵が尽きて本人の二討ちを待つ間は、木戸の六十m 内に残る一番近い敵（城下の備など）を印にする（半秒ごとに選び直す）
      if (!K1220G_OFF && K1212G && !F.hirataFoe && !castleSoldiers && (F.gateK || 0) < 2) {
        const keep = F.gateFoe;
        if (rt.t - (F.gateFoeT || 0) >= 0.5 || !keep?.alive || keep.fleeing) {
          F.gateFoeT = rt.t; F.gateFoe = null;
          let best = 1e9;
          for (let i = 0, A = rt.army.units; i < A.length; i++) { const u = A[i];
            if (!u.alive || u.team !== 1 || u.civ || u.isStruct || u.fleeing || u.woundOut || u.noTarget || u.gone) continue;
            if (Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) >= 60) continue;
            const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
            if (d < best) { best = d; F.gateFoe = u; }
          }
        }
        F.hirataFoe = F.gateFoe;
      }
    }
    if (F.step === 2) guide = F.foes.every(gone)
      ? '大村の印へ集まれ。列を固めよ'
      : '大村の印で、味方と共に敵を退けよ';
    // 搬入阻止の間は同じ印を保つ。通り過ぎても失敗のような「戻れ」に替えない。
    const p = rt.player.u.pos;
    // 12/20 01 UTC クラウド 三木の一時間の持ち主（act bot --mobile 2149-2：①の間に本人が大村坂へ上り、坂の上の別所勢と斬り合うと甚太夫がついて来て、
    //   178秒に坂から七十m 余り下の (-17,-63) で討たれ、⑤「甚太夫を自分で討つ」が0秒で済んだ）：懸かれの前の甚太夫は、坂の持ち場から三十m より離れたら
    //   的を外して坂へ戻る（半秒ごと・強さ・数は同じ・?k1220jl=0 で前）
    if (!K1220JL_OFF && !F.omuraGo) {
      const jin = F.jint;
      if (jin?.alive && !jin.fleeing && !jin.downed && !jin.woundOut && rt.t - (F.jinHomeT || 0) >= 0.5) {
        F.jinHomeT = rt.t;
        if (Math.hypot(jin.pos.x - OMURA.x, jin.pos.z - OMURA.z) > 30) {
          jin.target = null; jin.watch = null; jin.focusPlayer = false; jin.moveTo = { x: OMURA.x, z: OMURA.z }; jin.aiT = 0.5;
        }
      }
    }
    const onRoad = F.step === 1 && !F.dropped;
    if (onRoad) {
      const guardUp = !gone(F.guard), c = guardUp ? F.guard.center() : GATE;
      let soldier = null, best = Infinity;
      if (guardUp) for (let i = 0, A = F.guard.units; i < A.length; i++) { const u = A[i];
        if (!u.alive || u.fleeing || u.woundOut || u.noTarget) continue;
        const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z);
        if (d < best) { soldier = u; best = d; }
      }
      // 敵と押し合う兵そのものへ歩かせず、味方側の後ろで合流する。
      F.roadGoal.x = (soldier ? soldier.pos.x : c.x) + 3;
      F.roadGoal.z = (soldier ? soldier.pos.z : c.z) + 3;
      if (Math.hypot(p.x - F.roadGoal.x, p.z - F.roadGoal.z) < 10) guide = '槍組に並んで構え、護衛を退けよ';
      let nearest = null, distance = Infinity;
      for (let i = 0, A = F.escort.units; i < A.length; i++) { const u = A[i];
        if (!u.alive || u.fleeing || u.woundOut || u.noTarget || Math.hypot(u.pos.x - c.x, u.pos.z - c.z) > 20) continue;
        const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
        if (d < distance && !rt.army.wallBetween(p, -1, u.pos)) { nearest = u; distance = d; }
      }
      if (nearest) {
        if (distance < 12 && !F.clashHint) {
          F.clashHint = true;
          rt.hud.hint('敵が来たぞ！　足を止め、槍組と共に迎えよ！', '', 5000);
        }
      }
    }
    mikiCloseTally(rt, p);   // 近い味方・敵の数え（下の小さな関数へ出した・同じ順・同じ答え）
    const nearby = MK_CLOSE.nearby, closeFoes = MK_CLOSE.foes, closeAllies = MK_CLOSE.allies;
    let join = null;
    if (F.step === 1 && gone(F.guard) && !gone(F.hirata)) join = F.hirata;
    else if (F.step === 1 && F.dropped && gone(F.hirata) && !gone(F.guard)) join = F.guard;
    else if (!onRoad && nearby < 5) {
      if (F.step === 1 && F.dropped && !F.sallies.every(gone) && !gone(F.hirata)) join = F.hirata;
      else if (F.step === 2 && omuraSupport) join = omuraSupport;
      else if (!gone(F.guard)) join = F.guard;
      else if (F.step === 2 && !gone(F.hide) && !F.hideRetired) join = F.hide;
      else if (F.step === 2 && !gone(F.hgun)) join = F.hgun;
      else if (F.step === 1 && !gone(F.hirata)) join = F.hirata;
    }
    // 11/18 19:40 クラウド kaito2（中学生 bot：飢えの段で任務は「大村道の俵」なのに、道しるべが木戸の「味方の槍組」を指し続け、
    //   着いても六秒なにも起きない ★★ が二度）：飢えの段から後は味方の列を道しるべにしない（行き先は俵か蔵のピンだけ）
    if (F.step >= 4) join = null;
    // 12/25 09:00 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0835：③の 339〜613秒、道しるべ「大村の味方」が大村坂へ行かず (-36,-38) に残った味方の組を指し、
    //   本人はその傍 (-44,-39) で二百七十秒足踏みして「大村へ集まれず」の負け）：③（大村への段）では、坂の下から五十m より遠く、本人より坂から遠い味方の組を道しるべにしない
    //   （行き先は坂の下のピン・組の動きと数は同じ・?k1225gt=0 で前）
    if (K1225GT && join && F.step === 2) {
      const ja = this.spearAt(join);
      if (ja) { const dj = Math.hypot(ja.x - OMURA_FOOT.x, ja.z - OMURA_FOOT.z); if (dj > 50 && dj >= Math.hypot(p.x - OMURA_FOOT.x, p.z - OMURA_FOOT.z) - 5) join = null; }
    }
    if (join !== F.joinGroup) {
      rt.unmark('join'); F.joinGroup = join;
      if (join) {
        const joinAt = () => this.spearAt(join);
        rt.marker('join', joinAt, () => {
          const at = joinAt();
          return at ? placeLabel(rt, at, F.step === 2 ? '大村の味方' : '味方の槍組') : '';
        }, { group: join, guideAlways: true });
      }
    }
    if (join) guide = F.step === 2 ? '味方と大村を守れ' : '槍組に加われ。柵は南の口へ回れ';
    if (F.routeAt) guide = F.routeText;
    if (this.guideMarker(rt) === 'join') guide = F.step === 2 ? '味方と大村へ進め' : '味方と共に城兵を受けよ';
    // 道しるべが味方の列を指す間は、木戸での待機で合流の下知を消さない。
    if (F.step === 1 && F.dropped && F.routeAt === GATE && this.guideMarker(rt) !== 'join' && Math.hypot(p.x - GATE.x, p.z - GATE.z) < 10) {
      guide = F.hirataFoe ? Math.hypot(F.hirataFoe.pos.x - p.x, F.hirataFoe.pos.z - p.z) > 10
        ? '城兵が近づく。味方と木戸を守れ' : '味方と木戸の城兵を退けよ'
        : F.sallies.every(gone) && gone(F.reserve) ? '木戸を出て、大村へ移れ'
          : '木戸で味方と共に城兵を受けよ';
    }
    if (F.roadTurn >= 0) guide = '南の曲がり道から西の槍組に加われ';
    if (F.step === 2 && F.foes.every(gone)) guide = F.routeAt ? F.routeText : '大村の印へ集まれ。列を固めよ';
    // 寄せ手が目前にいる時は、移動の下知より今の受け方を伝える。
    const regroupAt = this.regroupAt(rt);
    const front = regroupAt || (F.step === 2 ? OMURA : F.dropped ? GATE : F.guard.anchor);
    const away = Math.hypot(p.x - front.x, p.z - front.z) > 24;
    // 味方と並んだ打ち合いを囲みと呼ばない。孤立や数で押される時は下がらせる。
    const outnumbered = closeFoes >= 3 && closeFoes > closeAllies + 1;
    F.withdrawGuide = closeFoes > 0 && (away || outnumbered);
    if (closeFoes && away) guide = F.step === 2 && (F.routeIndex || 0) < 4
      ? this.guideMarker(rt) === 'join' ? '味方と大村へ退け'
        : `構えて${F.routeName}へ退け`
      : F.routeAt ? `構えて${F.routeName}へ戻れ`
        : '敵を追わず味方の槍組へ戻れ';
    else if (closeFoes) guide = rt.player.sta < rt.player.maxSta * .3
      ? '味方の後ろへ下がり、息を整えよ'
      : outnumbered ? '囲まれるぞ。構えて味方へ下がれ'
        : F.routeAt && Math.hypot(p.x - F.routeAt.x, p.z - F.routeAt.z) > 10
          ? `構えて${F.routeName}へ進め`
          : F.step === 2 ? '味方と大村を守れ'
          : F.dropped ? '味方と木戸を守れ'
            : '槍組に並んで構え、護衛を退けよ';
    const regrouped = regroupAt && Math.hypot(p.x - regroupAt.x, p.z - regroupAt.z) < 10 &&
      !outnumbered && rt.player.sta >= rt.player.maxSta * .3;
    if (F.step === 1 && gone(F.guard) && F.joinGroup) guide = regrouped
      ? '平田の味方と城兵を退けよ' : closeFoes
      ? '川へ出ず、平田の味方へ下がれ'
      : '平田の味方の印へ戻れ。共に城兵を受けよ';
    // 出所のない撤退の知らせで任務を置き換えず、実際に示す合流先を伝える。
    else if (F.step === 1 && F.dropped && gone(F.hirata) && F.joinGroup) guide = regrouped
      ? '味方の槍組に並んで構え、城兵を退けよ' : closeFoes
      ? '構えて味方の槍組へ下がれ'
      : '味方の槍組の印へ戻れ。共に城兵を受けよ';
    // 物見した荷だけ知らせる。見失った位置を現在地として出し続けない。
    let loadGuide = '';
    if (!F.dropped && !F.supplyThrough) {
      const yaw = rt.player.yaw;
      for (let i = 0, A = F.carts.units; i < A.length; i++) { const u = A[i];
        if (!u.alive || u.fleeing) continue;
        const dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.hypot(dx, dz);
        if (d > 70 || dx * Math.sin(yaw) + dz * Math.cos(yaw) < d * 0.5 ||
          !weatherSees(rt.world, p, u.pos) || rt.army.terrainBlocks(p, u.pos) || rt.army.wallBetween(p, -1, u.pos)) continue;
        const place = u.pos.x < -104 ? '西の道' : u.pos.x < 10 ? '平田の南の道' : '城へ向かう道';
        // 守るのは荷の道。城までの距離を並べ、城へ進む任務と誤解させない。
        loadGuide = `荷は${place}`;
        if (u.pos.x > -90 && !F.loadWarning) {
          F.loadWarning = true;
          rt.bark('荷が平田を抜けるぞ！　護衛を退けよ！', true);
        }
        break;
      }
    }
    // 合流・孤立の案内で目標を言い替えない。五件の題と同じ場所・行いを保つ。
    rt.obj('main', this.missionHeading(rt), 'main', true);
    let omuraFoes = 0;
    if (F.step === 2) for (let gi = 0, GA = F.foes; gi < GA.length; gi++) { const UA = GA[gi].units; for (let ui = 0; ui < UA.length; ui++) { const u = UA[ui];
      if (u.alive && !u.fleeing && !u.woundOut && !u.noTarget) omuraFoes++;
    } }
    // 味方の減りを常に見せ、本人の「いのち」だけで安全と誤解させない。
    // 敵の「あと何人」は共通の知らせで「残る者」へ変わるため、行動の分かる文にする。
    const omuraAt = omuraSupport ? this.spearAt(omuraSupport) : null;
    const omuraMoving = omuraAt && Math.hypot(omuraAt.x - OMURA.x, omuraAt.z - OMURA.z) > 24;
    const supportName = omuraGuard ? '槍組' : omuraSupport === F.hgun ? '鉄砲組' : '大将の手';
    const defenders = F.step === 2 ? omuraSupport
      ? `${omuraMoving ? '大村へ移る' : '大村の'}${supportName}${supportLeft}人${guardThin ? '。列を支えよ' : ''}`
      : '味方の列は退いた。大村の道を守れ'
      : gone(F.guard) ? `守る味方：平田${hirataLeft}人。列を支えよ`
        : gone(F.hirata) ? `守る味方：槍組${guardLeft}人。列を支えよ`
          : `味方：槍組${guardLeft}人・平田${hirataLeft}人${guardThin || hirataThin ? '。持ち場を支えよ' : ''}`;
    const enemyGuide = F.step === 2 ? omuraFoes ? '寄せ手を押し返せ' : '大村で列を固めよ'
      : F.dropped ? F.hirataFoe ? Math.hypot(F.hirataFoe.pos.x - p.x, F.hirataFoe.pos.z - p.z) <= 10
        ? '木戸の敵を槍で押し返せ' : '城兵が川岸へ。木戸で迎えよ'
        : F.castleLeft ? '城兵の寄せに備えよ' : '木戸の外の城兵を見張れ' : loadGuide;
    // 人数と状況を行で分け、横持ちで文末の一字だけを次の行へ残さない。
    rt.objProgress('main', `${defenders}${(guide || enemyGuide) && !guardThin && !hirataThin ? '\n' + (guide || enemyGuide) : ''}${deadline ? '\n' + deadline.slice(1) : ''}`);
    // とどめは本人へ残してある。目標③と⑤を飛ばす勝利の抜け道は作らない。
    // ⑤は onKill で本人の討ち取りを確かめる。味方のとどめは heroFinishCap で残す。
    // 三太夫・甚太夫の両名を討ってから崩れる。甚太夫だけで士気を落とすと、
    // 生きている三太夫まで逃げ、④も勝利条件も果たせなくなる。
    const omuraHeadsTaken = F.jintTaken && F.reserve.units.every(u => !u.name || !this.omuraFoe(u) || !u.alive);
    //   逃げて本人から二十五歩より離れた者は、城へ帰った者として数えない（11/9 bot：侍六人が残り、期限まで勝ちにならなかった）
    if (F.step === 2 && omuraHeadsTaken) {
      if (!F.reserveBroke) { F.reserveBroke = true; F.reserve.noRout = false; F.reserve.morale = Math.min(F.reserve.morale ?? 100, 10);
        if (!gone(F.sakite)) { F.sakite.noRout = false; F.sakite.focus = null; F.sakite.morale = Math.min(F.sakite.morale ?? 100, 10); } }
      for (const u of F.reserve.units) if (u.alive && !u.name && !u.noTarget && u.fleeing && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 25) { u.noTarget = true; u.target = null; }
    }
    if (this.victoryReady(rt)) return this.end(rt, true);
    // 残りが少なくなった別所勢も坂の下へ押し出す。本人だけを追って近い敵を見落とさない。
    // 11/18 04:50 クラウド kaito2（描かずの通し：押し出しの後、別所勢が「坂の下へ移る」号令のまま本人の四〜九歩を素通りし、
    //   五十秒余り誰も打ち掛からず本人の討ち取りが止まった。散った兵では組の真ん中が坂の下に着かず、着いた時の懸かれが来ない）：
    //   押し出して六秒たつか、真ん中が坂の下の十四歩内に来たら、その場で懸からせる（人数・強さは変えない）
    if (F.step === 2 && F.lastStand && F.reserve.order === 'move' && !gone(F.reserve)) {
      const c = F.reserve.center();
      if (rt.t - (F.lastStandT ?? rt.t) > 6 || Math.hypot(c.x - OMURA_FOOT.x, c.z - OMURA_FOOT.z) < 14) {
        F.reserve.order = 'attack'; F.reserve.onArrive = null; F.reserve.march = false;
        for (const u of F.reserve.units) if (u.alive) u.aiT = 0;
      }
    }
    if (F.step === 2 && F.omuraGo && !F.lastStand) {
      let left = 0;
      for (const u of F.reserve.units) if (this.omuraFoe(u) && mikiFighting(u)) left++;
      // 坂の外へ散った残りを待たせて空き時間を作らない（11/6 描いた遊びで百秒空いた）。十人以下か懸かれから八十秒
      // 12/05 06:50 UTC クラウド 三木の持ち主（K582 ④の間延び・act bot の位置の記録：懸かれの後、味方の槍組が坂へ届かず本人も坂の五十〜八十m 外へ退き、
      //   大村の別所勢25人は坂の持ち場で構えたまま的0〜3が五十秒余り続き、④が 1/27 のまま八十秒の刻限まで進まなかった＝④ 137秒）：
      //   懸かれから十五秒の後、別所勢の誰も斬り合っていない時が十二秒続いたら、八十秒を待たず坂の下へ押し出す（人数・強さは同じ）
      const busy = F.reserve.units.some(u => mikiFighting(u) && u.target?.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 12);
      if (busy || rt.t - (F.omuraGoT ?? rt.t) < 15) F.mkIdle4T = null; else F.mkIdle4T ??= rt.t;
      if (left <= 10 || rt.t - (F.omuraGoT ?? rt.t) > 80 || F.mkIdle4T != null && rt.t - F.mkIdle4T >= 12) {
        // 全員を本人一人へ向けると、近くの槍組を無視し、遠い本人の前で順待ちになる。
        // 同じ別所勢が坂の下へ押し出し、各兵は近くの敵と戦う。人数・強さは変えない。
        F.lastStand = true; F.lastStandT = rt.t; F.reserve.focus = null; F.reserve.seekRange = 60;
        move(F.reserve, OMURA_FOOT.x, OMURA_FOOT.z, 'attack');
        for (const u of F.reserve.units) { u.target = null; u.watch = null; u.aiT = 0; }
        const jin = F.reserve.units.find(u => u.name === '別所甚太夫');
        if (jin?.alive && !jin.woundOut && !jin.noTarget && !jin.fleeing && !jin.downed &&
          Math.hypot(jin.pos.x - p.x, jin.pos.z - p.z) < 24 &&
          weatherSees(rt.world, p, jin.pos) && !rt.army.terrainBlocks(p, jin.pos) &&
          !rt.army.wallBetween(p, -1, jin.pos)) rt.say('別所甚太夫', '城へは戻らぬ。ここで戦い抜く！', 4);
      }
    }
    // 11/18 09:45 クラウド kaito2（act bot・描かずの記録：懸かりの後の甚太夫の的は百秒余り味方の兵や蜂須賀で、本人が二十m内にいても向かって来ず、
    //   ⑤「甚太夫を自分で討つ」が百十秒延びた）：本人が二十m内にいて間に柵が無ければ、甚太夫は本人へ打ち掛かる（半秒ごと・強さは変えない）
    // 11/19 03:30 クラウド持ち主（act bot の位置の記録：④「三太夫の勢を討つ」の間ずっと甚太夫が本人を二〜五m で狙い、本人は受け続けて息が1〜8に尽き、
    //   九十秒で討ち取り1（傷0のまま）。④の間の甚太夫は味方の侍と斬り合い、本人へ打ち掛かるのは⑤（④が済んだ後）からにする。強さ・数は変えない
    if (F.step === 2 && F.omuraGo && !F.jintTaken && rt.player.u.alive && rt.t - (F.jinLockT || 0) >= 0.5 && this.missionOf(rt) >= 4) {
      F.jinLockT = rt.t;
      const jin = F.jint;
      if (jin?.alive && !jin.fleeing && !jin.downed && !jin.woundOut && jin.target !== rt.player.u &&
        Math.hypot(jin.pos.x - p.x, jin.pos.z - p.z) < 20 && !rt.army.wallBetween(p, -1, jin.pos)) { jin.target = rt.player.u; jin.watch = null; }
    }
    // 11/22 09:55 クラウド 三木の持ち主（act bot --mobile 3本に1本：271秒に⑤「甚太夫を自分で討つ」へ進んだ後、退いた雑兵が呼び戻されて④へ二度戻り、
    //   ④の間は甚太夫が本人へ来ず、段が488秒まで延びた）：⑤へ一度進んだら、後で戦いへ戻った大村の雑兵はその場で城へ逃げ帰らせる（数・強さは変えない）
    if (F.step === 2 && F.omuraGo && !F.mk5Seen && this.missionOf(rt) >= 4) { F.mk5Seen = true; F.mk5At = rt.t; }
    // K1226JG（12/26 21:20 UTC クラウド 三木の一時間の持ち主・act bot --mobile 2103：⑤「別所甚太夫を自分で討つ」が 518→911秒＝三百九十秒、
    //   本人は大村の持ち場 (-63,-90) で命110のまま立ち、甚太夫の赤い印も締めの刻も出ないまま「大村の寄せ手を退けられず」で負けた。
    //   逃げた名のある者が画面の外の地図の端で外される道（units.js despawn）は alive=false にするが onKill を呼ばず、jintTaken が立たないまま
    //   印〔mikiFighting〕・締めの刻〔jin.alive〕・勝ち〔victoryReady〕の三つが皆止まる）：
    //   ⑤の間に甚太夫が戦場から外れたら、秀吉の追手が討ち取ったとして⑤を果たす（播磨別所記：甚太夫は秀吉の追い討ちで討たれた）。
    //   戦えない形（逃げ・手傷）のまま秀吉の手の締めから六十秒たっても討たれない時も同じ（味方の倒しが K1489・K708 で止まる道）。兵の数・強さは同じ・?k1226jg=0 で前
    if (K1226JG && F.step === 2 && F.mk5Seen && !F.jintTaken && F.jint && !F.ending && !rt.over) {
      const jin = F.jint;
      if (jin.gone || !jin.alive || F.mkJintEnd0 != null && rt.t - F.mkJintEnd0 >= 60 && !mikiFighting(jin)) {
        F.jintTaken = true;
        if (jin.alive) { SAN_FLED.add(jin); jin.fleeing = true; jin.target = null; jin.watch = null; jin.focusPlayer = false; }
        rt.say('使番', '甚太夫は坂を落ちる所を、秀吉様の追手が討ち取った！', 5);
      }
    }
    if (K1226JE && F.step === 2 && F.mk5Seen && !F.jintTaken) {   // K1226JE：本人が甚太夫の四十五m 内に居る間だけ⑤の締めの刻を進める
      const dt = rt.t - (F.mk5ET ?? rt.t); F.mk5ET = rt.t;
      const jin = F.jint;
      // K1226JW（12/26 16:50 UTC 三木の一時間の持ち主・act bot --mobile 1625：⑤が 347→746秒＝四百秒。本人は大村の持ち場 (-56,-94) に百三十秒立ち、
      //   甚太夫は戦えない形〔逃げ・手負い〕で四十五m の外に居て、締めの刻が止まったまま何も起きなかった）：甚太夫が戦えない間は離れていても刻を進める（?k1226jw=0 で前）
      if (dt > 0 && dt < 1 && rt.player.u.alive && jin?.alive && (Math.hypot(jin.pos.x - p.x, jin.pos.z - p.z) < 45 || K1226JW && !mikiFighting(jin))) F.mk5E = (F.mk5E || 0) + dt;
    }
    // 11/28 クラウド 三木の持ち主（act bot --mobile 3本に1本：223秒に⑤へ進んだ後、本人が坂の三十八m 外（-46,-85）に居続け、甚太夫は二十m の外で来ず、920秒の刻限で負けた）：
    //   ⑤が四十秒続いたら、甚太夫は六十m 内の本人へ間を詰めて打ち掛かる（強さ・数は変えない）
    if (F.step === 2 && F.mk5Seen && !F.jintTaken && rt.player.u.alive && rt.t - (F.mk5At ?? rt.t) >= 15 && rt.t - (F.jinSeekT || 0) >= 1) {
      F.jinSeekT = rt.t;
      const jin = F.jint;
      // 12/12 17:05 UTC クラウド 三木の持ち主（act bot --mobile 1659 の位置の記録：⑤の 398〜922秒、甚太夫は味方の「平野の西 5 二」を追って坂から北へ百m 余り (-72,-33) へ出て、
      //   本人（坂の西 -137,-137）から百二十m・六十m の外のまま来ず、⑤が五百秒残って「大村の寄せ手を退けられず」で負けた）：⑤が四十秒続いたら、百六十m 内の本人へ間を詰める（強さ・数同じ・?k1212j=0 で前）
      const jinReach = K1212J && rt.t - (F.mk5At ?? rt.t) >= 40 ? 160 : 60;
      if (jin?.alive && !jin.fleeing && !jin.downed && !jin.woundOut && Math.hypot(jin.pos.x - p.x, jin.pos.z - p.z) < jinReach) {
        jin.target = rt.player.u; jin.watch = null; jin.focusPlayer = true;
        if (F.reserve) { F.reserve.order = 'attack'; F.reserve.stay = false; F.reserve.seekRange = Math.max(F.reserve.seekRange || 0, 60); }
        // 12/05 05:55 UTC クラウド 三木の持ち主（位置の記録：⑤の百秒、甚太夫は本人の五十m 先で的を味方の槍組へ替え続け、その組が筋書きの止め（noAI）のままで一歩も寄らなかった）：
        //   甚太夫の組の止めを解いて本人へ歩ませる（強さ・数は同じ）
        const jg = jin.group;
        if (jg && jg !== F.reserve && jg.team !== rt.player.u.team) { jg.order = 'attack'; jg.stay = false; jg.seekRange = Math.max(jg.seekRange || 0, 60); }
        if (jg) jg.noAI = false;
      }
    }
    // 11/28 07:50 クラウド 三木の持ち主（act bot --mobile の位置の記録：⑤が85〜255秒続いた回は、甚太夫が本人の五〜九m で命の底（六割）に止まったまま、
    //   本人の周り二m に味方が八人寄り、甚太夫を斬るのは味方の刀槍だけ（本人の与えた傷0・本人の命も減らず）。
    //   ⑤が十五秒続いたら、甚太夫の六m 内の味方は甚太夫を狙わず、三m 内の者は輪へ下がる（一騎打ちを味方が囲んで見守る。強さ・数は変えない）
    if (F.step === 2 && F.mk5Seen && !F.jintTaken && rt.t - (F.mk5At ?? rt.t) >= 15 && rt.t - (F.jinRingT || 0) >= 0.5 && !mikiJintLong(rt)) {
      F.jinRingT = rt.t;
      const jin = F.jint, P = rt.player.u;
      if (jin?.alive && !jin.fleeing) rt.army.forNear(jin.pos.x, jin.pos.z, 6, (o) => {
        if (!o.alive || o === P || o.isPlayer || o.team !== P.team || o.isStruct) return;
        if (o.target === jin) { o.target = null; o.atk = null; o.swing = null; o.cd = Math.max(o.cd || 0, 1); o.aiT = 0.6; }
        const dx = o.pos.x - jin.pos.x, dz = o.pos.z - jin.pos.z, l = Math.hypot(dx, dz) || 1;
        if (l < 3) { o.push.x += dx / l * 1.5; o.push.z += dz / l * 1.5; }
      });
    }
    if (F.step === 2 && F.mk5Seen && !F.jintTaken && mikiJintLong(rt) && rt.t - (F.jinLongT || 0) >= 1) {
      F.jinLongT = rt.t;
      const jin = F.jint, P = rt.player.u;
      if (jin?.alive && !jin.fleeing) rt.army.forNear(jin.pos.x, jin.pos.z, 14, (o) => {
        if (!o.alive || o === P || o.isPlayer || o.team !== P.team || o.isStruct || o.fleeing) return;
        if (!rt.army.wallBetween(o.pos, -1, jin.pos)) { o.target = jin; o.watch = null; }
      });
    }
    // 11/28 20:30 UTC クラウド 三木の持ち主（act bot --mobile 3本に1本：⑤が444秒続き戦が984秒）：⑤が百五十秒続いたら、
    //   残る名のある者（甚太夫・三太夫）は秀吉の手が討つ（播磨別所記：甚太夫・三太夫は秀吉の追い討ちで討たれた）。数・強さは変えない
    // 11/28 22:30 UTC クラウド三木（act bot 3本に1本：⑤が143秒・戦707秒）：上限を百五十→百秒に。
    // 12/23 05:45 UTC クラウド 三木の一時間の持ち主（act bot 0440-2：⑤が 350→421秒、本人の討0 のまま六十秒の締めで秀吉の手が甚太夫を討った＝
    //   kaito 12/06「任務は本人がやらないと進まない」）：本人が甚太夫の十八m 内で戦っている間は、締めを六十→百秒へ延ばす（離れていれば六十秒のまま＝止まらない・?k1223j5=0 で前）
    if (K1223J5 && F.step === 2 && F.mk5Seen && !F.jintTaken && rt.player.u.alive && F.jint?.alive &&
      Math.hypot(F.jint.pos.x - p.x, F.jint.pos.z - p.z) < 18) F.mk5NearT = rt.t;
    const jintCap = K1223J5 && rt.t - (F.mk5NearT ?? -Infinity) < 3 ? 100 : 60;
    if (F.step === 2 && F.mk5Seen && !F.jintTaken && rt.t - (F.mkJintEndT ?? -Infinity) >= 10 && mk5El(rt) >= jintCap) {
      const first = !F.mkJintEnd;
      F.mkJintEnd = true;
      F.mkJintEndT = rt.t;
      F.mkJintEnd0 ??= rt.t;
      const P = rt.player.u;
      for (const u of F.reserve.units) {
        if (!u.alive || !u.name || !this.omuraFoe(u)) continue;
        let killer = null, kd = Infinity;
        rt.army.forNear(u.pos.x, u.pos.z, 60, (o) => {
          if (!mikiFighting(o) || o === P || o.isPlayer || o.team !== P.team || o.isStruct) return;
          const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
          if (d < kd) { kd = d; killer = o; }
        });
        killer ??= F.hideU?.alive ? F.hideU : null;
        u.fleeing = false; u.invuln = false; u.noTarget = false; rt.army.kill(u, killer);   // K708：近くの味方の本物の一撃で倒れる
        if (K1223CP && u.alive && u.maxHp && rt.t - F.mkJintEnd0 >= 30) u.hp = Math.min(u.hp, u.maxHp * 0.1);   // 上の④の締めと同じ（12/23 06:10）
        if (u.alive && killer) { killer.target = u; killer.watch = null; killer.aiT = 0; }
        if (u.alive && mikiFighting(u)) {
          if (u.group) { u.group.noAI = false; u.group.stay = false; u.group.order = 'attack'; u.group.seekRange = Math.max(u.group.seekRange || 0, 60); }
          u.target = killer || P; u.watch = null; u.aiT = 0;
        }
      }
      if (first) rt.say('羽柴秀吉', '者ども、別所の二将を討ち取れ！', 4);
    }
    if (F.step === 2 && F.mk5Seen && rt.t - (F.mk5T || 0) >= 0.5) {
      F.mk5T = rt.t;
      for (const u of F.reserve.units) if (u.alive && !u.name && !this.omuraDefeated(u)) { u.fleeing = true; u.target = null; u.watch = null; u.aiT = 0; }
    }
    // 甚太夫を討った後、坂の外へ散った一人二人を待ち続けない（11/8 bot：残り一人で五分止まり負けた）。
    //   本人の討ち取りから五十秒たっても残る雑兵は城へ逃げ帰る。名のある者は戦い続ける。
    // 平田の城兵が三人四人だけ遠くに残り、段が進まないまま期限で負けない（11/8 bot：木戸で四百秒待った）。残りは城へ逃げ帰る
    if (F.step === 1 && F.dropped && rt.t - F.stepT > 210) {
      let n = 0;
      for (const g of F.sallies) for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut && !u.noTarget) n++;
      if (n <= 4) for (const g of F.sallies) if (!gone(g)) flee(g, 1, 0.4);
    }
    if (F.step === 2 && F.lastStand && omuraHeadsTaken) {
      F.lastStandT ??= rt.t;
      let remaining = 0;
      // 討伐対象外の吉親や後送済みの兵は除く。一時の転倒・手当てで戻る兵は残兵に数える。
      for (const u of F.reserve.units) if (this.omuraFoe(u) && !this.omuraDefeated(u) && !u.fleeing) remaining++;
      // 二将を実際に討ち、主力が二割以下なら残兵は退く。
      // 多数が柵際に残った場合も、二将討死後に本人が坂を二十秒押さえれば、五十秒後から退却させる。
      // 坂へ来ないまま時間だけで達成にはしない。
      const onSlope = Math.hypot(p.x - OMURA.x, p.z - OMURA.z) < OMURA.r;
      if (!onSlope) F.omuraHeldT = null;
      else F.omuraHeldT ??= rt.t;
      const held = F.omuraHeldT != null && rt.t - F.omuraHeldT >= 20;
      if (rt.t - F.lastStandT > 50 && (remaining <= Math.ceil(F.reserve.units.length * .2) || held)) for (const u of F.reserve.units) if (u.alive && !u.name && !u.noTarget) {
        u.fleeing = true; u.target = null; u.watch = null; u.aiT = 0;
      }
    }
    if (left <= 30 && !F.deadlineSaid) { F.deadlineSaid = true; rt.bark('間もなく退くぞ。味方と共に押し返せ', true); }
    // 期限だけで勝たせない。長引けば荷駄を防ぐ持ち場を維持できなかった結果。
    if (F.step <= 2 && rt.t - F.battleT >= limit) {
      if (K1325MKR) MK_TIMEUP.set(rt, { until: back?.until, lostT: rt.t });
      this.end(rt, false, !F.dropped
        ? '兵糧の護衛を退けられず、道から退く'
        : F.step === 1 ? '平田の城兵が残り、退く下知を受けた'
          : !F.omuraGo ? '大村へ集まれず、備えが崩れた'
            : '大村の寄せ手を退けられず、敗れて退く');
    }
  },
};
// 12/19 iMac 重さ omosa-fps（三木の描く回数・gate 197〜258／帳 156）：44秒の一コマを一つずつ数えると、平田の番所・蔵・木戸・井楼の拵え（同じ材質の形が十二）が
//   一つずつ描かれていた。景物の束（static_batch.js）は 32m の升に同じ材質が六つ以上ある所だけまとめるので、三木では束が一つもできていなかった（groups 0）。
//   小田原・根来と同じく、升を 100m に広げ二つからまとめる＝束 40・まとめた形 124・一つずつ描く景物 88→41（形・材質・見た目は同じ・束の作りは読み込みの内）。?k1219sb=0 で前
{ const q = typeof location !== 'undefined' ? location.search : '';
  if (!/[?&]k1219sb=0(&|$)/.test(q)) { miki.staticBatchCell = 100; miki.staticBatchMinN = 2; } }
// 命懸けの戦場（lethal.js）・この戦の怖さ（夜明け前の道で、荷駄の護衛と城の出撃に挟まれる）。陣立ては上の JIN（jinkei_roster）
// 一つの戦に場面を詰める（台帳 K306・scene_beats.js）：井楼から大村道の荷駄を見る間に城の鉄砲の一斉（物見）・平田の木戸の前で城から出た別所の小勢と小競り合い
// 11/19 03:55 クラウド持ち主（act bot の位置の記録：③の物見八人が本人から四十二〜四十四m に出て、味方の侍・足軽と斬り合い本人へ来なかった＝③の討ち取り0の大元）：
//   物見は本人から坂（大村）の方へ十六m に下ろす（置けない所なら横へずらす。それも駄目なら前の置き方）
// 本人が大村坂の下から何 m 内か（西の曲がり角を回り終えて坂へ向かう所＝四十m）
function mikiNearFoot(rt, r) {
  const p = rt.player?.u?.pos; return !!p && Math.hypot(p.x - OMURA_FOOT.x, p.z - OMURA_FOOT.z) < r;
}
function mikiScoutAt(rt) {
  const me = rt.player && rt.player.u; if (!me) return null;
  // 11/19 08:45 クラウド持ち主（位置の記録：物見は段に入って十八秒、本人が平田の西 (-86,-49) にいる間に本人の二十m 先へ湧き、
  //   組と斬り合う間に本人は西の曲がり角を回って坂の下へ向かい、着いた時には物見は五十m 後ろ＝③の討ち取り0）：
  //   物見は本人の前でなく大村坂の上（坂の下より十六m 北）に置き、坂を下りて坂の下の本人へ来させる
  const top = { x: OMURA_FOOT.x, z: OMURA_FOOT.z - 16 };
  for (const sh of [0, 6, -6, 12, -12]) {
    const q = { x: top.x + sh, z: top.z };
    if (!rt.world.walkable || rt.world.walkable(q.x, q.z) !== false) return q;
  }
  const dx = OMURA.x - me.pos.x, dz = OMURA.z - me.pos.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, d = Math.min(16, l);
  for (const sh of [0, 6, -6, 12, -12]) {
    const q = { x: me.pos.x + ux * d - uz * sh, z: me.pos.z + uz * d + ux * sh };
    if ((!rt.world.walkable || rt.world.walkable(q.x, q.z) !== false) && (!rt.army.wallBetween || !rt.army.wallBetween(me.pos, -1, q))) return q;
  }
  return aheadOf(rt, 22, -6);
}
// 12/12 21:00 UTC クラウド 三木の持ち主（台帳 9560 の［未］：③「大村坂の下で、下りて来た物見を討つ」が本人の討0のまま進んだ）：物見の組は四十五秒で崩れて
//   去り、本人が討つ前に③が済んでいた→留まりを八十秒に（半ばを討たれたら崩れるのは同じ・懸かりの九十秒の救いも同じ・人数と強さは同じ）。?k1212x=0 で前
miki.beats = [
  { kind: 'volley', when: inStage(0, 5), at: (rt) => aheadOf(rt, 55) },
  { kind: 'skirmish', name: '城から出た別所の小勢', n: 8, life: 30, dmg: 0.6, when: inStage(1, 8), at: (rt) => aheadOf(rt, 26, -6) },
  { kind: 'skirmish', name: '城から出た別所の小勢', n: 7, life: 30, dmg: 0.6, when: inStage(3, 8), at: (rt) => aheadOf(rt, 24, 8) },
  // 11/18 21:45 クラウド kaito2（act bot 21:15：③大村坂の下で秀吉の手を待つ段が117秒・討ち取り0。ほかの回も段の討ち取り0〜1）：
  //   坂の下で二十秒待てば、坂の上の別所勢から物見の小勢が下りて来て小競り合い（K306 の本戦の前の小競り合い）。秀吉の手が着けば待たずに懸かる
  // 11/19 01:50 クラウド持ち主（act bot 373秒：③坂の下の段 77〜120秒で討ち取り0。段に入って二十秒の後でなく、本人が坂の下に着いた時から数えないと、着くのが遅い回に物見が来ないまま秀吉の手が懸かる）：
  //   坂の下に着いて六秒で物見が下りる。物見は八人（act bot「簡単すぎる」）
  // 11/19 02:50 クラウド持ち主：秀吉の手が先に着いている回は、本人が坂の下に着いた途端に懸かり（omuraGo）となり、六秒待つ物見が一度も出なかった
  //   （③の討ち取り 0・0・1 の大元）。坂の下へ退く道の途中でも、段に入って十八秒たてば物見が下りて来る（着いて六秒の早い方）
  // 11/19 04:50 クラウド持ち主：物見は見えない所から湧いて四十〜七十m 歩いて来る（units.js spawnGuard）。段に入って八秒にすると、本人が西の曲がり角の柵の向こうにいる間に着き、柵越しに組と斬り合って崩れた＝十八秒のまま
  // 11/19 05:30 クラウド持ち主（04:58 の残り：見えない所へ隠す時、物見は柵の西の曲がり角に湧いて組と当たり、本人の討ち取り 0・1・1）：
  //   隠して湧かせる所は大村坂の上（坂の下より十四m 以上北・坂の道の左右三十m 内）だけに。坂を下りて本人へ来る（spawnPointOK）
  { kind: 'skirmish', opts: { spawnPointOK: (x, z) => z <= OMURA_FOOT.z - 14 && Math.abs(x - OMURA.x) <= 30 }, name: '坂を下りた別所の物見', n: 8, life: /[?&]k1212x=0(&|$)/.test(globalThis.location?.search || '') ? 45 : 80, dmg: 0.6, when: (rt) => inStage(2)(rt) && !rt.flags.omuraGo && (inStage(2, 18)(rt) && mikiNearFoot(rt, 40) || rt.flags.footT != null && rt.t - rt.flags.footT >= 3), at: mikiScoutAt },   // 11/18 ロ三：6分で3人しか斬れない（act bot）→ 大村の坂以降も横から小勢を足す
];
miki.lethal = true;
miki.fearKind = { kind: '挟み撃ち', note: '夜明け前の道で、荷駄の護衛と城の出撃に挟まれる', w: { iso: 1.3 }, line: '後ろの浅瀬からも来るぞ！' };
miki.sides = { a: { name: '羽柴勢', mon: 'kiri53' }, b: { name: '別所勢', mon: BESSHO_MON } };   // 両軍の人数の名は短く（10/28）
miki.canSkip = (rt) => rt.phase === 'brief' && !rt.over && !rt.flags.ending && rt.t > 3 ? '下知を受けて進む' : '';
miki.skip = (rt) => { if (rt.phase === 'brief' && !rt.over && !rt.flags.ending) miki.convoy(rt); };
miki.date = (rt) => `天正七年九月十日　${rt?.world?.timeKey === 'morning' ? '朝' : '未明'}`;
// 当日記事と翌年の開城を照合。局地の担当・会話・士気の変化は復元。
// https://ja.wikisource.org/wiki/播磨別所記
// https://www.city.miki.lg.jp/soshiki/33/91671.html
miki.history = '天正六年から八年にかけて、別所長治の三木城は、台地の上の広い平山城だった。羽柴秀吉は多数の付城と土塁・柵で城全体を包囲した。天正七年六月十三日、竹中半兵衛は平井山の陣で病死した。『播磨別所記』は、天正七年九月十日に大村坂を越えた兵糧搬入側と城兵が谷大膳の付城を攻め、谷を討ち取ったと記す。秀吉は反撃し、別所甚太夫・別所三太夫らと芸州・紀伊州の侍を討ち取った。十月には付城をさらに寄せ、翌年正月の最終攻勢と降伏交渉を経て、二年近い囲みの末、正月十七日に長治らが城兵の助命と引き換えに切腹し、開城した。この一戦で城が落ちたわけではない。同書には未明の攻撃が記される。遊びは未明の搬入阻止から朝の反撃へつなぐ。時刻の移ろいは短くまとめた。本丸・二の丸の瓦葺きは発掘で確認された礎石建物と出土瓦に基づく。建物の外形・位置・屋根の細部は復元。天候、浅瀬、付城と柵の細かな位置、備えの位置と人数、別所甚太夫・三太夫の担当する組と台詞、手柄による士気の変化は復元。包囲全体の二万、城方五千五百と搬入側二千は確定した人数ではない。別所の丸の旗は代用。谷大膳の討死は、目の前の組とは別の平田の持ち場からの知らせとして扱う。仕寄り道、竹束・土俵・虎落と築山、付城内の小屋や陣幕の細かな配置は、当時の攻城の備えを表す復元。';
miki.history += '\n播州御征伐之事（大村由己・天正八年ごろ）は、大村坂の後、秀吉が南の八幡山・西の平田・北の長屋・東の大塚に付城を寄せ、高さ一丈余りの築地に二重の塀、川には蛇籠と杭を打って人の通いを断ったと書く。城の中では牛馬まで食べ尽くした（docs/sources/banshu_goseibatsu.md）。';   // K323 一次史料の照らし合わせ（docs/sources/）
// 11/18 14:40 クラウド kaito2（act bot 842秒：出城の段で寄せ手が木戸で崩れずに残ると、bot が囲まれたと見て三百秒逃げ回り討ち取り0・木戸から百三十m離れた）：
//   木戸を守る段（step 3）の間は、深手（三割五分を切る）でない限り木戸で受けて斬り返す（小谷・天王寺と同じ）。人の遊びは変えない
// 11/18 14:45 同じ回（act bot 3回とも段1 の討ち取り0：荷駄の護衛二十六人が寄ると、槍組の後ろで味方に挟まれたまま囲まれたと見て四十秒立ち止まった）：段1（荷駄の護衛を討つ間）も同じ
// 11/19 04:40 クラウド持ち主（位置の記録：③坂の下で物見七人が本人へ寄ると、命は満ちたまま囲まれたと見て六十秒逃げ回り、息が尽きて討ち取り0）：物見が生きている間も深手まで受けて斬り返す
// 11/18 18:30 クラウド kaito2（act bot：②「平田の木戸で、別所勢を止める」の五十秒余りで本人の討ち取り0・城兵三十六人が本人を目がけて寄る）：荷を落とした後の木戸の守り（step 1 の dropped）も同じく深手まで木戸で斬り返す
// 12/01 K738 stall_kick 係 Mac（三木 alloc_prof：update b_miki.js が30コマで 4.2MB）：update は大きすぎて速い形にならず、
//   全兵を巡る毎コマの二つの数え（柵の押し合い・本人の近くの味方と敵）の小数が一つずつ箱になっていた。中身はそのまま小さな関数へ出す（同じ順・同じ答え）
function mikiFenceTally(rt, q) {
  let enemy = 0, friend = 0;
  for (let ui = 0, UA = rt.army.units; ui < UA.length; ui++) { const u = UA[ui];
    if (!u.alive || u.fleeing || u.woundOut || u.noTarget || u.isStruct) continue;
    // 遠い兵は二乗の粗い見で先に外す（146＞12²＝144 の余りを残すので、下の Math.hypot の答えは変わらない）
    const dx = u.pos.x - q.x, dz = u.pos.z - q.z;
    if (dx * dx + dz * dz > 146) continue;
    if (Math.hypot(dx, dz) > 12) continue;
    // 近くを通っただけで柵が消えない。柵の区画へ届く寄せ手だけが押し破る。
    if (u.team === 1) {
      const seg = q.wall.seg;
      if (!u.civ && lineDistance(u.pos.x, u.pos.z, seg[0], seg[1], seg[2], seg[3]) < 2.4 &&
        Math.abs(u.pos.y - rt.world.heightAt(q.x, q.z)) < 3) enemy++;
    } else friend++;
  }
  return enemy - friend;
}
const MK_CLOSE = { nearby: 0, foes: 0, allies: 0 };
function mikiCloseTally(rt, p) {
  let nearby = 0, closeFoes = 0, closeAllies = 0;
  for (let i = 0, A = rt.army.units; i < A.length; i++) { const u = A[i];
    if (u.isPlayer || u.isStruct || !u.alive || u.fleeing || u.woundOut || u.noTarget) continue;
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    if (u.team === rt.player.u.team) {
      if (nearby < 5 && d < 18 && !rt.army.wallBetween(p, -1, u.pos)) nearby++;
      // 柵の向こうや遠い味方は支えに数えず、敵と同じ範囲で列を調べる。
      if (d < 6 && Math.abs(u.pos.y - p.y) < 3 && weatherSees(rt.world, p, u.pos) &&
        !rt.army.terrainBlocks(p, u.pos) && !rt.army.wallBetween(p, -1, u.pos)) closeAllies++;
    } else if (d < 6 && Math.abs(u.pos.y - p.y) < 3 && weatherSees(rt.world, p, u.pos) &&
      !rt.army.terrainBlocks(p, u.pos) && !rt.army.wallBetween(p, -1, u.pos)) closeFoes++;
  }
  MK_CLOSE.nearby = nearby; MK_CLOSE.foes = closeFoes; MK_CLOSE.allies = closeAllies;
}
let mikiLive = null;
Object.defineProperty(miki, 'botDefendsFort', { configurable: true, get() {
  const rt = mikiLive, u = rt?.player?.u;
  if (!rt || rt.def !== miki || rt.over || !u || !u.alive || rt.flags.step !== 3 && rt.flags.step !== 1 && !(rt.flags.step === 2 && (rt.flags.omuraGo || rt.flags.scoutKumi) && rt.player.sta > rt.player.maxSta * 0.25)) return false;
  return u.hp > u.maxHp * 0.35;
} });
// 12/05 クラウド 三木の持ち主（act bot --mobile の位置の記録：⑤の百秒、甚太夫が本人の二〜三m で本人を狙う間、act は「名のある将に打たれて六割を切った」で退き続け、
//   与えた傷は十だけで秀吉の手の締めまで続いた）：⑤で甚太夫が本人の六歩内で本人を狙う間は、命が半分ある限り退かずに打ち合う（今福・高遠の botDuel と同じ口。敵は弱めない・遊びは変えない）
// 12/12 12:55 UTC クラウド 三木の持ち主（act bot --mobile 3本の位置の記録：①の二百秒、本人が井楼の東の袋 (-74〜-69,-75〜-66) を回り討0。
//   描かずの試しで、行き先（口の内 -80,-53）は合っているのに、柵越しの鉄砲に狙われるたびに戦の頭の後の避け足（playbot cover）が横へ三歩ずつ走らせ、
//   井楼の脚と蔵の角の袋へ押し戻していた）：柵の内に居て、柵の外へ出る段（①②）の間は避け足を足さない（bot だけ・兵の数・強さ・鉄砲は同じ）。?k1212c=0 で前
const K1212C = !/[?&]k1212c=0(&|$)/.test(globalThis.location?.search || '');
const K1212L = !/[?&]k1212l=0(&|$)/.test(globalThis.location?.search || '');
const K1212S = !/[?&]k1212s=0(&|$)/.test(globalThis.location?.search || '');
const K1212H = !/[?&]k1212h=0(&|$)/.test(globalThis.location?.search || '');
const K1212J = !/[?&]k1212j=0(&|$)/.test(globalThis.location?.search || '');
// 12/12 20:00 UTC クラウド 三木の持ち主（act bot --mobile 1949 の位置の記録：①の間に気力が尽きると休みの行き先が大村坂の下 (-64,-100) になり、
//   戦の場から四十〜五十m 南へ離れて護衛を一人も討たず、味方の槍組が138秒で崩れた後は印が木戸を指して二十四m 先の護衛を的に入れず 303秒で負け）：
//   ①の間の休みは味方の後ろ（印）で取り、槍組が崩れた後は一番近い生きた護衛へ詰める（bot の頭だけ・兵の数・強さ・遊びは同じ・?k1212r=0 で前）
const K1212R = !/[?&]k1212r=0(&|$)/.test(globalThis.location?.search || '');
const K1212G = !/[?&]k1212g=0(&|$)/.test(globalThis.location?.search || '');
const K1226JF = !/[?&]k1226jf=0(&|$)/.test(globalThis.location?.search || '');
const K1223SF = !/[?&]k1223sf=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 ④の締めから九十秒立つ三太夫は手負いで城へ落ちる
const K1224SL = !/[?&]k1224sl=0(&|$)/.test(globalThis.location?.search || '');
const SAN_FLED = new WeakSet();   // 手負いで城へ落ちた三太夫（兵に新しい字を足さない）
const K1223KG = !/[?&]k1223kg=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 ③で本人が坂へ着く前、木戸で本人へ寄る城下の備も城へ退かせる
const K1223ES = !/[?&]k1223es=0(&|$)/.test(globalThis.location?.search || '');
const K1223JK = !/[?&]k1223jk=0(&|$)/.test(globalThis.location?.search || '');
const K1223MR = !/[?&]k1223mr=0(&|$)/.test(globalThis.location?.search || '');
const K1223EB = !/[?&]k1223eb=0(&|$)/.test(globalThis.location?.search || '');
const K1223J5 = !/[?&]k1223j5=0(&|$)/.test(globalThis.location?.search || '');
const K1223CP = !/[?&]k1223cp=0(&|$)/.test(globalThis.location?.search || '');
const K1223GW = !/[?&]k1223gw=0(&|$)/.test(globalThis.location?.search || '');
const K1224GR = !/[?&]k1224gr=0(&|$)/.test(globalThis.location?.search || '');
const K1228SA = !/[?&]k1228sa=0(&|$)/.test(globalThis.location?.search || '');   // 12/28 道しるべの味方の兵は歩ける所に立つ者を選ぶ
const K1227SN = !/[?&]k1227sn=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 ③の物見の間、後から湧いた味方の刃も四分の一に
const K1227SP = !/[?&]k1227sp=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 22:45 ③の物見は本人が三人討つまで崩れない
const K0102SN = !/[?&]k0102sn=0(&|$)/.test(globalThis.location?.search || '');   // 1/02 ③の物見は本人が三人討つまで味方に討たせない
const K0102SX = !/[?&]k0102sx=0(&|$)/.test(globalThis.location?.search || '');   // 1/02 ③の物見の立て直しを二度まで（14:21 の重さの帳 ✕ +11% は箱の揺れ〔旧どうし 317.6〜345.2 で9%〕と見分けられず、15:10 に同時の測り BUDGET_PAIR で測り直して既定に戻した・?k0102sx=0 で一度きり）
const K0102SW = !/[?&]k0102sw=0(&|$)/.test(globalThis.location?.search || '');   // 1/02 ③の物見は本人が三人討つまで赤い印を残し、大村の合図を待つ
const K1227GR = !/[?&]k1227gr=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 ②の木戸の走り込ませを二人以下の居残りでも効かせる
const K1225GT = !/[?&]k1225gt=0(&|$)/.test(globalThis.location?.search || '');
const K1225GA = !/[?&]k1225ga=0(&|$)/.test(globalThis.location?.search || '');
const K1226EA = !/[?&]k1226ea=0(&|$)/.test(globalThis.location?.search || '');   // ①の間、護衛の九十m 内のほかの味方の刃を四割に（escortKumiTick）
const K1225FK = !/[?&]k1225fk=0(&|$)/.test(globalThis.location?.search || '');
const K1224SR = !/[?&]k1224sr=0(&|$)/.test(globalThis.location?.search || '');
const K1224JP = !/[?&]k1224jp=0(&|$)/.test(globalThis.location?.search || '');
const K1224BW = !/[?&]k1224bw=0(&|$)/.test(globalThis.location?.search || '');
// 12/24 13 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1249 の位置の記録：④「大村坂で、別所三太夫の隊を討つ」が一秒で済んだ。開戦から『大村の別所勢』は
//   三十三人の内 三太夫と甚太夫の二人だけ・『三太夫の先手』も十人の内二人＝本物の兵の上限150（units.js K1270）で支度の時に名の無い兵が削られ、見せの兵に置き換わっていた。
//   本人が坂で三太夫を一太刀で討てば④の相手が尽きる）：③の始め（平田の木戸を守った後・前の段の敵が減った頃）に一度だけ、削れた兵を坂の上の持ち場へ足す
//   （別所勢 侍3・足軽12・弓2、先手 侍1・足軽5＝元の半分ほど。上限の外は capKeep の人数まで。開戦の重さの測り〔①の四十秒〕には掛からない・?k1224rf=0 で前）
const K1224RF = !/[?&]k1224rf=0(&|$)/.test(globalThis.location?.search || '');
//   13:15 同じ持ち主（act bot 1309：③の間に足した十七人が味方の手と刃で十人まで減り、懸かれの時に四人・④が八秒）：懸かれの時にもう一度、同じ数までそろえる（key＝mkResFill2）。
//   そろえる兵が立ち終わるまで（F.mkResPend）は④を済みにしない
// 12/25 20 UTC クラウド 三木の一時間の持ち主（18:05 の行の【未】act bot 1757 の POSLOG_X：③の間、K1224RF で足した三太夫の先手の内に noTarget の付かない者が居り、
//   noAI の組でも一人ずつの斬り合いの寄り（u.target）で持ち場から二十m 坂を下り、本人の八〜十m へ来て③で息を削った）：懸かれの前（②の物見の段）は、
//   先手の一人一人に noTarget を付け直し、持ち場 (OMURA+7) から十二m を越えた者は的を外して持ち場へ戻す（四分の一秒おき・兵の数・強さは同じ・?k1225sl=0 で前）
const K1225SN = !/[?&]k1225sn=0(&|$)/.test(globalThis.location?.search || '');
const K1225SL = !/[?&]k1225sl=0(&|$)/.test(globalThis.location?.search || '');
const K1225RL = !/[?&]k1225rl=0(&|$)/.test(globalThis.location?.search || '');
const K1225BS = !/[?&]k1225bs=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 20:40 UTC クラウド 三木の一時間の持ち主（act bot --mobile 2030-3・1757 の ★「号令『突撃』を出したが組の多くが戦列を離れている」＝②「平田の木戸で、
//   別所勢を止める」の百三十秒、本人の組六人が士気0 で皆逃げ、本人は一人で木戸に残った）：天王寺の逆寄せの波（K1224SQ）と同じく、②の始めと二十秒ごとに
//   生きている組の者を旗のもとへ呼び戻し（逃げた者は戻り、浅手で下がった者は列へ。倒れた者・手当てを待つ者はそのまま）、②の間は組を崩れさせない
//   （②が済めば元の崩れの扱いへ戻す・兵の数・強さは同じ・?k1225sq=0 で前）
const K1225SQ = !/[?&]k1225sq=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 23:50 UTC クラウド 三木の一時間の持ち主（act bot --mobile 2338 の ★「号令『突撃』を出したが組の多くが戦列を離れている」＝①「大村道で、荷駄の護衛を討つ」の
//   八十八秒、本人の組五人のうち四人が士気0 で逃げ一人が手負い＝今日の六十八本に六本、①・②・③で組が崩れる）：K1225SQ の呼び戻しを①（荷駄の段）にも広げる
//   （②の始めからでなく①の始めから・兵の数・強さは同じ・?k1225sq1=0 で前）
const K1225SQ1 = !/[?&]k1225sq1=0(&|$)/.test(globalThis.location?.search || '');
// 12/26 03:30 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0318-2 の ★「号令『突撃』を出したが組の多くが戦列を離れている」＝大村の段（③・④）の
//   三百十二秒、本人の組三人のうち二人が逃げ一人が手負い）：K1225SQ の呼び戻しを大村の段（F.step 2・終わりまで）にも広げる（兵の数・強さは同じ・?k1226sq2=0 で前）
const K1226SQ2 = !/[?&]k1226sq2=0(&|$)/.test(globalThis.location?.search || '');
// 12/26 16:40 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1617 の ★「号令『突撃』を出したが組の多くが戦列を離れている」＝締めの段（end・六百三十三秒）、
//   本人の組六人のうち五人が逃げ一人が手負い〔15:53 の ★「号令『続け』で組が戦列を離れる」も同じ所〕：呼び戻しは F.ending で止まり、締めの逆寄せの間に組が崩れていた）：
//   K1225SQ の呼び戻しを締めの段（F.ending の後・戦が終わるまで）にも広げる（兵の数・強さは同じ・?k1226sq3=0 で前）
const K1226TR = !/[?&]k1226tr=0(&|$)/.test(globalThis.location?.search || '');
const K1226SQ3 = !/[?&]k1226sq3=0(&|$)/.test(globalThis.location?.search || '');
function mikiSquadRally(rt) {
  const F = rt.flags;
  if (!K1225SQ || !rt.player?.u?.alive) return;
  const on = F.step === 1 && (F.dropped || K1225SQ1) || K1226SQ2 && F.step === 2 && !F.ending || K1226SQ3 && F.ending && !rt.over;
  if (!on) {
    if (F.mkSqNR) { for (const [g, v] of F.mkSqNR) g.noRout = v; F.mkSqNR = null; }
    return;
  }
  if (rt.t - (F.mkSqT ?? -Infinity) < 20) return;
  F.mkSqT = rt.t;
  for (const s of rt.squad || []) if (s.alive && !s.gone && !s.dying) {
    if (s.fleeing) { s.fleeing = false; s.moraleFleeDir = null; s.fright = 0; s.backUntil = 0; s.routIn = undefined; }
    if (s.rearWound) s.rearWound = null;
  }
  if (!F.mkSqNR) F.mkSqNR = new Map();
  for (const g of rt.squadGroups || []) if (g.count) { if (!F.mkSqNR.has(g)) F.mkSqNR.set(g, g.noRout); g.noRout = true; g.routed = false; }
}
function mikiSakiteLeash(rt) {
  const F = rt.flags, g = F.sakite;
  if (!K1225SL || !g || F.omuraGo || rt.t - (F.mkSlT ?? -Infinity) < 0.25) return;
  F.mkSlT = rt.t;
  const hx = OMURA.x, hz = OMURA.z + 7;
  for (const u of g.units) {
    if (!u.alive || u.gone || u.fleeing) continue;
    if (!u.woundOut && !u.evacuatedWound) u.noTarget = true;
    if (Math.hypot(u.pos.x - hx, u.pos.z - hz) > 12) {
      u.target = null; u.watch = null; u.atk = null; u.aiT = 0.5;
      u.moveTo = { x: hx + (u.pos.x - hx) * 0.3, z: hz + (u.pos.z - hz) * 0.3 };
    }
  }
  // K1225RL：大村の別所勢も懸かれの前は坂の上の持ち場に留める。坂の下の本人へ下りて斬り掛からない（2046-2：坂の下で斬り合い息 87→7）。
  //   本人が坂の上（大村の十四m 内）へ登って打ち掛かった時は今のまま戦う・兵の数と強さは同じ・?k1225rl=0 で前
  const R = F.reserve, P = rt.player?.u;
  if (!K1225RL || !R || !P) return;
  if (Math.hypot(P.pos.x - OMURA.x, P.pos.z - OMURA.z) < 14) return;
  for (const u of R.units) {
    if (!u.alive || u.gone || u.fleeing) continue;
    const d = Math.hypot(u.pos.x - OMURA.x, u.pos.z - OMURA.z);
    if (u.target === P && d > 8 || d > 13) {
      u.target = null; u.watch = null; u.atk = null; u.aiT = 0.5;
      u.moveTo = { x: OMURA.x + (u.pos.x - OMURA.x) * 0.4, z: OMURA.z + (u.pos.z - OMURA.z) * 0.4 };
    }
  }
}
// 12/26 18:05 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1752 の位置の記録：④「大村坂で、別所三太夫の隊を討つ」の 336→497秒、息切れの本人が大村から東へ退くと、
//   大村の別所勢と三太夫の先手の五人が本人を的にしたまま百五十m 余り (96,-56) まで追い、本人は息が戻らず走り続け、⑤の甚太夫に会えず九百十四秒で負けた〔16:25 の 1625 と同じ形〕）：
//   懸かれの後（④⑤）、本人が大村から四十m より遠い間は、大村から三十m を越えて本人を追う大村の別所勢・三太夫の先手は的を外して大村の持ち場へ戻す
//   （坂の持ち場を守る兵は百五十m も追わない。本人が戻れば今のまま戦う・討たず・消さず・兵の数と強さは同じ・?k1226ol=0 で前）
const K1226RW = !/[?&]k1226rw=0(&|$)/.test(globalThis.location?.search || '');
const K1226OL = !/[?&]k1226ol=0(&|$)/.test(globalThis.location?.search || '');
const K1226PS = !/[?&]k1226ps=0(&|$)/.test(globalThis.location?.search || '');
const K1228PP = !/[?&]k1228pp=0(&|$)/.test(globalThis.location?.search || '');   // 12/28 道を切り直す時も通った角を残す（縦隊の後列が柵の内へ出ない）
const K1228BN = !/[?&]k1228bn=0(&|$)/.test(globalThis.location?.search || '');   // 12/28 番所 (-89〜-85,-66〜-62) の中の兵は東の戸口から出す
const K0102HW = !/[?&]k0102hw=0(&|$)/.test(globalThis.location?.search || '');   // 1/02 平田の井楼の囲いと小屋の北の兵は通れる筋（x -81.1・-68.9・囲いの口）を順に通る
const K0102HG = !/[?&]k0102hg=0(&|$)/.test(globalThis.location?.search || '');   // 1/02 城の二度目の出撃で平田へ戻る鉄砲組の行き先を柵の輪の外へ
const K1226RT = !/[?&]k1226rt=0(&|$)/.test(globalThis.location?.search || '');
const K1226MA = !/[?&]k1226ma=0(&|$)/.test(globalThis.location?.search || '');   // 行き先の六m 内で重なった味方の move の組を待ちへ（12/26 20 UTC）
function mikiOmuraChaseLeash(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!K1226OL || F.step !== 2 || !F.omuraGo || F.ending || !P?.alive || rt.t - (F.mkOlT ?? -Infinity) < 0.5) return;
  F.mkOlT = rt.t;
  if (Math.hypot(P.pos.x - OMURA.x, P.pos.z - OMURA.z) < 40) return;
  for (const g of [F.reserve, F.sakite]) {
    if (!g) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing) continue;
      const d = Math.hypot(u.pos.x - OMURA.x, u.pos.z - OMURA.z);
      if (d > 30 && (u.target === P || u.atk?.target === P || d > 45)) {
        u.target = null; u.watch = null; u.atk = null; u.aiT = 0.5;
        u.moveTo = { x: OMURA.x + (u.pos.x - OMURA.x) * 0.3, z: OMURA.z + (u.pos.z - OMURA.z) * 0.3 };
      }
    }
  }
}
function mikiReserveFill(rt, key = 'mkResFill') {
  const F = rt.flags, A = rt.army;
  if (!K1224RF || F[key] || !A?.queueSpawn || !F.reserve || !F.sakite) return;
  F[key] = true;
  const fill = (g, want, after) => {
    if (!g.units.some((u) => u.alive && !u.gone && !u.fleeing)) return;
    const have = {}; for (const u of g.units) if (!u.name && u.alive && !u.gone) have[u.type] = (have[u.type] || 0) + 1;
    const list = want.map(([type, n]) => ({ type, n: Math.max(0, n - (have[type] || 0)) })).filter((q) => q.n > 0);
    const n = list.reduce((a, q) => a + q.n, 0);
    if (n < 3) return;
    g.capKeep = n;
    if (g === F.reserve) F.mkResPend = true;
    A.queueSpawn(g, dress(list, BESSHO), after);
  };
  fill(F.reserve, [['samurai', 3], ['ashigaru', 12], ['bow', 2]], () => { F.mkResFilled = rt.t; F.mkResPend = false; });
  // 先手は懸かりの合図までは味方の的にしない（支度の時の兵と同じ）
  fill(F.sakite, [['samurai', 1], ['ashigaru', 5]], () => { if (!F.omuraGo) for (const u of F.sakite.units) u.noTarget = true; });
}
const K1224DU = !/[?&]k1224du=0(&|$)/.test(globalThis.location?.search || '');
const K1227DU = !/[?&]k1227du=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 ⑤の一騎打ちの床を二十秒に
const K1224ME = !/[?&]k1224me=0(&|$)/.test(globalThis.location?.search || '');
const K1227SD = !/[?&]k1227sd=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 ④の三太夫のとどめを本人に回す
function mikiSanHold(rt, F, target, source) {
  if (!K1227SD || !F.omuraGo || F.mk5Seen || target?.name !== '別所三太夫' || target.group !== F.reserve) return false;
  const pu = rt.player?.u;
  if (!pu?.alive || !source || source === pu || source.team !== pu.team) return false;
  if (rt.t - (F.omuraGoT ?? rt.t) > 120) return false;
  const dx = target.pos.x - pu.pos.x, dz = target.pos.z - pu.pos.z;
  return dx * dx + dz * dz < 2500;
}
const K1224LN = !/[?&]k1224ln=0(&|$)/.test(globalThis.location?.search || '');
const K1224FF = !/[?&]k1224ff=0(&|$)/.test(globalThis.location?.search || '');
const K1224BK = !/[?&]k1224bk=0(&|$)/.test(globalThis.location?.search || '');
const K1225SK = !/[?&]k1225sk=0(&|$)/.test(globalThis.location?.search || '');
const K1225BN = !/[?&]k1225bn=0(&|$)/.test(globalThis.location?.search || '');
const K1226SW = !/[?&]k1226sw=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 ③の逃げる物見の居残りを待たず立て直す
const K1225RS = !/[?&]k1225rs=0(&|$)/.test(globalThis.location?.search || '');   // ③の曲がり角の詰まりを飛ばす（routeTick）
const K1224SA = !/[?&]k1224sa=0(&|$)/.test(globalThis.location?.search || '');
const K1226WS = !/[?&]k1226ws=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 手負いの守りを傷のコマで見直す
const K1226SL = !/[?&]k1226sl=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 ③で居残る城から出た別所勢を退かせる
const K1226RU = !/[?&]k1226ru=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 ③の道の印へ向かう bot の当たり抜け
const K1226SB = !/[?&]k1226sb=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 木戸の段の息切れは木戸で立って息を戻す（bot だけ）
const K1227ST = !/[?&]k1227st=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 命が満ちた息切れだけの休みは、刃が届く時だけ構える（bot だけ）
const K1227WR = !/[?&]k1227wr=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 命が六割より上の避けは駆けず歩いて息を戻す（bot だけ）
// 12/27 09:50 UTC クラウド 三木の一時間の持ち主（act bot --mobile 描かず 0929-2 の位置の記録：段4「大村坂で、別所三太夫の隊を討つ」の 271→421秒、
//   本人は命110 の満ちたまま息 1〜7 で「避」の駆け足を百五十秒続け討0、三太夫は味方が討った。避け（survive）の駆け足が息を食い、息切れのまま
//   傍の敵で避けが解けなかった）：命が六割より上なら、刃が届く寸前でない限り避けは歩いて間合いを外す（伏見・関ヶ原・木ノ芽・鳶ノ巣と同じ口
//   botWalkRetreat・休みの退きも同じ・兵の数と強さは同じ・bot だけ・?k1227wr=0 で前）
miki.botWalkRetreat = (b) => K1227WR && b.player.u.hp > b.player.u.maxHp * 0.6;
const K1226SM = !/[?&]k1226sm=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 ③の物見に赤い印
function mikiScoutPin(rt) {
  const F = rt.flags;
  // 1/02 11:40 K0102SW：一人討つと印が消え、残りの物見を探せず場面の刻が尽きた（1103 で scoutPK 1 のまま④へ）→三人討つまで印を残す
  if (F.step !== 2 || F.omuraGo || F.ending || F.footT == null || (K0102SW ? (F.scoutPK || 0) >= 3 : F.scoutPK) || !rt.player?.u?.alive) return null;
  if (rt.t - (F._mkSpT ?? -9) < 0.5) return F._mkSpU?.alive && !F._mkSpU.gone ? F._mkSpU.pos : null;
  F._mkSpT = rt.t; F._mkSpU = null;
  const P = rt.player.u.pos; let best = Infinity;
  for (const g of rt._mkScouts || []) for (const u of g.units) {
    if (!u.alive || u.gone || Math.hypot(u.pos.x - OMURA_FOOT.x, u.pos.z - OMURA_FOOT.z) > 120) continue;   // 0329-2：立て直した物見が坂の上の六十m より遠くから下りる間も印を出す
    const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
    if (d < best) { best = d; F._mkSpU = u; }
  }
  return F._mkSpU ? F._mkSpU.pos : null;
}
const K1226SE = !/[?&]k1226se=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 ③の物見の逃げ消えを済みに数えない
const K1212W = !/[?&]k1212w=0(&|$)/.test(globalThis.location?.search || '');
const K1212V = !/[?&]k1212v=0(&|$)/.test(globalThis.location?.search || '');
const K1212Y = !/[?&]k1212y=0(&|$)/.test(globalThis.location?.search || '');   // 付城の井楼の守りは織田方（mikiFarFort）
const K1212P = !/[?&]k1212p=0(&|$)/.test(globalThis.location?.search || '');   // ①本人が荷の前を塞ぐ間は荷を止める
function mikiNearestEscort(F, u) {
  let best = Infinity, at = null;
  for (let i = 0, A = F.escort.units; i < A.length; i++) { const q = A[i];
    if (!q.alive || q.fleeing || q.woundOut || q.noTarget || q.gone) continue;
    // 荷駄の道（合流口と荷の周り）を離れた護衛は追わない（2008 の回：遠くへ外れた護衛を追って (-133,-115) の物見櫓の脇に立ち尽くした）
    const c = F.carts?.center?.();
    if (Math.hypot(q.pos.x + 104, q.pos.z + 48) > 30 && !(c && Math.hypot(q.pos.x - c.x, q.pos.z - c.z) < 30)) continue;
    const d = Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z);
    if (d < best) { best = d; at = q.pos; }
  }
  return at;
}
miki.botNoCover = (b) => {
  const u = b.player?.u, F = b.flags;
  // 12/12 23:40 UTC クラウド 三木の持ち主（act bot --mobile 2259 の sally2 の三百秒・描かずの試し：戦の頭は木戸の印へ向けて歩かせるのに、後の避け足（playbot cover）が
  //   遠い弓に狙われるたびに向きを北へ替えて走らせ、本人は南西の付城の柵の内を西の柵まで運ばれて木戸へ戻れなかった）：木戸へ駆け戻る間（木戸の十八m の外）と、
  //   付城の柵の輪の内では避け足を足さない（bot だけ・兵の数・強さ・弓は同じ）。?k1212y=0 で前
  if (K1212Y && u && (F.step === 3 && F.mkSally && !F.mkSally.done && Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) > 18 ||
    FAR_FORTS.some(f => Math.hypot(u.pos.x - f.x, u.pos.z - f.z) < f.r))) return true;
  if (!K1212C) return false;
  if (!u || !(F.step === 1 || F.step === 2)) return false;
  return Math.hypot(u.pos.x - HIRATA.x, u.pos.z - HIRATA.z) < HIRATA.r;
};
// 12/19 クラウド三木の持ち主（act bot --mobile 0559・0603：終の後の「取って返す新手」が出所 95m から寄せるのに六十〜八十秒、
//   行軍の行き先と寄せる先が湧いた時の本人の位置のまま＝本人が動くと 46m→81m と離れ、波ごとの本人の討ち取り 0・0・5／1・2。0559 は 595秒に「着いて六秒なにも起きない」★★）：
//   天王寺・道明寺と同じく、三秒ごとに波の寄せる先（行軍の間は行き先も）を本人の辺りへ。数・強さ・出所は同じ。?k1219mw=0 で前
const K1219MP = !/[?&]k1219mp=0(&|$)/.test(globalThis.location?.search || '');
const K1219MW = !/[?&]k1219mw=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 クラウド三木の持ち主（act bot --mobile 0727：560秒 kiga＝逆寄せの間に味方の足軽・鉄砲が東の端の外 (760,59) へ★★32回）：
//   逆寄せの間は戦の update が止まり、端の引き戻し（update の 11/18 の行）が回らなかった。同じ引き戻しを一秒ごとにここでも回す。?k1219eg=0 で前
const K1219EG = !/[?&]k1219eg=0(&|$)/.test(globalThis.location?.search || '');
function mkEdgeClamp(rt) {
  const L = (rt.world?.def?.moveLim || 176) - 8, P = rt.player.u.pos;
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || !u.pos || u.isPlayer || u.isStruct) continue;
    const band = Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 100 ? 80 : 20;
    if (u.fleeing && !u.name && (Math.abs(u.pos.x) > L - band || Math.abs(u.pos.z) > L - band)) { rt.army.despawn(u); continue; }
    for (let mi = 0; mi < 2; mi++) { const m = mi ? u._farWant : u.moveTo; if (m && Number.isFinite(m.x) && (Math.abs(m.x) > L - 1 || Math.abs(m.z) > L - 1)) { m.x = Math.max(1 - L, Math.min(L - 1, m.x)); m.z = Math.max(1 - L, Math.min(L - 1, m.z)); } }
    const x = Math.max(-L, Math.min(L, u.pos.x)), z = Math.max(-L, Math.min(L, u.pos.z));
    if (x !== u.pos.x || z !== u.pos.z) { u.pos.x = x; u.pos.z = z; u.warpedOnce = true; }
  }
}
miki.k780WaveTick = (rt, W, dt) => {
  if (K1219EG && rt.t - (W.mkEgT || 0) >= 1) { W.mkEgT = rt.t; mkEdgeClamp(rt); }
  if (!K1219MW || (W.mkT = (W.mkT || 0) - dt) > 0) return;
  W.mkT = 3;
  const p = rt.player?.u?.pos, g = W.g;
  if (!p || !g || g.routed) return;
  if (g.order === 'attack') g.anchor = { x: p.x, z: p.z };
  else if (g.order === 'move' && g._k712Walk && g.dest) { g.dest.x = p.x; g.dest.z = p.z; }
};
miki.botDuel = (b) => {
  const F = b.flags, u = b.player?.u, J = F.jint;
  if (!u || !u.alive || F.step !== 2 || !F.mk5Seen || F.jintTaken || u.hp <= u.maxHp * 0.5) return false;
  return !!(J && J.alive && !J.fleeing && J.target === u && Math.hypot(J.pos.x - u.pos.x, J.pos.z - u.pos.z) < 6);
};
miki.botBrain = (b, inp, { goTo, patientStrike, strikeTarget }) => {
  const p = b.player, u = p.u, F = b.flags;
  // 余韻後の新手は、古い持ち場ではなく目の前の敵へ向かう。
  if (b._k780j && !b._k780j.done && (b._k780j.wave || b._k780j.gap != null)) return false;
  inp.quickCmd = null; inp.k.delete('KeyW'); inp.k.delete('KeyE');
  inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.axis = null;
  inp.leftPressed = false; inp.chargeHold = false; inp.guardHold = false; inp.runHeld = false;
  if (!u.alive || F.ending) return;
  if (!F.step && F.mkOpen && !F.mkOpen.done) {
    const g = miki.missionPin(b);
    if (g) { goTo(p, inp, g.x, g.z, g.route ? g.r : 2); return; }
  }
  if (F.mkYoin) { inp.k.delete('KeyW'); return; }
  if (F.step === 4) {
    const g = miki.missionPin(b);
    if (g) goTo(p, inp, g.x, g.z, g.route ? g.r : 2);
    return;
  }
  // 12/11 kaito_play_1211（描かずの通し：bot は①の間ずっと平田の柵の内 (-70,-70) を回り、印 (-112,-54) へ行かず四百秒 討0。印へ歩いて斬るだけの歩き方なら①〜⑤まで通る）：
  //   三十秒 一人も討たず、任務の印から十二m より遠い時は、十五秒だけこの戦の頭をやめて共通の頭（印へ歩いて斬る）に任せる（bot だけ・兵の数・強さは同じ）。?k1211m=0 で前
  if (K1211M && (F.step === 1 || F.step === 2)) {
    const m = b._mk1211 || (b._mk1211 = { t: b.t, k: -1, until: 0 }), k = b.stats?.kills || 0;
    if (k !== m.k) { m.k = k; m.t = b.t; }
    else if (b.t - m.t > 30 && !(m.until > b.t)) {
      const g = miki.missionPin(b);
      if (g && Math.hypot(g.x - u.pos.x, g.z - u.pos.z) > 12) m.until = b.t + 15;
      m.t = b.t;
    }
    if (m.until > b.t) return false;
  }
  // 届く打ち込みを先に見る。遠い空振りに背後の追手を奪われない。
  const attacker = retreatAttacker(b);
  // 合流口から護衛の列までは十歩ほど。味方と合流したら、その前の敵へ詰める。
  // 遠くの敵を追う前には、任務どおり味方の持ち場へ戻る。
  // 整列の基準点と実兵は、前進や押し合いで離れる。案内と同じ生きた列で戦う。
  const regroupAt = miki.regroupAt(b), regroup = !!regroupAt;
  const escortAt = K1212R && F.step === 1 && !F.dropped && gone(F.guard) ? mikiNearestEscort(F, u) : null;
  const front = regroupAt || (F.step === 2 ? OMURA : F.dropped ? GATE : escortAt || miki.spearAt(F.guard) || F.roadGoal || F.guard.anchor);
  const atFront = F.step && Math.hypot(u.pos.x - front.x, u.pos.z - front.z) < 16;
  let candidate = strikeTarget(b, atFront || F.step === 2 && F.scoutKumi ? 14 : p.weapon === 'sword' ? 1.9 : 2.8);
  // 11/19 08:55 クラウド持ち主（位置の記録：坂の下に物見が一〜三m まで来て本人を狙うのに、bot は坂の上で構えて待つ大村の別所勢の一人を的にして
  //   向きだけ変えて立ち、③の討ち取り0）：懸かりの前は、坂の上の構えでなく下りて来た物見を的にする
  if (F.step === 2 && !F.omuraGo && candidate && !candidate.group?.isBeat) {
    let best = 20, sc = null;
    for (const g of b.army.groups) {
      if (!g.isBeat || g.team === u.team) continue;
      for (const q of g.units) {
        if (!q.alive || q.gone || q.fleeing || q.invuln) continue;
        const d = Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z);
        if (d < best && !b.army.wallBetween(u.pos, -1, q.pos)) { best = d; sc = q; }
      }
    }
    candidate = sc;
  }
  // 持ち場の外や深い川の敵へ踏み込まない。届く敵への反撃と受けは残す。
  // 11/14 クラウド：討てない別所吉親（invuln・翌年まで城に残る将）に張り付き、大村坂の二将が残ったまま十分の期限で負けた（act bot）。不死身の将は的にしない
  // 11/19 04:45 クラウド持ち主（位置の記録：③坂の下の物見は大村の印から十六m の外にいて、bot は寄る物見を横目に坂の下へ歩き続け討ち取り0）：場面の小勢（isBeat）は持ち場の内とみる
  const e = attacker || (candidate && !candidate.invuln && (candidate.group?.isBeat && Math.hypot(candidate.pos.x - u.pos.x, candidate.pos.z - u.pos.z) < 14 || Math.hypot(candidate.pos.x - front.x, candidate.pos.z - front.z) < 16) &&
    b.world.waterFootDepthAt(candidate.pos.x, candidate.pos.z, candidate.pos.y) <= (b.world.def.wadeDepth ?? .85) ? candidate : null);
  // 手当てや合流へ退く時は、近いだけの別の兵より本人へ詰める追手を先に向く。
  const danger = attacker || retreatAttacker(b, true) || b.army.nearestEnemy(u, 6, (q) => !q.fleeing && !q.noTarget && !b.army.wallBetween(u.pos, -1, q.pos));
  // 新たな出血は、巻いた布があっても残る布で止める。手当ての待ち時間も後ろで待つ。
  // 気力は回復するまで休み、性格の突進で休息を上書きさせない。
  const canTreat = p.treatmentLeft > 0 && !p.mounted;
  const bleeding = u.wounds?.bleed > .0001;
  const needsTreat = canTreat && (bleeding || !p.bandaged && u.hp < u.maxHp * .5);
  if (needsTreat || p.sta < p.maxSta * .22 || regroup &&
    Math.hypot(u.pos.x - regroupAt.x, u.pos.z - regroupAt.z) > 10) b.botRest = true;
  if (!needsTreat && p.sta >= p.maxSta * .45 && !(regroup &&
    Math.hypot(u.pos.x - regroupAt.x, u.pos.z - regroupAt.z) > 10)) b.botRest = false;
  // 12/26 12:50 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1113-2・1113-3：段6「平田の木戸で、別所の城兵を退けよ」で本人の討0。
  //   位置の記録では、木戸へ駆け着いて息が二割を切ると休みの手が合流の曲がり角へ退かせ、追手から走って逃げる間に息が戻らず（0〜23）、
  //   敵二十二〜四十三人のそばを百十秒走り回って一太刀も振らなかった）：木戸へ着いた後の息切れだけの休みは、木戸の十八m 内なら
  //   その場に立って息を戻す（四m 内に刃があれば構えて受ける・走らない。手当て・合流の休みは今のまま・bot だけ・?k1226sb=0 で前）
  if (K1226SB && b.botRest && F.step === 3 && F.mkSally?.arrived && !F.mkSally.done && !needsTreat &&
    !(regroup && Math.hypot(u.pos.x - regroupAt.x, u.pos.z - regroupAt.z) > 10) &&
    Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) < 18) {
    const close = danger && Math.hypot(danger.pos.x - u.pos.x, danger.pos.z - u.pos.z) < 4;
    inp.k.clear(); inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = false;
    inp.guardHold = !!close;
    if (danger) { if (p.lock && p.lock !== danger) inp.e.add('KeyQ'); p.yaw = Math.atan2(danger.pos.x - u.pos.x, danger.pos.z - u.pos.z); }
    return;
  }
  if (b.botRest) {
    // 12/27 04:10 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0211・0358 の位置の記録：段4 の 232〜283秒・段7 の 629〜673秒・772〜806秒、
    //   本人は命が満ちたまま息 6〜21 で「避」のまま百秒近く走り続け討0。休みの手が六m 内に敵がいるだけで構え続け、構えは息を毎秒四減らし
    //   歩きの戻り（毎秒十）を食って息が戻らなかった）：手当て・合流でない息切れだけの休みで命が六割より上なら、構えるのは打ち掛かる刃か
    //   三m 内の敵がいる時だけ（兵の数・強さ・本人の刃は同じ・bot だけ・?k1227st=0 で前）
    const tiredOnly = K1227ST && !needsTreat && u.hp > u.maxHp * .6 && !(regroup && Math.hypot(u.pos.x - regroupAt.x, u.pos.z - regroupAt.z) > 10);
    inp.guardHold = tiredOnly ? !!(attacker || danger && Math.hypot(danger.pos.x - u.pos.x, danger.pos.z - u.pos.z) < 3) : !!danger;
    inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = false;
    // 狙いで向きを引き戻されると、手当てする場所へ歩けない。
    if (!danger && p.lock) inp.e.add('KeyQ');
    if (needsTreat && !danger && p.treatmentReady && canTreat) inp.k.add('KeyE');
    else {
      // 平田では動く大将を追わず、南の合流道で手当てする。大村へ移った後は大将の後ろへ。
      // 12/26 18:25 UTC クラウド 三木の一時間の持ち主（act bot --mobile 1752 の位置の記録：①の 18→90秒、本人は平田の柵の輪の内 (-71,-70) で味方の槍組 (-92,-48) へ
      //   柵越しに真っすぐ向かって七十秒 速0 のまま立ち、①の本人の討0）：合流の休みも柵の迂回点（hirataWay・画面の印と同じ）をたどる（bot だけ・?k1226rw=0 で前）
      if (regroup) {
        const via = K1226RW ? hirataWay(b.army, u, regroupAt) : regroupAt;
        goTo(p, inp, via.x, via.z, via !== regroupAt ? 2 : 3);
      } else { const at = F.step === 2 ? OMURA_FOOT : ASSEMBLY_TURNS[0], via = hirataWay(b.army, u, at); goTo(p, inp, via.x, via.z, 2); }
      if (danger) {
        // 構えたままでは走れない。退く道の折れを保ち、刃と兵の隙間へ走る。
        const walking = inp.k.delete('KeyW'), retreatYaw = p.yaw, face = attacker || danger;
        if (p.lock) inp.e.add('KeyQ');
        p.yaw = Math.atan2(face.pos.x - u.pos.x, face.pos.z - u.pos.z);
        const pursuing = attacker || face.target === u && !face.playerQueue &&
          Math.hypot(face.pos.x - u.pos.x, face.pos.z - u.pos.z) < (face.reach || 2.8) + 1.4;
        // 木戸の一太刀の後は足が遅い。隙間があっても次の刃へ受けを残す。
        if (walking || pursuing) {
          const g = !retreatRunFromBlade(b, inp, mikiGuidePointAllowed, walking ? retreatYaw : null) || !retreatLeavesBlades(b, inp);
          inp.guardHold = tiredOnly && !pursuing ? inp.guardHold : g;   // 12/27 K1227ST：追手の刃が無い息切れの歩きは構えず息を戻す
          if (K1227WR && tiredOnly && !attacker) inp.runHeld = false;   // 12/27 K1227WR：命が六割より上の息切れの退きは駆けない
        }
      }
    }
    return;
  }
  // 退く下知は反撃より先。敵に狙いを固定したまま道を歩くと、向きを戻され柵沿いへ逸れる。
  // 任務と同じ道の印へ進み、打ち手へ向いたまま刃の外へ走って列へ戻る。
  if (F.withdrawGuide && danger) {
    const joinAt = miki.guideMarker(b) === 'join' && F.joinGroup ? miki.spearAt(F.joinGroup) : null;
    const at = joinAt || F.routeAt || front;
    if (Math.hypot(u.pos.x - at.x, u.pos.z - at.z) > 4) {
      if (p.lock) inp.e.add('KeyQ');
      goTo(p, inp, at.x, at.z, 3);
      const walking = inp.k.delete('KeyW'), retreatYaw = p.yaw, face = attacker || danger;
      p.yaw = Math.atan2(face.pos.x - u.pos.x, face.pos.z - u.pos.z);
      inp.guardHold = true;
      if (walking) inp.guardHold = !retreatRunFromBlade(b, inp, mikiGuidePointAllowed, retreatYaw) || !retreatLeavesBlades(b, inp);
      return;
    }
  }
  // 12/05 16:45 UTC クラウド 三木の持ち主（act bot --mobile 1636 の位置の記録：③「大村坂の下で、秀吉の手と並ぶ」の八十秒、本人は平田の木戸の西 (-91,-45) で
  //   刃の届かない打ち手に向いて構えたまま一歩も進まず（命110 のまま・討0）、印「西の曲がり角」へ着かず、遅れて着いた④で味方の列が崩れ336秒で負けた）：
  //   懸かりの前に道の印があり、十秒動かず傷も討ち取りも無い時は、八秒その打ち手を捨てて印へ歩く（bot だけ・兵の数・強さは同じ）
  // 12/25 21:50 UTC クラウド 三木の一時間の持ち主（act bot --mobile 2131：③で本人が (-80,-39) に三百秒余り立ち、三秒ごとの矢で命が減るたびに「動かず」の数えが戻って
  //   印へ歩き出さず「大村へ集まれず」で負けた）：的が四m より遠い時は、矢・弾で命が減っても「動かず」の数えを戻さない（bot だけ・?k1225bs=0 で前）
  let mkRouteGo = false;
  if (e && !e.group?.isBeat && F.step === 2 && !F.omuraGo && F.routeAt && (F.routeIndex || 0) < 4) {
    const m = b._mkStuck, kills = b.stats?.kills || 0;
    if (b._mkGoUntil > b.t) mkRouteGo = true;
    else if (!m || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 2 || u.hp < m.hp && !(K1225BS && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > 4) || kills !== m.k) b._mkStuck = { x: u.pos.x, z: u.pos.z, t: b.t, hp: u.hp, k: kills };
    else if (b.t - m.t > 10) { b._mkGoUntil = b.t + 8; b._mkStuck = null; mkRouteGo = true; }
  } else b._mkStuck = null;
  if (e && !mkRouteGo) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    const reach = p.weapon === 'sword' ? 1.9 : 2.8;
    // 敵が近くても、平田の柵を横切らず口へ回る。届く少し手前まで詰める。
    if (d >= reach && !attacker && (atFront || e.group?.isBeat && !b.army.wallBetween(u.pos, -1, e.pos))) goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85);
    // 11/19 05:35 クラウド持ち主（位置の記録：③の物見は坂の上から下りて本人の九〜十五m まで来たが、本人は平田の西で立ったまま向きだけ変え、物見は半ば組に討たれて逃げた＝討ち取り0）：
    //   場面の小勢は柵を挟まなければ持ち場の外でも詰めて斬る
    if (b.squad.length && b.squadGroups[0].order !== 'attack' && !(b.botCmdT > b.t)) {
      inp.e.add('KeyC'); b.botCmdT = b.t + 2;
    }
    // 近いだけで構え続けず、打ち込みを受けた後の隙に突き返す。
    patientStrike(p, inp, e, d); return;
  }
  inp.guardHold = false;
  // 接敵が終わったら狙いを解き、退路の向きを敵へ引き戻させない。
  if (p.lock) inp.e.add('KeyQ');
  // 集合の印と同じ列へ進む。柵を挟む時は既存の南の曲がり角をたどる。
  if (!F.step) {
    const pin = miki.missionPin(b);
    if (pin) goTo(p, inp, pin.x, pin.z, pin.r);
    return;
  }
  if (F.step === 3) {
    const pin = miki.missionPin(b);
    if (pin) goTo(p, inp, pin.x, pin.z, pin.r);
    return;
  }
  if (F.step === 2 && !(e && e.group?.isBeat && !F.omuraGo)) {   // 坂の下の物見は下の斬り合いで討つ（11/19 04:45）
    // 画面と同じ曲がり角をたどる。南に残った槍組の後ろで待ち続けない。
    if (F.routeAt && (F.routeIndex || 0) < 4 && miki.guideMarker(b) === 'route') {
      // 12/12 20:20 UTC クラウド 三木の持ち主（act bot --mobile 2012 の位置の記録：③の始めに本人が南の道の東 (-27,-40) から
      //   西の曲がり角 (-104,-48) へ真っすぐ向かい、九十秒その場で足踏みした）：南の道の東にいる間は、道の折れ目を西へ一つずつたどる（?k1212v=0 で前）
      // 12/26 09:40 UTC クラウド 三木の一時間の持ち主（07:45 の行の【未】act bot --mobile 0731-3 の位置の記録：③の 163→300秒、本人が平田の木戸の外 (-50,-37) に
      //   命110・速0 で百四十秒立ち、折れ目 (-60,-44) へ真っすぐ向かって何かに当たったまま動かず、三百一秒に南へ外れてやっと道へ出た＝③が三百秒）：
      //   道の印へ向かう間、十秒で一・五m も進まなければ、六秒は南（坂の下の側）へ十五m 外して当たりを抜ける（bot だけ・兵の数と強さは同じ・?k1226ru=0 で前）
      if (K1226RU) {
        const m = b._mkRoute;
        if (b._mkRouteOut > b.t && b._mkRouteTo) { goTo(p, inp, b._mkRouteTo.x, b._mkRouteTo.z, 1.5); return; }
        if (!m || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1.5) b._mkRoute = { x: u.pos.x, z: u.pos.z, t: b.t };
        else if (b.t - m.t > 10) { b._mkRoute = null; b._mkRouteOut = b.t + 6; b._mkRouteTo = { x: u.pos.x - 3, z: Math.max(u.pos.z - 15, OMURA_FOOT.z) }; goTo(p, inp, b._mkRouteTo.x, b._mkRouteTo.z, 1.5); return; }
      }
      if (K1212V && !F.routeIndex && u.pos.x > -58 && u.pos.z > -56 && u.pos.z < -30) {
        const turn = ASSEMBLY_TURNS.find(q => q.x < u.pos.x - 4);
        if (turn) { goTo(p, inp, turn.x, turn.z, 2); return; }
      }
      // 12/24 04:10 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0358-2 の位置の記録：③の 166〜520秒、本人は平田の付城の東 (-51,-21) で
      //   印「西の曲がり角」(-104,-48) へ柵越しに真っすぐ向かい、三百五十秒その場で足踏みした＝③が四百二十五秒）：画面の印と同じく柵の迂回点（hirataWay）をたどる（bot だけ・?k1224bw=0 で前）
      if (K1224BW) { const via = hirataWay(b.army, u, F.routeAt); goTo(p, inp, via.x, via.z, via !== F.routeAt ? 2 : 3); return; }
      goTo(p, inp, F.routeAt.x, F.routeAt.z, 3); return;
    }
    // 懸かりの前は画面の合流先へ。先に坂の上や東の馬廻を追うと、本人が合流範囲に入らず下知を待ち続ける。
    if (!F.omuraGo) {
      const via = hirataWay(b.army, u, OMURA_FOOT); goTo(p, inp, via.x, via.z, via !== OMURA_FOOT ? 2 : 5); return;
    }
    // 槍組より先に大村へ着くと、寄せ手の控えに一人で囲まれる。列の少し後ろについて坂を上る。
    // 11/14 クラウドす：懸かりから六十秒たっても槍組の後ろ（列が坂の手前で止まると (-88,-90)）や坂の下で立ち続け、
    //   坂の上の三太夫・甚太夫の勢へ届かず刻限で負けた（act bot・585〜600秒動かず）。六十秒の後は残る的へ自分で詰める
    // 11/18 18:40 クラウド kaito2（act bot 4本で④の討ち取り0・1・0・0）：懸かりの後の六十秒は槍組の後ろについて、
    //   目の前（六m内）に寄った別所勢にも打ち返さなかった。六十秒の前でも、六m内に来た三太夫・甚太夫の勢と先手は討つ
    const late = F.omuraGoT != null && b.t - F.omuraGoT > 60;
    {
      let tgt = null, best = late ? Infinity : 6;
      // 12/05 クラウド 三木の持ち主（act bot --mobile の位置の記録：⑤の九十秒、甚太夫が本人の五〜六m に居ても的に選ばれず、本人は大村の持ち場の印へ歩き続けて与えた傷0）：
      //   ⑤の間は甚太夫を的の候補に必ず入れる（組が替わって大村の別所勢の列から外れていても）
      const cands = [...F.reserve.units, ...(late ? [] : F.sakite.units)];
      if (F.mk5Seen && F.jint && !cands.includes(F.jint)) cands.push(F.jint);
      for (const q of cands) {
        if (q.invuln || !miki.omuraFoe(q) || miki.omuraDefeated(q) || !mikiFighting(q)) continue;
        const d = Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z);
        if (d < best) { tgt = q; best = d; }
      }
      if (tgt) {
        const reach = p.weapon === 'sword' ? 1.9 : 2.8;
        p.yaw = Math.atan2(tgt.pos.x - u.pos.x, tgt.pos.z - u.pos.z);
        if (best > reach) goTo(p, inp, tgt.pos.x, tgt.pos.z, reach * 0.85);
        if (best < reach + 1.5) patientStrike(p, inp, tgt, best);
        return;
      }
    }
    const guard = miki.omuraSupport(b);
    if (guard && !F.foes.every(gone)) {
      const at = miki.spearAt(guard), dx = at.x - OMURA.x, dz = at.z - OMURA.z, l = Math.hypot(dx, dz) || 1;
      const x = at.x + dx / l * 4, z = at.z + dz / l * 4;
      if (!b.army.wallBetween(u.pos, -1, at)) { goTo(p, inp, x, z, 2.5); return; }
    }
    if (K1212R && F.step === 1 && !F.routeAt) { const at = F.dropped ? GATE : F.roadGoal; goTo(p, inp, at.x, at.z, 3); return; }
    const at = F.routeAt || OMURA_TURNS[4]; goTo(p, inp, at.x, at.z, 3); return;
  }
  // 任務に書かれた合流口を使う。敵隊の中心を追うと、柵の北へ一人で回り込んでしまう。
  if (!F.dropped) {
    if (F.roadTurn >= 0) {
      const turn = ASSEMBLY_TURNS[F.roadTurn];
      // K1226RT（12/26 21:40 UTC クラウド 三木の一時間の持ち主・act bot --mobile 2102 の位置の記録：①の 21→105秒、本人は平田の柵の輪の内 (-71,-70) で
      //   合流の曲がり角へ柵越しに真っすぐ向かって八十秒 速0・討0〔18:25 の K1226RW と同じ形の、休みでない道〕）：曲がり角へも柵の迂回点（hirataWay）をたどる（bot だけ・?k1226rt=0 で前）
      const via = K1226RT ? hirataWay(b.army, u, turn) : turn;
      goTo(p, inp, via.x, via.z, 2); return;
    }
    const c = F.guard.center();
    // 柵の内からは口を回る（真っすぐ向かうと柵に当たって立ち尽くした）
    const far = !gone(F.guard) && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) > 8;
    const to = far ? { x: c.x + 3, z: c.z + 3 } : escortAt || F.roadGoal, via = hirataWay(b.army, u, to);
    goTo(p, inp, via.x, via.z, via !== to ? 2 : far ? 4 : 3);
  } else if (regroup || !F.sallies.every(gone) || !gone(F.reserve)) {
    const at = regroupAt || F.routeAt || GATE;
    goTo(p, inp, at.x, at.z, 3);
  }
};
// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（11/01 bushou_17_32）。
// 11/4 jin（一6）：秀長の当日の居場所は確かでない（JIN の注）。いない所に置かない
// 谷衛好は平田の守将「谷大膳」と同じ人物。既にいる将を別名でもう一人足さない。
miki.bushou = ['蜂須賀正勝', { name: '別所吉親', g: /城から出た別所勢|大村の別所勢/, loose: false }, { name: '生石治家', g: /荷駄/ }];
export { miki };

// 10/31 点付け：開戦25秒の本人の位置と向きは流すたびに変わり、決まった所へ置いた乱戦と大軍が画面から外れた。
// 置き場を決め打ちにせず、本人の見る先（カメラから本人への向き）の前 8〜25m へ敵味方の組を寄せて斬り合わせ、
// その奥 30〜60m に旗の林立する敵の大軍（軽い作り）を置く。本物の兵は足さない。
// o：{ until（組を寄せる秒）, defMult, release(rt)（寄せ終えた後の後始末）, hostUntil, host（addDistantArmy の設定）, hostOk(x, z), meleeOk(x, z), meleeR, foes(rt), allies(rt) }
function frontRig(rt, dt, o) {
  const F = rt.flags, P = rt.player.u, cam = rt.camera, W = rt.world;
  if (!P?.alive || !cam || rt.over) return;
  const R = F.frontRig || (F.frontRig = { t: 0 });
  if ((R.t -= dt) > 0) return;
  R.t = 0.5;
  let fx = P.pos.x - cam.position.x, fz = P.pos.z - cam.position.z;
  const fl = Math.hypot(fx, fz);
  if (fl < 0.5) return;
  fx /= fl; fz /= fl;
  if (o.host && rt.t < (o.hostUntil || 120)) {
    // カメラは斬り合いの中で大きく振れる。大軍は本人の周り四方（90度おき）に置き、本人の歩みに付いて歩かせる
    //   （どちらを向いても、どれか一つが画面の奥に入る。向きが変わるたびに大軍を滑らせない）。
    if (!R.hosts) { R.base = Math.atan2(fx, fz); R.hosts = []; R.aims = []; R.px = R.pz = 1e9; }
    if (Math.hypot(P.pos.x - R.px, P.pos.z - R.pz) > 8) {
      R.px = P.pos.x; R.pz = P.pos.z;
      for (let k = 0; k < 4; k++) {
        const a = R.base + k * Math.PI / 2, s = rigSpot(W, P.pos, Math.sin(a), Math.cos(a), o.hostR || [46, 40, 52, 36, 58, 32], o.hostOk, false);
        if (s) R.aims[k] = { x: s.x, z: s.z, facing: Math.atan2(-s.fx, -s.fz) };
      }
    }
    for (let k = 0; k < 4; k++) {
      const at = R.aims[k];
      if (!at || R.hosts[k]) continue;
      const h = R.hosts[k] = W.addDistantArmy({ kind: 'spear', flagRate: .6, detailMiddle: 76, count: 130, w: 44, d: 14, ...o.host, seed: (o.host.seed || 1) + k, x: at.x, z: at.z, facing: at.facing, host: false });
      if (h?.army) {
        h.army.noWake = true;
        // 軽い兵は本人から六十歩の内を描かない。本人の周りの大軍だけ、その輪を狭める（近い所は本物の組が埋める）。
        if (h.army.U) h.army.U.uRealNear = { value: 24 };
        h.follow(() => (rt.t < (o.hostUntil || 120) ? R.aims[k] : null), { gap: 0, speed: 4 });
      }
    }
  }
  if (!o.foes) return;
  if (rt.t > (o.until || 45)) {
    // 寄せる間だけ崩れず討たれにくくした組を、元へ戻す（一度だけ）
    if (R.kept) { for (const [g, k] of R.kept) { g.noRout = k.noRout; g.defMult = Math.min(k.defMult ?? 1, g.defMult ?? 1); g.aggro = k.aggro; g.seekRange = k.seekRange; g.retreatOnly = k.retreatOnly; } R.kept = null; if (o.release) o.release(rt); }
    return;
  }
  const ok = (g) => g && g.count && !g.routed;
  const foes = o.foes(rt).filter(ok), allies = (o.allies ? o.allies(rt) : []).filter(ok);
  let M = null;
  R.kept = R.kept || new Map();
  for (const g of [...foes, ...allies]) {
    // 25秒の画面まで斬り合いが続くよう、寄せる間は崩れず討たれにくく（兵の数は変えない）
    if (!R.kept.has(g)) {
      R.kept.set(g, { noRout: g.noRout, defMult: g.defMult, aggro: g.aggro, seekRange: g.seekRange, retreatOnly: g.retreatOnly });
      g.noRout = true; g.defMult = Math.max(g.defMult || 1, o.defMult || 2.4); g.aggro = Math.max(g.aggro || 0, 10); g.seekRange = Math.max(g.seekRange || 0, 14); g.retreatOnly = false;
    }
    const c = g.center(), dx = c.x - P.pos.x, dz = c.z - P.pos.z, d = Math.hypot(dx, dz);
    let eng = false;
    for (const u of g.units) {
      const t = u.target;
      if (u.alive && t?.alive && t.pos && t.team !== u.team && !t.isStruct && Math.abs(t.pos.x - u.pos.x) + Math.abs(t.pos.z - u.pos.z) < 6) { eng = true; break; }
    }
    const seen = d > (o.seenR?.[0] ?? 6) && d < (o.seenR?.[1] ?? 26) && dx * fx + dz * fz > d * 0.82;
    if (g._rig) {
      // 着いた・斬り合いになった：その場で打ち合う
      if (!g.dest || eng && seen || Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < 4) {
        g._rig = false; g.order = 'attack'; g.march = false; g.signalSerial = (g.signalSerial || 0) + 1;
        for (const u of g.units) if (u.alive) u.aiT = 0;
        continue;
      }
    } else if (seen || (g._rigAt || 0) > rt.t) continue;   // 見えない所で斬り合う組も、四秒おきに見る先へ寄せ直す
    M = M || rigSpot(W, P.pos, fx, fz, o.meleeR || [14, 12, 17, 10, 20], o.meleeOk, true);
    if (!M) return;
    const k = foes.includes(g) ? 2 : -2, x = M.x + M.fx * k, z = M.z + M.fz * k;
    if (g._rig && g.dest && Math.hypot(g.dest.x - x, g.dest.z - z) < 5) continue;
    g.order = 'move'; g.dest = { x, z }; g.march = false; g.path = null; g.onArrive = null; g.focus = null;
    if (g.anchor) { g.anchor.x = x; g.anchor.z = z; }
    g._rig = true; g._rigAt = rt.t + 4; g.signalSerial = (g.signalSerial || 0) + 1;
    for (const u of g.units) if (u.alive) u.aiT = 0;
  }
}
function rigSpot(W, p, fx, fz, rs, ok, walk) {
  for (const r of rs) for (const turn of [0, .2, -.2, .4, -.4, .6, -.6]) {
    const c = Math.cos(turn), s = Math.sin(turn), ax = fx * c + fz * s, az = -fx * s + fz * c;
    const x = p.x + ax * r, z = p.z + az * r, y = W.heightAt(x, z);
    if (Math.abs(y - p.y) > (walk ? 4 : 12) || W.inWaterAt?.(x, z) || ok && !ok(x, z)) continue;
    if (walk && W.walkable && !W.walkable(x, z, y)) continue;
    return { x, z, fx: ax, fz: az };
  }
  return null;
}

// 夜の兵の面の補光を、三木の戦の間だけ弱める読み替え（一度だけ付ける）。戦の支度の中で作ると、閉包が最初の三木の戦をつかみ続けた（11/8 docs/crash_1108.md）
function mikiNightFill() {
  if (Object.getOwnPropertyDescriptor(UNIT_NIGHT, 'value').get) return;
  let raw = UNIT_NIGHT.value;
  Object.defineProperty(UNIT_NIGHT, 'value', { configurable: true, enumerable: true,
    get() { const b = typeof window !== 'undefined' && window.__game && window.__game.battle; return b && b.world && b.world.mikiDawnFill ? raw * b.world.mikiDawnFill : raw; },
    set(v) { raw = v; } });
}

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more2.js
import { odaMore2, odaMoreEnd, MORE2 as MK_MORE2 } from "./oda_more2.js";
// 1/02 クラウド三木の一時間の持ち主（K1497・act bot --mobile 0717：大村の後の続きの四段〔荷駄狙い・町口の殿・兵糧の橋・陣前の討って出〕が 23・15・14・14 秒で
//   済み、四段で本人の討ちは 3＝味方の刃で段の組が崩れて〔済〕が続けて出た）：雑賀・信貴山・設楽原と同じ共通の口を三木にも掛ける＝npcTake 0.35（続きの段の敵へ
//   本人でない兵の刃を三割五分に）・nearKill（本人が一人討つまで近くに居た秒を数えない）・timeoutNoMark（討0 の刻切れは〔済〕無し）。数・強さ・刻限五十秒・兵の出し入れは同じ・?k0102nk=0 で前
if (!/[?&]k0102nk=0(&|$)/.test(globalThis.location?.search || '') && MK_MORE2?.miki) Object.assign(MK_MORE2.miki, { npcTake: 0.35, nearKill: true, timeoutNoMark: true });
import { kStep, kCall, drainSteps } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { allyGroupK, enemyGroupK } from './bhelp.js';
import { finalizeSimpleBatchK, castleBoardFenceK } from './props.js';
import { campK } from './b_mid.js';
const F12BNEAR = !(typeof location !== "undefined" && /[?&]f12bnear=0(&|$)/.test(location.search));   // 12/19 F12：近い味方を視線で丸ごと避けるのは体の中だけ。12/22 クラウドさ K1233：全218戦の関所（gate_f77）を通ったので既定で入・?f12bnear=0 で前
odaMoreEnd(miki, 'miki', (rt) => !rt.flags.ending && !rt.over && !!rt.flags.mkYoinDone && rt.player.u.alive);
// 11/28 クラウド 三木の持ち主（K582 流れ）：続きの段（荷駄の護り〜夜の討ち入り）の間も、ピンが平田の蔵（と木戸への道）に残り、右上の一行も
//   「平田の蔵で、城へ退く別所勢を見送れ／荷駄を狙う…」と前の段の物が並んだ（act bot 446秒：ピンへ180秒で48m まで）→ 越前と同じく段の一番近い敵を指し、一行は段の任務に譲る
{ const pin0 = miki.missionPin, head0 = miki.missionHeading, sign0 = miki.missionSignTarget;
  const dpFoe = (rt) => { const P = rt.player.u.pos; let best = null, bd = 1e9;
    for (const g of rt.flags.dp?.cur?.groups || []) for (const u of g.units || []) { if (!u.alive || u.fleeing) continue; const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < bd) { bd = d; best = u; } }
    return best; };
  miki.missionPin = function (rt, ...a) {
    if (rt.flags.k652m === 'on') { if (rt.over || !rt.player.u.alive) return null; const u = dpFoe(rt); if (!u) return null; const q = rt.flags.dpPin || (rt.flags.dpPin = { x: 0, z: 0, r: 3, hide: 3 }); q.x = u.pos.x; q.z = u.pos.z; return q; }
    return pin0.call(this, rt, ...a); };
  miki.missionSignTarget = function (rt, ...a) { if (rt.flags.k652m === 'on') return dpFoe(rt); return sign0.call(this, rt, ...a); };
  miki.missionHeading = function (rt, ...a) {
    if (rt.flags.k652m === 'on') { const o = rt.objectives?.find((x) => x.id === 'dp'); if (o?.text) return o.text; }
    return head0.call(this, rt, ...a); };
  const end1 = miki.end;   // 続きの段へ入る時、余韻の「見送れ」は果たした事にして、右上に二つ並べない
  miki.end = function (rt, won, ...a) { const k0 = rt.flags.k652m; const r = end1.call(this, rt, won, ...a); if (!k0 && rt.flags.k652m === 'on') rt.objRemove('main'); return r; };
}

// 12/05 09:50 UTC クラウド 三木の持ち主（act bot --mobile 0928 の 375秒 sally2★：『羽柴の備 平野の西 6 一』の足軽が態[軽外・遠止箱]のまま
//   (-61,-18) で行き先 (-88,-44) へ二十秒＝遠い兵の一歩が置き物に塞がれて止まる）：越前一向・忍城と同じく、本人の味方の遠い兵が
//   四秒塞がれたら置き物の端への歩き道（army.solidGap）を探す。兵の数・強さ・行き先は変えない
// 12/25 04:00 UTC クラウド 三木の一時間の持ち主（03:27 の行の【未】：act bot 0314 で続きの段〔荷駄の護り〜夜の討ち入り〕の四つが百三十七秒・本人の討0 のまま
//   味方の刃で済んだ＝kaito 12/06「任務は本人がやらないと進まない」）：続きの段の間、本人がその段で二人討つまで（段の四十五秒まで）、段の組の本人の六十m 内の
//   近い四人だけ本人を先に狙い（共通の u.meFirst）本人でない者からの傷を四分の一に（段6 の K1225TW と同じ手・兵の数・強さ・本人の刃・段の上限は同じ）。?k1225m2=0 で前
const K1225M2 = !(typeof location !== "undefined" && /[?&]k1225m2=0(&|$)/.test(location.search));
function mkMore2Off(F) {
  const S = F._m2tw; if (!S) return;
  for (const u of S) { u.meFirst = false; if (u.takeNonPlayer === 0.25) u.takeNonPlayer = null; }
  S.clear();
}
function mkMore2Tw(rt) {
  const F = rt.flags;
  if (F.k652m !== 'on' && !F._m2tw) return;
  if ((F._m2twT || 0) > rt.t) return;
  F._m2twT = rt.t + 0.5;
  F._m2tw = F._m2tw || new Set();
  mkMore2Off(F);
  const C = F.dp?.cur, me = rt.player?.u;
  if (F.k652m !== 'on' || !C || C.s?.kind !== 'fight' || !me?.alive || rt.over) return;
  if ((rt.stats?.kills || 0) - (C.k0 || 0) >= 2 || rt.t - (C.t0 || 0) > 45) return;
  const p = me.pos, cand = [];
  for (const g of C.groups || []) { if (!g || !g.count || g.routed) continue;
    for (const u of g.units) { if (!u.alive || u.fleeing || u.gone) continue; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d <= 60) cand.push([d, u]); } }
  cand.sort((x, y) => x[0] - y[0]);
  for (let i = 0; i < Math.min(4, cand.length); i++) { const u = cand[i][1]; if (u.takeNonPlayer != null) continue; u.meFirst = true; u.takeNonPlayer = 0.25; F._m2tw.add(u); }
}
function mkFarBoxWay(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!P || F._mkFarWayT > rt.t || !rt.army.solidGap) return;
  F._mkFarWayT = rt.t + 2;
  const gs = rt.army.groups;
  for (let gi = 0; gi < gs.length; gi++) {
    const g = gs[gi];
    // 12/05 12:58 UTC クラウド 三木の持ち主（act bot --mobile 547秒の回 220秒 omura★：敵『別所の城下の備 3 二』の侍も (-153,-109) で態[遠止箱]のまま二十秒）：
    //   敵の遠い兵も同じく置き物の端への歩き道を探す（兵の数・強さ・行き先は同じ）
    if (g.civ || g.routed || !/^(attack|move|path)$/.test(g.order)) continue;
    for (let i = 0; i < g.units.length; i++) {
      const u = g.units[i];
      if (!u.alive || u.gone || !u.qualityAbstract || u._farWhy !== '箱' || !u._farWant) { if (u._mkBoxAt) { u._mkBoxAt = 0; u._mkBox0 = null; } continue; }
      if (!u._mkBoxAt) { u._mkBoxAt = rt.t; u._mkBox0 ??= rt.t; continue; }
      if (rt.t - u._mkBox0 < 4) continue;
      if (rt.t - u._mkBoxAt < 4) continue;
      const way = u._farGap || (u._farGap = { x: u.pos.x, z: u.pos.z, t: 0, wp: null, wpT: 0, wpSolid: null });
      if (!way.wp) rt.army.solidGap(u, u._farWant, way);
      // 12/05 16:58 UTC クラウド 三木の持ち主（act bot --mobile 1648 の 304秒 omura★：『羽柴の備 平野の西 4 一』の足軽が平田の陣の内 (-87,-67) で
      //   態[遠止箱]のまま行き先 (-80,-54) へ二十秒＝小屋の角で歩き道が見つからなかった）：十二秒たっても道が無ければ、行き先へ向けて横へ一歩ずらす（数・強さは同じ）
      if (!way.wp && rt.t - u._mkBox0 >= 12 && u.push) {
        const dx = u._farWant.x - u.pos.x, dz = u._farWant.z - u.pos.z, l = Math.hypot(dx, dz) || 1, sd = (u.id ?? i) % 2 ? 1 : -1;
        u.push.x += (-dz / l * sd + dx / l * 0.3) * 1.2; u.push.z += (dx / l * sd + dz / l * 0.3) * 1.2;
        u._mkBox0 = rt.t - 6;
      }
      u._mkBoxAt = rt.t;
    }
  }
}
