// 12/25 F24（?f24prog=1 の時だけ・既定は切）：戦の中で初めて組まれていた描き方を、開戦の札の裏（battle.js warmStep）で先に組む。
//   ①遠い本物の兵の束（world_army.js makeImpostor・realImpostor）の体と指物の二つ。支度（battle_programs.js）の見本は作られても組まれておらず
//     （松川の 60 秒の終わりの描き方の鍵 135 に、支度の時の束の鍵が一つも無い）、兵が初めて遠くへ出た時に二つ組まれていた
//     （松川 33.1 秒 459ms・天目山 21.3 秒 1523ms・高遠・三方ヶ原でも）。見本は場の外で組むだけで描かない（画は同じ）。
//     火の照り（fire-fill）は戦の途中で付くので、照りの無い鍵と付いた鍵の両方を組む。見本の材質は戦の終わりまで持つ（手放すと描き方も返る）。
import * as THREE from 'three';
import { fireFillMaterial } from './world_common.js';
import { onBattleExit } from './f63_leak.js';
import { vgProgramSample, noboriClothSamples, noboriArrFireSample, f24NearNobori, f24StaffMat } from './props.js';
import { stdMudMat } from './battle.js';
import { groundFlagVariant, fadedVariant } from './army_ground.js';
import { KB, kabutoStyle, kabutoMat } from './humans_armor.js';
import { nearSurfaceMaterial } from './humans_near_surface.js';
import { K705, K705_ON, loadK705, k705Spec, k705Material } from './k705_bushou.js';
import { B3, loadB3, b3Material, b3MonMat, b3After } from './busho3d.js';
import { kaoWrap } from './k705_kao.js';
import { k718Face, k718LmKeep } from './k718_face.js';
export const F24PROG = typeof location !== 'undefined' && /[?&]f24prog=1(&|$)/.test(location.search);
// 12/26 F24：札の裏で三の物（材質の写し・形・束）を作ると、三の物の名（uuid）が Math.random を四つずつ引き、戦の乱数の並びがずれる（F76 の注・gaso_ab は止める所で
//   乱数を取り直すので画の照らしでは見えない）。作って組む間だけ別の乱数（crypto）にし、時計は組み始めの値で止める（戦の乱数の並び・時計の読みの数は旗を切った時と同じ）
export function f24ProgWarm(b) {
  const MR = Math.random, PN = performance.now, t0 = PN.call(performance), cr = globalThis.crypto, u32 = new Uint32Array(1);
  Math.random = cr?.getRandomValues ? () => (cr.getRandomValues(u32)[0] / 4294967296) : MR;
  performance.now = () => t0;
  // 道具の数え：札の裏で組んだ描き方がどの部分の見本からか（window.__f24secOf(program)・数えるだけで絵も組む物も同じ）
  const R0 = typeof window !== 'undefined' && window.__renderer, RC = R0?.compile; F24SEC = 'imp';
  if (RC) R0.compile = function (o, ...a) { const n0 = R0.info.programs.length, r = RC.call(R0, o, ...a), n1 = R0.info.programs.length; if (n1 > n0) { const sec = F24SECM.get(o) || F24SEC; for (let i = n0; i < n1; i++) F24SECP.set(R0.info.programs[i], sec); } return r; };
  try { f24ProgWarm0(b); } finally { Math.random = MR; performance.now = PN; if (RC) R0.compile = RC; }
  if (typeof window !== 'undefined' && window.__f24prog) window.__f24prog.ms = Math.round(PN.call(performance) - t0);
  // 12/26 F24 九回目：組んだだけでまだ繋いでいない描き方（並べて組む端末は出来上がりを待たずに戦へ入っていた）を、札を閉じる前に全部繋ぐ。
  //   開戦 0〜1 秒のコマの止まりの大半は、初めて使う描き方の繋ぎ待ち（getProgramParameter）だった（三方ヶ原 0.2 秒 1035ms のうち 1035ms・0.5 秒 前立 552ms）。繋ぐだけ＝絵は同じ
  if (!(typeof location !== 'undefined' && /[?&]f24off_link=1/.test(location.search))) { const R = typeof window !== 'undefined' && window.__renderer, tl = PN.call(performance); let n = 0;
    if (R?.info?.programs) for (const p of R.info.programs) { if (LINKED.has(p)) continue; LINKED.add(p); try { p.getUniforms(); n++; } catch (e) { /* 繋げなければ戦の中で */ } }
    if (typeof window !== 'undefined') window.__f24link = { n, ms: Math.round(PN.call(performance) - tl) }; }
  // 12/26 十二回目（司令塔・F76 の量り：30 秒の生きている物 +22.9MB はみな f24ProgWarm）：見本の形と材質は、描き方を組んで繋ぎ終えたら手放す（戦の終わりまで持たない）。
  //   材質は返さない（dispose すると描き方の使い手の数が減り、まだ本物が使っていない描き方が消える）。参照を切るだけで、描き方は three の控えに残る。
  //   全軍の束の見本（f24armyAlt）は束の控えと結ばれているので戦の終わりまで持つ（f24ProgFree）。?f24keep=1 で前
  if (b._f24prog && !(typeof location !== 'undefined' && /[?&]f24keep=1/.test(location.search))) { const all = b._f24prog; b._f24progN = all.length; b._f24prog = all.filter((m) => m.userData?.f24armyAlt); b._f24progMats = all.filter((m) => !m.userData?.f24armyAlt).map((m) => m.material).filter(Boolean); }   // 12/27 F84：手放した見本の材質も戦を出る時に返す（返さないと three の描き方の控え WebGLShaderCache.materialCache が材質を鍵に持ち続け、onBeforeCompile の閉じ込めが World→前の戦を掴む。65戦で題の底 +30MB/戦・1.2GB）
}
const LINKED = new WeakSet();
let F24SEC = '';
const F24SECM = new WeakMap(), F24SECP = new WeakMap();
if (typeof window !== 'undefined') window.__f24secOf = (p) => F24SECP.get(p) || '';
function f24ProgWarm0(b) {
  const R = typeof window !== 'undefined' && window.__renderer, W = b.world;
  if (!R || !W?.makeImpostor || !b.camera || !b.scene || b._f24prog) return;
  const u0 = b.army?.units?.find((u) => u.look && !u.isPlayer);
  if (!u0) return;
  const keep = b._f24prog = []; keep.push = (...it) => { for (const i of it) F24SECM.set(i, F24SEC); return Array.prototype.push.apply(keep, it); }; LAST = b; const t0 = performance.now(), p0 = R.info.programs.length;
  for (const far of window.__apx?.f24off_imp ? [] : [false, true]) {
    let s = null;
    try { s = W.makeImpostor(u0.look.armor, u0.look.flag || 'tokugawa', 1, far); } catch (e) { s = null; }
    for (const m of s?.meshes || []) {
      m.parent?.remove(m);
      keep.push(m);
      if (W.fireFill) {
        const c = m.clone(); const mc = m.material.clone(); mc.onBeforeCompile = m.material.onBeforeCompile; mc.userData = { ...m.material.userData };
        try { fireFillMaterial(mc); c.material = mc; keep.push(c); } catch (e) { /* 照りを足せなければ照りの無い鍵だけ */ }
      }
    }
  }
  const OFF = (k) => { F24SEC = k; return !!(typeof window !== 'undefined' && window.__apx?.['f24off_' + k]); };   // 道具の照らし用（__apx.f24off_<名> で一つずつ外す）
  if (!OFF('army')) try { armyAlt(b, keep); } catch (e) { /* 作れなければ戦の中で */ }
  if (!OFF('nobori')) try { noboriAlt(b, keep, OFF); } catch (e) { /* 作れなければ戦の中で */ }
  if (!OFF('human')) try { humanAlt(b, keep, OFF); } catch (e) { /* 作れなければ戦の中で */ }
  if (!OFF('fall')) try { flagFall(b, keep); } catch (e) { /* 作れなければ戦の中で */ }
  // 兜の近い面の照り付き（kabutoFire）は F76 の f76_prog.js が同じ旗で持つので呼ばない（12/26 F76 の分け・二重に組まない）
  for (const m of keep) { if (m.userData.f24dep) continue; try { R.compile(m, b.camera, b.scene); } catch (e) { /* 組めなければ戦の中で */ } }
  // ③札の裏の一歩（warmStep の update）で新しく立った物（幟の束 noboriBatch・布陣の表の備など）は、支度の組みの後に出来るので組まれておらず、
  //   画面の外（frustum の外）にある間は描かれないまま、初めて画面に入ったコマで組まれていた（天目山 16.2 秒の幟の束 178ms）。場の全体を一度組む（組み済みの物は鍵を引くだけ）
  // ⑨素の材質の仮の見本：段の途中で作られる印や持ち物（稲葉山 2.1 秒の火付けの輪・光の柱・火の粉＝素の Basic〔両面・霧なし〕・Points〔霧なし〕と、足軽の持つ素の Standard の照り付き）は
  //   材質が素なので鍵は作りだけで決まる。同じ作りの仮の見本を組む（描かない）
  if (!OFF('plainmat')) try {
    const k0 = keep.length;
    if (!PL_GEO) { PL_GEO = new THREE.BoxGeometry(0.1, 0.1, 0.1); PL_PTS = new THREE.BufferGeometry(); PL_PTS.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); }
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
    // 両面の透ける材質は three が裏・表の二回に分けて描く（裏面・表面の二つの描き方）ので、両面・裏・表の三つを組む（稲葉山 2.1 秒の basic は裏面の物だった）
    for (const side of [THREE.DoubleSide, THREE.BackSide, THREE.FrontSide]) keep.push(new THREE.Mesh(PL_GEO, new THREE.MeshBasicMaterial({ side, ...add })));
    for (const sa of [true, false]) keep.push(new THREE.Points(PL_PTS, new THREE.PointsMaterial({ size: 0.2, sizeAttenuation: sa, ...add })));
    // 画質の見張りが一回描きにした両面の透ける材質（main.js singlePassMaterial・lowSinglePass・頂点の色の板＝槍の血のしぶき）：両面・一回描き・頂点の色・霧の有無
    if (!PL_GEOC) { PL_GEOC = new THREE.BoxGeometry(0.1, 0.1, 0.1); PL_GEOC.setAttribute('color', new THREE.BufferAttribute(new Float32Array(PL_GEOC.attributes.position.count * 3).fill(1), 3)); }
    for (const fog of [true, false]) for (const vc of [true, false]) { const q = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, vertexColors: vc, fog }); q.forceSinglePass = true; keep.push(new THREE.Mesh(PL_GEOC, q)); }
    // 素の Standard は uv の有る形と無い形の両方（鍵の uv の印が分かれる）
    for (const geo of [PL_GEO, HB_PLAIN || PL_GEO]) { keep.push(new THREE.Mesh(geo, new THREE.MeshStandardMaterial())); if (b.world?.fireFill) { const f = new THREE.MeshStandardMaterial(); fireFillMaterial(f); keep.push(new THREE.Mesh(geo, f)); } }
    // 12/26 十回目：旗持ちが担ぐ幟（props.js の soloPrep・竿持ちの組 std/carrier の下の一つの形）は開戦 0.1 秒に作られ、絵の無い両面の Standard＋照り（鍵 既定|fire-fill）の
    //   描き方を札の後に初めて組んでいた（三方ヶ原 0.2 秒 繋ぎ待ち 273〜551ms・三回に一回）。同じ型（両面・絵なし・照りの有無）を一つの形で組む
    // 12/27 十三回目（F72 の高遠 0.55 秒の組み待ち・札を読む間を置いても残る一つ）：絵と頂点の色を持つ素の Standard に照り（鍵 既定|fire-fill）の一つの形が、
    //   開戦 0.55 秒に場へ出て組まれていた（後回しの見本にも無い）。同じ型（絵あり・頂点の色・表だけ・照りの有無）を組む
    { if (!PL_TX) { PL_TX = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); PL_TX.colorSpace = THREE.SRGBColorSpace; PL_TX.needsUpdate = true; }
      if (!PL_GEOC) { PL_GEOC = new THREE.BoxGeometry(0.1, 0.1, 0.1); PL_GEOC.setAttribute('color', new THREE.BufferAttribute(new Float32Array(PL_GEOC.attributes.position.count * 3).fill(1), 3)); }
      //   鍵の比べ（高遠）：光る絵（emissiveMap）があり半透明（opaque の印が無い）の物だった。絵・光る絵・頂点の色・半透明の有無 × 照りの有無
      for (const fire of [false, true]) for (const tr of [true, false]) { const f = new THREE.MeshStandardMaterial({ map: PL_TX, emissiveMap: PL_TX, vertexColors: true, transparent: tr }); if (fire) fireFillMaterial(f); keep.push(new THREE.Mesh(PL_GEOC, f)); } }
    //   幟は竿と布の束（props.js flagBatchDraw の InstancedMesh）でも描くので、束の版も（三方ヶ原の鍵は束の印つき）
    for (const fire of [false, true]) for (const inst of [false, true]) { const f = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); if (fire) fireFillMaterial(f); const o = inst ? new THREE.InstancedMesh(PL_GEO, f, 1) : new THREE.Mesh(PL_GEO, f); o.receiveShadow = false; o.frustumCulled = false; keep.push(o); }
    for (let i = k0; i < keep.length; i++) { try { R.compile(keep[i], b.camera, b.scene); } catch (e) { /* 組めなければ戦の中で */ } }   // 上の組みの輪の後に作るので、ここで組む
  } catch (e) { /* 省く */ }
  // ⑩カメラの近くの透かし（player.js camNearMaterial・鍵 …|camNear-battle-body-slab）：照りの付いた材質に、本人の近くへ寄った時に透かしが後から足され、
  //   「…|fire-fill|camNear-…」の鍵が戦の中で組まれていた（稲葉山 0 秒の lambert 二つ）。場の照り付きの材質（60 まで）に透かしを足した写しを、その物で組む（組む間だけ材質を差し替えて戻す・描かない）
  if (!OFF('camnear') && typeof globalThis.__camNearMesh === 'function') try {
    // 12/27 十三回目（司令塔・F76 の量り：?f24prog の忙しい時間 +5〜8% は札の裏で組んだ描き方の後始末が裏の GPU の手続きで戦の間 CPU を食う）：
    //   七戦 60 秒で、場の材質に透かしを足した写し（下の輪）は一戦 56〜73 の描き方を組んで戦で使われたのは 0〜1（reports/f24_hk/usedsec_*）。組む数を減らすため既定で外す（?f24cn=1 で入れる）。
    //   稲葉山 0 秒の頂点の色の lambert 二つ（下の素の材質の見本）は残す
    const seenK = new Set(); let n = 0;
    const F24CN = typeof location !== 'undefined' && /[?&]f24cn=1(&|$)/.test(location.search);
    if (F24CN) b.scene.traverse((o) => {
      if (n >= 120 || !o.isMesh || Array.isArray(o.material) || !o.material) return;
      const m = o.material; if (!(m.isMeshLambertMaterial || m.isMeshStandardMaterial || m.isMeshPhongMaterial)) return;
      const k = String(m.customProgramCacheKey()), hasF = k.includes('|fire-fill');
      if ((!hasF && !b.world?.fireFill) || k.includes('camNear') || seenK.has(m.type + k + o.isInstancedMesh + !!o.instanceColor)) return;
      seenK.add(m.type + k + o.isInstancedMesh + !!o.instanceColor); n++;
      // 照りがまだ足されていない材質は、照り→透かしの順の写し（本物は場の巡回で照りが足された後に透かしが足される）
      const c = hbVariant(m); if (!hasF) { try { fireFillMaterial(c); } catch (e) { return; } }
      const fake = { material: c }; try { globalThis.__camNearMesh(fake); } catch (e) { return; }
      // 本物の物（とその下の物）は組まず、子を持たない写しで組む（上の⑧と同じ訳）
      try { const s = f24Stand(o, fake.material); R.compile(s, b.camera, b.scene); keep.push(s); } catch (e) { /* 組めなければ戦の中で */ }
    });
    // 頂点の色を持つ素の材質（稲葉山 0 秒の lambert 二つ＝vertexColors の素の Lambert に照り→透かし・一つの形と InstancedMesh）は場の元に無い時もあるので、仮の形で組む
    if (b.world?.fireFill) {
      if (!PL_GEOC) { PL_GEOC = new THREE.BoxGeometry(0.1, 0.1, 0.1); PL_GEOC.setAttribute('color', new THREE.BufferAttribute(new Float32Array(PL_GEOC.attributes.position.count * 3).fill(1), 3)); }
      for (const Mk of [THREE.MeshLambertMaterial, THREE.MeshStandardMaterial]) for (const inst of [false, true]) {
        const c = new Mk({ vertexColors: true }); fireFillMaterial(c); const fake = { material: c }; globalThis.__camNearMesh(fake);
        const o = inst ? new THREE.InstancedMesh(PL_GEOC, fake.material, 1) : new THREE.Mesh(PL_GEOC, fake.material);
        try { R.compile(o, b.camera, b.scene); } catch (e) { /* 省く */ } keep.push(o);
      }
    }
  } catch (e) { /* 戦の中で */ }
  // 場の一度の組み（R.compile(b.scene)）は外した（12/26 八回目）：本物の物を札の裏で組むと三方ヶ原 5 秒の画が 4 画素変わった。描き方の無い材質の物は下の⑧で写しを組む
  // ⑧描き方の無い材質の物（見えている物も、隠れている物＝visible＝false の物とその下も）：three の compile は見える物だけを辿るので、札の裏の時点で隠れている火の粉（Points）・槍の血・
  //   骨の人の lambert などが、初めて見えたコマで組まれていた（稲葉山 2.1 秒 Points 219ms ほか）。描き方の無い材質の物を一つずつ、組む間だけ見える扱いにして組み、すぐ戻す（描かないので画は同じ）
  if (!OFF('hidden')) try {
    const seenM = new Set(); let n = 0;
    b.scene.traverse((o) => {
      if (n >= 700 || !(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return;
      { const A = window.__apx || {}; if ((A.f24hid_s && o.isSkinnedMesh) || (A.f24hid_i && o.isInstancedMesh) || (A.f24hid_m && !o.isSkinnedMesh && !o.isInstancedMesh)) return; }   // 道具の照らし用
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      // 材質と物の型（束・骨・色の束・影を受けるか）の組ごとに一つ（同じ材質でも束や骨の違う物は別の描き方になる＝足軽の担ぐ幟 nbInst/soloPrep の束）
      const fk = (o.isInstancedMesh ? 'I' : '') + (o.isSkinnedMesh ? 'S' : '') + (o.isBatchedMesh ? 'B' : '') + (o.instanceColor ? 'C' : '') + (o.receiveShadow ? 'r' : '') + (o.isPoints ? 'P' : '') + (o.isLine ? 'L' : '');
      if (ms.every((m) => seenM.has(m.uuid + fk))) return;
      for (const m of ms) seenM.add(m.uuid + fk);
      // 本物の物・材質は組まない（本物の材質を早く組むと、組みの時に決まる値が札の裏の時点の物になり、画が 4 画素変わった＝三方ヶ原 5 秒）。
      //   子を持たない物の写しに材質の写しを付けて組む（鍵は同じなので、本物は初めて描くコマで描き方を引くだけ）
      n++;
      try { const s = f24Stand(o, Array.isArray(o.material) ? o.material.map(hbVariant) : hbVariant(o.material)); R.compile(s, b.camera, b.scene); keep.push(s); } catch (e) { /* 組めなければ戦の中で */ }
    });
    if (typeof window !== 'undefined') window.__f24hidden = n;
  } catch (e) { /* 戦の中で */ }
  if (typeof window !== 'undefined') window.__f24progs = R.info.programs.slice(p0);   // 道具の数え（札の裏で組んだ描き方）
  window.__f24prog = { n: keep.length, ms: Math.round(performance.now() - t0), progs: R.info.programs.length - p0 };   // 道具の数え（見本の数・掛かった時間・新しく組んだ描き方）
}
// ④幟の束（props.js の竿と布の束 vg-batch-2）：竿（絵の無い Standard）・布（絵の Phong）と、倒れた時の泥の写し（battle.js stdMudMat・鍵 stdmud／k758|stdmud）。
//   支度の見本は布陣の表の備（std）が場に居る戦だけで作られ、三方ヶ原・松川では一つも組まれず、開戦 1.8 秒の束と 8〜12 秒の泥の束が戦の中で組まれていた（鍵の全文で確かめ）。
//   場に居る幟・竿の材質ごとに、束の見本（ふつう・泥）を作って組む（束の材質は props.js の控え・泥の材質は stdMudMat の控えで、後で同じ物が使われる）。?f24prog は束の鍵から束の番を外すので、一つの束の見本で同じ型の束が全部組み済みになる
function noboriAlt(b, keep, OFF = () => false) {
  // 置き幟の近い布の束（nobori-near-1・nobori-array-2）の照り付き：支度の照り付きの見本（props.js noboriArrFireSample）は支度の時に場の照りが有る戦だけで作られ、
  //   開戦の後に火が付く戦（関ヶ原）では、近い束の照り付き（nobori-near-1|…|fire-fill）が 0.8 秒に組まれていた。札の裏で照りが有れば同じ見本を作って組む（同じ鍵は一度だけ）
  if (b.world?.fireFill && !OFF('nbfire')) {
    let cs = []; try { cs = noboriClothSamples(); } catch (e) { cs = []; }
    for (const f of cs) { let qs = null; try { qs = noboriArrFireSample(f.material, f.geometry, fireFillMaterial, true); } catch (e) { qs = null; }
      for (const q of qs || []) { const mesh = new THREE.InstancedMesh(q.g, q.m, 1); mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); mesh.customDepthMaterial = q.depth; mesh.userData.f24nbf = true; keep.push(mesh); } }
  }
  const mats = new Map();
  b.scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || !o.geometry) return;
    if (!(o.userData?.nbInst || o.parent?.userData?.std || o.name === 'nobori' || o.userData?.pole)) return;
    const m = o.material; if (!mats.has(m) && mats.size < 24) mats.set(m, o.geometry);
  });
  // 近い幟の材質（props.js nearNoboriMaterial・鍵 …_near_nobori）：本人の近くの幟は竿も布もこの材質へ替わる。支度は置き幟の布しか見本にせず、
  //   竿（絵の無い Standard）の近い材質が戦の中で組まれていた（松川 2.0 秒 820ms・伊達の幟）。場の幟の材質ごとに一つの形で組む（火があれば照り付きも）
  const fire = b.world?.fireFill;
  // 近い材質の元は InstancedMesh の幟（伊達の幟の竿など・nbInst）も入れる（上の mats は一つの形だけ）
  const nearSrc = new Map(mats);
  // 幟の竿（props.js noboriStaffMat＝近い型の材質・頂点の色）：竿は束（InstancedMesh）でも描かれ、火のある戦は照り付きが戦の中で組まれていた（松川 2.0 秒 674〜881ms・…_near_nobori|fire-fill）
  if (!OFF('staff')) try { const sm = f24StaffMat(); let sg = null; for (const g0 of nearSrc.values()) if (g0.attributes.color) { sg = g0; break; } if (!sg) { sg = new THREE.BoxGeometry(0.1, 1, 0.1); sg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sg.attributes.position.count * 3).fill(1), 3)); }
    const vs = [hbVariant(sm)]; if (fire && !String(sm.customProgramCacheKey()).includes('|fire-fill')) { const f = hbVariant(sm); fireFillMaterial(f); vs.push(f); }
    for (const v of vs) { keep.push(Object.assign(new THREE.Mesh(sg, v), { castShadow: true })); const im = new THREE.InstancedMesh(sg, hbVariant(v), 1); im.castShadow = true; keep.push(im); } } catch (e) { /* 竿は省く */ }
  b.scene.traverse((o) => { if (nearSrc.size >= 32 || !o.isInstancedMesh || Array.isArray(o.material) || !o.geometry) return; if (!(o.material?.userData?.nbInst || o.userData?.nbInst || o.parent?.userData?.std)) return; if (!nearSrc.has(o.material)) nearSrc.set(o.material, o.geometry); });
  // 束（InstancedMesh）にしか無い幟の材質（nbInst/soloPrep）は、倒れると一つの形のまま泥の材質で描かれる（天目山 74.2 秒 stdmud|… 306ms）。泥の一つの形を照りの有無で組む
  for (const [m, g] of nearSrc) { if (mats.has(m)) continue; let v = null; try { v = stdMudMat(m); } catch (e) { v = null; } if (!v) continue;
    keep.push(new THREE.Mesh(g, hbVariant(v))); if (fire && !String(v.customProgramCacheKey()).includes('|fire-fill')) { const f = hbVariant(v); try { fireFillMaterial(f); keep.push(new THREE.Mesh(g, f)); } catch (e) { /* 省く */ } } }
  for (const [m, g] of OFF('near') ? [] : nearSrc) {
    let n = null; try { n = f24NearNobori(m); } catch (e) { n = null; }
    if (!n) continue;
    // 一つの形と InstancedMesh（伊達の幟の竿は束で描かれる＝松川 2.0 秒の鍵はインスタンスの印だけ違った）の二つ
    const forms = (mat) => { keep.push(Object.assign(new THREE.Mesh(g, mat), { castShadow: true })); const im = new THREE.InstancedMesh(g, mat.clone ? hbVariant(mat) : mat, 1); im.castShadow = true; keep.push(im); };
    forms(hbVariant(n));
    if (fire && !String(n.customProgramCacheKey()).includes('|fire-fill')) { try { const f = hbVariant(n); fireFillMaterial(f); keep.push(Object.assign(new THREE.Mesh(g, f), { castShadow: true })); const f2 = hbVariant(n); fireFillMaterial(f2); const im = new THREE.InstancedMesh(g, f2, 1); im.castShadow = true; keep.push(im); } catch (e) { /* 照りは省く */ } }
  }
  const seen = new Set();
  // 継ぎ足しの無い布（three の clone は onBeforeCompile・鍵を写さない＝開戦の後に来た隊の布と同じ素の材質）の泥の写し（鍵 k758|(sh, r) => …）も（設楽原 15〜17 秒 37〜105ms）
  const bare = new Map(); for (const m of mats.keys()) if (m.map && bare.size < 6) { try { bare.set(m, stdMudMat(m.clone())); } catch (e) { /* 省く */ } }
  for (const [m, g] of mats) for (const v of [m, stdMudMat(m), m.map ? groundFlagVariant(m) : null, bare.get(m) || null]) {   // 地に伏せた布（army_ground.js・鍵 地に伏せた布k758）の束も（天目山 51.9 秒 vg-batch-2|k758）
    if (!v) continue;
    let q = null; try { q = vgProgramSample(v, g); } catch (e) { q = null; }
    if (!q || seen.has(q.m)) continue; seen.add(q.m);
    const mesh = new THREE.InstancedMesh(q.g, q.m, 1);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
    mesh.customDepthMaterial = q.depth; mesh.userData.f24armyAlt = true;   // 束の材質は控えの物なので返さない
    keep.push(mesh);
    // 火のある戦は、束の材質にも場の巡回が照りを足す（天目山 61.6 秒 vg-batch-2|k758|…|fire-fill 214ms）。照りを足した写しも組む
    if (fire && !String(q.m.customProgramCacheKey()).includes('|fire-fill')) { const f = hbVariant(q.m); try { fireFillMaterial(f); const fm = new THREE.InstancedMesh(q.g, f, 1); fm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); fm.customDepthMaterial = q.depth; keep.push(fm); } catch (e) { /* 省く */ } }
    // 束に入らない倒れた竿・布（一つの形のまま泥の材質・nbInst/soloPrep）も（天目山 73.8 秒 stdmud|…|fire-fill）
    if (v !== m) { keep.push(new THREE.Mesh(g, hbVariant(v))); if (fire && !String(v.customProgramCacheKey()).includes('|fire-fill')) { const f = hbVariant(v); try { fireFillMaterial(f); keep.push(new THREE.Mesh(g, f)); } catch (e) { /* 省く */ } } }
  }
}
// ⑤骨の人の部品の束（army_human_batch.js の humanBatch＝材質ごとの BatchedMesh と、同じ形が二つ以上の時の InstancedMesh）：
//   入れ物は近い兵が骨の人に替わってから開戦 1〜2 秒に作られ、その時に描き方が組まれていた（関ヶ原 1.2〜1.5 秒 132〜351ms・旗なしでも同じ）。
//   入れ物を作る時刻は動かさず、場に居る骨の人の部品の材質（束ねてよい印 humanBatch・unitBatch・nearFlag の物と、受けの下の体の部品）の写しを
//   二つの形（BatchedMesh・InstancedMesh）で札の裏に組む。写しは army_human_batch の variantOf と同じ作り（onBeforeCompile・鍵・defines・userData を共有）
const HB_MAX = 96;
let HB_PLAIN = null, HB_STD = null, PL_GEO = null, PL_PTS = null, PL_GEOC = null, PL_TX = null;
function hbVariant(m) {
  const v = m.clone(); v.onBeforeCompile = m.onBeforeCompile;
  if (m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) v.customProgramCacheKey = m.customProgramCacheKey;
  if (m.defines) v.defines = Object.assign({}, m.defines);
  // 12/27 十三回目の追い 3：userData は本物と分ける（同じ物を指すと、写しを組む時の継ぎ足しが userData へ書く控え・印が本物に残り、戦の進みが変わった＝長篠城 5 秒 生き残り 168→169）。
  //   中の値（uniforms の箱など）は同じ物を指したまま（描き方の鍵・絵は同じ）。?f24udshare=1 で前
  v.userData = (typeof location !== 'undefined' && /[?&]f24udshare=1/.test(location.search)) ? m.userData : { ...m.userData };
  return v;
}
function humanAlt(b, keep, OFF = () => false) {
  const seen = new Set(), list = [];
  const ok = (c) => c.isMesh && !c.isSkinnedMesh && !c.isInstancedMesh && !Array.isArray(c.material) && c.material?.isMaterial && c.geometry && !c.geometry.morphAttributes.position && !c.geometry.groups.length
    && !c.material.userData.faded && !c.customDepthMaterial && !c.customDistanceMaterial && (c.material.userData.humanBatch || c.material.userData.unitBatch || c.material.userData.nearFlag || c.material.userData.tackBatch || !c.material.transparent);
  const roots = [];
  for (const u of b.army?.units || []) {
    if (u.human?.root && !u.isPlayer) roots.push(u.human.root);
    const HH = u.horse?.userData?.horse, R = HH && (HH.real || HH.vat && HH.vatR);   // 馬具（batchHorseTack と同じ所：鞍・胸繋・尻繋・鐙・面繋）
    if (R?.tack?.length) for (const m of R.tack.concat(R.stir || [], R.meshes?.bridle ? [R.meshes.bridle] : [])) if (m) roots.push(m);
  }
  for (const r of roots) {
    r.traverse((c) => {
      if (list.length >= HB_MAX || !ok(c)) return;
      const m = c.material, g = c.geometry;
      const sig = Object.keys(g.attributes).sort().map((k) => k + g.attributes[k].itemSize).join(',') + (g.index ? 'i' : 'n');
      const key = [m.type, m.customProgramCacheKey(), !!m.map, m.alphaTest > 0, m.transparent, m.vertexColors, m.side, sig, c.castShadow, c.receiveShadow].join('|');
      if (seen.has(key)) return; seen.add(key); list.push(c);
    });
  }
  // 影の深さ（絵と透かしの切りを持つ布の旗など）：影の描き込みの描き方は、three が影の材質の写し（MeshDepthMaterial・RGBA 詰め・絵と切りを写す・面は裏返し）で組み、
  //   描き先が影の板（色は線形）なので、1 画素の板を描き先にして同じ写しを組む（関ヶ原 1.3 秒 depth 61〜333ms）。見本は描かない
  const dep = [];
  const SS = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
  // 場の物（置き幟の近い布など・一つずつの形・InstancedMesh）で絵と切りを持ち影を落とす物も（関ヶ原 0.1 秒の depth は場の一つずつの形の物）
  const dk = new Set(), dl = [...list];
  b.scene.traverse((o) => { if (dl.length >= HB_MAX * 2 || !(o.isMesh && !o.isSkinnedMesh && !o.isBatchedMesh) || !o.castShadow || Array.isArray(o.material) || !o.material?.map || !(o.material.alphaTest > 0) || o.customDepthMaterial || !o.geometry) return;
    const g = o.geometry, k = [o.material.side, o.material.shadowSide, o.isInstancedMesh, Object.keys(g.attributes).sort().join(',')].join('|'); if (dk.has(k)) return; dk.add(k); dl.push(o); });
  for (const c of dl) if (c.castShadow && c.material.map && c.material.alphaTest > 0) {
    const m = c.material, mk = () => { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.map = m.map; d.alphaTest = m.alphaTest; d.side = m.shadowSide !== null && m.shadowSide !== undefined ? m.shadowSide : SS[m.side]; d.fog = false; return d; };   // 影の描き込みは霧を使わない（鍵の霧の印が違って組み直していた＝関ヶ原 0.1 秒 567ms）
    const g = c.geometry, nv = g.attributes.position.count, ni = g.index ? g.index.count : 0;
    try { dep.push(new THREE.Mesh(g, mk())); } catch (e) { /* 省く */ }   // 束に入らない一つずつの形の影（関ヶ原 1.3 秒の depth はこれ）
    try { dep.push(new THREE.InstancedMesh(g, mk(), 1)); } catch (e) { /* 省く */ }
    try { const bm = new THREE.BatchedMesh(1, nv, ni || 3, mk()); bm.addGeometry(g); dep.push(bm); } catch (e) { /* 省く */ }
  }
  if (dep.length && !OFF('depth')) {
    const R = window.__renderer, prev = R.getRenderTarget(), rt = new THREE.WebGLRenderTarget(1, 1);
    // 影の描き込みは霧の無い空の場で描く（three の鍵の fog は場の霧で決まる）。組む間だけ場の霧を外して戻す（描かないので画は同じ・光の数は場のまま）
    const fog0 = b.scene.fog;
    try { R.setRenderTarget(rt); b.scene.fog = null; for (const d of dep) { try { R.compile(d, b.camera, b.scene); } catch (e) { /* 組めなければ戦の中で */ } } } finally { b.scene.fog = fog0; R.setRenderTarget(prev); rt.dispose(); }
    for (const d of dep) { d.userData.f24hb = true; d.userData.f24dep = true; keep.push(d); }
  }
  const fire = b.world?.fireFill ? (b.world.fireFill.used ? 'used' : 'later') : false;
  for (const c of list) hbForms(c.geometry, c.material, c.castShadow, c.receiveShadow, keep, fire);
  // 頭の受けの下に後から付く小さな部品（絵も uv も無い素の Standard・d07 0.3 秒 128〜633ms＝Mesh<Mesh<sock:Head の束）は、札の裏の骨の人にはまだ付いていない。
  //   同じ作りの仮の形（uv を外した箱・素の Standard）で、束の二つの形・影を受ける／受けないを組む（鍵は材質の色・形の中身に依らない）
  if (!OFF('plain') && !HB_PLAIN) { HB_PLAIN = new THREE.BoxGeometry(0.1, 0.1, 0.1); HB_PLAIN.deleteAttribute('uv'); }
  if (!OFF('plain')) for (const recv of [true, false]) hbForms(HB_PLAIN, HB_STD || (HB_STD = new THREE.MeshStandardMaterial()), true, recv, keep, fire);
}
// 束の二つの形（InstancedMesh・BatchedMesh）で写しを組む。火のある戦は照り（fire-fill）を足した写しも（束の材質にも戦の途中で照りが足される＝d07 0.3 秒 137ms）
function hbForms(g, m, cast, recv, keep, fire) {
  const nv = g.attributes.position.count, ni = g.index ? g.index.count : 0;
  // 写しを組む度に three はその材質の onBeforeCompile（描き方の文の置き換え）を走らせる（鍵が同じでも）。札の裏の掃除を増やさないよう、要る形だけ組む：
  //   場の照りがもう使われている戦（fire==='used'）は、束へ入る時に照りが足されるので照り付きの写しだけ。照りの無い戦は照り無しだけ。照りが後から来る戦は両方
  const ff = !String(m.customProgramCacheKey()).includes('|fire-fill') && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial);
  const vs = [];
  if (!(fire === 'used' && ff)) vs.push(() => hbVariant(m));
  if (fire && ff) vs.push(() => { const f = hbVariant(m); fireFillMaterial(f); return f; });
  // 近い旗は家ごとに光る絵（emissiveMap）の有る無しが分かれ、鍵が違う（d07 0.2・0.7 秒：見本の旗は有り・平手汎秀の背の旗は無し）。光る絵を外した写しも組む
  if (m.userData?.nearFlag && m.emissiveMap) for (const f0 of vs.slice()) vs.push(() => { const v = f0(); v.emissiveMap = null; return v; });
  for (const mk of vs) {
    // 近い旗（nearFlag）は名のある将の背の旗のように束へ入らず一つの形のままでも描かれる（d07 0.2 秒 平手汎秀の近い旗の照り付き）。一つの形も組む
    if (m.userData?.nearFlag) { try { const one = new THREE.Mesh(g, mk()); one.castShadow = cast; one.receiveShadow = recv; one.userData.f24hb = true; keep.push(one); } catch (e) { /* 省く */ } }
    try { const im = new THREE.InstancedMesh(g, mk(), 1); im.castShadow = cast; im.receiveShadow = recv; im.userData.f24hb = true; keep.push(im); } catch (e) { /* 作れなければ省く */ }
    try { const bm = new THREE.BatchedMesh(1, nv, ni || 3, mk()); bm.addGeometry(g); bm.castShadow = cast; bm.receiveShadow = recv; bm.userData.f24hb = true; keep.push(bm); } catch (e) { /* 入らなければ省く */ }
  }
}
// ⑥兜の近い面の照り付き（humans_prepare.js の見本は火の照りの無い鍵だけ）：火のある戦（三方ヶ原は開戦で火が付く）では、近くへ来た兵の兜の近い面
//   （kabuto2|<鉢>|near-surface-1|kabuto）に照りが足され、照り付きの鍵が戦の中で組まれていた（d07 0.2 秒 583ms・1.9 秒 251ms）。兵と作り置きの兜の型ごと（40 まで）と、
//   鉢の形ごとの並の兜の近い面に、照りを足した写しを組む（作り方は humans_prepare.js の見本と同じ・写しは描かない）
function kabutoFire(b, keep) {
  const W = b.world; if (!W?.fireFill || !KB?.hiN) return;
  const keys = new Set(), mats = [];
  const add = (m) => { let n; try { n = nearSurfaceMaterial(m, 'kabuto'); } catch (e) { return; } const k = n.customProgramCacheKey(); if (keys.has(k)) return; keys.add(k); mats.push(n); };
  let st0 = null;
  for (const u of [...(b.army?.units || []), ...(b.army?.reserveUnits || [])]) {
    if (keys.size >= 40) break;
    if (!u.look || u.isPlayer) continue;
    let st; try { st = kabutoStyle(u.look); } catch (e) { continue; }
    st0 ||= st;
    for (const fineOn of [true, false]) { try { add(kabutoMat(st, !!(st.mon && KB.fuki?.[0] && KB.fuki?.[1]), fineOn)); } catch (e) { /* 作れない型は飛ばす */ } }
  }
  if (st0) for (const bowl of ['', 'zunari', 'momo', 'suji', 'eboshi', 'namazu']) { try { add(kabutoMat({ ...st0, bowl, kbLace: false, sakakibaraLace: false }, false, false)); } catch (e) { /* 同じ */ } }
  for (const n of mats) {
    // 控えの近い面に場の照りがもう足されている時（札の裏の一歩で火が付いた）は、その材質の写しをそのまま一つの形と束の二つの形で組む（d07 1.9 秒 kabuto2|zunari…|fire-fill の束）
    if (String(n.customProgramCacheKey()).includes('|fire-fill')) { keep.push(new THREE.Mesh(KB.hiN, hbVariant(n))); try { hbForms(KB.hiN, n, true, true, keep, false); } catch (e) { /* 省く */ } continue; }
    const f = hbVariant(n); try { fireFillMaterial(f); } catch (e) { continue; }
    keep.push(new THREE.Mesh(KB.hiN, f));
    try { hbForms(KB.hiN, n, true, true, keep, true); } catch (e) { /* 束の形は省く */ }   // 骨の人の兜は束（humanBatch）にも入る（d07 1.9 秒 kabuto2|zunari…|fire-fill の束）
  }
}
// ⑦倒れた指物（units の指物の布：geometry.userData.unitFlag）の泥・地に伏せた布・薄れ：支度（battle_programs.js ?f20comp・K1217GF）は照りの無い鍵だけを組み、
//   火のある戦では倒れた時に照り付きの鍵（stdmud|…|fire-fill・地に伏せた布k758|fire-fill・…|faded）が一つの形・束で組まれていた（高遠 38.4〜66.6 秒 21〜72ms）。
//   場の指物の材質ごと（12 まで）に、泥・地に伏せた布・その薄れを、一つの形・InstancedMesh・BatchedMesh で、照りの有無に合わせて組む
function flagFall(b, keep) {
  const fire = b.world?.fireFill ? (b.world.fireFill.used ? 'used' : 'later') : false;
  const mats = new Map();
  b.scene.traverse((o) => { if (mats.size >= 12 || !o.isMesh || o.isInstancedMesh || o.isBatchedMesh || Array.isArray(o.material) || !o.geometry?.userData?.unitFlag || !o.material?.map || o.material.transparent) return; if (!mats.has(o.material)) mats.set(o.material, o.geometry); });
  const seen = new Set();
  for (const [m0, g] of mats) {
    // 本物の旗の材質から泥・伏せ・薄れの写しを作ると、その写しが本物の控え（army_ground.js・battle.js の材質ごとの作り置き）に入り、戦の中で作る時の名札の乱数の数が変わる（長篠城）。写しの材質から作る
    const m = hbVariant(m0);
    let gm = null; try { gm = groundFlagVariant(m); } catch (e) { gm = null; }
    const vs = [stdMudMat(m), gm]; try { if (gm) vs.push(fadedVariant(gm)); } catch (e) { /* 薄れは省く */ }
    for (const v of vs) {
      if (!v) continue; const k = v.type + '|' + v.customProgramCacheKey() + '|' + v.transparent; if (seen.has(k)) continue; seen.add(k);
      hbForms(g, v, false, true, keep, fire);
      const ff = !String(v.customProgramCacheKey()).includes('|fire-fill');
      if (!(fire === 'used' && ff)) keep.push(new THREE.Mesh(g, hbVariant(v)));
      if (fire && ff) { const f = hbVariant(v); try { fireFillMaterial(f); keep.push(new THREE.Mesh(g, f)); } catch (e) { /* 省く */ } }
    }
  }
}
// ②全軍の束（army_batch.js・遠い大軍を一つの束で描く）：束の描き方の鍵は「表の幅（uBlk の有無）・旗の絵の有無・元の描き方・頂点の色」。
//   支度（battle_programs.js）は場に居る隊の型だけを組むので、戦の中で初めて出る型（後から来る隊・表の違う隊）が組まれていた（天目山 20.4 秒 366ms）。
//   場に居る隊ごとに、もう一方の表の型の見本も作って組む（束の材質は army_batch の控えへ入り、後で同じ鍵の隊が来た時に同じ物を使う＝戦の中で作るのと同じ物）
function armyAlt(b, keep) {
  const AB = b.world.armyBatch; if (!AB?.programSample) return;
  const srcs = [], seen = new Set();
  b.scene.traverse((o) => { if (o.isInstancedMesh && !o.castShadow && !o.userData.armyBatch && !o.userData.realImpostor && o.material?.userData?.armyU && o.geometry) srcs.push(o); });
  // 元の隊の材質に場の照りが先に足されてから束の材質が作られると、束の鍵は「…|fire-fill|<絵の有無>」の並びになる（稲葉山 0 秒 1860〜2170ms・束の材質に後から照りが足されると「…|<絵の有無>|fire-fill」）。
  //   火のある戦は、照りを足した元の写しから作る束の見本も組む。この見本の束の材質は army_batch の控えから外す（本物の隊は自分の材質で同じ鍵の物を作る）
  const fire = !!b.world?.fireFill, before = new Set(AB.materials ? AB.materials.keys() : []);
  for (const o of srcs) for (const flip of fire ? [false, true, 'f', 'ff'] : [false, true]) {
    let src = o;
    if (flip === 'f' || flip === 'ff') { const fm = hbVariant(o.material); fireFillMaterial(fm); if (flip === 'ff') { const U = o.material.userData.armyU; fm.userData = { ...fm.userData, armyU: { ...U, uBlk: U.uBlk ? undefined : { value: [] } } }; } src = Object.create(o); src.material = fm; }
    else if (flip) { const U = o.material.userData.armyU, m = Object.create(o.material); m.userData = { ...o.material.userData, armyU: { ...U, uBlk: U.uBlk ? undefined : { value: [] } } }; src = Object.create(o); src.material = m; }
    let s = null; try { s = AB.programSample(src); } catch (e) { s = null; }
    for (const x of [s, s?.alt?.()]) {
      if (!x || seen.has(x.key)) continue; seen.add(x.key);
      try { b.world.prepareFireMaterial?.({ material: x.material }); } catch (e) { /* 照りは後で */ }
      const mesh = new THREE.InstancedMesh(x.geometry(), x.material, 1);
      if (x.color) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
      mesh.receiveShadow = o.receiveShadow; mesh.userData.f24armyAlt = true;
      keep.push(mesh);
    }
  }
  if (fire && AB.materials) for (const k of [...AB.materials.keys()]) if (!before.has(k) && String(k).includes('|fire-fill|')) AB.materials.delete(k);   // 照りを足した写しから作った束の材質は控えに残さない
}
export function f24ProgFree(b) {
  // 12/27 F24（F84 の直しに足す）：支度（battle_programs.js）で作る将の具足の見本の写し（f24BushoSamplesSync）と人の見本に照りを足した写しも、同じく戦を出る時に返す（材質の配列も一つずつ）
  const mats = [...(b._f24progMats || []), ...(b._f24bsMats || [])]; b._f24progMats = null; b._f24bsMats = null;
  for (const mt of mats.flat()) { try { mt?.dispose?.(); } catch (e) { /* 返せなくてもよい */ } }   // 12/27 F84：見本の材質（描き方を組み終えて手放した物）を戦を出る時に返す
  const keep = b._f24prog; b._f24prog = null;
  if (!keep) return;
  for (const m of keep) { if (m.userData.f24armyAlt) continue; try { m.material?.dispose(); if (m.isBatchedMesh) m.dispose?.(); } catch (e) { /* 返せなくてもよい */ } }   // 全軍の束の材質は army_batch の控えの物なので返さない
}
// 12/26 十一回目（司令塔・F76 の全部入りの量り）：見本の写しを o.clone(false) で作ると、three は userData を JSON で深く写し（骨・形の控えまで）、
//   ?f41k13 の先作りの侍の形を持つ物で一つの戦に 645MB を捨てていた（三方ヶ原 古い世代 167→792MB）。形・骨・材質を借りるだけの写しにする（userData は同じ物を指す）
// 12/27 クラウド F73（?f73rb=1・既定は切）：束（BatchedMesh）の見本を o.clone(false) で作ると、three の BatchedMesh.copy が形を丸ごと写し（geometry.clone）、
//   iPhone の道で GPU へ送って CPU の写しを手放した形（main.js gpuOnly）を、その場で GPU から読み戻していた（getBufferSubData：d14 高遠 350ms・d07 三方ヶ原 72ms・
//   d15 天目山 196ms・CPU 4 倍遅く）。見本は描き方を組む（renderer.compile）だけで形の中身は要らないので、形を借りる写し（Object.create・行列と子は自前・返す時は何もしない）にする。
//   組む描き方は同じ（形の属性の並び・材質・束の印が同じ）
const F73RB = typeof location !== 'undefined' && /[?&]f73rb=1(&|$)/.test(location.search);
function f73BatchStand(o, material) {
  const own = (v) => ({ value: v, writable: true, configurable: true, enumerable: true });
  return Object.create(o, { material: own(material), visible: own(true), parent: own(null), children: own([]), frustumCulled: own(false),
    position: own(o.position.clone()), quaternion: own(o.quaternion.clone()), scale: own(o.scale.clone()), rotation: own(o.rotation.clone()),
    matrix: own(o.matrix.clone()), matrixWorld: own(o.matrixWorld.clone()), modelViewMatrix: own(o.modelViewMatrix.clone()), normalMatrix: own(o.normalMatrix.clone()),
    dispose: own(() => {}) });
}
function f24Stand(o, material) {
  if (F73RB && o.isBatchedMesh) return f73BatchStand(o, material);
  if (o.isBatchedMesh || (typeof location !== 'undefined' && /[?&]f24old_clone=1/.test(location.search))) { const s = o.clone(false); s.visible = true; s.material = material; return s; }
  let s;
  if (o.isInstancedMesh) { s = new THREE.InstancedMesh(o.geometry, material, 1); if (o.instanceColor) s.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); s.morphTexture = o.morphTexture || null; }
  else if (o.isSkinnedMesh) { s = new THREE.SkinnedMesh(o.geometry, material); s.skeleton = o.skeleton; s.bindMode = o.bindMode; s.bindMatrix.copy(o.bindMatrix); s.bindMatrixInverse.copy(o.bindMatrixInverse); }
  else if (o.isPoints) s = new THREE.Points(o.geometry, material);
  else if (o.isLineSegments) s = new THREE.LineSegments(o.geometry, material);
  else if (o.isLine) s = new THREE.Line(o.geometry, material);
  else if (o.isSprite) { s = new THREE.Sprite(material); if (o.center) s.center.copy(o.center); }
  else s = new THREE.Mesh(o.geometry, material);
  s.morphTargetInfluences = o.morphTargetInfluences; s.morphTargetDictionary = o.morphTargetDictionary;
  s.receiveShadow = o.receiveShadow; s.castShadow = o.castShadow; s.customDepthMaterial = o.customDepthMaterial; s.customDistanceMaterial = o.customDistanceMaterial;
  s.userData = o.userData; s.layers.mask = o.layers.mask; s.renderOrder = o.renderOrder; s.frustumCulled = false; s.visible = true;
  return s;
}
let LAST = null;
onBattleExit(() => { if (LAST) f24ProgFree(LAST); LAST = null; });   // 戦を出る時に見本の材質を返す（battle.js dispose の runBattleExit）
// 12/26 F24 八回目（?f24prog=1・既定は切）：名のある将の具足の見本。支度の見本（humans_prepare.js humanProgramSamples）は骨の人が場に一人も居ない戦（三方ヶ原の開戦）では
//   体の型が無く丸ごと省かれ、序の札が消えた後の 0.2 秒に将が骨の人になったコマで具足（k705|k718b|kao0f|b3kao）・武将の3D（busho3d）・胸の紋（b3mon）の
//   照り付きを三つ組んでいた（2004ms）。骨の名だけを持つ骨組み（K705.names）で同じ包み（顔・顔の色み）を写しの材質に掛け、照り無しと照り付きの見本を作る。
//   顔の場所（k718_face.js landmarks）は形と骨の名だけで決まり、写しの材質だけに入る（元の材質・本物の将の絵は触らない）
const F24K7 = new Map();
let DRY = null;
// 形を GPU へ送るだけの一画素の描き（色は捨てる）。形ごとに一度だけ
const DRY_DONE = new WeakSet(); if (typeof window !== 'undefined') window.__f24dryHas = (g) => DRY_DONE.has(g);
export function f24DryUpload(R, geos) {
  const gs = geos.filter((g) => g && !DRY_DONE.has(g));
  if (!gs.length) return 0;
  if (!DRY) DRY = { rt: new THREE.WebGLRenderTarget(1, 1), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2), mat: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }) };
  const sc = new THREE.Scene(); sc.overrideMaterial = DRY.mat; sc.matrixWorldAutoUpdate = true;
  for (const g of gs) { const o = new THREE.Mesh(g, DRY.mat); o.frustumCulled = false; sc.add(o); DRY_DONE.add(g); }
  const prev = R.getRenderTarget(), sh = R.shadowMap.enabled, ac = R.autoClear;
  try { R.shadowMap.enabled = false; R.setRenderTarget(DRY.rt); R.render(sc, DRY.cam); }
  finally { R.setRenderTarget(prev); R.shadowMap.enabled = sh; R.autoClear = ac; }
  if (typeof window !== 'undefined') window.__f24dryN = (window.__f24dryN || 0) + gs.length;
  return gs.length;
}   // 拵え → 写しの材質（戦をまたいで一つ）
// 12/26 十回目：支度の中に待ち（await）が一つ入るだけで、具足の形の読みが開戦の前に終わるか後に終わるかが動き、三方ヶ原 5 秒の絵が 2186 画素変わった
//   （見本を一つも作らなくても同じ）。既定は待ちの無い作り（f24BushoSamplesSync）。読み終わりを待つのは ?f24k7w=1 の時だけ（f24BushoSamples）
export async function f24BushoSamples(rt) {
  try {
    // 具足の形は名のある将を初めて骨の人にする時に読む（三方ヶ原は開戦 0.2 秒）。名のある将が居る戦は、読み終わりを札の裏で待つ（四秒まで・読む物は同じ）
    //   12/26 十回目：待つのは ?f24k7w=1 の時だけ。読み（名札の乱数を食う）が開戦の前に終わるか後に終わるかで戦の絵が変わり、12/26 夜の main では旗なしが毎回「後」の側になって、
    //   待つと三方ヶ原 5 秒で 2186 画素ずれた（?f24k7w=0 で差 0）。待たない時は、読めている時だけ見本を作る
    if (typeof location !== 'undefined' && /[?&]f24k7w=1(&|$)/.test(location.search) && K705_ON.on && [...rt.army.units, ...(rt.army.reserveUnits || [])].some((x) => x.name && x.look && !x.isPlayer)) {
      const wait = (p) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
      if (!K705.ready) await wait(loadK705());
      if (!B3.ready) await wait(loadB3());
    }
  } catch (e) { /* 待てなければそのまま */ }
  return f24BushoSamplesSync(rt);
}
export function f24BushoSamplesSync(rt) {
  const out = [];
  try {
    if (!K705.ready || !K705.lod || !K705.lodN || !K705.names) return out;
    // 見本の骨・形・材質の写しを作ると three の名札（uuid）が Math.random を食い、戦の乱数の並びがずれる（天目山 25 秒で生き残りが一人ずれた）。作る間だけ別の乱数で（f24ProgWarm と同じ）
    const MR = Math.random, cr = globalThis.crypto, u32 = new Uint32Array(1);
    if (cr?.getRandomValues) Math.random = () => cr.getRandomValues(u32)[0] / 4294967296;
    try {
    const skel = () => new THREE.Skeleton(K705.names.map((n) => { const b = new THREE.Bone(); b.name = n; return b; }));
    const cp = (m) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) c.customProgramCacheKey = m.customProgramCacheKey; c.userData = { ...m.userData }; return c; };
    const push = (geo, mat, rs) => { for (const fire of [false, true]) { const c = cp(mat); c.userData.f24soon = true; if (fire) fireFillMaterial(c); const s = new THREE.SkinnedMesh(geo, c); s.bind(skel(), K705.bind); s.receiveShadow = rs; s.frustumCulled = false; out.push(s); } };
    const us = [...rt.army.units, ...(rt.army.reserveUnits || [])].filter((x) => x.name && x.look && !x.isPlayer);
    const seen = new Set(); let n = 0;
    for (const u of us) {
      if (n >= 6) break;
      let sp = null; try { sp = k705Spec(u.look); } catch (e) { sp = null; }
      if (!sp || (typeof location !== 'undefined' && /[?&]f24bs_mat=1/.test(location.search))) continue;
      const face = typeof u.look.face === 'string' && u.look.face.startsWith('g:');
      // 本物の材質の控え（k705Material・b3Material は拵えの鍵で一つずつ作り置く）に先に入れると、戦の中でその材質を作る時の名札の乱数が減り、
      //   乱数の並びがずれて戦の進みが変わる（天目山 25 秒 生き残り 110→109）。漆の色の鍵だけ 0.25 ずらした見本用の拵えで作る（色は整数に丸められ・描き方の鍵は同じ）
      const spS = { ...sp, lac: (sp.lac ?? 0) + 0.25 };
      const base = k705Material(spS), hao = !!sp.haori;
      const id = base.uuid + '|' + (face ? u.look.face : '') + '|' + hao;
      if (seen.has(id)) continue; seen.add(id);
      let c = F24K7.get(id);
      if (!c) {
        const m = new THREE.SkinnedMesh((hao ? K705.lod : K705.lodN)[0], cp(base)); m.name = 'k705'; m.bind(skel(), K705.bind);
        const grp = new THREE.Group(); grp.add(m);
        // 顔の目印（k718_face.js landmarks）は最初に測った形の物を全員で使う。見本の形（K705.lod）で測った目印が本物の将（具足の形 B3.ext*）に残ると顔の絵がずれる（三方ヶ原 5 秒 2186 画素）ので、測る前の値へ戻す
        if (face && !(typeof location !== 'undefined' && /[?&]f24bs_face=1/.test(location.search))) { const lm0 = k718LmKeep?.get(); try { k718Face({ model: grp }, u.look); } finally { k718LmKeep?.set(lm0); } }
        if (!(typeof location !== 'undefined' && /[?&]f24bs_kao=1/.test(location.search)) && kaoWrap(m, 0, false) && B3.ready) b3After({ parts: { k705: m } });
        grp.remove(m); c = m.material; F24K7.set(id, c);
      }
      let k = ''; try { k = String(c.customProgramCacheKey()); } catch (e) { continue; }
      if (seen.has('k|' + k + hao)) continue; seen.add('k|' + k + hao); n++;
      if (!(typeof location !== 'undefined' && /[?&]f24bs_k7=1/.test(location.search))) push((hao ? K705.lod : K705.lodN)[0], c, true);
      if (!(typeof location !== 'undefined' && /[?&]f24bs_b3=1/.test(location.search)) && B3.ready && B3.lod) { try { const bm = b3Material(spS); if (!seen.has('b|' + bm.customProgramCacheKey() + !!bm.map)) { seen.add('b|' + bm.customProgramCacheKey() + !!bm.map); push(B3.lod[0], bm, true); } } catch (e) { /* 無ければ戦の中で */ } }
    }
    // 自前の具足（b3own）の材質は見本にしない：本物の将は自前の具足の描き方を裏で組み終えた時（k705_bushou.js ownWarm）に着替えるので、先に組むと着替えが早まり絵が変わる（三方ヶ原 5 秒 2186 画素）
    if (false && B3.ready && B3.lod && B3.own) for (const [, o] of B3.own) { const bm = o?.mat; if (!bm) continue; let bk = ''; try { bk = 'b|' + bm.customProgramCacheKey() + !!bm.map + !!bm.normalMap + !!bm.roughnessMap + !!bm.emissiveMap; } catch (e) { continue; } if (seen.has(bk)) continue; seen.add(bk); push(o.lod?.[0] || B3.lod[0], bm, true); }   // 自分の具足（b3own）の材質
    if (!(typeof location !== 'undefined' && /[?&]f24bs_mon=1/.test(location.search))) try { const mm = b3MonMat(63); if (mm) push(K705.lodN[0], mm, false); } catch (e) { /* 同じ */ }
    // 12/26 F24 九回目：具足の形（K705 の頭と陣羽織・武将の3D の具足と面・自前の具足の段の全部）も札の裏で送る。見える場の外の一画素の描き先へ、色の要らない一つの材質で一度だけ描く
    //   （形の送りは描き方によらず形の全部の欄を送る＝開戦 0.2 秒に将が骨の人になったコマで形 +71 を送っていた・三方ヶ原 1672ms）。影は切って描く（止めた影の描き直しの印を食わない）
    // 12/27：将の形の先送り（一画素の描き）は効きが無く（本物の将の形は骨の人を作る時の別の形）、描きの回数（info.render.frame）を進めて K1224OI の節目の数えをずらすので既定で外す（?f24dry=1 で入れる）
    if (globalThis.__renderer && us.length && typeof location !== 'undefined' && /[?&]f24dry=1/.test(location.search)) { try {
      const geos = new Set(), addA = (A) => { if (Array.isArray(A)) for (const g of A) if (g?.isBufferGeometry) geos.add(g); };
      addA(K705.lod); addA(K705.lodN);
      if (B3.ready) { addA(B3.lod); for (const k of Object.keys(B3)) if (/^ext/.test(k)) addA(B3[k]); if (B3.own) for (const [, o] of B3.own) addA(o?.lod); }
      f24DryUpload(globalThis.__renderer, [...geos]);
    } catch (e) { if (typeof window !== 'undefined') window.__f24dryErr = String(e).slice(0, 200); } }
    // 絵（具足の色の絵 2048・自前の具足の絵）も札の裏で送る（送るだけ＝絵は同じ。開戦 0.2 秒の一コマで送っていた）
    const R = globalThis.__renderer, tx = new Set();
    if (R?.initTexture && !(typeof location !== 'undefined' && /[?&]f24bs_tex=1/.test(location.search))) for (const s of out) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap']) { const x = s.material[k]; if (x?.isTexture && !tx.has(x)) { tx.add(x); try { R.initTexture(x); } catch (e) { /* 送れなければ戦の中で */ } } }
    } finally { Math.random = MR; }
  } catch (e) { if (typeof window !== 'undefined') window.__f24bsErr = String(e).slice(0, 200); }
  if (typeof window !== 'undefined') window.__f24bs = out.length;
  if (out.length) { (rt._f24bsMats ||= []).push(...out.map((s) => s.material)); if (!LAST) LAST = rt; }   // 写しの材質（cp・戦ごと）は戦を出る時に返す（F24K7 の控えの材質は戦をまたいで使うので返さない＝ここには入らない）
  return out;
}
