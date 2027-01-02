import * as THREE from 'three';
import { v2Ground, V2N } from './v2_shizen.js';
// 12/28 K1756 C2（文句表のまとめ 1-2 見た目）：既定で入・?k1756c2=0 で前（12/29 K1794。帳の五戦 ✕ は場面の違い＝道を固めた流しで根来・桶狭間・関ヶ原 +3% の内）。
//   C2U.value は描く間だけ読む値（1＝直しあり・0＝前の絵）。前後の写真は、同じコマでこの値だけを替えて撮る（docs/specs/k1756_c2_shashin/onaji_koma.js）。
export const C2_ON = !/[?&]k1756c2=0(&|$)/.test(globalThis.location?.search || '');
export const C2U = { value: C2_ON ? 1 : 0 };
export const C2 = { apply: null, world: null };   // 形・絵の差し替えを伴う直しを、撮る道具から切り替える口（ふだんは使わない）
// 兵の補光の足し（0〜）：夜の深さ、または日の方を向いたカメラ（兵の陰の側を見る）で増える。どちらもなめらかに変わる
const NIGHT_K = 0.42, BACK_K = 1.25;   // 夜 1.6 では本人の体が地面と同じ明るさに浮いて幽霊に見えた→地面の半分ほどの明るさまで
export const C2N = { value: 0 };   // 夜の深さ（草木の足しを夜に絞る）
export function c2Fill(W, cam, night) {
  C2N.value = night; C2.world = W;
  if (!C2U.value) return 0;
  const e = cam.matrixWorld.elements, s = W.sunOffset;
  const fl = Math.hypot(e[8], e[10]) || 1, sl = Math.hypot(s.x, s.z) || 1;
  const d = -(e[8] * s.x + e[10] * s.z) / (fl * sl);
  const t = Math.min(1, Math.max(0, (d + 0.2) / 0.9));
  return Math.max(NIGHT_K * night, BACK_K * t * t * (3 - 2 * t) * (1 - night));
}
// 補光の式（兵の材質の <aomap_fragment> の手前に入る）。k＝強さの式。
//   黒漆は色を掛けても黒のまま（一度目の試し：黒漆の槍の柄が赤く、陣笠が桃色に浮き、本人の黒い具足は変わらず）→ 色の持ち上げは二倍までに抑え、
//   黒い面には空の弱い返り（灰・上を向く板ほど）を足して、板と小札の形を読ませる
export const c2Glsl = (k, g = 0.5, m = 0.6) => `{
        float c2K = ${k} * (1.0 - smoothstep(20.0, 45.0, length(vViewPosition)));
        float c2L = max(dot(material.diffuseColor, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
        float c2Up = 0.5 + 0.5 * dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
        float c2Fc = max(0.0, dot(normal, normalize(vViewPosition)));
        float c2S = (0.25 + 0.75 * c2Up) * (0.55 + 0.45 * c2Fc);
        reflectedLight.indirectDiffuse += material.diffuseColor * clamp(0.06 / c2L, 0.6, 2.0) * vec3(0.80, 0.78, 0.74) * c2S * c2K * ${m.toFixed(2)} * (1.0 - smoothstep(0.08, 0.28, c2L));
        reflectedLight.indirectDiffuse += vec3(0.0215, 0.0208, 0.0196) * ${g.toFixed(2)} * c2S * c2K * (1.0 - smoothstep(0.012, 0.06, c2L));
      }`;
