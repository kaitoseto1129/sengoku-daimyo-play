import * as THREE from 'three';
import { FLAT, flatFogFar } from './flat_rule.js';
import { MEM_TIGHT } from './settings.js';
import { MID_NEAR, CORE_DEF, LITE_DEF, LAC_DEF, armyTrimBase, FAKE_NEAR, DIST_FAKE_NEAR, FAKE_STAG } from './world_army_shader.js';
import { armyGeometryBorrow } from './world_army_geometry.js';
import { fireFillMaterial } from './world_common.js';
import { flagTexLayer, flagArrUniform } from './units_flags.js';
import { isFlagTex } from './textures.js';
// 12/12 クラウド持ち主 小田原 t12（重さ・全戦共通）：旗の布（flagTexture）を絵に持つ形（指物・幟）は家の旗の絵ごとに別の材質＝別の束で、
//   形四つ×家二つで一コマ 8 回描いていた（小田原 iPhone 高 68秒 7 回）。旗の絵を指物と同じ重ね絵（units_flags.js の DataArrayTexture・128×256）の層へ写し、
//   層の番号を一人ずつ持たせて、家に関わらず形ごとに一つの束で描く（7→4 回）。全軍の束は 12m より先の兵だけなので、半分の大きさの絵でも見た目は同じ。
//   寄せ旗の一枚絵（1536 幅）・層へまだ写せていない絵は前の通り絵ごとの束。?apx noarmyflagarr で前の通り
function flagArrOk(source) {
  const m = source.material, map = m?.map;
  if (typeof window !== 'undefined' && window.__apx?.noarmyflagarr) return false;
  return isFlagTex(map) && !m.transparent;
}

// 霧の手前の軽い大軍は、立体の人（脚・胴・頭・笠・槍・背の旗を一つにまとめた形。world_army_geometry.js）だけで描く（10/29）。
//   平たい板ではないので __flatNear には数えない。足踏み・槍の上下・前へ出る動きは頂点の中（world_army_shader.js）で揺らす。
//   本物の兵と重ねないよう、カメラから SOLID_NEAR（12m。11/1 までは 30m）の内は描かない。携帯（MEM_TIGHT）は描く数を半分に（武者・旗持ち・騎馬は残す）。
const SOLID_NEAR = { value: 0 };
// 12/13 クラウド 小田原の持ち主：重ね絵の束の小さな旗の形を一つの束で描く（mergedSub）。?apx nogeomerge で前の形ごとの束
const GEO_MAX = 8;
const GEO_MERGE = !(typeof window !== 'undefined' && (window.__apx?.nogeomerge || /[?&]nogeomerge\b/.test(location.search)));
const SOLID_THIN = MEM_TIGHT;
// 12/13 F21（司令塔：関ヶ原の GL の誤り「useProgram: program not valid」）：乱戦の束（aClash・aDeath）に兵ごとの遠近の印 aSplit（world_lod.js lodSplit）が付くと、
//   束の描き方の頂点の入れ物が 17 個になり（上限 16。iPhone も 16）組み立てに失敗し、その束は一度も描かれていなかった（単独の関ヶ原で 30 秒に 128 回）。
//   ?f21pack=1：aSplit を属性に置かず、兵の行の番号 aArmyRow に row + 4096×(aSplit+2) と詰めて、頂点の中で解く（入れ物 16 個で収まる）。既定は切
const F21PACK = typeof location !== 'undefined' && /[?&]f21pack=1\b/.test(location.search);
const PACK_K = 4096;

// 隊の計算と置換用の束は残し、描画だけを戦全体で共有する。
// 動きの値は隊ごとの表から読む。乱戦の塊・討死・兵の並びは元の値のまま。
const PARAMS = [
  'uIdle', 'uMarch', 'uCharge', 'uTurn', 'uRout', 'uRoutT', 'uYose', 'uFieldRanks',
  'uArmyNear', 'uUnavailable', 'uMoveLim', 'uArmyRealR',
  'uSide', 'uApp', 'uAppM', 'uAppC', 'uNearHide', 'uMeasuredMelee',
];
const ALIAS = { uArmyNear: 'uNear', uArmyRealR: 'uRealNear', uArmySplitR: 'uSplitR' };
const CHANNEL = 'xyzw';
// 表の一行：0〜4 は動きの値、5〜13 は家の布と漆の色（芯・袖の板・胴の漆・六組の漆）。14〜 は乱戦の塊。
//   11/29 クラウドし（K564 関ヶ原）：家の色は材質の鍵に入れていたので、同じ形・同じ絵の束が家の数だけ割れて描く回数が増えた（寝返りの段で 9〜13 回）。表から読み、一つの束にまとめる
// 12/06 K781②：霧の掛かり方の倍率（既定 1。左右の翼〔sayu_army.js〕だけ弱め、霧の手前の塊の漆黒と旗の色が灰に溶けない）
const FOG_ONE = { value: 1 };
const PHEAD = 5, COLOR0 = 5, HEAD = 14, BLOCKS = 40;
const CLOTH_DECL = 'uniform vec3 uACloth[4], uACore, uAArm, uALeg, uALite, uALac, uALacT[6];';

