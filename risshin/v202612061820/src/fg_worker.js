// K733（kaito 11/27 本の頁「一つで処理が難しい時は分けて負荷を分散」）：設楽原・小谷の柵と城の「面の束」（props_batch.js staticFaceGroups）を
//   別の芯（Web Worker）で作る。前は支度の後に主の糸で 3ms ずつ・60ms ごと（FG_IDLE）に作り、設楽原では戦の始まりから一分過ぎても
//   主の糸の一コマ 0.65ms ほどを取っていた（docs/status/k733/README.md）。答えは数の並び（型付きの配列）なので送り返しが安い。
//   答えは主の糸の staticFaceGroups と同じ数（同じ式・同じ順。prototype/tools/fg_worker_same.mjs で照らす）。
//   兵・見た目・画質には触らない。Worker が作れない・答えが来ない時は前のまま主の糸で作る。?fgw=0 で前
export const FGW = { on: true, check: false, jobs: 0, got: 0, ms: 0, mainMs: 0, mainN: 0, checked: 0, bad: 0, err: '' };
try { const q = new URLSearchParams(location.search).get('fgw'); FGW.on = typeof Worker !== 'undefined' && q !== '0'; FGW.check = q === 'check'; } catch (e) { FGW.on = false; }

// 主の糸の staticFaceGroups（three の Vector3・Box3 の式）と同じ計算を数だけで行い、compactFaceGroups と同じ並びに詰める
export function fgCompute(indices, pa, grid, cellSize, normalStep) {
  const K = 28, ig = grid ? 1 / grid : 0;
  const cells = new Map(), order = [];
  let ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, cx = 0, cy = 0, cz = 0;
  const P = new Float64Array(3);   // 一つの頂点（毎回の配列を作らない）
  const rd = (i) => { const o = i * 3; if (grid) { P[0] = Math.round(pa[o] * ig) * grid; P[1] = Math.round(pa[o + 1] * ig) * grid; P[2] = Math.round(pa[o + 2] * ig) * grid; } else { P[0] = pa[o]; P[1] = pa[o + 1]; P[2] = pa[o + 2]; } return P; };
  for (let i = 0; i < indices.length; i += 3) {
    let v = rd(indices[i]); ax = v[0]; ay = v[1]; az = v[2];
    v = rd(indices[i + 1]); bx = v[0]; by = v[1]; bz = v[2];
    v = rd(indices[i + 2]); cx = v[0]; cy = v[1]; cz = v[2];
    const cell = cellSize ? (Math.floor((ax + bx + cx) / (3 * cellSize)) * 65536 +
      Math.floor((ay + by + cy) / (3 * cellSize))) * 65536 + Math.floor((az + bz + cz) / (3 * cellSize)) : 0;
    // b.sub(a).cross(c.sub(a))（three の crossVectors と同じ順）
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const length = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (!length) continue;
    const il = 1 / length, qx = nx * il, qy = ny * il, qz = nz * il;   // divideScalar は 1/s を掛ける
    const axis = Math.abs(nx) >= Math.abs(ny) && Math.abs(nx) >= Math.abs(nz) ? 0 : Math.abs(ny) >= Math.abs(nz) ? 1 : 2;
    const value = axis === 0 ? nx : axis === 1 ? ny : nz, sign = value < 0 ? -1 : 1;
    const u = (axis + 1) % 3, w = (axis + 2) % 3;
    const nu = u === 0 ? nx : u === 1 ? ny : nz, nw = w === 0 ? nx : w === 1 ? ny : nz, us = nu < 0 ? -1 : 1, vs = nw < 0 ? -1 : 1;
    const orientation = normalStep > 0 ? ((Math.round(qx / normalStep) + 512) * 1024 +
      Math.round(qy / normalStep) + 512) * 1024 + Math.round(qz / normalStep) + 512 : 0;
    const key = orientation * 24 + ((axis * 2 + (value < 0 ? 1 : 0)) * 4 + (us < 0 ? 2 : 0) + (vs < 0 ? 1 : 0));
    let groups = cells.get(cell);
    if (!groups) { groups = new Map(); cells.set(cell, groups); }
    let g = groups.get(key);
    if (!g) {
      g = { indices: [], min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], axis, sign, cosine: 1, normal: [qx, qy, qz], coneCosine: 1, spread: 0, planeMin: Infinity,
        origin: [ax, ay, az], normalMin: [Infinity, Infinity, Infinity], normalMax: [-Infinity, -Infinity, -Infinity], faceOffset: -Infinity };
      groups.set(key, g); order.push(g);
    }
    const N = g.normal;
    g.cosine = Math.min(g.cosine, length ? Math.abs(value) / length : 0);
    g.coneCosine = Math.min(g.coneCosine, length ? (N[0] * nx + N[1] * ny + N[2] * nz) / length : 0);
    const dx = N[0] - qx, dy = N[1] - qy, dz = N[2] - qz;
    g.spread = Math.max(g.spread, Math.sqrt(dx * dx + dy * dy + dz * dz));
    for (let k = 0; k < 3; k++) { const n = k === 0 ? qx : k === 1 ? qy : qz; g.normalMin[k] = Math.min(g.normalMin[k], n); g.normalMax[k] = Math.max(g.normalMax[k], n); }
    const O = g.origin;
    g.faceOffset = Math.max(g.faceOffset, qx * (O[0] - ax) + qy * (O[1] - ay) + qz * (O[2] - az));
    for (let k = 0; k < 3; k++) {
      const p = rd(indices[i + k]);
      for (let j = 0; j < 3; j++) { if (p[j] < g.min[j]) g.min[j] = p[j]; if (p[j] > g.max[j]) g.max[j] = p[j]; }
      g.planeMin = Math.min(g.planeMin, N[0] * p[0] + N[1] * p[1] + N[2] * p[2]);
    }
    g.indices.push(indices[i], indices[i + 1], indices[i + 2]);
  }
  const n = order.length, F = new Float32Array(n * K), start = new Uint32Array(n + 1), axisA = new Uint8Array(n);
  let total = 0; for (const g of order) total += g.indices.length;
  const idx = new Uint32Array(total), pad = cellSize ? 0.002 : grid * 1.74 + 0.6;
  for (let i = 0, at = 0; i < n; i++) {
    const g = order[i], o = i * K;
    for (let j = 0; j < 3; j++) { g.min[j] -= pad; g.max[j] += pad; }   // box.expandByScalar
    // box.getBoundingSphere：中心＝(min+max)×0.5・半径＝大きさの長さ×0.5
    const sx = g.max[0] - g.min[0], sy = g.max[1] - g.min[1], sz = g.max[2] - g.min[2];
    F[o] = g.min[0]; F[o + 1] = g.min[1]; F[o + 2] = g.min[2]; F[o + 3] = g.max[0]; F[o + 4] = g.max[1]; F[o + 5] = g.max[2];
    F[o + 6] = (g.min[0] + g.max[0]) * 0.5; F[o + 7] = (g.min[1] + g.max[1]) * 0.5; F[o + 8] = (g.min[2] + g.max[2]) * 0.5; F[o + 9] = Math.sqrt(sx * sx + sy * sy + sz * sz) * 0.5;
    F[o + 10] = g.sign; F[o + 11] = Math.sqrt(Math.max(0, 1 - g.cosine * g.cosine)); F[o + 12] = Math.sqrt(Math.max(0, 1 - g.coneCosine * g.coneCosine));
    F[o + 13] = g.normal[0]; F[o + 14] = g.normal[1]; F[o + 15] = g.normal[2];
    F[o + 16] = g.planeMin; F[o + 17] = g.spread; F[o + 18] = g.origin[0]; F[o + 19] = g.origin[1]; F[o + 20] = g.origin[2]; F[o + 21] = g.faceOffset;
    for (let k = 0; k < 3; k++) { F[o + 22 + k] = g.normalMin[k]; F[o + 25 + k] = g.normalMax[k]; }
    axisA[i] = g.axis; start[i] = at; idx.set(g.indices, at); at += g.indices.length;
  }
  start[n] = total;
  return { n, F, start, idx, axis: axisA };
}

