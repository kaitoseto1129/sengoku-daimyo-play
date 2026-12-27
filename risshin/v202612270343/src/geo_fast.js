// 12/12 クラウドわ（K365 重さ・全戦共通・作り捨て）：形を組む時の three の三つの手を、平らな属性では配列を直に読む版にする。
//   元：Box3.setFromBufferAttribute（computeBoundingBox・computeBoundingSphere の囲みの箱）・computeBoundingSphere の半径の輪・
//   computeVertexNormals は、一点ごとに getX・getY・getZ（fromBufferAttribute）を通し、Chrome（V8）で一つ読む度に数の箱を作っていた
//   （関ヶ原 iPhone 横の真似 40〜70秒で getX・getY・getZ 合わせて 71MB の作り捨て・一位の呼び手が setFromBufferAttribute 27MB・computeVertexNormals 12MB）。
//   計算の順と式は three r160 と同じ（Math.min・Math.max・同じ掛け算の順・Float32 へ書く所も同じ）＝答えは同じ。
//   正規化した属性・交ぜた属性（Interleaved）・itemSize が 3 でない物・morph のある形は元の手のまま。?k1212gf=0 で前
import * as THREE from 'three';
const ON = !(typeof location !== 'undefined' && /[?&]k1212gf=0/.test(location.search));
const flat3 = (a) => a && a.isBufferAttribute && !a.isInterleavedBufferAttribute && !a.isGLBufferAttribute && !a.normalized && a.itemSize === 3 && a.array && a.array.length >= a.count * 3;

