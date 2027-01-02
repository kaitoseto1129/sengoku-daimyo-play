// K697 手順3 の残り・K705③（11/28 クラウド騎馬）：骨の人にならない遠い騎馬（遊び手から 42m より先・携帯は 30m より先）の乗り手を、
//   前の部品の人形（赤い筒の胴・棒の脚）から、近くの K697 の侍の騎馬の鞍の上の姿を一度だけ焼き付けた形（遠の段 3,400 三角）へ替える。
//   焼き付けは、初めて近くに K697 の騎馬（骨の人・鞍の入れ物 u.seat の中）が出たコマで一度だけ。形は鞍の入れ物の座標なので、
//   馬の背の上下・前後の揺れは今のまま受ける。描くのは家の色（材質）ごとの InstancedMesh 一つずつ（一騎ずつ描かない）。
//   馬・得物（手）・指物・馬印は今のまま。焼き付けの前と ?k697kf=0 は前の人形。
//   11/29：近くに K697 の騎馬が出ない戦（武田の長篠の 90 秒まで）でも始めから使えるよう、焼いた形を src/bin/k697_kiba_far.bin に持つ
//   （tools/k697_kiba_far_bake.mjs が書く。rideHuman の姿を変えたら作り直す）。読めない時だけ、その場で焼く
import * as THREE from 'three';
import { K697S, K697_ON, k697SWant, k697SMaterial } from './k697_body.js';
import { assetBytes } from './bin_assets.js';

export const KIBA_FAR = { on: typeof location === 'undefined' || !/[?&]k697kf=0/.test(location.search), geo: null, n: 0, from: null, err: null };
const FAR2 = 170 * 170;
// 12/18 クラウド F51（1.11 遠くの角ばった兵・武田 三方ヶ原 戦の 148〜185 秒・35〜54m に 2〜5 騎）：画面の外の印（u.offscreen・army_quality.js）は戦の進めの始めのカメラ（一コマ前の向き）で付く。
//   カメラを振った直後のコマは、画面に入ったばかりの騎馬がまだ「外」の印のままで、下の want から外れて乗り手が前の部品の人形（赤い筒の胴・棒の脚）へ戻って写った。
//   外の印の騎馬も焼いた乗り手のままにする（形・色・数は同じ。カメラの後ろは今までどおり描かない）。?f51kfoff=1 で入（既定 切）
// 12/28 T8（K1226h・K1753 の続き・司令塔の決め「騎馬の所だけ先に既定へ」）：カメラが回って騎馬が画面に入った最初のコマは、一歩前の u.offscreen の印が残っていて、
//   遠い騎馬の形をやめて古い部品の体へ戻していた（森部 18〜27 秒に騎馬 3 人が 6〜7 回、一コマずつ）。画面の外の印だけでは形をやめない。描く数はカメラの後ろを除く前の決めのまま。?t8kf=0 で前
const T8KF = typeof location === 'undefined' || !/[?&]t8kf=0(&|$)/.test(location.search);
const F51KFOFF = typeof location !== 'undefined' && /[?&]f51kfoff=1(&|$)/.test(location.search);
// 12/19 F15：?f15kaku=1（③一コマの馬上・秘め 71m・天王寺岡山 32〜42m・樫井 35m は皆 u.offscreen の印のまま）でも同じ扱い。前後写真の道具が同じコマで入れ替えるので KIBA_FAR.f15 を見る
{ let v = typeof location !== 'undefined' && /[?&]f15kaku=1(&|$)/.test(location.search); Object.defineProperty(KIBA_FAR, 'f15', { get: () => v || !!globalThis.__apx?.f15kaku, set: (x) => { v = !!x; }, enumerable: true, configurable: true }); }   // 12/24 F51：__apx.f15kaku（同じコマの前後の道具だけ・URL と OR）
const _v = new THREE.Vector3(), _inv = new THREE.Matrix4(), _f = new THREE.Vector3();
let pool = new Map(), poolScene = null;

