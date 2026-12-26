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
export const F24PROG = typeof location !== 'undefined' && /[?&]f24prog=1(&|$)/.test(location.search);
export function f24ProgWarm(b) {
  const R = typeof window !== 'undefined' && window.__renderer, W = b.world;
  if (!R || !W?.makeImpostor || !b.camera || !b.scene || b._f24prog) return;
  const u0 = b.army?.units?.find((u) => u.look && !u.isPlayer);
  if (!u0) return;
  const keep = b._f24prog = []; LAST = b; const t0 = performance.now(), p0 = R.info.programs.length;
  for (const far of [false, true]) {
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
  const OFF = (k) => !!(typeof window !== 'undefined' && window.__apx?.['f24off_' + k]);   // 道具の照らし用（__apx.f24off_<名> で一つずつ外す）
  if (!OFF('army')) try { armyAlt(b, keep); } catch (e) { /* 作れなければ戦の中で */ }
  if (!OFF('nobori')) try { noboriAlt(b, keep, OFF); } catch (e) { /* 作れなければ戦の中で */ }
  if (!OFF('human')) try { humanAlt(b, keep, OFF); } catch (e) { /* 作れなければ戦の中で */ }
  if (!OFF('fall')) try { flagFall(b, keep); } catch (e) { /* 作れなければ戦の中で */ }
  // 兜の近い面の照り付き（kabutoFire）は F76 の f76_prog.js が同じ旗で持つので呼ばない（12/26 F76 の分け・二重に組まない）
  for (const m of keep) { if (m.userData.f24dep) continue; try { R.compile(m, b.camera, b.scene); } catch (e) { /* 組めなければ戦の中で */ } }
  // ③札の裏の一歩（warmStep の update）で新しく立った物（幟の束 noboriBatch・布陣の表の備など）は、支度の組みの後に出来るので組まれておらず、
  //   画面の外（frustum の外）にある間は描かれないまま、初めて画面に入ったコマで組まれていた（天目山 16.2 秒の幟の束 178ms）。場の全体を一度組む（組み済みの物は鍵を引くだけ）
  if (!OFF('scene')) try { R.compile(b.scene, b.camera); } catch (e) { /* 組めなければ戦の中で */ }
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
  for (const [m, g] of OFF('near') ? [] : nearSrc) {
    let n = null; try { n = f24NearNobori(m); } catch (e) { n = null; }
    if (!n) continue;
    // 一つの形と InstancedMesh（伊達の幟の竿は束で描かれる＝松川 2.0 秒の鍵はインスタンスの印だけ違った）の二つ
    const forms = (mat) => { keep.push(Object.assign(new THREE.Mesh(g, mat), { castShadow: true })); const im = new THREE.InstancedMesh(g, mat.clone ? hbVariant(mat) : mat, 1); im.castShadow = true; keep.push(im); };
    forms(hbVariant(n));
    if (fire && !String(n.customProgramCacheKey()).includes('|fire-fill')) { try { const f = hbVariant(n); fireFillMaterial(f); keep.push(Object.assign(new THREE.Mesh(g, f), { castShadow: true })); const f2 = hbVariant(n); fireFillMaterial(f2); const im = new THREE.InstancedMesh(g, f2, 1); im.castShadow = true; keep.push(im); } catch (e) { /* 照りは省く */ } }
  }
  const seen = new Set();
  for (const [m, g] of mats) for (const v of [m, stdMudMat(m), m.map ? groundFlagVariant(m) : null]) {   // 地に伏せた布（army_ground.js・鍵 地に伏せた布k758）の束も（天目山 51.9 秒 vg-batch-2|k758）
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
let HB_PLAIN = null, HB_STD = null;
function hbVariant(m) {
  const v = m.clone(); v.onBeforeCompile = m.onBeforeCompile;
  if (m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) v.customProgramCacheKey = m.customProgramCacheKey;
  if (m.defines) v.defines = Object.assign({}, m.defines);
  v.userData = m.userData;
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
  for (const [m, g] of mats) {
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
  for (const o of srcs) for (const flip of [false, true]) {
    let src = o;
    if (flip) { const U = o.material.userData.armyU, m = Object.create(o.material); m.userData = { ...o.material.userData, armyU: { ...U, uBlk: U.uBlk ? undefined : { value: [] } } }; src = Object.create(o); src.material = m; }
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
}
export function f24ProgFree(b) {
  const keep = b._f24prog; b._f24prog = null;
  if (!keep) return;
  for (const m of keep) { if (m.userData.f24armyAlt) continue; try { m.material?.dispose(); if (m.isBatchedMesh) m.dispose?.(); } catch (e) { /* 返せなくてもよい */ } }   // 全軍の束の材質は army_batch の控えの物なので返さない
}
let LAST = null;
onBattleExit(() => { if (LAST) f24ProgFree(LAST); LAST = null; });   // 戦を出る時に見本の材質を返す（battle.js dispose の runBattleExit）
