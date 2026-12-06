// 武将の3D（12/05 kaito「足軽と侍の3Dはとてもよくなった。武将も全部それにする話だった。戦場の3Dがよければ札にも使えばいい」・K632②・K635②・K726）
//   名のある武将の具足を、コードで組んだ縞の形（kacchu7 の武将＝奥平の具足を板で組んだ形）から、
//   AI（Rodin・有料の枠＝商用可）がメトロポリタン美術館の具足 2001.642（CC0）の写真から作った形（kacchu4.js・K705 の体と同じ骨と立ち姿）へ替える。
//   docs/research/armor_pipeline.md の一番の案（写真→AI で甲冑→Blender で K697 の体へ）の形を、武将ごとに次の三つで分ける：
//   ① 色：AI の絵の縅（赤橙の糸）を武将の縅の色へ、黒漆を武将の漆の色へ塗り替える（具足の表 kacchu_data.js の lac・lace・kozaneColor）。白い糸・金具は手本のまま
//   ② 兜：AI の形の兜と面頬（頭の骨の三角）を外し、武将ごとの今の兜（dressKabuto：鉢・錣・吹返・前立＝信長の鍬形・信玄の諏訪法性・謙信の飯縄・政宗の三日月）を付ける
//   ③ 顔と陣羽織：K705 の体の頭（顔の升＝k718Face・kaoWrap の顔）と陣羽織（K705 の u>1 の三角）を同じ骨で重ねる
//   重さ：AI の形の三段（近 18,273・中・遠）から兜の三角を引き、頭と陣羽織を足す（近で約 2 万＝docs/status/k697/plan.md の武将 32,000 の内）。絵は全員で一枚（色は材質の数だけ）。
//   ?busho3d=0 で前（kacchu7 の武将の形）。
import * as THREE from 'three';
import { K4, loadK4 } from './kacchu4.js';
import { MONC, monCell } from './k697_body.js';

export const B3_ON = typeof location !== 'undefined' && !/[?&]busho3d=0/.test(location.search);
export const B3 = { ready: false, lod: null, extH: null, extN: null, err: null, n: 0, chest: null };

let loading = null;
export function loadB3() {
  if (!B3_ON) return Promise.resolve();
  if (!loading) loading = loadK4();
  return loading;
}

function domJoint(SI, SW, v) {
  let b = -1, w = -1;
  for (let k = 0; k < 4; k++) { const x = SW.getComponent(v, k); if (x > w) { w = x; b = SI.getComponent(v, k); } }
  return b;
}
function sub(base, keep, n) {
  const g = new THREE.BufferGeometry();
  for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(keep) : Uint16Array.from(keep), 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -0.1, -1), new THREE.Vector3(1, 2.1, 1));
  return g;
}
// K705 の形と kacchu4 の形が読めた後に一度だけ：段ごとの三角の並びを作る（頂点は使い回し・三角を選ぶだけ）
export function prepB3(K705) {
  if (B3.ready || !B3_ON || !K4.ready || !K705.lod) return B3.ready;
  try {
    const hi = K705.names.indexOf('Head'), ni = K705.names.indexOf('Neck');
    if (hi < 0) throw new Error('頭の骨が無い');
    // ② AI の形から兜と面頬（頭の骨が一番の頂点を持つ三角）を外す
    B3.lod = K4.lod.map((g, i) => {
      const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, I = g.index.array, keep = [];
      const head = new Uint8Array(g.attributes.position.count);
      for (let v = 0; v < head.length; v++) head[v] = domJoint(SI, SW, v) === hi ? 1 : 0;
      for (let t = 0; t < I.length; t += 3) if (!(head[I[t]] || head[I[t + 1]] || head[I[t + 2]])) keep.push(I[t], I[t + 1], I[t + 2]);
      const lg = sub(g, keep, head.length); lg.userData.k705 = i; lg.userData.b3 = i;
      return lg;
    });
    // ④ 胴の正面（家紋を描く所）：胸の板の骨（Spine1・立ち姿で y 1.25〜1.4）の真ん中の縦の筋の、前（立ち姿の -z）の面。量った値は B3.chest
    { const g = K4.lod[0], P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, s2 = K705.names.indexOf('Spine1'), ys = [];
      for (let v = 0; v < P.count; v++) if (Math.abs(P.getX(v)) < 0.07 && domJoint(SI, SW, v) === s2) ys.push(P.getY(v));
      if (s2 >= 0 && ys.length > 20) { ys.sort((a, b) => a - b); const yc = ys[ys.length >> 1]; let z = 1e9;
        for (let v = 0; v < P.count; v++) if (Math.abs(P.getX(v)) < 0.05 && Math.abs(P.getY(v) - yc) < 0.04 && domJoint(SI, SW, v) === s2) z = Math.min(z, P.getZ(v));
        if (z < 1) B3.chest = { y: yc, z: z - 0.006, bone: s2 }; } }
    // ③ K705 の体から頭と首（顔の升）と陣羽織（u>1）だけを選ぶ
    const base = K705.lod[0], SI = base.attributes.skinIndex, SW = base.attributes.skinWeight, UV = base.attributes.uv, nV = base.attributes.position.count;
    const hd = new Uint8Array(nV);
    for (let v = 0; v < nV; v++) { const j = domJoint(SI, SW, v); hd[v] = j === hi || j === ni ? 1 : 0; }
    B3.extN = []; B3.extH = [];
    for (let i = 0; i < K705.lod.length; i++) {
      const I = K705.lod[i].index.array, kn = [], kh = [];
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t], b = I[t + 1], c = I[t + 2];
        if (UV.getX(a) >= 1 && UV.getX(b) >= 1 && UV.getX(c) >= 1) { kh.push(a, b, c); continue; }
        if (UV.getX(a) < 1 && hd[a] && hd[b] && hd[c]) { kn.push(a, b, c); kh.push(a, b, c); }
      }
      const gn = sub(base, kn, nV), gh = sub(base, kh, nV); gn.userData.k705 = gh.userData.k705 = i;
      B3.extN.push(gn); B3.extH.push(gh);
    }
    B3.ready = true;
  } catch (e) { B3.err = String(e && e.stack || e).slice(0, 300); console.warn('武将の3D（busho3d）を作れませんでした', e); }
  return B3.ready;
}

