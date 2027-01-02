import { siege1227On } from './siege1227_on.js';
import { macroTex } from './nature.js';
import { S as SETTINGS } from './settings.js';
import { WIND } from './world_weather.js';
import * as THREE from 'three';
import { viewCull } from './terrain_view.js';
import { SEG, NO_STREAMS, distToPolyline, fordLift, rng } from './world_common.js';
import { liteMat } from './world_vegetation_materials.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { onF44Exit } from './f44_leak.js';
// 12/25 kaito2 毎時二（旗の陰に十二日・K1239 案C）：既定で入れた（?f41water=0 か __apx.f41water=0 で前＝全部の線分を測る）。
//   今の main の全戦の川で入切の答えを点ごとに比べて同じ（prototype/tools/_f41_water_same.js・数は docs/status/f41_d11_1213.md の ?f41water の節）
const F41WATER_READ = () => {
  const a = typeof window !== 'undefined' ? window.__apx : null;
  if (a && 'f41water' in a) return !!a.f41water;
  return !(typeof location !== 'undefined' && /[?&]f41water=0\b/.test(location.search));
};
// 12/16 クラウドさ（重さ全戦共通・稲葉山 inabayama〔実機 19.0fps〕の CPU の写し 60〜90秒で F41WATER の自分の時間 0.8秒＝更新の 3%）：
//   兵ごと・毎コマの waterDepthAt で location.search を正規表現で読み直していた→戦の定め（def）と __apx が替わった時だけ読み直す（答えは同じ・?k1216fw=0 で前）
let F41W_DEF = null, F41W_APX = null, F41W_ON = false, F41W_OFF = false;
onF44Exit(() => { F41W_DEF = null; F41W_APX = null; });   // 12/19 F44（?f44leak=1 の時だけ呼ばれる）：前の戦の地の定め（def・戦の rt を掴む combatSpace の閉包が付く）を掴まない。次のコマで読み直し、答えは同じ
const F41WATER = (def) => {
  const a = typeof window !== 'undefined' ? window.__apx : null;
  if (def !== F41W_DEF || a !== F41W_APX) {
    F41W_DEF = def; F41W_APX = a; F41W_ON = F41WATER_READ();
    F41W_OFF = (typeof location !== 'undefined' && /[?&]k1216fw=0\b/.test(location.search)) || a?.k1216fw === 0;
  }
  return F41W_OFF ? F41WATER_READ() : F41W_ON;
};
const NO_CAND = [];
// 1/1 雲JP22（K1689 自動の目 12/31 二周目「桶狭間 雨の斜面を走る本人と兵の足元に水の波紋の白い渦がずっと付く」・紙 docs/specs/jp22_ta_saka_0101.md）：
//   根＝雨で濡れた田の水（深さ 0.12）の判じが地の傾きを見ず、式で決めた田の範囲が坂に掛かると坂の上でも水しぶきと波の輪が出る（桶狭間 100 秒で輪 1934 回・傾き 0.2 超で 295 回）。
//   田は平らな所だけ水が張る：傾き 0.15 以下（terrain_tags.js の泥と同じ線）の升だけ水にする。升（2m）ごとに一度だけ傾きを測って覚える（上限 8192 升・越えたら空にして作り直す）。
//   ?jp22ta=1 か __apx.jp22ta=1 の時だけ（既定は切＝前のまま）。
let JP22TA_APX = null, JP22TA_ON = null;
const JP22TA = () => {
  const a = typeof window !== 'undefined' ? window.__apx : null;
  if (JP22TA_ON === null || a !== JP22TA_APX) { JP22TA_APX = a; JP22TA_ON = (typeof location !== 'undefined' && /[?&]jp22ta=1\b/.test(location.search)) || a?.jp22ta === 1; }
  return JP22TA_ON;
};
export function paddyFlatAt(world, x, z) {
  if (!JP22TA()) return true;
  let G = world._jp22ta;
  if (!G || G.size > 8192) G = world._jp22ta = new Map();
  const cx = Math.round(x / 2), cz = Math.round(z / 2), k = cx * 100003 + cz;
  let v = G.get(k);
  if (v === undefined) {
    const X = cx * 2, Z = cz * 2;
    v = Math.hypot(world.heightAt(X + 2, Z) - world.heightAt(X - 2, Z), world.heightAt(X, Z + 2) - world.heightAt(X, Z - 2)) / 4 <= 0.15;
    G.set(k, v);
  }
  return v;
}
function segCand(st, x, z) {
  let G = st._f41g;
  if (!G || G.n !== st.pts.length || G.w !== st.w) {
    const w = Math.max(1, st.w), cells = new Map();
    for (let i = 0; i < st.pts.length - 1; i++) {
      const a = st.pts[i], b = st.pts[i + 1];
      const gx0 = Math.floor((Math.min(a[0], b[0]) - st.w) / w), gx1 = Math.floor((Math.max(a[0], b[0]) + st.w) / w);
      const gz0 = Math.floor((Math.min(a[1], b[1]) - st.w) / w), gz1 = Math.floor((Math.max(a[1], b[1]) + st.w) / w);
      for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) { const k = gx * 100003 + gz; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(i); }
    }
    G = st._f41g = { n: st.pts.length, w: st.w, cw: w, cells };
  }
  return G.cells.get(Math.floor(x / G.cw) * 100003 + Math.floor(z / G.cw)) || NO_CAND;
}

