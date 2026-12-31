import * as THREE from 'three';

// 格子の周囲は一頂点も抜かない。隣が細かい形でも区画の継ぎ目は同じ線になる。
// 高さの差は元の各三角形の頂点でも調べ、急な切岸は元の面のまま残す。
export function terrainPatches(position, source, width, height, size = 8) {
  const cells = [], stride = width + 1;
  for (let y = 0; y < height; y += size) for (let x = 0; x < width; x += size) {
    const right = Math.min(width, x + size), bottom = Math.min(height, y + size);
    const indices = [], ring = [], coarse = [], box = new THREE.Box3();
    const point = new THREE.Vector3();
    for (let j = y; j <= bottom; j++) for (let i = x; i <= right; i++) box.expandByPoint(point.fromBufferAttribute(position, j * stride + i));
    for (let j = y; j < bottom; j++) for (let i = x; i < right; i++) {
      const at = (j * width + i) * 6;
      for (let k = 0; k < 6; k++) indices.push(source.getX(at + k));
    }
    for (let i = x; i < right; i++) ring.push(y * stride + i);
    for (let j = y; j < bottom; j++) ring.push(j * stride + right);
    for (let i = right; i > x; i--) ring.push(bottom * stride + i);
    for (let j = bottom; j > y; j--) ring.push(j * stride + x);
    const center = Math.floor((y + bottom) / 2) * stride + Math.floor((x + right) / 2);
    let error = 0;
    if (right - x < 2 || bottom - y < 2) error = Infinity;
    else {
      for (let k = 0; k < ring.length; k++) coarse.push(center, ring[(k + 1) % ring.length], ring[k]);
      const origin = y * stride + x, east = y * stride + right, south = bottom * stride + x;
      const h0 = position.getY(origin), dx = position.getY(east) - h0, dz = position.getY(south) - h0;
      for (let j = y; j <= bottom; j++) for (let i = x; i <= right; i++) {
        const plane = h0 + dx * (i - x) / (right - x) + dz * (j - y) / (bottom - y);
        error = Math.max(error, 2 * Math.abs(position.getY(j * stride + i) - plane));
      }
    }
    // 全頂点が同じ平面から誤差の半分以内なら、三角形の交差点でも
    // 元の面と粗い面の高さの差は誤差以内。切岸と道の段差は元の形を残す。
    cells.push({ x, y, box, indices: new source.array.constructor(indices), coarse: new source.array.constructor(coarse), error, on: true, far: false });
  }
  return cells;
}

// 区画の全ての面の法線と平面の範囲。細かな形と遠景の形を両方含める。
// 開戦時だけ法線を保存。区画全体の裏面を先に外し、混在する区画だけ面を選ぶ。
function terrainFaceBounds(cell, position) {
  const x = (cell.box.min.x + cell.box.max.x) / 2;
  const y = (cell.box.min.y + cell.box.max.y) / 2;
  const z = (cell.box.min.z + cell.box.max.z) / 2;
  const bounds = { x, y, z, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], offset: -Infinity };
  cell.facePlanes = [];
  for (const indices of [cell.indices, cell.coarse || []]) {
    const planes = new Float64Array(indices.length / 3 * 4);
    cell.facePlanes.push(planes);
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      const ax = position.getX(a), ay = position.getY(a), az = position.getZ(a);
      const bx = position.getX(b) - ax, by = position.getY(b) - ay, bz = position.getZ(b) - az;
      const cx = position.getX(c) - ax, cy = position.getY(c) - ay, cz = position.getZ(c) - az;
      let nx = by * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by * cx;
      const length = Math.hypot(nx, ny, nz);
      if (!length) continue;
      nx /= length; ny /= length; nz /= length;
      const at = i / 3 * 4;
      planes[at] = nx; planes[at + 1] = ny; planes[at + 2] = nz;
      planes[at + 3] = -(nx * ax + ny * ay + nz * az);
      const normal = [nx, ny, nz];
      for (let k = 0; k < 3; k++) {
        bounds.min[k] = Math.min(bounds.min[k], normal[k]);
        bounds.max[k] = Math.max(bounds.max[k], normal[k]);
      }
      bounds.offset = Math.max(bounds.offset, nx * (x - ax) + ny * (y - ay) + nz * (z - az));
    }
  }
  cell.faceBounds = bounds;
}

