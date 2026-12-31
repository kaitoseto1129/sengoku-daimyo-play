// 骨の入った人に付く小さな部品（髪の房・髷・元結・目玉・戦の傷と泥・近くの指物の布）を束ねて描く（一人ずつ描かない）。
//   同じ形と材質の組は一つの InstancedMesh へ。顔の形ごとに形の違う小さな部品（目玉・髷・元結）は、
//   材質ごとに一つの BatchedMesh（一括描画の拡張がある機種）へ入れて、顔の形が違っても一回で描く。
//   形・材質・色・影はそのまま。元の部品は layers を空にして描きから外す（行列と動きは今までどおり）。
//   束ねてよい材質だけ（userData.humanBatch・unitBatch・nearFlag）。人ごとに値の違う材質（顔の表情）・形の変わる物（歯）・骨の入った物は元のまま。
import * as THREE from 'three';
import { hasMultiDraw } from './world.js';
import { boneHolder } from './humans_bones.js';
import { MEM_TIGHT } from './settings.js';
import { memBudgetScale } from './device_tier.js';
import { startSize, growInit, growTo, growPending } from './k1801_grow.js';   // 12/29 K1801

// HB.on = false で元の一つずつの描き方に戻す（測り・見比べ用）。multi = false で BatchedMesh を使わない
export const HB = { on: true, multi: true, shared: true };   // shared = false で鐙・面繋を束ねない（11/21 K564 の見比べ用）
const NO_OBR = THREE.Object3D.prototype.onBeforeRender;
const okMat = (m) => !!m && m.isMaterial && !!(m.userData.humanBatch || m.userData.unitBatch || m.userData.nearFlag) && !m.userData.faded;
// BatchedMesh へ入れる小さな形（頂点がこれ以下）と、一つの入れ物の場所の数（近くで顔の見える人の数より多め）
const MULTI_V = 1500, SLOTS = 64;
// 11/21 K564【難】（クラウドし）：骨入りの馬の馬具（鞍・胸繋・尻繋。材質 TACK_GLOSS・MATTE・SILK、印 tackBatch）は拵えごとに形が違い（1500〜6200頂点）、
//   同じ形の組が二つ無いと一頭ずつ描かれていた（道明寺30秒で M:BN_* 約35回）。材質ごとに一つの BatchedMesh へ入れ、形が違っても一回で描く。
//   大きい形なので入れ物は頂点の総数で決める（一つ約12万頂点＝約4MB・場所24）。入らない形は今までどおり一つずつ
const TACK_V = 11000, TACK_SLOTS = 24, TACK_POOL_V = 120000;
// 12/11 K727（クラウド F20）：馬具の入れ物は一つ 12万頂点（約 4.8MB・GPU と送る前の CPU の両方）を始めに丸ごと取り、中身は鞍・胸繋・尻繋の 2〜12 個だけだった
//   （稲葉山：進軍の序の後の開戦 0.5〜1 秒に五つ＝23.6MB が一度に作られて送られ、開戦直後の山の一番の主。docs/status/f20_k727_open.md）。
//   体の入れ物（11/27）と同じく小さく取り（4万頂点・約 1.6MB）、満ちたら同じ鍵の次の入れ物へ回す（鎖は九つまで＝入る総数は前の三つ×12万と同じ 36万頂点）。
//   形・材質・影・描かれる馬具は同じ（入れ物の大きさだけ）。?f20tp=0 で前の通り
const TACK_DEFAULT = true;   // 既定は入（?f20tp=0 で前の通り）
const TACK_SMALL = typeof location !== 'undefined' && (/[?&]f20tp=1(&|$)/.test(location.search) || TACK_DEFAULT && !/[?&]f20tp=0(&|$)/.test(location.search));
const TACK_POOL_V_SMALL = 40000;
// 12/11 夜 K564（クラウド F20・重い七戦の GPU の棚卸し docs/status/f20_gpu_tana.md）：4 万頂点にした後も、馬具の入れ物が使うのは 1,500〜9,000 頂点（多い戦で 18,000）、
//   体の入れ物（2 万頂点）が使うのは 34〜800 頂点だった。もう一段小さく取る：馬具 1 万 6 千頂点・体 8 千頂点。番号（添字）の枠は頂点の枠より先に埋まるので
//   （馬具は頂点の約 4 倍）、頂点の枠の 4 倍・3 倍を別に取る。満ちたら鎖で次へ（馬具 十二・体 六つまで）。形・材質・影は同じ。?f20tp2=0 で一段前（4 万・2 万）
const POOL2_DEFAULT = true;   // 既定は入（?f20tp2=0 で一段前）
const POOL_SMALL2 = TACK_SMALL && typeof location !== 'undefined' && (/[?&]f20tp2=1(&|$)/.test(location.search) || POOL2_DEFAULT && !/[?&]f20tp2=0(&|$)/.test(location.search));
const TACK_POOL_V_SMALL2 = 16000, BODY_POOL_V_SMALL2 = 8000;
// 携帯の人の束の入れ物の合わせた上限（CPU の写しのバイト。GPU にも同じだけ置く）。?apx の hbnocap で上限なしと比べる
const HB_BUDGET = 56 * 1048576;
const multiOk = (m) => !!(m.userData.humanBatch || m.userData.tackBatch);
// 11/21 K564【難】（クラウドせ）：近くの武将・名のある者（keepQuality。固有の材質を保つので束の輪を通らない人）と骨の入った兵の体の部品（受け sock:* の下の
//   胴・腕・脚・手・頭の物）は、形が一人ずつ違い一つずつ描かれていた（本能寺の前夜6秒で 色の描き126・影の描き122＝材質は二つ三つ）。
//   同じ材質の部品を材質ごとの BatchedMesh へ入れて一回で描く（形・材質・影はそのまま。材質は同じ物の写しで、色と透けは毎コマ写す）。
//   半透けの物・独自の描き方（onBeforeRender）・影の材質を持つ物・形の変わる物は元のまま
const BODY_V = 6000, BODY_SLOTS = 192, BODY_POOL_V = 100000;
// 11/27 K564【難】（クラウドさ）：体の入れ物は 75000〜100000頂点を取って使うのは 1000〜6000（u12 手取川で入れ物13・39MB が携帯の上限に届き、断り414回）。
//   満ちたら同じ鍵の次の入れ物へ回す（put の鎖）ので、体の入れ物は小さく取る。?apx の hbnochain で前の大きさと鎖なし
const BODY_POOL_V_SMALL = 20000;
const okBody = (c) => { const m = c.material; return !!m && m.isMaterial && !m.transparent && !m.userData.faded && !c.customDepthMaterial && !c.customDistanceMaterial; };
// 馬具は骨の立ち姿の逆を掛けた鏡写しの行列（determinant が負）。束の一回の描きでは表裏が逆になり、布が暗く・金の房が消えた。
//   鏡写しの物は別の入れ物に入れ、入れ物の行列を左右の鏡にして（three が表裏を返す）、中の一つずつの行列には同じ鏡を先に掛けて打ち消す
const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1), _mm = new THREE.Matrix4();