// 水面のさざ波：流れに沿って動く二枚の濃淡から面の向きを揺らし、空の映り込みを細かく砕く（のっぺりした一枚の板に見えないように）
export function rippleWater(mat, fx, fz, amt = 3.5, sky = null, localFlow = false, banks = null, fireReflections = null, sediment = false, lake = false, softBanks = false, river = 0, edgeFoam = 1) {
  // 濁った川は水面で深さを書き、浸かった脚を水の線で隠す。
  mat.transparent = false; mat.opacity = 1; mat.depthWrite = true;
  // 11/03 粗さ 0.22〜0.3 では空の映りがぼけて一色になり、川が灰色の平らな板に見えた（戸次川・長島・田野）。
  //   映りを締め、さざ波で砕けた空の明暗と雲を水面に出す。絵・描く回数は同じ。
  if (mat.isMeshStandardMaterial) { mat.roughness = Math.min(mat.roughness, 0.08); mat.envMapIntensity = Math.max(mat.envMapIntensity, 1); amt *= 1.4; }
  const lowWater = false;
  const wideRiver = typeof softBanks === 'number' && softBanks >= 16;   // 11/20 戸次川・今福の大きな川だけ（下の岸と見下ろしの空）
  // 流れの向きごとに別の作り（同じ字面の関数だと、先の川の向きが使い回される）
  mat.customProgramCacheKey = () => `ripple|${fx.toFixed(3)}|${fz.toFixed(3)}|${amt}|${localFlow}|${!!banks}|${lowWater}|${!!fireReflections}|${sediment}|${lake}|${softBanks}|${river}`;
  // 12/26 Kaito perf22 K1226WK：川幅（下の rAcross の割る数）は字に焼かず、数（uniform）で渡す。同じ式・同じ値（小数二桁に丸めた値）で、絵は同じ。
  //   川幅だけが違う水路が、一本ごとに別の描き方になっていた（長島は水面だけで 14 通り）。訳は下の「まとめた鍵」の所
  //   旗はこの関数の中で読む（この関数の字だけを切り出して走らせる単体テスト nodafukushima-flow.test.mjs でも動くように。呼ばれるのは戦の支度の時に川の数だけ）
  const k1226wk = !(typeof location !== 'undefined' && /[?&]k1226wk=0\b/.test(location.search));
  const riverU = k1226wk && river ? { value: +river.toFixed(2) } : null;
  mat.onBeforeCompile = (sh) => {
    if (riverU) sh.uniforms.uRippleRiver = riverU;
    sh.uniforms.tMacro = { value: macroTex() };
    sh.uniforms.uTime = { get value() { return SETTINGS.reduceMotion ? 0 : WIND.value; } };
    sh.uniforms.uWaterSky = { value: sky || new THREE.Color(0x71838b) };
    if (banks) sh.uniforms.uWaterBanks = { value: banks };
    if (fireReflections) sh.uniforms.uWaterFires = { value: fireReflections };
    sh.vertexShader = 'varying vec3 vWPw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWPw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    if (localFlow) sh.vertexShader = 'attribute vec2 waterFlow; varying vec2 vWaterFlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWaterFlow = waterFlow;');
    sh.fragmentShader = 'uniform sampler2D tMacro; uniform float uTime; uniform vec3 uWaterSky; varying vec3 vWPw;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec2 fl = ${localFlow ? 'normalize(vWaterFlow + vec2(0.00001))' : `vec2(${fx.toFixed(3)}, ${fz.toFixed(3)})`};
        vec2 q1 = vWPw.xz * vec2(0.3, 0.3) - fl * uTime * 0.09;
        vec2 q2 = vWPw.xz * vec2(0.8, 0.8) - (${sediment ? 'fl * uTime * 0.18' : 'fl.yx * uTime * 0.03 + fl * uTime * 0.15'});
        float e = 0.02;
        float h0 = texture2D(tMacro, q1).r ${lowWater ? '' : '+ texture2D(tMacro, q2).r * 0.3'};
        float hx = texture2D(tMacro, q1 + vec2(e, 0.0)).r ${lowWater ? '' : '+ texture2D(tMacro, q2 + vec2(e, 0.0)).r * 0.3'};
        float hz = texture2D(tMacro, q1 + vec2(0.0, e)).r ${lowWater ? '' : '+ texture2D(tMacro, q2 + vec2(0.0, e)).r * 0.3'};
        // 11/7 細かな波の面の向きは近くだけ強く、遠くは穏やかに（遠い水面で画素ごとに映りが跳ね、灰色の砂嵐のように見えた：杭瀬川・神川。八1）
        float waveFar = smoothstep(4.0, 40.0, length(vWPw - cameraPosition));
        vec3 bw = vec3(-(hx - h0), 0.0, -(hz - h0)) * ${amt.toFixed(2)} * mix(0.8, 0.25, waveFar);
        normal = normalize(normal + (viewMatrix * vec4(bw, 0.0)).xyz);
      }`).replace('#include <map_fragment>', `#include <map_fragment>
      ${lake ? '' : `// 川筋に沿う長い明暗。湖面では使わず、風波と空の映りを残す。
      vec2 streamDir = ${localFlow ? 'normalize(vWaterFlow + vec2(0.00001))' : `vec2(${fx.toFixed(3)}, ${fz.toFixed(3)})`};
      float streamAlong = dot(vWPw.xz, streamDir);
      float streamAcross = dot(vWPw.xz, vec2(-streamDir.y, streamDir.x));
      float streamLines = sin(streamAcross * 4.8 + sin(streamAlong * 0.22 - uTime * 0.8) * 0.7);
      float streamNear = 1.0 - smoothstep(25.0, 85.0, length(vWPw - cameraPosition));
      diffuseColor.rgb *= 1.0 + streamLines * streamNear * 0.065;`}
      `).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      ${mat.isMeshLambertMaterial ? `// 携帯でも空の色と雲の濃淡を水面へ映す。描き直しは足さない。
      vec3 waterView = normalize(cameraPosition - vWPw);
      float waterEdge = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
      // 波で変えた面の向きで空を砕く。軽い材質は頂点で照らすため、法線を揺らすだけでは波が見えない。
      vec3 waveNormal = transpose(mat3(viewMatrix)) * normal;
      vec2 skyUV = vWPw.xz * 0.018 + waterView.xz * 0.6 + waveNormal.xz * 0.45;
      float skyCloud = texture2D(tMacro, skyUV).r;
      reflectedLight.indirectDiffuse += uWaterSky * (0.08 + waterEdge * 0.3) * (0.7 + skyCloud * 0.3);` : ''}
      ${wideRiver && !mat.isMeshLambertMaterial ? `// 11/20 戸次川：不透明の水面は見下ろすと映りが4%ほどしか無く、上からの画で川が黒い帯になった。
      //   見下ろす時だけ空の色を薄く足す（空の色は時刻で暗くなる＝夜は暗いまま）。描く回数は同じ。
      {
        vec3 wvTop = normalize(cameraPosition - vWPw);
        float wTop = smoothstep(0.2, 0.75, wvTop.y);
        float wCloud = texture2D(tMacro, vWPw.xz * 0.018 + wvTop.xz * 0.6).r;
        reflectedLight.indirectDiffuse += uWaterSky * 0.36 * wTop * (0.75 + wCloud * 0.25);
      }` : ''}`);
    if (fireReflections) {
      // 水面自身へ火を映す。三つの入れ物を使い回し、板や描画を増やさない。
      sh.fragmentShader = 'uniform vec4 uWaterFires[3];\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        for (int i = 0; i < 3; i++) {
          vec4 fire = uWaterFires[i];
          vec2 delta = vWPw.xz - fire.xy;
          vec2 axis = normalize(cameraPosition.xz - fire.xy + vec2(0.0001));
          float along = dot(delta, axis);
          float across = dot(delta, vec2(-axis.y, axis.x));
          float wave = sin(vWPw.z * 10.0 + vWPw.x * 3.0 - uTime * 2.0);
          float stripe = exp(-across * across / 5.0 - along * along / 85.0);
          stripe *= 1.0 - smoothstep(12.0, 18.0, length(delta));
          reflectedLight.indirectDiffuse += vec3(1.0, 0.254, 0.042) * stripe * fire.z * (0.55 + 0.45 * wave * wave);
        }`);
    }
    if (sediment || softBanks || river) {
      sh.vertexShader = 'attribute vec2 waterBed; varying vec2 vWaterBed;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWaterBed = waterBed;');
    }
    if (softBanks) {
      // 低湿地の浅い岸を直線で切らない。既存の土の模様を使い、水面一枚の中で泥へなじませる。
      // 時刻に結び付けず、岸が動いたりちらついたりしないようにする。
      // 11/20 戸次川の黒い帯：大きな川（片幅16m以上）だけ下の新しい岸にする。細い流れは前のまま（白い板に見えないよう）。
      //   頂点の色（深い所の暗い色）は map の後の color_fragment で掛かり、map で混ぜた岸の色を消していた。大きな川は頂点の色の後で混ぜる。
      if (!wideRiver) sh.fragmentShader = 'varying vec2 vWaterBed;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float shoreNoise = texture2D(tMacro, vWPw.xz * 0.35).r;
        float shoreDepth = vWaterBed.x - (0.025 + shoreNoise * 0.075);
        if (shoreDepth <= 0.0) discard;
        float shoreMud = 1.0 - smoothstep(0.0, 0.25, shoreDepth);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.16, 0.095), shoreMud * 0.65);
      `);
      else sh.fragmentShader = 'varying vec2 vWaterBed;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float shoreNoise = texture2D(tMacro, vWPw.xz * 0.35).r;
        float shoreDepth = vWaterBed.x - (0.025 + shoreNoise * 0.075);
        if (shoreDepth <= 0.0) discard;
        // 11/20 岸の縁は暗い泥（0.19,0.16,0.1）だったため水の黒と続いて縁が黒く縁取られ、上から見ると黒い直線の帯だった（戸次川）。
        //   深さ八十 cm までを、底の砂利が透ける浅瀬の色へなだらかに移す（岸から水へ段なしに暗くなる）。
        float shoreMud = 1.0 - smoothstep(0.0, 0.8, shoreDepth);
        vec3 shoreBed = vec3(0.40, 0.36, 0.27) * (0.8 + shoreNoise * 0.4);
        diffuseColor.rgb = mix(diffuseColor.rgb, shoreBed, shoreMud * 0.7);${wideRiver ? `
        // 大きな川は岸が深く、浅い所が一、二 m しか無い。岸の線から片幅の二割（六 m まで）を浅瀬の帯にし、縁をむらで崩す。
        float shoreFringe = 1.0 - smoothstep(0.0, ${Math.min(6, softBanks * 0.2).toFixed(2)}, ${softBanks.toFixed(2)} - abs(vWaterBed.y) + (texture2D(tMacro, vWPw.xz * 0.09).r - 0.5) * 3.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, shoreBed, shoreFringe * 0.55);` : ''}
      `);
    }
    if (sediment) {
      sh.fragmentShader = (softBanks ? '' : 'varying vec2 vWaterBed;\n') + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        // 実際の川床から測った深さで砂の透けと雪解けの濁りを分ける。
        float bedNoise = texture2D(tMacro, vWPw.xz * 0.7).r;
        float bedDepth = max(0.0, vWaterBed.x);
        vec3 sand = vec3(0.55, 0.50, 0.40) * (0.82 + bedNoise * 0.24);
        diffuseColor.rgb = mix(sand, vec3(0.25, 0.33, 0.28), smoothstep(0.2, 0.6, bedDepth));
        // 両岸一メートルの泡。川幅方向は符号を残し、中央へ泡を広げない。
        float bankDistance = ${sediment.toFixed(2)} - abs(vWaterBed.y);
        float foamNoise = texture2D(tMacro, vWPw.xz * 0.6 - normalize(vWaterFlow + vec2(0.00001)) * uTime * 0.22).r;
        float foam = (1.0 - smoothstep(0.05, 1.0, bankDistance)) * smoothstep(0.32, 0.72, foamNoise);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.84, 0.75), foam * 0.65);
      `);
    }
    if (river) {
      // 11/11 kaito「川をもっとリアルに」：ふつうの川の帯一枚に、横の位置と真ん中の深さから
      //   岸寄りの浅瀬（底の小石が透ける）・真ん中の深み（暗い）・岸の縁と浅い瀬の白波を付ける。板も描く回数も増やさない。
      sh.fragmentShader = (riverU ? 'uniform float uRippleRiver; ' : '') + 'varying vec2 vWaterBed;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec2 rfl = normalize(vWaterFlow + vec2(0.00001));
          float rAcross = clamp(abs(vWaterBed.y) / ${riverU ? 'uRippleRiver' : river.toFixed(2)}, 0.0, 1.0);
          float rNear = 1.0 - smoothstep(18.0, 75.0, length(vWPw - cameraPosition));
          float rBank = smoothstep(0.5, 1.0, rAcross);
          float rShallowRun = 1.0 - smoothstep(0.12, 0.65, vWaterBed.x);
          float rBedN = texture2D(tMacro, vWPw.xz * 0.9).r;
          vec3 rPebble = vec3(0.46, 0.42, 0.34) * (0.7 + rBedN * 0.6);
          float rClear = max(rBank * 0.55, rShallowRun * 0.4) * (0.45 + 0.55 * rNear);
          diffuseColor.rgb = mix(diffuseColor.rgb, rPebble, rClear);
          diffuseColor.rgb *= mix(0.74, 1.0, max(smoothstep(0.05, 0.7, rAcross), rShallowRun));
          float rFoamN = texture2D(tMacro, vWPw.xz * vec2(0.55) - rfl * uTime * 0.28).r;
          float rStreak = texture2D(tMacro, vec2(dot(vWPw.xz, rfl) * 0.06 - uTime * 0.2, dot(vWPw.xz, vec2(-rfl.y, rfl.x)) * 0.7)).r;
          float rFoam = smoothstep(0.86, 1.0, rAcross) * smoothstep(0.3, 0.7, rFoamN)${edgeFoam !== 1 ? ' * ' + edgeFoam.toFixed(2) : ''}
                      + rShallowRun * smoothstep(0.58, 0.8, rStreak) * smoothstep(0.35, 0.65, rFoamN) * 0.8;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.86, 0.8), clamp(rFoam, 0.0, 1.0) * 0.6);
        }
      `);
    }
    if (localFlow) sh.fragmentShader = 'varying vec2 vWaterFlow;\n' + sh.fragmentShader;
    if (banks) {
      // 別の直線の泥板を重ねず、水面自身に岸の濁りと入り江のむらを付ける。
      sh.fragmentShader = 'uniform vec2 uWaterBanks;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float bankNoise = texture2D(tMacro, vWPw.xz * 0.065).r;
        float bankDist = min(vWPw.x - uWaterBanks.x, uWaterBanks.y - vWPw.x);
        float bankEdge = bankDist + (bankNoise - 0.5) * 2.6;
        float shallow = 1.0 - smoothstep(0.0, 7.0, bankEdge);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.16, 0.095), shallow * 0.55);
        if (bankEdge < 0.0) discard;`);
    }
  };
  // 12/26 Kaito perf22（描きの組の数・全戦共通・?k1226wk=0 で前）：流れの向きを頂点から読む川（localFlow＝川筋の水面）は、向き fx・fz をシェーダーの字に焼かない
  //   （上の fl・streamDir は vWaterFlow を読む）のに上の鍵に入っていて、川筋の数だけ「文が丸ごと同じ別の描き方」が出来ていた（mini の iOS シミュレータで実際の
  //   シェーダーの文を比べた：墨俣は四本が同じ文）。岸の浅瀬 softBanks も、片幅 16m 未満は有る無ししか焼かない。川幅 river は上で数（uniform）にした。
  //   iOS の WebKit は一コマに使う「描きの組」が 96 を超えると毎コマ全部の組を作り直す（docs/status/perf_1211.md 12/26）ので、同じ文の川は一つの描き方を分け合わせる
  //   （色・岸の位置・川幅などの数は材質ごとの uniform のまま＝絵は同じ）。
  //   上の鍵は一字も変えない（戦の上塗り〔雑賀・森部・姉川・野田福島・設楽原〕は上の鍵を読んで自分の鍵を作り、川ごとの数を字に焼く物もある＝川ごとに別のまま）。
  //   ここでは「字に焼く物だけの鍵」をこの下ごしらえの関数に添えるだけ。使うのは water_body.js の prepareWaterSurface で、下ごしらえも鍵もここで付けたままの川
  //   （誰も上塗りしていない川）と、川ごとの数を焼かない上塗り（長島の入り江）に限る。縁の泡の濃さ edgeFoam は字に焼くのに上の鍵に無い
  //   （向きが違えば別の鍵だったので害は無かった）ので、まとめた鍵には入れる
  if (k1226wk) {
    const own = mat.onBeforeCompile;
    own.rippleKey = mat.customProgramCacheKey();
    own.rippleCanon = `ripple|${localFlow ? 'L|L' : fx.toFixed(3) + '|' + fz.toFixed(3)}|${amt}|${localFlow}|${!!banks}|${lowWater}|${!!fireReflections}|${sediment}|${lake}|${wideRiver ? softBanks : !!softBanks}|${riverU ? 'u' : river}${edgeFoam !== 1 ? '|ef' + edgeFoam : ''}`;
  }
  return mat;
}


