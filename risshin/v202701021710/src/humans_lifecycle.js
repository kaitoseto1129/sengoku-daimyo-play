// 人の処理：人の貸し出しと片付け。外部向けの入口は humans.js。
import { humans, gripReset, restInverse } from './humans_combat.js';
import { cmdOff, SAIHAI } from './humans_motion.js';
import { syncArmorWear } from './armor_wear.js';
import { ARMY, WORLD } from './humans_context.js';
import { unbindHumanBounds, releaseHumanBounds } from './humans_bounds.js';
import { MEM_TIGHT } from './settings.js';
import { boneHolder, refreshSocks } from './humans_bones.js';
import { humanPool, pinHumanGeometries, crowdGeos, SRC, HEAD, crowdShapes, HUM, memTight, isNamed } from './humans_shared.js';
import { headMats, headTexs, MH_PORES } from './humans_face_materials.js';
import { headGeos, scalpGeos, hairGeos, hatMats, EYE_MH, MOUTH_MH, HAIR_MATS } from './humans_face_geometry.js';
import { bodyMats, fpArmM, GRIME } from './humans_materials.js';
import { dmMats, monMats, DM, KB, YR, CREST_GEO, CREST_MAT, MON_GEO, CREST_MOUNT } from './humans_armor.js';
import { nearArmorGeos, kzSplit, crestGeos, yokeGeos, sleeveGeos, soheiCache, SOHEI_HEAD, NAGINATA } from './humans_dress.js';
import { coveredBodyGeos, bodyLoGeos } from './humans_lod.js';
import { menpoGeos, menpoMats, eyeFast, EYE_FAST_MATS, MENPO_TEX } from './humans_face.js';
import { HR, cordMap } from './humans_horse_model.js';
import { MHHAND } from './humans_hands.js';
import { ROD_GEO, ROD_MAT } from './humans_arms.js';
import { STIRRUP, TASSEL, ROPE, redWhiteCord } from './humans_horse_tack.js';
import { ropeMats } from './humans_horse_materials.js';
import { cloneWaterMaterial } from './water_body.js';
import { WET } from './world.js';
import { RIDE } from './units.js';
import * as THREE from 'three';
import { battleResources, collectInto } from './battle_resources.js';
import { crowdMats } from './humans_crowd.js';
import { K2 } from './kacchu2.js';
import { K697, K697S, K697Z, K697ZW, K697T, K697R } from './k697_body.js';
import { B3 } from './busho3d.js';
import { nearSurfaceCopies, sharedNearSurfaceResources } from './humans_near_surface.js';