// ① 武将ごとの色の材質（絵・法線・ORM は kacchu4 の一枚を使い回す。描き方は一つ）
const MATS = new Map();
const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();
const LW = new THREE.Vector3(0.2126, 0.7152, 0.0722);
export function b3Material(sp) {
  const key = sp.lac + '|' + sp.lace;
  let m = MATS.get(key);
  if (m) return m;
  m = K4.mat.clone();
  // ③ 夜でも縅の色と漆の照りが分かるように：金属は一割（絵の金属は漆まで金属と見ていて、色を沈めた）・漆は艶（粗さを下げる）・空の照り返しを強く
  m.metalness = 0.1; m.roughness = 0.6; m.envMapIntensity = 2.4;
  const lc = lin(sp.lace), ac = lin(sp.lac);
  const lL = Math.max(1e-4, LW.dot(new THREE.Vector3(lc.r, lc.g, lc.b))), aL = Math.max(1e-4, LW.dot(new THREE.Vector3(ac.r, ac.g, ac.b)));
  // 縅：絵の赤橙の糸（明るさの中央 0.13）を武将の縅の色へ（絵の糸の陰と筋は残す）。黒い縅の武将は糸を暗くしすぎない（糸目が読める下限）
  // 漆：絵の黒漆（明るさの中央 0.023）を武将の漆へ。黒漆の武将はほぼそのまま、朱漆（信玄の赤備え）は朱へ
  const U = { uB3Lace: { value: new THREE.Vector3(lc.r, lc.g, lc.b).multiplyScalar(Math.max(0.02, lL) / lL / 0.13) },
    uB3Lac: { value: new THREE.Vector3(ac.r, ac.g, ac.b).multiplyScalar(Math.max(0.012, aL) / aL / 0.023) },
    uB3LacOn: { value: aL > 0.03 || Math.max(ac.r, ac.g, ac.b) - Math.min(ac.r, ac.g, ac.b) > 0.04 ? 1 : 0.5 }   /* 色のある漆（朱は明るさが低くても色で見る）*/, uB3White: { value: lL > 0.25 ? 0 : 0.85 } };   // 白糸の武将は白のまま
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform vec3 uB3Lace; uniform vec3 uB3Lac; uniform float uB3LacOn; uniform float uB3White; vec3 b3Col;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
        float sat = (mx - mn) / max(mx, 1e-3) * smoothstep(0.025, 0.09, mx), lum = dot(c, vec3(0.2126, 0.7152, 0.0722));   // 暗い所の色合いは当てにならない（黒漆の茶の揺れ）
        float red = step(c.g, c.r) * step(c.b * 0.9, c.g);
        float wl = smoothstep(0.32, 0.55, sat) * red * smoothstep(0.01, 0.03, mx);
        // 色のある漆（朱・金）の武将は、黒漆だけでなく小札の板（明るさ 0.25 まで・色の薄い所）も漆の色へ
        float wa = uB3LacOn > 0.9 ? (1.0 - smoothstep(0.22, 0.36, lum)) * (1.0 - smoothstep(0.45, 0.65, sat)) * (1.0 - wl) * 0.95
                                  : (1.0 - smoothstep(0.045, 0.09, lum)) * (1.0 - wl) * uB3LacOn;
        // 白い糸（手本の白糸の縅）も武将の縅へ（金具の銀は明るさ 0.6 より上で残す）
        float ww = (1.0 - smoothstep(0.12, 0.3, sat)) * smoothstep(0.12, 0.25, lum) * (1.0 - smoothstep(0.55, 0.75, lum)) * uB3White;
        c = mix(c, uB3Lace * max(lum * 0.3, 0.05), ww);
        c = mix(c, uB3Lace * max(lum, uB3LacOn > 0.9 ? 0.08 : 0.06), wl);
        c = mix(c, uB3LacOn > 0.9 ? uB3Lac * 0.034 * clamp(lum / 0.04, 0.9, 2.0) : uB3Lac * lum, wa);
        diffuseColor.rgb = c; b3Col = c * (1.0 - smoothstep(0.1, 0.3, dot(c, vec3(0.2126, 0.7152, 0.0722)))); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += b3Col * 0.3;   // ③ 夜の戦でも縅と漆の色が沈まない弱い照り（影の中でも色が読める）');
  };
  m.customProgramCacheKey = () => 'busho3d';
  MATS.set(key, m);
  return m;
}

