// 木津川口の船三つ（鉄甲の大安宅船・関船・小早）の形（kaito 12/25「船は安宅船とか木津川の船を調べて、Blender で作ればいい」）。
//   形は Blender で作った一つの GLB（prototype/tools/fune_blender.py → src/bin/fune_kizu.bin・三艘で 2174 三角・195KB）。調べと出所は docs/fune_kizugawa_1225.md。
//   寸法は今の戦の船（b_kizugawa.js）と同じなので、甲板・乗り手・櫂・帆・旗・大筒・波は今のまま、船体と矢倉の形だけを替える。
//   ?fune3d=1 の時だけ読む（既定は切＝今の船のまま）。読めていない間・読めなかった時は今の形で作る。
import { GLTFLoader } from './glb_loader.js';
import { assetBytes } from './bin_assets.js';

export const FUNE3D_ON = typeof location !== 'undefined' && /[?&]fune3d=1(&|$)/.test(location.search);
// K1974（kaito 12/30「木津川口の資料をゲームに反映させて」）：九鬼の黒い大船（供船 atakeLite）だけは既定で Blender の形にする。
//   史料で鉄と書くのは伝聞の『多聞院日記』だけ・オルガンティノは鉄を書かない → 張っても総矢倉の楯板だけ（docs/specs/kizugawa2_shiryou_1230.md ②⑥）。
//   12/25 の Blender の形は船体が木・楯板だけ鉄。関船と小早は今の形のまま（12/25 の写真で良くなったと言い切れなかった）。?k1974=0 で前の全部鉄の形。
export const FUNE3D_ATAKE = FUNE3D_ON || (typeof location !== 'undefined' && !/[?&]k1974=0(&|$)/.test(location.search));
export const FUNE3D = { ready: false, err: null, geo: {} };
let loading = null;
export function fune3dLoad() {
  if (!FUNE3D_ATAKE) return null;
  return loading || (loading = (async () => {
    try {
      const buf = await assetBytes('fune_kizu');
      const g = await new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
      g.scene.updateMatrixWorld(true);
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        let k = null;
        for (let p = o; p && !k; p = p.parent) k = (/fune_(atake|seki|kobaya)/.exec(p.name || '') || [])[1] || null;
        if (!k) return;
        const geo = o.geometry.clone().applyMatrix4(o.matrixWorld); geo.computeBoundingSphere(); geo.computeBoundingBox();
        FUNE3D.geo[k] = geo;
      });
      FUNE3D.ready = !!(FUNE3D.geo.atake && FUNE3D.geo.seki && FUNE3D.geo.kobaya);
    } catch (e) { FUNE3D.err = String(e && e.message || e); }
  })());
}
// 読めていればその船の形、まだなら null（今の形で作る）
export const fune3dGeo = (kind) => (FUNE3D_ON || (kind === 'atake' && FUNE3D_ATAKE)) && FUNE3D.ready ? FUNE3D.geo[kind] : null;
if (FUNE3D_ON) fune3dLoad();   // 戦を選ぶ前から読み始める（船を置く時に間に合うように）