// 束専用の材質の写し。同じ材質を一つずつの形と束で使い回すと、three が描くたびに描き方を選び直す（文字列の鍵・ゴミ）。
//   元の材質が変われば（version）写し直す。onBeforeCompile・鍵・userData は元と共有
const variants = new WeakMap();
function variantOf(mat, kind) {
  let vs = variants.get(mat);
  if (!vs) variants.set(mat, vs = {});
  let v = vs[kind];
  if (v && v._srcVersion === mat.version) return v;
  if (!v) { v = mat.clone(); vs[kind] = v; } else { v.copy(mat); v.needsUpdate = true; }
  v.onBeforeCompile = mat.onBeforeCompile;
  if (mat.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) v.customProgramCacheKey = mat.customProgramCacheKey;
  if (mat.defines) v.defines = Object.assign({}, mat.defines);
  v.userData = mat.userData;
  v._srcVersion = mat.version;
  return v;
}

// 二人以上が同じ束に入る時だけ束ねる（一人だけの束は、描く回数が減らずに行列の転送だけ増える）。前のコマの数で決める
function counted(B, k) {
  if (k.cur === undefined) { k.cur = 0; k.prev = 0; }
  if (k.cur++ === 0) B.hSeen.push(k);
  return k.prev >= 2;
}
// 材質と頂点の作りごとの BatchedMesh の入れ物（の数え札）。小さくない形・作りの違う形は null
function poolKey(B, c, cast, neg) {
  const g = c.geometry;
  let sig = B.hSig.get(g);
  if (sig === undefined) {
    sig = (g.index ? 'i' : 'n') + Object.keys(g.attributes).sort().map((k) => { const a = g.attributes[k]; return a.isInterleavedBufferAttribute ? '!' : k + a.itemSize + (a.normalized ? 'n' : ''); }).join(',');
    if (sig.includes('!')) sig = '';
    B.hSig.set(g, sig);
  }
  if (!sig || g.attributes.position.count > (B.hBody ? BODY_V : c.material.userData.tackBatch ? TACK_V : MULTI_V)) return null;
  let bySig = B.hPK.get(c.material);
  if (!bySig) B.hPK.set(c.material, bySig = new Map());
  const s2 = (cast ? sig + '|c' : sig) + (neg ? '|m' : '') + (B.hBody ? '|b' : '');
  let k = bySig.get(s2);
  if (!k) bySig.set(s2, k = { pool: null });
  return k;
}
function poolOf(army, B, c, cast, k, neg) {
  if (k.pool) return k.pool;
  if (B.hMade >= 1 || B.hWorkMs >= 1) return null;
  const started = performance.now();
  const g = c.geometry, nv = g.attributes.position.count, ni = g.index ? g.index.count : 0;
  const body = !!B.hBody, tack = !body && !!c.material.userData.tackBatch, slots = body ? BODY_SLOTS : tack ? TACK_SLOTS : SLOTS;
  const sm2 = POOL_SMALL2 && !window.__apx?.hbnochain;
  const PV = Math.round((body ? (window.__apx?.hbnochain ? BODY_POOL_V : sm2 ? BODY_POOL_V_SMALL2 : BODY_POOL_V_SMALL) : sm2 ? TACK_POOL_V_SMALL2 : TACK_SMALL && !window.__apx?.hbnochain ? TACK_POOL_V_SMALL : TACK_POOL_V) * (MEM_TIGHT ? Math.max(0.6, memBudgetScale()) : 1));   // 11/22 K623：記憶の少ない携帯・落ちた端末は束の入れ物を 0.75〜0.6 に（束一つ約3MB。数は over300 が測る）
  const vMax = body || tack ? Math.max(PV, Math.ceil(nv * 1.1) * 2) : Math.ceil(nv * 1.1) * SLOTS;
  const iMax = ni ? (body || tack ? Math.max(PV * (sm2 ? (tack ? 4 : 3) : 1), Math.ceil(ni * 1.1) * 2) : Math.ceil(ni * 1.1) * SLOTS) : 0;
  // K626（iPhone 16 Pro の実機：戦の5〜9分で WebContent が約2GB で落ちた。人の束の入れ物が戦の間に増え続け、CPU の写しと GPU の両方で 300MB を越えた）：
  //   記憶の少ない端末（携帯）は、入れ物の合わせた大きさに上限を置く。越えた部品は束へ入れず、今までどおり一つずつ描く（形・材質・影は同じ。描く回数が少し増える）
  const vb = Object.values(g.attributes).reduce((n, at) => n + at.itemSize * (at.array?.BYTES_PER_ELEMENT || 4), 4), est = vMax * vb + (iMax || 3) * 4;
  if (MEM_TIGHT && (B.hPoolBytes || 0) + est > HB_BUDGET * memBudgetScale() && !window.__apx?.hbnocap) { B.hCapped = (B.hCapped || 0) + 1; return null; }
  B.hPoolBytes = (B.hPoolBytes || 0) + est;
  // 12/29 K1801（k1801_grow.js・?k1801d=0 で前）：今入れる形の二つ分か四分の一の大きさで始めて、足す時に vMax・iMax まで広げる
  const bm = new THREE.BatchedMesh(slots, startSize(nv * 2, vMax), startSize(ni * 2, iMax || 3), variantOf(c.material, 'b'));
  // 12/11 kaito「見えていない所・後ろは一切描かない」（JPjoy 8800）：画面の外の人も影を落とす部品は束へ入るので、本描きでも描かれていた。
  //   部品ごとに視野（本描きはカメラ・影は影のカメラ）で外す（three r160 の BatchedMesh が影の描き込みでも影のカメラで外す）。?apx の nohbcull で前の通り
  bm.name = 'humanBatch'; bm.matrixAutoUpdate = false; bm.frustumCulled = false; bm.perObjectFrustumCulled = !window.__apx?.nohbcull; bm.sortObjects = false;
  if (neg) { bm.matrix.copy(MIRROR); bm.matrixWorld.copy(MIRROR); }
  // 馬具は元の一頭ずつの形と同じく影を受けない（受けると暗く見えた）
  // 11/21 クラウド 戸次川の持ち主：上の注釈が同じ行の unitShadowBatch・visible を飲み込み、束が景色の影の焼き込みに入り・兵の影が外されていたのを戻す
  bm.castShadow = cast; bm.receiveShadow = tack || body ? !!c.receiveShadow : true; bm.userData.unitShadowBatch = cast; bm.visible = false;
  // 12/13 t57（kaito 12/12 関ヶ原の写真・馬の周りの破片）：弱い作り（risshin-weak・MEM_TIGHT）で馬具の束の入れ物を GPU だけに手放すと、
  //   場所の使い回し（setGeometryAt）が下書きの配列と GPU の中の写しの道を通り、鞍・障泥・鐙の取り分が崩れた形で残る事があった。
  //   馬具の束（数MB）は CPU に残して、三の普通の道で送る（読み戻しも起きない）。?apx の tackdrop で前の通り
  //   入れ物の配列は初めて形を入れた時に作られるので、印は slotOf の addGeometry の後で付ける（pool.tackKeep）
  if (tack && !window.__apx?.tackdrop && !window.__apx?.k1216tk0) bm.userData.keepAllCpu = true;   // 12/16：印は初めの形を入れる前に（main.js の _initializeGeometry）。?apx の k1216tk0 で前
  army.scene.add(bm);
  k.pool = { bm, owner: [], geo: [], last: [], used: [], vMax, iMax, slots, neg: !!neg, v: 0, i: 0, src: body ? c.material : null, tackKeep: tack && !window.__apx?.tackdrop };
  B.hPools.push(k.pool);
  B.hMade++; B.hWorkMs += performance.now() - started;
  return k.pool;
}
function needsReadback(g) {
  for (const k in g.attributes) if (g.attributes[k]._gpuRef) return true;
  return !!(g.index && g.index._gpuRef);
}
// 視野判定に必要なのは球。既にある球はそのまま使い、囲みのためだけに配列を読み戻さない。
// 配列を預けた形・遅延生成の形は元の描き方へ戻す。計算の失敗で描画の輪を止めない。
function prepareBounds(g) {
  if (g.boundingSphere) return true;
  const p = g.attributes.position, data = p && Object.getOwnPropertyDescriptor(p, 'array');
  if (!p || p._gpuRef || p._poolRef || p._sbLean || p.isInterleavedBufferAttribute || !data?.value?.length) return false;
  const box = g.boundingBox;
  try {
    if (!box) g.computeBoundingBox();
    g.computeBoundingSphere();
    const s = g.boundingSphere;
    if (s && Number.isFinite(s.radius) && Number.isFinite(s.center.x) && Number.isFinite(s.center.y) && Number.isFinite(s.center.z)) return true;
  } catch (e) { /* 束へ入れず、元の部品で描く */ }
  g.boundingBox = box; g.boundingSphere = null;
  return false;
}
// 部品 c の場所（id）。前と同じなら使い回し、無ければ 2 秒見えない人の場所へ上書きするか、新しく足す。入らなければ -1
// 11/28 K564（クラウドし）：部品の場所は userData でなく WeakMap に持つ。userData に入れ物（BatchedMesh）を置くと、
//   その部品を clone した時 Object3D.copy が userData を JSON にして BatchedMesh.toJSON の 'center' で止まった（高遠の描かずの通し）
const HB_SLOT = new WeakMap();
function slotOf(pool, c, frame, B) {
  const s = HB_SLOT.get(c);
  if (s && s.pool === pool && pool.owner[s.id] === c && pool.geo[s.id] === c.geometry) return s.id;
  if (B.hCopied >= 4 || B.hWorkMs >= 1) return -1;
  // 11/18 K365（クラウド12）：CPU の写しを手放した形は、写す時に GPU から読み戻す（GPU の描き終わりを待つ）。関ヶ原の開戦一秒に髪・目の形の読み戻しが
  //   許しを待たずに続き、一コマが固まっていた。units.js の soloDraw と同じく、読み戻しを許すコマ（main.js の may）だけ写し、ほかのコマは今までの束で描く
  const GO = globalThis.__gpuOnly;
  if (GO && !GO.may() && needsReadback(c.geometry) && !window.__apx?.hbrbfree) { B.hWaitRb = (B.hWaitRb || 0) + 1; return -1; }
  const started = performance.now();
  B.hCopied++;
  try {
    const g = c.geometry, nv = g.attributes.position.count, ni = g.index ? g.index.count : 0, R = pool.bm._reservedRanges;
    // 12/11 設楽原の実機途切れ：視野判定の囲みを描く時に初めて求めると、GPU へ預けた束全体を読み戻す。
    // 元の小さな形で先に求め、three の addGeometry・setGeometryAt に一緒に写させる。
    // 手元に配列がある時だけ、下書きへ差し替わる前に作る（形ごとに一度だけ）。
    if (!prepareBounds(g)) return -1;
    let id = -1;
    if (!growPending(pool.bm)) for (let k = 0; k < R.length; k++) {
      if (pool.owner[k] && frame - pool.last[k] < 120) continue;
      if (R[k].vertexCount < nv || ni && R[k].indexCount < ni) continue;
      try { if (pool.geo[k] !== g) pool.bm.setGeometryAt(k, g); } catch (e) { continue; }
      id = k; break;
    }
    if (id < 0) {
      if (R.length >= pool.slots || pool.v + nv > pool.vMax || ni && pool.i + ni > pool.iMax) { pool.full = true; return -1; }
      try { if (R.length) growTo(pool.bm, pool.v + nv, pool.i + ni, pool.vMax, pool.iMax || 3); id = pool.bm.addGeometry(g); if (!id) growInit(pool.bm, pool.vMax, pool.iMax); } catch (e) { return -1; }
      pool.v += nv; pool.i += ni;
      if (pool.tackKeep) { const bg = pool.bm.geometry; for (const n in bg.attributes) bg.attributes[n].keepCpu = true; if (bg.index) bg.index.keepCpu = true; }
    }
    const prev = pool.owner[id];
    if (prev && prev !== c && HB_SLOT.get(prev)?.pool === pool) HB_SLOT.delete(prev);
    pool.owner[id] = c; pool.geo[id] = g;
    HB_SLOT.set(c, { pool, id });
    return id;
  } finally { B.hWorkMs += performance.now() - started; }
}

