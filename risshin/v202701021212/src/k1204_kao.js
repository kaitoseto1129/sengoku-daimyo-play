// 1.11 見た目「平たい顔」（kaito 12/04・K156 の続き・Fable 係 F14）：武将（kacchu7 の武将の形＝kacchu2_busho）の顔。
//   直す前（docs/status/k1204_kao/busho_kao_mae.jpg）：眉が無い・目が黒い穴（目の升の陰の絵が真っ黒で、空の明かりを受けない）・
//   白い坊主頭が兜の横から卵のように出る・肌が白く一色で、鼻・頬・目のくぼみの陰が無い＝板に描いた人形の顔に見えた。
//   形（MakeHuman の頭）はそのまま、描き方だけで立体に：
//   ① 日に焼けた肌 ② 眉（毛の筋）③ 目のくぼみ・鼻筋の脇・小鼻の下・下唇の下・頬骨の下・顎の下の陰（下を向いた面は暗く）
//   ④ 目：白目・茶の瞳・黒目・光の点（影の中でも空の明かりで読める）⑤ 鬢と後ろ頭の髪（耳は肌のまま）・眉庇の下の額の陰（兜と頭の継ぎ目を消す）
//   ⑥ 剃り跡と、人により口髭・顎鬚（具足の色の組ごとに決める）。手も同じ日焼けに。
//   場所は形の座標（骨の前の立ち姿・顔の前は −z）で測った数（tools の測り：鼻の先 y1.803 z-0.199・顎 y1.709・目 x±0.037 y1.846・耳 x±0.10）。
//   絵の升は kacchu2_busho_col の顔の島（u 0.336〜0.652・v 0.357〜0.612）と目の島（u 0.155〜0.23・v 0.025〜0.046）。
//   ?kao1204=0 で前のまま（前後の写真用）
import { F95ERI } from './f95_hero.js';
import * as THREE from 'three';
import { F78U, f78Decl, f78Sun } from './f78_kao.js';
export const KAO1204 = typeof location === 'undefined' || !/[?&]kao1204=0(&|$)/.test(location.search);

// 具足の色の組から、髭の型を決める（同じ組の人は同じ髭。組は武将ごとにほぼ違う）
export function kaoHair(key) {
  let h = 7; for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  const t = h % 5;   // 0 剃り跡だけ・1 口髭・2 口髭と顎鬚・3 顎鬚・4 濃い口髭と頬
  return [[0, 0, 0.9], [0.9, 0, 0.8], [0.85, 0.8, 0.7], [0.3, 0.9, 0.9], [1, 0.35, 1.2]][t].concat([0.92 + (h % 7) / 6 * 0.16]);
}

