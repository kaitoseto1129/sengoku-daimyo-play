// この戦で使う材質の描き方を用意する。見本は戦場へ残さない。
import { K2KI } from './k2_ki.js';
import * as THREE from 'three';
import { onF84Exit } from './f84_leak.js';
// 12/24 F84（K564・?f84leak=1 の時だけ呼ばれる）：支度の記録（window.__loadTimes.programs＝下の stats）の soon・later は、後回しの見本（前の戦の兵・場面の物）と battle を
//   閉じ込めたまま次の戦の支度まで残り、題へ戻った後も前の戦（Battle）が丸ごと残った（iPad 縦・?tight=1 の d11 の勝ちの締め。[[Scopes]] の閉じ包みまでたどった道：
//   __loadTimes.programs.soon [[Closure (prepareBattlePrograms)]] battle）。戦を出たら後回しの組みは要らない（later は戦が替わると捨てる決まり）ので外す
onF84Exit(() => { const P = typeof window !== 'undefined' && window.__loadTimes?.programs; if (P && typeof P === 'object') { P.soon = null; P.peek = null; P.later = null; } });
import { MAT, MAT_I, MAT_P, arrowGeometry, EMBER_GEO, EMBER_MAT, litterMaterial } from './units_model.js';
import { humanProgramSamples, preparationFrame, realFrame } from './humans.js';
import { YUMI } from './yumi.js';
import { fallenVariant, fadedVariant, groundFlagVariant } from './army_ground.js';
import { fieldSignsPrepare } from './field_signs.js';
import { armorProgramSamples } from './armor_wear.js';
import { hasMultiDraw } from './world.js';
import { noboriArrSample, noboriStaffSample, vgProgramSample, noboriArrFireSample, noboriFireForget, noboriFieldSamples, noboriClothSamples } from './props.js';   // 12/07 K809c1：置き幟の紋の重ね絵の束の描き方も先に組む
import { fujinFor } from './fujin_place.js';
import { forestKinds } from './nobori_forest.js';
import { B3, b3OwnWait, b3WantOwn, b3IeKata, b3IeCol, b3Key, b3OwnKeyOf, B3_ARMOR } from './busho3d.js';
// 12/27 クラウド F73（?f73oke=1・既定は切）：名のある武将の自前の具足（Rodin の 2048 の色・法線の絵）は、支度で読み終わりを待って描き方を組むが、材質を着替えるのは
//   開戦の最初の描き（k705_bushou.js の onBeforeRender）なので、その絵は支度で GPU へ送られず、最初の描きで 10 枚まとめて送って一コマ 0.8〜1.6 秒止まっていた
//   （桶狭間 Android 915 CPU 4 倍遅く・中川金右衛門・木下雅楽助・毛利新介・服部小平太ほか）。読めた武将の具足の絵を支度で送る（送る時が前へずれるだけ＝画素は同じ）
const F73OKE = typeof location !== 'undefined' && /[?&]f73oke=1(&|$)/.test(location.search);
import { k705Spec } from './k705_bushou.js';   // 12/15 クラウドわ：武将ごとの具足の描き方を支度で組む
import { CREST_MAT, crestMats } from './humans_armor.js';
const K1217NFB = !/[?&]k1217nfb=0/.test(globalThis.location?.search || '');
// 12/19 05 UTC クラウドせ：兵の部品の一つの形・一人描きの束を影の受けの有無の両方で組む（?k1219rs=0 で前）
const K1219RS = !/[?&]k1219rs=0/.test(globalThis.location?.search || '');
const K1217GF = !/[?&]k1217gf=0/.test(globalThis.location?.search || '');
// 12/17 10 UTC クラウドし（稲葉山 137秒 か 09 UTC の【未】②③）：落ちた弓の番えた矢の薄れ（ya1|fire-fill）と、倒れた旗持ちの隊旗の泥（stdMudMat）の一つの形の描き方を支度で組む。?k1217ya=0 で前
const K1217YA = !/[?&]k1217ya=0/.test(globalThis.location?.search || '');
const K1219SP = !/[?&]k1219sp=0/.test(globalThis.location?.search || '');
// 12/19 22 UTC クラウドか（重さ・徳川編 今福 k09 の45〜200秒・_shi_proglate2 描くまま iPhone 見なし：77秒に来た鉄砲の隊の小旗〈gunFlagMat・鍵の継ぎ足しの無い Phong〉が
//   92.6秒に倒れ、泥の束 vg-batch-2|k758|… が戦の中で組まれ 67ms。支度の時に場に居る隊旗〈幟〉は鍵の継ぎ足しを持つので泥の鍵が別〈k758|stdmud|…〉で、見本に無かった）：
//   鍵の継ぎ足しの無い隊旗の写しでも泥の束と一つの形を先に組む（?k1219gf=0 で前）
const K1219GF = !/[?&]k1219gf=0/.test(globalThis.location?.search || '');
const F41FF = /[?&]f41ff=1(&|$)/.test(globalThis.location?.search || '');   // 12/19 F41：兵の素の Standard の火の照り付きを支度で組む（既定は切）
// 12/19 kaito「岩とかすり抜け」の続き：描き方を前もって組む仮の一枚で、層を外された物（K809c② のまとめた束に移った元の束＝層 0）にも仮の層を足し引きしていた。
//   その一枚の描画の途中で K809c② が「層が替わった」と束を解き、引いた後に層 0 のまま残って、稲葉山の杉と松の幹が二度と描かれなかった（当たりだけ残る見えない壁の元）。
//   層 0 の物は描かれないので仮の一枚に入れない。?k1219tree=0 で前の通り
// 12/19 F18（K727 稲葉山の GL の山・?f18lazy=1 の時だけ・既定は切）：描き方を組む見本の材質の絵（場にまだ無い具足・小袖・名のある将の具足など。稲葉山で約 100MB〔PC 換算〕）を
//   支度で GL へ送らない。見本を一枚に描く間だけ、場に無い絵を同じ色空間・同じ uv の口の 1 画素の仮の絵に替えて描き方（シェーダー）だけを組み、描いたらすぐ戻す。
//   本物の絵は場に出た時に初めて送る（出ないまま終わる絵は送らない）。描き方の鍵は同じなので組み直しは起きない。場の絵・描き先・箱の絵（Cube・3D）・uniforms の絵は触らない
const F18LAZY = /[?&]f18lazy=1(&|$)/.test(globalThis.location?.search || '');
const F18PH = new Map();
function f18Ph(t) {
  const k = t.colorSpace + '|' + t.channel + '|' + (t.isVideoTexture ? 'v' : '');
  let ph = F18PH.get(k);
  if (!ph) { ph = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); ph.colorSpace = t.colorSpace; ph.channel = t.channel; ph.needsUpdate = true; F18PH.set(k, ph); }
  return ph;
}
export const F18LAZY_STAT = { swapped: 0, skipped: 0, ph: F18PH };   // ph：仮の絵（確かめの道具が場に残っていないかを見る）
const K1219TREE = !/[?&]k1219tree=0/.test(globalThis.location?.search || ''), K1219TREE_ON = /[?&]k1219tree=1/.test(globalThis.location?.search || '') || K2KI;   // 01/01 k2_ki：軽い木なら三つの戦も木を描く
//   木が描かれて三角と描く回数が重さの帳の上限を越えた戦は既定で切る（12/19 budget gate：桶狭間 三角+37%・比叡山 描く回数+15%・箕作 三角+8%）。?k1219tree=1 で入れる
const K1219TREE_OFF = new Set(['okehazama', 'hieizan', 'mitsukuri']);
const K1215CR = !/[?&]k1215cr=0/.test(globalThis.location?.search || '');
// 12/15 18 UTC クラウドせ：戦の始めに居ない前立の色（森部の crest-black）の束も、最初に見つけた前立の形で全色分組む（?k1215cr2=0 で前）
const K1215CR2 = !/[?&]k1215cr2=0/.test(globalThis.location?.search || '');
// 12/19 04 UTC クラウドか：支度の時に場に前立が一つも無い戦（山崎 t01 は名のある将の兜が開戦1.6秒に出る）は上の全色の組みが走らず、
//   開戦2秒に兜の下の前立（sock:Head の一つの形 crest-gold／crest-black）と人の束の前立が戦の中で組まれていた（この箱で一度に約 450ms）。前立が無くても全色を組む（?k1219cra=0 で前）
const K1219CRA = !/[?&]k1219cra=0/.test(globalThis.location?.search || '');
import { MEM_TIGHT, S } from './settings.js';

import { compileBattleSlice, dryDraw, standIn, compileStandIns } from './compile_wait.js';
// K1360（遊んだ人「出陣までのロードが長くてやる気が失せる」）：見本は全部後回し（布陣図の間と戦の中）にし、札の間は最初の画に映る物だけを組む（compile_wait.js dryDraw）。?k1360=0 で前
const K1360 = !/[?&]k1360=0(&|$)/.test(globalThis.location?.search || '');
const K1360B = !/[?&]k1360b=0(&|$)/.test(globalThis.location?.search || '');   // 二段目（送りの描きの束ね省き。compile_wait.js・humans_horse_gait.js も）
const F88TKF = typeof location !== 'undefined' && !/[?&]f88tkf=0(&|$)/.test(location.search);   // 12/25 F88（下の doOnce・既定は入・?f88tkf=0 で前）   // 12/28 重さの残りの係：関所（日英218戦）を通った後も切だったので既定を入に（?f88tkf=0 で前）
const F88NO = (typeof location !== 'undefined' && (location.search.match(/[?&]f88no=([a-z,]+)/) || [0, ''])[1]) || '';   // 12/26 F88：?f88tkf の部分ごとの切り（確かめの道具だけ）
const F73BEAT = typeof location !== 'undefined' && /[?&]f73beat=1(&|$)/.test(location.search);   // 12/23 クラウド F73（組み立ての途中で支度の見張りへ進みを知らせる・既定は切）
import { vatProgramSamples } from './crowd_vat.js';
import { armyGeometryFree } from './world_army_geometry.js';
import { prepareWaterSurface } from './water_body.js';
import { kibaFarProgramSample } from './k697_kiba_far.js';
import { spearBloodProgramSample } from './blade_blood.js';
import { goalRingProgramSample } from './goal_ring.js';
// 12/24 F51（?f51leak=1 の時だけ）：後回しの束の見本の口 stats.soon（K1360・iPad など後回しの道）が window.__loadTimes.programs に残り、その包み（battle・shadow・current・objs）から
//   前の戦（Battle）が、題へ戻った後も丸ごと残った（iPad の UA・d11 を勝ちで締めて題へ戻した後の写しの根からの道はこの四本）。soon は支度の中で一度だけ使う口なので、戦の片付けで外す
if (typeof location !== 'undefined' && !/[?&]f51leak=0(&|$)/.test(location.search)) (globalThis.__f51leakHooks ||= []).push(() => { const P = globalThis.__loadTimes?.programs; if (P) { P.soon = null; P.peek = null; P.later = null; } });
const R45OBJS = typeof location !== 'undefined' && /[?&]r45objs=1\b/.test(location.search);   // 1/02 立身（下の objs を送りの後に空にする）
const F21BY = typeof location !== 'undefined' && /[?&]f21by=1\b/.test(location.search);   // 12/13 F21（下の bytesOf の by）
export { compileBattleSlice } from './compile_wait.js';

// 束で描かれる兵の部品か（units.js batchWalk の条件と同じ。骨・独自の描き方・形の変化・半透明の得物は束にしない）
const K1218HF = !(typeof location !== 'undefined' && /[?&]k1218hf=0(&|$)/.test(location.search));
const K1219HS = !(typeof location !== 'undefined' && /[?&]k1219hs=0(&|$)/.test(location.search));
function armyBatchable(c, m) {
  if (!c.isMesh || c.isSkinnedMesh || c.isInstancedMesh || c.isBatchedMesh || Array.isArray(m) || !m?.isMaterial) return false;
  const g = c.geometry;
  if (!g || g.morphAttributes.position || g.isInstancedBufferGeometry) return false;
  if (g.userData.unitFlag) return !m.transparent;
  return (!m.transparent || !!m.userData.unitBatch) && (!g.groups.length || g.groups.length <= 1);
}

