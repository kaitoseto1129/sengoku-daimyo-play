// K718④（11/26 kaito 伊達編「少年の政宗（相馬）→老いた政宗（道明寺）の見た目の変化」）
// K705④ の武将の体（K697 の体に当世具足）は、顔が体の絵（升の 0〜0.5 の顔・肌・目）の一枚で、名のある武将の
// 顔の絵（humans_face_materials.js の髭・年）を使わない。そのため政宗の若・壮・老（units_data.js）が三つとも同じ顔だった。
// ここでは K705 の材質を顔の年ごとに写し、顔の升の上に髭（口髭・顎鬚・頬）と剃り跡・年の皺とこけた頬を描き足す。
// 場所は体の形の頭（骨 Head の重み）の点から測った鼻・口・顎の高さで決める（体の形が替わっても測り直す）。
import * as THREE from 'three';
import { GENERALS } from './units_data.js';
import { faceStyle } from './humans_face_materials.js';

// 顔を描き足す武将。顔の値は GENERALS[名].face（age・gaunt・hair・beard）。
// K678【難】（11/28 クラウドか）：前は政宗だけで、戦の中の名のある武将は全員が同じ髭の無い顔だった。
//   名のある武将の全員に、札の顔と同じ名の揺らぎ（faceStyle＝髭の五つの型・眉・こけ）と肌の明るさ・色みを描き足す
const WHO = /./;
// 1.11 平たい顔（12/05 F14）：武将の顔に年に関わらない起伏の陰と眉の下限。?k1205bf=0 で前
const K1205BF = typeof location === 'undefined' || !/[?&]k1205bf=0(&|$)/.test(location.search);
// 12/26 K1565：口髭と顎鬚の帯は両端が真っ直ぐ切れて一様に黒く、寄り（会話の立ち絵）で黒く平たい口に見えた。端へ細くなり、縁が毛の筋で乱れ、肌が少し透けるように。
//   描き方の中だけ（形・描く回数は同じ）。?k1565=1 でも入・既定は切
const K1565 = typeof location !== 'undefined' && /[?&]k1565=1(&|$)/.test(location.search) || !(globalThis.__k71off ? globalThis.__k71off('k1565') : true);   /* 1/02：この直しだけを ?k1565=1 で見られるように（既定は切のまま・?try=1 でも入） */
const MATS = new Map();
let LM = null;
export const k718LmKeep = { get: () => LM, set: (v) => { LM = v; } };   // 12/26 F24（?f24prog の見本だけが使う）：見本の形で測った目印を本物の将へ残さない（目印は最初の一人の形で一度だけ測る）
const lin = (hex) => new THREE.Color(hex);

// 頭の目印（体の形の座標）：鼻の先・顎の先・口の高さ
function landmarks(mesh) {
  if (LM) return LM;
  const g = mesh.geometry, P = g.attributes.position, UV = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const hi = mesh.skeleton.bones.findIndex((b) => /Head$/.test(b.name) && !/HeadTop/.test(b.name));
  if (hi < 0 || !UV || !SI) return null;
  let nose = null, chin = null, top = -1e9;
  const pts = [];
  for (let i = 0; i < P.count; i++) {
    if (!(UV.getX(i) < 0.5 && UV.getY(i) < 0.5)) continue;
    let w = 0; for (let k = 0; k < 4; k++) if (SI.getComponent(i, k) === hi) w += SW.getComponent(i, k);
    if (w < 0.5) continue;
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    pts.push(x, y, z); top = Math.max(top, y);
  }
  if (!pts.length) return null;
  // 顔の前は z の+と−のどちらか（体の形は z を裏返して置く）：端から 1.5cm の点の横幅が狭い方が鼻（広い方は後頭部）
  let zl = 1e9, zh = -1e9; for (let i = 2; i < pts.length; i += 3) { zl = Math.min(zl, pts[i]); zh = Math.max(zh, pts[i]); }
  const wid = (f, z0) => { let a = 1e9, b = -1e9; for (let i = 0; i < pts.length; i += 3) if ((pts[i + 2] - z0) * f > -0.015) { a = Math.min(a, pts[i]); b = Math.max(b, pts[i]); } return b - a; };
  const F = wid(1, zh) < wid(-1, zl) ? 1 : -1;
  for (let i = 0; i < pts.length; i += 3) { pts[i + 2] *= F; if (!nose || pts[i + 2] > nose.z) nose = { x: pts[i], y: pts[i + 1], z: pts[i + 2] }; }
  for (let i = 0; i < pts.length; i += 3) { const x = pts[i], y = pts[i + 1], z = pts[i + 2]; if (Math.abs(x - nose.x) < 0.025 && z > nose.z - 0.05 && y < nose.y && (!chin || y < chin.y)) chin = { x, y, z }; }
  if (!chin) return null;
  LM = { nose: new THREE.Vector3(nose.x, nose.y, nose.z), chinY: chin.y, chinZ: chin.z, mouthY: chin.y + (nose.y - chin.y) * 0.5, top, F, hi };
  return LM;
}