// ④ 胴の正面の家紋（12/06 立ち上げ係「胴の正面に家紋を」・武者絵の手本）：胸の骨に硬く付けた一枚の板（三角 2）。絵は陣羽織の背の紋と同じ升（MONC）・金の色
const MONM = new Map();
function monMat(cell) {
  let m = MONM.get(cell);
  if (m) return m;
  m = new THREE.MeshStandardMaterial({ color: 0xc8a04a, metalness: 0.75, roughness: 0.35, alphaMap: MONC.tex, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', 'diffuseColor.a *= 1.0 - texture2D( alphaMap, vAlphaMapUv ).g;'); };
  m.customProgramCacheKey = () => 'b3mon';
  MONM.set(cell, m);
  return m;
}
export function b3Mon(h, sk, bind, mon) {
  if (!B3.chest || !mon || mon === 'none') return null;
  const cell = monCell(mon);
  if (cell < 0) return null;
  const { y, z, bone } = B3.chest, r = 0.075, cx = cell % 8, cy = Math.floor(cell / 8);
  const pos = [-r, y - r, z, r, y - r, z, r, y + r, z, -r, y + r, z];
  const uv = [[-1, 1], [1, 1], [1, -1], [-1, -1]].flatMap(([a, b]) => [(cx + 0.5 + a * 0.43) / 8, (cy + 0.5 + b * 0.43) / 8]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute([bone, 0, 0, 0, bone, 0, 0, 0, bone, 0, 0, 0, bone, 0, 0, 0], 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, y, z), 0.2);
  const m = new THREE.SkinnedMesh(g, monMat(cell));
  m.name = 'k705b3mon'; m.bind(sk, bind); m.frustumCulled = false; m.userData.k697 = true; m.userData.k705 = true;
  h.model.add(m); h.parts.k705b3mon = m;
  return m;
}
// ① 前立を一目で分かる大きさに（兜を付けた後に呼ぶ）：立物の板（kbCrest）を根元を軸に 1.8 倍。毛（諏訪法性の白熊）は今の大きさのまま
// ② 顔：武将の顔（k718Face の髭・年）は今のまま、夜の戦でも顔の凹凸が沈まないよう頭の形にだけ弱い肌の照り返し
const _bx = new THREE.Box3(), _v = new THREE.Vector3();
export function b3After(h) {
  const kb = h.parts.kabuto;
  if (kb) for (const c of kb.children) {
    if (!c.userData.kbCrest || c.userData.kbFur || c.userData.b3s) continue;
    const g = c.geometry; if (!g) continue;
    if (!g.boundingBox) g.computeBoundingBox();
    _bx.copy(g.boundingBox).applyMatrix4(c.matrix);
    _bx.getCenter(_v); _v.y = _bx.min.y;
    const P = new THREE.Matrix4().makeTranslation(_v.x, _v.y, _v.z), S = new THREE.Matrix4().makeScale(1.8, 1.8, 1.8), Pi = new THREE.Matrix4().makeTranslation(-_v.x, -_v.y, -_v.z);
    c.matrix.premultiply(Pi).premultiply(S).premultiply(P); c.matrixWorldNeedsUpdate = true; c.userData.b3s = true;
  }
  const hm = h.parts.k705;
  if (hm && hm.material && !hm.userData.b3e) {
    const key = hm.material.uuid; let m = FACEM.get(key);
    if (!m) { m = hm.material.clone(); m.emissive = new THREE.Color(0x3a2418); m.emissiveIntensity = 0.35; FACEM.set(key, m); }
    hm.material = m; hm.userData.b3e = true;
  }
}
const FACEM = new Map();
