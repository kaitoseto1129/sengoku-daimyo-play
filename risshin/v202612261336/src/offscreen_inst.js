// 12/24 Kaito perf22（重さ全戦共通・描く数）：数で描く束（InstancedMesh）の中の実体が一つも視野に入っていない時は、その描きを支度ごと飛ばす。?k1224oi=0 で前
//   元：three は束を「全部の実体を包む一つの大きな球」でしか省かず、frustumCulled を切った束は必ず描く。野に散らした束（民家・篝火・地に刺さった矢・倒れた物・
//     置き幟・兵の部品の束）は、画面に一つも写っていなくても毎コマ描き方の支度（setProgram＝材質の値の送り直し）と描きの呼びをしていた。
//     止めた一コマで数えた（mini の Chrome・iPhone 見なし・画質 高・戦の 60 秒目）：本描き 桶狭間 120 回のうち 12・箕作 190 のうち 5・姉川 132 のうち 5・高遠 158 のうち 5 回が
//     「中が全部視野の外」の束。一回の描きは実機で約 0.08ms（docs/status/perf_1211.md の 12/24 Kaito perf22 の所）で、その束だけの材質なら丸ごと浮く。
//   飛ばしてよい束の決め方（画素を変えないため）：
//     ・頂点の位置を three の元の式のまま出す描き方（shader）だけ。描き方を組む時（gl.shaderSource）に頂点の shader の文を見て、位置に関わる三つの名
//       （transformed・mvPosition・gl_Position）への代入の文が、three の元の shader のどれかと同じ物だけを「元のまま」とする（下の sigOf）。
//       風で揺らす・焼いた動き（VAT）・画面の外へ頂点を飛ばす・自前の shader は文が違うので、今まで通り描く。
//     ・実体の球＝形の球（頂点の配列から自分で求める）×実体の行列×束の行列を、2% と 30cm 大きく見る。一つでもその描きのカメラの左右・上下・遠くの面の内に掛かれば、今まで通り全部描く。
//     ・骨・形の変形（morph）・高さの絵（displacementMap）のある束、128 個を超える束（調べる方が高い）、影の深さの描き、まだ一度も本当に描いていない束は調べない。
//     ・描き方が新しく組まれた時（光・霧が替わった等）と 240 コマごとに、全部の束を一度本当に描く（視野の外のまま描き方の組み直しを先送りにしない＝入って来た時の引っかかりを作らない）。
import * as THREE from 'three';

const QS = typeof location !== 'undefined' ? location.search : '';
export const K1224OI = !/[?&]k1224oi=0(&|$)/.test(QS);
const MAXN = 128, REFRESH = 240, PAD = 0.3;
// 12/25 クラウド F63 ?f63draw=1（既定は切）：上の飛ばしを、数で描く束でない一つずつの物（Mesh）にも広げる。frustumCulled を切った一つずつの物
//   （骨の受けに付いた具足の付け物 sock:*・兜の飾り・地の印など）は、三が球で省かないので画面の外でも毎コマ描いていた（e09・d14 の 90 秒で一コマ 2〜6 回・f63_zenbu.md 二十三回目）。
//   決め方は束と同じ（頂点の shader が three の元のまま・形の球×物の行列を 2% と 30cm 大きく見て五面のどれかの外・240 回ごとと描き方が増えた時は本当に描く・影の深さの描きは見ない）
const F63DRAW = /[?&]f63draw=1(&|$)/.test(QS);
const ID16 = new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const STAT2 = { skip: 0, seen: 0 };
if (F63DRAW && typeof window !== 'undefined') window.__f63draw = STAT2;
const STAT = { skip: 0, seen: 0, stock: 0, custom: 0, base: 0, ms: 0 };   // 確かめ用（飛ばした描き・調べた描き・元のままの頂点の shader・違う shader・元の shader の種類・見分けに使った ms の合計）
if (typeof window !== 'undefined') window.__k1224oi = STAT;

