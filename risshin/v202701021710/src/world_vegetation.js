import { t7def } from './t7_flag.js';
import { rng, distToPolyline, mergeVegetationParts, tuftClumpAt, TUFT_AUTUMN } from './world_common.js';
import { kisetsuKusa } from './kisetsu_1227.js';
import { castleInside } from './world_castle.js';
import { leafTex, barkTex, alphaTex, stoneTex } from './nature.js';
import { c2Bark } from './k1756c2.js';
import { c2LeafFloor } from './k1756c2.js';
import { V2HA, v2CoreCut, v2CoreT, v2LeafAfter, V2N, v2Pine } from './v2_shizen.js';
import * as THREE from 'three';
import { coreNearCut, softBush, bushTight, liteMat, sway, farTreeLit, nearTreeLit, leafLit, nearLeafLit, treeTriangles, treeCards, scaleTreePart, treeTextureKind, treeCardDepth, treeLeafMap, grassLit, grassAlpha, keepAlpha, riceLit, TREE_DETAIL_R } from './world_vegetation_materials.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { S as SETTINGS, MEM_TIGHT } from './settings.js';
import { K1377B } from './mopt_lod.js';
import { viewCull as meshViewCull } from './terrain_view.js';
import { rockShape, groundRocks } from './rock_shape.js';
import { compressedTex, assetBytes } from './bin_assets.js';
const F74ON = () => (typeof location !== 'undefined' && /[?&]f74tri=1/.test(location.search)) || !!globalThis.__apx?.f74tri;   // 12/24 F74：?f74tri の口（URL か globalThis.__apx.f74tri）
const BUSH_LIT = !(typeof location !== 'undefined' && /[?&]k111bush=0/.test(location.search));   // 12/09 F19 茂みの日の裏の透け（?k111bush=0 で前）
// 落ち葉の溜まりの絵（11/11 森）：枯れ葉・杉の落ち葉・小枝を小さく散らし、縁は不揃いに抜く。全戦で一枚を使い回す。
let LITTER_TEX = null;
function litterTex() {
  if (LITTER_TEX) return LITTER_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), R = rng(5153);
  const cols = ['#6b4a2c', '#7a5634', '#5a3d24', '#8a6a3e', '#4a3420', '#7d4a2a', '#66563a'];
  for (let i = 0; i < 420; i++) {
    const a = R() * 6.28, d = Math.pow(R(), 0.8) * 52 * (0.75 + 0.25 * Math.sin(a * 3 + 1.3));
    const px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d;
    x.save(); x.translate(px, py); x.rotate(R() * 6.28);
    x.fillStyle = cols[Math.floor(R() * cols.length)];
    x.globalAlpha = 0.85 + R() * 0.15;
    if (R() < 0.3) x.fillRect(-4, -0.6, 8, 1.2);   // 杉の落ち葉・小枝
    else { x.beginPath(); x.ellipse(0, 0, 2.2 + R() * 2.4, 1 + R() * 1.2, 0, 0, 6.28); x.fill(); }
    x.restore();
  }
  LITTER_TEX = new THREE.CanvasTexture(c);
  LITTER_TEX.colorSpace = THREE.SRGBColorSpace;
  return LITTER_TEX;
}
// 木漏れ日の絵（K169 11/14 束E）：林の陰の濃淡に、葉の隙から落ちる小さな光の楕円を散らす。縁はぼかして四角い板にしない。
//   色は陰（黒）・透かしで濃さを持つ。全戦で一枚を使い回す（竹林の箕作 mkKomorebi と同じ考え）。
let KOMO_TEX = null;
function komorebiTex() {
  if (KOMO_TEX) return KOMO_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), R = rng(7717);
  const rad = g.createRadialGradient(128, 128, 30, 128, 128, 128);
  rad.addColorStop(0, 'rgb(170,170,170)'); rad.addColorStop(0.65, 'rgb(120,120,120)'); rad.addColorStop(1, 'rgb(0,0,0)');
  g.fillStyle = rad; g.fillRect(0, 0, 256, 256);
  // 陰のむら（枝ぶりの濃い所・薄い所）
  for (let i = 0; i < 40; i++) {
    const x = 30 + R() * 196, y = 30 + R() * 196, r = 14 + R() * 30, sp = g.createRadialGradient(x, y, 0, x, y, r);
    const v = R() < 0.5 ? 'rgba(0,0,0,0.35)' : 'rgba(220,220,220,0.25)';
    sp.addColorStop(0, v); sp.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sp; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 光の抜け（日の当たる小さな楕円。日が斜めなので少し伸ばす）
  for (let i = 0; i < 300; i++) {
    const x = R() * 256, y = R() * 256, r = 1.2 + R() * R() * 8, sp = g.createRadialGradient(x, y, 0, x, y, r);
    sp.addColorStop(0, 'rgba(0,0,0,0.95)'); sp.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sp; g.beginPath(); g.ellipse(x, y, r * 1.5, r * (0.6 + R() * 0.4), 0.5 + R() * 0.3, 0, Math.PI * 2); g.fill();
  }
  KOMO_TEX = new THREE.CanvasTexture(c);
  return KOMO_TEX;
}
// 画面の重ね描きの枚数（main.js の WebGLRenderTarget samples と同じ。4 より少ないと alphaToCoverage は網目の点描になる）
const A2C_SAMPLES = 2;
// 11/20 K470 クラウド19（木と森の側）：近くの枝葉の木と遠くの一枚絵が、ある距離（TREE_DETAIL_R）で一度に入れ替わり、
//   歩くと木が急に別物に変わって見えた。帯（R−18〜R−2m）の中だけ両方を描き、同じ点描の閾で近くは消え・遠くは現れる（足すと隙間も重なりも無い）。
//   どちらの側かは描く直前に一つの入れ物へ書く（同じ材質を近くと遠くで分け合っても混ざらない）。描く回数は帯の中の木の分だけ。
const T7IWA = t7def('t7iwa');
import { K1756CAM, K56SEG } from './k1756_c1.js';
import { K2KI, k2Ready, k2Variant, k2Geo, k2Leaf, k2LeafAfter, K2_NEAR, K2_CELL } from './k2_ki.js';   // 01/01 T5 本物の木の形（?k2ki=1）
export const TREE_SIDE = { value: 0 };
const TREE_FADE_R0 = TREE_DETAIL_R - 10, TREE_FADE_R1 = TREE_DETAIL_R - 2;   // 11/20 帯は八m（十六m では金ヶ崎の三角形が六分増えた）
export const TREE_FADE_IN2 = (TREE_DETAIL_R - 12) * (TREE_DETAIL_R - 12);
function treeFadeMat(mat) {
  if (!mat || mat.userData.treeFade) return mat;
  mat.userData.treeFade = true;
  const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    sh.uniforms.uTreeSide = TREE_SIDE;
    sh.vertexShader = 'varying float vTreeD;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 tfW = (modelMatrix * instanceMatrix)[3].xyz;
      #else
        vec3 tfW = modelMatrix[3].xyz;
      #endif
      vTreeD = length(cameraPosition.xz - tfW.xz);`);
    sh.fragmentShader = 'uniform float uTreeSide; varying float vTreeD;\n' + sh.fragmentShader.replace('void main() {', `void main() {
      if (uTreeSide != 0.0) {
        float tfIgn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        float tfCut = ${K2KI ? `uTreeSide > 0.0 ? mix(${(TREE_FADE_R1 - 4).toFixed(1)}, ${TREE_FADE_R1.toFixed(1)}, tfIgn) : mix(${TREE_FADE_R0.toFixed(1)}, ${(TREE_FADE_R1 - 4).toFixed(1)}, tfIgn)` /* 01/01 遠くの絵が出そろってから近くを消す（向きの違う木どうしでも梢が透けない） */ : `mix(${TREE_FADE_R0.toFixed(1)}, ${TREE_FADE_R1.toFixed(1)}, tfIgn)`};
        if (uTreeSide > 0.0 ? vTreeD > tfCut : vTreeD < tfCut) discard;
      }` + (K1756CAM ? `
      if (vK56Occ > 0.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < 0.8 * vK56Occ) discard;` : ''));
    if (K1756CAM) {
      // 12/28 K1756 C1 カメラ（葉の中に入る・岩石城 48 秒は画の真ん中の 25 点が全部木の葉）：カメラと本人を結ぶ線の 3m 内・本人より手前に根の立つ木だけ、
      //   点描で八割まで透かす（木の根の位置で決めるので、一本の木はまとめて透ける。兵・家・石垣には触らない。?k1756c1cam=1 の時だけ）
      sh.uniforms.uK56 = K56SEG;
      sh.vertexShader = 'uniform vec4 uK56; varying float vK56Occ;\n' + sh.vertexShader.replace('vTreeD = length(cameraPosition.xz - tfW.xz);', `vTreeD = length(cameraPosition.xz - tfW.xz);
      { vec2 kc = cameraPosition.xz, kd = uK56.xy - kc; float kl = max(dot(kd, kd), 1.0), kt = dot(tfW.xz - kc, kd) / kl; float kq = length(tfW.xz - (kc + kd * clamp(kt, 0.0, 1.0)));
        vK56Occ = uK56.z * step(0.0, kt) * step(kt, 0.92) * (1.0 - smoothstep(1.5, 3.0, kq)); }`);
      sh.fragmentShader = 'varying float vK56Occ;\n' + sh.fragmentShader;
    }
  };
  mat.customProgramCacheKey = () => pk + '|treeFade' + (K1756CAM ? '|k56' : '');
  mat.needsUpdate = true;
  return mat;
}


// 10/24 kaito：足元の草・田の稲・草むらは全戦で作らない（地面は土と色の絵だけ）
const NO_GRASS = true;
const AUTUMN_LEAF = [0xb0563a, 0xa8482e, 0xc07a3c, 0xc9a046, 0xd0aa52, 0x8e6a3e, 0x9c9a54, 0x86a062];

// 近くの木の葉と木肌の写真（ambientCG・Poly Haven の CC0。置き場の assets/tex に入れた 256〜512 の jpg）。
// 葉は色の絵と透かしの絵を分けて持つ（png より軽い）。読み終わるまでは手描きの絵のまま。
// 透かしの入れ物は最初から白い一画素を置き、写真に替える時に材質を作り直さない（描き始めに止まらない）。
const photoTexCache = new Map();
function photoTex(file, color) {
  if (!photoTexCache.has(file)) {
    // ASTC の使える機械（iPhone）は前もって縮めた絵（tools/astc_js.mjs。上下は返してある）を読み、GPU の記憶を四分の一に
    photoTexCache.set(file, compressedTex(file.replace(/\.jpg$/, ''), { srgb: color, anisotropy: 4 }).catch(() => null).then((c) => c || new THREE.TextureLoader().loadAsync(new URL('../assets/tex/' + file, import.meta.url).href).then((t) => {
      t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = 4;
      return t;
    })).catch(() => null));
  }
  return photoTexCache.get(file);
}
let whiteAlpha = null;
function plainAlpha() {
  if (!whiteAlpha) { whiteAlpha = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); whiteAlpha.needsUpdate = true; }
  return whiteAlpha;
}
const LEAF_PHOTO = { cedar: ['leaf_sugi.jpg', 'leaf_sugi_a.jpg'], broad: ['leaf_zatsu.jpg', 'leaf_zatsu_a.jpg'] };
const BARK_PHOTO = { pine: 'bark_matsu.jpg', broadBark: 'bark_zatsu.jpg' };
// 葉の材質（と影の材質）を写真へ。色・透かしの絵が両方そろった時だけ替える。
function leafPhoto(mats, kind) {
  const files = LEAF_PHOTO[kind];
  if (!files) return;
  for (const m of mats) m.alphaMap = plainAlpha();
  Promise.all([photoTex(files[0], true), photoTex(files[1], false)]).then(([c, a]) => {
    if (!c || !a) return;
    // 杉（10/31 gap_veg3）：一枚の房に小枝の写真を縦横二つずつ並べる。一本の写真の羽を数メートルに引き伸ばすと
    //   大きな羊歯の葉の切り絵に見えた。小さな房が重なる枝に見せる。形・描く回数・絵の数は同じ（写真はこの杉の近い葉だけが使う）。
    // 12/29 K1756-23：雑木の写真も同じ根（一枚の葉が 30cm を超える切り絵）。縦横二つずつ並べて葉を半分の大きさにする
    if (kind === 'cedar' || V2HA) for (const t of [c, a]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(kind === 'cedar' && V2HA && V2N ? 3 : 2); t.needsUpdate = true; }
    // 杉の写真は明るい黄緑の小枝（檜葉に近い）で、林が黄緑の扇の板を重ねた切り絵に見えた（11/2 c_tree_1102c 刀根坂）。
    //   本物の杉の林は暗い青みの深緑。写真に掛ける色を沈め、黄みを抜く（形・描く回数は同じ。影の材質は色を持たない）。
    if (kind === 'cedar') for (const m of mats) if (m.color) m.color.setRGB(0.68, 0.72, 0.8);
    // 雑木の写真も日向で淡い黄緑の板に見えた（小牧の白山林）。少し沈めて葉の緑を深くする。
    if (kind === 'broad') for (const m of mats) if (m.color) m.color.setRGB(0.8, 0.86, 0.8);
    for (const m of mats) { m.map = c; m.alphaMap = a; }
  });
}

// 遠くの林の霞：葉は霞に溶け切らず、霞より一段暗い森の影を残す（霞の中で木が白い板に見えないように）。
// カメラの描く端（150m）の手前で元の霞へ戻し、端で木がぷつりと切れて見えないようにする。
// 手前の木ほど霞を薄く、遠いほど溶かす（手前の林が霞の一色の影絵にならないように。10/29）。
function treeHaze(mat) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = function (sh, r) {
    prev.call(this, sh, r);
    const chunk = THREE.ShaderChunk.fog_fragment, line = 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );';
    if (chunk.lastIndexOf(line) < 0) return;
    const at = chunk.lastIndexOf(line);
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', chunk.slice(0, at) +
      'fogFactor *= mix(mix(0.58, 0.78, smoothstep(30.0, 100.0, fogD)), 1.0, smoothstep(105.0, 145.0, fogD));\n  ' +
      // 11/1 c_veg_far：見上げる山腹・山頂の木は霞を薄く（地形の山肌より白く浮いた淡い切り絵になっていた）。見通しの端の溶け込みは保つ。
      (chunk.includes('fogVis') ? 'fogFactor = max(fogFactor * mix(1.0, 0.55, smoothstep(4.0, 40.0, vFogOff.y)), smoothstep(fogVis * 0.85, fogVis, fogD));\n  ' +
        // 11/5 関ヶ原と写真の霞を並べ：描く端で霞の色へ溶け切った木が、奥の山（霞より一段暗い）より白く浮いた切り絵に見えた（木 185／山 154）。
        //   霞の中の林は奥の山肌と同じかそれより暗い影になる。端へ溶かす色だけ、奥の山の明るさまで沈める
        //   11/8 critic60 真田丸 八1：霧の中の木がまだ白っぽい板の切り抜きに見えた（0.84→0.76）
        'fogC *= mix(1.0, 0.76, smoothstep(fogVis * 0.4, fogVis * 0.95, fogD));\n  ' : '') + chunk.slice(at));
  };
  mat.customProgramCacheKey = () => key + '|treeHaze';
  return mat;
}

// 12/12 クラウド F54 続き（1.11 黒い三角・武田 川中島・二俣・上杉 碓氷ほか、野の石の散らばりのある全戦）：野の岩（rockShape・頂点の色 0x61594d）の
//   日の当たらない面が空の明かりしか受けず、草の地面（明るい地面の作り）の上で画素 20〜40 の真っ黒の塊・平たい台形に見えた（遠目には地面の穴）。
//   岩の色に比べた「底の明るさ」を足す（越前一向の小石と同じ手）。日の当たる面はほぼ同じ・形・数・影は同じ・計算は一画素に足し算一つ。?f54tri=0 で前
const ROCK_OFF = typeof location !== 'undefined' && /[?&]f54tri=0/.test(location.search);
const ROCK_FILL = { get value() { return ROCK_OFF || globalThis.__f54triOff === 1 ? 0 : 0.32; } };
export function rockFill(mat) {   // 12/12 F51：戦ごとの岩の材質（長篠城の崖の岩ほか）にも使えるよう外へ出した（中身は同じ）
  const before = mat.onBeforeCompile;
  mat.onBeforeCompile = function (sh, r) {
    if (before) before.call(this, sh, r);
    sh.uniforms.uRockFill = ROCK_FILL;
    sh.fragmentShader = 'uniform float uRockFill;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uRockFill;');
  };
  const key0 = mat.customProgramCacheKey.bind(mat);
  mat.customProgramCacheKey = () => key0() + '|rockFill';
}
const NEEDLE_OLD = typeof location !== 'undefined' && /[?&]k111leaf=0/.test(location.search);
// K169（kaito 11/11「川と森をもっとリアルに」・12/06 iMac 武将3D）：杉・檜と下草（羊歯）の形を Blender で作った物へ（prototype/tools/k169_tree_b3.py → src/bin/k169_tree.bin）。
//   杉の三つの替えを 杉・檜・杉 に、羊歯の株を Blender の株に。どちらも遠の段（Blender の軽い形）を持ち、遠くでは近い葉房（一本 240〜312 三角）を描かない。
//   絵・材質・置き場・本数・乱数の流れは今のまま（形と焼いた陰だけ）。読み終わる前に建てた戦は前の形。?k169tree=0 で前
// 12/06 立ち上げ係「杉・檜が細く尖った円錐に見えない」→ Blender で樹冠を細い円錐へ直した（輪生十三〜十四段・房を斜めに起こす）。?k169tree=0 で前
const K169TREE = typeof location !== 'undefined' && !/[?&]k169tree=0(&|$)/.test(location.search);
let K169 = null;
if (K169TREE) assetBytes('k169_tree').then((u8) => {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), td = new TextDecoder(), out = {};
  if (td.decode(u8.subarray(0, 4)) !== 'K169') return;
  let o = 8;
  for (let n = dv.getUint32(4, true); n > 0; n--) {
    const ln = dv.getUint32(o, true); o += 4; const name = td.decode(u8.subarray(o, o + ln)); o += (ln + 3) & ~3;
    const nv = dv.getUint32(o, true), ni = dv.getUint32(o + 4, true); o += 8;
    const f = (k) => { const a = new Float32Array(u8.buffer.slice(u8.byteOffset + o, u8.byteOffset + o + k * 4)); o += k * 4; return a; };
    const pos = f(nv * 3), nrm = f(nv * 3), uv = f(nv * 2), col = f(nv * 3);
    const idx = new Uint16Array(u8.buffer.slice(u8.byteOffset + o, u8.byteOffset + o + ni * 2)); o += (ni * 2 + 3) & ~3;
    out[name] = { pos, nrm, uv, col, idx };
  }
  K169 = out;
}).catch(() => { /* 無ければ前の形 */ });
function k169Geo(name) {
  const d = K169 && K169[name];
  if (!d) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(d.col, 3));
  g.setIndex(new THREE.BufferAttribute(d.idx, 1));
  return g;
}
export class WorldVegetation {

  buildVegetation() { for (const _ of this.buildVegetationSteps()); }
  *buildVegetationSteps() {   // K1360：yield 1＝軽い区切り（作る物・順は同じ）
    this.treeCardSavings = 0;
    const R = rng(this.def.seed || 11);
    // 画質「低」（携帯の既定）：作る時間を縮める。木の形の種類・株のためし置き・足もとの草・田の苗・低木を減らす（遠目の見た目は変えない程度に）
    // window.__vegFull を true にすると「低」でも減らさない（前後の見比べ用）
    const lowV = false && !window.__vegFull;
    // 段ごとの作る時間（ミリ秒）を window.__vegTimes に残す（読み込みの重さを調べる係が読む）
    const VT = window.__vegTimes = {}; let vt0 = performance.now();
    const lap = (k) => { const t = performance.now(); VT[k] = Math.round(t - vt0); vt0 = t; };
    const clear = this.def.clear || (() => false);
    const paths = this.def.paths || [];
    const ok = (x, z, pad, rockBand = false) => {
      if (this.castle && castleInside(this.castle, x, z, 8)) return false;   // 曲輪と土塁の上には木を立てない
      if (!rockBand && clear(x, z)) return false;
      for (const p of paths) if (distToPolyline(x, z, p) < pad * (this.def.treePadMul ?? 1)) return false;   // 細い山道は木を道の際まで（def.treePadMul）
      if (this.def.water && x > this.def.water.x - 4 && x < (this.def.water.x2 ?? 1e9) + 3) return false;
      for (const st of this.def.streams || []) if (distToPolyline(x, z, st.pts) < (st.wAt ? st.wAt(x, z) : st.w) * 1.6 + pad * 0.3) return false;
      if (this.def.paddy && this.def.paddy(x, z) > 0.3) return false;
      return true;
    };
    // 木：杉は垂れる枝房、松は枝先の房、広葉樹は重なる葉の塊。形は林全体で使い回す。
    let trees = { sugi: [], matsu: [], broad: [], take: [] };
    const treeCount = this.def.trees ?? 520;
    const extra = this.def.groves || [];
    const place = (x, z, inGrove, fixedKind) => {
      const y = this.heightAt(x, z);
      const s = 0.75 + R() * 0.6;
      const r = R();
      const sg = this.def.sugiAt ? this.def.sugiAt(x, z) : 0;   // 杉林（def.sugiAt：0〜1 で杉の割合を上げる）
      // 土地ごとの樹種の割合。同じ形を共有し、本数と乱数の消費は変えない。
      const cedar = this.def.treeMix?.sugi ?? 0.46 + sg * 0.5;
      const pine = this.def.treeMix?.matsu ?? 0.66 + sg * 0.3;
      const kind = fixedKind ?? (this.def.pineOnly ? 'matsu' : inGrove && r < 0.12 && !sg ? 'take' : r < cedar ? 'sugi' : r < pine ? 'matsu' : 'broad');
      trees[kind].push([x, y, z, s, R()]);
    };
    let tries = 0;
    let placed = 0;
    while (placed < treeCount && tries < treeCount * 12) {
      tries++; if (!(tries & 255)) yield 1;
      const x = (R() * 2 - 1) * (this.half - 4), z = (R() * 2 - 1) * (this.half - 4);
      if (!ok(x, z, 7)) continue;
      const dens = this.def.treePlace ? this.def.treePlace(x, z) : this.def.treeDensity ? this.def.treeDensity(x, z) : 1;   // treePlace：木を置く所だけの濃さ（地面の林の色は treeDensity のまま）
      if (R() > dens) continue;
      place(x, z, false); placed++;
      // 森らしく、近くにもう一、二本
      const cedarGrove = this.def.sugiAt ? this.def.sugiAt(x, z) : 0;
      if (placed < treeCount && R() < 0.45 + cedarGrove * 0.4) { const a = R() * 6.28, d = 3 + R() * 4 - cedarGrove * 2; const x2 = x + Math.cos(a) * d, z2 = z + Math.sin(a) * d; if (ok(x2, z2, 6)) { place(x2, z2, false); placed++; } }
    }
    // 竹林：林の縁のところどころに、竹の藪を固めて置く（竹は一本ずつ散らばらず、藪になって生える）
    if (!this.def.noBamboo) {
      const seeds = Math.round(Math.min(8, treeCount / 70));
      for (let b = 0, tries2 = 0; b < seeds && tries2 < 200; tries2++) {
        const x = (R() * 2 - 1) * (this.half - 10), z = (R() * 2 - 1) * (this.half - 10);
        if (!ok(x, z, 9)) continue;
        b++;
        const n = 5 + Math.floor(R() * 6), sx = 0.7 + R() * 0.8;
        for (let k = 0; k < n; k++) { const a = R() * 6.28, d = Math.sqrt(R()) * 6; const x2 = x + Math.cos(a) * d * sx, z2 = z + Math.sin(a) * d / sx; if (ok(x2, z2, 3)) trees.take.push([x2, this.heightAt(x2, z2), z2, 0.8 + R() * 0.4, R()]); }
      }
    }
    for (const g of extra) {
      for (let k = 0; k < g.n; k++) {
        const a = R() * Math.PI * 2, r = Math.sqrt(R()) * g.r;
        // 指定の並木・竹藪も、既存の樹種別の束と遠景の形を共有する。
        const t = (k + .5) / g.n - .5;
        const x = g.line ? g.x + t * g.line[0] + Math.cos(a) * r : g.x + Math.cos(a) * r * (g.sx || 1);
        const z = g.line ? g.z + t * g.line[1] + Math.sin(a) * r : g.z + Math.sin(a) * r * (g.sz || 1);
        // 指定した戦だけ、追加の林にも道・川岸・空地の条件を適用する。
        if (this.def.clearGroves && !ok(x, z, 6)) continue;
        place(x, z, true, g.kind);
      }
    }
    // 山の森：戦場の中の高い所（比叡山・宇佐山の峰など）を禿げ山にしない。峰ほど濃く木を足す。
    // 別の乱数を使い、上の木・竹・林の位置は変えない。遠い山の木は一枚の絵で描くので重さは小さい。
    {
      const hs = [];
      for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) hs.push(this.heightAt((i / 10 - 1) * (this.half - 6), (j / 10 - 1) * (this.half - 6)));
      const lo = Math.min(...hs), hi = Math.max(...hs), relief = hi - lo;
      const want = relief < 14 ? 0 : Math.round(this.def.slopeTrees ?? Math.min(700, treeCount * 1.3));
      const Q = rng((this.def.seed || 11) * 13 + 7), cut = lo + relief * 0.2;
      let n = 0;
      for (let t = 0; n < want && t < want * 30; t++) {
        const x = (Q() * 2 - 1) * (this.half - 4), z = (Q() * 2 - 1) * (this.half - 4), y = this.heightAt(x, z);
        // 高い所か、急な斜面（田や野にならない山腹）。
        const slope = Math.hypot(this.heightAt(x + 3, z) - this.heightAt(x - 3, z), this.heightAt(x, z + 3) - this.heightAt(x, z - 3)) / 6;
        const up = Math.max((y - cut) / (hi - cut), (slope - 0.22) * 2);
        if (up <= 0 || Q() > 0.25 + up * 0.75 || !ok(x, z, 7)) continue;
        if ((this.def.treePlace || this.def.treeDensity) && Q() > (this.def.treePlace || this.def.treeDensity)(x, z)) continue;
        const sg = this.def.sugiAt ? this.def.sugiAt(x, z) : 0, r = Q();
        const kind = this.def.pineOnly ? 'matsu' : r < (this.def.treeMix?.sugi ?? 0.5 + sg * 0.4) ? 'sugi' : r < (this.def.treeMix?.matsu ?? 0.72 + sg * 0.2) ? 'matsu' : 'broad';
        trees[kind].push([x, y, z, 0.8 + Q() * 0.55, Q()]); n++;
        // 森は寄り合って生える。もう一本を近くに。
        const a = Q() * 6.28, d = 3 + Q() * 3, x2 = x + Math.cos(a) * d, z2 = z + Math.sin(a) * d;
        if (n < want && ok(x2, z2, 6)) { trees[kind].push([x2, this.heightAt(x2, z2), z2, 0.75 + Q() * 0.5, Q()]); n++; }
      }
      this.slopeTreeCount = n;
    }
    // 寄せて足した木・竹・指定の林も、最後に同じ足場で確かめる。
    // 最初の一本の密度だけでは、隣の株が切岸へはみ出す。
    if (this.def.treeFooting) for (const kind of Object.keys(trees)) {
      trees[kind] = trees[kind].filter(([x, , z]) => this.def.treeFooting(this, x, z));
    }
    // 森の縁（kaito 11/11 自然）：林の外側の木は低く細く、奥ほど高く太く。いきなり同じ高さの壁にしない。
    // 8m の内の隣の木の数で大きさだけを掛ける（置き場・本数・乱数・描く回数は変えない）。竹は除く。
    if (!this.def.noForestEdge) {
      const C = 8, cell = new Map(), key = (i, j) => i * 4096 + j;
      const all = [];
      for (const kind of ['sugi', 'matsu', 'broad']) for (const t of trees[kind]) all.push(t);
      for (const t of all) { const k = key(Math.floor(t[0] / C), Math.floor(t[2] / C)); let b = cell.get(k); if (!b) cell.set(k, b = []); b.push(t); }
      for (const t of all) {
        const ci = Math.floor(t[0] / C), cj = Math.floor(t[2] / C);
        let n = 0;
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (const u of cell.get(key(ci + di, cj + dj)) || []) {
          if (u !== t && (u[0] - t[0]) ** 2 + (u[2] - t[2]) ** 2 < C * C) n++;
        }
        t[3] *= 0.8 + 0.34 * Math.min(1, Math.max(0, (n - 1) / 5));
      }
    }
    const winter = !!(this.def.winter || this.def.snow) && !(this.def.sakura > 0 && !this.def.snow);   // K1895：花の戦は葉（花）の付いた木
    const autumn = !!this.def.autumn && !winter && !(this.def.sakura > 0);
    // 山麓の色づきは戦ごとの推定値。形と材質は共用する。
    const autumnLeafMix = THREE.MathUtils.clamp(this.def.autumnLeafMix ?? 1, 0, 1);
    const greenLeaf = new THREE.Color().setRGB(.72, .8, .6);
    const sakura = this.def.snow ? 0 : +this.def.sakura || 0;
    if (sakura) for (const kind of ['sugi', 'matsu']) {   // 山桜：杉と松の一部を雑木（花の木）へ移す。本数・置き場・乱数の並びは同じ（場所の値で選ぶ）
      const stay = [], every = sakura > 0.4 ? 0.3 : 0.12;
      for (const t of trees[kind]) { const h = Math.sin(t[0] * 12.9898 + t[2] * 78.233) * 43758.5453; (h - Math.floor(h) < every ? trees.broad : stay).push(t); }
      trees[kind] = stay;
    }   // K1895（aimi 12/31）：二・三月の雑木のうち花の咲く割合（木は増やさず色だけ替える）
    // 葉：遠くでも葉の塊が痩せて板の形が見えないよう、絵が縮むほど不透明の度合いを上げる。空の映り込みは控えめ（白く浮かないように）
    // 高画質は同じ絵・揺れ・距離の材質を林全体で共有し、型ごとの切り替えを省く。
    const leafMaterials = new Map();
    const k2On = K2KI && k2Ready();   // 01/01 T5：形と絵が読めている戦だけ（読めなければ前の木）
    const lightCedar = true && this.def.lightCedarFoliage;
    // 杉の絵の透明な左右だけを設営時に調べる。縮小時の縁用に八画素残す。
    let cedarLeft = 0, cedarRight = 1;
    // 端は絵を作った時に測った物を使う（iPhone は一戦目の後に生の画素を手放すので、二度目の戦で image.data を読むと支度が止まった・11/23 K626）
    if (lightCedar) {
      const span = leafTex('cedar').userData.alphaSpan;
      if (span) {
        const [left, right, width] = span;
        cedarLeft = Math.max(0, left - 8) / width;
        cedarRight = Math.min(width, right + 9) / width;
      }
    }
    const leafMat = (kind, tint, amp, far = false, cards = false) => {
      const key = `${kind}|${tint}|${amp}|${far}|${cards}`;
      if (leafMaterials?.has(key)) return leafMaterials.get(key);
      const k2 = k2On && !far && !cards && K2_NEAR[kind] ? k2Leaf(kind) : null;   // 01/01 k2_ki：近くの葉は枝房の絵（透かし入りの一枚）
      const opts = { map: k2 || leafTex(kind), color: tint, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide };
      // 五十五メートル先の杉も枝房・色・透かし・風・受ける影を保ち、艶と環境反射だけ省く。
      const material = lightCedar && far && kind === 'cedar'
        ? new THREE.MeshLambertMaterial(opts)
        : liteMat({ ...opts, roughness: 0.9, metalness: 0, envMapIntensity: 0.35 });
      // 携帯（MEM_TIGHT）は縁を柔らかく抜く重ね描き（alphaToCoverage）を使わない：iPhone で森の多い戦の fps が落ちた（10/30 測り foliage2_c）
      const softLeaf = !far && !cards && !MEM_TIGHT;
      const mat = treeHaze(sway(material, amp, 2.5, { after: k2 ? k2LeafAfter(softLeaf ? nearLeafLit : leafLit) : cards ? far ? farTreeLit : nearTreeLit : !far && kind === 'needle' ? v2Pine(softLeaf ? nearLeafLit : leafLit, opts.map) : v2LeafAfter(softLeaf ? nearLeafLit : leafLit, !far && kind === 'broad') }));
      // 近くの葉房は縁を重ね描きの濃淡で柔らかく抜く（切り絵のぎざぎざを消す。描く回数・形は増やさない）
      // 11/8 critic60 山中 39・田野 24：画面の重ね描きは二枚（main.js の ms=2）なので、濃淡が二段の点描になり、近くの葉が網目のように透けた。
      //   重ね描きの濃淡では抜かず、縁を一画素にじませた切り抜き（nearLeafLit の alphaTest）だけにする
      if (softLeaf && A2C_SAMPLES >= 4) mat.alphaToCoverage = true;
      // 近くの杉の枝房・雑木の葉房だけ写真の葉へ（遠くの一枚絵は手描きのまま）。
      if (!k2 && !far && !cards && LEAF_PHOTO[kind]) { mat.userData.leafPhoto = kind; leafPhoto([mat], kind); }
      // 秋の雑木（紅葉）：緑の葉の絵の色味を抜いて明るさだけ残し、株ごとの赤・黄・褐の掛け色で色づかせる（緑の絵に赤を掛けて黒ずませない）。
      if (sakura && (kind === 'broad' || kind === 'treeBroad')) {   // K1895 桜：緑の絵の色味を全部抜き、明るい地にして株ごとの花の色を掛ける
        const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey();
        mat.onBeforeCompile = function (sh, r) {
          prev.call(this, sh, r);
          sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `{ float aL = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = vec3(0.34 + 0.78 * smoothstep(0.0, 0.34, aL)); }
            #include <color_fragment>`);
        };
        mat.customProgramCacheKey = () => pk + '|sakura2';
      }
      if (autumn && (kind === 'broad' || kind === 'treeBroad')) {
        const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey(), k = (0.82 * autumnLeafMix).toFixed(3);
        mat.onBeforeCompile = function (sh, r) {
          prev.call(this, sh, r);
          sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `{ float aL = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(aL * 1.5) * (0.62 + 0.62 * smoothstep(0.12, 0.55, aL)), ${k}); }
            #include <color_fragment>`);
        };
        mat.customProgramCacheKey = () => pk + '|autumnLeaf2' + k;
      }
      // 12/19 クラウド F74（1.11 黒い三角・まとめの照らし・?f74tri=1・既定は切）：葉の板は外向きの法線で照らすので、樹冠の下側の葉は日も空の照り返しも受けず、
      //   下から見ると三色とも 16 未満の真っ黒の角ばった塊になった（墨俣 50・150 秒で兵以外の真っ黒の塊 39〜46・伊達 小浜 e02 ほか）。
      //   葉の明るさに下限を付ける。下限は絵を通さない葉の掛け色（材質の色×頂点・株の色）の 30%（＝暗い緑・赤茶）。絵の色や樹冠の内側の沈めを掛けた後の色に
      //   下限を掛けても、元が真っ黒なので効かなかった（墨俣で確かめた）。日の当たる面・形・絵・描く回数は同じ
      {   // 12/24 F74：実行時の口（globalThis.__apx.f74tri）も URL と OR。組む時に読み、切の鍵は前と同じ
        const F74LEAFK = (+(location.search.match(/[?&]f74leafk=([0-9.]+)/) || [])[1] || 0.3).toFixed(3);   // 下限の割合（墨俣で 0.12 は足りず 0.3 で真っ黒が消えた・?f74leafk で試せる）
        const prev2 = mat.onBeforeCompile, pk2 = mat.customProgramCacheKey();
        mat.onBeforeCompile = function (sh, r) {
          prev2.call(this, sh, r);
          if (!F74ON()) c2LeafFloor(sh); else sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )\n  outgoingLight = max(outgoingLight, diffuse * vColor.rgb * ${F74LEAFK});\n#else\n  outgoingLight = max(outgoingLight, diffuse * ${F74LEAFK});\n#endif\n#include <opaque_fragment>`);
        };
        mat.customProgramCacheKey = () => pk2 + (F74ON() ? '|f74leaf' + F74LEAFK : V2N ? '|v2n' : ''); mat.userData.f74 = true;
      }
      if (leafMaterials) leafMaterials.set(key, mat);
      return mat;
    };
    // 幹：カメラの近くでは網目に抜く。狭い谷では戦の指定で早めに透かす。
    const nearTreeFadeRadius = Math.max(2, this.def.nearTreeFadeRadius ?? 2).toFixed(2);
    const trunkScale = this.def.treeTrunkScale ?? 1;
    const barkMat = (kind) => {
      // 木肌の絵は暗い茶。掛ける色まで茶にすると幹が黒い棒になるので、明るい灰茶を掛ける。
      const drawn = kind === 'broadBark' ? 'cedar' : kind;
      const m = liteMat({ map: barkTex(drawn), vertexColors: true, color: kind === 'bamboo' ? 0xffffff : 0xe2cfb8, bumpMap: barkTex(drawn), bumpScale: 1.5, roughness: 0.95, metalness: 0 });
      // 松は松の皮、雑木は楢の皮の写真へ（杉は前から写真）。読み終わるまでは今の絵。
      // 11/19 クラウド19（八王子の夜・桶狭間の陰の林で、杉の幹が木肌の見えない真っ黒な筒に並んだ）：元は杉の木肌の絵（cedar.jpg）が
      //   平均 sRGB (72,53,36) と松・雑木の写真（100前後）の半分の明るさで、掛け色を通すと線形で 0.05 ほどにしかならなかった。
      //   杉だけ掛け色を 2.5 倍にし、松・雑木の木肌と同じ明るさの帯へそろえる（絵・形・描く回数は同じ）。
      if (kind === 'cedar') m.color.multiplyScalar(2.5);
      if (BARK_PHOTO[kind]) photoTex(BARK_PHOTO[kind], true).then((t) => {
        if (!t) return;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        m.map = t; m.bumpMap = t;
      });
      // 12/24 K1459 クラウド岩村の持ち主（テスター b18：岩村の段7 で、上から見下ろす視点の近くの木の枝が宙の茶色い塊に浮いた）：
      //   戦の指定の nearTreeFadeRadius は鍵にだけ入り、幹は〇・九m 内しか消していなかった。barkNearFade を付けた戦だけ、その半径の内の幹と枝を消す。
      //   消すだけなので描く回数・形は同じ（塗る画素は減る）。?k1459=0 で前
      const barkCut = (this.def.barkNearFade && !(typeof location !== 'undefined' && /[?&]k1459=0/.test(location.search))) ? nearTreeFadeRadius : '0.9';
      // 12/26 K1459 の続き クラウド岩村の持ち主：テスター b18 の茶色い塊は、冬の岩村で葉を落とした雑木の裸枝の冠（下の winter の twig）を、
      //   見下ろしの視点が真上から七m ほどで見た形（塊は画面の真下＝視点の足もとの点の近く・大きく写る）。半径四・五m の外なので残っていた。
      //   barkNearFade の冬の戦だけ、八m 内で視点が五十度より上から見下ろす幹と枝も消す（肩越しの視点では、その角で八m 内に入る木肌は足もとの数m だけで、半径の内とほぼ重なる）。
      //   消すだけなので描く回数・形は同じ。?k1459b=0 で前
      const barkSteep = barkCut !== '0.9' && winter && !(typeof location !== 'undefined' && /[?&]k1459b=0/.test(location.search));
      m.customProgramCacheKey = () => 'barkNear' + nearTreeFadeRadius + '|' + barkCut + (barkSteep ? '|steep' : '');
      m.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          { float nd = length(vViewPosition); if (nd < ${barkCut}) discard;${barkSteep ? ' if (nd < 8.0 && inverseTransformDirection(vViewPosition, viewMatrix).y > 0.77) discard;' : ''} }`);   // 11/8 critic60（八1・志賀 25）：目の前の幹を点の網目で透かすと砂嵐に見えた。網目をやめ、ごく近くだけ消す
        // 遠い幹（11/1 c_veg_far）：明るい灰茶の幹が霞で白く浮き、丸い樹冠の下の細い棒（切り絵の木）に見えた。
        //   奥ほど樹冠の陰の暗さへ沈める。霞も葉と同じ薄め方にそろえる（treeHaze）。
        // 12/18 F54（1.11 黒い三角・九つの家）：日の裏の幹は空と地の照り返しだけになり、暗い木肌では (5,4,2)/255 の真っ黒の楔に写る（二俣・生野山）。
        //   幹だけ照り返しを四倍に（日の当たる側・夜の暗さ・形・絵・描く回数は同じ）。?f54miki=1 で入（既定は前の通り）。
        // 12/23 F54（F74 の見つけ・長篠城 d10 の手前の杉の幹 5022 画素）：日の裏の杉の幹は照り返しも零に近く、四倍にしても (5,4,2) のまま。
        //   照らしの後に、木肌の色の三割を明るさの下限に置く（F74 の木の板の ?f74tri と同じ型。日向の幹は下限より明るいので変わらない）。
        c2Bark(sh);   // 12/29 K1756 C2：同じ考えを既定で入に（夜は弱く。?k1756c2=0 で前）
        if (typeof location !== 'undefined' && /[?&]f54miki=1/.test(location.search)) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += reflectedLight.indirectDiffuse * 3.0;\noutgoingLight = max(outgoingLight, diffuseColor.rgb * 0.3);\n#include <opaque_fragment>');
        sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb *= mix(1.0, 0.5, smoothstep(25.0, 80.0, length(vViewPosition)));
          ${typeof location !== 'undefined' && /[?&]armortex=0/.test(location.search) ? '' : `
          // 11/17 K358（桶狭間の林：近い幹が橙茶の一色に浮き、七角の筒が平たい三角の板に見えた）：木肌の色の彩りを抑えて少し沈め、
          //   面の向き（画面の微分の法線）で日の当たる側と陰の側の差を付ける。形・材質・描く回数は同じ。?armortex=0 で前
          diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), diffuseColor.rgb, 0.62) * 0.86;
          { vec3 bN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); vec3 bL = normalize((viewMatrix * vec4(-0.45, 0.6, 0.4, 0.0)).xyz);
            diffuseColor.rgb *= 0.78 + 0.32 * clamp(dot(bN, bL) * 0.5 + 0.5, 0.0, 1.0); }`}`);
      };
      treeHaze(m);
      return m;
    };
    // 葉の板：外向きの法線にして、塊が丸く照らされるようにする
    const card = (parts, cx, cy, cz, w, h, ry, rx, ox, oy, oz, fold = false, needle = false, roll = 0) => {
      // 杉は同じ四面を長さ方向へ割り当て、枝先の垂れを作る。
      // 遠景・低画質は従来の二面で、枝先の細まりだけを残す。
      const g = new THREE.PlaneGeometry(w, h, fold ? 2 : 1, 1);
      // 葉房を浅い山形へ折る。横から見ても一枚の線へ消さない。
      // 読込時の共有形だけを変え、材質・描画回数・毎コマの処理は増やさない。
      if (needle) {
        const p = g.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const t = p.getY(k) / h + 0.5;
          const spread = 0.75 - t * 0.2 + Math.sin(t * Math.PI) * 0.35;
          // 根元は枝へ絞り、葉の重なる中央を膨らませ、先を下へ反らす。
          // 左右の葉先を逆へひねり、同じ四面でも横から厚みを残す。
          // 中央の折り目も重ね、軽量化した葉房の厚みを面数を増やさず保つ。
          const ridge = p.getX(k) / (w * 0.5);
          p.setXYZ(k, p.getX(k) * spread + w * 0.06 * t * t,
            p.getY(k), w * (0.32 * t * t
              + ridge * (0.10 + t * 0.12)
              + (fold ? (1 - Math.abs(ridge)) * 0.3 : 0)));
        }
      } else if (fold) {
        const p = g.attributes.position;
        // 同じ六頂点を舟形に曲げる。直線の上下縁と一枚の折り板を葉房の輪郭へ残さない。
        for (let k = 0; k < p.count; k++) {
          const side = p.getX(k) / (w * 0.5), top = p.getY(k) / h;
          p.setXYZ(k, p.getX(k) * (top > 0 ? 0.78 : 1),
            p.getY(k) + h * (side * side * 0.18 + side * 0.08),
            (1 - Math.abs(side)) * w * 0.17 + side * top * w * 0.16);
        }
      }
      if (needle && lightCedar) {
        // 折り目の各段を同じ面の上で切り詰め、絵の座標も合わせる。
        // 葉の幅・反り・面数・影の束は増やさず、透明な余白の画素処理を減らす。
        const p = g.attributes.position, uv = g.attributes.uv;
        for (let k = 0; k < p.count; k++) {
          const u = uv.getX(k), cropped = cedarLeft + u * (cedarRight - cedarLeft);
          const t = p.getY(k) / h + 0.5;
          const spread = 0.75 - t * 0.2 + Math.sin(t * Math.PI) * 0.35;
          // 切り詰めた縁の折り目も同じ場所へ移す。元の幅のままの折れで板を裂かない。
          const ridge = (cropped - 0.5) * 2;
          p.setXYZ(k, (cropped - 0.5) * w * spread + w * 0.06 * t * t, p.getY(k),
            w * (0.32 * t * t + ridge * (0.10 + t * 0.12)
              + (fold ? (1 - Math.abs(ridge)) * 0.3 : 0)));
          uv.setX(k, cropped);
        }
      }
      // 切り詰めた後の縁を湾曲させ、同じ四面で棚板のような水平の切り口を崩す。
      if (needle) {
        const p = g.attributes.position, uv = g.attributes.uv;
        for (let k = 0; k < p.count; k++) {
          const ridge = (uv.getX(k) - .5) * 2, t = uv.getY(k);
          p.setY(k, p.getY(k) + w * ridge * ridge * (.10 + t * .08));
        }
      }
      if (roll) g.rotateZ(roll);
      g.rotateX(rx); g.rotateY(ry); g.translate(cx, cy, cz);
      const n = g.attributes.normal, p = g.attributes.position, shade = new Float32Array(p.count * 3);
      // 11/2 c_veg_near：房ごとに明るさと色味を散らす（同じ明るさ・同じ緑の葉の板が並ぶ切り絵に見せない）。乱数の流れは使わない。
      const hq = Math.sin(cx * 12.9898 + cy * 78.233 + cz * 37.719) * 43758.5453, hv = hq - Math.floor(hq), hw = (hq * 7.13) - Math.floor(hq * 7.13);
      const cardK = (needle ? 0.66 : 0.78) + (needle ? 0.46 : 0.34) * hv, cardR = (needle ? 0.88 : 0.95) + 0.1 * hw, cardB = 1.05 - 0.1 * hw;
      for (let k = 0; k < p.count; k++) {
        const v = new THREE.Vector3(p.getX(k) - ox, (p.getY(k) - oy) * 0.6, p.getZ(k) - oz).normalize();
        n.setXYZ(k, v.x, Math.max(0.25, v.y + 0.35), v.z);
        // 葉の塊の下側は枝葉の重なりで暗く。遠くでも面の厚みを残す。
        // 杉は枝元の重なりを暗く、外へ伸びる葉先を明るくする。
        // 絵や光源を増やさず、板全体が同じ明るさに見えるのを避ける。
        const light = needle
          // 12/04 F09：枝元の三割も上の重なりの一つ。枝元を四割六分へ（葉先は同じ・枝元から葉先への濃淡は残す。world_vegetation_materials.js crownShade の書き付け。?k111leaf=0 で前）
          ? (NEEDLE_OLD ? 0.3 + g.attributes.uv.getY(k) * 0.52 : 0.46 + g.attributes.uv.getY(k) * 0.38) + Math.max(0, v.y) * 0.12
          : 0.58 + Math.max(0, v.y) * 0.32
            + 0.1 * Math.sin(p.getX(k) * 2.3 + p.getZ(k) * 1.7 + cy);
        shade[k * 3] = light * 0.98 * cardK * cardR; shade[k * 3 + 1] = light * cardK; shade[k * 3 + 2] = light * 1.02 * cardK * cardB;
      }
      g.normalizeNormals();
      g.setAttribute('color', new THREE.BufferAttribute(shade, 3));
      parts.push(g);
    };
    const T = rng(4242);
    // 幹と枝の筒の、埋まって見えない蓋（地面の下の根元・幹の中の枝の付け根・葉の房の中の端）を形から外す。
    //   置く前の筒（上が +y）で、法線が真上（top）・真下（bottom）の面だけを落とす
    const capless = (g, top, bottom) => {
      const N = g.attributes.normal, I = g.index;
      if (!N || !I) return g;
      const keep = [];
      for (let t = 0; t < I.count; t += 3) {
        const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2), y = N.getY(a);
        if (Math.abs(y) > 0.999 && N.getY(b) === y && N.getY(c) === y && (y > 0 ? top : bottom)) continue;
        keep.push(a, b, c);
      }
      g.setIndex(keep);
      return g;
    };
    const makeVariant = (function* (kind) {
      const bark = [], leaves = [], farLeaves = [];
      let cedarCore = null, needleGeo = null;
      // 共通の杉は透ける枝葉の房で組み、大きな多角形の面を輪郭に出さない。
      // 高遠を含む各戦で共有し、専用の樹冠を指定した戦はその作りを使う。
      // 閉じた多面体の樹冠（solidFoliage）は角ばった塊に見えるので、共通の葉房にそろえる（10/29 イラスト感をなくす）。
      // 10/30 c_veg_q：写真の葉房の杉（比叡山・越前で整えた作り）を全戦の既定に。枝房の板を張る古い杉は cedarBoughs:false の戦だけ。
      const naturalNeedles = kind === 'sugi' && this.def.cedarBoughs !== false;
      // 松・雑木の共通形も葉房にする。専用の閉じた樹冠を指定した戦は保つ。
      const naturalCrowns = (kind === 'matsu' || kind === 'broad') && !this.def.branchFoliage;
      if (kind === 'sugi') {
        const H = 10 + T() * 7;
        // 細い幹の頂は梢へ尖らせ、平らな切り口を残さない。
        const tr = capless(new THREE.CylinderGeometry(this.def.layeredNeedles ? 0.07 * trunkScale : trunkScale < 1 ? 0 : 0.13, 0.38 * trunkScale, H, this.def.templeNeedles ? 10 : 7), false, true); tr.translate(0, H / 2, 0); bark.push(tr);
        // 下枝から頂まで葉を重ね、低画質でも幹だけの柱にしない。
        const c0 = H * ((naturalNeedles ? 0.18 : 0.22) + T() * 0.06), R0 = 2.2 + T() * 0.7;
        const tiers = lowV ? 4 : 6, step = (H - c0) / tiers;
        // 11/5 岩村・桶狭間（写真の杉林と並べ）：葉房の板の間から黒い幹と空が抜け、幹に細い羽を数枚付けた魚の骨に見えた。
        //   本物の杉は内側の枝葉が暗い塊になって幹を隠す。葉房の内側に細い暗い芯（七角の錐・二十八面ほど）を置く。輪郭は葉房が受け持つ。
        if (naturalNeedles) {
          const ch = H - c0 * 0.8, cone = new THREE.CylinderGeometry(0.12, R0 * 0.36, ch, lowV || MEM_TIGHT ? 5 : 7, lowV || MEM_TIGHT ? 1 : 2, true);   // 携帯は十面
          const cp = cone.attributes.position;
          for (let q = 0; q < cp.count; q++) {
            const x = cp.getX(q), z = cp.getZ(q), y = cp.getY(q), a = Math.atan2(z, x);
            const bump = 1 + 0.18 * Math.sin(a * 3 + H) + 0.12 * Math.sin(y * 1.3 + a * 2);
            cp.setXYZ(q, x * bump, y, z * bump);
          }
          cone.translate(0, c0 * 0.8 + ch / 2, 0); cone.computeVertexNormals();
          // 色は内側の枝葉の陰（明るいと多角の面が見える）
          const cc = new Float32Array(cp.count * 3);
          for (let q = 0; q < cp.count; q++) { const t = (cp.getY(q) - c0 * 0.8) / ch, v = 0.15 + t * 0.09; cc[q * 3] = v; cc[q * 3 + 1] = v; cc[q * 3 + 2] = v; }
          cone.setAttribute('color', new THREE.BufferAttribute(cc, 3));
          cedarCore = cone;
        }
        for (let k = 0; k < tiers; k++) {
          yield 1;
          const broken = !!this.def.brokenNeedleTiers;
          const t = k / (tiers - 1), r = R0 * (1 - t * 0.76) * (broken ? 0.88 + 0.16 * Math.sin(k * 2.7 + H) : 1);
          if (naturalNeedles) {
            const cy = c0 + step * (0.5 + k + 0.16 * Math.sin(k * 2.7 + H)), phase = k * 2.4 + H;
            // 新しく葉房へ替える杉は葉だけの乱数を使う。幹・枝の形と矢の当たりを保つ。
            const F = this.def.raggedNeedles ? T : rng(Math.floor(H * 10000) + k * 97);
            // 葉の根元から先へ向かう軸を、幹から外へ伸びる枝とそろえる。
            // 縦長の板が並ぶ樹冠を避け、斜めに張る枝房の間から幹と空を見せる。
            // 高画質でも一段二十面。形と絵は全ての株で使い回す。
            const count = lowV ? 4 : 5;
            // 指定した戦だけ葉房を起こす。横から薄い切れ端になるのを避ける。
            const pitch = this.def.cedarBoughPitch ?? 1.05;
            const width = this.def.cedarBoughWidth ?? 1.12;   // 10/31 gap4_veg：既定の房を少し広げ、房の間に空が抜けて一枚ずつの切り絵に見えるのを減らす（面数は同じ）
            for (let j = 0; j < count; j++) {
              const a = phase + j * Math.PI * 2 / count, d = r * (0.3 + F() * 0.2);
              // 輪生する枝も同じ棚の高さへ並べない。追加の乱数を使わず、幹と配置を保つ。
              const stagger = Math.sin(a * 1.73 + k * 2.1) * step * 0.32;
              card(leaves, Math.sin(a) * d, cy + stagger + (F() - 0.5) * step * 0.7, Math.cos(a) * d,
                r * (0.85 + F() * 0.25) * width, Math.max(r * 1.65, step * (1.85 + F() * 0.3)),
                a, pitch + (F() - 0.5) * 0.65, 0, cy, 0, !lowV, true, Math.sin(a * 2.7 + k) * 0.68);
            }
            // 近くの杉は枝房の間に内側の房を三つ足し、幹の透けた細い棒に見せない（一本に面が七十ほど増えるだけ。遠くは一枚の絵のまま）。
            // 別の乱数を使い、幹・枝の形と矢の当たりは変えない。
            if (!lowV && !MEM_TIGHT && !this.def.cardTreesNear) {   // 携帯は内側の房を足さない（重さを増やさない）
              const E = rng(Math.floor(H * 7919) + k * 131 + 7);
              // 11/2 c_tree_1102c：寝かせた枝房の段の間に空が抜け、平たい皿を積んだ切り絵に見えた（刀根坂・木ノ芽峠）。
              //   内側の房を五つにし、後の二つは垂らして段の間を葉の陰で埋める（樹冠が一つの葉の塊に見える）。
              for (let j = 0; j < 5; j++) {
                const a = phase + (j + 0.5) * Math.PI * 2 / (j < 3 ? 3 : 2) + (E() - 0.5) * 0.5 + (j < 3 ? 0 : 0.9), d = r * (0.15 + E() * 0.15);
                card(leaves, Math.sin(a) * d, cy + (E() - 0.5) * step * 0.6 - (j < 3 ? 0 : step * 0.45), Math.cos(a) * d,
                  r * (0.75 + E() * 0.2) * width, Math.max(r * 1.4, step * (1.6 + E() * 0.3)),
                  a, (j < 3 ? pitch * 0.8 : pitch * 0.45) + (E() - 0.5) * 0.5, 0, cy, 0, true, true, Math.sin(a * 2.3 + k) * 0.5);
              }
            }
            // 遠景も同じ方向と傾斜。三方向の板だけで枝張りを残す。
            // def.farCedarPitch：遠景の房だけ垂らす（寝かせた三枚が霞の中で横に並ぶ板の棚に見えた戦。10/30）。
            for (let j = 0; j < 3; j++) {
              const a = phase + j * Math.PI * 2 / 3, d = r * 0.4;
              card(farLeaves, Math.sin(a) * d, cy + Math.sin(a * 1.73 + k * 2.1) * step * 0.32, Math.cos(a) * d,
                r * 1.25 * width, Math.max(r * 1.65, step * 2.0), a, (this.def.farCedarPitch ?? (this.def.cedarBoughPitch == null ? 1.0 : pitch + 0.2)) + Math.sin(a + k) * 0.3, 0, cy, 0, false, true, Math.sin(a * 2.7 + k) * 0.48);
            }
            continue;
          }
          if (this.def.branchFoliage) {
            // 杉の枝先を輪生させ、円錐の面を葉の絵で抜いた房へ替える。
            // 房は上下にずらし、段の水平な縁と同心円の輪郭を残さない。
            const cy = c0 + step * 0.5 + k * step;
            // 枝房を幹の同心円から外す。面数は保ち、片側の長枝と欠けた枝先を作る。
            const lean = k * 1.9 + H, offX = Math.cos(lean) * r * 0.22, offZ = Math.sin(lean) * r * 0.22;
            for (let j = 0; j < (lowV ? 6 : 9); j++) {
              const a = j * 2.4 + k * 1.7, d = r * (0.35 + T() * 0.42);
              const branch = 0.76 + 0.24 * Math.cos(a - lean);
              // 本流の不ぞろいな枝張りに、葉房の細まり・反り・枝元の陰影を重ねる。
              card(leaves, offX + Math.cos(a) * d * branch,
                cy + (T() - 0.5) * step * 0.8 - d * 0.18, offZ + Math.sin(a) * d * branch,
                r * (0.85 + T() * 0.5) * branch, step * (1.2 + T() * 0.5),
                // 枝房は幹から外へ寝かせる（写真の杉の葉を立てると、幹に平らな羽を挿したように見えた。10/30）。
                // 指定した戦はさらに水平へ。乱数の回数と面数は従来のまま。
                Math.PI / 2 - a,
                (this.def.slopingNeedleBoughs ? 1.25 : 1.0) + (T() - 0.5) * 0.4,
                offX, cy, offZ, this.def.foldedNeedleCards, true);
            }
            continue;
          }
          // 共通の杉：円錐の水平な裾を閉じた葉房へ替える。面数は従来以下。
          // 近景と遠景を同じ式で作り、距離が変わっても枝の張り・垂れを保つ。
          const needleLayer = (segments, rings) => {
            const layer = new THREE.SphereGeometry(1, segments, rings);
            const lp = layer.attributes.position;
            for (let q = 0; q < lp.count; q++) {
              const x = lp.getX(q), y = lp.getY(q), z = lp.getZ(q);
              const edge = Math.hypot(x, z), a = Math.atan2(z, x);
              // 上を細く、下枝を広く。方位と段ごとに房をずらし、同心円を崩す。
              // 極では変形をゼロにし、重複頂点の継ぎ目を閉じたままにする。
              const branch = Math.sin(a * 3 + k * 1.7 + H);
              // 枝側の段ごとの欠けと垂れを、閉じた葉房にも残す。近景・遠景で式を共有する。
              const ragged = this.def.raggedNeedles ? 0.12 * Math.cos(a * 5 + k * 1.7) + 0.08 * Math.cos(a * 3 - y * 2) : 0;
              const spread = (1 - y * 0.38) * (1 + edge * (branch * 0.22 + 0.1 * Math.cos(a * 2 - k) + ragged));
              const droop = edge * edge * (0.16 + (broken ? 0.16 : 0)) * (0.5 + 0.5 * branch) + Math.abs(ragged) * edge * 0.3;
              const layered = this.def.layeredNeedles ? 1 + edge * 0.12 : 1;
              lp.setXYZ(q, x * r * spread * layered + y * r * 0.1,
                (y - droop) * step * 1.075, z * r * spread * layered);
            }
            layer.computeVertexNormals();
            layer.rotateY(k * 2.4);
            layer.translate(Math.sin(k * 2.4) * r * 0.18,
              c0 + step * 0.55 + k * step + step * 0.14 * Math.sin(k * 2.1 + H),
              Math.cos(k * 2.4) * r * 0.18);
            return layer;
          };
          leaves.push(needleLayer(lowV ? 6 : 9, this.def.raggedNeedles ? 5 : lowV && !this.def.layeredNeedles ? 2 : 3));
          // 五十五メートル先は輪郭を残し、房の内側の細分だけを省く。
          // 枝房を残す戦は中距離も三段にし、上下二つの三角面の折れ目を和らげる。
          farLeaves.push(needleLayer(this.def.nearCedarBranches ? 7 : 5, this.def.nearCedarBranches ? 3 : 2));
        }
        if (this.def.thickTrees || this.def.branchTrees || this.def.templeNeedles) for (let k = 0; k < 6; k++) {
          // 葉房のある段へ短い枝をつなぐ。裸の水平な棒を段違いに並べない。
          const level = naturalNeedles ? k * (tiers - 1) / 5 : k;
          const a = level * 2.4 + (naturalNeedles ? H : 0);
          const y = naturalNeedles ? c0 + step * (0.5 + level + 0.16 * Math.sin(level * 2.7 + H))
            : c0 + (H - c0) * (0.12 + k * 0.1);
          const r = R0 * (0.8 - k * 0.08) * (naturalNeedles ? 0.7 : 1);
          const rise = naturalNeedles ? -r * (0.12 + 0.15 * Math.sin(a)) : 0;
          const br = capless(new THREE.CylinderGeometry(0.05, 0.13, Math.hypot(r, rise), 5), true, false);
          br.rotateZ(Math.PI / 2 + Math.atan2(rise, r)); br.rotateY(-a);
          br.translate(Math.cos(a) * r / 2, y + rise / 2, Math.sin(a) * r / 2); bark.push(br);
        }
      } else if (kind === 'matsu') {
        // 曲がった幹と、枝先の平たい葉の雲
        let x = 0, z = 0, y = 0;
        const lean = T() * 6.28, H = 7 + T() * 4;
        for (let k = 0; k < 4; k++) {
          const nx = x + Math.cos(lean + k * 0.7) * 0.6, nz = z + Math.sin(lean + k * 0.7) * 0.6, ny = y + H / 4;
          const seg = capless(new THREE.CylinderGeometry((k === 3 && trunkScale < 1 ? 0 : 0.2 - k * 0.03) * trunkScale, (0.28 - k * 0.03) * trunkScale, H / 4 + 0.1, 6), false, k === 0);
          const dir = new THREE.Vector3(nx - x, ny - y, nz - z);
          seg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
          seg.translate((x + nx) / 2, (y + ny) / 2, (z + nz) / 2);
          bark.push(seg);
          x = nx; y = ny; z = nz;
        }
        // 三〜四段に枝を分け、枝先ごとに厚みのある葉の房を置く。
        const tiers = lowV ? 3 : 4;
        for (let c = 0; c < tiers; c++) {
          const cy = H * (0.48 + c / (tiers - 1) * 0.49);
          for (let j = 0; j < 2; j++) {
            const a = c * 2.4 + j * 2.7, d = (1.5 + T() * 0.9) * (1 - c * 0.13);
            // 三方ヶ原の松は左右の枝を同じ高さにそろえず、棚状の段を崩す。
            const branchY = cy + (this.def.raggedPineCrowns || this.def.branchFoliage ? Math.sin(a * 1.7 + H) * H * 0.055 : 0);
            const cx = x * (cy / H) + Math.cos(a) * d, cz = z * (cy / H) + Math.sin(a) * d;
            const rise = this.def.raggedPineCrowns || this.def.branchFoliage ? branchY - cy + 0.2 : 0;
            const br = capless(new THREE.CylinderGeometry(0.05, 0.1, Math.hypot(d, rise), 5), true, true);
            // 高さを散らした葉房へ、幹から枝をつなぐ。水平な黒い切れ端を残さない。
            br.rotateZ(Math.PI / 2 + Math.atan2(rise, d)); br.rotateY(-a);
            br.translate(x * (cy / H) + Math.cos(a) * d / 2, branchY - 0.2 - rise / 2, z * (cy / H) + Math.sin(a) * d / 2); bark.push(br);
            const crown = new THREE.IcosahedronGeometry(1, lowV ? 0 : 1);
            crown.scale(1.5 + T() * 0.5, 0.65 + T() * 0.2, 1.25 + T() * 0.4);
            crown.rotateY(a); crown.translate(cx, branchY, cz); leaves.push(crown);
          }
        }
      } else if (kind === 'broad') {
        const H = 5 + T() * 3;
        const tr = capless(new THREE.CylinderGeometry(0.16 * trunkScale, 0.32 * trunkScale, H, 7), !winter, true); tr.translate(0, H / 2, 0); bark.push(tr);
        // 11/5 関ヶ原（野の雑木と写真を並べ）：細い幹の上に小さな丸い冠が載る棒付きの飴に見えた。本物の野の雑木は高さの六〜七割が葉で、冠は低く広い。
        //   枝の付け根と冠を下げ、冠を広げる（乱数の回数・幹の形・当たりは同じ）。
        const crownLow = winter ? 0 : 1;
        // 12/29 K1756-23：傾きの向きが逆で、太い切り口が外の下へ垂れた裸の棒が冠の裾に三本見えていた → 付け根を幹へ・細い先を冠の中へ（面の数は同じ）
        for (let k = 0; k < 3; k++) { const a = T() * 6.28; const br = new THREE.CylinderGeometry(0.06, 0.12, 2.2, 5); br.rotateZ(V2HA ? -0.8 : 0.8); br.rotateY(a); br.translate(Math.cos(a) * 0.6, H * (0.85 - crownLow * 0.15), -Math.sin(a) * 0.6); bark.push(br); }
        // 葉の塊の中へ伸びる上の枝。葉の隙間から枝が見え隠れし、幹の上に丸い塊が浮いて見えないように（乱数は使わない）。
        if (!winter && !MEM_TIGHT) for (let k = 0; k < 3; k++) {   // 携帯は葉の塊の中の枝を省く（ほぼ葉に隠れる。三角を減らす）
          const a = k * 2.1 + H, br = capless(new THREE.CylinderGeometry(0.035, 0.08, 2.6, 4), true, true);
          br.rotateZ(V2HA ? -0.95 : 0.95); br.rotateY(a); br.translate(Math.cos(a) * 0.95, H + 0.7, -Math.sin(a) * 0.95); bark.push(br);
        }
        const cy = H + 1.2 - crownLow * H * 0.15, R0 = (2.4 + T() * 0.8) * (1 + crownLow * 0.2);   // 冠の裾は兵の頭より上（2.2m 以上）
        // 秋に紅葉する広葉樹は冬に落葉する。杉・松・竹の葉は残す。
        // 細枝は読み込み時に一度作り、裸枝の同じ形を林全体で使い回す。
        if (winter) {
          const twig = (ax, ay, az, bx, by, bz, r) => {
            const dir = new THREE.Vector3(bx - ax, by - ay, bz - az);
            const br = new THREE.CylinderGeometry(r * 0.3, r, dir.length(), 4);
            br.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
            br.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
            bark.push(br);
          };
          for (let k = 0; k < 3; k++) {
            const a = k * Math.PI * 2 / 3, r = 1.8 + T() * 0.6;
            const bx = Math.cos(a) * r, bz = Math.sin(a) * r, by = H + 0.9;
            twig(0, H * 0.7, 0, bx, by, bz, 0.09);
            for (let j = 0; j < 3; j++) {
              const t = 0.45 + j * 0.2, px = bx * t, pz = bz * t, py = H * 0.7 + (by - H * 0.7) * t;
              const angle = a + (j % 2 ? -0.65 : 0.65);
              twig(px, py, pz, px + Math.cos(angle) * 1.2, py + 0.7, pz + Math.sin(angle) * 1.2, 0.035);
            }
          }
        }
        for (let k = 0; k < (winter ? 0 : 5); k++) {
          const a = k * 2.4, r = k === 4 ? 0 : R0 * 0.52;
          const crown = new THREE.IcosahedronGeometry(1, lowV ? 0 : 1);
          crown.scale(R0 * 0.7, R0 * (0.62 + T() * 0.15) * (1 + crownLow * 0.1), R0 * 0.68);
          crown.translate(Math.cos(a) * r, cy + (k === 4 ? R0 * 0.5 : (T() - 0.5) * 0.8), Math.sin(a) * r);
          leaves.push(crown);
        }
      } else {
        // 竹（10/30 本物の竹藪）：細い稈を何本も束ね、稈は外へ傾いて梢ほど弓なりにしなる。
        // 葉は上の三分の一だけに、稈に沿って垂れる笹の房。下は稈だけが林立して見える。
        for (let k = 0; k < 9; k++) {
          const a = T() * 6.28, d = T() * 1.2, H = 9 + T() * 4;
          const cx = Math.cos(a) * d, cz = Math.sin(a) * d;
          const out = Math.atan2(cz, cx) + (T() - 0.5) * 0.8, lean = 0.03 + T() * 0.05, bow = 0.06 + T() * 0.08;
          const ox = Math.cos(out), oz = Math.sin(out);
          const at = (t) => [cx + ox * H * (lean * t + bow * t * t * t), H * t * (1 - bow * 0.3 * t * t), cz + oz * H * (lean * t + bow * t * t * t)];
          const cul = new THREE.CylinderGeometry(0.04, 0.065, H, 5, 4, true); cul.translate(0, H / 2, 0);
          // 10/30 c_veg_q：稈の肌の節（絵の四本の帯）を三十五cmおきに繰り返す（十mの稈に節が四つだけの棒に見せない）。
          { const uv = cul.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setY(q, uv.getY(q) * H / 1.4); }
          const cp = cul.attributes.position;
          for (let q = 0; q < cp.count; q++) { const t = cp.getY(q) / H, [px, py, pz] = at(t); cp.setXYZ(q, cp.getX(q) + px, py, cp.getZ(q) + pz); }
          cul.computeVertexNormals(); bark.push(cul);
          for (let q = 0; q < (lowV ? 4 : 6); q++) {
            const t = 0.58 + (q + T()) / (lowV ? 4 : 6) * 0.4, [px, py, pz] = at(t), side = out + (q % 2 ? 1.2 : -1.2) + (T() - 0.5) * 0.6, r = 0.45 + T() * 0.3;
            card(leaves, px + Math.cos(side) * r, py - 0.35, pz + Math.sin(side) * r, 1.5, 1.6, Math.PI / 2 - side, 0.25 + T() * 0.35, px, py + 0.6, pz, true);
          }
        }
      }
      // 根張り：幹の根元を少し太らせて地面の下まで伸ばす。斜面の下側で幹が浮いて見えないように。
      if (kind !== 'take') {
        const base = (kind === 'sugi' ? 0.38 : kind === 'broad' ? 0.32 : 0.28) * trunkScale;
        const flare = capless(new THREE.CylinderGeometry(base, base * 1.45, 1.4, 7), true, true);
        flare.translate(0, -0.5, 0); bark.push(flare);
      }
      const leafBoughs = this.def.branchFoliage && (kind === 'matsu' || kind === 'broad');
      if (leafBoughs || naturalCrowns) {
        // 松・雑木は折った枝葉を上下に組む。房の腹にも頂点を置き、平板の縁と一色の塊を崩す。
        const crowns = leaves.splice(0);
        const boughCount = this.def.foldedNeedleCards ? (lowV ? 4 : 6) : (lowV ? 3 : 4);
        for (const g of crowns) {
          g.computeBoundingBox();
          const center = g.boundingBox.getCenter(new THREE.Vector3()), size = g.boundingBox.getSize(new THREE.Vector3());
          if (naturalCrowns) {
            // 房ごとの乱数に閉じ、幹・枝と矢の当たりの形は変えない。
            const raggedPine = kind === 'matsu' && this.def.raggedPineCrowns;
            const F = rng(Math.floor((center.y + size.x) * 10000));
            const count = lowV ? 3 : 5, phase = F() * Math.PI * 2;
            for (let j = 0; j < count; j++) {
              const a = phase + j * 2.4, d = j === 0 ? 0 : 0.2 + F() * 0.13;
              // 少し折った葉房を互い違いに重ねる。球の面を見せず、枝間に空を残す。
              // 11/21 K470 クラウド19（司令塔：三方ヶ原の松も値だけで平たい段に）：松の房は上下の散らしを三分の一にし、板をほぼ水平に寝かせて
              //   枝ごとの平たい葉の雲にする（乱数の消費順・枚数・材質は同じ）。
              const pineTier = kind === 'matsu';
              card(leaves, center.x + Math.cos(a) * size.x * d * (pineTier ? 1.15 : 1),
                center.y + (F() - 0.5) * size.y * (raggedPine ? 0.9 : 0.5) * (pineTier ? 0.35 : 1), center.z + Math.sin(a) * size.z * d * (pineTier ? 1.15 : 1),
                size.x * ((raggedPine ? 0.5 : 0.8) + F() * 0.15) * (pineTier ? 1.5 : 1), size.y * ((raggedPine ? 1.8 : 1.1) + F() * 0.2) * (kind === 'broad' ? 0.82 : 1),
                // 11/18 クラウド19（岩崎の手前の雑木が縦に垂れた葉の幕に見えた）：雑木の房は互い違いに斜めへ寝かせ、枝ごとに張る葉の層にする。乱数の回数・枚数は同じ。
                a, kind === 'broad' ? (j % 2 ? -1 : 1) * (0.5 + F() * 0.4) : pineTier ? (j % 2 ? -1 : 1) * (1.3 + (F() - 0.5) * 0.3) : (F() - 0.5) * 1.1, center.x, center.y, center.z, !lowV || raggedPine, false,
                raggedPine ? Math.sin(a * 1.7 + phase) * 0.6 : 0);
            }
            // 遠くも三房のまま。房を同じ中心へ重ねず、横長の板の輪郭を分ける。
            for (let j = 0; j < 3; j++) {
              const a = phase + j * Math.PI * 2 / 3;
              card(farLeaves, center.x + (raggedPine ? Math.cos(a) * size.x * 0.2 : 0),
                center.y + (raggedPine ? Math.sin(phase + j * 2.4) * size.y * 0.5 : 0),
                center.z + (raggedPine ? Math.sin(a) * size.z * 0.2 : 0),
                size.x * (raggedPine ? 0.58 : 1.1), size.y * (raggedPine ? 1.9 : 1.3),
                a, raggedPine ? (j % 2 ? -0.7 : 0.65) : 0.15,
                center.x, center.y, center.z, !!raggedPine, false,
                raggedPine ? Math.sin(a * 1.7 + phase) * 0.6 : 0);
            }
            g.dispose();
            continue;
          }
          // 乱数の消費順は保ち、後の幹・枝と矢玉の当たりを変えない。
          for (let j = 0; j < (lowV ? 6 : 9); j++) {
            const d = j === 0 ? 0 : 0.2 + T() * 0.2;
            const lift = T(), width = T(), height = T(), tilt = T();
            if (j >= boughCount) continue;
            const a = j * 2.39996 + center.y * 0.37;
            const cx = center.x + Math.cos(a) * size.x * d;
            // 11/20 K470 クラウド19（司令塔：作り直さず値だけ）：松の葉房は斜め45°に上下へ散って広葉の茂みに見えた。松だけ、房を水平に寝かせて
            //   段ごとの平たい雲にする（上下の散らしを三分の一・板をほぼ水平・横へ少し広く）。乱数の消費順・枚数・材質は同じ。
            const pine = kind === 'matsu';
            const cy = center.y + (pine ? 0 : (j >= 3 ? 0.3 : -0.24) * size.y) + (lift - 0.5) * size.y * (pine ? 0.18 : 0.55);
            const cz = center.z + Math.sin(a) * size.z * d;
            // 縦長の折り板を枝ごとの横に張る葉房へ。枚数と共有材質は増やさない。
            const w = size.x * (0.75 + width * 0.23) * (pine ? 1.15 : 1), h = size.y * (0.78 + height * 0.3) * (pine ? 1.6 : 1);
            const pitch = pine ? (j % 2 ? -1 : 1) * (1.35 + (tilt - 0.5) * 0.3) : (j >= 3 ? -0.8 : 0.72) + (tilt - 0.5) * 0.9;
            const roll = Math.sin(a * 1.7 + center.y) * 0.8;
            card(leaves, cx, cy, cz, w, h, a, pitch, center.x, center.y, center.z, true, false, roll);
            // 遠くは同じ三方向の葉房だけ。絵・陰影・枝張りを共有し、細分を増やさない。
            if (j < 3) card(farLeaves, cx, cy, cz, w * 1.08, h * 1.08, a, pitch, center.x, center.y, center.z, true, false, roll);
          }
          g.dispose();
        }
      }
      const fix = (arr) => {
        const parts = arr.map(g => g.index ? g.toNonIndexed() : g);
        const merged = mergeGeometries(parts);
        for (let i = 0; i < parts.length; i++) if (parts[i] !== arr[i]) parts[i].dispose();
        parts.length = 0;
        return merged;
      };
      let leafGeo = null, core = null;
      // 葉房へ替えた共通の木も、従来の太い幹と枝の寸法を保つ。
      if ((naturalNeedles && !this.def.raggedNeedles || naturalCrowns) && this.def.thickTrees) for (const g of bark) g.scale(1.3, 1, 1.3);
      if (kind !== 'take' && !this.def.branchFoliage && !naturalNeedles && !naturalCrowns) {
        // 房の上下と段ごとに濃淡を付ける。形と色は読み込み時に一度だけ作る。
        for (let k = 0; k < leaves.length + farLeaves.length; k++) {
          const g = k < leaves.length ? leaves[k] : farLeaves[k - leaves.length], pos = g.attributes.position;
          // 共通の松・雑木も、刈り込んだ球の輪郭を枝房の凹凸へ替える。
          // 同じ座標には同じ変形を使い、継ぎ目を裂かない。形は林で共用する。
          if (kind === 'matsu' || kind === 'broad') {
            g.computeBoundingBox();
            const center = g.boundingBox.getCenter(new THREE.Vector3());
            for (let q = 0; q < pos.count; q++) {
              const x = pos.getX(q) - center.x, y = pos.getY(q) - center.y, z = pos.getZ(q) - center.z;
              const swell = 1 + 0.17 * Math.sin(x * 2.7 + z * 1.8 + k) + 0.1 * Math.cos(z * 3.1 - y * 2.3);
              pos.setXYZ(q, center.x + x * swell, center.y + y * swell + 0.22 * Math.sin(x * 2 - z * 2.6 + k), center.z + z * swell);
            }
            g.computeVertexNormals();
          }
          g.computeBoundingBox();
          const box = g.boundingBox, height = Math.max(0.01, box.max.y - box.min.y);
          const colors = new Float32Array(pos.count * 3);
          for (let q = 0; q < pos.count; q++) {
            const light = kind === 'sugi'
              ? 0.58 + (pos.getY(q) - box.min.y) / height * 0.3 + (k % 3) * 0.05 + Math.max(0, g.attributes.normal.getY(q)) * 0.08
              : 0.74 + (pos.getY(q) - box.min.y) / height * 0.22 + (k % 3) * 0.025;
            colors[q * 3] = light; colors[q * 3 + 1] = light; colors[q * 3 + 2] = light;
          }
          g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        }
        core = leaves.length ? fix(leaves) : null;
        // 太い木を指定した戦の幹の太さは保つ。
        if (this.def.thickTrees) for (const g of bark) g.scale(this.def.solidFoliage ? 1.65 : 1.3, 1, this.def.solidFoliage ? 1.65 : 1.3);
      } else {
        leafGeo = leaves.length ? fix(leaves) : null;
        needleGeo = leafGeo;
        if (leafGeo && kind !== 'take' && !this.def.thickTrees && !this.def.branchFoliage && !naturalNeedles && !naturalCrowns) {
          leafGeo.computeBoundingBox();
          const box = leafGeo.boundingBox, size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
          const inner = leaves.map((g, i) => {
            g.computeBoundingBox();
            const p = g.boundingBox.getCenter(new THREE.Vector3());
            return { i, d: Math.pow((p.x - center.x) / size.x, 2) + Math.pow((p.y - center.y) / size.y, 2) + Math.pow((p.z - center.z) / size.z, 2) };
          }).sort((a, b) => a.d - b.d);
          // 岩村の杉は四〜六段しかない。全部を抜くと、残るのは八面体だけになる。
          const keepNeedles = this.def.keepNeedleLayers && kind === 'sugi';
          const removed = new Set((keepNeedles ? [] : inner.slice(0, 12)).map((p) => p.i));
          const parts = leaves.filter((g, i) => !removed.has(i));
          for (let k = 0; k < (keepNeedles ? 0 : 3); k++) {
            const g = new THREE.OctahedronGeometry(1, 0);
            const tall = kind === 'sugi' || kind === 'take', width = tall ? 0.32 - k * 0.07 : 0.28;
            g.scale(size.x * width, size.y * (tall ? 0.28 : 0.32), size.z * width);
            g.translate(center.x + (tall ? 0 : (k - 1) * size.x * 0.18), center.y + (tall ? (k - 1) * size.y * 0.22 : (k - 1) * size.y * 0.08), center.z);
            const colors = new Float32Array(g.attributes.position.count * 3); colors.fill(1);
            g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
            const uv = g.attributes.uv;
            for (let i = 0; i < uv.count; i++) uv.setXY(i, -1, -1);
            parts.push(g);
          }
          leafGeo.dispose();
          leafGeo = fix(parts);
          // 元の葉と共用しない、補った中心の部品もここで返す。
          for (const g of parts) if (!leaves.includes(g)) g.dispose();
          parts.length = 0;
        }
      }
      // 幹の根元と枝の付け根に陰と苔色。共有頂点色だけで葉との重なりを読ませる。
      for (const g of bark) {
        const pos = g.attributes.position, colors = new Float32Array(pos.count * 3);
        g.computeBoundingBox();
        const box = g.boundingBox, height = Math.max(0.01, box.max.y - box.min.y);
        for (let q = 0; q < pos.count; q++) {
          const h = (pos.getY(q) - box.min.y) / height;
          const light = 0.72 + Math.min(1, h * 3) * 0.28;
          const moss = kind === 'take' ? 0 : Math.max(0, 1 - pos.getY(q) / 1.4) * 0.18;
          colors[q * 3] = light * (1 - moss);
          colors[q * 3 + 1] = light;
          colors[q * 3 + 2] = light * (1 - moss * 0.65);
        }
        g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      }
      // 指定した戦の杉は高画質でも枝房を残す。木全体を一枚の切り紙へ戻さない。
      // 低・中画質と、指定のない戦は従来の形を保つ。
      const cards = true && !leafBoughs && !(this.def.nearCedarBranches && kind === 'sugi'), hadFar = farLeaves.length > 0;
      let savedTriangles = 0;
      // 近くの杉・松・雑木は枝房の形のまま（作り物の切り紙に見せない）。遠くだけ一枚の木の絵に束ねる。
      // 近い遠いの入れ替えは既存の見え方の仕組み（viewCull の近さ）に任せ、描く回数は増やさない。
      // 竹・枝房の杉も、近くは木全体を交差した一枚絵（板）にせず、葉房の形を残す。遠くだけ一枚の絵（10/29）。
      const nearShape = cards && !!leafGeo && !core && !this.def.cardTreesNear;
      if (nearShape) {
        leafGeo.computeBoundingBox();
        const box = leafGeo.boundingBox, size = box.getSize(new THREE.Vector3());
        const width = Math.max(size.x, size.z) * 0.92, height = Math.max(0.1, size.y), cy = (box.min.y + box.max.y) / 2;
        for (const g of farLeaves) g.dispose();
        farLeaves.length = 0;
        farLeaves.push(treeCards(width, height, cy, 1));
      } else if (cards && (leafGeo || core)) {
        const source = leafGeo || core;
        savedTriangles = Math.max(0, Math.min(treeTriangles(source) - 6,
          hadFar ? farLeaves.reduce((sum, g) => sum + treeTriangles(g), 0) - 2 : Infinity));
        source.computeBoundingBox();
        const box = source.boundingBox, size = box.getSize(new THREE.Vector3());
        const width = Math.max(size.x, size.z), height = Math.max(0.1, size.y), cy = (box.min.y + box.max.y) / 2;
        if (leafGeo) leafGeo.dispose();
        if (core) core.dispose();
        for (const g of farLeaves) g.dispose();
        leafGeo = treeCards(width, height, cy); core = null;
        farLeaves.length = 0;
        if (hadFar) farLeaves.push(treeCards(width, height, cy, 1));
      }
      // 葉房で描く松・雑木も、遠くは丸い葉の塊を重ねた一本の木の絵（10/29）。
      // 傾けた葉房のままだと、霞の中で細い傘・切り絵に見えた。近くの形はそのまま。
      const boughFar = !cards && (leafBoughs || naturalCrowns) && !!leafGeo;
      if (boughFar) {
        leafGeo.computeBoundingBox();
        const box = leafGeo.boundingBox, size = box.getSize(new THREE.Vector3());
        for (const g of farLeaves) g.dispose();
        farLeaves.length = 0;
        // 葉の裾を少し下げ、細い幹の上に丸い頭だけが載った形に見せない。
        farLeaves.push(treeCards(Math.max(size.x, size.z) * 0.95, Math.max(0.1, size.y) * 1.14, (box.min.y + box.max.y) / 2 - size.y * 0.07, 1));
      }
      // 幹と枝だけの当たり。葉は弾も矢も止めない。形を作る時に一度だけ用意する。
      if (kind !== 'take' && this.def.treeScale) {
        for (const g of bark) scaleTreePart(g, this.def.treeScale);
        for (const g of [leafGeo, core, ...farLeaves]) if (g) scaleTreePart(g, this.def.treeScale, true);
      }
      // 杉の暗い芯は、木全体を板の絵へ替える判定（core の有無を見る）の後で足す。板の絵へ替えた木には足さない
      if (cedarCore) {
        if (!core && leafGeo && leafGeo === needleGeo) { core = fix([cedarCore]); if (this.def.treeScale) scaleTreePart(core, this.def.treeScale, true); }
        cedarCore.dispose();
      }
      const woodBounds = bark.map((g) => { g.computeBoundingBox(); return g.boundingBox.clone(); });
      const result = { bark: fix(bark), leaves: leafGeo, core, farCore: (cards || core || naturalNeedles || naturalCrowns || leafBoughs) && farLeaves.length ? fix(farLeaves) : null, naturalNeedles, naturalCrowns, leafBoughs, cards: cards && !nearShape, farCards: cards || boughFar, savedTriangles, woodBounds };
      for (const parts of [bark, leaves, farLeaves]) {
        for (const g of parts) g.dispose();
        parts.length = 0;
      }
      return result;
    }).bind(this);
    const dummy = new THREE.Object3D();
    // K1895：花の木は白に近い薄紅（株ごとに揺らす）、ほかは芽吹きの黄緑。引く乱数は前と同じ二つ＝木の置き場は変わらない
    const sakuraTint = (a, b) => a < sakura ? new THREE.Color().setRGB(1.3 + b * 0.2, 0.58 + b * 0.26, 0.74 + b * 0.24) : new THREE.Color().setRGB(0.24 + b * 0.08, 0.33 + b * 0.06, 0.12);
    const tintOf = {
      sugi: () => new THREE.Color().setRGB(0.49 + R() * 0.09, 0.6 + R() * 0.11, 0.53),   // 杉は黄緑に浮かせず、少し青みの深緑へ（10/31 gap4_veg）
      // 松（11/2 c_tree_1102c）：日向で淡い黄緑の切り絵に見えた（小牧の白山林）。赤松の葉は濃い青みの緑。
      matsu: () => new THREE.Color().setRGB(0.47 + R() * 0.08, 0.57 + R() * 0.08, 0.46)
        .multiplyScalar(this.def.raggedPineCrowns ? 0.8 : 1),
      // 紅葉：赤錆・朱茶・黄・褐・名残の緑を株ごとに揺らす（鮮やかすぎない落ち着いた色）。
      broad: () => sakura ? sakuraTint(R(), R()) : autumn ? new THREE.Color(AUTUMN_LEAF[Math.floor(R() * AUTUMN_LEAF.length)]).multiplyScalar(0.9 + R() * 0.2).lerp(greenLeaf, 1 - autumnLeafMix) : new THREE.Color().setRGB(0.6 + R() * 0.14, 0.7 + R() * 0.1, 0.5),   // 夏の雑木は深い緑（淡い黄緑の板に見せない。11/2）
      take: () => new THREE.Color().setRGB(0.85, 0.95, 0.7),
    };
    const barkKind = { sugi: 'cedar', matsu: 'pine', broad: 'broadBark', take: 'bamboo' };
    this.treeMeshes = [];
    this.missileWood = [];
    let cedarCoreMat = null;
    // 01/01 T5：本物の木の束を作る・場に入れる口（戦ごとの木も k2_ki.js の k2Plant がここを通る）。近く＝幹と葉、遠く＝幹まで入った一枚の絵だけ
    if (k2On) {
      const near = { sugi: 'cedar', matsu: 'needle', broad: 'broad', take: 'bamboo' }, farK = { sugi: 'treeCedar', matsu: 'treePine', broad: 'treeBroad', take: 'treeBamboo', bare: 'treeBare' }, mats = {};
      // 遠くの板は四種で一つの材質（桜・紅葉の雑木だけは色の掛け方が違うので別）。world_visibility.js のまとめ描きが一回で描く
      const inAll = (k) => K2_CELL[k] !== undefined && !(k === 'broad' && (sakura || autumn));
      let all = null; const k2Shared = new Map();
      const allMat = () => { if (all) return all; all = treeFadeMat(leafMat('treeAll', 0xb4bea6, 0.02, true, true)); const f = all.onBeforeCompile, key = all.customProgramCacheKey();
        all.onBeforeCompile = function (sh, r) { f.call(this, sh, r); sh.fragmentShader = sh.fragmentShader.replace('(vMapUv.x - 0.5) * 2.0', '(fract(vMapUv.x * 4.0) - 0.5) * 2.0'); }; all.customProgramCacheKey = () => key + '|k2all'; return all; };
      const matsOf = (k) => mats[k] || (mats[k] = { trunk: treeFadeMat(barkMat(barkKind[k === 'bare' ? 'broad' : k])), leaf: near[k] ? treeFadeMat(leafMat(near[k], 0xffffff, k === 'take' ? 0.05 : 0.02)) : null, far: inAll(k) ? allMat() : treeFadeMat(leafMat(farK[k], k === 'bare' ? 0xffffff : 0xb4bea6, k === 'take' ? 0.05 : 0.02, true, true)) });
      this.k2Kit = (k) => ({ ...matsOf(k), tint: k === 'bare' ? () => new THREE.Color(1, 1, 1) : tintOf[k] });
      this.k2Meshes = (k, q, n, scale = null) => {
        // 同じ木は形を一つだけ持つ（まとめ描きが別の形と数えて、株ごとに全部の三角を回さない）
        const gk = q.name + (scale ? '|s' : ''), had = k2Shared.get(gk);
        if (had) { q.bark.dispose(); q.leaves?.dispose(); }
        const M = matsOf(k), farG = had ? had.far : treeCards(q.width, q.top, q.top / 2, 1);
        if (!had && inAll(k)) { const uv = farG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * 0.98 + 0.01 + K2_CELL[k]) / 4); }
        if (had) { q.bark = had.bark; q.leaves = had.leaves; } else k2Shared.set(gk, { bark: q.bark, leaves: q.leaves, far: farG });
        if (scale) { if (!had) { scaleTreePart(q.bark, scale); for (const x of [q.leaves, farG]) if (x) scaleTreePart(x, scale, true); } for (const b of q.wood) { const w = scale.trunk ?? 1, h = scale.height ?? 1; b.min.set(b.min.x * w, b.min.y * h, b.min.z * w); b.max.set(b.max.x * w, b.max.y * h, b.max.z * w); } }
        const bark = new THREE.InstancedMesh(q.bark, M.trunk, n), leaves = q.leaves ? new THREE.InstancedMesh(q.leaves, M.leaf, n) : null, far = new THREE.InstancedMesh(farG, M.far, n);
        if (k === 'take') { /* 竹の影は前から無い */ } else if (leaves) leaves.customDepthMaterial = M.depth || (M.depth = sway(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: M.leaf.map, alphaTest: 0.42, side: THREE.DoubleSide }), 0.02, 2.5, { after: treeLeafMap }));
        bark.userData.f12miki = 1;
        return { kind: k, bark, leaves, far, near: leaves ? [bark, leaves] : [bark] };
      };
      this.k2Show = ({ bark, leaves, far, near }, reach = 0) => {
        for (const m of near) {
          m.castShadow = true; m.receiveShadow = true; this.scene.add(m); this.treeMeshes.push(m);
          if (SETTINGS.quality === 'high') { m.updateWorldMatrix(true, false); m._sceneryCastShadow = true; m.castShadow = false; }
          m.onBeforeRender = () => { TREE_SIDE.value = 1; };
        }
        const host = leaves || bark;
        if (host.instanceColor) far.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(far.instanceMatrix.count * 3), 3);
        far.count = 0; far.updateMatrix(); far.matrixAutoUpdate = false; far.frustumCulled = false; far.receiveShadow = true;
        far.userData.treeFoliage = true; far.userData.noFreeze = true;
        far.onBeforeRender = () => { TREE_SIDE.value = -1; };
        host.userData.farFoliage = far; host.userData.foliageDetailNear = TREE_DETAIL_R;
        for (const m of near) m.userData.foliageDetailNear = TREE_DETAIL_R;   // 幹にも付ける（無いと既定の 55m が勝つ）
        bark.userData.nearOnly = 1;   // 幹は近くだけ（遠くの絵に幹が入っている。world_visibility.js の詰め直し）
        this.scene.add(far); this.treeMeshes.push(far);
        this.viewCull(near, 40, Infinity, !reach, reach);
      };
    }
    for (const kind of Object.keys(trees)) {
      const list = trees[kind];
      if (!list.length) continue;
      yield 1;
      const trunkMat = barkMat(barkKind[kind]);
      yield 1;
      trunkMat.userData.f12miki = 1;   // 12/25 F12：木の幹の印（player.js の ?f12miki=1 が兵の札で幹を筋に残さない。旗が切なら何もしない）
      const crownMat = kind === 'take' ? null : sway(liteMat({ color: 0x8fa572, vertexColors: true, roughness: 1, envMapIntensity: 0.25 }), 0.02, 2.5, { after: coreNearCut });   // 12/04 F10：カメラの近くでは芯を溶かす（黒い三角）
      let sharedDepth = null;
      // def.treeVariants：一種あたりの形の替えの上限（替え一つごとに幹・葉・芯・遠くの絵を別に描く。乱戦の描く回数が上限を超える戦だけ減らす・K564 手取川 11/22）
      const VAR = Math.min(this.def.treeVariants || 9, lowV ? (kind === 'sugi' ? 2 : 1) : kind === 'take' ? 2 : kind === 'matsu' ? 4 : 3);
      const VAR2 = k2On ? Math.min(2, VAR) : VAR;   // 01/01 k2_ki：まとめ描き（k809c）は替えの数だけ全部の三角を回すので二種に（戦ごとに組み合わせを替える）
      for (let v = 0; v < VAR2; v++) {
        const mine = list.filter((t, i) => i % VAR2 === v);
        if (!mine.length) continue;
        yield 1;
        let g = yield* makeVariant(kind);
        yield 1;
        // 01/01 T5（?k2ki=1）：木の替えを ez-tree の形へ（makeVariant は乱数の流れを保つために呼んでから手放す）
        if (k2On) {
          const hadTint = !!(g.leaves || g.core);   // 冬の雑木は色の乱数を引かない（前と同じ流れ）
          for (const x of [g.bark, g.leaves, g.core, g.farCore]) x?.dispose();
          const k = kind === 'broad' && winter ? 'bare' : kind, q = k2Variant(k, v + (this.def.seed || 11)), sc = kind === 'take' ? null : this.def.treeScale;
          const set = this.k2Meshes(k, q, mine.length, sc);
          const tint = tintOf[kind];
          mine.forEach(([x, y, z, sc, r], i) => {
            dummy.position.set(x, y - 0.25, z);
            dummy.rotation.set((r - 0.5) * 0.06, r * 6.28, (r - 0.5) * 0.06);
            const wide = kind === 'take' ? 1 : 0.86 + ((r * 7.31) % 1) * 0.3;   // 株ごとの枝張り（幹も葉も同じ倍で、枝先が葉から抜けない）
            dummy.scale.set(sc * wide, sc * (0.9 + r * 0.25), sc * wide * (0.9 + ((r * 3.7) % 1) * 0.2));
            dummy.updateMatrix();
            for (const m of set.near) m.setMatrixAt(i, dummy.matrix);
            for (const bounds of kind === 'take' ? [] : q.wood) { const b = bounds.clone().applyMatrix4(dummy.matrix); this.missileWood.push({ x0: b.min.x, x1: b.max.x, y0: b.min.y, y1: b.max.y, z0: b.min.z, z1: b.max.z }); }
            if (hadTint) { const c = tint(); if (set.leaves) set.leaves.setColorAt(i, c); }
          });
          if (kind !== 'take') set.bark.userData.trunk = true;
          if (kind === 'sugi' && !this.crownKit) this.crownKit = { leaves: set.leaves.geometry, core: null, tint: tintOf.sugi, leafMat: leafMat('cedar', 0xfffffe, 0.02) };
          this.k2Show(set);
          continue;
        }
        // K169：杉の替えを Blender の杉・檜へ（makeVariant は乱数の流れを保つために呼んでから手放す）
        const kv = kind === 'sugi' && K169 ? ['sugi_a', 'hinoki', 'sugi_b'][v % 3] : null;
        if (kv && K169[kv + '.leaves']) {
          for (const x of [g.bark, g.leaves, g.core, g.farCore]) x?.dispose();
          const bark = k169Geo(kv + '.bark'), leaves = k169Geo(kv + '.leaves'), core = k169Geo(kv + '.core'), farL = k169Geo(kv + '.farLeaves'), farC = k169Geo(kv + '.farCore');
          if (this.def.treeScale) { scaleTreePart(bark, this.def.treeScale); for (const x of [leaves, core, farL, farC]) scaleTreePart(x, this.def.treeScale, true); }
          bark.computeBoundingBox();
          g = { bark, leaves, core, farCore: null, k169: [farL, farC], naturalNeedles: true, naturalCrowns: false, leafBoughs: false, cards: false, farCards: false, savedTriangles: 0, woodBounds: [bark.boundingBox.clone()] };
        }
        this.treeCardSavings += g.savedTriangles * mine.length;
        const bm = new THREE.InstancedMesh(g.bark, trunkMat, mine.length);
        const lm = g.leaves ? new THREE.InstancedMesh(g.leaves, leafMat(g.cards ? treeTextureKind[kind] : g.naturalNeedles || kind === 'sugi' ? 'cedar' : kind === 'broad' ? 'broad' : kind === 'take' ? 'bamboo' : 'needle', 0xffffff, kind === 'take' ? 0.05 : 0.02, false, g.cards), mine.length) : null;
        if (lm && (g.cards || !this.def.thickTrees || g.naturalNeedles || g.naturalCrowns || g.leafBoughs)) {
          const fresh = !sharedDepth;
          lm.customDepthMaterial = sharedDepth || sway(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: lm.material.map, alphaTest: 0.42, side: THREE.DoubleSide }), kind === 'take' ? 0.05 : 0.02, 2.5, { after: g.cards ? treeCardDepth : treeLeafMap });
          sharedDepth = lm.customDepthMaterial;
          // 写真の葉は影にも同じ透かしを（葉の形の影を落とす）。
          if (fresh && lm.material.userData.leafPhoto) leafPhoto([sharedDepth], lm.material.userData.leafPhoto);
        }
        // 杉の芯（11/5）は内側の枝葉の陰の暗い緑。葉房の材質の明るさで塗ると多角の面が見える
        if (g.naturalNeedles && g.core && !cedarCoreMat) cedarCoreMat = sway(liteMat({ color: 0x3a4a36, roughness: 1, envMapIntensity: 0.1 }), 0.02, 2.5, { after: V2HA ? (sh) => { coreNearCut(sh); v2CoreCut(sh); } : coreNearCut });
        if (V2HA && g.naturalNeedles) for (const x of [g.core, g.k169?.[1]]) v2CoreT(x);
        const cm = g.core ? new THREE.InstancedMesh(g.core, g.naturalNeedles ? cedarCoreMat : crownMat, mine.length) : null;
        if (cm) cm.userData.treeFoliage = true;
        mine.forEach(([x, y, z, sc, r], i) => {
          dummy.position.set(x, y - 0.25, z);
          dummy.rotation.set((r - 0.5) * 0.06, r * 6.28, (r - 0.5) * 0.06);
          // 松は一本ずつ枝ぶりの広がりを変える（横に張る老松・細く伸びた若松）
          const wide = kind === 'matsu' ? 0.8 + ((r * 7.31) % 1) * 0.55 : 1;
          dummy.scale.set(sc * wide, sc * (0.9 + r * 0.25) / Math.sqrt(wide), sc * wide * (0.85 + ((r * 3.7) % 1) * 0.3));
          dummy.updateMatrix();
          bm.setMatrixAt(i, dummy.matrix);
          for (const bounds of g.woodBounds) {
            const b = bounds.clone().applyMatrix4(dummy.matrix);
            this.missileWood.push({ x0: b.min.x, x1: b.max.x, y0: b.min.y, y1: b.max.y, z0: b.min.z, z1: b.max.z });
          }
          // 葉の枝張りだけを広狭に散らす。幹と矢玉の当たりは元の寸法を保つ。
          if (kind !== 'take') {
            const spread = this.def.unevenCrowns ? 0.72 + ((r * 7.31) % 1) * 0.7 : 0.82 + ((r * 7.31) % 1) * 0.36;
            dummy.scale.x *= spread; dummy.scale.z *= 1.42 - spread * .42;
            dummy.updateMatrix();
          }
          if (lm) lm.setMatrixAt(i, dummy.matrix);
          if (cm) cm.setMatrixAt(i, dummy.matrix);
          if (lm) lm.setColorAt(i, tintOf[kind]());
          else if (cm) cm.setColorAt(i, tintOf[kind]());
        });
        if (kind !== 'take') bm.userData.trunk = true;   // 12/18 すり抜け（nature_solids.js）：杉・松・広葉の幹は当たりにする（竹は細い林なので入れない）
        // 12/30 b11：戦ごとの仕掛け付きの林（伐る・隠れる）が、形だけ本物の杉を借りる口（k1756_crown.js）。作るのは最初の一組だけ
        if (kind === 'sugi' && !this.crownKit && lm && g.core) this.crownKit = { leaves: g.leaves, core: g.core, tint: tintOf.sugi, leafMat: leafMat('cedar', 0xfffffe, 0.02), coreMat: sway(liteMat({ color: 0x3a4a36, roughness: 1, envMapIntensity: 0.1 }), 0.02, 2.5, { after: coreNearCut }) };
        const meshes = lm ? [bm, lm] : [bm];
        if (cm) { if (lm) cm.instanceColor = lm.instanceColor; meshes.push(cm); }
        for (const m of meshes) {
          m.castShadow = true; m.receiveShadow = true; this.scene.add(m); this.treeMeshes.push(m);
          // 木の影の配列と囲みは設営中に用意し、最初の描画へまとめて持ち込まない。
          if (SETTINGS.quality === 'high') {
            m.updateWorldMatrix(true, false);
            m._sceneryCastShadow = true; m.castShadow = false;
          }
        }
        const foliage = cm || lm;
        if (g.k169) {
          // K169：近い葉房と芯の両方に Blender の遠の段（葉房 12 三角・芯 7 三角）を付け、板へ替える距離（TREE_DETAIL_R）より先は軽い形だけを描く
          for (const [nearM, geo, mat] of [[lm, g.k169[0], leafMat('cedar', 0xffffff, 0.02, true)], [cm, g.k169[1], cedarCoreMat]]) {
            if (!nearM || !geo) { geo?.dispose(); continue; }
            const far = new THREE.InstancedMesh(geo, mat, mine.length);
            if (nearM.instanceColor) far.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(mine.length * 3), 3);
            far.count = 0; far.updateMatrix(); far.matrixAutoUpdate = false;
            far.frustumCulled = false; far.receiveShadow = true;
            far.userData.treeFoliage = true; far.userData.noFreeze = true;
            nearM.userData.farFoliage = far; nearM.userData.foliageDetailNear = TREE_DETAIL_R;
            treeFadeMat(nearM.material); treeFadeMat(mat);
            nearM.onBeforeRender = () => { TREE_SIDE.value = 1; };
            far.onBeforeRender = () => { TREE_SIDE.value = -1; };
            this.scene.add(far); this.treeMeshes.push(far);
          }
        } else if (foliage && g.farCore) {
          // 近くを枝房の形にした木は、遠くの絵を少し沈めて近くの葉の濃さにそろえる（切り替わりで白く浮かない）。
          const farMaterial = g.farCards ? leafMat(treeTextureKind[kind], g.cards ? 0xffffff : 0xb4bea6, kind === 'take' ? 0.05 : 0.02, true, true)
            : lightCedar && g.naturalNeedles ? leafMat('cedar', 0xffffff, 0.02, true) : foliage.material;
          const far = new THREE.InstancedMesh(g.farCore, farMaterial, mine.length);
          // 遠景へ替わるコマで色の入れ物を作らず、設営時に用意する。
          if (foliage.instanceColor) far.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(mine.length * 3), 3);
          far.count = 0; far.updateMatrix(); far.matrixAutoUpdate = false;
          far.frustumCulled = false; far.receiveShadow = true;
          far.userData.treeFoliage = true; far.userData.noFreeze = true;
          foliage.userData.farFoliage = far;
          foliage.userData.foliageDetailNear = TREE_DETAIL_R;   // 板へ替える距離（world_vegetation_materials.js）
          // K470：帯の中だけ近くは点描で消え、遠くの絵は同じ点描で現れる（world_visibility.js が帯の木を遠くの束にも写す）
          treeFadeMat(foliage.material); treeFadeMat(farMaterial);
          foliage.onBeforeRender = () => { TREE_SIDE.value = 1; };
          far.onBeforeRender = () => { TREE_SIDE.value = -1; };
          this.scene.add(far); this.treeMeshes.push(far);
        }
        this.viewCull(meshes, lowV ? 16 : 40);
      }
    }
    // K470：点描の材質を分け合うほかの木の束は、前に描いた束の側を引き継がない（常に全部描く）
    for (const m of this.treeMeshes) {
      const mat = Array.isArray(m.material) ? m.material[0] : m.material;
      if (mat?.userData.treeFade && !m.userData.farFoliage && m.onBeforeRender === THREE.Object3D.prototype.onBeforeRender && !m.userData.treeSideSet) m.onBeforeRender = () => { TREE_SIDE.value = 0; };
    }
    this.treePoints = [];
    for (const list of Object.values(trees)) {
      for (const [x, , z] of list) this.treePoints.push([x, z]);
      list.length = 0;
    }
    trees = null;
    lap('trees'); yield 1;

    // 草むら
    // 草むら：葉の絵を十字に組んだ板（遠目に草原らしく見える）
    const tufts = Math.round((this.def.tufts ?? 5000) * (lowV ? 1 : 1.5));
    // 絵：細く先の尖った葉。葉の間に地肌が見え、根元が黒い房にならないようにする。
    const GS = 256, gc = document.createElement('canvas'); gc.width = GS; gc.height = GS;
    const gg = gc.getContext('2d', { willReadFrequently: true });   // 読み出す（alphaTex）ので読み出しの速いキャンバスに
    const GR = rng(77);
    for (let i = 0; i < 16; i++) {
      // 株は根元が細く、葉先ほど外へ開く扇の形（板の四角い輪郭が見えないように）。真ん中の葉ほど高い
      const x = GS * (0.5 + (GR() + GR() + GR() - 1.5) * 0.13), off = (i / 15 - 0.5);
      // 外側は幅のある短い下葉、中央は背の高い葉。同じ板で株の裾と芯を作る。
      const basal = Math.abs(off) > 0.3;
      const h = GS * (0.38 + Math.pow(GR(), 0.7) * 0.54) * (basal ? 0.58 : 1 - Math.abs(off) * 0.7);
      let lean = off * GS * 1.3 + (GR() - 0.5) * GS * 0.22;
      lean = Math.max(GS * 0.04 - x, Math.min(GS * 0.96 - x, lean));
      // 縮小しても面が残る葉幅。針金状の輪郭ではなく、折り目のある葉として見せる。
      const wdt = GS * (0.014 + GR() * 0.01) * (basal ? 1.25 : 1);
      const v = 165 + GR() * 40, dry = GR() < 0.16;
      // 葉ごとに少し色をずらす（黄みの葉・青みの葉・枯れ葉）。全体の色は置く所で掛ける
      const cr = dry ? 1.08 : 0.96 + GR() * 0.08, cb = dry ? 0.78 : 0.9 + GR() * 0.08;
      // 緑と枯れ色は株の色で付ける。絵まで暗い緑にすると、掛け合わせで炭のように黒くなる。
      // 絵には明るい葉の濃淡だけを残し、根元の陰は弱くする。
      const rgb = (r, g, bl) => `rgb(${Math.min(255, r) | 0},${Math.min(255, g) | 0},${Math.min(255, bl) | 0})`;
      const lg = gg.createLinearGradient(0, GS, 0, GS - h);
      lg.addColorStop(0, rgb(v * 0.74 * cr, v * 0.76, v * 0.74 * cb)); lg.addColorStop(0.45, rgb(v * 0.92 * cr, v * 0.94, v * 0.92 * cb)); lg.addColorStop(1, rgb(v * cr, v, v * 0.94 * cb));
      gg.fillStyle = lg;
      // 根元から葉先まで連続した弧。折り返す細い輪郭を描かず、葉の面を保つ。
      const bend = GR() < (basal ? 1 : 0.6);
      const tx = x + lean, ty = GS - h;
      const ex = bend ? Math.max(GS * 0.03, Math.min(GS * 0.97, tx + lean * 0.22)) : tx;
      const ey = ty + (bend ? h * (basal ? 0.48 : 0.22) : 0);
      const mx = x + lean * 0.12, my = GS - h * 0.55;
      // 両側と中筋で同じ曲線を使う。中筋も必ず葉の内側に収める。
      const edge = (offset) => gg.bezierCurveTo(mx + offset * 0.85, my, tx + offset * 0.4, ty, ex, ey);
      gg.beginPath(); gg.moveTo(x - wdt, GS); edge(-wdt);
      gg.bezierCurveTo(tx + wdt * 0.4, ty, mx + wdt * 0.85, my, x + wdt, GS);
      gg.closePath(); gg.fill();
      // 葉の片面を暗く塗り、縦の折り目を作る。追加の形・絵・描画は使わない。
      gg.fillStyle = 'rgba(38,48,27,0.22)';
      gg.beginPath(); gg.moveTo(x, GS); edge(0);
      gg.bezierCurveTo(tx + wdt * 0.4, ty, mx + wdt * 0.85, my, x + wdt, GS);
      gg.closePath(); gg.fill();

    }
    // 普通の草に粒状の穂を繰り返さない。背の高い穂は既存の薄の群落に任せる。
    yield 1;
    const gtex = alphaTex(gc);
    yield 1;
    // 株：四枚の板を少しずつ外へ傾けて組む。光は上から受ける向き（法線を上へ寄せる）にして、板ごとの明暗の差を消す
    const blades = [];
    // 高画質は六枚（三十度ずつ）：近くで見ても二三枚の板に割れず、どの向きからも厚みのある草むらにする。低画質は二枚のまま。
    const bladeCount = lowV ? 2 : 6;
    for (let kr = 0; kr < bladeCount; kr++) {
      const k = kr % 4;
      const pg = new THREE.PlaneGeometry(0.9, 0.75);
      // 同じ頂点数のまま根元を寄せ、上ほど外へ倒す。板の交差する塊を崩す。
      const gp = pg.attributes.position;
      for (let q = 0; q < gp.count; q++) {
        const top = gp.getY(q) > 0;
        const lean = k % 2 ? 1 : -1;
        // 頂点数を保ったまま葉先の幅・左右の高さ・倒れ方をずらし、四角い上辺を崩す。
        const side = gp.getX(q) > 0 ? 1 : -1;
        gp.setXYZ(q, gp.getX(q) * (top ? 0.62 + k * 0.09 : 0.42) + (top ? lean * (0.08 + k * 0.025) : 0),
          gp.getY(q) * (0.76 + k * 0.08) + (top ? side * lean * (0.045 + k * 0.012) : 0), top ? 0.16 + k * 0.025 : 0);
      }
      if (this.def.templeNeedles) {
        // 同じ房の中でも葉先の高さと開き方を変える。設営時だけ作る。
        const p = pg.attributes.position;
        for (let q = 0; q < p.count; q++) {
          const top = p.getY(q) > 0;
          p.setXYZ(q, p.getX(q) * (.65 + k * .16) + (top ? (k - 1.5) * .08 : 0),
            p.getY(q) * (.6 + k * .17), top ? (k % 2 ? .12 : -.08) : 0);
        }
      }
      pg.translate(0, 0.375 * (0.76 + k * 0.08), 0);
      pg.rotateX((k % 2 ? 1 : -1) * 0.12);
      pg.rotateY((kr / bladeCount) * Math.PI + (k % 2) * 0.2);
      const nn = pg.attributes.normal, pp = pg.attributes.position;
      for (let q = 0; q < nn.count; q++) {
        const ox = pp.getX(q), oz = pp.getZ(q), l = Math.hypot(ox, oz) || 1;
        const up = 0.35 + pp.getY(q) * 0.6;
        const v = new THREE.Vector3(ox / l * 0.45, 1.0 + up, oz / l * 0.45).normalize();
        nn.setXYZ(q, v.x, v.y, v.z);
      }
      pg.setAttribute('bladeLayer', new THREE.BufferAttribute(new Float32Array(pg.attributes.position.count).fill(Math.min(kr, 3)), 1));
      blades.push(pg);
    }
    const tuftGeo = mergeVegetationParts(blades);
    const tuftMesh = new THREE.InstancedMesh(tuftGeo, sway(liteMat({ color: this.def.tuftTint ?? 0xffffff, map: gtex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 1.05 }), 0.12, 0, { wear: true, after: grassLit }), tufts);
    tuftMesh.material.defines = { ...tuftMesh.material.defines, TUFT_LAYERS: 1 };
    tuftMesh.userData.layersNear = bladeCount; tuftMesh.userData.layersMiddle = Math.min(2, bladeCount);
    const tc = new THREE.Color();
    let n = 0;
    // 草は群れて生える：半分ほどは直前の株のそばに置き、濃い草むらと地肌の見える所ができるようにする
    let lastX = 0, lastZ = 0;
    // 広い山全体へ株を薄めず、既存の本数の一部を歩く道の肩へ移す。
    // 区間の長さで選び、短い折れ目にだけ草が固まるのを防ぐ。準備時だけ使う。
    const verges = [];
    let vergeLength = 0;
    if (this.def.roadsideGrass) for (const path of paths) {
      const pts = path.pts || path;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
        if (length < .01) continue;
        vergeLength += length;
        verges.push({ a, dx, dz, length, end: vergeLength, width: (path.w ?? this.def.pathWidth ?? 2) * .5 });
      }
    }
    for (let tries = 0; !NO_GRASS && n < tufts && tries < tufts * (lowV ? 6 : 8); tries++) {
      // 道肩へ寄せた草は株同士をつなげ、同じ本数で下草の面を作る。
      const clustered = !!(this.def.roadsideGrass || this.def.undergrowthBands?.length);
      const near = n > 0 && R() < (clustered ? 0.76 : 0.55), ca = R() * 6.28;
      const cd = clustered ? 0.22 + R() * 0.75 : 0.35 + R() * 1.1;
      // 群落の起点を道肩・沢の帯へ寄せる。本数と束は保ち、戦う道は下の判定で空ける。
      const bands = this.def.undergrowthBands;
      const band = !near && bands?.length && tries % 3 !== 2 ? bands[tries % bands.length] : null;
      let x = near ? Math.max(-(this.half - 2), Math.min(this.half - 2, lastX + Math.cos(ca) * cd)) : band ? band.x + (R() * 2 - 1) * band.w : (R() * 2 - 1) * (this.half - 2);
      let z = near ? Math.max(-(this.half - 2), Math.min(this.half - 2, lastZ + Math.sin(ca) * cd)) : band ? band.z + (R() * 2 - 1) * band.d : (R() * 2 - 1) * (this.half - 2);
      if (!near && !band && vergeLength > 0 && tries % 3 !== 2) {
        const pick = R() * vergeLength;
        const v = verges.find(v => pick < v.end), t = R();
        const offset = (v.width + 1.5 + R() * 7) * (R() < .5 ? -1 : 1);
        x = v.a[0] + v.dx * t - v.dz / v.length * offset;
        z = v.a[1] + v.dz * t + v.dx / v.length * offset;
        if (Math.abs(x) > this.half - 2 || Math.abs(z) > this.half - 2) continue;
      }
      // 踏み固めた土・陣の中には草むらを生やさない（草の割合に合わせて間引く）
      if (R() > this.grassAt(x, z) * 1.15 - 0.05) continue;
      // 草むらは大きな群れにまとまる：ゆるい波の濃い所に多く、薄い所はまばら（上から見て水玉に並ばないように）
      const clump = tuftClumpAt(x, z);
      if (!near && R() > 0.25 + clump * 0.9) continue;
      if (this.def.water && x > this.def.water.x - 2 && x < (this.def.water.x2 ?? 1e9) + 2) continue;
      let onPath = false;
      for (const p of paths) if (distToPolyline(x, z, p) < 2.5) { onPath = true; break; }
      if (onPath) continue;
      if (this.def.paddy && this.def.paddy(x, z) > 0.3) continue;
      let inStream = false;
      for (const st of this.def.streams || []) if (distToPolyline(x, z, st.pts) < st.w * 1.2) inStream = true;
      if (inStream) continue;
      dummy.position.set(x, this.heightAt(x, z) - 0.1, z);
      const s = (0.32 + Math.pow(R(), 1.6) * 1.25) * (0.7 + clump * 0.6);
      dummy.scale.set(s * (0.8 + R() * 0.4), s * (0.7 + R() * 0.9), s * (0.8 + R() * 0.4));
      if (this.def.tuftHeight) dummy.scale.y *= this.def.tuftHeight(x, z);
      dummy.rotation.set((R() - 0.5) * 0.45, R() * 6.28, (R() - 0.5) * 0.45);
      if (this.def.roundNeedles) {
        const patch = .5 + .5 * Math.sin(x * 1.7 + z * .93);
        dummy.scale.y *= .65 + patch * .65; dummy.scale.x *= .75 + (1 - patch) * .6;
      }
      dummy.updateMatrix();
      tuftMesh.setMatrixAt(n, dummy.matrix);
      // 地面の草の色に合わせ、ところどころ枯れ色
      // 野の広い斑：濃い緑の所と、黄ばんだ所がゆるやかに移り変わる（同じ色の草が一面に並ばないように）
      const fk = Math.max(0, Math.min(1, 0.5 + 0.5 * Math.sin(x * 0.043 + Math.cos(z * 0.031) * 2.1) * Math.cos(z * 0.052 - x * 0.012) + (R() - 0.5) * 0.25));
      tc.setRGB(0.25 + fk * 0.13 + R() * 0.08, 0.35 + fk * 0.05 + R() * 0.09, 0.14 + fk * 0.03 + R() * 0.05);
      // 夏の田舎の草：鮮やかな緑を少し灰と土の色に寄せ、ところどころ土色のまだら
      { const gl = (tc.r + tc.g + tc.b) / 3; tc.setRGB(tc.r * 0.82 + gl * 0.18, tc.g * 0.82 + gl * 0.18, tc.b * 0.82 + gl * 0.18); if (R() < 0.08) tc.lerp(TUFT_AUTUMN, 0.45); }
      if (R() < 0.1 + fk * 0.12 + (this.def.autumn ? 0.2 : 0)) tc.setRGB(0.38 + R() * 0.08, 0.34 + R() * 0.07, 0.2);
      // 季節の色：秋は枯れ色に寄せ、初夏（def.young）は若葉の明るい緑に
      if (this.def.roundNeedles) tc.lerp(TUFT_AUTUMN, .15 + .3 * (.5 + .5 * Math.sin(x * .71 - z * 1.3)));
      if (this.def.autumn) tc.lerp(TUFT_AUTUMN, 0.3);
      else if (this.def.young) tc.setRGB(tc.r * 0.92, tc.g * 1.12, tc.b * 0.95);
      if (this.def.kisetsuJ) kisetsuKusa(this.def.kisetsuJ, tc);   // 12/27 束10：札の月の季節へ（色だけ）
      if (this.def.tuftColor) this.def.tuftColor(x, z, tc);
      tuftMesh.setColorAt(n, tc);
      lastX = x; lastZ = z;
      n++;
    }
    tuftMesh.count = n;
    lap('tufts'); yield 1;
    tuftMesh.receiveShadow = true;
    if (!NO_GRASS) this.viewCull([tuftMesh], 0, 52);   // 48mで透け切った草は送らず、遠くの野は地面に任せる
    if (!NO_GRASS) this.scene.add(tuftMesh);   // 10/24：草むらは作らない（全戦）
    // 薄（ススキ）の株と野の花：まとまって生える
    const patch = (kind, count, size, clumps) => {
      if (NO_GRASS) return;   // 10/24：薄・野の花の草むらも作らない
      const susuki = kind === 'susuki', pg = [];
      for (let k = 0; k < 2; k++) {
        const g = new THREE.PlaneGeometry(size, size);
        if (susuki) {
          // 四三角形のまま根元を寄せ、葉先を開く。株の裏も上からの光を受ける。
          const p = g.attributes.position, normal = g.attributes.normal;
          for (let q = 0; q < p.count; q++) {
            const top = p.getY(q) > 0;
            p.setXYZ(q, p.getX(q) * (top ? 1 : 0.48), p.getY(q), top ? size * (k ? -0.1 : 0.12) : 0);
            normal.setXYZ(q, 0, 0.94, 0.34);
          }
        }
        g.translate(0, size / 2, 0); g.rotateY(k * Math.PI / 2); pg.push(g);
      }
      const mesh = new THREE.InstancedMesh(mergeVegetationParts(pg), sway(liteMat({ color: susuki ? (this.def.susukiTint ?? 0xffffff) : 0xffffff, map: leafTex(kind), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9, envMapIntensity: 0.4 }), susuki ? 0.09 : 0.05, 0, { wear: true, after: susuki ? grassLit : grassAlpha }), count);
      let m = 0;
      for (let cI = 0; cI < clumps && m < count; cI++) {
        const cx = (R() * 2 - 1) * (this.half - 6), cz = (R() * 2 - 1) * (this.half - 6);
        if (!ok(cx, cz, kind === 'higanbana' ? 2.5 : 4)) continue;
        const per = Math.ceil(count / clumps);
        for (let q = 0; q < per && m < count; q++) {
          const x = cx + (R() - 0.5) * 7, z = cz + (R() - 0.5) * 7;
          if (!ok(x, z, kind === 'higanbana' ? 1.2 : 2) || this.grassAt(x, z) < 0.4) continue;
          dummy.position.set(x, this.heightAt(x, z) - 0.05, z);
          const sc = 0.7 + R() * 0.6; dummy.scale.set(sc, sc * (0.8 + R() * 0.5), sc); dummy.rotation.set(0, R() * 6, 0);
          dummy.updateMatrix(); mesh.setMatrixAt(m++, dummy.matrix);
        }
      }
      mesh.count = m;
      if (m > 0) this.viewCull([mesh], 0, 52);
      this.scene.add(mesh);
    };
    // 石：斜面ほど多く、半分ほど土に埋まる
    {
      // 割れのある形を共用し、暗い絵と頂点色を重ねず灰色の立体として見せる。
      // 高画質の岩も一個80面を共用する（従来180面）。露岩の輪郭・苔色・凹凸の絵は残す。
      // 遠景も同じ軽い形で一束に収め、距離別の束や影の描画回数を増やさない。
      const highRocks = SETTINGS.quality === 'high';
      const rg = rockShape(1, !!(this.def.groundedSlopeRocks || this.def.alluvialRocks), !this.def.roundRocks && (highRocks || (lowV && this.def.lowMaterialBatch)) ? 1 : 2);
      const N = Math.round((this.def.rocks ?? 260) * (1));   // 低は地面の石を六割に（草木と同じ扱い）
      const rocks = new THREE.InstancedMesh(rg, liteMat({ color: 0xffffff, vertexColors: true, side: this.def.groundedSlopeRocks ? THREE.DoubleSide : THREE.FrontSide, bumpMap: stoneTex(), bumpScale: this.def.groundedSlopeRocks ? 0.06 : 0.18, roughness: 1, envMapIntensity: 0.15 }), N);
      rockFill(rocks.material);
      const rockTint = new THREE.Color(), rockUp = new THREE.Vector3(0, 1, 0), rockNormal = new THREE.Vector3(), rockTurn = new THREE.Quaternion();
      let m = 0;
      for (let tries = 0; tries < N * 8 && m < N; tries++) {
        // 岩の総数と束は保ち、指定した斜面へ四つに一つを露岩の帯として寄せる。
        // 描く岩だけを移す。歩ける地形・当たり・兵の進路は変えない。
        const bands = this.def.rockBands;
        const band = bands?.length && tries % 4 === 0 ? bands[Math.floor(tries / 4) % bands.length] : null;
        const x = band ? band.x + (R() * 2 - 1) * band.w : (R() * 2 - 1) * (this.half - 3);
        const z = band ? band.z + (R() * 2 - 1) * band.d : (R() * 2 - 1) * (this.half - 3);
        if (!ok(x, z, 3, !!band)) continue;
        const dx = this.heightAt(x + 2, z) - this.heightAt(x - 2, z);
        const dz = this.heightAt(x, z + 2) - this.heightAt(x, z - 2);
        const sl = Math.abs(dx) + Math.abs(dz);
        if (band && sl < 1.6) continue; // 平らな持ち場へ大岩を置かず、山腹の露出だけに使う。
        if (R() > 0.25 + sl * 0.5) continue;
        // 急な山腹の四つに一つは小石でなく露頭にする。既存の岩の数・共用形・材質を保つ。
        // 道の縁と平場を跨がない所だけ使い、指定済みの露岩帯は従来のまま。
        // 11/19 クラウド 岐阜城の持ち主：露岩の帯の大岩が丸い灰色の枕のように並んで見えた（写真 終右）。def.bandOutcrop の戦は、帯の岩も山肌に沿う割れた露頭にする
        const outcrop = highRocks && (band ? !!this.def.bandOutcrop : !this.def.alluvialRocks && !this.def.slopeRockFaces && tries % 4 === 0
          && Math.hypot(dx, dz) > 2.8 && ok(x, z, 5)
          && !clear(x - 2.5, z) && !clear(x + 2.5, z)
          && !clear(x, z - 2.5) && !clear(x, z + 2.5));
        let sc = band ? (outcrop ? 0.7 + R() * 1.0 : 1.2 + R() * 1.8) : outcrop ? 1.05 + R() * 0.55 : 0.18 + Math.pow(R(), 2.5) * 1.3;
        // 12/28 T7 K1689b（金ヶ崎の道の脇に角ばった灰色の巨大な岩）：帯の大岩は 80 面の形を半径 1.2〜3m に引き伸ばすので、面が一枚 2m の角ばった塊に見えた。
        //   面の数（重さ）は増やさず、帯は半径 0.7〜1.3m・帯の外は 0.8m までに収める（岩の数・置き場・描く回数は同じ）。?try=1 か ?t7iwa=1 の陰・既定は切
        if (T7IWA && bands && !outcrop) sc = band ? 0.7 + (sc - 1.2) / 3 : Math.min(sc, 0.8);
        // 沖積地は丸い礫が泥に埋まる。岩の総数と共用形を保ち、平場の大きな板を避ける。
        if (this.def.alluvialRocks && !band) sc = Math.min(.28, sc * .6);
        dummy.position.set(x, this.heightAt(x, z), z);
        dummy.rotation.set(R() * 0.5, R() * 6, R() * 0.5);
        // 形の種類：丸い石・平たい岩・縦に割れた岩
        const kind = R();
        if (kind < 0.3) dummy.scale.set(sc * (1.3 + R() * 0.6), sc * 0.75, sc * (1.1 + R() * 0.5));
        else if (kind < 0.45) dummy.scale.set(sc * 0.7, sc * (1.3 + R() * 0.5), sc * (0.8 + R() * 0.3));
        else dummy.scale.set(sc * (0.8 + R() * 0.6), sc, sc * (0.8 + R() * 0.6));
        if (outcrop) {
          // 薄い割れ面を山肌へ沿わせ、丸石を拡大しただけの形を避ける。
          rockNormal.set(-dx, 4, -dz).normalize();
          rockTurn.setFromUnitVectors(rockUp, rockNormal);
          dummy.rotation.set(0, kind * Math.PI * 2, 0);
          dummy.quaternion.premultiply(rockTurn);
          // 帯の露頭（def.bandOutcrop）は平たい板にせず、山肌から立ち上がる割れた岩の背にする（平たくすると黒い穴のように見えた）
          if (band) { dummy.rotateX((R() - 0.5) * 0.7); dummy.rotateZ((R() - 0.5) * 0.7); dummy.scale.set(sc * 0.85, sc * (1.15 + R() * 0.5), sc * 0.6); }
          else dummy.scale.set(sc * 1.5, sc * 0.65, sc * 1.1);
        }
        dummy.position.y -= dummy.scale.y * 0.08;
        dummy.updateMatrix();
        // 露頭だけ割れを傾ける。普通の小石まで張り出させて見切れ判定と影を広げない。
        if (outcrop) {
          const e = dummy.matrix.elements, lean = (kind - 0.5) * 0.35;
          e[4] += e[0] * lean; e[5] += e[1] * lean; e[6] += e[2] * lean;
        }
        // 帯の露頭は金華山のチャートの赤みのある明るい灰（暗い塊に沈んで見えた）
        if (this.def.bandOutcrop) rocks.setColorAt(m, rockTint.setRGB(...(band ? [1.3, 1.22, 1.18] : [1, 1, 1])));
        rocks.setMatrixAt(m++, dummy.matrix);
      }
      rocks.count = m; rocks.castShadow = true; rocks.receiveShadow = true;
      // 11/16 iMac n-kwatch（K338）：金ヶ崎の峠道で本人が大きな岩の帯へ入ると、カメラと本人の間に岩が入り数秒本人が見えなかった（iPhone 横の動画 60〜66秒）。
      //   岩の帯を置く戦（def.rockBands）だけ、岩もカメラの寄せ（player_view.js camBlock）で避ける物にする。小さな岩の散らばりの戦は今まで通り
      //   11/17 iMac n-map（K360 検品・岩石城）：大きな岩の野の戦（def.camBlockRocks）も同じ（倒れた後の視点の前を岩の板が覆った）
      if (this.def.rockBands || this.def.camBlockRocks) rocks.userData.camBlock = true;
      // 設営で地面を細分する戦だけ、その後に岩と根草を接地する。
      if (this.def.deferRockGround) this.deferredGroundRocks = rocks;
      else groundRocks(this, rocks);
      lap('rocks'); yield 1;
      // 接地後に登録する戦では、古い位置を省略用の控えへ写さない。
      if (!this.def.deferRockCull) this.viewCull([rocks], lowV ? 0 : 40);   // 近くの岩は画面外から落ちる影も保つ
      this.scene.add(rocks);
    }
    // 低木：林の縁に葉の塊
    {
      const bushG = [];
      const TB = rng(123);
      // 大きな板を小さな葉群へ分け、中央を曲げて平たい三角の塊を崩す。
      for (let k = 0; k < 14; k++) {
        const g = new THREE.PlaneGeometry(0.65 + TB() * 0.3, 0.55 + TB() * 0.3, 2, 2);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 5 + p.getY(i) * 4 + k) * 0.09);
        g.computeVertexNormals();
        g.rotateX((TB() - 0.5) * 1.4); g.rotateY(TB() * 6.28);
        g.translate((TB() - 0.5) * 1.2, 0.35 + TB() * 0.65, (TB() - 0.5) * 1.2);
        // 法線を株の中心から外へ向け、葉群を丸い塊として照らす（板ごとに明暗が割れて一枚ずつ見えるのを防ぐ）。
        const bn = g.attributes.normal, bp = g.attributes.position;
        for (let i = 0; i < bp.count; i++) {
          const nx = bp.getX(i), ny = (bp.getY(i) - 0.45) * 0.8 + 0.35, nz = bp.getZ(i), l = Math.hypot(nx, ny, nz) || 1;
          bn.setXYZ(i, nx / l, ny / l, nz / l);
        }
        // 11/2 c_veg_near：株の芯と根元ほど暗く（葉の重なりの陰）、外の上の葉ほど明るく。板ごとに明るさも散らす（同じ明るさの葉の板が並ぶ切り絵に見せない）。
        const bc = new Float32Array(bp.count * 3), bv = 0.85 + TB() * 0.3;
        for (let i = 0; i < bp.count; i++) {
          const rr = Math.hypot(bp.getX(i), bp.getZ(i)), yy = bp.getY(i);
          const k = Math.min(1.15, (0.42 + 0.4 * Math.min(1, rr / 0.75) + 0.3 * Math.min(1, Math.max(0, yy - 0.2) / 0.9)) * bv);
          bc[i * 3] = k * 0.98; bc[i * 3 + 1] = k; bc[i * 3 + 2] = k * 0.94;
        }
        g.setAttribute('color', new THREE.BufferAttribute(bc, 3));
        bushG.push(g);
      }
      const pts = this.treePoints || [];
      const N = Math.min(lowV ? 200 : 420, pts.length);
      const k2b = k2On && !this.def.lowBamboo ? k2Geo((this.def.seed || 11) & 1 ? 'bush_a.leaves' : 'bush_b.leaves') : null;   // 01/01 T5：低木も ez-tree の株の形と枝房の絵（?k2ki=1）
      if (k2b) for (const x of bushG) x.dispose();
      const bush = new THREE.InstancedMesh(k2b || mergeVegetationParts(bushG), sway(liteMat({ map: k2b ? k2Leaf('broad') : leafTex(this.def.lowBamboo ? 'bamboo' : 'broad'), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.1 }), 0.04, 0.3, { after: MEM_TIGHT ? bushTight : softBush }), N);
      if (!MEM_TIGHT && A2C_SAMPLES >= 4) bush.material.alphaToCoverage = true;   // 縁を柔らかく抜く（携帯は今まで通り）
      // 11/19 クラウド19（八王子の夜の林：足元の低木だけが淡い黄緑に浮き、暗い杉の中で光って見えた）：低木は木の葉の陰の処理が無く、
      //   夜の空の明るさ（半球光の空）をそのまま受けていた。夜の度合い（nightU）だけ空からの明るさを削る。昼は変えない（描く回数・形は同じ）。
      { const night = this.nightU, prev = bush.material.onBeforeCompile, pk = bush.material.customProgramCacheKey();
        bush.material.onBeforeCompile = function (sh, r) {
          prev.call(this, sh, r);
          sh.uniforms.uBushNight = night;
          sh.fragmentShader = 'uniform float uBushNight;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
            reflectedLight.indirectDiffuse *= (1.0 - 0.7 * uBushNight) * (1.0 + 0.7 * (1.0 - uBushNight));   // 11/19 昼は影の面の空の明るみを上げ、坂の茂みを黒い塊にしない（cloud-04）
            ${BUSH_LIT ? `#if NUM_HEMI_LIGHTS > 0
              // 12/09 F19（1.11 黒い塊・毛利 上月 m09 ほか：日を背にした坂の茂みが日の裏と影で黒に近い塊になった。木の葉房の leafLit と同じ手当て）：
              //   薄い葉は空の明るさを裏へ透かす。日の方を見る向きほど多く（夜は足さない）。?k111bush=0 で前
              float bThru = 0.2;
              #if NUM_DIR_LIGHTS > 0
                bThru += 1.6 * sqrt(pow(max(dot(normalize(-vViewPosition), directionalLights[0].direction), 0.0), 4.0));
              #endif
              reflectedLight.indirectDiffuse += BRDF_Lambert(diffuseColor.rgb) * hemisphereLights[0].skyColor * bThru * (1.0 - uBushNight);
            #endif` : ''}`);
        };
        bush.material.customProgramCacheKey = () => pk + '|bushNight' + (BUSH_LIT ? '|bushLit' : ''); }
      // 根元の草も既存の形・材質を使い回し、一つの束にまとめる。
      const rootGrass = new THREE.InstancedMesh(tuftGeo, tuftMesh.material, N);
      const col = new THREE.Color();
      let m = 0;
      for (let k = 0; k < N; k++) {
        const [tx, tz] = pts[Math.floor(R() * pts.length)];
        const a = R() * 6.28, d = 2 + R() * 4;
        const bands = this.def.undergrowthBands;
        const band = bands?.length && k % 3 !== 2 ? bands[k % bands.length] : null;
        const x = band ? band.x + (R() * 2 - 1) * band.w : tx + Math.cos(a) * d;
        const z = band ? band.z + (R() * 2 - 1) * band.d : tz + Math.sin(a) * d;
        if (!ok(x, z, 3) || this.grassAt(x, z) < 0.3) continue;
        dummy.position.set(x, this.heightAt(x, z) - 0.18, z); dummy.rotation.set(0, R() * 6, 0);
        const sc = 0.7 + R() * 0.8; dummy.scale.set(sc, sc * (this.def.lowBamboo ? 0.45 : 0.7 + R() * 0.5), sc);
        dummy.updateMatrix(); bush.setMatrixAt(m, dummy.matrix);
        bush.setColorAt(m, this.def.autumn ? col.setRGB(0.43 + R() * 0.1, 0.38 + R() * 0.1, 0.22) : col.setRGB(0.3 + R() * 0.08, 0.4 + R() * 0.08, 0.24));
        dummy.position.set(x, this.heightAt(x, z) - 0.04, z);
        dummy.scale.set(sc * 1.4, sc * 0.6, sc * 1.4); dummy.updateMatrix();
        rootGrass.setMatrixAt(m, dummy.matrix);
        rootGrass.setColorAt(m, this.def.autumn ? col.setRGB(0.4, 0.35, 0.22) : col.setRGB(0.28, 0.36, 0.2));
        m++;
      }
      rootGrass.count = m; rootGrass.receiveShadow = true;
      if (!NO_GRASS) this.viewCull([rootGrass], 0, 52);
      if (!NO_GRASS) this.scene.add(rootGrass);
      bush.count = m; bush.castShadow = true;
      lap('bush'); yield 1;
      this.viewCull([bush], lowV ? 0 : 40);
      this.scene.add(bush);
    }
    // 倒木：林の中と縁に、苔むした丸太を横たえる（一つの束・一回の描画。別の乱数で、ほかの置き方を変えない）
    if (!this.def.noLogs && this.treePoints?.length > 20) {
      const LR = rng((this.def.seed || 11) + 4099);
      const pts = this.treePoints;
      const N = Math.min(60, Math.round(pts.length / 9));
      // 11/17 K169（森・桶狭間の写真）：七角の真っ直ぐな一節の筒で、切り口も木肌の絵のまま＝黒い土管に見えた。
      //   十角・四節にして、太さを不揃いに膨らませ・中ほどを少したわませ、切り口は褪せた木口の色（芯は明るく縁は皮の暗さ）にする。
      //   苔は倒木の上と脇に斑に付く（前は下側を苔色にしていた）。一つの形・一回の描画のまま（頂点は 30 余り→70 ほど）。
      const logGeo = new THREE.CylinderGeometry(0.2, 0.27, 1, 10, 4);
      {
        const pos = logGeo.attributes.position;
        // 切り口の縁も筒と同じだけ膨らむ（同じ角と高さで決まる）
        for (let q = 0; q < pos.count; q++) {
          const x = pos.getX(q), y = pos.getY(q), z = pos.getZ(q);
          const a = Math.atan2(z, x), bump = 1 + 0.07 * Math.sin(a * 3 + y * 7) + 0.05 * Math.sin(a * 5 - y * 11 + 1.3);
          pos.setXYZ(q, x * bump, y, z * bump);
        }
      }
      logGeo.rotateZ(Math.PI / 2);
      {
        const pos = logGeo.attributes.position, colors = new Float32Array(pos.count * 3);
        for (let q = 0; q < pos.count; q++) {
          const x = pos.getX(q), y = pos.getY(q);
          // 中ほどを 4cm たわませる（両端は地に着いたまま）
          pos.setY(q, y - 0.04 * (1 - 4 * x * x));
        }
        logGeo.computeVertexNormals();
        const nrm = logGeo.attributes.normal;
        for (let q = 0; q < pos.count; q++) {
          const x = pos.getX(q), y = pos.getY(q), z = pos.getZ(q), cap = Math.abs(nrm.getX(q)) > 0.85;
          if (cap) {
            // 木口：芯は褪せた明るい木の色、縁へ向かって皮の暗さ
            const r = Math.min(1, Math.hypot(y, z) / 0.25);
            colors[q * 3] = 2.1 - r * 1.1; colors[q * 3 + 1] = 1.8 - r * 0.95; colors[q * 3 + 2] = 1.35 - r * 0.7;
            continue;
          }
          const up = Math.max(0, y / 0.27), patch = 0.5 + 0.5 * Math.sin(x * 9.0 + z * 13.0) * Math.sin(x * 4.3 - 1.1);
          const moss = Math.min(1, up * 0.9 * (0.35 + patch * 0.9));
          const low = Math.max(0, -y / 0.27) * 0.25;   // 地に着く下側は湿って暗い
          // 写真の倒木は皮の剥げた灰茶で、林の地面より暗い黒い棒にはならない（前の 0.62 では皮の絵と掛けて黒く沈んだ）
          colors[q * 3] = (1.0 - moss * 0.45) * (1 - low); colors[q * 3 + 1] = (0.95 - moss * 0.12) * (1 - low); colors[q * 3 + 2] = (0.8 - moss * 0.45) * (1 - low);
        }
        logGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      }
      const logs = new THREE.InstancedMesh(logGeo, barkMat('cedar'), N);
      // 11/17 K169 残り：倒木は日に晒され皮の剥げた灰茶。立ち木と同じ暗い皮の色のままだと黒い筒に沈んだので、この丸太の材質だけ掛ける色を上げる（材質は丸太だけの物）
      logs.material.color.setRGB(1.5, 1.38, 1.22);
      let m = 0;
      for (let k = 0; k < N * 3 && m < N; k++) {
        const [tx, tz] = pts[Math.floor(LR() * pts.length)];
        const a = LR() * 6.28, d = 1.5 + LR() * 4, x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d;
        if (!ok(x, z, 4)) continue;
        const yaw = LR() * 6.28, len = 2.5 + LR() * 4, s = 0.75 + LR() * 0.6;
        const hx = Math.cos(yaw) * len / 2, hz = -Math.sin(yaw) * len / 2;
        const y0 = this.heightAt(x - hx, z - hz), y1 = this.heightAt(x + hx, z + hz);
        if (Math.abs(y1 - y0) > len * 0.6) continue;   // 崖の縁には置かない
        // 両端が同じ高さでも、谷や切岸をまたぐ丸太は宙に浮く。
        if (this.def.logFooting && !this.def.logFooting(this, x - hx, z - hz, x + hx, z + hz)) continue;
        // 11/14 K156（丸太が宙に浮く）：両端だけで高さを決めると、間の窪みの上で浮き、盛り上がりには埋まる。
        //   丸太の下の地面を七か所で見て、まっすぐな丸太の線から 0.15m より下がる所（浮く）・太さより上がる所（埋まる）がある時は置かない
        let lie = true;
        for (let q = 1; q < 7 && lie; q++) {
          const f = q / 7, gy = this.heightAt(x - hx + 2 * hx * f, z - hz + 2 * hz * f), ly = y0 + (y1 - y0) * f;
          if (gy < ly - 0.15 || gy > ly + 0.22 * s) lie = false;
        }
        if (!lie) continue;
        dummy.position.set(x, (y0 + y1) / 2 + 0.06 * s, z);
        dummy.rotation.set(0, yaw, Math.atan2(y1 - y0, len), 'YZX');
        dummy.scale.set(len, s, s);
        dummy.updateMatrix(); logs.setMatrixAt(m++, dummy.matrix);
      }
      dummy.rotation.order = 'XYZ';
      logs.count = m; logs.receiveShadow = true;
      if (m) { this.viewCull([logs], 0, 90); this.scene.add(logs); } else { logGeo.dispose(); logs.material.dispose(); }
      lap('logs'); yield 1;
    }
    // 羊歯（11/11 森）：林の中の木陰に、弓なりに垂れる葉を六〜七枚放った株。一つの束・一回の描画。
    // 別の乱数で置くので、木・岩・低木・倒木の置き方は変えない。def.noFerns で外せる。
    if (!this.def.noFerns && this.treePoints?.length > 20) {
      const FR = rng((this.def.seed || 11) + 7717);
      const pts = this.treePoints;
      const N = Math.min(MEM_TIGHT ? 160 : 340, pts.length * 2);
      const parts = [];
      // 11/14 mini司令塔（K169「下草は平たい絵の葉に見える」）：七枚が皆大きく外へ倒れ、上から見ると地面に貼った星形の絵だった。
      //   内の三枚は立ち（芯の若葉）、外の六枚は弓なりに開く二段の株にし、葉は中筋で浅く谷折りにする（板の数は九枚・一回の描画のまま）
      const fronds = 9;
      for (let k = 0; k < fronds; k++) {
        const inner = k < 3;
        const h = (inner ? 0.5 : 0.62) + FR() * 0.3, w = 0.3 + FR() * 0.06;
        const g = new THREE.PlaneGeometry(w, h, 2, 4);
        g.translate(0, h / 2, 0);
        // 根元は立ち、先は外へ倒れて垂れる（葉の弓）。根元ほど暗く（株の芯の陰）。
        const p = g.attributes.position, cols = new Float32Array(p.count * 3), lean = inner ? 0.2 + FR() * 0.2 : 0.5 + FR() * 0.35;
        for (let i = 0; i < p.count; i++) {
          const t = p.getY(i) / h, fold = Math.abs(p.getX(i)) / (w / 2);
          p.setXYZ(i, p.getX(i) * (0.35 + 0.65 * Math.min(1, t * 2.2)), h * (t * 0.95 - t * t * 0.55 * lean) + fold * 0.035 * Math.min(1, t * 3), h * t * 0.78 * lean - fold * 0.03);
          const c = 0.62 + 0.45 * Math.min(1, t * 1.6);
          cols[i * 3] = c * 0.96; cols[i * 3 + 1] = c; cols[i * 3 + 2] = c * 0.9;
        }
        g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
        g.computeVertexNormals();
        // 光は上から受ける（板の裏表で明暗が割れない）
        const nn = g.attributes.normal;
        for (let i = 0; i < nn.count; i++) { const v = new THREE.Vector3(nn.getX(i) * 0.3, 1, nn.getZ(i) * 0.3).normalize(); nn.setXYZ(i, v.x, v.y, v.z); }
        g.rotateY((inner ? k / 3 : (k - 3) / (fronds - 3)) * Math.PI * 2 + (inner ? 0.5 : 0) + (FR() - 0.5) * 0.5);
        parts.push(g);
      }
      const fernMat = sway(liteMat({ map: leafTex('fern'), vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.1 }), 0.05, 0.4, { after: MEM_TIGHT ? bushTight : softBush });
      // K358（11/17 金ヶ崎 874×402：峠の山腹で羊歯の葉が目の前に平たい板で大きく写った）：カメラから一歩半〜四歩の株は縮めて消す（草と同じ。株の数と描く回数は同じ）
      { const before = fernMat.onBeforeCompile, key = fernMat.customProgramCacheKey?.() || '';
        fernMat.customProgramCacheKey = () => key + '|fernNear';
        fernMat.onBeforeCompile = (sh, r) => { before?.(sh, r); sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#ifdef USE_INSTANCING
          transformed *= smoothstep(1.5, 4.0, distance(cameraPosition, (modelMatrix * instanceMatrix[3]).xyz));
        #endif
        #include <project_vertex>`); }; }
      // 12/24 F74（1.11 黒い三角・?f74tri=1・既定は切）：羊歯の株の日の裏の葉が三色とも 16 未満の真っ黒の扇に写った（伊達 小田原 e06 150 秒の足もと・
      //   F54 の ?f54yabu=1＝照り返しの持ち上げは裏の葉の照り返しがほぼ 0 なので効かず 3173→3050）。葉の絵×頂点の色の 35% を明るさの下限に。形・数・描く回数は同じ
      { const before = fernMat.onBeforeCompile, key = fernMat.customProgramCacheKey?.() || '';
        fernMat.customProgramCacheKey = () => key + (F74ON() ? '|f74fern' : ''); fernMat.userData.f74 = true;
        fernMat.onBeforeCompile = (sh, r) => { before?.(sh, r); if (F74ON()) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = max(outgoingLight, diffuseColor.rgb * 0.35);\n#include <opaque_fragment>'); }; }
      // K169：Blender の羊歯の株（弓なりの葉・中筋の谷折り・芯の陰を焼いた物）と遠の段（五枚・20 三角）。株の置き場と数は同じ
      const fernNear = K169TREE ? k169Geo('fern') : null, fernFarGeo = fernNear ? k169Geo('fernFar') : null;
      if (fernNear) for (const g of parts) g.dispose();
      const ferns = new THREE.InstancedMesh(fernNear || mergeVegetationParts(parts), fernMat, N);
      const fernFar = fernFarGeo ? new THREE.InstancedMesh(fernFarGeo, fernMat, N) : null;
      const col = new THREE.Color();
      let m = 0;
      for (let k = 0; k < N * 3 && m < N; k++) {
        const [tx, tz] = pts[Math.floor(FR() * pts.length)];
        const a = FR() * 6.28, d = 0.8 + FR() * 3.2, x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d;
        if (!ok(x, z, 3)) continue;
        // 急な斜面には置かない（垂れた葉が宙へ突き出る）
        const sl = Math.abs(this.heightAt(x + 0.8, z) - this.heightAt(x - 0.8, z)) + Math.abs(this.heightAt(x, z + 0.8) - this.heightAt(x, z - 0.8));
        if (sl > 1.4) continue;
        const s = 0.7 + FR() * 0.7;
        dummy.position.set(x, this.heightAt(x, z) - 0.05, z);
        dummy.rotation.set(0, FR() * 6.28, 0);
        dummy.scale.set(s, s * (0.8 + FR() * 0.3), s);
        dummy.updateMatrix(); ferns.setMatrixAt(m, dummy.matrix);
        const v = FR() * 0.08;
        if (this.def.winterGrass) col.setRGB(0.6 + v, 0.48 + v, 0.3);
        else if (this.def.autumn) col.setRGB(0.55 + v, 0.56 + v, 0.3);
        else col.setRGB(0.42 + v, 0.56 + v, 0.3);
        ferns.setColorAt(m, col);
        m++;
      }
      ferns.count = m; ferns.receiveShadow = true;
      if (fernFar) {
        fernFar.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
        fernFar.count = 0; fernFar.updateMatrix(); fernFar.matrixAutoUpdate = false; fernFar.frustumCulled = false; fernFar.receiveShadow = true;
        ferns.userData.farFoliage = fernFar; ferns.userData.foliageDetailNear = 25;
      }
      if (m) { this.viewCull([ferns], 0, 70); this.scene.add(ferns); if (fernFar) this.scene.add(fernFar); } else { ferns.geometry.dispose(); fernFar?.geometry.dispose(); fernMat.dispose(); }
      lap('ferns'); yield 1;
    }
    // 落ち葉（11/11 森）：木の根元に、枯れ葉と杉の落ち葉の溜まりを地へ沿わせて敷く。縁は葉の形で抜き、丸い札に見せない。
    // 別の乱数で置くので、木・岩・倒木・羊歯の置き方は変えない。一つの束・一回の描画。def.noLitter で外せる。
    if (!this.def.noLitter && this.treePoints?.length > 20) {
      const LR = rng((this.def.seed || 11) + 9137);
      const pts = this.treePoints;
      const N = Math.min(MEM_TIGHT ? 140 : 300, pts.length * 2);
      const disc = new THREE.PlaneGeometry(1, 1);
      disc.rotateX(-Math.PI / 2);
      const litMat = liteMat({ map: litterTex(), alphaTest: 0.45, roughness: 1, envMapIntensity: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const litter = new THREE.InstancedMesh(disc, litMat, N);
      const col = new THREE.Color();
      let m = 0;
      for (let k = 0; k < N * 3 && m < N; k++) {
        const [tx, tz] = pts[Math.floor(LR() * pts.length)];
        const a = LR() * 6.28, d = 0.4 + LR() * 2.8, x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d;
        if (!ok(x, z, 2)) continue;
        const gx = this.heightAt(x + 0.6, z) - this.heightAt(x - 0.6, z), gz = this.heightAt(x, z + 0.6) - this.heightAt(x, z - 0.6);
        if (Math.abs(gx) + Math.abs(gz) > 1.2) continue;
        const w = 1.4 + LR() * 2.2;
        dummy.position.set(x, this.heightAt(x, z) + 0.03, z);
        dummy.rotation.set(Math.atan2(gz, 1.2), 0, -Math.atan2(gx, 1.2));
        dummy.rotateY(LR() * 6.28);
        dummy.scale.set(w, 1, w * (0.6 + LR() * 0.4));
        dummy.updateMatrix(); litter.setMatrixAt(m, dummy.matrix);
        // 朽ちた焦げ茶を主に、まわりの土より少し暗く（鮮やかな橙の敷物に見せない）。
        const v = LR() * 0.08;
        if (this.def.winterGrass) col.setRGB(0.5 + v, 0.46 + v, 0.42 + v);
        else if (this.def.autumn) col.setRGB(0.62 + v, 0.52 + v, 0.42 + v);
        else col.setRGB(0.5 + v, 0.47 + v, 0.4 + v);
        litter.setColorAt(m++, col);
      }
      dummy.rotation.set(0, 0, 0);
      litter.count = m; litter.receiveShadow = true; litter.userData.litter = true;
      if (m) { this.viewCull([litter], 0, 60); this.scene.add(litter); } else { disc.dispose(); litMat.dispose(); }
      lap('litter'); yield 1;
    }
    // 木漏れ日（K169 11/14 束E）：木の固まる所（8m の升に木が三本以上）の地面に、林の陰と光の斑を一枚ずつ沿わせる。
    //   木の影は画質や影の届く距離で消えるので、林の下の陰と光の抜けを地面の絵で持つ。一つの束・一回の描画・毎コマの計算なし。
    //   夜・嵐・夕暮れ・雪の野（def.time・def.winterGrass）と def.noKomorebi では敷かない（日の無い時に光の斑は嘘になる）。
    if (!this.def.noKomorebi && !/night|storm|dusk/.test(this.def.time || '') && !this.def.lightning && !this.def.winterGrass && this.treePoints?.length > 20) {
      const KR = rng((this.def.seed || 11) + 4423), cell = new Map();
      for (const [x, z] of this.treePoints) { const k = Math.floor(x / 8) + ',' + Math.floor(z / 8), c = cell.get(k); if (c) { c[0] += x; c[1] += z; c[2]++; } else cell.set(k, [x, z, 1]); }
      const spots = [...cell.values()].filter((c) => c[2] >= 3).sort((a, b) => b[2] - a[2]).slice(0, MEM_TIGHT ? 70 : 160);
      if (spots.length) {
        const SEG = 6, base = new THREE.PlaneGeometry(1, 1, SEG, SEG); base.rotateX(-Math.PI / 2);
        const parts = [];
        for (const [sx, sz, n] of spots) {
          const cx = sx / n, cz = sz / n, w = 9 + Math.min(6, n) + KR() * 3, d = w * (0.75 + KR() * 0.4), rot = KR() * 6.28;
          const g = base.clone(), p = g.attributes.position, cs = Math.cos(rot), sn = Math.sin(rot);
          for (let i = 0; i < p.count; i++) {
            const lx = p.getX(i) * w, lz = p.getZ(i) * d, x = cx + lx * cs - lz * sn, z = cz + lx * sn + lz * cs;
            p.setXYZ(i, x, this.heightAt(x, z) + 0.06, z);
          }
          parts.push(g);
        }
        base.dispose();
        const geo = mergeGeometries(parts); parts.forEach((q) => q.dispose());
        const mat = new THREE.MeshLambertMaterial({ color: this.def.autumn ? 0x231a10 : 0x141a0c, alphaMap: komorebiTex(), transparent: true, opacity: 0.66, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
        const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 1; mesh.userData.noMerge = true; mesh.userData.komorebi = spots.length;
        this.komorebi = mesh; this.scene.add(mesh); if (K1377B) meshViewCull(mesh, 64, this.scene);   // K1377：木漏れ日も見える升だけ
      }
      lap('komorebi'); yield 1;
    }
    if (autumn || this.def.winterGrass) patch('susuki', Math.round(tufts * (lowV ? 0.055 : 0.08)), this.def.susukiSize ?? 1.65, lowV ? 35 : 60);
    // 株数と六三角形は増やさず、周り十五メートルへ寄せて足もとの密度を上げる。
    if (!NO_GRASS) {   // 10/24：足もとの草は作らない（全戦）
      const N = lowV ? 1800 : 4200, G = 15;
      const bg = [];
      // 同じ三枚・六三角形で、立つ葉と横へ伏せる下葉を組む。
      // 背のそろった点の列を避け、根元に低い葉の広がりを残す。
      const widths = [0.23, 0.43, 0.51], heights = [0.52, 0.32, 0.22];
      for (let k = 0; k < 3; k++) {
        // 指定した野では一つの折れで葉の房を曲げ、平たい十字の輪郭を崩す。
        // 草の株数・共用の絵・描く回数は同じ。低画質は元の二三角形を保つ。
        const curved = this.def.curvedNearGrass && !lowV;
        const g = new THREE.PlaneGeometry(widths[k], heights[k], 1, curved ? 2 : 1);
        const p = g.attributes.position;
        for (let q = 0; q < p.count; q++) {
          const top = p.getY(q) > 0;
          const side = p.getX(q) > 0 ? 1 : -1;
          p.setXYZ(q, p.getX(q) * (top ? 0.78 : 0.42) + (top ? (k - 1) * 0.06 : 0),
            p.getY(q) + heights[k] * 0.5 + (top ? side * (k - 1) * 0.035 : 0), top ? 0.09 + k * 0.09 : 0);
        }
        if (curved) for (let q = 0; q < p.count; q++) {
          const rise = Math.max(0, Math.min(1, p.getY(q) / heights[k]));
          // 立つ芯・斜めの下葉・伏せた広葉を同じ三枚で作る。
          p.setXYZ(q, p.getX(q) + Math.sin(rise * Math.PI) * (k - 1) * 0.055,
            p.getY(q) * (1 - rise * (k * 0.1)), p.getZ(q) + rise * rise * (0.08 + k * 0.07));
        }
        g.rotateY(k * Math.PI / 3 + 0.3);
        // 光は上から受ける向きに（板ごとの明暗を消す）
        const nn = g.attributes.normal; for (let q = 0; q < nn.count; q++) { const v = new THREE.Vector3(nn.getX(q) * 0.35, 1, nn.getZ(q) * 0.35).normalize(); nn.setXYZ(q, v.x, v.y, v.z); }
        bg.push(g);
      }
      this.nearGrass = new THREE.InstancedMesh(mergeVegetationParts(bg), sway(liteMat({ color: this.def.nearGrassTint ?? 0xffffff, map: gtex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 1.05 }), 0.1, 0, { wear: true, after: grassLit }), N);
      this.nearGrass.frustumCulled = false;
      this.nearGrass.receiveShadow = true;
      this.nearN = N; this.nearG = G;
      this.nearOff = [];
      const RN = rng(2024);
      const col = new THREE.Color();
      let patchX = 0, patchZ = 0, patchSize = 1, patchDry = false;
      for (let i = 0; i < N; i++) {
        // 開けた川原は株を固めず、元の分布で足元までつなぐ。
        // 株数と新しい下葉の形、道端の低い草、踏み跡への反応は保つ。
        if (this.def.scatterNearGrass) {
          this.nearOff.push([RN() * G * 2, RN() * G * 2, 0.5 + Math.pow(RN(), 1.4) * 1.05, RN() * 6.28]);
          col.setRGB(0.24 + RN() * 0.1, 0.33 + RN() * 0.1, 0.12 + RN() * 0.05);
          if (RN() < 0.12) col.setRGB(0.38 + RN() * 0.08, 0.34 + RN() * 0.07, 0.2);
          if (this.def.autumn) col.lerp(TUFT_AUTUMN, 0.3);
          else if (this.def.young) col.setRGB(col.r * 0.92, col.g * 1.12, col.b * 0.95);
          if (this.def.kisetsuJ) kisetsuKusa(this.def.kisetsuJ, col);
          this.nearGrass.setColorAt(i, col);
          continue;
        }
        // 五株で一つの群落。中心は高く、周りは低く広がる。同じ株数のまま裸地を挟む。
        if (i % 5 === 0) {
          patchX = RN() * G * 2; patchZ = RN() * G * 2;
          patchSize = 0.75 + RN() * 0.55; patchDry = RN() < 0.12;
        }
        const angle = RN() * Math.PI * 2, radius = i % 5 === 0 ? 0 : 0.3 + RN() * 0.65;
        const sc = patchSize * (i % 5 === 0 ? 1.35 : 0.55 + RN() * 0.45);
        this.nearOff.push([patchX + Math.cos(angle) * radius, patchZ + Math.sin(angle) * radius, sc, RN() * 6.28]);
        col.setRGB(0.24 + RN() * 0.1, 0.33 + RN() * 0.1, 0.12 + RN() * 0.05);
        if (patchDry) col.setRGB(0.38 + RN() * 0.08, 0.34 + RN() * 0.07, 0.2);
        if (this.def.autumn) col.lerp(TUFT_AUTUMN, 0.3);
        else if (this.def.young) col.setRGB(col.r * 0.92, col.g * 1.12, col.b * 0.95);
        if (this.def.kisetsuJ) kisetsuKusa(this.def.kisetsuJ, col);
        this.nearGrass.setColorAt(i, col);
      }
      this.nearCell = null;
      this.nearM = new Float32Array(N * 16); this.nearShow = new Uint8Array(N);
      this.nearC = this.nearGrass.instanceColor ? this.nearGrass.instanceColor.array.slice() : null;
      // 足元も遠い株と同じ地表の色へ。巻き戻す前の色へ重ね掛けしない。
      if (this.def.tuftColor && this.nearC) this.nearBaseC = this.nearC.slice();
      this.nearGrass.count = 0;
      this.scene.add(this.nearGrass);
      lap('susuki+near'); yield 1;
    }
    // 田植えを終えたばかりの苗：田の中に列をなして並ぶ
    if (!NO_GRASS && this.def.paddy && this.field.height > 0) {   // 10/24：田の稲は作らない（全戦）
      // 苗は草むらの密な絵を使わず、根元から分かれる細い葉だけを描く。田の季節の色は材質で掛ける。
      const rc = document.createElement('canvas'); rc.width = rc.height = GS;
      const rg = rc.getContext('2d', { willReadFrequently: true }), RR = rng(177);
      for (let i = 0; i < 10; i++) {
        const root = GS * (0.46 + RR() * 0.08), tip = GS * (0.08 + i * 0.084);
        const h = GS * (0.48 + RR() * 0.48), w = GS * (0.004 + RR() * 0.003);
        const mx = root + (tip - root) * 0.2;
        const lg = rg.createLinearGradient(0, GS, 0, GS - h);
        lg.addColorStop(0, '#b8b8b8'); lg.addColorStop(0.45, '#dedede'); lg.addColorStop(1, '#eeeeee');
        rg.fillStyle = lg; rg.beginPath(); rg.moveTo(root - w, GS);
        rg.quadraticCurveTo(mx - w, GS - h * 0.55, tip, GS - h);
        rg.quadraticCurveTo(mx + w, GS - h * 0.55, root + w, GS);
        rg.closePath(); rg.fill();
      }
      const riceTex = alphaTex(rc);
      const rows = [];
      const pz = lowV ? 1.35 : 0.9, px = lowV ? 1.2 : 0.8, psc = lowV ? 1.25 : 1;
      for (let z = -this.half + 2; z < this.half - 2; z += pz) for (let x = -this.half + 2; x < this.half - 2; x += px) if (this.def.paddy(x, z) > 0.6) rows.push([x, z]);
      const sg = []; for (let k = 0; k < 2; k++) { const g = new THREE.PlaneGeometry(0.28, this.field.height); g.translate(0, this.field.height / 2, 0); g.rotateY(k * Math.PI / 2); sg.push(g); }
      // 両面の板の裏から見ると、曇りや雨の暗い光で苗が黒い点の群れに見えた（10/5 桶狭間）。草の株と同じく法線を上へ向ける
      for (const g of sg) { const nn = g.attributes.normal; for (let q = 0; q < nn.count; q++) nn.setXYZ(q, 0, 1, 0); }
      const rice = new THREE.InstancedMesh(mergeVegetationParts(sg), sway(liteMat({ color: this.field.color, map: riceTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 }), 0.06, 0, { after: riceLit }), rows.length);
      rows.forEach(([x, z], i) => { dummy.position.set(x + (R() - 0.5) * 0.1, this.heightAt(x, z) - 0.02, z + (R() - 0.5) * 0.1); dummy.rotation.set(0, R() * 3, 0); const sc = (0.8 + R() * 0.4) * psc; dummy.scale.set(sc, sc, sc); dummy.updateMatrix(); rice.setMatrixAt(i, dummy.matrix); });
      rows.length = 0;
      this.scene.add(rice);
      this.viewCull([rice], 0);   // 苗も、見えている株だけを同じ束へ残す。
    }
    lap('paddy'); yield 1;
    if (!this.def.snow && !this.def.winter) patch(autumn ? 'higanbana' : 'flower', Math.round(tufts * (lowV ? 0.025 : 0.05)), autumn ? 0.85 : 0.7, lowV ? 28 : 50);
    lap('flower'); yield 1;
  }
}
