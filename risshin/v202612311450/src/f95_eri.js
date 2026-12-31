// ?f95eri=1（12/27 クラウド F95）：小袖の名のある男（本能寺の信長ほか・K697 の座る人の形）に衿の殻を重ねる。
//   形は Blender（tools/f95_eri.py）：小袖の殻の衿ぐり（首の後ろの輪と胸の V）に沿う幅 4cm の帯（228 点・300 三角）。内は白い半衿・外は小袖の布を一段暗く。
//   骨の並びと重みは小袖の形と同じなので、その人の小袖の骨組へそのまま付ける。絵は使わない。旗が切の時は読まない
import * as THREE from 'three';
import { GLTFLoader } from './glb_loader.js';
import { F95ERI } from './f95_hero.js';
let GEO = null, loading = null;
const MATS = new Map();
export function loadF95Eri() {
  return loading || (loading = (async () => {
    const buf = await (await fetch(new URL('./bin/f95_eri.bin', import.meta.url))).arrayBuffer();
    const gl = await new GLTFLoader().parseAsync(buf, ''); const out = {};
    gl.scene.traverse((o) => { if (!o.isMesh) return; const g = o.geometry; g.setAttribute('skinIndex', g.getAttribute('_joints')); g.setAttribute('skinWeight', g.getAttribute('_weights')); g.deleteAttribute('_joints'); g.deleteAttribute('_weights'); g.computeBoundingSphere(); out[o.name] = g; });
    GEO = out; return out;
  })().catch((e) => { console.warn('f95_eri', e); return null; }));
}
if (F95ERI && typeof location !== 'undefined') loadF95Eri();
const matOf = (col) => { let m = MATS.get(col); if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }); MATS.set(col, m); } return m; };
// 小袖の体（h.parts.k697）を着せて顔を直した直後に呼ぶ（humans_runtime.js）。kos＝小袖の色
export function f95EriDress(h, kos) {
  const base = h.parts && h.parts.k697; if (!base || !base.skeleton || h.parts.f95eri) return;
  const put = () => {
    if (!GEO || !GEO.eri_nuno || h.parts.k697 !== base || h.parts.f95eri || !base.parent) return;
    const g = new THREE.Group(); g.name = 'f95eri';
    for (const [nm, col] of [['eri_shiro', 0xe9e4d6], ['eri_nuno', new THREE.Color(kos).multiplyScalar(0.8).getHex()]]) {
      const m = new THREE.SkinnedMesh(GEO[nm], matOf(col)); m.name = 'f95' + nm; m.bind(base.skeleton, base.bindMatrix); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; g.add(m);
    }
    base.parent.add(g); h.parts.f95eri = g;
  };
  if (GEO) put(); else loadF95Eri().then(put);
}