function workerMain(fgCompute) {
  const pos = new Map();   // 形の番号 → 位置の写し（その形の仕事が尽きたら捨てる）
  self.onmessage = (e) => {
    const d = e.data;
    if (d.pos) { pos.set(d.mesh, d.pos); return; }
    if (d.drop != null) { pos.delete(d.drop); return; }
    const pa = pos.get(d.mesh);
    if (!pa) { self.postMessage({ id: d.id, miss: 1 }); return; }
    const t = performance.now();
    const G = fgCompute(d.idx, pa, d.grid, d.cell, d.step);
    if (d.last) pos.delete(d.mesh);
    self.postMessage({ id: d.id, G, ms: performance.now() - t }, [G.F.buffer, G.start.buffer, G.idx.buffer, G.axis.buffer]);
  };
}

let _w = null, _url = null, _id = 0, _mesh = 0;
const _cb = new Map();
function worker() {
  if (_w || !FGW.on) return _w;
  try {
    _url = URL.createObjectURL(new Blob([`(${workerMain.toString()})(${fgCompute.toString()});`], { type: 'text/javascript' }));
    _w = new Worker(_url);
    _w.onmessage = (e) => {
      const d = e.data, f = _cb.get(d.id); _cb.delete(d.id);
      if (d.G) { FGW.got++; FGW.ms += d.ms; }
      if (f) f(d.G || null);
    };
    _w.onerror = (e) => { FGW.err = String(e.message || e).slice(0, 80); FGW.on = false; for (const f of _cb.values()) f(null); _cb.clear(); };
  } catch (e) { FGW.err = String(e).slice(0, 80); FGW.on = false; _w = null; }
  return _w;
}
// 一つの形（位置の配列）の面の束の仕事をまとめて送る。jobs：[{ list, grid }]。done(list, G)：答え（G は null なら主の糸で作る）
export function fgWorkerSend(pa, cellSize, normalStep, jobs, done) {
  const w = worker();
  if (!w || !jobs.length) return false;
  const mesh = ++_mesh;
  const pos = pa.slice(); w.postMessage({ mesh, pos }, [pos.buffer]);   // 写しを渡し切る（主の糸に二つ目の写しを残さない）
  jobs.forEach((j, k) => {
    const id = ++_id; FGW.jobs++;
    _cb.set(id, (G) => done(j.list, G));
    w.postMessage({ id, mesh, idx: j.list, grid: j.grid, cell: cellSize, step: normalStep, last: k === jobs.length - 1 });
  });
  return true;
}
// 戦を出た時：待ちの答えを捨て、Worker を閉じる（前の戦の形を掴ませない）
export function fgWorkerDrop() {
  _cb.clear();
  if (_w) { try { _w.terminate(); } catch (e) { /* 既に無い */ } }
  _w = null; if (_url) { URL.revokeObjectURL(_url); _url = null; }
}
