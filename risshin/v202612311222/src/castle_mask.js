// 城の曲輪の地面の印（world.js の地面の絵が読む）：赤＝曲輪の平場、緑＝曲輪のまわりの切岸・土塁の法。
// 本の CG（岡崎・躑躅ヶ崎・小田原・春日山）の「平場は踏み固めた土と白っぽい砂利、法は草の土手」を、
// 戦ごとに地面の絵を書き換えずに全部の城へ出すため。縄張り（castle_plan.js の kuruwa の poly）から一枚描くだけ。
import * as THREE from 'three';

let BLANK = null;
// 跡の中心だけでなく縁まで曲輪の砂利から離す。描画用の縄張りと同じ多角形で判定する。
export function overlapsCastleGround(world, x, z, radius = 0) {
  // K738：for…of と配列の分け取りは呼ぶたびに巡りの物を作るので番号で読む（同じ順・同じ値）
  const polys = world._castlePolys;
  if (!polys) return false;
  for (let q = 0; q < polys.length; q++) {
    const p = polys[q];
    let inside = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const pj = p[j], pi = p[i], ax = pj[0], az = pj[1], bx = pi[0], bz = pi[1];
      if ((az > z) !== (bz > z) && x < ax + (bx - ax) * (z - az) / (bz - az)) inside = !inside;
      const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
      const t = len2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2)) : 0;
      // 地面の印の補間と縁の帯にもかからないよう、二メートル空ける。
      if ((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 <= (radius + 2) ** 2) return true;
    }
    if (inside) return true;
  }
  return false;
}

export function castleMaskBlank() {
  if (!BLANK) { BLANK = new THREE.DataTexture(new Uint8Array(4), 1, 1); BLANK.needsUpdate = true; }
  return BLANK;
}

// world：その戦の World。polys：[[x,z],...] の並び。plan.floorLook === false の城は呼ばない
export function setCastleMask(world, polys, ranks = null) {   // ranks：曲輪ごとの格 0〜1（B に書く・K1756 O2）。無ければ B は 0＝前のまま
  if (!world || !world.groundU || !world.groundU.uCastle || typeof document === 'undefined') return;
  const all = (world._castlePolys || (world._castlePolys = []));
  const allR = (world._castleRanks || (world._castleRanks = []));
  polys.forEach((p, i) => { if (p && p.length >= 3) { all.push(p); allR.push(ranks ? ranks[i] ?? 0 : 0); } });
  if (!all.length) return;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const p of all) for (const [x, z] of p) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  const M = 24; x0 -= M; z0 -= M;
  const size = Math.max(x1 + M - x0, z1 + M - z0), N = size > 600 ? 512 : 256, k = N / size;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; };
  // 描いてすぐ getImageData で読むので手元の板にする（GPU の板だと読み戻しで影の付け方の組み立ての空きを待つ。11/19 小谷の支度で 0.49秒）
  const cr = mk(), cg = mk(), gr = cr.getContext('2d', { willReadFrequently: true }), gg = cg.getContext('2d', { willReadFrequently: true });
  const path = (g, p) => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo : g.moveTo).call(g, (x - x0) * k, (z - z0) * k)); g.closePath(); };
  gr.fillStyle = '#000'; gr.fillRect(0, 0, N, N); gg.fillStyle = '#000'; gg.fillRect(0, 0, N, N);
  // 法：縁の外へ 20m ほど（高い切岸の裾まで草にする）、外ほど薄く
  gg.globalCompositeOperation = 'lighter'; gg.lineJoin = 'round';
  for (const w of [40, 24, 12]) { gg.strokeStyle = 'rgb(85,85,85)'; gg.lineWidth = w * k; for (const p of all) { path(gg, p); gg.stroke(); } }
  gg.fillStyle = '#fff'; for (const p of all) { path(gg, p); gg.fill(); }
  // 平場：中は満ちて、縁の 1.5m ほどは草の残る帯（シェーダーの rim）
  gr.fillStyle = '#fff'; for (const p of all) { path(gr, p); gr.fill(); }
  gr.strokeStyle = 'rgb(120,120,120)'; gr.lineWidth = Math.max(1, 3 * k); gr.lineJoin = 'round'; for (const p of all) { path(gr, p); gr.stroke(); }
  // 格（B）：曲輪の内を格の濃さで塗る（印の無い城は全部 0＝前のまま）。重なりは後の曲輪が上
  let B = null;
  if (allR.some((r) => r > 0)) { const cb = mk(), gb = cb.getContext('2d', { willReadFrequently: true }); gb.fillStyle = '#000'; gb.fillRect(0, 0, N, N);
    all.forEach((p, i) => { const v = Math.round(255 * Math.max(0, Math.min(1, allR[i] || 0))); gb.fillStyle = `rgb(${v},${v},${v})`; path(gb, p); gb.fill(); }); B = gb.getImageData(0, 0, N, N).data; }
  const R = gr.getImageData(0, 0, N, N).data, G = gg.getImageData(0, 0, N, N).data, out = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { out[i * 4] = R[i * 4]; out[i * 4 + 1] = G[i * 4]; if (B) out[i * 4 + 2] = B[i * 4]; out[i * 4 + 3] = 255; }
  const tex = new THREE.DataTexture(out, N, N);
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const old = world.groundU.tCastle.value;
  world.groundU.tCastle.value = tex;
  if (old && old !== BLANK) old.dispose();
  world.groundU.uCastle.value.set(x0, z0, 1 / size, 1);
}