// 武将の形（kacchu2_busho）の数：鼻の先（前へ＋に直した z）・大きさ 1・前は −z・兜の下（額の陰と頭の上の髪）／顔の島・目の島・手の島
export function kaoBushoU(key, bd = null) {
  const hr = kaoHair(key);
  if (bd) { hr[0] = bd[0]; hr[1] = bd[1]; hr[2] = bd[2]; }   // 武将表の顔の髭（口髭・顎鬚・剃り跡）。無い人は具足の色の組から
  return { uF78: F78U, uKbHair: { value: new THREE.Vector4(hr[0], hr[1], hr[2], 1) }, uKbTan: { value: new THREE.Vector3(0.74 * hr[3], 0.585 * hr[3], 0.47 * hr[3]) },
    uKbN: { value: new THREE.Vector3(0, 1.803, 0.199) }, uKbS: { value: new THREE.Vector3(1, -1, 1) },
    uKbSkinR: { value: new THREE.Vector4(0.336, 0.357, 0.652, 0.612) }, uKbEyeR: { value: new THREE.Vector4(0.155, 0.025, 0.23, 0.046) }, uKbHandR: { value: new THREE.Vector4(0.588, 0.5, 0.79, 0.78) }, uKbCutR: { value: new THREE.Vector4(0, 0, 0, 0) } };
}
// k2Material の onBeforeCompile の最後に呼ぶ（uniforms は kaoBushoU を先に入れておく）
//   fill：兵の補光（units_model.js unitContour の uNearContour）がこの材質にある時。夜は空の明かりがほぼ無く、目がまた黒い穴になった（姉川の夜）ので、補光の分も目に残す
export function kaoBusho(sh, fill = false) {
  sh.vertexShader = 'varying vec3 vKbP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vKbP = position;');
  sh.fragmentShader = f78Decl(sh.fragmentShader) + `varying vec3 vKbP; uniform vec4 uKbHair, uKbSkinR, uKbEyeR, uKbHandR, uKbCutR; uniform vec3 uKbTan, uKbN, uKbS;
float kbH(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  bool kbSkin = false, kbEye = false, kbHead = false; float kbHairM = 0.0;
  {
    // 形の座標を、武将の形の頭の物差し（鼻の先 y1.803・前へ 0.199）へ直す（体の形が違っても同じ数で描く）。q.z：前へ＋
    vec2 uv = vMapUv; vec3 q = (vec3(vKbP.x, vKbP.y, vKbP.z * uKbS.y) - uKbN) / uKbS.x + vec3(0.0, 1.803, 0.199);
    kbHead = q.y > 1.6 && abs(q.x) < 0.125;
    // 小袖の男の髪の升の切れ端（月代の上の稲妻形の帯・耳の輪）は描かない。頭の上の髷だけ残す（髪は下で肌の上に描く）
    if (kbHead && uv.x > uKbCutR.x && uv.x < uKbCutR.z && uv.y > uKbCutR.y && uv.y < uKbCutR.w && !(abs(q.x) < 0.04 && q.y > 1.935)) discard;
    if (uKbHair.w > 1.5 && kbHead && uv.x > uKbCutR.x && uv.x < uKbCutR.z && uv.y > uKbCutR.y && uv.y < uKbCutR.w) diffuseColor.rgb = vec3(0.34, 0.32, 0.285) * (0.75 + 0.5 * kbH(floor(vec2(q.x * 900.0, q.z * 300.0))));   // 白髪の髷
    kbEye = kbHead && uv.x > uKbEyeR.x && uv.x < uKbEyeR.z && uv.y > uKbEyeR.y && uv.y < uKbEyeR.w;
    kbSkin = kbHead && !kbEye && uv.x > uKbSkinR.x && uv.x < uKbSkinR.z && uv.y > uKbSkinR.y && uv.y < uKbSkinR.w && diffuseColor.r > 0.03;
    bool kbHand = abs(q.x) > 0.74 && uv.x > uKbHandR.x && uv.x < uKbHandR.z && uv.y > uKbHandR.y && uv.y < uKbHandR.w && diffuseColor.r > diffuseColor.g * 1.3;
    vec3 tan1 = uKbTan;
    if (kbHand) diffuseColor.rgb *= tan1;
    if (kbSkin) {
      float dx = abs(q.x), y = q.y, f = q.z;
      vec3 c = diffuseColor.rgb * tan1;
      float n = kbH(floor(vec2(q.x * 1300.0, q.y * 380.0 + q.z * 420.0)));
      float n2 = kbH(floor(vec2(q.x * 520.0 + q.z * 300.0, q.y * 1500.0)));
      vec3 hairC = uKbHair.w > 1.5 ? vec3(0.34, 0.32, 0.285) : vec3(0.016, 0.013, 0.011);   // w 2＝白髪（K2013 静かな城下の老人。武将表の顔 face.shira）
      float face = smoothstep(0.085, 0.125, f);   // 顔の前の面
      // 頬の赤み（日に焼けた頬骨の上）と、額・鼻の頭の照り
      float cheek = smoothstep(0.034, 0.0, length(vec2(dx - 0.055, (y - 1.812) * 1.2))) * face;
      c *= mix(vec3(1.0), vec3(1.1, 0.9, 0.84), cheek * 0.7);
      // 目のくぼみ（眉の下から目の下まで・目頭は深く）
      float sock = smoothstep(1.0, 0.25, length(vec2((dx - 0.038) / 0.034, (y - 1.851) / 0.02)));
      float inner = smoothstep(0.014, 0.0, abs(dx - 0.017)) * smoothstep(0.022, 0.0, abs(y - 1.848));
      c *= 1.0 - sock * 0.3 - inner * 0.22;
      // 目の下のたるみの線
      float bag = smoothstep(0.0035, 0.0, abs(y - (1.829 - 0.006 * smoothstep(0.02, 0.06, dx) + 0.004 * smoothstep(0.03, 0.012, dx)))) * smoothstep(0.014, 0.024, dx) * smoothstep(0.064, 0.05, dx);
      c *= 1.0 - bag * 0.2;
      // 鼻筋の脇・小鼻の脇と下
      float nside = smoothstep(0.007, 0.0, abs(dx - 0.0165)) * smoothstep(1.795, 1.812, y) * smoothstep(1.86, 1.835, y);
      float wing = smoothstep(0.006, 0.0, abs(dx - 0.024)) * smoothstep(0.012, 0.0, abs(y - 1.797));
      float under = smoothstep(0.02, 0.008, dx) * smoothstep(0.0065, 0.0, abs(y - 1.7865)) * face;
      float nostril = smoothstep(0.006, 0.002, length(vec2(dx - 0.0095, (y - 1.789) * 1.6))) * face;
      c *= 1.0 - nside * 0.2 - wing * 0.26 - under * 0.3 - nostril * 0.45;
      // 小鼻から口の端への溝
      float s = clamp((1.796 - y) / 0.04, 0.0, 1.15);
      float fold = smoothstep(0.0042, 0.0, abs(dx - (0.027 + 0.014 * s))) * step(y, 1.797) * step(1.75, y);
      c *= 1.0 - fold * 0.26;
      // 口：結んだ唇の合わせ目・口の端・下唇の下の窪み
      float lipl = smoothstep(0.0022, 0.0004, abs(y - (1.7625 - 0.9 * dx * dx))) * smoothstep(0.033, 0.026, dx);
      float corner = smoothstep(0.007, 0.0, length(vec2(dx - 0.031, y - 1.7615)));
      float sublip = smoothstep(0.022, 0.006, dx) * smoothstep(0.007, 0.0, abs(y - 1.7425));
      c *= 1.0 - lipl * 0.5 - corner * 0.3 - sublip * 0.26;
      // 頬骨の下のこけ・こめかみ
      float hollow = smoothstep(1.0, 0.2, length(vec2((dx - 0.066) / 0.026, (y - 1.772) / 0.036))) * smoothstep(0.06, 0.1, f);
      float temple = smoothstep(0.03, 0.0, length(vec2(dx - 0.082, (y - 1.868) * 0.8))) * smoothstep(0.06, 0.1, f);
      c *= 1.0 - hollow * 0.2 - temple * 0.14;
      // 剃り跡（鼻の下・顎・頬の下）と髭
      float lip = step(dx, 0.03) * step(abs(y - 1.762), 0.0085);
      float below = smoothstep(1.796, 1.775, y);
      float jaw = below * smoothstep(0.1, 0.06, dx) * smoothstep(0.07, 0.11, f) * (1.0 - lip);
      c *= mix(vec3(1.0), vec3(0.8, 0.83, 0.88), clamp(uKbHair.z, 0.0, 1.3) * 0.5 * jaw);
      float tm = dx / 0.04;
      float yc = 1.7775 - 0.011 * tm * tm;
      float mus = step(tm, 1.0) * smoothstep(0.0085, 0.004, abs(y - yc)) * smoothstep(0.0015, 0.004, dx);
      float goat = smoothstep(0.024, 0.014, dx) * step(y, 1.748) * smoothstep(1.7, 1.712, y) * smoothstep(0.1, 0.13, f);
      float hair = max(mus * uKbHair.x, goat * uKbHair.y);
      c = mix(c, hairC * (0.7 + 0.6 * n), clamp(hair * (0.75 + 0.5 * n), 0.0, 1.0));
      // 眉：眉頭は低く太く、山を越えて眉尻へ細る。毛の筋
      float bt = clamp((dx - 0.012) / 0.058, 0.0, 1.0);
      float by = 1.8655 + 0.0075 * sin(bt * 2.6) - 0.004 * bt * bt;
      float bw = mix(0.0062, 0.0028, bt);
      float brow = smoothstep(bw, bw * 0.45, abs(y - by)) * smoothstep(0.009, 0.014, dx) * smoothstep(0.072, 0.064, dx) * face;
      float glab = smoothstep(0.0028, 0.0006, abs(dx - 0.0055)) * smoothstep(0.016, 0.0, abs(y - 1.868));
      c *= 1.0 - glab * 0.22;
      c = mix(c, hairC * (0.8 + 0.5 * n2), clamp(brow * (0.62 + 0.4 * n2), 0.0, 0.93));
      // 上のまぶたの際（睫の影）
      float lash = smoothstep(0.003, 0.0006, abs(y - (1.8535 - 6.0 * (dx - 0.037) * (dx - 0.037)))) * smoothstep(0.016, 0.021, dx) * smoothstep(0.058, 0.052, dx) * face;
      c *= 1.0 - lash * 0.55;
      // 顎の下と首：顎の影
      c *= 1.0 - 0.42 * smoothstep(1.722, 1.692, y) * smoothstep(0.2, 0.15, f) - 0.12 * smoothstep(1.7, 1.64, y);
      // 眉庇の下の額の陰（兜と頭の継ぎ目）。兜の無い人（uKbS.z 0＝月代・-1＝剃った頭）には付けない
      float helm = step(0.5, uKbS.z);
      c *= 1.0 - 0.72 * smoothstep(1.888, 1.92, y) * helm;
      // 髪：鬢（耳の前の揉み上げ）・耳の後ろ・後ろ頭・頭の上。耳（横へ出た所）は肌のまま
      float ear = smoothstep(0.088, 0.094, dx) * smoothstep(1.795, 1.805, y) * smoothstep(1.872, 1.862, y) * smoothstep(0.1, 0.085, f);
      float line = 0.098 + 0.018 * smoothstep(1.856, 1.878, y) - 0.07 * smoothstep(1.86, 1.80, y) + 0.034 * smoothstep(1.9, 1.93, y) * helm;   // 生え際（前へ＋）：こめかみ→揉み上げは後ろへ、額の上は前へ
      float hm = smoothstep(line + 0.008, line - 0.006, f) * smoothstep(1.775, 1.8, y + 0.03 * smoothstep(0.02, -0.06, f));
      hm = max(hm, smoothstep(1.925, 1.94, y) * helm);
      // 兜の無い人：月代（額から頭の上までは剃る。剃り跡の青み）。髪は鬢と後ろ頭、頭の後ろの上（髷の元）
      vec3 hd = normalize(q - vec3(0.0, 1.86, 0.07));
      float pate = (1.0 - helm) * smoothstep(0.42, 0.6, hd.y + 0.35 * hd.z);
      hm *= 1.0 - pate;
      c *= mix(vec3(1.0), vec3(0.8, 0.84, 0.9), pate * smoothstep(1.905, 1.93, y) * 0.55);
      hm *= (1.0 - ear) * step(-0.5, uKbS.z);
      kbHairM = max(hm, brow * 0.8);
      float strand = kbH(floor(vec2(atan(q.x, q.z + 0.07) * 260.0, q.y * 40.0)));
      c = mix(c, hairC * (0.75 + 0.9 * strand), hm * 0.96);
      diffuseColor.rgb = c;
    }
    // 口の中（唇の間から見える歯・舌の面）：結んだ唇の合わせ目の暗い肌色に（口が少し開いて黒い隙間に見えた）
    if (kbHead && !kbSkin && !kbEye && uKbEyeR.z > 0.0 && abs(q.x) < 0.04 && abs(q.y - 1.762) < 0.022 && q.z > 0.08) diffuseColor.rgb = vec3(0.3, 0.15, 0.12) * tan1;
    if (kbEye) {
      // 目：白目（縁は暗く）・茶の瞳・黒目。目玉の真ん中は x±0.037 y1.846
      vec2 e = vec2(abs(q.x) - 0.0362, q.y - 1.8462);
      float r = length(e);
      vec3 c = vec3(0.6, 0.56, 0.52) * (1.0 - 0.55 * smoothstep(0.008, 0.02, r));
      c = mix(c, vec3(0.085, 0.045, 0.024) * (0.75 + 0.5 * smoothstep(0.0095, 0.004, r)), smoothstep(0.0098, 0.0086, r));
      c = mix(c, vec3(0.012), smoothstep(0.0098, 0.0092, r) * smoothstep(0.0082, 0.0092, r) * 0.7);
      c = mix(c, vec3(0.006), smoothstep(0.0044, 0.0036, r));
      c *= 1.0 - 0.45 * smoothstep(0.001, 0.009, e.y);   // 上のまぶたの影
      c = mix(c, vec3(0.9), smoothstep(0.0019, 0.001, length(e - vec2(0.0028, 0.0034))));
      diffuseColor.rgb = c;
    }
  }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (kbSkin) {
    // 下を向いた面（眉の下・鼻の下・下唇の下・顎の下）は空の明かりが届かない：形の向きで陰を付ける
    vec3 kbUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    float kbD = dot(normal, kbUp);
    diffuseColor.rgb *= mix(0.6, 1.0, smoothstep(-0.8, 0.1, kbD)) * (1.0 + 0.07 * smoothstep(0.2, 0.9, kbD));
  }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  if (kbSkin) roughnessFactor = mix(0.56, 0.9, kbHairM);
  if (kbEye) roughnessFactor = 0.22;`).replace('#include <opaque_fragment>', `
  #if defined( RE_IndirectDiffuse )
  if (kbEye) outgoingLight = max(outgoingLight, diffuseColor.rgb * ((irradiance + iblIrradiance) * 0.2${fill ? ' + vec3(0.2) * clamp(uNearContour, 0.0, 1.0)' : ''}));   // 目の升は陰の絵が真っ黒：影の中でも空の明かりの分は見える
  #endif
  // 髪と眉は黒いまま：夜の兵の補光（暗い色を三倍まで持ち上げる・黒漆の縁の照り返し）が髪にも乗り、夜の武将が白髪に見えた。夜（補光の強さ 0.4〜0.85）だけ髪を暗く
${fill ? '  if (kbSkin && kbHairM > 0.0) outgoingLight *= 1.0 - 0.72 * kbHairM * smoothstep(0.4, 0.85, clamp(uNearContour, 0.0, 1.0));\n' : ''}${f78Sun('kbSkin && kbHairM < 0.5')}
  #include <opaque_fragment>`);
}

