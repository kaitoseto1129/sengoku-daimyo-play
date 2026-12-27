// 動かない物の行列を毎コマ計算しない仕組み（携帯の重さ：シーンの走査の updateMatrixWorld が主だった）。
// 戦が始まって少しして、舞台の直下の塊（Group・Mesh）のうち、一定の間まったく動かなかった物の
// updateMatrixWorld を「毎コマは何もしない」物に差し替える（行列は凍らせた時点の値が残る）。
// 塊の中のどの節でも位置・回転・拡大・行列・子の数が変わったら、その塊は自動で元に戻る
// （門が開く・櫓が崩れる・柵が壊れる等は 4 コマ以内に気づいて普通の更新に戻る）。
// 見た目と動きは変えない。ほかの物から updateMatrixWorld(true) と呼ばれた時は普通に計算する。
import * as THREE from 'three';
import { staticPropBatch, staticPropInstances } from './props_batch.js';
import { MEM_TIGHT } from './settings.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SLICES = 4;          // 変化の見張りを何分割して回すか（一度に全部は見ない）
const WATCH_T = 1.2;       // 動かないと見なすまでの観察の長さ（戦の秒）
const START_T = 1.5;       // 戦が始まって何秒後から観察するか

// 自動更新を止めた行列は位置・回転・拡大と重複して控えず、携帯の見張りを増やさない。
const frozenAutomatic = new WeakSet();

function snapNode(o, out) {
  // 位置3・回転4・拡大3・子の数1・見える1、行列を直に触る物は行列16
  out.push(o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w,
    o.scale.x, o.scale.y, o.scale.z, o.children.length, o.visible ? 1 : 0);
  if (!o.matrixAutoUpdate && !frozenAutomatic.has(o)) { const e = o.matrix.elements; for (let i = 0; i < 16; i++) out.push(e[i]); }
}

// 一つの大きな城・林も途中で区切る。子をまとめて積まず、巡回の入れ物は深さ分だけ。
class TreeWalk {
  constructor(root) { this.stack = [root]; this.indices = [-1]; }
  next() {
    const stack = this.stack, indices = this.indices;
    while (stack.length) {
      const at = stack.length - 1, o = stack[at];
      if (indices[at] === -1) { indices[at] = 0; return o; }
      if (indices[at] >= o.children.length) { stack.pop(); indices.pop(); continue; }
      const child = o.children[indices[at]++];
      stack.push(child); indices.push(-1);
    }
    return null;
  }
}
function* snapTree(root) {
  const nodes = [], vals = [], offs = [], children = [], parents = [], orders = [];
  let count = 0;
  const walk = new TreeWalk(root);
  for (let o; (o = walk.next());) {
    const childList = o.children.slice();
    nodes.push(o); parents.push(o.parent); children.push(childList); offs.push(vals.length); snapNode(o, vals);
    // 復帰用の並び順も支度中に分けて作る。末端には表が不要。
    // 子が多い城も32節ずつ譲り、固定する一瞬に表と子ごとの配列をまとめて作らない。
    const order = childList.length ? new Map() : null;
    orders.push(order);
    for (let i = 0; i < childList.length; i++) {
      order.set(childList[i], i);
      if (++count % 32 === 0) yield;
    }
    if (++count % 32 === 0) yield;
  }
  return { nodes, vals, offs, children, parents, orders };
}

