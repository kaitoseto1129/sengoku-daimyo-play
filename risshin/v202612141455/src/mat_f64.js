// 12/12 クラウドわ（K365 重さ・全戦共通）：three の行列（Matrix4・Matrix3）の中身を、数だけを詰める入れ物（Float64Array）にする。
//   元：three は中身を普通の配列 [..16] で持つ。Chrome（V8）は、場面のあちこちで同じ書き込みの所を色々な配列が通ると、
//   数だけの配列（double）を「何でも入る配列」へ一斉に変えてしまい（関ヶ原の 60 秒で場面の行列の六〜八割）、以後は行列に数を一つ書く度に
//   16 バイトの箱を作っていた（関ヶ原 iPhone 横の真似で一歩 2.6MB の作り捨てのうち、骨・兵・場面の行列が一番）＝ GC の山（76秒の 205ms ほか）。
//   Float64Array は形が変わらず、書いても箱を作らない。値は同じ（どちらも 64 ビットの数）。iPhone（JavaScriptCore）は元から箱を作らないので変わらない。
//   ?k1212f64=0 で前（普通の配列のまま）。一番先に読む（main.js の頭）＝これより後に作る行列は全部この形。
import * as THREE from 'three';
const ON = !(typeof location !== 'undefined' && /[?&]k1212f64=0/.test(location.search));
// 12/12 18 UTC クラウドさ（重さ・全戦共通）：Float64Array を一つ作るたびに裏の入れ物（ArrayBuffer）を一つ取るので、V8 では一つ約 2µs と重かった
//   （行列は Object3D 一つに四つ。比叡山の堂の中の組み〔buildInside〕で、この setter の自分の時間が上位の一番＝三棟で 53ms）。
//   32 行列ぶん（4KB）の入れ物をまとめて取り、そこから切り出す（切り出しは一つ約 0.07µs）。値・形（Float64Array）は同じ。?k1212f64p=0 で前
const POOL = ON && !(typeof location !== 'undefined' && /[?&]k1212f64p=0/.test(location.search));
let _pb = null, _po = 0;
const PN = 512;
function f64(v) {
  const n = v.length;
  if (!POOL || n > 16) return Float64Array.from(v);
  if (!_pb || _po + n > PN) { _pb = new Float64Array(PN); _po = 0; }
  const a = _pb.subarray(_po, _po + n); _po += n;
  for (let i = 0; i < n; i++) a[i] = v[i];
  return a;
}
if (ON) {
  for (const C of [THREE.Matrix4, THREE.Matrix3]) {
    // 作る時の this.elements = [...] を受けて、その物の持ち物として Float64Array を置く（以後の読み書きは普通の持ち物と同じ速さ）
    Object.defineProperty(C.prototype, 'elements', {
      configurable: true,
      get() { return undefined; },
      set(v) { Object.defineProperty(this, 'elements', { value: v instanceof Float64Array ? v : f64(v), writable: true, enumerable: true, configurable: true }); },
    });
  }
}
export const MAT_F64 = ON;
// 12/12 クラウドわ（重さ全戦・作り捨て）：形の点を行列で動かす BufferAttribute.applyMatrix4・applyNormalMatrix（兵・具足の形を組む時に
//   BufferGeometry.applyMatrix4 から呼ばれる）は、一点ごとに getX・getY・getZ・setXYZ を通し、関ヶ原 iPhone 横の真似 40〜100秒で
//   applyNormalMatrix 17.7・applyMatrix4 15.8KB/歩の数の箱を作り捨てていた。平らな属性（正規化なし）は配列を直に読み書きする。
//   計算の順は three の Vector3.applyMatrix4・applyMatrix3 + normalize と同じ（答えは同じ）。?k1212am=0 で前
const AM = !(typeof location !== 'undefined' && /[?&]k1212am=0/.test(location.search));
if (AM) {
  const P = THREE.BufferAttribute.prototype, am0 = P.applyMatrix4, an0 = P.applyNormalMatrix;
  P.applyMatrix4 = function (m) {
    const A = this.array, s = this.itemSize;
    if (this.normalized || s < 3 || !A) return am0.call(this, m);
    const e = m.elements;
    for (let i = 0, l = this.count, j = 0; i < l; i++, j += s) {
      const x = A[j], y = A[j + 1], z = A[j + 2];
      const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
      A[j] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w;
      A[j + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
      A[j + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
    }
    return this;
  };
  P.applyNormalMatrix = function (m) {
    const A = this.array, s = this.itemSize;
    if (this.normalized || s < 3 || !A) return an0.call(this, m);
    const e = m.elements;
    for (let i = 0, l = this.count, j = 0; i < l; i++, j += s) {
      const x0 = A[j], y0 = A[j + 1], z0 = A[j + 2];
      let x = e[0] * x0 + e[3] * y0 + e[6] * z0, y = e[1] * x0 + e[4] * y0 + e[7] * z0, z = e[2] * x0 + e[5] * y0 + e[8] * z0;
      const k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
      x *= k; y *= k; z *= k;
      A[j] = x; A[j + 1] = y; A[j + 2] = z;
    }
    return this;
  };
}