// K214 kaito 11/9 夜「押した瞬間に遊べる・前もって支度」：組んだ描き方（GL のプログラム）を戦をまたいで残す。
//   前は戦を閉じると材質と一緒に描き方も捨て、同じ頁の次の戦（同じ人・具足・馬・地面）で百余りを組み直していた（桶狭間を二度続けると 152→109 組み直し）。
//   使い回しの印（usedTimes）を一つ足しておけば、three の取り出し（同じ鍵の物を探す）がそのまま拾う。数が上限を越えたら古い物から手放す
const KEPT = [], KEPT_SET = new Set(), KEEP_MAX = MEM_TIGHT ? 260 : 480;
export function keepPrograms(renderer) {
  const all = renderer.info.programs;
  if (!all || renderer.getContext().isContextLost()) return 0;
  if (!KEPT.lostHook) {
    KEPT.lostHook = true;
    // 文脈を失った描き方は使えない。残しの印を外して three の組み直しに任せる
    renderer.domElement.addEventListener('webglcontextlost', () => {
      for (const p of KEPT.splice(0)) if (--p.usedTimes === 0) { const i = renderer.info.programs.indexOf(p); if (i >= 0) renderer.info.programs.splice(i, 1); }
      KEPT_SET.clear();
    });
  }
  let n = 0;
  // 独自の描き方（ShaderMaterial）の鍵は three が描き方の文ごとに振る番号（36,37 など）。材質を返すと番号も消え、次の戦は同じ文でも新しい番号で組むので、
  //   残しても二度と拾われず GPU に溜まるだけだった（11/21 木津川口の持ち主：出入り一回ごとに約16本）。番号の鍵は残さない。
  //   本人の甲冑（domaru-h9）の写しは鍵に元の材質の uuid を入れる（humans_near_surface.js・K358）ので、これも次の戦で拾われない＝残さない
  for (const p of all) if (!KEPT_SET.has(p) && !/^\d/.test(p.cacheKey) && !/\|[0-9a-f]{8}-[0-9a-f]{4}-/.test(p.cacheKey)) { p.usedTimes++; KEPT.push(p); KEPT_SET.add(p); n++; }
  while (KEPT.length > KEEP_MAX) {
    const p = KEPT.shift(); KEPT_SET.delete(p);
    if (--p.usedTimes === 0) { const i = all.indexOf(p); if (i >= 0) all.splice(i, 1); try { p.destroy(); } catch (e) { /* 失った文脈 */ } }
  }
  return n;
}
// K626（11/30 stall_kick 係 Mac）：大きい形の束の描き方の見本。同じ名・同じ大きさ（itemSize・normalized・型）の属性を三点だけ持つ写し。
//   属性の作りが同じなら束の描き方も同じ。交ざった属性（interleaved）の形は束に入らない（army_human_batch.js の poolKey）ので作らない
const TINY = new Map();
function tinyLike(g) {
  const names = Object.keys(g.attributes).sort();
  if (names.some((k) => g.attributes[k].isInterleavedBufferAttribute)) return null;
  const key = (g.index ? 'i' : 'n') + names.map((k) => { const a = g.attributes[k]; return k + a.itemSize + (a.normalized ? 'n' : '') + a.array.constructor.name; }).join(',');
  let t = TINY.get(key);
  if (!t) {
    t = new THREE.BufferGeometry();
    for (const k of names) { const a = g.attributes[k]; t.setAttribute(k, new THREE.BufferAttribute(new a.array.constructor(3 * a.itemSize), a.itemSize, a.normalized)); }
    if (g.index) t.setIndex([0, 1, 2]);
    TINY.set(key, t);
  }
  return t;
}
// 骨の受け（humans_bones.js の sock:*）の下の物か（体の部品の束 batchHumanBody が見る所）
function underSock(o) {
  for (let p = o.parent, i = 0; p && i < 8; p = p.parent, i++) if (p.name && p.name.startsWith('sock:')) return true;
  return false;
}
// 12/19 クラウド F10（司令塔の頼み）：見本の写しは素の Mesh に材質を付け替えるので、Sprite の材質（SpriteMaterial）を Mesh に付けた物（板の束など）を写すと
//   center が無く、見本を描く所（drawPart の renderer.render → setValueV2f）で落ち、残りの見本の組みが全部止まっていた（試しの高遠の硝煙の束で 361→316・開戦後の初回の描きで組む）。
//   ①写しに元の center（無ければ Sprite の既定 0.5, 0.5）を持たせる ②一つの十二の束の描きで落ちても数えて次の束へ進む。?f10prep=1 の時だけ（既定は前の通り）
const F10PREP = typeof location !== 'undefined' && /[?&]f10prep=1(&|$)/.test(location.search);
// 12/19 F10（?f10late=1）：戦の途中で足される照り・抜きの写し（下の prepareBattlePrograms から）
const F10LATE = typeof location !== 'undefined' && /[?&]f10late=1(&|$)/.test(location.search);
import { f24BushoSamples, f24BushoSamplesSync } from './f24_prog.js';   // 12/26 F24（?f24prog=1 の時だけ呼ぶ）：名のある将の具足の見本（待ちの無い作りが既定）
const F24PROG_P = typeof location !== 'undefined' && /[?&]f24prog=1(&|$)/.test(location.search);
const LATE_V = new WeakMap();
function lateVariants(m, o) {
  if (!m || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshBasicMaterial) || m.userData?.camNearSolid) return [];
  const camLate = !!(o.userData && (o.userData.camBlock || o.userData.camNear || o.userData.ext));
  const key = (() => { try { return m.customProgramCacheKey(); } catch (e) { return null; } })();
  if (key == null) return [];
  const id = (camLate ? 'c' : 'f') + '|' + key;
  let per = LATE_V.get(m); if (!per) LATE_V.set(m, per = new Map());
  if (per.has(id)) return [];   // 同じ材質・同じ型は一度だけ
  const cp = (src) => { const c = src.clone(); c.onBeforeCompile = src.onBeforeCompile; c.customProgramCacheKey = src.customProgramCacheKey; c.userData = { ...src.userData }; return c; };
  const fire = (c) => { try { fireFillMat(c); } catch (e) { /* 足せなければそのまま */ } return c; };
  const near = (c) => { try { globalThis.__camNearMesh?.({ material: c }); } catch (e) { /* 同じ */ } return c; };
  const out = [];
  const hasF = key.includes('|fire-fill') || !!m.isMeshBasicMaterial, hasN = key.includes('|camNear');   // 照りは光を受ける材質だけ（world_common.js fireFillMaterial）
  if (!hasF) out.push(fire(cp(m)));
  if (camLate && !hasN) { out.push(near(cp(m))); if (!hasF) { out.push(near(fire(cp(m)))); out.push(fire(near(cp(m)))); } }
  per.set(id, out);
  return out;
}
let fireFillMat = () => {};
import('./world_common.js').then((W) => { fireFillMat = W.fireFillMaterial; }).catch(() => {});
// 12/26 クラウド F63（?f63load=1・既定は切・答えは同じ）：下の材質の見分け（/^crest-/・/^nearflag/・/^horse/ など）は、物ごとに material.customProgramCacheKey() を呼んでいた。
//   three の既定の customProgramCacheKey は onBeforeCompile の関数の字（数 KB〜十数 KB）を毎回作って返すので、d11 設楽原の支度で一度に 213MB のゴミ（正規表現の test の分）になっていた
//   （HeapProfiler の割り当ての標本・e09_ima_1226.md）。既定のままの材質の鍵は関数の字で、crest- などの頭には決してならないので、既定のままなら字を作らず '' とする（答えは同じ）
const F63LOAD = typeof location !== 'undefined' && /[?&]f63load=1(&|$)/.test(location.search);
//   12/26 二つ目：既定でない（自前の）鍵も、同じ材質に一度の支度で何十回も作っていた（8,192 回・一回 13KB 前後）。一度の支度（prepareBattlePrograms の一回）の間は材質ごとに一度だけ作って使い回す
let F63CPK = new WeakMap();
const f63cpk = (m) => { if (!F63LOAD) return m?.customProgramCacheKey?.() || ''; if (!m) return ''; if (m.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey) return ''; let k = F63CPK.get(m); if (k === undefined) { k = m.customProgramCacheKey?.() || ''; F63CPK.set(m, k); } return k; };
const F41PRE_P = typeof location !== 'undefined' && /[?&]f41pre=1(&|$)/.test(location.search);   // 12/25 F41 ?f41pre：立った布の束の版も支度で
const f41Vg = new WeakSet();
export async function prepareBattlePrograms(renderer, battle, camera, current = () => true, { uploadTextures, offscreen = true, shadow = null, progress = null, deferLater = false } = {}) {
  F63CPK = new WeakMap();   // 12/26 F63 ?f63load：材質の鍵の控えは支度一回ぶんだけ
  // 12/12 司令塔の決め：既定で入（?f20comp=0 か __apx.f20comp=0 で前）
  const K1219MIC = !(typeof location !== 'undefined' && /[?&]k1219mic=0(&|$)/.test(location.search));
  const F20COMP = !(typeof location !== 'undefined' && /[?&]f20comp=0(&|$)/.test(location.search)) && globalThis.__apx?.f20comp !== 0;
  const { stdMudMat } = F20COMP ? await import('./battle.js') : {};
  const { flagArrayMaterial, muddyFlag, flagObc } = F20COMP ? await import('./units_flags.js') : {};
  const seenMud = new Set();
  let crestAll = false;
  noboriFireForget();
  const fireFillFn = battle.world?.fireFill ? (await import('./world_common.js')).fireFillMaterial : null;
  // 12/26 F41（?f41pre=1）：照りを足した写し（元の材質は触らない）。写し（clone）は onBeforeCompile と鍵を写さないので、元の物をそのまま持たせてから照りを足す（戦の中で足される物と同じ鍵）
  const f41Soon = new WeakSet();
  const f24Soon = new WeakSet();   // 12/26 F24（?f24prog=1）：後回しにせず札の裏で組む見本の材質
  const f41FireTwin = (m) => { const cm = m.clone(); f41Soon.add(cm); cm.onBeforeCompile = m.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) cm.customProgramCacheKey = m.customProgramCacheKey; fireFillFn(cm); return cm; };
  const before = new Set(renderer.info.programs || []);
  const stats = battle.programPreparation = { before: before.size, after: before.size, created: 0, materials: 0, variants: 0, failed: 0, complete: false, yields: 0, sources: 0 };
  const tStart = performance.now();
  if (!current()) return stats;
  // 水面の重ね塗り（波・映り・照り）を先に掛けてから組む。後から掛けると鍵が変わり、開戦の最初のコマで水を組み直す（11/15 K169）
  prepareWaterSurface(battle.world);
  // 12/17 08 UTC クラウドせ：戦ごとに、戦の中の見回りで初めて付く材質の写しを支度の前に付けておく口（金ヶ崎の指物の幅 _kg_narrow）
  if (typeof battle.prePrograms === 'function') try { battle.prePrograms(); } catch (e) { /* 付けられなければ戦の中で */ }
  const group = new THREE.Group(), seen = new Map(), materials = new Set();
  // 12/27 F24 十三回目（?f24prog&f24late0=1 の時だけ・量りの試し）：後回しの見本（K1360）を札の裏で全部組む（F72 の高遠 0.55 秒の組み待ち＝後回しの見本を開戦すぐ組む所）
  const lateAll = K1360 && deferLater && !(F24PROG_P && /[?&]f24late0=1(&|$)/.test(location.search)), lateOnce = [];   // K1360：後回しの束の見本 [物の写し]
  // 待ち時間にも通常の描画は進む。大きな頭などの見本は描く瞬間だけ出す。
  group.visible = false;
  let target = null;
  const ranges = new Map();
  // 本番の仕上げと同じ色空間・材質で、一画素だけ描く。待っている間は描画先を占有しない。
  const onTarget = (work) => {
    const previous = renderer.getRenderTarget(), viewport = renderer.getViewport(new THREE.Vector4());
    const scissor = renderer.getScissor(new THREE.Vector4()), scissorTest = renderer.getScissorTest();
    try {
      if (offscreen && !target) target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
      // 12/25 F88（?f88tkf=1・既定は前のまま）：仕上げを使わない時は画面の左下の一画素へ描いていた（撮った絵に一画素残る）。一画素の別の描き先へ描く。
      //   three は描き先が画面の時だけ色空間・トーンの変換を描き方に入れるので、そのままでは画面と違う描き方を組んでしまう。描き先に isXRRenderTarget を立て、色空間を画面と同じにして
      //   画面と同じ描き方の鍵で組ませる（three r160 の getParameters・setProgram はこの印で画面と同じ扱いにする）。並べ方（RGBA8・画面の AA と同じ数の重ね）も画面に合わせる
      else if (!offscreen && F88TKF && !F88NO.includes('x') && !target) { const aa = !!renderer.getContext().getContextAttributes?.()?.antialias; target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, samples: aa ? 4 : 0 }); target.isXRRenderTarget = true; target.texture.colorSpace = renderer.outputColorSpace; }
      renderer.setRenderTarget(target);
      renderer.setViewport(0, 0, 1, 1);
      // 11/18 クラウド 八尾若江：仕上げを使わない今は target が無く画面へ直に描く。切り抜き無しだと空（霧の色）の塗りが画面全体を消し、
      //   開戦後の後回しの組み（倒れの変種）の間、0.1 秒ほど画面が霧色一面になっていた（八尾若江 150 秒で撮った画の三分の一）。画面へ描く時は一画素だけ塗る
      renderer.setScissor(0, 0, 1, 1);
      renderer.setScissorTest(!target);
      // 戦の中と同じ影の有無で組む（待ちの間に題の絵が影を切っても、ここで戻す）
      shadow?.();
      // 見本は同期の支度中だけ置く。待ち時間や通常の描画へ顔の見本を残さない。
      battle.scene.add(group);
      group.visible = true;
      return work();
    } finally {
      group.visible = false;
      battle.scene.remove(group);
      renderer.setRenderTarget(previous); renderer.setViewport(viewport);
      renderer.setScissor(scissor); renderer.setScissorTest(scissorTest);
    }
  };
  const sources = new Map();
  const collect = (o, person) => {
    if (o.isMesh || o.isSprite || o.isPoints || o.isLine) {
      sources.set(o, person || sources.get(o) || false);
    }
  };
  const walk = (o, person = false) => {
    const root = o?.traverse ? o : o?.mesh?.traverse ? o.mesh : o?.group;
    root?.traverse(child => collect(child, person));
  };
  // 順は「最初の一枚に映らない物」から：人の見本（姿の変種・目・歯・馬具）→ 兵と馬 → 舞台。
  // 舞台も含めて最後まで用意し、戦中へ時間切れの残りを渡さない。
  if (F24PROG_P) (globalThis.__f24pbp ||= []).push('hps ' + Math.round(performance.now()));
  const hps = humanProgramSamples(battle);
  for (const o of hps) walk(o, true);
  // 12/26 F24（?f24prog=1・既定は切）：名のある将の具足（k705|k718b|kao0f|b3kao・busho3d・b3mon）の見本は照り無しの版だけで、火の照りのある戦は開戦 0.2 秒に
  //   将が骨の人になった一コマで照り付き（…|fire-fill）を三つ組んでいた（三方ヶ原 2004ms・設楽原 1020ms＝序の札が消えた後の止まり）。見本の写しに照りを足して支度で組む（元の材質は触らない）
  if (F24PROG_P && !/[?&]f24off_hps=1/.test(location.search)) { try { const ff = fireFillFn || fireFillMat; const seen = new Set();
    for (const o of hps) o?.traverse?.((c) => { const m = c.material;
      if (!c.isMesh || !m || Array.isArray(m) || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return;
      let k = ''; try { k = String(m.customProgramCacheKey()); } catch (e) { return; }
      if (k.includes('|fire-fill') || !/k705|busho3d|b3mon|b3kao|kao0f|k718/.test(k)) return;
      const sk = (c.isSkinnedMesh ? 'S' : '') + (c.isInstancedMesh ? 'I' : '') + (c.receiveShadow ? 'r' : '') + k + '|' + (m.map ? 1 : 0) + (m.alphaMap ? 1 : 0) + (m.normalMap ? 1 : 0) + (m.roughnessMap ? 1 : 0) + m.side + (m.transparent ? 1 : 0) + (m.alphaTest > 0 ? 1 : 0);
      if (seen.has(sk)) return; seen.add(sk);
      const cm = m.clone(); cm.onBeforeCompile = m.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) cm.customProgramCacheKey = m.customProgramCacheKey; cm.userData = { ...m.userData };
      ff(cm); (battle._f24bsMats ||= []).push(cm); const c2 = c.clone(false); c2.material = cm; walk(c2, true); });   // cm は戦を出る時に返す（f24_prog.js f24ProgFree）
  } catch (e) { /* 組めなければ戦の中で */ } }
  if (F24PROG_P && !/[?&]f24off_bs=1/.test(location.search)) { try { const bs = /[?&]f24k7w=1(&|$)/.test(location.search) ? await f24BushoSamples(battle) : f24BushoSamplesSync(battle); globalThis.__f24pbp?.push('bs ' + bs.length); for (const o of bs) walk(o, true); } catch (e) { globalThis.__f24pbp?.push('bsE ' + String(e).slice(0, 160)); /* 組めなければ戦の中で */ } }
  // 具足も人の一部として、倒れた時の描き方（fallenContour）まで用意する（乱戦で討たれた瞬間に組まれていた。10/26）
  for (const o of armorProgramSamples(renderer)) {
    if (F41PRE_P) f41Soon.add(o.material);
    walk(o, true);
    await preparationFrame();
    if (!current()) return stats;
  }
  // 12/26 F41（?f41pre=1）：置き幟が開戦後に立つ戦（e09 2.1秒 竿の束 334ms）は、竿（頂点色）の束の描き方が支度で組まれなかった。竿の見本も一本通す
  if (F41PRE_P) { try { const sm = noboriStaffSample(); if (sm) { f41Soon.add(sm.material); walk(sm); } } catch (e) { /* 無ければ戦の中で */ } }
  for (const o of battle.standardProgramSamples?.() || []) walk(o, true);
  walk(battle.player?.horse, true);
  // 12/18 22 UTC クラウドせ（重さ全戦共通・もしも編 川中島 if08 27秒 21〜40ms・賤ヶ岳 if10・小牧 if11 の 35秒の Sprite も同じ）：打ち込みの前の刃の光（player_hurt.js tellSprite・足し合わせ）は
  //   開戦後の最初の一コマで場に置かれ、敵が初めて本人へ打ち込む時に描き方を組んでいた。支度の内に作って見本にする（?k1218tell=0 で前）
  if (typeof location === 'undefined' || !/[?&]k1218tell=0(&|$)/.test(location.search)) { try { if (battle.player?.tellSprite) walk(battle.player.tellSprite()); } catch (e) { /* 作れなければ戦の中で作る */ } }
  for (const u of battle.army.units) { walk(u.mesh, true); walk(u.horse, true); }
  for (const o of battle.world.battleProgramSamples()) walk(o);
  walk(battle.army.contactProgramSample?.());
  for (const o of vatProgramSamples()) walk(o);
  // 12/19 F10（?f10late=1）：城・館の中（naka.js の中の作り）は本人が寄った時に組み立てられ、その MeshBasic の絵の材質の描き方が戦の中で組まれていた（小谷 0秒・墨俣 9.6秒）。
  //   まだ組んでいない中がある戦は、同じ型の材質（絵あり・絵なし・絵ありの半透明）の見本を組む
  if (F10LATE) { try { const { NAKA } = await import('./naka.js'); if (NAKA.list.some((I) => !I.built && !I.disabled)) {
    const tx = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1); tx.colorSpace = THREE.SRGBColorSpace; tx.needsUpdate = true;
    const g = new THREE.PlaneGeometry(1, 1);
    for (const m of [new THREE.MeshBasicMaterial({ map: tx }), new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }), new THREE.MeshBasicMaterial({ map: tx, vertexColors: true }), new THREE.MeshBasicMaterial({ vertexColors: true }), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ map: tx, vertexColors: true, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })]) { const o = new THREE.Mesh(g, m); o.userData.camBlock = true; walk(o);   // 中の作りは見回りで見通しの抜きが足される
      const im = battle.world?.def?.interiorMaterial; if (typeof im === 'function') { try { const o2 = new THREE.Mesh(g, im(m)); o2.userData.camBlock = true; walk(o2); } catch (e) { /* 写せなければ省く */ } } }   // 戦の定義の中の材質の写し（墨俣の _suno_near）
  } } catch (e) { /* 組めなければ戦の中で */ } }
  // 12/19 F10（?f10late=1）：城攻めの寄せ道具（siege_yose3d.js）の材質の写しの見本（下の lateVariants が照り・抜きの写しも組む）
  if (F10LATE && !battle.def?.dojo && !battle.def?.town && (battle.army?.structs || []).filter((x) => x.alive && x.seg && /塀|石垣|郭|曲輪|丸|土塁|館/.test(x.name || '')).length >= 4) { try { const { yose3dProgramSamples } = await import('./siege_yose3d.js'); for (const o of await yose3dProgramSamples()) walk(o); } catch (e) { /* 読めなければ戦の中で */ } if (!current()) return stats; }
  // 12/20 02 UTC クラウド 天王寺砦の持ち主（重さ・天王寺砦 7.3秒に寄せ道具の材質の描き方が戦の中で組まれていた）：城攻め（囲いの線が四つ以上）の戦は、寄せ道具の形を支度で読み、
  //   材質 MAT そのもので戦の中と同じ継ぎ足し（火の照り・見通しの抜き）を付けて組む（場に出す時の prepReady は組み済みの描き方を拾うだけになる・?k1220y3r=0 で前）
  if (!(typeof location !== 'undefined' && /[?&]k1220y3r=0(&|$)/.test(location.search)) && !battle.def?.dojo && !battle.def?.town && !battle.def?.noSiegeYose && (battle.army?.structs || []).filter((x) => x.alive && x.seg && /塀|石垣|郭|曲輪|丸|土塁|館/.test(x.name || '')).length >= 4) {
    try { const { yose3dRealSamples } = await import('./siege_yose3d.js'); for (const o of await yose3dRealSamples()) { try { battle.world?.prepareFireMaterial?.(o); globalThis.__camNearMesh?.(o); } catch (e) { /* 付けられなければそのまま */ } walk(o); } } catch (e) { /* 読めなければ戦の中で */ }
    if (!current()) return stats;
  }
  // 12/19 F10（?f10tbf=1 で入・既定は切・司令塔「戦の中の初めての描き方の作り」竹束）：竹束の材質（taketaba.js tabaMat・全戦で一つ）は、支度の時に火の照りが
  //   まだ使われていない戦（world.fireFill.used が偽）では照り無しで組まれ、戦の途中に照りが足されて（長篠城 2.2秒・三方ヶ原 11.0秒＝景物の束の支度 fireReady）
  //   一つの竹束・束の竹束とも描き方を組み直していた（この箱で 22〜27ms）。照りを足した写し（元の材質は触らない＝今の絵はそのまま）で同じ鍵の描き方を先に組む
  //   照りの仕組み（world.fireFill）が戦の途中の火で初めて作られる戦もあるので、仕組みの有無によらず組む（見本二つ）
  if (/[?&]f10tbf=1(&|$)/.test(typeof location !== 'undefined' ? location.search : '')) {
    try { const { tabaMat, tabaGeo } = await import('./taketaba.js'); const base = tabaMat(); const ff = fireFillFn || (await import('./world_common.js')).fireFillMaterial;
      if (!base.customProgramCacheKey().includes('|fire-fill')) {
        const c = base.clone(); c.onBeforeCompile = base.onBeforeCompile; c.customProgramCacheKey = base.customProgramCacheKey; ff(c);
        const g = tabaGeo(false, false, false, false, false);
        // 長篠城 2.0秒：照り無しの元に、戦の途中で照り→見通しの抜き（player.js camNearMaterial・本人が竹束に寄った時）の順で足された鍵（{}|fire-fill|camNear-battle-body-slab）。その順の写しも
        const c1 = base.clone(); ff(c1); const near = new THREE.Mesh(g, c1); try { globalThis.__camNearMesh?.(near); } catch (e) { /* 抜きが付けられなければ照りだけ */ }
        for (const x of c1 === near.material ? [c, c1] : [c]) {
          const m = new THREE.Mesh(g, x); m.castShadow = m.receiveShadow = true; walk(m);
          const im = new THREE.InstancedMesh(g, x, 1); im.castShadow = im.receiveShadow = true; walk(im);
        }
      } } catch (e) { /* 組めなければ戦の中で */ }
  }
  // 12/19 クラウドか（佐和山 k07 0〜45秒の照らし・?k1219yr=0 で前）：城攻めの戦で、戦の途中に初めて組まれていた二つを支度で組む。
  //   ① 寄せ道具の井楼・走り櫓・掻楯（siege_yose3d.js の頂点色の Lambert・形は戦の中で読む）に本人が寄った時の見通しの抜き（鍵 {}|camNear-battle-body-slab）＝佐和山 11.4秒 30〜78ms
  //   ② 段で転がす岩・丸太（siege_rocks.js・段の始めに作る）の火の照り付き（鍵 {}|fire-fill）＝佐和山 36.9秒 33〜71ms。稲葉山・岐阜・信貴山・比叡山・岩村・山中・八王子・箕作も同じ材質
  //   どちらも同じ鍵・同じ設定の写しで描き方だけ先に組む（元の材質・絵は触らない）。城の囲い（塀・石垣・曲輪）が三つ以上ある戦だけ
  if (!/[?&]k1219yr=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '')) {
    try {
      const wallN = (battle.army.structs || []).filter((s) => s.alive && s.seg && /塀|石垣|郭|曲輪|丸|土塁|館/.test(s.name || '') && !/門|木戸|櫓|柵|丸太/.test(s.name || '')).length;
      if (wallN >= 3 && !battle.def?.dojo && !battle.def?.town) {
        const ff = fireFillFn || (await import('./world_common.js')).fireFillMaterial;
        if (!battle.def?.noSiegeYose) {
          const g = new THREE.BufferGeometry(), n = 3;
          g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
          g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(0.5), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(n * 2).fill(0.5), 2));
          const ym = new THREE.MeshLambertMaterial({ vertexColors: true }), near = new THREE.Mesh(g, ym);
          globalThis.__camNearMesh?.(near);
          if (near.material.customProgramCacheKey().includes('camNear')) {
            near.castShadow = near.receiveShadow = true; walk(near);
            const im = new THREE.InstancedMesh(g, ym, 1); im.castShadow = im.receiveShadow = true; walk(im);
          }
        }
        const { rockProgramSamples } = await import('./siege_rocks.js');
        for (const [g, m0] of rockProgramSamples()) {
          if (String(m0.customProgramCacheKey()).includes('|fire-fill')) continue;
          const c = m0.clone(); c.onBeforeCompile = m0.onBeforeCompile; c.customProgramCacheKey = m0.customProgramCacheKey; ff(c);
          for (const x of [m0, c]) { const o = new THREE.Mesh(g, x); o.castShadow = o.receiveShadow = true; walk(o); }
        }
      }
    } catch (e) { /* 組めなければ戦の中で */ }
  }
  // K626③ 11/30 stall_kick 係 iMac：霧の中の光の筋（world_haze.js buildShafts・独自の描き方）は最初のコマの updateShafts で初めて作られ、読み込みの終わりに組んでいた（稲葉山）。
  //   同じ条件で支度の内に作っておく（見えないまま場に置く。板三枚なので軽い）
  try { const W = battle.world; if (W.buildShafts && !W.shafts && !W.def?.noShafts && !S.reduceMotion && W.timeKey !== 'night' && W.timeKey !== 'storm') W.buildShafts(); } catch (e) { /* 作れなければ戦の中で作る */ }
  walk(battle.scene);
  walk(new THREE.Mesh(arrowGeometry(), MAT));
  // 12/18 23 UTC クラウドか（重さ全戦共通・if02 信玄上洛 4秒 49ms）：本陣の替え馬の馬つなぎの杭（horse_more.js spareHorses → props.js umatsunagi・木の材質 bridgeWoodMaterial＋頂点の色・影を受ける）は
  //   開戦4秒の一歩で初めて場に出て、その描き方（weathered-wood-grain|bw-wood|fire-fill）を戦の中で組んでいた（場の木の物が城の束へ入る戦で支度に同じ鍵が無い）。同じ材質の小さな見本を先に組む（?k1218uma=0 で前）
  { const d = battle.def || {}; if (!d.noHorse && !d.dojo && !d.noSpareHorse && !d.town && !(typeof location !== 'undefined' && /[?&]k1218uma=0(&|$)/.test(location.search))) try {
    const { bridgeWoodMaterial } = await import('./props.js'); const g = new THREE.CylinderGeometry(0.06, 0.08, 1.3, 6); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.5), 3));
    const m = new THREE.Mesh(g, bridgeWoodMaterial()); m.castShadow = m.receiveShadow = true; walk(m); } catch (e) { /* 作れなければ戦の中で組む */ } }
  walk(new THREE.Mesh(EMBER_GEO, EMBER_MAT));
  // 11/19 クラウド k365-cloud-03（K374 の固まり）：倒れた兵が落とした柄（litterMaterial）は戦の途中で初めて描き方を組んでいた（手取川 21秒・41秒 unit-litter）。一つと束の両方を見本に
  { const LM = litterMaterial(); if (LM !== MAT) { walk(new THREE.Mesh(arrowGeometry(), LM)); const im = new THREE.InstancedMesh(arrowGeometry(), LM, 1); im.receiveShadow = true; walk(im); } }
  // 11/19 K374 クラウド12：地に落ちた槍（army_combat.js dropWeapon）は槍の形・影の印のまま litterMaterial へ替わる。その本物の形で見本を作る（木津川口 8.5秒 unit-litter）
  { const LM = litterMaterial(); if (LM !== MAT) { let done = false;
    for (const u of battle.army.units) { if (done) break; const w = u.wpn; if (!w?.userData?.flex) continue;
      w.traverse((m) => { if (!done && m.isMesh && m.material === MAT) { const o = new THREE.Mesh(m.geometry, LM); o.castShadow = m.castShadow; o.receiveShadow = m.receiveShadow; walk(o);
        // 時が経つと薄れる（army_ground.js fadeGround：透けた写し・影を落とさない）。その描き方も
        const f = new THREE.Mesh(m.geometry, fadedVariant(LM)); f.castShadow = false; f.receiveShadow = m.receiveShadow; walk(f); done = true; } }); } } }
  // 11/19 K374 クラウド12：落とした柄は一人だけの束（BatchedMesh）でも描く（手取川 19秒 unit-litter|batch）
  if (hasMultiDraw()) { const LM = litterMaterial(); if (LM !== MAT) { const g = arrowGeometry(); const bm = new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, LM); try { bm.addGeometry(g); bm.receiveShadow = true; walk(bm); } catch (e) { /* 入らなければ省く */ } } }
  // 11/19 K374 クラウド12：敵の▼・味方の印・命の棒は戦の最初の一コマで作られ、▼は初めて出た時（手取川 11秒）に組まれていた。支度で先に作る
  try { fieldSignsPrepare(battle, battle.hud?.root); } catch (e) { /* 作れなければ戦の中で作る */ }
  // 11/19 K374 クラウド12：遠くの本物の兵をまとめて描く束（world_army.js makeImpostor）は、兵が 48m より離れた時に初めて作られ、
  //   その時に体と指物の描き方を組んでいた（手取川 3秒）。一人分の束を作って見本に入れ、すぐ場から外す（描き方は甲冑の色で変わらない）
  // 11/19 K374 クラウド12：火の地面の光だまりの束（world_fire.js updateFireGlowBatch）は最初のコマで作られ、その時に組んでいた（信貴山 0.5秒）。支度で先に作る
  try { const W = battle.world; if (W.fires?.length && W.updateFireGlowBatch && !W.fireGlowBatch) W.updateFireGlowBatch(camera.position.x, camera.position.z); } catch (e) { /* 作れなければ戦の中で作る */ }
  // 支度だけのために作った見本の形と材質。見本を全部組み終えた後に返す（途中で返すと組む時に GPU へ載り直す。11/21 K564 sune：戦の出入りごとに残った）
  const ownSamples = [];
  const freeOwn = () => { for (const [g, m] of ownSamples.splice(0)) { armyGeometryFree(g); m?.dispose(); } };
  let impSample = null;
  try { const u0 = battle.army.units.find((u) => u.look && !u.isPlayer); if (u0 && battle.world.makeImpostor) impSample = battle.world.makeImpostor(u0.look.armor, u0.look.flag || 'tokugawa', 1, false); } catch (e) { impSample = null; }
  walk(battle.scene);
  // 12/15 17 UTC クラウドせ：布陣の表の備の幟（fujin_place.js blockLook）は開戦後の最初の一歩で立つので、場を見回しても無かった（森部 0秒 nobori-array-2・14〜27秒 nobori-near-1 の照り付きが戦の中で組まれ、この箱で 30〜73秒）。
  //   表の家の幟の材質を支度で作り（乱数は warmNobori と同じく数えて戻す）、布の見本で下の束の見本（noboriArrSample・noboriArrFireSample）まで組む。?k1215fjn=0 で前
  // 12/17 16 UTC クラウドわ（木津川口 開戦 0.1秒 竿の束 96ms・この箱）：幟の林（nobori_forest.js）の幟も開戦後に立つ。布陣の表の無い戦では見本が一つも出ず、
  //   竿（noboriStaffMat）の束の描き方が戦の中で組まれていた。林の家も見本の家に足す（材質は battle.js の warmNobori で作り済み・乱数は進まない）。?k1217nfs=0 で前
  const nbKinds = (fujinFor(battle)?.rows || []).map((r) => r.flag);
  if (!(typeof location !== 'undefined' && /[?&]k1217nfs=0(&|$)/.test(location.search))) try { nbKinds.push(...forestKinds(battle)); } catch (e) { /* 林の家が分からなければ表の家だけ */ }
  try { for (const o of noboriFieldSamples(nbKinds)) walk(o); } catch (e) { /* 作れなければ戦の中で組む */ }
  // 束の見本は場から外すだけ。形と材質は見本を組み終えた片付け（freeOwn）で返す。ここで返すと後で組む時に GPU へ載り直し、戦の出入りごとに残った（11/21 K564 sune）
  try { if (impSample?.meshes) for (const m of impSample.meshes) { m.parent?.remove(m); ownSamples.push([m.geometry, m.material]); } else impSample?.dispose(); } catch (e) { /* 外せなくても描く数は 0 */ }
  // K626（11/30 stall_kick 係 Mac）：遠い騎馬の乗り手の束（k697_kiba_far.js）は最初のコマで作られ、読み込みの終わりの一枚で組んでいた（稲葉山）。一騎分の見本を
  try { const kf = kibaFarProgramSample(battle.army.units); if (kf) { walk(kf); ownSamples.push([kf.geometry, null]); } } catch (e) { /* 作れなければ戦の中で組む */ }
  // 12/19 15 UTC クラウドか（佐和山 k07_sawayama 開戦0.1秒 f41musha 88〜120ms・岐阜 k03・木津川口 k08 も・この箱）：塀の上の撃ち手が据わる時に建つ武者走りの床（wall_volley.js f41musha・
  //   使い回しの箱の InstancedMesh・元の城の木 castleMat('wood')）は、城の木が霧の写しへ替わるので元の木の束の描き方が支度で組まれず、開戦の一コマ目に組んでいた。
  //   12/18 の か（ka-shfkw-1218 ?k1218kw）・わ（wa-k08musha-1218 ?k1218k08）の枝の見本を今の main に当て直した：城の束（kit:）か塀・柵の線のある戦だけ、元の木の一つ・束・写しを組む（?k1219mu=0 で前）
  if (!(typeof location !== 'undefined' && /[?&]k1219mu=0(&|$)/.test(location.search))) try {
    let kit = false; battle.scene.traverse((o) => { if (!kit && /^kit:/.test(o.name || '')) kit = true; });
    if (!kit && !battle.def?.noAutoWallGuns && !battle.def?.noWallVolley) kit = !!battle.army?.structs?.some((s) => s.seg && (s.castleWall || /塀|石垣|櫓|柵|丸|曲輪|郭|館|土塁/.test(s.name || '')));
    const { castleMat } = kit ? await import('./props.js') : {}; const wm = castleMat?.('wood');
    if (wm) {
      const g = new THREE.BoxGeometry(1, 1, 1), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.2), 3)); ownSamples.push([g, null]);
      const one = new THREE.Mesh(g, wm); one.userData.camBlock = true; one.castShadow = one.receiveShadow = true; globalThis.__camNearMesh?.(one); walk(one);
      const im = new THREE.InstancedMesh(g, wm, 1); im.castShadow = im.receiveShadow = true; walk(im);
      if (hasMultiDraw()) { const bm = new THREE.BatchedMesh(1, n, g.index ? g.index.count : 3, wm); bm.addGeometry(g); bm.castShadow = bm.receiveShadow = true; walk(bm); }
    }
  } catch (e) { /* 作れなければ戦の中で組む */ }
  if (YUMI.ready) walk(new THREE.Mesh(YUMI.ya, YUMI.arrowMat));
  // 12/12 F20（?f20comp・既定で入・=0 で前）：d15 で開戦後に初めて組まれていた二つを見本に足す。①本人の槍の血（56ms）②地に刺さった本物の矢の束（army_ranged.js bakeArrow の InstancedMesh・9ms）
  if (F20COMP) {
    try { const sb = spearBloodProgramSample(); walk(sb); ownSamples.push([sb.geometry, sb.material]); } catch (e) { /* 作れなければ戦の中で組む */ }
    try { if (YUMI.ready) { const im = new THREE.InstancedMesh(YUMI.ya, YUMI.arrowMat, 1); im.frustumCulled = false; im.castShadow = false; walk(im); } } catch (e) { /* 同じ */ }
    try { walk(goalRingProgramSample()); } catch (e) { /* 同じ（行き先の丸 goal_ring.js） */ }
    if (!(typeof location !== 'undefined' && /[?&]k1218obi=0(&|$)/.test(location.search))) try { const OB = await import('./imagawa_obi.js'); if (OB.OBI_IDS.test(battle.def?.id || '')) { const ol = OB.obiProgramSample(); walk(ol); ownSamples.push([ol.geometry, ol.material]); } } catch (e) { /* 同じ（今川編の大軍の綻びの帯 imagawa_obi.js） */ }
    // 12/17 05 UTC クラウドわ：火矢の火の筋（fire_volley.js・足し合わせ・霧つき）は初めて射った時に組まれていた（比叡山 29.3秒 22ms・この箱）。?k1217fv=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1217fv=0(&|$)/.test(location.search))) try { const { fireVolleyProgramSample } = await import('./fire_volley.js'); walk(fireVolleyProgramSample()); } catch (e) { /* 同じ */ }
    // 12/17 09 UTC クラウドわ：山城の落石・丸太と落ちる筋の帯（siege_rocks.js）は初めて落とした時に組まれていた（信貴山 48〜50秒）。?k1217sr=0 で前
    // 12/17 19 UTC クラウドわ：前の枝は見本を組む行が抜け、火矢の行が二つになっていた（火の照りは下の輪の prepareFireMaterial が足す）
    if (!(typeof location !== 'undefined' && /[?&]k1217sr=0(&|$)/.test(location.search))) try { const { siegeRocksProgramSample } = await import('./siege_rocks.js'); walk(siegeRocksProgramSample()); } catch (e) { /* 同じ */ }
    // 12/13 F20：本人の刃の軌跡（player.js TRAIL_MAT・足し合わせの光・両面の透け）は初めて振った時に帯を作り、その時に裏と表の二つ（画質で一回描きなら一つ）を組んでいた（e09 150秒 12＋14ms・稲葉山 58秒）
    try { const { TRAIL_MAT } = await import('./player.js'); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
      walk(new THREE.Mesh(g, TRAIL_MAT)); const one = TRAIL_MAT.clone(); one.forceSinglePass = true; walk(new THREE.Mesh(g, one)); ownSamples.push([g, null]); } catch (e) { /* 作れなければ戦の中で組む */ }
    try { const { heapProgramSample } = await import('./gore_k786.js'); const hm = await heapProgramSample(); if (hm) walk(hm); } catch (e) { /* 同じ（遠くの亡骸の群れ gore_k786.js） */ }
    // 12/19 クラウドし：転がる石・丸太と落ちる筋の帯（siege_rocks.js）。石を落とす戦だけ。?k1219rk=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1219rk=0(&|$)/.test(location.search))) try { const { ROCK_BATTLES, rockProgramSamples2 } = await import('./siege_rocks.js'); if (ROCK_BATTLES.has(battle.def?.key)) { const rs = rockProgramSamples2(); for (const m of rs.meshes) walk(m); ownSamples.push(...rs.own); } } catch (e) { /* 作れなければ戦の中で組む */ }
    try { const { siegeMayRam } = await import('./siege_feel.js'); if (siegeMayRam(battle)) { const { hajoProgramSample } = await import('./hajo.js'); walk(hajoProgramSample()); } } catch (e) { /* 同じ（破城槌の近い木 hajo.js） */ }
    // ③ 倒れた兵の物が時と共に薄れる材質（army_ground.js fadedVariant・透ける）を兵の束（InstancedMesh）で描く形（d07 11.5秒に 96〜368ms で三つ組まれていた）。
    //    兵の材質 MAT・落ちた柄 litterMaterial・得物の Standard の材質（形ごとに一つ）を、束で・影を受ける形で
    try {
      const inst = (g, m, rs = true) => { const im = new THREE.InstancedMesh(g, m, 1); im.receiveShadow = rs; im.castShadow = false; walk(im); };
      const ag = arrowGeometry();
      inst(ag, fadedVariant(MAT));
      const LM = litterMaterial(); if (LM !== MAT) inst(ag, fadedVariant(LM));
      // 12/13 F20：火の照りのある戦（world.fireFill）は、軍勢の束が照りを足した薄れの材質（鍵 …|fire-fill）で描く（e09 100秒に 23ms で組まれていた）。
      //   元の材質に照りを足すと火の無い間の描き方まで替わるので、写しに照りを足して同じ鍵の描き方だけを組む（薄れの材質は既定の描き方なので写しで同じ式になる）
      if (battle.world?.fireFill) { const { fireFillMaterial } = await import('./world_common.js');
        // 束（InstancedMesh）・一つの形とも、絵も頂点色も無い片面の Standard の薄れ（鍵 physical・mapUv／vertexColors／doubleSided 無し・透け）。照り付きの既定の描き方なので同じ値の材質で同じ鍵になる
        const bare = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, opacity: 0.8 }); bare.forceSinglePass = true; bare.userData.faded = true; fireFillMaterial(bare);
        inst(ag, bare); const mb = new THREE.Mesh(ag, bare); mb.receiveShadow = true; mb.castShadow = false; walk(mb);
        // 12/19 K365 F41（稲葉山 開戦2.1秒・町に火が付いた次のコマ 215ms〔この箱の冷えた初回〕・11秒 45ms）：兵の古い作りの部品（円柱の柄など・地図も頂点色も無い不透明・片面の Standard・
        //   unitRoot の下の一つの形）と束（unitBatch）は、火が付くと照りが足され（鍵 …{}|fire-fill）初めて映るコマで組んでいた。写しに照りを足した同じ形の見本で描き方だけ先に組む
        //   （元の材質には触らない＝火の無い間の絵は同じ）。影を受ける・受けない両方。?f41ff=1 で入（既定は切）
        if (F41FF) { const plain = new THREE.MeshStandardMaterial({ color: 0x55402c }); fireFillMaterial(plain); const cg = new THREE.CylinderGeometry(0.03, 0.03, 1, 6);
          for (const rs of [true, false]) { const mp = new THREE.Mesh(cg, plain); mp.receiveShadow = rs; mp.castShadow = true; walk(mp); inst(cg, plain, rs); }
          // 12/19 F41：頂点色だけの素の Lambert（地図無し・不透明）の照り付き（高天神 d09・d12・高尾 c14 ほか 7戦 最大 112ms）も
          const lam = new THREE.MeshLambertMaterial({ vertexColors: true }); fireFillMaterial(lam); const lg = cg.clone(); lg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(lg.attributes.position.count * 3).fill(1), 3));
          for (const rs of [true, false]) { const ml = new THREE.Mesh(lg, lam); ml.receiveShadow = rs; ml.castShadow = true; walk(ml); }
          ownSamples.push([lg, lam]);
          ownSamples.push([cg, plain]); }
        // 12/17 クラウドし：落ちた弓に番えた矢（yumi.js YUMI.arrowMat の薄れ・照り付き 鍵 ya1|fire-fill）は戦の中で初めて映るコマで組まれていた（稲葉山 137秒）。元に照りを足さず写しで同じ鍵を組む
        if (K1217YA && YUMI.ready && YUMI.arrowMat) { const fa = fadedVariant(YUMI.arrowMat), fy = fa.clone(); fy.onBeforeCompile = fa.onBeforeCompile; fy.customProgramCacheKey = fa.customProgramCacheKey; fy.userData.faded = true; fireFillMaterial(fy);
          for (const rs of [true, false]) { const my = new THREE.Mesh(YUMI.ya, fy); my.receiveShadow = rs; my.castShadow = false; walk(my); } } }
      // 弓（yumi.js YUMI.bowMat・兵の得物とは別に付く）の薄れた材質：e09 227〜245秒に束 14ms・一つ 7ms で組まれていた
      if (YUMI.ready && YUMI.bowMat) { const fb = fadedVariant(YUMI.bowMat); for (const rs of [true, false]) { inst(YUMI.ya, fb, rs); const mb = new THREE.Mesh(YUMI.ya, fb); mb.receiveShadow = rs; mb.castShadow = false; walk(mb); } }
      // 12/17 10 UTC クラウドさ（重さ・稲葉山 137秒・か 09 UTC の【未】②）：倒れた弓兵の弓に番えたままの矢（YUMI.arrowMat・鍵 ya1）も地で薄れる（fadedVariant）。
      //   その薄れた矢（一つの形・火の照り付き ya1|fire-fill）は見本に無く、戦の中で初めて映るコマで組んでいた。影を受ける・受けない両方を先に組む（?k1217ya=0 で前）
      if (YUMI.ready && YUMI.arrowMat && !(typeof location !== 'undefined' && /[?&]k1217ya=0(&|$)/.test(location.search))) { const fa = fadedVariant(YUMI.arrowMat); for (const rs of [true, false]) { const ma = new THREE.Mesh(YUMI.ya, fa); ma.receiveShadow = rs; ma.castShadow = false; walk(ma); } }
      const seenStd = new Set();
      for (const u of battle.army.units) {
        if (seenStd.size >= 6) break;
        for (const root of [u.wpn, u.dropped]) root?.traverse?.((o) => {
          const m = o.material;
          if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(m) || !m?.isMeshStandardMaterial || m.transparent || seenStd.size >= 6) return;
          const k = (m.customProgramCacheKey ? m.customProgramCacheKey() : '') + '|' + !!m.map + '|' + !!m.vertexColors + '|' + o.receiveShadow;
          if (seenStd.has(k)) return; seenStd.add(k);
          inst(o.geometry, fadedVariant(m), o.receiveShadow);
          { const fm = new THREE.Mesh(o.geometry, fadedVariant(m)); fm.receiveShadow = o.receiveShadow; fm.castShadow = false; walk(fm); }   // 束でない形（d15 56秒 55ms）
        });
      }
      // 12/19 03 UTC クラウドわ（重さ・天王寺 tennoji 66.8秒に 568ms・この箱 _se_proglate）：討たれた馬（体 horse_body_hi・馬具 tack2m／tack2g）も地で薄れる（army_ground.js fadeObject）。
      //   その薄れた写し（透け・影を落とさない）は見本に無く、初めて馬が薄れるコマで三つ組まれていた。馬の毛色ごとに、本物の形（骨入りは骨を借りて）で先に組む。?k1219hf=0 で前
      if (!(typeof location !== 'undefined' && /[?&]k1219hf=0(&|$)/.test(location.search))) {
        const seenH = new Set();
        for (const h of [battle.player?.horse, ...battle.army.units.map((u) => u.horse)]) {
          if (!h?.traverse || seenH.size >= 24) continue;
          h.traverse((o) => {
            const m0 = o.material;
            if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || Array.isArray(m0) || !m0?.isMaterial || m0.userData?.faded) return;
            for (const m of new Set([m0, fallenVariant(m0)])) {
              const fm = fadedVariant(m);
              const k = (fm.customProgramCacheKey ? fm.customProgramCacheKey() : '') + '|' + fm.type + '|' + !!fm.map + '|' + !!fm.vertexColors + '|' + !!o.isSkinnedMesh + '|' + o.receiveShadow + '|' + Object.keys(o.geometry.attributes).join(',');
              if (seenH.has(k)) continue; seenH.add(k);
              let s;
              if (o.isSkinnedMesh) { s = new THREE.SkinnedMesh(o.geometry, fm); s.skeleton = o.skeleton; s.bindMode = o.bindMode; s.bindMatrix.copy(o.bindMatrix); s.bindMatrixInverse.copy(o.bindMatrixInverse); }
              else s = new THREE.Mesh(o.geometry, fm);
              s.receiveShadow = o.receiveShadow; s.castShadow = false; walk(s);
            }
          });
        }
      }
      // ④ 地に伏せた旗（army_ground.js の倒れた兵の旗・groundFlagMaterial(u.flagMat)）：兵ごとの旗の材質（alphaTest つき）から作られ、束・一人束・薄れで描かれる（d14 13.5秒 19＋15ms）
      const seenGF = new Set();
      for (const u of battle.army.units) {
        const fmat = u.flagMat || u.flag?.material, g = u.flag?.geometry;
        if (!fmat || !g || Array.isArray(fmat) || seenGF.size >= 8) continue;
        const gm = groundFlagVariant(fmat); if (seenGF.has(gm)) continue; seenGF.add(gm);
        inst(g, gm, true); inst(g, gm, false);
        const fm = new THREE.Mesh(g, fadedVariant(gm)); fm.castShadow = false; fm.receiveShadow = true; walk(fm);
        if (hasMultiDraw()) try { const bm = new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, gm); bm.addGeometry(g); bm.receiveShadow = true; walk(bm); } catch (e) { /* 入らなければ省く */ }
      }
    } catch (e) { /* 作れなければ戦の中で組む */ }
    // 12/12 F24（k06）：木の葉・置き物のまとめた束（K809c②・world_visibility.js k809cSamples）の材質。k06 で 230・276秒に初めて組まれ 18・330ms（この箱）
    try { for (const k of battle.world.k809cSamples?.() || []) walk(k); } catch (e) { /* 作れなければ戦の中で組む */ }
    // 12/15 クラウドし：支度の後に立つ置き幟（森部）の近い布の束の描き方も先に組む（下の nbA の見本・照りの写しも同じ道を通る）
    try { for (const f of noboriClothSamples()) walk(f); } catch (e) { /* 同じ */ }
    // 12/13 F20（?f20comp）：火の照りが足された後の同じ束（e09 120〜180秒 16〜32ms）。照りを足す戦（world.fireFill）だけ
    if (F20COMP && battle.world?.fireFill) try { const { fireFillMaterial } = await import('./world_common.js'); for (const k of battle.world.k809cSamples?.(fireFillMaterial) || []) walk(k); } catch (e) { /* 同じ */ }
  }
  // 12/12 F12（?f12hwarm・関所 --all 218 戦 通の後に既定で入・=0 で前）：近い馬の骨の束（K809c）の描き方を拵えごとに。支度で用意した骨入りの馬（HR.pool）を借りる。無ければ戦の中で組む
  if (!(typeof location !== 'undefined' && /[?&]f12hwarm=0(&|$)/.test(location.search))) {
    try { const { hinstProgramSamples } = await import('./horse_inst.js'); const { HR } = await import('./humans_horse_model.js'); const R = HR && HR.pool && HR.pool[0]; let S = [];
      if (R) {
        // この戦の馬の拵えごと（毛色・鬣・印）に、本物の毛色の材質へ火の照りを先に足してから束の見本を作る（戦の中の束の材質と同じ鍵になる）
        const { horseMaterials } = await import('./humans_horse_materials.js'); const sts = new Map();
        for (const u of battle.army.units) { const st = u.horse?.userData?.style; if (!st) continue; const k = [st.coat, st.mane, st.points ?? 0].join('|'); if (!sts.has(k)) sts.set(k, st); if (sts.size >= 16) break; }
        for (const st of sts.values()) { const M = horseMaterials(st); battle.world.prepareFireMaterial({ material: M.body }); battle.world.prepareFireMaterial({ material: M.hair }); S.push(...hinstProgramSamples(R, HR.lo, M.body, M.hair)); }
      }
      if (typeof window !== 'undefined') window.__f12hwarm = { pool: HR && HR.pool ? HR.pool.length : -1, samples: S.length };
      for (const im of S) walk(im); } catch (e) { /* 作れなければ戦の中で組む */ }
  }
  // 12/13 F12（K727・?f12bow=1 の時だけ・既定は切）：近くの弓兵の本物の和弓（units_model.js setBowDraw が w.material = YUMI.bowMat に替える・一つの形）の描き方。
  //   見本は薄れた材質（fadedVariant）だけで、素の材質は戦の途中で初めて組まれていた（稲葉山 28.6秒 185ms・種2 48.5秒 222ms）。影を受ける・受けない両方
  // 12/15 20 UTC クラウドし（重さ・全戦共通・稲生 inou〔実機 23.6fps〕開戦0秒）：本人の組の弓兵（2〜4m）が開戦の一コマ目に本物の和弓へ替わり、
  //   その素の材質（照り付き …|fire-fill）が三度の流しで三度とも開戦後に組まれていた（この箱 20〜23ms・実機はその数倍）。既定で入れる。?f12bow=0 で前
  if (!(typeof location !== 'undefined' && /[?&]f12bow=0(&|$)/.test(location.search))) {
    try { if (typeof window !== 'undefined') window.__f12bow = { ready: !!YUMI.ready };
      if (YUMI.ready && YUMI.bowMat && YUMI.bows?.[0]) for (const rs of [false, true]) { const b = new THREE.Mesh(YUMI.bows[0], YUMI.bowMat); b.castShadow = true; b.receiveShadow = rs; walk(b); } } catch (e) { /* 作れなければ戦の中で組む */ }
    // 12/16 00 UTC クラウドし（重さ・全戦共通・稲生 inou〔実機 23.6fps〕21〜32秒）：和弓は一人だけの束（units.js soloDraw の BatchedMesh・材質の写し |batch）でも描かれ、
    //   その束の描き方が三度の流しで三度とも戦の中で組まれていた（_shi_progo の持ち主＝Mesh:bow・この箱 23〜43ms）→束の見本も支度で組む。?f12bow=0 で前
    try { if (YUMI.ready && YUMI.bowMat && YUMI.bows?.[0] && hasMultiDraw()) { const g = YUMI.bows[0];
      for (const rs of [false, true]) { const bm = new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, YUMI.bowMat); try { bm.addGeometry(g); bm.castShadow = false; bm.receiveShadow = rs; walk(bm); } catch (e) { /* 入らなければ省く */ } } } } catch (e) { /* 作れなければ戦の中で組む */ }
    // 12/17 04 UTC クラウドわ（重さ・全戦共通・織田編 箕作 mitsukuri〔_wa_progw で 9.7秒に一つ・この箱 40ms〕）：倒れた弓兵の和弓（素の材質 YUMI.bowMat・絵付き・透けない）は
    //   地に落ちた得物の束（units.js batchLitter の InstancedMesh・材質は元のまま）でも描かれ、その束の描き方は支度で組まれていなかった（薄れた写しの束だけ見本があった）。?k1217bi=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1217bi=0(&|$)/.test(location.search))) {
      try { if (YUMI.ready && YUMI.bowMat && YUMI.bows?.[0]) for (const rs of [false, true]) { const im = new THREE.InstancedMesh(YUMI.bows[0], YUMI.bowMat, 1); im.receiveShadow = rs; im.castShadow = false; im.frustumCulled = false; walk(im); } } catch (e) { /* 作れなければ戦の中で組む */ }
    }
  }
  // 12/13 F12（K727・?f12dflag=1 の時だけ・既定は切）：稲葉山の遠い軍勢（world_army.js addDistantArmy・旗の束）は支度の後に立つので、その旗の全軍の束（army_batch.js
  //   重ね絵でない方）の描き方を戦の途中で初めて組んでいた（種2 38.5秒 27ms・58.5秒 144ms／種4 16〜20ms）。二人の小さな軍勢を作って見本に借り、場と軍勢の表から外す
  // 12/15 19 UTC クラウドわ（重さ・全戦共通・森部 moribe 開戦0秒 全軍の束:14 の二つ 59・89ms）：布陣の表の軽い描き（fujin_light.js fujinLightTick・sayu の addDistantArmy）も
  //   開戦の最初の一歩で立ち、支度の見回りに居なかった（支度で programSample に軍勢の束の見本が一つも来ず、束の材質は 0）。表の軽い描きのある戦は既定でこの見本を組む。?f12dflag=0 で前
  let F12D = typeof location !== 'undefined' && /[?&]f12dflag=1(&|$)/.test(location.search);
  if (!F12D && !(typeof location !== 'undefined' && /[?&]f12dflag=0(&|$)/.test(location.search))) { try { const T = fujinFor(battle); F12D = !!(T && !T.noLight && !battle.def?.ownFujin); } catch (e) { F12D = false; } }
  if (F12D) {
    const rnd = Math.random; let q = 7;
    try { const W = battle.world, n0 = W.armies ? W.armies.length : 0;
      let rc = 0; Math.random = () => (rc++, (q = (q * 16807) % 2147483647) / 2147483647);   // 見本を作る間だけ別の乱数（戦の乱数の並びを変えない）
      let g = null; try { g = W.addDistantArmy?.({ x: 0, z: 0, w: 4, d: 2, count: 2, facing: 0, team: 0, flag: 'oda', seed: 1, farFill: true, sayu: true }); } finally { Math.random = rnd; }
      if (W.armies && W.armies.length > n0) W.armies.length = n0;
      if (g) { g.parent?.remove(g); walk(g); if (typeof window !== 'undefined') window.__f12dflag = { n: g.children.length, rc }; } } catch (e) { /* 作れなければ戦の中で組む */ }
  }
  // 12/16 22 UTC クラウドし（重さ・全戦共通・武田編 d03 三増峠〔_shi_progo で 37.5秒に 全軍の束:14|true|寄せの幟六色 が戦の中で組まれていた〕）：
  //   寄せの横隊の幟（world_army.js の yose・武田は六色・浅井・朝倉・今川は一色）は旗持ちの居る広い備にだけ立ち、上の見本（織田・小さい）には
  //   幟が無いので、その全軍の束の描き方はどの戦でも支度で組まれていなかった。旗持ち一人と槍一人の見本を二家ぶん作って組む。?k1216ys=0 で前
  // 12/19 F41（?f41ff=1・長篠城 d10 開戦1秒 全軍の束:14|false|…|fire-fill|true〔兵ごとの色の無い束〕65〜79ms）：武田の寄せの備の大将（騎馬・ex 2）にだけ付く前立の毛（world_army.js plumes・YOSE_PLUME_GEO）は
  //   兵ごとの色（instanceColor）を持たない束で、下の見本（旗持ちと槍）に大将が居ないので、その束の描き方が開戦の最初の描きで組まれていた。武田の見本に騎馬の大将を一人足す
  if (!(typeof location !== 'undefined' && /[?&]k1216ys=0(&|$)/.test(location.search))) {
    const rnd = Math.random; let q = 11;
    try { const W = battle.world, n0 = W.armies ? W.armies.length : 0, made = [];
      Math.random = () => (q = (q * 16807) % 2147483647) / 2147483647;
      try { for (const fam of ['takeda', 'azai']) { const g = W.addDistantArmy?.({ x: 0, z: 0, w: 8, d: 8, facing: 0, team: 0, flag: fam, yoseFamily: fam, yose: true, seed: 1, farFill: true, sayu: true, host: false,
        people: [{ x: 0, z: 0, k: 'banner' }, { x: 1, z: 0, k: 'spear' }, ...(F41FF && fam === 'takeda' ? [{ x: 2, z: 0, k: 'rider', ex: 2 }] : [])] }); if (g) made.push(g); } } finally { Math.random = rnd; }
      if (W.armies && W.armies.length > n0) W.armies.length = n0;
      for (const g of made) { g.parent?.remove(g); walk(g); }
      if (typeof window !== 'undefined') window.__k1216ys = { n: made.map((g) => g.children.length) }; } catch (e) { /* 作れなければ戦の中で組む */ }
  }
  // 12/17 クラウドわ（重さ・全戦共通・豊臣編 長久手 t03b〔_wa_progw で戦の中に組まれていた二つ〕）：
  //   ① 騎馬の侍の具足（kacchu2 の素の材質・顔の包み kaoWrapK7 を通らない）は、支度の時にはまだ誰も具足を着ておらず（着せるのは描く前の tm）、素の鍵（kacchu2c…|fire-fill・骨入り）が
  //      支度で組まれず 20.6秒に初めて場へ来た騎馬で組まれていた（この箱 65〜87ms）。騎馬の居る戦だけ、同じ形・同じ材質の見本（骨は仮）を作って組む。
  //   ② 本人と狙う敵の間を塞ぐ味方の槍を薄くする写し（units_flags.js fadedWeapon・透ける）は、初めて塞いだ時に組まれていた（31.5秒 49ms）。得物の材質ごとに先に作って組む。?k1217k2=0 で前
  if (!(typeof location !== 'undefined' && /[?&]k1217k2=0(&|$)/.test(location.search))) {
    try { if (battle.army.units.some((u) => u.type === 'cavalry' || u.mounted)) { const { K705, k705SamSpec } = await import('./k705_bushou.js'); const { K2, k2Material, k2Lods } = await import('./kacchu2.js');
      if (K705.ready && K2.ready && K705.names) { const sp = k705SamSpec(null, {}); sp.kiba = true; const g = k2Lods(sp)?.[0];
        if (g) { const bones = K705.names.map(() => new THREE.Bone()), sm = new THREE.SkinnedMesh(g, k2Material(sp)); sm.add(bones[0]); sm.bind(new THREE.Skeleton(bones)); sm.castShadow = true; sm.receiveShadow = true; sm.frustumCulled = false; walk(sm, true);
          if (typeof window !== 'undefined') window.__k1217k2 = sm.material.customProgramCacheKey?.(); } } } } catch (e) { if (typeof window !== 'undefined') window.__k1217k2 = String(e); }
    try { const { fadedWeapon } = await import('./units_flags.js'); const seenW = new Set();
      for (const u of battle.army.units) { const w = u.wpn, m = u.wpnMat || w?.material; if (!w?.isMesh || w.isInstancedMesh || w.isSkinnedMesh || !m || Array.isArray(m) || m.userData?.faded) continue;
        const k = (m.customProgramCacheKey ? m.customProgramCacheKey() : '') + '|' + m.type + '|' + !!m.map + '|' + !!m.vertexColors + '|' + w.receiveShadow; if (seenW.has(k)) continue; seenW.add(k);
        const fm = new THREE.Mesh(w.geometry, fadedWeapon(m)); fm.receiveShadow = w.receiveShadow; fm.castShadow = false; walk(fm); if (seenW.size >= 6) break; } } catch (e) { /* 同じ */ }
  }
  // 12/19 14 UTC クラウド 天王寺砦の持ち主：亡骸を薄れさせる戦（army.fadesCorpses）は、雑兵の具足の顔の包み（k705_kao.js kaoWrapK7・鍵 kacchu2…|kao7f…）の見本も場に置く。
  //   支度の時には誰もまだ具足を着ておらず、人の見本の巡り（下の FADEC）が薄れた写しを作れなかった（天王寺 41〜45秒 50〜58ms）。?k1219fc=0 で前
  // 12/19 F41（?f41ff=1・iPhone 開戦30秒の全戦の数え：高尾 c14 1秒 49ms・相馬 e01 1秒 88ms kacchu2c5kb1kaoo1|kao7fjkq|fire-fill）：亡骸を薄れさせない戦でも、開戦の後に初めて具足を着た雑兵の
  //   顔の包みの描き方が戦の中で組まれていた。同じ見本を全戦で置く
  if ((battle.army?.fadesCorpses || F41FF) && !(typeof location !== 'undefined' && /[?&]k1219fc=0(&|$)/.test(location.search))) {
    try { const { K705, k705SamSpec } = await import('./k705_bushou.js'); const { K2, k2Material, k2Lods } = await import('./kacchu2.js'); const { kaoWrapK7 } = await import('./k705_kao.js');
      if (K705.ready && K2.ready && K705.names) { const sp = k705SamSpec(null, {}); const g = k2Lods(sp)?.[0];
        if (g) { const bones = K705.names.map(() => new THREE.Bone()), sm = new THREE.SkinnedMesh(g, k2Material(sp)); sm.add(bones[0]); sm.bind(new THREE.Skeleton(bones)); sm.receiveShadow = true; sm.frustumCulled = false;
          for (const kind of Object.keys(K2.v || {})) { try { if (kaoWrapK7(sm, 0, kind)) break; } catch (e) { /* 次の型 */ } }
          if (sm.material.userData?.kaoU) { walk(sm, true); if (typeof window !== 'undefined') window.__k1219fck = sm.material.customProgramCacheKey?.(); } } } } catch (e) { if (typeof window !== 'undefined') window.__k1219fck = String(e); }
  }
  // 11/19 K374 クラウド12：刺さった矢は一人だけの束（BatchedMesh）でも描く（信貴山 16.5秒 ya1|batch）
  if (YUMI.ready && hasMultiDraw()) { const g = YUMI.ya, bm = new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, YUMI.arrowMat); try { bm.addGeometry(g); bm.receiveShadow = true; walk(bm); } catch (e) { /* 入らなければ省く */ } }
  // 12/23 クラウド F73（?f73beat=1・既定は切）：支度の見張り（main.js の二分の dog）は進みの印（LT の段・__ldBeat）が二分変わらないと「支度の途中で止まりました」を出す。
  //   GPU の遅い端末（この箱のソフト描きでは道明寺・山中・根白坂・手取川・御館）は描き方の組み立てが一つの段のまま二分を越え、組み立て中なのに札が出た（12/23 照らし：印を外から進めると山中は 196 秒で始まる）。
  //   組み立ての中で一コマ譲るたびに印を進める（組み立てているのは確か＝固まりでない）。描き方・順・答えは変えない
  const yieldFrame = F73BEAT ? () => { globalThis.__ldBeat = (globalThis.__ldBeat || 0) + 1; return preparationFrame(); } : preparationFrame;
  // 11/22 K626（星1「支度で固まる」）：並べて組めない端末（iPhone の WebKit）は、見本を十二ずつ組んで一枚に描くと、組みの待ちと初めての描きが
  //   一コマに重なっていた（本能寺 CPU3倍で一コマ 0.25〜0.4 秒）。四つずつにする（組む数と順は同じ）。?k626old で前と比べる
  const NB = renderer.extensions.get('KHR_parallel_shader_compile') || /[?&]k626old/.test(location.search) ? 12 : 4;
  // 色・汚れの値と材質の番号は描き方を変えない。絵の有無・属性・独自の処理でまとめる。
  // 11/11 iPhone12 で桶狭間の始まりに落ちた件：鍵に描き方の全文（数十KB）を毎回入れ、一戦の支度で約 340MB の文字を作り捨てていた。
  //   全文は短い番号に置き換え、材質ごとの鍵は一度だけ作る（この支度の間だけ覚える）。
  const K1216MK = !(typeof location !== 'undefined' && /[?&]k1216mk=0(&|$)/.test(location.search));
  const textIds = new Map(), keyOf = new WeakMap(), armyKeys = new Set(), soloSeen = new Set(), batchProgs = new Set();
  const tid = s => { if (!s) return 0; let i = textIds.get(s); if (i === undefined) textIds.set(s, i = textIds.size + 1); return i; };
  const materialKey = m => { let k = keyOf.get(m); if (k === undefined) keyOf.set(m, k = materialKeyOf(m)); return k; };
  const materialKeyOf = m => [m.type, tid(m.customProgramCacheKey()), tid(m.vertexShader), tid(m.fragmentShader),
    JSON.stringify(m.defines), m.side, m.transparent, m.alphaTest > 0, m.vertexColors, m.flatShading, m.fog,
    m.precision, m.dithering, ...['clearcoat', 'sheen', 'transmission', 'iridescence', 'anisotropy'].map(k => m[k] > 0), m.premultipliedAlpha, m.toneMapped, m.normalMapType, m.depthPacking,
    ...mapKeysOf(m).filter(k => k === 'map' || k.endsWith('Map')).sort().map(k => m[k] ? k + ':' + m[k].channel + ':' + m[k].colorSpace + ':' + m[k].mapping : '')].join('/');
  // 12/16 22 UTC クラウドし（三増峠 15.5秒 木の束 k809c 23ms）：元を親にした写しの材質（world_visibility.js k809cMat＝Object.create）は Object.keys に絵の欄が無く、
  //   透けの絵（alphaMap）の有る葉と無い葉が同じ鍵になり、片方の見本が省かれて戦の中で組んでいた。親の欄も数える（?k1216mk=0 で前）
  const mapKeysOf = m => { if (!K1216MK) return Object.keys(m); const ks = []; for (const k in m) ks.push(k); return ks; };
  // K214：後回しにできる描き方の印。倒れの変種（討たれてから要る）だけ。人の見本と束は開戦の0〜2秒に要るので支度で組む
  //   （11/17 クラウド12：人の見本・束まで後回しにすると、札を早く閉じた時に開戦0〜2秒で20〜35の描き方を組んで止まった）
  let markLater = false, laterSamples = [];
  const hinstSh = [];   // 12/15 クラウドし：近い馬の束の影の見本（horse_inst.js f12hinstSh）。最後の一枚の影の段で描く
  const prepare = async (source, material, instanced = false, palette = false, geometry = source.geometry) => {
    if (!current()) return false;
    if (source.userData?.f12hinstSh) { if (!hinstSh.includes(source)) hinstSh.push(source); return true; }
    const mats = Array.isArray(material) ? material : [material];
    const attrs = geometry ? Object.entries(geometry.attributes).map(([k, a]) => k + ':' + a.itemSize).join(',') : '';
    const key = [source.type, attrs, geometry?.morphAttributes.position?.length || 0, geometry?.morphAttributes.normal?.length || 0,
      geometry?.morphTargetsRelative, source.isInstancedMesh || instanced, !!source.instanceColor || palette,
      source.receiveShadow, source.castShadow, ...mats.map(materialKey)].join('|');
    // 同じ描き方でも顔や旗の絵は別。転送の一覧には全材質を残す。
    if (!lateAll) for (const m of mats) materials.add(m);   // K1360：見本だけの絵は後回しの組みの時に送る（場の絵は uploadTextures が場から拾う）
    if (seen.has(key)) {
      // 後回しの見本と同じ描き方を、戦場の本物が今すぐ要る時は、その見本を前へ戻す
      const prev = seen.get(key);
      if (!lateAll && !markLater && prev?.userData?.k214Later) delete prev.userData.k214Later;
      // 12/26 F24（?f24prog=1）：札の裏で組む見本（将の具足・前立）と同じ描き方が先に後回しの見本で入っていた時は、その見本を今組んで繋ぐ（三方ヶ原 0.5 秒 crest-gold の繋ぎ待ち 552ms）
      if (lateAll && F24PROG_P && !/[?&]f24off_cp=1/.test(location.search) && prev?.userData?.k214Later && !Array.isArray(material) && (material?.userData?.f24soon || f24Soon.has(material))) { delete prev.userData.k214Later; onTarget(() => { for (const m of renderer.compile(prev, camera, battle.scene)) { const p = renderer.properties.get(m).currentProgram; if (p) batchProgs.add(p); } }); }
      return true;
    }
    // 12/12 F12（?f12hwarm）：近い馬の骨の束（horse_inst.js の HIMesh＝骨入りかつ束）の見本は、複製すると骨が抜けて別の描き方になるので、そのまま組む
    if (lateAll && (source.userData?.f12hinst || source.isBatchedMesh)) { lateOnce.push(standIn(source, material)); seen.set(key, null); stats.variants++; return current(); }
    if (source.userData?.f12hinst) {
      onTarget(() => { for (const m of renderer.compile(source, camera, battle.scene)) { const p = renderer.properties.get(m).currentProgram; if (p) batchProgs.add(p); } });
      seen.set(key, null);
      stats.variants++;
      return current();
    }
    // 束は複製せず、その場の本物で束用の描き方を用意する。
    if (source.isBatchedMesh) {
      // 組んだだけで繋ぎ（getUniforms）を戦の最初の一コマへ持ち越さない。後で十二ずつ繋ぐ（11/17 K365 天王寺：開戦0秒に目・馬具の束で 0.6〜1.4 秒ずつ止まっていた）
      onTarget(() => { for (const m of renderer.compile(source, camera, battle.scene)) { const p = renderer.properties.get(m).currentProgram; if (p) batchProgs.add(p); } });
      seen.set(key, null);
      stats.variants++;
      return current();
    }
    // 本物の複製は大量の行列と、形を含む付記まで写す。見本は形・材質・骨を借りるだけ。
    let o;
    if (instanced || source.isInstancedMesh) {
      o = new THREE.InstancedMesh(geometry, material, 1);
      o.morphTexture = source.morphTexture || null;
      if (palette || source.instanceColor) o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
    } else if (source.isSkinnedMesh) {
      o = new THREE.SkinnedMesh(geometry, material);
      o.skeleton = source.skeleton; o.bindMode = source.bindMode;
      o.bindMatrix.copy(source.bindMatrix); o.bindMatrixInverse.copy(source.bindMatrixInverse);
    } else if (source.isMesh) o = new THREE.Mesh(geometry, material);
    else if (source.isSprite) o = new THREE.Sprite(material);
    else if (source.isPoints) o = new THREE.Points(geometry, material);
    else if (source.isLineSegments) o = new THREE.LineSegments(geometry, material);
    else if (source.isLineLoop) o = new THREE.LineLoop(geometry, material);
    else o = new THREE.Line(geometry, material);
    o.material = material; o.receiveShadow = source.receiveShadow; o.visible = true; o.layers.set(0);
    if (F10PREP && !o.isSprite && mats.some((m) => m?.isSpriteMaterial)) o.center = source.center ? source.center.clone() : new THREE.Vector2(0.5, 0.5);
    if (markLater || lateAll) o.userData.k214Later = true;
    if (lateAll && !markLater && o.isInstancedMesh) o.userData.k1360Soon = true;   // 一人だけの形・幟が戦の中で入る束：始める前に組む
    o.castShadow = source.castShadow; o.frustumCulled = false;
    o.customDepthMaterial = source.customDepthMaterial;
    o.customDistanceMaterial = source.customDistanceMaterial;
    // 影を兵だけへ絞る処理にも、兵の見本として渡す。
    if (o.castShadow) o._armyUnit = { shOn: true, alive: true };
    group.add(o);
    // 12/26 F41（?f41pre=1）：後回しの見本は戦の中で少しずつ組まれ（始める前の組み compileHidden は K1225HID で空）、開戦すぐ要る竿の束（e09 2.1秒 300ms）・傷の板（d15 3.4秒 12〜19ms）が間に合わなかった。
    //   この二つだけは支度の内に組むだけ済ませる（描かない＝絵は同じ）
    if (lateAll && ((F41PRE_P && f41Soon.has(material)) || (F24PROG_P && !Array.isArray(material) && material?.userData?.f24soon))) { delete o.userData.k214Later; onTarget(() => { for (const m of renderer.compile(o, camera, battle.scene)) { const p = renderer.properties.get(m).currentProgram; if (p) batchProgs.add(p); } }); }   // 一人だけの形・幟が戦の中で入る束：始める前に組む
    seen.set(key, o);
    stats.variants++;
    return current();
  };
  try {
    let sliceStart = performance.now(), sliceCount = 0, processed = 0;
    // 12/15 20 UTC クラウドわ（重さ・全戦共通・森部 開戦0秒 busho3d_own(c) 42〜99ms）：武将ごとの具足（busho3d.js loadOwn）は裏で読み、読めた最初のコマで材質を替える。
    //   読み終わりを待ち（携帯 1.5秒まで）、その材質の描き方も具足の形で組む。?k1215own=0 で前
    const OWNPRE = !(typeof location !== 'undefined' && /[?&]k1215own=0(&|$)/.test(location.search));
    const ownSrc = [];
    if (OWNPRE) { for (const [o] of sources) if (o.name === 'k705b3' && o.userData?.b3own) ownSrc.push(o);
      if (ownSrc.length) { try { await b3OwnWait(new Set(ownSrc.map((o) => o.userData.b3own))); } catch (e) { /* 読めなければ戦の中で組む */ } if (!current()) return stats;
        if (F73OKE) for (const k of new Set(ownSrc.map((o) => o.userData.b3own))) { const om = B3.own.get(k)?.mat; if (!om) continue; for (const k2 of ['map', 'normalMap', 'aoMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) { const v = om[k2]; if (!v || !v.isTexture || !v.image || !v.image.width || renderer.properties.get(v).__webglTexture) continue; try { renderer.initTexture(v); } catch (e) { /* 描く時に送る */ } } } } }   // 12/27 F73 ?f73oke：読めた武将の具足の絵を支度で GPU へ送る（材質を着替えるのは開戦の最初の描き＝そこでまとめて送って止まっていた）
    // 12/19 F41（?f41ff=1・iPhone 開戦30秒の全戦の数え：下田 13.9秒 34ms・厳島 11.7秒 24ms・大坂木津 11.5秒 26ms busho3d_own(c)|fire-fill）：開戦の後に出る武将（作り置き・布陣の後詰）の自前の具足は、
    //   出た時に初めて読み、その描き方を戦の中で組んでいた（k705_bushou.js の裏の組みも、この箱のように裏で組めない機械では一コマ止まる）。描き方の鍵は「家の型を借りるか・色の掛けがあるか・銀か」の
    //   三つで決まるので、支度に居ない鍵だけ、その鍵の武将を一人ずつ先に読み（読むのは出た時と同じ物）、場の武将の具足の形で照り付きの描き方を組む
    const f41Own = [];
    if (F41FF && OWNPRE && B3.ready) { try {
      const have = new Set(); for (const o of B3.own.values()) { const k = o?.mat?.customProgramCacheKey?.(); if (k) have.add(k); }
      const asked = new Map();
      for (const u of [...(battle.army?.units || []), ...(battle.army?.reserveUnits || [])]) {
        const L = u?.look; if (!L || u.isPlayer || typeof L.face !== 'string' || !L.face.startsWith('g:')) continue;
        const nm0 = b3Key(L.face.slice(2)), ieK = b3IeKata(nm0, u); if (!ieK && !B3_ARMOR[nm0]) continue;
        const nm3 = ieK ? '家|' + L.face.slice(2) : nm0; let oc = null; if (ieK) { try { const sp = k705Spec(L); oc = b3IeCol(sp.lac, sp.lace); } catch (e) { continue; } }
        const k = b3OwnKeyOf(nm3, oc); if (have.has(k) || asked.has(k)) continue;
        asked.set(k, nm3); b3WantOwn(nm3, ieK, oc);
      }
      if (asked.size) { await b3OwnWait(new Set(asked.values())); if (!current()) return stats; for (const nm3 of asked.values()) { const o = B3.own.get(nm3); if (o?.mat && o.lod) f41Own.push(o); } }
    } catch (e) { /* 読めなければ戦の中で組む */ } }
    const ownDone = new Set();
    const f41FireSeen = new Set();   // 12/19 F41：照り付きの具足の見本の鍵（一度だけ）
    const FADEC = !!battle.army?.fadesCorpses && !(typeof location !== 'undefined' && /[?&]k1219fc=0(&|$)/.test(location.search)), fadeSeen = new Set();   // 12/19 天王寺砦：薄れる亡骸の見本
    stats.sources = sources.size; stats.samplesMs = Math.round(performance.now() - tStart);
    const tLoop = performance.now();
    // 12/19 F10（?f10late=1）：携帯の動かない物の束（下）にされ得る材質（同じ材質が二つ以上・static_freeze.js の決まり）を数え、多い順に二十四まで
    let lateInst = null;
    if (F10LATE && MEM_TIGHT) {
      const cnt = new Map(), first = new Map();
      for (const [o] of sources) { const m = o.material;
        if (!m || Array.isArray(m) || !o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.children.length || !m.visible || m.transparent || m.depthWrite === false || m.colorWrite === false || m.userData?.noMerge ||
          o.customDepthMaterial || o.customDistanceMaterial || !Object.keys(o.userData || {}).every((k) => k === 'camBlock') ||
          (F41FF && (!o.geometry || o.geometry.morphAttributes?.position || o.geometry.isInstancedBufferGeometry))) continue;   // 12/20 F41（?f41ff=1）：static_freeze.js と同じく変形つきの形（口の歯 mhteeth）は束にしない。束の見本の InstancedMesh が変形の重みを持たず、支度の試し描きが落ちて後ろの軍勢・旗の描き方が組まれなかった（桶狭間・信玄・大坂木津・信貴山 0〜4秒 300〜369ms）
        cnt.set(m, (cnt.get(m) || 0) + 1); if (!first.has(m)) first.set(m, o); }
      lateInst = new Map([...cnt].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([m]) => [m, first.get(m)]));
    }
    for (const [source, person] of sources) {
      // 同じ描き方で組み立てを省く物も、照明の追加を一度に済ませない。
      //   一度に 8ms まで進めてから次のコマへ譲る（1ms ごとに譲ると、譲る待ち（一コマ 16〜33ms）が支度の大半になり、桶狭間で十数秒かかっていた。10/28）
      if (++sliceCount >= 1024 || performance.now() - sliceStart >= 8) {
        if (current()) progress?.(processed, sources.size);
        await yieldFrame(); stats.yields++;
        sliceStart = performance.now(); sliceCount = 0;
      }
      if (!current()) return stats;
      processed++;
      try {
        battle.world.prepareFireMaterial(source);
        const material = source.material;
        if (!material) continue;
        if (!await prepare(source, material)) return stats;
        // 12/19 F10（?f10late=1・既定は切・全65戦の戦の中の組み）：戦の途中で材質に火の照り（world_common.js fireFillMaterial）や見通しの抜き（player.js camNearMaterial・
        //   見回り refreshCameraBlocks／景物の束 __sfPrep／寄せの竹束）が足されると、その材質の描き方を戦の中で組み直していた（照り 23 件・抜き 20 件）。
        //   写しの材質（元は触らない＝今の絵はそのまま）に同じ順で足した写しを、一つの形と束の両方で支度に組む
        // 携帯は動かない物を戦の途中で同じ材質の束（props_batch.js staticPropInstances＝InstancedMesh）にまとめ、その束の描き方を戦の中で組んでいた（有岡 0秒・本能寺 9.9秒・樫井 7.8秒）。
        //   束にされ得る物（static_freeze.js の決まり）の材質を、束の形でも組む
        //   束になるのは同じ材質が二つ以上の物だけ。数が多いと支度が長くなり読み込みの見張り（二分）に掛かるので、多い材質から二十四まで
        if (F10LATE && lateInst && lateInst.has(material) && lateInst.get(material) === source) { lateInst.delete(material); if (!await prepare(source, material, true)) return stats; }
        if (F10LATE && !Array.isArray(material)) for (const v of lateVariants(material, source)) {
          if (!await prepare(source, v)) return stats;
          if (!source.isInstancedMesh && !source.isBatchedMesh && !source.isSkinnedMesh && !await prepare(source, v, true)) return stats;
        }
        // 12/19 F41（全200戦の戦の中の初めての組み：山崎 t01 2秒 k705|k718b|kao0f|b3kao|fire-fill・crest-gold|fire-fill 一コマ 1458ms〔冷えた初回〕・薩埵 i14・野田福島・三増・牛久保の k7054…|fire-fill 59〜98ms・
        //   惣構 c05・高尾 c14・朝鮮 e08 の kacchu2…|fire-fill 63〜99ms）：火が支度の後に付く戦（fireFill が有り・まだ使っていない）は、名のある将・侍の具足の材質へ後から照りが足され、
        //   その鍵の描き方を戦の中で組んでいた。写しに照りを足した同じ鍵の見本も先に組む（元の材質は触らない・人の見本の材質と具足〔k705・kacchu2〕・前立〔crest-〕・48 鍵まで・?f41ff=1）
        if (F41FF && fireFillFn && !battle.world.fireFill?.used && !Array.isArray(material)) { const k0 = String(material.customProgramCacheKey?.() || '');
          if ((person || /^(k705|kacchu2|crest-)/.test(k0)) && !k0.includes('fire-fill') && !f41FireSeen.has(k0) && f41FireSeen.size < 48) { f41FireSeen.add(k0);
            const fm = material.clone(); fm.onBeforeCompile = material.onBeforeCompile; fm.customProgramCacheKey = material.customProgramCacheKey; fireFillFn(fm);
            if (!await prepare(source, fm)) return stats; ownSamples.push([null, fm]); } }
        // 12/19 F41（?f41ff=1・関ヶ原 k06 9.5秒 MeshLambert 絵あり|fire-fill の束 26〜43ms）：動かない景物は戦の途中（static_freeze.js の見回り）で同じ形・同じ材質を
        //   一つの束（携帯は props_batch.js staticPropInstances の InstancedMesh・材質は元のまま）にまとめ、その束の描き方を戦の中で組んでいた。まとめられる形の物は束の描き方も先に組む
        //   （見通しの抜きの付く物〔camBlock〕は鍵が違うので外す・同じ描き方は prepare が一度だけ組む）
        if (F41FF && MEM_TIGHT && source.isMesh && !source.isInstancedMesh && !source.isSkinnedMesh && !source.isBatchedMesh && !Array.isArray(material) && material.visible && material.colorWrite !== false
          && !material.transparent && material.depthWrite !== false && !material.userData?.noMerge && source.renderOrder === 0 && source.geometry && !source.geometry.morphAttributes?.position
          && !source.geometry.isInstancedBufferGeometry && source.onBeforeRender === THREE.Object3D.prototype.onBeforeRender && Object.keys(source.userData || {}).length === 0) { if (!await prepare(source, material, true)) return stats; }
        // 12/19 F41（?f41ff=1・大河内 okawachi 9.3秒 176ms：近い指物の細かな布 nearflag…_ok紋〔b_okawachi.js okFlagMaterial〕の束〔人の束・InstancedMesh〕の描き方）：
        //   近い指物の布は人の束でも描くが、支度では一枚の版だけが組まれていた。近い指物の布の材質は束の版も組む（同じ描き方は prepare が一度だけ）
        if (F41FF && !source.isInstancedMesh && source.isMesh && !Array.isArray(material) && /^nearflag/.test(String(f63cpk(material)))) { if (!await prepare(source, material, true)) return stats; }
        // 12/19 14 UTC クラウド 天王寺砦の持ち主（重さ・_se_proglate 天王寺 45秒 58ms）：亡骸を四段で薄れさせる戦（army.fadesCorpses・b_tennoji.js fallenScene）は、
        //   倒れて四秒で亡骸の材質が薄れた写し（army_ground.js fadedVariant・透ける）へ替わり、雑兵の具足（kacchu2…|kao7f…|fire-fill）の描き方が戦の中で組まれていた。
        //   体と具足（kacchu2・k697・k705）の材質ごとに薄れた写しも先に組む（照りは付いた後の材質から写すので鍵は戦の中と同じ・16 鍵まで・?k1219fc=0 で前）
        if (FADEC && !Array.isArray(material) && material.isMaterial && !material.userData?.faded && /^(kacchu2|k697|k705)/.test(String(f63cpk(material)))) { const kf = String(f63cpk(material)) + '|' + material.type + '|' + !!material.map + '|' + !!source.isSkinnedMesh + '|' + !!source.isInstancedMesh;
          if (!fadeSeen.has(kf) && fadeSeen.size < 16) { fadeSeen.add(kf); if (!await prepare(source, fadedVariant(material))) return stats; } }
        if (f41Own.length && source.name === 'k705b3' && source.isSkinnedMesh) { for (const ow of f41Own.splice(0)) { if (ownDone.has(ow.mat)) continue; ownDone.add(ow.mat); const fk = { material: ow.mat }; battle.world.prepareFireMaterial(fk); if (!await prepare(source, fk.material, false, false, ow.lod[0])) return stats; } }
        if (OWNPRE && source.userData?.b3own && source.name === 'k705b3') { const ow = B3.own.get(source.userData.b3own);
          if (ow && ow.mat && ow.mat !== material && !ownDone.has(ow.mat)) { ownDone.add(ow.mat); const fk = { material: ow.mat }; battle.world.prepareFireMaterial(fk); if (!await prepare(source, fk.material)) return stats; } }
        // 傷・泥・血は高画質で束ねる。普通の板だけの支度では、最初の乱戦で束用の組み立てが残る。
        //   骨の入った人の髪・目・近くの指物も束で描く（army_human_batch.js）。束用の描き方も支度で作る
        const ud = material.userData;
        if (ud && (ud.unitBatch || ud.humanBatch || ud.nearFlag) && !source.isInstancedMesh) {
          if (!await prepare(source, material, true)) return stats;
        }
        // 幟と隊旗の竿・布は描く時に束（props.js flagBatchDraw の InstancedMesh）へ詰める。束用の描き方も先に作る
        //   （11/15 K314 真田丸：60〜90秒に置き幟の皺_near_nobori の束が組まれていた）
        if ((ud?.nbInst || source.parent?.userData?.std) && source.isMesh && !source.isInstancedMesh && !Array.isArray(material))
          if (!await prepare(source, material, true)) return stats;
        // 12/25 F41（?f41pre=1・既定は切）：立った隊旗・幟の竿と布は、遠い布の束（nbArrPut）でない物は竿と布の束（props.js vgPut・vg-batch-2・名は noboriBatch）へ入り、
        //   火の照りのある戦では照り付きの版が戦の中で組まれていた（d07 9.1 秒 束ね Phong 絵あり 149ms・隊旗は戦の中で一秒ごとに作られる）。立った布の束の版と照り付きの版も先に組む
        // 12/26 F41：竿（頂点色）は竿と布の束へ入れず一つの材質の束（props.js nbPut0）で描く。火が出て照りが足された束の描き方も先に組む（e09 2.1秒 334ms）
        if (F41PRE_P && fireFillFn && ud?.nbInst && material.vertexColors && !material.map && source.isMesh && !source.isInstancedMesh && !Array.isArray(material) && !String(material.customProgramCacheKey?.() || '').includes('fire-fill'))
          if (!await prepare(source, f41FireTwin(material), true)) return stats;
        if (F41PRE_P && (ud?.nbInst || source.parent?.userData?.std) && source.isMesh && !source.isInstancedMesh && !Array.isArray(material)) {
          let q = null; try { q = vgProgramSample(material, source.geometry); } catch (e) { q = null; }
          if (q && !f41Vg.has(q.m)) { f41Vg.add(q.m); const fake = Object.create(source); fake.customDepthMaterial = q.depth; if (!await prepare(fake, q.m, true, true, q.g)) return stats;
            if (fireFillFn && !String(q.m.customProgramCacheKey?.() || '').includes('fire-fill')) { fireFillFn(q.m); if (!await prepare(fake, q.m, true, true, q.g)) return stats; } } }   // 束の材質（共有）へ戦の中と同じ照りを先に足して組む（照りの強さは火の明かりで決まり、昼は 0＝絵は同じ）
        // 12/07 K809c1：遠い置き幟の布は家に関わらず一つの束（props.js nbArrPut）。その描き方（と影の深さの材質）も先に組む
        //   隊旗の布（隊ごとの重ね絵）と竿の色だけの材質（一本ずつの色）も同じ
        { const nbA = (ud?.nbInst || source.parent?.userData?.std) && source.isMesh && !source.isInstancedMesh && noboriArrSample(material, source.geometry);
          if (nbA) for (const q of Array.isArray(nbA) ? nbA : [nbA]) { const fake = Object.create(source); fake.customDepthMaterial = q.depth; if (!await prepare(fake, q.m, true, true, q.g)) return stats; } }
        // 12/17 22 UTC クラウドさ（重さ全戦共通・わ 21 UTC の【未】・刀根坂 14.1秒 41ms／木津川口 46.9秒 23ms）：倒れた隊旗・幟の布は地に伏せた布（army_ground.js foldGroundFlag の groundFlagVariant・鍵 地に伏せた布k758）へ替わり、
        //   竿と布の束（props.js vgPut・vg-batch-2）へ入る。その束の描き方が戦の中で組まれていた。同じ形の型（皺は位置だけ・番号と uv は元の布と同じ）で先に組む（?k1217gf=0 で前）
        if (K1217GF && (ud?.nbInst || source.parent?.userData?.std) && source.isMesh && !source.isInstancedMesh && !Array.isArray(material) && material.map) {
          let q = null; try { q = vgProgramSample(groundFlagVariant(material), source.geometry); } catch (e) { q = null; }
          if (q && !seenMud.has(q.m)) { seenMud.add(q.m); const fake = Object.create(source); fake.customDepthMaterial = q.depth; if (!await prepare(fake, q.m, true, true, q.g)) return stats; } }
        // 12/15 クラウドせ：火の照りのある戦（world.fireFill）は、近い布・遠い布の束の材質に場の巡回が照りを足す（森部 26.9秒 nobori-near-1|…|fire-fill がこの箱で 67秒・実機の跳ね）。
        //   照りを足した写しで同じ鍵の描き方を先に組む（props.js noboriArrFireSample・?k1215nbf=0 で前）
        if (fireFillFn && source.isMesh && !source.isInstancedMesh && !Array.isArray(material)) {
          const nbF = noboriArrFireSample(material, source.geometry, fireFillFn);
          if (nbF) for (const q of nbF) { const fake = Object.create(source); fake.customDepthMaterial = q.depth; if (!await prepare(fake, q.m, true, true, q.g)) return stats; } }
        // 12/12 F20（?f20comp）：4m より先の指物は旗の重ね絵の束（units.js batchWalk → units_flags.js flagArrayMaterial）で描き、その描き方が開戦後に組まれていた（d15 29秒 16〜23ms）。束の見本も組む
        if (F20COMP && source.isMesh && !source.isInstancedMesh && !Array.isArray(material) && source.geometry?.userData?.unitFlag && !material.transparent) {
          let am = null; try { am = flagArrayMaterial(material); } catch (e) { am = null; }
          if (am && !await prepare(source, am, true)) return stats;
          // 照りを足す前（はためきの処理のまま）の指物から作る重ね絵の束の描き方も組む（写しの材質ははためきの処理だけを持つ＝同じ鍵）
          { const ob = flagObc?.(); if (ob && material.userData?.flagArr && material.onBeforeCompile !== ob && !seenMud.has('fa0|' + material.type + '|' + material.side + '|' + material.alphaTest)) { seenMud.add('fa0|' + material.type + '|' + material.side + '|' + material.alphaTest);
            const pm = material.clone(); pm.onBeforeCompile = ob; let am0 = null; try { am0 = flagArrayMaterial(pm); } catch (e) { am0 = null; }
            // 見本の束へ置くと、火のある戦では場の材質の見回り（world_fire.js updateFireMaterials）が照りを足して別の鍵になる。置かずにその場で組む
            if (am0) { const im = new THREE.InstancedMesh(source.geometry, am0, 1); im.receiveShadow = source.receiveShadow; im.castShadow = false; im.frustumCulled = false;
              if (lateAll) lateOnce.push(standIn(im, am0)); else onTarget(() => { for (const m of renderer.compile(im, camera, battle.scene)) { const p = renderer.properties.get(m).currentProgram; if (p) batchProgs.add(p); } }); stats.variants++; } } }
          // 12/12 F20（?f20comp）：倒れた兵の指物は泥の材質（units_flags.js muddyFlag・地に伏せた布k758）へ替わり、束（InstancedMesh・BatchedMesh）と薄れた形で描かれる。
          //   その描き方が開戦後に組まれていた（稲葉山 24秒 284ms・d14・d15・d07 で 9〜40ms）。泥の材質を作り（作るのは同じ関数・後でそのまま使われる）、束・一人だけの束・薄れの見本を組む
          // 地に伏せた旗（army_ground.js groundFlagVariant・鍵は旗の種類によらず「地に伏せた布k758」）の束と一人だけの束（d14・d15・d07・稲葉山で 9〜14ms 残っていた）
          { let gm = null; try { gm = groundFlagVariant(material); } catch (e) { gm = null; }
            if (gm && !seenMud.has(gm)) { seenMud.add(gm); if (!await prepare(source, gm, true)) return stats;
              if (hasMultiDraw()) try { const g = source.geometry, bm = new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, gm); bm.addGeometry(g); bm.receiveShadow = source.receiveShadow; walk(bm); } catch (e) { /* 入らなければ省く */ } } }
          let mm = null; try { mm = muddyFlag(material); } catch (e) { mm = null; }
          if (mm && mm !== material && !seenMud.has(mm)) {
            seenMud.add(mm);
            if (!await prepare(source, mm, true)) return stats;
            const g = source.geometry;
            try { const fm = new THREE.Mesh(g, fadedVariant(mm)); fm.castShadow = false; fm.receiveShadow = source.receiveShadow; walk(fm); const fi = new THREE.InstancedMesh(g, fadedVariant(mm), 1); fi.castShadow = false; fi.receiveShadow = source.receiveShadow; walk(fi); } catch (e) { /* 作れなければ戦の中で組む */ }
            if (hasMultiDraw()) try { const bm = new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, mm); bm.addGeometry(g); bm.receiveShadow = source.receiveShadow; walk(bm); } catch (e) { /* 入らなければ省く */ }
          }
        }
        // 12/12 F20（?f20comp）：倒れた隊旗は泥の材質（battle.js stdMudMat）へ替わって束（props.js vgPut）に入り、その描き方が開戦後に組まれていた（d15 29秒 45〜120ms）。泥の材質の束の見本も組む
        // 12/19 20 UTC クラウド 天王寺砦の持ち主（重さ・_se_proglate 描くまま iPhone 見なし SCN=oda：28.8秒に倒れた隊旗の竿〈絵の無い材質〉の泥の束 vg-batch-2|stdmud|… が戦の中で組まれ 49ms。
        //   12/19 クラウドさ K1219SM で泥の材質が元の継ぎ足しの鍵〈stdmud|〉を持つようになり、竿は絵が無いので下の見本の条件 material.map から外れていた）：竿も同じく見本を組む（?k1219sp=0 で前）
        if (F20COMP && source.parent?.userData?.std && source.isMesh && !source.isInstancedMesh && !Array.isArray(material) && (material.map || K1219SP)) {
          const q = vgProgramSample(stdMudMat(material), source.geometry);
          // 12/17 クラウドし：倒れた旗持ち（carrier）の隊旗は束に入る前に一つの形のまま泥の材質で描かれ、その描き方が戦の中で組まれていた（稲葉山 137秒）
          if (K1217YA && !await prepare(source, stdMudMat(material))) return stats;
          if (q) { const fake = Object.create(source); fake.customDepthMaterial = q.depth; if (!await prepare(fake, q.m, true, true, q.g)) return stats; }
          // 12/17 10 UTC クラウドさ（重さ・稲葉山 137秒・か 09 UTC の【未】③）：束に入らない倒れた隊旗（指物を担ぐ者 carrier の旗・battle.js stdMud の cleanMat）は
          //   泥の材質のまま一つの形で描かれ、その描き方が戦の中で組まれていた。一つの形の見本も組む（?k1217sm=0 で前）
          if (!(typeof location !== 'undefined' && /[?&]k1217sm=0(&|$)/.test(location.search)) && !await prepare(source, stdMudMat(material))) return stats;
          // 12/19 22 UTC クラウドか（?k1219gf=0 で前）：開戦の後に来た隊の隊旗は場の見回りの鍵の継ぎ足しを持たないまま倒れる。継ぎ足しの無い写しで泥の束と一つの形を組む
          const pk = 'gf|' + material.type + '|' + material.side + '|' + material.alphaTest + '|' + material.transparent;
          if (K1219GF && material.map && !seenMud.has(pk)) {
            seenMud.add(pk);
            const gm = material.clone();   // three の clone は onBeforeCompile・鍵を写さない＝後から来た隊旗と同じ素の材質
            const gq = vgProgramSample(stdMudMat(gm), source.geometry);
            if (gq) { const fake = Object.create(source); fake.customDepthMaterial = gq.depth; if (!await prepare(fake, gq.m, true, true, gq.g)) return stats; }
            if (!await prepare(source, stdMudMat(gm))) return stats;
          }
        }
        // 顔の形ごとに違う小さな部品（目玉・髷・元結）は BatchedMesh で描く。その描き方も作る
        // 11/30 23:05 stall_kick 係 Mac（K626 19:01 の次の手）：1500 頂点を越える形（具足・布）と、骨の受け（sock:*）の下の体の部品の束（army_human_batch.js の hBody）も
        //   開戦後に BatchedMesh の描き方が組まれていた（墨俣・樫井・木津川口・鴫野で一つずつ 35〜49ms）。描き方は形の大きさでなく属性の作りで決まるので、
        //   大きい形は同じ属性の三点の写し（tinyLike）で束を組む。体の部品の束は影の受け（receiveShadow）も元と同じにする。同じ鍵は prepare が一度だけ組む
        const bodyB = person && !ud?.humanBatch && source.isMesh && !source.isSkinnedMesh && !source.isInstancedMesh && !Array.isArray(material) &&
          !material.transparent && !source.customDepthMaterial && !source.customDistanceMaterial && underSock(source);
        // 12/15 17 UTC クラウドせ：前立の材質（humans_armor.js crestMats の crest-*）も人の束（BatchedMesh）で描かれ、森部 4〜13秒に crest-black|fire-fill の束が組まれていた。その束も先に組む（?k1215cr=0 で前）
        const crestB = K1215CR && !bodyB && !ud?.humanBatch && source.isMesh && !source.isSkinnedMesh && !source.isInstancedMesh && !Array.isArray(material) && /^crest-/.test(f63cpk(material));
        // 12/17 08 UTC クラウドせ（金ヶ崎 1.7秒 nearflag の人の束 40ms）：近くの兵の背の指物の細かな布（nearFlag）も骨の受けの下で人の束（BatchedMesh）に入る。
        //   支度の見本（humans_prepare.js の指物の見本）は受けの下に無いので束の描き方が組まれていなかった。その束も先に組む（?k1217nfb=0 で前）
        const nfB = K1217NFB && !bodyB && !crestB && !ud?.humanBatch && ud?.nearFlag && source.isMesh && !source.isSkinnedMesh && !source.isInstancedMesh && !Array.isArray(material) &&
          !material.transparent && !source.customDepthMaterial && !source.customDistanceMaterial;
        if ((ud?.humanBatch || bodyB || crestB || nfB) && hasMultiDraw() && source.geometry && !source.geometry.morphAttributes.position) {
          const g = source.geometry.attributes.position.count <= 1500 ? source.geometry : tinyLike(source.geometry);
          const bm = g && new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, material);
          if (bm) try {
            bm.addGeometry(g); bm.receiveShadow = (bodyB || crestB || nfB) ? !!source.receiveShadow : true; bm.castShadow = source.castShadow; if (!await prepare(bm, material)) return stats;
            // 倒れた人の目・髪も同じ束で描く。その描き方も作る（討たれた瞬間に組まれていた）
            const fm = fallenVariant(material);
            if (fm !== material) { bm.material = fm; if (!await prepare(bm, fm)) return stats; }
          } catch (e) { /* 入らない形は束にしない */ } finally { bm.dispose(); }
          if ((crestB || bodyB) && K1215CR2 && !crestAll && CREST_MAT && /^crest-/.test(f63cpk(material))) {
            crestAll = true;
            for (const cm of Object.values(CREST_MAT)) {
              if (cm === material) continue;
              battle.world.prepareFireMaterial({ material: cm });   // 戦の中では火の照り（|fire-fill）が足されて描かれる
              try { const cmesh = new THREE.Mesh(g, cm); cmesh.receiveShadow = !!source.receiveShadow; cmesh.castShadow = source.castShadow; if (!await prepare(cmesh, cm)) return stats; } catch (e) { /* 省く */ }
              const cb = new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, cm);
              try { cb.addGeometry(g); cb.receiveShadow = !!source.receiveShadow; cb.castShadow = source.castShadow; if (!await prepare(cb, cm)) return stats; } catch (e) { /* 入らなければ省く */ } finally { cb.dispose(); }
            }
          }
        }
        if (source.isBatchedMesh) continue;
        // 軽い大軍は戦中に全軍の束（army_batch.js）へ詰め替えて描く。その描き方もここで作る
        const armySample = battle.world.armyBatch?.programSample(source);
        if (armySample && !armyKeys.has(armySample.key)) {
          armyKeys.add(armySample.key);
          // 11/19 K374 クラウド12：火の照りのある戦は、束の材質にも本番と同じ照りを先に足す（手取川 3秒：束の旗・兵が照り付きで組み直されていた）
          battle.world.prepareFireMaterial({ material: armySample.material });
          { const sg = armySample.geometry(); ownSamples.push([sg, null]); if (!await prepare(source, armySample.material, true, armySample.color, sg)) return stats; }
        }
        // 12/12 クラウド持ち主 小田原 t12：指物だけの形の重ね絵の束（army_batch.js flagArrOk）の描き方も先に組む
        const armyAlt = armySample?.alt?.();
        if (armyAlt && !armyKeys.has(armyAlt.key)) {
          armyKeys.add(armyAlt.key);
          battle.world.prepareFireMaterial({ material: armyAlt.material });
          { const sg = armyAlt.geometry(); ownSamples.push([sg, null]); if (!await prepare(source, armyAlt.material, true, armyAlt.color, sg)) return stats; }
        }
        // 兵の遠い形・透過・倒れを総当たりで作らない。
        // 初回に三十ミリ秒を超えると測れた姿だけ、今後ここへ個別に加える。
        const lod = !person && source.userData?.lod;
        const geos = Array.isArray(lod) ? lod.slice(0, 2) : lod && typeof lod === 'object'
          ? [lod.lo, lod.xlo, lod.xxlo].filter(g => g && g.isBufferGeometry) : [];
        for (const geo of geos) if (geo && geo !== source.geometry)
          if (!await prepare(source, material, false, false, geo)) return stats;
        // 倒れた兵の材質の変種（|fallenContour）は、倒れた瞬間に一人分（体・頭・髪・目・歯）がまとめて作られ、一コマが止まる。ここで先に作る
        let fallen = material;
        if (person && source.isMesh && !source.isInstancedMesh && !source.userData.prepPlain) {
          fallen = Array.isArray(material) ? material.map(fallenVariant) : fallenVariant(material);
          markLater = deferLater;
          try { if (fallen !== material && !await prepare(source, fallen)) return stats; } finally { markLater = false; }
        }
        // 12/18 04 UTC クラウドわ（重さ・天王寺 tennoji〔_wa_progw で 38.5秒に三つ・この箱 424ms〕）：主を失った空馬は走り去りながら薄れる（b_tennoji.js updateLooseHorses → fadeGround）。
        //   その薄れた写し（army_ground.js fadedVariant・透ける）の馬の体（horsebody9m）と馬具の束（tack2m・tack2g）が支度で組まれていなかった。空馬を薄れさせる戦だけ先に組む（?k1218hf=0 で前）
        if (K1218HF && battle.army.fadesLooseHorses && person && source.isMesh && !source.isInstancedMesh && !Array.isArray(material) && !material.transparent
          && (ud?.tackBatch || /^horse/.test(f63cpk(material))
            // 12/19 19:45 UTC クラウド 天王寺砦の持ち主（_se_proglate 51.5秒 34ms・この箱）：馬の骨の受け口（sock:）に付いた飾りの写し（Horse001 の下・鍵の名の無い Standard）も。?k1219hs=0 で前
            || K1219HS && (() => { for (let q = source.parent, i = 0; q && i < 10; q = q.parent, i++) if (/^Horse\d/.test(q.name || '')) return true; return false; })())) {
          const fm = fadedVariant(material);
          markLater = deferLater;
          try { if (!await prepare(source, fm)) return stats; if (armyBatchable(source, fm) && !await prepare(source, fm, true)) return stats; } finally { markLater = false; }
        }
        // 兵の部品は、乱戦で同じ形と材質ごとに束（InstancedMesh）へ、まとめて描く（units.js batchDraw）。
        //   印の無い材質も束で描かれ、開戦直後と討たれた時に束用の描き方が組まれて止まっていた（10/28 三方ヶ原・比叡山・小谷）。倒れの材質の束も同じく作る
        if (person && !source.userData.prepPlain && armyBatchable(source, material)) {
          for (const m of fallen !== material ? [material, fallen] : [material]) {
            markLater = deferLater && m !== material;
            try { if (!(ud && (ud.unitBatch || ud.humanBatch || ud.nearFlag)) || m !== material) if (!await prepare(source, m, true)) return stats; } finally { markLater = false; }
          }
        }
        // 12/25 F41（?f41pre）：馬具（tack2g・tack2m・tacksilk）は一人描きの束でも描かれるのに soloPrep の印が無く、束の版が開戦一コマ目に組まれていた（d15 0.13 秒 tack2g 160ms）
        if (person && (ud?.soloPrep || (F41PRE_P && /tack(2g|2m|silk)/.test(String(material.customProgramCacheKey?.() || '')))) && armyBatchable(source, material)) {
          // 一人（四人まで）だけが使う形は、一つの BatchedMesh へまとめて描く（units.js soloDraw）。印（soloPrep）の材質だけ、その描き方（batching）も作る
          //   （人の具足・顔の材質まで足すと、姉川で開戦時に頭の材質が十数組まれる別の動きが出たので、馬具と隊旗に絞る）
          //   （11/17 K365 天王寺の iPhone の真似：開戦0秒に馬具 tack2g・tack2m・tacksilk などの束用が六つ組まれ、合わせて数秒止まっていた）
          if (hasMultiDraw() && !material.transparent && !source.geometry.morphAttributes.position && !(source.geometry.groups.length > 1)) {
            const g = source.geometry;
            for (const m of fallen !== material ? [material, fallen] : [material]) {
              const sk = materialKey(m) + '#' + Object.keys(g.attributes).sort().join(',') + (g.index ? 'i' : 'n');
              if (soloSeen.has(sk)) continue;
              soloSeen.add(sk); stats.solo = soloSeen.size;
              const bm = new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, m);
              try {
                bm.addGeometry(g); bm.receiveShadow = false; bm.castShadow = false;
                if (!await prepare(bm, m)) return stats;
              } catch (e) { /* 入らない形は束にしない */ } finally { bm.dispose(); }
            }
          }
        }
        if (!person || !source.isMesh || source.isSkinnedMesh || source.isInstancedMesh) continue;
        // 兵の束は実際の対象材質だけ。骨の入った体や他の材質の束を仮に増やさない。
        const batched = material === MAT || material.userData?.waterSource === MAT || material.userData?.batchAs === MAT;
        if (batched && source.geometry.attributes.mtl && source.geometry.attributes.color) for (const mat of [MAT_I, MAT_P]) {
          battle.world.prepareFireMaterial({ material: mat });   // 11/19 K374：照り付きで組む（手取川 0.5秒：unitBatch の MAT_P が照り無しで組まれていた）
          if (!await prepare(source, mat, true, mat === MAT_P)) return stats;
        }
        // 12/19 10 UTC クラウドわ（長篠 shitaragahara 55.7秒 45ms・十本のうち五本）：兵の材質そのもの（MAT・MAT_I と同じ鍵）を色つきの束（InstancedMesh＋instanceColor）で描く形は
        //   支度で組まれず（上の二つは色無しの MAT_I と鍵の違う MAT_P）、戦の中で初めて映るコマで組んでいた。同じ形で一度だけ組む（?k1219mic=0 で前）
        if (batched && K1219MIC && !soloSeen.has('MATic') && source.geometry.attributes.mtl && source.geometry.attributes.color) {
          soloSeen.add('MATic'); battle.world.prepareFireMaterial({ material: MAT });
          if (!await prepare(source, MAT, true, true)) return stats;
        }
        // 11/19 K374 クラウド12：倒れた兵が落とした柄は兵の部品の形（mtl・color・col2）のまま litterMaterial で描く。その形で一つ・束の両方を組む（木津川口 8.5秒 unit-litter）
        if (batched && !soloSeen.has('litter') && source.geometry.attributes.mtl && source.geometry.attributes.color) {
          soloSeen.add('litter');
          const LM = litterMaterial();
          if (LM !== MAT) { battle.world.prepareFireMaterial({ material: LM }); if (!await prepare(source, LM) || !await prepare(source, LM, true)) return stats; }
        }
        // 一人だけの兵の形は MAT_I の写しで BatchedMesh に入る（units.js soloDraw）。その描き方も一度だけ作る（11/17 K365 本能寺：開戦0秒に組まれていた）
        if (batched && hasMultiDraw() && !soloSeen.has('MAT_I') && source.geometry.attributes.mtl && source.geometry.attributes.color && !source.geometry.morphAttributes.position && !(source.geometry.groups.length > 1)) {
          soloSeen.add('MAT_I');
          const g = source.geometry, bm = new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, MAT_I);
          try { bm.addGeometry(g); bm.receiveShadow = false; bm.castShadow = false; battle.world.prepareFireMaterial(bm); if (!await prepare(bm, MAT_I)) return stats; }
          catch (e) { /* 入らない形は束にしない */ } finally { bm.dispose(); }
        }
        // 12/19 05 UTC クラウドせ（重さ全戦共通・長篠 shitaragahara 36.8秒 兵の体の一つの形 39ms／一人描きの束 48ms・わ 04 UTC は 53秒 144ms＋55ms）：
        //   兵の部品（MAT|fire-fill）は戦の中で影の受けが外れた形（receiveShadow=false）で一つずつ・一人描きの束（units.js soloDraw）で描かれる事があり、
        //   支度は受け有りの方しか組んでいなかった（場の兵で compile して確かめた：MAT と MAT_P の一つの形・束が受け無しで新しく組まれる）。両方の受けで一度だけ組む（?k1219rs=0 で前）
        if (K1219RS && batched && !soloSeen.has('rsBoth') && source.geometry.attributes.mtl && source.geometry.attributes.color && !source.geometry.morphAttributes.position && !(source.geometry.groups.length > 1)) {
          soloSeen.add('rsBoth');
          const g = source.geometry;
          for (const rs of [false, true]) for (const mat of [MAT, MAT_P]) {
            battle.world.prepareFireMaterial({ material: mat });
            // 一つの形は同じ鍵の見本（支度の時の本物）で省かれて組まれないので、見本の重ね省きを通さずその場で組む
            { const one = new THREE.Mesh(g, mat); one.receiveShadow = rs; one.castShadow = false; one.frustumCulled = false;
              if (lateAll) lateOnce.push(standIn(one, mat)); else onTarget(() => { for (const m of renderer.compile(one, camera, battle.scene)) { const p = renderer.properties.get(m).currentProgram; if (p) batchProgs.add(p); } }); stats.variants++; }
            if (hasMultiDraw()) { const bm = new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, mat);
              try { bm.addGeometry(g); bm.receiveShadow = rs; bm.castShadow = false; battle.world.prepareFireMaterial(bm); if (!await prepare(bm, mat)) return stats; }
              catch (e) { /* 入らない形は束にしない */ } finally { bm.dispose(); } }
          }
        }
      } catch (e) {
        stats.failed++;
        if (stats.firstError === undefined) stats.firstError = String(e?.message || e);
      }
    }
    if (!current()) return stats;
    if (K1219CRA && !crestAll) {
      crestAll = true;
      const CM = crestMats(), g = new THREE.BoxGeometry(0.02, 0.02, 0.002); g.deleteAttribute('uv'); ownSamples.push([g, null]);
      for (const cm of Object.values(CM)) {
        if (!cm?.isMaterial) continue;
        battle.world.prepareFireMaterial({ material: cm });   // 戦の中では火の照り（|fire-fill）が足されて描かれる
        // 兜の下の一つの形（humans_armor.js add：影を落とし・受けない）と、受ける時の写し
        for (const rs of [false, true]) { const cmesh = new THREE.Mesh(g, cm); cmesh.castShadow = true; cmesh.receiveShadow = rs; if (!await prepare(cmesh, cm)) return stats; }
        // 人の束（army_human_batch.js：前立は体でも馬具でもないので影を受ける）
        if (hasMultiDraw()) { const cb = new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, cm);
          try { cb.addGeometry(g); cb.receiveShadow = true; cb.castShadow = true; if (!await prepare(cb, cm)) return stats; } catch (e) { /* 入らなければ省く */ } finally { cb.dispose(); } }
      }
    }
    progress?.(processed, sources.size);
    stats.loopMs = Math.round(performance.now() - tLoop);
    // 一種類ごとの完了待ちをやめ、全ての描き方を作り始めてから一度だけ待つ。
    const tUp = performance.now();
    // F18LAZY：見本だけの材質の絵は送らない（場の絵は uploadTextures が場から拾う）。場の絵の組は見本を描く時の入れ替えにも使う
    let f18Scene = null;
    if (F18LAZY) { f18Scene = new Set(); battle.scene.traverse((o) => { if (o === group || o.parent === group) return; for (const m of [].concat(o.material || [])) if (m) for (const k in m) { const v = m[k]; if (v && v.isTexture) f18Scene.add(v); } }); F18LAZY_STAT.skipped = materials.size; }
    if (uploadTextures) stats.textures = await uploadTextures(battle.scene, F18LAZY ? [] : materials);
    stats.uploadMs = Math.round(performance.now() - tUp);
    if (!current()) return stats;
    // 描き方を一度に全部組み始めない（11/12：稲葉山の iPhone の真似で、百八十余りの組み立てと繋ぎが一枚の描画に
    //   集まり、主の糸が三十秒止まっていた。iPhone の初回の支度で落ちる元の山）。見本を十二ずつ組み、繋ぎ終えてから次のコマへ譲る
    // K214「最小限で始め、残りは遊びながら足す」：倒れの変種（討たれた時に要る）は支度で組まず、開戦の札と布陣図を見ている間（戦の時計が止まっている間）に組む
    laterSamples = group.children.filter(o => o.userData.k214Later);
    if (laterSamples.length) group.remove(...laterSamples);
    const tParts = performance.now(), samples = group.children.slice(), part = new THREE.Group(), linked = new Set();
    // 見本だけを一枚に描くための仮の層（光も同じ層に入れる。影の描き直しはこの間休む＝最後の一枚で作る）
    const LAYER = 31, lights = [];
    battle.scene.traverse(o => { if (o.isLight && !o.layers.isEnabled(LAYER)) lights.push(o); });
    let f18Swap = null;
    // F18LAZY：見本を描く間だけ、場に無いまだ送っていない絵を仮の絵へ（f18Out で必ず戻す）
    const f18In = (objs) => { if (!f18Scene) return; for (const o of objs) for (const m of [].concat(o.material || [])) { if (!m) continue; for (const k in m) { const v = m[k];
      if (!v || !v.isTexture || v.isCubeTexture || v.isRenderTargetTexture || v.isDataArrayTexture || v.isData3DTexture || f18Scene.has(v) || renderer.properties.get(v).__webglTexture) continue;
      (f18Swap || (f18Swap = [])).push([m, k, v]); m[k] = f18Ph(v); F18LAZY_STAT.swapped++; } } };
    const f18Out = () => { if (f18Swap) { for (let i = f18Swap.length - 1; i >= 0; i--) { const [m, k, v] = f18Swap[i]; m[k] = v; } f18Swap = null; } };
    const drawPart = (batch) => {
      if (K1219TREE && (K1219TREE_ON || !K1219TREE_OFF.has(battle.world?.def?.battleId))) batch = batch.filter(o => o.layers.mask !== 0);
      const mask = camera.layers.mask, auto = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate;
      try {
        for (const o of lights) o.layers.enable(LAYER);
        for (const o of batch) o.layers.enable(LAYER);
        camera.layers.set(LAYER);
        renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
        f18In(batch);
        onTarget(() => renderer.render(battle.scene, camera));
      } finally {
        f18Out();
        camera.layers.mask = mask; renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = need;
        for (const o of lights) o.layers.disable(LAYER);
        for (const o of batch) o.layers.disable(LAYER);
      }
    };
    if (lateAll) {
      const tDry = performance.now();
      stats.dry = await dryDraw(renderer, battle.scene, camera, () => {
        const auto = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate;
        renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
        try { onTarget(() => renderer.render(battle.scene, camera)); } finally { renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = need; }
      }, current, yieldFrame);
      stats.dryMs = Math.round(performance.now() - tDry);
      // 三つの戦（K1219TREE_OFF）は、木の幹の束を前の道と同じく描かないままにする（重さの帳の上限。12/19 の決め）。前の道では仮の一枚が束を解いて層0に残していた
      if (!(K1219TREE && (K1219TREE_ON || !K1219TREE_OFF.has(battle.world?.def?.battleId)))) {
        const K = battle.world?.k809c;
        // 見えている束（どれかの木が画面に入っている組）だけ。見えていない組は前の道でも残っていた
        if (K) { const seen = new Set(K.list.filter((B) => B.mem.some((s) => s.m.visible && s.m.count > 0))); for (const B of K.list) if (!B.dead) { battle.world.k809cDissolve(B); if (seen.has(B)) for (const s of B.mem) s.m.layers.mask = 0; } K.n = -1; }
      }
      if (!current()) return stats;
    }
    // 束（BatchedMesh）の見本の描き方も、ほかの見本と同じく出来上がりを待って繋ぐ
    const bp = [...batchProgs];
    for (let k = 0; k < bp.length; k += NB) {
      const progs = bp.slice(k, k + NB).filter(p => !linked.has(p));
      for (const p of progs) linked.add(p);
      for (let w = 0; w < 60 && progs.some(p => !p.isReady()); w++) { await realFrame(); if (!current()) return stats; }
      for (const p of progs) p.getUniforms();
      await yieldFrame(); stats.yields++;
      if (!current()) return stats;
    }
    const compileBatch = async (batch, cur) => {
      const progs = [];
      onTarget(() => {
        part.add(...batch);
        try {
          for (const m of renderer.compile(part, camera, battle.scene)) {
            const p = renderer.properties.get(m).currentProgram;
            if (p && !linked.has(p)) { linked.add(p); progs.push(p); }
          }
        } finally { group.add(...batch); }
      });
      // 並べて組める端末は出来上がりを待ち、そうでない端末はここで繋ぐ（最初の描画へ持ち越さない）
      for (let w = 0; w < 60 && progs.some(p => !p.isReady()); w++) { await realFrame(); if (!cur()) return false; }
      // 12/26 F88（?f88tkf=1・既定は前のまま）：並べて組めない所では isReady がいつも真で、すぐの getUniforms がその前に頼んだ組みの列の全部を待ち、開戦すぐに一コマ 0.1〜0.2 秒止まった
      //   （手取川 0 秒 213ms・三木 3.2 秒 173ms・大河内 3.15 秒 117ms・全戦の流し）。下の doOnce と同じく、900ms と戦の 3 秒（最長 8 秒）を待ってから繋ぐ（見本は描かないので絵は同じ）
      if (F88TKF && !F88NO.includes('b') && progs.length && !renderer.extensions.get('KHR_parallel_shader_compile')) for (const w0 = performance.now(); performance.now() - w0 < 900 || ((battle.t || 0) < 3 && performance.now() - w0 < 8000);) { await realFrame(); if (!cur()) return false; }
      for (const p of progs) p.getUniforms();
      // 形の送り込みと、端末が初めて描く時の下ごしらえも、この十二だけで済ませる（最後の一枚へ全部を持ち越さない）
      {
        for (const o of batch) {
          const g = o.geometry;
          if (!g || ranges.has(g)) continue;
          ranges.set(g, { instanceCount: g.instanceCount, start: g.drawRange.start, count: g.drawRange.count });
          if (g.instanceCount === 0) g.instanceCount = 1;
          if (g.drawRange.count === 0) g.setDrawRange(0, Math.min(3, g.index?.count || g.attributes.position.count));
        }
        if (F10PREP || F10LATE) { try { drawPart(batch); } catch (e) { stats.failed++; if (stats.firstError === undefined) stats.firstError = String(e?.stack || e?.message || e).slice(0, 600); } }
        else drawPart(batch);
      }
      return true;
    };
    for (let k = 0; k < samples.length; k += NB) {
      if (!await compileBatch(samples.slice(k, k + NB), current)) return stats;
      await yieldFrame(); stats.yields++;
      if (!current()) return stats;
    }
    stats.samplePartsMs = Math.round(performance.now() - tParts);   // K214：見本の組み立ての分（残りは形の送り）
    // 戦場の本物の形（地面・城・大軍の束）も、八MB ずつ描いて送る。最後の一枚で百MB余りを一度に送らない
    //   （iPhone の WebKit は送る分の写しを一度に積み、絵と同じく 2GB の壁を越える。10/19 の絵の分け送りと同じ考え）
    const objs = [], counted = new WeakSet();
    battle.scene.traverseVisible(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && !o.layers.isEnabled(LAYER)) objs.push(o); });
    const bytesOf = g => {
      if (!g || counted.has(g)) return 0;
      counted.add(g);
      // 11/18 K365：手放した配列は array に触ると GPU から読み戻す（関ヶ原の支度で 12MB）。覚えた長さで数える
      // 12/13 F21 ?f21by=1：手放した形（units_model.js の lazyGeo・_lazyDropped）の array に触ると、数えるだけで形を作り直し（restoreLazy）、作り直しの dispose が
      //   他の属性を GPU から読み戻していた（?f02gpucopy の手取川で 30 秒に 197 回・0.5MB の読み戻しの九割・一番長い描き 543→2853ms）。覚えた長さ（_lazyBytes）で数える。既定は切
      // 12/28 立身 4・5番：当たり用の 16bit へ写した束の番号（player.js camIdxLean・_f21lean）は array に触ると 32bit を組み直して手放しを解くので、覚えた長さで数える
      const by = (a) => { if (a?._f21lean) return a._f21bytes || 0; const r = a && (a._gpuRef || a._poolRef); return r ? r.len * r.ctor.BYTES_PER_ELEMENT : F21BY && a?._lazyDropped ? a._lazyBytes || 0 : a?.array?.byteLength || 0; };
      let n = by(g.index);
      for (const k in g.attributes) n += by(g.attributes[k]);
      return n;
    };
    // K1360（12/25）：この送りの描き（六十四の物・8MB ずつ）は、描く物は層 31 の組だけなのに、毎回戦の場の全部の行列と兵の束ね
    //   （onBeforeRender の army.batchDraw など）をやり直していた（出陣の支度のこの箱で 0.5〜0.7 秒）。組は動かないので、一組目だけ前のとおり描き、
    //   その時に束ねが隠した物を覚えて、二組目からは束ねと行列の作り直しを省き、隠れる物は外す（送る物は同じ）。?k1360b=0 で前
    let hid = null;
    const drawChunk = (batch) => {
      if (!K1360B) return drawPart(batch);
      const scene = battle.scene, ob = scene.onBeforeRender, oa = scene.onAfterRender;
      const own = (n) => Object.prototype.hasOwnProperty.call(scene, n), ownB = own('onBeforeRender'), ownA = own('onAfterRender');
      const back = () => { if (ownB) scene.onBeforeRender = ob; else delete scene.onBeforeRender; if (ownA) scene.onAfterRender = oa; else delete scene.onAfterRender; };
      if (hid) {
        const auto = scene.matrixWorldAutoUpdate;
        scene.matrixWorldAutoUpdate = false; scene.onBeforeRender = scene.onAfterRender = () => {};
        try { return drawPart(batch.filter((o) => !hid.has(o))); } finally { scene.matrixWorldAutoUpdate = auto; back(); }
      }
      // 層 30 を目印に足しておく（カメラは層 31 だけを見る）。束ねが隠す時は mask を 0 にするので、目印ごと消えた物が「隠した物」
      const masks = objs.map((o) => o.layers.mask);
      for (const o of objs) if (o.layers.mask !== 0) o.layers.enable(30);
      scene.onBeforeRender = function (...a) {
        ob.apply(this, a);
        const found = new Set();
        objs.forEach((o, i) => { let v = !(masks[i] !== 0 && o.layers.mask === 0); for (let p = o; v && p; p = p.parent) v = p.visible; if (!v) found.add(o); });
        hid = found;
      };
      try { drawPart(batch); } finally { back(); objs.forEach((o, i) => { if (o.layers.mask !== 0) o.layers.disable(30); }); }
    };
    let chunk = [], bytes = 0;
    for (let k = 0; k <= objs.length; k++) {
      if (k < objs.length) { chunk.push(objs[k]); bytes += bytesOf(objs[k].geometry); }
      if (chunk.length && (k === objs.length || bytes > 8e6 || chunk.length >= 64)) {
        drawChunk(chunk); chunk = []; bytes = 0;
        await yieldFrame(); stats.yields++;
        if (!current()) return stats;
      }
    }
    // 1/02 立身 4・5番（1.14 本能寺 signal 9・?r45objs=1・既定は切）：送り終えた場の物の並び objs は、後で作る口 stats.soon・peek・later の包みに一緒に掴まれ、
    //   戦の間ずっと残った（二条の段で f84DropFar が外した寺の周りの棟 12 棟が InstancedMesh.parent から棟ごと生き残る。ヒープの写し _r45_nakaret.mjs＋_r45_snapret.mjs で名指し）。送りの後は誰も読まないので空にする
    if (R45OBJS) objs.length = 0;
    stats.partsMs = Math.round(performance.now() - tParts); stats.parts = linked.size;
    stats.quietHid = hid ? hid.size : 0; stats.partGeos = renderer.info.memory.geometries;   // 送りを終えた時の GPU の形の数（?k1360b=0 と比べる）
    // 端末が完了を返さない時も、確認の時計と見本を支度へ残さない。
    const tCompile = performance.now();
    const complete = lateAll || await onTarget(() => compileBattleSlice(renderer, battle.scene, camera, battle.scene, current, 8000));   // K1360：隠れた物まで全部は組まない（上の dryDraw が映る物を組んだ）
    stats.compileMs = Math.round(performance.now() - tCompile);
    if (!complete) { stats.failed++; return stats; }
    if (!current() || renderer.getContext().isContextLost()) return stats;
    // 空の煙・火花・土埃も一度は描く。借りた形の描画範囲は必ず元へ戻す。
    for (const o of group.children) {
      const g = o.geometry;
      if (!g || ranges.has(g)) continue;
      ranges.set(g, { instanceCount: g.instanceCount, start: g.drawRange.start, count: g.drawRange.count });
      if (g.instanceCount === 0) g.instanceCount = 1;
      if (g.drawRange.count === 0) g.setDrawRange(0, Math.min(3, g.index?.count || g.attributes.position.count));
    }
    // 前の場面が影の描き直しを休んでいても、この一枚では影用の描き方も作る。
    if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
    // 12/13 F20（?f20comp）：人の束（army_human_batch.js humanBatch・影を落とす BatchedMesh）の影の描き方は、束が初めて影を落とすコマ（e09 181秒・d15 17秒・k06 4秒）に
    //   影の段の中で組まれていた（renderer.compile では組めない）。同じ鍵になる束の見本（絵の有無×片面・両面）を、この一枚にだけ影を落とす物として置く。描く物は一画素の外し先だけ
    const shSamples = [];
    if (F20COMP && renderer.shadowMap?.enabled) try {
      const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); tex.needsUpdate = true;
      const box = new THREE.BoxGeometry(0.01, 0.01, 0.01);
      for (const [map, side] of [[tex, THREE.FrontSide], [tex, THREE.DoubleSide], [null, THREE.FrontSide], [null, THREE.DoubleSide]]) {
        const bm = new THREE.BatchedMesh(1, 24, 36, new THREE.MeshStandardMaterial({ map, alphaTest: map ? 0.5 : 0, side }));
        bm.addGeometry(box);
        bm.castShadow = true; bm.receiveShadow = true; bm.frustumCulled = false; bm.perObjectFrustumCulled = false; bm.sortObjects = false; bm.userData.unitShadowBatch = true;
        group.add(bm); shSamples.push(bm);
      }
      // 12/19 クラウドわ（雑賀 saika 181〜184秒の照らし・?k1219shm=0 で前）：束でない一つの形の穴あき（絵＋alphaTest）の影の描き方（depth＋uv）は見本に無く、
      //   途中で初めて影を落とす幟・旗の布（MeshPhong の絵・alphaTest .5）のコマで組んでいた（この箱で 33〜66ms）。片面・両面の一つの形を同じ一枚に置く
      if (!/[?&]k1219shm=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '')) for (const side of [THREE.FrontSide, THREE.DoubleSide]) {
        const me = new THREE.Mesh(box, new THREE.MeshPhongMaterial({ map: tex, alphaTest: 0.5, side }));
        me.castShadow = true; me.receiveShadow = true; me.frustumCulled = false;
        group.add(me); shSamples.push(me);
      }
      shSamples.free = () => box.dispose();   // 材質と絵は捨てない（捨てると three が影の描き方も手放し、戦の中で組み直す）
    } catch (e) { /* 作れなければ戦の中で組む */ }
    if (renderer.shadowMap?.enabled) for (const im of hinstSh) { im.layers.set(0); group.add(im); shSamples.push(im); }
    const tDraw = performance.now();
    f18In(group.children);
    try { onTarget(() => renderer.render(battle.scene, camera)); } finally { f18Out(); }
    for (const bm of shSamples) { group.remove(bm); bm.dispose?.(); }
    shSamples.free?.();
    stats.drawMs = Math.round(performance.now() - tDraw);
    stats.rendered = group.children.length;
    stats.complete = stats.failed === 0;
    if (typeof window !== 'undefined' && window.__f12hwarm) window.__f12hwarm.keys = (renderer.info.programs || []).map((p) => p.cacheKey).filter((k) => k.includes('k809c'));   // 測り（12/12 F12）
    keepPrograms(renderer);
    stats.laterN = laterSamples.length + lateOnce.length;
    if (laterSamples.length || lateOnce.length) {
      // 残りの見本は戦の後ろで少しずつ組む。休みの間（resting）は二つずつ（布陣図の動きを止めない）、戦が動き出したら三コマに一つずつ。戦が替わったら捨てる
      const held = laterSamples.splice(0), once = lateOnce.splice(0);
      if (lateAll) held.reverse();   // 見回りの順は「最初に映らない物から」。後回しでは場に居る物を先に組む
      const par = !!renderer.extensions.get('KHR_parallel_shader_compile');
      // 束の見本（組むだけ・描かない）。main.js が始める前に組む（compile_wait.js compileHidden）。後ろの列にも残すが、組み済みなので軽い
      if (lateAll) stats.peek = () => [...once, ...held];   // K1360（k1360_prog.js）：列から抜かずに見る
      if (lateAll) stats.soon = () => [...once.splice(0), ...held.filter((o) => o.userData.k1360Soon)];
      stats.later = async (alive, resting) => {
        const t = performance.now();
        ranges.clear();
        // 見本の絵は一コマに一枚ずつ先に送る（描く時に数枚まとめて送ると止まる）
        const upload = async (batch) => { for (const o of batch) for (const m of [].concat(o.material || [])) for (const k2 in m) { const v = m[k2];
          if (!v || !v.isTexture || v.isRenderTargetTexture || !v.image || !v.image.width || renderer.properties.get(v).__webglTexture) continue;
          if (v.image.decode) await Promise.race([v.image.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
          if (!alive()) return false;
          try { renderer.initTexture(v); } catch (e) { /* 描く時に送る */ }
          await yieldFrame(); if (!alive()) return false; } return true; };
        // 束の見本は組むだけ（描かない）。並べて組めない端末は、戦が動いている間は間を長く空ける
        const gap = async () => { for (let f = resting() ? 1 : lateAll ? 12 : par ? 3 : 10; f > 0; f--) await yieldFrame(); };
        let f88First = false;
        const doOnce = async () => { const s = once.shift(); if (!s) return true;
          if (held.includes(s) && !await upload([s])) return false;
          try { const ps = onTarget(() => compileStandIns(renderer, [s], camera, battle.scene));
            // 並べて組めない端末は isReady がいつも「出来た」と返す。すぐ繋ぐと組み終わりまで止まる（根来・木津の 4秒で 50ms）ので、裏で組み終わる間を置いてから繋ぐ
            // 12/25 F88（?f88tkf=1・既定は前のまま）：開戦すぐは、その前に頼んだ描き方の組みの列がまだ長く、900ms 待っても getUniforms がその残りを待って一コマ 0.95〜1.38 秒止まった
            //   （e09 0.2 秒・k06 0.3 秒・一歩の外）。並べて組めない所では、初めの一つだけ戦の 3 秒（遊ぶ時計）を過ぎるまで待ってから繋ぐ（組む命令は同じ時・見本を描かないので絵は同じ）
            if (F88TKF && !F88NO.includes('d') && !par && !f88First) { f88First = true; for (const w0 = performance.now(); performance.now() - w0 < 900 || ((battle.t || 0) < 3 && performance.now() - w0 < 8000);) { await realFrame(); if (!alive()) return false; } }
            for (const w0 = performance.now(); !par && performance.now() - w0 < 900;) { await realFrame(); if (!alive()) return false; }
            for (let w = 0; w < 60 && [...ps].some((p) => !p.isReady()); w++) { await realFrame(); if (!alive()) return false; }
            for (const p of ps) p.getUniforms(); } catch (e) { /* 組めない見本は飛ばす */ }
          return true; };
        try {
          for (let k = 0; k < held.length || once.length;) {
            if (!alive()) break;
            // K1360：戦が動き出したら、残りは組むだけの列へ移す（compileBatch は見本一つごとに場面全体を一枚余分に描き、布陣図をすぐ閉じた時の戦が一割余り重くなっていた）
            if (lateAll && !resting()) while (k < held.length) once.push(held[k++]);
            if (lateAll) { if (!await doOnce()) break; if (k >= held.length) { await gap(); continue; } if (!await upload(held.slice(k, k + 2))) break; if (!resting()) continue; }   // 絵を送る間に戦が動き出していたら、ここで繋がず上の組むだけの列へ
            const n = resting() ? 2 : 1, batch = held.slice(k, k + n);
            group.add(...batch);
            try { if (!await compileBatch(batch, alive)) break; } catch (e) { if (!lateAll) throw e; stats.failed++; } finally { group.remove(...batch); battle.scene.remove(group); }
            for (const [g, range] of ranges) { if (range.instanceCount !== undefined) g.instanceCount = range.instanceCount; g.setDrawRange(range.start, range.count); }
            ranges.clear();
            k += n;
            await gap();
          }
          keepPrograms(renderer);
        } finally {
          for (const o of held) if (o.isInstancedMesh) { o.morphTexture = null; o.dispose(); }
          held.length = 0;
          target?.dispose(); target = null;
          freeOwn();
        }
        return Math.round(performance.now() - t);
      };
    }
    return stats;
  } finally {
    stats.after = renderer.info.programs?.length || 0;
    stats.created = (renderer.info.programs || []).filter(p => !before.has(p)).length;
    stats.materials = materials.size;
    // 透過や倒れの姿は必要になってから作るため、戦中の追加数は未計測。
    stats.expectedDuringBattle = null;
    battle.scene.remove(group);
    for (const [g, range] of ranges) {
      if (range.instanceCount !== undefined) g.instanceCount = range.instanceCount;
      g.setDrawRange(range.start, range.count);
    }
    for (const o of group.children) if (o.isInstancedMesh) { o.morphTexture = null; o.dispose(); }
    group.clear();
    for (const o of laterSamples) if (o.isInstancedMesh) { o.morphTexture = null; o.dispose(); }   // 途中で止めた時の残り
    if (!stats.later) { target?.dispose(); target = null; freeOwn(); }
  }
}
