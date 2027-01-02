// 人の処理：馬の毛と材質。外部向けの入口は humans.js。
import * as THREE from 'three';
import { V2N } from './v2_shizen.js';
import { c2Body } from './k1756c2.js';
import { HR, braidedCordMap } from './humans_horse_model.js';
import { GRIME, CLOTH_W } from './humans_materials.js';
import { WET } from './world.js';


// ---- 材質 ----
const _lin = (hex) => new THREE.Color(hex);
// 馬の材質の道具：値の揺らぎ・丸み（凸は +、凹は -）・毛の向きの照り（Kajiya-Kay）
const HORSE_GLSL = `
float hHb(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hVn(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hHb(i), hHb(i + vec3(1,0,0)), f.x), mix(hHb(i + vec3(0,1,0)), hHb(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hHb(i + vec3(0,0,1)), hHb(i + vec3(1,0,1)), f.x), mix(hHb(i + vec3(0,1,1)), hHb(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float hCurv(vec3 n, vec3 vp) {
  vec3 dx = dFdx(vp), dy = dFdy(vp);
  return dot(dFdx(n), dx) / max(dot(dx, dx), 1e-10) + dot(dFdy(n), dy) / max(dot(dy, dy), 1e-10);
}
float hStrand(vec3 T, vec3 L, vec3 V, float p) { vec3 H = normalize(L + V); float t = dot(T, H); return pow(sqrt(max(0.0, 1.0 - t * t)), p); }
`;
// 形の座標 → 馬の根元の座標（形ごと）と、その逆
function rootU(k) {
  const M = HR.toRoot[k] || new THREE.Matrix4();
  return { uToRoot: { value: M }, uFromRoot: { value: M.clone().invert() } };
}
// 日の光の毛の照り（lights_fragment_end の後に足す。T は画面の座標の毛の向き）
const sheenGlsl = (T, amt) => `
      #if NUM_DIR_LIGHTS > 0
      {
        vec3 hT = normalize(${T} - normal * dot(normal, ${T}));
        vec3 hV = normalize(vViewPosition);
        float hnl = smoothstep(0.0, 0.3, dot(normal, directLight.direction));
        // 一つ目は毛の表の白い照り、二つ目は毛の中を通った色の付いた照り（少しずらす）
        float s1 = hStrand(hT, directLight.direction, hV, 110.0), s2 = hStrand(normalize(hT + normal * 0.25), directLight.direction, hV, 22.0);
        reflectedLight.directSpecular += directLight.color * hnl * (s1 * 0.045 * vec3(1.0) + s2 * 0.05 * min(diffuseColor.rgb * 2.2 + 0.05, vec3(1.0))) * (${amt});
      }
      #endif`;
