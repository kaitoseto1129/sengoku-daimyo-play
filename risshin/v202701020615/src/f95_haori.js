// ?f95haori=1（12/27 クラウド F95・司令塔「位の形のまま羽織だけ重ねる」）：本人の 9 月の胴丸（hero9）に合う袖なしの陣羽織の形。
//   形は Blender（tools/f95_haori.py）：胴丸の胴・腰・草摺の外形に沿わせた一枚の布（372 点・616 三角・衿と裾の縁取りの帯・縦の襞）。骨の並びと重みは胴丸と同じなので、胴丸の骨組へそのまま付ける。
//   色は品の色（cosmetics.js の陣羽織）。絵は羅紗の毛羽の法線の小さな一枚だけ。本人だけ・一体だけ。旗が切の時は読まない
import * as THREE from 'three';
import { GLTFLoader } from './glb_loader.js';
import { binaryBytes } from './bin_assets.js';
import { F95HAORI } from './f95_hero.js';
let GEO = null, loading = null;
const MATS = new Map();
export function loadF95Haori() {
  return loading || (loading = (async () => {
    const buf = await binaryBytes(new URL('./bin/f95_haori.bin', import.meta.url));
    const gl = await new GLTFLoader().parseAsync(buf, '');
    let g = null; gl.scene.traverse((o) => { if (o.isMesh && !g) g = o.geometry; });
    g.setAttribute('skinIndex', g.getAttribute('_joints')); g.setAttribute('skinWeight', g.getAttribute('_weights')); g.deleteAttribute('_joints'); g.deleteAttribute('_weights');
    g.computeBoundingSphere(); GEO = g; return g;
  })().catch((e) => { console.warn('f95_haori', e); return null; }));
}
if (F95HAORI && typeof location !== 'undefined') loadF95Haori();
// 羅紗の毛羽の法線の絵（128 角・繰り返し・tools/f95_haori.py が書く）。衿と裾の縁取りは形の頂点の色（黒天鵞絨の帯）
let NRM = null;
const nrmTex = () => { if (!NRM) { NRM = new THREE.TextureLoader().load(new URL('./bin/tex/f95_haori_nrm.jpg.bin', import.meta.url).href); NRM.wrapS = NRM.wrapT = THREE.RepeatWrapping; NRM.repeat.set(14, 9); NRM.anisotropy = 4; } return NRM; };
const matOf = (col) => { let m = MATS.get(col); if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.96, metalness: 0, side: THREE.DoubleSide, vertexColors: true, normalMap: nrmTex(), normalScale: new THREE.Vector2(0.7, 0.7) }); MATS.set(col, m); } return m; };
// 胴丸を着せた直後に呼ぶ（humans_runtime.js）。形がまだ読めていなければ、読めた時に同じ人へ付ける
export function f95HaoriDress(h, col) {
  const dm = h.parts && h.parts.domaru; if (!dm || !dm.skeleton || h.parts.f95haori) return;
  const put = () => {
    if (!GEO || h.parts.domaru !== dm || h.parts.f95haori || !dm.parent) return;
    const m = new THREE.SkinnedMesh(GEO, matOf(col)); m.name = 'f95haori';
    m.bind(dm.skeleton, new THREE.Matrix4()); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    dm.parent.add(m); h.parts.f95haori = m;
  };
  if (GEO) put(); else loadF95Haori().then(put);
}