// 輪だけを小さな手に分ける（形の物は種類が多く、this を読む大きな手は V8 の最適化が取り消され続ける。輪は型付き配列だけを読むので最適化が保たれる）
const R = new Float64Array(7);
function boxLoop(A, l) {
  let nx = +Infinity, ny = +Infinity, nz = +Infinity, xx = -Infinity, xy = -Infinity, xz = -Infinity;
  for (let i = 0; i < l; i += 3) {
    const x = A[i], y = A[i + 1], z = A[i + 2];
    nx = Math.min(nx, x); ny = Math.min(ny, y); nz = Math.min(nz, z);
    xx = Math.max(xx, x); xy = Math.max(xy, y); xz = Math.max(xz, z);
  }
  R[0] = nx; R[1] = ny; R[2] = nz; R[3] = xx; R[4] = xy; R[5] = xz;
}
// 12/25 F41（?f41gf=1・既定は切）：比叡山の開戦 3 秒の割り当ての一位（boxLoop・radLoop 計 167MB）は、Float32Array とほかの型の配列が同じ輪に来て
//   V8 の最適化が外れ、一つ読む度に数の箱を作っていた（まとめ焼き static_batch の weld・倒れた形の bendFallen が新しい形の囲みを計る度）。
//   Float32Array 専用の写しの輪へ分ける（式・順は同じ＝答えは一桁も変わらない）。
//   もう一つの元（Chrome の --trace-deopt）：初めて呼ぶのが大きな形だと、輪の中で最適化（OSR）され、輪の後の R[0]=… の書き込みに型の手がかりが無いまま
//   『Insufficient type feedback for generic keyed access』で最適化が外れ続けた（17回）。読み込み時に小さな形で一度ずつ回して手がかりを作る
const F41GF = typeof location !== 'undefined' && /[?&](f41gf|f76gc)=1(&|$)/.test(location.search);   // 12/26 F76：?f76gc=1 でも入
function boxLoopF(A, l) {
  // 輪の中の六つの数を Float64Array に置く（Maglev が輪の数を毎回箱に入れて作り捨てるのを避ける。Math.min・Math.max の順は同じ＝答えは同じ）
  R[0] = +Infinity; R[1] = +Infinity; R[2] = +Infinity; R[3] = -Infinity; R[4] = -Infinity; R[5] = -Infinity;
  for (let i = 0; i < l; i += 3) {
    const x = A[i], y = A[i + 1], z = A[i + 2];
    R[0] = Math.min(R[0], x); R[1] = Math.min(R[1], y); R[2] = Math.min(R[2], z);
    R[3] = Math.max(R[3], x); R[4] = Math.max(R[4], y); R[5] = Math.max(R[5], z);
  }
}
function radLoopF(A, l, cx, cy, cz) {
  R[6] = 0;   // 輪の数を Float64Array に置く（上と同じ訳・式は同じ）
  for (let i = 0; i < l; i += 3) { const dx = cx - A[i], dy = cy - A[i + 1], dz = cz - A[i + 2]; R[6] = Math.max(R[6], dx * dx + dy * dy + dz * dz); }
  return R[6];
}
if (F41GF) { try { const a = new Float32Array(9), b = new Float64Array(9); for (let k = 0; k < 2; k++) { boxLoopF(a, 9); radLoopF(a, 9, 0, 0, 0); boxLoop(b, 9); radLoop(b, 9, 0, 0, 0); } } catch (e) { /* 手がかり無しでも動く */ } }
const boxOf = (A, l) => (F41GF && A instanceof Float32Array ? boxLoopF(A, l) : boxLoop(A, l));
const radOf = (A, l, cx, cy, cz) => (F41GF && A instanceof Float32Array ? radLoopF(A, l, cx, cy, cz) : radLoop(A, l, cx, cy, cz));
function radLoop(A, l, cx, cy, cz) {
  let m = 0;
  for (let i = 0; i < l; i += 3) { const dx = cx - A[i], dy = cy - A[i + 1], dz = cz - A[i + 2]; m = Math.max(m, dx * dx + dy * dy + dz * dz); }
  return m;
}
function nrmIdx(P, N, I, il) {
  for (let i = 0; i < il; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const bx = P[b], by = P[b + 1], bz = P[b + 2];
    const cbx = P[c] - bx, cby = P[c + 1] - by, cbz = P[c + 2] - bz, abx = P[a] - bx, aby = P[a + 1] - by, abz = P[a + 2] - bz;
    const x = cby * abz - cbz * aby, y = cbz * abx - cbx * abz, z = cbx * aby - cby * abx;
    // three は nA・nB・nC を先に三つとも読み、足して A・B・C の順に書く（同じ点が一つの面に二度出る時もこの順で同じ答え）
    const ax = N[a] + x, ay = N[a + 1] + y, az = N[a + 2] + z, b2x = N[b] + x, b2y = N[b + 1] + y, b2z = N[b + 2] + z, c2x = N[c] + x, c2y = N[c + 1] + y, c2z = N[c + 2] + z;
    N[a] = ax; N[a + 1] = ay; N[a + 2] = az; N[b] = b2x; N[b + 1] = b2y; N[b + 2] = b2z; N[c] = c2x; N[c + 1] = c2y; N[c + 2] = c2z;
  }
}
function nrmSoup(P, N, l) {
  for (let i = 0; i < l; i += 3) {
    const a = i * 3, b = a + 3, c = a + 6;
    const bx = P[b], by = P[b + 1], bz = P[b + 2];
    const cbx = P[c] - bx, cby = P[c + 1] - by, cbz = P[c + 2] - bz, abx = P[a] - bx, aby = P[a + 1] - by, abz = P[a + 2] - bz;
    const x = cby * abz - cbz * aby, y = cbz * abx - cbx * abz, z = cbx * aby - cby * abx;
    N[a] = x; N[a + 1] = y; N[a + 2] = z; N[b] = x; N[b + 1] = y; N[b + 2] = z; N[c] = x; N[c + 1] = y; N[c + 2] = z;
  }
}
// normalizeNormals：Vector3.normalize＝length() || 1 で割る（×1/len）
function nrmNorm(N, n3) {
  for (let j = 0; j < n3; j += 3) {
    const x = N[j], y = N[j + 1], z = N[j + 2], k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    N[j] = x * k; N[j + 1] = y * k; N[j + 2] = z * k;
  }
}
if (ON) {
  const B3 = THREE.Box3.prototype, sfba0 = B3.setFromBufferAttribute;
  B3.setFromBufferAttribute = function (attr) {
    if (!flat3(attr)) return sfba0.call(this, attr);
    boxOf(attr.array, attr.count * 3);
    this.min.set(R[0], R[1], R[2]); this.max.set(R[3], R[4], R[5]);
    return this;
  };
  const G = THREE.BufferGeometry.prototype, cbs0 = G.computeBoundingSphere, cvn0 = G.computeVertexNormals;
  const BOX = new THREE.Box3();
  G.computeBoundingSphere = function () {
    const pos = this.attributes.position;
    if (!flat3(pos) || this.morphAttributes.position) return cbs0.call(this);
    if (this.boundingSphere === null) this.boundingSphere = new THREE.Sphere();
    const c = this.boundingSphere.center;
    BOX.setFromBufferAttribute(pos); BOX.getCenter(c);
    this.boundingSphere.radius = Math.sqrt(radOf(pos.array, pos.count * 3, c.x, c.y, c.z));
    if (isNaN(this.boundingSphere.radius)) console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.', this);
  };
  G.computeVertexNormals = function () {
    const index = this.index, pos = this.getAttribute('position');
    let nrm = this.getAttribute('normal');
    if (!flat3(pos) || (nrm !== undefined && (!flat3(nrm) || !(nrm.array instanceof Float32Array) || nrm.count !== pos.count))
      || (index ? index.isInterleavedBufferAttribute || index.normalized || index.itemSize !== 1 || index.count % 3 !== 0 : pos.count % 3 !== 0)) return cvn0.call(this);
    if (nrm === undefined) { nrm = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3); this.setAttribute('normal', nrm); }
    const n3 = nrm.count * 3;
    nrm.array.fill(0, 0, n3);
    if (index) nrmIdx(pos.array, nrm.array, index.array, index.count); else nrmSoup(pos.array, nrm.array, pos.count);
    nrmNorm(nrm.array, n3);
    nrm.needsUpdate = true;
  };
}
export const GEO_FAST = ON;
