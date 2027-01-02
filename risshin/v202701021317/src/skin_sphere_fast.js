// 12/24 fps-c（kaito 12/24「全部やろう」・全戦共通・描く前の見回りの一度きりの長い止まり）：骨の入った形（SkinnedMesh）の囲みの球は、three が初めて描く前
//   （描く物の見回り projectObject。影の段も同じ球で見切る）に、全部の頂点を骨で動かして求める（一つの形に一度だけ）。three の手は一頂点ごとに
//   「骨の行列×骨の逆行列」の掛け算を重みの数（四つ）だけやり直し、属性を一つずつ getX… で読むので、武将・馬の細かい形が一度に出たコマで長く止まっていた
//   （道明寺・CPU 四分の一の真似の測り：一コマ 614ms・464ms・156ms。実機 iPhone 16 Pro の 12/23 の記録で render だけが長いコマ：森部 8.5秒 1029ms・田野 154秒 851ms・
//   高遠 67秒 787ms・三方ヶ原 151秒 660ms〔骨の形 68→72〕・信貴山と手取川の開戦 0.4秒 1038ms）。
//   同じ式・同じ順のまま、骨ごとの掛け算を一度だけにし、配列を直に読む（答えの球は three r160 と同じ数：中心も半径も）。
//   ・縮めた数の属性（normalized。GLB の重みは Uint8／Uint16 が多い）は three の denormalize と同じ割り算で戻す
//   ・行列の下の段が (0,0,0,1) の時は「1 で割る・1 を掛ける」を省く（有限の数なら答えは同じ）。答えに有限でない数が出たら、省かない手でやり直す
//   ・飛び飛びの属性（interleaved）・半精度・GPU へ預けた配列・効いている形の変化（morph）・手を差し替えた物・骨の番号が表に無い物は元の手のまま
//   ?skinbs=0 で前。?skinbschk=1 は確かめの道具（両方を求めて比べ、three の答えを使う。window.__skinBS.bad が 0 なら同じ）
import * as THREE from 'three';
const QS = typeof location !== 'undefined' ? location.search : '';
const ON = !/[?&]skinbs=0(&|$)/.test(QS), CHK = /[?&]skinbschk=1(&|$)/.test(QS);
export const SKINBS = { on: ON, n: 0, verts: 0, ms: 0, max: 0, fall: 0, gen: 0, chk: 0, bad: 0, slowMs: 0, log: [] };
if (typeof window !== 'undefined') window.__skinBS = SKINBS;
const SP = THREE.SkinnedMesh.prototype, GVP = SP.getVertexPosition, ABT = SP.applyBoneTransform;
const BA = THREE.BufferAttribute.prototype, GX = BA.getX, GY = BA.getY, GZ = BA.getZ, GW = BA.getW;
const _m = new THREE.Matrix4(), OUT = new Float64Array(4);
let M = new Float64Array(16 * 160), have = new Uint8Array(160);
// three の denormalize( value, array ) と同じ割る数。型：0 そのまま・1〜3 符号なし（割るだけ）・4〜6 符号あり（割って -1 で止める）
const DIV = [1, 255.0, 65535.0, 4294967295.0, 127.0, 32767.0, 2147483647.0];
const NORM = new Map([[Float32Array, 0], [Uint8Array, 1], [Uint16Array, 2], [Uint32Array, 3], [Int8Array, 4], [Int16Array, 5], [Int32Array, 6]]);
const PLAIN = new Set([Float32Array, Float64Array, Uint8Array, Uint8ClampedArray, Uint16Array, Uint32Array, Int8Array, Int16Array, Int32Array]);
// 配列を直に読めるか。読めれば型（0〜6）、読めなければ -1。GPU へ預けた配列（array が読み戻しの口になっている物）には触らない
function kindOf(a, n) {
  if (!a || !a.isBufferAttribute || a.isInterleavedBufferAttribute || a.isGLBufferAttribute || a._gpuRef || a.itemSize !== n) return -1;
  if (a.getX !== GX || a.getY !== GY || a.getZ !== GZ || (n > 3 && a.getW !== GW)) return -1;   // 半精度（Float16BufferAttribute）・読み方を差し替えた属性
  const d = Object.getOwnPropertyDescriptor(a, 'array');
  if (d && d.get) return -1;
  const A = a.array;
  if (!A || !PLAIN.has(A.constructor) || A.length < a.count * n) return -1;
  if (!a.normalized) return 0;
  const k = NORM.get(A.constructor);
  return k === undefined ? -1 : k;   // three はここで投げる（元の手のままにする）
}
// 確かめの道具（?skinbschk=1）だけ：どの形が・なぜ元の手へ回ったか、形の囲み（作りの姿勢）と骨で動かした球
const whyNot = (a, n) => !a ? 'none' : a.isInterleavedBufferAttribute ? 'interleaved' : a._gpuRef ? 'gpu' : a.itemSize !== n ? 'size' + a.itemSize : a.getX !== GX ? 'getX' : 'array';
function note(mesh, why, n, fast, slow) {
  if (!CHK || SKINBS.log.length >= 160) return;
  const g = mesh.geometry, gs = g && g.boundingSphere, s = mesh.boundingSphere, f = (v) => +v.toFixed(3);
  let nm = ''; for (let p = mesh, k = 0; p && k < 4; p = p.parent, k++) nm += (k ? '<' : '') + (p.name || p.type);
  SKINBS.log.push({ nm: nm.slice(0, 70), why, n, fast: +fast.toFixed(2), slow: +slow.toFixed(2), at: Math.round(performance.now()), fc: mesh.frustumCulled ? 1 : 0,
    geo: gs ? [f(gs.center.x), f(gs.center.y), f(gs.center.z), f(gs.radius)] : null, skin: s ? [f(s.center.x), f(s.center.y), f(s.center.z), f(s.radius)] : null, bones: mesh.skeleton && mesh.skeleton.bones ? mesh.skeleton.bones.length : 0 });
}
const slowNote = (mesh, why, slow) => { if (!CHK || !slow) return false; const t = performance.now(); slow.call(mesh); note(mesh, why, mesh.geometry && mesh.geometry.attributes && mesh.geometry.attributes.position ? mesh.geometry.attributes.position.count : 0, 0, performance.now() - t); return true; };
// 輪だけの小さな手（型付き配列と数だけを読む）。0：求めた（OUT に中心と半径）・1：骨の番号が表に無い（元の手へ）・3：省いた手で有限でない数（省かずにやり直す）
function loop(PA, pk, IA, WA, wk, n, mz, bm, bi, bones, inv, short) {
  const pd = DIV[pk], wd = DIV[wk];
  const a0 = bm[0], a1 = bm[1], a2 = bm[2], a3 = bm[3], a4 = bm[4], a5 = bm[5], a6 = bm[6], a7 = bm[7], a8 = bm[8], a9 = bm[9], a10 = bm[10], a11 = bm[11], a12 = bm[12], a13 = bm[13], a14 = bm[14], a15 = bm[15];
  const c0 = bi[0], c1 = bi[1], c2 = bi[2], c3 = bi[3], c4 = bi[4], c5 = bi[5], c6 = bi[6], c7 = bi[7], c8 = bi[8], c9 = bi[9], c10 = bi[10], c11 = bi[11], c12 = bi[12], c13 = bi[13], c14 = bi[14], c15 = bi[15];
  const ba = short && a3 === 0 && a7 === 0 && a11 === 0 && a15 === 1, ia = short && c3 === 0 && c7 === 0 && c11 === 0 && c15 === 1;
  let cx = 0, cy = 0, cz = 0, r = -1;
  for (let i = 0, i3 = 0, i4 = 0; i < n; i++, i3 += 3, i4 += 4) {
    // target.fromBufferAttribute( position, index )
    let x = PA[i3], y = PA[i3 + 1], z = PA[i3 + 2];
    if (pk !== 0) { x = x / pd; y = y / pd; z = z / pd; if (pk > 3) { x = Math.max(x, -1.0); y = Math.max(y, -1.0); z = Math.max(z, -1.0); } }
    if (mz) { x += 0; y += 0; z += 0; }   // 形の変化が全部 0 の時も three は (0,0,0) を足す
    // _basePosition.copy( vector ).applyMatrix4( bindMatrix )
    let w = ba ? 1 : 1 / (a3 * x + a7 * y + a11 * z + a15);
    const bx = (a0 * x + a4 * y + a8 * z + a12) * w, by = (a1 * x + a5 * y + a9 * z + a13) * w, bz = (a2 * x + a6 * y + a10 * z + a14) * w;
    let vx = 0, vy = 0, vz = 0;
    for (let k = 0; k < 4; k++) {
      let wt = WA[i4 + k];
      if (wk !== 0) { wt = wt / wd; if (wk > 3) wt = Math.max(wt, -1.0); }
      if (wt !== 0) {
        const b = IA[i4 + k];
        let hb = have[b];
        if (hb !== 1 && hb !== 2) {
          if (hb !== 0) return 1;   // 番号が負・小数・表の外
          const bone = bones[b], iv = inv[b];
          if (!bone || !iv) return 1;
          // _matrix4.multiplyMatrices( bones[ b ].matrixWorld, boneInverses[ b ] )：three と同じ手で、骨ごとに一度だけ
          const e = _m.multiplyMatrices(bone.matrixWorld, iv).elements, o0 = b * 16;
          for (let j = 0; j < 16; j++) M[o0 + j] = e[j];
          hb = have[b] = short && e[3] === 0 && e[7] === 0 && e[11] === 0 && e[15] === 1 ? 1 : 2;
        }
        const o = b * 16;
        // vector.addScaledVector( _vector3.copy( _basePosition ).applyMatrix4( _matrix4 ), weight )
        const q = hb === 1 ? 1 : 1 / (M[o + 3] * bx + M[o + 7] * by + M[o + 11] * bz + M[o + 15]);
        const tx = (M[o] * bx + M[o + 4] * by + M[o + 8] * bz + M[o + 12]) * q, ty = (M[o + 1] * bx + M[o + 5] * by + M[o + 9] * bz + M[o + 13]) * q, tz = (M[o + 2] * bx + M[o + 6] * by + M[o + 10] * bz + M[o + 14]) * q;
        vx += tx * wt; vy += ty * wt; vz += tz * wt;
      }
    }
    // vector.applyMatrix4( bindMatrixInverse )
    w = ia ? 1 : 1 / (c3 * vx + c7 * vy + c11 * vz + c15);
    const px = (c0 * vx + c4 * vy + c8 * vz + c12) * w, py = (c1 * vx + c5 * vy + c9 * vz + c13) * w, pz = (c2 * vx + c6 * vy + c10 * vz + c14) * w;
    // Sphere.expandByPoint
    if (r < 0) { cx = px; cy = py; cz = pz; r = 0; continue; }
    const dx = px - cx, dy = py - cy, dz = pz - cz, l2 = dx * dx + dy * dy + dz * dz;
    if (l2 > r * r) { const l = Math.sqrt(l2), d = (l - r) * 0.5, s = d / l; cx += dx * s; cy += dy * s; cz += dz * s; r += d; }
  }
  // 「1 で割る」を省いた時は、有限でない数（無限大の頂点・あふれ）が混じると three と違う答えになり得る。その時の答えは必ず有限でなくなるので、ここで見てやり直す
  if (short && !(cx - cx === 0 && cy - cy === 0 && cz - cz === 0 && r - r === 0)) return 3;
  OUT[0] = cx; OUT[1] = cy; OUT[2] = cz; OUT[3] = r;
  return 0;
}
// 読み込みの時に一度だけ、小さな作り物で輪を温める（戦の途中で初めて呼ばれた時に、組み上がる前の遅い手で一つ目の形を回さないため。重みの型は GLB に多い三つ）
if (ON) try {
  const n = 1200, P = new Float32Array(n * 3), I16 = new Uint16Array(n * 4), I8 = new Uint8Array(n * 4), bone = new THREE.Bone(), id = new THREE.Matrix4();
  for (let i = 0; i < P.length; i++) P[i] = (i % 97) / 97 - 0.5;
  const W = [[new Float32Array(n * 4).fill(0.25), 0], [new Uint8Array(n * 4).fill(64), 1], [new Uint16Array(n * 4).fill(16384), 2]];
  for (let k = 0; k < 6; k++) for (const [w, wk] of W) { have.fill(0); loop(P, 0, k & 1 ? I8 : I16, w, wk, n, false, id.elements, id.elements, [bone], [id], true); }
  have.fill(0);
} catch (e) { /* 温められなくても答えは同じ */ }
// 骨の入った形の囲みの球を求めて mesh.boundingSphere に置く。求めたら true（元の手は呼ばなくてよい）
export function fastSkinSphere(mesh, slow) {
  if (!ON) return false;
  const g = mesh.geometry, A = g && g.attributes, sk = mesh.skeleton;
  if (!A || !sk || !sk.bones || !sk.boneInverses || mesh.getVertexPosition !== GVP || mesh.applyBoneTransform !== ABT || !mesh.bindMatrix || !mesh.bindMatrixInverse) { SKINBS.fall++; return slowNote(mesh, 'skel', slow); }
  // 形の変化（morph）が効いている物は元の手
  const mp = g.morphAttributes && g.morphAttributes.position, inf = mesh.morphTargetInfluences, mz = !!(mp && inf);
  if (mz) for (let i = 0; i < mp.length; i++) if (inf[i] !== 0) { SKINBS.fall++; return slowNote(mesh, 'morph', slow); }
  const P = A.position, pk = kindOf(P, 3), ik = pk < 0 ? -1 : kindOf(A.skinIndex, 4), wk = ik < 0 ? -1 : kindOf(A.skinWeight, 4);
  if (wk < 0 || ik !== 0) { SKINBS.fall++; return slowNote(mesh, 'attr:' + (pk < 0 ? 'p-' + whyNot(P, 3) : ik !== 0 ? 'i-' + (ik > 0 ? 'normalized' : whyNot(A.skinIndex, 4)) : 'w-' + whyNot(A.skinWeight, 4)), slow); }
  const n = P.count;
  if (A.skinIndex.count < n || A.skinWeight.count < n) { SKINBS.fall++; return slowNote(mesh, 'count', slow); }
  const nb = Math.max(sk.bones.length, sk.boneInverses.length);
  if (nb > have.length) { M = new Float64Array(16 * nb); have = new Uint8Array(nb); } else have.fill(0);
  const t0 = performance.now(), PA = P.array, IA = A.skinIndex.array, WA = A.skinWeight.array, bm = mesh.bindMatrix.elements, bi = mesh.bindMatrixInverse.elements;
  let rc = loop(PA, pk, IA, WA, wk, n, mz, bm, bi, sk.bones, sk.boneInverses, true);
  if (rc === 3) { have.fill(0); SKINBS.gen++; rc = loop(PA, pk, IA, WA, wk, n, mz, bm, bi, sk.bones, sk.boneInverses, false); }
  if (rc !== 0) { SKINBS.fall++; return slowNote(mesh, 'bone', slow); }
  const cx = OUT[0], cy = OUT[1], cz = OUT[2], r = OUT[3], d = performance.now() - t0;
  SKINBS.n++; SKINBS.verts += n; SKINBS.ms += d; if (d > SKINBS.max) SKINBS.max = d;
  if (CHK && slow) {
    const t1 = performance.now();
    slow.call(mesh);
    const ds = performance.now() - t1, s = mesh.boundingSphere, same = (p, q) => p === q || (p !== p && q !== q);
    SKINBS.slowMs += ds; SKINBS.chk++; note(mesh, 'ok', n, d, ds);
    if (!s || !same(s.center.x, cx) || !same(s.center.y, cy) || !same(s.center.z, cz) || !same(s.radius, r)) { SKINBS.bad++; if (SKINBS.bad <= 5) console.warn('skinbs differs', mesh.name, n, [cx, cy, cz, r], s && [s.center.x, s.center.y, s.center.z, s.radius]); }
    return true;
  }
  if (mesh.boundingSphere === null) mesh.boundingSphere = new THREE.Sphere();
  mesh.boundingSphere.center.set(cx, cy, cz); mesh.boundingSphere.radius = r;
  return true;
}