// 12/01 K738 stall_kick 係 Mac：設楽原 alloc_prof の上位（same 30コマ 1.2MB）。snapNode で控えの配列へ積み直さず、控えと直に比べる（同じ並び・同じ !==・同じ答え）
function sameNode(o, V, off) {
  const p = o.position, q = o.quaternion, c = o.scale;
  if (p.x !== V[off] || p.y !== V[off + 1] || p.z !== V[off + 2] || q.x !== V[off + 3] || q.y !== V[off + 4] || q.z !== V[off + 5] || q.w !== V[off + 6]
    || c.x !== V[off + 7] || c.y !== V[off + 8] || c.z !== V[off + 9] || o.children.length !== V[off + 10] || (o.visible ? 1 : 0) !== V[off + 11]) return false;
  if (!o.matrixAutoUpdate && !frozenAutomatic.has(o)) { const e = o.matrix.elements; for (let k = 0; k < 16; k++) if (e[k] !== V[off + 12 + k]) return false; }
  return true;
}
function same(root, s) {
  // 場面から外した部品も同じ控えで見張る。材質・形の差し替えは結合後の控えでも検知する。
  for (let i = 0; i < s.nodes.length; i++) {
    const o = s.nodes[i], children = s.children[i];
    if (o.parent !== s.parents[i] || o.children.length !== children.length) return false;
    for (let j = 0; j < children.length; j++) if (o.children[j] !== children[j]) return false;
    if (s.appearance && (o.geometry !== s.appearance[i].geometry || o.material !== s.appearance[i].material)) return false;
    if (!sameNode(o, s.vals, s.offs[i])) return false;
  }
  return true;
}

// 幟（userData.flag）は風の向きが変わると向き直る。塊の中にあると、そのたびに塊の全部が「動いた」と見なされて戻る。
//   凍らせる前に、塊の中の幟を舞台の直下へ移す（見た目の場所は変えない）
function* liftFlags(scene, root) {
  if (root._flagLift) return;
  const list = [];
  let count = 0;
  const walk = new TreeWalk(root);
  for (let o; (o = walk.next());) {
    if (o !== root && o.userData && o.userData.flag && o.userData.flag.isObject3D) list.push(o);
    if (++count % 32 === 0) yield;
  }
  for (const o of list) {
    if (o.parent) scene.attach(o);
    if (++count % 32 === 0) yield;
  }
  root._flagLift = true;
}
// 兵（動く物・まとめて描く時に行列を読まれる物）は凍らせない
// 12/19 F18（重さ・行列の巡り・?f18still=1 の時だけ・既定は切）：陣幕（props.js の commandPost）は中の布が描く前の処理（onBeforeRender）を持つため unitLike で丸ごと外れ、
//   動かないのに毎コマ行列を見回っていた（k06 で四つ×43 個＝見回り 1,314 の 13%・d07 で二つ 74 個。120 コマの間に位置・向き・世界の行列は一度も変わらない）。
//   陣幕は骨・皮の入った物（人）を含まない時だけ凍らせる候補に入れ、束ね（merge）はしない（布の処理は元の網のまま）。中が動けば今まで通り見張りが気づいて元へ戻す
const F18STILL = typeof location !== 'undefined' && /[?&]f18still=1(&|$)/.test(location.search);
function* skinLike(root) {
  const walk = new TreeWalk(root); let count = 0;
  for (let o; (o = walk.next());) { if (o.isSkinnedMesh || o.isBone || typeof o.userData?.open === 'function' || typeof o.userData?.fall === 'function' || o.userData?.noFreeze) return true; if (++count % 32 === 0) yield; }
  return false;
}
function* unitLike(root, moving) {
  if (root.userData?.flag) return true;
  let count = 0;
  const walk = new TreeWalk(root);
  for (let o; (o = walk.next());) {
    if (moving.has(o) || typeof o.userData?.open === 'function' || typeof o.userData?.fall === 'function' || o.isSkinnedMesh || o.isBone || (o.userData && (o.userData.lod || o.userData.noFreeze)) || (o.isMesh && o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender)) return true;
    if (++count % 32 === 0) yield;
  }
  return false;
}