// 小袖姿の名のある男（K697 の体＝本能寺の信長・小姓・軍議の将）：顔の升は (0,0)〜(0.5,0.5)。目の升は元の絵のまま（瞳がある）。
//   直す前（docs/status/k1204_kao/kosode_kao_mae.jpg）：眉の無い白い卵の頭に、黒い紙を貼ったような髷の切れ端。
//   鼻の先・顎は形の頭（骨 Head の重み）の点から測る（k705_kao.js・k718_face.js と同じ測り方）
const LMS = new WeakMap(), ZMATS = new Map();
function landmarks(mesh) {
  const g = mesh.geometry, P = g.attributes.position;
  if (LMS.has(P)) return LMS.get(P);
  let LM = null;
  try {
    const UV = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
    const hi = mesh.skeleton.bones.findIndex((b) => /Head$/.test(b.name) && !/HeadTop/.test(b.name));
    if (hi >= 0 && UV && SI) {
      const pts = [];
      for (let i = 0; i < P.count; i++) {
        if (!(UV.getX(i) < 0.5 && UV.getY(i) < 0.5)) continue;
        let w = 0; for (let k = 0; k < 4; k++) if (SI.getComponent(i, k) === hi) w += SW.getComponent(i, k);
        if (w < 0.5) continue;
        pts.push(P.getX(i), P.getY(i), P.getZ(i));
      }
      if (pts.length) {
        let zl = 1e9, zh = -1e9; for (let i = 2; i < pts.length; i += 3) { zl = Math.min(zl, pts[i]); zh = Math.max(zh, pts[i]); }
        const wid = (f, z0) => { let a = 1e9, b = -1e9; for (let i = 0; i < pts.length; i += 3) if ((pts[i + 2] - z0) * f > -0.015) { a = Math.min(a, pts[i]); b = Math.max(b, pts[i]); } return b - a; };
        const F = wid(1, zh) < wid(-1, zl) ? 1 : -1;
        let nose = null, chin = null;
        for (let i = 0; i < pts.length; i += 3) { const z = pts[i + 2] * F; if (!nose || z > nose.z) nose = { x: pts[i], y: pts[i + 1], z }; }
        for (let i = 0; i < pts.length; i += 3) { const x = pts[i], y = pts[i + 1], z = pts[i + 2] * F; if (Math.abs(x - nose.x) < 0.025 && z > nose.z - 0.05 && y < nose.y && (!chin || y < chin.y)) chin = { x, y, z }; }
        if (chin && nose.y - chin.y > 0.02) LM = { nose, s: (nose.y - chin.y) / 0.094, F };
      }
    }
  } catch (e) { LM = null; }
  LMS.set(P, LM);
  return LM;
}
// mesh：K697Z の体（k705_kao.js kaoWrap(mesh, 0, false) で口を結び・日焼けにした後）。beard：{ mus, goat, stub }（無ければ剃り跡だけ）。bald：剃った頭（髪を描かない）
export function kaoZa(mesh, beard = null, bald = false) {
  if (!KAO1204 || !mesh || !mesh.material || !mesh.skeleton) return false;
  const lm = landmarks(mesh); if (!lm) return false;
  const B = beard || {}, base = mesh.material, key = [base.uuid, B.mus || 0, B.goat || 0, B.stub ?? 0.5, bald ? 1 : 0, B.shira ? 1 : 0].join('|');
  let m = ZMATS.get(key);
  if (!m) {
    const U = { uKbHair: { value: new THREE.Vector4(B.mus || 0, B.goat || 0, B.stub ?? 0.5, B.shira ? 2 : 1) }, uKbTan: { value: new THREE.Vector3(1, 1, 1) },
      uKbN: { value: new THREE.Vector3(lm.nose.x, lm.nose.y, lm.nose.z) }, uKbS: { value: new THREE.Vector3(lm.s, lm.F, bald ? -1 : 0) },
      uKbSkinR: { value: new THREE.Vector4(0, 0, 0.5, 0.5) }, uKbEyeR: { value: new THREE.Vector4(0, 0, 0, 0) }, uKbHandR: { value: new THREE.Vector4(0, 0, 0, 0) }, uKbCutR: { value: bald ? new THREE.Vector4(0, 0, 0, 0) : new THREE.Vector4(0.5, 0.75, 0.75, 1) } };
    m = base.clone();
    m.userData = { ...base.userData, kbU: U };
    const pre = base.onBeforeCompile, preKey = base.customProgramCacheKey ? base.customProgramCacheKey() : '';
    // ?f95eri=1（12/27 クラウド F95・本能寺の信長「衿もとの白い欠け」）：欠けは形の破れでなく、小袖の衿から覗く首と手の肌（体の肌の升 (2,0)）。顔の升だけ日焼けの掛け（k705_kao.js の ×(0.62, 0.47, 0.35)）が掛かり、
    //   首と手は元の白い肌の絵のままで、日焼けの顔の下に白い切れ端に見えた。体の肌の升にも顔と同じ掛けを掛ける（肌の色の画素だけ）。既定は切
    m.onBeforeCompile = (sh, r) => { if (pre) pre.call(base, sh, r); Object.assign(sh.uniforms, U); kaoBusho(sh);
      if (F95ERI) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', 'if (vMapUv.x >= 0.5 && vMapUv.x < 0.75 && vMapUv.y < 0.25 && diffuseColor.r > diffuseColor.g * 1.12) diffuseColor.rgb *= vec3(0.62, 0.47, 0.35);\n#include <alphatest_fragment>'); };
    m.customProgramCacheKey = () => preKey + '|kb1204' + (F95ERI ? '|f95eri' : '');
    ZMATS.set(key, m);
  }
  mesh.material = m;
  return true;
}