const humanSelection = { army: null, quality: null, count: -1, x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };
const humanTurn = Math.cos(Math.PI / 180);
const noopChange = () => {};
function dropHuman(u) {
  const h = u.human;
  if (!h) return;
  if (typeof window !== 'undefined' && window.__k153dbg && u.dying && h.root.visible) { const L = window.__k153dbg; if (L.length < 40) L.push(Math.round(u.id) + ' ' + (new Error().stack || '').split('\n').slice(2, 6).map((l) => (l.match(/\/src\/([\w\/.]+:\d+)/) || [])[1] || '').join('<')); }   // K153 の測り（?k153dbg の probe だけ）
  if (h.root.visible || !h.hidAt) h.hidAt = performance.now();
  if (!u.isPlayer) u._humDropT = performance.now();   // 12/11 改修18：手放した時刻（humans_runtime の八秒の間）   // 隠れた時刻（evictHidden が長く隠れた順に捨てる）
  h.root.visible = false;
  humans.delete(h);
  carryFlag(h, false);
  if (h.bow0 && u.hand) { u.hand.position.set(h.bow0.x, h.bow0.y, h.bow0.z); u.hand.rotation.z = 0; h.bowUp = h.bowK = 0; h.bowMoved = false; }
  if (h.rod) h.rod.visible = false;
  cmdOff(h);
  gripReset(h);
  if (u.body) u.body.visible = true;
  if (u.legL) { u.legL.visible = true; u.legR.visible = true; }
  syncArmorWear(u, ARMY?.hideBlood);
  if (u.armorWear && u.armorWear.root.parent !== boneHolder(h.bones?.Spine1)) unbindHumanBounds(u.armorWear.root);
  if (MEM_TIGHT && humanPool.has(h)) {
    pinHumanGeometries(h);
    releaseHumanBounds(h);
    h.root.parent?.remove(h.root);
    // 貸出待ちの間は骨の絵（boneTexture）を GPU から返す。また描く時に three が作り直す（設楽原・三木で待つ人の分だけ絵が増え続けた。10/31）
    // 12/16 クラウドか（落ち・重さ・桶狭間〔実機で 409〜652秒に落ちる・描く側の絵の作り捨てが森部の 1.4〜1.6倍〕）：待ちの人は携帯で十六人まで（SKIN_MAX）、
    //   池から外す時（evictIdlePooled→VAT.hooks.release・作り直し）は freeSkeletons で返すので、待つ間に返さなくても増え続けない（一人 16×16 の絵＝4KB）。
    //   返すと貸し出すたびに three が骨の絵を作り直して送っていた（_shi_disposewho 描かず 103秒で 81 枚・一秒に約 0.8 枚の作り捨て）。?k1216bt=0 で前
    if (!K1216BT) h.root.traverse((o) => { if (o.isSkinnedMesh && o.skeleton && o.skeleton.boneTexture) o.skeleton.dispose(); });
    h.leased = false; h.u = null; u.human = null;
  }
}
// 12/16 クラウドし（落ち・重さ・桶狭間〔実機で 409〜652秒に落ちる・描く側の作り捨てが森部の 1.4〜1.6倍〕）：返した人の片付け（evictHidden・disposeHumanRoots）の
//   「残す物」に、具足の原本 K2（kacchu2/7 の形と 2048・1024 角の ASTC の絵）と K697 の人・busho3d の原本が入っていなかった。それを着た人が一人もいない
//   瞬間に返す人が出ると、皆で使う原本の絵と形まで dispose し、次にその具足の人が出る時に絵を送り直していた（描かず 300秒で同じ原本の絵 8枚を各 2〜3回・
//   _shi_disposewho.mjs）。原本は片付けで返さず残す（戦の終わりの片付けと gpu_gc は前のまま）。?k1216keep=0 で前
const K1216BT = typeof location === 'undefined' || !/[?&]k1216bt=0(&|$)/.test(location.search);
const K1216KEEP = typeof location === 'undefined' || !/[?&]k1216keep=0(&|$)/.test(location.search);
function humanResourceCaches() {
  return [headMats, headTexs, headGeos, scalpGeos, hairGeos,
    bodyMats, dmMats, hatMats, nearArmorGeos, kzSplit, crestGeos, monMats,
    crowdGeos, coveredBodyGeos, bodyLoGeos, menpoGeos, menpoMats, eyeFast, EYE_FAST_MATS,
    yokeGeos, sleeveGeos, soheiCache, nearFlagMats, EYE_MH.geos, MOUTH_MH.geos, ...(K1216KEEP ? [[K2, K697, K697S, K697Z, K697ZW, K697T, K697R, B3]] : [])];
}
// 読み込み済みの原本と、小さな共用品は残す。馬の作り置きは戦ごとに返す。
function sharedHumanResources() {
  return [SRC, HEAD, DM, KB, YR, HR && { ...HR, pool: [], mats: null, tack: null }, MHHAND,
    CREST_GEO, CREST_MAT, CREST_MOUNT, MON_GEO, HAIR_MATS, EYE_MH.mat, MOUTH_MH.teethM,
    MENPO_TEX, SOHEI_HEAD, NAGINATA, SAIHAI, ROD_GEO, ROD_MAT,
    STIRRUP, TASSEL, ROPE, cordMap, redWhiteCord, ropeMats, MH_PORES, fpArmM, sharedNearSurfaceResources()];
}
// 戦の終わり・支度の取り消しでは、取り外す前に固有の素材も拾う。
// 人の形・材質の表（戦の片付けで空にする。gpu_gc.js はここにある形を手放さない）
function humanCaches() {
  return [humanPool, headMats, headTexs, headGeos, scalpGeos, hairGeos,
    bodyMats, dmMats, hatMats, nearArmorGeos, kzSplit, crestGeos, monMats,
    crowdGeos, crowdShapes, coveredBodyGeos, bodyLoGeos, menpoGeos, menpoMats, eyeFast, EYE_FAST_MATS,
    yokeGeos, sleeveGeos, soheiCache, nearFlagMats, EYE_MH.geos, MOUTH_MH.geos, CREST_GEO, nearSurfaceCopies];
}
// 背の指物を背骨に付ける（走る・屈む・馬の上で揺れる体について行く）。外す時は元の所へ
// 近くで背負う指物の布：元の旗の材質（はためき・家紋）に、布の目・細かなしわの波・裾と縁の擦り切れと破れ・泥と日焼けを足す
//   元の材質ごとに一つ写して使い回す（遠くの旗は元のまま）。破れ方と汚れ方は旗ごとに違う（竿の背丈の種から）
// 12/3 H1（units_flags.js の FLAG_H1 と同じ切り替え。?h1=0 で前）
const FLAG_H1 = typeof location === 'undefined' || !/[?&]h1=0/.test(location.search);
const nearFlagMats = new Map();
function nearFlagMat(m0) {
  if (!m0 || m0.userData.nearFlag || m0.userData.faded || m0.userData.muddy) return m0;
  if (nearFlagMats.has(m0)) return nearFlagMats.get(m0);
  const m = cloneWaterMaterial(m0);
  // userData は材質の複製時に JSON 化される。元の材質への参照は外に持つ。
  Object.assign(m.userData, m0.userData, { nearFlag: true });
  m.nearFlagBase = m0;
  const ob = m0.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (ob) ob.call(m0, sh, r);
    sh.uniforms.uGrime = GRIME; sh.uniforms.uWet = WET;
    sh.vertexShader = 'varying vec2 vFq;\nvarying float vFs;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vFq = position.xy;
      // 束ねて描く時（army_human_batch.js）は一枚ずつの行列で、旗ごとの破れ方を保つ
      #ifdef USE_INSTANCING
      vFs = fract(length((modelMatrix * instanceMatrix)[1].xyz) * 97.0);
      #else
      vFs = fract(length(modelMatrix[1].xyz) * 97.0);
      #endif
      // 布の細かなしわ：大きな波の上を、小さな波が裾へ走る
      transformed.z += sin(position.y * 38.0 + position.x * 21.0 + vFs * 40.0) * 0.004 * clamp(position.x / 0.36, 0.2, 1.0);`);
    sh.fragmentShader = 'uniform float uGrime, uWet;\nvarying vec2 vFq;\nvarying float vFs;\n' + `
float nfH(vec2 p) { return fract(sin(dot(p, vec2(27.17, 61.31))) * 43758.5453); }
float nfN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(nfH(i), nfH(i + vec2(1, 0)), f.x), mix(nfH(i + vec2(0, 1)), nfH(i + vec2(1, 1)), f.x), f.y); }
` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        // 旗の座標：x 0（竿）〜0.36（外の端）、y -0.36（裾）〜0.36（上）
        vec2 q = vFq; float u = q.x / 0.36, v = q.y / 0.72 + 0.5;
        // 破れと擦り切れ：外の端と裾がぎざぎざに欠け、旗によっては裂け目が入る
        float fray = nfN(vec2(v * 60.0, vFs * 9.0)) * 0.05 + nfN(vec2(v * 9.0, vFs * 3.0)) * 0.05;
        float frayB = nfN(vec2(u * 55.0, vFs * 7.0)) * 0.04 + nfN(vec2(u * 7.0, vFs * 5.0)) * 0.05;
        float torn = step(0.55, vFs) * smoothstep(0.06, 0.0, abs(v - (0.3 + vFs * 0.4) - (u - 1.0) * 0.4)) * smoothstep(0.55, 0.95, u);
        if (u > 1.0 - fray * (0.4 + vFs) || v < frayB * (0.3 + vFs * 0.8) || torn > 0.5) discard;
        // 布の目（縦横の糸）と、糸のほつれた縁
        float fw = fwidth(q.x) * 900.0;
        float weave = (sin(q.x * 2800.0) * sin(q.y * 2800.0)) * (1.0 - smoothstep(0.5, 1.5, fw));
        diffuseColor.rgb *= 1.0 + weave * 0.06;
        diffuseColor.rgb *= 1.0 - smoothstep(1.0 - fray * (0.4 + vFs) - 0.03, 1.0 - fray * (0.4 + vFs), u) * 0.35;
        // 汚れ：裾から上へ泥と雨の染み、竿の側は手垢、全体に日焼けの褪せ
        float dirt = smoothstep(0.35, 0.0, v) * (0.4 + 0.6 * nfN(q * 30.0 + vFs * 10.0)) + smoothstep(0.08, 0.0, u) * 0.3;
        dirt *= 0.45 + 0.4 * vFs + 0.4 * uGrime;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.18, 0.13), clamp(dirt, 0.0, 1.0) * ${FLAG_H1 ? '0.38' : '0.55'});
        float stain = smoothstep(0.62, 0.8, nfN(q * 14.0 + vFs * 20.0)) * (0.3 + uGrime * 0.5);
        diffuseColor.rgb *= 1.0 - stain * 0.18;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * 0.95 + 0.02, ${FLAG_H1 ? '0.05 + vFs * 0.05' : '0.15 + vFs * 0.1'});   // 12/3 H1：近い指物の泥と色抜きを浅く（?h1=0 で前）
        diffuseColor.rgb *= 1.0 - uWet * 0.25;
      }`);
  };
  const k0 = 'nearflag' + (m0.customProgramCacheKey ? m0.customProgramCacheKey() : String(ob || ''));
  m.customProgramCacheKey = () => k0;
  nearFlagMats.set(m0, m);
  return m;
}
const SASHI_POLE = typeof location === 'undefined' || !/[?&]sashipole=0/.test(location.search);
const SASHI_POLE_MAT = new THREE.MeshLambertMaterial({ color: 0x1e1a16 }); SASHI_POLE_MAT.userData.humanBatch = true;   // 黒漆の竿（骨の人の部品の束へ）
// 01/02 クラウド k02（河田 300秒の一コマで竿 6 本が一本ずつ描かれた）：携帯（B.low）の 10m の内は units.js の汎用の束が竿を外していた。竿は形も材質も全員で一つなので近くも束へ（docs/specs/k02_sao_near_0102.md・?k0102sao=0 で前）
//   01/02 10:00：同じ一コマ（止めた 300秒）で切と入を三度ずつ交互に描いて、描く回数 116・115・122 → 105・113・110、竿の一本描き 10・9・9 → 0。既定を入に戻す（?k0102sao=0 で前）
//   01/02 10:10：全戦の重さの帳（gate --all）と実機を通すまで既定は切（?k0102sao=1 で入れる）。関所の列で gate が通ったら既定を入に
if (typeof location !== 'undefined' && /[?&]k0102sao=1(&|$)/.test(location.search)) SASHI_POLE_MAT.userData.lowNearBatch = true;
// K744（12/3 クラウドせ）：竿は旗の子なので旗の大きさ（武将・騎馬は 1.3 倍）で長さも伸び、武将の竿の元が腰の受筒を 30cm 越えて腿の裏から斜めに突き出た
//   （docs/status/k744/kbs/busho_sao_mae.jpg）。竿の元を体の座標で受筒の高さ（1.05m・並の兵の今の高さ）へ合わせ、長い分だけ縮める（伸ばしはしない）。?k744sao=0 で前
const K744SAO = typeof location === 'undefined' || !/[?&]k744sao=0/.test(location.search);
let _sashiPoleGeo = null;
// 旗の座標で、布の上（y 0.42）から背の受筒（y -1.38）まで。布の竿側の縁（x=0）
function sashiPoleGeo() {
  if (!_sashiPoleGeo) { _sashiPoleGeo = new THREE.CylinderGeometry(0.011, 0.014, 1.8, 5); _sashiPoleGeo.translate(0, 0.42 - 0.9, 0);
    // 12/05 F21（k06 920 秒：背の竿が一本ずつ画面 9 回・影 6 回）：円柱の面の組（側面・上下の蓋）は、材質が一つなので描き方に効かないが、
    //   人の部品の束（army_human_batch.js）は面の組のある形を外していた。組を消して束へ入れる（形・材質・影は同じ）。?f21pole=0 で前の通り
    if (typeof location === 'undefined' || !/[?&]f21pole=0/.test(location.search)) _sashiPoleGeo.clearGroups(); }
  return _sashiPoleGeo;
}
// 12/25 HU1225（kaito「竿の無い幟が宙に浮く」・1.11 持ち手の無い旗）：焼いた動きの束で描く兵（crowd_vat.js）のうち、3D の体（K697・具足の七種）は背の竿を持たず、
//   背の布（u.flag・根の子）だけが頭の上に浮いて見えた（関ヶ原の近景で束の兵 112 人の指物。docs/review/grip_1225/hata_uku_seki.jpg）。骨の人と同じ細い竿（K705・形と材質は全員で一つ）を
//   布の竿側に付けて見せる。竿の無い古い部品の体・骨の人・落ちた旗・刀根坂の竿付きの旗には付けない。?hu1225=0 で前
export const HU1225 = typeof location === 'undefined' || !/[?&]hu1225=0(&|$)/.test(location.search);
function fitSashiPole(f, pm, loMin = 0.6) {
  if (K744SAO && !pm.userData.fit && f.scale.y > 0 && f.userData.baseY != null) {
    pm.userData.fit = true;
    const lo = Math.min(1.38, Math.max(loMin, (f.userData.baseY - 1.05) / f.scale.y)), k = (0.42 + lo) / 1.8;
    if (k < 0.999) { pm.scale.y = k; pm.position.y = 0.42 * (1 - k); }
  }
}
const HU1226SH = typeof location === 'undefined' || !/[?&]hu1226sh=0(&|$)/.test(location.search);
export function vatSashiPole(u, want) {
  const f = u.flag; if (!f || !SASHI_POLE || !HU1225) return;
  let pm = f.userData.sashiPole;
  if (!want || f.parent !== u.mesh || f.userData.followPole || f.userData.groundDetached || u.iwaFlagRig || u.tennojiFlagRig || u._shed) {
    if (pm && pm.visible && !(u.human && f.parent === u.human.flagHolder)) pm.visible = false;
    return;
  }
  // 12/26 クラウド 鳥取（重さの帳：描く回数 146〜171／上限 120）：束の兵の竿は一本ずつ描かれ、影の段でも一本ずつ（鳥取 T40 で 5＋影 5.8 回）。
  //   太さ 1.1〜1.4cm の竿の影は携帯の影の升より細く見えないので、影の段から外す（形・色は同じ）。?hu1226sh=0 で前
  //   1/02 クラウド k02（河田 300秒の一コマ：束の兵の竿が 5〜10m で一本ずつ 3〜5 回）：units.js batchWalk は画質「低」の 10m の内の部品を束ねない。竿は形も材質も全員で一つなので lowBatch を付けて束へ（?k0102sao=0 で前）
  if (!pm) { pm = f.userData.sashiPole = new THREE.Mesh(sashiPoleGeo(), SASHI_POLE_MAT); pm.castShadow = !HU1226SH; pm.userData.lowBatch = true; f.add(pm); }
  if (f.userData.baseY == null) f.userData.baseY = f.position.y - (u.mounted ? RIDE.y : 0);
  fitSashiPole(f, pm, 0.15);   // 大きな旗（布の大きさ 2〜4 倍）も竿の元を受筒の高さ（1.05m）に。0.6 の下限では膝の下まで伸びた
  if (!pm.visible) pm.visible = true;
}
function carryFlag(h, on) {
  const u = h.u, f = u.flag;
  // 外した兵（unit_shed.js）の旗は皆で一つの空の置き物。旗の骨へ付けると木が輪になり、辿る所で落ちる（11/27 オンラインの練習）
  if (!f || u._shed) return;
  // 近い形への切り替えでも、落ちた指物を背へ戻さない。
  if (f.userData.groundDetached || u.iwaFlagRig || u.tennojiFlagRig) return;
  // 近くの者の指物は細かな布に、離れたら元の材質へ
  if (f.isMesh && f.material && f.material.userData && !f.material.userData.faded) {
    // 軽い体の旗は共通の材質へ戻す。同じ布と材質を Army の束で描く。
    if (on && u.alive && !h.lodFar) f.material = nearFlagMat(f.material);
    else if ((!on || h.lodFar) && f.material.nearFlagBase) f.material = f.material.nearFlagBase;
  }
  if (f.userData.baseY == null) f.userData.baseY = f.position.y - (u.mounted ? RIDE.y : 0);
  const base = f.userData.baseY;
  // 刀根坂の遠い兵は体と竿を軽い形で描く。更新を間引く骨へ布だけ残さない。
  if (on && h.lodFar && f.userData.followPole) {
    const parent = u.mounted && u.seat ? u.seat : u.mesh;
    if (f.parent !== parent) {
      parent.add(f);
      f.position.y = base + (u.mounted ? RIDE.y : 0);
      unbindHumanBounds(f);
    }
    return;
  }
  if (on) {
    if (!h.flagHolder) {
      // 旗は竿と一緒にしなる：兵は竿の骨（swPole）に、本人・武将は竿の形に付ける
      const g = new THREE.Group(); g.matrixAutoUpdate = false;
      if (h.xb && h.xb.swPole) { g.matrix.copy(restInverse('Spine2')); h.xb.swPole.add(g); }
      else if (h.parts.pole) { g.matrix.copy(SRC.fitTi); h.parts.pole.add(g); }
      else { g.matrix.copy(restInverse('Spine2')); h.bones.Spine2.add(g); }
      h.flagHolder = g;
    }
    const followPole = !!f.userData.followPole;
    // K705 背の旗（12/1 iMac 家の係）：竿の部品を持たない体（K697 の騎馬武者・k705 の武将の具足）は、旗の布だけが頭の上に浮いていた
    //   （docs/status/k744/busho_kiba_naname.jpg）。布の竿側（x=0）に、布の上から背の受筒の高さまで細い竿を一本足す（形と材質は全員で一つ）。?sashipole=0 で前
    if (!followPole && SASHI_POLE && !h.parts.pole && !h.xb?.swPole) {
      let pm = f.userData.sashiPole;
      if (!pm) { pm = f.userData.sashiPole = new THREE.Mesh(sashiPoleGeo(), SASHI_POLE_MAT); pm.castShadow = true; f.add(pm); }
      fitSashiPole(f, pm);
      pm.visible = true;
    }
    if (f.parent === h.flagHolder && h.flagMounted === !!u.mounted && h.flagFollowPole === followPole) return;
    h.flagHolder.add(f);
    h.flagMounted = !!u.mounted;
    h.flagFollowPole = followPole;
    // 刀根坂では布と竿を同じ体の座標に置く。鞍の高さは親の骨から既に受ける。
    f.position.y = base + (u.mounted && !followPole ? SRC.rest.Hips.y - 0.79 : 0);
  } else if (h.flagHolder && f.parent === h.flagHolder) {
    if (f.userData.sashiPole) f.userData.sashiPole.visible = false;   // 軽い体には元の竿がある
    (u.mounted && u.seat ? u.seat : u.mesh).add(f);
    f.position.y = base + (u.mounted ? RIDE.y : 0);
    unbindHumanBounds(f);
  }
}
// 隠れた人の根元：見えない間は子（骨）の行列を辿らない。見せた時は次の描画で直る
const _umw0 = THREE.Object3D.prototype.updateMatrixWorld;
// K582②（12/06 iMac k744-mure・1.11 重さ）：人の根元の下（骨六十余り・部品）を辿る時、three の元の関数を掴んでいた（この札が hidden_skip.js より先に読まれるため）。
//   元の関数は骨ごとに毎回 compose（位置・回り・大きさから行列を作る）をし直す。場面の他の物と同じ hidden_skip の関数（位置・回り・大きさが前と同じ骨は compose を省き、
//   見えない部品へは降りない）で辿る。出来る行列は同じ。?k582mw=0 で前の通り
const K582MW = typeof location === 'undefined' || !/[?&]k582mw=0(&|$)/.test(location.search);
const _umw = { call(self, force) { const P = THREE.Object3D.prototype; return (K582MW && !globalThis.__k582mwOff && P.__hiddenSkip ? P.updateMatrixWorld : _umw0).call(self, force); } };
//   このコマに骨を動かさなかった人（遠くで間引いた・画面の外・倒れ切った）で、根元の場所も前のコマと同じなら、骨と部品の行列を辿り直さない
//   （六十二本の骨と部品を一人ずつ毎コマ組み直していた。10/8 測ると、姉川で描く時間の一割五分）。動いた・骨を動かした時はいつも通り辿る
const _mwT = new THREE.Matrix4();
function skipHiddenMW(force) {
  const h = this.userData.hum;
  // 倒れ切った姿は親からの強制更新でも骨を辿らない。運ばれた時は更新する。
  if (h?.still && !h.u.alive && !h.u.death?.aid && this.parent) {
    if (this.matrixAutoUpdate) this.updateMatrix();
    _mwT.multiplyMatrices(this.parent.matrixWorld, this.matrix);
    if (h.mw0 && _mwT.equals(h.mw0)) { this.matrixWorldNeedsUpdate = false; return; }
    h.skelDirty = true;
    _umw.call(this, true);
    (h.mw0 || (h.mw0 = new THREE.Matrix4())).copy(this.matrixWorld);
    return;
  }
  if (!this.visible || h?.poseHidden && h.noSh) {
    // 親から強制更新されても、描かず影も使わない子へは降りない。
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldAutoUpdate) {
      if (this.parent === null) this.matrixWorld.copy(this.matrix);
      else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
      this._wst = ++globalThis.__f18wst;   // 12/05 F18：直した印（?f18ik）
    }
    // 体の中心が画面外でも、坂を下る兵の部品は画面に残る。
    // 根元だけを移すと、今の逆行列に古い骨が組み合わさり、皮膚が山から伸びる。
    // 表示を許した移動中の人だけ直す。静止中の骨と姿勢の間引きは保つ。
    // 全戦で既定（10/29 志賀：カメラの後ろへ歩いた兵の頭だけが古い骨に付いて8m手前に残り、首だけの兵に見えた）。
    // 戦の定義で movingHiddenBones: false とした時だけ省く。
    if (this.visible && WORLD?.def.movingHiddenBones !== false &&
        (!h.mw0 || !this.matrixWorld.equals(h.mw0))) {
      _umw.call(this, true);
      (h.mw0 || (h.mw0 = new THREE.Matrix4())).copy(this.matrixWorld);
      this._humanMWPaused = false;
      return;
    }
    this.matrixWorldNeedsUpdate = true;
    this._humanMWPaused = true;
    return;
  }
  if (this._humanMWPaused) { this._humanMWPaused = false; _umw.call(this, true); return; }
  // 近い兵と倒れる途中の兵は、指と装備の骨まで同じコマに揃える。
  // 画面外で止めた人は、親からの強制更新でも同じ場所の骨を組み直さない。
  // 移動した時は下の根元の行列比較で検出し、影も今の位置へ動かす。
  if ((!h || !h.poseHidden) && (force === true || h && (!h.far || !h.u.alive && !h.still))) { _umw.call(this, true); return; }
  if (h && h.mwHold && h.mw0 && this.parent && !HUM.lodOff) {
    if (this.matrixAutoUpdate) this.updateMatrix();
    _mwT.multiplyMatrices(this.parent.matrixWorld, this.matrix);
    if (_mwT.equals(h.mw0)) {
      this.matrixWorldNeedsUpdate = false;
      // 止めている間も、握り（gripPose の updateWorldMatrix）で手の骨だけが新しくなる事がある。指を手に合わせ直す（手の皮が帯のように伸びないよう）
      if (!h.poseHidden && (!h.lodFar || WORLD?.def.fullTipMatrices) && h.bones) { h.bones.LeftHand?.updateMatrixWorld(true); h.bones.RightHand?.updateMatrixWorld(true); refreshSocks(h); }
      return;
    }
  }
  _umw.call(this, force);
  if (h) (h.mw0 || (h.mw0 = new THREE.Matrix4())).copy(this.matrixWorld);
}
function tipMW(force) {
  const h = this.userData.h;
  // 近い人は手・頭の先（指・顔）を必ず辿り直す。IK などが getWorldPosition で手の行列だけを先に直すと「直す要あり」の印が消え、指だけ古い所に残って手の皮が帯のように伸びた
  // 切岸で手足を接地させる戦では、遠い形にも指まで皮膚の重みが残る。
  // 手首だけを直すと指が以前の場所へ残るため、既存の更新時に先までそろえる。
  // 止まった人は根元の skipHiddenMW で省き、他の戦の間引きは保つ。
  if (!h || !h.lodFar || h.skelDirty || WORLD?.def.fullTipMatrices) { _umw.call(this, true); return; }
  if (this.matrixAutoUpdate) this.updateMatrix();
  if (this.matrixWorldNeedsUpdate || force) { this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); this._wst = ++globalThis.__f18wst; this.matrixWorldNeedsUpdate = false; force = true; }   // 12/05 F18：直した印（?f18ik）
  // 骨でない子（顔・部品）と、頭に付けた揺れる骨（笠）は辿る
  for (const c of this.children) if (!c.isBone || c.name.startsWith('sw')) c.updateMatrixWorld(force);
}
const _pv = new THREE.Matrix4();
const _fr = new THREE.Frustum();
const _sph = new THREE.Sphere(new THREE.Vector3(), 2.2);
// 遠い兵（lodFar）の槍は、一本ずつでなく同じ形ごとに一つの InstancedMesh でまとめて描く（描く回数を槍の数から形の数へ）。
//   元の槍の描き物は layers で画面から外すだけ（visible・材質は他の所が使うので触らない）。近くの兵・指物・馬は今まで通り
const farSp = new Map();
const farSpHid = new Set();
const farSpNow = new Set();
const COARSE = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
// 12/01 落ちない決まり（docs/status/ochinai_rule.md・tools/ochinai_guard.mjs の OCHINAI.hidHumans）：携帯は一般兵の人を池へ返すが、
//   池に入らない人（名のある将・侍大将など qualityKeeper）は隠れても u.human を持ったまま戦の終わりまで抱えていた。
//   iPhone 実機（11/30・12/01）で隠れた骨の人が 19 人を越えたのは落ちた戦だけ（本能寺 30・山崎 27・設楽原 23。落ちなかった 84 戦は 18 まで）。
//   携帯は池の外の隠れた人を数え、HID_TIGHT を越えたら一般の者・長く隠れた順に HID_TIGHT_TO まで返す（見えている人・本人には触らない。画質は同じ）
const HID_TIGHT = 16, HID_TIGHT_TO = 12, HUM_TIGHT = 34;
function evictHidden(army, player) {
  // 別の分割片付けが進む間は、全場面の同期巡回へ戻さない。
  // 候補の参照を抱えず、空いたコマで見え方と残す人数を調べ直す。
  if (F24EVICT && WORLD?.scene && disposeHumanRootsBusy()) {
    army._hiddenEvictPending = true;
    return;
  }
  army._hiddenEvictPending = false;
  if (MEM_TIGHT) {   // 携帯の一般兵は捨てずに貸出待ちへ返す（dropHuman）。ここは池の外の人だけ
    const hidT = []; let visN = 0;
    for (const u of army.units) if (u.human && !u.isPlayer) { if (u.human.root.visible) visN++; else if (!humanPool.has(u.human)) hidT.push(u); }   // 見える人は池の人も数える
    // 12/01 山崎（実機 587秒で落ちた・骨入りの人 42＝見える 26＋隠れた 16。隠れた 16 は皆、二百七十秒に討たれた名のある将の骸）：骨入りの人は合わせて HUM_TIGHT まで。
    //   見える人が多い時は隠れた人の枠を詰め、骸（生き返らない）から先に返す（見える人には触らない＝画質「高」は同じ）
    const lim = Math.min((window.__apx && window.__apx.hidtight) || HID_TIGHT, Math.max(4, ((window.__apx && window.__apx.humtight) || HUM_TIGHT) - visN));   // __apx.hidtight／humtight=人：実機で枠を試す
    if (hidT.length <= lim) return;
    const nm = (u) => (u.look && isNamed(u.look) ? 1 : 0);
    hidT.sort((a, b) => (a.alive ? 1 : 0) - (b.alive ? 1 : 0) || nm(a) - nm(b) || (a.human.hidAt || 0) - (b.human.hidAt || 0));   // 骸・名の無い者・長く隠れた順
    disposeHidden(army, hidT.slice(0, hidT.length - Math.min(lim, HID_TIGHT_TO, Math.max(2, lim - 4))));
    return;
  }
  const cap = memTight() ? ((window.__apx && window.__apx.evict) || 8) : COARSE ? 36 : 90;   // x_evictN：実機で隠れた人の枠を試す
  const hid = [];
  for (const u of army.units) if (u.human && !u.human.root.visible && !u.isPlayer && !(u.look && isNamed(u.look))) hid.push(u);
  // iPhone：隠れてすぐの人は捨てない（森部で捨てた人の 6 割が 10 秒の内に作り直され、作り直しのごみが WebContent を押していた。10/21）。
  //   長く隠れた順に捨て、隠れた人は合わせて 16 人まで。ほかは遠い順
  const tight = memTight(), now = performance.now(), keepMs = 12000, hardCap = (window.__apx && window.__apx.hid) || 16;   // x_hidN：実機で隠れた人の枠を試す
  let dropN = 0;
  if (tight) {
    hid.sort((a, b) => (a.human.hidAt || 0) - (b.human.hidAt || 0));   // 長く隠れた順
    while (dropN < hid.length && (hid.length - dropN > hardCap || now - (hid[dropN].human.hidAt || 0) > keepMs)) dropN++;
  } else if (hid.length > cap + ((window.__apx && window.__apx.evictslack) ?? 16)) {   // x_evictslack0：実機で切って比べる
    // 一人ずつ捨てると、そのたびに場面ぜんぶの素材を集め直して一コマ止まる（走って人を追い越すと毎秒起きた。Lancers 10/26）。
    //   十六人たまってからまとめて枠まで捨てる
    const d2 = (u) => (u.pos.x - player.pos.x) ** 2 + (u.pos.z - player.pos.z) ** 2;
    hid.sort((a, b) => d2(b) - d2(a));
    dropN = hid.length - cap;
  }
  if (!dropN) return;
  disposeHidden(army, hid.slice(0, dropN));
}
function disposeHidden(army, list) {
  // 捨てる人だけが持つ形・材質・絵（表情の材質・目と口の形・顔の絵など）は GPU から返す。ほかの人や場面がまだ使う物（共有の頭・胴丸・旗の絵）は残す。
  //   評価：geometries が 2 分で 630→830 と増え続けた（10/19 測る）。捨てた人の固有の形を返さないと、戦の間ずっと GPU に残る
  const drop = new Set(list);
  // 場面に残したまま走査すると、捨てる本人の素材まで「使用中」になる。
  // 指物を戻し、全員の根を外してから、残す素材を集める。
  for (const u of drop) {
    const h = u.human;
    dropHuman(u);
    h.mixer?.stopAllAction(); h.mixer?.uncacheRoot(h.model);
    h.root.parent?.remove(h.root);
  }
  // 重さ k06（12/12 F24・?f24evict=1）：ここの battleResources は場面を丸ごと辿り、k06 の描かずの一歩の山で一度 約 44ms（この箱）の止まりになっていた。
  //   根は上で場面から外したので、残す物の集めを disposeHumanRoots と同じ数コマに分けた片付け（disposeHumanRootsStart）へ渡す。
  //   残す物（場面・共有の原本と作り置き・今いる人の根・貸出待ちの人）と返す物の決まりは同じで、返すのが数コマ遅れるだけ（もう描かれていない物）。
  //   ほかの片付けの途中は evictHidden で待ち、空いたコマから分割する。既定は入（?f24evict=0 で前）
  if (F24EVICT && WORLD?.scene && !disposeHumanRootsBusy()) {
    const roots = [];
    for (const u of drop) { roots.push(u.human.root); releaseHumanBounds(u.human); u.human = null; }
    if (!disposeHumanRootsStart(roots, army)) disposeHumanRoots(roots, army, [...humanPool].map((h) => h.root));   // 始められない時は前と同じ一度に返す
    return;
  }
  // 今は誰も着ていない共有の原本・作り置きも、次に使えるよう残す。
  const resources = battleResources([sharedHumanResources(), humanResourceCaches(), crowdMats, WORLD?.scene,
    army.units.filter(u => u.human && !drop.has(u)).map(u => u.human.root), [...humanPool].map((h) => h.root)]);   // 貸出待ちの人（携帯の池）が使う物も残す
  for (const u of drop) {
    resources.add(u.human.root);
    releaseHumanBounds(u.human);
    u.human = null;
  }
  resources.dispose();
}