// 材質の見た目の印：同じ作りの材質（物ごとに作り直した同じ色・同じ絵の材質）は一つにまとめてよい。
//   描く時の仕掛け（onBeforeCompile・描く前の処理）を持つ材質は、その材質だけで一つ（uuid）
// 12/25 fps-c（45〜65戦目の 20fps・?k1225sm=0 で前）：携帯（MEM_TIGHT）の景物の束ねは同じ形の物だけ（InstancedMesh）で、
//   同じ材質で形の違う小さな物（灯籠の竿と笠・鳥居の貫・台・俵）を一つずつ描いていた（真田 60 秒で 12 個・その場で 7 回多い）。
//   一つ 2,048 頂点までで配列が CPU に残っている物だけを、同じ材質・同じ区画（32m）で一つの網へ合わせる（世界の座標で焼く・一束 8,192 頂点まで）。
//   元の網は今まで通り隠すだけで捨てない（動いた・壊れた時は前と同じく束を解いて元へ戻す）。カメラの遮りの当たりは元の網で確かめる。
//   焼いた影の印（bakedShadowRoot：影の巡りで根を隠すためだけの印・static_light.js）だけを持つ舞台の直下の一つの網（俵・稲架・台）も候補にする（束も影の巡りでは隠れる）
const SM_OFF = typeof location !== 'undefined' && /[?&]k1225sm=0(&|$)/.test(location.search);   // 読み込みの時に MEM_TIGHT を見ない（vm で読む試しが落ちる）
const SM_V = 2048, SM_TOTAL = 8192, SM_ALL = 49152;   // 一つ・一束・一つの戦の合わせた頂点の上限（携帯の記憶。写しは一戦で約 1.5MB まで）
// 配列が CPU にあるか（GPU だけに移した・束へ写して手放した配列には触らない＝読み戻さない）
function smCpu(geo) {
  if (geo.attributes.position.count > SM_V) return false;
  for (const k in geo.attributes) { const a = geo.attributes[k]; if (a._gpuRef || a._sbLean || a._poolRef || !a.array || a.array.length < a.count * a.itemSize) return false; }
  const ix = geo.index; if (ix && (ix._gpuRef || ix._sbLean || ix._poolRef || !ix.array)) return false;
  // 焼く（世界の座標へ写す）属性は小数の配列だけ（gltfpack の量子化した整数の位置へ写すと桁があふれて形が壊れる）
  for (const k of ['position', 'normal', 'tangent']) { const at = geo.attributes[k]; if (at && !(at.array instanceof Float32Array)) return false; }
  return true;
}
// 合わせてよい材質：three の既定の下ごしらえに、世界と視点の座標だけを使う足し（夜の火の照り fire-fill・見通しの抜き camNear）だけが重なった物。
//   古び（bldg_weather の bwKind：家の中の高さ vBwLy で足元の泥と軒下の陰）・木目・草木の揺れなど物の中の座標を読む下ごしらえは、
//   世界の座標で焼くと絵が変わるので合わせない（上田の板・真田の灯籠の一組は古びの材質で外れる）
const SM_BASE = String(THREE.Material.prototype.onBeforeCompile);
function smMatOk(m) {
  if (!m || m.userData?.bwKind) return false;
  const parts = String(m.customProgramCacheKey()).split('|');
  if (parts[0] !== SM_BASE) return false;
  for (let i = 1; i < parts.length; i++) if (!/^(fire-fill|camNear|f17v)/.test(parts[i])) return false;
  return true;
}
// 形の違う物を一つの網へ（世界の座標で焼く）。当たり（カメラの遮り）は元の網で確かめる
function* staticPropMergeTight(items, material) {
  const parts = [];
  for (const o of items) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); parts.push(g); yield; }
  let geo = null;
  try { geo = mergeGeometries(parts, false); } finally { for (const g of parts) g.dispose(); }
  if (!geo) throw new Error('景物の形をまとめられない');
  geo.userData.noRestore = true;   // 解く時に GPU から読み戻さない（二度と使わない形）
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material);
  const boxes = items.map((o) => { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.clone().applyMatrix4(o.matrixWorld); });
  mesh.raycast = function (raycaster, hits) {
    for (let i = 0; i < items.length; i++) {
      if (!raycaster.ray.intersectsBox(boxes[i])) continue;
      const first = hits.length;
      THREE.Mesh.prototype.raycast.call(items[i], raycaster, hits);
      for (let j = first; j < hits.length; j++) hits[j].object = this;
    }
  };
  mesh.dispose = function () { this.geometry.dispose(); };
  mesh.userData.staticTight = items.length;
  return mesh;
}
const _baseCompile = THREE.Material.prototype.onBeforeCompile;
const _sigCache = new WeakMap();
function matSig(m) {
  let s = _sigCache.get(m);
  if (s) return s;
  if (m.onBeforeCompile !== _baseCompile || m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey || m.userData && Object.keys(m.userData).length) s = m.uuid;
  else {
    const t = (x) => (x ? x.uuid : '');
    s = [m.type, m.color && m.color.getHexString(), m.emissive && m.emissive.getHexString(), m.emissiveIntensity, m.roughness, m.metalness, m.vertexColors, m.side, m.flatShading, m.fog, m.alphaTest, m.opacity, m.wireframe,
      t(m.map), t(m.normalMap), t(m.roughnessMap), t(m.bumpMap), m.bumpScale, t(m.aoMap), t(m.emissiveMap), t(m.alphaMap), t(m.envMap), m.envMapIntensity, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.toneMapped, m.dithering].join('|');
  }
  _sigCache.set(m, s);
  return s;
}

