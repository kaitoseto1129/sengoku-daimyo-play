// この戦で使う材質の描き方を用意する。見本は戦場へ残さない。
import * as THREE from 'three';
import { MAT, MAT_I, MAT_P, arrowGeometry, EMBER_GEO, EMBER_MAT, litterMaterial } from './units_model.js';
import { humanProgramSamples, preparationFrame } from './humans.js';
import { YUMI } from './yumi.js';
import { fallenVariant, fadedVariant, groundFlagVariant } from './army_ground.js';
import { fieldSignsPrepare } from './field_signs.js';
import { armorProgramSamples } from './armor_wear.js';
import { hasMultiDraw } from './world.js';
import { noboriArrSample, vgProgramSample, noboriArrFireSample, noboriFireForget, noboriFieldSamples, noboriClothSamples } from './props.js';   // 12/07 K809c1：置き幟の紋の重ね絵の束の描き方も先に組む
import { fujinFor } from './fujin_place.js';
import { forestKinds } from './nobori_forest.js';
import { B3, b3OwnWait } from './busho3d.js';   // 12/15 クラウドわ：武将ごとの具足の描き方を支度で組む
import { CREST_MAT } from './humans_armor.js';
const K1217NFB = !/[?&]k1217nfb=0/.test(globalThis.location?.search || '');
const K1217GF = !/[?&]k1217gf=0/.test(globalThis.location?.search || '');
// 12/17 10 UTC クラウドし（稲葉山 137秒 か 09 UTC の【未】②③）：落ちた弓の番えた矢の薄れ（ya1|fire-fill）と、倒れた旗持ちの隊旗の泥（stdMudMat）の一つの形の描き方を支度で組む。?k1217ya=0 で前
const K1217YA = !/[?&]k1217ya=0/.test(globalThis.location?.search || '');
const K1215CR = !/[?&]k1215cr=0/.test(globalThis.location?.search || '');
// 12/15 18 UTC クラウドせ：戦の始めに居ない前立の色（森部の crest-black）の束も、最初に見つけた前立の形で全色分組む（?k1215cr2=0 で前）
const K1215CR2 = !/[?&]k1215cr2=0/.test(globalThis.location?.search || '');
import { MEM_TIGHT, S } from './settings.js';

import { compileBattleSlice } from './compile_wait.js';
import { vatProgramSamples } from './crowd_vat.js';
import { armyGeometryFree } from './world_army_geometry.js';
import { prepareWaterSurface } from './water_body.js';
import { kibaFarProgramSample } from './k697_kiba_far.js';
import { spearBloodProgramSample } from './blade_blood.js';
import { goalRingProgramSample } from './goal_ring.js';
const F21BY = typeof location !== 'undefined' && /[?&]f21by=1\b/.test(location.search);   // 12/13 F21（下の bytesOf の by）
export { compileBattleSlice } from './compile_wait.js';

