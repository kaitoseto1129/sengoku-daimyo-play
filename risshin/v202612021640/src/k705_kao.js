// K705 見た目（yuusen 1段「武将と侍の顔と兜」・窓口 11/27〜28 の見立て）
//   ① 笠の影で顔が消える：陣笠・兜のつばの影の中では、顔の升が地面の色と同じ暗さに沈み、目鼻が無い黒い面に見えた。
//      本物は地面と胸の照り返しで、影の中でも顔の目鼻が見える。顔の升（と目の升）だけ、出る光に下限を付ける
//      （日向の顔は今のまま明るくならない。影の中だけ持ち上がる）。
//   ② 子どもの無表情：名の無い足軽・侍は皆同じ MakeHuman の若い白い顔（口が少し開き、眉が薄く、皺が無い）。
//      外で戦う男の顔へ：日焼けと赤らみ・太く寄せた眉（眉間の縦皺）・結んだ口・小鼻からの溝・目の下の影・剃り跡、
//      口髭は人により。人ごとに六つの型で散らす（材質は型ごとに一つ。描き方＝プログラムは一つのまま）。
//   ③ 口が開いて歯が見える（泣き顔・叫び顔に見えた）：肌の絵の口を結ぶ（武将も）。
//   ?kao=0 で前のまま（前後の写真用）
//   場所は体の形の頭（骨 Head の重み）の点から測った鼻・口・顎の高さで決める（k718_face.js と同じ測り方）
import * as THREE from 'three';

export const KAO_ON = typeof location === 'undefined' || !/[?&]kao=0/.test(location.search);
const LMS = new WeakMap();
// 頭の目印（体の形の座標）：鼻の先・顎の先・口の高さ。位置の属性ごとに一度だけ測る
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
        for (let i = 0; i < pts.length; i += 3) { pts[i + 2] *= F; if (!nose || pts[i + 2] > nose.z) nose = { x: pts[i], y: pts[i + 1], z: pts[i + 2] }; }
        for (let i = 0; i < pts.length; i += 3) { const x = pts[i], y = pts[i + 1], z = pts[i + 2]; if (Math.abs(x - nose.x) < 0.025 && z > nose.z - 0.05 && y < nose.y && (!chin || y < chin.y)) chin = { x, y, z }; }
        if (chin) LM = { nose: new THREE.Vector3(nose.x, nose.y, nose.z), chinY: chin.y, chinZ: chin.z, mouthY: chin.y + (nose.y - chin.y) * 0.5, F };
      }
    }
  } catch (e) { LM = null; }
  LMS.set(P, LM);
  return LM;
}

// 六つの顔の型（名の無い兵）：肌（日焼けの濃さ・赤らみ）・眉（太さ・寄せ）・口髭・剃り跡・皺の深さ
const TYPES = [
  { skin: [0.86, 0.74, 0.60], brow: 1.25, knit: 0.9, mus: 0.0, stub: 0.9, age: 0.55 },
  { skin: [0.80, 0.66, 0.52], brow: 1.4, knit: 1.0, mus: 0.9, stub: 1.0, age: 0.75 },
  { skin: [0.90, 0.76, 0.62], brow: 1.1, knit: 0.7, mus: 0.0, stub: 0.6, age: 0.4 },
  { skin: [0.76, 0.62, 0.49], brow: 1.35, knit: 1.0, mus: 0.75, stub: 1.1, age: 0.95 },
  { skin: [0.84, 0.70, 0.56], brow: 1.2, knit: 0.85, mus: 0.0, stub: 1.2, age: 0.65 },
  { skin: [0.82, 0.69, 0.57], brow: 1.3, knit: 0.95, mus: 0.55, stub: 0.8, age: 0.85 },
];
// 影の中の顔に足す照り返し（間接光の何倍を足すか）。直の光の当たる顔には比べて小さい
const FLOOR = 1.1;

