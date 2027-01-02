// 人の処理：組み立てと表示の切り替え。外部向けの入口は humans.js。
import { F84EXIT } from './f84_leak.js';
import { F63ONCE, ONCE } from './mat_mul.js';   // 12/25 F63 ?f63once
import { visRun } from './f12_rng.js';
import { humanOf } from './unit_shape.js';
const K1305H = typeof location === 'undefined' || !/[?&]k1305=0\b/.test(location.search);   // K1289・K1305：指を骨の戻しから外す
import { F15SPILL } from './f15_spill.js';
import { shadowListOf } from './unit_shadow_list.js';
import { MHHAND, handGeo } from './humans_hands.js';
import { FLAG_AGE } from './units_flags.js';
// 布の古び：籠城・対陣の長さから（三木 二年・有岡 一年・鳥取 四月・石山 十年の対陣・長島 三度目・小谷 三年・小田原 三月・忍 一月余・
//   岩村 半年・大坂冬の陣の真田丸と木津川口・伏見 十三日・夏の陣）。値は見た目の目安
const FLAG_AGE_OFF = typeof location !== 'undefined' && /[?&]flagage=0/.test(location.search);
const FLAG_AGE_BY = { miki: 1, arioka: 0.9, tottori: 0.9, tennoji: 0.85, nagashima: 0.8, odani: 0.7, t12_odawara: 0.8, t10_oshi: 0.6,
  iwamura: 0.7, k11_sanadamaru: 0.6, x15_sanada: 0.6, k08_osaka_kizu: 0.5, k01_fushimi: 0.55, shigisan: 0.45, k15_tennoji_okayama: 0.45,
  k13_domyoji: 0.4, k14_yao_wakae: 0.4, saika: 0.4, takato: 0.35 };
import * as THREE from 'three';
import { GRIME, bodyMaterial, fpArmMat, CLOTH_W } from './humans_materials.js';
import { WIND_STATE, WET, ARMY_P, ARMY_REAL_P, ARMY_REAL_R } from './world.js';
import { realOccUpdate } from './world_army_shader.js';
const K1392 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1392') : /[?&]k1392=0/.test(location.search));
import { REAL_PTS, MID_NEAR, LIGHT_HIDE_R } from './world_army_shader.js';
import { F66_UMA } from './f66_std.js';
import { HUM, SRC, HEAD, isNamed, isSohei, humanLook, preparationFrame, qualityKeeper, skinOpponent, humanPool, humanBuilding, SKIN_MAX, HSTAT, fits, attachBody, humanPoolKey, pinHumanGeometries, ALLB, restMatrix, XB, humanInv, memTight, borrowHuman, shapesReady, realNear, kusaPlates, SKIN_OUT, HUM_Q, HUM_T, SKIN_IN, v0, MIDDLE_MAX } from './humans_shared.js';
import { _sph, _fr, COARSE, skipHiddenMW, tipMW, noopChange, carryFlag, dropHuman, humanSelection, humanCaches, farSpHid, farSp, farSpNow, evictHidden, humanTurn, _pv, disposeHumanRoots, disposeHumanRootsStart, disposeHumanRootsStep, disposeHumanRootsAbort, disposeHumanRootsBusy } from './humans_lifecycle.js';
import { preStep, PRE_SKIP, preparationUnits, DM_KEEP, GS_KEEP, shareHumanSkeleton, cacheHumanSkeleton, crowdGeometry, humanGeoMaps, clearHumanGeoMaps } from './humans_crowd_geometry.js';
import { UNIT_MAT, lookParts, lookPartsLazy, GENERALS, DEATH_END, shadowWorth } from './units.js';
import { unitMatPBR } from './units_model.js';
import { headMaterialSteps, headMats, headMaterial, faceStyle, finishFaceCopies, COMPILE, faceStyles, faceRenderer } from './humans_face_materials.js';
import { S, MEM_TIGHT, CPU_LEAN } from './settings.js';
import { TIER, MEM_BUDGET } from './device_tier.js';
import { nearArmorParts, naginata, layParts, splitKusazuri, CREST_OFF, crestOnly, NAMED_KEEP, soldierTint, soheiKato } from './humans_dress.js';
import { kibaFar } from './k697_kiba_far.js';
import { horseVatFrame } from './horse_vat.js';
import { K697, K697S, K697_ON, K744S, k697SOdo, loadK697, loadK697S, k697Want, k697SWant, k697EscSam, k697Zukin, k697Tokichi, dressK697, k697HelmBox, k697HelmIdx, k697HelmSamp, K697Z, K697ZW, k697ZWant, k697ZKind, k1537Tint, k697ZWoman, k697Tachi, k697Sohei, K697T, loadK697T, K0101Y, K1538, K1538HD, K0102KM, K1538_HO, loadK697Z, loadK697ZW, K697R, loadK697R, k697Ranmaru, K1474R, k697HeadBox } from './k697_body.js';
import { K1836_KAMI } from './k1836_kami.js';
const K0102SO = typeof location === 'undefined' || !/[?&]k0102so=0(&|$)/.test(location.search || ''), K0102SO_ODOSHI = [0x2f3f66, 0x55643a, 0x6a2f26];   // 僧兵の腹巻の威：紺・萌黄・赤（沈めた色）
const K1538DOU = K1538 && typeof location !== 'undefined' && /[?&]k1538dou=1(&|$)/.test(location.search || '');   // 12/30 腹巻だけの胴は肌色の小袖に胸当てだけに見えるので既定にしない
import { K705, K705_ON, loadK705, k705Want, dressK705, k705SamSpec, k7AshiSpec, b3Tachi } from './k705_bushou.js';
import { b3After } from './busho3d.js';
import { K7_ON, k7Kind, k7Ready } from './kacchu2.js';   // kacchu7（12/03）：七種類の手本の形
import { f95Want, f95Unit, f95Look, F95HAORI } from './f95_hero.js';
import { f95HaoriDress } from './f95_haori.js';
import { F95ERI } from './f95_hero.js';
import { f95EriDress } from './f95_eri.js';   // K1226d 本人も兵と同じ 3D の形（?f95hero=1）
import { k718Face } from './k718_face.js';
import { kaoWrap, kaoWrapK7 } from './k705_kao.js';
import { kaoZa } from './k1204_kao.js';   // 1.11「平たい顔」：小袖姿の名のある男の顔
import { nenreiHuman } from './kao_nenrei.js';   // K1532 顔を年齢で分ける（?kaonen=1）
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { fingersWant, domaruFingersSteps, DOMARU, wantsDomaru, KABUTO, dressDomaru, dressKabuto, crowdDomaru, monDecal, KB, dressMenpo, loading, loadHumans, dmLoading, loadDomaru, kbLoading, loadKabuto } from './humans_armor.js';
import { namedKacchu } from './named_kacchu.js';
import { GUSOKU, loadGusoku, wantsGusoku, dressGusoku } from './gusoku_scan.js';
// 本人の徒士・侍の段（本物の胴を着て、9/29 の侍大将の姿でない時）は具足のスキャン
const heroGusoku = (L, u) => GUSOKU.on && GUSOKU.ready && !!u?.isPlayer && !!L?.real && !L.hero9 && !L.kosode && !L.nanban;
import { coveredBodyGeo, bodyLod, BSPH, lodGeo, bodyLoGeo } from './humans_lod.js';
import { humanMotionBones, bindHumanBounds, releaseHumanBounds } from './humans_bounds.js';
import { detachBones } from './humans_bones.js';
const BONE_TREE = (() => { try { return /[?&]bonetree=1/.test(location.search); } catch (e) { return false; } })();
import { restInverse, gripPose, humans, humanWanted, humanCandidates, humanNear, humanUnitRefs, humanUnitStates, humanCandidatePool, humanNearPool, resetCrowdSweep, sweepCrowdGeos, humanQualityValues, humanQuality } from './humans_combat.js';
import { nanbanMaterial } from './units_model.js';
import { faceShapeKey, scanMenpo, scanFace0 } from './humans_face.js';
import { nearCrowdMat, crowdMats, CROWD_DETAIL_NEAR, CROWD_DETAIL_MAX } from './humans_crowd.js';
import { driveHuman } from './humans_animate.js';
import { syncArmorWear } from './armor_wear.js';
import { ARMY, setHumanArmy, setHumanWorld } from './humans_context.js';
import { EFUDA, efudaWants, efudaKeyState, efudaBake, efudaSet, efudaUpdate, efudaDispose, efudaFrameStart, efudaKeyOf, efudaBakeLight } from './efuda.js';
import { horsesOn, detachReal, horseWanted, horseCandidates, updateHorses } from './humans_horses.js';
import { HR } from './humans_horse_model.js';
import { placeHorseExtras } from './humans_horse_animate.js';
import { ropeFrameStart, rankHorseEyes } from './humans_horse_tack.js';
import { combatThinking, thinkingPhase } from './army_budget.js';
import { flag1227 } from './motion1227.js';
import { VAT, vatSelect, vatOverflow, vatCan, vatCanNear, vatPending, vatRigStep } from './crowd_vat.js';
import { FLAT } from './flat_rule.js';
import { nearSurfaceMaterial, nearSurfaceBlood } from './humans_near_surface.js';
import { uttaSpot } from './k1889_utta.js';
// K1345（12/23 kaito「のっぺらぼう」・騎馬の上）：名の無い騎馬武者（kacchu2 の騎馬の形）は顔の包み（k705_kao.js kaoWrapK7）を通らず、顔の升が素のまま＝目鼻の陰の無い顔だった。
//   徒歩の侍と同じ足軽大将の形（kacchu7 taisho）に乗せ、同じ顔の包みを通す（乗り方は今の骨の曲げのまま）。?k1345kiba=0 で前
export const K1345KIBA = typeof location === 'undefined' || !/[?&]k1345kiba=0(&|$)/.test(location.search);
const AAA41 = typeof location === 'undefined' || !/[?&]aaa41=0/.test(location.search);   // motion_aaa 41 足合わせの枠の出入りを滑らかに（下の groundFeet・humans_motion footPlant の重み）。?aaa41=0 で前
const K744M = typeof location === 'undefined' || !/[?&]k744m=0/.test(location.search);   // K744 面頬を K705 の体へ（下の dressK705 の後）。?k744m=0 で前
// 12/12 クラウドわ（K365 重さ・全戦）：選んだ兵の Map（humanWanted）を毎コマ六回 for (const [u, c] of want) で回し、一組ごとに [u, c] の配列を作り捨てていた（関ヶ原 iPhone 横の真似で一歩 25KB）。
//   毎コマ一度、Map の順のまま二つの並び（WANT_U・WANT_C）へ写し（forEach は組を作らない）、下の六つの輪は添え字で回す。回す順・中身は同じ。?k1212wl=0 で前
const K1212WL = typeof location === 'undefined' || !/[?&]k1212wl=0\b/.test(location.search);
const WANT_U = [], WANT_C = [];
(globalThis.__f56leakHooks ||= []).push(() => { WANT_U.length = WANT_C.length = 0; });   // 12/19 F56（?f56leak=1 の時だけ呼ばれる）：戦を出た後に前の戦の兵を掴まない
function wantPush(c, u) { WANT_U.push(u); WANT_C.push(c); }
if (typeof window !== 'undefined') window.__f63want = () => WANT_U.length;   // 確かめ用
// 携帯で細かい姿にする名のある将の数（本人・交戦相手の外。K564 手取川 11/21）
const NAMED_FINE_MAX = 6, namedRank = [];
// 11/21 K564：Math.hypot は平方根の十倍遅い（箕作で一更新に三万五千回）。よく通る所は二つの数の平方根で同じ距離を出す
const hyp2 = (a, b) => Math.sqrt(a * a + b * b);
// 携帯（iPhone・iPad）は画面の外の一般兵へ骨の人を作らない（弱い端末と同じ。見える兵には効かない。10/30 実機の落ち）
const OFFCULL = typeof location !== 'undefined' && (/[?&]offcull=1/.test(location.search) || !/[?&]offcull=0/.test(location.search) && (MEM_TIGHT || typeof navigator !== 'undefined' && (/iPad/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)));
// 端末の熱の段（main.js の熱の見張りが書く。2＝かなり熱い）
const K622_OLD = typeof location !== 'undefined' && /[?&]k622old/.test(location.search);   // 測り：骨の枠の割り当てを前の形で
const HOT = () => (window.__heatBackgroundLevel || 0) >= 2;

