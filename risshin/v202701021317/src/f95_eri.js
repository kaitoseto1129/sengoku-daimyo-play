// ?f95eri=1（12/27 クラウド F95）：小袖の名のある男（本能寺の信長ほか・K697 の座る人の形）に衿の殻を重ねる。
//   形は Blender（tools/f95_eri.py）：小袖の殻の衿ぐり（首の後ろの輪と胸の V）に沿う幅 4cm の帯（228 点・300 三角）。内は白い半衿・外は小袖の布を一段暗く。
//   骨の並びと重みは小袖の形と同じなので、その人の小袖の骨組へそのまま付ける。絵は使わない。旗が切の時は読まない
import * as THREE from 'three';
import { GLTFLoader } from './glb_loader.js';
import { binaryBytes } from './bin_assets.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { F95ERI } from './f95_hero.js';
let GEO = null, loading = null;
const MATS = new Map();
export function loadF95Eri() {
  return loading || (loading = (async () => {
    const buf = await binaryBytes(new URL('./bin/f95_eri.bin', import.meta.url));
    const gl = await new GLTFLoader().parseAsync(buf, ''); const out = {};
    gl.scene.traverse((o) => { if (!o.isMesh) return; const g = o.geometry; g.setAttribute('skinIndex', g.getAttribute('_joints')); g.setAttribute('skinWeight', g.getAttribute('_weights')); g.deleteAttribute('_joints'); g.deleteAttribute('_weights'); g.computeBoundingSphere(); out[o.name] = g; });
    GEO = out; return out;
  })().catch((e) => { console.warn('f95_eri', e); return null; }));
}
if (F95ERI && typeof location !== 'undefined') loadF95Eri();
const matOf = (col) => { let m = MATS.get(col); if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }); MATS.set(col, m); } return m; };
// 小袖の体（h.parts.k697）を着せて顔を直した直後に呼ぶ（humans_runtime.js）。kos＝小袖の色
// ?k0102saya（1/02 kaito2 O2・1/2 から既定で入）：武将表の顔に koshi がある人（静かな城下の老いた主人公）の左腰に打刀。形は Blender（tools/k0102_koshi.py）。
//   衿の二枚と刀を頂点の色で一つに束ねる＝描く回数は 2→1 に減る
const K0102SAYA = typeof location !== 'undefined' && !/[?&]k0102saya=0(&|$)/.test(location.search);   // 1/2 フル丙：前後の写真を見て皆の既定へ（?k0102saya=0 で前）
let KOSHI = null, KMAT = null;
const loadKoshi = () => KOSHI || (KOSHI = binaryBytes(new URL('./bin/k0102_koshi.bin', import.meta.url)).then((b) => new GLTFLoader().parseAsync(b, '')).then((gl) => { let g = null; gl.scene.traverse((o) => { if (o.isMesh) g = o.geometry; }); g.setAttribute('skinIndex', g.getAttribute('_joints')); g.setAttribute('skinWeight', g.getAttribute('_weights')); g.deleteAttribute('_joints'); g.deleteAttribute('_weights'); return g; }).catch((e) => { console.warn('k0102_koshi', e); return null; }));
function withKoshi(base, sword, nuno) {
  const col = (g0, hex) => { const g = new THREE.BufferGeometry(), n = g0.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(k, g0.attributes[k]); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setIndex(g0.index); return g; };
  const g = mergeGeometries([col(GEO.eri_shiro, 0xe9e4d6), col(GEO.eri_nuno, nuno), sword]); if (!g) return null;
  KMAT ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: THREE.DoubleSide });
  const m = new THREE.SkinnedMesh(g, KMAT); m.name = 'k0102koshi'; m.bind(base.skeleton, base.bindMatrix); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; return m;
}
export function f95EriDress(h, kos, koshi = false) {
  const base = h.parts && h.parts.k697; if (!base || !base.skeleton || h.parts.f95eri) return;
  const put = () => {
    if (!GEO || !GEO.eri_nuno || h.parts.k697 !== base || h.parts.f95eri || !base.parent) return;
    const g = new THREE.Group(); g.name = 'f95eri';
    for (const [nm, col] of [['eri_shiro', 0xe9e4d6], ['eri_nuno', new THREE.Color(kos).multiplyScalar(0.8).getHex()]]) {
      const m = new THREE.SkinnedMesh(GEO[nm], matOf(col)); m.name = 'f95' + nm; m.bind(base.skeleton, base.bindMatrix); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; g.add(m);
    }
    base.parent.add(g); h.parts.f95eri = g;
  };
  if (koshi && K0102SAYA) { Promise.all([loadF95Eri(), loadKoshi()]).then(([, sw]) => {
    const m = sw && GEO && GEO.eri_nuno && h.parts.k697 === base && !h.parts.f95eri && base.parent && withKoshi(base, sw, new THREE.Color(kos).multiplyScalar(0.8).getHex());
    if (m) { base.parent.add(m); h.parts.f95eri = m; } else put();
  }); return; }
  if (GEO) put(); else loadF95Eri().then(put);
}
