// 同梱の形（assets/battle/*.glb）の読み口（11/1 ex_assets_v2）。
// tools/bootload_glb.mjs が gltfpack の meshopt（EXT_meshopt_compression）で縮めた形を戻す。縮めていない形もそのまま読める。
// 戻す道具は three の同じ版の物（中に wasm を持つ。読み込みの時にほかの所へ取りに行かない）。
import * as THREE from 'three';
import { GLTFLoader as BaseLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/meshopt_decoder.js';   // 12/29 K1801：three r160 の物の写し（読み終えた後の作業場を小さく入れ替える口つき）
import { ASSET_OF, compressedTex } from './bin_assets.js';

// K736・K737（11/29 重さ）：GLB の中の絵（jpg・png・webp）を、tools/k736_glb_astc.py が作った ASTC（src/bin/tex/<素材>_i<絵の番号>.astc.bin・Arm の astcenc）で読む。
//   GLB の絵は戻さず（生の絵 4 byte/px を GPU と JS に持たない）、ASTC を送る（4x4＝1 byte/px・6x6＝0.44 byte/px）。兜四つ・鞍・清洲・小物・建物で生 約33MB → 約7MB。
//   表：素材 → { 絵の番号: 'c'（色）・'l'（線形）・'n'（法線）・末尾 a（透けあり） }。ASTC の無い機械・?k736=0・読めない時は今のまま GLB の絵
const ASTC_IMG = {
  lupa_kabuto_kuro: { 0: 'c', 1: 'l', 2: 'n' }, rodin_busho_kabuto: { 0: 'c' }, tsg_kabuto_zunari: { 0: 'c' }, tsg_kabuto_hoshi: { 0: 'c' }, meshy_kura: { 0: 'c' },
  kiyosu: { 0: 'c', 1: 'c', 2: 'c', 3: 'c', 4: 'c', 5: 'c', 6: 'c', 7: 'c', 8: 'c' },
  props_ext: { 0: 'c', 1: 'c', 2: 'c', 3: 'ca', 4: 'c', 5: 'c', 6: 'c', 7: 'c' }, bldg: { 0: 'c', 1: 'c' },
  // K697・K705 の人：粗さの絵（512 角）だけ。色の絵（2048 角）は k697_body.js の parseAstcCol（<名>_col・6x6）
  k697_ashigaru: { 1: 'l' }, k697_samurai: { 1: 'l' }, k697_kosode: { 1: 'l' }, k697_kosode_w: { 1: 'l' }, k697_kosode_w2: { 1: 'l' }, k697_tachi: { 1: 'l' }, k697_tachi2: { 1: 'l' }, k697_tachi3: { 1: 'l' }, k697_ranmaru: { 1: 'l' }, k697_ranmaru2: { 1: 'l' }, k705_bushou: { 1: 'l' },
};
// 指紋（GLB の中の絵の bytes の長さと間引いた FNV）。見た目の係が GLB を作り直して絵が替わったら、古い ASTC を使わず GLB の絵へ戻る
//   （作り直したら tools/k736_glb_astc.py を流し、出た指紋をここへ写す。k697_body.js の K697 の色の絵も同じ）
export const ASTC_FP = {
  k697_ashigaru: ['eeqa.i83n3h', '3xh.15e36q7'], k697_samurai: ['g4p2.1cbfthg', '3wz.1te6fr9'], k697_kosode: ['e0a9.cju9du', '3xu.rlmco0'], k697_kosode_w: ['e0a9.cju9du', '3xu.rlmco0'], k697_kosode_w2: ['e0a9.cju9du', '3xu.rlmco0'], k697_tachi: ['e0a9.cju9du', '3xu.rlmco0'], k697_tachi2: ['e0a9.cju9du', '3xu.rlmco0'], k697_tachi3: ['e0a9.cju9du', '3xu.rlmco0'], k697_ranmaru: ['g0jo.1qc8n3p', '3vj.16996p1'], k697_ranmaru2: ['g0jo.1qc8n3p', '3vj.16996p1'], k705_bushou: ['hykl.qhpf55', '3xn.zav16s'],
  lupa_kabuto_kuro: ['1c6j.1crnpda', '1ak6.f7920q', '4fsb.we7nlh'], rodin_busho_kabuto: ['7rys.16y99cl'], tsg_kabuto_zunari: ['5wo7.1psuozu'], tsg_kabuto_hoshi: ['43o6.1jme6ok'], meshy_kura: ['2zld.63738v'],
  kiyosu: ['5bs.8qpc21', '5j2.wcjjlu', '1we.g92occ', 'hk.1g9pz0k', 'u2.1svuam1', '1te.1idjs1g', '3dq.10mgayo', 'eog.qe88k', '7ei.1xs9mg'],
  props_ext: ['52a.1ha1ia5', '7e6.11u10cm', '9lw.56pwzz', 'p1m.51wor7', '62i.150hh23', '4q2.14m16og', '6gs.ywl2fo', '1gs.qw8hn1'], bldg: ['852.1x976y2', '4v7.14qammu'],
};
// 同じ絵を使う形の別名（k697_kosode_w＝座る女は k697_kosode の絵・ASTC を使う）
const ASTC_TEX_OF = { k697_kosode_w: 'k697_kosode', k697_kosode_w2: 'k697_kosode', k697_tachi: 'k697_kosode', k697_tachi2: 'k697_kosode', k697_tachi3: 'k697_kosode', k697_ranmaru2: 'k697_ranmaru' };   // K744 立って戦う小袖の男（k697_tachi）も同じ絵
export function imageFP(u8) {
  let h = 0x811c9dc5; const st = Math.max(1, Math.floor(u8.length / 256));
  for (let i = 0; i < u8.length; i += st) { h ^= u8[i]; h = Math.imul(h, 16777619) >>> 0; }
  return u8.length.toString(36) + '.' + h.toString(36);
}
const ASTC_OFF = typeof location !== 'undefined' && /[?&]k736=0/.test(location.search);
const WRAP = { 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping, 10497: THREE.RepeatWrapping };
function astcImagePlugin(name) {
  const table = ASTC_IMG[name];
  return (parser) => {
    const bySrc = new Map();
    const self = {
      name: 'K736_astc_img',
      loadTexture(ti) {
        const def = parser.json.textures?.[ti];
        const src = def && (def.extensions?.EXT_texture_webp?.source ?? def.source);
        if (src == null || !table[src]) return null;
        // 指紋が合わない（GLB の絵が作り直された）時は ASTC を使わない
        if (!bySrc.has('fp' + src)) {
          let ok = false;
          try { const im = parser.json.images[src], bv = parser.json.bufferViews[im.bufferView], body = parser.extensions.KHR_binary_glTF?.body;
            ok = !!body && bv.buffer === 0 && imageFP(new Uint8Array(body, bv.byteOffset || 0, bv.byteLength)) === ASTC_FP[name]?.[src]; } catch (e) { ok = false; }
          bySrc.set('fp' + src, ok);
        }
        if (!bySrc.get('fp' + src)) return null;
        let p = bySrc.get(src);
        if (!p) bySrc.set(src, p = compressedTex((ASTC_TEX_OF[name] || name) + '_i' + src, { srgb: table[src][0] === 'c', anisotropy: 4 }).catch(() => null));
        return p.then((t) => {
          if (!t) {   // 読めない時は、この口を飛ばして元の読み方（webp の口・既定）へ
            for (const pl of Object.values(parser.plugins)) { if (pl !== self && pl.loadTexture) { const r = pl.loadTexture(ti); if (r) return r; } }
            return parser.loadTexture(ti);
          }
          const sp = parser.json.samplers?.[def.sampler] || {};
          const tex = t.clone(); tex.mipmaps = t.mipmaps;   // 同じ絵を別の口（sampler）で使う時も中身は一つ（mipmaps は同じ配列＝送った後の手放しも効く）
          tex.wrapS = WRAP[sp.wrapS] ?? THREE.RepeatWrapping; tex.wrapT = WRAP[sp.wrapT] ?? THREE.RepeatWrapping;
          if (sp.magFilter === 9728) tex.magFilter = THREE.NearestFilter;
          tex.name = parser.json.images?.[src]?.name || name + '_i' + src;
          tex.userData.k736 = true; tex.needsUpdate = true;
          return tex;
        });
      },
    };
    return self;
  };
}

// 12/19 クラウド F11（K727 読み込みの山・?f11once=1・既定は切）：three の GLTFLoader は GLB の BIN の塊を丸ごと slice で写してから（GLTFBinaryExtension）、
//   その中の部分をもう一度写す。稲葉山の読み込みで BIN の丸写しが 32 回・22.8MB の一時の配列になっていた（--alloc）。
//   入の時は、GLB の頭と JSON を自分で読み、bufferView（と meshopt の元の位置）を BIN の始まりの分だけずらして、GLB の配列そのものを本体として渡す（読みの初め beforeRoot）。
//   中のバイトは同じ＝形・絵は同じ。GLB でない物・読めない物は今まで通り
const F11ONCE = typeof location !== 'undefined' && /[?&]f11once=1(&|$)/.test(location.search);
function glbNoCopy(ab) {
  try {
    if (ab.byteLength < 28) return null;
    const dv = new DataView(ab);
    if (dv.getUint32(0, true) !== 0x46546C67 || dv.getUint32(4, true) !== 2) return null;   // 'glTF' 版 2
    const jl = dv.getUint32(12, true); if (dv.getUint32(16, true) !== 0x4E4F534A) return null;   // 'JSON'
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jl)));
    const o = 20 + jl; if (o + 8 > ab.byteLength || dv.getUint32(o + 4, true) !== 0x004E4942) return null;   // 'BIN'
    const bin = o + 8;
    if (!json.buffers || !json.buffers.length || json.buffers[0].uri !== undefined) return null;
    for (const bv of json.bufferViews || []) {
      if ((bv.buffer || 0) === 0) bv.byteOffset = (bv.byteOffset || 0) + bin;
      const mx = bv.extensions && bv.extensions.EXT_meshopt_compression; if (mx && (mx.buffer || 0) === 0) mx.byteOffset = (mx.byteOffset || 0) + bin;
    }
    return json;
  } catch (e) { return null; }
}
function glbBodyPlugin(ab) {
  const f = (parser) => ({ name: 'F11_glb_body', beforeRoot() { parser.extensions.KHR_binary_glTF = { name: 'KHR_binary_glTF', body: ab, content: null }; return null; } });
  f._f11body = true;
  return f;
}
export class GLTFLoader extends BaseLoader {
  constructor(manager) {
    super(manager);
    this.setMeshoptDecoder(MeshoptDecoder);
  }
  parse(data, path, onLoad, onError) {
    const name = !ASTC_OFF && data && typeof data === 'object' && ASSET_OF.get(data);
    if (name && ASTC_IMG[name] && !this._k736) { this._k736 = true; this.pluginCallbacks.unshift(astcImagePlugin(name)); }
    if (F11ONCE && data instanceof ArrayBuffer) { const j = glbNoCopy(data); if (j) { if (typeof window !== 'undefined') window.__f11onceN = (window.__f11onceN || 0) + 1; this.pluginCallbacks = [glbBodyPlugin(data), ...this.pluginCallbacks.filter((f) => !f._f11body)]; return super.parse(j, path, onLoad, onError); } }
    return super.parse(data, path, onLoad, onError);
  }
}
