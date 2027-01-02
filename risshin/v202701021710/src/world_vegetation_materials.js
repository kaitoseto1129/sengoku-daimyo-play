import { K2KI } from './k2_ki.js';
import * as THREE from 'three';
import { WIND, GUST, WIND_DIR, WEAR, WEAR_HALF, PUSH_P } from './world_weather.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MEM_TIGHT } from './settings.js';
import { c2Leaf } from './k1756c2.js';
import { V2N } from './v2_shizen.js';
// 11/6 共通（近くの絵・板）：木を一枚の絵（板）へ替える距離。55m では霧の中・中景の木が灰色の切り絵に見えた（関ヶ原・八王子・川田・信貴山ほか）。
//   板は霞に沈み切る奥だけにし、手前は葉房の形のまま。携帯は重さを見て少し手前。
//   ?treeR=55 で前の距離（見比べ用）。
const TREE_R_QS = typeof location !== 'undefined' ? +(/[?&]treeR=(\d+)/.exec(location.search)?.[1] || 0) : 0;
export const TREE_DETAIL_R = TREE_R_QS || (K2KI ? 48 : MEM_TIGHT ? 72 : 90);   // 01/01 k2_ki：遠くの一枚絵が近くの木と同じ木を焼いた物なので、手前で替えても形が変わらない

export const ARMY_IDLE = { value: 1 };
// 数の多い草木・岩の材質：画質「低」「中」は影の計算が軽い Lambert にする（GPU の陰影計算を節約）。
// 「高」は今まで通り Standard（艶・環境の映り込みを保つ）。Lambert が持たない値は渡さない
function liteMat(opts) {
  return new THREE.MeshStandardMaterial(opts);
  const { roughness, metalness, envMapIntensity, clearcoat, clearcoatRoughness, ...rest } = opts;
  return new THREE.MeshLambertMaterial(rest);
}
function sway(mat, amp, minY = 0, o = {}) {
  // 揺れの強さ・後の直し（草・葉・苗）ごとに別の絵の作りにする。無いと three は同じ関数の字面で作りを使い回し、
  // 先に作られた物（低木の葉の作り）を草の株に当てて、画質「低」で草むらが黒い塊に見えた
  const key = `sway|${amp}|${minY}|${o.wear ? 1 : 0}|${o.after ? o.after.toString() : ''}`;
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = WIND;
    sh.uniforms.uGust = GUST;
    sh.uniforms.uWindDir = WIND_DIR;
    sh.uniforms.uPushP = PUSH_P;
    if (o.wear) { sh.uniforms.tWear = WEAR; sh.uniforms.uWearHalf = WEAR_HALF; }
    sh.vertexShader = `uniform float uWind, uGust; uniform vec2 uWindDir, uPushP;\n${o.wear ? 'uniform sampler2D tWear; uniform float uWearHalf;\n' : ''}` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 wpos = (modelMatrix * instanceMatrix[3]).xz;
      #else
        vec2 wpos = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz;
      #endif
      // 隣り合う株は同じ波で倒れ、小さな揺れだけ株ごとにずらす。
      float ph = dot(wpos, uWindDir) * 0.12 + dot(wpos, vec2(-uWindDir.y, uWindDir.x)) * 0.025;
      float k = max(0.0, position.y - ${minY.toFixed(2)});
      // 突風の波：風の向きに進む帯
      float gw = uGust * (0.3 + 0.7 * smoothstep(-0.3, 0.9, sin(dot(wpos, uWindDir) * 0.075 - uWind * 1.2 + sin(dot(wpos, vec2(-uWindDir.y, uWindDir.x)) * 0.035) * 0.6)));
      ${o.wear ? `float wr = texture2D(tWear, (wpos + uWearHalf) / (uWearHalf * 2.0)).r;
      transformed.y *= 1.0 - wr * 0.72;
      k *= 1.0 - wr * 0.8;
      transformed.xz += uWindDir * max(0.0, position.y) * wr * 0.3;` : ''}
      ${minY === 0 ? 'k *= k / (k + 0.35); // 根元は動かさず、葉先ほどしなる' : ''}
      vec3 swayOff = vec3(uWindDir.x, 0.0, uWindDir.y) * (0.35 + 0.65 * min(gw, 1.6)) * min(gw, 1.6) * ${(amp * 1.1).toFixed(3)} * k;
      swayOff.xz += uWindDir * sin(uWind * 1.6 + ph) * ${(amp * 0.25).toFixed(3)} * k * gw;
      // 株の中でも葉先の位相をずらす。共通の突風は保ち、板全体の往復を避ける。
      swayOff.xz += vec2(-uWindDir.y, uWindDir.x) * cos(uWind * 1.3 + ph * 1.3 + position.x * 1.7 + position.z * 2.1) * ${(amp * 0.15).toFixed(3)} * k * gw;
      // 本人が株へ入ると、茎は外へ押し分けられて倒れ、画面を塞がない（11/19 手取川の葦）。株の芯から一メートル半の内だけ。
      { vec2 pd = wpos - uPushP; float pl = length(pd); float pk = 1.0 - smoothstep(0.6, 1.6, pl);
        if (pk > 0.0) { vec2 pdir = pl > 0.05 ? pd / pl : vec2(1.0, 0.0); swayOff.xz += pdir * pk * min(1.0, k) * 0.9; swayOff.y -= pk * k * 0.45; }
        // 11/21 クラウド19（墨俣と同じ：背の高い葦がカメラの前を覆い兵を隠す）：人の背ほどの株だけ、カメラと本人を結ぶ線から二m の内を低く寝かせる
        vec2 cab = cameraPosition.xz - uPushP; float ct = clamp(dot(wpos - uPushP, cab) / max(dot(cab, cab), 0.001), 0.0, 1.0);
        float ck = (1.0 - smoothstep(1.4, 2.8, length(wpos - (uPushP + cab * ct)))) * smoothstep(1.0, 1.6, position.y) * step(0.05, ct);
        swayOff.y -= ck * k * 0.6; swayOff.xz += normalize(wpos - (uPushP + cab * ct) + vec2(0.001, 0.0)) * ck * min(1.0, k) * 0.5; }`)
      .replace('#include <project_vertex>', THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', 'mvPosition.xyz += swayOff;\n mvPosition = modelViewMatrix * mvPosition;'));
    if (o.after) o.after(sh);
  };
  return mat;
}

// 透ける葉の板：絵が縮んで（遠くで）ぼやけるほど不透明の度合いを上げ、葉の塊が痩せないようにする
function keepAlpha(sh, gain = 0.28) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `
    #ifdef USE_MAP
      vec2 atx = dFdx(vMapUv * 256.0), aty = dFdy(vMapUv * 256.0);
      float mipL = max(0.0, 0.5 * log2(max(dot(atx, atx), dot(aty, aty))));
      diffuseColor.a *= 1.0 + mipL * ${gain.toFixed(2)};
    #endif
    #include <alphatest_fragment>`);
}