// 位置に関わる名への代入の文（宣言の初期化も）を、空白を詰めて順を問わず並べた物。読むだけの行（光・霧・影の受けなどの varying）は数えない。
//   代入の形でなく位置を書き換えられる二つの道も数える：引数を書き換えられる関数（out・inout の引数）の数と、関数の形のマクロ（#define 名(…)）の数。
//   どちらも three の元の shader と同じ数（＝足されていない）でなければ「元のまま」としない
//   位置の式に出る名（position・instanceMatrix・modelViewMatrix・projectionMatrix ほか）を #define で付け替える・同じ名の変数を作り直す・++ -- で動かす shader は「元のまま」としない
const RE_STMT = /\b(?:transformed|mvPosition|gl_Position)\b\s*(?:\[[^\]]*\]\s*)?(?:\.\s*[xyzwrgbastpq]+\s*)?(?:\[[^\]]*\]\s*)?(?:[-+*\/]|<<|>>|[%&|^])?=(?!=)[^;]*;/g;
const RE_OUT = /\b(?:inout|out)\s+(?:(?:highp|mediump|lowp)\s+)?[A-Za-z_]\w*\s+[A-Za-z_]\w*\s*[,)\[]/g;
const RE_FNMAC = /^[ \t]*#[ \t]*define[ \t]+\w+\(/gm;
const RE_BAD = /#[ \t]*define[ \t]+(?:position|instanceMatrix|batchingMatrix|modelMatrix|modelViewMatrix|projectionMatrix|viewMatrix|transformed|mvPosition|gl_Position)\b|\b(?:mat4|mat3|vec4|vec3)\s+(?:position|instanceMatrix|modelMatrix|modelViewMatrix|projectionMatrix|viewMatrix)\s*=|(?:\+\+|--)\s*(?:transformed|mvPosition|gl_Position)\b|\b(?:transformed|mvPosition|gl_Position)\b\s*(?:\[[^\]]*\]\s*)?(?:\.\s*\w+\s*)?(?:\+\+|--)/;
function sigOf(src) {
  if (RE_BAD.test(src)) return '';
  const st = src.match(RE_STMT);
  if (!st) return '';
  for (let i = 0; i < st.length; i++) st[i] = st[i].replace(/\s+/g, '');
  return (src.match(RE_OUT) || []).length + '#' + (src.match(RE_FNMAC) || []).length + '#' + st.sort().join('|');
}
const RE_INC = /^[ \t]*#include +<([\w\d./]+)>/gm;
function resolve(src, depth) {
  return src.replace(RE_INC, (m, name) => { const c = THREE.ShaderChunk[name]; return c === undefined || depth > 8 ? '' : resolve(c, depth + 1); });
}