export class WorldWater {
  splatIdx(x, z) {
    const i = Math.round((x + this.half) / this.step), j = Math.round((z + this.half) / this.step);
    if (i < 0 || j < 0 || i > this.seg || j > this.seg) return -1;
    return j * (this.seg + 1) + i;
  }


  // (x, z) が水の中か（小川・川・水田）
  inWaterAt(x, z, y) {
    if (y != null) return this.waterFootDepthAt(x, z, y) > 0.02;
    const d = this.def;
    for (const st of d.streams || NO_STREAMS) if (st.pts && distToPolyline(x, z, st.pts) < st.w && this.waterDepthAt(x, z) > 0.02) return true;
    const W = d.water;
    if (W && x > W.x && x < (W.x2 ?? 1e9) && this.heightAt(x, z) < (W.level ?? -99) + 0.3) return true;
    return (this.field.wet && !!(d.paddy && d.paddy(x, z) > 0.55) && paddyFlatAt(this, x, z)) || this.villageWaterDepthAt(x, z) > 0.02;
  }

  villageWaterDepthAt(x, z) {
    let depth = 0;
    // 12/12 21時 戸次川の持ち主（重さ・GC）：兵ごとに毎コマ呼ばれるので for…of の巡りの入れ物を作らない番号読みに（同じ順・同じ答え）
    const vf = this.villageFields;
    for (let vi = 0; vi < vf.length; vi++) {
      const f = vf[vi];
      if (!f.wet) continue;
      const dx = x - f.x, dz = z - f.z;
      if (Math.abs(dx * f.c - dz * f.s) < f.w / 2 && Math.abs(dx * f.s + dz * f.c) < f.d / 2) depth = Math.max(depth, f.y - this.heightAt(x, z));
    }
    return Math.max(0, depth);
  }

