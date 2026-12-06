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
import { GLTFLoader } from './glb_loader.js';
import { assetBytes, compressedTex } from './bin_assets.js';
import { MEM_TIGHT } from './settings.js';

export const B3_ON = typeof location !== 'undefined' && !/[?&]busho3d=0/.test(location.search);
export const B3 = { ready: false, lod: null, extH: null, extN: null, err: null, n: 0, chest: null };

// 受け口（12/06 立ち上げ係：武将ごとの Rodin の具足は mini〔kaito のアカウントの鍵〕で作る）：武将の名 → 素材の名。
//   作り方は足軽・侍と同じ＝Rodin（その武将の現存の具足の CC0 写真）→ blender -b --python prototype/tools/kacchu4_build.py -- <Rodin の glb>
//   → node prototype/tools/kacchu4_pack.mjs で名を <素材の名> に替えて書く（src/bin/<名>.bin と src/bin/tex/<名>_{col,nrm,orm}.{jpg,astc}.bin。骨と立ち姿は K705 の体と同じ）。
//   表に一行足すだけで、その武将は自分の具足（色はその形の絵のまま・塗り替えない）を着る。読めない時は共通の kacchu4 を色で分けた今の姿。
// 五回目（立ち上げ係「信長の前立が金の大きな U の板 → 細い鍬形の二本に」）：鍬形台から細い茎で立ち先が剣に開く鍬形（humans_armor.js kuwaH・MET 筋兜 DT304722）。木瓜は胴の正面の紋
export const B3_CREST = { '織田信長': 'kuwaH' };
export const B3_ARMOR = {
  // '織田信長': 'b3_nobunaga', '武田信玄': 'b3_shingen', '上杉謙信': 'b3_kenshin', '伊達政宗': 'b3_masamune',
};
B3.own = new Map();   // 武将の名 → { lod, mat }
async function texOf(name, srgb, small) {
  const t = await compressedTex(name, { srgb, anisotropy: 4 }).catch(() => null);
  if (t) return t;
  const r = await fetch(new URL('./bin/tex/' + name + '.jpg.bin', import.meta.url));
  if (!r.ok) throw new Error('絵が無い ' + name);
  const bmp = await createImageBitmap(new Blob([await r.arrayBuffer()], { type: 'image/jpeg' }), small ? { resizeWidth: small, resizeHeight: small, resizeQuality: 'high' } : undefined);
  const x = new THREE.Texture(bmp); x.flipY = false; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.anisotropy = 4; x.needsUpdate = true;
  return x;
}
async function loadOwn(nm, name) {
  try {
    const buf = await assetBytes(name);
    const ab = buf.byteOffset === 0 && buf.byteLength === buf.buffer.byteLength ? buf.buffer : buf.slice().buffer;
    const g = await new GLTFLoader().parseAsync(ab, '');
    const ms = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) ms.push(o); });
    ms.sort((a, b) => (a.name < b.name ? -1 : 1));
    if (!ms.length) throw new Error('形が無い');
    const sm = MEM_TIGHT ? 1024 : 0;
    const [col, nrm, orm] = await Promise.all([texOf(name + '_col', true, sm), texOf(name + '_nrm', false, sm), texOf(name + '_orm', false, 1024)]);
    const mat = new THREE.MeshStandardMaterial({ map: col, normalMap: nrm, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide });
    mat.envMapIntensity = 2.4; mat.aoMapIntensity = 0.55;
    B3.own.set(nm, { raw: ms.map((m) => m.geometry), lod: null, mat });
  } catch (e) { (B3.ownErr || (B3.ownErr = {}))[nm] = String(e).slice(0, 120); }
}
let loading = null;
export function loadB3() {
  if (!B3_ON) return Promise.resolve();
  if (!loading) loading = Promise.all([loadK4(), ...Object.entries(B3_ARMOR).map(([nm, name]) => loadOwn(nm, name))]);
  return loading;
}
// 兜と面頬（頭の骨が一番の頂点を持つ三角）を外した段の並び
function stripHead(lods, hi) {
  return lods.map((g, i) => {
    const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, I = g.index.array, keep = [];
    const head = new Uint8Array(g.attributes.position.count);
    for (let v = 0; v < head.length; v++) head[v] = domJoint(SI, SW, v) === hi ? 1 : 0;
    for (let t = 0; t < I.length; t += 3) if (!(head[I[t]] || head[I[t + 1]] || head[I[t + 2]])) keep.push(I[t], I[t + 1], I[t + 2]);
    const lg = sub(g, keep, head.length); lg.userData.k705 = i; lg.userData.b3 = i;
    return lg;
  });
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
    B3.lod = stripHead(K4.lod, hi);
    for (const o of B3.own.values()) o.lod = stripHead(o.raw, hi);
    // ④ 胴の正面（家紋を描く所）：胸の板の骨（Spine1・立ち姿で y 1.25〜1.4）の真ん中の縦の筋の、前（立ち姿の -z）の面。量った値は B3.chest
    { const g = K4.lod[0], P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, s2 = K705.names.indexOf('Spine1'), ys = [];
      for (let v = 0; v < P.count; v++) if (Math.abs(P.getX(v)) < 0.07 && domJoint(SI, SW, v) === s2) ys.push(P.getY(v));
      if (s2 >= 0 && ys.length > 20) { ys.sort((a, b) => a - b); const yc = ys[ys.length >> 1]; let z = 1e9;
        for (let v = 0; v < P.count; v++) if (Math.abs(P.getX(v)) < 0.05 && Math.abs(P.getY(v) - yc) < 0.04 && domJoint(SI, SW, v) === s2) z = Math.min(z, P.getZ(v));
        if (z < 1) B3.chest = { y: yc, z: z - 0.006, bone: s2 }; } }
    // ④ 頭巾の置き場：頭の骨の立ち姿での位置（体の形の座標）。頭巾は頭の骨だけに重みを付けた skinned の布（向きは体の形の -z が顔＝骨ごとの軸に依らない）
    if (K705.inv?.[hi]) { const p = new THREE.Vector3().setFromMatrixPosition(K705.inv[hi].clone().invert()); if (K705.bind) p.applyMatrix4(K705.bind.clone().invert()); B3.head = { x: p.x, y: p.y, z: p.z, bone: hi }; }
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
// ① 前立（12/06 立ち上げ係「金の照りのある細い形を、鉢の上で顔に掛からない位置へ」）：立物の板（kbCrest の印）を全部まとめた箱の根元を軸に 1.35 倍し、
//   箱の高さの二割だけ上へ（大きくした板が眉庇から顔へ下りない）。材質は照りのある金（毛＝諏訪法性の白熊は今のまま）
const GOLD = new THREE.MeshStandardMaterial({ color: 0xe0b048, metalness: 0.85, roughness: 0.32, emissive: 0x6a4810, emissiveIntensity: 0.7, envMapIntensity: 2.2, side: THREE.DoubleSide });
// ② 顔（武者絵 prototype/assets/portrait の顔を手本に）：年・髭（口・顎・頬・剃り跡）・眉の太さ・頬のこけを四人で描き分ける（k718Face の顔の値を上書き）
const FACE = {
  '織田信長': { age: 40, mus: 0.9, goat: 0.35, side: 0, stub: 0.35, gaunt: 0.45, brow: 1.35, slope: 0.25 },   // 細い口髭・こけた頬・吊った眉
  '武田信玄': { age: 50, mus: 1, goat: 1, side: 1, stub: 1, gaunt: 0, brow: 1.7, slope: 0.1 },                // 濃い口髭と顎鬚・頬髭・太い眉
  '上杉謙信': { age: 42, mus: 0.55, goat: 0.4, side: 0, stub: 0.6, gaunt: 0.3, brow: 1.45, slope: 0.2 },      // 短い髭・締まった頬
  '伊達政宗': { age: 26, mus: 0.65, goat: 0.15, side: 0, stub: 0.2, gaunt: 0.1, brow: 1.3, slope: 0.3 },      // 若い・細い口髭
};
// ④ 頭巾（上杉謙信の白い行人包＝武者絵の手本）：頭を包み肩へ垂れる白い布。兜の下・顔の前は開ける。頭の骨に付ける（三角 約 200）
const ZUKIN = { '上杉謙信': 0xe9e5da };
let ZG = null, ZM = new Map();
function zukinGeo() {
  if (ZG) return ZG;
  const gap = 1.7, a0 = Math.PI + gap / 2, al = Math.PI * 2 - gap;   // 前（-z＝円柱の角 π）を開ける
  const cap = new THREE.CylinderGeometry(0.108, 0.118, 0.15, 20, 2, true, a0, al); cap.translate(0, 0.06, 0);
  const drape = new THREE.CylinderGeometry(0.12, 0.22, 0.2, 20, 2, true, a0, al); drape.translate(0, -0.1, 0);
  const gs = [cap, drape]   /* 頭の上は兜の鉢の中（上に被せると鉢の上に白い丸が出た） */.map((g) => g.toNonIndexed());
  const n = gs.reduce((a, g) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3);
  let o = 0; for (const g of gs) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  ZG = new THREE.BufferGeometry(); ZG.setAttribute('position', new THREE.BufferAttribute(P, 3)); ZG.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  // 布の皺：縦の筋で明るさを揺らす（頂点の色）
  const C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const x = P[i * 3], z = P[i * 3 + 2], k = 0.86 + 0.14 * Math.sin(Math.atan2(x, z) * 9); C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = k; }
  ZG.setAttribute('color', new THREE.BufferAttribute(C, 3));
  ZG.computeBoundingSphere();
  return ZG;
}
function dressZukin(h, col) {
  const a = h.parts.k705b3; if (!a || !B3.head || h.parts.b3zukin) return;
  let mat = ZM.get(col); if (!mat) { mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.95, metalness: 0, vertexColors: true, side: THREE.DoubleSide }); ZM.set(col, mat); }
  const { x, y, z: hz, bone } = B3.head, G = zukinGeo().clone(); G.translate(x, y, hz);
  const n = G.attributes.position.count, SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { SI[i * 4] = bone; SW[i * 4] = 1; }
  G.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  const m = new THREE.SkinnedMesh(G, mat); m.name = 'b3zukin'; m.bind(a.skeleton, a.bindMatrix); m.frustumCulled = false; m.castShadow = true; m.userData.k697 = true; m.userData.k705 = true;
  h.model.add(m); h.parts.b3zukin = m;
}
const _bx = new THREE.Box3(), _b1 = new THREE.Box3(), _b2 = new THREE.Box3(), _v = new THREE.Vector3();
let SOFT = null, FURV = null;
function softFur() {
  if (SOFT) return SOFT;
  const m = new THREE.MeshStandardMaterial({ color: 0x8e8a82, metalness: 0, roughness: 1, side: THREE.DoubleSide, emissive: 0x9a958a, emissiveIntensity: 1 });   // 五回目「筋が見える」：細い房ごとの向きの陰（光の当たり）を弱め、自ら持つ明るさで房の塊にする
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vFuP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFuP = position;');
    sh.fragmentShader = 'varying vec3 vFuP;\nfloat fuH(float x) { return fract(sin(x * 127.1) * 43758.5453); }\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float b3T = 1.0;
      { float ang = atan(vFuP.x, vFuP.z), r = length(vFuP.xz);
        float cl = ang * 9.0, t = fract(cl);   // 房：大きなまとまりごとに明るさが丸く変わる（細い筋の明暗はやめる）
        float tuft = 0.84 + 0.1 * fuH(floor(cl)) + 0.1 * sin(t * 3.14159);
        float occ = mix(0.72, 1.0, smoothstep(0.13, 0.3, r)) * mix(0.85, 1.0, smoothstep(0.32, 0.18, vFuP.y));
        float tip = vFuP.y + 0.06 * fuH(floor(ang * 40.0) + 7.0);
        if (vFuP.y < -0.08 && fuH(floor(ang * 40.0) + floor(vFuP.y * 18.0) * 3.1) > smoothstep(-0.4, -0.08, tip) + 0.35) discard;
        b3T = tuft * occ; diffuseColor.rgb *= tuft * occ * mix(vec3(0.94, 0.9, 0.82), vec3(1.0), smoothstep(0.25, 0.05, vFuP.y)); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= b3T;');
  };
  m.customProgramCacheKey = () => 'b3fur';
  return (SOFT = m);
}
export function b3After(h) {
  const kb = h.parts.kabuto, nm = typeof h.u?.look?.face === 'string' ? h.u.look.face.slice(2) : '';
  const cs = kb ? kb.children.filter((c) => c.userData.kbCrest && !c.userData.kbFur && !c.userData.b3s && c.geometry) : [];
  if (cs.length) {
    // 12/06 四回目（立ち上げ係「前立が兜から浮いて平たい板が頭の上に載って見える」）：持ち上げを止めて根元（眉庇の上の受け）に付けたまま、
    //   幅を兜の幅の 1〜1.5 倍に収め、板の薄い向きだけ 2.5 倍の厚みにする
    _bx.makeEmpty();
    for (const c of cs) { const g = c.geometry; if (!g.boundingBox) g.computeBoundingBox(); _bx.union(_b1.copy(g.boundingBox).applyMatrix4(c.matrix)); }
    _b2.makeEmpty();
    for (const c of kb.children) if (!c.userData.kbCrest && c.geometry && c.visible) { const g = c.geometry; if (!g.boundingBox) g.computeBoundingBox(); _b2.union(_b1.copy(g.boundingBox).applyMatrix4(c.matrix)); }
    const sz = _bx.getSize(new THREE.Vector3()), kw = _b2.isEmpty() ? sz.x : _b2.max.x - _b2.min.x;
    const k = Math.max(Math.min(1.35, 1.5 * kw / Math.max(sz.x, 1e-4)), Math.min(1, kw / Math.max(sz.x, 1e-4)));
    const thin = sz.x <= sz.y && sz.x <= sz.z ? 0 : sz.y <= sz.z ? 1 : 2, S = [k, k, k]; S[thin] *= 2.5;
    _bx.getCenter(_v); _v.y = _bx.min.y;
    const M = new THREE.Matrix4().makeTranslation(_v.x, _v.y, _v.z).multiply(new THREE.Matrix4().makeScale(...S)).multiply(new THREE.Matrix4().makeTranslation(-_v.x, -_v.y, -_v.z));
    for (const c of cs) { c.matrix.premultiply(M); c.matrixWorldNeedsUpdate = true; c.userData.b3s = true; c.material = GOLD; }
  }
  // ③ 諏訪法性の白熊（四回目「針の束に見える」）：細かい毛筋の明暗をやめ、房ごとの大きなまとまりと柔らかい陰の材質へ（形は今のまま）
  //   細い房の間の隙間が針に見えたので、房の内に一枚の毛の量（顔の前 ±54° を開けた広がる筒・三角 約 70）を置いて塊にする
  if (kb) for (const c of [...kb.children]) if (c.userData.kbFur && !c.userData.b3f) {
    c.material = softFur(); c.userData.b3f = true;
    if (!FURV) { FURV = new THREE.CylinderGeometry(0.14, 0.27, 0.5, 18, 3, true, Math.PI * 0.3, Math.PI * 1.4); FURV.translate(0, 0.05, -0.01); }
    const v = new THREE.Mesh(FURV, softFur()); v.matrixAutoUpdate = false; v.matrix.copy(c.matrix); v.userData.b3f = true; v.castShadow = true; kb.add(v);
  }
  // ② 顔（五回目・立ち上げ係「光る人形の面。足軽の顔の作り・肌の質を武将にも、髭と眉だけ人ごとに」）：照り返しの材質の写しをやめ、
  //   足軽・侍と同じ顔の作り（k705_kao.js kaoWrap の expr＝日焼け・面の向きの陰・口・目のくぼみ。humans_runtime.js が武将の3Dにも掛ける）に、
  //   k718 の顔の升の髭と眉だけを名ごとに（肌の色み・皺は外す。kaoWrap の髭は止めて二重にしない）
  const hm = h.parts.k705;
  if (hm && hm.material && !hm.userData.b3e) {
    const U = hm.material.userData.k718U, KU = hm.material.userData.kaoU, F = FACE[nm];
    if (U && F) { U.uKBeard.value.set(F.mus, F.goat, F.side, F.stub); U.uKAge.value.set(0, 0); U.uKBrow.value.set(F.brow, F.slope); U.uKSkin?.value.set(1, 1, 1); }
    if (KU?.uKaoT && F) KU.uKaoT.value.set(F.brow * 0.85, 0.9, 0, 0);
    hm.userData.b3e = true;
  }
  if (ZUKIN[nm] != null) dressZukin(h, ZUKIN[nm]);
  h.b3Pose = b3Pose;
}
// ③ 立ち姿（12/06「体が細く猫背」）：録った動きの後に、背の三つの骨を少し反らせて胸を張り、首で頭の向きを戻す。前のコマの足しは外してから足す（積もらない）
const TW = [['Spine', -0.07], ['Spine1', -0.07], ['Spine2', -0.05], ['Neck', 0.12]];
const _q = new THREE.Quaternion(), _ax = new THREE.Vector3(1, 0, 0);
export function b3Pose(h) {
  const S = h.b3S || (h.b3S = TW.map(([n, a]) => ({ b: h.bones[n], a, base: new THREE.Quaternion(), tw: new THREE.Quaternion(2, 2, 2, 2) })));
  for (const s of S) {
    if (!s.b) continue;
    if (s.b.quaternion.equals(s.tw)) s.b.quaternion.copy(s.base);
    s.base.copy(s.b.quaternion); s.b.quaternion.multiply(_q.setFromAxisAngle(_ax, s.a)); s.tw.copy(s.b.quaternion);
  }
}
