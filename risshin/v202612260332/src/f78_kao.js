// 1.11 平たい顔（12/23 F78）：近い兵の顔の明るさの大半は units_model.js unitFill の補光（場の日・空と無関係の決まった向きの光）と、その照り返しの足し（下の 0.55）で、
//   日の向きの光は二割ほど＝形には鼻・目のくぼみ・頬の起伏があるのに（法線の色で見た・docs/status/f78_kao/）日の陰が出ず、前から照らした平たい面に見えた。
//   顔の肌の所だけ、形の向きと日の向き（場の一つ目の向きの光）で明るい側・陰の側を付け直す（光・形・絵・材質の数は増やさない。足すのは描き方の数行）。
//   既定は切（?f78kao=1 で入れる）。setF78Kao(false) で同じコマの前を撮る
import * as THREE from 'three';
export const F78KAO = typeof location !== 'undefined' && /[?&]f78kao=[12](&|$)/.test(location.search);
// 12/24 司令塔：同じコマの前後の道具だけが立てる実行時の口（globalThis.__apx.f78kao）。URL と OR・既定は切。描き方を組む時に読む（道具は戦を開く前に立てる）。乱数は使わない
export const f78On = () => F78KAO || !!(globalThis.__apx && globalThis.__apx.f78kao);
export const F78U = { value: 1 };
export function setF78Kao(on) { F78U.value = on ? 1 : 0; }
// uF78 の宣言：k705 の顔と k1204 の顔の両方が付く材質（小袖姿の本人・名のある人）では、二度書くと描き方の組み立てが落ちて体が丸ごと消えた
//   （12/23 本能寺：'uF78' : redefinition）。もう宣言があれば足さない
export const f78Decl = (src) => (/uniform float [^;]*\buF78\b/.test(src) ? '' : 'uniform float uF78;\n');
// mask：顔の肌の所なら 1 になる式（それぞれの描き方の中の名）。opaque_fragment の前に置く
export function f78Sun(mask) {
  if (!f78On()) return '';
  return `
  #if NUM_DIR_LIGHTS > 0
  if (uF78 > 0.5 && (${mask})) {
    vec3 f8d = directionalLights[0].direction;
    float f8s = dot(directionalLights[0].color, vec3(0.2126, 0.7152, 0.0722));
    float f8n = dot(normal, f8d);
    float f8w = smoothstep(-0.45, 0.8, f8n);
    float f8a = 0.6 + 0.3 * smoothstep(0.08, 0.6, f8s);   // 霧・曇り・夜（日が弱い）は少し控えめに
    // 陰の側は 0.48 倍まで・日の側は 1.3 倍まで（顔の平均の明るさはほぼ同じ。陰の側は青と緑を多めに落とし、灰でなく赤茶の陰に）
    outgoingLight *= mix(vec3(1.0), mix(vec3(0.5, 0.44, 0.42), vec3(1.3, 1.28, 1.26), f8w), f8a);
  }
  #endif`;
}