export function installOffInstSkip(renderer) {
  if (!K1224OI || !renderer || renderer.__k1224oi) return;
  renderer.__k1224oi = true;
  const gl = renderer.getContext(), props = renderer.properties, info = renderer.info;
  // three の元の shader の「位置の文」の表
  const BASE = new Set();
  for (const k in THREE.ShaderLib) { try { const s = sigOf(resolve(THREE.ShaderLib[k].vertexShader, 0)); if (s) BASE.add(s); } catch (e) { /* この種類は見ない */ } }
  STAT.base = BASE.size;
  if (!BASE.size) return;
  // 描き方を組む時に、頂点の shader が元のままかを覚える（shader → program）
  const vsStock = new WeakMap(), progStock = new WeakMap();
  const createShader = gl.createShader, shaderSource = gl.shaderSource, attachShader = gl.attachShader;
  const isVS = new WeakSet();
  gl.createShader = function (type) { const s = createShader.call(this, type); if (s && type === 35633) isVS.add(s); return s; };
  gl.shaderSource = function (s, src) {
    if (s && isVS.has(s)) { const t0 = performance.now(); let ok = false; try { ok = BASE.has(sigOf(String(src))); } catch (e) { ok = false; } vsStock.set(s, ok); if (ok) STAT.stock++; else STAT.custom++; STAT.ms += performance.now() - t0; }
    return shaderSource.call(this, s, src);
  };
  gl.attachShader = function (p, s) { if (p && s && vsStock.has(s)) progStock.set(p, vsStock.get(s)); return attachShader.call(this, p, s); };

  // その描きのカメラの五面（同じカメラ・同じ行列の間は使い回す）
  const FR = new Float64Array(20), fP = new Float64Array(16), fV = new Float64Array(16), pm = new THREE.Matrix4(), fr = new THREE.Frustum();
  let fCam = null;
  const planes = (cam) => {
    const P = cam.projectionMatrix.elements, V = cam.matrixWorldInverse.elements;
    if (cam === fCam) { let i = 0; while (i < 16 && fP[i] === P[i] && fV[i] === V[i]) i++; if (i === 16) return; }
    fCam = cam; fP.set(P); fV.set(V);
    pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    for (let i = 0; i < 5; i++) { const pl = fr.planes[i], o = i * 4; FR[o] = pl.normal.x; FR[o + 1] = pl.normal.y; FR[o + 2] = pl.normal.z; FR[o + 3] = pl.constant; }   // three の並び＝左右・上下・遠・近。近い面（六枚目）は使わない
  };
  // 形の球：頂点の配列（position）が手元にある形は、その配列の全部の頂点から自分で求める（配列と版ごとに一度。同じ配列を使い回す形は一度で済む）。
  //   形の boundingSphere は使わない：frustumCulled を切った束には、古い・狭い・数でない球が付いている事がある。
  //   配列を GPU へ預けて手元に無い形（main.js の _gpuRef・束へ預けた _poolRef・_sbLean）は、three 自身がその球で省いている束（frustumCulled のまま）に限り、
  //   預ける前に作ってある boundingSphere を使う。それ以外は調べない（今まで通り描く）。求めるのは一回の描き（render）につき頂点 2 万個まで（戦の初めに固めて引っかけない）
  const SPH = new WeakMap(), TMP = { x: 0, y: 0, z: 0, r: -1 };
  let budF = -1, bud = 0;
  const sphereOf = (geo, obj) => {
    const p = geo.attributes.position;
    if (!p) return null;
    if (p.isInterleavedBufferAttribute || p._gpuRef || p._poolRef || p._sbLean) {
      let e = SPH.get(p);
      if (e !== undefined && e.v === p.version) return e.r >= 0 ? e : null;   // 預ける前に自分で求めてあった球
      const bs = geo.boundingSphere;
      if (obj.frustumCulled !== true || p.isInterleavedBufferAttribute || !bs || !(bs.radius >= 0) || !Number.isFinite(bs.radius + bs.center.x + bs.center.y + bs.center.z)) return null;
      TMP.x = bs.center.x; TMP.y = bs.center.y; TMP.z = bs.center.z; TMP.r = bs.radius;
      return TMP;
    }
    let e = SPH.get(p);
    if (e !== undefined && e.v === p.version) return e.r >= 0 ? e : null;
    const d = Object.getOwnPropertyDescriptor(p, 'array'), arr = d && d.value, n = p.count;
    if (!arr || p.itemSize !== 3 || !(n > 0) || n > 60000 || arr.length < n * 3) { if (e === undefined) SPH.set(p, e = { v: 0, x: 0, y: 0, z: 0, r: -1 }); e.v = p.version; e.r = -1; return null; }
    const f = info.render.frame;
    if (f !== budF) { budF = f; bud = 0; }
    if (bud > 20000) return null;   // 次の描きで求める
    bud += n;
    if (e === undefined) SPH.set(p, e = { v: 0, x: 0, y: 0, z: 0, r: -1 });
    e.v = p.version; e.r = -1;
    const raw = arr instanceof Float32Array && p.normalized !== true;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const x = raw ? arr[i * 3] : p.getX(i), y = raw ? arr[i * 3 + 1] : p.getY(i), z = raw ? arr[i * 3 + 2] : p.getZ(i);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    let m2 = 0;
    for (let i = 0; i < n; i++) {
      const dx = (raw ? arr[i * 3] : p.getX(i)) - cx, dy = (raw ? arr[i * 3 + 1] : p.getY(i)) - cy, dz = (raw ? arr[i * 3 + 2] : p.getZ(i)) - cz, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > m2) m2 = d2;
    }
    const r = Math.sqrt(m2);
    if (Number.isFinite(r + cx + cy + cz)) { e.x = cx; e.y = cy; e.z = cz; e.r = r; }
    return e.r >= 0 ? e : null;
  };
  // 行列の一番大きい伸びの二乗の上限：列が直交なら一番長い列の二乗そのまま（回し×伸び）。直交でない時（縦横で違う伸びの親の下で回した部品）は、
  //   列どうしの内積の大きさを足した分だけ大きく見る（列の内積の表の、行ごとの絶対値の和の最大＝一番大きい固有値の上限）
  const stretch2 = (a0, a1, a2, a4, a5, a6, a8, a9, a10) => {
    const d01 = Math.abs(a0 * a4 + a1 * a5 + a2 * a6), d02 = Math.abs(a0 * a8 + a1 * a9 + a2 * a10), d12 = Math.abs(a4 * a8 + a5 * a9 + a6 * a10);
    return Math.max(a0 * a0 + a1 * a1 + a2 * a2 + d01 + d02, a4 * a4 + a5 * a5 + a6 * a6 + d01 + d12, a8 * a8 + a9 * a9 + a10 * a10 + d02 + d12);
  };
  // 実体 i の球が、左右・上下・遠くの五面のどれかの外にあれば true。近い面は見ない（カメラのすぐ前の物は今まで通り描く）。
  //   半径は 2% と 30cm 大きく見る（数の丸めと、行列を一コマ遅れで GPU へ送る束の動きの分）
  const outAt = (A, o, W, sw, cx, cy, cz, r0) => {
    const a0 = A[o], a1 = A[o + 1], a2 = A[o + 2], a4 = A[o + 4], a5 = A[o + 5], a6 = A[o + 6], a8 = A[o + 8], a9 = A[o + 9], a10 = A[o + 10];
    const x = a0 * cx + a4 * cy + a8 * cz + A[o + 12], y = a1 * cx + a5 * cy + a9 * cz + A[o + 13], z = a2 * cx + a6 * cy + a10 * cz + A[o + 14];
    const wx = W[0] * x + W[4] * y + W[8] * z + W[12], wy = W[1] * x + W[5] * y + W[9] * z + W[13], wz = W[2] * x + W[6] * y + W[10] * z + W[14];
    const r = r0 * Math.sqrt(stretch2(a0, a1, a2, a4, a5, a6, a8, a9, a10)) * sw * 1.02 + PAD;
    for (let p = 0; p < 20; p += 4) if (FR[p] * wx + FR[p + 1] * wy + FR[p + 2] * wz + FR[p + 3] < -r) return true;
    return false;   // 値が NaN の時もここへ来る＝見える扱い
  };
  const allOut = (cam, obj, geo, n, rec) => {
    const im = obj.instanceMatrix;
    if (!im || im._gpuRef || im._poolRef || im._sbLean) return false;   // 行列を手元に持たない束は調べない（触ると GPU から読み戻す）
    const A = im.array;
    if (!A || A.length < n * 16) return false;
    const bs = sphereOf(geo, obj);
    if (!bs) return false;
    planes(cam);
    const W = obj.matrixWorld.elements, cx = bs.x, cy = bs.y, cz = bs.z, r0 = bs.r;
    const sw = Math.sqrt(stretch2(W[0], W[1], W[2], W[4], W[5], W[6], W[8], W[9], W[10]));
    let h = rec.h;   // 前のコマに見えた実体から調べる（見える束は一回で済む）
    if (h >= n) h = 0;
    if (!outAt(A, h * 16, W, sw, cx, cy, cz, r0)) return false;
    for (let i = 0; i < n; i++) if (i !== h && !outAt(A, i * 16, W, sw, cx, cy, cz, r0)) { rec.h = i; return false; }
    return true;
  };

  // 物ごとの控え（three の物に名を足さない）：e＝最後に本当に描いた時の回・m＝その材質・h＝前に見えた実体
  const REC = new WeakMap();
  let epoch = 1, lastPrograms = -1, lastFrame = 0;
  const rbd = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (cam, scene, geo, mat, obj, grp) {
    if (obj && obj.isInstancedMesh === true) {
      const n = obj.count;
      if (n > 0 && n <= MAXN && mat && cam && cam.isCamera === true && cam.isArrayCamera !== true && obj.isSkinnedMesh !== true && obj.morphTargetInfluences === undefined &&
        mat.isMeshDepthMaterial !== true && mat.isMeshDistanceMaterial !== true && !mat.displacementMap && !(globalThis.__apx && globalThis.__apx.k1224oi === 0)) {
        const mp = props.get(mat), cp = mp.currentProgram;
        if (cp && mp.instancing === true && progStock.get(cp.program) === true) {
          // 描き方が増えた・減った時と 240 回の描き（数秒）ごとに、どの束も一度本当に描く
          const np = info.programs ? info.programs.length : 0, f = info.render.frame;
          if (np !== lastPrograms || f - lastFrame > REFRESH || f < lastFrame) { lastPrograms = np; lastFrame = f; epoch++; }
          let rec = REC.get(obj);
          if (rec === undefined) REC.set(obj, rec = { e: 0, m: null, h: 0 });
          if (rec.e === epoch && rec.m === mat) {
            STAT.seen++;
            if (allOut(cam, obj, geo, n, rec)) { STAT.skip++; return; }
          } else { rec.e = epoch; rec.m = mat; }
        }
      }
    }
    else if (F63DRAW && obj && obj.isMesh === true && obj.frustumCulled === false && obj.isSkinnedMesh !== true && obj.isBatchedMesh !== true && obj.morphTargetInfluences === undefined &&
      mat && cam && cam.isCamera === true && cam.isArrayCamera !== true && mat.isMeshDepthMaterial !== true && mat.isMeshDistanceMaterial !== true && !mat.displacementMap && geo && geo.isInstancedBufferGeometry !== true) {
      const mp = props.get(mat), cp = mp.currentProgram;
      if (cp && mp.instancing !== true && progStock.get(cp.program) === true) {
        const np = info.programs ? info.programs.length : 0, f = info.render.frame;
        if (np !== lastPrograms || f - lastFrame > REFRESH || f < lastFrame) { lastPrograms = np; lastFrame = f; epoch++; }
        let rec = REC.get(obj);
        if (rec === undefined) REC.set(obj, rec = { e: 0, m: null, h: 0 });
        if (rec.e === epoch && rec.m === mat) {
          STAT2.seen++;
          const bs = sphereOf(geo, obj);
          if (bs) {
            planes(cam);
            const W = obj.matrixWorld.elements, sw = Math.sqrt(stretch2(W[0], W[1], W[2], W[4], W[5], W[6], W[8], W[9], W[10]));
            if (outAt(ID16, 0, W, sw, bs.x, bs.y, bs.z, bs.r)) { STAT2.skip++; return; }
          }
        } else { rec.e = epoch; rec.m = mat; }
      }
    }
    return rbd.call(this, cam, scene, geo, mat, obj, grp);
  };
}