let faceWarmUnits = null;
// 手の材質：MakeHuman の肌の写真（明るい肌）を、顔と同じ日焼けの色へ。肌の中へ回る赤い光、戦が進むほどの汚れ、濡れ
// 籠手を着けた手は、手の甲に手甲（漆か鉄の板）を塗り、板の厚みだけ盛り上げる（kote：右 1・左 2）
const FAR_TIGHT = (d) => MEM_TIGHT && d > 60 && !window.__apx?.noheat3;
function handMat(L, kote = 0) {
  const T = L.tier || 0, tkc = T >= 2 || T === 0 ? (L.armor || 0x1c1a1a) : 0x2e3236;
  // 本人の手（11/2 kaito_play E「手の橙が強い」）：日に焼けて土に汚れた手は、黄みの茶で彩度が低い。橙の色みと肌の中の赤い光を弱める
  const pl = L.face === 'player';
  const key = (L.skin || 0xb58c68) + '|' + kote + '|' + tkc + (pl ? '|pl' : '');
  if (MHHAND.mats.has(key)) return MHHAND.mats.get(key);
  const tkOn = new THREE.Vector2(kote & 1 ? 1 : 0, kote & 2 ? 1 : 0), tkCol = new THREE.Color(tkc).multiplyScalar(0.85);
  const sk = new THREE.Color(L.skin || 0xb58c68).getHSL({});
  const tn = new THREE.Color().setHSL(pl ? 0.075 : 0.07, pl ? 0.2 : 0.34, (pl ? 0.46 : 0.5) + (sk.l - 0.4) * 0.6);
  const tint = new THREE.Color().setRGB((122 + tn.r * 108) / 255 * 0.8, (122 + tn.g * 112) / 255 * 0.74, (112 + tn.b * 104) / 255 * 0.68, THREE.SRGBColorSpace);
  // 両面：籠手を隠した時に手首の切り口から中が抜けて見えないよう
  const m = new THREE.MeshStandardMaterial({ map: MHHAND.tex, color: tint, roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGrime = GRIME; sh.uniforms.uWet = WET; sh.uniforms.uTkOn = { value: tkOn }; sh.uniforms.uTkCol = { value: tkCol }; sh.uniforms.uTkH = { value: 0.0035 * (MHHAND.unit || 100) };
    sh.vertexShader = 'attribute vec2 tk;\nuniform vec2 uTkOn;\nuniform float uTkH;\nvarying float vTk;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vTk = tk.x * (tk.y < 0.5 ? uTkOn.x : uTkOn.y);\n transformed += objectNormal * uTkH * smoothstep(0.3, 0.6, vTk);');
    sh.fragmentShader = 'uniform float uGrime, uWet;\nuniform vec3 uTkCol;\nvarying float vTk;\nfloat tkK;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.1)) * 1.08 * (1.0 - uGrime * 0.16 - uWet * 0.08);\n' + (pl ? ' diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), diffuseColor.rgb, 0.72) * vec3(0.97, 0.97, 1.02);\n' : '') + ' tkK = smoothstep(0.3, 0.6, vTk);\n diffuseColor.rgb = mix(diffuseColor.rgb, uTkCol * (0.85 + 0.3 * diffuseColor.g), tkK);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix((0.7 + (1.0 - diffuseColor.g) * 0.12) * (1.0 - 0.18 * uWet), 0.38 * (1.0 - 0.32 * uWet), tkK);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.10, 0.04, 0.025) * ${pl ? '0.4' : '1.0'} * (1.0 - nv) * (1.0 - tkK);
          reflectedLight.directDiffuse *= mix(vec3(1.0, 0.94, 0.9) + vec3(0.12, 0.03, 0.0) * ${pl ? '0.35' : '1.0'} * (1.0 - nv), vec3(1.0), tkK); }`);
  };
  m.customProgramCacheKey = () => 'mhhand' + (pl ? '-pl' : '');
  MHHAND.mats.set(key, m);
  return m;
}
// 本人の体に写実の手を付ける（体の手は描かない材質にする）
function attachHands(h, L) {
  if (!MHHAND || !h.body || !h.body.parent) { HUM.handErr = MHHAND ? "体が無い" : "手を読めていない"; return false; }
  const geo = handGeo(); if (!geo) return false;
  const bones = MHHAND.names.map((n) => h.bones[n]);
  if (bones.some((b) => !b)) return false;
  // 籠手の有る側（前腕の籠手の部品が有る側）の手の甲に手甲
  const m = new THREE.SkinnedMesh(geo, handMat(L, (h.parts.foreP ? 1 : 0) | (h.parts.foreN ? 2 : 0)));
  m.bind(new THREE.Skeleton(bones, MHHAND.inv), h.body.bindMatrix);
  m.position.copy(h.body.position); m.quaternion.copy(h.body.quaternion); m.scale.copy(h.body.scale);
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  h.body.parent.add(m);
  h.hands = m;
  return true;
}
// 前もって作る：これから人にする兵の部品の形と束ねた形を、一段ずつ作っておく（形は姿ごとに共有の置き場へ入る。支度の札の間に prefetchHumanShapes から）。
//   一人を作るコマに、部品の形づくり（一人 5ms 前後・携帯ではその数倍）が重ならない。材質・骨・顔は作らない
// K582②（12/06 iMac k744-mure）：VAT に乗れない兵（武将・騎馬・旗持ち・名のある者）は霧の手前（FLAT.far）まで骨の人になる（下の選びの needReal）。
//   前は携帯の先作りが SKIN_OUT+10（27m）までで、27〜92m で人になる武将の具足の形（namedArmorGeometry）が人を作るコマに一回 100〜200ms 掛かった。
//   その帯の VAT に乗れない兵も先作りの候補にする（形は作るだけで見た目は同じ）。?k582far=0 で前
const K582FAR = typeof location === 'undefined' || !/[?&]k582far=0(&|$)/.test(location.search);
function prefetchLook(units, cx, cz, reach) {
  if (!SRC) return;
  // 人の枠の少し外（reach）までで、まだ人でない一番近い者を選ぶ（近づけば次に人になる者）
  // 部品の形（一段目）を先に皆へ。束ねた形（二・三段目）はその後
  let u = null, best = Infinity;
  const r2 = reach * reach, farR = K582FAR && FLAT.on && !globalThis.__k582farOff ? FLAT.far + 10 : 0, f2 = farR * farR;
  for (const o of units) {
    if (o.human || o.isPlayer || !o.look || o.gone || !o.mesh || o.type === 'dummy') continue;
    const st = o._hpreLook === o.look ? o._hpre : 0;
    if (st >= 3) continue;
    const d2 = (o.pos.x - cx) ** 2 + (o.pos.z - cz) ** 2;
    if (!o.alive && d2 > HUM.dead * HUM.dead) continue;
    if (d2 >= r2 && (d2 >= f2 || !o.alive || vatCanNear(o))) continue;
    // 人にする順（humansStep の pr）に合わせ、画面の中の者を先に
    _sph.center.set(o.pos.x, o.pos.y + 1.2, o.pos.z);
    const sc = st * 1e6 + Math.sqrt(d2) + (_fr.intersectsSphere(_sph) ? 0 : 30);
    if (sc < best) { best = sc; u = o; }
  }
  if (u) { const t = performance.now(); preStep(u, Math.min(3, creationLeft)); creationLeft -= performance.now() - t; }
}
// 支度の札を見せている間に、兵の顔の絵（顔の型ごとに一枚。十二通りと僧）を前もって描く（指の端末用）。
//   戦の途中で近くへ来た兵の顔を初めて描くコマが重くならないよう（一枚 512 四方を CPU で描く。混んだ携帯で数十 ms）。近い兵の型から
async function prefetchFaces(rt, camera, ms = 1500, current = () => true) {
  if (!HUM.on || !HUM.ready || !SRC || !HEAD || !rt?.army) return 0;
  const t0 = performance.now(), cx = camera.position.x, cz = camera.position.z;
  let list = preparationUnits(rt, camera);
  if (COARSE) list = list.slice(0, 24);
  list = list.filter(u => !u.isPlayer);
  const d2 = (u) => (u.pos.x - cx) ** 2 + (u.pos.z - cz) ** 2;
  // 兵の型を先に（皆が使う）、次に名のある武将を近い順に全員（一枚 1024 四方で重い）
  list.sort((a, b) => (isNamed(a.look) - isNamed(b.look)) || (d2(a) - d2(b)));
  const seen = new Set();
  let n = 0;
  for (const u of list) {
    if (performance.now() - t0 >= ms || !current()) break;
    const L0 = u.look, nm = isNamed(L0);
    const sk = nm ? L0.face : 'c' + ((L0.face | 0) % 12) + '|' + (L0.skin || 0) + (isSohei(L0) ? '|m' : '');
    if (seen.has(sk)) continue;
    seen.add(sk);
    try {
      const P = F21LAZY ? lookPartsLazy(humanLook(L0)) : lookParts(humanLook(L0)), L = P.look;
      if (nm) {
        if (headMats.has(L.face)) continue;
        headMaterial(L.face, L, faceStyle(L.face, P.F));
      } else {
        headMaterial('c' + (((L.nearFace ?? L.face) | 0) % 12) + '|' + (L.skin || 0) + (L.monk ? '|m' : ''), L, faceStyle('c' + (((L.nearFace ?? L.face) | 0) % 12), P.F));
      }
      n++;
    } catch (e) { /* 描けなくても、近くへ来た時に描く */ }
    await finishFaceCopies(() => current() && performance.now() - t0 < ms);
    await preparationFrame();
  }
  faceWarmUnits = null;
  return n;
}
// 貸出の枠が埋まっていても、借り手のいない人（別の姿・名の兵の物）を一人返して枠を空ける。
//   返さないと、名のある侍・旗持ちなど VAT に乗らない兵が人になれず、formGuard に隠されたまま透明の敵になった（1.6.3 レビュー・桶狭間で8人）
const evictedRoots = [];
let evictFlushAt = 0;
// 11/24 K643（iPhone の桶狭間の落ち＝WebContent が記憶の上限 2GB）：枠が埋まった後、近くへ来る兵ごとに古い人を返して新しい人を作り続けていた
//   （桶狭間は570秒に251人・墨俣は870秒に27人。一人作るたびに形・絵の大きな配列を作って捨て、iPhone の WebKit では片付けが追いつかず WebContent が伸び続けた）。
//   VAT の立体で描ける兵（名の無い徒の兵）のための入れ替えは EVICT_GAP 秒に一度まで。待つ間は今までの「枠が埋まった時」と同じく VAT の立体で描く。
//   本人の相手・VAT に乗れない兵（名のある者・騎馬・旗持ち）は待たせない。__apx.evictgap=秒 で試せる（0 で前の通り）
const EVICT_GAP = 8;
const K1216EV = typeof location === 'undefined' || !/[?&]k1216ev=0(&|$)/.test(location.search);
// evictPlayer は WeakRef で持つ（11/24 K643 城下⇄合戦：強く持つと、戦や城下を出た後も前の本人→Player→Battle（城下なら町の全部・Object3D 約750）が
//   次の場面の updateHumans まで残り、次の戦の読み込みと重なっていた）
let evictMakeAt = -1e9, evictPlayer = null;
function evictIdlePooled(u) {
  const gap = (typeof window !== 'undefined' && window.__apx && window.__apx.evictgap != null) ? +window.__apx.evictgap : EVICT_GAP;
  const f78uma = F66_UMA && !!u && !u.mounted && !!(u.wpn && u.wpn.userData && u.wpn.userData.standard);   // 12/23 F78（?f66uma）：手持ちの馬印の持ち手は相手と同じく待たせない（下の割り振りで 14m 内だけ先頭に来る）
  if (u && gap > 0 && !u.isPlayer && !f78uma && performance.now() - evictMakeAt < gap * 1000 && !skinOpponent(evictPlayer && evictPlayer.deref(), u) && vatCanNear(u)) { HSTAT.evictWait = (HSTAT.evictWait || 0) + 1; return false; }
  let old = null;
  for (const h of humanPool) if (!h.leased && (!old || (h.hidAt || 0) < (old.hidAt || 0))) old = h;
  if (!old) return false;
  // 12/16 クラウドか（重さ・落ち・桶狭間 okehazama）：VAT に乗れない騎馬の侍・騎馬武者（約14騎）は上の八秒の間を通らず、選びの境で出入りするたびに
  //   互いの人を返しては作り直していた（60〜90秒で 83〜130 回・一騎が三秒ごとに作り直し・骨入りの写しと AnimationMixer を毎回作り捨て）。
  //   返す人が隠れて八秒（EVICT_GAP）たっていなければ返さず（60〜90秒 130→15 回・近い騎馬の軽い姿の割合は 39→37% で変わらず）、このコマは今までの「枠が埋まった時」と同じ軽い部品の姿で待たせる（本人と本人の相手は待たせない）。?k1216ev=0 で前
  if (u && K1216EV && !u.isPlayer && !f78uma && performance.now() - (old.hidAt || 0) < (window.__apx?.evrec ?? EVICT_GAP * 1000) && !skinOpponent(evictPlayer && evictPlayer.deref(), u)) { HSTAT.evictRecent = (HSTAT.evictRecent || 0) + 1; return false; }
  old.root.parent?.remove(old.root);
  VAT.hooks.release(old);
  // 手放した人の形は、使われなくなれば GPU から返してよい（gpu_gc.js）。戦の終わりに残りを片付ける
  old.root.traverse((o) => { if (o.geometry) o.geometry.userData.humanPooled = false; });
  if (old.cg) for (const g of old.cg) g.userData.humanPooled = false;
  evictedRoots.push(old.root);
  // K626：返した人が四人たまったら（八秒に一度まで）、その人たちだけの形・材質・絵を戦の途中で片付ける（戦の終わりまで抱えない）
  if (evictedRoots.length >= 4 && performance.now() - evictFlushAt > 8000 && !window.__apx?.noevictflush && !disposeHumanRootsBusy()) {
    evictFlushAt = performance.now();
    // 重さ（12/04 F02）：場面の辿りを数コマに分ける（humans_lifecycle.js disposeHumanRootsStart／Step。updateHumans が毎コマ進める）。?apx の oldevict で前の一度の形
    if (window.__apx?.oldevict) { try { disposeHumanRoots(evictedRoots.splice(0), ARMY, [...humanPool].map((h) => h.root)); HSTAT.evictFlush = (HSTAT.evictFlush || 0) + 1; } catch (e) { console.warn('返した人の片付け', e); } }
    else { const rs = evictedRoots.splice(0); if (!disposeHumanRootsStart(rs, ARMY)) evictedRoots.push(...rs); }
  }
  HSTAT.evictIdle = (HSTAT.evictIdle || 0) + 1;
  if (u) evictMakeAt = performance.now();
  return true;
}
// F21（12/11・重さ k06「useHuman の山」）：一度見えた兵を formGuard がその場で丸ごと作る道（showHuman → makeHuman・一コマ二人まで）が一コマ 18〜32ms の山だった。
//   作りの半分は姿に関わらない所（骨入りの原本の写し skClone・骨の拾い・動きの束ね AnimationMixer と三つの動き）なので、人を作らない静かなコマに
//   二人ぶんだけ先に済ませて置き（素の人）、作る時はそれを使う。出来る人・骨・動きは同じ（?apx の f21blankchk で、使う時に前の道の束ねと突き合わせる）。?f21blank=0 で前
// 12/26 F72（?f72pre=1・既定は切）：k06 の 182 秒、焼きの作り物の人（crowd_vat の rigHuman）の組み立ての最後の一コマが 46〜49ms（体の粗い形 bodyLoGeo 二つで 35ms）。
//   粗い形二つを、その前のコマ二つに一つずつ分けて先に作る（同じ形・同じ順。bodyLod は控えから読む）。作る間の乱数（形の uuid）は別の乱数で引いて数を覚え、
//   bodyLod を呼ぶ所で戦の乱数を同じ数だけ進める（F53 warmFlagTex と同じ手）＝戦の乱数の並びは前と同じ
const F72PRE0 = typeof location !== 'undefined' && /[?&]f72pre=1(&|$)/.test(location.search);
let f72px = 0x72f1;
function f72iso(f) { let c = 0; const R0 = Math.random; Math.random = () => { c++; return (f72px = (Math.imul(f72px, 1103515245) + 12345) >>> 0) / 4294967296; }; try { f(); } finally { Math.random = R0; } return c; }
const f72adv = (c) => { for (let i = 0; i < c; i++) Math.random(); const S72 = (globalThis.__f72pre = globalThis.__f72pre || { n: 0, rig: 0, c: 0 }); S72.crowd = (S72.crowd || 0) + 1; S72.c += c; };
// 12/26 F72 ?f72pre：dressCrowd の一コマ（具足の部品 nearArmorParts・束の形三つ crowdGeometry）を、その前のコマ四つに一つずつ分けて先に作る。
//   作った物は控え（P・形の置き場・束の形の表）に残り、dressCrowd はそれを読む。作る間の乱数は別に引いて数を覚え、dressCrowd の前に戦の乱数を同じ数だけ進める
function* f72preCrowd(PP, L, only, look) {
  let c = 0, pause;
  c += f72iso(() => PP()); pause = performance.now(); yield; f72w(pause);
  c += f72iso(() => crowdGeometry(PP(), L, only)); pause = performance.now(); yield; f72w(pause);
  c += f72iso(() => crowdGeometry(lookParts(look, false), L, only)); pause = performance.now(); yield; f72w(pause);
  c += f72iso(() => { const Plo = lookParts(look, false); crowdGeometry(Plo, Plo.look, null, true, true); }); pause = performance.now(); yield; f72w(pause);
  return c;
}
let f72waited = 0; const f72w = (p) => { f72waited += performance.now() - p; };
function f72preLo(g, frac) { let c = 0; const R0 = Math.random; Math.random = () => { c++; return (f72px = (Math.imul(f72px, 1103515245) + 12345) >>> 0) / 4294967296; }; try { bodyLoGeo(g, frac); } finally { Math.random = R0; } return c; }
const F21LAZY = typeof location === 'undefined' || !/[?&]f21lazy=0(&|$)/.test(location.search);
const F51LEAK = typeof location !== 'undefined' && !/[?&]f51leak=0(&|$)/.test(location.search);   // 12/23 F51：戦を出る時に動いている骨の人の並びを空にする（disposeBattleHumans）
const F21BLANK = typeof location === 'undefined' || !/[?&]f21blank=0(&|$)/.test(location.search);
const blanks = []; let blankTask = null, blankQuiet = false;
function blankBones(model) {
  const bones = {}; let body = null;
  model.traverse((o) => {
    if (o.isBone || /^mixamorig/.test(o.name)) {
      bones[o.name.replace(/^mixamorig:?/, '')] = o;
      o.updateMatrix(); o.matrixAutoUpdate = false;
      // 指の骨（一人 30 本）は下に描く物が付かないので、描く側の走査（projectObject）から外す。行列は hidden_skip.js が骨だけは直す
      if (/Hand(Thumb|Index|Middle|Ring|Pinky)\d/.test(o.name)) o.visible = false;
    }
    if (o.isSkinnedMesh && /Mesh/.test(o.name)) body = o;
    if (o.isSkinnedMesh && /visor/i.test(o.name)) o.visible = false;
  });
  return { bones, body };
}
function blankMixer(model) {
  const mixer = new THREE.AnimationMixer(model), act = {};
  for (const k of ['idle', 'walk', 'run']) { act[k] = mixer.clipAction(SRC.anims[k]); act[k].play(); act[k].setEffectiveWeight(k === 'idle' ? 1 : 0); }
  return { mixer, act };
}
function* blankGen() {
  const src = SRC.scene, kH = SRC.kH, anims = SRC.anims;
  const root = new THREE.Group(); root.updateMatrixWorld = skipHiddenMW;
  const model = skClone(src);
  yield;
  model.scale.set(kH, kH, -kH); root.add(model);
  const bb = blankBones(model);
  yield;
  const mx = blankMixer(model);
  return { src, kH, anims, root, model, bones: bb.bones, body: bb.body, mixer: mx.mixer, act: mx.act };
}
// 静かなコマに一段だけ進める（一段＝写し 3ms ほど・骨の拾い・動きの束ね）
function blankTick() {
  if (!F21BLANK || blanks.length >= 2 || !SRC || !SRC.scene || !SRC.anims) return;   // 描かずの流し・読み込み前は原本が無い
  const a = performance.now();
  const s = (blankTask || (blankTask = blankGen())).next();
  if (s.done) { blankTask = null; blanks.push(s.value); HSTAT.blankMade = (HSTAT.blankMade || 0) + 1; }
  HSTAT.blankMs = +((HSTAT.blankMs || 0) + performance.now() - a).toFixed(2);
}
if (typeof window !== 'undefined') window.__f21blank = { fill() { for (let g = 0; blanks.length < 2 && g < 9; g++) blankTick(); return blanks.length; } };   // 量りの道具用（_f21_sweep.mjs BLANKAB）
function blankTake() {
  if (window.__apx?.f21blankoff) return null;
  while (blanks.length) { const b = blanks.pop(); if (b.src === SRC.scene && b.kH === SRC.kH && b.anims === SRC.anims) { HSTAT.blankUsed = (HSTAT.blankUsed || 0) + 1; return b; } }
  return null;
}
// 確かめ（?apx の f21blankchk）：素の人の束ねが、前の道（着せた後に束ねる）と同じ骨・同じ元の値かを突き合わせる
function blankCheck(model, mixer) {
  const m2 = blankMixer(model).mixer, A = mixer._bindings, B = m2._bindings; let bad = A.length !== B.length ? 1 : 0;
  for (let i = 0; i < A.length && !bad; i++) { const x = A[i], y = B[i]; if (x.binding.node !== y.binding.node || x.binding.path !== y.binding.path || x.buffer.length !== y.buffer.length) bad = 'node ' + x.binding.path; else for (let j = 0; j < x.buffer.length; j++) if (x.buffer[j] !== y.buffer[j] && !(x.buffer[j] !== x.buffer[j] && y.buffer[j] !== y.buffer[j])) { bad = x.binding.path + ' [' + j + '/' + x.valueSize + '] ' + x.buffer[j] + ' ' + y.buffer[j]; break; } }
  m2.stopAllAction(); m2.uncacheRoot(model);
  HSTAT.blankChk = (HSTAT.blankChk || 0) + 1; if (bad) { HSTAT.blankBad = (HSTAT.blankBad || 0) + 1; (HSTAT.blankBadL || (HSTAT.blankBadL = [])).length < 12 && HSTAT.blankBadL.push(bad); }
}
// F21：前もっての形づくりを省いてよい兵（buildHuman で骨入りの体になり、部品の形 P を使わない見込み）。母衣の兵は背の母衣に部品の形を使うので省かない
const F21PRE = typeof location === 'undefined' || !/[?&]f21pre=0(&|$)/.test(location.search);
function k6Sure(u) {
  if (!F21LAZY || !u || u.isPlayer || !u.look || window.__apx?.f21blankoff) return false;
  const L = lookPartsLazy(humanLook(u.look)).look;
  if (L.horo) return false;
  return k697Want(u, L) || k697SWant(u, L) || k705Want(u, L);
}
if (F21PRE) PRE_SKIP.fn = k6Sure;
function makeHuman(u, look0) {
  const task = buildHuman(u, look0);
  let step;
  do { step = task.next(); } while (!step.done);
  return step.value;
}
function* buildHuman(u, look0) {
  const F72PRE = F72PRE0 && !u.isPlayer;   // 12/26 F72：本人の体は分けない（組み上がりが遅れると戦が替わる）
  const pooled = MEM_TIGHT && !qualityKeeper(u);
  if (pooled) {
    if (humanPool.size + humanBuilding.size >= SKIN_MAX && !evictIdlePooled(humanBuilding.has(u) || u._humanBuild ? null : u)) return null;
    humanBuilding.add(u);
  }
  try {
  const look = humanLook(look0);
  const sohei = isSohei(look0);
  const _t0 = performance.now();
  let waited = 0, pause;
  // F21（12/11）：部品の形（二十ほど）と近い形の塗り・打ち出し（nearArmorParts）は、初めて使う所で作る。骨入りの体（K697・K705）の兵は使わないので作らない
  //   （units_look.js lookPartsLazy）。姿（P.look）・顔の型（P.F）は初めから同じ。nearArmorParts は前と同じく「僧兵の印（L.sohei）を書く前の姿」で通す。?f21lazy=0 で前
  let P = null, P0 = null, L, soHad = false, soV;
  if (F21LAZY && !window.__apx?.f21blankoff) { P0 = lookPartsLazy(look); L = P0.look; soHad = 'sohei' in L; soV = L.sohei; }
  else { P = nearArmorParts(lookParts(look)); L = P.look; }
  const PP = () => { if (!P) { const now = L.sohei; if (soHad) L.sohei = soV; else delete L.sohei; try { P = nearArmorParts(P0); } finally { L.sohei = now; } HSTAT.lazyFull = (HSTAT.lazyFull || 0) + 1; } return P; };
  L.sohei = sohei;
  HSTAT.lazyN = (HSTAT.lazyN || 0) + 1;
  const _t1 = performance.now();
  pause = performance.now(); yield; waited += performance.now() - pause;
  const bl = F21BLANK ? blankTake() : null;   // F21：先に済ませた素の人（写し・骨の拾い・動きの束ね）
  const root = bl ? bl.root : new THREE.Group();
  // 隠れている人（使い回しを待つ人）は、骨の行列を毎コマ計算しない（描く時に scene が全部を辿って重くなるので）
  root.updateMatrixWorld = skipHiddenMW;
  const model = bl ? bl.model : skClone(SRC.scene);
  const _t2 = performance.now(), waitClone = waited;
  pause = performance.now(); yield; waited += performance.now() - pause;
  let bones, body;
  if (bl) { bones = bl.bones; body = bl.body; }
  else {
    model.scale.set(SRC.kH, SRC.kH, -SRC.kH);
    root.add(model);
    ({ bones, body } = blankBones(model));
  }
  body.material = bodyMaterial(L);
  body.castShadow = true; body.receiveShadow = true;
  body.frustumCulled = true;
  const h = humanOf({ u, root, model, bones, body, look: L, parts: {}, seed: (u.id || 1) * 0.6180339 % 1, mode: 'crowd' });   // 12/12 し：形を揃える（unit_shape.js HumanShape）
  root.userData.hum = h;
  // 体格は親の u.mesh の個体差を使う。近い形へ替わっても背丈・肩幅を二重に変えない。
  // 遠い人（lodFar）は指・つま先・頭の先の骨の行列を毎コマ辿らない（描くのは体ごとまとめた軽い形で、その骨を使わない。要る時は getWorldPosition が親から求め直す）
  for (const nm of ['LeftHand', 'RightHand', 'LeftToeBase', 'RightToeBase', 'Head']) if (bones[nm]) { bones[nm].updateMatrixWorld = tipMW; bones[nm].userData.h = h; }
  h.lookSrc = look0;   // 作った時の元の姿（本人の姿が差し替えられたら作り直すため）
  // 型（立ち姿の骨の行列を測るため）を一度だけ作る
  if (!SRC.template) {
    const tr = new THREE.Group(); const tm = skClone(SRC.scene); tm.scale.set(SRC.kH, SRC.kH, -SRC.kH); tr.add(tm);
    const tb = {}; tm.traverse((o) => { if (o.isBone) tb[o.name.replace(/^mixamorig:?/, '')] = o; });
    tr.updateMatrixWorld(true);
    SRC.template = { root: tr, bones: tb };
  }
  const TX = HSTAT.tx || (HSTAT.tx = {});
  const tm = (k, f) => { const a = performance.now(); f(); TX[k] = +((TX[k] || 0) + performance.now() - a).toFixed(1); };
  tm('fits', () => fits());
  initHumanPalette();
  pause = performance.now(); yield; waited += performance.now() - pause;
  // K697（11/26 kaito「クソ人形をやめる」）：足軽（本人の組・味方・敵）は骨入りの本物の人（MakeHuman CC0 の体に Blender で着せた足軽）を同じ骨へ着せる。
  //   部品の具足・顔・手は作らない。侍・騎馬・武将・座る人・僧兵・小袖は今の作りのまま（手順2〜5）。?k697=0 で前のまま
  let k6 = false;
  const f95 = f95Want(u, L), uK = f95 ? f95Unit(u, L) : u, LK = f95 ? f95Look(u, L) : L, look0K = f95 ? LK : look0;   // K1226d（?f95hero=1）：本人も位に合う兵と同じ 3D の形を通す（f95_hero.js）。切の時は u・L そのまま
  if (k697Want(uK, LK)) tm('k697', () => {
    // kacchu7（12/03 kaito の七種類の手本・?kacchu7=1）：足軽（槍・弓・鉄砲）と雑兵（鉢巻）も、板を一枚ずつ形にした具足（陣笠・手拭い・桶側胴／腹巻の胴）
    if (K7_ON && K705.ready && k7Ready()) { const sp7 = k7AshiSpec(soldierTint(look0K), k697Tokichi(u) ? { ...L, tier: 0 } : LK); sp7.k7 = k7Kind(uK, LK); sp7.teppo = uK.type === 'gun';   /* 12/23：1570 より前の藤吉郎は並の足軽と同じ色（組頭の色にしない） */ const m7 = dressK705(h, LK, sp7); if (m7) { k6 = true; h.k705s = true; h.k2 = true; kaoWrapK7(m7, u.id, sp7.k7); return; } }   // 1.11 平たい顔（12/04 F13）：kacchu7 の足軽も顔の直し（日焼け・眉・影の中の照り返し・陰）を通す
    k6 = !!dressK697(h, soldierTint(look0K), LK.mon);
  });
  // K697 手順2：名の無い徒歩の侍は、同じ体に本物の当世具足と兜を写した形（k697_body.js K697S）
  //   K705①：兜は焼き込んだ物（髪の塊に見えた）を外し、今の兜の作り（鉢の向きのならし・漆と吹返し・段）を K697 の頭の骨へ。箱を焼き込んだ兜へ合わせる
  // K744 侍（12/1）：名の無い徒歩の侍は、武将と同じ当世具足の形（k705_bushou.js k705SamSpec）へ。兜は今の兜の作り・顔は人ごとの型。馬上と ?k744s=0 は下の K697S のまま
  // K744 馬上の侍（12/2 クラウド構え）：名の無い騎馬武者（u.type cavalry）も同じ当世具足の形へ。前の崩れたスキャン焼き（K697S）は胴の縁が破れ紙・草摺がぼろ布の形のままだった。
  //   馬上の名のある武将と同じく乗り方は今の骨の曲げのまま。落馬した騎馬も同じ形のまま（作り直しで前の形に替わらない）。?k744bajo=0 で前
  else if (K744S && K705.ready && k697SWant(uK, LK) && ((uK.type === 'samurai' || k697EscSam(uK, LK)) && !u.mounted || K744BAJO && K705_ON.kiba && (uK.type === 'cavalry' || u.mounted))) tm('k697', () => {
    const tn = soldierTint(look0K), sp5 = k705SamSpec(tn, LK); sp5.kiba = !!(u.mounted || uK.type === 'cavalry'); if (K7_ON && (!sp5.kiba || K1345KIBA)) sp5.k7 = 'taisho';   // kacchu6（12/02）：騎馬の侍の印／kacchu7：徒歩の侍は足軽大将の形
    const m5 = dressK705(h, LK, sp5);
    if (m5 && m5.userData.k2) { k6 = true; h.k705s = true; h.k2 = true; if (sp5.k7) kaoWrapK7(m5, u.id, sp5.k7); }   // 具足を根から（12/02・?kacchu2=1）：兜・面頬・顔の下半分は形に入っている
    else if (m5) { k6 = true; h.k705s = true; kaoWrap(m5, u.id, true); h.kbOdo = k697SOdo(tn).getHex(); if (KABUTO.on && KABUTO.ready) dressKabuto(h); }
  });
  else if (k697SWant(uK, LK)) tm('k697', () => { const kb = KABUTO.on && KABUTO.ready && !!k697HelmBox(); const tn = soldierTint(look0K); k6 = !!dressK697(h, tn, null, false, K697S, kb); if (k6 && kb) { h.k697 = true; h.kbOdo = tn ? (K744S ? k697SOdo(tn).getHex() : tn.lace) : null; dressKabuto(h); k697FitHelm(h); } });
  // K705④：名のある武将（本人の外）は K697 の体に当世具足を着せた形（k705_bushou.js）。兜と立物は武将ごとの今の兜（dressKabuto）。?k705=0 で前のまま
  let k75 = false;
  // 1.11「平たい顔」（12/04 F14）：名のある武将の髭は武将表の顔（名の揺らぎ＝札の顔と同じ）。若い将（二十歳前）は髭無し。k1204_kao.js が顔の升に描く
  if (!k6 && !L.kaoB && typeof L.face === 'string' && L.face.startsWith('g:') && Object.isExtensible(L)) {
    const F0 = GENERALS[L.face.slice(2)]?.face;
    if (F0) { const bd = (F0.age ?? 30) < 20 ? { stub: 0 } : (faceStyle(L.face, F0).beard || F0.beard || {}); L.kaoB = [bd.mus || 0, bd.goat || 0, bd.stub ?? 0.5]; }
  }
  if (!k6 && k705Want(uK, LK)) tm('k705', () => { k75 = !!dressK705(h, LK); });
  const k75b = k75 && !!h.parts.k705?.userData.k2b;   // kacchu7 の武将の形（兜・面頬・顔まで一つ）
  if (k75) { k6 = true; h.k705 = true; if (!k75b) k718Face(h, L); }   // K718④ 政宗の顔の年（髭・皺）を K705 の顔の升へ
  // K744 面頬（12/2 クラウドさ）：K705 の当世具足の体（名の無い徒歩の侍・名のある武将）は顔の作り（scanFace）を通らず、面頬を付ける人（look.menpoScan＝武将の面頬・名の無い武者の三人に一人）にも付いていなかった。
  //   同じ頭の骨へ今の面頬の形（KB.menpo）を付ける。遠くは今まで通り隠す（lodFar）。?k744m=0 で前
  if (K744M && (k75 || h.k705s) && !h.parts.k705?.userData.k2 && L.menpoScan && KB?.menpo) dressMenpo(h);
  // K705 顔と兜（11/29）：名の無い足軽・侍は外で戦う男の顔（日焼け・眉・結んだ口・皺）に。武将も含め笠と兜の影の中で顔が消えない下限（k705_kao.js・?kao=0 で前）
  if (k6 && !k75 && h.parts.k697 && !h.k697z) kaoWrap(h.parts.k697, u.id, true);
  else if (k75 && !k75b) { let km = null; h.model.traverse((o) => { if (!km && o.name === 'k705' && o.isSkinnedMesh) km = o; }); const kz = !!(LK && LK.k1834); kaoWrap(km, kz ? 2 : 0, kz); }   // K1834：位の本人は足軽と同じ外で戦う男の顔（白く浮いた人形の顔にしない）
  // K1836（kaito 12/29「雑兵これ使って」）：本人の雑兵の姿（k1834_sugata.js の段0）だけに、Blender で作った乱れ髪の房（k1836_kami.js・594 三角）を頭の骨へ付ける。
  //   兵の全員が読む雑兵の形には足さない（三角は本人一人分）。形の座標は雑兵の形と同じ＝合わせの数は無い。?k1834=0・?k1836k=0 で前
  if (LK && LK.k1834 && LK.k1834.ashi && LK.hat === 'hachimaki' && h.parts.k705 && h.parts.k705.isSkinnedMesh && !h.parts.k1836 && !/[?&]k1836k=0(&|$)/.test(typeof location === 'undefined' ? '' : location.search)) {
    const km = h.parts.k705, hi = km.skeleton.bones.findIndex((b) => /Head$/.test(b.name));
    if (hi >= 0) {
      let g = K1836_KAMI.geo;
      if (!g) { g = K1836_KAMI.geo = new THREE.BufferGeometry(); const n = K1836_KAMI.p.length / 3; g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(K1836_KAMI.p, (v) => v / 10000), 3)); g.setIndex(K1836_KAMI.i); g.computeVertexNormals(); K1836_KAMI.n = n; K1836_KAMI.mat = new THREE.MeshStandardMaterial({ color: 0x0b0a09, roughness: 0.86, metalness: 0, side: THREE.DoubleSide }); }
      const gg = g.clone(), n = K1836_KAMI.n, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = hi; sw[i * 4] = 1; }
      gg.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); gg.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      const hm = new THREE.SkinnedMesh(gg, K1836_KAMI.mat); hm.name = 'k1836kami'; hm.bind(km.skeleton, km.bindMatrix); hm.castShadow = true; hm.frustumCulled = false; h.model.add(hm); h.parts.k1836 = hm;
    }
  }
  // K697 手順5：座る人（小袖姿の男＝茶会・能・寺・軍議の座の人）は同じ体に小袖・袴・肩衣・帯・足袋・髷（k697_body.js K697Z）。?k697z=0 で前のまま
  if (!k6 && k697ZWant(uK, LK)) tm('k697', () => { const ZK = k697ZKind(uK, LK); k6 = !!dressK697(h, zaTint(uK, LK), null, false, ZK); if (k6) h.k697z = true; if (k6 && L.kazuki) k697Kazuki(h, L, ZK); else if (k6 && (L.hat === 'kato' && k697Sohei(uK, LK) || k697Zukin(uK, LK))) k697Kazuki(h, { kazuki: L.kato, open: 0 }, ZK); });
  // 1.11「平たい顔」（12/04 F14）：小袖姿の名のある男（本能寺の信長・小姓・軍議の将＝K697Z の体）は、眉の無い白い卵の頭に黒い紙のような髷の切れ端だった。
  //   口を結び日焼けにし（k705_kao.js の武将の段）、眉・目のくぼみ・鼻と頬の陰・鬢と後ろ頭の髪・月代を描く（k1204_kao.js）。髭は武将表の顔（名の揺らぎ）。女・被衣・名の無い人は今のまま。?kao1204=0 で前
  // K1474 蘭丸の形（K697R）：髪は形に入っている（若衆＝月代を剃らない）ので、髪の升は切らず・肌に髪と月代を描かない（kaoZa の剃った頭の道）。眉・目のくぼみ・鼻と頬の陰は同じ
  if (k6 && h.k697z && h.parts.k697 && u.name && k697ZKind(uK, LK) === K697R) { if (kaoWrap(h.parts.k697, 0, false)) kaoZa(h.parts.k697, { stub: 0 }, true); }
  else if (k6 && h.k697z && h.parts.k697 && u.name && !L.kazuki && !k697ZWoman(uK, LK) && k697ZKind(uK, LK) === K697Z) {
    const nm = typeof L.face === 'string' && L.face.startsWith('g:') ? L.face.slice(2) : '', F0 = nm && GENERALS[nm]?.face;
    const bd = F0 ? (faceStyle('g:' + nm, F0).beard || F0.beard || null) : null;
    const young = F0 && (F0.age ?? 30) < 20;
    if (kaoWrap(h.parts.k697, 0, false)) kaoZa(h.parts.k697, young ? { stub: 0 } : F0?.shira ? { ...bd, shira: 1 } : bd, !!L.bozu);
    if (F95ERI && !L.bozu) f95EriDress(h, zaTint(u, L).kos, !!F0?.koshi);   // ?f95eri=1：小袖の名のある男に衿の殻（f95_eri.js・形は Blender）
  }
  // 1.11「平たい顔」（12/05 クラウド F15）：名の無い小袖姿の男（本能寺の夜の寺の者・町の衆）は顔の直しを通らず、白く若い MakeHuman の顔・開いた口のままだった
  //   （本能寺 60〜150秒に 2〜8m で 36 回）。名の無い足軽と同じ外で働く男の顔（日焼け・眉・結んだ口・人ごとの六つの型）を通す。女・被衣は今のまま。?f15za=0 で前
  else if (F15ZA && k6 && h.k697z && h.parts.k697 && !u.name && !L.kazuki && !k697ZWoman(uK, LK)) kaoWrap(h.parts.k697, u.id, true);
  if (f95 && !k6 && !(K697.ready && K697S.ready && K705.ready)) h.f95wait = true;   // K1226d：兵の 3D の形が読める前に本人が組まれた＝読めたら一度だけ作り直す（下の humanFor の所）
  h.domaru = !k6 && DOMARU.ready && wantsDomaru(L);
  // K744（12/01 クラウドさ）：母衣衆（look.horo）は骨入りの体（K697・K697S・K705）でも背の母衣を負う。これまで母衣は部品の具足（dressCrowd の back）にしか無く、
  //   骨入りの体に替わった騎馬の母衣衆・使番は母衣が消えてただの騎馬武者に見えた（docs/status/k744/nana/horo_*）。?k744horo=0 で前
  //   12/01 クラウドし：この行が下の else if の連なりを切り、骨入りの体の全員（足軽・雑兵・侍）に胴丸・具足のスキャンが重ねて着せられた（体が二重）。連なりの前へ置く
  if (k6 && L.horo && PP().back && K744HORO) tm('horo', () => k697Horo(h, PP(), L));
  if (k75) { h.mode = 'crowd'; h.k697 = true; if (KABUTO.on && KABUTO.ready && !h.parts.k705?.userData.k2) tm('kabuto', () => { const l0 = h.look, sw = f95 && !!LK.k1834; if (sw) h.look = LK;   /* K1834：位ごとの本人の兜（鍬形・三日月・日輪）は、形を選んだ姿（LK）の兜で被せる＝見本（preview.js）と同じ。元の姿は 9 月の甲冑の兜（kabuto_f）のまま */ try { dressKabuto(h); } finally { if (sw) h.look = l0; } }); if (h.parts.k705b3) b3After(h); }   // 12/06 武将の3D：前立を大きく・顔の照り返し（busho3d.js）
  else if (k6) { h.mode = 'crowd'; h.k697 = true; }
  // 名のある武将：胴丸の人形の兜と顔は描かず、その人の兜・顔・陣羽織・母衣・腰の刀を付ける
  else if (h.domaru) {
    // 本人も、胴丸を着る時は武将と同じく陣羽織・前立・腰の刀・自分の顔を付ける（胴丸の人形の兜に、本人の兜の前立を載せる）
    // 本人は 9/29 の「侍大将で出陣」と同じ着せ方：胴丸の人形の兜・面頬ごと着て、別の兜・顔・陣羽織は付けない（kaito 10/31）
    const hero9 = !!u.isPlayer && !!L.hero9 && !L.kosode;
    // 本人が見た目の品（前立・兜の漆。cosmetics.js）を着ていれば、9/29 の姿でも兜はスキャンをかぶせて前立を立てる
    // 11/2 kaito「侍大将・侍の兜が丸い」：9/29 の姿でも、人形の丸い兜はやめてスキャンの兜（錣・吹返し・前立）をかぶせる
    //   11/6 BV「主人公が9月の物に戻っていない」：9/29 の人形の兜・面頬に戻す。前立の品（kbCrest）を着ている時だけスキャンの兜
    h.mode = 'full'; const nd = isNamed(L) || !!L.officer || !!u.isPlayer && (!hero9 || !!L.kbCrest || !!L.myKb); h.helmScan = nd;
    // 本物の兜が読めていれば、胴丸の人形の兜は描かずに、兜のスキャンをかぶせる
    const kb = nd && KABUTO.on && KABUTO.ready;
    const ashigaru = !hero9 && (L.tier ?? 0) < 1 && !isNamed(L);
    // 着せる手順ごとに次のコマへ分ける（一つにまとめると 4倍遅くで一コマ 30〜130ms 止まっていた。10/28）
    if (fingersWant(h)) for (const _ of domaruFingersSteps(h)) { pause = performance.now(); yield; waited += performance.now() - pause; }
    tm('domaru', () => dressDomaru(h, ashigaru ? true : nd ? (kb ? true : 'helm') : false));
    if (F95HAORI && u.isPlayer && hero9 && L.haori && u.look?.f95coat) f95HaoriDress(h, L.haori);   // ?f95haori=1：9 月の胴丸の本人に、品の陣羽織の形を重ねる（f95_haori.js・形は Blender）
    // 本人の徒士・侍（足軽大将）の段は、兵の侍と同じ当世具足のスキャンを着る（胴丸は手と脚だけ。侍大将からは 9/29 の朱の胴丸のまま）
    if (heroGusoku(L, u)) { tm('gusoku', () => dressGusoku(h)); h.gusoku = true; }
    pause = performance.now(); yield; waited += performance.now() - pause;
    if (ashigaru) { if (F72PRE) f72adv(yield* f72preCrowd(PP, L, DM_KEEP, look0)); tm('crowd', () => dressCrowd(h, PP(), L, DM_KEEP, look0)); }
    if (!ashigaru && kb) { tm('kabuto', () => dressKabuto(h)); pause = performance.now(); yield; waited += performance.now() - pause; }
    if (nd && !ashigaru) tm('named', () => dressNamed(h, PP(), L));
  }
  // 侍・侍大将・名のある武将とその旗本：本物の当世具足のスキャン（胴・草摺・袖）に、胴丸のスキャンの手と脚、兜のスキャン（kaito_play V 11/2）
  else if (DOMARU.ready && GUSOKU.ready && wantsGusoku(L, u)) {
    h.domaru = true; h.gusoku = true;
    if (fingersWant(h)) for (const _ of domaruFingersSteps(h)) { pause = performance.now(); yield; waited += performance.now() - pause; }
    tm('domaru', () => { dressDomaru(h, true); dressGusoku(h); });
    pause = performance.now(); yield; waited += performance.now() - pause;
    const kb = KABUTO.on && KABUTO.ready;
    if (kb) { tm('kabuto', () => dressKabuto(h)); pause = performance.now(); yield; waited += performance.now() - pause; }
    if (F72PRE) f72adv(yield* f72preCrowd(PP, L, kb ? GS_KEEP : DM_KEEP, look0));
    tm('crowd', () => dressCrowd(h, PP(), L, kb ? GS_KEEP : DM_KEEP, look0));
  }
  else if (DOMARU.ready && crowdDomaru(L)) { h.domaru = true; tm('domaru', () => dressDomaru(h, true)); pause = performance.now(); yield; waited += performance.now() - pause; tm('crowd', () => dressCrowd(h, PP(), L, DM_KEEP, look0)); }
  // 11/21 cloud-05（K564・司令塔：本能寺の前夜の茶会・能の場で一コマ 577回のうち 343回が着物の人十九人の衣を骨ごとの部品で描いた分）：
  //   着物（kosode）の名のある人（客・能の役者・近習。本人は除く）は、兵と同じ一つの骨入りの形へ束ねる（下の dressCrowd・着物の兵と同じ作り）
  else if (L.nanban || qualityKeeper(u) && !(L.kosode && !u.isPlayer)) {
    h.mode = 'full'; tm('parts', () => dressParts(h, PP(), L));
    // 11/22 K564【難】名のある将（本人の外）にも遠い形を持たせる。これまで geoFar は兵（dressCrowd）だけで、30m 先の将も
    //   部品ごと（sock:Head の顔・兜、腕・脚の具足…一人二十ほど）に描いていた（本能寺）。遠い間は兵と同じ一回の形に替える。autoplay=x_oldnamed で前のまま
    if (!u.isPlayer && !L.hero && !window.__apx?.oldnamed) tm('namedFar', () => namedFarForm(h));
    // 本人の手は写実の手（MakeHuman）に替える（一人称で目の前に来る）
    if (!sohei && attachHands(h, L)) body.material = bodyMaterial(L, false, 4 | (h.parts.foreP ? 1 : 0) | (h.parts.foreN ? 2 : 0));
  }
  // 名将も兵と同じ一つの骨入り具足へ束ねる。鉢と立物を替えても描く回数を増やさない。
  else if (namedKacchu(L)) {
    tm('named', () => dressCrowd(h, PP(), L, null, look));
    // 手取川の長近らは陣羽織専用の紋を優先し、遠景の具足と同じ指定を使う。
    const mon = L.haoriMon || L.mon;
    // 大滝寺の一益は羽織に結合した紋を使い、胸の骨へ重ねない。
    const sewnMon = S.quality === 'high' && L.haoriMon === 'takigawa_haori';
    if (L.haori && mon && mon !== 'none' && !sewnMon) {
      const dm = monDecal(mon, L.haoriMonCol || 0xe6dfcf);
      if (dm) h.parts.mon = attachBody(h, 'Spine2', dm.geometry, SRC.fitT, dm.material);
    }
  }
  else { if (F72PRE) f72adv(yield* f72preCrowd(PP, L, null, look)); tm('crowd', () => dressCrowd(h, PP(), L, null, look)); }
  // 組み立て時に一度だけ共有材質へ。距離の判定は描く時のカメラで行い、境で作り直さない。
  for (const part of Object.values(h.parts)) if (part?.isObject3D) part.traverse((o) => {
    if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
    if (o.geometry?.getAttribute('mtl')) o.material = nearSurfaceMaterial(o.material);
    else if (o === h.parts.domaru) o.material = nearSurfaceMaterial(o.material, 'domaru');
    else if (o === h.parts.kabuto) o.material = nearSurfaceMaterial(o.material, 'kabuto');
  });
  // 11/17 本人の体が一枚だけ消えて槍だけ（手取川の浅瀬・信貴山 段4・越前大滝寺 段3）：作り直した本人の体の材質は、まだ描き方が無いと
  //   compile_defer が「裏で組む間は描かない」に回し、組み上がるまで（遅い時は数十秒）本人が消えていた。本人の体は待たずに描く
  if (u.isPlayer) h.root.traverse((o) => { if (o.isMesh) o.userData.noDefer = true; });
  pause = performance.now(); yield; waited += performance.now() - pause;
  if (!h.domaru && !u.isPlayer && !k6) body.geometry = coveredBodyGeo(body.geometry, PP(), L);
  if (!k6 && F72PRE && body.geometry) {
    let c72 = f72preLo(body.geometry, 1 / 70); pause = performance.now(); yield; waited += performance.now() - pause;
    c72 += f72preLo(body.geometry, 1 / 42); pause = performance.now(); yield; waited += performance.now() - pause;
    for (let i = 0; i < c72; i++) Math.random();
    const S72 = (globalThis.__f72pre = globalThis.__f72pre || { n: 0, rig: 0, c: 0 }); S72.n++; S72.c += c72; if (u.bakeRig) S72.rig++;
  }
  if (!k6) bodyLod(body, h);
  if ((sohei && !L.kosode) || L.naginata) naginata(u);
  // 作る時間の内訳（重さを調べるため）：部品の形・骨の写し・着せる
  const _t3 = performance.now();
  shareHumanSkeleton(h);
  HSTAT.tParts = (HSTAT.tParts || 0) + (_t1 - _t0); HSTAT.tClone = (HSTAT.tClone || 0) + (_t2 - _t1 - waitClone); HSTAT.tDress = (HSTAT.tDress || 0) + (_t3 - _t2 - (waited - waitClone));
  // 動き
  const { mixer, act } = bl || blankMixer(model);
  // 素の人の束ねは着せる前に作ってある。着せる手順が骨の元の位置を直す（頭の骨など）ので、束ねが覚える「元の値」を今の骨から取り直す（前の道が play() の時に覚えたのと同じ値）
  if (bl) for (const pm of mixer._bindings) pm.saveOriginalState();
  if (bl && window.__apx?.f21blankchk) blankCheck(model, mixer);
  // 歩きと走りは同じ足の拍子から始め、人ごとの開始位置を一周に散らす。
  h.gaitPhase = h.seed;
  act.idle.time = h.seed * act.idle.getClip().duration;
  act.walk.time = h.gaitPhase * act.walk.getClip().duration;
  act.run.time = h.gaitPhase * act.run.getClip().duration;
  h.animB = Object.values(bones).filter((b) => b.isBone && !(h.xb && Object.values(h.xb).includes(b)));
  // K1289・K1305（kaito 12/21「刀を持っているのに手がパーになっている（対戦中も）」）：録った動き（idle・walk・run）は指を書かない（noFingers）のに、
  //   毎コマの骨の戻し（h.pose → 骨）が指も戻していたので、握りの曲げ（curlFingers）を省く少し離れた人（h.far・携帯は二十八m 先）は毎コマ開いた手（形の元の姿）に戻っていた。
  //   指の骨は戻しから外し、最後に曲げた握りのまま残す（戻す骨が三十ほど減る＝軽くなる側。?k1305=0 で前）
  if (K1305H) { const fb = h.animB.filter((b) => /Hand(Thumb|Index|Middle|Ring|Pinky)/.test(b.name)); if (fb.length) { h.animB = h.animB.filter((b) => !fb.includes(b)); for (const b of fb) b.quaternion._onChangeCallback = noopChange; } }
  // 録った動きが書く骨だけを覚える。指と、直に行列を書く追加の骨は含めない。
  h.motionB = humanMotionBones(model, act);
  h.pose = h.animB.map(() => new THREE.Quaternion());
  // 骨の回りは四元数だけで扱う。three は四元数が変わるたびに Euler（rotation）も求め直すが、骨の rotation は誰も読まない（毎コマ骨の数だけ setFromRotationMatrix が走っていた。10/20）
  for (const b of h.animB) b.quaternion._onChangeCallback = noopChange;
  h.poseReady = false;
  h.gset = new Float64Array(4); h.gset[0] = NaN;
  h.fpOffCache = {};
  // 待つ間の息づかいの速さは人ごとに少し違う
  act.idle.timeScale = 0.8 + h.seed * 0.4;
  b3Tachi(h, mixer, act);   // 12/16 夜：具足の武将は背を伸ばした待ち（k705_bushou.js）
  h.mixer = mixer; h.act = act; h.w = { idle: 1, walk: 0, run: 0 };
  h.last = new THREE.Vector3().copy(u.pos || new THREE.Vector3()); h.spd = 0;
  h.acc = 0;
  h.wearFit = restInverse('Spine1').clone().multiply(SRC.fitT);
  root.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), (u.mounted ? 2.2 : 1.3) + 0.3);
  // 骨を場面の木から外す（描く側と行列の更新が骨を辿らない。humans_bones.js）。?bonetree=1 で元の木のまま（比べ用）
  if (!BONE_TREE && !window.__apx?.bonetree) detachBones(h, bindHumanBounds);
  nenreiHuman(h, u, L);   // K1532（kaito 12/25）：顔を年齢で分ける。ほかの顔の手当ての後に、年の肌の絵を掛ける（?kaonen=1・既定は切）
  bindHumanBounds(h);
  cacheHumanSkeleton(h);
  h.skelDirty = true;
  if (pooled) {
    h.poolKey = humanPoolKey(u); h.leased = true;
    h.poolDefaults = {};
    for (const k in h) if (typeof h[k] === 'number' || typeof h[k] === 'boolean') h.poolDefaults[k] = h[k];
    pinHumanGeometries(h);
    humanPool.add(h);
  }
  return h;
  } finally { if (pooled) humanBuilding.delete(u); }
}

// 本人：units.js と同じ甲冑の部品を骨ごとに付ける
function dressParts(h, P, L) {
  const named = L.hero || isNamed(L);
  layParts(P, L, (k, nm, geo, fit) => {
    // 顔：本人と名のある武将は実写の顔
    if (k === 'face' && (named || L.officer) && HEAD) { h.parts.face = scanFace(h, L.hero ? 'player' : L.face, L, P.F, named); return; }
    // 本人の腕の籠手：一人称で目の前に来ると鎖の目が大きな丸に見えるので、一人称の時だけ細かく編む
    // 前腕と手甲は本人用の細かい形（units_model.js heroKote）で鎖の目を細かく貼ってあるので、二の腕だけ
    h.parts[k] = attachBody(h, nm, geo, fit, L.nanban ? nanbanMaterial() : L.hero && /^upper[PN]$/.test(k) ? fpArmMat() : UNIT_MAT);
  });
  // 草摺を板ごとの形に分け、腰の部品の子にする（板ごとに揺らす）
  if (h.parts.hips && !L.sohei) { const a = performance.now(); splitKusazuri(h, L); const TX = HSTAT.tx || (HSTAT.tx = {}); TX.kz = +((TX.kz || 0) + performance.now() - a).toFixed(1); }
}
function dressNamed(h, P, L) {
  layParts(P, L, (k, nm, geo, fit) => {
    if (k === 'face') { if (HEAD) { h.parts.face = scanFace(h, L.hero ? 'player' : L.face, L, P.F, true); if (h.parts.face && L.menpoScan) { const a = performance.now(); if (KB?.menpo) dressMenpo(h); else scanMenpo(h.parts.face, L.face, L.menpoScan); const TX = HSTAT.tx || (HSTAT.tx = {}); TX.menpo = +((TX.menpo || 0) + performance.now() - a).toFixed(1); } } return; }
    // 兜は少し深くかぶる（眉庇が眉の上に来るように）
    // 兜はスキャンの胴丸の兜（本人と同じ作り）を使い、この人の形の兜からは前立・脇立・後立・毛だけを取って載せる
    // 本物の兜の人は、前立も兜の側で付ける（dressKabuto）ので、この形からは何も取らない
    if (k === 'hat' && h.parts.kabuto) return;
    if (k === 'hat') { const o = CREST_OFF; geo = crestOnly(geo); fit = fit.clone().multiply(new THREE.Matrix4().makeTranslation(0, o.y, o.z)); }
    // 名のある武将の前立・陣羽織・母衣・刀は写真の作り（PBR：空の映り込みで金具が照り、布が沈む）。数人だけなので重さは変わらない
    if (NAMED_KEEP.has(k)) h.parts[k] = attachBody(h, nm, geo, fit, unitMatPBR());
  });
  h.F = P.F;
  // 陣羽織の背の家紋（絵の一枚にない家の紋も描けるよう、武将ごとに小さな絵を作る）
  const hp = h.parts.haori;
  const gd = GENERALS[String(L.face || '').slice(2)] || {};
  const mon = L.haoriMon || gd.mon || L.mon;
  if (hp && mon && mon !== 'none') {
    const a0 = performance.now();
    const dm = monDecal(mon, L.haoriMonCol || 0xe6dfcf);
    const TX = HSTAT.tx || (HSTAT.tx = {}); TX.mon = +((TX.mon || 0) + performance.now() - a0).toFixed(1);
    if (dm) { dm.castShadow = false; hp.add(dm); h.parts.mon = dm; }
  }
}
// 骨入りの体の母衣：部品の具足と同じ母衣の形（units_model.js の back）だけを束ね、胸の骨（swBack は胸の骨で読み替え）へ。顔・具足は足さない
const K744HORO = typeof location === 'undefined' || !/[?&]k744horo=0/.test(location.search);
const K744BAJO = typeof location === 'undefined' || !/[?&]k744bajo=0/.test(location.search);   // K744 馬上の侍も当世具足の形（?k744bajo=0 で前）
const K744NOREDO = typeof location === 'undefined' || !/[?&]k744redo=1/.test(location.search);   // 12/01 クラウドし：骨入りの体を作り直しの輪から外す
const F15ZA = typeof location === 'undefined' || !/[?&]f15za=0(&|$)/.test(location.search);   // 1.11 平たい顔：名の無い小袖の男の顔
const F15_OLDRE = typeof location === 'undefined' || !/[?&]f15old=0(&|$)/.test(location.search);   // 1.11 平たい顔：古い人形のまま残った名の無い兵を作り直す
const A6_REDO = typeof location === 'undefined' || !/[?&]a6=0(&|$)/.test(location.search);   // youken A6/H2：新しい具足が読めた後に前の形の人を一度だけ作り直す
const HORO_ONLY = new Set(['back']);
function k697Horo(h, P, L) {
  initHumanPalette();
  const g = crowdGeometry(P, L, HORO_ONLY);
  if (!g || !g.attributes.position.count) return;
  (h.cg || (h.cg = [])).push(g);
  const sk = new THREE.Skeleton(ALLB.slice(0, crowdInv.length).map((nm) => h.bones[nm] || h.bones[XB[nm]]), crowdInv);
  const m = new THREE.SkinnedMesh(g, UNIT_MAT);
  m.bind(sk, new THREE.Matrix4());
  m.castShadow = true; m.receiveShadow = true;
  m.boundingSphere = BSPH;
  m.name = 'k697horo';
  h.root.add(m);
  h.parts.horo = m;
}
function namedFarForm(h) {
  const Plo = lookParts(h.lookSrc || h.look, false);
  const g = Plo && crowdGeometry(Plo, Plo.look, null, true, true);
  if (!g) return;
  initHumanPalette();
  h.geoFar = g;
  (h.cg || (h.cg = [])).push(g);
  const sk = new THREE.Skeleton(ALLB.slice(0, crowdInv.length).map((nm) => h.bones[nm] || h.bones[XB[nm]]), crowdInv);
  const m = new THREE.SkinnedMesh(g, UNIT_MAT);
  m.bind(sk, new THREE.Matrix4());
  m.castShadow = true; m.receiveShadow = true;
  m.boundingSphere = BSPH;
  m.visible = false;
  h.root.add(m);
  h.parts.namedFar = m;
}
// 名のある将の遠近：遠い間は着せた部品を全部隠し、一回の形だけを見せる。近くへ戻る時は隠した物だけを戻す
function namedFarSwap(h, far) {
  const nf = h.parts.namedFar;
  if (far) {
    h.farHid = [];
    for (const p of [h.body, ...Object.values(h.parts)]) if (p && p !== nf && p.isObject3D && p.visible) { p.visible = false; h.farHid.push(p); }
  } else if (h.farHid) {
    for (const p of h.farHid) p.visible = true;
    h.farHid = null;
    if (h.hatOff && h.parts.hat) h.parts.hat.visible = false;
  }
  nf.visible = far;
  h.lodFar = far;
  h.skelDirty = true;
  carryFlag(h, true);
  if (!far) h.mw0 = null;
}
let crowdInv = null;
function initHumanPalette() {
  if (crowdInv) return;
  crowdInv = ALLB.map((nm) => restMatrix(XB[nm] || nm).clone().invert());
  humanInv.push(...crowdInv);
}
function dressCrowd(h, P, L, only = null, look = L) {
  const geo = crowdGeometry(P, L, only);
  // 遠く（と影）は units.js の軽い形をまとめた物
  const Plo = lookParts(look, false);
  const geoLo = crowdGeometry(Plo, L, only);
  // 遠く（HUM.lod より先）は、体（骨の入った人形・胴丸）を隠し、units.js の軽い体と顔まで一つの形にまとめる（骨組み一つ・描く回数一回・三角は一割ほど）
  h.geoFar = crowdGeometry(Plo, Plo.look, null, true, true);
  // この人が使う束の形（掃除 sweepCrowdGeos が、誰かが使っている間は表から外さないように。外すと同じ姿の次の人が形を作り直し、
  //   古い形はこの人が持ったまま残って二重になっていた：森部 70 秒で束の形 199（表）に対し生きている物 530・+90MB。10/20）
  h.cg = [geo, geoLo, h.geoFar];
  // 揺れる部品・顔の骨を足す（立ち姿では親の骨と同じ所）
  h.xb = {};
  const plateCount = kusaPlates(L).np;
  for (const [nm, par] of Object.entries(XB)) {
    if (nm.startsWith('swK') && Number(nm.slice(3)) >= plateCount) continue;
    const b = new THREE.Bone(); b.name = nm; b.matrixAutoUpdate = false;
    h.bones[par].add(b); h.xb[nm] = b; h.bones[nm] = b;
  }
  // 陣笠・鉢巻の傾き：人ごとに少し（深くかぶる・浅くかぶる、左右にも僅かに）。同じ顔が並んで見えないよう（兜は傾けない：固く締めるので）
  if (h.xb.swHat && /^(jingasa|jingasa_n|hachimaki)$/.test(L.hat || '')) {
    const sd = h.seed || 0;
    h.xb.swHat.matrix.makeRotationFromEuler(new THREE.Euler(((sd * 7.9) % 1 - 0.5) * 0.14, 0, ((sd * 17.3) % 1 - 0.5) * 0.26));
    // 同じ共有形でも笠の仕立てを変える。頭や顔の大きさ、材質の数は増やさない。
    if (L.hat !== 'hachimaki') {
      const brim = 0.94 + ((sd * 11.7) % 1) * 0.12;
      h.xb.swHat.matrix.scale(new THREE.Vector3(brim, 0.88 + ((sd * 5.3) % 1) * 0.24, brim));
    }
  }
  if (!crowdInv) crowdInv = ALLB.map((nm) => restMatrix(XB[nm] || nm).clone().invert());
  const sk = new THREE.Skeleton(ALLB.slice(0, crowdInv.length).map((nm) => h.bones[nm] || h.bones[XB[nm]]), crowdInv);
  const m = new THREE.SkinnedMesh(geo, true || namedKacchu(L) ? UNIT_MAT : nearCrowdMat(Math.floor(((h.seed || 0) * 11.3) % 1 * 4)));
  m.bind(sk, new THREE.Matrix4());
  // 影を受ける：笠が顔に、腕が胴に、胴が脚に落とす影で、体の厚みが出る（受けないと、日なたで平らに光る人形になる）
  m.castShadow = true; m.receiveShadow = true;
  m.boundingSphere = BSPH;
  h.root.add(m);
  h.parts.armor = m;
  h.F = P.F;
  if (L.menpoScan && KB?.menpo) dressMenpo(h);
  // 今の顔（遠くの顔）：僧兵以外は具足と同じ描き物に束ねる（描く回数を一人一回減らす）。近い形・遠い形・実写の顔の有る無しで四通りの形を持ち、描く直前に選ぶ
  //   僧兵は顔の形と材質を比叡山の場面が差し替えるので、これまで通り別の描き物
  //   iPhone も別の描き物に：顔は人ごとに違うので、束ねると一人ずつ体ごとの形（0.5〜1MB）を新しく作り、乱戦の作り直しで記憶を押していた（10/21）
  if (L.sohei || !P.face || memTight()) {
    lodGeo(m, geo, geoLo, h);
    h.parts.pface = attachBody(h, 'Head', P.face, SRC.fitH);
    if (h.parts.pface) { h.parts.pface.frustumCulled = true; h.parts.pface.castShadow = false; lodGeo(h.parts.pface, P.face, Plo.face); }
    return;
  }
  // 顔を束ねた形（geoF・geoLoF）は要る時に作る：実写の顔（scanOn）に替わった人には要らず、姿の種類ごとに二つ分の形と GPU の記憶を節約する
  let geoF = null, geoLoF = null;
  const faceGeo = () => geoF || (h.cg.push(geoF = crowdGeometry(P, L, only, true)), geoF);
  const faceLoGeo = () => geoLoF || (h.cg.push(geoLoF = crowdGeometry(Plo, L, only, true)), geoLoF);
  m.onBeforeRender = (r, s, cam) => {
    let want;
    if (h.lodFar) want = h.geoFar;
    else if (cam.isOrthographicCamera) want = geoLo;   // 影には顔を描かない（これまでと同じ）
    else {
      const e = m.matrixWorld.elements, c = cam.matrixWorld.elements;
      const d2 = (e[12] - c[12]) ** 2 + (e[13] - c[13]) ** 2 + (e[14] - c[14]) ** 2;
      // 簡素な貸し具足の足軽は 4m から軽い形（胴丸のスキャンも 3m から軽い形だった。胴・草摺・脚絆の形は遠くでも同じ寸法）
      // 実写の顔が見える近距離では胴も細かい曲面を保ち、顔だけが浮いて見える粗さの差をなくす。
      const near = h.scanOn ? Math.max(15, HUM.lod) : L.lacquer != null || L.oldGood ? 4 : HUM.lod;
      want = d2 < near * near ? (h.scanOn ? geo : faceGeo()) : (h.scanOn ? geoLo : faceLoGeo());
    }
    if (want.userData) want.userData.use = frameT0;
    if (m.geometry !== want) m.geometry = want;
  };
}
// K1360（12/26）：この兵が使う顔の絵を区切って先に描く（鍵は scanFace・crowdFace と同じ。前からある絵なら何もしない）
function* faceSteps(u) {
  if (!HEAD || !u.look) return;
  const P = F21LAZY ? lookPartsLazy(humanLook(u.look)) : lookParts(humanLook(u.look)), L = P.look;
  const named = L.hero || isNamed(L) || L.officer;
  const key = L.hero ? 'player' : named ? L.face : 'c' + (((L.nearFace ?? L.face) | 0) % 12) + '|' + (L.skin || 0) + (L.monk ? '|m' : '');
  if (headMats.has(key)) return;
  const [F] = faceShapeKey(key, L, P.F, named, 0);
  yield* headMaterialSteps(key, L, F);
}
// 近くの兵の顔を実写の顔に替える・戻す
function crowdFace(h, on) {
  if (!h.xb || !!h.scanOn === on) return;
  if (on && !h.parts.face) {
    if (!HEAD || madeFaces >= 1) return;   // 顔の絵は一コマに一つまで作る
    // 僧兵は剃った頭（裹頭の窓からは目元だけが見える）
    const named = isNamed(h.look);
    const key = named ? h.look.face : 'c' + (((h.look.nearFace ?? h.look.face) | 0) % 12) + '|' + (h.look.skin || 0) + (h.look.monk ? '|m' : '');
    // 新しい顔の絵を描くのは、人を作らなかったコマだけ（作る重さと描く重さを一コマに重ねない。次のコマで描く）
    if (!headMats.has(key) && madeThisFrame > 0) return;
    h.parts.face = scanFace(h, named ? h.look.face : key, h.look, h.F, named);
    if (!h.parts.face) return;
    if (h.look.menpoScan && KB?.menpo) dressMenpo(h);
  }
  h.scanOn = on;
  h.skelDirty = true;
  if (h.parts.face) h.parts.face.visible = on;
  if (h.parts.menpo) h.parts.menpo.visible = !h.lodFar;
  if (h.parts.pface) h.parts.pface.visible = !on && !h.lodFar;
}
// 遠い人の軽い形へ替える・戻す（体・胴丸・顔を隠し、甲冑の形を体ごとまとめた物に）
function setFar(h, far) {
  if (!h.geoFar || !!h.lodFar === far) return;
  if (h.parts.namedFar) { namedFarSwap(h, far); return; }
  if (!h.parts.armor) return;
  if (far) crowdFace(h, false);
  // 全身の形への交換と中の体の表示は同時に行う。
  // 描く直前まで交換を待つと、視野判定や影には胴を除いた古い形が渡る。
  const armor = h.parts.armor;
  if (far) {
    h.nearArmorGeometry = armor.geometry;
    // 中の体を隠す前に、共通の骨番号へ直した全身を渡す。
    armor.geometry = armor.userData?.humanBoneMap?.(h.geoFar) || h.geoFar;
  } else if (h.nearArmorGeometry) armor.geometry = h.nearArmorGeometry;
  h.lodFar = far;
  h.skelDirty = true;
  carryFlag(h, true);
  // 近くへ戻る時は、遠い間に辿らなかった指と手の骨の行列を次の一コマで必ず辿り直す（止まった人は skipHiddenMW が全部を飛ばし、手の皮だけ古い所へ帯のように伸びた）
  if (!far) h.mw0 = null;
  // 小袖・僧衣の束には中の体の手足が含まれない。遠目でもつながる下着を残す。
  if (!h.domaru) h.body.visible = !far || !!h.look.sohei || !!h.look.kosode;
  if (h.parts.domaru) h.parts.domaru.visible = !far;
  if (h.parts.gusoku) h.parts.gusoku.visible = !far;
  if (h.parts.menpo) h.parts.menpo.visible = !far;
  if (h.parts.pface) h.parts.pface.visible = !far && !h.scanOn;
}
// 絵札（efuda.js）に焼く時の姿：0 立ち・1 歩き（phase 0〜1）・2 駆け。細かい形に戻し、速さを強いて一度だけ骨を動かす
function efudaPose(h, mode, phase) {
  const u = h.u, sp = mode === 0 ? 0 : mode === 1 ? 1.3 : 4.5;
  setFar(h, false);
  h.spd = sp; h.gaitPhase = phase; h.last.copy(u.pos); h.closeGait = 0; h.gaitSide = 0; h.far = false; h.near = true;
  u.forceSpd = sp;
  // 構えは解いて焼く（立ち・歩きは槍を立て、駆けは構えて水平に）。敵との間合いの状態は一時に外して戻す
  const sv = { target: u.target, atk: u.atk, poseTarget: u.poseTarget, contactBrace: u.contactBrace, guard: u.guard, guarding: u.guarding, swing: u.swing, charging: u.charging };
  u.target = null; u.atk = null; u.poseTarget = null; u.contactBrace = 0; u.guard = 0; u.guarding = 0; u.swing = null; u.charging = mode === 2 ? sv.charging : null;
  h.upK = mode === 2 ? 0 : 1;
  try { gripPose(h, 1 / 240); driveHuman(h, 1 / 240, true, true); }
  finally { Object.assign(u, sv); }
}
// K831（12/08 クラウド）：絵札を焼く（efuda.js efudaBake）と、近くで動いている人の動きの状態（速さ h.spd・歩みの時計・担ぐ upK・構え・録った動きの時計と重さ・
//   骨の形・手と得物の位置・つなぎの跳ね消しの覚え）が、最後に焼いた「立ち」のまま残っていた。焼いた次のコマに、歩く・走る人が立ちの形から一コマで歩みへ戻り、
//   腕・前腕が 1.2〜2.7 rad 飛んだ（_k831_probe の記録：飛んだ前後で速さが 1.7→0.00・腕の枝が両手→担ぎに替わる。焼くのは数人ずつ同じコマ）。
//   焼く前の状態を覚えて、焼いた後に戻す（焼く絵は今のまま。数・画質は変えない）。?k831e=0 で前
const K831B = typeof location === 'undefined' || !/[?&]k831b=0(&|$)/.test(location.search);
const K831G = typeof location === 'undefined' || !/[?&]k831g=0(&|$)/.test(location.search);
const K831E = typeof location === 'undefined' || !/[?&]k831e=0(&|$)/.test(location.search);
const K831E_SKIP = new Set(['lodFar', 'poseReady', 'skelDirty', 'mwHold', 'poseHidden', 'showAt', 'built', 'seed']);
function efudaSave(h) {
  if (!K831E || !h || !h.animB) return null;
  const u = h.u, sv = { f: {}, q: [], p: [], acts: [], m: null, hd: null, wp: null, mp: h.model ? h.model.position.clone() : null, last: h.last ? h.last.clone() : null, k: null };
  for (const k in h) { const v = h[k]; if ((typeof v === 'number' || typeof v === 'boolean') && !K831E_SKIP.has(k)) sv.f[k] = v; }
  for (const b of h.animB) { sv.q.push(b.quaternion.clone()); sv.p.push(b.position.clone()); }
  const acts = [];
  if (h.act) for (const k in h.act) if (h.act[k]?.getEffectiveWeight) acts.push(h.act[k]);
  if (h.mc?.act) for (const k in h.mc.act) if (h.mc.act[k]?.getEffectiveWeight) acts.push(h.mc.act[k]);
  for (const a of acts) sv.acts.push([a, a.time, a.getEffectiveWeight(), a.timeScale]);
  if (h.mc) { sv.m = {}; for (const k in h.mc) { const v = h.mc[k]; if (typeof v === 'number' || typeof v === 'string' || v === null) sv.m[k] = v; } }
  if (u?.hand) sv.hd = [u.hand.position.clone(), u.hand.quaternion.clone()];
  if (u?.wpn) sv.wp = [u.wpn.position.clone(), u.wpn.quaternion.clone()];
  const S = h.k831; if (S) sv.k = { raw: S.raw.slice(), out: S.out.slice(), off: S.off.slice(), sp: S.sp.slice(), on: S.on.slice(), fresh: S.fresh };
  return sv;
}
function efudaRestore(h, sv) {
  if (!sv) return;
  const u = h.u;
  for (const k in sv.f) h[k] = sv.f[k];
  h.animB.forEach((b, i) => { b.quaternion.copy(sv.q[i]); b.position.copy(sv.p[i]); if (F63ONCE) ONCE.moved(b); b.updateMatrix(); });
  for (const [a, t, w, ts] of sv.acts) { a.time = t; a.setEffectiveWeight(w); a.timeScale = ts; }
  if (sv.m && h.mc) for (const k in sv.m) h.mc[k] = sv.m[k];
  if (sv.mp) h.model.position.copy(sv.mp);
  if (sv.last) h.last.copy(sv.last);
  if (sv.hd && u.hand) { u.hand.position.copy(sv.hd[0]); u.hand.quaternion.copy(sv.hd[1]); }
  if (sv.wp && u.wpn) { u.wpn.position.copy(sv.wp[0]); u.wpn.quaternion.copy(sv.wp[1]); }
  const S = h.k831; if (S && sv.k && S.n * 4 === sv.k.raw.length) { S.raw.set(sv.k.raw); S.out.set(sv.k.out); S.off.set(sv.k.off); S.sp.set(sv.k.sp); S.on.set(sv.k.on); S.fresh = sv.k.fresh; }
  else if (S) S.fresh = true;
  h.skelDirty = true;
}
efudaPose.save = efudaSave; efudaPose.restore = efudaRestore;
let madeFaces = 0;
let liveFrame = false;
let preTick = 0;
let preUnits = 1e9;
// 実写の顔を頭の骨に付ける（full：本人と武将。兵は軽い目）
function scanFace(h, key, L, F, full) {
  // 携帯の支度では近い二十四人だけ。戦中も新しい顔の絵は一コマ一枚。
  if ((faceWarmUnits && !faceWarmUnits.has(h.u)) || (!headMats.has(key) && madeFaces >= 1)) {
    if (full && !h.facePending) h.facePending = { key, L, F, full };
    return null;
  }
  const fresh = !headMats.has(key);
  if (fresh) madeFaces++;
  h.facePending = null;
  const a0 = performance.now();
  const r = scanFace0(h, key, L, F, full);
  // 戦の中で新しく描いた顔（支度で作り漏れた物）を数える（iphone-perf の「人作り」live）
  if (fresh && liveFrame) { HSTAT.liveFace = (HSTAT.liveFace || 0) + 1; HSTAT.liveFaceMs = (HSTAT.liveFaceMs || 0) + performance.now() - a0; }
  if (r) h.skelDirty = true;
  const TX = HSTAT.tx || (HSTAT.tx = {}); TX.scan = +((TX.scan || 0) + performance.now() - a0).toFixed(1);
  return r;
}
let humanQualityBase = null;
let humanQualityOverride = null;
let madeThisFrame = 0;
let frameT0 = 0;
let frameNo = 0;
// 一コマに作る数は時間で決める（一人は必ず。重い時は次のコマへ回す）
// makeCool：重い人を作った後は、その重さの分だけ次を作るのを休む（戦の始めに重いコマが続いて固まらないよう、重さを散らす）
let makeCool = 0;
let creationLeft = 3;
// 近くへ大勢が来た時（must の者が軽い形のまま待っている時）は、一コマに作る数と時間を増やして早く追いつく
let rush = 0;
// ただし一人を作るのに混んだ機械では 200ms を越える事がある。一コマに作るのは多くても二人・時間の枠の内だけ（一コマが何百 ms にならないよう）。
// 急ぐ時は、作った後の休み（makeCool）を短くして、コマの数で追いつく
// rushNear：画面の中・30m の内に、まだ軽い形の兵がいる時は休みを待たずに毎コマ一人ずつ作る（目の前に軽い形を残さない）
let rushNear = 0;
// rushFlat：画面の中・14m の内に、VAT にも骨の人にもなっていない兵（僧兵・名のある者など VAT に乗らない姿）がいる時は、
//   一コマの作りの時間を広げ二人まで作る（遅い機械で、目の前の兵が部品の姿のまま数秒残った。比叡山 10/29）
let rushFlat = 0;
const HUM_COOL_MS = 8000, apxH = () => (typeof window !== 'undefined' && window.__apx) || {};
let FRAME_NOW = 0;
const canMake = () => (makeCool <= 0 || rushNear > 0 || (rush > 0 && makeCool <= 2)) && madeThisFrame < (rushFlat > 0 ? 2 : 1);
// 作り直しで手放す人の骨の絵（boneTexture）を GPU から返す。three は skeleton.dispose() を呼ばない限り残す（設楽原・三木で 3 分に 100 枚ほど増え続けた。10/31）。
//   同じ骨をまた描く時は three が絵を作り直すので、使い回しの人でも害はない
function freeSkeletons(h) { h?.root?.traverse((o) => { if (o.isSkinnedMesh && o.skeleton && o.skeleton.boneTexture) o.skeleton.dispose(); }); }
function useHuman(u, force = false) {
  // 本物の胴丸を着るはずの人を、胴丸を読む前に作っていたら作り直す
  // 本人は、姿（look）が差し替えられた時（信長で遊ぶ時など）も作り直す。本人と名のある者は、作る数の枠に関わらず作り直す
  const keyMan = qualityKeeper(u);
  if (MEM_TIGHT && !keyMan && !u.human) borrowHuman(u);
  if ((!MEM_TIGHT || keyMan) && u.human && u.isPlayer && u.look && u.human.look !== u.look && u.human.lookSrc !== u.look && (force || keyMan)) { dropHuman(u); u.human.root.parent?.remove(u.human.root); releaseHumanBounds(u.human); freeSkeletons(u.human); u.human = null; }
  if (u.isPlayer && u.human && u.human.f95wait && K697.ready && K697S.ready && K705.ready) { dropHuman(u); u.human.root.parent?.remove(u.human.root); releaseHumanBounds(u.human); freeSkeletons(u.human); u.human = null; }   // K1226d（?f95hero=1）
  // 11/8 critic60 小田原 6：戦の途中（朝の場面）で本人の人を胴丸・具足の形へ作り直す間に、甲冑の無い茶色い裸の人形が写った。
  //   本人は作って四十秒を過ぎたら、形の格上げのための作り直しをしない（姿の差し替え＝上の行は従来どおり）
  const heroLocked = u.isPlayer && u._humanAt && (typeof performance !== 'undefined' ? performance.now() : 0) - u._humanAt > 40000;
  // K705④：K697 の体に着せた武将（h.k705）は胴丸・具足のスキャンを待たない（作り直しの輪にしない）。K705 が読めた後に前の作りの武将は一度だけ作り直す
  // K744（12/01 クラウドさ）：母衣を負った K697 の体（h.parts.horo）も同じ。名の無い侍（tier 1 以上）は wantsGusoku が真のため、スキャンが読めると K697 の侍を
  //   作り直す（二度目は K697 の体の上に胴丸・具足のスキャンが重なる＝今の侍の姿）。母衣の人は二度目も K697 になり、毎コマ作り直す輪で人が出なかった（40コマで39回）
  //   12/01 クラウドし：骨入りの体（h.k697）は胴丸・具足を重ねないので、スキャン待ちの作り直しから外す（外さないと作るたびに作り直す輪。?k744redo=1 で前）
  if (!heroLocked && (!MEM_TIGHT || keyMan) && u.human && (!u.human.k705 && k705Want(u, u.human.look) || !u.human.k705 && !(u.human.k697 && (u.human.parts.horo || K744NOREDO)) && (!u.human.domaru && DOMARU.ready && (wantsDomaru(u.human.look) || crowdDomaru(u.human.look)) || !u.human.gusoku && DOMARU.ready && GUSOKU.ready && (wantsGusoku(u.human.look, u) || heroGusoku(u.human.look, u)))) && (force || keyMan || canMake())) {
    dropHuman(u);
    u.human.root.parent?.remove(u.human.root);
    releaseHumanBounds(u.human);
    freeSkeletons(u.human);
    u.human = null;
  }
  // K697 手順5：座る人の形が読めた後に、前の作り（石の置物）で作った小袖姿の人は一度だけ作り直す
  //   携帯（MEM_TIGHT）は dropHuman が人を使い回しの池へ返して u.human を外すので、前の作りの人は池からも外して捨てる（池から前の作りを借り直したら、もう二回まで作り直す）
  // K697 手順5 の残り：名の無い侍大将（本陣の床几の将）も、K705 の形が読めた後に前の作りの人を一度だけ作り直す（携帯は使い回しの池からも外す）
  if (!heroLocked && u.human && !u.human.k705 && u.type === 'busho' && typeof u.human.look?.face !== 'string' && (u._bgRe || 0) < 3 && k705Want(u, u.human.look)) { u._bgRe = (u._bgRe || 0) + 1; const hh = u.human; dropHuman(u); humanPool.delete(hh); hh.root.parent?.remove(hh.root); releaseHumanBounds(hh); freeSkeletons(hh); u.human = null; }
  if (!heroLocked && u.human && !u.human.k697 && (u._zaRe || 0) < 3 && k697ZWant(u, u.human.look)) { u._zaRe = (u._zaRe || 0) + 1; const hh = u.human; dropHuman(u); humanPool.delete(hh); hh.root.parent?.remove(hh.root); releaseHumanBounds(hh); freeSkeletons(hh); u.human = null; }
  // youken A6/H2（12/03 クラウド Sanae）：新しい具足（kacchu7 の七種）が読める前（K705 の読みの途中）に作った足軽・侍は前の K697 の形のまま戦の終わりまで残り、
  //   姉川・設楽原で前の形と新しい形が混ざった。読めた後に、前の形の人を一度だけ作り直す（携帯は使い回しの池からも外す）。?a6=0 で前
  if (A6_REDO && K7_ON && !heroLocked && u.human && u.human.k697 && !u.human.k2 && !u.human.k705 && !u.human.k705s && !u.human.k697z && !u._k7Re && K705.ready && k7Ready()
    && (k697Want(u, u.human.look) || k697SWant(u, u.human.look)) && (force || keyMan || canMake())) { u._k7Re = 1; const hh = u.human; dropHuman(u); humanPool.delete(hh); hh.root.parent?.remove(hh.root); releaseHumanBounds(hh); freeSkeletons(hh); u.human = null; }
  // 1.11「平たい顔」（12/05 クラウド F15）：足軽・侍の骨入りの体（K697・K705 の当世具足）が読める前に古い胴丸の人形で作った名の無い兵は、読めた後も作り直されず
  //   古い人形の顔（白く平たい面）のまま戦の終わりまで残った（オンラインの模擬合戦 平原：始めの数秒に作った侍 2 人が 20/40秒に 2〜8m で 18 回）。上の A6 は前の K697 の形だけを見ていた。
  //   読めた後に、古い人形の兵を一度だけ作り直す（携帯は使い回しの池からも外す）。?f15old=0 で前
  if (F15_OLDRE && !heroLocked && u.human && !u.human.k697 && !u.human.k705 && !u.human.k705s && !u.human.k697z && !u._oldRe
    && (K697.ready && k697Want(u, u.human.look) || K705.ready && k697SWant(u, u.human.look)) && (force || keyMan || canMake())) { u._oldRe = 1; const hh = u.human; dropHuman(u); humanPool.delete(hh); hh.root.parent?.remove(hh.root); releaseHumanBounds(hh); freeSkeletons(hh); u.human = null; }
  if (!u.human) {
    if (MEM_TIGHT && !keyMan && !u._humanBuild && humanPool.size + humanBuilding.size >= SKIN_MAX && !evictIdlePooled(u)) return false;
    if (!force && (!canMake() || creationLeft <= 0)) return false;
    // 形がまだの兵は、このコマでは形を一段だけ作り、人にするのは次のコマ以後（一人の重さを数コマに分ける）。
    //   形が既にある姿なら段はすぐ済むので、同じコマで人にする。本人は待たせない
    if (!force && !u.isPlayer && !shapesReady(u)) {
      const p0 = performance.now();
      preStep(u, Math.max(0, creationLeft));
      creationLeft -= performance.now() - p0;
      if (!shapesReady(u) || creationLeft <= 0) { madeThisFrame++; HSTAT.splitN = (HSTAT.splitN || 0) + 1; return false; }
    }
    madeThisFrame++;
    const t0 = performance.now();
    if (force) { u._humanBuild?.return(); u._humanBuild = null; u._humanBuildLook = null; u.human = makeHuman(u, u.look || {}); if (u.isPlayer) u._humanAt = performance.now(); }
    else {
      if (!u._humanBuild || u._humanBuildLook !== u.look) {
        u._humanBuild?.return();
        u._humanBuild = buildHuman(u, u.look || {}); u._humanBuildLook = u.look; u._humanBuildMs = 0;
      }
      let step;
      do { step = u._humanBuild.next(); } while (!step.done && performance.now() - t0 < creationLeft);
      const spent = performance.now() - t0;
      creationLeft -= spent; u._humanBuildMs += spent;
      if (!step.done) { HSTAT.splitN = (HSTAT.splitN || 0) + 1; return false; }
      u.human = step.value; u._humanBuild = null; u._humanBuildLook = null; if (u.isPlayer) u._humanAt = performance.now();
    }
    const took = force ? performance.now() - t0 : u._humanBuildMs;
    u._humanBuildMs = 0;
    HSTAT.makeMs += took; HSTAT.makeN++; HSTAT.makeMax = Math.max(HSTAT.makeMax, took); if (liveFrame) { HSTAT.liveMake = (HSTAT.liveMake || 0) + 1; HSTAT.liveMakeMs = (HSTAT.liveMakeMs || 0) + took; HSTAT.liveMakeMax = Math.max(HSTAT.liveMakeMax || 0, took); }
    if (!force) makeCool = Math.min(20, Math.floor(took / (rush > 0 ? 30 : 12)));
    if (!u.human) return false;
    u.mesh.add(u.human.root);
    if (!force && !u.isPlayer && COMPILE) { try { if (COMPILE(u.human.root)) u.human.showAt = frameNo + 3; } catch (e) { /* 作り始められなくても、描く時に作る */ } }
  }
  const h = u.human;
  // 絵の仕組みの出来上がりを待つ間は、軽い形のまま
  if (h.showAt > frameNo && !force) { if (!humans.has(h)) h.root.visible = false; return false; }
  // 11/22 K626：幕の内の下稽古では、裏で組んでいる描き方が出来上がるまで見せない（出来る前に描くと、描く所で組み上がりを待って止まる）
  if (!force && HSTAT.formForce && h.progWait !== false && HSTAT.humanReady && !humans.has(h)) {
    if (!HSTAT.humanReady(h.root) && (h.progWait = (h.progWait | 0) + 1) < 40) { h.root.visible = false; return false; }
    h.progWait = false;
  }
  // 馬上の人は鞍の入れ物（u.seat）に入れる
  const par = u.mounted && u.seat ? u.seat : u.mesh;
  if (h.root.parent !== par) par.add(h.root);
  if (!h.root.visible || !humans.has(h)) {
    h.root.visible = true; h.poseHidden = false; h.skelDirty = true;
    // 12/24 F24（1.11「槍が手から浮く」iPad 縦 820×1180・?f24hd=1・既定は切）：骨の人を見せ直す時、兵の得物の束（u.hand）が前の留め（F11・F18・F85・馬上の下げ）の
    //   止めた行列のまま残っていると、一度も動かしていない骨の手（束の位置の値どおり）から柄だけが 0.9〜1.05m 離れて描かれた（郡山 2.1・3 秒の侍・drove 偽・
    //   束の自動の行列が切れ）。見せ直す時は束を自動の行列へ戻す（位置・向きの値は units.js の物のまま。形・色・大きさは変えない）
    if (F24HD && u.hand && !u.hand.matrixAutoUpdate) { u.hand.matrixAutoUpdate = true; u.hand.matrixWorldNeedsUpdate = true; h.mtMat = false; }
    // 戻した亡骸も最後の倒れ姿を一度作ってから止める。
    h.still = false; h.drove = false;
    humans.add(h); h.last.copy(u.pos); h.acc = 1;
    // 焼いた動きから替わる時は、同じ歩みの割合と速さから始める（足が跳ねない）
    // K831（12/08 クラウド）：焼いた動き（VAT）・軽い姿から人へ戻る時、速さは VAT に入った時（何十秒も前）の値か 0 のままで、歩いている兵が
    //   一コマ「立ち」になってから歩みへ戻り、前腕・上腕が 1.3〜2.3 rad 飛んでいた（_k831_probe：歩き→止まりの飛びは全部この戻り）。今の体の速さから始める。?k831b=0 で前
    if (u.vatOn && u.vat) { h.gaitPhase = u.vat.phase; h.spd = u.vat.sp; }
    if (K831B && u.vel && !u.mounted && u.alive && !u.dying) h.spd = Math.min(12, Math.hypot(u.vel.x, u.vel.z));
    h.root.updateWorldMatrix(true, false);
    h.root.updateMatrixWorld(true);
  }
  if (u.body) u.body.visible = false;
  if (u.legL) { u.legL.visible = false; u.legR.visible = false; }
  carryFlag(h, true);
  syncArmorWear(u, ARMY?.hideBlood);
  return true;
}
function disposeBattleHumans(rt, resources) {
  blanks.length = 0; blankTask = null;
  efudaDispose(rt.army.units);
  for (const h of humanPool) resources.add(h.root);
  evictedRoots.push(...disposeHumanRootsAbort());   // 途中の片付けの根も、戦の終わりの片付けで返す
  for (const r of evictedRoots) resources.add(r);
  evictedRoots.length = 0;
  for (const u of rt.army.units) {
    const h = u.human;
    if (h) {
      resources.add(h.root);
      dropHuman(u);
      h.mixer?.stopAllAction();
      h.mixer?.uncacheRoot(h.model);
      h.root.parent?.remove(h.root);
      releaseHumanBounds(h);
      u.human = null;
    }
    u._humanBuild?.return(); u._humanBuild = null; u._humanBuildLook = null; u._hq = null;
  }
  for (const h of humanPool) {
    h.mixer?.stopAllAction(); h.mixer?.uncacheRoot(h.model);
    h.root.parent?.remove(h.root);
  }
  humanPool.clear(); humanBuilding.clear();
  // 12/23 F51（K564 戦の後に前の戦を掴む・?f51leak=1 で入・既定は切）：動いている骨の人の並び（humans_combat.js の humans）は dropHuman でしか外れず、
  //   上の輪は「兵がまだ骨の人を持っている」時だけ外すので、兵から外れた骨の人（池から貸し替えた・作り直した人）が並びに残り、その h.u（前の戦の兵）→組→兵→場面
  //   →World→前の戦（Battle）が丸ごと残った（iPad の道・四本の旗〔?f44leak・f56leak・f63leak・f18leak〕入りの d11 設楽原 20 秒で、ヒープの写しの根からの一番短い道）。
  //   戦を出る時に並びに残った人も片付けて並びを空にする（次の戦は並びを一から作るので、遊ぶ間の動きは同じ）
  if (F51LEAK) { for (const h of humans) { h.mixer?.stopAllAction(); h.mixer?.uncacheRoot(h.model); h.root.parent?.remove(h.root); resources.add(h.root); h.u = null; } humans.clear(); }
  if (lastArmy === rt.army || ARMY === rt.army || !lastArmy) {
    for (const h of horsesOn) detachReal(h);
    horsesOn.clear(); humanWanted.clear(); horseWanted.clear();
    humanCandidates.length = humanNear.length = horseCandidates.length = 0;
    // 次の戦の組み立て前に、選び直し用の控えからも前の軍勢を外す。
    humanSelection.army = null; humanSelection.quality = null; humanSelection.count = -1;
    // 12/25 F24（K564・?f24leak=1・既定は切）：選び直しの控えは本人の相手（target・振り・打ち・組み）も覚えていて、戦を出た後も前の戦の兵を掴み、
    //   兵 → 隊（group）→ 戦（Battle）まで残した（iPad 縦の織田の続けて遊ぶ流しで稲生・桶狭間の後に一度ずつ。_f84_eph_path の道：humanSelection.swingTarget → Unit → _despFoe → group → _atFoT → Battle）。一緒に外す
    if (F24LEAK || F84EXIT) { humanSelection.target = humanSelection.swingTarget = humanSelection.atkTarget = humanSelection.bindTarget = null; }   // 12/27 F84：?f84dom=1 でも外す（?f24leak は出す組の外。終わりの札まで遊んだ設楽原が、この控えから題でも次の戦でも残っていた）
    humanUnitRefs.length = humanUnitStates.length = 0;
    for (const c of humanCandidatePool) c.u = null;
    for (const c of humanNearPool) c.h = null;
    lastArmy = null; setHumanArmy(null); setHumanWorld(null); faceWarmUnits = null;
  }
  // 名前のある顔も含めて持ち越さない（保持する顔は零枚、上限十二枚以内）。
  // 形のキャッシュも参照を切り、前の戦の頂点配列を回収できるようにする。
  for (const cache of humanCaches()) {
    resources.add(cache); cache.clear();
  }
  resetCrowdSweep();
  resources.add(crowdMats); crowdMats.length = 0;
  clearHumanGeoMaps(); faceStyles.clear();
  if (HR) {
    resources.add([HR.mats, HR.tack]); HR.mats.clear(); HR.tack.clear();
    for (const horse of HR.pool) {
      resources.add([horse.holder, horse.extra]);
      horse.mixer?.stopAllAction(); horse.mixer?.uncacheRoot(horse.sc);
    }
    HR.pool.length = 0;
  }
  if (farSpScene === rt.scene) {
    for (const w of farSpHid) w.layers.enable(0);
    for (const e of farSp.values()) { e.im.parent?.remove(e.im); e.im.dispose(); }
    farSp.clear(); farSpHid.clear(); farSpNow.clear(); farSpScene = null;
  }
}
// 毎コマ：本人・カメラの近くの兵・名のある武将を骨の入った人で描く（battle.js から）
let lastArmy = null;
let farSpScene = null;function farSpears(rt) {
  const scene = rt.scene || (rt.world && rt.world.scene);
  if (!scene) return;
  if (farSpScene !== scene) { for (const e of farSp.values()) { if (e.im.parent) e.im.parent.remove(e.im); e.im.dispose(); } farSp.clear(); farSpHid.clear(); farSpScene = scene; }
  for (const e of farSp.values()) e.n = 0;
  farSpNow.clear();
  const nearRadius = rt.def.nearSpearBatchRadius || 0, camera = rt.camera?.position;
  // どちらの指定でも、場面の行列が揃った後に兵の束で体と一緒に描く。
  // 近い味方を隠す処理にも従い、描く時の骨と逆行列を揃える。
  // 更新中の別の束へも写すと、手元を離れた槍が二重に残る。
  const drawWithArmy = !!(rt.world?.def.attachedFarSpears || rt.world?.def.drawTimeUnitParts);
  for (const h of humans) {
    if (drawWithArmy) break;
    const u = h.u, w = u && u.wpn;
    if (!h.lodFar || !w || !w.isMesh || w.userData.kind !== 'spear' || u.isPlayer || !w.visible || !w.parent || !h.root.visible || w.userData.flex?.on || w.userData.bow || w.userData.ram || !w.material || w.material.transparent) continue;
    // 指定した戦だけ、近い槍は元の網で描く。描く直前に持ち主や槍を避けた時も、
    // 別の束に写した柄だけが残らない。遠い列のまとめ描きと共有する形・材質は保つ。
    if (nearRadius && camera && (u.pos.x - camera.x) ** 2 + (u.pos.z - camera.z) ** 2 < nearRadius * nearRadius) continue;
    const key = w.geometry.uuid + '|' + w.material.uuid;
    let e = farSp.get(key);
    if (!e) {
      const im = new THREE.InstancedMesh(w.geometry, w.material, 96);
      im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.count = 0;
      scene.add(im);
      e = { im, n: 0 }; farSp.set(key, e);
    }
    if (e.n >= e.im.instanceMatrix.count) continue;
    w.updateWorldMatrix(true, false);
    e.im.setMatrixAt(e.n++, w.matrixWorld);
    farSpNow.add(w);
    if (!farSpHid.has(w)) { farSpHid.add(w); w.layers.disable(0); }
  }
  for (const w of farSpHid) if (!farSpNow.has(w)) { w.layers.enable(0); farSpHid.delete(w); }
  for (const e of farSp.values()) { e.im.count = e.n; e.im.instanceMatrix.needsUpdate = true; e.im.visible = e.n > 0; }
}
// 本物の兵の足もとを、カメラに近い順に 32 人まで REAL_PTS へ（40m の内だけ）。軽い兵はその 1.5m の内に描かない（world_army_shader.js）
const _rpD = new Float32Array(32), _rpX = new Float32Array(32), _rpZ = new Float32Array(32);
function realPoints(units, cx, cz) {
  let n = 0;
  for (const u of units) {
    if (u.gone || u.isStruct || !u.alive || !u.pos) continue;
    const dx = u.pos.x - cx, dz = u.pos.z - cz, d = dx * dx + dz * dz;
    if (d > 1764 || (n === 32 && d >= _rpD[31])) continue;
    let i = n < 32 ? n++ : 31;
    while (i > 0 && _rpD[i - 1] > d) { _rpD[i] = _rpD[i - 1]; _rpX[i] = _rpX[i - 1]; _rpZ[i] = _rpZ[i - 1]; i--; }
    _rpD[i] = d; _rpX[i] = u.pos.x; _rpZ[i] = u.pos.z;
  }
  const V = REAL_PTS.value;
  for (let k = 0; k < 16; k++) {
    const a = 2 * k, b = a + 1;
    V[k].set(a < n ? _rpX[a] : 1e5, a < n ? _rpZ[a] : 1e5, b < n ? _rpX[b] : 1e5, b < n ? _rpZ[b] : 1e5);
  }
}
// 12/01 K738（6章の手3）：毎コマの巡りは for…of（入れ物）でなく番号で読む。馬の Map は [h, u] の分け取りでなく外に置いた関数を forEach に渡す（同じ順・同じ値）
function placeExtrasEach(u, h) {
  if (h.userData.horse.real && h.userData.horse.real.on && !(u && u.offscreen && !u.isPlayer && !window.__apx?.notack0)) placeHorseExtras(h, u);
}
const ARMS_FAR = typeof location === 'undefined' || !/[?&]armsfar=0/.test(location.search);
// 12/17 MacBook Kaito（重さの選択肢①・docs/status/perf_options_1217.md）：iPhone の Safari で骨の人の更新が一コマ 26ms。どこが重いかを割って測る（HSTAT.sub に区ごとの累計 ms・HSTAT.subF にコマ数。autoplay が humSub に書く）。数えるだけで動きは同じ
let _hmT = 0;
function hm(k) { const n = performance.now(), S = HSTAT.sub || (HSTAT.sub = {}); S[k] = (S[k] || 0) + n - _hmT; _hmT = n; }
// 12/24 F12（?f12rng=1・?f12kiba=1・既定は切）：骨の人の組み立てと動きは見た目の乱数で回す（戦の乱数を減らさない・f12_rng.js）
function updateHumans(rt, dt) { return visRun(updateHumans0, null, [rt, dt]); }
// K1360（12/26）：札の間の支度で、遠くの兵の姿の作りだけを区切って先に進める（まだ残れば true。残りは updateHumans が同じ物を作る）
// K1360：札・会話を読む間、焼く作り物の人の支度だけを一つ進める（crowd_vat.js vatRigStep）
function warmVatRig(rt) { return visRun(() => { liveFrame = false; setHumanWorld(rt.world); setHumanArmy(rt.army); return vatRigStep(); }, null, []); }
function warmVatLooks(rt, cut) { return visRun(() => { liveFrame = false; setHumanWorld(rt.world); setHumanArmy(rt.army); const t0 = performance.now(); if (vatSelect(rt, 0, cut)) return true; const c = rt.camera?.position; if (c) for (const u of rt.army.units) { if (!u.pos || (u.pos.x - c.x) ** 2 + (u.pos.z - c.z) ** 2 > 14400) continue; vatCanNear(u); if (performance.now() - t0 > cut) return true; } return false; }, null, []); }
function updateHumans0(rt, dt) {
  liveFrame = dt > 0;
  madeThisFrame = 0; madeFaces = 0; frameT0 = performance.now(); frameNo++; if (makeCool > 0) makeCool--;
  _hmT = frameT0; HSTAT.subF = (HSTAT.subF || 0) + 1;
  sweepCrowdGeos(frameT0);
  // 重さ（12/04 F02）：返した人の片付けの続き（一コマ 1.5ms まで）。場面が替わっていたら根を戻す（戦の終わりの片付けが拾う）
  if (disposeHumanRootsBusy()) { try { const r = disposeHumanRootsStep(rt.army, [...humanPool].map((h) => h.root)); if (r === true) HSTAT.evictFlush = (HSTAT.evictFlush || 0) + 1; else if (r) evictedRoots.push(...r); } catch (e) { console.warn('返した人の片付け', e); } }
  // 支度の後も必要な人は、一コマ一人ずつ作る。開戦直後も作成量を増やさない。
  HUM.budget = 4;
  setHumanWorld(rt.world); setHumanArmy(rt.army);
  // 中景（8m〜）の兵は焼いた動きで描く。骨の人を作る候補から外す（crowd_vat.js）
  hm('pre'); vatSelect(rt, dt); hm('vat');
  const player = rt.player && rt.player.u; evictPlayer = player ? new WeakRef(player) : null;
  // 軽い兵を隠す輪は手前の LIGHT_HIDE_R だけ（11/2 夕。本物の人の輪 realNear と分ける）
  if (player) { ARMY_REAL_P.value.set(player.pos.x, player.pos.z); ARMY_REAL_R.value = Math.min(realNear(), LIGHT_HIDE_R); }
  if (player && (frameNo & 3) === 0) realOccUpdate(player.pos.x, player.pos.z, rt.army.units, K1392);   // K1392：本物の立つ升だけ軽い兵を隠す
  // 前の描画で作成待ちになった兵は、出来るまで既存の軽い姿へ戻す。
  for (let _a = rt.army.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.humanPending && u.mesh) { u.mesh.visible = !u.gone && !u.camHidden && !u.imp; u.humanPending = false; }
  // 軽い兵を押し出す輪の中心（カメラの場所）
  if (rt.camera) ARMY_P.value.set(rt.camera.position.x, rt.camera.position.z);
  if (MID_NEAR && rt.camera) realPoints(rt.army.units, rt.camera.position.x, rt.camera.position.z);
  // 布をはためかせる風（突風の強さで、止んだ時も少しは揺れる）
  GRIME.value = Math.min(1, Math.max(0, (rt.t || 0) / 360));
  // 11/19 K365 クラウド38：旗と幟の布の古び（units_flags.js FLAG_AGE）。長い籠城・陣の戦ほど褪せて汚れ、裾がほつれる。ほかの戦も少しは使い込んだ布
  FLAG_AGE.value = FLAG_AGE_OFF ? 0 : FLAG_AGE_BY[rt.def?.key || rt.def?.id] ?? 0.18;   // ?flagage=0 で前
  nearSurfaceBlood(rt.army.hideBlood);
  CLOTH_W.value.set(WIND_STATE.dirX, WIND_STATE.dirZ, Math.max(0.25, Math.min(1.8, WIND_STATE.gust ?? 1)), WIND_STATE.t || 0);
  const army = rt.army, cam = rt.camera;
  // 戦が替わったら、前の戦の人と馬を忘れる
  if (army !== lastArmy) {
    faceWarmUnits = COARSE && cam ? new Set(preparationUnits(rt, cam).slice(0, 24)) : null;
    for (const h of humans) dropHuman(h.u);
    for (const h of horsesOn) detachReal(h);
    horsesOn.clear(); humanWanted.clear(); humanCandidates.length = humanNear.length = 0;
    horseWanted.clear(); horseCandidates.length = 0; lastArmy = army; makeCool = 0;
    humanSelection.army = null; humanUnitRefs.length = humanUnitStates.length = 0;
    for (const c of humanCandidatePool) c.u = null;
    for (const c of humanNearPool) c.h = null;
  }
  if (dt > 0) {
    faceWarmUnits = null;
    rt.humanPreparationCap = Infinity;
  }
  creationLeft = rushFlat > 0 ? 12 : 3;
  if (Number.isFinite(rt.humanPreparationCap)) {
    let prepared = 0;
    for (const u of army.units) if (u.human) prepared++;
    if (prepared >= rt.humanPreparationCap) creationLeft = 0;
  }
  hm('prep'); const horses = updateHorses(rt); hm('horses');
  try {
    efudaFrameStart(); humansStep(rt, dt, army, cam); hm('step'); farSpears(rt); hm('spears');
    efudaUpdate(rt.scene, rt.world, army.units, army.time); hm('efuda');
    // 戦の途中も、人を作らず新しい顔も描かないコマに、もうすぐ人になる兵（援軍・寄せ手）の形を一段ずつ前もって作る
    //   一人を作るコマに部品の形づくりと束ね（4倍遅くで 10〜20ms）が重ならない。一コマに一段だけ。近い者が済めば何もしない
    const nU = army.units.length, grewU = K0101Y && nU - preUnits >= 3; preUnits = nU;   // 1/01 一コマの山：組が一度に出たコマには形の先作りを重ねない（次の番で作る）
    const quiet = !grewU && creationLeft > 0 && madeThisFrame === 0 && madeFaces === 0 && HUM.primed;
    blankQuiet = quiet && (!cam || preTick === 0);   // F21：形の先作りと別のコマに、素の人を一段（下の formGuard が人を作らなかったコマだけ）
    if (quiet && cam && (preTick = (preTick + 1) & 1) === 0)
      prefetchLook(army.units, cam.position.x, cam.position.z, memTight() ? SKIN_OUT + 10 : HUM_Q.high.near + 14);   // iPhone は絵札の境の少し外まで（その先の兵は人にしない）
  } finally {
    if (player) for (let _a = army.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
      if (u.gone || !u.mesh || u.type === 'dummy' || (u.human && u.human.root.visible)) continue;
      if (hyp2(u.pos.x - player.pos.x, u.pos.z - player.pos.z) <= realNear() ||
          (cam && hyp2(u.pos.x - cam.position.x, u.pos.z - cam.position.z) <= realNear())) {
        // 骨のある姿がまだ用意できない時は、既存の軽い姿を残す。
        // 近いという理由だけで消すと、姿のない兵が槍を打ち込む。
        u.mesh.visible = !u.camHidden && !u.imp; u.humanPending = false;
      }
    }
    // 鐙・手綱は乗り手の骨が動いた後で置く
    //   画面の外（乗り手の囲み 6m の球が視野に掛からない）の馬の手綱・鐙は置き直さない。画面に入ったコマで置く（10/27）
    hm('prefetch+vis');
    ropeFrameStart();   // 紐の束（全頭で材質ごとに一つ）を毎コマ数え直す
    if (cam) rankHorseEyes(horses, cam);
    horses.forEach(placeExtrasEach); hm('tack');
    // K697 手順3 の残り（11/28 クラウド騎馬）：骨の人にならない遠い騎馬の乗り手を、近くの K697 の騎馬から焼き付けた形へ（k697_kiba_far.js・?k697kf=0 で前）
    if (cam) kibaFar(rt, soldierTint);
    hm('kiba'); if (cam) horseVatFrame(rt); hm('hvat');   // K736：骨の動きを焼いた束の馬（horse_vat.js）の行列と行を入れる
  }
  formGuard(army, cam, HUM.on && HUM.ready && HUM.primed); hm('guard');
  if (F53LAG) f53StdGuard(army);   // 12/12 F53：骨の人の選びは隊旗の更新の後に体を隠すので、体の描かれない旗持ちの隊旗をここで隠し直す（?f53lag=1）
  if (blankQuiet && madeThisFrame === 0) blankTick();
  blankQuiet = false;
  // 待っていた片付けは、一秒の定期巡回を待たず、分割処理が空いたコマで再判定する。
  if (player && ++evictTick % 60 === 0) evictHidden(army, player);
  else if (player && army._hiddenEvictPending && !disposeHumanRootsBusy()) evictHidden(army, player);
  hm('evict');
  HSTAT.ms = performance.now() - frameT0;
}
// 隠れた本物の人（骨入り）は兵ごとに持ち続けるので、戦が進むほど増える（桶狭間で2分に92→108、見えるのは18）。
// 携帯は中身が重さで落ちるので、見えない人を遠い順に捨てる（骨の絵も返す）。近づけば作り直す（10/19）
let evictTick = 0;
// 人を手放す前に：霧の手前の兵は VAT へ渡し、渡せない間は人のまま残す（部品の姿にも、消えた姿にもしない。no_pop）
//   VAT へ渡せた時は setOn が人を手放す。戻り値 true は「ここでは手放さない」
// K153・K615①（12/04 Fable 係 F02・kaito「近くに人形を出さない・近づくと急に本物に替わる」）：霧の薄い戦（関ヶ原・設楽原など 霧の端 250m・見通し 80m）では、
//   本人の見通しの外で描かれない騎馬・旗持ち（units.js の _fogSee が偽＝体ごと隠す）が「霧の手前」として骨の枠（携帯 十二〜十六）を握ったまま放さず、
//   目の前 11〜15m の旗持ち・倒れた侍が枠を取れずに部品の体（人形）で写り、枠が空いたコマに急に本物へ替わっていた（関ヶ原 35秒：枠十二のうち 120m・140m の旗持ちが二つ）。
//   描かれない兵（見通しより 10m より先）は骨の枠の先取りから外し、持っている人も手放す。本人・名のある将（枠の外）・交戦相手は前のまま。?k153slot=0 で前
const K153_SLOT = typeof location === 'undefined' || !/[?&]k153slot=0(&|$)/.test(location.search);
const fogHidP = { x: 0, z: 0, r2: Infinity }, yieldList = [];
function fogHid(u) {
  if (!K153_SLOT || u._fogSee !== false || u.isPlayer || fogHidP.r2 === Infinity) return false;
  const dx = u.pos.x - fogHidP.x, dz = u.pos.z - fogHidP.z;
  return dx * dx + dz * dz > fogHidP.r2;
}
function keepForm(u, cx, cz) {
  if (u.gone || !FLAT.on || u.efuda || !u.human || !humans.has(u.human)) return false;
  if (fogHid(u) && !qualityKeeper(u)) return false;
  if (Math.hypot(u.pos.x - cx, u.pos.z - cz) >= FLAT.far + uttaSpot.pad) return false;   // K1889：撃った先を寄せて見せる間、目が前後する分だけ余して持つ
  if (vatOverflow(u) && humans.has(u.human)) {
    dropHuman(u);
    if (u.body) u.body.visible = false;
    if (u.legL) { u.legL.visible = false; u.legR.visible = false; }
  }
  return true;
}
// 霧の手前に部品だけの兵（骨の人・VAT・絵札・束のどれでもない）を描かない。倒れた・止まった兵も（units.js の見え方の決まりを通らない者も）ここで見る。
//   1) 焼いた動き（VAT）へ渡す　2) 一度でも本物の形で見えた兵は、骨の人をその場で作る（消さない）　3) まだ見えていない兵だけ、形が出来るまで出さない
const FORM_FORCE = 2;
const F12KIBA = typeof location !== 'undefined' && /[?&]f12kiba=1(&|$)/.test(location.search);   // 12/24 F12：開幕の近い兵を待たせず作る（既定は切）
const K153_DIE = typeof location === 'undefined' || !/[?&]k153d=0(&|$)/.test(location.search);
const F04WAIT = typeof location === 'undefined' || !/[?&]f04wait=0(&|$)/.test(location.search);
// 12/27 クラウド F51（三編 48 戦×iPhone 874 の四つの組で一つ残った型：香椎 77 秒・31m の降りた騎馬の侍＝倒れて骨の枠の譲り（k153Yield）で人を手放したが、
//   姿の焼きがまだで束にも載れず部品の体）：?f51and=2 の時は端末を問わず、姿の焼き待ち（vatPending）の兵には骨の枠を譲らせない（焼けて束に載れるまで人のまま）。既定は切
const F51AND2_H = typeof location !== 'undefined' && /[?&]f51and=2(&|$)/.test(location.search);
// 12/25 K1295（Kaito zensen・kaito「目の前で湧く・消える」・全戦共通）：一度本物の姿で見えた兵（_formSeen）が、姿の替わり目（骨の人の作り待ち・一コマ二人の上限・枠の譲り）で
//   霧の手前なのに数コマ〜二十数コマ隠れてから戻っていた（長島 bot 205秒：2m で 22コマ・17m で 11コマ）。12/25 の数え（長島 70秒・描く・携帯）で、隠れてから戻るのは全部 倒れた兵（亡骸）＝骨の人の枠を譲った後に体ごと消え、枠が戻ると現れていた。替わり目の間は隠さず今の体のまま見せ続け、姿が出来たらそのコマで替える。
//   今の体で見せ続けるのは最後に本物の姿だった時から K1295_SEC 秒まで（それを過ぎても姿が出来ない兵は前の通り隠す＝古い体のまま立ち続けさせない）。亡骸は秒の上限なし（五秒の上限つきの長島 700秒で、上限を過ぎた亡骸が 27 回 隠れてから戻った。亡骸は共通の薄れで片付く）。?k1295=0 で前
const K1295 = typeof location === 'undefined' || !/[?&]k1295=0(&|$)/.test(location.search), K1295_SEC = 5;   // 12/05 F04：焼き待ちの兵を隠さない
// 12/12 F53（鳥取 夜 72m）：ここで体を隠す旗持ちの隊旗は、隊旗の更新（battle.js updateStandards・兵の更新の後）より後なので一コマ立ったまま残った。同じ所で隊旗も隠す（次の隊旗の更新が出し直す）。?f53lag=1 で入れる（既定は切）
const F53LAG = typeof location !== 'undefined' && /[?&]f53lag=1(&|$)/.test(location.search);
const F04SEEN = typeof location === 'undefined' || !/[?&]f04seen=0(&|$)/.test(location.search);   // 12/09 F04：焼き待ちで見せただけの兵に「一度見えた」印を付けない（越前・刀根坂の槍浮き）
const K153_DY = typeof location === 'undefined' || !/[?&]k153dy=0(&|$)/.test(location.search);
// 12/16 クラウドわ（重さ・桶狭間 実機 16.5fps）：枠を譲った遠い兵（枠の外・霧の手前の帯）は三秒で formGuard が骨の人を作り直し、次のコマの飢え（近い兵が枠待ち）でまた譲る、を繰り返していた
//   （桶狭間 60〜95秒：同じ十九人を百十二回作り直し・騎馬は一騎十回・譲り 100 回＝池の返しと作り直しの元のほぼ全部）。三秒の間に飢えがまだ続いていれば、譲りを三秒延ばす（その間も部品の体で見せる）。?k1216kh=0 で前
// 12/19 F08（1.11 遠くの角ばった兵・引きずる足軽・?f08kaku=1・既定は切）：仲間を引きずる・担ぐ足軽（u.dragging）は束に載せると担ぐ構えが並の歩きに替わるので、束には入れず、
//   骨の枠を近い兵へ譲らせない（譲ると三秒、部品の体〔角ばった人形〕で引きずった＝小谷・墨俣・三木・天王寺岡山・秘め 35〜58m）。倒れ際の兵（K153_DY）と同じ扱い。骨の枠の数は同じ
const F08KAKU_H = typeof location !== 'undefined' && /[?&]f08kaku=1(&|$)/.test(location.search) && !/[?&]f51f08h0=1(&|$)/.test(location.search);   // 12/28 F51 ?f51f08h0=1：道具だけ（?f08kaku の中でこの手だけ外して、戦の進みの割れの元を照らす）
const K153_HOLD = typeof location === 'undefined' || !/[?&]k1216kh=0(&|$)/.test(location.search);
let k153StarveT = -1e9, k153StarveA = null;
function k153Held(u, army) {
  if (u._k153Yield > army.time) return true;
  if (K153_HOLD && u._k153Yield && k153StarveA && k153StarveA.deref() === army && army.time - k153StarveT < 3) { u._k153Yield = army.time + 3; HSTAT.k153Hold = (HSTAT.k153Hold || 0) + 1; return true; }
  return false;
}   // K153：倒れ際の兵は枠を譲らない   // K153：部品の姿の兵を倒れ際に消さない
// 12/12 F53：場の直下に立て直した隊旗（旗持ちが軽い絵・霧・隠し）のうち、旗持ちの体がこのコマ描かれない物を隠す（隊旗は倒れていない物だけ・遠い束の旗持ちは体があるので残す）
function f53StdGuard(army) {
  const G = army.groups, sc = army.scene;
  for (let gi = 0; gi < G.length; gi++) { const ss = G[gi].stds; if (!ss) continue;
    for (let i = 0; i < ss.length; i++) { const s = ss[i], u = s.userData.carrier; if (!s.visible || !u || s.userData.std?.down || s.parent !== sc) continue; if (u.camHidden && !u.imp) s.visible = false; } }
}
// 素材が読めず骨の人が作れない時は、今の部品の体を隠さない（隠すと 92m 内の敵味方が一人も見えないまま斬り合った。?sozai=0 で前）
const SOZAI = typeof location === 'undefined' || !/[?&]sozai=0(&|$)/.test(location.search);
function formGuard(army, cam, on) {
  if (!FLAT.on || !cam || !army || (SOZAI && !HUM.ready && (HUM.failed || HUM.gaveUp))) return;
  const cx = cam.position.x, cz = cam.position.z, R = FLAT.far, fno = army.frameNo;
  // 11/22 K626：幕の内の下稽古は HSTAT.formForce で一コマの作る数を絞り、残り（formWant）を次の下稽古のコマへ回す（二人を一コマで作ると 0.2 秒止まった）
  const cap = HSTAT.formForce || FORM_FORCE;
  let forced = 0; HSTAT.formWant = 0; const fT0 = performance.now(); let f12n = 0;
  for (const u of army.units) {
    if (u.isPlayer || u.isStruct || u.type === 'dummy' || u.bakeRig || u.isCourier || !u.mesh) continue;
    const fresh = u.camAt === fno;
    let real = u.vatOn || u.efuda || u.imp || !!(u.human && u.human.root.visible && u.human.root.parent);
    // 12/11 F18（1.11「槍・弓が手から浮く」の残り・?f44bow=1 の時だけ）：隊の形を見せるためにここで作った骨の人（選びの輪 want の外）は、作ったコマに一度動かすだけで
    //   その後は骨を動かさない。units.js は得物の束（u.hand）を毎コマ置き直すので、止めた腕の手から束だけが離れていた（設楽原の馬上の弓の休め 0.15m が数秒続く）。
    //   F11HOLD（動かさないコマは束の行列を骨を動かした時のまま留める）を、選びの輪を通らない人にも掛ける。形・色・位置の値は変えない
    if (F44BOW() && real && u.human && u.human.drove && u.human.stepAt !== frameNo && u.human.root.visible) { const h = u.human;
      if (!h.gripM && u.alive && !u.dying) { if (u.mounted && u.seat) { u.mesh.updateMatrix(); u.mesh.updateWorldMatrix(false, false); u.seat.updateWorldMatrix(false, false); } driveHuman(h, 0, false, ARMS_FAR); gripKeep(h, u); }   // 留めの控えが無い人は、一度だけ動かし直して控える
      else gripHold(h, u, false); }
    // 12/12 F15 ?f15spill：霧の手前の帯で units.js が今の体で描くと決めた兵（_f15show・枠の内・束に載れない兵）は、ここで隠し直さない
    //   （前は同じコマで「霧の手前は部品の体を見せない」で隠し直し、上田 t32 の敵 14 人が消えた）
    if (!real && F15SPILL && u._f15show >= fno - 1 && u._fogVat && u._fogSee === false) real = true;
    if (!real && !u.gone && hyp2(u.pos.x - cx, u.pos.z - cz) < R) {
      if (vatOverflow(u)) real = true;
      // 名のある足軽・侍（武将でない）は、骨の人の枠が埋まっていたら VAT の立体で描く（隠したままの透明の敵を出さない。1.6.3 レビュー）
      else if (u.alive && u.name && !u.vatNameOk && !qualityKeeper(u)) { u.vatNameOk = true; if (vatOverflow(u)) real = true; }
      // 11/18 K365（クラウド）：本人の組の兵（isSub）も同じ。携帯で骨の人の枠が埋まると VAT にも乗れず、本人のすぐ周りの組が古い部品の体（人形）で描かれていた
      //   （長篠 150秒・40m 内の古い体 47 人のうち組の兵 19 人）。枠が埋まっている間は VAT の立体で描く（枠が空けば近い兵から骨の人へ戻る）
      else if (u.alive && u.isSub && !u.vatSubOk && !qualityKeeper(u)) { u.vatSubOk = true; if (vatOverflow(u)) real = true; }
      if (real) { /* 描けた */ }
      else if (on && u._formSeen && !k153Held(u, army) && HSTAT.formForce && (fresh ? !u.camHidden : u.mesh.visible || u._formHid)) {
        // 幕の内の下稽古：一コマに一人だけ新しく作り始め、作りの段（buildHuman）は全員で 30ms まで進め、描き方は裏で組ませてから見せる（showAt）。残りは formWant
        //   作り始められない者（骨の枠が埋まった等）は印を付けて下稽古の待ちに数えない
        let tried = false;
        const left = 30 - (performance.now() - fT0);   // このコマの作りの残り（全員で 30ms）
        if (!u._formNoStart && (u.human || left > 4 && (u._humanBuild || forced < cap))) {
          tried = true;
          if (!u.human && !u._humanBuild) forced++;
          madeThisFrame = 0; makeCool = 0; creationLeft = Math.max(4, left);
          real = useHuman(u, false);
          if (real && u.human) { const h = u.human; h.skelDirty = true; if (h.xb) crowdFace(h, true);
            if (!h.drove) { if (u.mounted && u.seat) { u.mesh.updateMatrix(); u.mesh.updateWorldMatrix(false, false); u.seat.updateWorldMatrix(false, false); }
              driveHuman(h, h.acc || 0, false, ARMS_FAR); h.acc = 0; h.drove = true; if (F44BOW()) gripKeep(h, u); } }
          else if (!u.human && !u._humanBuild) u._formNoStart = true;
        }
        if (!real && !u._formNoStart && (!tried || u.human || u._humanBuild)) HSTAT.formWant++;
      }
      else if (on && u._formSeen && !k153Held(u, army) && forced < cap && (fresh ? !u.camHidden : u.mesh.visible || u._formHid)) { forced++; real = showHuman(u);
        // 11/21 K470（cloud-08）：ここは humansStep の後なので、見せた人をこのコマのうちに一度動かす（動かさないと組み立ての姿のまま一コマ描かれ、
        //   体の向きの合わない人と指物・槍が宙に立って見えた。根白坂・山中城の始め 2〜3 秒の float_watch で humNotDriven 各1）
        if (real && u.human && !u.human.drove) { const h = u.human; if (u.mounted && u.seat) { u.mesh.updateMatrix(); u.mesh.updateWorldMatrix(false, false); u.seat.updateWorldMatrix(false, false); }
          driveHuman(h, h.acc || 0, false, ARMS_FAR); h.acc = 0; h.drove = true; if (F44BOW()) gripKeep(h, u); } }
      // 携帯で骨の枠（SKIN_MAX）が埋まり、VAT にも乗らない姿（僧兵・小袖の一揆など）は、軽い部品の姿で描く。
      //   隠すと、頭上の印だけが残る透明な敵になった（大滝寺の関所 11/10。関所の1「透明な者がいない」）
      if (!real && MEM_TIGHT && u.alive && !u.dying && !u.isPlayer && (humanPool.size + humanBuilding.size >= SKIN_MAX || u._k153Yield > army.time) && !vatCan(u)) { real = true; u._k153Parts = fno; }
      // K153・K615①（12/04 クラウド F01）：上の軽い部品の姿で描かれていた兵（VAT に乗らない僧兵・行人方）は、討たれた瞬間に「生きていて倒れ際でない」から外れ、
      //   本人の目の前（4〜17m）で立ったまま消えた（根来寺 bot 567秒・8 回）。直前（二コマ内）まで部品の姿だった兵は、倒れ切るまで同じ姿で描く。?k153d=0 で前
      else if (!real && K153_DIE && MEM_TIGHT && u.dying && !u.isPlayer && u._k153Parts != null && fno - u._k153Parts <= 2) { real = true; u._k153Parts = fno; }   // K153：枠を譲った兵も軽い部品の姿（隠さない）
      // 12/05 F04（1.11 現れの遅れ）：VAT に乗れる兵が、姿の焼き（vatPending）を待つ間は隠さず今の体（部品の姿）で見せ続ける。焼けたら次のコマで VAT へ替わる。
      //   前は焼き待ちの数秒、霧の手前の兵が描かれなかった（設楽原 武田側の寄せの侍・未見のまま）。?f04wait=0 で前
      if (!real && F04WAIT && u.alive && !u.dying && !u.gone && vatPending(u)) { real = true; u._f04Wait = fno; HSTAT.f04wait = (HSTAT.f04wait || 0) + 1; }
      // 12/24 F12（?f12kiba=1・既定は切・パソコンの開幕 0〜1.2 秒に本人の 6〜11m の味方の騎馬・足軽が体ごと描かれない）：一度も見えていない兵（_formSeen 無し）は
      //   骨の人の選びが回るまで隠していた。携帯は上の軽い部品の姿の逃げ（MEM_TIGHT）が無いパソコンだけ、カメラの 18m 内の兵が開幕に抜けた。
      //   カメラの 18m 内の生きた兵は、一コマ二人まで骨の人をその場で作って見せる（作れなければ前の通り隠す）
      if (!real && F12KIBA && f12n < 2 && HUM.on && HUM.ready && SRC && SRC.scene && HEAD && u.alive && !u.dying && hyp2(u.pos.x - cx, u.pos.z - cz) < 18) { f12n++; real = showHuman(u);
        if (real && u.human && !u.human.drove) { const h = u.human; if (u.mounted && u.seat) { u.mesh.updateMatrix(); u.mesh.updateWorldMatrix(false, false); u.seat.updateWorldMatrix(false, false); }
          driveHuman(h, h.acc || 0, false, ARMS_FAR); h.acc = 0; h.drove = true; if (F44BOW) gripKeep(h, u); } }
      if (!real && K1295 && u._formSeen && u._k1295T != null && (!u.alive || army.time - u._k1295T < K1295_SEC) && (fresh ? !u.camHidden : u.mesh.visible || u._formHid)) {
        real = true; HSTAT.k1295 = (HSTAT.k1295 || 0) + 1;
        if (u._k1295N !== fno - 1) { const w = HSTAT.k1295why || (HSTAT.k1295why = {}); const k = !u.alive ? 'dead' : u.dying ? 'dying' : u._humanBuild ? 'build' : u._formNoStart ? 'noStart' : k153Held(u, army) ? 'held' : forced >= cap ? 'cap' : !on ? 'off' : 'other'; w[k] = (w[k] || 0) + 1; }
        u._k1295N = fno;
      }
      if (!real) {
        if (!fresh && u.mesh.visible) u._formHid = true;
        u.camHidden = true; u.mesh.visible = false;
        // 11/20 K470（kaito「宙に浮く槍・刀」）：体を隠す時は得物も隠す。得物は体の外（場面の直下）に付くので、units.js が見せた槍・刀だけが宙に立っていた
        //   （関ヶ原・長篠・桶狭間 150秒の描かずの数えで、体の無い得物が 1〜2本）。体を戻す時は units.js が次の見え方の判断で得物を戻す
        if (u.wpn) u.wpn.visible = false;
        continue;
      }
    }
    // 12/09 F04（越前・刀根坂の槍浮き）：焼き待ちで今の体（部品の姿）を見せただけのコマは「一度見えた」に数えない。数えると次のコマから上の
    //   「一度見えた兵は骨の人をその場で作る」道へ入り、選びの外の骨の人が組み立てのまま見せられて、手が槍の束（u.hand）から 0.2〜0.34m 離れた
    //   （F11 の測り：越前 237／4,834 コマ・浮く兵は全部焼き待ちの兵）。焼き待ちの間は部品の姿のまま、焼けたら VAT へ。?f04seen=0 で前
    if (real && !u.gone && !(F04SEEN && u._f04Wait === fno && !u._formSeen)) u._formSeen = true;
    if (K1295 && real && u._k1295N !== fno) u._k1295T = army.time;   // K1295：最後に本物の姿（か、隠さなくてよい所）だった時刻
    if (u._formHid) { u._formHid = false; if (!fresh && !u.gone) { u.camHidden = false; u.mesh.visible = true; } }
  }
}
// 12/12 13 UTC クラウドし（K365 重さ・全戦共通）：humansStep は大きく V8 の最上の最適化に上がらず、for…of が一回りごとに答えの物（value・done）を作り捨てていた
//   （関ヶ原 40〜80秒・描かず・iPhone 横の真似で humansStep の下の next 11.5KB/歩）。配列は番号で回し、骨入りの人の Set は forEach で回す（回る順・途中で消した時の扱いは for…of と同じ）
let DROP_W = null, DROP_X = 0, DROP_Z = 0;
function dropUnwanted(h) { if ((!DROP_W.has(h.u) || h.u.gone) && !keepForm(h.u, DROP_X, DROP_Z)) dropHuman(h.u); }
function mwHoldSet(h) { h.mwHold = !h.u.isPlayer; }
function humansStep(rt, dt, army, cam) {
  FRAME_NOW = performance.now();
  const on = HUM.on && HUM.ready && HUM.primed;
  // 侍から上の具足のスキャンは戦の始めに読む（小さい。絵は飾りの具足と同じ物）
  if (HUM.on && !GUSOKU.ready && !GUSOKU.failed) loadGusoku();
  if (HUM.on && !K697.ready && !K697.err) loadK697();   // K697 の足軽の形（読めるまでは今の作り）
  if (HUM.on && K697_ON.sam && !K697S.ready && !K697S.err) loadK697S();   // K697 の侍の形（?k697s=1 の試しの時だけ読む）
  if (HUM.on && !K705.ready && !K705.err) loadK705();   // K705④ 武将の形
  // K453（11/20 kaito・本能寺「小姓・武将の着物（着替え）もおかしい」）：小袖の人の形（K697Z）は、近くの小袖の人を作る時に初めて読み始めていた。
  //   読める前に作った人は前の手組みの人形で出て、読めた所で小袖の体へ作り直す＝目の前で着物が替わる。兵の名簿に小袖の人がいれば戦の始めに読み始める
  if (HUM.on && K697_ON.za && !K697Z.ready && !K697Z.err && army?.units && army._k697zN !== army.units.length) { army._k697zN = army.units.length; for (let ui = 0, uA = army.units, u = uA[0]; ui < uA.length; u = uA[++ui]) if (u.look?.kosode && !u.isPlayer) { loadK697Z(); break; } }
  if (HUM.on && K697_ON.za && K697_ON.zw && !K697ZW.ready && !K697ZW.err && army?.units && army._k697zwN !== army.units.length) { army._k697zwN = army.units.length; for (let ui = 0, uA = army.units, u = uA[0]; ui < uA.length; u = uA[++ui]) if (u.look?.kosode && !u.isPlayer && k697ZWoman(u, u.look)) { loadK697ZW(); break; } }
  // K1474 蘭丸の形（K697R）も、名簿に蘭丸がいれば戦の始めに読み始める
  if (K1474R && HUM.on && K697_ON.za && !K697R.ready && !K697R.err && army?.units && army._k697rN !== army.units.length) { army._k697rN = army.units.length; for (let ui = 0, uA = army.units, u = uA[0]; ui < uA.length; u = uA[++ui]) if (u.look?.kosode && k697Ranmaru(u, u.look)) { loadK697R(); break; } }
  // K744 立って戦う小袖の男（門徒・町衆）も、名簿にいれば戦の始めに読み始める（目の前で人形から替わらない）
  if (HUM.on && K697_ON.za && K697_ON.zt && !K697T.ready && !K697T.err && army?.units && army._k697tN !== army.units.length) { army._k697tN = army.units.length; for (let ui = 0, uA = army.units, u = uA[0]; ui < uA.length; u = uA[++ui]) if ((u.look?.kosode || u.look?.sohei || u.type === 'porter') && !u.isPlayer && k697Tachi(u, u.look)) { loadK697T(); break; } }
  if (!on) { humanSelection.army = null; humanUnitRefs.length = humanUnitStates.length = 0; for (const h of humans) dropHuman(h.u); if (HUM.on && !loading) loadHumans(); return; }
  // 画質と戦ごとの人数制限は遠景用。近景の骨・甲冑・顔は保ち、影と動きの更新を間引く。
  const QBase = HUM_Q.high;
  // 画質ごとの細かさ（lod：軽い一体の形へ替わる遠さ・hiN：細かい胴丸と兜の数・faceN：実写の顔の数）。低は元のまま
  // 携帯（MEM_TIGHT）は具足の部品と体の細かい形を 10m の内だけに（11/15 K073 天王寺：17m の内の具足の部品で 10〜18万三角。390px の画面の 10m の人は背丈60px ほど）
  { const t = HUM_T.high; HUM.lod = MEM_TIGHT ? 10 : t.lod; HUM.hiN = t.hiN; HUM.faceN = t.faceN; HUM.shadow = t.shadow; DOMARU.hiCap = t.hiCap; }
  //   humQ は下げるだけ（画質「低」の max 4 を姉川の 56 で上書きして、携帯で 60 人近くが骨の入った人になっていた。10/2 測って直す）
  let Q = QBase;
  if (rt.def && rt.def.humQ) {
    const override = rt.def.humQ;
    let changed = humanQualityBase !== QBase || humanQualityOverride !== override;
    for (const k in QBase) if (humanQualityValues[k] !== override[k]) changed = true;
    if (changed) {
      for (const k in humanQuality) delete humanQuality[k];
      Object.assign(humanQuality, QBase);
      for (const k in QBase) { humanQualityValues[k] = override[k]; if (k in override) humanQuality[k] = Math.min(QBase[k], override[k]); }
      humanQualityBase = QBase; humanQualityOverride = override;
    }
    Q = humanQuality;
  }
  const cx = cam.position.x, cz = cam.position.z;
  const detailNear = TIER.weak ? 8 : MEM_TIGHT ? SKIN_OUT : false ? 14 : true ? rt.world.def.highHumanDetail ?? 15 : rt.world.def.lowHumanDetail ?? Infinity;
  // 高の戦別指定は、甲冑を一体にまとめる距離にもそろえる。人数・骨・攻撃は元のまま。
  const player = rt.player && rt.player.u; evictPlayer = player ? new WeakRef(player) : null;
  const want = humanWanted, pick = humanSelection, cp = cam.position, cq = cam.quaternion;
  let changed = pick.army !== army || pick.quality !== S.quality || pick.count !== army.units.length ||
    pick.target !== player?.target || pick.swingTarget !== player?.swing?.target ||
    pick.atkTarget !== player?.atk?.target || pick.bindTarget !== player?.bind?.o;
  // 生死・退場だけを照合する。距離と画面の判定は下の選び直しにまとめる。
  for (let i = 0; i < army.units.length; i++) {
    const u = army.units[i], state = (u.alive ? 1 : 0) | (u.gone ? 2 : 0) | (u.dying ? 4 : 0);
    if (humanUnitRefs[i] !== u || humanUnitStates[i] !== state) changed = true;
    humanUnitRefs[i] = u; humanUnitStates[i] = state;
  }
  humanUnitRefs.length = humanUnitStates.length = army.units.length;
  const moved = (cp.x - pick.x) ** 2 + (cp.y - pick.y) ** 2 + (cp.z - pick.z) ** 2 >= 1 ||
    Math.abs(cq.x * pick.qx + cq.y * pick.qy + cq.z * pick.qz + cq.w * pick.qw) <= humanTurn ||
    pick.fov !== cam.fov || pick.aspect !== cam.aspect || pick.zoom !== cam.zoom || pick.lowMem !== S.lowMem;
  HSTAT.selectionFrames++;
  // 候補の選び直しだけ二コマに一度。視点・生死・主人公の交戦相手の変更は即座に反映する。
  if ((frameNo & 1) === 0 || changed || moved || dt === 0) {
    HSTAT.selectionScans++;
    pick.army = army; pick.quality = S.quality; pick.count = army.units.length; pick.lowMem = S.lowMem;
    pick.target = player?.target; pick.swingTarget = player?.swing?.target;
    pick.atkTarget = player?.atk?.target; pick.bindTarget = player?.bind?.o;
    pick.x = cp.x; pick.y = cp.y; pick.z = cp.z;
    pick.qx = cq.x; pick.qy = cq.y; pick.qz = cq.z; pick.qw = cq.w;
    pick.fov = cam.fov; pick.aspect = cam.aspect; pick.zoom = cam.zoom;
    cam.updateMatrixWorld();
    _pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    _fr.setFromProjectionMatrix(_pv);
    { // K153：このコマの見通しの輪（units.js の体を隠す決めと同じ遠さ＋10m の先取りの幅）
      const W = army.world, vr = W?.ohView ? Infinity : Math.max(Math.min(W?.vis ?? Infinity, W?.scene?.fog?.far ?? 150), W?.def?.bodySight || 0);
      if (player && vr < Infinity) { fogHidP.x = player.pos.x; fogHidP.z = player.pos.z; fogHidP.r2 = (vr + 10) * (vr + 10); } else fogHidP.r2 = Infinity;
    }
    const cand = humanCandidates; cand.length = 0;
    for (let ui = 0, uA = army.units; ui < uA.length; ui++) { const u = uA[ui];
      if (u.gone || !u.mesh || u.type === 'dummy' || u.vatWant) continue;
      const d = Math.hypot(u.pos.x - cx, u.pos.z - cz);
      const pd = player ? Math.hypot(u.pos.x - player.pos.x, u.pos.z - player.pos.z) : d;
      const opponent = skinOpponent(player, u);
      if (!opponent && fogHid(u) && !qualityKeeper(u)) continue;   // K153：見通しの外で描かれない兵は骨の枠を取らない
      // VAT に乗らない兵（騎馬・旗持ち・武将・倒れて運ばれる者など）は、霧の手前へ入る前に骨の人を先に作っておく（部品の姿を出さない・隠して消さない。kaito 10/28）
      const needReal = FLAT.on && !u.isPlayer && d < FLAT.far + 10 && (u.alive || u.dying || d < FLAT.far - 4) && !vatCanNear(u);
      const required = opponent || needReal || u.isPlayer || u.near10 && u.alive || qualityKeeper(u) && d < Math.max(60, Q.far ?? HUM.far) || (MEM_TIGHT
        ? d <= (u.human && humans.has(u.human) ? SKIN_OUT : SKIN_IN)
        : Math.min(d, pd) <= realNear());
      const named = u.name || u.isSub || u.look && (isNamed(u.look) || u.type === 'busho');   // 武将（名の無い侍大将も）
      // 遠景の一般兵は既存の一括描画へ返す。騎馬と武将の姿は残す。
      if (!opponent && !needReal && u.alive && u.qualityTier === 2 && !named && !u.mounted && !u.isStandard && !u.perch && !u.naka && !u.climb) continue;
      // 六十メートルの外だけ、画質に応じた範囲で武将を残す。VAT に乗らない者（武将・騎馬・旗持ち・櫓の上）は霧の手前まで人にする。形が出来るまでは formGuard が出さない
      let lim = u.isPlayer ? 1e9 : named ? (Math.max(60, Q.far ?? HUM.far)) : Q.near;
      if (FLAT.on && !vatCanNear(u)) lim = Math.max(lim, FLAT.far);   // VAT に乗れない兵は霧の手前まで人にする（隠して消さない。no_pop）
      // 今もう人の兵は霧の手前まで人のまま（VAT へ渡せない騎馬・旗持ち等が、境で消えたり部品の姿に戻ったりしない。no_pop）
      const liveH = !!(u.human && humans.has(u.human)), keepH = liveH && FLAT.on && d < FLAT.far &&
        // 11/15 K314（パソコンで天王寺 100ms）：VAT（立体の束）に乗れる兵まで霧の手前（約92m）まで骨の人のままだった＝40m より先に骨の人 286人・描く回数 486。
        //   VAT に乗れる兵は、作る距離より 10m 先で VAT へ返す（立体のまま・数も場所も同じ。乗れない騎馬・旗持ち・武将は前のまま霧の手前まで人）
        (d < lim + 10 || window.__omKeepAll || !vatCanNear(u));   // __omKeepAll：測りで前の形と比べる時だけ
      if (!required && d >= lim && !keepH) continue;
      if (!dmLoading && (wantsDomaru(u.look) || crowdDomaru(u.look))) loadDomaru(); if (!kbLoading && wantsDomaru(u.look)) loadKabuto();
      if (!GUSOKU.ready && !GUSOKU.failed && wantsGusoku(u.look, u)) { loadGusoku(); if (!dmLoading) loadDomaru(); if (!kbLoading) loadKabuto(); }
      // 倒れた者：カメラの近く（HUM.dead より手前）は人にする（寝た体が棒や丸太に見えないよう）。その先は、もう人になっている者だけ（倒れてしばらく）
      if (!required && !u.alive && d >= HUM.dead && !(liveH && ((u.human.deadAge || 0) < 40 || keepH))) continue;
      _sph.center.set(u.pos.x, u.pos.y + 1.2, u.pos.z);
      const vis = u.isPlayer || _fr.intersectsSphere(_sph);
      // 見えない一般兵へ骨の貸出枠を渡さず、目の前の兵に使う。
      if ((TIER.weak || OFFCULL) && !vis && !opponent && !qualityKeeper(u)) continue;
      // 画面の中を先に。今もう人の者は少し優先（境目で入れ替わりが続かないように）
      // 画面の真ん中に近い者ほど先に（大軍に近づいた時、目の前の最前列から本物に替わる）。横の端の者は後回し
      let cen = 0;
      if (vis && !u.isPlayer) { v0.set(u.pos.x, u.pos.y + 1.2, u.pos.z).applyMatrix4(_pv); cen = Math.min(1.5, Math.abs(v0.x) + Math.abs(v0.y) * 0.5); }
      let pr = u.isPlayer ? -1e9 : d * (1 + 0.7 * cen) + (u.alive ? 0 : 12) + (vis ? 0 : 30);
      if (u.human && humans.has(u.human)) pr *= u.alive ? 0.9 : 0.6;   // 倒れた人は、人と軽い形を行き来させない
      if (!u.alive && u.human && humans.has(u.human) && vis && d < Math.min(HUM.dead, Q.near)) {
        if (u.human.deathSeenAt === undefined) u.human.deathSeenAt = army.time;
        if (army.time - u.human.deathSeenAt < 4) pr = -0.25 + d * 0.001;
      }
      // 作る順は本人と目の前の兵を先に取る。
      if (false && named && !u.isPlayer && u.alive) pr = d * (1 + 0.7 * cen) + (vis ? 0 : 30);
      if (required && !u.isPlayer) pr -= u.alive ? 1e6 : 5e5;
      // 携帯は距離だけで枠を割り当てる。交戦相手は一番先に確保する。
      //   VAT に乗らない姿（僧兵・小袖の一揆など）は骨の枠を先に取る（VAT に乗る兵は枠の外でも VAT で描ける。大滝寺の関所 11/10）
      // 11/22 K622：VAT に乗らない兵（旗持ち・騎馬・櫓の上）の先取りは、カメラの近く（SKIN_OUT＋8m）だけ。百m 先の旗持ち・騎馬が骨の枠（携帯十六）を
      //   先に埋め、本人の前 8m の足軽が VAT のまま（姉川 90秒：前の足軽の骨の人は 120人中38）。遠い者は距離の順で残りを取る（取れなければ軽い部品の姿）
      // 12/4 iMac 群れの係（K705 近くの10人）：携帯はここで順を距離で付け直すため、上の required（u.near10）の先取りが消え、近くの10人が並の兵と同じ距離の順だった
      //   （姉川 ?near10=1：選ばれた十人の順が -1e6 でなく距離のまま）。近くの10人を needReal（騎馬・旗持ち・武将）の次に置く。
      //   それでも携帯の骨の枠は十六で、本人・名のある騎馬・旗持ち（VAT に乗れず霧の手前まで人のまま）が十三〜十四を握るため、近くの10人に回るのは二〜三人（枠を増やすのは実機の記憶の量りの後）
      if (CPU_LEAN) pr = u.isPlayer ? -1e9 : opponent ? -1e8 : needReal && (K622_OLD || d <= SKIN_OUT + 8) ? d - 500 : u.near10 && u.alive ? d - 300 : !K622_OLD && vis && pd <= 8 && cen < 0.6 ? pd - 200 : d;   // 本人の前 8m（画面の真ん中）の兵を、カメラの横・後ろの兵より先に
      // 携帯：画面の中の近い騎馬など VAT に乗らない姿は、枠の外でも VAT で描ける徒歩の兵より先に骨の枠を取る
      //   （K293 天王寺：赤備えの騎馬の寄りが、枠を徒歩の兵に取られ、角ばった人形の顔と箱の胴の部品の姿で写った）
      if (MEM_TIGHT && !u.isPlayer && !opponent && !needReal && u.alive && vis && d <= SKIN_IN && !vatCanNear(u)) pr -= 25;
      // 12/23 F78（司令塔「携帯の作りで旗持ちの持ち手が束になる」・?f66uma の中・既定は切）：手持ちの馬印・幟の持ち手は F08 の ?f08std で束にも載るようになり、
      //   携帯の骨の枠（十六）を距離の順で取り合って、本人の 12〜16m の持ち手が束のまま＝竿は軽い体の手の子のまま束の焼いた姿の拳から離れて立った（二俣 40 秒）。
      //   ?f66uma の竿の寄せ（humans_animate.js・骨の人の腕の後）は骨の人にしか掛からないので、画面の中の 14m 内の徒歩の持ち手を近くの10人の次に骨の枠へ入れる（枠の数は同じ）
      if (F66_UMA && CPU_LEAN && !u.isPlayer && !opponent && u.alive && vis && d <= 14 && !u.mounted && u.wpn && u.wpn.userData && u.wpn.userData.standard) pr = Math.min(pr, d - 250);
      let entry;
      if (cand.length < humanCandidatePool.length) { entry = humanCandidatePool[cand.length]; cand.push(entry); }
      else {
        let worst = 0; for (let i = 1; i < cand.length; i++) if (cand[i].d > cand[worst].d) worst = i;
        if (pr >= cand[worst].d) continue;
        entry = cand[worst];
      }
      entry.u = u; entry.d = pr; entry.dist = d; entry.vis = vis; entry.required = required;
    }
    cand.sort((a, b) => a.d - b.d);
    want.clear();
    // 携帯の一般兵は近い順に四十人まで（弱い端末は十二人）。本人と武将は従来どおり別枠。
    // 枠を超えた兵は焼いた全身の動きへ渡し、兵の数と乱戦の密度を保つ。
    const capAll = CPU_LEAN ? SKIN_MAX : 250;
    let crowdN = 0;
    for (let ci = 0; ci < cand.length; ci++) { const c = cand[ci];
      if (want.size >= 250) break;
      if (qualityKeeper(c.u)) { want.set(c.u, c); continue; }
      // 12/11 改修18（docs/specs/perf_audit_1211.md 22章）：一般兵は人を手放してから八秒は作り直さない（枠の境で作る・捨てるを繰り返さない）。
      //   目の前 6m と斬り合う相手は待たせない。待つ間は焼いた動き（VAT）のまま。x_humcoolold で前の通り
      if (MEM_TIGHT && !c.u.human && c.u._humDropT && FRAME_NOW - c.u._humDropT < HUM_COOL_MS && c.dist > 6 && !skinOpponent(player, c.u) && !apxH().humcoolold) { HSTAT.coolSkip = (HSTAT.coolSkip || 0) + 1; if (CPU_LEAN) vatOverflow(c.u); continue; }
      if (crowdN >= capAll) {
        if (CPU_LEAN) vatOverflow(c.u);
        continue;
      }
      if (MEM_TIGHT ? c.required : c.required || crowdN < Q.max) { want.set(c.u, c); crowdN++; }
    }
    // 作る順（本人と目の前を優先）は保ち、材質だけは距離順の上限を付ける。
    // 候補の入れ物を再利用するので毎コマ配列や材質を作らない。
    cand.sort((a, b) => a.dist - b.dist);
    let surfaceN = 0;
    for (let ci = 0; ci < cand.length; ci++) { const c = cand[ci];
      c.surfaceDetail = !qualityKeeper(c.u) && c.vis && c.dist < CROWD_DETAIL_NEAR && want.has(c.u) && (c.dist <= 15 || surfaceN < CROWD_DETAIL_MAX);
      if (c.surfaceDetail) surfaceN++;
    }
    HSTAT.surfaceDetail = surfaceN;
    // 11/21 K564 手取川：渡り口で名のある将9人が1〜13歩に固まると描く回数549（160秒 SEED=1）。携帯は細かい姿（具足の部品・面頬・顔）の
    //   名のある将を近い順に NAMED_FINE_MAX 人まで。外の将は兵と同じ軽い形（kFar）。本人・交戦相手は数えず常に細かい。
    //   今細かい将は2m 近いとして数え、似た距離の二人が一コマごとに入れ替わらないようにする
    namedRank.length = 0;
    for (let ci = 0; ci < cand.length; ci++) { const c = cand[ci];
      c.namedOver = false;
      const u = c.u;
      if (!CPU_LEAN || u.isPlayer || !u.alive || !want.has(u) || !(u.name || u.isSub || u.look && (isNamed(u.look) || u.type === 'busho')) || skinOpponent(player, u)) continue;
      c.rk = c.dist - (u.human && humans.has(u.human) && !u.human.kFar ? 2 : 0);
      namedRank.push(c);
    }
    if (namedRank.length > NAMED_FINE_MAX) {
      namedRank.sort((a, b) => a.rk - b.rk);
      for (let i = NAMED_FINE_MAX; i < namedRank.length; i++) namedRank[i].namedOver = true;
    }
    HSTAT.namedFine = Math.min(namedRank.length, NAMED_FINE_MAX);
    namedRank.length = 0;
  }
  WANT_U.length = WANT_C.length = 0; if (K1212WL) want.forEach(wantPush); else for (const [u, c] of want) { WANT_U.push(u); WANT_C.push(c); }
  rush = 0; rushNear = 0; rushFlat = 0; for (let wi = 0; wi < WANT_U.length; wi++) { const u = WANT_U[wi], c = WANT_C[wi]; if ((!u.human || !humans.has(u.human)) && c.required) { if (!u.human) { rush++; if (c.vis && c.dist < 30) rushNear++; } if (c.vis && c.dist < 14 && !u.vatOn && u.mesh?.visible) rushFlat++; } }
  if (MEM_TIGHT) {
    // K153・K615①（12/04 Fable 係 F02）：骨の枠が埋まり、選ばれた近い兵（旗持ち・騎馬・倒れた侍＝VAT に乗れない）が人になれずに部品の体（人形）で写る時は、
    //   枠の外なのに「霧の手前だから」と人のまま残している遠い兵（keepForm）から、遠い順に枠を譲らせる（譲った兵は三秒 人を作り直さず、今までの枠の外の兵と同じ軽い部品の姿）。
    //   前は先に人になった遠い味方の騎馬（40〜60m）が枠を握り続け、目の前 14m の敵の旗持ちが人形のままだった（関ヶ原 35秒）。近い順に本物、が決まり。?k153slot=0 で前
    let starve = 0, starveD = Infinity;
    if (K153_SLOT && humanPool.size + humanBuilding.size >= SKIN_MAX) for (let wi = 0; wi < WANT_U.length; wi++) { const u = WANT_U[wi], c = WANT_C[wi]; if (!u.human && !u._humanBuild && !u.isPlayer && u.alive && c.required && c.vis && !qualityKeeper(u)) { starve++; if (c.dist < starveD) starveD = c.dist; } }
    if (starve > 0) { k153StarveT = army.time; if (!k153StarveA || k153StarveA.deref() !== army) k153StarveA = new WeakRef(army); }
    yieldList.length = 0;
    for (let ui = 0, uA = army.units, u = uA[0]; ui < uA.length; u = uA[++ui]) if (u.human && (!want.has(u) || u.gone)) {
      if (!keepForm(u, cx, cz)) dropHuman(u);
      // 12/05 クラウド F01（K153）：倒れ際の兵（dying）は枠を譲らせない。譲ると三秒作り直せず、生きた兵だけの部品の姿にも入れず、25〜38m で倒れる途中に消えた（桶狭間 9・箕作 5 回）。?k153dy=0 で前
      else if (starve > 0 && !u.isPlayer && !(K153_DY && u.dying) && !(u.dragging && (F08KAKU_H || globalThis.__f08kakuAB)) && !(F51AND2_H && vatPending(u) && (HSTAT.f51and2 = (HSTAT.f51and2 || 0) + 1)) && !qualityKeeper(u) && !skinOpponent(player, u) && humans.has(u.human)) { u._k153D = Math.hypot(u.pos.x - cx, u.pos.z - cz); if (u._k153D > starveD + 10) yieldList.push(u); }
    }
    // 12/20 F15（?f15kaku=1・既定は切・F55 の三木：本人の 5.9m の敵の足軽が骨の枠の埋まりで部品の体のまま 93 コマ）：上の譲りは「選びの外」の人からだけ取るので、
    //   枠の十六が皆「選びの内」だと、目の前 6m 内の兵が人になれない。6m 内が飢えた時だけ、選びの内でも一番遠い人（飢えた兵より 10m より遠い）を一人譲らせる。
    //   譲った兵は今の決まりどおり三秒は作り直さず束か部品の姿。本人・武将など質を保つ兵・斬り合う相手・倒れ際・引きずる兵は譲らせない
    if (VAT.f15kaku && !globalThis.__apx?.f15yieldOff && starve > 0 && starveD < 6 && !yieldList.length) { let far = null, fd = starveD + 10; for (let ui = 0, uA = army.units, u = uA[0]; ui < uA.length; u = uA[++ui]) if (u.human && want.has(u) && humans.has(u.human) && !u.isPlayer && !u.dying && !u.dragging && !qualityKeeper(u) && !skinOpponent(player, u)) { const d = Math.hypot(u.pos.x - cx, u.pos.z - cz); if (d > fd) { fd = d; far = u; } } if (far) { far._k153D = fd; yieldList.push(far); HSTAT.f15near = (HSTAT.f15near || 0) + 1; } }
    if (yieldList.length) {
      yieldList.sort((p, q) => q._k153D - p._k153D);
      for (let i = 0; i < yieldList.length && i < starve; i++) { const u = yieldList[i]; dropHuman(u); u._k153Yield = army.time + 3; HSTAT.k153Yield = (HSTAT.k153Yield || 0) + 1; }
      yieldList.length = 0;
    }
  } else { DROP_W = want; DROP_X = cx; DROP_Z = cz; humans.forEach(dropUnwanted); DROP_W = null; }
  if (EFUDA.keys.size) for (let ui = 0, uA = army.units, u = uA[0]; ui < uA.length; u = uA[++ui]) if (u.efuda && (u.gone || (!MEM_TIGHT && !want.has(u)))) efudaSet(u, null);   // 選びから外れた絵札の兵は元の部品へ
  if (MEM_TIGHT) for (let ui = 0, uA = army.units; ui < uA.length; ui++) { const u = uA[ui];
    const d = Math.hypot(u.pos.x - cx, u.pos.z - cz);
    if (!want.has(u) && u.poolFar && efudaWants(u, d)) {
      const K = efudaKeyState(u);
      if (K && !K.baked && !u.human && u.alive && !u.dying && faceRenderer) efudaBakeLight(faceRenderer, rt.scene, rt.world, cam.position, u, K);
      if (K?.ready) efudaSet(u, K);
    } else if (u.efuda) efudaSet(u, null);
  }
  if (MEM_TIGHT) for (let ui = 0, uA = army.units, u = uA[0]; ui < uA.length; u = uA[++ui]) if (u._humanBuild && !want.has(u)) {
    useHuman(u);
    if (u.human) dropHuman(u);
    break;
  }
  // 胴丸・兜の細かい形（hi）を同時に出す数に上限を付ける：カメラに近い順に DOMARU.hiCap 人まで。名のある武将と本人は数えず必ず hi
  {
    const near = humanNear; near.length = 0;
    // 元からある距離順の並べ替えで、足を合わせる近い十八人も決める。
    for (let wi = 0; wi < WANT_U.length; wi++) { const u = WANT_U[wi], c = WANT_C[wi]; const h = u.human; if (h) { h.gf41 = h.groundFeet; h.groundFeet = false; const item = humanNearPool[near.length]; if (item) { item.h = h; item.dist = c.dist; near.push(item); } } }
    near.sort((a, b) => a.dist - b.dist);
    let feet = 0, armor = 0;
    for (let i = 0; i < near.length; i++) {
      const h = near[i].h, u = h.u;
      // youken A7・motion_aaa 41（品質昇降格）12/4 クラウドさ：十八番目あたりの兵は近さの順がコマごとに入れ替わり、足合わせが点いたり消えたりして
      //   足と腰が毎コマ跳ねていた。前のコマで足を合わせていた者は三人分の余りの枠と一メートルの余裕で続けて持つ（新しく入る者は十八人まで）。?aaa41=0 で前
      if (u.alive && !u.dying && !u.mounted && !u.isPlayer) {
        if (AAA41 && h.gf41) { if (near[i].dist < HUM.ik + 1 && feet < 21) { h.groundFeet = true; feet++; } }
        else if (near[i].dist < HUM.ik && feet < 18) { h.groundFeet = true; feet++; }
      }
      if (u.isPlayer || u.look && (isNamed(u.look) || u.type === 'busho') || !(h.parts.domaru || h.parts.kabuto)) continue;
      // 一般兵は人数によらず共有の中精細。本人・武将の細かい形の枠を使わない。
      if (h.loanedDomaru) continue;
      // 十五メートル以内は人数で粗くしない。骨入りの総枠と影の軽い形は保つ。
      const allow = (!MEM_TIGHT && near[i].dist <= 15) || armor++ < DOMARU.hiCap;
      if (h.parts.domaru) h.parts.domaru.userData.hiOK = allow;
      if (h.parts.kabuto) h.parts.kabuto.userData.hiOK = allow;
    }
  }
  // 遠景の細かな形と実写の顔は近い順に数を抑える。六十メートル以内の骨の入った体は外さない。
  {
    const near = humanNear; near.length = 0;
    // 顔と小札の枠を背後の兵で使い切らず、画面にいる近い兵へ回す。人数の上限は同じ。
    for (let wi = 0; wi < WANT_U.length; wi++) { const u = WANT_U[wi], c = WANT_C[wi]; const h = u.human; if (h && !u.isPlayer && !(u.look && (isNamed(u.look) || u.type === 'busho'))) { const item = humanNearPool[near.length]; if (item) { item.h = h; item.dist = c.dist * (h.lodFar ? 1.15 : 1) * (c.vis ? 1 : 3); near.push(item); } } }
    near.sort((a, b) => a.dist - b.dist);   // 今もう軽い形の人は少し遠く見る（境目で形が行き来しないよう）
    for (let i = 0; i < near.length; i++) { const h = near[i].h; const close = want.get(h.u).dist <= 15; h.hiOK = (!MEM_TIGHT && close) || i < HUM.hiN; h.faceOK = (!MEM_TIGHT && close) || i < HUM.faceN; }
  }
  hm('s.sel'); HSTAT.want = want.size; HSTAT.driven = 0;
  humans.forEach(mwHoldSet);   // 骨を動かした人だけ、下で外す（skipHiddenMW）。h.hold は構えの癖（armsPose）なので別の名前にする（同じ名前だと、構えの癖が入った人は骨の行列が止まり、手と指だけ古い所に残って皮が帯のように伸びた）
  // iPhone の記憶の予算：骨入りの人は BONE_CAP 人まで（近い・大事な順）。越えた兵は絵札（絵がまだ無ければ軽い姿）で描き、兵の数と密度は変えない（10/21）
  const boneCap = memTight() ? ((window.__apx && window.__apx.bones) || Math.min(40, MEM_BUDGET.bones ?? 40)) : Infinity;   // 11/20 記憶の予算
  let liveN = 0, liveSeen = 0, newN = 0, bakeSpare = 2;
  if (boneCap < Infinity) for (let wi = 0; wi < WANT_U.length; wi++) { const u = WANT_U[wi], c = WANT_C[wi]; if (u.human && humans.has(u.human) && !u.isPlayer && !u.name && !u.isSub && !(u.look && (isNamed(u.look) || u.type === 'busho'))) liveN++; }
  for (let wi = 0; wi < WANT_U.length; wi++) { const u = WANT_U[wi], c = WANT_C[wi];
    // 11/21 k365-cloud-15（司令塔：天王寺岡山の携帯の描く回数 566＝骨入りの人28のうち名のある将15が、遠くでも枠の外で骨入りのまま）：
    //   携帯（boneCap のある時）は、カメラから四十五m より遠い名のある将も枠と絵札の決まりに入れる（近づけば今まで通り先に骨入りへ）。本人は今まで通り
    const named = (u.name || u.isSub || u.look && (isNamed(u.look) || u.type === 'busho')) && !(boneCap < Infinity && c.dist > 45 && !u.isPlayer);
    // 今もう人の兵は、大事な順で枠を 6 人越えるまで残す。新しく人にするのは、今の人の数が枠より少ない時だけ
    //   （境で人と絵札を行き来させない。作り直しのごみが記憶を押していた。10/21）
    const isLive = !!(u.human && humans.has(u.human));
    if (F44BOW() && u.human) u.human.stepAt = frameNo;   // 12/11 F18：このコマに選びの輪を通った人の印（formGuard の握りの留め）
    const over = !u.isPlayer && !named && (isLive ? liveSeen++ >= boneCap + 6 : liveN + newN >= boneCap);
    // 絵札（efuda.js）：カメラから EFUDA.far より遠い兵は、骨入りの人でなく前もって焼いた板で描く。絵がまだ無い姿は、その人から一度だけ焼く（一コマに一人）
    let needBake = false;
    if (!u.isPlayer && !named && efudaWants(u, c.dist, over)) {
      const K = efudaKeyState(u);
      if (K) {
        needBake = !K.baked;
        const live = u.human && humans.has(u.human);
        if (K.ready) { if (live) dropHuman(u); efudaSet(u, K); continue; }
        if (live && !K.baked && u.alive && !u.dying && u.human.showAt <= frameNo && faceRenderer) efudaBake(faceRenderer, rt.scene, rt.world, cam.position, u.human, K, efudaPose);
      }
    } else if (u.efuda) efudaSet(u, null);
    // 枠の外：骨入りの人は作らない（隠した人は evictHidden が返す）。まだ絵の無い姿だけ、焼くために一コマ二人まで人にする
    // 12/23 F24（?f24yari=1・既定は切）：枠を越えて骨の人のまま残す兵（VAT が受け取れない間の no_pop）は、ここで骨を動かさずに飛ばすのに、F18 の留め（formGuard）は選びの輪を通った兵として外していた（桶狭間 26.8 秒の立て槍 20cm）。動かさない間は束を骨の握りに留める
    if (over && !(needBake && bakeSpare-- > 0)) { if (!(!u.efuda && vatOverflow(u)) && u.human && humans.has(u.human) && !(FLAT.on && c.dist < FLAT.far)) dropHuman(u); if (F24YARI() && u.human && humans.has(u.human) && u.human.drove) gripHold(u.human, u, false); continue; }   // VAT が受け取れない間は人のまま（no_pop）   // 枠の外は焼いた動きの立体へ（板にしない。flat_rule.js）
    if (!useHuman(u, u.isPlayer)) continue;
    if (!u.isPlayer && !named && !isLive) newN++;   // 名のある武将は先に作る（並びの先頭）が、一コマの枠は守る（何人も一度に作って止まらないよう）
    const h = u.human;
    if (MEM_TIGHT && !qualityKeeper(u) && efudaKeyOf(u) && u.alive && !u.dying && !(h.showAt > frameNo) && faceRenderer) {
      const K = efudaKeyState(u);
      if (K && !K.baked) efudaBake(faceRenderer, rt.scene, rt.world, cam.position, h, K, efudaPose);
    }
    if (h.facePending && !h.xb && HEAD) {
      const p = h.facePending;
      h.parts.face = scanFace(h, p.key, p.L, p.F, p.full);
      if (h.parts.face && p.L.menpoScan) {
        if (KB?.menpo) dressMenpo(h);
        else scanMenpo(h.parts.face, p.key, p.L.menpoScan);
      }
    }
    // 遠い人は軽い形（本人・名のある武将は替えない）。小谷・設楽原の八メートル指定も反映する。
    // 指定のない戦は従来どおり十五メートルまで細部を保つ。人数・骨・攻撃は変えない。
    // 倒れた者は遠い軽い形へ替えない（替えると体が消えて首だけが立って見えた。伊賀・墨俣・志賀）。遠い形から近くへ戻すのはよい
    // 名のある将（本人の外）も遠く（携帯 30m・パソコン 45m 先）は兵と同じ軽い形へ。40人の将が遠くでも骨入りの細かい姿だと重い（天王寺の直しを全戦へ・K210）
    const kNearM = CPU_LEAN ? 30 : 45;
    h.kFar = !u.isPlayer && !skinOpponent(player, u) && (c.dist > kNearM - (h.kFar ? 2 : 0) || !!c.namedOver);
    if (h.geoFar && named && h.kFar !== !!h.lodFar && (u.alive || h.lodFar)) setFar(h, h.kFar);
    else if (h.geoFar && !qualityKeeper(u) && !named && (u.alive || h.lodFar)) setFar(h, c.dist > Math.min(15, detailNear) && (TIER.weak || (u.qualityTier != null ? u.qualityTier > 0 : c.dist > detailNear - (h.lodFar ? 1 : 0) && c.dist > Math.min(HUM.lod, detailNear))));
    if (!qualityKeeper(u)) {
      const detailed = c.surfaceDetail && !h.lodFar;
      // 組み立て時と同じ表面処理を共用し、開戦直後に遠方用の別の描き方へ切り替えない。
      // 泥・血・濡れは表面処理の距離判定で近くだけに残す（遠方は元の色、兵の数と密度は同じ）。
      if (h.parts.armor) h.parts.armor.material = nearSurfaceMaterial(detailed ? nearCrowdMat(Math.floor(((h.seed || 0) * 11.3) % 1 * 4)) : UNIT_MAT);
      const helmet = h.parts.kabuto;
      if (helmet && helmet.userData.surfaceBase) helmet.material = nearSurfaceMaterial(detailed ? helmet.userData.surfaceFine : helmet.userData.surfaceBase, 'kabuto');
      const armor = h.parts.domaru;
      if (armor && armor.userData.surfaceBase) armor.material = nearSurfaceMaterial(detailed ? armor.userData.surfaceFine : armor.userData.surfaceBase, 'domaru');
    }
    if (!u.alive) h.deadAge = (h.deadAge || 0) + dt; else h.still = false;
    if (u.death?.aid || u.death?.throe > u.death?.th) h.still = false;
    // 影は主枝の共通枠を保ち、遠景へ移った兵は骨の更新待ちでも直ちに外す。
    const noSh = u.qualityTier === 2 || !u.shOn;
    if (h.noSh !== noSh) {
      h.noSh = noSh;
      if (!window.__apx?.oldshsel) { const L = shadowListOf(h.root); for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.userData.cs0 === undefined) o.userData.cs0 = (o.userData.unitCastShadow ?? o.castShadow) && !o.userData.teeth; o.castShadow = !noSh && o.userData.cs0 && shadowWorth(o, u); } }   // 12/11 改修19：木を辿らず一覧で
      else h.root.traverse((o) => { if (!o.isMesh) return; if (o.userData.cs0 === undefined) o.userData.cs0 = (o.userData.unitCastShadow ?? o.castShadow) && !o.userData.teeth; o.castShadow = !noSh && o.userData.cs0 && shadowWorth(o, u); });
      if (!noSh) h.root.updateMatrixWorld(true);
    }
    h.acc += dt;
    // 画面の外の人は動きを省く（ただし作ってまだ一度も動かしていない人は一度だけ動かす：見回した時・写真モードで T の字の立ち姿が見えないよう）
    const poseWasHidden = h.poseHidden;
    h.poseHidden = !c.vis && h.drove;
    if (poseWasHidden && !h.poseHidden) h.root.updateMatrixWorld(true);
    // 12/20 F24（1.11「槍が手から浮く」パソコン 1600×900 の残り・?f24yari=1・既定は切）：選びの輪が「画面の外」と見て骨を動かさない人（poseHidden）も、
    //   units.js は得物の束（u.hand）を毎コマ置き直すので、描かれる時に止めた拳の横 20〜26cm へ柄だけ離れていた（佐野 13.9 秒の味方の立て槍 10 人）。
    //   動かさない間は束の行列を骨を動かした時のまま留める（F18 の gripHold と同じ・形・色・位置の値は変えない）
    if (h.poseHidden) { if (HSTAT.g4) HSTAT.g4.hidden = (HSTAT.g4.hidden || 0) + 1; h.animEvery = -1; if (F24YARI()) gripHold(h, u, false); continue; }
    // 固まった亡骸には握りや指の計算も行わない。
    if ((!u.alive || u.dying) && h.still) { h.acc = 0; continue; }
    // 近い人の握りは毎コマ。外は骨を動かす時だけ、経過分を渡す。
    const d = c.dist, nearPose = named || u.isPlayer || (TIER.weak ? d <= detailNear : d <= 15 || (u.qualityTier != null ? u.qualityTier === 0 : d < HUM.fine));
    if (nearPose) gripPose(h, dt);
    // 倒れ切った人は動かさない（最後の姿勢のまま固める。人に作り直した時は、倒れ切った姿勢で一度だけ動かす）
    // 本流の距離別の時計を保ち、携帯の中景・遠景だけ番号でコマを分散する。パソコンは毎コマ。
    // 近景・武将・斬り合い・倒れる途中は待たせない。経過分は h.acc に残す。
    // K831（12/08 クラウド）：15m より先の骨は 1/12〜1/8 秒ごとにまとめて進めるので、止まる・歩き出すつなぎがその一刻みに入ると、
    //   速さ（h.spd）が 1.5〜2 から 0 へ一度に替わり、前腕・上腕が一コマで 1.0〜2.5 rad 飛んでいた（_k831_probe の記録：歩き→止まりの飛びの大半）。
    //   体の速さと歩みの速さが 0.6m/秒より食い違う間（つなぎの 0.2〜0.4 秒）だけ、25m 内の人は毎コマ進める。刻みの粗さ・人の数・画質は変えない。?k831g=0 で前
    const gaitShift = K831G && h.drove && u.alive && !u.dying && !u.mounted && d <= 25 && u.vel && Math.abs((h.spd || 0) - Math.hypot(u.vel.x, u.vel.z)) > 0.6;
    // 12/27 軽くする28案の4「動きの更新を近さで間引く」（一の組・docs/specs/gouri_light_1227.md の 4 の下・?root1227=1 の陰・この案だけ切るのは ?gouri4=0）：
    //   携帯で 30m より先の名の無い兵は、斬り合い・寄せ・逃げの途中でも骨を毎コマでなく 30〜60m は一秒 15 回・60m より先は一秒 8 回で進める
    //   （前は相手が 14m 内に居るだけで何 m 先でも毎コマ）。打たれた・よろけ・倒れる途中・名のある者・自分の組・騎馬の突きは毎コマのまま。兵の数・形・位置は変えない。
    const g4 = !nearPose && !gaitShift && h.drove && !window.__apx?.nogouri4 ? gouri4Every(u, d, CPU_LEAN) : 0;
    const protectedPose = nearPose || gaitShift || (!g4 && combatThinking(u, Infinity));
    const g4cmb = g4 > 0 && combatThinking(u, Infinity);
    if (CPU_LEAN && !protectedPose && u.alive && !u.dying && h.drove &&
        !thinkingPhase(u, d, army.frameNo) && !window.__apx?.nogate) { gripHold(h, u, nearPose); continue; }
    // 12/07 docs/追加最適化2_update系.md 対策2：パソコンも、15m より先（nearPose の外）で打ち合っていない人の骨は刻みを粗く
    //   （止まって待つ人は 1/12 秒・25m より先を歩く人は 1/15 秒）。被弾・振り・狙い・倒れはすぐ毎コマへ。?pchum=0・__apx.nopchum で前
    const pcCalm = !CPU_LEAN && PCHUM && !window.__apx?.nopchum && !protectedPose && u.alive && !u.dying && h.drove && !u.mounted &&
      !u.target && !u.atk && !u.swing && !u.bind && !u.hit && !(u.stagger > 0) && !u.charging && !u.fleeing;
    const pcSpd = pcCalm ? Math.abs(u.vel.x) + Math.abs(u.vel.z) : 9;
    const pcEvery = pcCalm && pcSpd < 0.15 ? 1 / 12 : pcCalm && d > 25 ? 1 / 15 : 0;
    const every = g4cmb ? g4 : pcEvery ? pcEvery : !CPU_LEAN || nearPose || !u.alive || u.dying || u.mounted && u.charging && u.qualityTier !== 2 ||
      protectedPose ? 0 : u.qualityTier === 2 ? (HOT() ? 0.9 : 0.6) : HOT() ? (FAR_TIGHT(d) ? 1 / 6 : 1 / 8) : FAR_TIGHT(d) ? 1 / 8 : 1 / 12;   // 12/05 owner3（熱）：iPhone の 60m より遠い中景の骨だけ刻みを少し粗く（60m 内は前の通り。?apx の noheat3 で前の通り）   // 端末がかなり熱い時は中景・遠景の骨の刻みだけ粗く（近く・武将・斬り合いは毎コマのまま）
    if (every > 0) {
      // 同時に動き始めた兵の骨を同じコマでまとめて進めない（どの画質でも。揃うと一コマに何十人分の骨が重なる）。
      // 決めた回数を保ち、兵の番号で更新の時刻だけをずらす。
      // 経過時間は h.acc に残すので、歩みや斬り合いの時計は失わない。
      const phase = (Math.imul(u.id, 2654435761) >>> 0) / 4294967296;
      const slot = Math.floor(army.time / every + phase);
      if (h.drove && h.animEvery === every && h.animSlot === slot) { gripHold(h, u, nearPose); continue; }
      h.animEvery = every; h.animSlot = slot;
    } else {
      h.animEvery = 0;
      if (h.acc < every) continue;
    }
    // 骨は一度だけ進める。ばねの刻みは sway 側で抑え、歩みと動作の時計は経過分を全て使う。
    const step = h.acc; h.acc = 0;
    if (!nearPose) gripPose(h, step);
    // 馬上の人：兵の根元と鞍の入れ物の行列を今のコマに合わせてから動かす
    if (u.mounted && u.seat) { u.mesh.updateMatrix(); u.mesh.updateWorldMatrix(false, false); u.seat.updateWorldMatrix(false, false); }
    // 倒れた者も近くは実写の顔のまま（亡骸の顔が人形の顔に戻らないよう）
    //   携帯も十四メートルまで実写の顔（六メートルでは騎馬武者の顔が描いた目の人形の顔に見えた。10/7 kaito）。
    if (h.xb) crowdFace(h, d <= Math.max(15, Q.face ?? HUM.face) && !h.lodFar && h.faceOK !== false);
    h.far = !u.isPlayer && !named && d > HUM.lite;
    h.near = nearPose;
    h.mwHold = false;
    // 12/04 F11（1.11「槍が手から浮く」）：腕の握り合わせは遠い人も省かない。省くと、八〜十五メートルより先の兵は腕が録った動きのまま下がり、
    //   槍・鉄砲・刀だけが体の前に立って宙に見えた（手と柄の間 0.3〜0.6m）。右手の二関節だけなので軽い（左手は armsPose が遠くで省く）。?armsfar=0 で前
    hm('s.loop'); driveHuman(h, step, nearPose, nearPose || ARMS_FAR); hm('s.drive');
    gripKeep(h, u);
    h.drove = true;
    HSTAT.driven++;
    if (HSTAT.g4) { const k = nearPose ? 'near' : gaitShift ? 'gait' : (!u.alive || u.dying) ? 'dead' : g4cmb ? 'g4slot' : every > 0 ? 'slot' : d > 60 ? 'cmb60' : d > 30 ? 'cmb30' : 'cmb15'; HSTAT.g4[k] = (HSTAT.g4[k] || 0) + 1; }   // 案4 の数え（量りの道具が HSTAT.g4 を置いた時だけ）
    // 倒れる動き（units.js の animDeath）が終わっていれば、ここで固める
    if (!u.alive && (u.death ? u.death.t >= DEATH_END && !u.death.aid && !(u.death.throe > u.death.th) : (u.deadT || 0) >= 1)) h.still = true;
  }
  hm('s.loop');
  if (MEM_TIGHT) {
    let middleN = 0;
    for (let ui = 0, uA = army.units, u = uA[0]; ui < uA.length; u = uA[++ui]) u.poolFar = !qualityKeeper(u);
    // 貸出を待つ近い兵も中景の枠へ入れる。骨の枠が空くまで全身を残す。
    for (let ci = 0; ci < humanCandidates.length; ci++) { const c = humanCandidates[ci];
      const u = c.u;
      if (u.human && humans.has(u.human)) u.poolFar = false;
      else if (middleN < MIDDLE_MAX) { u.poolFar = false; middleN++; }
      if (!u.poolFar && u.efuda) efudaSet(u, null);
    }
  }
  hm('s.tail'); HSTAT.made += madeThisFrame;
  { const S = HSTAT.sub || (HSTAT.sub = {}); S['n.driven'] = (S['n.driven'] || 0) + HSTAT.driven; S['n.humans'] = (S['n.humans'] || 0) + humans.size; S['n.want'] = (S['n.want'] || 0) + HSTAT.want; }   // 数（コマの平均）
}
// 見本の画面（tools/inspect.js）から：一人を人にして、一コマ動かす
const GOURI4 = typeof location !== 'undefined' && /[?&](root1227|rootrest)=1(&|$)/.test(location.search) && !/[?&]gouri4=0(&|$)/.test(location.search);
// 案4：30m より先の名の無い兵の骨の刻み（秒）。0 は「この決まりを掛けない＝前のまま」。打たれた・よろけ・倒れる途中・名のある者・本人・自分の組・武将・騎馬の突きには掛けない
function gouri4Every(u, d, lean) {
  if (!GOURI4 || !lean || !(d > 30) || !u.alive || u.dying || u.hit || u.stagger > 0 || u.name || u.isPlayer || u.isSub || u.type === 'busho' || (u.mounted && u.charging)) return 0;
  return d > 60 ? 1 / 8 : 1 / 15;
}
const PCHUM = typeof location === 'undefined' || !/[?&]pchum=0\b/.test(location.search);
// 12/09 F11（1.11「槍が手から浮く」）：15m より先の骨は 1/12〜1/8 秒ごとにしか動かさない（上の PCHUM・携帯の CPU_LEAN）。その間のコマも units.js は
//   得物の束（u.hand）を毎コマ置き直すので、束だけが骨より先に動き（gripPose の担ぎ・寄せも掛からない）、止まって待つ・座る・語る槍足軽の手から
//   槍が 0.1〜0.35m 離れていた（森部 19・墨俣 5・野田福島 2／60秒。?pchum=0 で 0）。骨を動かさないコマは、束の行列を骨を動かした時のまま留める
//   （位置の値は units.js の物のまま・次に骨を動かすコマで armsPose が元の置き方へ戻す）。?f11hold=0 で前
const F11HOLD = typeof location === 'undefined' || !/[?&]f11hold=0\b/.test(location.search);
const F24LEAK = typeof location !== 'undefined' && /[?&]f24leak=1(&|$)/.test(location.search);   // 12/25 F24：戦を出る時に選び直しの控えから本人の相手も外す（既定は切）
const F24HD = typeof location !== 'undefined' && /[?&]f24hd=1(&|$)/.test(location.search);   // 12/24 F24：見せ直す骨の人の得物の束を自動の行列へ（useHuman・既定は切）
const F24YARI_Q = typeof location !== 'undefined' && /[?&]f24yari=1(&|$)/.test(location.search); const F24YARI = () => F24YARI_Q || !!(globalThis.__apx && globalThis.__apx.f24yari);   // 12/24 F72：実行時の口（globalThis.__apx.f24yari）も URL と OR（同じコマの切／入の道具が切り替える・既定の動きは不変）   // 12/20 F24：画面の外と見た人の得物の束も骨の握りに留める（既定は切）
const F44BOW_Q = typeof location !== 'undefined' && /[?&]f44bow=1\b/.test(location.search) && !/[?&]f18hold=0\b/.test(location.search); const F44BOW = () => F44BOW_Q || !!(globalThis.__apx && globalThis.__apx.f44bow);   // 12/24 F72：実行時の口（globalThis.__apx.f44bow）も URL と OR（同じコマの切／入の道具が切り替える・既定の動きは不変）   // humans_arms.js と同じ旗（既定は切）。?f18hold=0 で F18 の留めだけ外す（前後の比べ用）
const GUN_NO_HOLD = flag1227('f92grip') && flag1227('f92nerai') && !(typeof location !== 'undefined' && /[?&]kyou4te=0(&|$)/.test(location.search));
function gripKeep(h, u) {
  const hd = u.hand;
  if (!F11HOLD || !hd || !u.alive || u.dying) { h.gripM = null; return; }
  if (hd.matrixAutoUpdate) hd.updateMatrix();
  (h.gripM || (h.gripM = new THREE.Matrix4())).copy(hd.matrix);
}
function gripHold(h, u, nearPose) {
  const hd = u.hand;
  if (!h.gripM || nearPose || !hd || !u.alive || u.dying) return;
  // 12/30 K1226e（docs/specs/kyou4_buki_1230.md）：鉄砲が狙う・火蓋・放つ間は留めない。留めの控えは骨を前に動かした時（担ぎ・込め直しで筒を立てた形）の行列なので、
  //   狙いで筒を相手へ向け直した行列（army_anim.js poseGun）を上から消し、筒が真上のまま放つ兵が出た（設楽原の一斉射・84 度）。骨の止まったコマの手への寄せは poseGun の側がもうしている
  if (GUN_NO_HOLD && !u.mounted && u.type === 'gun' && (u.gunPh === 'aim' || u.gunPh === 'kiri' || u.gunPh === 'fire')) return;
  if (hd.matrixAutoUpdate) { hd.matrixAutoUpdate = false; h.mtMat = true; }
  hd.matrix.copy(h.gripM); hd.matrixWorldNeedsUpdate = true;
}
function showHuman(u) { madeThisFrame = -99; madeFaces = 0; const had = !!u.human, a = performance.now(); const ok = useHuman(u, true); if (!had && u.human) { const d = performance.now() - a; HSTAT.forceN = (HSTAT.forceN || 0) + 1; HSTAT.forceMs = +((HSTAT.forceMs || 0) + d).toFixed(2); if (d > (HSTAT.forceMax || 0)) HSTAT.forceMax = +d.toFixed(2); (HSTAT.forceL || (HSTAT.forceL = [])).push(+d.toFixed(2)); if (HSTAT.forceL.length > 400) HSTAT.forceL.shift(); } if (ok) { u.human.skelDirty = true; if (u.human.xb) crowdFace(u.human, true); } return ok; }

// 中景の焼いた動き（crowd_vat.js）が、場面の外の作り物の人を作る・手放す
VAT.hooks.build = buildHuman;
VAT.hooks.release = (h) => { humanPool.delete(h); releaseHumanBounds(h); freeSkeletons(h); h.mixer?.stopAllAction(); h.mixer?.uncacheRoot(h.model); };

export { prefetchLook, prefetchFaces, makeHuman, buildHuman, efudaPose, disposeBattleHumans, updateHumans, warmVatLooks, warmVatRig, faceSteps, showHuman };

// K705①：今の兜（見本の骨の頭に合わせた位置と大きさ）を、K697 の侍の焼き込んだ兜の箱へ合わせる行列を一度だけ作り、兜の行列の前に掛ける。
//   焼き込んだ兜の頂点を骨の行列で実際に動かして（applyBoneTransform）頭の骨の座標で測る（形の bind の縮めが入るので、骨の逆行列だけでは位置がずれた）
const HELM_CS = new Map();   // K744（12/02 クラウドし）：兜の形ごとの合わせ（スキャンの兜と騎馬武者の Lupa の筋兜で箱が違う。一つを使い回すと後の兜がずれて目を覆った）
// K697 手順5 座る人の色：小袖は姿の色（kosodeCol）、袴は小袖を沈めた色か人ごとの四色、肩衣は軍議の侍・名のある人（茶会・寺・僧の外）だけ、帯は姿の帯
const ZA_HAK = [0x3a3430, 0x4a3d2c, 0x34322c, 0x5a4a3a];
const K1890_KOS = [0x4a5560, 0x54402f, 0x6e4c34, 0x5a5650];   // 藍鼠・焦茶・柿渋・灰
const K1890C = typeof location === 'undefined' || !/[?&]k1890c=0(&|$)/.test(location.search);
const K1231NM = typeof location === 'undefined' || !/[?&]k1231nm=0(&|$)/.test(location.search || '');
export function zaTint(u, L) {   // 12/11 F51：束（crowd_vat.js）の小荷駄の形も同じ色の決めを使う
  if (K1474R && k697ZKind(u, L) === K697R) return k1537Tint(u, L) || { kos: 0xe2803e, hak: 0xacd0d2, kata: 0xacd0d2, obi: 0x96bec2, bald: false, r: 1 };   // K1474 蘭丸の形：色は絵のまま（k697ZMaterial の r の道）
  let kos = L.kosodeCol || L.cloth || 0x5a4a3a; const i = ((u.id || 0) % 4 + 4) % 4;
  const kc = new THREE.Color(kos), hsl = kc.getHSL({});
  // 夜の広間で暗い小袖が黒い塊に見えた（前の作りは布の明るさを足していた）。僧の墨染の外は明るさを少し持ち上げる
  // K1890（長 12/31・大滝寺の一揆が白い衣に・本能寺の座敷の人が灰色のシャツに見えた）：上の明るさ（hsl.l）は光の計算の空間（linear）の数で、暗い小袖はどれも 0.26 を割る → linear の 0.26 へ上げていたので、
  //   画面の色（sRGB）では 0.55 ほどの白茶になった（例 0x484339 → 0x998f7c）。明るさは画面の色で見て、画面の色で 0.32 まで「少し」持ち上げる。袴ほかの色の決めは前のまま。?k1890c=0 で前
  if (K1890C) { const hs = kc.getHSL({}, THREE.SRGBColorSpace); if (!L.bozu && hs.l < 0.32) kos = new THREE.Color().setHSL(hs.h, hs.s, 0.32, THREE.SRGBColorSpace).getHex(); }
  else if (!L.bozu && hsl.l < 0.26) kos = new THREE.Color().setHSL(hsl.h, hsl.s, 0.26).getHex();
  const hak = L.bozu ? 0x24221f : hsl.l > 0.6 ? ZA_HAK[i] : new THREE.Color().setHSL(hsl.h, Math.min(0.25, hsl.s), Math.max(0.08, hsl.l * 0.55)).getHex();
  // 被衣の女（11/30 K697 手順5 の残り）：袴を穿かない＝足元まで小袖と同じ色の裾・肩衣無し。12/1：女の形（K697ZW＝一枚の裾・垂髪）。名のある女も同じ（尼は髪無し）
  if (k697ZWoman(u, L)) return { kos, hak: kos, kata: 0, obi: L.obi || 0x30251c, bald: !!L.bozu, w: 1 };
  if (L.kazuki) return { kos, hak: kos, kata: 0, obi: L.obi || 0x30251c, bald: false };
  // K744 僧兵（K697T）：衣は墨染・白の衣、袴の升は衣を沈めた色（括り袴）、鉢巻の人は鉢巻を裹頭の布の色で。剃った頭
  // K0102SO（1/02 kaito2 フル・checklist「根来の僧兵の近い姿」）：近い僧兵は黒い小袖に黒い股引・裸足で「具足の無い黒い体」に見えた（遠い形 soheiBody は衣の下が白い脛・履物）。
  //   今の形（K697T）の升だけで：股引と脚絆の升＝白い括り袴と脛巾の色（裹頭の布を少し沈めた色）・足＝白い足袋に草鞋（so）・腹巻を着る者（look.haramaki＝十人に三人）は腹巻の胴の升（dou・威の色は人ごと）。形は足さない。?k0102so=0 で前
  if (k697Sohei(u, L)) { if (K0102SO) { const id = u.id || 0; return { kos, hak: new THREE.Color(L.kato || 0xe2ddcf).multiplyScalar(0.8).getHex(), kata: L.hat === 'hachimaki' ? (L.kato || 0xe2ddcf) : 0, obi: 0x2a241e, bald: true, t: 1, so: 1, ...(L.haramaki ? { dou: 1, dl: K0102SO_ODOSHI[(id % 3 + 3) % 3] } : {}), ...(K0102KM ? { km: 1, ...(!L.haramaki && L.kesa ? { ke: L.kesa } : {}) } : {}) }; }   // K0102SO-b（?k0102km=0 で前）：衣の裾は皆・袈裟は腹巻を着ない者（腹巻の者は胴が上に来る）
    return { kos, hak: new THREE.Color().setHSL(hsl.h, Math.min(0.15, hsl.s), Math.max(0.07, hsl.l * 0.55)).getHex(), kata: L.hat === 'hachimaki' ? (L.kato || 0xe2ddcf) : 0, obi: 0x2a241e, bald: true, t: 1 }; }
  // K744 立って戦う小袖の男（K697T）：袴の升＝股引・脚絆（小袖より暗い木綿）・肩衣の升＝鉢巻（鉢巻の無い人は捨てる）
  if (k697Tachi(u, L)) { const tt = { kos, hak: hsl.l > 0.6 ? ZA_HAK[i] : new THREE.Color().setHSL(hsl.h, Math.min(0.2, hsl.s), Math.max(0.07, hsl.l * 0.6)).getHex(), kata: L.hat === 'hachimaki' || u.look?.hat === 'hachimaki' ? (L.hachi || u.look?.hachi || 0xe2ddcf) : 0, obi: L.obi || 0x30251c, bald: false, t: 1 };
    // K1538（?k1538=1）：名の無い立つ小袖の男（門徒・百姓兵・町衆）のうち鉢巻の無い三人に一人は頬かむり（手拭いの色は人ごと）。髪と髷は布の下＝捨てる
    if (K1538 && !tt.kata && !u.name && ((u.id || 0) % 3 + 3) % 3 === 0) { tt.ho = K1538_HO[(((u.id || 0) / 3 | 0) % 4 + 4) % 4]; tt.bald = true; if (K1890C && tt.ho !== 0x53617e) tt.ho = tt.ho === 0xd6cfbc ? 0x6a7890 : tt.ho === 0x8c6c4a ? 0x3c4760 : 0x53617e; }   // K1890：頬かむりは頭に沿って肩へ垂れる形なので、晒しは白髪・柿渋は黄色い長い髪に見えた → 藍・褪せた藍・濃い藍（布と分かる色）へ
    // K1890（長 12/31「小袖の色が一戦の中で一色」）：名の無い立つ小袖の男で、戦の定義が暗く地味な色（画面の色で明るさ 0.4 未満・彩り 0.35 未満）の時だけ、五人に四人を地味な四色（藍鼠・焦茶・柿渋・灰）へ散らす。
    //   白装束・名のある人・僧（別の道）・彩りの在る色（色に意味の在る定義）は外れる。股引の色は定義から決めたまま。?k1890c=0 で前
    if (K1890C && !u.name) { const hs = new THREE.Color(L.kosodeCol || L.cloth || 0x5a4a3a).getHSL({}, THREE.SRGBColorSpace), q = (((u.id || 0) * 7 + ((u.id || 0) >> 2)) % 5 + 5) % 5; if (hs.l < 0.4 && hs.s < 0.35 && q) tt.kos = K1890_KOS[q - 1]; }
    if (K1538 && !u.name && ((u.id || 0) % 5 + 5) % 5 < (K1890C ? 1 : 2)) tt.mk = 1;   // 五人に一人（前は二人）は袖を肘までたくし上げる（巻き上げた輪は Blender の形・肘から先の袖は材質が捨てる）
    if (K1538 && !tt.kata && !u.name && !tt.ho && ((u.id || 0) % 3 + 3) % 3 === 1) tt.ks = 1;   // 三段目：鉢巻も頬かむりも無い人の半分（三人に一人）は笠（Blender の形・足軽の陣笠の形を菅の色で）
    if (K1538DOU && !u.name && ((u.id || 0) % 4 + 4) % 4 === 3) tt.dou = 1;   // 四人に一人は小袖の上に腹巻の胴だけ（足軽の胴の形・草摺と籠手は無し）
    if (K1538HD && !u.name && ((u.id || 0) % 3 + 3) % 3 === 2) tt.hd = 1;   // 裸足（?k1538hd=1）：名の無い人の三人に一人＝頬かむりも笠も無い人（被り物と同じ刻み id%3 に乗せる＝束の形の組み合わせを増やさない。別の刻みにすると形が倍になり描く回数が増える）。残りは素足に草鞋
    return tt; }
  // K718（12/23 クラウドし・伊達編 e06 小田原の白装束）：袴の色を姿で決めた人（L.hakCol）は、その色の袴で肩衣を着せない（白の小袖・白の袴の死に装束）
  if (L.hakCol != null) return { kos, hak: L.hakCol, kata: 0, obi: L.obi || 0x30251c, bald: !!L.bozu };
  // 12/31 クラウドさ（K1537 (c) 寝間着の信長・docs/specs/k1537_kimono_1228.md の 3「白い寝間着の升の色（肩衣なし）」）：寝間着（honnoCloth）は小袖一枚で袴を穿かない。
  //   明るい小袖は ZA_HAK の暗い袴になり、白い寝間着の上様が黒い袴を穿いていた。袴の升を小袖と同じ色に（被衣の女の道と同じ）。?k1231nm=0 で前
  if (L.honnoCloth && K1231NM) return { kos, hak: kos, kata: 0, obi: L.obi || 0x30251c, bald: !!L.bozu };
  const kata = !L.bozu && !L.honnoCloth && (u.type === 'samurai' || u.type === 'busho') ? hak : 0;
  return { kos, hak, kata, obi: L.obi || 0x30251c, bald: !!L.bozu };
}
// 被衣（11/30 stall_kick 係 iMac・K697 手順5 の残り「立つ被衣の女房衆」）：前の人形の裹頭の形（humans_dress.js soheiKato）を K697Z の頭の骨へ。
//   前の人形の頭に合わせて作った形なので、頭の骨の座標で被衣の頂の帽の箱を K697Z の頭の箱（k697HeadBox）へ合わせる（幅で縮め、頂を頭の頂の少し上へ）
const KZ_COL = [0xe2dccc, 0x8a4a52, 0x6e6488, 0x6f7f58, 0xa88a5e];   // 被衣の色（女の形の人・k697Kazuki）
let KZ_C = null; const KZ_CS = {};   // 頭の箱は形ごと・被衣（顔を出す）と裹頭（目の窓）ごとに合わせる
function k697Kazuki(h, L, ZK = K697Z) {
  // 12/4 iMac 見た目（K697）：被衣は小袖を頭から掛けた物で、全員同じ生成りでは白い袋に見えた → 女の形の人は絹の小袖の色（白練・蘇芳・藤・萌黄・香色の沈んだ色）を人ごとに。?k697wf=0 で前
  const op = L.open ?? 1;
  const kc = ZK === K697ZW && K697_ON.wf && op ? KZ_COL[(h.u?.id || 0) % KZ_COL.length] : L.kazuki;
  const geo = soheiKato({ kato: kc, vi: (h.u?.id || 0) % 6, open: op }), hb = k697HeadBox(ZK);
  const ck = (ZK === K697T ? 't' : ZK === K697ZW ? 'w' : 'z') + op; KZ_C = KZ_CS[ck] || null;
  const m = attachBody(h, 'Head', geo, SRC.fitH, UNIT_MAT); if (!m) return;
  if (hb) {
    if (!KZ_C) {
      // 被衣の帽（窓より上＝頭を覆う所）の箱を、頭の骨の座標で
      const P = geo.attributes.position, v = new THREE.Vector3(), cap = new THREE.Box3();
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (v.y > 1.625) cap.expandByPoint(v.applyMatrix4(m.matrix)); }
      const sc = cap.getSize(new THREE.Vector3()), sh = hb.getSize(new THREE.Vector3()), cc = cap.getCenter(new THREE.Vector3()), ch = hb.getCenter(new THREE.Vector3());
      // 布の厚みと髪の分（帽は頭より 1 割広い）を残して、横と前後の幅で合わせる
      const r = Math.min(1.35, Math.max(0.75, 1.1 * (sh.x + sh.z) / Math.max(1e-6, sc.x + sc.z)));
      const ty = hb.max.y + sh.y * (op ? 0.04 : 0.06), cy = cap.max.y;
      // 僧兵の裹頭（op 0・目の細い窓）：頂を合わせると窓が額に来て目が隠れ、下げると剃った頭の頂が抜けた。頂は頭を覆ったまま、縦だけ伸ばして窓を目の高さ（頂から頭の二割二分下）へ
      let ky = 1;
      if (!op) { v.set(0, 1.607, 0.1).applyMatrix4(m.matrix); const dist = Math.max(1e-4, cy - v.y); ky = Math.min(1.8, Math.max(1, 1 + 0.22 * sh.y / (r * dist))); }
      KZ_C = new THREE.Matrix4().makeTranslation(ch.x, ty, ch.z).multiply(new THREE.Matrix4().makeScale(r, r * ky, r)).multiply(new THREE.Matrix4().makeTranslation(-cc.x, -cy, -cc.z));
      KZ_CS[ck] = KZ_C; K697Z.kzFit = { r: +r.toFixed(3), sc: sc.toArray().map((x) => +x.toFixed(4)), sh: sh.toArray().map((x) => +x.toFixed(4)) };
    }
    m.matrix.premultiply(KZ_C);
  }
  h.parts.kazuki = m;
}
function k697FitHelm(h) {
  const m = h.parts.kabuto, sk = h.parts.k697; if (!m || !sk) return;
  const KG = m.geometry; let HELM_C = HELM_CS.get(KG) || null;
  if (!HELM_C) {
    const hi = k697HelmIdx(); if (!hi || !hi.length) return;
    h.root.updateMatrixWorld(true); sk.skeleton.update();
    const hb = h.bones.Head, toHead = hb.matrixWorld.clone().invert(), v = new THREE.Vector3(), box = new THREE.Box3();
    const P = sk.geometry.attributes.position;
    const HS = !globalThis.__apx?.helmrb && k697HelmSamp();
    if (HS && HS.pos === P) {   // 12/12 t44 改修01：写しておいた位置と骨の重みで骨の動きを当てる（three の applyBoneTransform と同じ式。GPU から読み戻さない）
      const S = HS.s, bones = sk.skeleton.bones, inv = sk.skeleton.boneInverses, base = new THREE.Vector3(), t = new THREE.Vector3(), mm = new THREE.Matrix4();
      for (let o = 0; o < S.length; o += 11) {
        base.set(S[o], S[o + 1], S[o + 2]).applyMatrix4(sk.bindMatrix); v.set(0, 0, 0);
        for (let c = 0; c < 4; c++) { const w = S[o + 7 + c]; if (w !== 0) { const bi = S[o + 3 + c]; mm.multiplyMatrices(bones[bi].matrixWorld, inv[bi]); v.addScaledVector(t.copy(base).applyMatrix4(mm), w); } }
        v.applyMatrix4(sk.bindMatrixInverse); sk.localToWorld(v); box.expandByPoint(v.applyMatrix4(toHead));
      }
    } else for (let j = 0; j < hi.length; j += 7) { v.fromBufferAttribute(P, hi[j]); sk.applyBoneTransform(hi[j], v); sk.localToWorld(v); box.expandByPoint(v.applyMatrix4(toHead)); }
    const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const ob = g.boundingBox.clone().applyMatrix4(m.matrix);
    const co = ob.getCenter(new THREE.Vector3()), cb = box.getCenter(new THREE.Vector3()), so = ob.getSize(new THREE.Vector3()), sb = box.getSize(new THREE.Vector3());
    // 大きさ：焼き込んだ兜は錣・吹返しが広く（箱で 1.25 倍）、そのままでは眉庇が目を覆った。1.12 倍までにし、鉢の頂を焼き込んだ兜の頂へ合わせる
    let r = Math.min(1.12, Math.max(0.85, (sb.x + sb.y + sb.z) / Math.max(1e-6, so.x + so.y + so.z)));
    // K744（12/02 クラウドせ）：頂から 1.5cm 下げると眉庇が目の高さに来て、顔の寄りで目が隠れた（侍の顔が鼻から下だけ）。頂を焼き込んだ兜の頂より 0.5cm 上へ合わせ、眉庇を眉の上へ（2.5cm では額が出て兜が浮いた）。?k744helm=0 で前
    const HELM_UP = /[?&]k744helm=0(&|$)/.test(globalThis.location?.search || '') ? -1.5 : +((globalThis.location?.search || '').match(/[?&]k744helm=(-?[\d.]+)/)?.[1] || 0.5);
    cb.y = box.max.y + HELM_UP; co.y = ob.max.y;   // 頭の骨の座標は cm
    if (m.userData.lupa) {
      // K744（12/02 クラウドし）：騎馬武者の Lupa の筋兜は鉢が高く（頭の骨で 40cm・焼き込んだ兜は 27.5cm）、頂を焼き込んだ兜の頂へ合わせると
      //   眉庇が鼻まで下りて顔が隠れた（騎馬武者の顔が見えない）。錣の裾を焼き込んだ兜の錣の裾へ合わせ、高い鉢は頭の上へ出す。前後は後ろの端で、
      //   大きさは横幅で（吹返しの広い焼き込んだ兜より細いので 1.05 倍まで）。?k744lupa=<cm> で上下を試す（既定 4）・?k744lupa=off で前
      const q = globalThis.location?.search || '', LQ = q.match(/[?&]k744lupa=([^&]*)/)?.[1];
      if (LQ !== 'off') {
        r = Math.min(1.05, Math.max(0.9, sb.x / Math.max(1e-6, so.x)));
        cb.z = box.max.z - r * (ob.max.z - co.z); co.y = ob.min.y; cb.y = box.min.y + (LQ != null && LQ !== "" ? +LQ || 0 : 4);   // 4cm 上で眉庇が眉の上（12/02 の撮りで 0 は目が隠れた）
      }
    }
    HELM_C = new THREE.Matrix4().makeTranslation(cb.x, cb.y, cb.z).multiply(new THREE.Matrix4().makeScale(r, r, r)).multiply(new THREE.Matrix4().makeTranslation(-co.x, -co.y, -co.z));
    K697S.helmFit = { r: +r.toFixed(3), d: cb.clone().sub(co).toArray().map((x) => +x.toFixed(4)), sb: sb.toArray().map((x) => +x.toFixed(4)), so: so.toArray().map((x) => +x.toFixed(4)) };
    HELM_CS.set(KG, HELM_C);
  }
  m.matrix.premultiply(HELM_C);
}