// 日の裏の葉の明るさの下限（12/29 v2・?v2nokori=0 で前）：日も空もほとんど届かない側の葉房が真っ黒の塊になる（杭瀬川・画素の 3.4%）。
//   F74 の ?f74tri=1（葉の掛け色の三割）は、曇りの戦（忍城）で葉の絵が全部消えて灰色の平らな塊になったので既定にできない。
//   下限は葉の陰の暗い緑（その四分の一）まで。夜は消す（夜の木を光らせない）
export function c2LeafFloor(sh) {
  if (!C2_ON || !V2N) return;
  sh.uniforms.uC2N = C2N;
  if (!sh.fragmentShader.includes('uC2N;')) sh.fragmentShader = 'uniform float uC2N;\n' + sh.fragmentShader;
  sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
    #if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
      outgoingLight = max(outgoingLight, diffuse * vColor.rgb * vec3(0.062, 0.074, 0.044) * (1.0 - 0.95 * uC2N));
    #endif
    #include <opaque_fragment>`);
}
// 補光の口（unitContour）を持たない武将の体（busho3d）へ、同じ式を足す
export const C2F = { value: 0 };
export function c2Body(sh, m = 0.6) {
  if (!C2_ON) return;
  sh.uniforms.uC2F = C2F;
  sh.fragmentShader = 'uniform float uC2F;\n' + sh.fragmentShader.replace('#include <aomap_fragment>', c2Glsl('uC2F', 0.55, m) + '\n#include <aomap_fragment>');
}
// 草木（文句表 1-2-7 葉が平たい黒い板・切り紙 17 戦）。形・株数・絵の読みは同じで、光の当て方だけ：
//   ①両面の葉は裏から見ると法線が裏返り、地面側の弱い光だけで黒い板になる→ 薄い葉は裏も表と同じ向きで照らす
//   ②樹冠の芯（葉の奥の塊）は元の色の 2〜7% で、葉の隙間から黒い角ばった板に見える→ 暗い深緑まで上げる
//   ③夜は空の透けを足さず、暗い深緑のまま（夜は夜）
export function c2Leaf(sh, bush = false) {
  if (!C2_ON) return;
  sh.uniforms.uC2 = C2U; sh.uniforms.uC2N = C2N;
  let f = 'uniform float uC2, uC2N;\n' + sh.fragmentShader;
  f = f.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
    #ifdef DOUBLE_SIDED
      normal *= mix(1.0, faceDirection, uC2);
    #endif`);
  f = f.replace('diffuseColor.rgb *= vec3(0.04, 0.07, 0.025);', 'diffuseColor.rgb *= mix(vec3(0.04, 0.07, 0.025), vec3(0.20, 0.25, 0.15), uC2);');
  // 低木は両面とも日を受けるようになった分だけ白っぽい薄緑に浮いた（根来・忍城）→ 葉の色を沈めて木の葉の緑へ寄せる
  if (bush) f = f.replace('#include <normal_fragment_begin>', 'diffuseColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.58, 0.40), uC2 * (1.0 - uC2N));\n#include <normal_fragment_begin>');
  f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    #if NUM_HEMI_LIGHTS > 0
      reflectedLight.indirectDiffuse += BRDF_Lambert(diffuseColor.rgb) * hemisphereLights[0].skyColor * ${bush ? '0.16 * (1.0 - 0.8 * uC2N)' : '0.4 * (1.0 - 0.6 * uC2N)'} * uC2;
      ${bush ? 'reflectedLight.indirectDiffuse *= 1.0 - 0.45 * uC2N * uC2;' : ''}
    #endif`);
  sh.fragmentShader = f;
}
// 地面（文句表 1-2-15 小石・四角い粒が繰り返してタイルに見える 8 戦）。絵の読みの回数は同じ：
//   ①土塊の升：土塊の無い所（clod＝0）まで割れ目の陰が掛かり、升がまるごと一段暗い四角いタイルになっていた→ 陰は土塊の周りだけ・升の境で消す
//   ②小石の絵は 2.2〜2.4m で繰り返す→ 既に読んでいる大きな斑（macro・macro2）で絵の置き場をゆるく曲げ、二枚目（向きと縮尺が違う）をどこでも少し混ぜる
export function c2Ground(sh) {
  if (!C2_ON) return;
  const f0 = sh.fragmentShader, A = 'float mixK = smoothstep(0.35, 0.65, macro2);', C = /float crustCrease = [^;]+;/;
  if (!f0.includes(A) || !C.test(f0)) { globalThis.__c2GroundMiss = true; if (f0.includes('float lsTden')) sh.fragmentShader = v2Ground(f0); return; }   // 下地を差し替えた戦（金ヶ崎）も、上の重ね塗り（株・石・斑）は同じ式なので v2 は通す
  sh.uniforms.uC2 = C2U;
  let f = f0.replace(A, A + `
          vec2 c2o = uC2 * (vec2(macro2, macro) - 0.5) * vec2(4.0, 10.0), c2r = c2o.yx * -0.8;
          mixK = mix(mixK, 0.3 + 0.55 * mixK, uC2);
          float c2g = smoothstep(0.44, 0.60, macro2 * 0.7 + macro * 0.3);`);
  f = f.replace(/texture2D\((tGrass|tDirt), wuv \*/g, 'texture2D($1, (wuv + c2o) *').replace(/texture2D\((tGrass|tDirt|tGrassPhoto|tDirtPhoto), ruv \*/g, 'texture2D($1, (ruv + c2r) *');
  f = f.replace(C, (m) => m + `
          { vec2 c2e = min(fract(clodUv), 1.0 - fract(clodUv)); float c2s = mix(1.0, smoothstep(0.0, 0.16, min(c2e.x, c2e.y)), uC2);
            dirt *= 1.0 - 0.17 * crustK * uC2; crustK *= c2s; clodK *= c2s; crustCrease *= mix(1.0, smoothstep(0.0, 0.16, clod), uC2); }`);
  //   ③小石は 38cm の升に一つずつ均しく散り、白く明るいので水玉の布に見えた→ 斑ごとに寄せ、色を土に近づける（升・形・読みは同じ）
  f = f.replace(/float lsPden = [^;]+;/, (m) => m + ' lsPden *= mix(1.0, 0.12 + 1.15 * c2g, uC2);')
    .replace(/float lsDen = [^;]+;/, (m) => m + ' lsDen *= mix(1.0, 0.25 + 0.95 * c2g, uC2);')
    .replace('* mix(0.95, 1.75, fract(lsPh.z * 13.7))', '* mix(mix(0.95, 0.8, uC2), mix(1.75, 1.3, uC2), fract(lsPh.z * 13.7))');
  sh.fragmentShader = 'uniform float uC2;\n' + v2Ground(f);
}
// 倒れた馬を坂に沿わせる（文句表 1-2-11 浮いて見える）：馬は向き（ヨー）だけで置かれ、坂では胴が -0.4〜+0.3m・頭が 0.66m 地面から離れていた。
//   倒れる間に、足もとの坂の傾きへ全体を寝かせる。倒れ切った後は計算しない
const _n = new THREE.Vector3(), _u = new THREE.Vector3(), _wp = new THREE.Vector3(), _pq = new THREE.Quaternion(), _t = new THREE.Quaternion(), _id = new THREE.Quaternion();
// 倒れた馬の色（「橙の板」天王寺・戸次川）：骨入りの馬から軽い形へ替わると、同じ毛色でも画面の明るさが 1.35 倍（赤 95 と 64）に跳ねていた。
//   倒れた軽い形だけ、頂点の色を沈めた写しを使う（位置・面の配列は共有・毛色と部品ごとに一つ。描く束の作りは同じ）
const DARK = new WeakMap(), DARK_K = 0.52;
function dark(g) {
  if (!g?.isBufferGeometry || g.userData.c2dark) return g;
  let d = DARK.get(g); if (d) return d;
  d = new THREE.BufferGeometry(); d.index = g.index; d.userData = { c2dark: g };
  for (const n in g.attributes) { const a = g.attributes[n]; if ((n === 'color' || n === 'col2') && a.array?.length) { const c = a.clone(); for (let i = 0; i < c.array.length; i++) c.array[i] *= DARK_K; d.setAttribute(n, c); } else d.setAttribute(n, a); }
  if (!g.boundingSphere) g.computeBoundingSphere(); d.boundingSphere = g.boundingSphere.clone(); if (g.boundingBox) d.boundingBox = g.boundingBox.clone();
  DARK.set(g, d); return d;
}
function c2Dark(H, on) {
  H.c2dk = on;
  H.pose.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes?.color) return;
    if (on) { const L = o.userData.lod; o.userData.c2g = o.geometry; o.geometry = dark(o.geometry); if (L) { o.userData.c2L = L; const M = [dark(L[0]), dark(L[1]), L[2]]; o.userData.lod = M; } }
    else if (o.userData.c2g) { o.geometry = o.userData.c2g; if (o.userData.c2L) o.userData.lod = o.userData.c2L; o.userData.c2g = o.userData.c2L = null; } });
}
export function c2Lay(h, H) {
  { const on = C2U.value > 0 && !(H.real && H.real.on) && H.deadT > 0; if (on !== !!H.c2dk) c2Dark(H, on); }
  if (!H.c2q) H.c2q = h.quaternion.clone();
  if (!C2U.value) { if (H.c2lay) { h.quaternion.copy(H.c2q); H.c2lay = 0; } return; }
  const W = C2.world; if (!W || !h.parent || (H.c2lay || 0) >= 1) return;
  const k = Math.min(1, Math.max(0, (H.deadT - 0.4) / 1.4)), e = k * k * (3 - 2 * k);
  h.getWorldPosition(_wp); const r = 0.8, x = _wp.x, z = _wp.z;
  _n.set(W.heightAt(x - r, z) - W.heightAt(x + r, z), 2 * r, W.heightAt(x, z - r) - W.heightAt(x, z + r)).normalize();
  if (_n.y < 0.75) _n.set(_n.x, 0, _n.z).setLength(0.66).setY(0.75).normalize();   // 切り立った縁では寝かせ過ぎない
  h.parent.getWorldQuaternion(_pq).invert(); _n.applyQuaternion(_pq);
  _u.set(0, 1, 0).applyQuaternion(H.c2q);
  h.quaternion.copy(_id).slerp(_t.setFromUnitVectors(_u, _n), e).multiply(H.c2q); H.c2lay = k;
}
// 白い細い草の束（文句表 1-2-7「墓標のように立つ」）：葉の法線が皆上を向き、日も空も目一杯に受けて、地面より明るい白っぽい棒に見えた。
//   地面の草の色（黄緑〜枯れ）へ寄せて沈め、根元ほど暗くして地面へ溶かす。夜はさらに沈める（形・株数は同じ）
export function c2Grass(sh) {
  if (!C2_ON) return;
  sh.uniforms.uC2 = C2U; sh.uniforms.uC2N = C2N;
  sh.vertexShader = 'varying float vC2h;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vC2h = position.y;');
  sh.fragmentShader = 'uniform float uC2, uC2N; varying float vC2h;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.60, 0.60, 0.50) * (0.55 + 0.45 * smoothstep(0.0, 0.45, vC2h)) * (1.0 - 0.35 * uC2N), uC2);`);
}
// 木の幹（文句表 1-2-7「黒い板」）：日の裏の幹は照り返しが無く、昼でも (5,4,2)/255 の真っ黒の筒に写る。F54 が 12/18 に見つけて ?f54miki=1 に書いた直しと同じ考えで、
//   照り返しを足し、木肌の色の六割を明るさの下限に置く。夜は下限を二割まで下げて闇に浮かせない。日向の幹は下限より明るいので変わらない
export function c2Bark(sh) {
  if (!C2_ON) return;
  sh.uniforms.uC2 = C2U; sh.uniforms.uC2N = C2N;
  sh.fragmentShader = 'uniform float uC2, uC2N;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += reflectedLight.indirectDiffuse * 1.5 * uC2 * (1.0 - 0.7 * uC2N);
    outgoingLight = max(outgoingLight, diffuseColor.rgb * 0.60 * (1.0 - 0.8 * uC2N) * uC2);
    #include <opaque_fragment>`);
}