class MotionTable {
  constructor(clash, defaults) {
    this.width = HEAD + (clash ? BLOCKS * 2 : 0);
    this.defaults = defaults;
    this.rows = [];
    this.ids = new WeakMap();
    this.uniform = { value: null };
    this.resize(32);
  }
  resize(height) {
    const old = this.uniform.value;
    this.height = height;
    this.data = new Float32Array(this.width * height * 4);
    const texture = new THREE.DataTexture(this.data, this.width, height, THREE.RGBAFormat, THREE.FloatType);
    texture.magFilter = texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    this.uniform.value = texture;
    if (old) old.dispose();
  }
  row(material) {
    const U = material.userData.armyU;
    let row = this.ids.get(U);
    if (row !== undefined) return row;
    row = this.rows.length;
    if (row === this.height) this.resize(this.height * 2);
    const refs = PARAMS.map((name) => U[ALIAS[name] || name] || this.defaults[name] || { value: 0 });
    refs.push(U.uSplitR || this.defaults.uArmySplitR);
    // 12/06 K781②：作り物を描かない輪（uFakeNear）も隊ごとに表へ（束の材質の uniform は先に組んだ隊の値を全隊が借り、関ヶ原の陣立ての 80m が左右の翼の 35m を消していた）
    this.rows.push({ U, refs, fake: U.uFakeNear || (U.uBlk ? FAKE_NEAR : DIST_FAKE_NEAR), stag: U.uFakeStag || FAKE_STAG, fogK: U.uFogK || FOG_ONE, colors: [U.uACore || CORE_DEF, U.uALite || LITE_DEF, U.uALac || LITE_DEF, U.uALacT || LAC_DEF] });
    this.ids.set(U, row);
    return row;
  }
  update() {
    const data = this.data;
    let changed = false;
    for (let row = 0; row < this.rows.length; row++) {
      const entry = this.rows[row], base = row * this.width * 4;
      for (let i = 0; i < PARAMS.length; i++) {
        const value = Math.fround(entry.refs[i].value);
        if (data[base + i] !== value) { data[base + i] = value; changed = true; }
      }
      const split = entry.refs[PARAMS.length].value;
      if (data[base + 18] !== Math.fround(split.x) || data[base + 19] !== Math.fround(split.y)) {
        data[base + 18] = split.x; data[base + 19] = split.y; changed = true;
      }
      for (let c = 0; c < 9; c++) {
        const color = c < 3 ? entry.colors[c].value : entry.colors[3].value[c - 3], offset = base + (COLOR0 + c) * 4;
        const r = color?.isColor ? color.r : 0, g = color?.isColor ? color.g : 0, bl = color?.isColor ? color.b : 0;
        if (data[offset] !== Math.fround(r) || data[offset + 1] !== Math.fround(g) || data[offset + 2] !== Math.fround(bl)) {
          data[offset] = r; data[offset + 1] = g; data[offset + 2] = bl; changed = true;
        }
      }
      // 色の一つ目の第四の値（使っていない）に作り物を描かない輪
      { const o = base + COLOR0 * 4 + 3, v = Math.fround(entry.fake.value); if (data[o] !== v) { data[o] = v; changed = true; } }
      { const o = base + (COLOR0 + 1) * 4 + 3, v = Math.fround(entry.stag.value); if (data[o] !== v) { data[o] = v; changed = true; } }
      { const o = base + (COLOR0 + 2) * 4 + 3, v = Math.fround(entry.fogK.value); if (data[o] !== v) { data[o] = v; changed = true; } }
      if (this.width === HEAD) continue;
      for (let side = 0; side < 2; side++) {
        const blocks = entry.U[side ? 'uBlk2' : 'uBlk'].value;
        for (let j = 0; j < BLOCKS; j++) {
          const block = blocks[j], offset = base + (HEAD + side * BLOCKS + j) * 4;
          for (let k = 0; k < 4; k++) {
            const value = Math.fround(block[CHANNEL[k]]);
            if (data[offset + k] !== value) { data[offset + k] = value; changed = true; }
          }
        }
      }
    }
    // 高さを増やした直後も、表の全体を一度送る。
    if (changed || !this.uniform.value.version) this.uniform.value.needsUpdate = true;
  }
  shader(shader) {
    shader.uniforms.uArmyTable = this.uniform;
    const TAB_FAKE = !(typeof location !== 'undefined' && /[?&]k781tab=0\b/.test(location.search));   // ?k781tab=0：前の通り材質の uniform で
    const names = new Set(PARAMS.concat(['uArmySplitR', 'uBlk', 'uBlk2'], TAB_FAKE ? ['uFakeNear', 'uFakeStag'] : []));
    let source = shader.vertexShader.replace(/uniform\s+(float|vec2|vec4)\s+([^;]+);/g, (declaration, type, list) => {
      const keep = list.split(',').map((s) => s.trim()).filter((s) => !names.has(s.replace(/\[.*$/, '')));
      return keep.length ? `uniform ${type} ${keep.join(', ')};` : '';
    });
    let declarations = 'uniform sampler2D uArmyTable;\nattribute float aArmyRow;\n';
    let init = '';
    for (let i = 0; i < PHEAD; i++) {
      declarations += `vec4 armyRow${i};\n`;
      init += `armyRow${i} = texelFetch(uArmyTable, ivec2(${i}, int(aArmyRow)), 0);\n`;
    }
    for (let i = 0; i < PARAMS.length; i++) {
      // 乱戦の歩きと突進は cInit が塊ごとに決める通常の変数。
      if (this.width > HEAD && (PARAMS[i] === 'uMarch' || PARAMS[i] === 'uCharge')) continue;
      declarations += `#define ${PARAMS[i]} armyRow${Math.floor(i / 4)}.${CHANNEL[i % 4]}\n`;
    }
    declarations += '#define uArmySplitR armyRow4.zw\n';
    if (TAB_FAKE) declarations += 'float armyFakeNear, armyFakeStag;\n#define uFakeNear armyFakeNear\n#define uFakeStag armyFakeStag\n';
    if (TAB_FAKE) init += `armyFakeNear = texelFetch(uArmyTable, ivec2(${COLOR0}, int(aArmyRow)), 0).a;\narmyFakeStag = texelFetch(uArmyTable, ivec2(${COLOR0 + 1}, int(aArmyRow)), 0).a;\n`;
    if (source.includes(CLOTH_DECL)) {
      source = source.replace(CLOTH_DECL, 'uniform vec3 uACloth[4], uAArm, uALeg;');
      declarations += 'vec3 armyCore, armyLite, armyLac;\n#define uACore armyCore\n#define uALite armyLite\n#define uALac armyLac\n';
      init += `armyCore = texelFetch(uArmyTable, ivec2(${COLOR0}, int(aArmyRow)), 0).rgb;\narmyLite = texelFetch(uArmyTable, ivec2(${COLOR0 + 1}, int(aArmyRow)), 0).rgb;\narmyLac = texelFetch(uArmyTable, ivec2(${COLOR0 + 2}, int(aArmyRow)), 0).rgb;\n`;
      source = source.replace(/uALacT\s*\[([^\]]+)\]/g, (expression, index) => `texelFetch(uArmyTable, ivec2(${COLOR0 + 3} + int(${index}), int(aArmyRow)), 0).rgb`);
    }
    source = source.replace(/uBlk2?\s*\[([^\]]+)\]/g, (expression, index) =>
      `texelFetch(uArmyTable, ivec2(${expression.startsWith('uBlk2') ? HEAD + BLOCKS : HEAD} + int(${index}), int(aArmyRow)), 0)`);
    shader.uniforms.uSolidNear = SOLID_NEAR;
    declarations += 'uniform float uSolidNear;\n';
    source = source.replace(/void main\s*\(\s*\)\s*\{/, (main) => main + '\n' + init);
    if (TAB_FAKE && source.includes('#include <fog_vertex>')) source = source.replace('#include <fog_vertex>', `#include <fog_vertex>\n#ifdef USE_FOG\n  vFogDepth *= texelFetch(uArmyTable, ivec2(${COLOR0 + 2}, int(aArmyRow)), 0).a;\n#endif`);
    // 近すぎる（30m の内）の兵は、人ごとに丸ごと画面の外へ送る（本物の兵と重ねない）
    source = source.replace(/\}\s*$/, `#ifdef USE_INSTANCING
  { vec2 sn = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz - cameraPosition.xz;
    if (dot(sn, sn) < uSolidNear * uSolidNear) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
#endif
}`);
    if (F21PACK) {
      // aArmyRow は詰めた値。行の番号（armyRowI）と aSplit を main の頭で解く
      // 精度：詰めた値は row + 4096×4 まで（行は隊の数で数百。4096 を超えない）。整数は highp の float（24 桁）で崩れない。mediump（10 桁）では崩れるので highp と書く
      //   （three は頂点の描き方を既定で highp にし、この置き場は precision を下げていないが、念のため属性に書く）
      declarations = declarations.replace('attribute float aArmyRow;\n', 'attribute highp float aArmyRow;\nint armyRowI; float aSplit;\n');
      declarations = declarations.replace(/int\(aArmyRow\)/g, 'armyRowI');
      source = source.replace(/int\(aArmyRow\)/g, 'armyRowI').replace(/attribute\s+float\s+aSplit\s*;/, '');
      source = source.replace(/void main\s*\(\s*\)\s*\{/, (main) => main + `\n  { highp float pk = floor(aArmyRow / ${PACK_K}.0); armyRowI = int(aArmyRow - pk * ${PACK_K}.0); aSplit = pk - 2.0; }`);
    }
    shader.vertexShader = declarations + source;
  }
  dispose() { this.uniform.value.dispose(); }
}

