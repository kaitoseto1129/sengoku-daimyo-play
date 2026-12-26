// 12/25 F76（?f24prog=1 の時だけ・既定は切。F24 の f24_prog.js と同じ旗）：戦の中で初めて組まれていた描き方のうち、
//   具足（骨の人の皮 k705・k705b3・humanBatch）・兵の束（unitBatch・兵の体と弓槍の形）・木の束（k809c）の三つを、開戦の札の裏（battle.js warmStep）で先に組む。
//   分け：F24＝幟の束・全軍の束（遠い本物の兵の束）／F76＝具足・兵の束・木の束。
//   開戦の時に場に居るが、隠れて（見えない・視野の外）まだ一度も描かれていない物を、場の光のまま three の compile で組むだけ（描かない・画は同じ）。
import * as THREE from 'three';
import { updateHumans } from './humans.js';
import { onBattleExit } from './f63_leak.js';
import { TACK_GLOSS, TACK_MATTE, TACK_SILK, ROPE } from './humans_horse_tack.js';
import { kabutoMat } from './humans_armor.js';
import { arrowGeometry, MAT } from './units_model.js';
import { YUMI } from './yumi.js';
import { nearSurfaceMaterial } from './humans_near_surface.js';
export const F76PROG = typeof location !== 'undefined' && /[?&]f24prog=1(&|$)/.test(location.search) && !/[?&]f76prog=0(&|$)/.test(location.search);   // ?f76prog=0 で F24 の分だけ（量る時）
// 骨の人の先作り（下の updateHumans 四度）を入れない戦：d14 高遠は画素の照らしで遠い兵の点が違った（開戦一秒の効きも 284→229ms と小さい）。組み（compile）はそのまま
// 12/26 F76：骨の人の先作りは ?f76hum=1 の時だけ（既定は ?f24prog の中でも切）。今の main（12/25 夜の取り込み後）では、先作りを一度でも回すと d07 の 30 秒の絵が
//   旗を切った頁と違った（四度・三度・二度・一度とも。前の main では四度で同じだった）。作る順が開戦の一歩と替わり、別の兵が骨の人になるため。0 画素を守るため既定から外す
const F76HUM = typeof location !== 'undefined' && /[?&]f76hum=1(&|$)/.test(location.search);
const HUM_SKIP = new Set(['d14_takato']);
const TOP = /^(unitBatch|k809c\w*|k705\w*|humanBatch)$/;
export function f76ProgWarm(b) {
  const R = typeof window !== 'undefined' && window.__renderer;
  if (!R || !b.camera || !b.scene || b._f76prog) return;
  b._f76prog = true;
  // 12/25 F76（司令塔「開戦一コマ目の武将の具足の一団」・F41 ?f41ff の続き）：骨の人は一コマに一人ずつ作られ（humans_runtime.js updateHumans0 HUM.budget）、
  //   開戦一コマ目〜数コマ目に近い武将が骨の人になる時、具足（k705|k718b|kao0f|b3kao・b3mon・busho3d）・兜（kabuto2 near-surface）・顔の描き方が支度の見本と鍵がずれて
  //   戦の中で組まれていた（d07 0.2 秒 1039ms）。同じ updateHumans を時を進めずに（dt 0）札の裏で数度回し、その数コマ分の骨の人を先に作ってから下で組む。
  //   作る人・順は開戦の数コマと同じ道（乱数も同じ呼び所から引く）。
  //   回すのは四度だけ（updateHumans0 の frameNo の四コマに一度の拍を揃える。八度では d07 の画素の照らしで遠い兵の点が 23 画素違った・四度で 0）
  { try { if (!b.over && F76HUM && !HUM_SKIP.has(b.world?.def?.battleId || b.def?.id)) for (let k = 0; k < 4; k++) updateHumans(b, 0); } catch (e) { /* 戦の中で前のとおり */ } }
  // 戦の乱数（Math.random）と時計（performance.now）を減らさない：three の物の名（uuid）は Math.random を四つ引くので、組む間だけ別の乱数（crypto）にし、
  //   時計は組み始めの値で止める（組みの中の時計の読みで戦の時の刻みがずれないように）。戦の乱数の並び・時計の読みの数は旗を切った時と同じ（画は同じ）
  const MR = Math.random, PN = performance.now, t0 = PN.call(performance), cr = globalThis.crypto, u32 = new Uint32Array(1);
  Math.random = cr?.getRandomValues ? () => (cr.getRandomValues(u32)[0] / 4294967296) : MR;
  performance.now = () => t0;
  try {
  const p0 = new Set(R.info.programs);
  const roots = new Set();
  for (const o of b.scene.children) if (TOP.test(o.name || '')) roots.add(o);
  for (const u of (b.army?.units || []).concat(b.army?.reserveUnits || [])) { if (u?.mesh) roots.add(u.mesh); if (u?.human?.root) roots.add(u.human.root); }
  for (const o of roots) { try { R.compile(o, b.camera, b.scene); } catch (e) { /* 組めなければ戦の中で前のとおり */ } }
  // 12/25 F76（司令塔「途中で出来る unitBatch」）：一人だけの形になった兵の束（units.js soloDraw の BatchedMesh＋batchVariant の写し・'…|batch'）は、
  //   束が初めて出来たコマで描き方が組まれていた（d14 0.4 秒 186ms）。今の兵の束の表（army.batch の map・mapM）から、材質と形の属性ごとに一つずつ
  //   batchVariant と同じ作りの写し（clone・onBeforeCompile・鍵・defines。userData は写しを別に）で一体分の BatchedMesh の見本を作って組む（束そのものは作らない・三十二まで）。
  //   d14 は同じ作りでも絵が二つに分かれる（旗を切っても）ので、切と入を交互に三回ずつ撮って入の絵が切の絵のどれかと同じ事で照らした（d07・d15・d11 も切と入で同じ）
  const AB = b.army?.batch;
  if (AB && R.extensions?.has?.('WEBGL_multi_draw')) {
    const seenB = new Set(), cand = [];
    for (const mp of [AB.map, AB.mapM]) if (mp) for (const e of mp.values()) cand.push(e);
    // 12/26 F76（F41 の残りの表・k06 0.67 秒 229ms ほか）：表にまだ入っていない兵の部品（開戦の後に初めて束ねられる物）も、兵の形の中の一つ物の Mesh から拾う
    for (const u of (b.army?.units || []).concat(b.army?.reserveUnits || [])) u?.mesh?.traverse?.((c) => { if (c.isMesh && !c.isSkinnedMesh && !c.isInstancedMesh && !c.isBatchedMesh && c.material && !Array.isArray(c.material) && c.geometry) cand.push({ bmat: c.material, src: c.geometry, im: c }); });
    for (const e of cand) {
      const m = e?.bmat, g = e?.src;
      if (!m?.isMaterial || !g?.attributes?.position || e.im?.material?.transparent || seenB.size >= 64) continue;
      const k = m.uuid + '|' + Object.keys(g.attributes).sort().join(',') + '|' + (e.im?.receiveShadow ? 1 : 0);
      if (seenB.has(k)) continue; seenB.add(k);
      try {
        const v = m.clone(); v.onBeforeCompile = m.onBeforeCompile;
        if (m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) v.customProgramCacheKey = m.customProgramCacheKey;
        if (m.defines) v.defines = Object.assign({}, m.defines); v.userData = { ...m.userData };
        const bm = new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, v);
        bm.addGeometry(g); bm.receiveShadow = !!e.im?.receiveShadow; bm.castShadow = false; bm.frustumCulled = false;
        R.compile(bm, b.camera, b.scene); KEEPB.push(v); try { bm.dispose(); } catch (e2) { /* 返せなくてもよい */ }
      } catch (e2) { /* 戦の中で */ }
    }
  }
  // 12/25 F76（F41 の頼み・d11 開戦一コマ目 2.2 秒）：馬具（漆・革・絹 tack2g・tack2m・tacksilk）の描き方。
  //   支度の見本（humans_prepare.js humanProgramSamples）は一つ物の Mesh だけで、一コマ目に組まれていたのは束（InstancedMesh＝鍵の一つ目の印の欄の instancing）の
  //   tacksilk だった（d11 の馬の背の受け sock:BN_Spine_03_05_05・鍵の 51 番 2083→2087）。一つ物と束・影を受ける受けないの四つを組む（材質は戦の中と同じ一つ物・形は ROPE を借りるだけ）
  if (b.army?.units?.some((u) => u.mounted || u.horse)) for (const m of [TACK_GLOSS, TACK_MATTE, TACK_SILK]) {
    for (const inst of [false, true]) for (const rs of [false, true]) {
      try { const o = inst ? new THREE.InstancedMesh(ROPE, m, 1) : new THREE.Mesh(ROPE, m); o.receiveShadow = rs; o.castShadow = true; o.frustumCulled = false; R.compile(o, b.camera, b.scene); } catch (e) { /* 戦の中で */ }
    }
  }
  // 12/25 F76（司令塔「d14 f14 の組み無しの繋ぎ待ち 194ms」）：その繋ぎ待ちは、途中で骨の人になった兵の兜の近い面（humans_near_surface.js nearSurfaceMaterial の
  //   'kabuto2|<鉢の形>|near-surface-1|kabuto|fire-fill'）の描き方（d14 f8 に組まれ f11〜14 に初めて使う時に繋ぎ待ち。f0 にも momo・zunari_s）。支度の見本は支度の時に
  //   人の姿の兵の兜だけ。兜の描き方の鍵は鉢の形（と K744 の糸）だけで色によらないので、鉢の形ごとに一つずつ並の材質（kabutoMat の fine 無し）の近い面の見本を組む
  //   （材質は戦の中では使わない漆の名 'f76warm' で作る＝KB.mats の戦の兜の置き場に触らない。三は鍵の同じ描き方を使い回すので戦の兜は組み済みの描き方を使う。
  //    漆の名を 'kuro' にすると戦の兜の材質を先に作ってしまい、d07 の画素が違った。形は ROPE を借りるだけ）
  if (b.world?.prepareFireMaterial) for (const bowl of ['', 'zunari', 'zunari_s', 'momo', 'suji', 'eboshi', 'namazu', 'toppai', 'sengoku_kasa', 'kiyomasa_eboshi']) for (const kbLace of [false, true]) {
    try {
      const fk = { material: kabutoMat({ lac: 'f76warm', fuki: 'f76warm', bowl, kbLace }, false, false) }; b.world.prepareFireMaterial(fk);
      const nm = nearSurfaceMaterial(fk.material, 'kabuto');
      const o = new THREE.Mesh(ROPE, nm); o.receiveShadow = true; o.frustumCulled = false; R.compile(o, b.camera, b.scene);
      // 12/26 F24 の知らせ（d07 1.9 秒 251ms）：近い兵の兜は人の束（army_human_batch.js の BatchedMesh）でも描かれるので、束の形でも組む
      if (R.extensions?.has?.('WEBGL_multi_draw')) for (const rs of [false, true]) { const bm = new THREE.BatchedMesh(1, ROPE.attributes.position.count, ROPE.index ? ROPE.index.count : 3, nm); bm.addGeometry(ROPE); bm.receiveShadow = rs; bm.frustumCulled = false; R.compile(bm, b.camera, b.scene); try { bm.dispose(); } catch (e2) { /* 返せなくてもよい */ } }
    } catch (e) { /* 戦の中で */ }
  }
  // 12/26 F76（司令塔・F41 の残りの表 d15 28.1 秒 131ms・d07 4.0 秒）：地に刺さった矢の束（army_ranged.js bakeArrow の InstancedMesh・groundArrows。
  //   本物の矢＝YUMI.ya×YUMI.arrowMat、軽い矢＝arrowGeometry()×MAT。影を落とさず受けない）は、初めて矢が地に残ったコマで描き方が組まれていた。同じ作りの一本の束を組む（場には置かない）
  for (const [g, m] of [[YUMI.ready ? YUMI.ya : null, YUMI.arrowMat], [arrowGeometry(), MAT]]) {
    if (!g || !m) continue;
    try { const o = new THREE.InstancedMesh(g, m, 1); o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; R.compile(o, b.camera, b.scene); } catch (e) { /* 戦の中で */ }
  }
  // 絵の先送り（renderer.initTexture）は入れない：d11 の画素の照らしで場の色みが替わった（12/25 F76）
  // 近い味方の得物を薄くする写し（units_flags.js fadedWeapon）の描き方は、ここでは組まない（新しい物・写しを作ると three の番号と乱数の引きが替わるので、画素の照らしを取り直してから）
  // renderer.compile は組み始めるだけ（並べて組める端末では繋ぎは後）。新しく組んだ描き方は LINK_STATUS を問うて出来上がりまで札の裏で待ち、繋ぎ（getUniforms）も済ませる
  //   （getUniforms だけでは待たない＝この作りは描き方の誤りの確かめを切っている。この箱の k06 で約 0.9 秒）
  const gl = R.getContext(); let nw = 0; for (const pr of R.info.programs) if (!p0.has(pr)) { nw++; try { gl.getProgramParameter(pr.program, gl.LINK_STATUS); pr.getUniforms(); } catch (e) { /* 描く時に */ } }
  if (typeof window !== 'undefined') window.__f76prog = { roots: roots.size, nw, progs: R.info.programs.length };
  } finally { Math.random = MR; performance.now = PN; }
}
const KEEPB = [];   // 見本の写しの材質（描き方を持ち続ける）。戦を出る時に返す
onBattleExit(() => { for (const v of KEEPB.splice(0)) { try { v.dispose(); } catch (e) { /* 返せなくてもよい */ } } });
