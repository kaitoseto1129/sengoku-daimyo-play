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
import { T2TE } from './t2te.js';
import * as THREE from 'three';
import { f78On, F78U, f78Decl, f78Sun, f78FaceH, F78BU, F78BDBG, F78BLV, F78AU, F78ALV } from './f78_kao.js';
export { setF78Kao } from './f78_kao.js';
import { K2 } from './kacchu2.js';
import { F76K } from './f76_kao.js';
import { F85K, F81K2 } from './f85_kao.js';
const F76KAO = typeof location !== 'undefined' && /[?&]f76kfrag=([a-z0-9,]*)/.test(location.search) && /^(1|.*\bkao\b.*)$/.test(location.search.match(/[?&]f76kfrag=([a-z0-9,]*)/)[1]);   // =1 で三つ全部・=k2,kao,kb で一つずつ（確かめ用）   // 12/25 F76（?f76kfrag=1・既定切・近寄りで画素が変わる所があったので ?f76frag から分けた）

// 1.11「平たい顔」（12/04 F13・K156 の続き）：足軽と名の無い兵の顔が板のように平たく人形に見えた。
//   訳①：kacchu7（12/03）の足軽は kaoWrap を通らず、白く若い MakeHuman の顔のまま（日焼け・眉・影の中の照り返しが無い）→ humans_runtime.js で通す
//   訳②：顔の升は影の中で一様な照り返しを足すだけで、面の向きによる陰が無い（笠の下は直の光が無いので、鼻も頬も同じ明るさの一枚板）
//   → 形は増やさず、顔の升だけ「面の向きの陰」（下を向く面＝眉の下・鼻の下・下唇の下・顎の裏は暗く、上を向く面＝鼻筋・頬骨・額は明るく、横へ回る面は少し落とす）と
//     「くぼみの陰」（目のくぼみ・鼻の脇・頬骨の下のこけ・鼻の下・下唇の下）を足す。?f13kao=0 で前のまま（前後の写真用）
export const KAO_FORM = typeof location === 'undefined' || !/[?&]f13kao=0/.test(location.search);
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
// 戦わない人の顔の型（JP106-10・k1272_tami.js の ?k0102tami=1 だけが使う）：女と子は髭も剃り跡も無く眉が細い。僧は剃り跡だけ
const SETS = {
  w: [
    { skin: [0.94, 0.82, 0.70], brow: 0.75, knit: 0.35, mus: 0.0, stub: 0.0, age: 0.15 },
    { skin: [0.86, 0.72, 0.59], brow: 0.9, knit: 0.5, mus: 0.0, stub: 0.0, age: 0.45 },
    { skin: [0.80, 0.66, 0.53], brow: 0.8, knit: 0.75, mus: 0.0, stub: 0.0, age: 0.95 },
  ],
  monk: [
    { skin: [0.90, 0.78, 0.66], brow: 0.95, knit: 0.5, mus: 0.0, stub: 0.35, age: 0.25 },
    { skin: [0.82, 0.69, 0.56], brow: 1.3, knit: 0.9, mus: 0.0, stub: 0.8, age: 0.65 },
    { skin: [0.78, 0.65, 0.53], brow: 1.1, knit: 0.8, mus: 0.0, stub: 0.5, age: 1.0 },
  ],
};
// 影の中の顔に足す照り返し（間接光の何倍を足すか）。直の光の当たる顔には比べて小さい
const FLOOR = 1.1;

// 顔の前の面に描く物（赤らみ・剃り跡・口髭・溝・眉・くぼみの陰）。p＝体の形の座標（前が +z）。K697 の体と kacchu7 の体で同じ物を使う
const FEAT = `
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
          diffuseColor.rgb *= 1.0 - socket * ${KAO_FORM ? '0.36' : '0.22'} - glab * 0.3;
          ${KAO_FORM ? `{ // くぼみの陰と出た所の明るみ（1.11 平たい顔）
            float ny = uKaoNose.y;
            float side = smoothstep(0.006, 0.011, dx) * smoothstep(0.02, 0.013, dx) * smoothstep(ny - 0.012, ny, p.y) * smoothstep(ny + 0.04, ny + 0.02, p.y);   // 鼻の脇
            float under = smoothstep(0.016, 0.006, dx) * smoothstep(0.007, 0.0, abs(p.y - (ny - 0.013)));   // 鼻の下
            float hollow = smoothstep(0.028, 0.044, dx) * smoothstep(0.068, 0.054, dx) * smoothstep(0.02, 0.0, abs(p.y - (my + 0.004)));   // 頬骨の下のこけ
            float ulip = smoothstep(0.02, 0.008, dx) * smoothstep(0.006, 0.0, abs(p.y - (my - 0.016)));   // 下唇の下
            float temple = smoothstep(0.05, 0.064, dx) * smoothstep(ny + 0.01, ny + 0.04, p.y);   // こめかみ
            diffuseColor.rgb *= 1.0 - side * 0.2 - under * 0.3 - hollow * (0.14 + 0.12 * a) - ulip * 0.2 - temple * 0.12;
            float bridge = smoothstep(0.006, 0.002, dx) * smoothstep(ny - 0.004, ny + 0.004, p.y) * smoothstep(ny + 0.04, ny + 0.025, p.y);   // 鼻筋
            float bone = smoothstep(0.022, 0.0, length(vec2(dx - 0.04, (p.y - (ny + 0.006)) * 1.5)));   // 頬骨
            float chinT = smoothstep(0.014, 0.0, length(vec2(dx, p.y - (ch + 0.012))));   // 顎の先
            diffuseColor.rgb *= 1.0 + bridge * 0.14 + bone * 0.09 + chinT * 0.07;
          }` : ''}`;