// 近くの K697 の騎馬 u（骨の人 h）の今の姿を、鞍の入れ物の座標の形にする
function bake(u, h) {
  const sm = h.parts.k697;
  const lod = K697S.lod, far = lod && lod[lod.length - 1];
  if (!sm || !far || !sm.skeleton || !u.seat) return null;
  h.root.updateMatrixWorld(true);
  u.seat.updateMatrixWorld(false);
  _inv.copy(u.seat.matrixWorld).invert();
  const src = far.index.array, P = sm.geometry.attributes.position, UV = sm.geometry.attributes.uv;
  const map = new Map(), pos = [], uv = [], idx = new Uint16Array(src.length);
  for (let t = 0; t < src.length; t++) {
    const i = src[t];
    let j = map.get(i);
    if (j === undefined) {
      j = map.size; map.set(i, j);
      _v.fromBufferAttribute(P, i); sm.applyBoneTransform(i, _v); _v.applyMatrix4(sm.matrixWorld).applyMatrix4(_inv);
      if (!Number.isFinite(_v.x + _v.y + _v.z)) return null;
      pos.push(_v.x, _v.y, _v.z); uv.push(UV.getX(i), UV.getY(i));
    }
    idx[t] = j;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals(); g.computeBoundingSphere();
  // 鞍の上の人の背丈（0.5〜2.6m 上）でない時は焼き損ね（骨の古いコマ）として捨てる
  g.computeBoundingBox();
  const bb = g.boundingBox;
  if (!(bb.max.y - bb.min.y > 0.9 && bb.max.y - bb.min.y < 2.6 && Math.abs(bb.min.x) < 1.2 && Math.abs(bb.max.x) < 1.2)) { g.dispose(); return null; }
  return g;
}

// 書き出した焼き付け（u32 頂点数・面の番号の数／f32 位置 xyz／f32 uv／u16 面の番号）
function binGeo(b) {
  if (!b || b.byteLength < 8) return null;
  const u8 = b.byteOffset % 4 ? b.slice() : b, buf = u8.buffer, o = u8.byteOffset;
  const [n, ni] = new Uint32Array(buf, o, 2);
  if (!n || !ni || 8 + n * 20 + ni * 2 > u8.byteLength) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf.slice(o + 8, o + 8 + n * 12)), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf.slice(o + 8 + n * 12, o + 8 + n * 20)), 2));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(o + 8 + n * 20, o + 8 + n * 20 + ni * 2)), 1));
  g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}
// K564（11/29 クラウドさ・関ヶ原 iPhone 高 446秒の描く回数 356）：前は家の色（材質）ごとに束を分け、遠い騎馬が一騎ずつの家なら
//   八つの束を八回描いていた。材質は一つにし、漆・威・布の三色は一騎ごとの値（頂点の属性）で渡して一回で描く（色の見分けは前と同じ式）
let instMat = null;
function kfMaterial() {
  if (instMat && instMat.userData.base === K697S.baseMat) return instMat;
  const ref = k697SMaterial({});
  const m = K697S.baseMat.clone();
  m.side = THREE.DoubleSide;
  m.userData.base = K697S.baseMat;
  m.onBeforeCompile = (sh, r) => {
    ref.onBeforeCompile(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('uniform vec3 uLac, uOdo, uCloth;', 'varying vec3 uLac, uOdo, uCloth;');
    sh.vertexShader = 'attribute vec3 aKfLac, aKfOdo, aKfCloth;\nvarying vec3 uLac, uOdo, uCloth;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n uLac = aKfLac; uOdo = aKfOdo; uCloth = aKfCloth;');
  };
  m.customProgramCacheKey = () => 'k697sFar';
  instMat = m;
  return m;
}
const KF_COL = ['aKfLac', 'aKfOdo', 'aKfCloth'], KF_U = ['uLac', 'uOdo', 'uCloth'];
function slot(scene) {
  const mat = kfMaterial();
  let P = pool.get(mat);
  if (!P || P.im.instanceMatrix.count < P.n + 1) {
    const cap = Math.max(16, P ? P.im.instanceMatrix.count * 2 : 0);
    const geo = new THREE.BufferGeometry();
    geo.setIndex(KIBA_FAR.geo.index);
    for (const name in KIBA_FAR.geo.attributes) geo.setAttribute(name, KIBA_FAR.geo.attributes[name]);
    geo.boundingSphere = KIBA_FAR.geo.boundingSphere;
    for (const name of KF_COL) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
      if (P) a.array.set(P.im.geometry.attributes[name].array.subarray(0, P.n * 3));
      geo.setAttribute(name, a);
    }
    const im = new THREE.InstancedMesh(geo, mat, cap);
    im.name = 'k697KibaFar'; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.matrixAutoUpdate = false; im.count = 0;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // 形の頂点は焼き付けの形と共有（片付けで下ろすのは色の属性と入れ物だけ。dispose は束の形を下ろすので、頂点は KIBA_FAR.geo が持つ）
    if (P) { im.instanceMatrix.array.set(P.im.instanceMatrix.array.subarray(0, P.n * 16)); P.im.removeFromParent(); P.im.dispose(); }
    P = { im, n: P ? P.n : 0 }; pool.set(mat, P);
  }
  if (P.im.parent !== scene) scene.add(P.im);
  return P;
}