// 束へ入れたら true（元の部品を描きから外す）。一人だけの束になる物は false（元のまま描く）
function put(army, B, c, cast) {
  const tack = !!c.material.userData.tackBatch, neg = (tack || B.hBody) && c.matrixWorld.determinant() < 0;
  if (B.multi && (B.hBody || multiOk(c.material)) && !(HB.shared && c.userData.hbShared)) {
    const k0 = poolKey(B, c, cast, neg);
    if (k0) {
      if (!counted(B, k0)) return false;
      // 11/27 K564【難】（クラウドさ）：入れ物が満ちた（場所24・頂点の枠）材質は、同じ鍵の次の入れ物へ（三つまで）。
      //   前は一つ目が満ちると残りが一つずつ描かれた（上杉 u12 手取川の騎馬17騎で鞍・胸繋・尻繋 M:BN_* 約30回）。?apx の hbnochain で前
      const s0 = HB_SLOT.get(c);
      let k = k0;
      if (s0 && !window.__apx?.hbnochain && s0.pool.owner[s0.id] === c && s0.pool.geo[s0.id] === c.geometry) for (let q = k0; q; q = q.next) if (q.pool === s0.pool) { k = q; break; }
      const deep = POOL_SMALL2 && !window.__apx?.hbnochain ? (tack ? 12 : B.hBody ? 6 : 3) : tack && TACK_SMALL ? 9 : 3;
      for (let d = 0; k && d < deep; k = k.next, d++) {
        const pool = poolOf(army, B, c, cast, k, neg);
        if (!pool) return false;
        const id = slotOf(pool, c, B.hFrame, B);
        if (id >= 0) {
          pool.bm.setMatrixAt(id, neg ? _mm.multiplyMatrices(MIRROR, c.matrixWorld) : c.matrixWorld);
          pool.bm.setVisibleAt(id, true);
          pool.last[id] = B.hFrame; pool.used.push(id); pool.bm.visible = true;
          return true;
        }
        if (!pool.full || window.__apx?.hbnochain || B.hCopied >= 4) break;
        if (!k.next) k.next = { pool: null };
      }
    }
  }
  // 鏡写しの馬具は InstancedMesh の束でも表裏が逆になるので、束へ入らなければ一つずつ描く（元の形のまま）。
  //   11/21 K564（クラウドせ）：全頭で同じ形の鐙・面繋（hbShared）だけは、鏡写しの束（入れ物の行列を左右の鏡に・中の行列にも同じ鏡を先に掛ける＝units.js の neg と同じ）へ
  const shared = HB.shared && !!c.userData.hbShared, mneg = shared && c.matrixWorld.determinant() < 0;
  // 11/27 K564（クラウド Sanae）：体の部品で頂点の多い形（兜など・BatchedMesh へ入らない）は、束ねてよい印の無い材質だと一つずつ描いていた。
  //   同じ形と同じ材質の物が二つ以上ある時だけ束になる（counted）ので、人ごとに材質の違う物は今まで通り。描く前の手（onBeforeRender）の物は walk で外してある。?apx の oldbodyim で前の通り
  if (neg && !shared || B.hBody && !shared && !okMat(c.material) && (window.__apx?.oldbodyim || !c.material.isMaterial)) return false;
  let gm = B.hKeys.get(c.material);
  if (!gm) B.hKeys.set(c.material, gm = new WeakMap());
  let ks = gm.get(c.geometry);
  if (!ks) gm.set(c.geometry, ks = [{}, {}, {}, {}]);
  const key = ks[(cast ? 1 : 0) + (mneg ? 2 : 0)];
  if (!counted(B, key)) return false;
  let e = B.mapH.get(key);
  if (!e || e.n >= e.cap) {
    if (B.hMade >= 1 || B.hWorkMs >= 1) return false;
    const started = performance.now();
    e = army.batchGrow(c.geometry, e, B.mapH, cast, variantOf(c.material, 'i'), key, mneg);
    B.hMade++; B.hWorkMs += performance.now() - started;
    e.im.receiveShadow = shared ? !!c.receiveShadow : true;
    e.im.name = 'humanBatch';
  }
  // 体の部品の束：元の材質の色・光り・透けを写す（傷・濡れ・討たれた後の色替えも束に。BatchedMesh の束の humanBatchBegin と同じ）
  if (B.hBody && e.n === 0) { const v = e.im.material, m = c.material; if (v !== m) { if (m.color && v.color) v.color.copy(m.color); if (m.emissive && v.emissive) v.emissive.copy(m.emissive); v.opacity = m.opacity; } }
  if (mneg) _mm.multiplyMatrices(MIRROR, c.matrixWorld).toArray(e.arr, e.n * 16);
  else c.matrixWorld.toArray(e.arr, e.n * 16);
  e.n++;
  return true;
}