// 見える面が混じった区画でも裏面だけを外す。法線は設営時の配列を使い回す。
function terrainPackFaces(cell, target, count, point, cull) {
  const indices = cell.far ? cell.coarse : cell.indices;
  if (!cull) { target.set(indices, count); return count + indices.length; }
  const planes = cell.facePlanes[cell.far ? 1 : 0];
  for (let i = 0, p = 0; i < indices.length; i += 3, p += 4) {
    if (planes[p] * point.x + planes[p + 1] * point.y + planes[p + 2] * point.z + planes[p + 3] < -0.01) continue;
    target[count++] = indices[i]; target[count++] = indices[i + 1]; target[count++] = indices[i + 2];
  }
  return count;
}

function terrainFacesHidden(cell, point) {
  const b = cell.faceBounds;
  const x = point.x - b.x, y = point.y - b.y, z = point.z - b.z;
  // 各法線の内積より必ず大きい値。地表すれすれの面も余裕を付けて残す。
  return b.offset + x * (x >= 0 ? b.max[0] : b.min[0])
    + y * (y >= 0 ? b.max[1] : b.min[1]) + z * (z >= 0 ? b.max[2] : b.min[2]) < -0.01;
}

// 足場・頂点・材質は同じ。遠い平坦な地面と画面外の面だけ索引から減らす。
// 12/24 F73：?f82bake で焼く遠い升から急な面のある升を外す口（法線の y がこれより小さい面を持つ升は今の式で描く）。既定は 0＝前の通り全部焼く。
//   ?f82bakeSt=0.85（約 32 度より急な面）で、d15 の八方の見回しで今との違う画素が 0.58→0.15%（描き直しの揺れと同じ）に下がる。焼く升が減る分だけ軽さも減る
const F82STEEP_NY = (() => { const m = typeof location !== 'undefined' && location.search.match(/[?&]f82bakeSt=([0-9.]+)/); return m ? +m[1] : 0; })();
const TVPART = !(typeof location !== 'undefined' && /[?&]tvpart=0(&|$)/.test(location.search));
export const TV_STAT = { part: 0, full: 0, sent: 0, all: 0 };   // 測り：詰め直しの回数（一部・全部）と、送った番号の数・全部なら送っていた数
if (typeof window !== 'undefined') window.__tvStat = TV_STAT;
// 12/25 本能寺の町の地面が一面白（tameshi_1225_d #2）：地面は buildTerrain で一度 terrainView を掛けた後、field_cull の viewCull が同じ形にもう一度掛けていた。
//   二つ目の支度が、一つ目が詰め直した後の番号を元の面と読み、三角の一部が抜けて、下の遠景の板（白〜灰の無地）が見えた。一つの形には一度だけ掛ける。?tvtwice=1 で前
const TVTWICE = typeof location !== 'undefined' && /[?&]tvtwice=1(&|$)/.test(location.search);
const TV_DONE = new WeakSet();
export function terrainView(mesh, cellSize = 64, scene = null, clipSize = 0, backfaceCull = false) {
  if (!TVTWICE) { if (TV_DONE.has(mesh)) return; TV_DONE.add(mesh); }
  mesh.userData.noFreeze = true;
  // 12/11 改修01：地面の形は升分け（下の prepare）と足もとの高さ（render_camera.js）が CPU で読むので、GPU へ送った後も配列を手放させない（keepCpu）。
  //   手放すと、形を差し替えた時・視点よけの時に GPU から読み戻していた（関ヶ原 iPhone 120秒で 0.9MB）。差し替えた形にも付ける。?apx の tvkeep0 で前の通り
  if (!window.__apx?.tvkeep0) {
    const keep = (g) => { if (!g) return; const p = g.attributes?.position; if (p && !p._gpuRef) p.keepCpu = true; if (g.index && !g.index._gpuRef) g.index.keepCpu = true; };
    let cur = mesh.geometry; keep(cur);
    Object.defineProperty(mesh, 'geometry', { configurable: true, enumerable: true, get() { return cur; }, set(g) { cur = g; keep(g); } });
  }
  let geometry = null, cells = [], packed = null;
  const point = new THREE.Vector3(), box = new THREE.Box3(), nearest = new THREE.Vector3();
  const cameraPoint = new THREE.Vector3(), inverse = new THREE.Matrix4();
  const projection = new THREE.Matrix4(), previous = new THREE.Matrix4();
  const frustum = new THREE.Frustum();
  // 区画全体が画面内なら、その中の二升ずつを調べ直さない。
  // 各面に最も近い頂点まで内側なら、余裕を付けた箱全体が内側にある。
  const inside = (bounds) => {
    for (const plane of frustum.planes) {
      const n = plane.normal;
      if (n.x * (n.x >= 0 ? bounds.min.x : bounds.max.x)
        + n.y * (n.y >= 0 ? bounds.min.y : bounds.max.y)
        + n.z * (n.z >= 0 ? bounds.min.z : bounds.max.z) + plane.constant < 0) return false;
    }
    return true;
  };
  let first = true;
  const prepare = () => {
    geometry = mesh.geometry;
    const position = geometry.attributes.position, source = geometry.index;
    if (!source) { packed = null; return; }
    const { widthSegments, heightSegments } = geometry.parameters || {};
    if (widthSegments && heightSegments && source.count === widthSegments * heightSegments * 6) {
      // 12/28 F81 ?f81gnd：近い・遠いの材質を升ごとに選ぶので、升を 2 目（約 11.5m）に細かく（描く回数は近い・遠いの二回のまま）。旗が無ければ 8 目のまま
      const f81cs = mesh.userData.f81band ? (mesh.userData.f81cs || 2) : 8;
      cells = terrainPatches(position, source, widthSegments, heightSegments, f81cs);
      // 長い前線と山城だけ、元の八升の内側を小さく選別する。
      // 遠景の平坦部は元の粗い面を使い、細分化で面数を増やさない。
      if (f81cs === 8 && clipSize > 0 && clipSize < 8 && 8 % clipSize === 0) {
        const columns = Math.ceil(widthSegments / 8);
        for (const cell of cells) cell.children = [];
        for (const child of terrainPatches(position, source, widthSegments, heightSegments, clipSize)) {
          // 二升の扇形は元と同じ八面。減らせない形への切り替えは不要。
          child.reduce = child.coarse.length > 0 && child.coarse.length < child.indices.length;
          cells[Math.floor(child.y / 8) * columns + Math.floor(child.x / 8)].children.push(child);
        }
        for (const cell of cells) cell.childCoarse = cell.children.some(child => child.reduce);
        // 二升の画面端選別を保ち、四升の平坦部だけは中間の粗い面へまとめる。
        // 境界の全頂点を残すため、隣の切岸との継ぎ目も動かさない。
        if (clipSize === 2) {
          for (const cell of cells) cell.middle = [];
          for (const middle of terrainPatches(position, source, widthSegments, heightSegments, 4)) {
            const cell = cells[Math.floor(middle.y / 8) * columns + Math.floor(middle.x / 8)];
            middle.far = false;
            cell.middle.push(middle);
            for (const child of cell.children) if (child.x >= middle.x && child.x < middle.x + 4
              && child.y >= middle.y && child.y < middle.y + 4) child.middle = middle;
          }
        }
      }
    } else {
      const groups = new Map();
      for (let i = 0; i < source.count; i += 3) {
        const a = source.getX(i), b = source.getX(i + 1), c = source.getX(i + 2);
        const x = (position.getX(a) + position.getX(b) + position.getX(c)) / 3;
        const z = (position.getZ(a) + position.getZ(b) + position.getZ(c)) / 3;
        const key = Math.floor(x / cellSize) + ',' + Math.floor(z / cellSize);
        let cell = groups.get(key);
        if (!cell) { cell = { box: new THREE.Box3(), indices: [], error: Infinity, on: true, far: false }; groups.set(key, cell); }
        cell.indices.push(a, b, c);
        for (const id of [a, b, c]) cell.box.expandByPoint(point.fromBufferAttribute(position, id));
      }
      cells = Array.from(groups.values());
      for (const cell of cells) cell.indices = new source.array.constructor(cell.indices);
    }
    // 12/24 F73（?f82bake の口・F82 の代わり）：急な面のある升の印（真上から焼いた絵では急な山肌の縦の模様が粗くなる）。面の上向き（法線の y）の一番小さい値を覚え、
    //   F82STEEP_NY（?f82bakeSt）か mesh.userData.f82steepNy より小さい升は焼かずに今の式で描く（既定 0＝全部焼く・前の通り）
    if (mesh.userData.f82far) for (const cell of cells) { let mn = 1; const I = cell.indices; for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2];
      const ax = position.getX(a), ay = position.getY(a), az = position.getZ(a), bx = position.getX(b) - ax, by = position.getY(b) - ay, bz = position.getZ(b) - az, cx = position.getX(c) - ax, cy = position.getY(c) - ay, cz = position.getZ(c) - az;
      const nx = by * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by * cx, l = Math.hypot(nx, ny, nz); if (l && Math.abs(ny) / l < mn) mn = Math.abs(ny) / l; }
      cell.f82minNy = mn; }
    if (backfaceCull) for (const cell of cells) {
      terrainFaceBounds(cell, position);
      if (cell.children) for (const child of cell.children) terrainFaceBounds(child, position);
      if (cell.middle) for (const middle of cell.middle) terrainFaceBounds(middle, position);
    }
    // 足場と地形の遮蔽判定は常に元の全ての面を読む。
    geometry.userData.terrainViewIndex = source.array;
    packed = new THREE.BufferAttribute(mesh.userData.f81band ? (() => { const A = new source.array.constructor(Math.ceil(source.array.length * 1.6)); A.set(source.array); return A; })() : source.array.slice(), 1).setUsage(THREE.DynamicDrawUsage);   // 12/28 F81 ?f81gnd：帯の升は近い・遠いの両方へ送るので長めに
    geometry.setIndex(packed);
    first = true;
  };
  const before = mesh.onBeforeRender;
  const update = function (renderer, scene, camera, geo, material, group) {
    before.call(this, renderer, scene, camera, geo, material, group);
    // 12/05 F20：差し替わった形の配列を GPU だけに手放してあれば、升分けの読みは待ってよいコマ（__gpuOnly.may）まで延ばす（その間は全部描く）。?apx の tvnow で前の通り
    if (geometry !== this.geometry) { const g = this.geometry, O = window.__gpuOnly; if ((g.index?._gpuRef || g.attributes.position?._gpuRef) && O?.may && !O.may() && !window.__apx?.tvnow) return; prepare(); }
    if (!packed) return;
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.matrixWorld);
    if (!first && projection.equals(previous)) return;
    previous.copy(projection); frustum.setFromProjectionMatrix(projection);
    inverse.copy(this.matrixWorld).invert(); cameraPoint.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
    let changed = first;
    first = false;
    // 影・地図・両面材質は従来どおり。地形の裏面だけを描画の前に省く。
    const cullFaces = backfaceCull && camera.isPerspectiveCamera && this.material.side === THREE.FrontSide
      && this.matrixWorld.determinant() > 0;
    // 区画の出入りが同じでも、視点の移動で区画内の面の表裏は変わる。
    if (cullFaces || this.userData.terrainFaceCull !== cullFaces) changed = true;
    this.userData.terrainFaceCull = cullFaces;
    // 遠くの城山を描く戦・町（landmarkViewFar）は、カメラの奥まで地形を送る。山の上の屋敷や天主が宙に浮いていた（11/11 クラウドし、安土）。
    const reach = mesh.userData.fullReach ? Infinity : camera.isPerspectiveCamera ? Math.max(140, camera.far - 10) : 140;   // 12/05 F18：field_cull の形（fullReach）は遠さで切らず画面の枠だけ（far の手前 10m の帯が描き落ちていた）
    const farMesh = mesh.userData.f82far, bakeOn = !!(farMesh && mesh.userData.f82baked && camera.isPerspectiveCamera), bakeD2 = (mesh.userData.f82farD || 120) ** 2, band = mesh.userData.f81band || null;
    for (const cell of cells) {
      box.copy(cell.box).expandByScalar(0.1);
      cell.box.clampPoint(cameraPoint, nearest);
      const distance2 = cameraPoint.distanceToSquared(nearest);
      // 12/23 F82 ?f82bake=1：焼いた絵の軽い材質で描く遠い升（mesh.userData.f82far があり、焼き終えた後の遠近のカメラだけ）
      if (bakeOn) { const bk = distance2 > bakeD2 && !(cell.f82minNy < (mesh.userData.f82steepNy ?? F82STEEP_NY)); if (bk !== cell.f82bk) { cell.f82bk = bk; changed = true; } } else if (cell.f82bk) { cell.f82bk = false; changed = true; }
      // 12/28 F81 ?f81gnd：二段の帯。近い升＝一番近い点が D+W 内、遠い升＝一番遠い点が D より先（帯の升は両方へ送り、画素ごとの散らしで片方だけが塗る）
      if (bakeOn && band) { const fx = Math.max(Math.abs(cameraPoint.x - cell.box.min.x), Math.abs(cameraPoint.x - cell.box.max.x)), fy = Math.max(Math.abs(cameraPoint.y - cell.box.min.y), Math.abs(cameraPoint.y - cell.box.max.y)), fz = Math.max(Math.abs(cameraPoint.z - cell.box.min.z), Math.abs(cameraPoint.z - cell.box.max.z));
        const n1 = distance2 <= (band[0] + band[1]) ** 2, f1 = fx * fx + fy * fy + fz * fz > band[0] * band[0];
        if (n1 !== cell.f81n || f1 !== cell.f81f) { cell.f81n = n1; cell.f81f = f1; changed = true; } }
      // 霧の終点より外の地形は送らない。足場の索引と近い切岸は元のまま。
      const on = (!camera.isPerspectiveCamera || distance2 <= reach * reach) && frustum.intersectsBox(box)
        && !(cullFaces && terrainFacesHidden(cell, cameraPoint));
      const far = camera.isPerspectiveCamera && cell.error <= 0.08 && distance2 > (cell.far ? 75 * 75 : 85 * 85);
      if (on !== cell.on || far !== cell.far) { cell.on = on; cell.far = far; changed = true; }
      if (on && !far && cell.children) {
        let middleCoarse = false;
        if (cell.middle) for (const middle of cell.middle) {
          middle.box.clampPoint(cameraPoint, nearest);
          // 画面内に丸ごと入る遠い平坦部だけ。画面端は従来の二升で選ぶ。
          const reduce = camera.isPerspectiveCamera && middle.coarse.length > 0
            && middle.coarse.length < middle.indices.length && middle.error <= 0.08
            && cameraPoint.distanceToSquared(nearest) > (middle.far ? 75 * 75 : 85 * 85)
            && inside(box.copy(middle.box).expandByScalar(0.1));
          if (reduce !== middle.far) { middle.far = reduce; changed = true; }
          middleCoarse ||= reduce;
        }
        const fullyInside = inside(box.copy(cell.box).expandByScalar(0.1));
        const whole = !cullFaces && !cell.childCoarse && !middleCoarse && fullyInside;
        if (whole !== cell.whole) { cell.whole = whole; changed = true; }
        if (!whole) for (const child of cell.children) {
          box.copy(child.box).expandByScalar(0.1);
          const visible = (fullyInside || frustum.intersectsBox(box))
            && !(cullFaces && terrainFacesHidden(child, cameraPoint));
          // 大区画に切岸があっても、遠い平坦な小区画まで元の全ての面を送らない。
          // 高さの誤差・距離・境界の頂点は大区画と同じ条件で保つ。
          let childFar = false;
          if (child.reduce && camera.isPerspectiveCamera && child.error <= 0.08) {
            child.box.clampPoint(cameraPoint, nearest);
            childFar = cameraPoint.distanceToSquared(nearest) > (child.far ? 75 * 75 : 85 * 85);
          }
          if (visible !== child.on || childFar !== child.far) { child.on = visible; child.far = childFar; changed = true; }
        }
      }
    }
    if (!changed) return;
    let count = 0, nearCount = 0;
    for (let pass = 0; pass < (bakeOn ? 2 : 1); pass++) {
    if (pass === 1) nearCount = count;
    for (const cell of cells) if (cell.on && (!bakeOn || (band ? (pass === 1 ? cell.f81f : cell.f81n) : !!cell.f82bk === (pass === 1)))) {
      if (!cell.far && cell.children && !cell.whole) {
        if (cell.middle) for (const middle of cell.middle) if (middle.far) {
          count = terrainPackFaces(middle, packed.array, count, cameraPoint, cullFaces);
        }
        for (const child of cell.children) if (child.on && !child.middle?.far) {
          count = terrainPackFaces(child, packed.array, count, cameraPoint, cullFaces);
        }
        continue;
      }
      count = terrainPackFaces(cell, packed.array, count, cameraPoint, cullFaces);
    }
    }
    packed.needsUpdate = true;
    // 12/24 fps-c（全戦共通）：詰め直した面の番号は、使う分（先頭から count まで）だけ GPU へ送る。前は視点が升をまたぐ度に全部の面の分（高遠・三方ヶ原 249KB）を送り直していた
    //   （高遠 150秒：七コマに一度・一コマ平均 33KB）。描く範囲（setDrawRange）は count までなので、後ろの古い番号は描かれない＝絵は同じ。?tvpart=0 で前
    if (TVPART) { packed.clearUpdateRanges(); if (count > 0 && count < packed.count) { packed.addUpdateRange(0, count); TV_STAT.part++; TV_STAT.sent += count; } else TV_STAT.full++; TV_STAT.all += packed.count; }
    // F82：遠い升の形は地面の形と同じ属性を指す（地面の形は後から差し替わる＝標高の当て直し）
    if (bakeOn) { geometry.setDrawRange(0, nearCount); const fg = farMesh.geometry; if (fg.index !== packed) fg.setIndex(packed); const g0 = this.geometry; for (const k in g0.attributes) if (fg.attributes[k] !== g0.attributes[k]) fg.setAttribute(k, g0.attributes[k]); fg.setDrawRange(nearCount, count - nearCount); }
    else { geometry.setDrawRange(0, count); if (farMesh) farMesh.geometry.setDrawRange(0, 0); }
  };
  // 個々の面の描画直前では、索引の転送が既に終わっている。
  // 面数だけ新しくなると古い末尾が巨大な三角を描くため、転送前に詰める。
  // 視点補正後でも、面自身の描画時には索引を変更しない。
  // 転送済みの索引と新しい面数が混ざると、地面の穴や長大な三角形になる。
  mesh.onBeforeRender = scene ? before : update;
  if (scene) {
    const beforeScene = scene.onBeforeRender;
    scene.onBeforeRender = function (renderer, drawnScene, camera, target) {
      beforeScene.call(this, renderer, drawnScene, camera, target);
      if ((mesh.parent !== this && !(mesh.userData.viewCullDeep && mesh.parent)) || mesh.onBeforeRender !== before) return;
      mesh.updateWorldMatrix(true, false);
      update.call(mesh, renderer, drawnScene, camera, mesh.geometry, mesh.material, null);
    };
  }
}

// 12/04 F18（重さ・d11 設楽原）：戦場の端から端まで一つにまとめた動かない形（川石・岩の根の草など）を、
// 地面と同じく「見える升だけ」送る。索引の無い形には順の索引を付ける。形・色・材質は変えない。
// 影の光からは主の目で選んだ升のまま（遠い小物の影は霧の外）。?apx の noViewCull=1 で元の全部送りに戻して前後を比べられる。
export function viewCull(mesh, cellSize = 48, scene = null) {
  if (globalThis.__apx?.noViewCull) return;
  const geo = mesh.geometry, n = geo?.attributes.position?.count || 0;
  if (!geo || n < 900) return;   // 小さい形は升に分ける手間の方が高い
  if (!geo.index) { const idx = new (n > 65535 ? Uint32Array : Uint16Array)(n); for (let i = 0; i < n; i++) idx[i] = i; geo.setIndex(new THREE.BufferAttribute(idx, 1)); }
  mesh.userData.viewCullDeep = true;
  terrainView(mesh, cellSize, scene);
}
