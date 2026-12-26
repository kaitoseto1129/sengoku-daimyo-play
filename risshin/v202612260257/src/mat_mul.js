// 11/16 K314：行列の掛け算（out = a × b）を一つの形の関数で。three の multiplyMatrices は場面のあちこちから色々な形で呼ばれて最適化が外れ、
//   天王寺・岡山のパソコンで自分の時間の一番（約7%）だった。毎コマ全部の物を辿る所（hidden_skip・骨の IK）だけここを通す。計算は同じ
export function mulMW(out, a, b) {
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
  return out;
}
// 12/12 F18（重さ・骨の人の毎コマの割り当て）：骨の行列の数の並びを、作る時に一度だけ倍精度の型付き配列（Float64Array）へ写す。
//   戦の途中で頁じゅうの行列の並びが「物の並び」に化けると（f18_field_cull_1205.md 二十二章）、骨を一本書くたびに数の箱を作っていた。
//   Float64Array は JS の数と同じ 64 ビットの数を持つので、読む値・掛け算の答えは前と同じ（一つも変わらない）。化けないので箱を作らない。
//   ?f18f64=1 で入る（既定は切）
export const F18F64 = typeof location !== 'undefined' && /[?&](f18f64|f88gc)=1(&|$)/.test(location.search);
export function f64(m) { if (m && m.elements && !(m.elements instanceof Float64Array)) m.elements = Float64Array.from(m.elements); return m; }
// 12/25 クラウド F63 ?f63bone=1（既定は切）：骨の人の行列の鎖（syncRig・humans_animate の骨の辿り直し・humans_pose の applyWorldRot0）で、
//   骨一本ごとに updateMatrix → compose → mulMW と三つ呼んでいた所を、一つの関数の中に直に書く（V8 の最適化を止めると、この鎖が e09 の一コマの一番だった＝f63_zenbu.md 十四回目。
//   iPhone の JSC が上の段に上がる前・上がれない所で効く当たり）。式と足す順は three の Matrix4.compose・この mulMW と一つも変えない（答えは同じ）。
//   updateMatrix を差し替えた物（units_look.js の mirrorMatrix・army_anim.js の ?f56q）は前の道のまま
export const F63BONE = typeof location !== 'undefined' && /[?&]f63bone=1(&|$)/.test(location.search) && !/[?&]f56q=1(&|$)/.test(location.search);
let UM0 = null;
export function f63boneUM(um) { if (UM0 === null) UM0 = um; }
// o.matrix を o の位置・回転・大きさから作り（three の updateMatrix と同じ：印も立てる）、o.matrixWorld = pw × o.matrix
export function composeMul(o, pw) {
  if (o.updateMatrix !== UM0) { o.updateMatrix(); mulMW(o.matrixWorld, pw, o.matrix); return; }
  const be = o.matrix.elements, ae = pw.elements, te = o.matrixWorld.elements;
  const p = o.position, q = o.quaternion, s = o.scale;
  const x = q._x, y = q._y, z = q._z, w = q._w;
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2;
  const yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  const sx = s.x, sy = s.y, sz = s.z;
  be[0] = (1 - (yy + zz)) * sx; be[1] = (xy + wz) * sx; be[2] = (xz - wy) * sx; be[3] = 0;
  be[4] = (xy - wz) * sy; be[5] = (1 - (xx + zz)) * sy; be[6] = (yz + wx) * sy; be[7] = 0;
  be[8] = (xz + wy) * sz; be[9] = (yz - wx) * sz; be[10] = (1 - (xx + yy)) * sz; be[11] = 0;
  be[12] = p.x; be[13] = p.y; be[14] = p.z; be[15] = 1;
  o.matrixWorldNeedsUpdate = true;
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
// 12/25 クラウド F63 ?f63once=1（既定は切）：骨の辿り直しを直し済みの骨で止める（humans_bones.js onceRig・humans_animate.js）。?f63oncechk=1 で止めた所も全部求め直して比べる
export const F63ONCE = typeof location !== 'undefined' && /[?&]f63once=1(&|$)/.test(location.search);
export const ONCE = { stamp: null, moved: null, movedRigs: null };   // 12/25 F63：moved(骨)＝その骨の位置・大きさを書いた／movedRigs(組の並び)＝録った動きが骨を書いた   // humans_animate.js が入れる（humans_pose.js から呼ぶ・互いに読み込まない）