export class StaticFreezer {
  constructor(scene, compactScenery = false, moving = () => []) {
    this.scene = scene;
    this.moving = moving;
    this.orders = new WeakMap();
    this.compactScenery = compactScenery;
    this.t = 0;
    this.phase = 0;          // 0: 開始待ち, 1: 観察中, 2: 凍らせた後
    this.observeJob = null;
    this.observeAt = 0;
    this.i = 0;
    this.t2 = 0;
    this.frozen = [];        // {root, snap}
    this.n = 0;
    // 戻った塊は、しばらく（12 秒）凍らせない。八度戻った塊は二度と凍らせない（一度だけ動いた陣などは、また止まれば凍らせる）
    //   弱い表にする：場面から外れて捨てた塊（兵の束の InstancedMesh など）を表が持ち続け、森部 4 分で 2700 個に増えていた（10/20）
    this.skip = { m: new WeakMap(), has: (c) => { const r = this.skip.m.get(c); return !!r && (r.n >= 8 || this.t - r.t < 12); } };
  }
  tick(dt) {
    this.t += dt;
    // 固定済みの景物は、新しい景物を調べている間も四コマ以内に変化を拾う。
    if (this.frozen.length) this.watch();
    if (this.phase === 0 && this.t >= START_T) {
      this.phase = 1;
      this.observeJob = this.observeSteps();
    } else if (this.phase === 2 && !this.observeJob && (this.t2 += dt) > 6) {
      this.t2 = 0;
      this.observeJob = this.observeSteps();
    }
    // 景物の調査と結合で二ミリ秒を目安に同じ枠を使う。大きな塊の調査も32節ずつ区切る。
    const end = performance.now() + 2;
    if (this.observeJob && this.t >= this.observeAt) {
      // 時計が粗い端末でも一コマ八塊まで。兵の数・動き・影は変えない。
      for (let i = 0; i < 8; i++) {
        const step = this.observeJob.next();
        if (step.done) {
          this.observeJob = null; this.observeAt = 0;
          this.phase = 2; this.t2 = 0;
          break;
        }
        if (step.value !== undefined) { this.observeAt = step.value; break; }
        if (performance.now() >= end) break;
      }
    }
    if (performance.now() < end) this.mergeTick(end);
  }
  *observeSteps() {
    const candidates = [];
    const moving = new Set(this.moving().map(s => s.mesh));
    // 幟の持ち上げで直下の並びが変わるので、巡回開始時の参照を使う。
    for (const c of this.scene.children.slice()) {
      if (c.userData && c.userData.f41skip) continue;   // 12/12 F41：?f41wall の武者走りの床は調べず、一歩も数えない（入切で巡回の歩みがずれ、結合の時と乱数がずれるため）
      if (c.parent === this.scene && !c._sf && !this.skip.has(c) &&
        !c.isLight && !c.isCamera && !c.isSprite && !c.isPoints && !c.isLine &&
        c.name !== 'unitBatch' && !(c.userData && (c.userData.noFreeze || c.userData.staticMerged)) && (F18STILL && c.userData?.commandPost && !(yield* skinLike(c)) || !(yield* unitLike(c, moving)))) {
        yield* liftFlags(this.scene, c);
        candidates.push({ root: c, snap: yield* snapTree(c) });
      }
      yield;
    }
    if (!candidates.length) return;
    // 最後に控えた景物にも十分な観察時間を取る。待つ間は結合の枠を空ける。
    yield this.t + WATCH_T;
    let n = 0;
    for (const k of candidates) {
      const c = k.root;
      if (c.parent === this.scene && !c._sf && !this.skip.has(c) && same(c, k.snap)) {
        const before = this.n;
        this.freeze(c, k.snap);
        n += this.n - before;
      }
      yield;
    }
    if (n) this.merge();
  }
  freeze(c, snap) {
    c.updateMatrixWorld(true);
    if (Object.prototype.hasOwnProperty.call(c, 'updateMatrixWorld')) return;   // 自前の更新を持つ物には触らない
    const orig = THREE.Object3D.prototype.updateMatrixWorld;
    c.updateMatrixWorld = function (force) { if (force === true) orig.call(this, true); };
    c._sf = true;
    for (let i = 0; i < snap.nodes.length; i++) {
      if (snap.orders[i]) this.orders.set(snap.nodes[i], snap.orders[i]);
    }
    // 復帰時に元の自動更新へ戻せるよう、固定前の指定を控える。
    const automatic = snap.nodes.map(o => o.matrixAutoUpdate);
    for (const o of snap.nodes) { if (o.matrixAutoUpdate) { o.updateMatrix(); frozenAutomatic.add(o); } o.matrixAutoUpdate = false; }
    // 凍らせた塊は舞台の毎コマの更新から外れる（hidden_skip.js）。隠れた部品の行列もここで一度だけ求めておく
    //   （後で見えた時に原点や古い場所に描かない。snap.nodes は親が子より先の並び）
    for (const o of snap.nodes) {
      if (o !== c && o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
      o.matrixWorldNeedsUpdate = false;
    }
    this.frozen.push({ root: c, snap, automatic, merged: F18STILL && !!c.userData?.commandPost });   // F18STILL：陣幕は束ねない（中の布の描く前の処理を元の網に残す）
    this.n++;
  }
  // 凍らせた景物を材質ごとにまとめ、末端の網を場面から外す。
  // 参照と変化の見張りは残し、壊れた時は束を外して元の形へ戻す。
  merge() {
    // iPhone は同じ形を共有する束だけ。形を複製する結合は GPU の容量を越えるため使わない。
    if (this.mergeJob) { this.mergeAgain = true; return; }
    this.mergeJob = this.mergeSteps();
  }
  mergeTick(end = performance.now() + 2) {
    if (!this.mergeJob) return;
    // 一節の調査・一部品の複製ごとに区切る。時計が粗い端末でも一コマ32手まで。
    for (let i = 0; i < 32; i++) {
      if (this.mergeJob.next().done) {
        this.mergeJob = null;
        if (this.mergeAgain) { this.mergeAgain = false; this.merge(); }
        break;
      }
      if (performance.now() >= end) break;
    }
  }
  *mergeSteps() {
    const groups = new Map();
    for (const rec of this.frozen.slice()) {
      if (rec.merged || !rec.root._sf) continue;
      rec.merged = true;
      let vis = true;
      for (let p = rec.root; p; p = p.parent) if (!p.visible) vis = false;
      if (!vis) continue;
      item: for (const o of rec.snap.nodes) {
        yield;
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || !o.visible) continue item;
        // 11/26 K675 Sanae：描かない層の物（static_batch.js の束に写した元の形・層 0）は混ぜない。混ぜると層 0 の塊（描かれない）ができ、
        //   元の形を隠すので束の側でも消えていた（稲葉山の iPhone の道で七つ）。束の元の形の配列も読み戻していた
        if (o.layers.mask === 0) continue item;
        // 親の網を隠して布や戸まで消さない。独自の影・当たり処理も元の網に任せる。
        if (MEM_TIGHT && (o.children.length || o.customDepthMaterial || o.customDistanceMaterial ||
          o.raycast !== THREE.Mesh.prototype.raycast || o.onBeforeShadow !== THREE.Object3D.prototype.onBeforeShadow ||
          o.onAfterShadow !== THREE.Object3D.prototype.onAfterShadow)) continue item;
        const mat = o.material, geo = o.geometry;
        if (!mat || Array.isArray(mat) || !mat.visible || mat.colorWrite === false || mat.transparent || mat.depthWrite === false || mat.userData.noMerge) continue item;
        if (!geo || !geo.attributes.position || geo.morphAttributes.position || geo.drawRange.start !== 0 || Number.isFinite(geo.drawRange.count)) continue item;
        // 束の容量は頂点数で取る。兵ごとの値や長さの違う属性を写すと配列をはみ出す。
        // 対応しない形は元の網で描き続け、場面から外さない。
        if (geo.isInstancedBufferGeometry) continue item;
        // three r160 の束が内部で使う属性は、元の形から持ち込めない。
        if (!MEM_TIGHT && geo.attributes.batchId) continue item;
        for (const k in geo.attributes) {
          const a = geo.attributes[k];
          if (a.isInstancedBufferAttribute || a.isInterleavedBufferAttribute || a.count !== geo.attributes.position.count) continue item;
        }
        if (o.renderOrder !== 0 || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) continue item;
        for (const k in o.userData) if (k !== 'camBlock' && !(MEM_TIGHT && !SM_OFF && k === 'bakedShadowRoot')) continue item;
        for (let p = o.parent; p && p !== this.scene; p = p.parent) if (!p.visible || p.userData.noMerge) continue item;
        if (o.matrixWorld.determinant() <= 0) continue item;
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        const sig = Object.keys(geo.attributes).sort().map((k) => { const a = geo.attributes[k]; return k + a.itemSize + (a.normalized ? 'n' : '') + (a._gpuRef ? a._gpuRef.ctor : a._sbLean ? a._sbLean.ctor : a.array.constructor).name; }).join(',') + (geo.index ? 'i' : 'x');
        const center = geo.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
        const shared = '|' + Math.floor(center.x / 32) + ',' + Math.floor(center.z / 32) + (MEM_TIGHT ? '|' + geo.uuid : '');
        const key = (MEM_TIGHT ? mat.uuid : matSig(mat)) + '|' + sig + '|' + ((o._sceneryCastShadow ?? o.castShadow) ? 1 : 0) + (o.receiveShadow ? 1 : 0) + '|' + (o.userData.camBlock ? 1 : 0) + '|' + o.layers.mask + shared;
        let g = groups.get(key);
        if (!g) { g = { mat, cast: o._sceneryCastShadow ?? o.castShadow, recv: o.receiveShadow, items: [], roots: new Set() }; groups.set(key, g); }
        g.items.push(o); g.roots.add(rec);
      }
    }
    // 12/25 fps-c（?k1225sm）：携帯で同じ形の仲間が無い物を、小さい形だけ同じ材質・同じ区画でまとめ直す（鍵の最後の「形の番号」を外す）
    if (MEM_TIGHT && !SM_OFF) {
      const re = new Map();
      for (const [key, g] of groups) {
        if (g.items.length !== 1 || !smCpu(g.items[0].geometry) || !smMatOk(g.mat)) continue;
        const k2 = key.slice(0, key.lastIndexOf('|'));
        let h = re.get(k2); if (!h) re.set(k2, h = []);
        h.push(key);
      }
      for (const [k2, keys] of re) {
        if (keys.length < 2) continue;
        let n = 0; const take = [];
        for (const key of keys) { const v = groups.get(key).items[0].geometry.attributes.position.count; if (n + v > SM_TOTAL || (this.smAll || 0) + n + v > SM_ALL) continue; n += v; take.push(key); }
        if (take.length < 2) continue;
        this.smAll = (this.smAll || 0) + n;
        const g0 = groups.get(take[0]);
        const tg = { mat: g0.mat, cast: g0.cast, recv: g0.recv, items: [], roots: new Set(), tight: true };
        for (const key of take) { const g = groups.get(key); tg.items.push(g.items[0]); for (const r of g.roots) tg.roots.add(r); groups.delete(key); }
        groups.set('tight|' + k2, tg);
      }
    }
    this.chunks = this.chunks || [];
    for (const g of groups.values()) {
      if (g.items.length < 2) continue;
      // 準備の前後で動いた物は古い位置で置かない。
      let valid = true;
      for (const r of g.roots) if (!this.frozen.includes(r) || r.root.parent !== this.scene || !same(r.root, r.snap)) { valid = false; break; }
      if (!valid) continue;
      let m;
      try {
        m = yield* (g.tight ? staticPropMergeTight(g.items, g.mat) : MEM_TIGHT ? staticPropInstances(g.items, g.mat) : staticPropBatch(g.items, g.mat));
      } catch (e) {
        // 描画済みの形は配列の保持状態も変わる。束作成が失敗しても元の網は隠さず、戦を続ける。
        console.warn('景物の束を作れないため元の形で描きます', e);
        continue;
      }
      for (const r of g.roots) if (!this.frozen.includes(r) || r.root.parent !== this.scene || !same(r.root, r.snap)) { valid = false; break; }
      if (!valid) { m.dispose(); continue; }
      m.castShadow = g.cast; m.receiveShadow = g.recv; m.updateMatrix(); m.matrixAutoUpdate = false; m.matrixWorldNeedsUpdate = false;
      m.layers.mask = g.items[0].layers.mask;
      m.userData.staticMerged = true;
      // まとめても外殻の判定を残す。家の壁が消えた候補のままになり、カメラが中へ入るのを防ぐ。
      m.userData.camBlock = g.items.some((o) => o.userData.camBlock);
      m.updateMatrixWorld = function () {};
      // 12/12 mini JPjoy t72（ぬるぬる）：束は戦の途中（六秒ごとの見回り）で出来る。束の形（Instanced/Batched）と見通しの抜き（camNear）は
      //   新しい描き方なので、場に出した最初のコマで組んで止まっていた（稲葉山 100 秒前後 getProgramParameter 311ms・一コマ 230〜470ms）。
      //   場に出す前に見通しの抜きを付け、裏（KHR_parallel_shader_compile）で組み上がるのを待ってから元と入れ替える。?sfprep=0 で前
      let prep;
      try { prep = globalThis.__sfPrep && globalThis.__sfPrep(m, this.scene); }
      catch (e) { m.dispose(); console.warn('景物の描画準備に失敗したため元の形で描きます', e); continue; }
      if (prep && typeof prep.then === 'function') {
        let fin = false, failed = false;
        prep.then((ready) => { failed = ready === false; fin = true; }, (e) => {
          failed = fin = true;
          console.warn('景物の描画準備に失敗したため元の形で描きます', e);
        });
        // 戦を片付けて待ちを中止した時も、まだ場面へ出していない束を返す。
        try { while (!fin) yield; }
        finally { if (!fin) m.dispose(); }
        if (failed) { m.dispose(); continue; }
        for (const r of g.roots) if (!this.frozen.includes(r) || r.root.parent !== this.scene || !same(r.root, r.snap)) { valid = false; break; }
        if (!valid) { m.dispose(); continue; }
      }
      this.scene.add(m);
      const ch = { mesh: m, items: g.items, roots: g.roots, detached: [] };
      for (const o of g.items) {
        // 子を持つ網や根元は参照する仕組みがあるため残す。末端の網は場面から外す。
        if (!MEM_TIGHT && o.parent && o.parent !== this.scene && !o.children.length) {
          ch.detached.push({ item: o, parent: o.parent });
          o.parent.remove(o);
        } else o.visible = false;
      }
      this.chunks.push(ch);
      for (const r of g.roots) {
        r.root._sfVersion = (r.root._sfVersion || 0) + 1;
        (r.chunks = r.chunks || []).push(ch);
        // 自分で隠した部品だけを控えへ反映し、次の見張りで解凍されるのを防ぐ。
        for (let i = 0; i < r.snap.nodes.length; i++) {
          const o = r.snap.nodes[i];
          r.snap.vals[r.snap.offs[i] + 10] = o.children.length;
          r.snap.vals[r.snap.offs[i] + 11] = o.visible ? 1 : 0;
          r.snap.children[i] = o.children.slice();
          r.snap.parents[i] = o.parent;
        }
        r.snap.appearance = r.snap.nodes.map(o => ({ geometry: o.geometry, material: o.material }));
      }
      this.mergedMeshes = (this.mergedMeshes || 0) + g.items.length;
      yield;
    }
  }
  // 起動できる環境でだけ手動で呼ぶ。同じ場面・視点を二度描き、兵の進行を挟まず前後を測る。
  // 通常の遊びでは追加の描画を行わない。値は renderer.info.render.calls の実測。
  compareDrawCalls(renderer, camera) {
    if (!MEM_TIGHT) return null;
    const chunks = (this.chunks || []).filter(ch => !ch.gone && ch.mesh.visible);
    const autoReset = renderer.info.autoReset, saved = [];
    for (const ch of chunks) {
      saved.push([ch.mesh, ch.mesh.visible]);
      for (const o of ch.items) saved.push([o, o.visible]);
    }
    try {
      renderer.info.autoReset = false;
      for (const ch of chunks) {
        ch.mesh.visible = false;
        for (const o of ch.items) o.visible = true;
      }
      renderer.info.reset(); renderer.render(this.scene, camera);
      const before = renderer.info.render.calls;
      for (const [o, visible] of saved) o.visible = visible;
      renderer.info.reset(); renderer.render(this.scene, camera);
      const after = renderer.info.render.calls;
      return { 結合前: before, 結合後: after, 減少: before - after };
    } finally {
      for (const [o, visible] of saved) o.visible = visible;
      renderer.info.autoReset = autoReset;
    }
  }
  dissolve(ch) {
    if (ch.gone) return;
    ch.gone = true;
    if (ch.mesh.parent) ch.mesh.parent.remove(ch.mesh);
    ch.mesh.dispose();
    const parents = new Set();
    for (const d of ch.detached) if (!d.item.parent) { d.parent.add(d.item); parents.add(d.parent); }
    for (const parent of parents) {
      const order = this.orders.get(parent);
      parent.children.sort((a, b) => (order.get(a) ?? Infinity) - (order.get(b) ?? Infinity));
    }
    // 他の束に残っている末端の部品も、引き続き見張りの控えに含める。
    for (const o of ch.items) if (!ch.detached.some(d => d.item === o)) o.visible = true;
    for (const r of ch.roots) {
      for (let i = 0; i < r.snap.nodes.length; i++) {
        const o = r.snap.nodes[i];
        r.snap.vals[r.snap.offs[i] + 10] = o.children.length;
        r.snap.vals[r.snap.offs[i] + 11] = o.visible ? 1 : 0;
        r.snap.children[i] = o.children.slice();
        r.snap.parents[i] = o.parent;
      }
    }
  }
  thaw(rec) {
    if (rec.chunks) for (const ch of rec.chunks) this.dissolve(ch);
    for (let i = 0; i < rec.snap.nodes.length; i++) {
      const o = rec.snap.nodes[i]; o.matrixAutoUpdate = rec.automatic[i]; frozenAutomatic.delete(o);
    }
    delete rec.root.updateMatrixWorld; rec.root._sf = false;
    rec.root.updateMatrixWorld(true);
    { const r = this.skip.m.get(rec.root) || { n: 0, t: 0 }; r.n++; r.t = this.t; this.skip.m.set(rec.root, r); }
    this.n--;
  }
  // 凍らせた塊を 1/SLICES ずつ見張る。変わった塊は元に戻す
  watch() {
    const F = this.frozen;
    const s = this.i++ % SLICES;
    for (let k = F.length - 1; k >= 0; k--) {
      if ((k % SLICES) !== s) continue;
      const rec = F[k];
      if (rec.root.parent !== this.scene || !same(rec.root, rec.snap)) {
        this.thaw(rec);
        F.splice(k, 1);
      }
    }
  }
  // 外から「いま動かした」と知らせる時（使わなくてもよい）
  thawAll() {
    if (this.observeJob) this.observeJob.return();
    this.observeJob = null; this.observeAt = 0;
    // 途中まで複製した形も解放する。片付け後に古い結合を置かない。
    if (this.mergeJob) this.mergeJob.return();
    this.mergeJob = null; this.mergeAgain = false;
    for (const rec of this.frozen) this.thaw(rec);
    this.frozen.length = 0;
  }
}
