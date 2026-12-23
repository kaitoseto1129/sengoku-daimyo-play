// kacchu4（kaito 12/02）：AI（Rodin）がメトロポリタン美術館の具足 2001.642 の写真から作った形を、今の骨のゲーム用に組み直した当世具足（tools/kacchu4_build.py）。
//   形：src/bin/kacchu4.bin（LOD0・1・2。骨と Bind Pose は K705 の体と同じ）／絵：src/bin/tex/kacchu4_{col,nrm,orm}（高い形から焼いた 2K の色・法線、1K の ORM）
//   色は手本の具足そのまま（色替えのマスクは無い＝全員が同じ配色）。既定は今の形のまま。?kacchu4=1 で名の無い侍（徒歩・馬上）に着せる
import * as THREE from 'three';
import { GLTFLoader } from './glb_loader.js';
import { assetBytes, compressedTex } from './bin_assets.js';
import { MEM_TIGHT } from './settings.js';

export const K4_ON = typeof location !== 'undefined' && /[?&]kacchu4=1/.test(location.search);
export const K4 = { ready: false, lod: null, tex: null, mat: null, err: null, n: 0 };
// 12/23 クラウドさ（K1326/K1327 実機の記憶）：名の無い武将・具足を借りる人の下地の絵（col・nrm・orm）は ASTC が無く、携帯は 1024 角の生の絵（一枚 5.3MB）で持っていた。
//   busho3d.js と同じく、携帯（MEM_TIGHT）は 1024 角の ASTC（<名>_p.astc.bin・tools/b3_astc.py）を先に読む。?b3p=0 で前
const K4P = typeof location === 'undefined' || !/[?&]b3p=0/.test(location.search);
async function tex(name, srgb, small) {
  const tp = MEM_TIGHT && K4P ? await compressedTex(name + '_p', { srgb, anisotropy: 4 }).catch(() => null) : null;
  if (tp) return tp;
  const t = await compressedTex(name, { srgb, anisotropy: 4 }).catch(() => null);
  if (t) return t;
  const r = await fetch(new URL('./bin/tex/' + name + '.jpg.bin', import.meta.url));
  if (!r.ok) throw new Error('絵が無い ' + name);
  const bmp = await createImageBitmap(new Blob([await r.arrayBuffer()], { type: 'image/jpeg' }), small ? { resizeWidth: small, resizeHeight: small, resizeQuality: 'high' } : undefined);
  const x = new THREE.Texture(bmp);
  x.flipY = false; x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.anisotropy = 4; x.needsUpdate = true;
  return x;
}
let loading = null;
export function loadK4() {
  if (loading) return loading;
  loading = (async () => {
    const buf = await assetBytes('kacchu4');
    const ab = buf.byteOffset === 0 && buf.byteLength === buf.buffer.byteLength ? buf.buffer : buf.slice().buffer;
    const g = await new GLTFLoader().parseAsync(ab, '');
    const ms = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) ms.push(o); });
    ms.sort((a, b) => (a.name < b.name ? -1 : 1));
    if (ms.length < 3) throw new Error('具足の形が足りない');
    K4.lod = ms.map((m, i) => {
      const lg = m.geometry;
      lg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3);
      lg.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -0.1, -1), new THREE.Vector3(1, 2.1, 1));
      lg.userData.k705 = i; lg.userData.k4 = i;
      return lg;
    });
    const sm = MEM_TIGHT ? 1024 : 0;
    // K1206（kaito「名のある武将の甲冑が全部白っぽい」）：自分の具足の無い名のある武将の下地は、白い糸を縅の色の升へ・板を黒漆へ Blender で塗り直した絵（b3_hito.py --name b3_kihon --shiro）。?b3shiro=0 で前。K1206 夜：縅の升を少し明るく塗った kacchu4y（--yoru）。?b3yoru=0 で前
    const [col, nrm, orm] = await Promise.all([tex(K4_ON || typeof location !== 'undefined' && /[?&]b3shiro=0/.test(location.search) ? 'kacchu4_col' : typeof location !== 'undefined' && /[?&]b3yoru=0/.test(location.search) ? 'kacchu4k_col' : 'kacchu4y_col', true, sm), tex('kacchu4_nrm', false, sm), tex('kacchu4_orm', false, 1024)]);
    K4.tex = { col, nrm, orm };
    const m = new THREE.MeshStandardMaterial({ map: col, normalMap: nrm, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 0.3, side: THREE.DoubleSide });   // AI の金属の絵は漆まで金属と見なしていて、曇りの戦で真っ黒に沈む。金属は三割だけ効かせる
    m.envMapIntensity = 1.8; m.aoMapIntensity = 0.55;
    K4.mat = m;
    K4.ready = true;
  })().catch((e) => { K4.err = String(e && e.stack || e).slice(0, 300); console.warn('具足（kacchu4）を読めませんでした', e); });
  return loading;
}
