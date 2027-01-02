// 人の処理：支度。外部向けの入口は humans.js。
import { humanLook, HUM, SRC, HSTAT, HUM_Q, preparationFrame, SKIN_MAX, shapesReady, qualityKeeper, borrowHuman, humanPool, humanBuilding, HEAD, isNamed, isSohei } from './humans_shared.js';
import { astcQHold, astcQStep } from './astc_rt.js';
import { _pv, _fr, nearFlagMat } from './humans_lifecycle.js';
import { preparationUnits, preStep } from './humans_crowd_geometry.js';
import { faceSteps, prefetchLook, showHuman, buildHuman } from './humans_runtime.js';
import { S, MEM_TIGHT } from './settings.js';
import { finishFaceCopies, headMats } from './humans_face_materials.js';
import * as THREE from 'three';
import { nearCrowdMat } from './humans_crowd.js';
import { bodyMaterial } from './humans_materials.js';   // 12/19 クラウドし：小袖・僧兵の体の描き方の見本
import { nearSurfaceMaterial } from './humans_near_surface.js';
import { DM, DOMARU, domaruMaterial, KB, KABUTO, kbBowlGeo, kbWarmBowls, F21BOWL, kabutoStyle, kabutoMat } from './humans_armor.js';
import { nearArmorParts } from './humans_dress.js';
import { lookParts, lookPartsLazy } from './units_look.js';
import { MHHAND, handGeo } from './humans_hands.js';
import { EYE_MH, MOUTH_MH } from './humans_face_geometry.js';
import { HR, HORSE } from './humans_horse_model.js';
import { proxyHorse } from './humans_horses.js';
import { TACK_GLOSS, TACK_MATTE, TACK_SILK, ROPE, ropeCord, makeRealHorse, dressHorse } from './humans_horse_tack.js';
import { gripPose, humans } from './humans_combat.js';
import { warmFace, warmFaceSteps } from './humans_face.js';
import { faceOf } from './units_flags.js';
import { GENERALS, SKIN_TONES } from './units_data.js';
import { driveHuman } from './humans_animate.js';
import { K705, k705Spec, k705Material, k705Want } from './k705_bushou.js';   // 12/17 クラウドせ：名のある将の具足の描き方の見本
import { B3, b3Material, b3MonMat, b3After } from './busho3d.js';
import { kaoWrap } from './k705_kao.js';
import { k718Face } from './k718_face.js';
import { MONC, k697Want, k697SWant, k697ZWant, k697ZKind } from './k697_body.js';
import { fireFillMaterial } from './world_common.js';   // 12/25 F41 ?f41pre：馬具の見本に照りを先に
// 12/17 07 UTC クラウドせ：近くの兵の背の指物の細かな布（nearFlagMat）の見本。?k1217nf=0 で前
const NFPREP = typeof location === 'undefined' || !/[?&]k1217nf=0(&|$)/.test(location.search);
// 12/18 00 UTC クラウドせ（重さ全戦共通・大河内 okawachi 1.1〜1.2秒 35〜50ms・9.6秒 36ms）：戦が指物の材質を写して替える所（大河内の紋の濃淡 okFlagMaterial など）では、
//   近い布（nearflag）の写しが元の材質への印（nearFlagBase）を失い、見本の選びで「もう近い布」として外され、その束（人の束 humanBatch の InstancedMesh）の描き方が
//   戦の中で初めて組まれていた。もう近い布の材質もそのまま見本に足す（?k1218nf=0 で前）
const NFPREP2 = typeof location === 'undefined' || !/[?&]k1218nf=0(&|$)/.test(location.search);
const K7PREP = typeof location === 'undefined' || !/[?&]k1217k7=0(&|$)/.test(location.search);
let _monGeo = null;
// 胸の紋（busho3d.js b3Mon）と同じ並びの四角（形・法線・UV・骨の番と重み）。描き方の鍵を同じにするための見本だけに使う
function monSampleGeo() {
  if (_monGeo) return _monGeo;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.1, 1, 0, 0.1, 1, 0, 0.1, 1.2, 0, -0.1, 1.2, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0.1, 1, 0.1, 0.9, 0, 0.9], 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(16).fill(0), 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  return (_monGeo = g);
}