// 束で描かれる兵の部品か（units.js batchWalk の条件と同じ。骨・独自の描き方・形の変化・半透明の得物は束にしない）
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
export async function prepareBattlePrograms(renderer, battle, camera, current = () => true, { uploadTextures, offscreen = true, shadow = null, progress = null, deferLater = false } = {}) {
  // 12/12 司令塔の決め：既定で入（?f20comp=0 か __apx.f20comp=0 で前）
  const F20COMP = !(typeof location !== 'undefined' && /[?&]f20comp=0(&|$)/.test(location.search)) && globalThis.__apx?.f20comp !== 0;
  const { stdMudMat } = F20COMP ? await import('./battle.js') : {};
  const { flagArrayMaterial, muddyFlag, flagObc } = F20COMP ? await import('./units_flags.js') : {};
  const seenMud = new Set();
  let crestAll = false;
  noboriFireForget();
  const fireFillFn = battle.world?.fireFill ? (await import('./world_common.js')).fireFillMaterial : null;
  const before = new Set(renderer.info.programs || []);
  const stats = battle.programPreparation = { before: before.size, after: before.size, created: 0, materials: 0, variants: 0, failed: 0, complete: false, yields: 0, sources: 0 };
  const tStart = performance.now();
  if (!current()) return stats;
  // 水面の重ね塗り（波・映り・照り）を先に掛けてから組む。後から掛けると鍵が変わり、開戦の最初のコマで水を組み直す（11/15 K169）
  prepareWaterSurface(battle.world);
  // 12/17 08 UTC クラウドせ：戦ごとに、戦の中の見回りで初めて付く材質の写しを支度の前に付けておく口（金ヶ崎の指物の幅 _kg_narrow）
  if (typeof battle.prePrograms === 'function') try { battle.prePrograms(); } catch (e) { /* 付けられなければ戦の中で */ }
  const group = new THREE.Group(), seen = new Map(), materials = new Set();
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
  for (const o of humanProgramSamples(battle)) walk(o, true);
  // 具足も人の一部として、倒れた時の描き方（fallenContour）まで用意する（乱戦で討たれた瞬間に組まれていた。10/26）
  for (const o of armorProgramSamples(renderer)) {
    walk(o, true);
    await preparationFrame();
    if (!current()) return stats;
  }
  for (const o of battle.standardProgramSamples?.() || []) walk(o, true);
  walk(battle.player?.horse, true);
  for (const u of battle.army.units) { walk(u.mesh, true); walk(u.horse, true); }
  for (const o of battle.world.battleProgramSamples()) walk(o);
  walk(battle.army.contactProgramSample?.());
  for (const o of vatProgramSamples()) walk(o);
  // K626③ 11/30 stall_kick 係 iMac：霧の中の光の筋（world_haze.js buildShafts・独自の描き方）は最初のコマの updateShafts で初めて作られ、読み込みの終わりに組んでいた（稲葉山）。
  //   同じ条件で支度の内に作っておく（見えないまま場に置く。板三枚なので軽い）
  try { const W = battle.world; if (W.buildShafts && !W.shafts && !W.def?.noShafts && !S.reduceMotion && W.timeKey !== 'night' && W.timeKey !== 'storm') W.buildShafts(); } catch (e) { /* 作れなければ戦の中で作る */ }
  walk(battle.scene);
  walk(new THREE.Mesh(arrowGeometry(), MAT));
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
  if (YUMI.ready) walk(new THREE.Mesh(YUMI.ya, YUMI.arrowMat));
  // 12/12 F20（?f20comp・既定で入・=0 で前）：d15 で開戦後に初めて組まれていた二つを見本に足す。①本人の槍の血（56ms）②地に刺さった本物の矢の束（army_ranged.js bakeArrow の InstancedMesh・9ms）
  if (F20COMP) {
    try { const sb = spearBloodProgramSample(); walk(sb); ownSamples.push([sb.geometry, sb.material]); } catch (e) { /* 作れなければ戦の中で組む */ }
    try { if (YUMI.ready) { const im = new THREE.InstancedMesh(YUMI.ya, YUMI.arrowMat, 1); im.frustumCulled = false; im.castShadow = false; walk(im); } } catch (e) { /* 同じ */ }
    try { walk(goalRingProgramSample()); } catch (e) { /* 同じ（行き先の丸 goal_ring.js） */ }
    // 12/17 05 UTC クラウドわ：火矢の火の筋（fire_volley.js・足し合わせ・霧つき）は初めて射った時に組まれていた（比叡山 29.3秒 22ms・この箱）。?k1217fv=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1217fv=0(&|$)/.test(location.search))) try { const { fireVolleyProgramSample } = await import('./fire_volley.js'); walk(fireVolleyProgramSample()); } catch (e) { /* 同じ */ }
    // 12/13 F20：本人の刃の軌跡（player.js TRAIL_MAT・足し合わせの光・両面の透け）は初めて振った時に帯を作り、その時に裏と表の二つ（画質で一回描きなら一つ）を組んでいた（e09 150秒 12＋14ms・稲葉山 58秒）
    try { const { TRAIL_MAT } = await import('./player.js'); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
      walk(new THREE.Mesh(g, TRAIL_MAT)); const one = TRAIL_MAT.clone(); one.forceSinglePass = true; walk(new THREE.Mesh(g, one)); ownSamples.push([g, null]); } catch (e) { /* 作れなければ戦の中で組む */ }
    try { const { heapProgramSample } = await import('./gore_k786.js'); const hm = await heapProgramSample(); if (hm) walk(hm); } catch (e) { /* 同じ（遠くの亡骸の群れ gore_k786.js） */ }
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
  if (!(typeof location !== 'undefined' && /[?&]k1216ys=0(&|$)/.test(location.search))) {
    const rnd = Math.random; let q = 11;
    try { const W = battle.world, n0 = W.armies ? W.armies.length : 0, made = [];
      Math.random = () => (q = (q * 16807) % 2147483647) / 2147483647;
      try { for (const fam of ['takeda', 'azai']) { const g = W.addDistantArmy?.({ x: 0, z: 0, w: 8, d: 8, facing: 0, team: 0, flag: fam, yoseFamily: fam, yose: true, seed: 1, farFill: true, sayu: true, host: false,
        people: [{ x: 0, z: 0, k: 'banner' }, { x: 1, z: 0, k: 'spear' }] }); if (g) made.push(g); } } finally { Math.random = rnd; }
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
  // 11/19 K374 クラウド12：刺さった矢は一人だけの束（BatchedMesh）でも描く（信貴山 16.5秒 ya1|batch）
  if (YUMI.ready && hasMultiDraw()) { const g = YUMI.ya, bm = new THREE.BatchedMesh(1, g.attributes.position.count, g.index ? g.index.count : 3, YUMI.arrowMat); try { bm.addGeometry(g); bm.receiveShadow = true; walk(bm); } catch (e) { /* 入らなければ省く */ } }
  const yieldFrame = preparationFrame;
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
    for (const m of mats) materials.add(m);
    if (seen.has(key)) {
      // 後回しの見本と同じ描き方を、戦場の本物が今すぐ要る時は、その見本を前へ戻す
      const prev = seen.get(key);
      if (!markLater && prev?.userData?.k214Later) delete prev.userData.k214Later;
      return true;
    }
    // 12/12 F12（?f12hwarm）：近い馬の骨の束（horse_inst.js の HIMesh＝骨入りかつ束）の見本は、複製すると骨が抜けて別の描き方になるので、そのまま組む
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
    if (markLater) o.userData.k214Later = true;
    o.castShadow = source.castShadow; o.frustumCulled = false;
    o.customDepthMaterial = source.customDepthMaterial;
    o.customDistanceMaterial = source.customDistanceMaterial;
    // 影を兵だけへ絞る処理にも、兵の見本として渡す。
    if (o.castShadow) o._armyUnit = { shOn: true, alive: true };
    group.add(o);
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
      if (ownSrc.length) { try { await b3OwnWait(new Set(ownSrc.map((o) => o.userData.b3own))); } catch (e) { /* 読めなければ戦の中で組む */ } if (!current()) return stats; } }
    const ownDone = new Set();
    stats.sources = sources.size; stats.samplesMs = Math.round(performance.now() - tStart);
    const tLoop = performance.now();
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
              onTarget(() => { for (const m of renderer.compile(im, camera, battle.scene)) { const p = renderer.properties.get(m).currentProgram; if (p) batchProgs.add(p); } }); stats.variants++; } } }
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
        if (F20COMP && source.parent?.userData?.std && source.isMesh && !source.isInstancedMesh && !Array.isArray(material) && material.map) {
          const q = vgProgramSample(stdMudMat(material), source.geometry);
          // 12/17 クラウドし：倒れた旗持ち（carrier）の隊旗は束に入る前に一つの形のまま泥の材質で描かれ、その描き方が戦の中で組まれていた（稲葉山 137秒）
          if (K1217YA && !await prepare(source, stdMudMat(material))) return stats;
          if (q) { const fake = Object.create(source); fake.customDepthMaterial = q.depth; if (!await prepare(fake, q.m, true, true, q.g)) return stats; }
          // 12/17 10 UTC クラウドさ（重さ・稲葉山 137秒・か 09 UTC の【未】③）：束に入らない倒れた隊旗（指物を担ぐ者 carrier の旗・battle.js stdMud の cleanMat）は
          //   泥の材質のまま一つの形で描かれ、その描き方が戦の中で組まれていた。一つの形の見本も組む（?k1217sm=0 で前）
          if (!(typeof location !== 'undefined' && /[?&]k1217sm=0(&|$)/.test(location.search)) && !await prepare(source, stdMudMat(material))) return stats;
        }
        // 顔の形ごとに違う小さな部品（目玉・髷・元結）は BatchedMesh で描く。その描き方も作る
        // 11/30 23:05 stall_kick 係 Mac（K626 19:01 の次の手）：1500 頂点を越える形（具足・布）と、骨の受け（sock:*）の下の体の部品の束（army_human_batch.js の hBody）も
        //   開戦後に BatchedMesh の描き方が組まれていた（墨俣・樫井・木津川口・鴫野で一つずつ 35〜49ms）。描き方は形の大きさでなく属性の作りで決まるので、
        //   大きい形は同じ属性の三点の写し（tinyLike）で束を組む。体の部品の束は影の受け（receiveShadow）も元と同じにする。同じ鍵は prepare が一度だけ組む
        const bodyB = person && !ud?.humanBatch && source.isMesh && !source.isSkinnedMesh && !source.isInstancedMesh && !Array.isArray(material) &&
          !material.transparent && !source.customDepthMaterial && !source.customDistanceMaterial && underSock(source);
        // 12/15 17 UTC クラウドせ：前立の材質（humans_armor.js crestMats の crest-*）も人の束（BatchedMesh）で描かれ、森部 4〜13秒に crest-black|fire-fill の束が組まれていた。その束も先に組む（?k1215cr=0 で前）
        const crestB = K1215CR && !bodyB && !ud?.humanBatch && source.isMesh && !source.isSkinnedMesh && !source.isInstancedMesh && !Array.isArray(material) && /^crest-/.test(material.customProgramCacheKey?.() || '');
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
          if ((crestB || bodyB) && K1215CR2 && !crestAll && CREST_MAT && /^crest-/.test(material.customProgramCacheKey?.() || '')) {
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
        // 兵の部品は、乱戦で同じ形と材質ごとに束（InstancedMesh）へ、まとめて描く（units.js batchDraw）。
        //   印の無い材質も束で描かれ、開戦直後と討たれた時に束用の描き方が組まれて止まっていた（10/28 三方ヶ原・比叡山・小谷）。倒れの材質の束も同じく作る
        if (person && !source.userData.prepPlain && armyBatchable(source, material)) {
          for (const m of fallen !== material ? [material, fallen] : [material]) {
            markLater = deferLater && m !== material;
            try { if (!(ud && (ud.unitBatch || ud.humanBatch || ud.nearFlag)) || m !== material) if (!await prepare(source, m, true)) return stats; } finally { markLater = false; }
          }
        }
        if (person && ud?.soloPrep && armyBatchable(source, material)) {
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
      } catch (e) {
        stats.failed++;
        if (stats.firstError === undefined) stats.firstError = String(e?.message || e);
      }
    }
    if (!current()) return stats;
    progress?.(processed, sources.size);
    stats.loopMs = Math.round(performance.now() - tLoop);
    // 一種類ごとの完了待ちをやめ、全ての描き方を作り始めてから一度だけ待つ。
    const tUp = performance.now();
    if (uploadTextures) stats.textures = await uploadTextures(battle.scene, materials);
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
    const drawPart = (batch) => {
      const mask = camera.layers.mask, auto = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate;
      try {
        for (const o of lights) o.layers.enable(LAYER);
        for (const o of batch) o.layers.enable(LAYER);
        camera.layers.set(LAYER);
        renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
        onTarget(() => renderer.render(battle.scene, camera));
      } finally {
        camera.layers.mask = mask; renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = need;
        for (const o of lights) o.layers.disable(LAYER);
        for (const o of batch) o.layers.disable(LAYER);
      }
    };
    // 束（BatchedMesh）の見本の描き方も、ほかの見本と同じく出来上がりを待って繋ぐ
    const bp = [...batchProgs];
    for (let k = 0; k < bp.length; k += NB) {
      const progs = bp.slice(k, k + NB).filter(p => !linked.has(p));
      for (const p of progs) linked.add(p);
      for (let w = 0; w < 60 && progs.some(p => !p.isReady()); w++) { await yieldFrame(); if (!current()) return stats; }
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
      for (let w = 0; w < 60 && progs.some(p => !p.isReady()); w++) { await yieldFrame(); if (!cur()) return false; }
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
        drawPart(batch);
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
      const by = (a) => { const r = a && (a._gpuRef || a._poolRef); return r ? r.len * r.ctor.BYTES_PER_ELEMENT : F21BY && a?._lazyDropped ? a._lazyBytes || 0 : a?.array?.byteLength || 0; };
      let n = by(g.index);
      for (const k in g.attributes) n += by(g.attributes[k]);
      return n;
    };
    let chunk = [], bytes = 0;
    for (let k = 0; k <= objs.length; k++) {
      if (k < objs.length) { chunk.push(objs[k]); bytes += bytesOf(objs[k].geometry); }
      if (chunk.length && (k === objs.length || bytes > 8e6 || chunk.length >= 64)) {
        drawPart(chunk); chunk = []; bytes = 0;
        await yieldFrame(); stats.yields++;
        if (!current()) return stats;
      }
    }
    stats.partsMs = Math.round(performance.now() - tParts); stats.parts = linked.size;
    // 端末が完了を返さない時も、確認の時計と見本を支度へ残さない。
    const tCompile = performance.now();
    const complete = await onTarget(() => compileBattleSlice(renderer, battle.scene, camera, battle.scene, current, 8000));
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
      shSamples.free = () => box.dispose();   // 材質と絵は捨てない（捨てると three が影の描き方も手放し、戦の中で組み直す）
    } catch (e) { /* 作れなければ戦の中で組む */ }
    if (renderer.shadowMap?.enabled) for (const im of hinstSh) { im.layers.set(0); group.add(im); shSamples.push(im); }
    const tDraw = performance.now();
    onTarget(() => renderer.render(battle.scene, camera));
    for (const bm of shSamples) { group.remove(bm); bm.dispose?.(); }
    shSamples.free?.();
    stats.drawMs = Math.round(performance.now() - tDraw);
    stats.rendered = group.children.length;
    stats.complete = stats.failed === 0;
    if (typeof window !== 'undefined' && window.__f12hwarm) window.__f12hwarm.keys = (renderer.info.programs || []).map((p) => p.cacheKey).filter((k) => k.includes('k809c'));   // 測り（12/12 F12）
    keepPrograms(renderer);
    stats.laterN = laterSamples.length;
    if (laterSamples.length) {
      // 残りの見本は戦の後ろで少しずつ組む。休みの間（resting）は二つずつ（布陣図の動きを止めない）、戦が動き出したら三コマに一つずつ。戦が替わったら捨てる
      const held = laterSamples.splice(0);
      stats.later = async (alive, resting) => {
        const t = performance.now();
        ranges.clear();
        try {
          for (let k = 0; k < held.length;) {
            if (!alive()) break;
            const n = resting() ? 2 : 1, batch = held.slice(k, k + n);
            group.add(...batch);
            try { if (!await compileBatch(batch, alive)) break; } finally { group.remove(...batch); battle.scene.remove(group); }
            for (const [g, range] of ranges) { if (range.instanceCount !== undefined) g.instanceCount = range.instanceCount; g.setDrawRange(range.start, range.count); }
            ranges.clear();
            k += n;
            for (let f = resting() ? 1 : 3; f > 0; f--) await yieldFrame();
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