// K626（iPhone 16 Pro の実機：桶狭間・墨俣が戦の途中で落ちた）：携帯は隠れた人を捨てずに貸出待ちへ返すが、貸出の枠が埋まると一番古い人を返し、
//   その人だけが持つ形・材質・絵は戦の終わりまで片付けずに抱えていた（humans_runtime.js の evictedRoots。桶狭間200秒で生きている JS の一番 42MB）。
//   evictHidden と同じく、場面・今いる人・貸出待ちの人・共有の原本と作り置きが使う物を残して、返した人だけの物を GPU と記憶から返す
function disposeHumanRoots(roots, army, keepRoots = []) {
  if (!roots.length) return;
  const resources = battleResources([sharedHumanResources(), humanResourceCaches(), crowdMats, WORLD?.scene,
    army ? army.units.filter((u) => u.human).map((u) => u.human.root) : [], keepRoots]);
  for (const r of roots) resources.add(r);
  resources.dispose();
}

// 重さ d07・d15（12/04 F02・司令塔の割り振り）：上の disposeHumanRoots は「残す物」を知るために場面を丸ごと辿る（三方ヶ原 場面の物 6181＝一度に約 25ms・この箱）。
//   返した人が四人たまるたび（八秒に一度まで）にその一コマへまとめて乗り、引っかかりになっていた（天目山の描く画面 147コマで合わせて約 51ms）。
//   場面の辿りだけを数コマに分ける（一コマ EVICT_SLICE_MS まで・場面の直下の物を一つずつ）。最後のコマで、間に変わり得る物＝今いる人の根・貸出待ちの人・
//   共有の原本と作り置き・途中で場面に足された物、を一度に集め直してから、前と同じ決まり（残す物に無い物だけ返す）で返す。返す物と残す物は前と同じ。
//   戦の終わり・場面の替わりで途中の仕事は捨て、返す根は呼び手へ戻す（戦の終わりの片付けが拾う＝漏れは前と同じ）。?apx の oldevict で前の一度の形
const EVICT_SLICE_MS = 1.5;
const F15EVSL = typeof location === 'undefined' || !/[?&]f15evsl=0(&|$)/.test(location.search);   // 12/12 司令塔の判断で既定入り・?f15evsl=0 で前
// 12/12 F24：上の disposeHidden（隠れた人を返す）も同じ分けた片付けへ渡す。12/12 司令塔の許しで既定入り・?f24evict=0 で前の通り
const F24EVICT = typeof location === 'undefined' || !/[?&]f24evict=0(&|$)/.test(location.search);
// 12/09 F18（d15 の一番長いコマ・天目山 150〜166 秒の描く画面で上位）：上の最後のコマは、共有の原本と作り置きの表（人の形・材質の Map 二十あまり・
//   残す物 約 1700）を一度に辿り直していて、それだけで 約 6ms（この箱）＝最後のコマが 9〜10ms の山になっていた。共有の原本と作り置きの表も場面と同じく
//   数コマに分けて先に辿り、最後のコマでは表（Map）の中を一つずつ見て、まだ辿っていない物（間に足された物）だけを辿る（辿った物は seen で即戻る）。
//   今いる人の根・貸出待ちの人・途中で場面に足された物は今まで通り最後のコマで集め直す。返す物と残す物の決まりは前と同じ。?f18evict=0 で前の通り
const F18EVICT = typeof location === 'undefined' || !/[?&]f18evict=0(&|$)/.test(location.search);
const cacheTabs = () => { const T = humanResourceCaches(); T.push(crowdMats); return T; };
let evictJob = null;
// 重さ d15・k06（12/12 F24・?f24seen=1）：上の片付けの「辿った物」（seen）は一度に 4万余り（天目山 91秒：場面の物 9,943・userData の表 15,021・配列 13,848）。
//   毎回新しい Set に入れ、数コマ生き延びてから捨てるので古い世代のごみになり、大きなごみ集めの一番の元だった（ALLOC＋MAJOR で 20秒に約17MB）。
//   場面の動かない物（地面・木・陣・兵の入れ物）は毎回同じ物なので、戦の間ずっと持つ WeakMap に「何回目の片付けで辿ったか」を書き、
//   同じ物は数を書き換えるだけにする（新しい入れ物を作らない・捨てた物は WeakMap なので一緒に消える）。辿る順・辿る物・残す物・返す物は前と同じ。既定は入（?f24seen=0 で前）
const F24SEEN = typeof location === 'undefined' || !/[?&]f24seen=0(&|$)/.test(location.search);   // 12/12 司令塔の許しで既定入り・?f24seen=0 で前の通り
const SEEN_W = new WeakMap(); let seenEpoch = 0;
function epochSeen() {
  const E = ++seenEpoch;
  return { has: (o) => SEEN_W.get(o) === E, add: (o) => { SEEN_W.set(o, E); }, delete: (o) => { SEEN_W.delete(o); } };
}
function disposeHumanRootsStart(roots, army) {
  const scene = WORLD?.scene;
  if (!roots.length || evictJob || !scene) return false;
  const seen = F24SEEN ? epochSeen() : new Set();
  // 人の根は最後のコマで集め直すので、分けて辿る間は入らない（二度辿らない）
  if (army) for (const u of army.units) if (u.human) seen.add(u.human.root);
  const list = scene.children.slice();
  if (F18EVICT) { for (const r of sharedHumanResources()) list.push(r); for (const T of cacheTabs()) { if (T instanceof Map) for (const [k, v] of T) list.push(k, v); else for (const v of T) list.push(v); } }
  evictJob = { roots, scene, keep: new Set(), seen, list, had: new Set(scene.children), i: -1, f18: F18EVICT };
  return true;
}
// 一コマぶん進める。済んだコマで true（返した）。途中は false。場面が替わっていたら仕事を捨てて根を返す（null でなく配列）
function disposeHumanRootsStep(army, keepRoots) {
  const J = evictJob;
  if (!J) return false;
  if (J.scene !== WORLD?.scene) { evictJob = null; return J.roots; }
  const t0 = performance.now();
  if (J.i < 0) {
    for (const k of ['background', 'environment', 'userData', 'geometry', 'material', 'customDepthMaterial', 'customDistanceMaterial', 'skeleton']) collectInto(J.scene[k], J.keep, J.seen);
    J.seen.add(J.scene); J.i = 0;
  }
  while (J.i < J.list.length) {
    const o = J.list[J.i++];
    // 12/12 F15（d15 天目山 308秒の 112.7ms のコマ：この辿りが標本 102＝約 38ms）：刻み（1.5ms）は list の一つごとにしか見ないので、子の多い場面の物一つを
    //   一コマで辿り切っていた。子の多い Object3D は自分の欄（形・材質・userData ほか）だけ辿り、子は list の後ろへ積んで次の刻みへ回す。
    //   辿る物の全部・残す物（keep）・返す物は同じ（辿る順が変わるだけ。seen で二度辿らない）。既定入り（?f15evsl=0 で前）
    if (F15EVSL && o && o.isObject3D && o.children.length > 4 && !J.seen.has(o)) {
      J.seen.add(o);
      if (o.isInstancedMesh || o.isBatchedMesh) J.keep.add(o);
      for (const k of ['geometry', 'material', 'customDepthMaterial', 'customDistanceMaterial', 'skeleton', 'background', 'environment', 'userData']) { if (k === 'geometry' && o.isBatchedMesh) continue; collectInto(o[k], J.keep, J.seen); }
      collectInto(o.shadow?.map, J.keep, J.seen); collectInto(o.shadow?.mapPass, J.keep, J.seen);
      for (const ch of o.children) J.list.push(ch);
    } else collectInto(o, J.keep, J.seen);
    if (performance.now() - t0 > EVICT_SLICE_MS) return false;
  }
  // 最後：間に変わり得る物を一度に集め直す（途中で場面に足された物も）
  evictJob = null;
  const tF = performance.now();
  const added = []; for (const c of J.scene.children) if (!J.had.has(c)) added.push(c);
  let shared;
  if (J.f18) {
    // 共有の原本（毎回作り直す入れ物もある）と表の中の、まだ辿っていない物だけを辿る（辿った物は seen で即戻る）
    collectInto(sharedHumanResources(), J.keep, J.seen);
    for (const T of cacheTabs()) { if (T instanceof Map) { for (const [k, v] of T) { collectInto(k, J.keep, J.seen); collectInto(v, J.keep, J.seen); } } else for (const v of T) collectInto(v, J.keep, J.seen); }
    shared = [army ? army.units.filter((u) => u.human).map((u) => u.human.root) : [], keepRoots || [], added];
  } else shared = [sharedHumanResources(), humanResourceCaches(), crowdMats,
    army ? army.units.filter((u) => u.human).map((u) => u.human.root) : [], keepRoots || [], added];
  const K = J.f18 && globalThis.__f18evCheck;
  if (K) { const full = new Set(); collectInto([sharedHumanResources(), humanResourceCaches(), crowdMats, ...shared, army ? army.units.filter((u) => u.human).map((u) => u.human.root) : []], full); for (const r of J.keep) full.add(r);
    const mine = new Set(J.keep); collectInto(shared, mine); const found = new Set(); collectInto(J.roots, found);
    K.runs++; for (const r of found) { const a = !full.has(r), b = !mine.has(r); if (a) K.drop++; if (a !== b) K.diff++; } }
  const resources = battleResources(shared, null, J.keep);
  for (const r of J.roots) resources.add(r);
  resources.dispose();
  if (globalThis.__f18evT) globalThis.__f18evT.push(+(performance.now() - tF).toFixed(2));   // 確かめ用：最後のコマの ms
  return true;
}
// 戦の終わり：途中の仕事を捨て、返すはずだった根を呼び手へ戻す
function disposeHumanRootsAbort() { const J = evictJob; evictJob = null; return J ? J.roots : []; }
function disposeHumanRootsBusy() { return !!evictJob; }

export { disposeHumanRootsStart, disposeHumanRootsStep, disposeHumanRootsAbort, disposeHumanRootsBusy };
export { disposeHumanRoots, humanSelection, humanTurn, noopChange, dropHuman, sharedHumanResources, humanCaches, carryFlag, nearFlagMat, skipHiddenMW, tipMW, _pv, _fr, _sph, farSp, farSpHid, farSpNow, COARSE, evictHidden };