// K626（11/30 stall_kick 係 Mac）：この束は戦の最初のコマで初めて作られ、読み込みの終わりの最初の一枚でその場で描き方を組んでいた
//   （稲葉山 iPhone 見なし：読込の終わりに組んだ四つの一つ）。支度（battle_programs.js）へ同じ材質・同じ属性の一騎分の見本を渡す。
//   形は三角一つの借り物（描き方は形の中身で変わらない）。騎馬のいない戦・切った時は渡さない
export function kibaFarProgramSample(units) {
  if (!KIBA_FAR.on || !K697_ON.kiba || !K697S.ready || !K697S.baseMat) return null;
  if (!units?.some((u) => u.mounted && !u.isPlayer)) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.1, 0, 0, 0, 0.1, 0], 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  for (const name of KF_COL) geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(3), 3));
  const im = new THREE.InstancedMesh(geo, kfMaterial(), 1);
  im.name = 'k697KibaFarSample'; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true;
  return im;
}

// 12/01 K738（6章の手3）：毎コマの束の巡りは Map の for…of（入れ物を作る）でなく forEach に外の関数を渡す・兵の巡りは番号で読む（同じ順・同じ値）
function kfReset(P) { P.n = 0; }
function kfFlush(P) {
  P.im.count = P.n; P.im.visible = P.n > 0;
  if (P.n) { P.im.instanceMatrix.needsUpdate = true; for (let k = 0; k < KF_COL.length; k++) P.im.geometry.attributes[KF_COL[k]].needsUpdate = true; }
}