  // 描いている水面から川床までの深さ。水田は浅い水として扱う。
  streamLevelAt(st, x, z, nx, nz) {
    // 広い川で水面の勾配を定めた時は、浅瀬の川床に水面を引き下げない。
    if (st.levelAt) return st.levelAt(x, z);
    const bed = this.heightAt(x, z), sw = st.wAt ? st.wAt(x, z) : st.w;   // その所の片幅（st.wAt が無ければ st.w）
    let level = Math.min(bed - fordLift(st, x, z) + st.depth - (st.surfaceDrop ?? 0.15),
      this.heightAt(x + nx * sw, z + nz * sw) - 0.15,
      this.heightAt(x - nx * sw, z - nz * sw) - 0.15);
    // 細い川と浅瀬は、中央だけでなく渡る帯の低い川床でも膝以下にする。
    // 12/12 21時 戸次川の持ち主（重さ・GC）：find に毎回関数を作らない番号読みに（同じ順で最初に当たる浅瀬・同じ答え）
    let ford;
    const fds = st.fords;
    if (fds) for (let fi = 0; fi < fds.length; fi++) { const f = fds[fi]; if ((f.z != null ? Math.hypot(x - f.x, z - f.z) : Math.abs(x - f.x)) <= f.w - 4) { ford = f; break; } }   // z のある浅瀬は点からの近さ（K605）
    const shallow = st.depth <= 0.5 || !!ford;
    // 11/21 cloud-41（戸次川の主）：f.wade＝浅瀬の渡る帯の水の上限（既定 0.35 m・膝より下）。戸次川は膝まで（0.55）
    const wade = ford?.wade ?? 0.35;
    if (shallow) for (let k = -5; k <= 5; k++) {
      const off = sw * k / 6;
      level = Math.min(level, this.heightAt(x + nx * off, z + nz * off) + wade);
    }
    // 11/15 iMac四十一 K169：升目より細い溝は川の芯も岸も同じ高さになり、岸より 0.15 下の水面が芯の地面に潜って消えた。
    //   芯の地面より下なら、芯の少し上まで上げる。低い岸より 4cm を超えては上げない（宙に浮かせない）。
    if (level < bed + 0.06) {
      const lowBank = Math.min(this.heightAt(x + nx * sw, z + nz * sw), this.heightAt(x - nx * sw, z - nz * sw));
      level = Math.max(level, Math.min(bed + 0.06, lowBank + 0.04));
    }
    return level;
  }


