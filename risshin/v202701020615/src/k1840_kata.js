// K1840：大名が自分で作る兜の形。置き場のスキャンの兜（ワット館・CC BY）は鉢の前と腰巻と吹返しが裂けていて寄りで崩れるので、
//   Blender で測ってならした形（k1840_hachi.js・tools/k1840_kabuto.py）を使う。鉢の型ごとに初めて使う時に一度だけ作って使い回す。三角は前の兜 16,000 → 3,000〜3,900
import * as THREE from 'three';
import { HACHI, KYOTSU, HACHI_UV, FUKIS, FUKI_KI } from './k1840_hachi.js';
import { MAEDATE, MON_MAE, KABUSE } from './k1844_maedate.js';
const bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const part = (p, f) => { const V = new Int16Array(bytes(p).buffer), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(V, (x) => x / 1e4), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(f).buffer), 1)); g.computeVertexNormals(); return g; };
const cache = new Map();
const fk = (f) => (FUKIS[f] ? f : 'maru');
export const MY_FUKI = Object.fromEntries(Object.entries(FUKI_KI).map(([k, [p, n]]) => [k, [-1, 1].map((s) => ({ p: new THREE.Vector3(s * p[0], p[1], p[2]), n: new THREE.Vector3(s * n[0], n[1], n[2]) }))]));
// 鉢＋眉庇と錣＋吹返し（maru＝丸く返る形・oo＝K1844 写真の大きく開いた形）を一つの形に
// K1850 変わり兜：鉢ごと形の変わる前立（尖り兜・栄螺・蛸）の時の、下に置く鉢。覆う物は鉢なし（kara）
export const hachiKosu = (fuki) => [KYOTSU, FUKIS[fk(fuki)]].map((q) => atob(q[0]).length / 6);   // K1861：眉庇と吹返し・錣の頂点の数（形の並びはこの順、後ろが鉢）
export const kabuse = (crest) => KABUSE[crest] || '';
export function hachiGeo(kind, fuki) {
  const kd = HACHI[kind] || kind === 'kara' ? kind : 'suji', id = kd + '.' + fk(fuki);
  if (cache.has(id)) return cache.get(id);
  const src = [KYOTSU, FUKIS[fk(fuki)], HACHI[kd]].filter(Boolean), P = src.map((q) => part(q[0], q[1])), n = P.reduce((a, g) => a + g.attributes.position.count, 0);
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), U = new Float32Array(n * 2), W = new Float32Array(n), ix = []; let o = 0;
  P.forEach((q, j) => {   // kbFlat：2＝漆・2.5＝覆輪の金・3〜3.98＝錣の一段の下〜上（humans_armor.js kabutoMat が塗り分ける）
    const ink = src[j][2] && bytes(src[j][2]), c = q.attributes.position.count; pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3);
    for (let i = 0; i < c; i++) { U[(o + i) * 2] = HACHI_UV[0]; U[(o + i) * 2 + 1] = HACHI_UV[1]; W[o + i] = ink ? ink[i] / 50 : 2; } for (const v of q.index.array) ix.push(v + o); o += c;
  });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('kbFlat', new THREE.BufferAttribute(W, 1));
  g.setIndex(ix); g.computeBoundingBox(); g.computeBoundingSphere();
  cache.set(id, g); return g;
}
// K1844（kaito の兜の写真六枚）：Blender で作った前立と忍緒（k1844_maedate.js・tools/k1844_maedate.py）。兜の座標のまま。無い名は null
export function maeGeo(kind) {
  const d = MAEDATE[kind]; if (!d) return null; const id = 'm.' + kind; if (cache.has(id)) return cache.get(id);
  const g = part(d[0], d[1]), uv = new Uint16Array(bytes(d[2]).buffer); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(uv, (x) => x / 4096), 2)); g.setAttribute('mk', new THREE.BufferAttribute(Float32Array.from(bytes(d[3])), 1));
  g.computeBoundingBox(); g.computeBoundingSphere(); cache.set(id, g); return g;
}
// 紋の丸のある前立に貼る本人の紋の板（真ん中と一辺）
export const maeMon = (kind) => (MON_MAE[kind] ? { p: new THREE.Vector3(...MON_MAE[kind].slice(0, 3)), n: new THREE.Vector3(0, MON_MAE[kind][4] ?? -0.05, 1).normalize(), w: MON_MAE[kind][3] } : null);
// 材質は一つの文だけ（金・銀と威の色は値で渡す）。印 mk で磨いた金物・彫り・象牙・木彫り・組紐・房・漆を塗り分けるので、前立一つを一回で描ける
const mats = new Map(); let hori = null;
const IROMAMA = typeof location === 'undefined' || !/[?&]k1863iro=0(&|$)/.test(location.search);
export function maeMat(kane, lace, jiyu = false) {   // jiyu（K1861）：飾りごとの色と質感を頂点（kc）から、緒の色を色の表（jiyu.lace）から読む
  const id = jiyu ? 'j|' + jiyu.id + '|' + jiyu.n : kane + '|' + lace; if (mats.has(id)) return mats.get(id);
  if (!hori) { hori = new THREE.TextureLoader().load(new URL('../assets/home/k1844_hori.webp', import.meta.url).href); hori.anisotropy = 4; }
  const gin = kane === 'gin', col = (h) => ({ value: new THREE.Color(h) }), KIN = 0xf6d07c, GIN = 0xe6eaf0, m = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.8, side: THREE.DoubleSide });
  const u = { hori: { value: hori }, kMain: col(gin ? GIN : KIN), kSub: col(gin ? KIN : GIN), kLace: jiyu ? { value: jiyu.lace } : col(lace), kKin: { value: lace === 0x1c1a1a ? 1 : 0 }, kTare: { value: TARE }, ...(jiyu ? { gaz: jiyu.gaz } : {}) };   // 黒の威の緒は、写真6 の金と黒の打ち紐
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = (jiyu ? 'attribute vec4 kc; varying vec4 vKc;\n' : '') + 'attribute float mk; uniform vec4 kTare; varying float vMk; varying vec2 vMu; varying vec3 vMp;\nmat3 tareM() { float a = sin(kTare.x), b = cos(kTare.x), c = sin(kTare.w), d = cos(kTare.w); return mat3(d, c, 0.0, -c, d, 0.0, 0.0, 0.0, 1.0) * mat3(1.0, 0.0, 0.0, 0.0, b, a, 0.0, -a, b); }\n' + sh.vertexShader
      // 結びより下の房は、頭が傾いても重さで真下へ垂れる（tareru が向きを渡す）
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n float tk = step(3.5, mk) * step(mk, 5.5) * step(abs(position.x), 0.09) * smoothstep(0.004, 0.016, kTare.y - position.y); if (tk > 0.0) objectNormal = mix(objectNormal, tareM() * objectNormal, tk);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (jiyu ? ' vKc = kc;' : '') + ' vMk = mk; vMu = uv; vMp = position; if (tk > 0.0) { vec3 tp = vec3(0.0, kTare.yz); transformed = mix(transformed, tp + tareM() * (transformed - tp), tk); }');
    sh.fragmentShader = (jiyu ? 'varying vec4 vKc; uniform sampler2D gaz; vec3 kGaz = vec3(-1.0);\n' : '') + 'uniform sampler2D hori; uniform vec3 kMain, kSub, kLace; uniform float kKin; varying float vMk; varying vec2 vMu; varying vec3 vMp; vec3 mH; float mMet, mRo, mBump;\nfloat isK(float k) { return step(abs(vMk - k), 0.5); }\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
      { mH = texture2D(hori, vMu).rgb; float cav = smoothstep(0.32, 0.62, mH.b), cord = isK(4.0) + isK(5.0); ${jiyu ? 'vec3 kMoto = kMain, kMain = vKc.a > 0.0 ? vKc.rgb : kMoto; ' : ''}mBump = isK(1.0) + isK(3.0) + isK(9.0) + isK(11.0) + isK(12.0) + isK(13.0); mMet = 0.8; mRo = 0.24; vec3 c = kMain;
        c = mix(c, mix(vec3(0.035, 0.026, 0.018), kMain, cav), isK(1.0)); mRo = mix(mRo, 0.34, isK(1.0)); c *= 1.0 - 0.45 * isK(9.0) * (1.0 - smoothstep(0.3, 0.6, mH.b));
        c = mix(c, vec3(0.80, 0.69, 0.50), isK(2.0)); c = mix(c, mix(vec3(0.035, 0.014, 0.007), vec3(0.23, 0.095, 0.038), cav), isK(3.0)); c = mix(c, vec3(0.012, 0.010, 0.009), isK(6.0)); c = mix(c, kSub, isK(7.0)); c = mix(c, vec3(0.42, 0.030, 0.014), isK(8.0)); c = mix(c, vec3(0.022, 0.025, 0.031), isK(10.0)); c = mix(c, mix(vec3(0.03, 0.022, 0.016), vec3(0.80, 0.74, 0.62), smoothstep(0.42, 0.55, mH.b)), isK(11.0)); c = mix(c, mix(vec3(0.004), vec3(0.045, 0.040, 0.037), cav), isK(12.0));   // 黒鉄・ひびの白漆・黒漆の彫り
        if (vMk > 12.5) { vec3 q = vMp * 46.0; float n1 = sin(q.x + 1.7 * sin(q.y * 0.9)) * sin(q.y * 1.1 + 1.3 * sin(q.z)) * sin(q.z * 0.9 + 1.5 * sin(q.x * 1.2)), n2 = sin(q.x * 4.3 + q.y * 2.1) * sin(q.y * 5.1 - q.z * 2.7) * sin(q.z * 4.7 + q.x * 1.9), w = smoothstep(-0.75, 0.55, n1 + 0.35 * n2); c = mix(kMain * vec3(0.44, 0.33, 0.19), kMain * vec3(0.70, 0.60, 0.44), w) * mix(0.30, 1.0, smoothstep(0.30, 0.62, mH.b)); mRo = mix(0.55, 0.36, w); }   // 使い込んだ金（13）：擦れた所は明るく、くすんだ所は茶
        float no = isK(2.0) + isK(3.0) + isK(6.0) + isK(8.0) + isK(10.0) + isK(11.0) + isK(12.0) + cord; mMet *= 1.0 - min(1.0, no); mRo = mix(mRo, 0.42, isK(2.0) + isK(3.0)); mRo = mix(mRo, 0.22, isK(6.0) + isK(8.0)); mRo = mix(mRo, 0.34, isK(12.0)); mRo = mix(mRo, 0.4, isK(10.0) + isK(11.0));
        if (cord > 0.5) { vec2 q = vec2(vMu.x * 0.64 / 0.0052, vMu.y * 4.0); float fw = 1.0 - smoothstep(0.25, 0.6, fwidth(q.x)), a = abs(fract(q.x + q.y) - 0.5) * 2.0, b = abs(fract(q.x - q.y) - 0.5) * 2.0, w = max(a, b);
          float th = abs(fract(vMu.y * 16.0) - 0.5) * 2.0, thf = 1.0 - smoothstep(0.3, 0.8, fwidth(vMu.y * 16.0)); vec3 l = mix(kLace, vec3(0.62, 0.44, 0.14), kKin * isK(4.0) * step(b, a));
          c = l * mix(mix(0.72, 0.42 + 0.72 * w, fw), mix(0.72, 0.4 + 0.75 * th, thf), isK(5.0)); mRo = 0.8; }
${jiyu ? `        { float kq = abs(vKc.a) - 1.0, ko = step(0.0, vKc.a) * (1.0 - cord), kk = isK(10.0) + isK(2.0) + isK(3.0); c = mix(c, vKc.rgb * mix(0.45, 1.0, cav), kk * ko); mMet = mix(mMet, 0.8, isK(10.0) * ko);   // 選んだ色は、羽・木彫り・角の地にも
          float on = 1.0 - min(1.0, cord + isK(6.0)); if (kq < 0.5) { mMet *= 1.0 - on; mRo = mix(mRo, 0.17, on); } else if (kq < 1.5) { float ns = sin(vMp.x * 610.0 + 2.0 * sin(vMp.y * 430.0)) * sin(vMp.y * 570.0 + 2.0 * sin(vMp.x * 390.0)); mMet = mix(mMet, 0.25, on); mRo = mix(mRo, 0.66, on); c *= mix(1.0, 0.82 + 0.16 * ns, on); } }
        if (vMk < -4.5) { vec3 gq = texture2D(gaz, vMu).rgb; if (vKc.a < 0.0) { c = kGaz = gq; mMet = 0.0; mRo = 0.42; } else c *= mix(0.42, 1.1, smoothstep(0.03, 0.75, dot(gq, vec3(0.3, 0.59, 0.11)))); }   // K1863：添付した画像の板。元の色か、選んだ金・銀・漆に絵の濃淡\n` : ''}        diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mMet;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (mBump > 0.5) { vec3 dp1 = dFdx(-vViewPosition), dp2 = dFdy(-vViewPosition); vec2 d1 = dFdx(vMu), d2 = dFdy(vMu); vec3 p2 = cross(dp2, normal), p1 = cross(normal, dp1), T = p2 * d1.x + p1 * d2.x, B = p2 * d1.y + p1 * d2.y; float s = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12)); vec2 n2 = (mH.rg - 0.502) * 2.0; normal = normalize(normal * sqrt(max(0.05, 1.0 - dot(n2, n2))) + (T * n2.x + B * n2.y) * s * faceDirection); }`)
      // 磨いた金物：明るい空・地平の帯・暗い地面が映る濃淡を向きで足す（映り込みの絵が弱い所でも茶に沈まない）
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 r = (vec4(reflect(-normalize(vViewPosition), normal), 0.0) * viewMatrix).xyz; float sky = smoothstep(-0.25, 0.55, r.y), hz = exp(-pow((r.y - 0.10) / 0.16, 2.0)), li = dot(irradiance, vec3(0.3333)) * 0.318;
        reflectedLight.indirectSpecular += mMet * diffuseColor.rgb * li * (0.4 + 0.95 * sky + 0.9 * hz); }`);
    // K1863（12/30）写真の板：強い光で赤が桃色に薄まる（露出の丸めが色を白へ寄せる）。光の明暗だけを受け取り、色みは写真のまま（明るさは写真の色で頭打ち。日陰でくすまないよう明るく、夜の暗さは触らない）。?k1863iro=0 で前
    if (jiyu && IROMAMA) sh.fragmentShader = sh.fragmentShader.replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
      #ifdef TONE_MAPPING
      if (kGaz.r >= 0.0) { const vec3 kL = vec3(0.3, 0.59, 0.11); vec3 kq = pow(kGaz, vec3(0.4545)); float ks = dot(gl_FragColor.rgb, kL) / max(dot(kq, kL), 0.02); ks *= 1.0 + 0.9 * smoothstep(0.1, 0.35, ks); ks *= ks; gl_FragColor.rgb = kq * sqrt(ks / sqrt(1.0 + ks * ks)); }
      #endif`);
  };
  m.customProgramCacheKey = () => 'k1844-mae5' + (jiyu ? IROMAMA ? 'j3' : 'j2' : ''); mats.set(id, m); return m;
}
// 描く前に、緒の房が垂れる向き（真下）を兜の傾きから渡す。胸の側へは曲げない。横へ流れた房の先（x 5cm）まで回す
// 胸の芯（首の付け根→背骨）の向きも見て、前へ屈んだ胸より内へは入れない。角の入れ物は材質の外に一つだけ：材質は戦の中で写される（clone）事があり、userData に置くと Vector4 でなくなって毎コマ止まる
const KNOT = { o_kao: [-0.071, 0.121], o_men: [-0.076, 0.158] }, TARE = new THREE.Vector4(0, -0.07, 0.12, 0), tA = new THREE.Vector3(), tB = new THREE.Vector3(), MUNE = 0.46;
export function tareru(mesh, kind, bones) {
  const [y, z] = KNOT[kind]; const neck = bones?.Neck, mune = bones?.Spine2; mesh.userData.tare = TARE;
  mesh.onBeforeRender = () => {
    const e = mesh.matrixWorld.elements, s = Math.hypot(e[0], e[1], e[2]) || 1, gx = -e[1] / s, gy = -e[5] / s, gz = -e[9] / s, ka = Math.atan2(gz, -gy); let a = ka * 1.4 + 0.06;
    if (neck && mune) { tA.setFromMatrixPosition(mune.matrixWorld); tB.setFromMatrixPosition(neck.matrixWorld); tA.sub(tB); const dy = (tA.x * e[4] + tA.y * e[5] + tA.z * e[6]) / s, dz = (tA.x * e[8] + tA.y * e[9] + tA.z * e[10]) / s, m = Math.atan2(dz, -dy); mesh.userData.mune = m; a = Math.max(a, m + MUNE + Math.max(0, m) * 1.2); }
    TARE.set(-Math.max(0, Math.min(1.5, a)), y, z, Math.max(-0.35, Math.min(0.35, Math.atan2(gx, -gy)))); mesh.material.uniformsNeedUpdate = true;
  };
  return mesh;
}