const MATS = new Map();
// mesh：K697（足軽・侍）か K705（名のある武将）の体。vi：人ごとの型（名の無い兵は u.id）。expr=false は①だけ（武将は k718 の顔のまま）
export function kaoWrap(mesh, vi = 0, expr = true) {
  if (!KAO_ON || !mesh || !mesh.material || !mesh.skeleton) return false;
  const lm = landmarks(mesh);
  if (expr && !lm) expr = false;
  const ti = ((vi | 0) % TYPES.length + TYPES.length) % TYPES.length;
  const base = mesh.material, key = base.uuid + '|' + (expr ? ti : 'f');
  let m = MATS.get(key);
  if (!m) {
    const T = TYPES[ti];
    const U = {
      uKaoFloor: { value: FLOOR },
      uKaoNose: { value: lm ? lm.nose : new THREE.Vector3() }, uKaoMouth: { value: new THREE.Vector3(lm ? lm.chinY : 0, lm ? lm.mouthY : 0, lm ? lm.chinZ : 0) }, uKaoF: { value: lm ? lm.F : 1 },
      uKaoSkin: { value: new THREE.Vector3(...T.skin) },
      uKaoT: { value: new THREE.Vector4(T.brow, T.knit, T.mus, T.stub) }, uKaoAge: { value: T.age },
    };
    m = base.clone();
    m.userData = { ...base.userData, kaoU: U };
    const pre = base.onBeforeCompile, preKey = base.customProgramCacheKey ? base.customProgramCacheKey() : '';
    m.onBeforeCompile = (sh, r) => {
      if (pre) pre.call(base, sh, r);
      Object.assign(sh.uniforms, U);
      sh.fragmentShader = 'uniform float uKaoFloor;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      // ① 影の中の顔：顔の升 (0,0)〜(1,1) と目の升 (3,0) に、地面と胸の照り返し（空の明かり＝間接光の割合）を足す。
      //    夜や曇りは暗いまま（空の明かりに比例）、つばの影の中で直の光を失った顔だけが目立って持ち上がる
      { vec2 kq = floor(vMapUv * 4.0);
        if (kq.x < 2.0 && kq.y < 2.0 || kq.x == 3.0 && kq.y == 0.0) outgoingLight += reflectedLight.indirectDiffuse * uKaoFloor; }
      #include <opaque_fragment>`);
      // ③ 口を結ぶ（武将も）：MakeHuman の肌の絵は口が開いて歯が見える（升の u 0.367〜0.41・v 0.241〜0.268）。
      //    開いた所を下の顎の肌から作った唇の色で埋め、合わせ目に細い影（口の端は少し下がる）。三つの体（足軽・侍・武将）は同じ肌の絵
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      ${expr ? '' : 'if (vMapUv.x < 0.5 && vMapUv.y < 0.5) diffuseColor.rgb *= vec3(0.62, 0.47, 0.35);   // K744（12/2）：武将の顔も日に焼けた肌へ（白い人形の顔に見えた）'}
      { vec2 mq = (vMapUv - vec2(0.3885, 0.2545)) / vec2(0.022, 0.0145); float mr = length(mq);
        if (mr < 1.0) {
          vec3 sk = texture2D(map, vec2(0.427, vMapUv.y)).rgb;
          sk *= ${expr ? '(uKaoSkin * vec3(0.8, 0.66, 0.53))' : 'vec3(0.62, 0.47, 0.35)'};   // K744（12/2）：唇を作る元の肌も顔と同じ日焼けに（焼けた顔に白い口が開いたように見えた）
          vec3 lipC = sk * vec3(0.86, 0.66, 0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, lipC, smoothstep(1.0, 0.62, mr));
          float dv = (vMapUv.y - 0.2545) / 0.0135;
          float su = 0.3868 + 0.0045 * dv * dv;
          float seam = smoothstep(1.0, 0.7, abs(dv)) * smoothstep(0.0013, 0.0003, abs(vMapUv.x - su));
          float up = step(abs(dv), 1.0) * smoothstep(0.006, 0.0, su - vMapUv.x) * step(vMapUv.x, su);
          diffuseColor.rgb *= 1.0 - up * 0.06;
          diffuseColor.rgb = mix(diffuseColor.rgb, sk * vec3(0.42, 0.26, 0.22), seam * 0.75);
        } }`);
      if (!lm) return;
      sh.vertexShader = 'varying vec3 vKaoP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vKaoP = position;');
      sh.fragmentShader = 'varying vec3 vKaoP; uniform vec3 uKaoNose, uKaoMouth, uKaoSkin; uniform vec4 uKaoT; uniform float uKaoAge, uKaoF;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      // ③ の続き：唇の間から見える口の中（歯・舌・喉の面＝唇より奥）を、閉じた唇の色に塗る（開いた口の黒い穴が無くなる）
      { vec3 q = vec3(vKaoP.xy, vKaoP.z * uKaoF);
        if (abs(q.x - uKaoNose.x) < 0.03 && abs(q.y - uKaoMouth.y) < 0.014 && q.z < uKaoNose.z - 0.045 && q.z > uKaoNose.z - 0.16) {
          vec3 sk = texture2D(map, vec2(0.427, 0.2545)).rgb;
          diffuseColor.rgb = sk * ${expr ? '(uKaoSkin * vec3(0.8, 0.66, 0.53))' : 'vec3(0.62, 0.47, 0.35)'} * vec3(0.8, 0.6, 0.54);   // K744（12/2）：赤い口の中が舌を出したように見えた。唇の合わせ目の暗い肌色へ
        } }`);
      if (!expr) return;
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (vMapUv.x < 0.5 && vMapUv.y < 0.5) {
        // ② 日焼けと赤らみ（顔の升の肌だけ・首と耳も同じ升）
        diffuseColor.rgb *= uKaoSkin * vec3(0.8, 0.66, 0.53);   // K744（12/2）：1.18 倍は昼の光で白塗りに、0.94 倍でも青白く見えた。日に焼けた茶へ
        vec3 p = vec3(vKaoP.xy, vKaoP.z * uKaoF);
        if (p.z > uKaoNose.z - 0.08 && p.y > uKaoMouth.x - 0.025 && p.y < uKaoNose.y + 0.08) {
          float dx = abs(p.x - uKaoNose.x), my = uKaoMouth.y, ch = uKaoMouth.x;
          vec2 hp = vec2(p.x * 900.0, p.y * 260.0 + p.z * 300.0);
          float n = fract(sin(dot(floor(hp), vec2(12.9898, 78.233))) * 43758.5453);
          vec3 hairC = vec3(0.012, 0.010, 0.009);
          float a = uKaoAge;
          // 頬の赤らみ（日に焼けた頬骨の上）
          float cheek = smoothstep(0.03, 0.0, length(vec2(dx - 0.034, (p.y - (uKaoNose.y - 0.004)) * 1.3)));
          diffuseColor.rgb *= mix(vec3(1.0), vec3(1.07, 0.9, 0.84), cheek * 0.8);
          // 剃り跡：鼻の下から顎まで（唇は外す）
          float lip = step(dx, 0.024) * step(abs(p.y - my), 0.008);
          float below = smoothstep(uKaoNose.y - 0.004, uKaoNose.y - 0.03, p.y);
          float jaw = below * smoothstep(0.07, 0.04, dx) * smoothstep(uKaoNose.z - 0.075, uKaoNose.z - 0.055, p.z) * (1.0 - lip);
          diffuseColor.rgb *= 1.0 - uKaoT.w * 0.2 * jaw;
          // 口髭（型により）
          float tm = dx / 0.03;
          float yc = my + 0.0105 - 0.006 * tm * tm;
          float mus = step(tm, 1.0) * smoothstep(0.008, 0.0035, abs(p.y - yc)) * step(0.004, dx + 0.004);
          diffuseColor.rgb = mix(diffuseColor.rgb, hairC * (0.7 + 0.6 * n), clamp(mus * uKaoT.z * (0.8 + 0.5 * n), 0.0, 1.0));
          // 小鼻から口の端への溝・目の下の影
          float s = clamp((uKaoNose.y - 0.006 - p.y) / max(uKaoNose.y - my, 0.01), 0.0, 1.2);
          float fold = smoothstep(0.003, 0.0, abs(dx - (0.021 + 0.013 * s))) * step(p.y, uKaoNose.y - 0.004) * step(my - 0.008, p.y);
          float eye = smoothstep(0.0035, 0.0, abs(p.y - (uKaoNose.y + 0.017 - 0.004 * smoothstep(0.012, 0.04, dx)))) * smoothstep(0.012, 0.02, dx) * smoothstep(0.045, 0.035, dx);
          diffuseColor.rgb *= 1.0 - fold * (0.22 + 0.2 * a) - eye * (0.14 + 0.14 * a);
          // 眉：太く、眉頭を下げて寄せる（険しい顔）。眉の下の窪みに影、眉間に縦の皺
          float by = uKaoNose.y + 0.046 - uKaoT.y * 0.16 * max(0.03 - dx, 0.0) + 0.05 * (dx - 0.025) * 0.3;
          float bw = smoothstep(0.0042 * uKaoT.x, 0.0018 * uKaoT.x, abs(p.y - by)) * smoothstep(0.005, 0.009, dx) * smoothstep(0.052, 0.043, dx);
          float socket = smoothstep(0.012, 0.0, abs(p.y - (by - 0.011))) * smoothstep(0.008, 0.014, dx) * smoothstep(0.046, 0.036, dx);
          float glab = smoothstep(0.0022, 0.0006, abs(dx - 0.004)) * smoothstep(0.016, 0.0, abs(p.y - (by - 0.002))) * uKaoT.y;
          diffuseColor.rgb *= 1.0 - socket * 0.22 - glab * 0.3;
          diffuseColor.rgb = mix(diffuseColor.rgb, hairC * (0.8 + 0.4 * n), clamp(bw * (0.6 + 0.35 * n), 0.0, 0.92));
        }
      }`);
    };
    m.customProgramCacheKey = () => preKey + '|kao' + (expr ? 1 : 0);
    MATS.set(key, m);
  }
  mesh.material = m;
  mesh.userData.kao = expr ? ti : 'f';
  return true;
}