  waterDepthAt(x, z, h0) {
    let depth = 0;
    const ground = h0 ?? this.heightAt(x, z);
    // 12/01 クラウドわ K738：兵ごとに毎コマ呼ぶので for…of の巡りの入れ物を作らない番号読みに（同じ順・同じ答え）
    const streams = this.def.streams || NO_STREAMS;
    for (let si = 0; si < streams.length; si++) {
      const st = streams[si];
      if (!st.pts) continue;
      // 川の囲い（点の最小・最大に幅を足した箱）の外なら、線分ごとの距離を測らない（答えは同じ。兵ごとに毎コマ呼ばれるので。10/21）
      let bb = st._bb;
      if (!bb || bb.n !== st.pts.length || bb.w !== st.w) {
        bb = st._bb = { n: st.pts.length, w: st.w, x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
        for (const p of st.pts) { if (p[0] < bb.x0) bb.x0 = p[0]; if (p[0] > bb.x1) bb.x1 = p[0]; if (p[1] < bb.z0) bb.z0 = p[1]; if (p[1] > bb.z1) bb.z1 = p[1]; }
        bb.x0 -= st.w; bb.x1 += st.w; bb.z0 -= st.w; bb.z1 += st.w;
      }
      if (x < bb.x0 || x > bb.x1 || z < bb.z0 || z > bb.z1) continue;
      let best = Infinity, cx = 0, cz = 0, bestSegment = 0, bestT = 0;
      // 12/13 F41（d11 の重さ・?f41water＝12/25 から既定で入り・=0 で前）：川の線分を幅 w の升に分けて覚え、その升に掛かる線分だけを番号の小さい順に測る。
      //   幅 w より遠い線分は下の「best >= w*w なら飛ばす」で答えに効かないので、近い線分の中の最小（同じ順・同じ < の比べ）＝全部を測った時と同じ答え
      //   12/25 kaito2 毎時二：線分が 12 本より少ない川は升の引き当ての方が遅い（全戦の川 102 戦・9 万点×20 回：5 本以下の 85 戦で 241→264ms）ので、12 本以上の川だけ升で絞る
      const cand = st.pts.length > 12 && F41WATER(this.def) ? segCand(st, x, z) : null;
      const NC = cand ? cand.length : st.pts.length - 1;
      for (let ci = 0; ci < NC; ci++) {
        const i = cand ? cand[ci] : ci;
        const a = st.pts[i], b = st.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
        const px = a[0] + dx * t, pz = a[1] + dz * t, d = (x - px) ** 2 + (z - pz) ** 2;
        if (d < best) { best = d; cx = px; cz = pz; bestSegment = i; bestT = t; }
      }
      if (best >= st.w * st.w) continue;
      if (st.wAt) { const sw = st.wAt(cx, cz); if (best >= sw * sw) continue; }
      let level;
      const surface = st.surface;
      if (surface && surface.length >= 6 && st.surfaceSteps[bestSegment]) {
        const f = bestT * st.surfaceSteps[bestSegment], step = Math.min(Math.floor(f), st.surfaceSteps[bestSegment] - 1);
        const i = (st.surfaceStarts[bestSegment] + step) * 3, t = f - step;
        level = surface[i + 2] + (surface[i + 5] - surface[i + 2]) * t;
      } else {
        const a = st.pts[bestSegment], b = st.pts[bestSegment + 1];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        level = this.streamLevelAt(st, cx, cz, -(b[1] - a[1]) / len, (b[0] - a[0]) / len);
      }
      depth = Math.max(depth, level + (st.mesh ? st.mesh.position.y : 0) - ground);
    }
    const w = this.def.water;
    if (w && x > w.x && x < (w.x2 ?? Infinity)) depth = Math.max(depth, (w.level ?? -99) - ground);
    if (this.field.wet && this.def.paddy && this.def.paddy(x, z) > 0.55 && paddyFlatAt(this, x, z)) depth = Math.max(depth, 0.12);
    depth = Math.max(depth, this.villageWaterDepthAt(x, z));
    // 水堀（castle_parts の mizubori が覚えた水面）。堀の窪みの中だけ。水面を外した戦（野田福島は自前の水）は見ない
    const moats = this._moats || NO_STREAMS;
    for (let mi = 0; mi < moats.length; mi++) {
      const m = moats[mi];
      if (x < m.x0 || x > m.x1 || z < m.z0 || z > m.z1 || (m.mesh && !m.mesh.parent) || m.heightAt(x, z) > -0.05) continue;
      // 浅い堀は渡れる深さまで（底の低い所でも、川の通せんぼ wadeDepth に掛けない）。深い堀だけが通せんぼになる
      const md = m.y + (m.mesh ? m.mesh.position.y : 0) - ground;
      depth = Math.max(depth, m.deep ? md : Math.min(md, (this.def.wadeDepth ?? 0.85) - 0.05));
    }
    return Math.max(0, depth);
  }

  // 水面を描く深さと、足が浸かる深さを分ける。橋の下の川では濡らさない。
  waterFootDepthAt(x, z, y, h0) {
    // h0：同じ点の heightAt を呼び手が読んであれば渡す（11/30 K210）。戦ごとの waterDepthAt の差し替えは三つめを使わず自分で読む
    const depth = this.waterDepthAt(x, z, h0);
    if (depth <= 0) return 0;
    const bed = h0 ?? this.heightAt(x, z);
    return Math.max(0, bed + depth - (y ?? bed));
  }

  // 遊び手も兵も同じ浅瀬の減速を使う。数だけ返し、入れ物を増やさない。
  waterSpeedAt(x, z, mounted, y) {
    const depth = this.waterFootDepthAt(x, z, y);
    if (depth <= 0.02) return 1;
    const d = Math.min(0.85, depth);
    // 11/8 critic60（一8・山崎 20）：浅瀬を渡っても遅くならなかった。徒は脛の水でも二割五分ほど足が鈍る
    return mounted ? Math.max(0.3, 0.6 - d * 0.35) : Math.max(0.45, 0.75 - d * 0.5,
      depth <= .85 ? this.def.fordWalkSpeed?.(x, z) || 0 : 0);
  }


  buildWater(w) {
    // 川は地図の外（遠景）まで続ける
    const wide = w.x2 ? w.x2 - w.x + 6 : 700;
    const geo = new THREE.PlaneGeometry(wide, 700);
    geo.rotateX(-Math.PI / 2);
    // 湖では長い流れ筋を描かず、短い波頭を散らす。同じ一枚の模様と水面を使う。
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#40545a'; g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 65; i++) {
      const x = Math.random() * 64, y = Math.random() * 256;
      g.strokeStyle = `rgba(160,182,185,${0.025 + Math.random() * 0.035})`; g.lineWidth = 0.5 + Math.random();
      g.beginPath();
      if (w.lake) g.ellipse(x, y, 1 + Math.random() * 2, 2 + Math.random() * 3, 0, 0, Math.PI);
      else { g.moveTo(x, y); g.quadraticCurveTo(x + 2, y + 4, x - 1, y + 7 + Math.random() * 8); }
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w.x2 ? (w.x2 - w.x) / 16 : 40, 12);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.waterTex = tex;
    // 川面：空を映す（粗さを低く）。流れの筋が動く
    const mat = liteMat({ map: tex, color: 0x7e8c88, roughness: 0.22, metalness: 0, transparent: true, opacity: 0.78, depthWrite: false, envMapIntensity: 0.8 });
    // 湖の風波は旗・煙と同じ設定の風向へ。支度時だけ向きを決め、毎コマの計算を増やさない。
    const wind = this.def.wind, windLength = w.lake && wind ? Math.hypot(wind[0], wind[1]) : 0;
    const fx = windLength ? wind[0] / windLength : 0, fz = windLength ? wind[1] / windLength : 1;
    rippleWater(mat, fx, fz, 3.5, this.hemi.color, false, new THREE.Vector2(w.x, w.x2 ?? w.x + wide), null, false, !!w.lake);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(w.x2 ? (w.x + w.x2) / 2 : w.x + wide / 2, w.level, 0);
    this.scene.add(m);
    m.receiveShadow = true;
    // 岸の泥は水の材質へまとめた。透明な板の追加描画と白い直線の縁をなくす。
  }