// 毎コマ（humans_runtime.js の updateHumans の終わり）：遠い騎馬の乗り手を焼き付けた形へ
// 12/11 改修02：戦の終わりに前の戦の場面を掴み続けない
export function kibaFarRelease() { for (const G of pool.values()) { try { G.im.removeFromParent(); G.im.dispose(); } catch (e) {} } pool = new Map(); poolScene = null; }
export function kibaFar(rt, tintOf) {
  const army = rt.army, cam = rt.camera, scene = rt.scene;
  if (!army || !cam || !scene) return;
  // 切った時（?k697kf=0・比べの旗 __apx.nokf）は、束を隠して前の人形へ戻す
  if (!KIBA_FAR.on || !K697_ON.kiba || typeof window !== 'undefined' && window.__apx?.nokf) {
    if (KIBA_FAR.n || pool.size) {
      for (const P of pool.values()) { P.n = 0; P.im.count = 0; P.im.visible = false; }
      for (const u of army.units) if (u._kf) { u._kf = false; if (!(u.human && u.human.root.visible) && !u.vatOn && !u.efuda && u.alive) { if (u.body) u.body.visible = true; if (u.legL) { u.legL.visible = true; u.legR.visible = true; } } }
      KIBA_FAR.n = 0;
    }
    return;
  }
  if (poolScene !== scene) { for (const P of pool.values()) { P.im.removeFromParent(); P.im.dispose(); } pool = new Map(); poolScene = scene; }
  pool.forEach(kfReset);
  if (!KIBA_FAR.geo && K697S.ready && !KIBA_FAR.live && !KIBA_FAR.binTried) {
    KIBA_FAR.binTried = true;
    assetBytes('k697_kiba_far').then((b) => { const g = binGeo(b); if (g && !KIBA_FAR.geo) { KIBA_FAR.geo = g; KIBA_FAR.from = 'bin'; } }).catch(() => { KIBA_FAR.binErr = true; });
  }
  if ((!KIBA_FAR.geo && KIBA_FAR.binErr || KIBA_FAR.live && !KIBA_FAR.liveGeo) && K697S.ready) {
    KIBA_FAR.wait = (KIBA_FAR.wait || 0) + 1;
    for (const u of army.units) {
      const h = u.human;
      if (!h || !h.k697 || h.k705 || !h.parts.k697 || !h.root.visible || !u.mounted || !u.alive || u.dying || !u.seat || h.root.parent !== u.seat || u.isPlayer) continue;
      // 駆ける・突く・斬る間の姿（前へかがむ）は焼かない。鞍に座って止まる・歩く騎馬から焼く（十五秒待っても無ければ、その時の姿で）
      if (KIBA_FAR.wait < 450 && ((u.moving || 0) > 0.25 || u.charging || u.atk || u.swing || u.hit || u.dodging)) continue;
      try { const g = bake(u, h); if (g) { if (KIBA_FAR.live) KIBA_FAR.liveGeo = g; else KIBA_FAR.geo = g; KIBA_FAR.from = u.type + ' ' + u.id; break; } } catch (e) { KIBA_FAR.err = String(e).slice(0, 120); KIBA_FAR.on = false; return; }
    }
  }
  const cx = cam.position.x, cz = cam.position.z;
  cam.getWorldDirection(_f);
  let n = 0;
  const AU = army.units;
  for (let ui = 0; ui < AU.length; ui++) {
    const u = AU[ui];
    const want = !!KIBA_FAR.geo && u.mounted && u.alive && !u.dying && !u.gone && !u.isPlayer && !!u.seat && !!u.mesh && u.mesh.visible && !u.camHidden && !u.imp && (T8KF || F51KFOFF || (KIBA_FAR.f15 && !globalThis.__apx?.f15farOff) || !u.offscreen) &&
      !(u.human && u.human.root.visible) && !u.vatOn && !u.efuda && (u.pos.x - cx) ** 2 + (u.pos.z - cz) ** 2 < FAR2 && k697SWant(u, u.look);
    if (!want) {
      if (u._kf) { u._kf = false; if (!(u.human && u.human.root.visible) && !u.vatOn && !u.efuda) { if (u.body) u.body.visible = true; if (u.legL) { u.legL.visible = true; u.legR.visible = true; } } }
      continue;
    }
    u._kf = true;
    if (u.body) u.body.visible = false;
    if (u.legL) { u.legL.visible = false; u.legR.visible = false; }
    // カメラの後ろ（前を向いた向きと逆の側）は描かない
    if ((u.pos.x - cx) * _f.x + (u.pos.z - cz) * _f.z < -6) continue;
    const U = (u._kfMat || (u._kfMat = k697SMaterial(tintOf(u.look)))).userData.k697U;
    const P = slot(scene), G = P.im.geometry.attributes;
    for (let k = 0; k < 3; k++) { const c = U[KF_U[k]].value, a = G[KF_COL[k]].array, o = P.n * 3; a[o] = c.r; a[o + 1] = c.g; a[o + 2] = c.b; }
    u.seat.updateWorldMatrix(true, false);   // 馬の背の揺れ・兵の位置はこのコマの物（一コマ遅れると駆ける騎馬から乗り手がずれる）
    P.im.setMatrixAt(P.n++, u.seat.matrixWorld);
    n++;
  }
  pool.forEach(kfFlush);
  KIBA_FAR.n = n;
}
