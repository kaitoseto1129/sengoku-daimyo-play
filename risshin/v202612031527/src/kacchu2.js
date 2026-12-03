// 具足を根から（kaito 12/02）：Blender で板を一枚ずつ厚みのある形として組んだ当世具足（tools/kacchu2_build.py。仕様は docs/status/kacchu_order/spec.md）。
//   胴（桶側・長側五段・立挙・胸板・押付板・脇板・肩上）・草摺七間五段・当世袖・筋兜（鉢・眉庇・錣四段・吹返・前立）・面頬と垂・佩楯・脛当・籠手・上帯。
//   形：src/bin/kacchu2.bin（LOD0・1・2 の三つの形。骨と Bind Pose は K705 の体と同じ＝k705_bushou.js の骨の並び・逆行列をそのまま使う）
//   絵：src/bin/tex/kacchu2_{col,nrm,orm,msk}（2K の Base Color・Normal・ORM・Color Mask。ASTC があれば ASTC、無ければ jpg）
//   色：Color Mask（R 漆・G 縅・B 布）で、家の漆・人ごとの縅・小袖の色へ（色違いごとに絵を持たない）。
// 既定は今の形のまま。?kacchu2=1 で名の無い侍（徒歩・馬上）に着せる（兜・面頬・首元は形に入っているので、今の兜の作りは付けない）
import * as THREE from 'three';
import { GLTFLoader } from './glb_loader.js';
import { assetBytes, compressedTex } from './bin_assets.js';
import { MEM_TIGHT } from './settings.js';

