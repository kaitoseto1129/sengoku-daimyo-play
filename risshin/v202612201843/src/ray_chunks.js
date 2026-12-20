// 12/04 F21（重さ・箕作）：束ねた大きな形（櫓の木組み＝一つの形に六千枚余りの三角）へ線を当てる時、three の標準は毎回全部の三角を調べる。
//   形を番号の続き（一塊 CHUNK 枚）に分けて塊ごとの箱を一度だけ作り、線が箱に掛かる塊だけを three の同じ当たり判定（Mesh.raycast）へ渡す。
//   調べる三角を drawRange で絞るだけなので、当たった面・距離・並びは標準の intersectObject(root, true) と同じ（箱は少し大きめに取り、線は端を切らずに伸ばして見る＝取りこぼさない）。
//   束（Instanced）・骨入り・材質が並びの物・drawRange を使っている物・小さな形は標準のまま。?apx の f21rayOff で全部標準
import * as THREE from 'three';

const CHUNK = 24, MIN_TRIS = 240, PAD = 1e-3;
const cache = new WeakMap();   // 形 → { ver, n, box: Float32Array(6×塊) }
const _inv = new THREE.Matrix4(), _o = new THREE.Vector3(), _d = new THREE.Vector3();
const baseRaycast = THREE.Mesh.prototype.raycast;
const asc = (a, b) => a.distance - b.distance;

function chunksOf(g) {
  const pos = g.attributes.position, idx = g.index, ver = pos.version * 4096 + (idx ? idx.version : 0);
  let c = cache.get(g);
  if (c && c.ver === ver) return c;
  const total = idx ? idx.count : pos.count, step = CHUNK * 3, n = Math.ceil(total / step), box = new Float32Array(n * 6);
  for (let k = 0; k < n; k++) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = k * step, e = Math.min(total, i + step); i < e; i++) {
      const v = idx ? idx.getX(i) : i, x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    box.set([x0 - PAD, y0 - PAD, z0 - PAD, x1 + PAD, y1 + PAD, z1 + PAD], k * 6);
  }
  c = { ver, n, step, total, box };
  cache.set(g, c);
  return c;
}
// 半直線（o から d の向き・切らない）が箱に掛かるか
function rayBox(b, k, ox, oy, oz, dx, dy, dz) {
  let t0 = 0, t1 = Infinity;
  for (let a = 0; a < 3; a++) {
    const o = a === 0 ? ox : a === 1 ? oy : oz, d = a === 0 ? dx : a === 1 ? dy : dz, lo = b[k + a], hi = b[k + 3 + a];
    if (d === 0) { if (o < lo || o > hi) return false; continue; }
    let ta = (lo - o) / d, tb = (hi - o) / d;
    if (ta > tb) { const s = ta; ta = tb; tb = s; }
    if (ta > t0) t0 = ta; if (tb < t1) t1 = tb;
    if (t0 > t1) return false;
  }
  return true;
}
function plain(o) {
  const g = o.geometry;
  return o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && o.raycast === baseRaycast && g && g.attributes.position && !g.attributes.position.isInterleavedBufferAttribute &&
    !Array.isArray(o.material) && !g.morphAttributes.position && g.drawRange.start === 0 && g.drawRange.count === Infinity && (g.index ? g.index.count : g.attributes.position.count) >= MIN_TRIS * 3;
}
function visit(o, raycaster, hits) {
  if (o.layers.test(raycaster.layers)) {
    if (!plain(o)) o.raycast(raycaster, hits);
    else {
      const g = o.geometry, C = chunksOf(g), dr = g.drawRange;
      _inv.copy(o.matrixWorld).invert();
      _o.copy(raycaster.ray.origin).applyMatrix4(_inv); _d.copy(raycaster.ray.direction).transformDirection(_inv);
      const rs = dr.start, rc = dr.count;
      try {
        // 続いた塊はまとめて一度に渡す（three の中の球・箱の確かめを塊ごとに繰り返さない）
        let run = -1;
        for (let k = 0; k <= C.n; k++) {
          const on = k < C.n && rayBox(C.box, k * 6, _o.x, _o.y, _o.z, _d.x, _d.y, _d.z);
          if (on) { if (run < 0) run = k; continue; }
          if (run >= 0) { dr.start = run * C.step; dr.count = (k - run) * C.step; baseRaycast.call(o, raycaster, hits); run = -1; }
        }
      } finally { dr.start = rs; dr.count = rc; }
    }
  }
  const ch = o.children;
  for (let i = 0, l = ch.length; i < l; i++) visit(ch[i], raycaster, hits);
}
// raycaster.intersectObject(root, true, hits) と同じ答えを、線が通る塊だけ調べて返す
export function intersectChunked(root, raycaster, hits) {
  if (typeof window !== 'undefined' && window.__apx?.f21rayOff) return raycaster.intersectObject(root, true, hits);
  visit(root, raycaster, hits);
  hits.sort(asc);
  return hits;
}