function horseMaterials(st) {
  const pts = st.points ?? 0;
  const k = [st.coat, st.mane, pts, st.tack].join('|');
  if (HR.mats.has(k)) return HR.mats.get(k);
  const T = HR.tex;
  // 体：色の絵は明るさだけ（毛の基準が 0.5）。毛色を掛ける。鹿毛は脚先を黒く、どの毛色も鼻づらは暗い肌
  const coat = _lin(st.coat), mane = _lin(st.mane);
  const body = new THREE.MeshStandardMaterial({ map: T.horse_col, normalMap: T.horse_nrm, normalScale: new THREE.Vector2(0.58, 0.58), roughness: 0.62, metalness: 0 });
  // 11/19 imac/look-cavalry：尻と肩の広い面が空を映して桃色に光り、樹脂の置物に見えた。在来馬（木曽馬・御崎馬の写真）は冬毛まじりの鈍い毛並みで、
  //   艶は毛の向きの細い照り（下の sheenGlsl）だけ。空の映り込みを半分より下げ、肩・尻・首の筋肉の起伏（凹凸の絵）を強める
  body.envMapIntensity = 0.4;   // 11/5 写真の木曽馬：肩・肋・尻の筋肉の起伏と、日の当たる所の毛の艶がはっきり見える
  body.color.copy(coat).multiplyScalar(0.85);
  // 毛色から腹の淡さを決める。葦毛にも粒状の斑は足さない。
  const hsl = new THREE.Color(st.coat).getHSL({}), grey = hsl.s < 0.14 && hsl.l > 0.3;
  const fx = new THREE.Vector4(pts >= 1 ? 0.8 : grey ? 0 : 0.35, grey ? 1 : 0, grey ? 0 : hsl.l > 0.12 ? 0.8 : 0.3, hsl.l < 0.1 ? 1 : 0.4);
  const U = { uPR: { value: new THREE.Vector3(mane.r / Math.max(0.002, coat.r), mane.g / Math.max(0.002, coat.g), mane.b / Math.max(0.002, coat.b)).clampScalar(0, 1.5) }, uPts: { value: pts }, uFx: { value: fx }, uGrime: GRIME, uWet: WET, ...rootU('body') };
  body.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    // vRP：馬の根元の座標（m）。vHT：毛の流れる向き（画面の座標。体は後ろへ、首は下へ、脚は下へ）
    sh.vertexShader = 'uniform mat4 uToRoot, uFromRoot;\nvarying vec3 vHP, vRP, vHT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vHP = position; vRP = (uToRoot * vec4(position, 1.0)).xyz;
      {
        vec3 d = mix(vec3(0.0, -0.3, -1.0), vec3(0.0, -1.0, -0.35), smoothstep(0.45, 0.75, vRP.z));
        d = mix(d, vec3(0.0, -1.0, 0.0), smoothstep(0.82, 0.62, vRP.y));
        vec3 hT = mat3(uFromRoot) * d;
        #ifdef USE_SKINNING
          hT = (skinMatrix * vec4(hT, 0.0)).xyz;
        #endif
        vHT = normalize(normalMatrix * hT);
      }`);
    sh.fragmentShader = 'uniform vec3 uPR;\nuniform vec4 uFx;\nuniform float uPts, uGrime, uWet;\nvarying vec3 vHP, vRP, vHT;\nfloat hWet, hMud, hDust;\n' + HORSE_GLSL + sh.fragmentShader.replace('#include <map_fragment>', `
      {
        // 元の絵の強い白黒を抑え、広い濃淡だけで毛色と筋肉の丸みを見せる。
        vec3 r = vRP;
        vec4 texel = texture2D(map, vMapUv);
        float shade = clamp(dot(texel.rgb, vec3(0.3, 0.59, 0.11)) / 0.214, 0.72, 1.22);
        diffuseColor.rgb = diffuse * shade;
        // 11/5 common_1105i：一色の塗りは近くで樹脂の置物に見えた（写真の木曽馬は毛色に大きなむらと、体の長さの向きに流れる短い毛の筋がある）。
        //   細かな筋は画素より細くなる遠くでは均す（ちらつかせない）
        float hfw = max(fwidth(r.x), max(fwidth(r.y), fwidth(r.z)));
        diffuseColor.rgb *= 0.94 + 0.12 * hVn(r * 2.6 + 4.0);
        float hairS = hVn(vec3(r.x * 260.0, r.y * 260.0, r.z * 22.0)) - 0.5;
        diffuseColor.rgb *= 1.0 + hairS * 0.16 * (1.0 - smoothstep(0.25, 0.7, hfw * 260.0));
        float legs = (1.0 - smoothstep(0.24, 0.55, r.y)) * clamp(uPts, 0.0, 1.0);
        diffuseColor.rgb *= mix(vec3(1.0), uPR, legs);
        diffuseColor.rgb *= 1.0 - smoothstep(1.15, 1.3, r.y) * 0.1;
        diffuseColor.rgb *= 1.0 - smoothstep(1.65, 1.82, r.z) * 0.3;
        float flank = (1.0 - smoothstep(0.95, 1.18, r.y)) * smoothstep(0.65, 0.9, r.y);
        diffuseColor.rgb *= 1.0 + flank * uFx.z * 0.12;
        // 汚れは脚先に薄く広げる。胸の白い泡・塩・細かな泥の点は描かない。
        hMud = (1.0 - smoothstep(0.08, 0.42, r.y)) * (0.25 + uGrime * 0.25);
        hDust = (1.0 - smoothstep(0.35, 0.8, r.y)) * uGrime * 0.12 * (1.0 - uWet);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.075, 0.058, 0.04), hMud);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.17, 0.13), hDust);
        hWet = max(uWet * 0.65, (1.0 - smoothstep(0.24, 0.4, abs(r.z))) * smoothstep(0.9, 1.05, r.y) * uGrime * 0.3);
        diffuseColor.rgb *= 1.0 - hWet * 0.12;
      }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.46, hWet);
        roughnessFactor = mix(roughnessFactor, 0.88, max(hMud, hDust));`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {
        // 11/20 imac/look-cavalry 二回目（設楽原の戦場の写真）：日を背にした馬は、回り込む光が面の向きによらず一様で、暗く平らな影絵に見えた。
        //   陰の中でも背と尻の上は空の明るさを受け、腹と脚の内は沈む（木曽馬の逆光の写真）。回り込む光に上下の差を付け、輪郭に毛並みの鈍い照り返しを薄く足す
        float upH = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
        reflectedLight.indirectDiffuse *= 0.58 + 0.62 * smoothstep(-0.7, 0.9, upH);
        float frH = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
        reflectedLight.indirectDiffuse *= 1.0 + 0.7 * frH * smoothstep(-0.3, 0.5, upH) * (1.0 - hMud);
      }` + sheenGlsl('vHT', '1.0 * (1.0 - hMud)'));
  };
  // 12/29 K1756-25 の残り：馬の体は人と違い夜と逆光の補光（k1756c2.js）を受けず、乗り手だけ明るい黒い塊だった。同じ式を通す（毛色は漆より明るいので半分の強さ。同じ強さでは夜に馬だけ浮いた・?v2nokori=0 で前）
  if (V2N) { const pre = body.onBeforeCompile; body.onBeforeCompile = (sh, r) => { pre(sh, r); c2Body(sh, 0.3); }; }
  // 11/26 クラウドわ K564【難】：遠めの骨入りの馬は体と鬣を一つの形で描く（humans_horse_model.js の bodyHairGeometry）。
  //   鬣の点（hoffm.w＝1）は鬣の色・尾の垂れ（鬣の材質と同じ曲げ）・見る側へ向けた面の向きにする。体の点は hoffm＝0 で前のまま
  const merged = !!HR.lo?.bodyHair;
  if (merged) {
    const U2 = { uMane: { value: new THREE.Color(mane) }, uClothW: CLOTH_W };
    const pre = body.onBeforeCompile;
    body.onBeforeCompile = (sh, r) => {
      pre(sh, r);
      Object.assign(sh.uniforms, U2);
      sh.vertexShader = 'attribute vec4 hoffm;\nuniform vec4 uClothW;\nvarying float vHm;\nvec3 hairDW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHm = hoffm.w; hairDW = vec3(0.0);')
        .replace('#include <skinning_vertex>', `#include <skinning_vertex>
      #ifdef USE_SKINNING
      if (dot(hoffm.xyz, hoffm.xyz) > 1e-10) {
        vec3 offW = mat3(modelMatrix) * (skinMatrix * vec4(hoffm.xyz, 0.0)).xyz;
        float L = length(offW);
        vec3 dW = offW / max(L, 1e-5);
        float u = clamp(L / 0.42, 0.0, 1.0);
        float stream = clamp(1.0 + dW.y, 0.0, 1.0);
        vec3 nd = normalize(mix(dW, vec3(0.0, -1.0, 0.0), mix(0.3, 0.56, u)));
        vec3 side = normalize(cross(nd, vec3(0.0, 1.0, 0.0)) + vec3(1e-4, 0.0, 0.0));
        float ph = uClothW.w * (2.4 + 7.0 * stream) - L * 9.0 + modelMatrix[3].x * 1.7 + modelMatrix[3].z * 1.3;
        float amp = u * (0.006 + 0.05 * stream);
        hairDW = nd * L - offW + side * sin(ph) * amp + vec3(0.0, 1.0, 0.0) * sin(ph * 1.31 + 1.0) * amp * 0.35;
      }
      #endif`)
        .replace('#include <project_vertex>', `vec4 mvPosition = viewMatrix * (modelMatrix * vec4(transformed, 1.0) + vec4(hairDW, 0.0));
      gl_Position = projectionMatrix * mvPosition;`);
      sh.fragmentShader = 'uniform vec3 uMane;\nvarying float vHm;\n' + sh.fragmentShader.replace('#include <normal_fragment_begin>', `
      if (vHm > 0.5) { diffuseColor.rgb = uMane * mix(0.8, 1.0, smoothstep(0.0, 0.3, vMapUv.y)) * (1.0 + 0.14 * smoothstep(0.6, 1.0, vMapUv.y)) * (1.0 - uWet * 0.15); roughnessFactor = 0.78; }
      #include <normal_fragment_begin>
      if (vHm > 0.5 && dot(normal, vViewPosition) < 0.0) normal = -normal;`).replace('#include <normal_fragment_maps>', 'if (vHm < 0.5) {\n#include <normal_fragment_maps>\n}');
    };
  }
  body.customProgramCacheKey = () => (merged ? 'horsebody9m' : 'horsebody9') + (V2N ? 'n' : '');
  // 連続した束の面に、縦の柔らかな筋を付ける。透明な粒で穴を開けない。
  const hair = new THREE.MeshStandardMaterial({ color: mane, side: THREE.DoubleSide, roughness: 0.78, metalness: 0 });
  hair.onBeforeCompile = (sh) => {
    sh.uniforms.uWet = WET; sh.uniforms.uClothW = CLOTH_W;
    // 11/20 imac/look-cavalry 二回目：尾の垂れる所は尾の骨の先に固く付くので、駆けて骨が上がると黒い棒のまま後ろへ立った。
    //   骨の先からのずれ（hoff）を、世界の「下」へ先ほど強く曲げ（止まれば元の垂れ、駆ければ後ろへ流れて先が落ちる弧）、流れている時ほど大きく波打たせる。
    //   骨の動きから形を決めるので一頭ごとの値は要らない（材質は共有のまま・毎コマ何も作らない）。影の形は前のまま
    sh.vertexShader = 'attribute vec3 hoff;\nuniform vec4 uClothW;\nvarying vec2 vHairUv;\nvec3 hairDW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHairUv = uv; hairDW = vec3(0.0);')
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
      #ifdef USE_SKINNING
      if (dot(hoff, hoff) > 1e-10) {
        vec3 offW = mat3(modelMatrix) * (skinMatrix * vec4(hoff, 0.0)).xyz;
        float L = length(offW);
        vec3 dW = offW / max(L, 1e-5);
        float u = clamp(L / 0.42, 0.0, 1.0);
        float stream = clamp(1.0 + dW.y, 0.0, 1.0);
        vec3 nd = normalize(mix(dW, vec3(0.0, -1.0, 0.0), mix(0.3, 0.56, u)));
        vec3 side = normalize(cross(nd, vec3(0.0, 1.0, 0.0)) + vec3(1e-4, 0.0, 0.0));
        float ph = uClothW.w * (2.4 + 7.0 * stream) - L * 9.0 + modelMatrix[3].x * 1.7 + modelMatrix[3].z * 1.3;
        float amp = u * (0.006 + 0.05 * stream);
        hairDW = nd * L - offW + side * sin(ph) * amp + vec3(0.0, 1.0, 0.0) * sin(ph * 1.31 + 1.0) * amp * 0.35;
      }
      #endif`)
      .replace('#include <project_vertex>', `vec4 mvPosition = viewMatrix * (modelMatrix * vec4(transformed, 1.0) + vec4(hairDW, 0.0));
      gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = 'uniform float uWet;\nvarying vec2 vHairUv;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      // 毛の筋：房の幅の中に太さの違う筋を重ね、根元は暗く、毛先は日に焼けて少し明るい。遠くでは筋を均す（ちらつかせない）
      float fade = 1.0 - smoothstep(0.15, 0.5, fwidth(vHairUv.x) * 9.0);
      float hx = vHairUv.x;
      float strand = 0.55 * cos(hx * 37.7 + sin(vHairUv.y * 5.0) * 1.3) + 0.3 * cos(hx * 88.0 + 1.7) + 0.15 * cos(hx * 151.0 + vHairUv.y * 3.0);
      diffuseColor.rgb *= 1.0 + 0.2 * strand * fade;
      diffuseColor.rgb *= mix(0.8, 1.0, smoothstep(0.0, 0.3, vHairUv.y)) * (1.0 + 0.14 * smoothstep(0.6, 1.0, vHairUv.y));
      // 房の縁は薄く暗い（板の縁を見せない）
      diffuseColor.rgb *= 0.88 + 0.12 * smoothstep(0.0, 0.25, min(hx, 1.0 - hx));
      diffuseColor.rgb *= 1.0 - uWet * 0.15;`).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      // 11/19 imac/look-cavalry：房の板は表と裏で面の向きを裏返すので、少し捻れた房が一枚ごとに明るさを変え、寄ると鬣が四角い石垣の目に見えた。
      //   板の表裏では裏返さず、均した面の向き（humans_horse_model.js の horseHairGeometry）を見る側へ向けるだけにする
      #ifdef DOUBLE_SIDED
        normal *= faceDirection;
      #endif
      if (dot(normal, vViewPosition) < 0.0) normal = -normal;`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      {
        // 毛の照り（Kajiya-Kay）：毛の向きは絵の縦（uv の v）の向き
        // 11/19 imac/look-cavalry：毛の向きを画面の微分から取ると三角形ごとに向きが変わり、寄ると鬣が三角の破片の寄せ集めに光った。
        //   鬣も尾も下へ垂れる毛なので、毛の向きは「下」を面に沿わせた向きにする（面をまたいで滑らかに続く）
        vec3 hT = normalize((viewMatrix * vec4(0.0, -1.0, 0.0, 0.0)).xyz);
        hT = normalize(hT - normal * dot(normal, hT) + 1e-5);
        vec3 hV = normalize(vViewPosition);
        float s1 = hStrandH(hT, directLight.direction, hV, 80.0), s2 = hStrandH(normalize(hT + normal * 0.3), directLight.direction, hV, 14.0);
        reflectedLight.directSpecular += directLight.color * (s1 * 0.06 + s2 * 0.05 * min(diffuseColor.rgb * 3.0 + 0.04, vec3(1.0))) * smoothstep(-0.2, 0.3, dot(normal, directLight.direction)) * fade;
      }
      #endif`);
    sh.fragmentShader = 'float hStrandH(vec3 T, vec3 L, vec3 V, float p) { vec3 H = normalize(L + V); float t = dot(T, H); return pow(sqrt(max(0.0, 1.0 - t * t)), p); }\n' + sh.fragmentShader;
  };
  hair.customProgramCacheKey = () => 'horsehair9';
  // 蹄：角質の暗い灰茶に、上から下へ伸びる成長の筋。蹄冠は毛の際で暗く、下は泥が固まる（日本の馬は蹄鉄を打たない）
  const shoe = new THREE.MeshStandardMaterial({ map: T.shoe_col, roughness: 0.62, color: 0x6a625a });
  const SU = { uGrime: GRIME, uWet: WET, ...rootU('shoe') };
  shoe.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, SU);
    sh.vertexShader = 'uniform mat4 uToRoot;\nvarying vec3 vRP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRP = (uToRoot * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = 'uniform float uGrime, uWet;\nvarying vec3 vRP;\nfloat hMud;\n' + HORSE_GLSL + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 r = vRP;
        float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        float grow = hVn(vec3(r.x * 500.0, r.y * 18.0, r.z * 500.0)) * 0.6 + hVn(vec3(r.x * 1400.0, r.y * 40.0, r.z * 1400.0)) * 0.4;
        vec3 horn = vec3(0.085, 0.074, 0.062) * (0.75 + lum * 0.9) * (0.78 + grow * 0.44);
        // 蹄冠：上の縁は毛の際で暗く
        horn *= 1.0 - smoothstep(0.1, 0.13, r.y) * 0.4;
        diffuseColor.rgb = horn;
        // 下の縁の欠けと、固まった泥
        hMud = smoothstep(0.05, 0.0, r.y) * (0.5 + 0.5 * hVn(r * 120.0)) + smoothstep(0.82, 0.92, hVn(r * 200.0)) * 0.6;
        hMud = clamp(hMud * (0.5 + 0.5 * uGrime) + smoothstep(0.035, 0.0, r.y) * 0.4, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.07, 0.05), hMud * 0.85);
      }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(0.5, 0.95, hMud) * (1.0 - uWet * 0.4);`);
  };
  shoe.customProgramCacheKey = () => 'horsehoof';
  const eye = new THREE.MeshStandardMaterial({ color: 0x050403, roughness: 0.08, metalness: 0 });
  // 面繋と手綱は同じ組紐の色と織り目。
  const bridle = ropeMat(st.tack);
  const m = { body, hair, shoe, eye, bridle };
  HR.mats.set(k, m);
  return m;
}
const ropeMats = new Map();
function ropeMat(hex) { if (!ropeMats.has(hex)) ropeMats.set(hex, new THREE.MeshStandardMaterial({ color: hex, map: braidedCordMap(), roughness: 0.8 })); return ropeMats.get(hex); }

export { _lin, HORSE_GLSL, sheenGlsl, horseMaterials, ropeMats, ropeMat };