// 12/19 kaito の姉川の写真（画面の下・馬の下の黒い欠け・兵を増やすと具足と笠の破片）：まだ一度も世界の行列を求めていない部品（行列が原点のまま）を束へ入れると、
//   その人の部品が場の原点（姉川では持ち場の前の川）に大きく散らばって描かれた（描かずで数えた：各三十六人で原点の部品 十一・うち束に入った物あり）。
//   行列が原点のままの部品は束へ入れず、元の描き方に任せる（次のコマで行列が求まれば束へ入る）。?k1219hb=0 で前
const K1219HB = !(typeof location !== 'undefined' && /[?&]k1219hb=0(&|$)/.test(location.search));
const noWorld = (c) => { const e = c.matrixWorld.elements; return e[12] === 0 && e[13] === 0 && e[14] === 0; };
function walk(army, o, B, tag) {
  const ch = o.children;
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (!c || !c.visible) continue;
    const shown = (c.layers.mask & B.cameraMask) || c.userData.bT !== undefined;   // 前のコマに束ねた部品は layers が空のまま
    // 11/24 K564【難】（クラウドさ）：形を選ぶだけの描く前の手（兜の遠近 userData.lodObr）は、ここで今のカメラで先に呼んで束へ入れる。?apx の nolodobr で前の通り
    const obrOk = c.onBeforeRender === NO_OBR || c.isMesh && shown && B.cam && c.userData.lodObr === c.onBeforeRender && !window.__apx?.nolodobr && (c.onBeforeRender(null, null, B.cam), c.visible);
    if (c.isMesh && shown && c.userData.bT !== tag && !c.isSkinnedMesh && !c.isInstancedMesh && obrOk && ((B.hBody ? okBody(c) : okMat(c.material)) || HB.shared && c.userData.hbShared && c.material?.isMaterial)
      && !c.geometry.morphAttributes.position && !c.geometry.groups.length && !(K1219HB && noWorld(c))) {
      const cast = c.castShadow;
      // 画面の外の人は、影を落とす部品だけ（影の描き込みのため）
      if (!(B.on || cast) || put(army, B, c, cast)) { c.layers.mask = 0; c.userData.bT = tag; B.cur.push(c); }
    }
    if (c.children.length) walk(army, c, B, tag);
  }
}