// kacchu5（12/02）：形・UV・骨・ORM・マスクは同じまま、色と法線だけ AI（Rodin）の具足 2001.642 から焼き写した絵（tools/kacchu5_build.py）。?kacchu5=1
//   色は手本の配色が主。色替えは布と、朱の漆の家（赤備え）だけ効かせる（?k5tint=1 で漆・縅も人ごとの色へ）
export const K5_ON = typeof location !== 'undefined' && /[?&]kacchu5=1/.test(location.search);
const K5_TINT = typeof location !== 'undefined' && /[?&]k5tint=1/.test(location.search);
// kacchu6（12/02）：騎馬の侍だけ。同じ形に、Rodin の騎馬武者の具足（Met の朽葉糸の具足 DT11520〜22 から）の色と法線を焼き写した絵（tools/kacchu5_build.py --src=kiba）。?kacchu6=1
//   徒歩の侍は ?kacchu2=1・?kacchu5=1 の指定のまま（無ければ今の形）
export const K6_ON = typeof location !== 'undefined' && /[?&]kacchu6=1/.test(location.search);
export const K2_ON = typeof location !== 'undefined' && (/[?&]kacchu2=1/.test(location.search) || K5_ON);
// kacchu7（kaito 12/03 の七種類の手本）：?kacchu7=1 で、足軽（槍・弓・鉄砲）・雑兵・侍（足軽大将）・騎馬武者・武将を、同じ作りの形へ。
//   足軽＝kacchu2_ashigaru（鉄の陣笠・手拭い・黒漆の桶側胴・袖印・茶の裁着袴）／雑兵＝kacchu2_zohyo（腹巻の胴・鉢巻）／侍＝kacchu2_taisho（頭形兜・金の胸板・紺の縅）
//   騎馬武者＝侍の形（kacchu2）に kacchu5 の絵（黒っぽい具足）／武将＝kacchu2_busho（奥平信昌の具足）
//   12/03 kaito「今日全部アプリに入れよう。今のやつはクソだから」＝既定で入。?kacchu7=0 で前の形
export const K7_ON = typeof location === 'undefined' ? false : !/[?&]kacchu7=0/.test(location.search);
// 携帯は絵の持ち分を抑える：弓・鉄砲足軽の形は槍足軽の形で代える（持ち物の違いだけ）
const K7_KINDS = MEM_TIGHT ? ['ashigaru', 'zohyo', 'taisho', 'busho'] : ['ashigaru', 'ashigaru_yumi', 'ashigaru_teppo', 'zohyo', 'taisho', 'busho'];
export const k7Ready = () => !!(K2.ready && K2.v && K2.v.ashigaru);
export function k7Kind(u, L) { const t = u && u.type; const k = L && L.hat === 'hachimaki' ? 'zohyo' : t === 'bow' ? 'ashigaru_yumi' : t === 'gun' ? 'ashigaru_teppo' : 'ashigaru'; return K2.v && K2.v[k] ? k : 'ashigaru'; }
export const K2_ANY = K2_ON || K6_ON || K7_ON;
export const K2 = { ready: false, lod: null, tex: null, err: null, n: 0 };
async function tex(name, srgb, small) {
  const t = await compressedTex(name, { srgb, anisotropy: 4, wrap: THREE.RepeatWrapping }).catch(() => null);
  if (t) return t;
  const r = await fetch(new URL('./bin/tex/' + name + '.jpg.bin', import.meta.url));
  if (!r.ok) throw new Error('絵が無い ' + name);
  const blob = new Blob([await r.arrayBuffer()], { type: 'image/jpeg' });
  const bmp = await createImageBitmap(blob, small ? { resizeWidth: small, resizeHeight: small, resizeQuality: 'high' } : undefined);
  const x = new THREE.Texture(bmp);
  x.flipY = false; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.anisotropy = 4;
  x.wrapS = x.wrapT = THREE.RepeatWrapping; x.needsUpdate = true;   // 陣羽織の面は u を 1 ずらしてある
  return x;
}
// 束ねて描く兵（crowd_vat.js）の頂点の色を引くための 256 角の画素
async function pix(name) {
  try {
    const r = await fetch(new URL('./bin/tex/' + name + '.jpg.bin', import.meta.url)); if (!r.ok) return null;
    const bmp = await createImageBitmap(new Blob([await r.arrayBuffer()], { type: 'image/jpeg' }), { resizeWidth: 256, resizeHeight: 256, resizeQuality: 'high' });
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(bmp, 0, 0, 256, 256); bmp.close?.();
    return cx.getImageData(0, 0, 256, 256).data;
  } catch (e) { return null; }
}
async function loadGeo(bin) {
  const buf = await assetBytes(bin);
  const ab = buf.byteOffset === 0 && buf.byteLength === buf.buffer.byteLength ? buf.buffer : buf.slice().buffer;
  const g = await new GLTFLoader().parseAsync(ab, '');
  const ms = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) ms.push(o); });
  ms.sort((a, b) => (a.name < b.name ? -1 : 1));
  if (ms.length < 3) throw new Error('具足の形が足りない ' + bin);
  return ms.map((m, i) => {
    const lg = m.geometry;
    lg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3);
    lg.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -0.1, -1), new THREE.Vector3(1, 2.1, 1));
    lg.userData.k705 = i; lg.userData.k2 = i;
    return lg;
  });
}
let loading = null;
export function loadK2() {
  if (loading) return loading;
  loading = (async () => {
    K2.lod = await loadGeo('kacchu2');
    const sm = MEM_TIGHT ? 1024 : 0, k5 = K5_ON || K7_ON;
    const [col, nrm, orm, msk] = await Promise.all([tex(k5 ? 'kacchu5_col' : 'kacchu2_col', true, sm), tex(k5 ? 'kacchu5_nrm' : 'kacchu2_nrm', false, sm), tex('kacchu2_orm', false, 1024), tex('kacchu2_msk', false, 1024)]);
    K2.tex = { col, nrm, orm, msk };
    if (K6_ON) { const [c6, n6] = await Promise.all([tex('kacchu6_col', true, sm), tex('kacchu6_nrm', false, sm)]); K2.tex6 = { col: c6, nrm: n6, orm, msk }; }
    if (K7_ON) {
      K2.v = {};
      for (const n of K7_KINDS) {
        try {
          const b = 'kacchu2_' + n;
          const s2 = MEM_TIGHT ? 512 : 1024;
          const [lod, c, nr, o, mk, pc, pm] = await Promise.all([loadGeo(b), tex(b + '_col', true, sm), tex(b + '_nrm', false, s2), tex(b + '_orm', false, s2), tex(b + '_msk', false, s2), pix(b + '_col'), pix(b + '_msk')]);
          const v = K2.v[n] = { lod, tex: { col: c, nrm: nr, orm: o, msk: mk }, px: pc, pm };
          if (n === 'busho') {   // 陣羽織（u が 1 より上の三角）を着ない武将の段
            v.lodN = lod.map((lg) => { const I = lg.index.array, U = lg.attributes.uv, keep = []; for (let t = 0; t < I.length; t += 3) if (U.getX(I[t]) < 1) keep.push(I[t], I[t + 1], I[t + 2]);
              const g = new THREE.BufferGeometry(); for (const k in lg.attributes) g.setAttribute(k, lg.attributes[k]); g.setIndex(new THREE.BufferAttribute((lg.index.array.constructor === Uint32Array ? Uint32Array : Uint16Array).from(keep), 1));
              g.boundingSphere = lg.boundingSphere; g.boundingBox = lg.boundingBox; g.userData.k705 = lg.userData.k705; g.userData.k2 = lg.userData.k2; return g; });
          }
        } catch (e) { console.warn('具足（' + n + '）を読めませんでした', e); }
      }
    }
    K2.ready = true;
  })().catch((e) => { K2.err = String(e && e.stack || e).slice(0, 300); console.warn('具足（kacchu2）を読めませんでした', e); });
  return loading;
}
// sp.k7（kacchu7 の種類）の形。無ければ侍の形
export function k2Lods(sp) { const v = sp && sp.k7 && K2.v && K2.v[sp.k7]; return v ? (v.lodN && !sp.haori ? v.lodN : v.lod) : K2.lod; }
// 束ねて描く中景の兵（crowd_vat.js → k697_body.js k697VatGeo）用の入れ物：種類ごとの段と、頂点の色（絵の色に、漆・縅・布の色替えを掛けた物）
//   names・inv・bind は K705 の体の物（呼ぶ側が渡す）。spec(tint) は k705SamSpec
const VATK = {};
const s2l = (x) => Math.pow(x / 255, 2.2);
export function k2VatK(kind, K705, spec) {
  const v = K2.v && K2.v[kind]; if (!v || !v.px || !K705.ready) return null;
  if (VATK[kind]) return VATK[kind];
  const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b, cl = (x, a, b) => Math.min(b, Math.max(a, x));
  const SP = new Map(), C = new THREE.Color();
  return (VATK[kind] = { ready: true, vkey: kind, names: K705.names, inv: K705.inv, bind: K705.bind, vatLod: [v.lod[0], v.lod[1]],
    vatCol(u, w, T, out) {
      const x = Math.min(255, Math.max(0, Math.floor((u - Math.floor(u)) * 256))), y = Math.min(255, Math.max(0, Math.floor((w - Math.floor(w)) * 256))), o = (y * 256 + x) * 4;
      let r = s2l(v.px[o]), g = s2l(v.px[o + 1]), b = s2l(v.px[o + 2]);
      if (v.pm) {
        let sp = SP.get(T); if (!sp) { const q = spec(T); sp = { lac: C.set(q.lac).toArray(), lace: C.set(q.lace).toArray(), cloth: C.set(q.cloth).toArray() }; SP.set(T, sp); }
        const l = lum(r, g, b), mr = v.pm[o] / 255, mg = v.pm[o + 1] / 255, mb = v.pm[o + 2] / 255;
        const kr = cl(l / 0.0058, 0.35, 3.2), kg = cl(l / 0.075, 0.35, 1.8), kb = cl(l / 0.055, 0.4, 1.7);
        r += ((sp.lac[0] + 0.02) * kr - r) * mr; g += ((sp.lac[1] + 0.02) * kr - g) * mr; b += ((sp.lac[2] + 0.02) * kr - b) * mr;
        r += ((sp.lace[0] * 1.25 + 0.01) * kg - r) * mg; g += ((sp.lace[1] * 1.25 + 0.01) * kg - g) * mg; b += ((sp.lace[2] * 1.25 + 0.01) * kg - b) * mg;
        r += (sp.cloth[0] * kb - r) * mb; g += (sp.cloth[1] * kb - g) * mb; b += (sp.cloth[2] * kb - b) * mb;
      }
      out[0] = r; out[1] = g; out[2] = b; return 0;
    } });
}
const K5_REF = [0.19, 0.075, 0.055];   // kacchu5 の漆・縅・布の明るさの物差し（kacchu5_build.py が出す数）
const MATS = new Map();
// sp：k705_bushou.js の k705Spec・k705SamSpec（lac 漆・lace 縅・cloth 布）
export function k2Material(sp) {
  const k6 = K6_ON && !!sp.kiba && !!K2.tex6, v7 = sp.k7 && K2.v && K2.v[sp.k7];
  const key = [sp.lac, sp.lace, sp.cloth, k6 ? 6 : 0, v7 ? sp.k7 : '', sp.haori || 0].join('|');
  let m = MATS.get(key); if (m) return m;
  const T = v7 ? v7.tex : k6 ? K2.tex6 : K2.tex;
  m = new THREE.MeshStandardMaterial({ map: T.col, normalMap: T.nrm, aoMap: T.orm, roughnessMap: T.orm, metalnessMap: T.orm, roughness: 1, metalness: 1, side: THREE.DoubleSide });
  m.normalScale.set(1.3, 1.3); m.aoMapIntensity = 1; m.envMapIntensity = 2.2;   // 黒漆は空の映り込みで板の形が読める
  // 色替えの効き（漆・縅・布）と、明るさの物差し。kacchu5 は焼き写した手本の色を残す
  const lc = new THREE.Color(sp.lac), lh = lc.getHSL({}), red = lh.s > 0.45 && (lh.h < 0.05 || lh.h > 0.95) && lh.l > 0.03;
  const k5 = (K5_ON || K7_ON) && !v7;
  const amt = k6 ? new THREE.Vector3(0, 0, 1) : !k5 || K5_TINT ? new THREE.Vector3(1, 1, 1) : new THREE.Vector3(red ? 1 : 0, 0, 1);   // kacchu6 は手本の朽葉の具足の色のまま（布だけ人ごと）
  const ref = k5 && !k6 ? new THREE.Vector3(K5_REF[0], K5_REF[1], K5_REF[2]) : new THREE.Vector3(0.0058, 0.075, 0.055);
  const U = { uK2Haori: { value: new THREE.Color(sp.haori || 0x3a3028) }, uK2Amt: { value: amt }, uK2Ref: { value: ref }, uK2Msk: { value: T.msk }, uK2Lac: { value: new THREE.Color(sp.lac) }, uK2Lace: { value: new THREE.Color(sp.lace) }, uK2Cloth: { value: new THREE.Color(sp.cloth) } };
  m.userData.k2U = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    // 絵の既定の色（黒漆・紅糸・鼠の布）の明るさを物差しに、板の照り・糸目・織り目の濃淡を残して色だけ替える
    sh.fragmentShader = 'uniform sampler2D uK2Msk; uniform vec3 uK2Lac, uK2Lace, uK2Cloth, uK2Amt, uK2Ref, uK2Haori;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 mk = texture2D(uK2Msk, vMapUv).rgb * uK2Amt;
        float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        vec3 c = diffuseColor.rgb;
        c = mix(c, (uK2Lac + vec3(0.02)) * clamp(l / uK2Ref.x, 0.35, 3.2), mk.r);
        c = mix(c, (uK2Lace * 1.25 + vec3(0.01)) * clamp(l / uK2Ref.y, 0.35, 1.8), mk.g);
        c = mix(c, uK2Cloth * clamp(l / uK2Ref.z, 0.4, 1.7), mk.b);
        if (vMapUv.x > 1.0) c = uK2Haori * clamp(l / 0.2, 0.55, 1.5);   // 陣羽織：布の織り目の濃淡のまま武将の羽織の色へ
        diffuseColor.rgb = c;
      }`);
  };
  m.customProgramCacheKey = () => 'kacchu2c';
  MATS.set(key, m);
  return m;
}