// clone された同じ形も照合する。頂点は変更せず、束の形と材質を共有する。
function geometryHash(geometry) {
  let hash = 2166136261;
  const attributes = Object.keys(geometry.attributes).filter((name) => !geometry.attributes[name].isInstancedBufferAttribute).sort();
  const arrays = attributes.map((name) => geometry.attributes[name]);
  if (geometry.index) arrays.push(geometry.index);
  for (const attribute of arrays) {
    const bytes = new Uint8Array(attribute.array.buffer, attribute.array.byteOffset, attribute.array.byteLength);
    for (let i = 0; i < bytes.length; i++) hash = Math.imul(hash ^ bytes[i], 16777619);
  }
  return attributes.join(',') + ':' + hash + ':' + arrays.map((a) => `${a.itemSize}/${a.count}/${a.normalized}`).join(',');
}
function sameGeometry(a, b) {
  const names = Object.keys(a.attributes).filter((name) => !a.attributes[name].isInstancedBufferAttribute);
  for (let i = -1; i < names.length; i++) {
    const left = i < 0 ? a.index : a.attributes[names[i]], right = i < 0 ? b.index : b.attributes[names[i]];
    if (!left || !right) { if (left !== right) return false; continue; }
    if (left.array.length !== right.array.length) return false;
    for (let j = 0; j < left.array.length; j++) if (left.array[j] !== right.array[j]) return false;
  }
  return a.groups.length === 0 && b.groups.length === 0;
}