// コマの初め（Army.batchDraw が兵を回る前に呼ぶ）：前のコマに描いた場所を隠す（今のコマで見えた人だけ、もう一度出す）
export function humanBatchBegin(B) {
  if (!B.mapH) { B.mapH = new Map(); B.hKeys = new WeakMap(); B.maps.push(B.mapH); B.hPools = []; B.hPK = new WeakMap(); B.hSig = new WeakMap(); B.hSeen = []; B.hFrame = 0; }
  B.hFrame++;
  // 装いの切替で顔・髪・傷の束を一斉に作らない。未完成の部品は元の形で描く。
  // 既存の場所の行列は全員更新し、新しい入れ物は一つ・形の転送は四つ・実作業一ミリ秒まで。
  B.hMade = 0; B.hCopied = 0; B.hWorkMs = 0;
  for (const k of B.hSeen) { k.prev = k.cur; k.cur = 0; }
  B.hSeen.length = 0;
  B.multi = HB.multi && hasMultiDraw();
  // 12/01 K564 設楽原の実機の落ち：場所の持ち主（部品）は上書きされるまで残り、返した人の部品から体の木を丸ごと掴んでいた
  //   （268秒で約七百の Object3D）。長く描かれない場所は持ち主だけ手放す（形は残すので、同じ部品が戻れば写し直さずに使う）
  const relOwner = (B.hFrame % 240) === 0;
  for (const pool of B.hPools) {
    for (const id of pool.used) pool.bm.setVisibleAt(id, false);
    pool.used.length = 0; pool.bm.visible = false; pool.bm.perObjectFrustumCulled = !window.__apx?.nohbcull;
    if (relOwner) for (let k = 0; k < pool.owner.length; k++) if (pool.owner[k] && B.hFrame - pool.last[k] > 240) { const c = pool.owner[k]; if (HB_SLOT.get(c)?.pool === pool) HB_SLOT.delete(c); pool.owner[k] = null; }
    // 体の束：元の材質の色・透け・光りを写す（傷・濡れ・討たれた後の色替えを束にも）。作りが変われば写し直す
    const m = pool.src;
    if (m) {
      const v = pool.bm.material;
      if (v._srcVersion !== m.version) pool.bm.material = variantOf(m, 'b');
      else { if (m.color) v.color.copy(m.color); if (m.emissive) v.emissive.copy(m.emissive); v.opacity = m.opacity; }
    }
  }
}
// 一人分の骨の入った人の部品を束へ。Army.batchDraw が、軽い兵の部品を束ねた後に呼ぶ
export function batchHumanParts(army, u, B, tag) {
  if (!HB.on) return;
  const h = u.human;
  if (!h || !h.root || !h.root.visible || !h.root.parent || !h.root.parent.visible) return;
  if (!B.mapH) return;
  // 束ねる部品の付く所だけを辿る（骨六十本の全部は辿らない）：顔（髪・目）・胴の傷の入れ物・指物の持ち手
  const W = B.hW || (B.hW = { children: [null, null, null] }), w = u.armorWear;
  W.children[0] = h.parts.face || null;
  W.children[1] = w && w.root.parent === boneHolder(h.bones.Spine1) ? w.root : null;
  W.children[2] = h.flagHolder || null;
  walk(army, W, B, tag);
  // 乗っている骨の入った馬の馬具（鞍・胸繋・尻繋。馬の骨ごとに付いた形）も同じ束へ（11/17 n-map・重さ）
  batchHorseTack(army, u, B, tag);
}
// 骨の入った人の体の部品（受け sock:* の下の全部）を材質ごとの束へ（11/21 K564 クラウドせ）。本人は元のまま
export function batchHumanBody(army, u, B, tag) {
  if (!HB.on || !B.mapH || u.isPlayer || window.__apx?.nobody) return;
  const h = u.human;
  if (!h || !h.rigs || !h.root || !h.root.visible || !h.root.parent || !h.root.parent.visible) return;
  B.hBody = true;
  try {
    const S = B.hS || (B.hS = { children: null });
    for (const R of h.rigs) { S.children = R.socks; walk(army, S, B, tag); }
    S.children = null;
  } finally { B.hBody = false; }
}
// 乗っている骨の入った馬の馬具だけを束へ。近くの武将（固有の材質を保つので batchHumanParts を通らない人）の馬も、馬具は共有の材質なのでここから（11/21 K564）
export function batchHorseTack(army, u, B, tag) {
  if (!HB.on || !B.mapH) return;
  // 11/28 K564【難】（クラウドさ）：討たれて降りた武将の馬（乗り手は居ないが馬は場に残る）の馬具も束へ（u12 手取川 金森長近の馬で M:BN_* 7回）。?apx の nodeadtack で前
  const HH = u.horse?.userData?.horse;
  const R = (u.mounted || !window.__apx?.nodeadtack && u.horse?.visible && u.horse.parent?.visible) && HH && (HH.real || HH.vat && HH.vatR);   // K736：焼いた束の馬（horse_vat.js）の馬具も同じ束へ
  // 11/21 K564（クラウドせ）：鐙二つと面繋も（全頭で同じ形・一頭ずつ描いて近い馬一頭で三回）。馬具の表が替わった時だけ並べ直す
  if (R && R.on && R.holder.visible && R.tack && R.tack.length) {
    if (R.hbSrc !== R.tack) { R.hbSrc = R.tack; R.hbAll = R.tack.concat(R.stir || [], R.meshes?.bridle ? [R.meshes.bridle] : []); }
    const T = B.hT || (B.hT = { children: null }); T.children = HB.shared ? R.hbAll : R.tack; walk(army, T, B, tag); T.children = null;
  }
}