// 名将の肌（humans_face_materials.js の headMaterial と同じ名の決め：明るさと色み）
function skinOf(nm) {
  let hk = 0; for (const ch of 'g:' + nm) hk = (hk * 31 + ch.charCodeAt(0)) % 997;
  const pk = 0.86 + (hk % 13) / 12 * 0.22;
  const hue = [[1, 1, 1], [1.06, 0.93, 0.86], [1, 0.98, 0.84], [0.97, 0.9, 0.8], [1.04, 0.97, 0.95]][Math.floor(hk / 13) % 5];
  return new THREE.Vector3(pk * hue[0], pk * hue[1], pk * hue[2]);
}
// K705 を着た骨の人 h に、名の顔の材質を着せる
function findK705(root) { let r = null; root.traverse((o) => { if (!r && o.name === 'k705' && o.isSkinnedMesh) r = o; }); return r; }
export function k718Face(h, L) {
  const nm = typeof L?.face === 'string' && L.face.startsWith('g:') ? L.face.slice(2) : '';
  if (!WHO.test(nm)) return false;
  const F0 = GENERALS[nm]?.face;
  if (!F0) return false;
  // 政宗は年ごとの髭（F.beard）、ほかは名の揺らぎの髭（faceStyle）
  const S = faceStyle('g:' + nm, F0), F = { ...F0, beard: S.beard || F0.beard, gaunt: S.gaunt ?? F0.gaunt };
  // 11/28 K481（kaito2 毎時）：mesh を閉包で拾うと、下の材質の onBeforeCompile（MATS に戦をまたいで残る）の閉包の外枠が mesh を持ち、
  //   最初に顔を付けた兵の形→兵→戦（Battle）が止めた後も丸ごと残った（三方ヶ原 heap の写しで一回 +70〜100MB）。外の関数で探す
  const mesh = findK705(h.model);
  if (!mesh) return false;
  const lm = landmarks(mesh);
  if (!lm) return false;
  const base = mesh.material, key = base.uuid + '|' + nm;
  let m = MATS.get(key);
  if (!m) {
    const B = F.beard || {}, age = F.age ?? 30;
    const U = {
      uKNose: { value: lm.nose }, uKMouth: { value: new THREE.Vector3(lm.chinY, lm.mouthY, lm.chinZ) }, uKF: { value: lm.F },
      uKHair: { value: lin(F.hair ?? 0x1a1612) },
      uKBeard: { value: new THREE.Vector4(B.mus ?? 0, B.goat ?? 0, B.side ?? 0, B.stub ?? 0.5) },
      uKShape: { value: new THREE.Vector4(B.musW ?? 1, B.musH ?? 1, B.droop ?? 0.4, B.goatW ?? 1) },
      // 年：皺（30 から増える）・こけた頬（gaunt）
      uKAge: { value: new THREE.Vector2(Math.max(0, Math.min(1, (age - 30) / 18)), Math.max(0, F.gaunt ?? 0)) },
      // 眉（太さ・傾き）と肌の明るさ・色み
      uKBrow: { value: new THREE.Vector2(S.browT ?? 1, S.browSlope ?? 0) },
      uKSkin: { value: F.hada ? new THREE.Vector3(...F.hada) : skinOf(nm) },
      // K705 顔の作り分け（11/29 iMac 顔）：頭の形を GENERALS[名].face の幅・えら・顎・頬骨・鼻の高さと幅・眉の張りで変える
      uKHi: { value: /[?&]kao=0/.test(globalThis.location?.search || '') ? -9 : lm.hi },   // ?kao=0 で前の形
      uKHead: { value: new THREE.Vector4(F.w ?? 1, F.jaw ?? 1, F.chin ?? 1, F.cheek ?? 1) },
      uKNoseS: { value: new THREE.Vector3(F.nose ?? 1, F.nw ?? 1, F.brow ?? 1) },
    };
    m = base.clone();
    m.userData = { ...base.userData, k718U: U };
    const pre = base.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      pre.call(base, sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 vK718P; varying vec2 vK718U; uniform vec3 uKNose, uKMouth, uKNoseS; uniform vec4 uKHead; uniform float uKF, uKHi;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vK718P = position; vK718U = uv;
  #ifdef USE_SKINNING
  { // 頭の骨の重みの点だけ動かす（首へはなだらかに）。体の形の座標で、鼻の先を真ん中にして測る
    vec4 hk = vec4(lessThan(abs(skinIndex - vec4(uKHi)), vec4(0.5)));
    float hw = dot(hk, skinWeight);
    if (hw > 0.0) {
      vec3 p = vec3(position.xy, position.z * uKF);
      float dx = p.x - uKNose.x;
      float jw = smoothstep(uKMouth.y + 0.02, uKMouth.x, p.y);                     // 口から顎の先へ 0→1
      float front = smoothstep(uKNose.z - 0.11, uKNose.z - 0.05, p.z);              // 顔の前の面
      float cb = exp(-pow((p.y - uKNose.y) / 0.026, 2.0)) * smoothstep(0.025, 0.055, abs(dx)) * front;
      float sx = (1.0 + (uKHead.x - 1.0) * 0.6) * (1.0 + (uKHead.y - 1.0) * 0.14 * jw) * (1.0 + (uKHead.w - 1.0) * 0.07 * cb);
      float nd = length(vec2(dx, (p.y - uKNose.y + 0.012) * 0.7));
      float nk = smoothstep(0.03, 0.0, nd) * step(uKNose.z - 0.045, p.z);           // 鼻
      sx *= 1.0 + (uKNoseS.y - 1.0) * 0.3 * nk;
      float cy = (uKHead.z - 1.0) * 0.014 * jw * smoothstep(0.055, 0.0, abs(dx)) * front;   // 顎の長さ
      float br = exp(-pow((p.y - (uKNose.y + 0.045)) / 0.012, 2.0)) * smoothstep(uKNose.z - 0.06, uKNose.z - 0.035, p.z) * smoothstep(0.06, 0.02, abs(dx));
      float dz = (uKNoseS.x - 1.0) * 0.012 * nk + (uKNoseS.z - 1.0) * 0.007 * br + (uKHead.z - 1.0) * 0.006 * jw * front;
      vec3 np = vec3(uKNose.x + dx * sx, p.y - cy, p.z + dz);
      transformed = mix(transformed, vec3(np.xy, np.z * uKF), hw);
    }
  }
  #endif`);
      sh.fragmentShader = 'varying vec3 vK718P; varying vec2 vK718U; uniform vec3 uKNose, uKMouth, uKHair; uniform vec4 uKBeard, uKShape; uniform vec2 uKAge, uKBrow; uniform vec3 uKSkin; uniform float uKF;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (vK718U.x < 0.5 && vK718U.y < 0.5) diffuseColor.rgb *= uKSkin;
      if (vK718U.x < 0.5 && vK718U.y < 0.5 && vK718P.z * uKF > uKNose.z - 0.075 && vK718P.y > uKMouth.x - 0.025 && vK718P.y < uKNose.y + 0.075) {
        vec3 p = vec3(vK718P.xy, vK718P.z * uKF); float dx = abs(p.x - uKNose.x), my = uKMouth.y, ch = uKMouth.x;
        // 毛の筋（細かい揺らぎ）：縦に長い粒で一本ずつの毛に見せる
        vec2 hp = vec2(p.x * 900.0, p.y * 260.0 + p.z * 300.0);
        float n = fract(sin(dot(floor(hp), vec2(12.9898, 78.233))) * 43758.5453);
        float lip = step(dx, 0.024) * step(abs(p.y - my), 0.0065);
        float below = smoothstep(uKNose.y - 0.004, uKNose.y - 0.03, p.y);   // 剃り跡の上の縁はぼかす（頬に横の線が出た）
        // 剃り跡：鼻の下から顎まで・頬の下（唇は外す）
        float jaw = below * smoothstep(0.07, 0.04, dx) * smoothstep(uKNose.z - 0.075, uKNose.z - 0.055, p.z) * (1.0 - lip);
        diffuseColor.rgb *= 1.0 - uKBeard.w * 0.16 * jaw;
        // 口髭：上唇の上の帯。端は下がる（droop）
        float t = dx / (0.032 * uKShape.x);
        float yc = my + 0.0105 - uKShape.z * 0.012 * t * t;
        float mus = step(t, 1.0) * smoothstep(0.009 * uKShape.y, 0.004 * uKShape.y, abs(p.y - yc)) * step(0.004, dx + 0.004);
        // 顎鬚：下唇の下から顎の先の下まで
        float goat = smoothstep(0.019 * uKShape.w, 0.012 * uKShape.w, dx) * step(p.y, my - 0.009) * step(ch - 0.02, p.y);
        ${K1565 ? `{ // K1565：毛の筋（横 0.6mm ごとに長さの違う毛）で縁を乱し、端へ細く薄く
          float st = fract(sin(floor(p.x * 1700.0) * 12.9898) * 43758.5453), sf = fract(sin(floor(p.x * 1700.0 + p.y * 500.0) * 78.233) * 24634.6345);
          float hh = 0.0075 * uKShape.y * (1.0 - 0.72 * t * t) * (0.72 + 0.5 * st);
          mus = smoothstep(1.0, 0.7, t + 0.12 * st) * smoothstep(hh, hh * 0.35, abs(p.y - yc)) * smoothstep(0.0, 0.0035, dx + 0.0012 * st) * (0.62 + 0.38 * sf);
          float gd = clamp((my - 0.009 - p.y) / max(my - 0.009 - ch, 0.004), 0.0, 1.0);
          float gw = 0.017 * uKShape.w * (0.55 + 0.45 * sin(3.1416 * clamp(gd * 0.8 + 0.12, 0.0, 1.0))) * (0.85 + 0.3 * st);
          goat = smoothstep(gw, gw * 0.45, dx) * smoothstep(0.0, 0.2, gd + 0.08 * st) * step(ch - 0.02, p.y) * (0.6 + 0.4 * sf);
        }` : ''}
        // 頬の髭：顎の線にそって耳の方へ
        float side = smoothstep(0.045, 0.06, dx) * below * smoothstep(my + 0.03, my + 0.006, p.y) * smoothstep(ch - 0.02, ch - 0.005, p.y);   // 頬の髭の上の縁はぼかす（頬に横の線が出た）
        float hair = max(max(mus * uKBeard.x, goat * uKBeard.y), side * uKBeard.z);
        diffuseColor.rgb = mix(diffuseColor.rgb, uKHair * (0.7 + 0.6 * n), clamp(hair * (0.8 + 0.5 * n), 0.0, ${K1565 ? '0.88' : '1.0'}));
        // 年の皺：小鼻から口の端への溝（ほうれい線）・目の下・こけた頬の影
        float a = uKAge.x;
        float s = clamp((uKNose.y - 0.006 - p.y) / max(uKNose.y - my, 0.01), 0.0, 1.2);
        float fold = smoothstep(0.0028, 0.0, abs(dx - (0.021 + 0.013 * s))) * step(p.y, uKNose.y - 0.004) * step(my - 0.008, p.y);
        float eye = smoothstep(0.003, 0.0, abs(p.y - (uKNose.y + 0.017 - 0.004 * smoothstep(0.012, 0.04, dx)))) * smoothstep(0.012, 0.02, dx) * smoothstep(0.045, 0.035, dx);
        float hollow = smoothstep(0.06, 0.045, abs(dx - 0.052) + abs(p.y - (my + 0.012)) * 1.4);
        diffuseColor.rgb *= 1.0 - (fold * 0.32 + eye * 0.22) * a - hollow * 0.2 * uKAge.y;
        // 眉：目の上の帯。太さ（browT）と目尻への傾き（browSlope）を名で
        float by = uKNose.y + 0.047 + uKBrow.y * 0.12 * (dx - 0.025);
        ${K1205BF ? `// 1.11 平たい顔（12/05 F14）：眉の細い名（若い将）は兜の陰で眉が消え、のっぺりした顔に見えた。太さの下限を 0.95 に
        float bT = max(uKBrow.x, 0.95);
        float bw = smoothstep(0.0035 * bT, 0.0015 * bT, abs(p.y - by)) * smoothstep(0.006, 0.01, dx) * smoothstep(0.05, 0.042, dx);
        diffuseColor.rgb = mix(diffuseColor.rgb, uKHair * (0.75 + 0.4 * n), clamp(bw * (0.62 + 0.3 * n), 0.0, 0.88));
        { // 年に関わらない顔の起伏の陰（足軽の k705_kao.js FEAT の「くぼみの陰と出た所の明るみ」と同じ場所の決め）。
          //   若い将（松平忠吉・毛利隆元など）は年の皺（fold・eye・hollow が年で 0）だけで陰を付けていたので、丸く平たい顔に見えた
          float ny = uKNose.y;
          float socket = smoothstep(0.012, 0.0, abs(p.y - (by - 0.011))) * smoothstep(0.008, 0.014, dx) * smoothstep(0.046, 0.036, dx);   // 眉の下の目のくぼみ
          float nside = smoothstep(0.006, 0.011, dx) * smoothstep(0.02, 0.013, dx) * smoothstep(ny - 0.012, ny, p.y) * smoothstep(ny + 0.04, ny + 0.02, p.y);   // 鼻の脇
          float under = smoothstep(0.016, 0.006, dx) * smoothstep(0.007, 0.0, abs(p.y - (ny - 0.013)));   // 鼻の下
          float hol = smoothstep(0.028, 0.044, dx) * smoothstep(0.068, 0.054, dx) * smoothstep(0.02, 0.0, abs(p.y - (my + 0.004)));   // 頬骨の下のこけ
          float ulip = smoothstep(0.02, 0.008, dx) * smoothstep(0.006, 0.0, abs(p.y - (my - 0.016)));   // 下唇の下
          float temple = smoothstep(0.05, 0.064, dx) * smoothstep(ny + 0.01, ny + 0.04, p.y);   // こめかみ
          diffuseColor.rgb *= 1.0 - socket * 0.3 - nside * 0.2 - under * 0.28 - hol * 0.16 - ulip * 0.18 - temple * 0.12;
          float bridge = smoothstep(0.006, 0.002, dx) * smoothstep(ny - 0.004, ny + 0.004, p.y) * smoothstep(ny + 0.04, ny + 0.025, p.y);   // 鼻筋
          float bone = smoothstep(0.022, 0.0, length(vec2(dx - 0.04, (p.y - (ny + 0.006)) * 1.5)));   // 頬骨
          diffuseColor.rgb *= 1.0 + bridge * 0.12 + bone * 0.08;
        }` : `float bw = smoothstep(0.0035 * uKBrow.x, 0.0015 * uKBrow.x, abs(p.y - by)) * smoothstep(0.006, 0.01, dx) * smoothstep(0.05, 0.042, dx);
        diffuseColor.rgb = mix(diffuseColor.rgb, uKHair * (0.75 + 0.4 * n), clamp(bw * (0.5 + 0.35 * n), 0.0, 0.85));`}
      }`);
    };
    m.customProgramCacheKey = () => 'k705|k718' + (K1205BF ? 'b' : '') + (K1565 ? 'h' : '');
    MATS.set(key, m);
  }
  mesh.material = m;
  return true;
}
