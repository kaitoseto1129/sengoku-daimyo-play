// 人の処理：骨を場面の木から外す。外部向けの入口は humans.js。
// 骨（六十本ほど）は親の指し先だけ残し、親の子の並びから外す。描く側（projectObject・影）と行列の更新（updateMatrixWorld）は骨を辿らない。
// 骨の行列は、骨の根元の親（Character）が親から子の順の平らな並びで一度に求める。骨に付いた部品（兜・顔・得物・指物の持ち手・草摺）は、
// 骨ごとの「受け」（同じ親の子）へ移し、受けの行列は骨の行列を写す。getWorldPosition・IK は親の指し先で今まで通り求まる。
import * as THREE from 'three';
import { WORLD } from './humans_context.js';
import { F18F64, f64 } from './mat_mul.js';   // 12/12 F18：骨の行列を Float64Array に（?f18f64=1・既定は切）

const O3 = THREE.Object3D.prototype;
const TIPS = new Set(['LeftHand', 'RightHand', 'LeftToeBase', 'RightToeBase', 'Head']);
const isSk = (o) => !!o && (o.isBone || /^mixamorig/.test(o.name));
const bname = (o) => o.name.replace(/^mixamorig:?/, '');

// 隠れた子は飛ばす（hidden_skip.js と同じ決まり）
function walkChildren(o, force) {
  const ch = o.children;
  for (let i = 0, l = ch.length; i < l; i++) {
    const c = ch[i];
    if (c.visible === false && !c.isLight && !c.isCamera) { c.matrixWorldNeedsUpdate = true; continue; }
    if (c.matrixWorldAutoUpdate === true || force === true) c.updateMatrixWorld(force);
  }
}
// 11/15 K314：骨の行列の掛け算を自前の一つの関数で。three の multiplyMatrices は場面の全部から色々な形で呼ばれて最適化が外れ、
//   関ヶ原で毎秒140MB の数の箱詰め（使い捨て）を出していた。骨だけはここを通し、同じ形の呼びにそろえる
function mulMW(out, a, b) {
  const ae = a.elements, be = b.elements, te = out.elements;
  const a11 = ae[0], a12 = ae[4], a13 = ae[8], a14 = ae[12];
  const a21 = ae[1], a22 = ae[5], a23 = ae[9], a24 = ae[13];
  const a31 = ae[2], a32 = ae[6], a33 = ae[10], a34 = ae[14];
  const a41 = ae[3], a42 = ae[7], a43 = ae[11], a44 = ae[15];
  for (let c = 0; c < 16; c += 4) {
    const b1 = be[c], b2 = be[c + 1], b3 = be[c + 2], b4 = be[c + 3];
    te[c] = a11 * b1 + a12 * b2 + a13 * b3 + a14 * b4;
    te[c + 1] = a21 * b1 + a22 * b2 + a23 * b3 + a24 * b4;
    te[c + 2] = a31 * b1 + a32 * b2 + a33 * b3 + a34 * b4;
    te[c + 3] = a41 * b1 + a42 * b2 + a43 * b3 + a44 * b4;
  }
}
// 11/16 K314：骨の絵（boneMatrices）も同じ掛け算を直に書く。three の Skeleton.update は multiplyMatrices＋toArray を骨ごとに呼び、
//   天王寺・岡山のパソコンで multiplyMatrices の自分の時間の約二割がここだった。計算は同じ（骨の世界行列 × 逆行列）
if (!THREE.Skeleton.prototype.__fastUpdate) {
  THREE.Skeleton.prototype.__fastUpdate = true;
  const I16 = new THREE.Matrix4().elements;
  THREE.Skeleton.prototype.update = function () {
    const bones = this.bones, inv = this.boneInverses, out = this.boneMatrices;
    for (let i = 0, il = bones.length; i < il; i++) {
      const ae = bones[i] ? bones[i].matrixWorld.elements : I16, be = inv[i].elements, o = i * 16;
      const a11 = ae[0], a12 = ae[4], a13 = ae[8], a14 = ae[12];
      const a21 = ae[1], a22 = ae[5], a23 = ae[9], a24 = ae[13];
      const a31 = ae[2], a32 = ae[6], a33 = ae[10], a34 = ae[14];
      const a41 = ae[3], a42 = ae[7], a43 = ae[11], a44 = ae[15];
      for (let c = 0; c < 16; c += 4) {
        const b1 = be[c], b2 = be[c + 1], b3 = be[c + 2], b4 = be[c + 3];
        out[o + c] = a11 * b1 + a12 * b2 + a13 * b3 + a14 * b4;
        out[o + c + 1] = a21 * b1 + a22 * b2 + a23 * b3 + a24 * b4;
        out[o + c + 2] = a31 * b1 + a32 * b2 + a33 * b3 + a34 * b4;
        out[o + c + 3] = a41 * b1 + a42 * b2 + a43 * b3 + a44 * b4;
      }
    }
    if (this.boneTexture !== null) this.boneTexture.needsUpdate = true;
  };
}
// 骨の根元の親：自分の行列 → 骨の並び → 子（皮・受け）
// 11/18 位置・向き・大きさが前のコマと同じなら compose を省く（three の updateMatrix は毎回「世界も直せ」の印を立て、止まった骨まで毎コマ掛け算していた）
function trsMat(o) {
  const p = o.position, q = o.quaternion, s = o.scale;
  let c = o._mwTRS;
  if (c && c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q._x && c[4] === q._y && c[5] === q._z && c[6] === q._w &&
      c[7] === s.x && c[8] === s.y && c[9] === s.z) return;
  o.updateMatrix();
  if (!c) c = o._mwTRS = new Float64Array(10);
  c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w; c[7] = s.x; c[8] = s.y; c[9] = s.z;
}
function anchorMW(force) {
  if (this.matrixAutoUpdate) trsMat(this);
  if (this.matrixWorldNeedsUpdate || force) {
    if (this.parent === null) this.matrixWorld.copy(this.matrix);
    else mulMW(this.matrixWorld, this.parent.matrixWorld, this.matrix);   // 12/05 F18：直した印も進める（?f18ik）
    this._wst = ++globalThis.__f18wst;
    this.matrixWorldNeedsUpdate = false;
    force = true;
  }
  syncRig(this._rig, force);
  walkChildren(this, force);
}
function syncRig(R, force) {
  if (R.stale) buildList(R);
  const L = R.list, P = R.par, D = R.dirty, T = R.tip, h = R.h;
  // 遠い人（lodFar）で、このコマに骨を動かしていなければ、指・つま先・頭の先の骨は辿らない（tipMW と同じ）
  const skip = !!(h && h.lodFar && !h.skelDirty && !WORLD?.def.fullTipMatrices);
  const NV = R.never;   // 皮に効かず物も付かない末端の骨（馬の *_end）は求めない（detachRig の never）
  for (let i = 0, n = L.length; i < n; i++) {
    const b = L[i], p = P[i];
    if (NV !== null && NV[i] === 1) { D[i] = 0; continue; }
    if (skip && T[i]) { D[i] = 0; continue; }
    let d = p < 0 ? force : D[p] === 1;
    if (b.matrixAutoUpdate) trsMat(b);
    if (b.matrixWorldNeedsUpdate || d) {
      mulMW(b.matrixWorld, b.parent.matrixWorld, b.matrix);   // 12/05 F18：直した印も進める（?f18ik）
      b._wst = ++globalThis.__f18wst;
      b.matrixWorldNeedsUpdate = false;
      d = true;
    }
    D[i] = d ? 1 : 0;
  }
}
// 受け：骨の行列を写し、変わった時だけ子を直す
function sockMW(force) {
  const b = this._bone, a = this.matrixWorld.elements, e = b.matrixWorld.elements;
  let changed = force === true || this.matrixWorldNeedsUpdate;
  if (!changed) for (let i = 0; i < 16; i++) if (a[i] !== e[i]) { changed = true; break; }
  if (changed) this.matrixWorld.copy(b.matrixWorld);
  this.matrixWorldNeedsUpdate = false;
  walkChildren(this, changed);
}
function sockWM(updateParents, updateChildren) {
  const b = this._bone;
  if (updateParents) b.updateWorldMatrix(true, false);
  this.matrixWorld.copy(b.matrixWorld);
  if (updateChildren) for (const c of this.children) c.updateWorldMatrix(false, true);
}
function sockOf(b) {
  if (b._sock) return b._sock;
  const R = b._rig, s = new THREE.Group();
  s.name = 'sock:' + bname(b);
  s.matrixAutoUpdate = false;
  s._bone = b; s.userData.boneSock = true;
  if (F18F64) { f64(s.matrix); f64(s.matrixWorld); }   // 12/12 F18：受けも骨と同じ
  s.updateMatrixWorld = sockMW; s.updateWorldMatrix = sockWM;
  b._sock = s; R.socks.push(s);
  if (R.neverOf) R.stale = true;   // 求めない骨に部品が付いたら、並びを作り直して求める側へ戻す
  O3.add.call(R.anchor, s);
  if (R.h && R.bind) R.bind(R.h, s);
  s.matrixWorld.copy(b.matrixWorld);
  return s;
}
// 骨の add：骨は骨の下へ（並びを作り直す）、部品は受けへ
function boneAdd(...objs) {
  for (const o of objs) {
    if (!o || o === this) continue;
    if (isSk(o)) { O3.add.call(this, o); adopt(this._rig, o); this._rig.stale = true; }
    else sockOf(this).add(o);
  }
  return this;
}
function boneRemove(...objs) {
  for (const o of objs) {
    if (!o) continue;
    if (o.parent === this) O3.remove.call(this, o);
    else if (this._sock && o.parent === this._sock) this._sock.remove(o);
  }
  return this;
}
// 12/12 クラウドせ（重さ・全戦）：骨に後から足す印（受け・行列の印・IK の控え）の順が骨ごとにまちまちで、天王寺 40秒の骨 1,749 本が八つの型に割れていた。
//   毎コマ骨を辿る所（humans_animate.js の BP.updateWorldMatrix・ikStamp、humans_pose.js applyWorldRot）が型の多い遅い読み書きになるので、
//   骨を並びに入れる時に同じ順で「無し（undefined）」を置いて型を一つにそろえる。値は前と同じ無し＝働きは同じ。?k1212bm=0 で前
const K1212BM = !(typeof location !== 'undefined' && /[?&]k1212bm=0(&|$)/.test(location.search));
function bmInit(o) {
  if (!('_sock' in o)) o._sock = undefined;
  if (!('_wst' in o)) o._wst = undefined;
  if (!('_ro' in o)) o._ro = undefined;
  if (!('_fresh' in o)) o._fresh = undefined;
  if (!('_ikp' in o)) o._ikp = undefined;
  if (!('_ikps' in o)) o._ikps = undefined;
  if (!('_ikws' in o)) o._ikws = undefined;
  if (!('_ikm' in o)) o._ikm = undefined;
}
function adopt(R, b) {
  b.traverse((o) => {
    if (!isSk(o) || o._rig === R) return;
    o._rig = R;
    o.add = boneAdd; o.remove = boneRemove;
    if (K1212BM) bmInit(o);
    if (F18F64) { f64(o.matrix); f64(o.matrixWorld); }   // 12/12 F18：骨の行列は作る時に一度だけ Float64Array へ（同じ数・書く時に箱を作らない）
  });
}
function buildList(R) {
  const list = [], par = [], tip = [];
  const rec = (b, p, t) => {
    const i = list.length;
    list.push(b); par.push(p); tip.push(t ? 1 : 0);
    // 先の骨（手・つま先・頭）の子のうち、揺れる骨（sw）と骨でない節（_End）は辿り、ほかの骨（指）は飛ばす。tipMW と同じ
    const isTip = b.isBone && TIPS.has(bname(b));
    for (const c of b.children) if (isSk(c)) rec(c, i, t || (isTip && c.isBone && !c.name.startsWith('sw')));
  };
  for (const top of R.tops) rec(top, -1, false);
  R.list = list; R.par = Int16Array.from(par); R.tip = Uint8Array.from(tip); R.dirty = new Uint8Array(list.length);
  // 求めない骨：never が「はい」と言い、骨の子も受け（付いた部品）も無い末端の骨だけ
  R.never = R.neverOf ? Uint8Array.from(list, (b) => (R.neverOf(b) && !b._sock && !b.children.some(isSk) ? 1 : 0)) : null;
  R.stale = false;
}
// 人を作り終えた所で一度だけ呼ぶ（bindHumanBounds の前）
export function detachBones(h, bind) { h.rigs = detachAt(h, h.model, bind, null); }
// 11/29 K736・K737（クラウド重さ）：人でない骨の木（骨の入った馬・百本）も同じ平らな並びで求める。
//   馬は乗る将・騎馬武者の数だけ（携帯で十六頭まで）あり、骨が場面の木に残っていたので、毎コマ行列の更新（一頭二回：driveHorse と描く前）・
//   描く側の走査（projectObject・影・束の walk）が百本ずつ辿っていた。never(骨)＝皮に効かない末端の骨は求めない。返すのは骨の組の並び
export function detachRig(root, never = null) { return detachAt(null, root, null, never); }
function detachAt(h, model, bind, neverOf) {
  const anchors = new Map();
  model.traverse((o) => {
    if (!isSk(o) || isSk(o.parent)) return;
    const a = o.parent;
    if (!anchors.has(a)) anchors.set(a, []);
    anchors.get(a).push(o);
  });
  const rigs = [];
  for (const [a, tops] of anchors) {
    const R = { h, anchor: a, tops, list: null, par: null, tip: null, dirty: null, never: null, neverOf, stale: true, bind, socks: [] };
    for (const t of tops) adopt(R, t);
    // 骨に付いた部品を受けへ移す（行列は骨から見たまま）
    const moves = [];
    for (const t of tops) t.traverse((o) => { if (isSk(o)) for (const c of o.children) if (!isSk(c)) moves.push([o, c]); });
    for (const t of tops) {
      const i = a.children.indexOf(t);
      if (i >= 0) a.children.splice(i, 1);   // 親の指し先（t.parent）は残す
    }
    a._rig = R; a.updateMatrixWorld = anchorMW;
    if (F18F64) { f64(a.matrix); f64(a.matrixWorld); }   // 12/12 F18：骨の根元の親も
    buildList(R);
    for (const [b, c] of moves) {
      const s = sockOf(b);
      O3.remove.call(b, c);
      O3.add.call(s, c);
    }
    rigs.push(R);
  }
  return rigs;
}
// 動かす途中に骨の世界の行列だけを今にする（根元から骨の親までの数段と骨の並び。部品は描く前の更新で直る）
function chainMW(o) {
  if (o.matrixAutoUpdate) o.updateMatrix();
  if (o.parent === null) o.matrixWorld.copy(o.matrix);
  else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
  o._wst = ++globalThis.__f18wst;   // 12/05 F18：直した印（?f18ik）
  o.matrixWorldNeedsUpdate = true;   // 子（皮・受け）は描く前の更新で直す
}
export function syncBones(h) {
  if (!h.rigs) { h.root.updateMatrixWorld(true); return; }
  chainMW(h.root);
  for (const R of h.rigs) {
    if (!R.chain) { R.chain = []; for (let o = R.anchor; o && o !== h.root; o = o.parent) R.chain.unshift(o); }
    for (const o of R.chain) chainMW(o);
    syncRig(R, true);
  }
}
// 骨だけを直した後（根元の更新を省いた時）、受けを骨に合わせる
export function refreshSocks(h) { for (const R of h.rigs || []) for (const s of R.socks) if (s.parent) s.updateMatrixWorld(false); }
// 人の骨の数（確かめ用）
// 骨に付けた物の入れ物（受け）。部品の親を骨と比べる所で使う
export function boneHolder(b) { return b && b._sock || b; }