// 草の株：両面の板でも、裏から見た面を暗くしない（法線は上向きのまま使う）
// 日を背にして見ると、薄い葉が光を通して明るく光る（葉先ほど強く。根元は株の中の陰で暗い）
// （草には keepAlpha を使わない：遠くで縮んだ絵の不透明を上げると、株が四角い塊になって黒いしみに見える）
// 木の葉：日を背にして見上げると、葉の塊の縁が光を通して明るむ（影の中の葉は光らない）
// 葉の芯は負の絵の座標で区別する。同じ束で描き、影にも穴を開けない。
function treeLeafMap(sh) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
    #ifdef USE_MAP
      if (vMapUv.x < 0.0 && vMapUv.y < 0.0) {
        diffuseColor.rgb *= vec3(0.04, 0.07, 0.025);
      } else {
        #include <map_fragment>
      }
    #endif`);
}
// 遠くの樹冠に丸い葉の塊の陰影を付ける：日の側は明るく、裏と下は暗い。葉の房ごとの濃淡と株ごとの色の揺らぎ。
// 枝房でも一枚の絵でも、株の中心からの向きで陰を決める（霞の中で切り絵・平らな影絵に見えないように）。
// 近くの木は本当の光と影のまま。25〜45m で溶かし込む。形・描く回数・毎コマの処理は増やさない。
const LEAF_OLD = typeof location !== 'undefined' && /[?&]k111leaf=0/.test(location.search);
function crownShade(sh) {
  sh.vertexShader = 'varying vec4 vCrown; varying float vCrownK; varying float vCrownN; varying vec3 vCrownEye;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
    vCrown = vec4(0.0); vCrownK = 0.0; vCrownN = 0.0; vCrownEye = vec3(0.0, 0.0, 1.0);
    #ifdef USE_INSTANCING
      mat4 crW = modelMatrix * instanceMatrix;
      float crS = max(length(crW[1].xyz), 0.01);
      vCrown.xyz = ((crW * vec4(transformed, 1.0)).xyz - crW[3].xyz - vec3(0.0, 6.0 * crS, 0.0)) / crS;
      vCrown.w = fract(sin(dot(crW[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
      vCrownK = uv.x >= 0.0 ? smoothstep(25.0, 45.0, distance(cameraPosition, crW[3].xyz)) : 0.0;
      vCrownN = uv.x >= 0.0 ? 1.0 - vCrownK : 0.0;
      vCrownEye = cameraPosition - crW[3].xyz; vCrownEye.y = 0.0; vCrownEye = normalize(vCrownEye + vec3(0.0001, 0.0, 0.0));
    #endif`);
  sh.fragmentShader = '#define CROWN_SHADE\nvarying vec4 vCrown; varying float vCrownK; varying float vCrownN; varying vec3 vCrownEye;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
    // 近くの葉房（10/31 gap4_veg）：25m より手前の木も、樹冠の日の側・裏・下枝の陰と房ごとの濃淡を七割ほど掛け、
    //   幹に近い枝元ほど暗くする（同じ明るさの葉の板が並ぶ切り絵に見せない）。一枚の木の絵（TREE_CARD）は今まで通り。
    #ifdef TREE_CARD
      float crNear = 0.0;
    #else
      float crNear = vCrownN * 0.9;   // 11/2 c_veg_near：0.75→0.9（近い樹冠も日の側・裏・芯の陰をはっきり。一色の葉の板に見せない）
    #endif
    if (${V2N ? '(vCrownK > 0.0 || crNear > 0.0) && diffuseColor.a > 0.08' : 'vCrownK > 0.0 || crNear > 0.0'}) {   // 12/29 v2：葉の絵の透明な所（この後で捨てる画素）では陰を計算しない
      vec3 crV = vCrown.xyz * vec3(1.0, 1.4, 1.0) + vec3(0.0, 0.6, 0.0);
      #if defined(TREE_CARD) && defined(USE_MAP)
      // 遠くの一枚の木（10/30）：板の上で、株の芯ほど手前へ膨らむ向きを足す。円錐・丸い塊の陰影になり、平たい三角・切り絵に見せない。
      {
        float crU = (vMapUv.x - 0.5) * 2.0, crHW = mix(1.0, 0.35, smoothstep(0.35, 1.0, vMapUv.y));
        float crZ = sqrt(max(0.0, 1.0 - crU * crU / (crHW * crHW)));
        crV = normalize(crV) * (1.0 - crZ * 0.75) + vCrownEye * crZ * 1.4;
      }
      #endif
      vec3 crN = normalize((viewMatrix * vec4(normalize(crV), 0.0)).xyz);
      float crSun = 0.55;
      #if NUM_DIR_LIGHTS > 0
        crSun = dot(crN, directionalLights[0].direction) * 0.5 + 0.5;
      #endif
      vec2 crp = vec2(vCrown.x + vCrown.z, vCrown.y * 1.3) * 0.75 + vCrown.w * 17.0, cri = floor(crp), crf = fract(crp);
      crf = crf * crf * (3.0 - 2.0 * crf);
      float crA = fract(sin(dot(cri, vec2(127.1, 311.7))) * 43758.5453), crB = fract(sin(dot(cri + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
      float crC = fract(sin(dot(cri + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453), crD = fract(sin(dot(cri + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
      float crClump = mix(mix(crA, crB, crf.x), mix(crC, crD, crf.x), crf.y);
      // 12/04 F09（1.11『黒い三角』の残り・桶狭間と八王子の杉の脇）：近い木の葉房は、日の裏（四割二分）×房の濃淡（六割）×下枝（六割二分）×枝元（四割二分）に
      //   葉の枝元の色（三割）が重なって元の色の二分ほどまで落ち、逆光で見上げると葉の絵が消えた真っ黒な塊になった（画面に色を出して数で確かめた）。
      //   近い木だけ、それぞれの陰の底を上げて重なりの底を二割ほど（暗い深緑）にする。日の側の明るさ・濃淡の形・遠い木は同じ。?k111leaf=0 で前。
      float crNearLift = ${LEAF_OLD ? '0.0' : 'crNear / 0.9'};
      float crK = mix(mix(0.42, 0.7, crNearLift), 1.25, crSun) * mix(mix(0.6, 0.8, crNearLift), 1.1, crClump) * mix(mix(0.62, 0.84, crNearLift), 1.0, smoothstep(-4.0, 1.0, vCrown.y));
      vec3 crTint = mix(vec3(0.94, 1.0, 0.86), vec3(1.04, 1.0, 1.08), vCrown.w);
      #ifdef TREE_FAR_CARD
      diffuseColor.rgb *= mix(vec3(1.0), crK * crTint, vCrownK * 0.3);
      #else
      diffuseColor.rgb *= mix(vec3(1.0), crK * crTint, vCrownK + crNear);
      #endif
      diffuseColor.rgb *= mix(1.0, mix(${LEAF_OLD ? '0.42' : '0.76'}, 1.0, smoothstep(0.3, 2.4, length(vCrown.xz))), min(1.0, crNear * 1.2));
    }`);
}
// 12/04 クラウド F10（1.11 見た目『画面の真ん中の大きな黒い三角』）：木の葉房はカメラの四m半より手前で抜け、幹は二m で透けるのに、
//   樹冠の暗い芯（杉の錐・雑木の塊）だけは抜けず、木の脇や下を通ると黒い三角（錐の影絵）が画面の真ん中に残った。
//   カメラが木の軸から七〜十一m（株の大きさで伸ばす）より内へ入ったら、芯を点描で溶かして消す（形・描く回数は同じ。?k111core=0 で前）。
const CORE_CUT_OFF = typeof location !== 'undefined' && /[?&]k111core=0/.test(location.search);
function coreNearCut(sh) {
  if (CORE_CUT_OFF) return;
  sh.vertexShader = 'varying float vCoreNear;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
    vCoreNear = 99.0;
    #ifdef USE_INSTANCING
      { mat4 cnW = modelMatrix * instanceMatrix; float cnS = clamp(length(cnW[1].xyz), 0.6, 2.5);
        vCoreNear = (distance(cameraPosition.xz, cnW[3].xz) - 7.0 * cnS) / (4.0 * cnS); }
    #endif`);
  sh.fragmentShader = 'varying float vCoreNear;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
    if (vCoreNear < 1.0) { if (vCoreNear <= 0.0 || fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= vCoreNear) discard; }`);
}
function leafLit(sh, near = false) {
  treeLeafMap(sh);
  // 近くの葉は縁を柔らかく抜くので、縮んだ絵の不透明の上げ方を弱める（葉の板が四角い塊に見えないように）
  keepAlpha(sh, near ? 0.06 : 0.28);
  crownShade(sh);
  // カメラのすぐ前の葉は抜く（木の脇を通ると、葉の板が画面いっぱいの黒い影になっていた。10/2 森部の開戦）
  sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.a *= smoothstep(1.5, 4.5, length(vViewPosition));\n#include <alphatest_fragment>');
  sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
      float lback = pow(max(dot(normalize(-vViewPosition), directionalLights[0].direction), 0.0), 4.0);
      // 影を受けた光だけを葉の裏へ回す。日陰にも直射色を足すと白い板になる。
      reflectedLight.directDiffuse *= 1.0 + lback * 0.16;
      // 日を透かす葉：日を背にした葉は黄みの緑に明るむ。directLight は影と雲の掛かった最後の日差しなので、日陰の葉は光らない。
      ${near ? 'reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * (lback * 0.5 + 0.04) * vec3(1.0, 1.1, 0.6);' : ''}
    #endif
    // 11/17 K169（森）：曇り・林の陰で、下から見上げる杉の葉房が地面の照り返しの色だけを受けて黒い切り絵になった（桶狭間の林）。
    //   薄い葉は空の明るさを裏へ透かす。半球光の空の色を少しだけ葉の中身に足し、陰の葉を黒でなく暗い深緑にする（読む絵・描く回数は同じ）。
    #if NUM_HEMI_LIGHTS > 0
      float skyThru = ${near ? '0.32' : '0.22'};
      // 12/04 F09（1.11『黒い三角』の残り・伊達編 長谷堂の秋の雑木）：日を背にした近い葉は、自分の樹冠の影の中だと日の透け（上の lback）が零になり、
      //   空の明るさだけでは褐色の葉が黒い丸い影絵に潰れた（画面に色と光を出して確かめた＝葉の色は暗い橙・日の光は零・空の光は僅か）。
      //   日の方を見上げる向きの近い葉だけ、空の明るさの透けを足す（薄い葉は影の中でも明るい空を透かす。日を背にしない向き・遠い木は同じ。?k111leaf=0 で前）。
      #if NUM_DIR_LIGHTS > 0
        skyThru += ${near && !LEAF_OLD ? '3.2' : '0.0'} * sqrt(lback);
      #endif
      reflectedLight.indirectDiffuse += BRDF_Lambert(diffuseColor.rgb) * hemisphereLights[0].skyColor * skyThru;
    #endif`);
  // 近くの葉：縁を一画素ほどの幅でにじませ、重ね描き（MSAA）の濃淡で柔らかく抜く（alphaToCoverage と組む）。
  // 切り絵のぎざぎざの縁を消す。葉の芯（負の絵の座標）は今まで通り。
  if (near) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `#ifdef USE_ALPHATEST
      diffuseColor.a = clamp((diffuseColor.a - alphaTest) / max(fwidth(diffuseColor.a), 0.0001) * 0.6 + 0.5, 0.0, 1.0);
      if (diffuseColor.a < 0.02) discard;
    #endif`);
  c2Leaf(sh);   // 12/28 K1756 C2（?k1756c2=1 の時だけ）
}
function nearLeafLit(sh) { leafLit(sh, true); }
// 低木（11/2 c_veg_near）：縮んだ絵の不透明は弱く上げ、縁を一画素ほどにじませて重ね描きの濃淡で抜く（くっきり切った葉の板に見せない）
// 12/19 F54：?f54yabu=1 の照り返しの持ち上げ。携帯（MEM_TIGHT）の低木は softBush でなく bushTight を通るので、両方から呼ぶ（F55 の見つけ・既定は切）
function yabuLift(sh) {
  if (typeof location !== 'undefined' && /[?&]f54yabu=1/.test(location.search)) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += reflectedLight.indirectDiffuse * 1.5;\n#include <opaque_fragment>');
}
// 12/28 F96（1.11 黒い塊・織田 伊賀の野の低木が一つ真っ黒・874 と PC）：低木の葉は両面描きで、裏から見える葉は法線が裏返され（three の DOUBLE_SIDED）、
//   下向きになって地面側の弱い照り返ししか受けない。夕方・夜は地面側の光がほぼ無く、葉の裏が見える株だけ真っ黒の塊に写った（その点の色 5,7,7）。
//   葉は薄いので裏も表と同じ向きの法線で照らす（裏返しをもう一度掛けて戻す）。形・色・絵・描く数は同じ。既定は切（?f96ura=1）
function yabuUra(sh) {
  if (typeof location !== 'undefined' && /[?&]f96ura=1\b/.test(location.search)) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n  normal *= faceDirection;\n#endif');
}
// 携帯の低木・羊歯：今まで通り keepAlpha だけ（旗が無ければ字が同じ）
function bushTight(sh) { keepAlpha(sh); yabuLift(sh); yabuUra(sh); c2Leaf(sh, true); }
function softBush(sh) {
  keepAlpha(sh, 0.1);
  // 12/19 F54（1.11 黒い三角・九つの家）：日の裏の低木が照り返しだけで真っ黒に近い角ばった塊に写る（生野山ほか）。低木だけ照り返しを二倍半に（夜は元が暗いので暗いまま）。?f54yabu=1 で入（既定は前の通り）。
  yabuLift(sh); yabuUra(sh); c2Leaf(sh, true);
  sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `#ifdef USE_ALPHATEST
      diffuseColor.a = clamp((diffuseColor.a - alphaTest) / max(fwidth(diffuseColor.a), 0.0001) * 0.6 + 0.5, 0.0, 1.0);
      if (diffuseColor.a < 0.02) discard;
    #endif`);
}
// 葉の板は読み込み時だけ作る。遠景は頂点処理でカメラへ向け、毎コマの向き直しを省く。
function treeTriangles(g) { return (g.index ? g.index.count : g.attributes.position.count) / 3; }
// 戦ごとの寸法は共有形へ読み込み時に一度だけ反映する。高さと枝張りを別々に保つ。
function scaleTreePart(g, scale, foliage = false) {
  if (!scale) return g;
  const width = (foliage ? scale.crown : scale.trunk) ?? 1;
  g.scale(width, scale.height ?? 1, width);
  return g;
}
function treeCards(width, height, y, count = 3) {
  const parts = [];
  for (let j = 0; j < count; j++) {
    const g = new THREE.PlaneGeometry(width, height);
    g.rotateY(j * Math.PI / 3); g.translate(0, y, 0);
    const p = g.attributes.position, n = g.attributes.normal, colors = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) {
      n.setXYZ(k, p.getX(k) / width, 0.8, p.getZ(k) / width);
      const light = 0.78 + (p.getY(k) - y + height / 2) / height * 0.22;
      colors[k * 3] = colors[k * 3 + 1] = colors[k * 3 + 2] = light;
    }
    g.normalizeNormals(); g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.setAttribute('treePlane', new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(j), 1));
    parts.push(g);
  }
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  const result = merged.toNonIndexed(); merged.dispose();
  return result;
}
function treeCardVertex(sh, far = false) {
  sh.vertexShader = 'attribute float treePlane;\n' + sh.vertexShader;
  sh.fragmentShader = '#define TREE_CARD\n' + (far ? '#define TREE_FAR_CARD\n' : '') + sh.fragmentShader;
  // 11/20 K470 クラウド19：遠くの一枚絵（far）は、①奥へ沈める処理を近くの葉の木と入れ替わる距離から始め、②樹冠の日の裏の陰（crownShade）を浅く、
  //   ③受ける光を樹冠の上半分の平均（上向き）にする。三つとも無いと日を背にした木で近くの葉の木の半分の暗さの切り絵になり、入れ替わりで急に明るい緑へ替わった
  //   （金ヶ崎78m：光の無い材質では明るい緑の絵。三つを外すと近くの62m の木と同じ明るさ）。近くの板の木（far でない）は今まで通り。
  if (far) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);`);
  sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
      mat4 treeWorld = modelMatrix * instanceMatrix;
      vec3 toEye = cameraPosition - treeWorld[3].xyz;
      if (uv.x >= 0.0 && ${far ? 'true' : 'dot(toEye, toEye) > ' + (TREE_DETAIL_R * TREE_DETAIL_R).toFixed(1)}) {
        vec2 facing = vec2(dot(toEye, normalize(treeWorld[0].xyz)), dot(toEye, normalize(treeWorld[2].xyz)));
        facing /= max(length(facing), 0.001);
        // 株ごとに絵を左右に返す（同じ一枚の木が並んで見えないように）
        float tFlip = fract(sin(dot(treeWorld[3].xz, vec2(41.3, 17.9))) * 9131.7) > 0.5 ? -1.0 : 1.0;
        // 株ごとに梢をわずかに傾ける（同じ向きに真っすぐ立つ板の並びに見せない。10/30）
        float tLean = (fract(sin(dot(treeWorld[3].xz, vec2(7.13, 3.31))) * 517.3) - 0.5) * 0.07;
        transformed.xz = vec2(facing.y, -facing.x) * (position.x * tFlip + position.y * tLean);
        // 同じ描画束のまま遠くは一枚。余る二枚は面積ゼロに畳み、更新も描画回数も増やさない。
        if (treePlane > 0.5) transformed = vec3(0.0);
      }
    #endif`);
  // 遠い一枚の木（11/1 c_veg_far）：山頂・中景で淡い灰の丸い切り絵に見えた。
  //   奥ほど色を抜いて青みの深い緑へ沈め（霞の手前の森の影）、葉の塊の隙間を暗くして房の濃淡を残す。
  //   縁は細かい抜けで崩し、なめらかな丸い輪郭を葉先のぎざぎざにする。形・描く回数・材質は増やさない。
  sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `{
      float tfD = length(vViewPosition), tfK = smoothstep(${far ? (TREE_DETAIL_R - 12).toFixed(1) + ', ' + (TREE_DETAIL_R + 70).toFixed(1) : '30.0, 110.0'}, tfD);
      if (tfK > 0.0) {
        float tfL = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        vec3 tfDeep = tfL * vec3(0.80, 0.97, 0.98);
        diffuseColor.rgb = mix(diffuseColor.rgb, tfDeep, tfK * 0.45);
        diffuseColor.rgb *= mix(1.0, mix(0.6, 0.86, smoothstep(0.18, 0.55, tfL)), tfK);
        #ifdef USE_MAP
        if (vMapUv.x >= 0.0) {
          vec2 tfc = floor(vMapUv * 56.0);
          float tfN = fract(sin(dot(tfc, vec2(12.9898, 78.233))) * 43758.5453);
          diffuseColor.a -= (tfN - 0.35) * 0.55 * tfK * (1.0 - smoothstep(0.75, 1.0, diffuseColor.a));
          // 11/2 c_tree_1102c：山肌の遠い木が、暗い林床の上に淡い葉の絵を貼った点々（貼り絵）に見えた（稲葉山・信貴山）。
          //   樹冠の裾ほど隣の木の陰で暗く、全体も一段沈めて、林床の濃緑と続く森の塊にする。
          diffuseColor.rgb *= mix(1.0, mix(0.55, 1.0, smoothstep(0.05, 0.75, vMapUv.y)) * 0.82, tfK);
          // 縮んだ絵は葉の濃淡が溶けて一色の板になる（小牧の白山林）。株ごとにずらした葉群ほどの大きさの明暗を重ねる。
          {
            #ifdef CROWN_SHADE
            float tw = vCrown.w;
            #else
            float tw = 0.0;
            #endif
            vec2 tq = vMapUv * vec2(5.0, 7.0) + tw * 31.0, ti = floor(tq), tf = fract(tq);
            tf = tf * tf * (3.0 - 2.0 * tf);
            float ta = fract(sin(dot(ti, vec2(127.1, 311.7))) * 43758.5453), tb = fract(sin(dot(ti + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
            float tc = fract(sin(dot(ti + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453), td = fract(sin(dot(ti + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
            diffuseColor.rgb *= mix(1.0, mix(0.58, 1.12, mix(mix(ta, tb, tf.x), mix(tc, td, tf.x), tf.y)), tfK);
          }
        }
        #endif
      }
    }
    #include <alphatest_fragment>`);
}
function nearTreeLit(sh) { leafLit(sh); treeCardVertex(sh); }
function farTreeLit(sh) { leafLit(sh); treeCardVertex(sh, true); }
function treeCardDepth(sh) { treeLeafMap(sh); treeCardVertex(sh); }
const treeTextureKind = { sugi: 'treeCedar', matsu: 'treePine', broad: 'treeBroad', take: 'treeBamboo' };
// 草の抜き：遠くの株は細って消える（遠目の野は地面の絵に任せる。遠くの株が黒い点々に見えないように）
// 近くは細かな葉を残し、遠くは縮小した絵へ戻す。細い葉が白い点としてちらつくのを防ぐ。
function grassAlpha(sh, fade = true) {
  // 根元を固定して株全体を縮め、人物にかかる手前の葉を減らす。株数は変えない。
  sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
      transformed *= smoothstep(3.0, 7.0, distance(cameraPosition.xz, (modelMatrix * instanceMatrix[3]).xz));
    #endif`);
  sh.vertexShader = '#ifdef TUFT_LAYERS\nattribute float bladeLayer;\n#endif\n' + sh.vertexShader;
  sh.vertexShader = sh.vertexShader.replace('#include <logdepthbuf_vertex>', `
    #ifdef TUFT_LAYERS
      // 葉の途中で切り替えると三角形が画面を横切る。株の根元で全頂点をそろえる。
      vec3 tuftRoot = (modelViewMatrix * instanceMatrix[3]).xyz;
      if(bladeLayer > 1.5 && dot(tuftRoot, tuftRoot) > 576.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    #endif
    #include <logdepthbuf_vertex>`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `#ifdef USE_MAP
      float grassMip = mix(-0.75, 0.0, smoothstep(8.0, 32.0, length(vViewPosition)));
      diffuseColor.a = texture2D(map, vMapUv, grassMip).a * opacity;
    #endif
    ${fade ? 'diffuseColor.a *= 1.0 - smoothstep(24.0, 48.0, length(vViewPosition));' : ''}
    #include <alphatest_fragment>`);
}
function grassLit(sh, fade = true, dryTips = true) {
  grassAlpha(sh, fade);
  // 葉先：置く所の緑を掛けると先まで青みの薄荷色になるので、先ほど黄みの枯れ色へ寄せ、根元は濃く沈める
  sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
    ${dryTips ? `// 株ごとの緑・枯れ色は後の頂点色で付く。材質にも暗い色を掛けると
    // 月夜の草が黒い針になるため、材質色の明るさだけ下限を設ける。
    // 色の比率と実際の照明は保ち、葉や影を自ら光らせない。
    float grassTintPeak = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
    diffuseColor.rgb *= max(1.0, 0.55 / max(grassTintPeak, 0.001));` : ''}
    #include <map_fragment>
    #ifdef USE_MAP
    {
      float gy = vMapUv.y, gl = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
      diffuseColor.rgb = mix(diffuseColor.rgb, gl * vec3(1.12, 1.02, 0.75), smoothstep(0.65, 0.98, gy) * ${dryTips ? '0.18' : '0.0'});
      diffuseColor.rgb *= mix(${dryTips ? '0.42' : '0.72'}, 1.0, smoothstep(0.0, 0.5, gy));
    }
    #endif`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
    #ifdef DOUBLE_SIDED
      normal *= faceDirection;
    #endif`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    #if defined(USE_MAP) && NUM_DIR_LIGHTS > 0
    {
      float tipK = smoothstep(0.1, 0.9, vMapUv.y);
      float back = pow(max(dot(normalize(-vViewPosition), directionalLights[0].direction), 0.0), 3.0);
      // directLight は日差しの最後の値（影と雲の影が掛かった色）。影の中の葉は光らない
      reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * back * tipK * 0.1;
      // 根元は株の中の陰：空の光も日差しも届きにくい
      float rootK = smoothstep(0.0, 0.45, vMapUv.y);
      // 薄い葉は空の光を裏からも受ける（日陰の草が真っ黒に沈まないように）
      reflectedLight.indirectDiffuse *= mix(${dryTips ? '0.55, 1.08' : '1.1475, 1.35'}, rootK);
      reflectedLight.directDiffuse *= mix(${dryTips ? '0.6' : '0.75'}, 1.0, rootK);
    }
    #endif`);
}
// 苗も裏面の法線と空の光を草にそろえる。若い苗の先は枯れ色にしない。
function riceLit(sh) { grassLit(sh, false, false); }


// 1/01 クラウドせ（野田福島 10 秒：岸の背丈を越す葦の葉が、カメラと本人の間で画面を縦に塞いだ）：並べた葦（InstancedMesh）の材質に、
//   （1/01 13 UTC せ：帯を 1.6〜3.2→2.0〜3.6m に＝本人の脇の縁の株も寝かせる・同じ一こまの四割越え 3→0）
//   カメラと本人を結ぶ線から約二m の内と本人の足もとの株だけを低く寝かせて脇へ倒す継ぎ足しを付ける（長島・墨俣の葦と同じ式を皆が呼べる一か所に）。
//   頂点だけの数行・描く回数と株の数は同じ・毎コマは uniform の PUSH_P（本人の位置・共通）を読むだけ。
function camReedPart(mat, key) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    sh.uniforms.uPushP = PUSH_P;
    sh.vertexShader = 'uniform vec2 uPushP;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec4 w0 = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec2 rpAB = cameraPosition.xz - uPushP;
        float rpT = clamp(dot(w0.xz - uPushP, rpAB) / max(dot(rpAB, rpAB), 0.001), 0.0, 1.0);
        float rpD = min(length(w0.xz - (uPushP + rpAB * rpT)) + 0.6, length(w0.xz - uPushP) * 0.7);
        float rpK = 1.0 - smoothstep(2.0, 3.6, rpD);
        transformed.y *= 1.0 - 0.72 * rpK; transformed.x += rpK * transformed.y * 0.35; }
      #endif`);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}
export { camReedPart, coreNearCut, softBush, bushTight, liteMat, scaleTreePart, treeCards, treeLeafMap, keepAlpha, sway, leafLit, nearLeafLit, farTreeLit, nearTreeLit, treeTriangles, treeTextureKind, treeCardDepth, grassLit, grassAlpha, riceLit };