export class ArmyBatch {
  constructor(scene, defaults) {
    this.scene = scene;
    this.tables = [new MotionTable(false, defaults), new MotionTable(true, defaults)];
    this.geometryIds = new WeakMap(); this.geometries = new Map(); this.nextGeometry = 0;
    this.batches = new Map(); this.materials = new Map(); this.sources = []; this.hidden = [];
    this.sourceBatches = new WeakMap();
    this.jobs = [];
    this.selections = new WeakMap(); this.blockStates = new WeakMap(); this.frame = 0;
    this.matrix = new THREE.Matrix4(); this.worldMatrix = new THREE.Matrix4();
    this.frustum = new THREE.Frustum(); this.projection = new THREE.Matrix4();
    this.visit = (object) => {
      if (object.isInstancedMesh && object.material?.userData.armyU && !object.userData.armyBatch && !object.castShadow) this.sources.push(object);
    };
  }
  restoreLayers() {
    for (const source of this.hidden) source.layers.mask = source.userData.armyBatchMask;
    this.hidden.length = 0;
  }
  restore() {
    this.restoreLayers();
    for (const batch of this.batches.values()) {
      if (batch.mesh) { batch.mesh.visible = false; batch.mesh.count = 0; }
      batch.used = 0; batch.dirty = false; batch.dirtyStart = Infinity; batch.dirtyEnd = 0;
    }
  }
  geometryId(source) {
    // 11/30 クラウドす（K564 関ヶ原 iPhone 高の描く回数）：隊ごとに使わない部品を外した索引（armyTrimGeo）は元の索引で照らす。
    //   外し方が違うだけの同じ形が五つの束に割れていた（寝返りの段 SEED=2 で 732頂点の形が五束・227頂点が五束）。外した部品はシェーダーが畳むので見た目は同じ
    const index = typeof window !== 'undefined' && window.__apx?.notrimbase ? source.index : armyTrimBase(source.index);   // ?apx notrimbase：前の割れ方で比べる
    const geometry = index === source.index ? source : { attributes: source.attributes, index, groups: source.groups };
    const cached = this.geometryIds.get(source);
    if (cached && cached.index === index) {
      let same = true;
      for (const name of cached.names) if (cached.attributes[name] !== geometry.attributes[name]) { same = false; break; }
      if (same) return cached.id;
    }
    let id;
    const hash = geometryHash(geometry);
    let bucket = this.geometries.get(hash);
    if (!bucket) this.geometries.set(hash, bucket = []);
    for (const entry of bucket) if (sameGeometry(geometry, entry.geometry)) { id = entry.id; break; }
    if (id === undefined) {
      id = this.nextGeometry++;
      // 遠近の写しは同じ入れ物の索引と頂点を替える。照合用には前の形を保つ。
      const shape = new THREE.BufferGeometry();
      shape.setIndex(geometry.index);
      for (const name in geometry.attributes) if (!geometry.attributes[name].isInstancedBufferAttribute) shape.setAttribute(name, geometry.attributes[name]);
      bucket.push({ id, geometry: shape });
    }
    const names = Object.keys(geometry.attributes).filter((name) => !geometry.attributes[name].isInstancedBufferAttribute);
    const attributes = {};
    for (const name of names) attributes[name] = geometry.attributes[name];
    this.geometryIds.set(source, { id, index, names, attributes });
    return id;
  }
  material(source, table, atlas = false, merge = false) {
    const original = source.material;
    // 家の布と漆の色（uACore・uALite・uALac・uALacT）は隊の uniform で、元の材質の色には出ない。鍵に入れないと
    //   先に束ねた隊の色を別の家が借りる（11/5 三方ヶ原：武田の赤備えの朱が織田・徳川の胴と袖に写った）
    //   11/29：家の色は表（MotionTable の 5〜13）から一人ずつ読むので、鍵には入れない
    const key = [table.width, atlas ? 'flagArr' : original.map?.uuid || '', original.customProgramCacheKey(), original.side,
      original.vertexColors, original.opacity, original.transparent, original.depthWrite, original.depthTest,
      original.color.getHex(), original.fog, original.blending].join('|') + (merge ? '|merge' : '');
    let material = this.materials.get(key);
    if (!material) {
      material = new THREE.MeshLambertMaterial({
        color: original.color, map: original.map, side: original.side, vertexColors: original.vertexColors,
        opacity: original.opacity, transparent: original.transparent, depthWrite: original.depthWrite,
        depthTest: original.depthTest, fog: original.fog, blending: original.blending,
      });
      // 12/13 クラウド 小田原の持ち主：重ね絵の束の小さな旗の形（4〜28頂点）を一つの束に。形ごとの頂点と兵の並びの始まりを uniform で持ち、
      //   違う形の頂点は画面の外へ送る（gl_VertexID・gl_InstanceID）。描き方（program）は同じ物を使い、束だけ一つ（材質は別の写し）
      const geoU = material.userData.geoU = { uGeoN: { value: 0 }, uGeoV: { value: new Float32Array(GEO_MAX) }, uGeoI: { value: new Float32Array(GEO_MAX) } };
      material.onBeforeCompile = (shader, renderer) => {
        original.onBeforeCompile(shader, renderer); table.shader(shader);
        if (!atlas) return;
        shader.uniforms.uFlagArr = flagArrUniform();
        shader.vertexShader = 'attribute float aFlagL;\nvarying float vFlagL;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFlagL = aFlagL;');
        shader.fragmentShader = 'uniform sampler2DArray uFlagArr;\nvarying float vFlagL;\n' + shader.fragmentShader
          .replace('#include <map_fragment>', 'vec4 sampledDiffuseColor = texture(uFlagArr, vec3(vMapUv, vFlagL));\n diffuseColor *= sampledDiffuseColor;');
        shader.uniforms.uGeoN = geoU.uGeoN; shader.uniforms.uGeoV = geoU.uGeoV; shader.uniforms.uGeoI = geoU.uGeoI;
        shader.vertexShader = `uniform int uGeoN;\nuniform float uGeoV[${GEO_MAX}], uGeoI[${GEO_MAX}];\n` + shader.vertexShader.replace(/\}\s*$/, `  if (uGeoN > 0) { int gv = 0, gi = 0;
    for (int k = 1; k < ${GEO_MAX}; k++) { if (k < uGeoN) { if (float(gl_VertexID) >= uGeoV[k]) gv = k; if (float(gl_InstanceID) >= uGeoI[k]) gi = k; } }
    if (gv != gi) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
}`);
      };
      material.onBeforeRender = original.onBeforeRender;
      // 描き方は色・絵の中身・濃さでは変わらない。絵ごとに別の program を組まない（乱戦で新しい隊が出るたびに組まれていた。10/26）
      const programKey = [table.width, !!original.map, original.customProgramCacheKey(), original.vertexColors].join('|') + (atlas ? '|flagArr' : '') + (F21PACK ? '|pk' : '');
      material.customProgramCacheKey = () => '全軍の束:' + programKey;
      this.materials.set(key, material);
    }
    return material;
  }
  // 支度（battle_programs.js）で全軍の束の描き方を先に組むための見本。材質は戦中と同じ物を使い回す（11/11 開戦0.2秒に束の甲冑で二つ組まれていた）
  programSample(source) {
    const U = source.material?.userData?.armyU;
    if (!source.isInstancedMesh || !U || source.castShadow || source.userData.armyBatch || !source.geometry) return null;
    // 12/04 F03（K159 の見張り toumei_probe）：遠い本物の兵の束（makeImpostor・realImpostor）は draw が詰め替えない（armies・clashes の外）。
    //   その見本を束の描き方で組むと属性が 17 個（上限 16）になり、どの戦でも支度のたびに組み立てが一つ失敗していた（使われない描き方）。見本を作らない
    if (source.userData.realImpostor) return null;
    const material = this.material(source, this.tables[U.uBlk ? 1 : 0]);
    const key = [material.customProgramCacheKey(), !!source.instanceColor, source.receiveShadow].join('|');
    // 指物だけの形は重ね絵の束の描き方も先に組む（alt。戦の中で初めて層へ写せた時に組まない）
    const alt = !source.__flagArr && flagArrOk(source) ? () => this.programSample(Object.assign(Object.create(source), { __flagArr: true })) : null;
    if (source.__flagArr) {
      const am = this.material(source, this.tables[U.uBlk ? 1 : 0], true);
      return { key: [am.customProgramCacheKey(), !!source.instanceColor, source.receiveShadow].join('|'), material: am, color: !!source.instanceColor, geometry: () => {
        const g = source.geometry, geo = armyGeometryBorrow(new THREE.BufferGeometry(), g);
        geo.setIndex(g.index);
        for (const name in g.attributes) geo.setAttribute(name, g.attributes[name]);
        geo.setAttribute('aArmyRow', new THREE.InstancedBufferAttribute(new Float32Array(1), 1));
        geo.setAttribute('aFlagL', new THREE.InstancedBufferAttribute(new Float32Array(1), 1));
        (this.sampleGeos ||= []).push(geo);
        return geo;
      } };
    }
    return { key, material, alt, color: !!source.instanceColor, geometry: () => {
      const g = source.geometry, geo = armyGeometryBorrow(new THREE.BufferGeometry(), g);   // 借りた頂点は片付けで下ろさない（battle_programs.js の armyGeometryFree）
      geo.setIndex(g.index);
      for (const name in g.attributes) geo.setAttribute(name, g.attributes[name]);
      geo.setAttribute('aArmyRow', new THREE.InstancedBufferAttribute(new Float32Array(1), 1));
      // 見本の形は描く側に登録されたまま残る（戦の出入りごとに二つ溜まった。11/21 木津川口の持ち主）。戦の片付け（dispose）で返す
      (this.sampleGeos ||= []).push(geo);
      return geo;
    } };
  }
  batch(source, table, atlas = false) {
    let cache = this.sourceBatches.get(source);
    if (!cache) { cache = new WeakMap(); this.sourceBatches.set(source, cache); }
    // 11/30 クラウドす（K564 関ヶ原 寝返り iPhone 高の描く回数）：火の照りを足した戦では、元の隊の材質に照りを先に足してから束を選ぶ。
    //   照りは場面を少しずつ巡って足すので、足す前に覚えた隊は照り無しの束に残り、後の隊は照り付きの束へ入り、同じ形の兵が二つの束に割れていた
    //   （426秒 SEED=3 で 124頂点・227頂点の体が二束ずつ。照り無しの束の兵は篝火の暖色も受けていなかった）
    const fire = this.fireUsed && !(typeof window !== 'undefined' && window.__apx?.nofirebatch);   // ?apx nofirebatch：前の割れ方で比べる
    if (fire) fireFillMaterial(source.material);
    const cached = cache.get(source.geometry);
    const geometryId = this.geometryId(source.geometry);
    if (cached && cached.original === source.material && cached.split === source.geometry.attributes.aSplit &&
      cached.geometryId === geometryId && cached.color === source.instanceColor && cached.fire === fire && cached.atlas === atlas) { this.lastSub = cached.sub; return cached.batch; }
    const geometry = source.geometry;
    const layout = Object.keys(geometry.attributes).filter((name) => geometry.attributes[name].isInstancedBufferAttribute && !(F21PACK && name === 'aSplit')).sort();
    this.lastSub = null;
    if (atlas && GEO_MERGE && geometry.attributes.position.count <= 64 && !geometry.groups.length) {
      const sub = this.mergedSub(source, table, geometryId, layout);
      if (sub) {
        cache.set(geometry, { original: source.material, split: geometry.attributes.aSplit, color: source.instanceColor, geometryId, fire, atlas, batch: sub.batch, sub });
        this.lastSub = sub; return sub.batch;
      }
    }
    const material = this.material(source, table, atlas);
    const key = [geometryId, material.id, !!source.instanceColor, source.receiveShadow, source.renderOrder,
      layout.map((name) => `${name}/${geometry.attributes[name].itemSize}`).join(',')].join('|');
    let batch = this.batches.get(key);
    if (!batch) {
      const geo = new THREE.BufferGeometry();
      geo.setIndex(armyTrimBase(geometry.index));
      for (const name in geometry.attributes) if (!geometry.attributes[name].isInstancedBufferAttribute) geo.setAttribute(name, geometry.attributes[name]);
      batch = { mesh: null, geo, layout, material, color: !!source.instanceColor, source, capacity: 0,
        slots: [], used: 0, dirty: false, dirtyStart: Infinity, dirtyEnd: 0, atlas, split: !!geometry.attributes.aSplit };
      // 指物だけの形は、持たない兵の分を送らない。混在した体や幟は対象外。
      const parts = geometry.attributes.aPart?.array;
      batch.flagOnly = !!parts?.length && parts.every((part) => part === 10 || part === 11);
      this.batches.set(key, batch);
    }
    cache.set(geometry, { original: source.material, split: geometry.attributes.aSplit, color: source.instanceColor, geometryId, fire, atlas, batch });
    return batch;
  }
  // 重ね絵の小さな旗の形を一つの束へ（上の material の geoU）。形が GEO_MAX を越えたら null（元の形ごとの束へ）
  mergedSub(source, table, geometryId, layout) {
    const material = this.material(source, table, true, true), geometry = source.geometry;
    const key = ['merge', material.id, !!source.instanceColor, source.receiveShadow, source.renderOrder,
      layout.map((name) => `${name}/${geometry.attributes[name].itemSize}`).join(',')].join('|');
    let batch = this.batches.get(key);
    if (!batch) {
      batch = { mesh: null, geo: new THREE.BufferGeometry(), layout, material, color: !!source.instanceColor, source, capacity: 0,
        slots: [], used: 0, dirty: false, dirtyStart: Infinity, dirtyEnd: 0, atlas: true, flagOnly: false, merged: true, subs: [] };
      this.batches.set(key, batch);
    }
    let sub = batch.subs.find((s) => s.geometryId === geometryId);
    if (sub) return sub;
    const names = Object.keys(geometry.attributes).filter((name) => !geometry.attributes[name].isInstancedBufferAttribute);
    const first = batch.subs[0]?.geometry;
    if (batch.subs.length >= GEO_MAX || first && (names.length !== Object.keys(batch.geo.attributes).filter((n) => !batch.geo.attributes[n].isInstancedBufferAttribute).length ||
      names.some((n) => !batch.geo.attributes[n] || batch.geo.attributes[n].itemSize !== geometry.attributes[n].itemSize))) return null;
    const parts = geometry.attributes.aPart?.array;
    sub = { batch, geometryId, geometry, index: batch.subs.length, flagOnly: !!parts?.length && Array.prototype.every.call(parts, (part) => part === 10 || part === 11) };
    batch.subs.push(sub);
    // 頂点と索引を繋ぎ直す（形が増えた時だけ）
    if (batch.subs.length > 1) batch.geo.dispose();   // 前の頂点の入れ物を下ろす（兵の並びの属性は次に描く時に丸ごと積み直る）
    let verts = 0, idx = 0;
    for (const s of batch.subs) { s.vStart = verts; verts += s.geometry.attributes.position.count; idx += armyTrimBase(s.geometry.index).count; }
    for (const name of names) {
      const a0 = geometry.attributes[name], arr = new a0.array.constructor(verts * a0.itemSize);
      for (const s of batch.subs) { const a = s.geometry.attributes[name]; for (let i = 0; i < a.count; i++) for (let k = 0; k < a0.itemSize; k++) arr[(s.vStart + i) * a0.itemSize + k] = a.getComponent ? a.getComponent(i, k) : a.array[i * a0.itemSize + k]; }
      batch.geo.setAttribute(name, new THREE.BufferAttribute(arr, a0.itemSize, a0.normalized));
    }
    const index = new (verts > 65535 ? Uint32Array : Uint16Array)(idx);
    let o = 0;
    for (const s of batch.subs) { const ix = armyTrimBase(s.geometry.index); for (let i = 0; i < ix.count; i++) index[o++] = ix.getX(i) + s.vStart; }
    batch.geo.setIndex(new THREE.BufferAttribute(index, 1));
    const U = material.userData.geoU;
    U.uGeoN.value = batch.subs.length;
    for (const s of batch.subs) U.uGeoV.value[s.index] = s.vStart;
    return sub;
  }
  grow(batch, needed) {
    let capacity = Math.max(64, batch.capacity);
    while (capacity < needed) capacity *= 2;
    const previous = batch.mesh, geo = batch.geo;
    if (previous) geo.dispose();
    for (const name of batch.layout) {
      const old = geo.attributes[name], original = batch.source.geometry.attributes[name] || old;
      // 11/6 fixc1721（姉川の描く通し 311 秒で落ちた）：元の束の形が片付けで属性を失っていたら、作り直さず前の枠を使う。
      if (!original) continue;
      const attribute = new THREE.InstancedBufferAttribute(new original.array.constructor(capacity * original.itemSize), original.itemSize, original.normalized);
      if (old) attribute.array.set(old.array);
      geo.setAttribute(name, attribute.setUsage(THREE.DynamicDrawUsage));
    }
    const row = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1);
    if (geo.attributes.aArmyRow) row.array.set(geo.attributes.aArmyRow.array);
    geo.setAttribute('aArmyRow', row.setUsage(THREE.DynamicDrawUsage));
    if (batch.atlas) {
      const fl = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1);
      if (geo.attributes.aFlagL) fl.array.set(geo.attributes.aFlagL.array);
      geo.setAttribute('aFlagL', fl.setUsage(THREE.DynamicDrawUsage));
    }
    const mesh = new THREE.InstancedMesh(geo, batch.material, capacity);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = previous?.count || 0; mesh.frustumCulled = false;
    mesh.receiveShadow = batch.source.receiveShadow; mesh.renderOrder = batch.source.renderOrder;
    mesh.userData.armyBatch = true; mesh.userData.noFreeze = true; if (batch.split) mesh.userData.armySplit = true;   // 12/13 F21：aSplit の付く束（?f21pack の前後の写真で消して比べる印）
    if (batch.color) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(THREE.DynamicDrawUsage);
    if (previous) {
      mesh.instanceMatrix.array.set(previous.instanceMatrix.array);
      if (mesh.instanceColor) mesh.instanceColor.array.set(previous.instanceColor.array);
      this.scene.remove(previous); previous.dispose();
    }
    batch.mesh = mesh; batch.capacity = capacity;
    batch.uploads = [mesh.instanceMatrix, geo.attributes.aArmyRow];
    if (mesh.instanceColor) batch.uploads.push(mesh.instanceColor);
    if (batch.atlas) batch.uploads.push(geo.attributes.aFlagL);
    for (const name of batch.layout) batch.uploads.push(geo.attributes[name]);
    // 転送範囲の入れ物も拡張時だけ作り、描画後に空になる一覧へ再利用する。
    batch.ranges = batch.uploads.map(() => ({ start: 0, count: 0 }));
    batch.dirty = true;
  }
  selection(source, flagOnly) {
    const attributes = source.geometry.attributes, clash = attributes.aClash;
    const flags = flagOnly && attributes.aInfo2;
    const info = SOLID_THIN && attributes.aInfo;
    const matrices = source.instanceMatrix;
    const U = source.material.userData.armyU;
    let blocks;
    if (clash) {
      blocks = this.blockStates.get(U);
      if (!blocks) {
        blocks = { frame: -1, version: 0, values: new Float64Array(BLOCKS * 2) };
        this.blockStates.set(U, blocks);
      }
      // 歩き・斬り合いは選別に関係しない。討死と置換だけを隊ごとに一度調べる。
      if (blocks.frame !== this.frame) {
        for (let j = 0; j < BLOCKS; j++) {
          // 生きた枠の順番は整数。討死の補間中も半人の境目まで選び直さない。
          const dead = Math.floor(U.uBlk.value[j].z + 0.5), hidden = U.uBlk2.value[j].w > 0.5 ? 1 : 0;
          if (blocks.values[j * 2] !== dead || blocks.values[j * 2 + 1] !== hidden) {
            blocks.values[j * 2] = dead; blocks.values[j * 2 + 1] = hidden; blocks.version++;
          }
        }
        blocks.frame = this.frame;
      }
    }
    let selection = this.selections.get(source);
    if (!selection) {
      selection = { version: 0 };
      this.selections.set(source, selection);
    }
    const count = source.count;
    if (selection.count === count && selection.flags === flags && selection.flagVersion === flags?.version &&
      selection.matrices === matrices && selection.matrixVersion === matrices.version &&
      selection.clash === clash && selection.clashVersion === clash?.version &&
      selection.blocks === blocks && selection.blockVersion === blocks?.version &&
      selection.info === info && selection.infoVersion === info?.version) return selection;
    if (!selection.indices || selection.indices.length < count) selection.indices = new Uint32Array(source.instanceMatrix.count);
    let kept = 0, changed = false;
    for (let i = 0; i < count; i++) {
      // 本物へ替えた兵は take・yield が行列の大きさをゼロにして隠す。
      // 槍・幟・馬も含め、見えない枠を送らない。薄い形や極小の形は残す。
      const m = matrices.array, k = i * 16;
      if (m[k] === 0 && m[k + 1] === 0 && m[k + 2] === 0 &&
        m[k + 4] === 0 && m[k + 5] === 0 && m[k + 6] === 0 &&
        m[k + 8] === 0 && m[k + 9] === 0 && m[k + 10] === 0) continue;
      if (flags && flags.array[i * 2] === 0) continue;
      // 携帯は足軽を半分に（乱数の印で選ぶので、騎馬と乗り手・体と指物は同じ者が残る）
      if (info && info.array[i * 4 + 1] < 3 && info.array[i * 4] < 0.5) continue;
      if (clash && clash.array[i * 4 + 3] <= 0.5) {
        const j = Math.floor(clash.array[i * 4] + 0.5) * 2;
        if (blocks.values[j + 1] || clash.array[i * 4 + 1] < blocks.values[j]) continue;
      }
      if (selection.indices[kept] !== i) changed = true;
      selection.indices[kept++] = i;
    }
    if (selection.kept !== kept || changed) selection.version++;
    selection.kept = kept; selection.count = count; selection.flags = flags; selection.flagVersion = flags?.version;
    selection.matrices = matrices; selection.matrixVersion = matrices.version;
    selection.clash = clash; selection.clashVersion = clash?.version;
    selection.blocks = blocks; selection.blockVersion = blocks?.version;
    selection.info = info; selection.infoVersion = info?.version;
    return selection;
  }
  pack(source, batch, row, start, count, flagL = -1, flagOnly = batch.flagOnly) {
    const mesh = batch.mesh, at = batch.used++;
    let slot = batch.slots[at];
    if (!slot) batch.slots[at] = slot = { world: new Float64Array(16), versions: new Array(batch.layout.length) };
    let changed = slot.source !== source || slot.geometry !== source.geometry || slot.start !== start || slot.count !== count ||
      slot.matrixVersion !== source.instanceMatrix.version || slot.colorVersion !== source.instanceColor?.version;
    const selection = this.selection(source, flagOnly);
    const kept = selection ? selection.kept : count;
    if (slot.selection !== selection || slot.selectionVersion !== selection?.version) changed = true;
    if (slot.kept !== kept || slot.flagL !== flagL) changed = true;
    const world = source.matrixWorld.elements;
    for (let k = 0; k < 16; k++) if (slot.world[k] !== world[k]) changed = true;
    for (let k = 0; k < batch.layout.length; k++) if (slot.versions[k] !== source.geometry.attributes[batch.layout[k]].version) changed = true;
    const sp = F21PACK ? source.geometry.attributes.aSplit : null;
    if (F21PACK && (slot.split !== sp || slot.splitVersion !== sp?.version)) changed = true;
    // 同じ位置の同じ兵は写し直さず、足踏み・斬り合いは共有表だけを更新する。
    if (!changed) return kept;
    for (let out = 0; out < kept; out++) {
      const i = selection ? selection.indices[out] : out;
      source.getMatrixAt(i, this.matrix);
      this.worldMatrix.multiplyMatrices(source.matrixWorld, this.matrix);
      mesh.setMatrixAt(start + out, this.worldMatrix);
      if (mesh.instanceColor) for (let k = 0; k < 3; k++) mesh.instanceColor.array[(start + out) * 3 + k] = source.instanceColor.array[i * 3 + k];
      for (const name of batch.layout) {
        const from = source.geometry.attributes[name], to = mesh.geometry.attributes[name], size = from.itemSize;
        for (let k = 0; k < size; k++) to.array[(start + out) * size + k] = from.array[i * size + k];
      }
      mesh.geometry.attributes.aArmyRow.array[start + out] = F21PACK ? row + PACK_K * ((sp ? sp.array[i] : 0) + 2) : row;
      if (batch.atlas) mesh.geometry.attributes.aFlagL.array[start + out] = flagL;
    }
    if (F21PACK) { slot.split = sp; slot.splitVersion = sp?.version; }
    slot.source = source; slot.geometry = source.geometry; slot.start = start; slot.count = count; slot.kept = kept; slot.flagL = flagL;
    slot.selection = selection; slot.selectionVersion = selection?.version;
    slot.matrixVersion = source.instanceMatrix.version; slot.colorVersion = source.instanceColor?.version;
    slot.world.set(world);
    for (let k = 0; k < batch.layout.length; k++) slot.versions[k] = source.geometry.attributes[batch.layout[k]].version;
    batch.dirty = true;
    batch.dirtyStart = Math.min(batch.dirtyStart, start); batch.dirtyEnd = Math.max(batch.dirtyEnd, start + kept);
    return kept;
  }
  draw(renderer, camera, armies, clashes) {
    this.frame++;
    let jobs = 0;
    for (const batch of this.batches.values()) { batch.planned = 0; batch.needed = 0; }
    this.sources.length = 0;
    for (const army of armies || []) army.mesh.traverse(this.visit);
    for (const clash of clashes || []) clash.mesh.traverse(this.visit);
    if (camera?.isPerspectiveCamera && this.scene.fog) flatFogFar(this.scene.fog.far);
    // 霧の手前の軽い大軍は立体の人で描く（flat_rule.js の平たい兵には数えない）。30m の内は描かない
    //   11/1：カメラから 12m に詰めた（中景の乱戦が画面に写るように）。本物の兵の立つ所は形の側で避ける（uRealPts）。?midnear=0 で前の 30m
    SOLID_NEAR.value = FLAT.on ? (MID_NEAR ? 12 : 30) : 0;
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.projection);
    for (const source of this.sources) {
      let visible = camera.layers.test(source.layers);
      for (let parent = source; visible && parent; parent = parent.parent) visible = parent.visible;
      if (!visible) continue;
      // 画面外の元の束も描画層から外す。飛ばすだけだと元の束が描かれてしまう。
      // 12/06 kaito「近づいたら消えたら許さない」：近い兵の写し（world_lod.js lodSplit）は兵を入れ替えても囲みの球が最初の空の時のまま残り、
      //   画面の内にいても外と判じて隠していた（関ヶ原の山の備へ近づくと幟だけ残って兵が消えた）。兵の並びが変わったら囲みを測り直す
      if (source.frustumCulled && source.isInstancedMesh && (source.userData.bsVer !== source.instanceMatrix.version || source.userData.bsN !== source.count)) {
        source.userData.bsVer = source.instanceMatrix.version; source.userData.bsN = source.count;
        if (source.count) source.computeBoundingSphere();
      }
      if (source.frustumCulled && !this.frustum.intersectsObject(source)) {
        source.userData.armyBatchMask = source.layers.mask;
        source.layers.mask = 0; this.hidden.push(source);
        continue;
      }
      source.onBeforeRender(renderer, this.scene, camera, source.geometry, source.material, null);
      if (source.count && camera.layers.test(source.layers)) {
        const table = this.tables[source.material.userData.armyU.uBlk ? 1 : 0];
        const flagL = flagArrOk(source) ? flagTexLayer(source.material.map, this.frame, 2) : -1;
        const row = table.row(source.material), batch = this.batch(source, table, flagL >= 0), sub = this.lastSub;
        // 全隊を数えてから一度だけ広げる。同じコマで64→128→256…と
        // 配列・形・描画用の領域を何度も捨てて作り直さない。
        const count = source.count, selection = this.selection(source, sub ? sub.flagOnly : batch.flagOnly);
        const start = batch.planned || 0;
        batch.needed = Math.max(batch.needed || 0, start + count);
        batch.planned = start + (selection ? selection.kept : count);
        const job = this.jobs[jobs] || (this.jobs[jobs] = {});
        job.source = source; job.batch = batch; job.row = row; job.count = count; job.flagL = flagL; job.sub = sub;
        jobs++;
      }
      source.onAfterRender(renderer, this.scene, camera, source.geometry, source.material, null);
      // 0人も元の束を描かない。層は次の進行の前に戻す。
      source.userData.armyBatchMask = source.layers.mask;
      source.layers.mask = 0; this.hidden.push(source);
    }
    for (const batch of this.batches.values()) if (batch.needed > batch.capacity) this.grow(batch, batch.needed);
    // 一つにまとめた束の兵は形の順に詰める（形ごとの始まりを uGeoI へ）。ほかの束の順は変えない（形の番の無い仕事は 0 で並びのまま）
    const order = this.order || (this.order = []); order.length = jobs;
    for (let i = 0; i < jobs; i++) order[i] = i;
    if (GEO_MERGE) for (let i = 1; i < jobs; i++) { const v = order[i], kv = this.jobs[v].sub?.index || 0; let j = i - 1; while (j >= 0 && (this.jobs[order[j]].sub?.index || 0) > kv) { order[j + 1] = order[j]; j--; } order[j + 1] = v; }
    for (const batch of this.batches.values()) if (batch.merged) { batch.iStart = batch.iStart || new Float32Array(GEO_MAX); batch.iStart.fill(-1); }
    for (let n = 0; n < jobs; n++) {
      const job = this.jobs[order[n]], source = job.source, batch = job.batch, mesh = batch.mesh;
      if (job.sub && batch.iStart[job.sub.index] < 0) batch.iStart[job.sub.index] = mesh.count;
      // 描画後に枠数を戻す亡骸・遠近の写しも、選別には描く時の数を使う。
      const saved = source.count;
      source.count = job.count;
      try { mesh.count += this.pack(source, batch, job.row, mesh.count, job.count, job.flagL, job.sub ? job.sub.flagOnly : batch.flagOnly); }
      finally { source.count = saved; job.source = job.batch = job.sub = null; }
      mesh.visible = mesh.count > 0;
      if (mesh.count && !mesh.parent) this.scene.add(mesh);
    }
    for (const batch of this.batches.values()) {
      if (!batch.merged) continue;
      const I = batch.material.userData.geoU.uGeoI.value, end = batch.mesh ? batch.mesh.count : 0;
      for (let k = batch.subs.length - 1; k >= 0; k--) I[k] = batch.iStart[k] >= 0 ? batch.iStart[k] : (k + 1 < batch.subs.length ? I[k + 1] : end);
    }
    for (const table of this.tables) table.update();
    let drawn = 0; for (const batch of this.batches.values()) if (batch.mesh?.visible) drawn += batch.mesh.count;
    FLAT.armyDrawn = FLAT.on ? 0 : drawn;
    FLAT.armySolid = FLAT.on ? drawn : 0;
    for (const batch of this.batches.values()) {
      // 消えていた隊の場所へ別の隊が詰まった時は、再登場した隊を必ず写し直す。
      for (let i = batch.used; i < batch.slots.length; i++) batch.slots[i].source = null;
      if (!batch.mesh?.count) {
        if (batch.mesh?.parent) this.scene.remove(batch.mesh);
        continue;
      }
      if (!batch.dirty) continue;
      for (let i = 0; i < batch.uploads.length; i++) {
        const attribute = batch.uploads[i], range = batch.ranges[i];
        const start = batch.dirtyStart * attribute.itemSize, end = batch.dirtyEnd * attribute.itemSize;
        if (end <= start) continue;
        if (attribute.updateRanges.length) {
          const previousEnd = range.start + range.count;
          range.start = Math.min(range.start, start); range.count = Math.max(previousEnd, end) - range.start;
        } else {
          range.start = start; range.count = end - start; attribute.updateRanges.push(range);
        }
        attribute.needsUpdate = true;
      }
    }
  }
  dispose() {
    this.restore();
    for (const batch of this.batches.values()) {
      if (batch.mesh) { this.scene.remove(batch.mesh); batch.mesh.dispose(); }
      batch.geo.dispose();
    }
    for (const material of this.materials.values()) material.dispose();
    for (const table of this.tables) table.dispose();
    for (const bucket of this.geometries.values()) for (const entry of bucket) entry.geometry.dispose();
    this.geometries.clear();
    for (const geo of this.sampleGeos || []) geo.dispose();
    this.sampleGeos = null;
    this.batches.clear(); this.materials.clear();
  }
}
