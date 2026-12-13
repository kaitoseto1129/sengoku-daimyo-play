// 12/12 クラウド F17（1.11 透ける兵・?sukemon=2）：手前の帯（slab）の抜きで、壁・門扉の奥の兵が透けるのを、視界を狭めずに止める。
//   兵の居場所を小さな絵（画面の四分の一の大きさ・兵一人を箱一つ・描くのは一度だけ）に奥行きで描いておき、
//   帯で抜く画素のうち「その画素の奥に兵がいる」所だけ抜かずに残す（player.js の camNear の継ぎ足し）。画面の端の手前の壁・門扉は前の通り抜く。
//   兵の形・色・大きさは変えない（描く順・深さの扱いだけ）。?sukemon=2 の時だけ組み、既定は切（何も描かない・shader も前のまま）。
import * as THREE from 'three';

export const LANE2 = typeof location !== 'undefined' && /[?&]sukemon=2/.test(location.search);
// 12/12 F17 の続き：兵の居場所の絵を滑らかに読む（LinearFilter）。近い四画素を混ぜて読むので、残す壁の縁が四画素の段でなく斜めにならされる（読む回数は同じ一回・重さは増えない）。&sukefuchi=0 で前の段のまま
export const FUCHI = typeof location === 'undefined' || !/[?&]sukefuchi=0/.test(location.search);
export const SOLD_FAR = 60;   // 奥行き（m）を 0〜1 に詰める幅。8bit で 0.24m 刻み
export const CAM_NEAR_SOLD = { value: null };
export const CAM_NEAR_SOLD_SIZE = { value: new THREE.Vector2(1, 1) };

const MAX = 400, NEAR2 = 40 * 40;
let target = null, mesh = null, scene = null;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _sz = new THREE.Vector2(), _c = new THREE.Color();

function build(w, h) {
  target = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true, minFilter: FUCHI ? THREE.LinearFilter : THREE.NearestFilter, magFilter: FUCHI ? THREE.LinearFilter : THREE.NearestFilter, generateMipmaps: false });
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const mat = new THREE.ShaderMaterial({
    vertexShader: 'varying float vZ;\nvoid main() { vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `varying float vZ;\nvoid main() { gl_FragColor = vec4(clamp(vZ / ${SOLD_FAR.toFixed(1)}, 0.0, 1.0), 0.0, 0.0, 1.0); }`,
  });
  mesh = new THREE.InstancedMesh(geo, mat, MAX); mesh.frustumCulled = false; mesh.count = 0;
  scene = new THREE.Scene(); scene.add(mesh); scene.matrixWorldAutoUpdate = false; mesh.matrixAutoUpdate = false;
}

// 描く直前（player_view.js の fpHide）に呼ぶ。units＝戦の兵、self＝本人（描かない）
//   into＝本の描き先（後で描き先が絵の時はその大きさで gl_FragCoord を割る）
export function soldierMask(renderer, cam, units, self, into) {
  if (!renderer || !units) return;
  if (into && into.width) _sz.set(into.width, into.height); else renderer.getDrawingBufferSize(_sz);
  const w = Math.max(1, Math.ceil(_sz.x / 4)), h = Math.max(1, Math.ceil(_sz.y / 4));
  if (!target) build(w, h); else if (target.width !== w || target.height !== h) target.setSize(w, h);
  let n = 0; const cx = cam.position.x, cz = cam.position.z;
  for (const u of units) {
    if (n >= MAX) break;
    if (!u || u === self || !u.pos) continue;
    // 倒れた兵（地に伏した骸・手負い）も描く。伏した体は向きが決まらないので、低く広い箱（1.9m 四方・高さ 0.6m）で覆う（12/12 花倉の柵の奥の骸が透けた）
    const down = !u.alive; if (down && u.mesh && !u.mesh.visible) continue;
    const dx = u.pos.x - cx, dz = u.pos.z - cz; if (dx * dx + dz * dz > NEAR2) continue;
    _p.set(u.pos.x, u.pos.y, u.pos.z); if (down) _s.set(1.9, 0.6, 1.9); else _s.set(u.mounted ? 1.2 : 0.9, u.mounted ? 2.7 : 1.9, u.mounted ? 1.2 : 0.9);
    mesh.setMatrixAt(n++, _m.compose(_p, _q, _s));
  }
  mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
  CAM_NEAR_SOLD_SIZE.value.copy(_sz);
  const prev = renderer.getRenderTarget(), pa = renderer.getClearAlpha(); renderer.getClearColor(_c);
  const ac = renderer.autoClear, sm = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
  renderer.setRenderTarget(target); renderer.setClearColor(0xffffff, 1); renderer.clear(true, true, false);
  if (n) renderer.render(scene, cam);
  renderer.setRenderTarget(prev); renderer.setClearColor(_c, pa); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sm;
  CAM_NEAR_SOLD.value = target.texture;
}
