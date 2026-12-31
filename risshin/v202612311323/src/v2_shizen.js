// 12/29 zenbu v2（文句表 1-2 の草木・地面＝K1756-23・-31）。共通の材質の字を直すだけ：面・絵の読み・描く回数は足さない。
// 地面（どの戦も同じ緑の星形と、同じ大きさの白い卵の石が一面に散り、同じ場所に見える）。?v2jimen=0 で前
//   根：①草の株は七つ山の花びら形（sin 7θ）が 1.1m の升に均しく一つずつ＝緑の星の判子 ②石は縁まで滑らかな楕円で大きさも揃い、升に均しく置く＝卵
//   直し：①株を長さの違う細い葉の束（真上から見た株）にし、斑の濃い所へ寄せる ②石は欠けた形・小さい物ほど多く・吹き寄せの斑へ
const ON = (k) => !new RegExp(`[?&]${k}=0(&|$)`).test(globalThis.location?.search || '');
const JIMEN = ON('v2jimen');
export function v2Ground(f) {
  if (!JIMEN) return f;
  const miss = [], r = (a, b) => { if (!f.includes(a)) { miss.push(a.slice(0, 40)); return; } f = f.replace(a, b); };
  r('float lsTden = uLsFeat.y * lsDryK * mix(0.5, 0.28, lsGreen) * (1.0 - lsFoot * 0.7);',
    'float lsTden = uLsFeat.y * lsDryK * mix(0.5, 0.28, lsGreen) * (1.0 - lsFoot * 0.7) * (0.08 + 1.5 * smoothstep(0.42, 0.8, lsM3 * 0.7 + lsM1 * 0.3));');
  r('float lsTr = mix(0.16, 0.34, lsTh.y);', 'float lsTr = mix(0.12, 0.44, lsTh.y * lsTh.y);');
  r('float lsTd = length(lsTo) / (lsTr * (1.0 + 0.22 * sin(lsTang * 7.0 + lsTh.z * 6.28) + 0.12 * sin(lsTang * 13.0 + lsTh.x * 6.28)));',
    `float lsTk = (lsTang + 3.14159) * (3.6 + floor(lsTh.z * 4.0)), lsTi = floor(lsTk);
          float lsTj = fract(sin(lsTi * 12.9898 + lsTh.x * 78.233) * 43758.5453);
          float lsTd = length(lsTo) / (lsTr * mix(0.32, 0.3 + 1.05 * lsTj, 1.0 - abs(fract(lsTk) * 2.0 - 1.0)));`);
  r('lsC = mix(lsC, lsTufC, lsTuf * 0.92);', 'lsC = mix(lsC, mix(lsC, lsTufC, 0.62) * (0.66 + 0.4 * lsTj), lsTuf * 0.55);');
  // 数 m の枯れ草・裸地の斑：縁が一本の線で切れ、絵の具の染みに見えた → 既に読んだ草と土の粒で縁を崩し、幅を広げる
  r('float lsE = mix(0.04, 0.13, smoothstep(5.0, 70.0, lsDist));', 'lsB += (lsDv.b * lsGreen + lsDv.g * (1.0 - lsGreen)) * 0.9 * (1.0 - smoothstep(20.0, 60.0, lsDist)); float lsE = mix(0.11, 0.15, smoothstep(5.0, 70.0, lsDist));');
  // 近くの小石（38cm の升）
  r('float lsPr = mix(0.08, 0.24, lsPh.z * lsPh.z);', 'float lsPr = mix(0.05, 0.25, lsPh.z * lsPh.z * lsPh.z);');
  r('float lsPd = length(lsPo * vec2(1.0, 1.55)) / lsPr;',
    'float lsPa2 = atan(lsPo.y, lsPo.x); float lsPd = length(lsPo * vec2(1.0, 1.2 + lsPh.x * 0.7)) / lsPr * (1.0 + 0.16 * sin(lsPa2 * 2.0 + lsPh.y * 40.0) + 0.11 * sin(lsPa2 * 5.0 + lsPh.x * 40.0));');
  // 玉石（0.42m と 1.3m の升）：縁の欠けを増やし、大きさをばらす
  r('float lsSr = mix(0.2, 0.36, lsSh.y) * (k == 0 ? 1.0 : 0.72);', 'float lsSr = mix(0.07, 0.36, lsSh.y * lsSh.y) * (k == 0 ? 1.0 : 0.72);');
  r('(lsVn(lsSe * 1.7 + lsSh.xy * 23.0) - 0.5) * 0.5)', '(lsVn(lsSe * 1.9 + lsSh.xy * 23.0) - 0.45) * 0.72)');
  r('float lsShd = (1.0 - smoothstep(0.85, 1.2, length(lsSe + lsSxr * 0.35)))', 'float lsShd = (1.0 - smoothstep(0.7, 1.35, length(lsSe + lsSxr * 0.35)))');
  // 重さ：色の変わらない所を計算しない（水が透けて下の地面を描く分の埋め合わせ。地面は画面の大半なので全戦で効く）
  //   石の無い升・一画素より細かい石／株の無い升／遠くで重みが 0 になる 7m・1.8m の揺らぎ（hash 四回ずつ）
  r('float lsOn2 = step(lsSh.x, lsDen);', 'float lsOn2 = step(lsSh.x, lsDen); if (lsOn2 * lsVis <= 0.0) { lsC = mix(lsC, LSF(uLsStoneC, 1.2), lsDen * (1.0 - lsVis) * 0.3); continue; }');
  r('vec2 lsTo = lsTf - (lsTh.yz - 0.5) * 0.36;', 'if (lsTon * lsTvis > 0.0) { vec2 lsTo = lsTf - (lsTh.yz - 0.5) * 0.36;');
  r('vec3 lsTb = mix(lsGrassC, uLsGrade.x', 'lsV2t = lsTuf; lsV2s = lsTsh; lsV2d = lsTd; lsV2o = lsTo / lsTr; lsV2j = lsTj; }\n          vec3 lsTb = mix(lsGrassC, uLsGrade.x');
  r('float lsTon = step(lsTh.x, lsTden);', 'float lsTon = step(lsTh.x, lsTden), lsV2t = 0.0, lsV2s = 0.0, lsV2d = 1.0, lsV2j = 0.0; vec2 lsV2o = vec2(0.0);');
  r('dot(lsTo / lsTr, lsSx)', 'dot(lsV2o, lsSx)'); r('(1.0 - lsTd) * 0.6 + lsTlit', '(1.0 - lsV2d) * 0.6 + lsTlit'); r('lsC *= 1.0 - lsTsh * 0.38;', 'lsC *= 1.0 - lsV2s * 0.38;');
  r('(0.66 + 0.4 * lsTj), lsTuf * 0.55)', '(0.66 + 0.4 * lsV2j), lsV2t * 0.55)');
  r('float lsVb = lsVn(vec2(lsVp.y, -lsVp.x) * 0.14 + 7.7) * (1.0 - smoothstep(0.3, 0.7, length(fwidth(lsVp * 0.14))));', 'float lsV2b = 1.0 - smoothstep(0.3, 0.7, length(fwidth(lsVp * 0.14))), lsVb = lsV2b > 0.0 ? lsVn(vec2(lsVp.y, -lsVp.x) * 0.14 + 7.7) * lsV2b : 0.0;');
  r('float lsVc = lsVn(lsVp * 0.55 + 1.9) * (1.0 - smoothstep(0.25, 0.6, length(fwidth(lsVp * 0.55))));', 'float lsV2c = 1.0 - smoothstep(0.25, 0.6, length(fwidth(lsVp * 0.55))), lsVc = lsV2c > 0.0 ? lsVn(lsVp * 0.55 + 1.9) * lsV2c : 0.0;');
  if (miss.length) globalThis.__v2GroundMiss = miss;
  return f;
}
// 杉（K1756-23）：幹を隠す暗い芯（錐）の裾が一本の線で切れた角ばった筒に見え、近づくと画素ごとの点描の網になる。
//   直し：裾と縁を枝葉の形の切れ込みで欠き、近くで消す時も葉の隙間の形で抜く（面・絵の読みは足さない）。?v2ha=0 で前（雑木の葉の大きさ・枝の向きも同じ旗）
export const V2HA = ON('v2ha');
export function v2CoreT(g) {   // 芯は絵を貼らないので、空いている uv.y に裾からの高さ（0〜1）を持たせる
  const p = g?.attributes.position, u = g?.attributes.uv;
  if (!u) return;
  g.computeBoundingBox();
  const lo = g.boundingBox.min.y, h = Math.max(0.01, g.boundingBox.max.y - lo);
  for (let i = 0; i < p.count; i++) u.setY(i, (p.getY(i) - lo) / h);
}
export function v2CoreCut(sh) {
  const A = 'if (vCoreNear <= 0.0 || fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= vCoreNear) discard;';
  if (!sh.fragmentShader.includes(A)) { globalThis.__v2CoreMiss = true; return; }
  sh.vertexShader = 'varying vec4 vV2C;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n    vV2C = vec4(position, uv.y);');
  sh.fragmentShader = 'varying vec4 vV2C;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
    float v2a = atan(vV2C.z, vV2C.x), v2y = vV2C.y;
    float v2n = 0.5 + 0.25 * sin(v2a * 9.0 + v2y * 2.3) + 0.25 * sin(v2a * 5.0 - v2y * 7.1 + sin(v2a * 14.0 + v2y * 11.0) * 1.3);
    if (v2n < 1.02 - smoothstep(0.0, 0.34, vV2C.w) * 0.80) discard;   // vV2C.w＝芯の裾 0 → 頂 1（v2CoreT が uv.y に書く）`).replace(A, 'if (v2n * 0.98 + 0.01 >= vCoreNear) discard;');
}
// 12/29 二回目（残りの三つ：杉と松の房・逆光の馬・杭瀬川の遠目の水）。?v2nokori=0 で前
export const V2N = typeof location === 'undefined' || !/[?&]v2nokori=0(&|$)/.test(location.search);
// 松の房：一本の枝の絵を房の板いっぱい（2〜3m）に引き伸ばし、針が指の太さに見えた → 縦横二つずつ並べ、針を半分に
export function v2Pine(after, map) {
  if (!V2HA || !V2N) return after;
  map.wrapS = map.wrapT = 1000;   // THREE.RepeatWrapping
  return (sh) => { after(sh); sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n    vMapUv *= 2.0;'); };
}
// 雑木の葉房：葉を半分の大きさに並べると板の四隅まで葉が埋まり、冠が尖った板の束に見える → 元の丸い房の輪郭（縁は不揃い）に抜く
export function v2LeafAfter(after, on) {
  if (!V2HA || !on) return after;
  return (sh) => {
    after(sh);
    sh.vertexShader = 'varying vec2 vV2U;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n    vV2U = uv;');
    sh.fragmentShader = 'varying vec2 vV2U;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', `if (vV2U.x >= 0.0) {
      vec2 v2d = vV2U - 0.5; float v2t = atan(v2d.y, v2d.x);
      diffuseColor.a *= 1.0 - smoothstep(0.36, 0.44, length(v2d) + 0.035 * sin(v2t * 5.0 + 1.0) + 0.025 * sin(v2t * 11.0));
      vec3 v2f = cross(dFdx(vViewPosition), dFdy(vViewPosition));   // 真横から見た板は尖った棒に見える → 薄く抜く
      diffuseColor.a *= smoothstep(0.06, 0.34, abs(dot(normalize(v2f), normalize(vViewPosition))));
    }
    #include <alphatest_fragment>`);
  };
}
