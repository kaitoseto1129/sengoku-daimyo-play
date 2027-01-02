import { K1377B } from './mopt_lod.js';
import { V2N } from './v2_shizen.js';
import { viewCull } from './terrain_view.js';
import { rockShape } from './rock_shape.js';
import * as THREE from 'three';
import { S as SETTINGS, MEM_TIGHT } from './settings.js';
import { macroTex, stoneTex } from './nature.js';
import { WIND_STATE } from './world_weather.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// 水面の補修は兵の更新の入口で一度だけ。川床・渡り口・戦の進行には触れない。
// 10/28 全戦共通の水：流れに沿って動く波（周期の縞を作らない雑音の波）・空と岸の映り込み・日の照り・浅い所の透け・雨の波紋・岸の濡れ。
const preparedWorlds = new WeakSet();
// 12/28 kaito2 文句の束12 の B（水が板・帯に見える）：川の浅い所を本当に透かす（縁は地へ溶け・浅瀬は下の川床と足が見える・寝た目線の映りは残す）。?mk1228w=1 の時だけ（既定は切）
const MK1228W = typeof location !== 'undefined' && /[?&]mk1228w=1(&|$)/.test(location.search);
/* 深さを本当に持つ川だけ透かす：頂点の一割より多くが 0.1m より深い（森部の楡俣川は面が地とほぼ同じ高さ＝2%で、透かすと川が草へ消えた） */
function sukashiOk(geo) { const d = geo.attributes.waterDepth2; if (!d) return false; let n = 0; for (let i = 0; i < d.count; i++) if (Math.max(d.getX(i), d.getY(i)) > 0.1) n++; return n > d.count * 0.1; }
// 12/29 zenbu v2（文句表 1-2-12「水が灰色の平らな板」13戦・K1756-28）：既定で入・?v2mizu=0 で前。
//   根：①水の深さを岸と芯の頂点の二つからしか知らず、岸の線が三角のまま一本で切れる ②川底は絵の中の作り物で、下の本物の地が見えない ③映りの強弱が二色に割れて灰の毛皮の模様になる。
//   直し：画素ごとに地の高さの絵（大軍の物と同じ W.hgtTex）を引いて本当の深さを出し、縁は地へ溶かし、浅い所は底を透かし、深い所は緑へ沈める。映りの割れは和らげる。面・形・描く回数は同じ。
const V2MIZU = typeof location === 'undefined' || !/[?&]v2mizu=0(&|$)/.test(location.search);
const V2_H = `uniform highp sampler2D uV2H; uniform highp vec3 uV2G;
    float sfTrueDepth(highp vec3 p) {
      highp vec2 f = clamp((p.xz + uV2G.x) * uV2G.y, vec2(0.0), vec2(uV2G.z - 0.001)); ivec2 i = ivec2(f); highp vec2 t = f - vec2(i);
      highp float b = texelFetch(uV2H, i + ivec2(1, 0), 0).r, c = texelFetch(uV2H, i + ivec2(0, 1), 0).r;
      highp float h;
      if (t.x + t.y <= 1.0) { highp float a = texelFetch(uV2H, i, 0).r; h = a + (b - a) * t.x + (c - a) * t.y; }
      else { highp float d = texelFetch(uV2H, i + ivec2(1, 1), 0).r; h = d + (c - d) * (1.0 - t.x) + (b - d) * (1.0 - t.y); }
      return p.y - h;
    }\n`;