const MATS = new Map(); const BH = new Map();
// mesh：K697（足軽・侍）か K705（名のある武将）の体。vi：人ごとの型（名の無い兵は u.id）。expr=false は①だけ（武将は k718 の顔のまま）
export function kaoWrap(mesh, vi = 0, expr = true, set = '') {
  if (!KAO_ON || !mesh || !mesh.material || !mesh.skeleton) return false;
  const lm = landmarks(mesh);
  if (expr && !lm) expr = false;
  const L = SETS[set] || TYPES, ti = ((vi | 0) % L.length + L.length) % L.length;
  const base = mesh.material, key = base.uuid + '|' + (expr ? set + ti : 'f');
  let m = MATS.get(key);
  if (!m) {
    const T = L[ti];
    const U = {
      uKaoFloor: { value: FLOOR },
      uKaoNose: { value: lm ? lm.nose : new THREE.Vector3() }, uKaoMouth: { value: new THREE.Vector3(lm ? lm.chinY : 0, lm ? lm.mouthY : 0, lm ? lm.chinZ : 0) }, uKaoF: { value: lm ? lm.F : 1 },
      uKaoSkin: { value: new THREE.Vector3(...T.skin) },
      uKaoT: { value: new THREE.Vector4(T.brow, T.knit, T.mus, T.stub) }, uKaoAge: { value: T.age }, uF78: F78U, uF85K: F85K, uF81K2: F81K2,
    };
    // 12/25 F78（?f78bushou=1・既定切）：武将の頭の形から顔の升の上に前への高さを焼く（形ごとに一度・256 角）。くぼみの陰に使う
    //   ?f78ashi=1（既定切）：足軽・侍（expr＝名の無い兵の顔）にも同じ焼いた高さと光の配分（=2）。焼きは形ごとに一度（型ごとの材質で使い回す）
    const bA = F78AU && expr && lm;
    let bh = null;
    if ((F78BU && !expr || bA) && lm) { const gk = mesh.geometry.uuid; bh = BH.get(gk); if (!bh) { bh = f78FaceH(mesh.geometry.attributes.position, mesh.geometry, [0, 0, 0.5, 0.5], lm.F, { N: 256, r: 16 }); BH.set(gk, bh); } }
    if (bh) { U.uF78BH = { value: bh.tex }; U.uF78BBox = { value: bh.box }; U.uF78BDbg = F78BDBG; U.uF78BLv = bA ? F78ALV : F78BLV; }
    m = base.clone();
    m.userData = { ...base.userData, kaoU: U };
    const pre = base.onBeforeCompile, preKey = base.customProgramCacheKey ? base.customProgramCacheKey() : '';
    m.onBeforeCompile = (sh, r) => {
      if (pre) pre.call(base, sh, r);
      Object.assign(sh.uniforms, U);
      sh.fragmentShader = f78Decl(sh.fragmentShader) + 'uniform float uKaoFloor, uF85K, uF81K2;\n' + (bh ? 'uniform sampler2D uF78BH; uniform vec4 uF78BBox; uniform float uF78BDbg, uF78BLv;\n' : '') + sh.fragmentShader.replace('#include <opaque_fragment>', `
      // ① 影の中の顔：顔の升 (0,0)〜(1,1) と目の升 (3,0) に、地面と胸の照り返し（空の明かり＝間接光の割合）を足す。
      //    夜や曇りは暗いまま（空の明かりに比例）、つばの影の中で直の光を失った顔だけが目立って持ち上がる
      { vec2 kq = floor(vMapUv * 4.0);
        if (kq.x < 2.0 && kq.y < 2.0 || kq.x == 3.0 && kq.y == 0.0) outgoingLight += reflectedLight.indirectDiffuse * uKaoFloor;
        ${expr && KAO_FORM ? `if (kq.x < 2.0 && kq.y < 2.0) {
          // 面の向きの陰（顔・首・耳の升）：世界の上の向きを見る側の座標へ移し、面の法線との向きで陰を付ける
          vec3 kUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          float kud = dot(normal, kUp), knz = abs(normal.z);
          float kf = 1.0 - 0.42 * smoothstep(0.05, -0.75, kud) + 0.12 * smoothstep(0.25, 0.9, kud);
          kf *= 0.8 + 0.2 * smoothstep(0.05, 0.75, knz);
          outgoingLight *= kf;
        }` : ''} }
      ${f78On() && !expr && lm ? 'vec3 f8pre = outgoingLight;' : ''}
      ${f78Sun('vMapUv.x < 0.5 && vMapUv.y < 0.5')}
      ${f78On() && !expr && lm ? `// 12/23 F78 続き（司令塔「眉庇の陰」）：武将（K705 の頭・B3 の具足）の兜の眉庇は日も空も遮るのに、額から目の上まで顔の下と同じ明るさだった。
      //   B3 の頭は形の座標が足軽の目印（鼻の先の高さ）と合わず、高さで当てると一画素も当たらなかった（色で見た）。場所でなく面の向きで：眉庇の下で上を向いた面
      //   （上瞼・眉の骨・鼻筋の上・頬の上）ほど空と日が遮られる。上向きの面を三割五分まで落とす（陰は灰でなく赤茶へ）
      if (uF78 > 0.5 && vMapUv.x < 0.5 && vMapUv.y < 0.5) {
        float bu = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
        outgoingLight *= 1.0 - vec3(0.22, 0.26, 0.28) * smoothstep(0.05, 0.6, bu);
        // 12/23 続き：武将の頭の目印の高さを色の帯で見た（厳島の毛利隆元）＝uKaoNose.y は小鼻の下、目はそこから（小鼻−口の高さ）の一倍ほど上。
        //   その少し下から上を眉庇の陰に（三割・高さで。上の面の向きの陰は弱めた）
        { vec3 bq = vec3(vKaoP.xy, vKaoP.z * uKaoF); float bd = max(uKaoNose.y - uKaoMouth.y, 0.005);
          outgoingLight *= 1.0 - vec3(0.26, 0.3, 0.33) * smoothstep(uKaoNose.y + 0.55 * bd, uKaoNose.y + 0.95 * bd, bq.y); }
        // 照りの後の色：青白く明るい顔（青÷赤が 0.75 より上）だけ、日焼けの赤茶へ寄せて一段沈める
        float ob = outgoingLight.b / max(outgoingLight.r, 1e-4); outgoingLight *= mix(vec3(1.0), vec3(0.86, 0.68, 0.5), smoothstep(0.62, 0.85, ob));
        // 日の陰・眉庇・沈めが重なると、陰の側の顔が黒い穴になった（布施の景虎・木崎原の義弘）。直す前の明るさの五割五分より下げない（赤は少し残す）
        outgoingLight = max(outgoingLight, f8pre * vec3(0.6, 0.52, 0.46)); }` : ''}
      ${bh ? `// 12/25 F78（?f78bushou=1）：武将の顔は空の明かりと補光でほぼ一様に照らされ、形のくぼみが暗くならなかった（法線の色では鼻筋・目のくぼみ・頬がある）。
      //   焼いた高さ（大きな丸みを除いた細かい高低）の低い所＝目のくぼみ・鼻の脇・小鼻の下・口の端に遮られた明かりの陰、下を向いた面（眉の下・鼻の下・顎の下）に陰。
      //   顔の前の面だけ（耳・後ろ頭・首の横は触らない）。高い所（鼻筋・頬骨・眉の骨）は一割だけ明るく。陰は灰でなく赤茶へ
      if (uF78 > 0.5 && vMapUv.x < 0.5 && vMapUv.y < 0.5) {
        vec2 b8u = (vMapUv - uF78BBox.xy) / uF78BBox.zw;
        float b8h = textureLod(uF78BH, b8u, 1.2).r;
        vec3 b8q = vec3(vKaoP.xy, vKaoP.z * uKaoF);
        float b8f = smoothstep(uKaoNose.z - 0.1, uKaoNose.z - 0.06, b8q.z) * smoothstep(uKaoMouth.x - 0.04, uKaoMouth.x - 0.01, b8q.y);
        float b8c = smoothstep(0.01, 0.13, 0.5 - b8h) * b8f;
        float b8d = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
        // ?f78bushou=2：間接の明かりを四割引き、日の直の明かりを 2.2 倍（顔の升の全部・継ぎ目を作らない）。前の明るさの四割五分が下限
        if (uF78BLv > 1.5) { vec3 b8o = outgoingLight; outgoingLight += reflectedLight.directDiffuse * 1.2 - reflectedLight.indirectDiffuse * (1.0 + uKaoFloor) * 0.4; outgoingLight = max(outgoingLight, b8o * 0.45); }
        outgoingLight *= (1.0 - 0.34 * smoothstep(0.05, -0.7, b8d) * b8f) * (1.0 - b8c * vec3(0.5, 0.57, 0.62)) * (1.0 + 0.1 * smoothstep(0.05, 0.3, b8h - 0.5) * b8f);
        if (uF78BDbg > 0.5) outgoingLight = vec3(b8h, b8f, b8c);
      }` : ''}
      // 12/26 F85（?f85kao=1・既定切）：名の付いた兵（k697 の体：本能寺の侍・小荷駄）と武将の頭（k705・B3）の包みにも、名の無い兵と同じ面の向きの明暗。
      //   この包みは ?f78ashi の焼いた高さを通らないので、日の届かない顔（直の光が間接の光の三割五分より弱い）だけ・肌の升（顔・首・耳）だけ。兜・具足・髪は触らない
      if (uF85K > 0.5 && vMapUv.x < 0.5 && vMapUv.y < 0.5) {
        float s85 = uF85K > 1.5 ? 1.0 : 1.0 - smoothstep(0.05, 0.35, dot(reflectedLight.directDiffuse, vec3(0.3333)) / max(dot(reflectedLight.indirectDiffuse, vec3(0.3333)), 1e-4));
        vec3 u85 = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        vec3 l85 = normalize(vec3(0.0, 0.0, 0.8) + u85 * 0.5);   // 12/26：日の側へ寄せると、日へ顔を向けた人（有岡の弓・関ヶ原 if13）で見えている広い頬が全部沈んで平たくなった＝見る側の正面の上から（顔の向きによらず、顔の縁と顎の下が沈み、真ん中が起きる）
        float w85 = smoothstep(0.05, 0.9, dot(normal, l85));   // 沈む側は赤茶へ（青へ寄せると桃色の肌が灰に見え、平たく見えた・有岡）
        outgoingLight *= mix(1.0, (uF85K > 1.5 ? mix(0.5, 1.3, w85 * w85 * (3.0 - 2.0 * w85)) : mix(0.68, 1.26, w85)), s85) * mix(vec3(1.0), vec3(1.0, 0.95, 0.9), (1.0 - w85) * s85);
        // 12/27 F81（=2 の中・F81K2）：暗い側をもう一段沈め、見る側から横を向いた面を沈める（白く明るい B3 の肌の絵の顔の真ん中に明るさの幅を作る）
        if (uF85K > 1.5 && uF81K2 > 0.5) { float c81 = w85 * w85 * (3.0 - 2.0 * w85); float r81 = smoothstep(0.25, 0.85, 1.0 - max(normal.z, 0.0)); outgoingLight *= mix(0.72, 1.06, c81) * (1.0 - 0.42 * r81); }
      }
      #include <opaque_fragment>`);
      // ③ 口を結ぶ（武将も）：MakeHuman の肌の絵は口が開いて歯が見える（升の u 0.367〜0.41・v 0.241〜0.268）。
      //    開いた所を下の顎の肌から作った唇の色で埋め、合わせ目に細い影（口の端は少し下がる）。三つの体（足軽・侍・武将）は同じ肌の絵
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      ${expr ? '' : 'if (vMapUv.x < 0.5 && vMapUv.y < 0.5) diffuseColor.rgb *= vec3(0.62, 0.47, 0.35);   // K744（12/2）：武将の顔も日に焼けた肌へ（白い人形の顔に見えた）'}
      ${f78On() && !expr ? `// 12/23 F78 続き（司令塔「白く飛ぶ武将の顔」）：B3 の具足の武将は k718 の肌の掛けに busho3d.js b3After の青寄せ（×0.78,1,1.5）が重なり、
      //   青白い明るい肌で、日なたで白く飛んで目鼻が消えた（docs/status/f78_kao/maeato_k06_sekigahara.jpg の松平忠吉・川中島の信玄）。顔の升の肌だけ青寄せを戻して日焼けの茶へ、明るさの上を抑える（暗い所はそのまま）
      //   色みは決めの掛けでなく今の色から寄せる（青白い肌ほど強く戻り、もとから日焼けの武将はほぼ変わらない）。髪・眉・目の暗い所は触らない
      if (uF78 > 0.5 && vMapUv.x < 0.5 && vMapUv.y < 0.5) { vec3 bc = diffuseColor.rgb; float bl = dot(bc, vec3(0.2126, 0.7152, 0.0722));
        if (bl > 0.02) { vec3 btan = vec3(1.42, 0.92, 0.6) * bl;   // 明るさは同じで、赤茶の日焼けの色み
          float bpale = smoothstep(0.55, 0.9, bc.b / max(bc.r, 1e-4));   // 青白さ（もとから焼けた顔は 0＝触らない。木崎原の義弘・布施の景虎が黒くなった）
          bc = mix(bc, btan, 0.65 * bpale);
          bc *= mix(1.0, bl > 0.085 ? (0.085 + (bl - 0.085) * 0.35) / bl : 1.0, bpale); diffuseColor.rgb = bc; } }` : ''}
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
${FEAT}
          diffuseColor.rgb = mix(diffuseColor.rgb, hairC * (0.8 + 0.4 * n), clamp(bw * (0.6 + 0.35 * n), 0.0, 0.92));
        }
      }`);
    };
    m.customProgramCacheKey = () => preKey + '|kao' + (expr ? 1 : 0) + (KAO_FORM ? 'f' : '') + (f78On() ? 's' : '') + (bh ? 'B' : '');
    MATS.set(key, m);
  }
  mesh.material = m;
  mesh.userData.kao = expr ? ti : 'f';
  return true;
}

// ---- kacchu7 の体（足軽・弓・鉄砲・雑兵・足軽大将）の顔（1.11 平たい顔・12/04 F13）----
// この体は絵の升目が K697 と違い（頭は一つの島・種類ごとに場所が違う）、kaoWrap を通らなかった。顔は白く若い MakeHuman の絵のまま（真ん中だけ白く周りが茶の二色・眉が無い・口が開く）で、
// 笠の下では一様な明るさの板に見えた。頭の島の場所と鼻・顎・口は、形と 256 角の色の画素（K2.v[種類].px）から種類ごとに一度だけ測る。
//   肌：白い真ん中と茶の周りを一つの日焼けの肌の色へ寄せる（明るさの差は少し残す）／後ろ頭と鬢：黒い髪／口：結ぶ／眉・髭・くぼみの陰：FEAT／面の向きの陰：kaoWrap と同じ
// K742（12/05 クラウドす）：耳を髪の黒で塗らない（後ろの寄りで耳が黒い穴に見えた）。?k742mimi=0 で前
const K742MIMI = typeof location === 'undefined' || !/[?&]k742mimi=0(&|$)/.test(location.search);
export const K7INFO = new Map(); const K7MATS = new Map();
// K7OPT.jaw：顎の削ぎ（?f13jaw=0 で前）。前後の写真の道具が同じ兵・同じ秒のままで切り替えられるよう、作る時に読む（setK7Jaw で替えて材を作り直す。ゲームは触らない）
export const K7OPT = { jaw: typeof location === 'undefined' || !/[?&]f13jaw=0/.test(location.search), kuchi: typeof location === 'undefined' || !/[?&]f15kuchi=0(&|$)/.test(location.search) };   // kuchi：口を閉じる（F15・?f15kuchi=0 で前）
export function setK7Kuchi(on) { K7OPT.kuchi = !!on; for (const m of K7MATS.values()) m.needsUpdate = true; }   // 前後の写真の道具用（同じ兵・同じコマで切り替える）
export function setK7Jaw(on) { K7OPT.jaw = !!on; for (const m of K7MATS.values()) m.needsUpdate = true; }
// K742 残り（12/04 クラウドす・kaito「兵の見た目が気持ち悪い」）：袖と袴を焦げ茶の木綿に沈めた後、足軽の群れで一番明るいのが手＝日に当たる桃色の肌の拳が白い手袋のように浮いた
//   （docs/status/k742/tekou_1205_mae_ato.jpg の上）。足軽は手の甲と手首を紺の木綿の手甲で覆い、指だけが出る。立ち姿の手（|x| 0.775〜1.02・y 1.49〜1.59）の
//   手首から拳の付け根（|x|＜0.885）の甲の側（上）と手首の一周を紺の手甲へ、出ている指の肌は一段沈める（足軽三種だけ・材質の中だけ・形と絵は変えない）。?k742tekou=0 で前
const K1205ZO = typeof location === 'undefined' || !/[?&]k1205zo=0(&|$)/.test(location.search);
const K742TEKOU = typeof location === 'undefined' || !/[?&]k742tekou=0(&|$)/.test(location.search);
// K742（12/05 iMac 見た目の係）：足軽・雑兵の顔の寄りで、口が縫い目の傷のようなぎざぎざの赤黒い線に見えた（docs/evidence_now/k742_kuchi/ の左）。元＝開いた口の絵の赤と歯の白の画素が
//   肌の見分け（赤が緑の 1.04〜2.6 倍）を外れ、唇を結ぶ塗り（F15 口を閉じる）が掛からず点々と残った。口の楕円（幅 6.2cm・高さ 2.6cm）の内は肌の画素として通し、唇の色と合わせ目の影だけにする。?k742kuchi=0 で前
const K742KUCHI = typeof location === 'undefined' || !/[?&]k742kuchi=0(&|$)/.test(location.search);
// kacchu2.js の K2KAO（12/04 クラウドし・白目・眉・目の窪み・肌を 0.84,0.70,0.57 倍）が先に掛かる。ここで肌を塗り直すと白目と眉が消え、眉も二本になるので、
//   肌は K2KAO の色からの比で一色へ寄せ、眉の毛は K2KAO に任せる（?k2kao=0 の時はここの眉）
const K2KAO_ON = typeof location === 'undefined' || !/[?&]k2kao=0(&|$)/.test(location.search);
// K742（12/05 iMac 見た目の係）：足軽・雑兵の顔（kacchu7）で、小鼻の脇の溝が幅 3mm の濃い線のまま小鼻から口の 8mm 下まで真っ直ぐ縦に通り、
//   正面の寄りで腹話術の人形の口の割れ目に見えた（docs/evidence_now/k742_mizo/ の左）。足軽・雑兵の顔だけ、溝を小鼻の脇から口の端の外へ弧で回る
//   柔らかい陰（幅 7mm・口の端の高さで消える・濃さ半分）に替える。武将と K697 の顔（FEAT）は今のまま。?k742mizo=0 で前
const K742MIZO = typeof location === 'undefined' || !/[?&]k742mizo=0(&|$)/.test(location.search);
const FEAT7_0 = K2KAO_ON ? FEAT.replace('diffuseColor.rgb = mix(diffuseColor.rgb, hairC * (0.8 + 0.4 * n), clamp(bw * (0.6 + 0.35 * n), 0.0, 0.92));', '') : FEAT;
const FEAT7 = K742MIZO ? FEAT7_0.replace('float fold = smoothstep(0.003, 0.0, abs(dx - (0.021 + 0.013 * s))) * step(p.y, uKaoNose.y - 0.004) * step(my - 0.008, p.y);', '          float fold = 0.5 * smoothstep(0.0035, 0.0, abs(dx - (0.019 + 0.012 * s * s))) * smoothstep(uKaoNose.y - 0.002, uKaoNose.y - 0.01, p.y) * smoothstep(my + 0.001, my + 0.009, p.y);') : FEAT7_0;
const HMASK = new Map();
// 頭の島＝絵の中で肌の色の一番大きな塊（手の島はずっと小さい）。256 角の画素をつながりで塗り分けて探す
function headMask(kind) {
  if (HMASK.has(kind)) return HMASK.get(kind);
  const px = K2.v[kind].px;
  const skin = (c) => c[0] > 110 && c[0] - c[1] > 14 && c[0] - c[1] < 95 && c[1] > 60 && c[1] - c[2] > 4;
  const lab = new Int32Array(65536), isS = new Uint8Array(65536); for (let o = 0; o < 65536; o++) isS[o] = skin([px[o * 4], px[o * 4 + 1], px[o * 4 + 2]]) ? 1 : 0;
  let best = 0, bestN = 0, nl = 0; const st = [];
  for (let o = 0; o < 65536; o++) { if (!isS[o] || lab[o]) continue; nl++; let c = 0; st.push(o); lab[o] = nl;
    while (st.length) { const q = st.pop(); c++; const x = q & 255, y = q >> 8; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || X > 255 || Y < 0 || Y > 255) continue; const r = Y * 256 + X; if (isS[r] && !lab[r]) { lab[r] = nl; st.push(r); } } }
    if (c > bestN) { bestN = c; best = nl; } }
  const R = { lab, best, bestN }; HMASK.set(kind, R); return R;
}
function k7Info(kind) {
  if (K7INFO.has(kind)) return K7INFO.get(kind);
  let R = null;
  try {
    const px = K2.v && K2.v[kind] && K2.v[kind].px, g = K2.v[kind].lod[0], P = g.attributes.position, UV = g.attributes.uv;
    if (px && UV) {
      const at = (u, v) => { const x = Math.min(255, Math.max(0, Math.floor(u * 256))), y = Math.min(255, Math.max(0, Math.floor(v * 256))), o = (y * 256 + x) * 4; return [px[o], px[o + 1], px[o + 2]]; };
      const HM = headMask(kind), lab = HM.lab, best = HM.best;
      const inHead = (u, v) => { const x = Math.min(255, Math.max(0, Math.floor(u * 256))), y = Math.min(255, Math.max(0, Math.floor(v * 256))); return lab[y * 256 + x] === best; };
      const ids = [];
      for (let i = 0; i < P.count; i++) {
        const u = UV.getX(i), v = UV.getY(i); if (u < 0 || u > 1 || v < 0 || v > 1) continue;
        if (best && inHead(u, v)) ids.push(i);
      }
      if (ids.length > 60) {
        let x0 = 255, x1 = 0, y0 = 255, y1 = 0; for (let o = 0; o < 65536; o++) if (lab[o] === best) { const x = o & 255, y = o >> 8; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        const box = new THREE.Vector4((x0 - 1.5) / 256, (y0 - 1.5) / 256, (x1 + 2.5) / 256, (y1 + 2.5) / 256);
        const pts = ids.map((i) => [P.getX(i), P.getY(i), P.getZ(i), UV.getX(i), UV.getY(i)]);
        // 顔の前は z の+と−のどちらか：絵の明るい（白い顔の真ん中）点の z の平均が、頭の全部の平均より寄っている側
        let za = 0, zb = 0, nb = 0; for (const p of pts) { za += p[2]; if (at(p[3], p[4])[0] > 185) { zb += p[2]; nb++; } }
        const F = nb && zb / nb < za / pts.length ? -1 : 1;
        let nose = null, chin = null;
        for (const p of pts) { p[2] *= F; if (!nose || p[2] > nose[2]) nose = p; }
        for (const p of pts) if (Math.abs(p[0] - nose[0]) < 0.025 && p[2] > nose[2] - 0.05 && p[1] < nose[1] && (!chin || p[1] < chin[1])) chin = p;
        // 口：鼻と顎の間・真ん中の筋で、絵が赤く暗い（開いた口の中）点の高さ。無ければ鼻と顎の半ば
        let my = 0, mn = 0;
        if (chin) for (const p of pts) { if (Math.abs(p[0] - nose[0]) > 0.014 || p[1] > nose[1] - 0.012 || p[1] < chin[1] + 0.012 || p[2] < nose[2] - 0.05) continue; const c = at(p[3], p[4]); if (c[0] - c[1] > 55 && c[0] < 215) { my += p[1]; mn++; } }
        if (chin) R = { box, F, nose: new THREE.Vector3(nose[0], nose[1], nose[2]), chinY: chin[1], chinZ: chin[2], mouthY: mn ? my / mn : chin[1] + (nose[1] - chin[1]) * 0.5, n: ids.length, mn };
      }
    }
  } catch (e) { R = null; K7INFO.set(kind + '!', String(e).slice(0, 200)); }
  K7INFO.set(kind, R);
  return R;
}
// 束ねて描く中景の兵（crowd_vat.js・頂点の色）の顔：頭の島の点を同じ日焼けの肌へ。場所の分かる点（形の段 0・1 の頂点）は、後ろ頭の髪・眉の帯・目のくぼみ・結んだ口も
//   頂点ごとの色なので細い線は描けない＝帯を太めに。kacchu2.js の vatCol から呼ばれる（K2.vatSkin）。c＝[r,g,b]（明るさは真っ直ぐの値）
const VPOS = new Map();
const VTONE = [0.84 * 0.62, 0.7 * 0.5, 0.56 * 0.4];
// 束07（12/18）：束の兵の顔の升＝頭の島（256 角の画素の一番大きな肌の塊）の箱を絵の座標で（目・口の色の穴も箱の内に入る）。武将は外す
K2.vatFace = (kind) => {
  if (!KAO_ON || kind === 'busho' || !K2.v || !K2.v[kind] || !K2.v[kind].px) return null;
  const HM = headMask(kind); if (!HM.best) return null;
  if (HM.box !== undefined) return HM.box;
  if (f78On()) { const I = k7Info(kind); if (I && HM.box) f78FaceH(K2.v[kind].tex && K2.v[kind].tex.col, K2.v[kind].lod[0], HM.box, I.F); }   // 12/24 F78：束の顔の高さの絵（f78_kao.js）
  let x0 = 256, y0 = 256, x1 = -1, y1 = -1;
  for (let o = 0; o < 65536; o++) if (HM.lab[o] === HM.best) { const x = o & 255, y = o >> 8; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  HM.box = x1 < 0 ? null : [(x0 - 1) / 256, (y0 - 1) / 256, (x1 + 2) / 256, (y1 + 2) / 256];
  if (f78On() && HM.box) { const I = k7Info(kind); if (I) f78FaceH(K2.v[kind].tex && K2.v[kind].tex.col, K2.v[kind].lod[0], HM.box, I.F); }
  return HM.box;
};
K2.vatSkin = (kind, v, o, c) => {
  if (!KAO_ON || !KAO_FORM || kind === 'busho' || !v.px) return;
  const HM = headMask(kind); if (!HM.best) return;
  if (HM.lab[o >> 2] !== HM.best) {   // 手の島（桃色の肌）も顔と同じ日焼けへ（顔だけ焼けて手が白いと手袋に見える）
    const R = v.px[o], G = v.px[o + 1], B = v.px[o + 2];
    if (!(HM.lab[o >> 2] && R > 195 && R - G > 28 && R - G < 80 && G - B > 12 && G - B < 48)) return;
    const l2 = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], f2 = Math.pow(Math.min(2, Math.max(0.02, l2 / 0.42)), 0.4);
    for (let k = 0; k < 3; k++) c[k] = VTONE[k] * f2 * 0.8 + c[k] * 0.7 * 0.2;
    return;
  }
  const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], f = Math.pow(Math.min(2, Math.max(0.02, l / 0.42)), 0.4);
  for (let k = 0; k < 3; k++) c[k] = VTONE[k] * f * 0.8 + c[k] * 0.7 * 0.2;
  const I = k7Info(kind); if (!I) return;
  let M = VPOS.get(kind);
  if (!M) { M = new Map(); for (const g of [v.lod[1], v.lod[0]]) { if (!g) continue; const P = g.attributes.position, UV = g.attributes.uv; for (let i = 0; i < P.count; i++) { const uu = UV.getX(i), vv = UV.getY(i); if (uu < 0 || uu > 1 || vv < 0 || vv > 1) continue; const q = Math.min(255, Math.floor(vv * 256)) * 256 + Math.min(255, Math.floor(uu * 256)); if (HM.lab[q] === HM.best) M.set(q, [P.getX(i), P.getY(i), P.getZ(i) * I.F]); } } VPOS.set(kind, M); }
  const p = M.get(o >> 2); if (!p) return;
  const dx = Math.abs(p[0] - I.nose.x), y = p[1], z = p[2], ny = I.nose.y, nz = I.nose.z, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let d = 1;
  const hz = nz - 0.118 - Math.max(y - (ny + 0.03), 0) * 0.9;
  if (z < hz && y > ny - 0.04 && !(K742MIMI && dx > 0.075 && y > ny - 0.016 && y < ny + 0.062 && z > nz - 0.175)) d = 0.06;   // 後ろ頭と鬢の髪（耳は肌のまま・K742MIMI）
  else if (z > nz - 0.08) {
    if (dx > 0.006 && dx < 0.05 && Math.abs(y - (ny + 0.046)) < 0.007) d = 0.3;   // 眉
    else if (dx > 0.008 && dx < 0.046 && y > ny + 0.014 && y < ny + 0.04) d = 0.68;   // 目のくぼみ
    else if (dx < 0.016 && Math.abs(y - (ny - 0.013)) < 0.007) d = 0.72;   // 鼻の下
    else if (dx < 0.028 && Math.abs(y - I.mouthY) < 0.008) d = 0.74;   // 結んだ口
    else if (dx < 0.006 && y > ny && y < ny + 0.035) d = 1.12;   // 鼻筋
    d *= 1 - 0.12 * ss(0.03, 0.06, dx);   // 頬から横は少し落とす
  }
  c[0] *= d; c[1] *= d; c[2] *= d;
};
// 1.11「平たい顔」（12/05 クラウド F15・足軽と侍の顔）：日なたで顔を正面から受ける兵（川中島の旗本の足軽・侍＝kacchu7 の侍の型）の肌が、
//   灰を帯びた白に飛び、陰の起伏が見えず平たい白い面に見えた（docs/status/f15_kao/）。日焼けの肌を一段濃く、赤茶へ寄せる（笠の陰の顔は照り返しの下限で見える）。?f15kao=0 で前
const F15SKIN = typeof location === 'undefined' || !/[?&]f15kao=0(&|$)/.test(location.search);
// 1.11「平たい顔」（12/05 F15・F14 から）：昼の陣笠の足軽の顔が、首（絵の肌の色のまま）の橙と分かれて白っぽい平たい面に残った（今川・島津・上杉。docs/status/k1204_kao/ashigaru_kakuhen/）。
//   顔の肌の色（uKaoSkin）は絵の色（sRGB）の数のまま、材質の中の真っ直ぐの明るさ（linear）へ入れていたので、首より二段明るく彩の抜けた色になっていた。
//   頭の島の絵の肌の平均（sRGB 0.55,0.40,0.32 → linear 0.27,0.135,0.085）を物差しに、人ごとの型の比を掛けて首と同じ色へ揃える。?f15neck=0 で前（F15SKIN）
const F15NECK = typeof location === 'undefined' || !/[?&]f15neck=0(&|$)/.test(location.search);
// 1.11「平たい顔」足軽（12/05 クラウド F11 の続き）：本人のそば 2〜10m の陣笠の足軽の顔が、額から顎まで同じ明るさの肌色の面に見えた（桶狭間 20 秒・正面の寄り）。
//   影の地図は細かくなく、笠の縁の陰が顔に落ちない。光の段（材質の中だけ・形と絵は増やさない）で、①陣笠の縁の陰を額と目元へ（照り返しは残す）、
//   ②鼻筋・頬骨・眉の上の出た所を明るく、③鼻の下・小鼻の脇・目の下を一段暗く（曇り・雨では日の当たりが無いので光の全部へ掛ける）。雑兵（鉢巻）は笠が無いので①を掛けない。?f16kao=0 で前
const F16KAO = typeof location === 'undefined' || !/[?&]f16kao=0(&|$)/.test(location.search);
// 前後の写真の道具が同じコマで切り替える口（setF16Kao(false) で ?f16kao=0 と同じ絵）
const F16U = { value: 1 };
export function setF16Kao(on) { F16U.value = on ? 1 : 0; }
// 1.11「平たい顔」雑兵（12/05 クラウド F10・長宗我部 岡本の鉢巻の兵）：笠の無い雑兵にも「笠の陰の照り返し」（+0.55）が掛かり、日なたで顔が首より白く飛んで、
//   額から頬まで一様に明るい面に見えた（F16 の②③は効くが弱い）。雑兵は照り返しの足しを三割に、鉢巻の下の額と目のくぼみに薄い陰を足す。?f10zo=0 で前（道具は setF10Zo(false)）
const F10ZU = { value: typeof location !== 'undefined' && /[?&]f10zo=0(&|$)/.test(location.search) ? 0 : 1 };
export function setF10Zo(on) { F10ZU.value = on ? 1 : 0; }
export function kaoWrapK7(mesh, vi = 0, kind = 'ashigaru') {
  if (!KAO_ON || !KAO_FORM || !mesh || !mesh.material || !mesh.skeleton || kind === 'busho') return false;
  const I = k7Info(kind); if (!I) return false;
  const ti = ((vi | 0) % TYPES.length + TYPES.length) % TYPES.length;
  const base = mesh.material, key = base.uuid + '|' + ti + (kind === 'zohyo' ? '|z' : '');
  let m = K7MATS.get(key);
  if (!m) {
    const T = TYPES[ti];
    const U = {
      uKaoBox: { value: I.box }, uKaoNose: { value: I.nose }, uKaoMouth: { value: new THREE.Vector3(I.chinY, I.mouthY, I.chinZ) }, uKaoF: { value: I.F },
      uKaoSkin: { value: F15NECK ? new THREE.Vector3(0.27 * T.skin[0] / 0.83, 0.135 * T.skin[1] / 0.69, 0.085 * T.skin[2] / 0.56) : F15SKIN ? new THREE.Vector3(T.skin[0] * 0.55, T.skin[1] * 0.42, T.skin[2] * 0.31) : new THREE.Vector3(T.skin[0] * 0.62, T.skin[1] * 0.5, T.skin[2] * 0.4) }, uKaoZo: { value: K1205ZO && kind === 'zohyo' ? 1 : 0 }, uKaoTek: { value: K742TEKOU && /^(ashigaru|zohyo)/.test(kind) ? 1 : 0 }, uKaoT: { value: new THREE.Vector4(T.brow, T.knit, T.mus, T.stub) }, uKaoAge: { value: T.age }, uKaoKasa: { value: kind === 'zohyo' ? 0 : 1 }, uKaoZ2: F10ZU, uKaoQ: F16U, uF78: F78U,
    };
    // 12/25 F78（?f78ashi=1・既定切）：足軽・侍の顔（この包み）にも武将と同じ焼いた高さ（形ごとに一度・256 角）。顔の升の箱は I.box
    const g7 = (K2.v && K2.v[kind] && K2.v[kind].lod && K2.v[kind].lod[0]) || mesh.geometry;
    const bh = F78AU ? f78FaceH(g7.attributes.position, g7, I.box.toArray(), I.F, { N: 256, r: 16, s: 3 }) : null;
    if (bh) { U.uF78BH = { value: bh.tex }; U.uF78BBox = { value: bh.box }; U.uF78BDbg = F78BDBG; U.uF78BLv = F78ALV; U.uF76K = F76K; U.uF85K = F85K; }
    m = base.clone();
    m.userData = { ...base.userData, kaoU: U };
    const pre = base.onBeforeCompile, preKey = base.customProgramCacheKey ? base.customProgramCacheKey() : '';
    m.onBeforeCompile = (sh, r) => {
      if (pre) pre.call(base, sh, r);
      Object.assign(sh.uniforms, U);
      // 顔つき（12/04 続き・「まだ若く丸い」）：頭の島の点だけ、頬から顎を内へ削ぎ（年の型ほど強く・4〜10%）、頬骨を 3mm 張らせる。首・耳・後ろ頭は動かさない（前の面だけ・鼻の高さより上と顎の下 2cm で 0 へ）。?f13jaw=0 で前
      sh.vertexShader = 'varying vec3 vKaoP; uniform vec4 uKaoBox; uniform vec3 uKaoNose, uKaoMouth; uniform float uKaoAge, uKaoF;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vKaoP = position;
  ${K7OPT.kuchi ? `if (uv.x > uKaoBox.x && uv.x < uKaoBox.z && uv.y > uKaoBox.y && uv.y < uKaoBox.w) {
    // 1.11 平たい顔（12/05 F15）：口が少し開いて歯と口の中が見えた（川中島・犀川の寄り）。口の真ん中の段（口の幅・上下 13mm）の点を口の高さへ寄せ、唇を閉じる
    float mz = position.z * uKaoF, mdx = abs(position.x - uKaoNose.x), mdy = position.y - uKaoMouth.y;
    float mw = (1.0 - smoothstep(0.022, 0.032, mdx)) * (1.0 - smoothstep(0.007, 0.013, abs(mdy))) * smoothstep(uKaoNose.z - 0.09, uKaoNose.z - 0.06, mz);
    transformed.y -= mdy * 0.8 * mw;
  }` : ''}
  ${K7OPT.jaw ? `if (uv.x > uKaoBox.x && uv.x < uKaoBox.z && uv.y > uKaoBox.y && uv.y < uKaoBox.w) {
    float kpz = position.z * uKaoF, kdx = position.x - uKaoNose.x, kax = abs(kdx), ksg = kdx < 0.0 ? -1.0 : 1.0;
    float kfr = smoothstep(uKaoNose.z - 0.12, uKaoNose.z - 0.07, kpz);
    float kjw = smoothstep(uKaoMouth.x - 0.02, uKaoMouth.x + 0.015, position.y) * smoothstep(uKaoNose.y + 0.012, uKaoNose.y - 0.02, position.y) * kfr * smoothstep(0.015, 0.04, kax);
    // 12/05 続き（寄りの前後でまだ下ぶくれ）：削ぎを若い型にも掛け（年 0.4 で 11%・0.95 で 16%）、頬骨の下をこけさせ、顎の先を少し前へ
    transformed.x -= ksg * kax * 0.16 * (0.45 + 0.55 * uKaoAge) * kjw;
    float kcy = position.y - (uKaoNose.y + 0.012), kcx = kax - 0.045;
    float kcb = exp(-(kcx * kcx + kcy * kcy) / 0.000144) * kfr;
    transformed.x += ksg * 0.004 * kcb; transformed.z += uKaoF * 0.003 * kcb;
    float khy = position.y - (uKaoNose.y - 0.018), khx = kax - 0.042;
    transformed.z -= uKaoF * 0.0045 * (0.6 + 0.4 * uKaoAge) * exp(-(khx * khx + khy * khy) / 0.0002) * kfr;
    float kty = position.y - (uKaoMouth.x + 0.008);
    transformed.z += uKaoF * 0.003 * exp(-(kax * kax + kty * kty) / 0.00012) * kfr;
  }` : ''}`);
      sh.fragmentShader = f78Decl(sh.fragmentShader) + 'varying vec3 vKaoP; uniform vec4 uKaoBox; uniform vec3 uKaoNose, uKaoMouth, uKaoSkin; uniform vec4 uKaoT; uniform float uKaoAge, uKaoF, uKaoTek, uKaoZo, uKaoKasa, uKaoQ, uKaoZ2;\n' + (bh ? 'uniform sampler2D uF78BH; uniform vec4 uF78BBox; uniform float uF78BDbg, uF78BLv, uF76K, uF85K;\n' : '') + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float kaoOn = 0.0;
      ${F76KAO ? 'vec3 f76kh = texture2D(map, vMapUv).rgb;   // 12/25 F76：手の島と顔の箱で同じ絵を二度読まない' : ''}
      { // 手の島（桃色の肌）も顔と同じ日焼けへ。手は立ち姿の座標で |x| 0.7 より外（襟元の白い布が同じ色の見分けに掛かり、首に白と橙のまだらが出た）
        vec3 kh = ${F76KAO ? 'f76kh' : 'texture2D(map, vMapUv).rgb'};
        if (abs(vKaoP.x) > 0.7 && kh.r > ${T2TE ? '0.12' : '0.5'} && kh.r > kh.g * 1.4 && kh.r < kh.g * 2.2 && kh.g > kh.b * 1.12 && kh.g < kh.b * 1.9 && !(vMapUv.x > uKaoBox.x && vMapUv.x < uKaoBox.z && vMapUv.y > uKaoBox.y && vMapUv.y < uKaoBox.w))
          diffuseColor.rgb = uKaoSkin * 0.92 * pow(clamp(dot(kh, vec3(0.2126, 0.7152, 0.0722)) / 0.42, 0.02, 2.0), ${T2TE ? '0.95' : '0.4'});   // T2（?t2te=1）：手の皺・爪の明暗を潰さない・明るさの境で肌が二色に割れない
        ${K742TEKOU ? `if (uKaoTek > 0.5 && abs(vKaoP.x) > 0.765 && vKaoP.y > 1.47 && vKaoP.y < 1.61) {   // K742 手甲：手首と甲は紺の木綿・指の肌は一段沈める
          float hx = abs(vKaoP.x), kl2 = dot(kh, vec3(0.2126, 0.7152, 0.0722));
          float kou = (1.0 - smoothstep(0.87, 0.89, hx)) * max(smoothstep(1.528, 1.538, vKaoP.y), 1.0 - smoothstep(0.80, 0.815, hx));
          diffuseColor.rgb = mix(diffuseColor.rgb * 0.8, vec3(0.028, 0.032, 0.046) * clamp(kl2 / 0.45, 0.6, 1.4), kou);
        }` : ''}
      }
      if (vMapUv.x > uKaoBox.x && vMapUv.x < uKaoBox.z && vMapUv.y > uKaoBox.y && vMapUv.y < uKaoBox.w) {
        vec3 kt = ${F76KAO ? 'f76kh' : 'texture2D(map, vMapUv).rgb'};
        ${K742KUCHI && K7OPT.kuchi ? `{ // K742 口：開いた口の絵（赤い口の中・白い歯）は肌の見分けを外れ、唇を結ぶ塗りが掛からず、閉じた口の縁にぎざぎざの赤黒い線と桃色の欠片が残った。口の楕円の内は肌の絵として扱う
          vec3 mp = vec3(vKaoP.xy, vKaoP.z * uKaoF);
          if (length(vec2(abs(mp.x - uKaoNose.x) / 0.031, (mp.y - uKaoMouth.y) / 0.013)) < 1.0 && mp.z > uKaoNose.z - 0.075) { kt = vec3(0.44, 0.32, 0.26); diffuseColor.rgb = kt; }
        }` : ''}
        ${K7OPT.jaw ? `// 12/05：肌の見分けを外れる濃い赤（口の絵）が紅を差した唇に見え、若い女の顔に寄っていた。日焼けの肌から少し暗い唇の色へ
        if (kt.r > 0.1 && kt.r >= kt.g * 2.6 && kt.g > kt.b * 0.6) diffuseColor.rgb = uKaoSkin * vec3(0.6, 0.44, 0.4) * pow(clamp(dot(kt, vec3(0.2126, 0.7152, 0.0722)) / 0.3, 0.3, 1.6), 0.4);` : ''}
        if (kt.r > 0.03 && kt.r > kt.g * 1.04 && kt.r < kt.g * 2.6 && kt.g > kt.b) {
          kaoOn = 1.0;
          // 肌：白い真ん中と茶の周りを一つの日焼けの肌へ（絵の明るさの差は弱めて残す・目と口の赤みは少し残す）
          float kl = dot(kt, vec3(0.2126, 0.7152, 0.0722));
          // 色は一つの肌の色に決め、K2KAO が描いた眉・窪み（暗くした所）は明るさの比で残す（色の比で寄せると襟元に白と橙のむらが出た）
          diffuseColor.rgb = uKaoSkin * 0.92 * pow(clamp(kl / 0.42, 0.02, 2.0), 0.4) * min(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / max(kl * ${K2KAO_ON ? '0.72' : '1.0'}, 0.01), 1.1);
          // 1.11 平たい顔（12/05 F14・雑兵＝鉢巻の型だけ）：笠の陰の無い雑兵の顔は日なたで白い桃色に飛び、首（日焼けの橙）と色が分かれて白く平たい面に見えた
          //   （docs/status/k1204_kao/hen_yori/kaiwa_mae_ato.jpg の一番下）。野良と行軍で焼けた濃い赤茶へ沈める。足軽（陣笠）は変えない。?k1205zo=0 で前
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.6, 0.48), uKaoZo);
          vec3 p = vec3(vKaoP.xy, vKaoP.z * uKaoF);
          vec2 hp = vec2(p.x * 900.0, p.y * 260.0 + p.z * 300.0);
          float n = fract(sin(dot(floor(hp), vec2(12.9898, 78.233))) * 43758.5453);
          vec3 hairC = vec3(0.012, 0.010, 0.009);
          float a = uKaoAge;
          // 後ろ頭と鬢の黒い髪（生え際は耳の後ろから襟足へ斜めに・縁は毛の粗さでぼかす）
          float hz = uKaoNose.z - 0.118 - max(p.y - (uKaoNose.y + 0.03), 0.0) * 0.9;
          float hair = smoothstep(hz + 0.006, hz - 0.01, p.z + (n - 0.5) * 0.008) * smoothstep(uKaoNose.y - 0.05, uKaoNose.y - 0.025, p.y + (n - 0.5) * 0.01);
          ${K742MIMI ? `// K742（12/05 クラウドす）：耳（鼻の先から後ろへ11〜17cm・横へ7.4〜10.3cm・鼻の高さの−1〜+6cm）が髪の境（鼻の先から11.8cm 後ろ）より後ろにあり、黒い髪で塗られて
          //   後ろの寄りで耳が黒い切り抜きの穴に見えた（図鑑 nana の雑兵・足軽の顔の寄り）。耳の点は髪を塗らず肌のまま。?k742mimi=0 で前
          hair *= 1.0 - smoothstep(0.071, 0.079, abs(p.x - uKaoNose.x)) * smoothstep(uKaoNose.y - 0.022, uKaoNose.y - 0.01, p.y) * smoothstep(uKaoNose.y + 0.068, uKaoNose.y + 0.056, p.y) * smoothstep(uKaoNose.z - 0.182, uKaoNose.z - 0.168, p.z);` : ''}
          diffuseColor.rgb = mix(diffuseColor.rgb, hairC * (0.8 + 0.7 * n), hair * 0.94);
          ${K7OPT.jaw ? `// 12/05：横顔で耳の下から顎の先まで首が太く膨らみ（長宗我部の鉢巻の兵）、顎の線が無く若く丸く見えた。顎の線の下（横と後ろ寄り）を陰で締める
          { float jl = uKaoMouth.x + 0.006 + (uKaoNose.z - 0.05 - p.z) * 0.35;
            diffuseColor.rgb *= 1.0 - 0.3 * smoothstep(jl + 0.004, jl - 0.016, p.y) * smoothstep(uKaoNose.z - 0.15, uKaoNose.z - 0.12, p.z) * smoothstep(uKaoNose.z - 0.02, uKaoNose.z - 0.06, p.z); }` : ''}
          if (p.z > uKaoNose.z - 0.08 && p.y > uKaoMouth.x - 0.025 && p.y < uKaoNose.y + 0.08) {
            ${FEAT7}
            ${K7OPT.jaw ? 'diffuseColor.rgb *= 1.0 - 0.26 * smoothstep(ch + 0.006, ch - 0.014, p.y) - 0.1 * a * smoothstep(0.03, 0.055, dx) * smoothstep(my + 0.02, my - 0.01, p.y) - 0.12 * (0.6 + 0.4 * a) * exp(-(pow(dx - 0.042, 2.0) + pow(p.y - (uKaoNose.y - 0.018), 2.0)) / 0.00018);   // 顎の下と、削いだ頬から顎の線の陰・頬骨の下のこけの陰' : ''}
            // 口を結ぶ：開いた口の絵を唇の色で埋め、合わせ目に細い影（口の端は少し下がる）
            float lq = length(vec2(dx / 0.027, (p.y - my) / 0.0095));
            float front = smoothstep(uKaoNose.z - 0.07, uKaoNose.z - 0.05, p.z);
            diffuseColor.rgb = mix(diffuseColor.rgb, uKaoSkin * ${K742KUCHI ? 'vec3(0.5, 0.36, 0.33)' : 'vec3(0.84, 0.66, 0.64)'}, smoothstep(1.0, 0.55, lq) * front${K742KUCHI ? ' * 0.6' : ''});   // K742：口の中の絵を通した後は唇の塗りが桃色に浮くので日焼けの暗い唇へ
            float seam = smoothstep(0.0024, 0.0007, abs(p.y - (my - 6.0 * dx * dx))) * smoothstep(0.027, 0.02, dx);
            diffuseColor.rgb = mix(diffuseColor.rgb, uKaoSkin * vec3(0.36, 0.24, 0.22), seam * 0.8 * front);
          }
        }
      }`).replace('#include <opaque_fragment>', `
      if (kaoOn > 0.5) {
        outgoingLight += reflectedLight.indirectDiffuse * 0.55 * (1.0 - 0.7 * uKaoZo * uKaoZ2);   // 笠の影の中の照り返し（笠の無い雑兵は三割・F10）
        vec3 kUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        float kud = dot(normal, kUp), knz = abs(normal.z);
        float kf = 1.0 - 0.42 * smoothstep(0.05, -0.75, kud) + 0.12 * smoothstep(0.25, 0.9, kud);
        kf *= 0.8 + 0.2 * smoothstep(0.05, 0.75, knz);
        outgoingLight *= kf;
        ${F16KAO ? `{ vec3 kq = vec3(vKaoP.xy, vKaoP.z * uKaoF); float qx = abs(kq.x - uKaoNose.x), qy = kq.y - uKaoNose.y;
          float qf = smoothstep(uKaoNose.z - 0.1, uKaoNose.z - 0.05, kq.z);   // 顔の前の面
          vec3 qd = outgoingLight * uKaoQ;   // 曇り・雨・笠の陰では日の当たりが無く、照り返しだけで顔が一様に明るい。光の全部へ掛ける
          // ①笠の縁の陰：目の少し下から上（縁は鼻の付け根で柔らかく）。4 割落とす（真っ黒にしない）
          float qk = uKaoKasa * smoothstep(0.004, 0.03, qy + 0.003 * sin(kq.x * 140.0));
          outgoingLight -= qd * vec3(0.46, 0.5, 0.52) * qk;
          // ②出た所の明るみ（鼻筋・頬骨・眉の上の骨）
          float qb = smoothstep(0.005, 0.0015, qx) * smoothstep(-0.006, 0.004, qy) * smoothstep(0.032, 0.018, qy);
          float qc = smoothstep(0.016, 0.0, length(vec2(qx - 0.038, (qy - 0.004) * 1.6)));
          float qe = smoothstep(0.004, 0.0, abs(qy - 0.05)) * smoothstep(0.045, 0.02, qx);
          outgoingLight += qd * (0.38 * qb + 0.24 * qc + 0.14 * qe) * qf * (1.0 - 0.6 * qk);
          // ③くぼみ：鼻の下・小鼻の脇・目の下
          float qn = smoothstep(0.014, 0.004, qx) * smoothstep(0.008, 0.0, abs(qy + 0.014));
          float qs = smoothstep(0.006, 0.011, qx) * smoothstep(0.021, 0.014, qx) * smoothstep(-0.014, -0.002, qy) * smoothstep(0.03, 0.012, qy);
          float qu = smoothstep(0.012, 0.018, qx) * smoothstep(0.044, 0.034, qx) * smoothstep(0.006, 0.0, abs(qy - 0.009));
          outgoingLight -= qd * vec3(0.78, 1.0, 1.1) * (0.42 * qn + 0.3 * qs + 0.2 * qu) * qf;   // 肌の陰は灰でなく赤茶へ（青と緑を多めに落とす）
          // ④顔の横（頬の外からこめかみ・顎の角）は前から外れるほど落とし、丸みを見せる
          outgoingLight -= qd * vec3(0.78, 1.0, 1.1) * 0.18 * smoothstep(0.042, 0.068, qx) * qf;
          // ⑤雑兵（F10）：鉢巻の下の額に薄い陰（上ほど濃く）と、眉の下の目のくぼみ
          float zf = uKaoZo * uKaoZ2;
          outgoingLight -= outgoingLight * vec3(0.78, 1.0, 1.1) * zf * (0.22 * smoothstep(0.03, 0.075, qy) + 0.26 * smoothstep(0.012, 0.02, qx) * smoothstep(0.05, 0.035, qx) * smoothstep(0.004, 0.012, qy) * smoothstep(0.03, 0.02, qy)) * qf; }` : ''}
      }
      ${bh ? `// 12/25 F78（?f78ashi=1）：兵の顔は空の明かり（×1.55）で一様に照らされ、日 0.52 の陰が埋もれて平たい。武将の =2 と同じ配分（間接を四割引き・日を 2.2 倍・前の四割五分が下限）と、
      //   焼いた高さのくぼみ（目・鼻の脇・小鼻の下・口の端）の陰・下を向いた面の陰。肌の画素（kaoOn）だけ＝陣笠・兜・具足・髪は一画素も変えない
      if (uF78 > 0.5 && kaoOn > 0.5) {
        vec2 b8u = (vMapUv - uF78BBox.xy) / uF78BBox.zw;
        float b8h = textureLod(uF78BH, b8u, 1.2).r;
        vec3 b8q = vec3(vKaoP.xy, vKaoP.z * uKaoF);
        float b8f = smoothstep(uKaoNose.z - 0.1, uKaoNose.z - 0.06, b8q.z) * smoothstep(uKaoMouth.x - 0.04, uKaoMouth.x - 0.01, b8q.y);
        float b8c = smoothstep(0.01, 0.13, 0.5 - b8h) * b8f;
        float b8d = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
        if (uF78BLv > 1.5) {
          // ?f78ashi=2：笠の下の顔に地面の照り返し（下と前を向いた面へ、地面の色の柔らかい光）。出っ張り（頬骨・鼻・顎・眉の骨）ほど強く起こし、くぼみは少しだけ残す。
          //   地面の色は空の明かり（半球）の下の色＝その戦の地面と時刻に揃う。肌の色（diffuseColor＝F15/F81 の日焼けの肌）を掛けるので肌の範囲を外れない
          #if NUM_HEMI_LIGHTS > 0
          vec3 b8g = hemisphereLights[0].groundColor;
          #else
          vec3 b8g = vec3(0.12, 0.1, 0.08);
          #endif
          float b8w = smoothstep(0.45, -0.35, b8d);
          float b8p = smoothstep(0.0, 0.2, b8h - 0.5);
          //   足し算（地面の色 ×2.2）では明るい砂地の姉川で顔が白い橙の面に飛び、目鼻が消えた（12/25 の三列）＝今の明るさへの掛け算にし、地面の色は色みだけ半分寄せる
          //   地面の色みでは伊賀の額と顎・姉川の顎が薄桃色に白く浮き、粉を塗った顔に見えた（12/25 司令塔）＝光の色みは肌の色相へ寄せ（青を落とし赤茶へ）、強さは六割へ
          //   もとから明るい顔（伊賀の日なた寄り）ほど足さない（暗い笠の陰の顔だけ起こす）
          vec3 b8t = mix(vec3(1.0), diffuseColor.rgb / max(dot(diffuseColor.rgb, vec3(0.3333)), 1e-3), 0.3);
          float b8l = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
          outgoingLight *= 1.0 + (0.18 * b8w + 0.33 * b8p) * b8f * b8t * (1.0 - 0.75 * smoothstep(0.015, 0.05, b8l));
          outgoingLight *= 1.0 - b8c * vec3(0.22, 0.26, 0.28);
          if (uF78BLv > 2.5) {
            // ?f78ashi=3：顔の形の高さ（焼いた高さ＝大きな丸みを除いた細かい高低）の通りに陰を付ける。笠の陰でも、空と照り返しは出た所に多く、窪みに少なく届く。
            //   出た所（頬骨・鼻筋・眉の骨・顎の先）を明るく、低い所（目の窪み・頬の下・小鼻の脇・口の端）を赤茶へ沈める。高さの傾き（上を向いた坂＝眉の下の窪みの上側）にも陰。形は変えない
            float b8e = 1.0 / 256.0;
            float b8gy = (textureLod(uF78BH, b8u + vec2(0.0, b8e * 4.0), 2.0).r - textureLod(uF78BH, b8u - vec2(0.0, b8e * 4.0), 2.0).r) * 0.5;
            float b8r = clamp((b8h - 0.5) * 3.6, -0.34, 0.3) * b8f;   // 12/25：筋を消すため高さをならした分（伊賀）を強めで戻す
            outgoingLight *= (1.0 + max(b8r, 0.0) * (1.0 - 0.7 * smoothstep(0.015, 0.05, b8l))) * (1.0 - vec3(0.85, 1.0, 1.1) * max(-b8r, 0.0)) * (1.0 - vec3(0.85, 1.0, 1.1) * clamp(b8gy * 7.0, 0.0, 0.24) * b8f);
            outgoingLight *= 1.0 - b8c * vec3(0.2, 0.24, 0.26);
            // 12/26 F76（?f76kao=1・既定切）：日の届かない顔（直の光が間接の光の三割五分より弱い）だけ、上の形の陰をもう一段（0.9 倍分）強める
            if (uF76K > 0.5) {
              float s76 = 1.0 - smoothstep(0.05, 0.35, dot(reflectedLight.directDiffuse, vec3(0.3333)) / max(dot(reflectedLight.indirectDiffuse, vec3(0.3333)), 1e-4));
              outgoingLight *= (1.0 + max(b8r, 0.0) * 0.9 * s76) * (1.0 - vec3(0.85, 1.0, 1.1) * max(-b8r, 0.0) * 0.9 * s76) * (1.0 - b8c * vec3(0.2, 0.24, 0.26) * s76);
            }
            // 12/26 F85（?f85kao=1・既定切）：日の届かない顔だけ、日の方角と上の空を混ぜた柔らかい向きの光で面の向きの明暗（日の側の頬を起こし、反対の頬・顎の下を沈める）
            if (uF85K > 0.5) {
              float s85 = 1.0 - smoothstep(0.05, 0.35, dot(reflectedLight.directDiffuse, vec3(0.3333)) / max(dot(reflectedLight.indirectDiffuse, vec3(0.3333)), 1e-4));
              vec3 u85 = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
              vec3 l85 = normalize(vec3(0.0, 0.0, 0.8) + u85 * 0.5);   // 12/26：日の側へ寄せると、日へ顔を向けた人（有岡の弓・関ヶ原 if13）で見えている広い頬が全部沈んで平たくなった＝見る側の正面の上から（顔の向きによらず、顔の縁と顎の下が沈み、真ん中が起きる）   // 見る側の斜め上（日の側）からの柔らかい向きの光＝鼻・頬骨の向こう側と顎の下が沈む
              float w85 = smoothstep(0.05, 0.9, dot(normal, l85));   // 沈む側は赤茶へ（青へ寄せると桃色の肌が灰に見え、平たく見えた・有岡）
              outgoingLight *= mix(1.0, mix(0.68, 1.26, w85), s85) * mix(vec3(1.0), vec3(1.0, 0.95, 0.9), (1.0 - w85) * s85);
            }
          }
        } else {
        vec3 b8o = outgoingLight; outgoingLight += reflectedLight.directDiffuse * 1.2 - reflectedLight.indirectDiffuse * 1.55 * 0.22; outgoingLight = max(outgoingLight, b8o * 0.62);   // 笠の陰では日が無く、四割引きでは泥のように暗いだけだった（12/25 の五戦）＝兵は二割引き・下限六割
        outgoingLight *= (1.0 - 0.34 * smoothstep(0.05, -0.7, b8d) * b8f) * (1.0 - b8c * vec3(0.5, 0.57, 0.62)) * (1.0 + 0.1 * smoothstep(0.05, 0.3, b8h - 0.5) * b8f);
        }
        if (uF78BDbg > 0.5) outgoingLight = vec3(b8h, b8f, b8c);
      }` : ''}
      ${f78Sun('kaoOn > 0.5')}
      #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => preKey + '|kao7f' + (bh ? 'B' : '') + (K7OPT.jaw ? 'j' : '') + (K7OPT.kuchi ? 'k' : '') + (F16KAO ? 'q' : '') + (f78On() ? 's' : '');
    K7MATS.set(key, m);
  }
  mesh.material = m;
  mesh.userData.kao = ti;
  return true;
}
