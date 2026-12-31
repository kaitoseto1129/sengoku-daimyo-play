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
// 12/27 軽くする案28（見えない中身は作らない・docs/specs/gouri_light_1227.md の 28 の下）?root1227=1：見えない物を描かない仕組みはこの一か所に三段あり、
//   一段目（128 個までの束）だけが皆に出ていた。二段目（一つずつの物 F63）と三段目（場に広がる形・128 個を超える束 K1370）も同じ旗で入れる。決め方は上の三つのまま（画素は変えない）。
//   前後を同じ止めた一コマで比べる時は __apx.f63draw = 0・__apx.k1370o = 0 で二段目・三段目を切る（tools/gouri28_probe.mjs）
const ROOT1227 = /[?&]root1227=1(&|$)/.test(QS);
const F63DRAW = /[?&]f63draw=1(&|$)/.test(QS) || ROOT1227 && !/[?&]f63draw=0(&|$)/.test(QS);
// 12/26 K1370 ?try=1 で入・?k1370o=0 で前（?k1370o=1 なら try 無しでも入）：上の二つの飛ばしが届かない「場の端から端まで広がる形」（一枚に繋いだ塀・岩・道の石、128 個を超える草や瓦礫の束）を、
//   小さな箱（升 12m〜・一つの形に 96 個まで）に分けて持ち、箱が一つも視野に掛からない時だけ描きを飛ばす。three は形を包む一つの大きな球でしか省けないので、
//   本人が真ん中に立つ広い形は、後ろを向いても毎コマ描いていた（10戦の数え：一コマの描きの 5〜14%・多い時 三角 12 万。docs/status/perf_1211.md の 12/26 の節）。
//   決め方は束と同じ：頂点の shader が three の元のままの描き方だけ・余裕 30cm・左右上下遠の五面・240 回ごとと描き方が増えた時は本当に描く・影の深さの描きは見ない。
//   箱は面（三角）の三つの角の全部を包む。配列が手元に無い形・索引を毎コマ詰め替える形・行列の書き替わる束は箱を作らず今まで通り描く
const K1370O = (/[?&]try=1(&|$)/.test(QS) || /[?&]k1370o=1(&|$)/.test(QS) || /[?&]root1227=1(&|$)/.test(QS)) && !/[?&]k1370o=0(&|$)/.test(QS);
const STAT3 = { skip: 0, seen: 0, built: 0, none: 0, ms: 0, buildMs: 0 };
if (K1370O && typeof window !== 'undefined') window.__k1370o = STAT3;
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
  // 軽くする案28 の物差し（tools/gouri28_page.mjs）：その材質の今の描き方が「元のままの頂点の式」か（数えの道具だけが読む）
  if (typeof window !== 'undefined') window.__oiStock = (mat) => { const cp = mat && props.get(mat).currentProgram; return !!(cp && progStock.get(cp.program) === true); };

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

  // ---- K1370：広い形の箱 ----
  const BOX = new WeakMap(), NB = 96, LP = new Float64Array(20);
  const rawOf = (a) => { if (!a || a.isInterleavedBufferAttribute || a._gpuRef || a._poolRef || a._sbLean) return null; const d = Object.getOwnPropertyDescriptor(a, 'array'); return d && d.value || null; };
  // 箱の作り：put(箱の番の升 x,z, 最小, 最大) を升ごとに合わせる。升が多過ぎれば升を広げてやり直す
  const pack = (n, get) => {
    for (let cell = 12; cell < 400; cell *= 1.6) {
      const at = new Map(); let ok = true;
      for (let i = 0; i < n; i++) {
        const b = get(i); if (!Number.isFinite(b[0] + b[1] + b[2] + b[3] + b[4] + b[5])) return null;
        const k = Math.floor((b[0] + b[3]) / 2 / cell) * 65536 + Math.floor((b[2] + b[5]) / 2 / cell);
        const e = at.get(k);
        if (e === undefined) { if (at.size >= NB) { ok = false; break; } at.set(k, [b[0], b[1], b[2], b[3], b[4], b[5]]); } else { for (let c = 0; c < 3; c++) { if (b[c] < e[c]) e[c] = b[c]; if (b[c + 3] > e[c + 3]) e[c + 3] = b[c + 3]; } }
      }
      if (ok) { const out = new Float64Array(at.size * 6); let o = 0; for (const e of at.values()) for (let c = 0; c < 6; c++) out[o++] = e[c]; return out; }
    }
    return null;
  };
  const T6 = new Float64Array(6);
  const meshBoxes = (geo) => {
    const p = geo.attributes.position, P = rawOf(p), ix = geo.index, I = ix ? rawOf(ix) : null;
    if (!P || p.itemSize !== 3 || p.normalized || !(P instanceof Float32Array) || ix && !I) return null;
    const n = ((ix ? ix.count : p.count) / 3) | 0;
    return pack(n, (t) => {
      for (let c = 0; c < 3; c++) { T6[c] = Infinity; T6[c + 3] = -Infinity; }
      for (let k = 0; k < 3; k++) { const v = (I ? I[t * 3 + k] : t * 3 + k) * 3; for (let c = 0; c < 3; c++) { const x = P[v + c]; if (x < T6[c]) T6[c] = x; if (x > T6[c + 3]) T6[c + 3] = x; } }
      return T6;
    });
  };
  const instBoxes = (geo, obj, n) => {
    const p = geo.attributes.position, P = rawOf(p), A = rawOf(obj.instanceMatrix);
    if (!P || !A || p.itemSize !== 3 || p.normalized || !(P instanceof Float32Array) || A.length < n * 16) return null;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.count * 3; i++) { const x = P[i], c = i % 3; if (x < lo[c]) lo[c] = x; if (x > hi[c]) hi[c] = x; }
    return pack(n, (i) => {
      const o = i * 16;
      for (let r = 0; r < 3; r++) { let a = A[o + 12 + r], b = a; for (let c = 0; c < 3; c++) { const m = A[o + c * 4 + r], u = m * lo[c], w = m * hi[c]; if (u < w) { a += u; b += w; } else { a += w; b += u; } } T6[r] = a; T6[r + 3] = b; }
      return T6;
    });
  };
  // 箱が一つも視野に掛からなければ true。視野の面を物の置き場へ写して比べる（写した後も値は場の歩の長さのまま＝余裕 PAD がそのまま効く）
  const boxesOut = (cam, obj, rec) => {
    planes(cam);
    const W = obj.matrixWorld.elements, B = rec.b, nb = B.length / 6;
    for (let p = 0; p < 20; p += 4) {
      const x = FR[p], y = FR[p + 1], z = FR[p + 2];
      LP[p] = x * W[0] + y * W[1] + z * W[2]; LP[p + 1] = x * W[4] + y * W[5] + z * W[6]; LP[p + 2] = x * W[8] + y * W[9] + z * W[10]; LP[p + 3] = x * W[12] + y * W[13] + z * W[14] + FR[p + 3] + PAD;
    }
    const out = (i) => {
      const o = i * 6;
      for (let p = 0; p < 20; p += 4) {
        const x = LP[p], y = LP[p + 1], z = LP[p + 2];
        if ((x >= 0 ? x * B[o + 3] : x * B[o]) + (y >= 0 ? y * B[o + 4] : y * B[o + 1]) + (z >= 0 ? z * B[o + 5] : z * B[o + 2]) + LP[p + 3] < 0) return true;
      }
      return false;
    };
    if (rec.h < nb && !out(rec.h)) return false;
    for (let i = 0; i < nb; i++) if (i !== rec.h && !out(i)) { rec.h = i; return false; }
    return true;
  };
  let boxF = -1, boxBud = 0;
  // 広い形の控え。箱が作れていれば返す
  const boxRec = (obj, geo, n) => {
    const p = geo.attributes.position, ix = geo.index, im = n ? obj.instanceMatrix : null;
    let r = BOX.get(obj);
    const pv = p ? p.version : -1, iv = ix ? ix.version : -1, mv = im ? im.version : -1;
    if (r === undefined || r.g !== geo || r.p !== p || r.pv !== pv || r.ix !== ix || r.iv !== iv || r.mv !== mv || r.n !== n) {
      const old = r; r = { g: geo, p, pv, ix, iv, mv, n, b: null, w: old ? Math.min(2000, (old.w0 || 20) * 2) : 20, no: false, h: 0 }; r.w0 = r.w;   // 書き替わる物は待つ回数を倍々に延ばす
      BOX.set(obj, r);
    }
    if (r.b || r.no) return r.b ? r : null;
    if (r.w > 0) { r.w--; return null; }
    const work = n ? n * 3 + (p ? p.count : 0) : (ix ? ix.count : p ? p.count : 0), f = info.render.frame;
    if (!p || work > 400000 || !n && ix && (ix.usage !== THREE.StaticDrawUsage || geo.userData.terrainViewIndex)) { r.no = true; STAT3.none++; return null; }
    if (f !== boxF) { boxF = f; boxBud = 0; }
    if (boxBud > 0 && boxBud + work > 60000) return null;   // 一回の描きで作り過ぎない（次の描きで）
    boxBud += work;
    const t0 = performance.now(); r.b = n ? instBoxes(geo, obj, n) : meshBoxes(geo); STAT3.buildMs += performance.now() - t0;
    if (r.b) STAT3.built++; else { r.no = true; STAT3.none++; }
    return r.b ? r : null;
  };
  // 広い形か（three の球の省きで足りる小さな物は見ない）
  const wide = (obj, geo) => {
    if (obj.frustumCulled === false) return true;
    const bs = obj.isInstancedMesh === true ? obj.boundingSphere : geo.boundingSphere;
    if (!bs) return false;
    const W = obj.matrixWorld.elements;
    return bs.radius * bs.radius * (W[0] * W[0] + W[1] * W[1] + W[2] * W[2]) > 36;
  };

  // 物ごとの控え（three の物に名を足さない）：e＝最後に本当に描いた時の回・m＝その材質・h＝前に見えた実体
  const REC = new WeakMap();
  let epoch = 1, lastPrograms = -1, lastFrame = 0;
  const rbd = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (cam, scene, geo, mat, obj, grp) {
    if (K1370O && !(globalThis.__apx && globalThis.__apx.k1370o === 0) && obj && obj.isMesh === true && obj.isSkinnedMesh !== true && obj.isBatchedMesh !== true && obj.morphTargetInfluences === undefined && (obj.isInstancedMesh !== true || obj.count > MAXN) &&
      mat && cam && cam.isCamera === true && cam.isArrayCamera !== true && mat.isMeshDepthMaterial !== true && mat.isMeshDistanceMaterial !== true && !mat.displacementMap && geo && geo.isInstancedBufferGeometry !== true && wide(obj, geo)) {
      const mp = props.get(mat), cp = mp.currentProgram, inst = obj.isInstancedMesh === true;
      if (cp && (mp.instancing === true) === inst && progStock.get(cp.program) === true) {
        const np = info.programs ? info.programs.length : 0, f = info.render.frame;
        if (np !== lastPrograms || f - lastFrame > REFRESH || f < lastFrame) { lastPrograms = np; lastFrame = f; epoch++; }
        let rec = REC.get(obj);
        if (rec === undefined) REC.set(obj, rec = { e: 0, m: null, h: 0 });
        const br = boxRec(obj, geo, inst ? obj.count : 0);
        if (rec.e === epoch && rec.m === mat) {
          if (br) { STAT3.seen++; if (boxesOut(cam, obj, br)) { STAT3.skip++; return; } }
          // 12/27 軽くする案28（?root1227=1）：三段目が箱を作れない形（詰めた数の頂点＝Float32 でない位置・書き替わる形）は、三段目に入った時から二段目（球）へ回らず必ず描いていた
          //   （上田 60 秒：骨の受けに付いた具足の部品が画面の外で毎コマ 1〜4 回）。箱の無い、frustumCulled を切った一つずつの物は、二段目と同じ球の調べで見る
          else if (ROOT1227 && F63DRAW && !inst && obj.frustumCulled === false && !(globalThis.__apx && globalThis.__apx.f63draw === 0)) {
            STAT2.seen++;
            const bs = sphereOf(geo, obj);
            if (bs) {
              planes(cam);
              const W = obj.matrixWorld.elements, sw = Math.sqrt(stretch2(W[0], W[1], W[2], W[4], W[5], W[6], W[8], W[9], W[10]));
              if (outAt(ID16, 0, W, sw, bs.x, bs.y, bs.z, bs.r)) { STAT2.skip++; return; }
            }
          }
        } else { rec.e = epoch; rec.m = mat; }
      }
    } else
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
    else if (F63DRAW && !(globalThis.__apx && globalThis.__apx.f63draw === 0) && obj && obj.isMesh === true && obj.frustumCulled === false && obj.isSkinnedMesh !== true && obj.isBatchedMesh !== true && obj.morphTargetInfluences === undefined &&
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