// 地の升の高さを戦が上書きしていない・面の三角の一割より多くが本当に水の下に地を持つ時だけ、画素ごとの深さを使う（輪中など、地が水面と同じ高さの戦は頂点の深さのまま）
function v2Grid(world, mesh, geo) {
  if (!V2MIZU || !world.grid || Object.hasOwn(world, 'heightAt') || !world.seg) return false;
  // 1/01 クラウドさ：戦が自分で水面を下げ岸の透けを組んだ川（def.v2NoGrid・野田福島）は、画素ごとの深さと二重になり浅瀬が白い平たい板に塗られた＝頂点の深さのまま（?k0101sa=0 で前）
  if (world.def?.v2NoGrid && !(typeof location !== 'undefined' && /[?&]k0101sa=0(&|$)/.test(location.search))) return false;
  const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, o = mesh.position; let k = 0, ok = 0;
  for (let i = 0; i + 2 < n; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2;
    const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3 + o.x, y = (p.getY(a) + p.getY(b) + p.getY(c)) / 3 + o.y, z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 + o.z;
    if (Math.abs(x) > world.half || Math.abs(z) > world.half) continue; k++; if (y - world.heightAt(x, z) > 0.1) ok++; }
  return ok > k * 0.1;
}
// 川筋の端が野の途中で切れる所（小田原）は、端の二列の流れの向きの長さを縮めて印にし、画素の側で地へ溶かす（向きは画素で長さ一に直して使うので変わらない）
function v2Ends(world, geo, mesh, cols) {
  const f = geo.attributes.waterFlow, p = geo.attributes.position, rows = Math.floor(p.count / cols); if (rows < 6 || rows * cols !== p.count) return;
  for (const [r, k] of [[0, 0.02], [1, 0.5], [rows - 2, 0.5], [rows - 1, 0.02]]) {
    const e = (r < 2 ? 0 : rows - 1) * cols + (cols >> 1); if (Math.max(Math.abs(p.getX(e) + mesh.position.x), Math.abs(p.getZ(e) + mesh.position.z)) > world.half - 4) continue;
    for (let c = 0; c < cols; c++) { const i = r * cols + c; f.setXY(i, f.getX(i) * k, f.getY(i) * k); }
  }
  f.needsUpdate = true;
}
function v2Tex(world) {
  if (!world.hgtTex) world.hgtTex = new THREE.DataTexture(world.grid, world.seg + 1, world.seg + 1, THREE.RedFormat, THREE.FloatType);
  world.hgtTex.needsUpdate = true; return world.hgtTex;
}
function v2Uni(sh, world) {
  sh.uniforms.uV2H = { value: world.hgtTex }; sh.uniforms.uV2G = { value: new THREE.Vector3(world.half, 1 / world.step, world.seg) };
}
// 透ける水は下の地面を先に描くので、川が画面を占めると一コマ +11%（小牧の川の間近）。底の見えない深い所（0.18m から＝透けが 0 になる深さ）だけ先に奥行きの蓋を置き、
//   見えない川底の地面を描かせない（色は書かない・一つの川に描く回数 +1）。深い所が面の 15% に満たない川には置かない
function v2Cover(world, mesh, geo) {
  if (!geo.attributes.waterFlow || mesh.userData.v2Cover) return;
  const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, o = mesh.position; let k = 0, deep = 0;
  for (let i = 0; i + 2 < n; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2;
    const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3 + o.x, y = (p.getY(a) + p.getY(b) + p.getY(c)) / 3 + o.y, z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 + o.z;
    const s = Math.abs((p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a)) - (p.getX(c) - p.getX(a)) * (p.getZ(b) - p.getZ(a))); k += s; if (y - world.heightAt(x, z) > 0.18) deep += s; }
  mesh.userData.v2Deep = deep / (k || 1); if (deep < k * 0.15) return;
  const m = world.v2CoverMat ||= new THREE.ShaderMaterial({ colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4,
    uniforms: { uV2H: { value: world.hgtTex }, uV2G: { value: new THREE.Vector3(world.half, 1 / world.step, world.seg) } },
    vertexShader: 'attribute vec2 waterFlow; varying highp vec3 vP; varying vec2 vF; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vF = waterFlow; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: V2_H + 'varying highp vec3 vP; varying vec2 vF; void main() { if (sfTrueDepth(vP) < 0.18 || length(vF) < 0.92) discard; gl_FragColor = vec4(0.0); }' });
  const c = new THREE.Mesh(geo, m); c.name = 'v2Cover'; c.renderOrder = -6; c.raycast = () => {}; mesh.userData.v2Cover = c; mesh.add(c); c.updateMatrixWorld(true);
}
// 1/02 kaito2 T6（JP106 上位6「岸の縁が一直線・浅瀬の色・流れの筋」）：?k2mizu=1 の時だけ（既定は切）。絵の読みは増やさない（もう読んだ泡の雑音 sfF2 と風の筋 v2Sl を使い回す）。
//   ①透ける川の水際を雑音で出入りさせ、直線の一本にしない ②膝下の浅瀬は川床の砂の色へ寄せる ③見下ろした水にも流れに沿う明暗の筋
const K2KISHI = typeof location === 'undefined' || !/[?&]k2kishi=0(&|$)/.test(location.search);   // 1/02 フル五：上田・樫井・鳥居強右衛門（川を下る段の水際の平たい板）で見て既定へ。?k2kishi=0 で前
export const K2MIZU = typeof location !== 'undefined' && /[?&]k2mizu=1(&|$)/.test(location.search);
function k2Mizu(f) {
  if (!K2MIZU) return f;
  const foam = 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.43, 0.4)';
  const sky = 'outgoingLight = mix(outgoingLight, sfSky, sfReflW);';
  f = f.replace(foam, `sfEdgeA = smoothstep(0.0, 0.22, sfBD + (sfF2 - 0.5) * 0.3);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.14, 0.095) * (0.7 + sfF2 * 0.6), (1.0 - smoothstep(0.04, 0.5, sfBD)) * 0.6);
      ` + foam);
  // 浅瀬は空の映りを弱めて底の色を見せる（目の高さでは映りが底を隠す）
  return f.replace(sky, 'sfReflW *= 0.35 + 0.65 * smoothstep(0.08, 0.6, sfND); ' + sky + (f.includes('float v2Sl') ? ' outgoingLight *= 1.0 + (v2Sl - 0.5) * 0.24 * (1.0 - uSurfaceNight * 0.6);' : ''));
}
// 上塗りの字を直す（戦ごとの手直し surfacePatch が当てる字は残し、その後に掛ける）
function v2Water(f, grid) {
  if (grid) f = V2_H + f.replace(/float sfBD = mix\(vSurfaceDepth\.y[^;]+;/, 'float sfBD = max(0.0, sfTrueDepth(vSurfaceWorld));')
    // 下に本当の川底が見えるので、作り物の底のむらと光のゆらぎの読み（二回）は省く（地の高さの読み三回の埋め合わせ）
    .replace('texture2D(uSurfaceNoise, vSurfaceWorld.xz * 0.19).r', '0.5').replace('texture2D(uSurfaceNoise, vSurfaceWorld.xz * 0.43 + sfFlow * uSurfaceTime * 0.04).r', '0.5')
    // いちばん大きなうねり（傾きは三つの中で一番弱い）と瀬の波のむらの読み（四回）も省く。透けて下の地面を描く分の埋め合わせ
    .replace('sfGrad(sfP * vec2(0.022, 0.045) + vec2(0.0, -sfT * 0.035)) * vec2(0.022, 0.045) * 0.5', 'vec2(0.0)').replace('texture2D(uSurfaceNoise, vec2(sfP.x * 0.09, sfP.y * 0.02 - sfT * 0.06)).r', '0.5')
    .replace('sfAlphaB = clamp(0.35 + max(sfBD, 0.0) * 1.5, 0.0, 1.0); sfEdgeA = smoothstep(0.0, 0.08, sfBD);', 'float sfTk = 1.0 - min(sfBD / 0.18, 1.0); sfAlphaB = 1.0 - 0.42 * sfTk * sfTk; sfEdgeA = smoothstep(0.0, 0.05, sfBD) * 0.8 + smoothstep(0.03, 0.16, sfBD) * 0.2; sfEdgeA *= smoothstep(0.06, 0.9, length(vSurfaceFlow));');
  return f.replace('clamp(1.0 - dot(sfN.xz, normalize(sfV.xz + vec2(0.0001))) * 6.0, 0.3, 1.6)', 'clamp(1.0 - dot(sfN.xz, normalize(sfV.xz + vec2(0.0001))) * 2.4, 0.5, 1.35)')
    .replace('sfFacet *= mix(1.0, 0.4 + smoothstep(0.3, 0.7, sfSlick) * 1.0, sfGraze);', 'sfFacet *= mix(1.0, 0.72 + smoothstep(0.2, 0.8, sfSlick) * 0.46, sfGraze);')
    .replace('sfSky = vec3(0.68, 0.74, 0.78) * sfSky', 'sfSky = vec3(0.58, 0.70, 0.80) * sfSky')
    // 波の背の白みが、ある傾きから先で一様に乗って二色の毛皮の模様になっていた：傾きに合わせてなだらかに
    .replace('smoothstep(0.05, 0.16, length(sfW))', 'smoothstep(0.08, 0.9, length(sfW))')
    // 波の一つ一つで空と水が白黒に割れない：映りの強さの半分は水面そのものの傾きで決める
    .replace('max(dot(sfN, sfV), 0.0), 5.0)', 'max(mix(dot(sfN, sfV), sfV.y, 0.5), 0.0), 5.0)')
    // 遠目の川が灰色の平らな板（杭瀬川）：携帯は風の筋の読みを省いていて、映りの強さがどこも同じだった。省いた読みの一回をここへ使い、
    //   風の当たる暗い筋と、凪いで空を明るく映す帯を流れに沿って置く。映る空に掛ける泥の色も薄める（空は泥に染まらない）
    .replace('float sfReflW = clamp(', `float v2Sl = clamp((texture2D(uSurfaceNoise, vec2(sfP.x * 0.045 + sfP.y * 0.004, sfP.y * 0.011 - sfT * 0.004)).r - 0.5) * 3.0 + 0.5, 0.0, 1.0), v2Gz = smoothstep(0.5, 0.08, sfV.y) * (1.0 - uSurfaceNight * 0.6);
      sfSky *= mix(1.0, mix(0.7, 1.42, v2Sl), v2Gz); sfFacet *= mix(1.0, mix(0.72, 1.2, v2Sl), v2Gz);
      float sfReflW = clamp(`)
    .replace('sfSky *= vec3(1.0, 0.92, 0.76);', 'sfSky *= vec3(1.0, 0.97, 0.9);')
    // 戦の手直しが映る空に掛けた泥の色（杭瀬川）は、見下ろす足元だけに残す。寝た目線の遠い水は、濁った川でも空の色を映す（寝た目線ほど映りの色みと強さを戻す）
    .replace('sfSky *= vec3(0.84, 0.76, 0.6);', V2N ? 'sfSky *= mix(vec3(0.84, 0.76, 0.6), vec3(1.0, 1.03, 1.05), smoothstep(0.42, 0.06, sfV.y));' : '$&')
    .replace('sfFres * 0.5 * sfFacet', V2N ? 'sfFres * mix(0.5, 0.95, smoothstep(0.42, 0.06, sfV.y)) * sfFacet' : '$&')
    // 水際の数センチは空を映さず、濡れて暗い底を見せる
    .replace('outgoingLight = mix(outgoingLight, sfSky, sfReflW);', (grid ? 'sfReflW *= 0.3 + 0.7 * smoothstep(0.3, 1.0, sfEdgeA);' : '') + 'outgoingLight = mix(outgoingLight, sfSky, sfReflW);');
}
const F53RIVER = typeof location !== 'undefined' && /[?&]f53river=1(&|$)/.test(location.search);   // 12/23 F53：川の面を表だけ描く（下の prepare の所）

// 波の面の向きを作る共通の式。sfN（面の向き）と sfNear（近さ）と sfRing（雨の輪の明るさ）を置く。
function surfaceNormalGLSL(flowExpr, speed, waves) {
  return `
    #define SF_WAVES 1
    vec2 sfFlow = ${flowExpr};
    vec2 sfSide = vec2(-sfFlow.y, sfFlow.x);
    float sfDist = length(vSurfaceWorld - cameraPosition);
    float sfNear = 1.0 - smoothstep(25.0, 120.0, sfDist);
    vec2 sfP = vec2(dot(vSurfaceWorld.xz, sfSide), dot(vSurfaceWorld.xz, sfFlow));
    float sfT = uSurfaceTime * ${speed.toFixed(2)};
    // 流れと直に交わる峰が長い。三つの大きさの雑音を別の速さで流し、決まった向きの縞を作らない。
    vec2 sfG = sfGrad(sfP * vec2(0.022, 0.045) + vec2(0.0, -sfT * 0.035)) * vec2(0.022, 0.045) * 0.5
      + sfGrad(sfP * vec2(0.075, 0.13) + vec2(0.37, -sfT * 0.11)) * vec2(0.075, 0.13) * 0.27
      + sfGrad(sfP * vec2(0.28, 0.42) + vec2(0.71, -sfT * 0.26)) * vec2(0.28, 0.42) * 0.085 * sfNear
      // 流れの向きに伸びる細かな筋（横に細かく、縦に長い）。近くだけ。
      ${MEM_TIGHT ? '' : '+ sfGrad(sfP * vec2(0.62, 0.09) + vec2(0.13, -sfT * 0.3)) * vec2(0.62, 0.09) * 0.04 * sfNear'};
    vec2 sfW = (sfSide * sfG.x + sfFlow * sfG.y) * ${waves.toFixed(2)};
    // 浅い瀬ほど波立つ（川底の石で水面が乱れる）。
    float sfND = mix(vSurfaceDepth.y, vSurfaceDepth.x, smoothstep(0.35, 1.0, abs(vSurfaceAcross)));
    // 浅瀬は流れに沿う縞で強く波立てる（膝下の瀬が空を映す一枚の灰の板に見えた。11/2 戸次川）。
    float sfRiff = 1.0 - smoothstep(0.1, 0.6, sfND);
    // 11/7 瀬の波立ちは近くだけ。遠い水面で細かな波を強めると、画素ごとに空の映りが跳ねて灰色の砂嵐に見えた（杭瀬川・神川。八1）
    sfW *= 1.0 + sfRiff * (0.9 + texture2D(uSurfaceNoise, vec2(sfP.x * 0.09, sfP.y * 0.02 - sfT * 0.06)).r * 1.6) * (1.0 - smoothstep(14.0, 55.0, sfDist));
    sfW *= mix(1.0, 0.55, smoothstep(30.0, 110.0, sfDist));
    float sfRing = 0.0;
    if (uSurfaceRain > 0.02) {
      // 雨の波紋：近くだけ。升ごとに落ちる時をずらし、広がりながら薄れる輪。
      float sfRainNear = 1.0 - smoothstep(6.0, 34.0, sfDist);
      vec2 sfRp = vSurfaceWorld.xz * 1.7;
      for (int k = 0; k < 2; k++) {
        vec2 sfOff = vec2(float(k) * 0.5, float(k) * 0.37);
        vec2 sfCell = floor(sfRp + sfOff);
        vec2 sfH = fract(sin(vec2(dot(sfCell, vec2(127.1, 311.7)), dot(sfCell, vec2(269.5, 183.3)))) * 43758.5453);
        vec2 sfD = sfRp + sfOff - (sfCell + 0.3 + sfH * 0.4);
        float sfR = length(sfD);
        float sfPh = fract(uSurfaceTime * 0.85 + sfH.x * 7.0);
        float sfRad = sfPh * 0.32;
        float sfOn = step(sfH.y, uSurfaceRain * 1.15) * (1.0 - sfPh) * sfRainNear;
        float sfWave = sin((sfR - sfRad) * 60.0) * (1.0 - smoothstep(0.0, 0.06, abs(sfR - sfRad)));
        sfW += sfD / (sfR + 0.001) * sfWave * sfOn * 0.45;
        sfRing += max(sfWave, 0.0) * sfOn;
      }
    }
    vec3 sfN = normalize(vec3(-sfW.x, 1.0, -sfW.y));`;
}

// 映り込み（10/30：暗い地面に溶けて水と分からないので、空の映りの上限を上げる）：見下ろすと水の色、寝かせて見ると空。低い映りは岸と木の暗い色。日の照りは波の峰で砕ける。
function surfaceLightGLSL(o) {
  return `
    {
      vec3 sfV = normalize(cameraPosition - vSurfaceWorld);
      vec3 sfR = reflect(-sfV, sfN);
      // 11/5 大坂木津の夜（共通の頼み）：夜の川が空より明るい白に光った。兵のための夜の補助光が水の中身まで照らすため。夜は水の中身の照りを沈め、映りと火の照りで見せる
      outgoingLight *= 1.0 - uSurfaceNight * 0.55;
      float sfFres = 0.02 + 0.98 * pow(1.0 - max(dot(sfN, sfV), 0.0), 5.0);
      float sfUp = clamp(sfR.y, 0.0, 1.0);
      // 霧・曇りで空と地平が同じ灰でも、地平は暗めに、雲の濃淡を波で砕いて映す（10/29：灰一色の板にしない）。
      float sfCloud = texture2D(uSurfaceNoise, sfR.xz / (sfUp + 0.12) * 0.03 + vec2(uSurfaceTime * 0.002, 0.0)).r;
      // 11/5 長島（共通の頼み）：寝た目線の広い川が岸の土と同じ明るさの暗い緑灰に見えた。写真の川は地平の空の青灰を映して岸より明るい。地平の映りに空の色を混ぜる
      // 11/7 映る雲の濃淡は穏やかに（強いと寝た目線でざらざらの灰の面になった）
      vec3 sfSky = mix(mix(uSurfaceHorizon, uSurfaceSky, 0.4) * 0.8, uSurfaceSky, smoothstep(0.0, 0.45, sfUp)) * (0.72 + sfCloud * 0.56);
      ${o.shore ? `// 岸の土手と木立の映り：遠い水ほど低い向きを映し、岸に寄るほど土手の暗い影が落ちる。
      float sfShore = max((1.0 - smoothstep(0.015, 0.08, sfUp)) * 0.3, smoothstep(0.55, 0.97, abs(vSurfaceAcross)) * 0.75);
      sfSky = mix(sfSky, uSurfaceHorizon * vec3(0.26, 0.28, 0.2), sfShore);` : ''}
      ${o.muddy ? '// 濁った川は映りも泥の色を帯びる。\n      sfSky *= vec3(1.0, 0.92, 0.76);' : ''}
      // 明るい空でも頭打ちの一色にせず、雲と波の明暗を残したまま柔らかく抑える。
      sfSky *= ${o.gain.toFixed(2)}; sfSky = vec3(0.68, 0.74, 0.78) * sfSky / (sfSky + vec3(0.27));
      sfSky *= 1.0 - uSurfaceNight * 0.65;   // 夜の空の映りは本当の夜空の暗さ（夜の補助光で明るい半球光を映さない）   // 11/5 映る空を明るく（写真の川は岸より明るい）
      ${o.cap ? 'outgoingLight = min(outgoingLight, vec3(0.30, 0.38, 0.36));' : ''}
      // 寝た目線でも波の向きで映りを変える：目へ向く斜面は水の色、向こうへ傾く斜面は空（細かな明暗）。
      float sfFacet = mix(1.0, clamp(1.0 - dot(sfN.xz, normalize(sfV.xz + vec2(0.0001))) * 6.0, 0.3, 1.6), 0.35 + 0.65 * sfNear);
      ${MEM_TIGHT ? '' : `// 低い目線で空の一色の鏡にしない：流れに沿う長い筋で、滑らかな所は空を強く、ざわつく所は弱く映す（10/31）。
      float sfSlick = texture2D(uSurfaceNoise, vec2(sfP.x * 0.05, sfP.y * 0.006 - sfT * 0.004)).r;
      float sfGraze = smoothstep(0.35, 0.05, sfV.y);
      sfFacet *= mix(1.0, 0.4 + smoothstep(0.3, 0.7, sfSlick) * 1.0, sfGraze);
      sfSky *= mix(1.0, 0.82 + sfSlick * 0.36, sfGraze);`}
      float sfReflW = clamp(sfFres * ${o.refl.toFixed(2)} * sfFacet${o.cap ? ' * (1.0 - sfBank * 0.55)' : ''} * (1.0 - sfFoamW) * (1.0 - sfRiff * 0.35), 0.0, 0.86);
      outgoingLight = mix(outgoingLight, sfSky, sfReflW);
      ${o.alpha ? 'diffuseColor.a *= clamp(max(max(sfAlphaB, sfReflW), sfFoamW * 1.6), 0.0, 1.0) * sfEdgeA;' : ''}   // 浅瀬は底の砂利が透ける分だけ空の映りを弱める
      // 11/2 近くの波頭：向こうへ傾いた波の背が空を拾って白く光る（平らな一枚の板に見せない）。
      outgoingLight += uSurfaceSky * smoothstep(0.05, 0.16, length(sfW)) * sfNear * (1.0 - sfFoamW) * 0.09 * (1.0 - uSurfaceNight * 0.65);
      float sfSpec = pow(max(dot(sfR, uSurfaceSun), 0.0), 140.0) * (1.0 - uSurfaceRain * 0.85);
      outgoingLight += uSurfaceSunCol * sfSpec * ${o.glint.toFixed(2)};
      outgoingLight += uSurfaceSky * sfRing * 0.07;
    }`;
}

// 水の中身：浅い所は川底の砂と石が透け、深い所は黄土を含んだ濁りで暗く沈む。瀬は白く泡立ち、水際は濡れて暗い。
// 深さは支度の時に頂点へ一度だけ書いた値（vSurfaceDepth：x＝岸の頂点、y＝その列の中ほど）。
// 携帯（MEM_TIGHT）は川底の石・日の網目・濁りの筋を省き、泡の雑音一つだけ読む（画素ごとの読み出しを増やさない）。
function surfaceBodyGLSL(flowExpr, o) {
  if (MEM_TIGHT) return `
    float sfFoamW = 0.0; float sfAlphaB = 1.0, sfEdgeA = 1.0;
    {
      // 絵は一枚を繰り返すので、世界の座標そのままで細かく読むと一歩ごとに同じ模様が並び、浅瀬が灰の市松に見えた（11/2 戸次川）。
      // 向きの違う二つの座標で粗く読み、升目が揃わないようにする。
      vec2 sfBedP = mat2(0.83, 0.56, -0.56, 0.83) * vSurfaceWorld.xz, sfBedQ = mat2(0.36, -0.93, 0.93, 0.36) * vSurfaceWorld.xz;
      float sfBD = mix(vSurfaceDepth.y, vSurfaceDepth.x, smoothstep(0.35, 1.0, abs(vSurfaceAcross)));
      vec2 sfBF = ${flowExpr};
      vec3 sfBedC = vec3(0.09, 0.075, 0.055);
      vec3 sfAbs = exp(-sfBD * ${o.absorb});
      vec3 sfBody = sfBedC * sfAbs + mix(${o.silt}, ${o.deep}, smoothstep(0.35, 2.2, sfBD)) * (1.0 - sfAbs);
      sfBody = mix(sfBody, sfBedC * 0.6, 1.0 - smoothstep(0.0, 0.05, sfBD));
      diffuseColor.rgb = mix(diffuseColor.rgb, sfBody, ${o.mix.toFixed(2)});
      sfAlphaB = clamp(0.35 + max(sfBD, 0.0) * 1.5, 0.0, 1.0); sfEdgeA = smoothstep(0.0, 0.08, sfBD);   /* 12/28 束12B：下限 0.35＝浅い川が地へ消えない（森部で見た） */
      float sfF2 = texture2D(uSurfaceNoise, sfBedP * 0.37 - sfBF * uSurfaceTime * 0.12).r;
      float sfFoam = (1.0 - smoothstep(0.04, 0.28, sfBD)) * smoothstep(0.62, 0.78, sfF2)
        + smoothstep(0.0, 0.03, sfBD) * (1.0 - smoothstep(0.03, 0.08, sfBD)) * smoothstep(0.45, 0.65, sfF2) * 0.7;
      sfFoamW = clamp(sfFoam, 0.0, 0.6) * ${o.foam.toFixed(2)};
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.43, 0.4), sfFoamW);
    }`;
  return `
    float sfFoamW = 0.0; float sfAlphaB = 1.0, sfEdgeA = 1.0;
    {
      // 絵は一枚を繰り返すので、世界の座標そのままで細かく読むと一歩ごとに同じ模様が並び、浅瀬が灰の市松に見えた（11/2 戸次川）。
      // 向きの違う二つの座標で粗く読み、升目が揃わないようにする。
      vec2 sfBedP = mat2(0.83, 0.56, -0.56, 0.83) * vSurfaceWorld.xz, sfBedQ = mat2(0.36, -0.93, 0.93, 0.36) * vSurfaceWorld.xz;
      float sfBD = mix(vSurfaceDepth.y, vSurfaceDepth.x, smoothstep(0.35, 1.0, abs(vSurfaceAcross)));
      vec2 sfBF = ${flowExpr}; vec2 sfBS = vec2(-sfBF.y, sfBF.x);
      float sfBNear = 1.0 - smoothstep(20.0, 110.0, length(vSurfaceWorld - cameraPosition));
      vec2 sfBP = vec2(dot(vSurfaceWorld.xz, sfBS), dot(vSurfaceWorld.xz, sfBF));
      float sfBT = uSurfaceTime;
      // 川底：砂の上に大小の丸石。石の縁の隙間は暗い。
      float sfS1 = texture2D(uSurfaceNoise, sfBedP * 0.137).r * 0.65 + texture2D(uSurfaceNoise, sfBedQ * 0.093 + 0.21).r * 0.35;
      float sfS2 = texture2D(uSurfaceNoise, sfBedQ * 0.31 + 0.37).r;
      float sfStone = clamp(smoothstep(0.55, 0.6, sfS1) * 0.8 + smoothstep(0.58, 0.63, sfS2) * 0.6, 0.0, 1.0);
      float sfRim = smoothstep(0.49, 0.55, sfS1) - smoothstep(0.55, 0.6, sfS1);
      vec3 sfBedC = mix(vec3(0.1, 0.08, 0.05) * (0.8 + sfS2 * 0.35), vec3(0.075, 0.07, 0.06) * (0.7 + sfS2 * 0.6), sfStone);
      sfBedC *= 1.0 - sfRim * 0.5;
      // 浅い底でゆらぐ日の網目（二枚の雑音の重なる所が明るい）。
      float sfCa = texture2D(uSurfaceNoise, sfBedP * 0.21 + sfBF * sfBT * 0.02).r;
      float sfCb = texture2D(uSurfaceNoise, sfBedQ * 0.27 - sfBF * sfBT * 0.012 + 0.5).r;
      sfBedC *= 1.0 + smoothstep(0.82, 1.0, 1.0 - abs(sfCa - sfCb) * 3.0) * 0.45 * sfBNear;
      // 深さで底が消える。濁りは黄土で、深みほど暗い。
      vec3 sfAbs = exp(-sfBD * ${o.absorb});
      vec3 sfDeep = mix(${o.silt}, ${o.deep}, smoothstep(0.35, 2.2, sfBD));
      // 流れの向きの濁りの筋：横に細かく、縦に長い。
      float sfStreak = texture2D(uSurfaceNoise, vec2(sfBP.x * 0.33, sfBP.y * 0.022 - sfBT * 0.05)).r;
      sfDeep *= 0.78 + sfStreak * 0.44;
      vec3 sfBody = sfBedC * sfAbs + sfDeep * (1.0 - sfAbs);
      // 水際の数センチは濡れた底がそのまま見える。
      sfBody = mix(sfBody, sfBedC * 0.6, 1.0 - smoothstep(0.0, 0.05, sfBD));
      diffuseColor.rgb = mix(diffuseColor.rgb, sfBody, ${o.mix.toFixed(2)});
      sfAlphaB = clamp(0.35 + max(sfBD, 0.0) * 1.5, 0.0, 1.0); sfEdgeA = smoothstep(0.0, 0.08, sfBD);   /* 12/28 束12B：下限 0.35＝浅い川が地へ消えない（森部で見た） */
      // 瀬の白い波と泡：浅い所で流れに沿って千切れる。水際には細い泡の線。
      float sfF1 = texture2D(uSurfaceNoise, vec2(sfBP.x * 0.55, sfBP.y * 0.11 - sfBT * 0.32)).r;
      float sfF2 = texture2D(uSurfaceNoise, sfBedP * 0.37 - sfBF * sfBT * 0.12).r;
      float sfRif = 1.0 - smoothstep(0.04, 0.28, sfBD);
      float sfFoam = sfRif * smoothstep(0.66, 0.8, sfF1 * 0.55 + sfF2 * 0.5 + sfStone * 0.15)
        + smoothstep(0.0, 0.03, sfBD) * (1.0 - smoothstep(0.05, 0.14, sfBD)) * smoothstep(0.42, 0.62, sfF2 * 0.6 + sfF1 * 0.4) * 0.75;
      sfFoamW = clamp(sfFoam * mix(0.4, 1.0, sfBNear), 0.0, 0.6) * ${o.foam.toFixed(2)};
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.43, 0.4) * (0.9 + sfF2 * 0.2), sfFoamW);
    }`;
}

const RIVER_BODY = { absorb: 'vec3(3.2, 3.8, 5.0)', silt: 'vec3(0.06, 0.047, 0.024)', deep: V2MIZU ? 'vec3(0.018, 0.034, 0.027)' : 'vec3(0.022, 0.024, 0.016)', mix: 0.8, foam: 1 };
const MOAT_BODY = { absorb: 'vec3(3.0, 3.0, 3.4)', silt: 'vec3(0.035, 0.04, 0.026)', deep: 'vec3(0.015, 0.02, 0.016)', mix: 0.6, foam: 0.3 };

// 頂点ごとの深さ（岸の頂点と、その列の中ほど）。支度の時に一度だけ。
function depthAttr(world, mesh, geo, cols) {
  const p = geo.attributes.position, n = p.count, d = new Float32Array(n * 2);
  const ox = mesh.position.x, oy = mesh.position.y, oz = mesh.position.z;
  for (let i = 0; i < n; i++) {
    const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz;
    const low = K2MIZU ? -1 : 0;   // k2mizu：負まで持つと、深さ零の線が地と水面の交わりに近づく（0 で打ち切ると交わりでも深さが残り、直線の水際になる）
    d[i * 2] = Math.max(low, y - world.heightAt(x, z));
    if (cols > 1) {
      const a = i - i % cols, b = a + cols - 1;
      const cx = (p.getX(a) + p.getX(b)) / 2 + ox, cz = (p.getZ(a) + p.getZ(b)) / 2 + oz;
      d[i * 2 + 1] = Math.max(low, y - world.heightAt(cx, cz));
    } else d[i * 2 + 1] = d[i * 2];
  }
  return new THREE.BufferAttribute(d, 2);
}
function flatDepth(n, edge, mid) {
  const d = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { d[i * 2] = edge; d[i * 2 + 1] = mid; }
  return new THREE.BufferAttribute(d, 2);
}

// 11/15 iMac三十七 K169：前は最初の兵の更新（updateWaterBody）で初めて呼ばれ、支度の先組み（battle_programs）の後に水の鍵へ
//   「|surfaceOverlay4」「|surfaceWaves4」を足していた。先に組んだ水の描き方は使われずに捨てられ、開戦の最初のコマで川・堀・海を組み直していた
//   （姉川で描き方が二つ。携帯で一コマ 100〜300ms 止まる）。先組みの頭でも呼び、支度で組んだ描き方をそのまま戦で使う。
export function prepareWaterSurface(world) {
  if (!world?.scene || preparedWorlds.has(world)) return;
  preparedWorlds.add(world);
  const sky = new THREE.Color(), sunDir = new THREE.Vector3(0, 1, 0), sunCol = new THREE.Color();
  const shared = {
    uSurfaceTime: { get value() { return SETTINGS.reduceMotion ? 0 : world.time || 0; } },
    uSurfaceRain: { get value() { return Math.min(1, world.rainLevel || 0); } },
    uSurfaceNoise: { value: macroTex() },
    uSurfaceSky: { get value() { return sky.copy(world.hemi.color).multiplyScalar(Math.max(0.2, Math.min(1.15, world.hemi.intensity / 0.42))); } },
    uSurfaceHorizon: { value: world.scene.fog?.color || new THREE.Color(0x9aa8ab) },
    uSurfaceSun: { get value() { const s = world.sun; return s ? sunDir.subVectors(s.position, s.target.position).normalize() : sunDir; } },
    uSurfaceSunCol: { get value() { const s = world.sun; return s ? sunCol.copy(s.color).multiplyScalar(Math.min(3, s.intensity)) : sunCol.setRGB(0, 0, 0); } },
    uSurfaceNight: { get value() { return world.nightU ? world.nightU.value : 0; } },
  };
  const head = `uniform sampler2D uSurfaceNoise; uniform float uSurfaceTime, uSurfaceRain;
    uniform vec3 uSurfaceSky, uSurfaceHorizon, uSurfaceSun, uSurfaceSunCol; uniform float uSurfaceNight;
    varying float vSurfaceAcross; varying vec3 vSurfaceWorld; varying vec2 vSurfaceFlow; varying vec2 vSurfaceDepth;
    // 12/05 sune：雑音の絵は升目の値の雑音で、大小の升の継ぎ目が同じ線に揃い、そこで傾きが消える。流れの向き（南北の川なら地の向き）のまま写すと、
    //   パソコンの画面で川面が東西・南北の四角い明暗の升目（煉瓦の道）に見えた。写しを斜めに回し、升の線を波打たせてから傾きを読む（読む回数は同じ）。
    vec2 sfGrad(vec2 q) {
      const mat2 sfRot = mat2(0.8, 0.6, -0.6, 0.8);
      q = sfRot * q; q += sin(q.yx * vec2(7.3, 8.9)) * 0.045;
      //   斜めに遠くを見ると絵の粗い段を読み、差の幅 0.006 が粗い升の中に収まって傾きが升ごとに一定の四角になる。差の幅を一画素の広さまで広げる。
      //   12/12 クラウド sune：近くでは差の幅が 0.006（絵の一・五画素）で、八ビットの雑音の段を拾い傾きが角ばった板の斑になった→下限を四・五画素（0.018）に
      //   12/12 17:55 クラウド sune：パソコン 1600×900 の二十秒でも手前三〜十m に暗い角ばった斑が残った→下限を九画素（0.035）に（読む回数は同じ・遠くは dFdx が大きく変わらず）
      float e = clamp(max(length(dFdx(q)), length(dFdy(q))), 0.035, 0.12);
      float h0 = texture2D(uSurfaceNoise, q).r;
      return vec2(texture2D(uSurfaceNoise, q + vec2(e, 0.0)).r - h0, texture2D(uSurfaceNoise, q + vec2(0.0, e)).r - h0) / e * sfRot;
    }\n`;
  const windFlow = `normalize(vec2(${WIND_STATE.dirX.toFixed(3)}, ${WIND_STATE.dirZ.toFixed(3)}))`;
  const vertex = (sh, flow) => {
    const decl = flow && !/attribute\s+vec2\s+waterFlow/.test(sh.vertexShader) ? 'attribute vec2 waterFlow;\n' : '';
    sh.vertexShader = decl + 'attribute float waterAcross; attribute vec2 waterDepth2; varying float vSurfaceAcross; varying vec3 vSurfaceWorld; varying vec2 vSurfaceFlow; varying vec2 vSurfaceDepth;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vSurfaceAcross = waterAcross; vSurfaceDepth = waterDepth2; vSurfaceFlow = ${flow ? 'waterFlow' : 'vec2(0.0, 1.0)'};
        vSurfaceWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
  };
  world.scene.traverse((mesh) => {
    if (mesh.name === 'v2Cover') return;   // 蓋は水でない（水の式を重ねると組めずに黙って消える）
    const base = mesh.material, geo = mesh.geometry;
    if (!mesh.isMesh || mesh.isInstancedMesh || !base?.isMaterial || !geo?.attributes.position) return;
    const key = base.customProgramCacheKey();
    const ripple = key.startsWith('ripple|');
    const bigPlane = geo.type === 'PlaneGeometry' && geo.parameters.width === 2000 && geo.parameters.height === 2000;
    // 戦の側で岸と浅瀬まで仕上げた水面（と海の一枚）は、色と分割はそのまま、上に波・映り込み・照り・雨の波紋だけを重ねる。
    const ready = !!(mesh.userData?.waterSurfaceReady || base.userData?.waterSurfaceOverlay);   // 後者：戦が自前の色を塗った川にも、岸の濡れは残して波と映りだけ重ねる
    // 遠景の地面の大きい板（城攻めの戦）を拾わない。海の材質の鍵で見分ける。
    const overlaySea = bigPlane && !base.isMeshBasicMaterial && !ripple && /water|sea/i.test(key);
    if (ready || overlaySea) {
      const stream = !!geo.attributes.waterFlow;
      // 材質を分け合う二つ目の水面（手取川のあふれ筋など）も、頂点の深さは自分の形に書く。
      if (!geo.attributes.waterAcross) geo.setAttribute('waterAcross', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count), 1));
      // 戦が仕上げた川は頂点の実の深さ、海の一枚は深い水。
      if (!geo.attributes.waterDepth2) geo.setAttribute('waterDepth2', overlaySea ? flatDepth(geo.attributes.position.count, 4, 4) : depthAttr(world, mesh, geo, 1));
      if (base.userData.surfaceOverlay) return;
      const compile = base.onBeforeCompile, oldKey = base.customProgramCacheKey;
      base.userData.surfaceOverlay = true;
      base.extensions ??= {};
      const gridO = stream && !overlaySea && v2Grid(world, mesh, geo); if (gridO) v2Tex(world);
      const sukashiO = gridO || (MK1228W || V2MIZU) && stream && !overlaySea && sukashiOk(geo);   /* 12/28 束12B */
      if (gridO) v2Cover(world, mesh, geo);
      base.customProgramCacheKey = () => oldKey.call(base) + '|surfaceOverlay4' + (sukashiO ? '|sukashi' : '') + (V2MIZU ? gridO ? '|v2g' : '|v2' : '');
      if (sukashiO) { base.transparent = true; if (V2MIZU) mesh.renderOrder = Math.min(mesh.renderOrder, -5); }
      base.onBeforeCompile = (sh, renderer) => {
        if (compile) compile.call(base, sh, renderer);
        Object.assign(sh.uniforms, shared);
        vertex(sh, stream);
        const ovFlow = stream ? 'normalize(vSurfaceFlow + vec2(0.00001))' : windFlow;
        sh.fragmentShader = head + sh.fragmentShader.replace('#include <emissivemap_fragment>',
          (overlaySea ? 'float sfFoamW = 0.0;' : surfaceBodyGLSL(ovFlow, { ...RIVER_BODY, mix: 0.7 })) + '\n#include <emissivemap_fragment>').replace('#include <opaque_fragment>',
          surfaceNormalGLSL(stream ? 'normalize(vSurfaceFlow + vec2(0.00001))' : windFlow, stream ? 1 : 0.3, stream ? 0.8 : 0.6) +
          surfaceLightGLSL({ shore: stream, gain: 0.55, refl: overlaySea ? 0.35 : 0.6, cap: false, glint: overlaySea ? 0.12 : 0.2, alpha: sukashiO }) + '\n#include <opaque_fragment>');
        // 戦ごとの小川の手直し（上塗りの後に掛ける。11/18 設楽原の連吾川）
        if (base.userData.surfacePatch) sh.fragmentShader = base.userData.surfacePatch(sh.fragmentShader);
        if (V2MIZU) { sh.fragmentShader = v2Water(sh.fragmentShader, gridO); if (gridO) v2Uni(sh, world); }
        sh.fragmentShader = k2Mizu(sh.fragmentShader);
      };
      base.needsUpdate = true;
      return;
    }
    // 海と水堀は既存の専用材質・形で識別し、旗や濡れた衣を拾わない。
    const sea = base.isMeshBasicMaterial && base.map && bigPlane;
    const moat = base.color?.getHex() === 0x2c3a36 && base.transparent && geo.attributes.uv;
    if (!ripple && !sea && !moat) return;
    const parts = key.split('|');
    const riverBanks = ripple && parts[5] === 'true', lake = ripple && parts[9] === 'true', muddy = ripple && parts[8] !== 'false';
    const stream = !!geo.attributes.waterFlow;
    // 浅い田（共通の田の水）は川の岸を持たない。
    const paddy = ripple && !stream && !riverBanks;
    const across = new Float32Array(geo.attributes.position.count);
    if (stream) {
      // 列の数は川ごとに違う（濁った川は五列）。二列と決めつけると斜めの縞になる（10/28 姉川）。
      const cross = geo.userData.waterCross, bed = geo.attributes.waterBed;
      if (cross) for (let i = 0; i < across.length; i++) across[i] = cross[i % cross.length];
      else if (bed) {
        let wmax = 0.001; for (let i = 0; i < across.length; i++) wmax = Math.max(wmax, Math.abs(bed.getY(i)));
        for (let i = 0; i < across.length; i++) across[i] = bed.getY(i) / wmax;
      } else for (let i = 0; i < across.length; i++) across[i] = i % 2 ? -1 : 1;
    } else if (moat) for (let i = 0; i < across.length; i++) across[i] = geo.attributes.uv.getY(i) * 2 - 1;
    else if (riverBanks && world.def.water) {
      const w = world.def.water, width = (w.x2 ?? w.x + 700) - w.x;
      for (let i = 0; i < across.length; i++) across[i] =
        ((geo.attributes.position.getX(i) + mesh.position.x - w.x) / width) * 2 - 1;
    }
    geo.setAttribute('waterAcross', new THREE.BufferAttribute(across, 1));
    const cols = geo.userData.waterCross?.length || 2;
    geo.setAttribute('waterDepth2', stream ? depthAttr(world, mesh, geo, cols)
      : riverBanks ? flatDepth(across.length, 0.15, 3) : flatDepth(across.length, paddy ? 0.12 : 3, paddy ? 0.12 : 3));
    // 海の等間隔の縞絵は外し、共通の波と空の反射で水面を作る。船の影は受け続ける。
    const mat = sea ? new THREE.MeshLambertMaterial({ color: 0x527d76 }) : base.clone();
    const compile = sea ? null : base.onBeforeCompile;
    // 標準材質の拡張設定は既存のものを保ち、ない時だけ用意して開戦時の例外を防ぐ。
    mat.extensions ??= {};
    mat.extensions.derivatives = true;
    mat.transparent = false; mat.opacity = 1; mat.depthWrite = true; mat.fog = true;
    const grid = !sea && !paddy && !moat && (stream || riverBanks) && v2Grid(world, mesh, geo); if (grid) v2Tex(world);
    const sukashi = grid || (MK1228W || V2MIZU) && stream && !sea && !paddy && !moat && sukashiOk(geo);   /* 12/28 束12B：流れのある川だけ（頂点に本当の深さを持つ） */
    if (grid && stream) v2Ends(world, geo, mesh, cols);
    if (grid && stream) v2Cover(world, mesh, geo);
    // 透ける面は煙・霞より先に描く（後に描くと、川の手前の煙を水が塗りつぶす）
    if (sukashi) { mat.transparent = true; if (V2MIZU) mesh.renderOrder = Math.min(mesh.renderOrder, -5); }
    if (mat.isMeshStandardMaterial) { mat.roughness = Math.max(0.48, mat.roughness); mat.envMapIntensity = Math.min(0.35, mat.envMapIntensity); }
    // 12/23 F53（e09 松川の GPU）：川の面は両面描き（world_water の元の材質のまま）。面が一枚で、どの頂点の向きも上を向く（カメラが川の下へ回らない）時は、
    //   表だけ描いても見える画素は同じ。?f53river=1 で入（既定は切）。向きが一つでも上を向かない面（折れ・崖を這う水）は両面のまま
    if (F53RIVER && !sea && mat.side === THREE.DoubleSide && geo.attributes.normal) {
      mesh.updateWorldMatrix(true, false); const nm = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld), nv = new THREE.Vector3(), nr = geo.attributes.normal;
      let up = true; for (let i = 0; i < nr.count && up; i++) if (nv.fromBufferAttribute(nr, i).applyMatrix3(nm).y <= 0.05) up = false;
      if (up) { mat.side = THREE.FrontSide; mat.shadowSide = base.shadowSide ?? THREE.DoubleSide; }
    }
    // 12/26 Kaito perf22（描きの組の数・全戦共通・world_water.js の ?k1226wk=0 で前）：下ごしらえも鍵も rippleWater が付けたままの川（戦が上塗りしていない川）は、
    //   字に焼かない数（頂点から読む流れの向き・片幅 16m 未満の岸の数・川幅）を除いた鍵 rippleCanon を使い、同じ文の川どうしで一つの描き方を分け合う（墨俣 四本→一本）。
    //   鍵の欄の順は同じ（上の parts の五・八・九番目）。後から誰かがこの材質の下ごしらえを包んだ時・水の上塗り surfacePatch がある時・水堀の色の時は、前の川ごとの鍵に戻る
    const pureKey = ripple && !moat && compile && compile.rippleCanon && key === compile.rippleKey ? compile.rippleCanon : null;
    let ownCompile = null;
    mat.customProgramCacheKey = () => (pureKey && mat.onBeforeCompile === ownCompile && !mat.userData.surfacePatch && !base.userData.surfacePatch ? pureKey : key) + `|surfaceWaves4|${sea}|${stream}|${paddy}` + (sukashi ? '|sukashi' : '') + (V2MIZU ? grid ? '|v2g' : '|v2' : '') + (mat.userData.surfacePatchKey ? '|' + mat.userData.surfacePatchKey : '');
    const flowExpr = stream ? 'normalize(vSurfaceFlow + vec2(0.00001))' : windFlow;
    const speed = stream ? 1 : riverBanks && !lake ? 0.8 : 0.3;
    const waves = paddy ? 0.35 : moat ? 0.5 : 1.0;
    mat.onBeforeCompile = (sh, renderer) => {
      if (compile) compile.call(base, sh, renderer);
      Object.assign(sh.uniforms, shared);
      vertex(sh, stream);
      sh.fragmentShader = head + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        ${surfaceNormalGLSL(riverBanks && !lake ? 'vec2(0.0, 1.0)' : flowExpr, speed, waves)}
        // 深みは暗い緑、岸の浅い所は川床の砂と泥が透ける。
        float sfBank = smoothstep(0.5, 0.98, abs(vSurfaceAcross));
        float sfBedN = texture2D(uSurfaceNoise, vSurfaceWorld.xz * 0.19).r;
        vec3 sfBed = vec3(0.25, 0.22, 0.15) * (0.75 + sfBedN * 0.5);
        vec3 sfLayer = mix(${muddy ? 'vec3(0.085, 0.078, 0.052)' : 'vec3(0.04, 0.085, 0.078)'}, sfBed, sfBank * ${paddy ? '0.0' : '0.8'});
        diffuseColor.rgb = mix(clamp(diffuseColor.rgb, vec3(0.025), vec3(0.23, 0.29, 0.26)), sfLayer, 0.55);
        // 浅瀬の底でゆらぐ光（水を通った日の網目の代わり）。
        float sfCaus = texture2D(uSurfaceNoise, vSurfaceWorld.xz * 0.43 + sfFlow * uSurfaceTime * 0.04).r;
        diffuseColor.rgb *= 1.0 + sfBank * (sfCaus - 0.5) * 0.4 * sfNear;
        // 岸に寄る泡は流れに沿って切れ切れに。
        float sfFoam = smoothstep(0.88, 0.995, abs(vSurfaceAcross)) *
          smoothstep(0.55, 0.78, texture2D(uSurfaceNoise, sfP * vec2(0.35, 0.09) + vec2(0.0, -sfT * 0.3)).r);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.52, 0.47), sfFoam * sfNear * 0.65);   // 11/2 岸の泡を少し白く
      `).replace('#include <emissivemap_fragment>', (sea || paddy ? 'float sfFoamW = 0.0;' : surfaceBodyGLSL(stream ? 'normalize(vSurfaceFlow + vec2(0.00001))' : windFlow, moat ? MOAT_BODY : RIVER_BODY))
        + '\n#include <emissivemap_fragment>').replace('#include <opaque_fragment>', surfaceLightGLSL({
        shore: stream || riverBanks || moat, gain: 0.72, refl: sea ? 0.8 : 1.0, cap: true, glint: paddy ? 0.15 : 0.25, muddy, alpha: sukashi,
      }) + '\n#include <opaque_fragment>');
      // 戦ごとの川の手直し（上塗りの道と同じ口）。戦の支度は写しを作る前の元の材質に置くことが多く、写し（clone）では関数が落ちるので元からも読む（11/19 杭瀬川）
      const surfacePatch = mat.userData.surfacePatch || base.userData.surfacePatch;
      if (surfacePatch) sh.fragmentShader = surfacePatch(sh.fragmentShader);
      if (V2MIZU) { sh.fragmentShader = v2Water(sh.fragmentShader, grid); if (grid) v2Uni(sh, world); }
      sh.fragmentShader = k2Mizu(sh.fragmentShader);
    };
    ownCompile = mat.onBeforeCompile;   // 12/26 perf22：上の pureKey の見張り（この後に包まれたら川ごとの鍵へ戻す）
    mesh.material = mat; mesh.receiveShadow = true;
  });
  addWaterBanks(world);
}

// 細い川の両岸へ少数だけ足す。石は一回の描画、形と材質は共有。岸の濡れた土の帯も一回の描画。
function addWaterBanks(world) {
  const banks = [];
  const wetPos = [], wetCol = [], wetIdx = [];
  for (const st of world.def.streams || []) {
    if (!st.mesh?.geometry.attributes.waterFlow || st.mesh.userData?.waterSurfaceReady) continue;
    if (st.pts && st.w) addWetBank(world, st, wetPos, wetCol, wetIdx);
    if (st.w > 12) continue;
    const p = st.mesh.geometry.attributes.position;
    const cols = st.mesh.geometry.userData.waterCross?.length || 2;
    const rows = Math.floor(p.count / cols);
    const step = Math.max(1, Math.ceil(rows / 48));
    for (let row = 0; row < rows && banks.length < 64; row += step) {
      const a = row * cols, b = a + cols - 1;
      const dx = p.getX(a) - p.getX(b), dz = p.getZ(a) - p.getZ(b), len = Math.hypot(dx, dz) || 1;
      for (const side of [1, -1]) {
        const i = side > 0 ? a : b;
        const x = p.getX(i) + st.mesh.position.x + dx / len * side * 0.65;
        const z = p.getZ(i) + st.mesh.position.z + dz / len * side * 0.65;
        if (Math.abs(x) > world.half - 2 || Math.abs(z) > world.half - 2 || world.waterDepthAt(x, z) > 0.15) continue;
        banks.push([x, world.heightAt(x, z), z]);
      }
    }
  }
  if (wetIdx.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(wetPos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(wetCol, 4));
    g.setIndex(wetIdx); g.computeVertexNormals();
    const wet = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    wet.receiveShadow = true; wet.renderOrder = 1; wet.name = 'wetBank';
    if (K1377B) viewCull(wet, 64, world.scene);   // K1377：画面の外と霧の先の岸は送らない（地面と同じ升分け）
    world.scene.add(wet);
  }
  if (!banks.length) return;
  // 11/19 クラウド19（杭瀬川の昼の岸：十二面の角ばった黒い塊が岸に一列に並び、焦げた炭の欠片に見えた）：
  //   面の数は同じまま頂点を合わせて丸い陰に、川原の灰茶の明るさへ、石ごとに色をずらし、半ば土に埋める。
  //   戦ごとに外す目印の色（0x68695b・野田福島）は材質に残し、石の色は一つずつの色で付ける。
  const stoneSrc = new THREE.DodecahedronGeometry(1, 0); stoneSrc.deleteAttribute('normal'); stoneSrc.deleteAttribute('uv');
  let stoneGeo = mergeVertices(stoneSrc); stoneGeo.computeVertexNormals(); stoneSrc.dispose();
  // 間近で漆喰の玉に見えないよう、頂点ごとに苔と水垢の濃淡（面の数は同じ）。
  { const sp = stoneGeo.attributes.position, sc = new Float32Array(sp.count * 3);
    for (let i = 0; i < sp.count; i++) { const y = sp.getY(i), k = 0.72 + 0.22 * Math.sin(sp.getX(i) * 5.3 + sp.getZ(i) * 3.1) + 0.12 * y, moss = Math.max(0, y) * 0.18;
      sc[i * 3] = k * (1 - moss); sc[i * 3 + 1] = k; sc[i * 3 + 2] = k * (1 - moss * 1.4); }
    stoneGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3)); }
  // 1/2 クラウド T2（docs/specs/k2_kishi_0102.md・?k2kishi=0 で前・既定は入）：岸の石が模様の無い黄緑の塊（上田）。山の岩と同じ割れ面と濃淡の形（rockShape）にし、色を灰へ。束は一つのまま
  //   形の名は残す（杭瀬川・野田福島がこの名と材質の色で岸石を探して外す）。岩の当たりの印（userData.rock）は付けない
  if (K2KISHI) {
    stoneGeo.dispose(); stoneGeo = rockShape(1, true, 1); stoneGeo.type = 'DodecahedronGeometry'; delete stoneGeo.userData.rock;
    const c = stoneGeo.attributes.color; for (let i = 0; i < c.array.length; i++) c.array[i] *= 7;   // 岩の頂点の色（0x67645e の暗い灰）を、下の色掛けの前提（一前後）へ
  }
  const stones = new THREE.InstancedMesh(stoneGeo, new THREE.MeshLambertMaterial({ color: 0x68695b, vertexColors: true, ...(K2KISHI ? { map: stoneTex() } : {}) }), banks.length);
  const pose = new THREE.Object3D(), tint = new THREE.Color();
  for (let i = 0; i < banks.length; i++) {
    const [x, y, z] = banks[i], size = 0.25 + (Math.sin(i * 7.1) + 1) * 0.14, v = Math.sin(i * 3.7) * 0.5 + 0.5;
    pose.position.set(x, y + size * 0.05, z); pose.rotation.set(Math.sin(i * 1.3) * 0.25, i * 2.4, Math.cos(i * 1.9) * 0.2); pose.scale.set(size * 1.3, size * 0.5, size);
    pose.updateMatrix(); stones.setMatrixAt(i, pose.matrix);
    if (K2KISHI) stones.setColorAt(i, tint.setRGB(12 + v * 4, 12.8 + v * 4.3, 20 + v * 6.7)); else
    stones.setColorAt(i, tint.setRGB(2.05 + v * 0.5, 2.0 + v * 0.45, 1.8 + v * 0.4));   // 材質の暗い灰に掛けて、川原の乾いた灰茶（0x9a9384 前後）
  }
  stones.castShadow = stones.receiveShadow = true;
  world.scene.add(stones);   // 10/24：草は作らない
}

// 水際から外へ二歩ほど、濡れて暗い土の帯。水の中の部分は水面に隠れる。縁は揺らして直線にしない。
function addWetBank(world, st, pos, col, idx) {
  // 携帯は前のまま。パソコンは低い目線でも見える幅と濃さに（頂点の数は同じ。10/31）。
  const pts = st.pts, offs = [0.7, 1.0, 1.0, 1.0], alpha = MEM_TIGHT ? [0.62, 0.55, 0.3, 0] : [0.7, 0.62, 0.36, 0];
  const add = MEM_TIGHT ? [0, 0.25, 1.1, 2.4] : [0, 0.3, 1.4, 3.0];
  for (const side of [1, -1]) {
    let n = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az); if (L < 0.001) continue;
      const nx = -(bz - az) / L, nz = (bx - ax) / L, steps = Math.ceil(L / 2.5);
      for (let k = n ? 1 : 0; k <= steps; k++) {
        const t = k / steps, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        const wob = Math.sin(x * 0.37 + z * 0.21) * 0.45 + Math.sin(x * 0.11 - z * 0.53) * 0.35;
        const base = pos.length / 3;
        for (let c = 0; c < 4; c++) {
          const d = (st.wAt ? st.wAt(x, z) : st.w) * offs[c] + add[c] * (1 + wob * (c > 1 ? 0.6 : 0.2));
          const px = x + nx * d * side, pz = z + nz * d * side;
          pos.push(px, world.heightAt(px, pz) + 0.04, pz);
          col.push(0.2, 0.17, 0.12, alpha[c] * (c ? 0.85 + wob * 0.15 : 1));
        }
        if (n > 0) for (let c = 0; c < 3; c++) {
          const a = base - 4 + c, b = base + c;
          if (side > 0) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b);
        }
        n++;
      }
    }
  }
}

// 川を出た後も濡れた衣がゆっくり乾く。材質は三段階を兵どうしで共有する。
const materials = new WeakMap();
const batchKeys = new WeakMap();

// 元の材質への参照は JSON 化しない。複製後にも本物の材質を引き継ぐ。
const CW_DEF = typeof location === 'undefined' || !/[?&]k1219cw=0(&|$)/.test(location.search);
export function cloneWaterMaterial(base) {
  if (!base?.isMaterial || typeof base.clone !== 'function') return base;
  const mat = base.clone();
  // 12/19 08 UTC クラウドせ（重さ全戦共通）：three の写しは defines（兵の UNIT_HQ・VAT_BODY など）を写さない。ここで写す側（近い旗・薄れた槍・倒れた兵・
  //   本人の透かし・乾く間の薄れ）はみな元の onBeforeCompile をそのまま使う同じ描き方のつもりなので、defines だけ落ちると別の描き方（細部の無い兵）を戦の中で組んでいた。
  //   waterMaterial と同じく元の defines を持たせる（?k1219cw=0 で前）
  if (CW_DEF && base.defines && !base.isShaderMaterial) mat.defines = base.defines;
  const source = base.userData?.waterSource;
  if (source) Object.defineProperty(mat.userData, 'waterSource', { value: source, configurable: true });
  return mat;
}

export function refreshWaterMaterials(base) {
  const levels = materials.get(base);
  if (levels) for (const mat of levels) if (mat) mat.needsUpdate = true;
}

// 11/22 K564：元の材質を返す時に、川の深さごとの写しも返す（写しは元と同じ鍵の program を使うので、写しが残ると program も残る）
export function disposeWaterMaterials(base) {
  const levels = materials.get(base);
  if (!levels) return;
  for (const mat of levels) if (mat) mat.dispose();
  materials.delete(base);
}

export function waterMaterial(base, level) {
  if (!level || !base?.isMaterial || typeof base.clone !== 'function') return base;
  let levels = materials.get(base);
  if (!levels) { levels = []; materials.set(base, levels); }
  if (levels[level]) return levels[level];
  const mat = base.clone();
  mat.defines = base.defines;
  Object.defineProperty(mat.userData, 'waterSource', { value: base, configurable: true });
  mat.userData.waterLevel = level;
  // 濡れの段は uWet の値だけで、絵の仕組み（シェーダ）の中身は元と同じ。元と同じ鍵にして、川へ入るたびに新しく作らない（戦の途中で一つ作ると数十 ms 固まる）
  mat.customProgramCacheKey = () => base.customProgramCacheKey();
  mat.onBeforeCompile = (sh, renderer) => {
    base.onBeforeCompile(sh, renderer);
    if (sh.uniforms.uWet) {
      const rain = sh.uniforms.uWet;
      sh.uniforms.uWet = { get value() { return Math.max(rain.value, level * 0.3); } };
    }
  };
  levels[level] = mat;
  return mat;
}

export function waterBatchKey(geo, mat) {
  if (!mat?.isMaterial || !mat.userData?.waterLevel || !geo || typeof geo !== 'object') return geo;
  let keys = batchKeys.get(mat);
  if (!keys) { keys = new WeakMap(); batchKeys.set(mat, keys); }
  let key = keys.get(geo);
  if (!key) { key = {}; keys.set(geo, key); }
  return key;
}

// 12/15 クラウドか（Opus・重さ・全戦共通・根白坂 s06 の割り当ての標本で見つけた）：兵ごと毎コマ u.waterBodyT・u.waterBodyElapsed の小数を引き足しして書き、
//   書く・引く度に数の箱を作っていた（この関数と前の prepareWaterSurface で 60秒 約40MB）。毎コマの見張りを整数（軍のコマの番号と兵の番号）だけにし、
//   兵ごとに二十コマに一度だけ軍の時計（army.time）で経た時を出して濡れ・乾きを調べる（乾きの速さは同じ・?k1215wb=0 で前）
const K1215WB = !(typeof location !== 'undefined' && /[?&]k1215wb=0/.test(location.search));
export function updateWaterBody(u, world, dt, army) {
  if (K1215WB && army) {
    if (((army.frameNo | 0) + (u.id | 0)) % 20 !== 0 && u.waterBodyLast !== undefined) return;
    if (u.waterBodyLast === undefined) { u.waterBodyLast = army.time; return; }
    if (!u.mesh) return;
    prepareWaterSurface(world);
    const now = army.time, el = now - u.waterBodyLast;
    u.waterBodyLast = now;
    return waterBodyApply(u, world, el);
  }
  prepareWaterSurface(world);
  // 援軍も含め十組へ散らす。全兵の水深・地面・濡れた材質を半秒ごとに一斉に調べない。
  // 初回と遅いコマも実際の経過だけ乾かし、次回までの端数を保つ。
  if (u.waterBodyT == null) u.waterBodyT = ((u.id % 10 + 10) % 10 + 1) * 0.05;
  u.waterBodyT -= dt;
  u.waterBodyElapsed = (u.waterBodyElapsed || 0) + dt;
  if (u.waterBodyT > 1e-9 || !u.mesh) return;
  const elapsed = u.waterBodyElapsed;
  u.waterBodyElapsed = 0;
  u.waterBodyT = 0.5 - Math.max(0, -u.waterBodyT) % 0.5;
  return waterBodyApply(u, world, elapsed);
}
function waterBodyApply(u, world, elapsed) {
  // 屋内・橋・櫓の床の上は、下を流れる川で濡らさない。
  const water = u.naka ? 0 : world.waterDepthAt(u.pos.x, u.pos.z);
  const depth = water > 0.02 ? Math.max(0, world.heightAt(u.pos.x, u.pos.z) + water - u.pos.y) : 0;
  const soaking = u.mounted ? Math.max(0, depth - 0.5) : depth;
  u.waterBody = Math.max(Math.min(0.9, soaking * 1.6), (u.waterBody || 0) - elapsed * 0.008);
  const level = Math.min(3, Math.ceil(u.waterBody / 0.3));
  if (level === (u.waterBodyLevel || 0)) return;
  u.waterBodyLevel = level;
  u.mesh.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.material) return;
    // 複数の材質を持つ具足も濡らす。配列は濡れの段が変わる時だけ作る。
    const wet = (mat) => {
      if (!mat) return mat;
      const base = mat.userData?.waterSource || mat;
      // 影・火縄の火・旗の透け具合は変えない。
      return base.isMeshBasicMaterial || base.isShaderMaterial ? base : waterMaterial(base, level);
    };
    if (Array.isArray(mesh.material)) mesh.material = mesh.material.map(wet);
    else mesh.material = wet(mesh.material);
  });
}
