// 人の処理：支度。外部向けの入口は humans.js。
import { humanLook, HUM, SRC, HSTAT, HUM_Q, preparationFrame, SKIN_MAX, shapesReady, qualityKeeper, borrowHuman, humanPool, humanBuilding, HEAD, isNamed } from './humans_shared.js';
import { _pv, _fr } from './humans_lifecycle.js';
import { preparationUnits, preStep } from './humans_crowd_geometry.js';
import { prefetchLook, showHuman, buildHuman } from './humans_runtime.js';
import { S, MEM_TIGHT } from './settings.js';
import { finishFaceCopies, headMats } from './humans_face_materials.js';
import * as THREE from 'three';
import { nearCrowdMat } from './humans_crowd.js';
import { nearSurfaceMaterial } from './humans_near_surface.js';
import { DM, DOMARU, domaruMaterial, KB, KABUTO, kbBowlGeo, kbWarmBowls, F21BOWL, kabutoStyle, kabutoMat } from './humans_armor.js';
import { nearArmorParts } from './humans_dress.js';
import { lookParts } from './units_look.js';
import { MHHAND, handGeo } from './humans_hands.js';
import { EYE_MH, MOUTH_MH } from './humans_face_geometry.js';
import { HR, HORSE } from './humans_horse_model.js';
import { proxyHorse } from './humans_horses.js';
import { TACK_GLOSS, TACK_MATTE, TACK_SILK, ROPE, ropeCord, makeRealHorse } from './humans_horse_tack.js';
import { gripPose, humans } from './humans_combat.js';
import { warmFace } from './humans_face.js';
import { faceOf } from './units_flags.js';
import { GENERALS, SKIN_TONES } from './units_data.js';
import { driveHuman } from './humans_animate.js';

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
function pickLooks(units, cap) {
  const seen = new Set(), picked = [];
  for (const u of units) {
    if (picked.length >= cap) break;
    if (u.gone || u._shed || !u.mesh || u.type === 'dummy' || !u.look || u.human) continue;
    const L = u.look;
    const sig = u.type + '|' + JSON.stringify(L);
    if (seen.has(sig)) continue;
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
async function primeHumans(rt, renderer, camera, cap = Infinity, chunk = 1, current = () => true) {
  if (rt.humansPrimed || !HUM.on || !HUM.ready || !current()) return 0;
  if (MEM_TIGHT) cap = Math.min(cap, SKIN_MAX);
  let prepared = 0;
  for (const u of rt.army.units) if (u.human) prepared++;
  let picked = pickLooks(preparationUnits(rt, camera), Math.max(0, cap - prepared));
  // 12/12 F21（?f21prime=1・既定は切）：開戦 0〜1 秒に骨の人の初作り（useHuman 一歩 15ms 前後）が十数歩続いていた。姿の組ごとの一人に加え、
  //   開戦の画面に近い順（preparationUnits の順＝本人と画面の近く）の人で、骨の人の枠（携帯 16）を支度の内に埋める。作る人・形は開戦後に作る物と同じで、作る時刻を前へ移すだけ
  if (F21PRIME) { const room = Math.max(0, cap - prepared - picked.length), have = new Set(picked); for (const u of preparationUnits(rt, camera)) { if (picked.length >= cap - prepared || !room) break; if (!have.has(u) && !u.human) { picked.push(u); have.add(u); } } }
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
    // 骨の複製・着せ付け・動きの用意も、一コマ3msの区切りで進める。
    if (!u.human) {
      if (MEM_TIGHT && !qualityKeeper(u) && borrowHuman(u)) continue;
      if (MEM_TIGHT && !qualityKeeper(u) && humanPool.size + humanBuilding.size >= SKIN_MAX) continue;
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
    }
    if (warmOne(u)) made++;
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
async function prebuildKeyMen(rt, ms = 1500, current = () => true) {
  if (!KEY_PRE || !HUM.on || !HUM.ready || !rt?.army || !current()) return 0;
  const P = rt.player?.u?.pos; if (!P) return 0;
  const t0 = performance.now();
  const d2 = (u) => (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
  const list = rt.army.units.filter((u) => !u.isPlayer && !u.human && !u.gone && u.alive && u.mesh && u.look && u.type !== 'dummy' && qualityKeeper(u) && d2(u) < KEY_R * KEY_R)
    .sort((a, b) => d2(a) - d2(b)).slice(0, KEY_N);
  let made = 0;
  for (const u of list) {
    if (!current() || performance.now() - t0 > ms) break;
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
    try { const st = KABUTO.ready && KB.hiN && KB.loN ? quiet(() => kabutoStyle(nearArmorParts(lookParts(humanLook(u.look))).look || {})) : null; if (st && st.bowl && !st.dragon) { quiet(() => { kbBowlGeo(KB.hiN, st.bowl); kbBowlGeo(KB.loN, st.bowl); }); await preparationFrame(); } } catch (e) { /* 作れなければ着せる時に作る */ }
    n++;
  }
  // 取り置いた馬（army_reserve.js reservedHorse）の遠い形（拵えごとに初めの一頭 25〜30ms）もここで当てておく。出る時は置くだけ
  if (HORSE.ready && HR.proxy) for (const arr of R.horse.values()) for (const h of arr) { if (!current()) break; if (h && !h.userData?.px) { try { quiet(() => proxyHorse(h)); } catch (e) { /* 出る時に当てる */ } await preparationFrame(); } }
  HSTAT.resHold = n; HSTAT.resHoldMs = Math.round(performance.now() - t0);
  return n;
}
// 12/12 F21（既定で入・?f21bowl=0 で前）：今いる兵と後から出る将の兜の鉢の型（頭形・桃形・筋兜など）を集め、支度の間に先に作る（humans_armor.js kbWarmBowls）。
//   名の無い武将（K753）は着せる時に筋兜になるので、その兵がいれば筋も。型を読む中で戦の乱数は引かない（kabutoStyle は乱数を使わない）
function warmBowls(rt) {
  const A = rt?.army;
  if (!F21BOWL || !A || !KABUTO.ready || !KB.hiN || !KB.loN) return 0;
  const kinds = new Set();
  for (const u of [...A.units, ...(A.reserveUnits || [])]) {
    if (!u || !u.look || u.alive === false) continue;
    try { const st = kabutoStyle(nearArmorParts(lookParts(humanLook(u.look))).look || {}); if (st && st.bowl && !st.dragon) kinds.add(st.bowl); } catch (e) { /* 読めなければ着せる時に作る */ }
    if (u.type === 'busho' && !u.isPlayer) kinds.add('suji');
  }
  return kbWarmBowls([...kinds]);
}
// 戦の支度の間に、この戦で出る兵の顔（絵・材質・形・髪・目・口）を全部作っておく（10/24）。
//   戦の中で近づいた兵に顔を一枚ずつ描くと、一枚ごとに重いコマが立つ（稲生で計 3 秒余り）。
//   兵の顔は顔の型（12）×肌（SKIN_TONES と今いる兵の肌）×僧の有無で決まるので、後から出る兵（援軍）の分も含めて作れる。
//   名のある武将は今いる者と、後から出る武将（def.famous）の分を作る。
//   present=true：今いる兵の顔の組だけ（支度を短く。残りは開戦の札を読む間に作る。10/28）
//   nearR：本人から nearR m の内の名のある将と本人の顔だけ（支度が長い時も、すぐ目に入る将の顔は先に作る。K315 11/15）
function faceJobs(rt, present = false, nearR = 0) {
  const jobs = new Map();
  const P = rt.player?.u?.pos;
  const add = (key, L, full) => { if (!jobs.has(key)) jobs.set(key, [key, L, full]); };
  const skins = new Set(SKIN_TONES), monks = new Set([false]);
  // 後から出る名のある武将の作り置き（army_reserve.js）の顔も、今いる者と同じく作る
  for (const u of [...rt.army.units, ...(rt.army.reserveUnits || [])]) {
    const L = u.look;
    if (!L || u.type === 'dummy') continue;
    const named = isNamed(L);
    if (nearR) { if (L.hero) add('player', L, true); else if (named && P && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < nearR) add(L.face, L, true); continue; }
    if (L.hero) add('player', L, true);
    else if (named) add(L.face, L, true);
    else if (L.officer) add(L.face, L, false);
    if (!named && !L.hero) { skins.add(L.skin || 0); monks.add(!!L.monk); }
    if (present && !named && !L.hero) add('c' + (((L.nearFace ?? L.face) | 0) % 12) + '|' + (L.skin || 0) + (L.monk ? '|m' : ''), { face: ((L.nearFace ?? L.face) | 0) % 12, skin: L.skin || 0, monk: !!L.monk, hat: 'jingasa' }, false);
  }
  if (nearR) return [...jobs.values()];
  for (const e of rt.def?.famous || []) {
    const nm = String(e.name || '').replace(/^.* /, ''), gen = GENERALS[nm];
    if (gen && gen.face) add('g:' + nm, { face: 'g:' + nm, skin: gen.skin || SKIN_TONES[0], hat: gen.hat || 'kabuto_b' }, true);
  }
  if (!present) for (const m of monks) for (const s of skins) for (let n = 0; n < 12; n++)
    add('c' + n + '|' + s + (m ? '|m' : ''), { face: n, skin: s, monk: m, hat: 'jingasa' }, false);
  return [...jobs.values()];
}
async function warmBattleFaces(rt, current = () => true, present = false, nearR = 0) {
  if (!HUM.on || !HUM.ready || !HEAD || !rt?.army) return 0;
  let n = 0, slice = performance.now();
  for (const [key, L, full] of faceJobs(rt, present, nearR)) {
    if (!current()) break;
    if (headMats.has(key)) continue;
    // 11/29 K626：一つの顔の三つの形（絵の描き・ASTC の変え）を一続きで作ると iPhone で一コマ数百 ms 止まった（稲葉山の支度）。形ごとに譲る
    const F = faceOf(L), nv = full ? 1 : 3;
    let ok = true;
    for (let v = 0; v < nv && ok; v++) {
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
    if (EYE_MH.mat && EYE_MH.geos.size) add(EYE_MH.geos.values().next().value, nearSurfaceMaterial(EYE_MH.mat, 'eye'), false);
    if (MOUTH_MH.teethM && MOUTH_MH.geos.size) add(MOUTH_MH.geos.values().next().value, MOUTH_MH.teethM, false);
    // 11/19 クラウド k365-cloud-03（K374 の固まり）：近くへ来た兵の兜・胴は細かい材質（surfaceFine）の近い面の写しに替わり、その時に初めて描き方を組んでいた
    //   （手取川 30秒・90秒：kabuto2|zunari_s|near-surface-1・domaru-nh-detail|near-surface-1）。いる兵の兜・胴と一般兵の胴の写しも見本に入れて支度で作る
    const seen = new Set();
    for (const u of rt.army.units) {
      const parts = u.human?.parts;
      if (!parts) continue;
      for (const [part, kind] of [[parts.kabuto, 'kabuto'], [parts.domaru, 'domaru']]) {
        const fine = part?.userData?.surfaceFine;
        if (!fine || seen.has(fine)) continue;
        seen.add(fine);
        const m = part.clone(false); m.material = nearSurfaceMaterial(fine, kind); m.receiveShadow = true; samples.push(m);
      }
      if (parts.armor && !seen.has('armor')) {
        seen.add('armor');
        for (let v = 0; v < 4; v++) { const m = parts.armor.clone(false); m.material = nearSurfaceMaterial(nearCrowdMat(v)); m.receiveShadow = true; samples.push(m); }
      }
      if (seen.size > 40) break;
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
      }
    }
  }
  // 骨の入った馬がまだ一頭も無い（初めての戦は馬の作り置きを省く）時は、一頭だけ作って置き場へ入れ、その描き方を組む（戦の中で使い回す）
  if (HR && HORSE.ready && !rt.def?.noHorse && !HR.pool.length) { try { HR.pool.push(makeRealHorse()); } catch (e) { /* 作れなければ戦の中で作る */ } }
  if (HR && !rt.def?.noHorse) for (const horse of HR.pool) samples.push(horse.holder, horse.extra);
  // 馬具（漆・革・絹：tack2g・tack2m・tacksilk）は乗り手が付いた馬にだけ出るので、見本にも入れる
  if (HR && !rt.def?.noHorse) for (const m of [TACK_GLOSS, TACK_MATTE, TACK_SILK]) { const o = new THREE.Mesh(ROPE, m); o.receiveShadow = true; samples.push(o); }
  // 紐（力革・手綱）は材質ごとに全頭で一つの InstancedMesh で描く（humans_horse_tack.js の ropePool）。編み紐の絵の材質の束の描き方も組む
  if (HR && !rt.def?.noHorse) { const o = new THREE.InstancedMesh(ROPE, ropeCord(), 1); o.setColorAt(0, new THREE.Color(0x2a2018)); o.receiveShadow = o.castShadow = true; samples.push(o); }
  return samples;
}
function stepHuman(u, dt) { if (u.human) { gripPose(u.human, dt); driveHuman(u.human, dt); } }
// 人の数（重さを見るため）
function humanCount() { return humans.size; }
function restOf(nm) { return SRC && SRC.rest[nm]; }

export { prefetchHumanShapes, prebuildKeyMen, holdReserveShapes, warmBowls, warmLooks, primeHumans, warmBattleFaces, humanProgramSamples, stepHuman, humanCount, restOf };