  // 小川：掘った溝に水の帯を流す
  buildStream(st) {
    const pts = st.pts;
    const posA = [], flowA = [], colorA = [], bedA = [], idx = [], surface = [], surfaceStarts = [], surfaceSteps = [];
    const cross = st.softBanks ? [1, 0.92, 0.7, 0.4, 0, -0.4, -0.7, -0.92, -1] : st.sedimentWater ? [-1, -0.92, 0, 0.92, 1] : st.buryBanks ? [1, 0.92, 0, -0.92, -1] : [1, -1];
    const columns = cross.length;
    // st.waterColor＝[浅い所, 深い所]：戦ごとの水の色（11/19 クラウド 八尾若江：天井川の濁った細流が共通の灰緑で石の板に見えた）。無ければ共通の色。
    const shallowColor = new THREE.Color(st.waterColor?.[0] ?? 0x68796b), deepColor = new THREE.Color(st.waterColor?.[1] ?? 0x283d3b);
    const _wc = new THREE.Color();
    const seg = 4;
    let n = 0;
    // 12/28 城攻めの係（?siege1227=1 の陰・docs/specs/siege_common_1227.md 九回目）：直角に折れる水堀の角。
    //   前は折れ目で前の辺の向きの一列をそのまま次の辺へ繋ぎ、角の外が斜めに欠け・内がねじれて、角に地が出た（上田の大手の北の堀＝縁の真っ直ぐな灰色の板）。
    //   50 度より深く折れる所だけ、折れ目の一列を二つの辺の間の向き（留め継ぎ）へ出し、岸の端は土の下へ収める。折れる筋は人の掘った堀と見て静かな水面にする。
    const s27kado = siege1227On(this.def);
    let s27still = false;
    //   根の数（上田・描かず）：折れ目の水位は「岸＝横へ片幅の地」より 0.15 下に抑えるが、角ではその岸がもう一方の辺の掘りの中（-1.67）で、水面が堀の底（-1.74）より下の -1.79＝深さ 0 だった。
    //   角から片幅の 2.2 倍の内は、曲がりの外の岸だけで水位を決める（折れ目そのものは留め継ぎの二つの角の岸）。
    const kados = [];
    if (s27kado && !st.levelAt && !st.fords && !st.wAt && st.depth > 0.5) for (let i = 0; i < pts.length - 2; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], [cx, cz] = pts[i + 2], L1 = Math.hypot(bx - ax, bz - az), L2 = Math.hypot(cx - bx, cz - bz);
      if (L1 < 0.001 || L2 < 0.001) continue;
      const sx = -(bz - az) / L1 - (cz - bz) / L2, sz = (bx - ax) / L1 + (cx - bx) / L2, q = sx * sx + sz * sz;
      if (!(q < 3.3 && q > 0.6)) continue;
      const ix = (ax - bx) / L1 + (cx - bx) / L2, iz = (az - bz) / L1 + (cz - bz) / L2;   // 曲がりの内の向き
      kados.push({ x: bx, z: bz, ix, iz, kx: sx * 2 / q, kz: sz * 2 / q });
    }
    const lvl = (x, z, nx, nz) => {
      for (let j = 0; j < kados.length; j++) {
        const K = kados[j], d = Math.hypot(x - K.x, z - K.z);
        if (d > st.w * 2.2) continue;
        if (d < 0.01) return this.streamLevelAt(st, x, z, K.kx, K.kz);
        const sd = nx * K.ix + nz * K.iz > 0 ? 1 : -1;
        const soto = this.heightAt(x - sd * nx * st.w, z - sd * nz * st.w), uchi = this.heightAt(x + sd * nx * st.w, z + sd * nz * st.w);
        return Math.min(this.heightAt(x, z) + st.depth - (st.surfaceDrop ?? 0.15), soto - 0.15, uchi > soto - 0.35 ? uchi - 0.15 : Infinity);   // 内の岸がもう一方の辺に掘られていなければ今まで通り両岸
      }
      return this.streamLevelAt(st, x, z, nx, nz);
    };
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), steps = Math.ceil(L / seg);
      if (L < 0.001) continue;
      surfaceStarts[i] = n > 0 ? n - 1 : 0; surfaceSteps[i] = steps;
      const nx = -(bz - az) / L, nz = (bx - ax) / L;
      let kx = 0, kz = 0, kado = false;
      if (s27kado && i < pts.length - 2) {
        const [cx, cz] = pts[i + 2], L2 = Math.hypot(cx - bx, cz - bz);
        if (L2 > 0.001) {
          const sx = nx - (cz - bz) / L2, sz = nz + (cx - bx) / L2, q = sx * sx + sz * sz;   // 二つの辺の横向きの和（真っ直ぐ＝4・直角＝2）
          if (q < 3.3 && q > 0.6) { kado = true; kx = sx * 2 / q; kz = sz * 2 / q; if (!st.fords) s27still = true; }
        }
      }
      for (let k = 0; k <= steps; k++) {
        if (n > 0 && k === 0) continue;
        const kd = kado && k === steps;
        const t = k / steps, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        let y = lvl(x, z, nx, nz);
        // 頂点の間の低い岸でも水が土の上へ載らないよう、隣の半歩も調べる。
        // 11/15 iMac四十一 K169：前は隣の半歩の水位そのものと比べ、坂を下る小川では水面が坂の分（半歩×勾配）だけ地面に潜った（桶狭間で 0.6m）。
        //   隣の頂点と結んだ線が半歩の所で岸を越えないか（頂点の水位 ≦ 半歩の水位×2 − 隣の水位）で調べる。平らな所は前と同じ。
        for (const sd of [-1, 1]) {
          const tt = Math.max(0, Math.min(1, t + sd / (steps * 2))), tn = Math.max(0, Math.min(1, t + sd / steps));
          if (tt === t) continue;
          const half = lvl(ax + (bx - ax) * tt, az + (bz - az) * tt, nx, nz);
          const next = lvl(ax + (bx - ax) * tn, az + (bz - az) * tn, nx, nz);
          // 半歩の水位は岸より 0.15 下。線がそこを 0.12 まで越えるのは許す（岸の土よりは下のまま）。
          y = Math.min(y, (half + 0.12) * 2 - next);
        }
        surface.push(x, z, y);
        const sw = st.wAt ? st.wAt(x, z) : st.w;
        for (const off of cross) {
          const px = x + (kd ? kx : nx) * sw * off, pz = z + (kd ? kz : nz) * sw * off;
          // 低湿地では帯の端が草地から露出し、直線の板に見える。岸の端だけ土へ沈め、主流の水位は保つ。
          const bed = this.heightAt(px, pz);
          const py = (st.buryBanks || kd) && Math.abs(off) === 1 ? Math.min(y, bed - 0.15) : y;
          posA.push(px, py, pz);
          const depth = Math.max(0, py - bed);
          // 11/20 戸次川の黒い帯：浅い岸の水も真ん中の深さで深い色（ほぼ黒）に塗り、上から見ると川が黒い直線の帯だった。
          //   岸の浅い川（softBanks）だけ、その頂点の深さで浅い色から深い色へなだらかに移す。
          //   岸から三割の内は、深くても浅い色へ寄せる（縁が黒い直線で切れず、草地から水へなだらかに移る）。
          const bankT = Math.min(1, Math.max(0, (1 - Math.abs(off)) / 0.45)), bankK = bankT * bankT * (3 - 2 * bankT);
          const c = st.softBanks && st.w >= 16 ? _wc.copy(shallowColor).lerp(deepColor, Math.min(1, Math.max(0, (depth - 0.15) / 1.25)) * bankK) : (st.sedimentWater ? depth : y - this.heightAt(x, z)) <= 0.5 ? shallowColor : deepColor;
          colorA.push(c.r, c.g, c.b);
          bedA.push(st.sedimentWater || st.softBanks ? depth : Math.max(0, y - this.heightAt(x, z)), off * st.w);
          // 川の点の順に流す。風向きとは結び付けない。
          flowA.push((bx - ax) / L, (bz - az) / L);
        }
        if (n > 0) for (let j = 0; j < columns - 1; j++) {
          const a = (n - 1) * columns + j, b = a + columns;
          if (st.sedimentWater && !st.softBanks) idx.push(a, a + 1, b, a + 1, b + 1, b);
          else idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
        n++;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(posA, 3));
    g.setAttribute('waterFlow', new THREE.Float32BufferAttribute(flowA, 2));
    const commonRiver = !st.sedimentWater && !st.softBanks && !st.plainWater;
    if (st.sedimentWater || st.softBanks || commonRiver) g.setAttribute('waterBed', new THREE.Float32BufferAttribute(bedA, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colorA, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.userData.waterCross = cross;   // 一列の頂点の並び（共通の水面が岸と主流を読む）
    // 小川：濁った流れ。空は映すが、白い帯に見えないよう照り返しを抑える
    // st.still（水堀・溜め池）：流れの筋と強いさざ波を付けない静かな水面（11/17 クラウド kaito2：小田原の総構えの水堀が流れる川の灰色のざらつきに見えた）
    // 各頂点の川筋に沿って波が動く（端どうしを結ぶ向きは予備）。
    const f0 = pts[0], f1 = pts[pts.length - 1], fl = Math.hypot(f1[0] - f0[0], f1[1] - f0[1]) || 1;
    const m = new THREE.Mesh(g, rippleWater(liteMat({ color: 0xffffff, vertexColors: true, roughness: 0.3, metalness: 0, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.6 }), (f1[0] - f0[0]) / fl, (f1[1] - f0[1]) / fl, st.still || s27still ? 0.55 : 2.2, this.hemi.color, true, null, st.fireReflection ? this.waterFireReflections : null, st.sedimentWater ? st.w : false, !!st.still, st.softBanks ? st.w : false, commonRiver && !st.still ? st.w : 0, st.edgeFoam ?? 1));   // 12/25 st.edgeFoam：岸の縁の白波の濃さ（既定 1＝今のまま・長篠編 sune の夜の川は薄く）
    m.receiveShadow = true;
    // st.waterSheen＝空の照り返しの強さ（0〜1）。濁った細流で空が一面に映り灰色の板に見える時だけ弱める。無ければ共通のまま。
    if (st.waterSheen != null) m.material.envMapIntensity = st.waterSheen;
    // st.waterRough＝水面の粗さ（既定 0.3）。夜の低い月の光が川面に灰の照りを一面に落とす時だけ上げる（11/21 クラウド sune 持ち主）。無ければ共通のまま。
    if (st.waterRough != null) m.material.roughness = st.waterRough;
    this.scene.add(m);
    st.surfaceStarts = surfaceStarts; st.surfaceSteps = surfaceSteps;
    st.surface = new Float32Array(surface);   // 描いた水面を深さの判定にも使う
    st.mesh = m;   // 増水など、戦が水面の高さを動かす時に使う（b_tedorigawa.js）
    // 岸の泥：流れの両の縁は、草が薄く土と泥が出ている（踏み荒らしの印を岸に沿って付ける）
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L;
      for (let t = 0; t < L; t += 2.2) {
        const x = ax + (bx - ax) * (t / L), z = az + (bz - az) * (t / L), j = Math.sin(t * 0.7 + i) * 0.4;
        const sw = st.wAt ? st.wAt(x, z) : st.w;
        for (const sd of [1, -1]) this.stampWear(x + nx * sd * (sw * 1.05 + j), z + nz * sd * (sw * 1.05 + j), 1.3 + Math.abs(j), 70);
      }
    }
    // 川石は厚みのある丸石。白い平面の輪を石ごとに並べない。
    const R = rng((this.def.seed || 1) * 17 + pts.length), stones = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L;
      for (let k = 0; k < L / 7; k++) {
        const t = R(), side = R(), off = st.sedimentWater ? (side < 0.5 ? -1 : 1) * st.w * (0.88 + Math.abs(side - 0.5) * 0.4) : (side - 0.5) * st.w * 1.3;
        const x = ax + (bx - ax) * t + nx * off, z = az + (bz - az) * t + nz * off;
        if (Math.abs(x) > this.half - 2 || Math.abs(z) > this.half - 2) continue;
        if (st.sedimentWater && stones.length >= 24) continue;
        const r = 0.25 + R() * 0.5, bed = this.heightAt(x, z);
        const depth = this.waterDepthAt(x, z);
        if (depth > r * 0.6) continue;
        const y = bed + r * 0.45;
        const sg = new THREE.SphereGeometry(r, 8, 5), sp = sg.attributes.position;
        const phase = R() * 6;
        for (let q = 0; q < sp.count; q++) {
          const px = sp.getX(q), py = sp.getY(q), pz = sp.getZ(q);
          const bulge = 1 + Math.sin(px * 4 + pz * 3 + phase) * 0.12;
          sp.setXYZ(q, px * bulge, py * bulge, pz * bulge);
        }
        sg.computeVertexNormals(); sg.scale(1.2, 0.82, 1); sg.rotateY(R() * 6); sg.translate(x, y - r * 0.15, z);
        stones.push(sg.toNonIndexed()); sg.dispose();
      }
    }
    if (stones.length) {
      const sm = new THREE.Mesh(mergeGeometries(stones), liteMat({ color: 0x6e6a62, roughness: 0.6 }));
      sm.castShadow = sm.receiveShadow = true; this.scene.add(sm);
      st.rockMesh = sm; // 戦ごとの岸の補修で、川石だけを扱えるようにする。
      viewCull(sm, 48, this.scene);   // 12/04 F18：川の全長の石を一度に送らず、見える升だけ
      for (const stone of stones) stone.dispose();
    }
  }
}