const F41PRE_H = typeof location !== 'undefined' && /[?&]f41pre=1(&|$)/.test(location.search);   // 12/25 F41 ?f41pre：馬具の束の版の見本
const F21PRIME = typeof location !== 'undefined' && /[?&]f21prime=1(&|$)/.test(location.search);   // 12/12 F21：開戦の画面の人で骨の人の枠を支度で埋める（既定は切）
// 支度の札の間に一度に進める時間（ms）。一コマ（16.7ms）に収まる長さ。譲るたびに次のコマまで待つので、短すぎると待ちばかりになる（10/28 実機：3ms で顔と人の支度が 3 秒）
const PREP_SLICE = 12;
// 支度の札を見せている間に、カメラの近くの兵の形（部品・束ねた形）を前もって作る（指の端末用。材質と絵の下ごしらえはしない＝固まらない）。
//   開戦直後に近くの兵が次々と人になる時、一人ごとの形づくりが重いコマを作らないよう。ms を使い切るか、近い者が済んだら終わる
async function prefetchHumanShapes(rt, camera, ms = 600, current = () => true) {
  if (!HUM.on || !HUM.ready || !SRC || !rt?.army) return 0;
  const t0 = performance.now();
  _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  _fr.setFromProjectionMatrix(_pv);
  // 骨の支度と同じ総数まで。用意済みの人も枠に数え、残り全員の
  // 甲冑・束ねた形を先読みして携帯の支度の上限をすり抜けない。
  const units = Number.isFinite(rt.humanPreparationCap)
    ? preparationUnits(rt, camera).slice(0, Math.max(0, rt.humanPreparationCap))
    : rt.army.units;
  let n = 0, slice = performance.now();
  while (performance.now() - t0 < ms && current()) {
    const before = HSTAT.preSteps = (HSTAT.preSteps || 0);
    prefetchLook(units, camera.position.x, camera.position.z, (HUM_Q[S.quality] || HUM_Q.high).near);
    if (HSTAT.preSteps === before) break;   // 近い者は皆済んだ
    n++;
    // 札の動きと取り消しを止めないよう、時々画面へ戻す（一コマ 12ms まで進める。3ms ずつ譲ると、譲る待ちが支度の大半になっていた。10/28）
    if (performance.now() - slice >= PREP_SLICE) { await preparationFrame(); slice = performance.now(); }
  }
  return n;
}
// 読み込みの札を見せている間に、この戦で出る「見た目」を一人ずつ先に作って、絵の下ごしらえ（compileAsync）に含める
//   → 戦が始まって近くで本物の人に替わる時（updateHumans/useHuman）、同じ見た目の材質はもう作ってあるので、シェーダ作りの重いコマが立たない
//   姿（look）の組み合わせごとに一人だけ作る（具足の色・兜・母衣・面頬・本物の胴丸・僧兵・家紋）。次のコマで見えなければ自分で軽い形へ戻る（humansStep）
// この戦に出る見た目（姿の組み合わせ）を、重ならないよう一人ずつ選ぶ（最大 cap 人）
// 12/17 03 UTC クラウドし（重さ全戦共通・墨俣 21.5秒・35秒：近くへ来た人足（porter）の体 humbody-nt と小袖の体 k697ztse|kao1f の描き方が戦の中で組まれ一コマ 77ms）：
//   携帯は作る人の枠（SKIN_MAX）が小さく、近い順に姿の違う者から埋めると、数の少ない種（人足・僧兵・小袖・騎馬・名のある者）が枠に入らず、その描き方が支度で組まれなかった。
//   先に種ごとに一人ずつ選び、残りの枠を今まで通り姿の違いで埋める（作る人・形は開戦後に作る物と同じ・?k1217pk=0 で前）
//   まだ誰も人になっていない種は、全軍から近い順に四種まで一人ずつ作る（墨俣の人足は開戦の時 21m より遠く、近い者の枠に入らなかった）。名のある者は prebuildKeyMen が作る
const PK_KIND = typeof location === 'undefined' || !/[?&]k1217pk=0(&|$)/.test(location.search), PK_FAR = 4;
const PK_TRIM = typeof location === 'undefined' || !/[?&]k1218pt=0(&|$)/.test(location.search);
const NT_PREP = typeof location === 'undefined' || !/[?&]k1219nt=0(&|$)/.test(location.search);
const PK_KEEP = new WeakMap();   // 戦 → 支度で作った人の形と材質の写し（humanProgramSamples が見本に足して放す）
const pkKind = (u) => { const L = u.look; return u.type + '|' + (isSohei(L) ? 1 : 0) + '|' + (L.kosode ? 1 : 0) + '|' + (u.mounted ? 1 : 0) + '|' + (u.name ? 1 : 0) + '|' + (u.civ ? 1 : 0); };
function pickLooks(units, cap) {
  const seen = new Set(), picked = [];
  if (PK_KIND) { const kinds = new Set();
    for (const u of units) {
      if (picked.length >= cap) break;
      if (u.gone || u._shed || !u.mesh || u.type === 'dummy' || !u.look || u.human) continue;
      const L = u.look, kk = pkKind(u);
      if (kinds.has(kk)) continue;
      kinds.add(kk); seen.add(u.type + '|' + JSON.stringify(L)); picked.push(u);
    } }
  for (const u of units) {
    if (picked.length >= cap) break;
    if (u.gone || u._shed || !u.mesh || u.type === 'dummy' || !u.look || u.human) continue;
    const L = u.look;
    const sig = u.type + '|' + JSON.stringify(L);
    if (seen.has(sig) || picked.includes(u)) continue;
    seen.add(sig);
    picked.push(u);
  }
  return picked;
}
function warmOne(u) {
  if (u._shed || u.gone) return false;
  try {
    if (showHuman(u)) {
      // 見た目（材質）だけ先に作る：今の軽い形の見え方は変えない（作ってすぐ隠す。近ければ humansStep が改めて本物の人にする）
      u.human.root.visible = false;
      if (u.body) u.body.visible = true;
      if (u.legL) { u.legL.visible = true; u.legR.visible = true; }
      return true;
    }
  } catch (e) { /* 一人だけ失敗しても続ける */ }
  return false;
}
// 読み込みの札を見せている間に、この戦で出る見た目を一人ずつ先に作って compileAsync に含める（隊が実体化する時のシェーダ作りが重くならないよう）
//   一度に全部は作らない（重ならない姿だけを選んでも、混んだ機械では一つの compileAsync が長く掛かる事がある。少しずつに分けて、間に描ける所は描かせる）
function warmLooks(units, cap = 46) {
  if (!HUM.on || !HUM.ready) return 0;
  let made = 0;
  for (const u of pickLooks(units, cap)) if (warmOne(u)) made++;
  return made;
}
// 支度では指定した総数まで用意し、残りは開戦後に一人ずつ作る。
// K1360（12/26）：札・会話を読む間は、顔の絵の読み出しと圧縮（一枚 100ms 前後）を顔の絵描きと別のコマに分ける
async function primeHumans(rt, renderer, camera, cap = Infinity, chunk = 1, current = () => true) {
  if (!globalThis.__k1360H?.()) return primeHumans0(rt, renderer, camera, cap, chunk, current);
  astcQHold(true);
  try { const n = await primeHumans0(rt, renderer, camera, cap, chunk, current); while (astcQStep()) await preparationFrame(); return n; } finally { astcQHold(false); }
}
async function primeHumans0(rt, renderer, camera, cap, chunk, current) {
  if (rt.humansPrimed || !HUM.on || !HUM.ready || !current()) return 0;
  if (MEM_TIGHT) cap = Math.min(cap, SKIN_MAX);
  let prepared = 0;
  for (const u of rt.army.units) if (u.human) prepared++;
  let picked = pickLooks(preparationUnits(rt, camera), Math.max(0, cap - prepared));
  // 12/12 F21（?f21prime=1・既定は切）：開戦 0〜1 秒に骨の人の初作り（useHuman 一歩 15ms 前後）が十数歩続いていた。姿の組ごとの一人に加え、
  //   開戦の画面に近い順（preparationUnits の順＝本人と画面の近く）の人で、骨の人の枠（携帯 16）を支度の内に埋める。作る人・形は開戦後に作る物と同じで、作る時刻を前へ移すだけ
  if (F21PRIME) { const room = Math.max(0, cap - prepared - picked.length), have = new Set(picked); for (const u of preparationUnits(rt, camera)) { if (picked.length >= cap - prepared || !room) break; if (!have.has(u) && !u.human) { picked.push(u); have.add(u); } } }
  const rare = new Set();   // 携帯の枠が埋まっていても、作る時に使っていない人を一人返して作る（buildHuman の evictIdlePooled）
  if (PK_KIND) { const have = new Set(), P = rt.player?.u?.pos || camera.position, d2 = (u) => (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
    for (const u of rt.army.units) if (u.look && (u.human || picked.includes(u))) have.add(pkKind(u));
    const ok = (u) => !u.human && !u.gone && !u._shed && u.alive !== false && u.mesh && u.look && u.type !== 'dummy' && !u.isPlayer && !u.name;
    const rest = rt.army.units.filter((u) => ok(u) && !picked.includes(u)).sort((a, b) => d2(a) - d2(b));
    for (const u of rest) { if (rare.size >= PK_FAR) break; const k = pkKind(u); if (have.has(k)) continue; have.add(k); rare.add(u); if (!picked.includes(u)) picked.push(u); }
    HSTAT.pkFar = rare.size;
    // 12/18 00 UTC クラウドわ（重さ全戦共通・越前 echizen 10.5秒：門徒の小袖の足軽の体 k697ztse|kao1f の描き方が戦の中で組まれ一コマ 81ms）：
    //   携帯は近い者（同じ種の名のある足軽が八人など）で骨の人の枠（SKIN_MAX）が埋まり、枠の人は皆使われている（返せる人がいない）ので、
    //   珍しい種は buildHuman が null を返して一人も作られていなかった。珍しい種の分だけ、近い者のうち同じ種が二人以上いる者を後ろから外して枠を空ける
    //   （外した者は開戦後に今まで通り作る。同じ種の描き方は残る一人で支度に組まれる）。?k1218pt=0 で前
    if (PK_TRIM && MEM_TIGHT && rare.size) {
      let over = humanPool.size + humanBuilding.size + picked.filter((u) => !u.human && !qualityKeeper(u)).length - SKIN_MAX;
      if (over > 0) { const cnt = new Map(); for (const u of picked) { const k = pkKind(u); cnt.set(k, (cnt.get(k) || 0) + 1); }
        for (let i = picked.length - 1; i >= 0 && over > 0; i--) { const u = picked[i]; if (rare.has(u) || u.isPlayer || u.human || qualityKeeper(u)) continue;
          const k = pkKind(u); if (cnt.get(k) < 2) continue; cnt.set(k, cnt.get(k) - 1); picked.splice(i, 1); over--; HSTAT.pkTrim = (HSTAT.pkTrim || 0) + 1; } }
    } }
  let made = 0;
  for (const u of picked) {
    if (!current()) return made;
    const ts = performance.now();
    while (!shapesReady(u) && current()) {
      preStep(u, PREP_SLICE);
      await preparationFrame();
    }
    HSTAT.primeShapeMs = (HSTAT.primeShapeMs || 0) + performance.now() - ts;
    if (!current()) return made;
    if (globalThis.__k1360H?.()) { try { for (const _ of faceSteps(u)) { await preparationFrame(); if (!current()) return made; } } catch (e) { /* 着せる時に描く */ } while (astcQStep()) await preparationFrame(); }   // K1360
    // 骨の複製・着せ付け・動きの用意も、一コマ3msの区切りで進める。
    if (!u.human) {
      if (MEM_TIGHT && !qualityKeeper(u) && !rare.has(u) && borrowHuman(u)) continue;
      if (MEM_TIGHT && !qualityKeeper(u) && !rare.has(u) && humanPool.size + humanBuilding.size >= SKIN_MAX) continue;
      const task = u._humanBuild || buildHuman(u, u.look || {});
      u._humanBuild = task; u._humanBuildLook = u.look;
      let step;
      do {
        const began = performance.now();
        do { step = task.next(); } while (!step.done && performance.now() - began < PREP_SLICE);
        if (!step.done) await preparationFrame();
        if (!current()) { task.return(); u._humanBuild = null; u._humanBuildLook = null; return made; }
      } while (!step.done);
      u.human = step.value; u._humanBuild = null; u._humanBuildLook = null;
      if (!u.human) continue;
      u.mesh.add(u.human.root);
      // 遠くの人（珍しい種など）は、描き方の支度（battle_programs.js）の前に updateHumans が手放す。今の形と材質を写しで覚えておき、支度で見本にする（支度の後に放す）
      if (PK_KIND) { let keep = PK_KEEP.get(rt); if (!keep) PK_KEEP.set(rt, keep = []); u.human.root.traverse((o) => { if (o.material && o.isMesh) { const q = Object.create(o); q.material = o.material; q.geometry = o.geometry; q.children = []; keep.push(q); } }); }
    }
    if (warmOne(u)) made++;
    while (astcQStep()) await preparationFrame();   // 前倒しの時だけ溜まっている
    const tc = performance.now();
    await finishFaceCopies(current);
    HSTAT.primeCopyMs = (HSTAT.primeCopyMs || 0) + performance.now() - tc;
    await preparationFrame();
  }
  if (current()) { rt.humansPrimed = true; HUM.primed = true; }
  return made;
}
// K582（12/06 iMac k744-mure・1.11 重さ）：名のある将・騎馬の侍など一人ずつ専用の人（使い回しの池に入らない人）は、
//   primeHumans が姿の組ごとに一人しか作らないため、同じ姿の騎馬の侍や近くの将が開戦後 30〜40 秒に一人 100〜200ms ずつ作られていた（桶狭間 遊ぶ間に 15 人）。
//   読み込みの札の間に、本人から KEY_R m 内のその人たちを近い順に作っておく（作る人・形・距離は同じで、作る時刻を前へ移すだけ）。?k582pre=0 で前
const KEY_PRE = typeof location === 'undefined' || !/[?&]k582pre=0(&|$)/.test(location.search);
const KEY_R = 70, KEY_N = 12;
const KEY_FAR = typeof location === 'undefined' || !/[?&]k1215kf=0(&|$)/.test(location.search);
// 12/17 05 UTC クラウドさ（設楽原 shitaragahara 開戦の一〜七コマ）：遠い名のある将（真田信綱・佐々・前田・馬場・塙・内藤 245〜424m）が、四人の枠に入らず
//   開戦の一コマに一人ずつ骨の人へ作られていた。遠い将の枠を四人→十人に（時間の枠 700ms は同じ・?k1217kfn=0 で前）
const KEY_FAR_N = typeof location === 'undefined' || !/[?&]k1217kfn=0(&|$)/.test(location.search) ? 10 : 4;
// 12/19 F10（?f10kp=1 で入・既定は切・司令塔「戦の中の初めての描き方の作り」）：下の K7PREP の見本に、武将表に顔の無い名のある将の顔の鍵を足す
const F41K718 = new Map();   // 12/19 F41：顔のある将の見本の写しの材質（拵えごとに一つ）
const F10KP = typeof location !== 'undefined' && /[?&]f10kp=1(&|$)/.test(location.search);
const SB_PREP = typeof location === 'undefined' || !/[?&]k1217sb=0(&|$)/.test(location.search);
async function prebuildKeyMen(rt, ms = 1500, current = () => true) {
  if (!KEY_PRE || !HUM.on || !HUM.ready || !rt?.army || !current()) return 0;
  const P = rt.player?.u?.pos; if (!P) return 0;
  const t0 = performance.now();
  const d2 = (u) => (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
  const list = rt.army.units.filter((u) => !u.isPlayer && !u.human && !u.gone && u.alive && u.mesh && u.look && u.type !== 'dummy' && qualityKeeper(u) && d2(u) < KEY_R * KEY_R)
    .sort((a, b) => d2(a) - d2(b)).slice(0, KEY_N);
  // 12/15 クラウドわ（森部 開戦0秒 98ms）：KEY_R より遠い名のある将（森部の足立・神戸・日比野・長井 310〜380m）も、遠くの絵札を焼くため開戦の一〜三コマ目に
  //   骨の人へ作られ、その具足（k705|…|b3kao）・胸の家紋（b3mon）・前立（crest-black）の描き方が開戦後に組まれていた。遠い名のある将も近い順に四人まで、
  //   この支度で作る（作った人は下の warmOne で隠し、prepareBattlePrograms が描き方を組む。作る人・形は開戦で作る物と同じ）。?k1215kf=0 で前
  //   遠い将は近い将の後に、別の枠（携帯で 700ms まで）で作る
  const nNear = list.length;
  // 12/19 F41（?f41ff=1・山崎 t01 2秒 humbody-nt|fire-fill・k697z|kao0f|kb1204|fire-fill 94ms）：開戦の場面に立つ名のある者（羽柴秀吉・安国寺恵瓊ほか六人・戦の外＝gone・alive 偽で形は見える）が
  //   二秒で骨の人になり、その具足と体と小袖の描き方が戦の中で組まれていた。形の見える戦の外の名のある者も遠い将の列に入れる（近い順の後ろ・枠は同じ）
  const KF41 = typeof location !== 'undefined' && /[?&]f41ff=1(&|$)/.test(location.search);
  if (KEY_FAR) { const far = rt.army.units.filter((u) => !u.isPlayer && !u.human && (!u.gone && u.alive || KF41 && !u.dying && u.mesh?.visible) && u.mesh && u.look && u.name && u.type !== 'dummy' && qualityKeeper(u) && d2(u) >= KEY_R * KEY_R)
    .sort((a, b) => d2(a) - d2(b));
    // 12/17 05 UTC クラウドさ：南蛮具足など姿の違う将（設楽原 織田信長 455m・南蛮の近い面の描き方が開戦五コマ目に四つ組まれ 283ms）を、近い順より先に取る（?k1217kfn=0 で前）
    if (KEY_FAR_N > 4) { const sg = new Set(), first = []; for (const u of far) { const L = u.look, k = (L.nanban ? 'n' : '') + '|' + (L.kacchu || '') + '|' + (L.armor || ''); if (!sg.has(k)) { sg.add(k); first.push(u); } } far.sort((a, b) => (first.includes(a) ? 0 : 1) - (first.includes(b) ? 0 : 1) || (b.look.nanban ? 1 : 0) - (a.look.nanban ? 1 : 0)); }
    list.push(...far.slice(0, KEY_FAR_N)); }
  let made = 0, tFar = 0;
  for (let i = 0; i < list.length; i++) {
    const u = list[i];
    if (i === nNear) tFar = performance.now();
    if (!current()) break;
    if (i < nNear && performance.now() - t0 > ms) { i = nNear - 1; continue; }   // 近い将の枠が尽きたら遠い将へ
    if (i >= nNear && performance.now() - tFar > Math.min(700, ms)) break;
    while (!shapesReady(u) && current()) { preStep(u, PREP_SLICE); await preparationFrame(); }
    if (!current() || u.human) continue;
    const task = u._humanBuild || buildHuman(u, u.look || {});
    u._humanBuild = task; u._humanBuildLook = u.look;
    let step;
    do {
      const began = performance.now();
      do { step = task.next(); } while (!step.done && performance.now() - began < PREP_SLICE);
      if (!step.done) await preparationFrame();
      if (!current()) { task.return(); u._humanBuild = null; u._humanBuildLook = null; return made; }
    } while (!step.done);
    u.human = step.value; u._humanBuild = null; u._humanBuildLook = null;
    if (!u.human) continue;
    u.mesh.add(u.human.root);
    if (warmOne(u)) made++;
    else if (KF41 && u.gone && u.human) { u.human.root.visible = false; made++; }   // 戦の外の者は warmOne が見せないので、作った人をここで隠す（見せるのは humansStep の useHuman）
    await finishFaceCopies(current);
    await preparationFrame();
  }
  HSTAT.keyPre = made; HSTAT.keyPreMs = Math.round(performance.now() - t0);
  return made;
}
// 12/11 クラウド F41（稲葉山 120秒の山・全戦共通）：後から出る名のある将の作り置き（army_reserve.js の s.same）は、軽い形だけでなく骨の人の部品の形
//   （具足の胴・草摺・袖・兜・腕・脚＝一人 100ms 前後）も読み込みの札の間に作り、戦の間つかんでおく。携帯の形の置き場（32MB）は読み込みの終わりに満ちていて、
//   作っただけでは出る前に追い出されるが、つかんでいれば同じ鍵で拾い直される（LruMap の弱い参照）。形・姿は出る時に作る物と同じ。?apx nof41res で前
async function holdReserveShapes(rt, ms = 900, current = () => true) {
  const A = rt?.army, R = A?.reserve;
  if (!HUM.on || !HUM.ready || !SRC || !R || !A.reserveUnits?.length || !current()) return 0;
  const t0 = performance.now(), keep = R.shapes || (R.shapes = []);
  let n = 0;
  // 12/12 F41（F11 の照らし）：形作りの中の乱数（汚れ・むら）で戦の乱数の列を進めない。形を作る間だけ別の列に替え、画面へ譲る前に戻す
  let rx = 0x5f44; const rnd = () => ((rx = (Math.imul(rx, 1103515245) + 12345) >>> 0) / 4294967296);
  const quiet = (fn) => { const R0 = Math.random; Math.random = rnd; try { return fn(); } finally { Math.random = R0; } };
  for (const u of A.reserveUnits) {
    if (!u._resHold || !u.look) continue;
    if (!current() || performance.now() - t0 > ms) break;
    while (!shapesReady(u) && current()) { quiet(() => preStep(u, PREP_SLICE, keep)); await preparationFrame(); }
    // 兜の鉢（頭形・桃形・筋）の寄せた形は、その型を初めて着せる時に一度だけ作る（一つ 20〜40ms・e09 本庄繁長の骨の人作りの一歩に乗っていた）。同じ形を先に作る（覚えは今まで通り KB.bowls）
    try { const st = KABUTO.ready && KB.hiN && KB.loN ? quiet(() => kabutoStyle(bowlLook(u.look))) : null; if (st && st.bowl && !st.dragon) { quiet(() => { kbBowlGeo(KB.hiN, st.bowl); kbBowlGeo(KB.loN, st.bowl); }); await preparationFrame(); } } catch (e) { /* 作れなければ着せる時に作る */ }
    n++;
  }
  // 取り置いた馬（army_reserve.js reservedHorse）の遠い形（拵えごとに初めの一頭 25〜30ms）もここで当てておく。出る時は置くだけ
  if (HORSE.ready && HR.proxy) for (const arr of R.horse.values()) for (const h of arr) { if (!current()) break; if (h && !h.userData?.px) { try { quiet(() => proxyHorse(h)); } catch (e) { /* 出る時に当てる */ } await preparationFrame(); } }
  HSTAT.resHold = n; HSTAT.resHoldMs = Math.round(performance.now() - t0);
  return n;
}
// 12/12 F21（既定で入・?f21bowl=0 で前）：今いる兵と後から出る将の兜の鉢の型（頭形・桃形・筋兜など）を集め、支度の間に先に作る（humans_armor.js kbWarmBowls）。
//   名の無い武将（K753）は着せる時に筋兜になるので、その兵がいれば筋も。型を読む中で戦の乱数は引かない（kabutoStyle は乱数を使わない）
// 12/25 重さ⑬（改修18・設楽原 152秒の武田信豊の烏帽子形の鉢 26ms を戦の中で初めて作り、一コマ 57〜59ms）：段の途中で湧く名のある将は
//   支度の時に兵の中にも作り置きにもいないので、その鉢の型が先に作られない。下の「鉢の形ごとの近い面」（k1217）と同じ五つの型も支度で作る。
//   形・乱数の数は戦の中で作る時と同じ（kbWarmBowls）。?pb13bowl=0 で前
// 1/01 引っかかり係二：兜の型を読むだけなら形を作らない口（lookPartsLazy）で足りる（nearArmorParts は look を変えない）。?k0101lz=0 で前
const K0101LZ = !(typeof location !== 'undefined' && /[?&]k0101lz=0(&|$)/.test(location.search));
const bowlLook = (l) => (K0101LZ ? lookPartsLazy(humanLook(l)).look : nearArmorParts(lookParts(humanLook(l))).look) || {};
const PB13_BOWL = !(typeof location !== 'undefined' && /[?&]pb13bowl=0(&|$)/.test(location.search));
const LATE_BOWLS = ['zunari', 'momo', 'suji', 'eboshi', 'namazu'];
function warmBowls(rt) {
  const A = rt?.army;
  if (!F21BOWL || !A || !KABUTO.ready || !KB.hiN || !KB.loN) return 0;
  const kinds = new Set();
  for (const u of [...A.units, ...(A.reserveUnits || [])]) {
    if (!u || !u.look || u.alive === false) continue;
    try { const st = kabutoStyle(bowlLook(u.look)); if (st && st.bowl && !st.dragon) kinds.add(st.bowl); } catch (e) { /* 読めなければ着せる時に作る */ }
    if (u.type === 'busho' && !u.isPlayer) kinds.add('suji');
  }
  if (PB13_BOWL) for (const k of LATE_BOWLS) kinds.add(k);
  return kbWarmBowls([...kinds]);
}
// K1360：同じ物を、布陣図の間に型一つずつ・一コマずつ作る（戦が動き出したら止める）
async function warmBowlsLater(rt, current) {
  const A = rt?.army;
  if (!F21BOWL || !A || !KABUTO.ready || !KB.hiN || !KB.loN) return 0;
  const done = new Set(); let n = 0, slice = performance.now();
  for (const u of [...A.units, ...(A.reserveUnits || [])]) {
    if (!u || !u.look || u.alive === false) continue;
    const kinds = [];
    try { const st = kabutoStyle(bowlLook(u.look)); if (st && st.bowl && !st.dragon) kinds.push(st.bowl); } catch (e) { /* 読めなければ着せる時に作る */ }
    if (u.type === 'busho' && !u.isPlayer) kinds.push('suji');
    for (const k of kinds) if (!done.has(k)) { done.add(k); n += kbWarmBowls([k]); }
    if (performance.now() - slice >= PREP_SLICE) { await preparationFrame(); slice = performance.now(); if (!current()) break; }
  }
  if (PB13_BOWL) for (const k of LATE_BOWLS) {   // 型一つごとに画面へ譲る（戦が動き出したら止める）
    if (done.has(k)) continue;
    if (!current()) break;
    n += kbWarmBowls([k]); await preparationFrame();
  }
  return n;
}
// 戦の支度の間に、この戦で出る兵の顔（絵・材質・形・髪・目・口）を全部作っておく（10/24）。
//   戦の中で近づいた兵に顔を一枚ずつ描くと、一枚ごとに重いコマが立つ（稲生で計 3 秒余り）。
//   兵の顔は顔の型（12）×肌（SKIN_TONES と今いる兵の肌）×僧の有無で決まるので、後から出る兵（援軍）の分も含めて作れる。
//   名のある武将は今いる者と、後から出る武将（def.famous）の分を作る。
//   present=true：今いる兵の顔の組だけ（支度を短く。残りは開戦の札を読む間に作る。10/28）
//   nearR：本人から nearR m の内の名のある将と本人の顔だけ（支度が長い時も、すぐ目に入る将の顔は先に作る。K315 11/15）
const R45K697F = typeof location !== 'undefined' && (/[?&]r45k697face=1(&|$)/.test(location.search) || !/[?&]t2kioku=0(&|$)/.test(location.search));   // 12/29 K1794 kaito「普段にも入れて」：既定で入（?t2kioku=0 で前）
// 12/28 立身 4・5番（?r45k697face=1 の二段目）：まだ人になっていない兵（後詰・遠く）も、人になれば 3D の具足の形（顔は形の中）になるかを先に見る。
//   名のある将＝k705Want、名の無い足軽・侍＝k697Want・k697SWant（どれも副作用の無い判じだけ。小袖の k697ZWant は形が読めた後だけ見る＝読み込みを起こさない。読めていなければ顔を残す側）。
//   本能寺 開戦 45 秒で後詰の名の顔 8 枚 10.7MB・名の無い兵の顔 72 枚 24MB が一度も送られず JS に残っていた（_r45_facewho.mjs）。外れても scanFace が今の道で描く
export const r45k6 = (u, L) => u.human ? !!(u.human.k697 && !u.human.parts?.face) : !!(L && !L.hero && (k705Want(u, L) || k697Want(u, L) || k697SWant(u, L) || L.kosode && k697ZKind(u, L).ready && k697ZWant(u, L)));   // 小袖の体は読めた後だけ見る（読み込みを起こさない）
// ?r45crowdface=1（12/28 立身 4・5番・1.14 有岡・本能寺の signal 9・既定は切）：兵の顔の絵（c 型|肌|僧・各 0.33MB）を 12 型×全部の肌で先に作らず、
//   今いる兵と後詰のうち 3D の形（k697・顔は形の中）にならない兵の顔の組だけ作る（有岡 開戦 5 秒：k697 にならない名の無い兵は 4 人・肌 3）。
//   後から出る兵で足りない顔は scanFace が今の道（一コマ一枚・人を作らなかったコマだけ）で描く。形がまだ読めていない時は k697 にならない見込みとして作る
const R45CF = typeof location !== 'undefined' && (/[?&]r45crowdface=1(&|$)/.test(location.search) || !/[?&]t2kioku=0(&|$)/.test(location.search));   // 12/29 K1794 kaito「普段にも入れて」：既定で入（?t2kioku=0 で前）
const r45k697 = (u, L) => { try { const HL = humanLook(L); return !!(k697Want(u, HL) || k697SWant(u, HL)); } catch (e) { return false; } };
function faceJobs(rt, present = false, nearR = 0) {
  const jobs = new Map();
  const P = rt.player?.u?.pos;
  const add = (key, L, full) => { if (!jobs.has(key)) jobs.set(key, [key, L, full]); };
  const skins = new Set(R45K697F ? [] : SKIN_TONES), monks = new Set([false]), unitKeys = new Set();
  // 後から出る名のある武将の作り置き（army_reserve.js）の顔も、今いる者と同じく作る
  for (const u of [...rt.army.units, ...(rt.army.reserveUnits || [])]) {
    const L = u.look;
    if (!L || u.type === 'dummy') continue;
    const named = isNamed(L);
    if (named) unitKeys.add(L.face);
    if (R45K697F && (L.hero ? u.human && u.human.k697 && !u.human.parts?.face : r45k6(u, L))) continue;   // 名の無い兵も：形の中に顔がある兵の肌・型は積まない   // ?r45k697face=1：3D の具足の形（k697）で人になった将は顔の絵を使わない（k1326_mem.js が手放す。描き直しの輪を作らない）
    if (nearR) { if (L.hero) add('player', L, true); else if (named && P && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < nearR) add(L.face, L, true); continue; }
    if (L.hero) add('player', L, true);
    else if (named) add(L.face, L, true);
    else if (L.officer) add(L.face, L, false);
    if (!named && !L.hero) { skins.add(L.skin || 0); monks.add(!!L.monk); }
    if ((present || R45CF) && !named && !L.hero && !(R45CF && r45k697(u, L))) add('c' + (((L.nearFace ?? L.face) | 0) % 12) + '|' + (L.skin || 0) + (L.monk ? '|m' : ''), { face: ((L.nearFace ?? L.face) | 0) % 12, skin: L.skin || 0, monk: !!L.monk, hat: 'jingasa' }, false);
  }
  if (nearR) return [...jobs.values()];
  for (const e of rt.def?.famous || []) {
    const nm = String(e.name || '').replace(/^.* /, ''), gen = GENERALS[nm];
    // 12/29 立身 4・5番（?r45k697face=1 の三段目）：上の輪で k697 として飛ばした将を、ここで def.famous から積み直していた（本能寺 開戦 45 秒・森坊丸ら 5 将の頭の形 2.2MB と顔の絵が未送のまま・道具 _r45_headgeo.mjs）。
    //   今いる者・後詰にいる将は上の輪の判じに任せ、ここでは積まない
    if (R45K697F && unitKeys.has('g:' + nm)) continue;
    if (gen && gen.face) add('g:' + nm, { face: 'g:' + nm, skin: gen.skin || SKIN_TONES[0], hat: gen.hat || 'kabuto_b' }, true);
  }
  if (!present && !R45CF) for (const m of monks) for (const s of skins) for (let n = 0; n < 12; n++)
    add('c' + n + '|' + s + (m ? '|m' : ''), { face: n, skin: s, monk: m, hat: 'jingasa' }, false);
  return [...jobs.values()];
}
// 12/27 クラウド F73（?f73face=1・既定は切）：戦の中の顔の作り置き（main.js warmLater の warmBattleFaces）は、前倒しの間でないと一つの顔の一つの形
//   （絵の描き＝drawImage・fill と ASTC の変え）を一続きで作り、iPhone 874 CPU 4 倍遅くで開戦の二秒に drawImage 400ms 余り・ASTC の readLevels 180ms が主の糸を止めていた
//   （d07 三方ヶ原・d15 天目山）。戦の中でも前倒しと同じく一段ずつ譲り、絵の圧縮も一コマ一枚ずつにする（作る顔と絵は同じ）
const F73FACE = typeof location !== 'undefined' && /[?&]f73face=[123](&|$)/.test(location.search);
const faceStepOn = () => F73FACE || !!globalThis.__k1360H?.();
async function warmBattleFaces(...a) {
  if (!faceStepOn()) return warmBattleFaces0(...a);
  astcQHold(true);   // K1360：前倒しの間は、絵の圧縮も一コマ一枚ずつ
  try { const n = await warmBattleFaces0(...a); while (astcQStep()) await preparationFrame(); return n; } finally { astcQHold(false); }
}
async function warmBattleFaces0(rt, current = () => true, present = false, nearR = 0) {
  if (!HUM.on || !HUM.ready || !HEAD || !rt?.army) return 0;
  let n = 0, slice = performance.now();
  for (const [key, L, full] of faceJobs(rt, present, nearR)) {
    if (!current()) break;
    if (headMats.has(key)) continue;
    // 11/29 K626：一つの顔の三つの形（絵の描き・ASTC の変え）を一続きで作ると iPhone で一コマ数百 ms 止まった（稲葉山の支度）。形ごとに譲る
    const F = faceOf(L), nv = full ? 1 : 3;
    let ok = true;
    for (let v = 0; v < nv && ok; v++) {
      if (faceStepOn()) { try { for (const _ of warmFaceSteps(key, L, F, full, v)) { await preparationFrame(); if (!current()) return n; } } catch (e) { /* 下で作る */ } while (astcQStep()) await preparationFrame(); }   // K1360：札・会話を読む間は絵の描きも区切る
      const tw = performance.now();
      try { warmFace(key, L, F, full, v, v + 1); } catch (e) { ok = false; /* 一つ作れなくても続ける（戦の中で作り直す） */ }
      HSTAT.faceWarmMs = (HSTAT.faceWarmMs || 0) + performance.now() - tw;
      if (performance.now() - slice >= PREP_SLICE) { await preparationFrame(); slice = performance.now(); if (!current()) break; }
    }
    if (ok) n++;
  }
  const tc = performance.now();
  await finishFaceCopies(current);
  HSTAT.faceCopyMs = (HSTAT.faceCopyMs || 0) + performance.now() - tc;
  return n;
}
// 隠れた材質と、支度で作った馬も本番と同じ属性の形で渡す。
function humanProgramSamples(rt) {
  const samples = [];
  const body = rt.army.units.find(u => u.human)?.human?.body;
  if (body) {
    const add = (geo, material, skinned = true) => {
      if (!geo || !material) return;
      const m = skinned ? body.clone(false) : new THREE.Mesh();
      m.geometry = geo; m.updateMorphTargets(); m.material = material; m.receiveShadow = true;
      samples.push(m);
    };
    // 12/19 15 UTC クラウドし（重さ全戦共通・有岡 arioka 141.2秒 humbody-nt|fire-fill 58ms）：小袖・僧兵の姿（look.sohei）の体は胴と腕を描かない別の描き方（humbody-nt）で、
    //   開戦の時に場に居ない（途中で出る町の衆・牢から出た官兵衛など）と、初めて近くへ来たコマで組まれていた。描き方の鍵は色によらず一つなので、見本を一つ足す
    //   （既に場に居る戦では同じ描き方で数は増えない）。?k1219nt=0 で前
    if (NT_PREP) add(body.geometry, bodyMaterial({ sohei: 1, tier: 0 }));
    for (let v = 0; v < 4; v++) {
      add(body.geometry, nearCrowdMat(v));
      if (DM && DOMARU.ready) for (const nh of [false, true, 'helm']) add(DM.hi, domaruMaterial({}, nh, v));
    }
    // 一般兵用も支度中に作り、開戦後の最初の描画で処理を組み立てない。
    if (DM && DOMARU.ready) add(DM.loanMid, domaruMaterial({}, true, 0, false));
    for (const m of headMats.values()) add(HEAD.geo, m, false);
    if (MHHAND) for (const m of MHHAND.mats.values()) add(handGeo(), m);
    // 目・歯（mheye・mhteeth）は戦中に初めて描かれる事が多い。見本に入れて支度で作る（10/20）
    if (EYE_MH.mat && EYE_MH.geos.size) add(EYE_MH.geos.values().next().value, EYE_MH.mat, false);
    // 名のある将の顔と目は近い面の写し（humans_near_surface.js）で描く。開戦で初めて組まないよう、その描き方も作る（11/17 K365 本能寺）
    const hm0 = headMats.values().next().value;
    if (hm0) add(HEAD.geo, nearSurfaceMaterial(hm0, 'face'), false);
    // 12/19 06 UTC クラウドさ（越前一向 echizen_ikko 127.8秒 scanhead|near-surface-1|face|fire-fill 77ms・この箱）：顔の材質は粗さの絵（roughnessMap）の有る物と無い物があり、
    //   見本は最初の一つ（無い方）だけで、有る方の顔が近くへ来たコマで近い面の描き方が組まれていた→粗さの絵の有無が hm0 と違う顔も一つ足す（?k1219fr=0 で前）
    if (hm0 && !(typeof location !== 'undefined' && /[?&]k1219fr=0(&|$)/.test(location.search))) {
      const hm1 = [...headMats.values()].find((m) => !!m.roughnessMap !== !!hm0.roughnessMap);
      if (hm1) add(HEAD.geo, nearSurfaceMaterial(hm1, 'face'), false);
    }
    if (EYE_MH.mat && EYE_MH.geos.size) add(EYE_MH.geos.values().next().value, nearSurfaceMaterial(EYE_MH.mat, 'eye'), false);
    if (MOUTH_MH.teethM && MOUTH_MH.geos.size) add(MOUTH_MH.geos.values().next().value, MOUTH_MH.teethM, false);
    // 11/19 クラウド k365-cloud-03（K374 の固まり）：近くへ来た兵の兜・胴は細かい材質（surfaceFine）の近い面の写しに替わり、その時に初めて描き方を組んでいた
    //   （手取川 30秒・90秒：kabuto2|zunari_s|near-surface-1・domaru-nh-detail|near-surface-1）。いる兵の兜・胴と一般兵の胴の写しも見本に入れて支度で作る
    const seen = new Set();
    for (const u of rt.army.units) {
      const parts = u.human?.parts;
      if (!parts) continue;
      // 12/17 02 UTC クラウドさ（関ヶ原 k06 31.3秒 kabuto2|eboshi|near-surface-1|kabuto 11〜23ms）：既に人の姿の兵は細かい材質（surfaceFine）の近い面だけを組んでいたが、
      //   遠い形から近くへ来た細かくない兵（humans_runtime.js detailed 偽）は並の材質（surfaceBase）の近い面へ替わり、その描き方が戦の中で組まれていた→並の方も見本に入れる（?k1217sb=0 で前）
      for (const [part, kind] of [[parts.kabuto, 'kabuto'], [parts.domaru, 'domaru']]) for (const fine of SB_PREP ? [part?.userData?.surfaceFine, part?.userData?.surfaceBase] : [part?.userData?.surfaceFine]) {
        if (!fine || seen.has(fine)) continue;
        seen.add(fine);
        const m = part.clone(false); m.material = nearSurfaceMaterial(fine, kind); m.receiveShadow = true; samples.push(m);
      }
      if (parts.armor && !seen.has('armor')) {
        seen.add('armor');
        for (let v = 0; v < 4; v++) { const m = parts.armor.clone(false); m.material = nearSurfaceMaterial(nearCrowdMat(v)); m.receiveShadow = true; samples.push(m); }
      }
      if (seen.size > (SB_PREP ? 80 : 40)) break;
    }
    // 12/17 06 UTC クラウドせ（重さ全戦共通・設楽原 開戦の二コマ目 野々村正成 k705・k705b3mon）：名のある将の具足の体（k705_bushou.js k705Material＝k705j4／k7054）・
    //   武将の3D（busho3d.js b3Material＝busho3d）・胸の紋（b3mon）の描き方は、支度で骨の人になった将が居る時だけ組まれ、居ない時（携帯の枠・支度の揺れ）は
    //   開戦の後に初めて骨の人になった将を描くコマで組まれていた。鍵は人によらず四つだけなので、この戦の名のある将の拵えで一つずつ見本に足す（?k1217k7=0 で前）
    if (K7PREP && K705.ready && K705.lod && K705.lodN) {
      // 12/19 F41（?f41ff=1・全200戦の数え：山崎 2秒 k705|k718b|kao0f|b3kao|fire-fill ほか 1458ms）：開戦の時に場にいる名のある者が伝令などの侍だけの戦は、その拵えの見本では
      //   後から出る大将の具足の鍵に当たらなかった。作り置きの大将（army_reserve.js の reserveUnits）と場の大将（busho）を先に見る（いなければ前の通り）
      const F41FFH = typeof location !== 'undefined' && /[?&]f41ff=1(&|$)/.test(location.search);
      //   前の拵え（場の最初の名のある者）は置き換えずに残し、大将の拵えを足す（12/19 の全戦の取り直しで、置き換えた長篠城が前に当たっていた鍵を外して悪くなった）
      const u = rt.army.units.find((x) => x.name && x.look && !x.isPlayer);
      const u2 = F41FFH ? [...rt.army.units, ...(rt.army.reserveUnits || [])].find((x) => x.type === 'busho' && x.name && x.look && !x.isPlayer && x !== u) : null;
      let sp = null; try { sp = u && k705Spec(u.look); } catch (e) { sp = null; }
      for (const s0 of [sp, (() => { try { return u2 && k705Spec(u2.look); } catch (e) { return null; } })()]) if (s0) for (const hao of [true, false]) { try { add((hao ? K705.lod : K705.lodN)[0], k705Material({ ...s0, haori: hao ? (s0.haori || 0x3a3028) : 0 })); } catch (e) { /* 組めなければ戦の中で */ } }
      if (sp && B3.ready && B3.lod) { try { add(B3.lod[0], b3Material(sp)); } catch (e) { /* 同じ */ } }
      // 12/19 F10（?f10kp=1・野田福島 1.3秒 根来）：武将表に顔の無い名のある将（k718 の顔を通らない）が武将の3D を着ると、体の材質に顔（kaoWrap）と
      //   武将の顔の色み（busho3d.js b3After の b3kao）が重なった鍵 k7054|kao0f|b3kao になり、布陣で足す備の大将（開戦後に立つ）で戦の中に初めて組まれていた。
      //   同じ二つの包みを、写しの材質（元の材質・顔の控えは触らない）の見本に掛けて支度で組む
      if (F10KP && sp) for (const hao of [true, false]) {
        try {
          const base = k705Material({ ...sp, haori: hao ? (sp.haori || 0x3a3028) : 0 }), c = base.clone();
          c.onBeforeCompile = base.onBeforeCompile; c.customProgramCacheKey = base.customProgramCacheKey; c.userData = { ...base.userData };
          const m = body.clone(false); m.geometry = (hao ? K705.lod : K705.lodN)[0]; m.updateMorphTargets(); m.material = c; m.receiveShadow = true;
          if (kaoWrap(m, 0, false)) { if (B3.ready && !m.material.userData?.k718U) b3After({ parts: { k705: m } }); samples.push(m); }
        } catch (e) { /* 組めなければ戦の中で */ }
      }
      if (MONC.tex) { try { add(monSampleGeo(), b3MonMat(0)); } catch (e) { /* 同じ */ } }
      // 12/19 F41（?f41ff=1・山崎 t01 2秒 k705|k718b|kao0f|b3kao|fire-fill 196ms）：武将表に顔のある将（k718_face.js）が開戦の後に骨の人になると、
      //   具足の体の材質に名の顔（k718）・顔の包み（kaoWrap）・武将の顔の色み（b3After の b3kao）が重なった鍵になり、その描き方が戦の中で初めて組まれていた。
      //   この戦の顔のある将の拵えで同じ三つを写しの材質に掛けた見本を足す（写しは拵えごとに一つを戦をまたいで使い回す・元の材質は触らない。照りは battle_programs.js の人の見本の写しで足る）
      if (F41FFH) {
        const g = [...rt.army.units, ...(rt.army.reserveUnits || [])].find((x) => x.name && x.look && !x.isPlayer && typeof x.look.face === 'string' && x.look.face.startsWith('g:'));
        let gs = null; try { gs = g && k705Spec(g.look); } catch (e) { gs = null; }
        if (gs) try {
          const hao = !!gs.haori, base = k705Material(gs), ck = base.uuid;
          let c = F41K718.get(ck); if (!c) { c = base.clone(); c.onBeforeCompile = base.onBeforeCompile; c.customProgramCacheKey = base.customProgramCacheKey; c.userData = { ...base.userData }; F41K718.set(ck, c); }
          const hb = rt.army.units.find((x) => x.human?.bones)?.human?.bones, bones = hb && K705.names.map((n) => hb[n]);
          if (!bones || bones.some((b) => !b)) throw 0;   // 顔の場所（k718_face.js landmarks）は具足の形の骨の並びで探すので、骨は K705 の並びで結ぶ
          const m = new THREE.SkinnedMesh((hao ? K705.lod : K705.lodN)[0], c); m.name = 'k705'; m.bind(new THREE.Skeleton(bones), K705.bind); m.receiveShadow = true;
          const grp = new THREE.Group(); grp.add(m);
          if (k718Face({ model: grp }, g.look) && kaoWrap(m, 0, false)) { if (B3.ready) b3After({ parts: { k705: m } }); grp.remove(m); samples.push(m); }
        } catch (e) { /* 組めなければ戦の中で */ }
      }
    }
    // 12/17 07 UTC クラウドせ（重さ全戦共通・金ヶ崎 kanegasaki 2.1〜9.6秒）：近くへ来た兵の背の指物は細かな布（humans_lifecycle.js nearFlagMat＝nearflag）に替わり、
    //   その描き方（一枚・人の束 humanBatch・川の濡れ waterLevel の有無）が、支度の時にカメラの近くに居なかった家・旗の色の指物では戦の中で初めて組まれていた
    //   （この箱で 2.1秒 8.4秒・2.2秒 77ms・2.3秒 57ms・3.5秒 40ms・9.6秒 23ms）。この戦の兵の指物の材質を鍵ごとに一つずつ（十二まで）細かな布にして見本に足す（?k1217nf=0 で前）
    if (NFPREP) {
      const keys = new Set();
      for (const u of rt.army.units) {
        if (keys.size >= 12) break;
        const f = u.flag; let m0 = f && f.isMesh && f.material;
        if (!m0 || Array.isArray(m0) || !m0.userData || m0.userData.faded || m0.userData.muddy) continue;
        if (m0.nearFlagBase) m0 = m0.nearFlagBase;
        let m; try { m = NFPREP2 && m0.userData.nearFlag ? m0 : nearFlagMat(m0); } catch (e) { continue; }
        if (!m || (m === m0 && !(NFPREP2 && m0.userData.nearFlag))) continue;
        const k = m.customProgramCacheKey() + '|' + !!m.map + '|' + !!m.transparent + '|' + m.side;
        if (keys.has(k)) continue;
        keys.add(k);
        add(f.geometry, m, false);
      }
    }
    // 11/19 K374 クラウド12：まだ人の姿になっていない兵も、近づけば胴の色違い（黒漆・桶側・毛引・板の胴など）の近い面で組まれていた
    //   （手取川 0.5秒 domaru-nh-crowd-黒・domaru-nh-detail-kb-黒）。dressDomaru と同じ選び方で、この戦の兵の胴の描き方を鍵ごとに一つずつ（十二まで）作る
    if (DM && DOMARU.ready) {
      const keys = new Set(); let made = 0;
      for (const u of rt.army.units) {
        if (made >= 12) break;
        const L0 = u.look;
        if (!L0 || u.isPlayer || u.human) continue;
        const detailed = qualityKeeper(u) || !!u.name;
        const okeLook = (L0.tier || 0) === 0 && !L0.kacchu && !L0.nanban && L0.doStyle !== 'sugake' && !u.name && L0.face !== 'player';
        const lk = okeLook && L0.loanWorn ? { ...L0, okeVar: ((L0.vi || 0) % 6 + 6) % 6 } : L0;
        let base; try { base = domaruMaterial(lk, true, 0, detailed); } catch (e) { continue; }
        const k = base.customProgramCacheKey();
        if (keys.has(k)) continue;
        keys.add(k); made++;
        const geo = detailed ? DM.hi : DM.loanMid;
        add(geo, base); add(geo, nearSurfaceMaterial(base, 'domaru'));
      }
    }
    // 兜も同じく：写真の兜（頭形・筋兜・ほか）と、この戦の兵の兜の作り（kabutoStyle）ごとの近い面（手取川 0.5〜2.5秒 kabuto2|zunari_s・kabuto-finish4・tripo の兜）
    if (KB) {
      // 近い面の兜は一つずつ描くだけ（束・倒れの版は要らない）。battle_programs.js へ prepPlain で知らせ、余計な描き方を組まない
      const addPlain = (geo, mat) => { const n = samples.length; add(geo, mat, false); if (samples.length > n) samples[n].userData.prepPlain = true; };
      for (const P of [KB.tsg, KB.lupa, KB.rodin, KB.hoshi]) if (P?.geo && P.mat) addPlain(P.geo, nearSurfaceMaterial(P.mat, 'kabuto'));
      if (KB.hiN) {
        const keys = new Set(); let made = 0;
        for (const u of rt.army.units) {
          if (made >= 12) break;
          if (!u.look || u.isPlayer || u.human) continue;
          // 細かい兜（kabuto-finish4）と並の兜（kabuto2：信貴山・手取川で近い面に替わっていた）の両方
          let st; try { st = kabutoStyle(u.look); } catch (e) { continue; }
          for (const fineOn of [true, false]) {
            let m; try { m = kabutoMat(st, !!(st.mon && KB.fuki?.[0] && KB.fuki?.[1]), fineOn); } catch (e) { continue; }
            const k = m.customProgramCacheKey();
            if (keys.has(k)) continue;
            keys.add(k); made++;
            addPlain(KB.hiN, nearSurfaceMaterial(m, 'kabuto'));
          }
        }
        // 12/19 F41（?f41ff=1・iPhone 開戦30秒の全戦の数え：小谷 0秒 116ms・姉川 24.7秒 47ms kabuto-finish4|sabiS|kuro|momo|near-surface-1|kabuto|fire-fill）：上の見回りは十二で打ち切り、
        //   既に人の者と作り置き（reserveUnits）を見ないので、細かい兜の錆・漆・鉢の組み合わせの近い面が戦の中で組まれていた。残りの者と作り置きも鍵ごとに見る（合わせて 40 鍵まで）
        if (typeof location !== 'undefined' && /[?&]f41ff=1(&|$)/.test(location.search)) for (const u of [...rt.army.units, ...(rt.army.reserveUnits || [])]) {
          if (keys.size >= 40) break;
          if (!u.look || u.isPlayer) continue;
          let st; try { st = kabutoStyle(u.look); } catch (e) { continue; }
          for (const fineOn of [true, false]) {
            let m; try { m = kabutoMat(st, !!(st.mon && KB.fuki?.[0] && KB.fuki?.[1]), fineOn); } catch (e) { continue; }
            const k = m.customProgramCacheKey();
            if (keys.has(k)) continue;
            keys.add(k); addPlain(KB.hiN, nearSurfaceMaterial(m, 'kabuto'));
          }
        }
        // 12/17 02 UTC クラウドさ（関ヶ原 k06 31.3秒 寺沢広高 kabuto2|eboshi|near-surface-1 11〜23ms）：段の途中で湧く名のある将（布陣の表・後詰）は支度の時に兵の中に居ないので、
        //   その鉢の形（烏帽子形など）の並の兜の近い面が戦の中で組まれていた。描き方を分けるのは鉢の形（bw）だけなので、鉢の形ごとに並の兜の近い面を一つずつ足す（?k1217sb=0 で前）
        const st0 = SB_PREP && rt.army.units.map((u) => { try { return u.look && !u.isPlayer && kabutoStyle(u.look); } catch (e) { return null; } }).find(Boolean);
        // 12/17 07 UTC クラウドし（桶狭間 okehazama 開戦0.4秒 kabuto2|near-surface-1|kabuto|fire-fill・Phong の並の兜・この箱 12〜19ms）：鉢の形の無い兜（bowl 空＝鍵に鉢の名が付かない）が
        //   上の五つに入らず、近くへ来た兵の兜の近い面が戦の中で組まれていた→鉢の形の無い物も一つ足す（?k1217kb0=0 で前）
        const KB0 = !(typeof location !== 'undefined' && /[?&]k1217kb0=0(&|$)/.test(location.search));
        if (st0) for (const bowl of KB0 ? ['', 'zunari', 'momo', 'suji', 'eboshi', 'namazu'] : ['zunari', 'momo', 'suji', 'eboshi', 'namazu']) {
          let m; try { m = kabutoMat({ ...st0, bowl, kbLace: false, sakakibaraLace: false }, false, false); } catch (e) { continue; }
          const k = m.customProgramCacheKey();
          if (keys.has(k)) continue;
          keys.add(k);
          addPlain(KB.hiN, nearSurfaceMaterial(m, 'kabuto'));
        }
      }
    }
  }
  // 12/17 15 UTC クラウドわ（重さ全戦共通・野田福島 nodafukushima 開戦0秒 662〜715ms）：def.noHorse の戦でも名のある将は馬に乗る（K358 namedHorse）。
  //   noHorse だけを見て馬と馬具（horsebody9m・horsehair9・tack2g・tack2m・tacksilk の一つと束）の見本を省き、序の後に本陣の信長・前田の馬が映った一コマで十五ほど組まれていた。
  //   騎馬の兵が居る時は noHorse でも見本を入れる（?k1217nh=0 で前）
  const noH = !!rt.def?.noHorse && ((typeof location !== 'undefined' && /[?&]k1217nh=0(&|$)/.test(location.search)) || !rt.army.units.some((u) => u.mounted || u.horse));
  // 骨の入った馬がまだ一頭も無い（初めての戦は馬の作り置きを省く）時は、一頭だけ作って置き場へ入れ、その描き方を組む（戦の中で使い回す）
  if (HR && HORSE.ready && !noH && !HR.pool.length) { try { HR.pool.push(makeRealHorse()); } catch (e) { /* 作れなければ戦の中で作る */ } }
  // 12/16 23 UTC クラウドせ（重さ全戦共通・岩石城 t07_ganjaku 44〜56秒）：開戦の時にカメラの近くに馬が居ない戦（primeHorses が一頭も着せない）は、置き場の馬が
  //   着せる前の素の材質のままで見本になり、近づいた騎馬の骨入りの馬の本物の材質（horsebody9m・horsehair9 の照り付き）と本物の鞍（sock の束）の描き方が戦の中で初めて組まれていた
  //   （この箱で一つ 50〜162ms・三つ四つ続く）。まだ着せていない置き場の馬は、この戦の騎馬の拵えを一つ着せてから見本にする（描き方の鍵は毛色によらず同じ）。?k1216hd=0 で前
  if (HR && !noH && !(typeof location !== 'undefined' && /[?&]k1216hd=0(&|$)/.test(location.search))) {
    const u = rt.army.units.find((x) => x.mounted && x.horse?.userData?.style) || (rt.player?.horse?.userData?.style ? { horse: rt.player.horse } : null);
    if (u) for (const horse of HR.pool) if (!horse.style) { try { dressHorse(horse, u.horse.userData.style); } catch (e) { /* 着せられなければ前の通り */ } }
  }
  // 12/17 クラウドし：支度で作った人（珍しい種など・primeHumans）は、遠くに居ると描き方の支度の前に手放される。作った時の形と材質の写しを見本に足す
  { const keep = PK_KEEP.get(rt); if (keep) { samples.push(...keep); PK_KEEP.delete(rt); } }
  if (HR && !noH) for (const horse of HR.pool) samples.push(horse.holder, horse.extra);
  // 馬具（漆・革・絹：tack2g・tack2m・tacksilk）は乗り手が付いた馬にだけ出るので、見本にも入れる
  if (HR && !noH) for (const m of [TACK_GLOSS, TACK_MATTE, TACK_SILK]) { const o = new THREE.Mesh(ROPE, m); o.receiveShadow = true; samples.push(o); }
  // 12/25 F41（?f41pre=1・既定は切）：馬具は人の束（army_human_batch.js・unitBatch の InstancedMesh）でも描かれ、その束は影を受けない（receiveShadow 無し）。
  //   見本は影を受ける一枚の版だけで、束の版の鍵がずれて開戦一コマ目に三つ組まれていた（k06 0.13 秒 tack2g 526・tack2m 490・tacksilk 323ms）。影を受けない束の版も見本に
  //   火の照りのある戦（world.fireFill）は、開戦のコマで場の巡回（world_fire.js updateFireMaterials）が馬具の材質（共有）へ照りを足すので、見本の前に同じ照りを足す（昼は強さ 0＝絵は同じ）
  if (F41PRE_H && HR && !noH && rt.world?.fireFill) for (const m of [TACK_GLOSS, TACK_MATTE, TACK_SILK]) fireFillMaterial(m);
  if (F41PRE_H && HR && !noH) for (const m of [TACK_GLOSS, TACK_MATTE, TACK_SILK]) { const o = new THREE.InstancedMesh(ROPE, m, 1); o.setColorAt(0, new THREE.Color(1, 1, 1)); o.receiveShadow = false; o.castShadow = false; o.frustumCulled = false; samples.push(o); }
  // 紐（力革・手綱）は材質ごとに全頭で一つの InstancedMesh で描く（humans_horse_tack.js の ropePool）。編み紐の絵の材質の束の描き方も組む
  if (HR && !noH) { const o = new THREE.InstancedMesh(ROPE, ropeCord(), 1); o.setColorAt(0, new THREE.Color(0x2a2018)); o.receiveShadow = o.castShadow = true; samples.push(o); }
  return samples;
}
function stepHuman(u, dt) { if (u.human) { gripPose(u.human, dt); driveHuman(u.human, dt); } }
// 人の数（重さを見るため）
function humanCount() { return humans.size; }
function restOf(nm) { return SRC && SRC.rest[nm]; }

export { prefetchHumanShapes, prebuildKeyMen, holdReserveShapes, warmBowls, warmBowlsLater, warmLooks, primeHumans, warmBattleFaces, humanProgramSamples, stepHuman, humanCount, restOf };