// 12/24 司令塔「束の顔（足軽）は箱のような平たい面のまま。鼻筋・眼窩・頬骨の陰が 3〜6m で読めるよう法線で凹凸を」（?f78kao=1 の中だけ）：
//   束の顔の升は中の段（粗い形）で、目のくぼみ・鼻筋・頬骨の高低が面に出ない。Blender で作った同じ種の近い段（lod0）の顔の升の三角を、
//   絵の座標の上に並べて「前への高さ」を焼き（形は作らない・焼くだけ）、大きな丸み（頭の球）を除いた細かい高低だけの絵にする。
//   crowd_vat.js の束の材質が、この高さの絵から法線を曲げ（画面の微分・three の bump と同じ式）、くぼみを少し暗くする。種ごとに一度・128 角
export const F78H = new Map();   // 顔の絵（kacchu2 の col）→ { tex, box }
const F78N = 128;
// opt：{ N（絵の升の数・既定 128）, r（大きな丸みを除くぼかしの幅・既定 6） }（12/25 武将の頭は 256・同じ式）
export function f78FaceH(col, lod0, box, F, opt = null) {
  if (!col || F78H.has(col)) return F78H.get(col) || null;
  let R = null;
  try {
    const P = lod0.attributes.position, UV = lod0.attributes.uv, I = lod0.index ? lod0.index.array : null, N = (opt && opt.N) || F78N;
    const bw = box[2] - box[0], bh = box[3] - box[1], H = new Float32Array(N * N).fill(NaN);
    const tri = (a, b, c) => {
      const pu = [a, b, c].map((i) => (UV.getX(i) - box[0]) / bw * N), pv = [a, b, c].map((i) => (UV.getY(i) - box[1]) / bh * N), pz = [a, b, c].map((i) => P.getZ(i) * F);
      if (pu.some((x) => x < -1 || x > N + 1) || pv.some((x) => x < -1 || x > N + 1)) return;
      const x0 = Math.max(0, Math.floor(Math.min(...pu))), x1 = Math.min(N - 1, Math.ceil(Math.max(...pu))), y0 = Math.max(0, Math.floor(Math.min(...pv))), y1 = Math.min(N - 1, Math.ceil(Math.max(...pv)));
      const d = (pv[1] - pv[2]) * (pu[0] - pu[2]) + (pu[2] - pu[1]) * (pv[0] - pv[2]); if (Math.abs(d) < 1e-9) return;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const X = x + 0.5, Y = y + 0.5, l0 = ((pv[1] - pv[2]) * (X - pu[2]) + (pu[2] - pu[1]) * (Y - pv[2])) / d, l1 = ((pv[2] - pv[0]) * (X - pu[2]) + (pu[0] - pu[2]) * (Y - pv[2])) / d, l2 = 1 - l0 - l1;
        if (l0 < -0.02 || l1 < -0.02 || l2 < -0.02) continue;
        const z = l0 * pz[0] + l1 * pz[1] + l2 * pz[2], o = y * N + x; if (!(H[o] >= z)) H[o] = z;
      }
    };
    if (I) for (let t = 0; t < I.length; t += 3) tri(I[t], I[t + 1], I[t + 2]); else for (let t = 0; t + 2 < P.count; t += 3) tri(t, t + 1, t + 2);
    // 埋まらない画素は隣から埋める
    for (let it = 0; it < 6; it++) { let miss = 0; const H2 = H.slice(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = y * N + x; if (H[o] === H[o]) continue; let s = 0, c = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = H[Y * N + X]; if (q === q) { s += q; c++; } } if (c) H2[o] = s / c; else miss++; } H.set(H2); if (!miss) break; }
    let mean = 0, mc = 0; for (const h of H) if (h === h) { mean += h; mc++; } mean = mc ? mean / mc : 0; for (let o = 0; o < H.length; o++) if (H[o] !== H[o]) H[o] = mean;
    // 大きな丸みを除く（箱の幅の 1/12 ほどのぼかしを引く）
    const blur = (A, r) => { const T = new Float32Array(A.length), B = new Float32Array(A.length); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0, c = 0; for (let k = -r; k <= r; k++) { const X = x + k; if (X < 0 || X >= N) continue; s += A[y * N + X]; c++; } T[y * N + x] = s / c; } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0, c = 0; for (let k = -r; k <= r; k++) { const Y = y + k; if (Y < 0 || Y >= N) continue; s += T[Y * N + x]; c++; } B[y * N + x] = s / c; } return B; };
    const BR = (opt && opt.r) || 6, Bl = blur(blur(H, BR), BR), px = new Uint8Array(N * N * 4);
    // opt.s（12/25 兵の顔）：升の島の境で高さが段になり、伊賀の頬に筋が出た＝細かい高さも少しならしてから引く
    const Hs = opt && opt.s ? blur(blur(H, opt.s), opt.s) : H;
    for (let o = 0; o < N * N; o++) { const dd = Math.max(-0.02, Math.min(0.02, Hs[o] - Bl[o])); px[o * 4] = Math.round(127.5 + dd / 0.02 * 127); px[o * 4 + 1] = px[o * 4 + 2] = 128; px[o * 4 + 3] = 255; }
    const tex = new THREE.DataTexture(px, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;   // 段の絵（=2 のくぼみの陰をならして読む）
    R = { tex, box: new THREE.Vector4(box[0], box[1], bw, bh) };
  } catch (e) { R = null; }
  F78H.set(col, R);
  return R;
}
// 12/25 司令塔「井伊直政など骨の形の武将の顔が 1.5m でのっぺり」（?f78bushou=1・既定切）：武将の頭（K705・B3 の具足）の形には鼻筋・目のくぼみ・頬の起伏がある
//   （法線の色で見た）のに、顔の明るさのほとんどが空の明かり（半球の光 1.31・上下の向きしか見ない）と補光で、日（0.52）の陰しか形を拾わない＝くぼみが暗くならず平たい。
//   頭の形（Blender の形そのもの）から顔の升の上に前への高さを焼き（束の顔と同じ f78FaceH・形は作らない）、くぼみ（目の升・鼻の脇・小鼻の下・口の端）に遮られた明かりの陰を、
//   面の向きの陰（下を向いた面・名の無い兵の顔と同じ式）と一緒に付ける。setF78Kao(false) で同じコマの前
export const F78BU = typeof location !== 'undefined' && /[?&]f78bushou=[12](&|$)/.test(location.search);
// 12/25 司令塔「前後の差がほとんど分からない。元が光なら、武将の顔の材質だけ空の明かりと補光を弱め、日の寄与を上げて」（?f78bushou=2）：
//   顔の升（頭・首）だけ、間接の明かり（空の半球・補光・照り返しの足し）を四割引き、日の直の明かりを 2.2 倍に。陰の側が黒い穴にならないよう、前の明るさの四割五分より下げない
export const F78BLV = { value: typeof location !== 'undefined' && /[?&]f78bushou=2(&|$)/.test(location.search) ? 2 : 1 };
// 12/25 F78（?f78ashi=1・既定切）：足軽・侍（名の無い兵・K697 の体）の顔も同じ根＝顔の升に空の明かりの底上げ（×2.1）が乗り、日 0.52 の陰が埋もれて平たい。
//   武将と同じ焼いた高さのくぼみの陰と、間接を四割引き・日を 2.2 倍（=2 と同じ配分）を兵の顔の升にも掛ける。甲冑・兜・体の升は触らない
export const F78AU = typeof location !== 'undefined' && /[?&]f78ashi=[123](&|$)/.test(location.search);
// =2（12/25 司令塔「くぼみの陰でなく、笠の下に地面の照り返しを入れて頬・鼻・顎の出っ張りを起こす」）：兵の顔の升に下からの柔らかい光（地面の色）
// =3（12/25 司令塔「山中城・須々万の目の周りと頬の凹凸がまだ薄い」）：=2 の照り返しに、顔の形の高さから陰（頬骨・鼻筋は明るく、目の窪み・頬の下・小鼻の脇は暗く）を足す。形は変えない
export const F78ALV = { value: typeof location !== 'undefined' ? (/[?&]f78ashi=3(&|$)/.test(location.search) ? 3 : /[?&]f78ashi=2(&|$)/.test(location.search) ? 2 : 1) : 1 };
export const F78BDBG = { value: 0 };   // 道具だけ：1 で武将の顔の焼いた高さ（赤）・前の面（緑）・くぼみ（青）を色で出す
export const F78BUMP = { value: 2.2 };   // 高さの強め（3〜6m で読めるよう本当の高さの 2.2 倍）。道具が変えて見比べる
// 12/24 司令塔「4m で差がまだ小さい。くぼみの暗さを一段（目・鼻の下・頬の下）強めた版を ?f78kao=2 で」：束の顔の段の強さ（1＝前の版・2＝強め）。
//   2 は高さを 1.5 倍・くぼみを深く暗く・下を向いた面（眉の下の目・鼻の下・頬骨の下・顎の下）に陰。道具は F78LV.value を変えて同じコマで並べる
export const F78LV = { value: (typeof location !== 'undefined' && /[?&]f78kao=2(&|$)/.test(location.search)) || (globalThis.__apx && globalThis.__apx.f78kao === 2) ? 2 : 1 };
