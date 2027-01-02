// K1510（kaito 12/25「ミッションの矢印をこの形の矢印にしてほしい、歩く先の下に」・手本 docs/kaito_refs_all/k1510_yajirushi_1〜3）：
//   地面の金の丸の矢印（k1268_arrow.js・K1475 で一つにまとめた物）の形を、足元から行き先へ土の上に寝る＞＞＞に替える。
//   手前が薄く先が濃く、先へ流れる。帯を細かい升に分けて一つずつ土の高さに合わせるので、坂・段差でも埋まらず浮かない。
//   描く物は一つ（形・材質・絵は一戦に一つを使い回し、毎コマは高さを書くだけ）。字は無し。?try=1 の裏・?k1510=0 で前（金の丸）
import * as THREE from 'three';
import { groundAt } from './floors.js';
import { K1756C1 } from './k1756_c1.js';
export const K1510 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1510') : /[?&]k1510=0/.test(location.search));
const KIN = '#c98412', AWA = '#eeb040', SUMI = '#14120f';   // K1495 の色の元の金と墨。空の光で白く飛ぶ分だけ濃く塗り、画面で iro.css の金（#e8c77a・#c2a25a）に見えるように
const W = 2.7, STEP = 2.6, N = 3, LEN = STEP * N, NEAR = 0.8, ROWS = 26, COLS = 6, UP = 0.07;   // 幅は、真後ろから見て体の両脇に＞の羽が出る広さ
// 土の高さの控え：0.3m の升ごとに覚え、歩いて新しく入った升と一秒より古い升だけ読み直す（橋・石段の多い伏見で一回 0.23ms→ほぼ 0）
const CELL = 0.3, GN = 32, gk = new Float64Array(GN * GN), gy = new Float32Array(GN * GN), gt = new Float32Array(GN * GN);
let gNow = 0;
function cell(w, ix, iz, y) {
  const i = (ix & GN - 1) * GN + (iz & GN - 1), k = ix * 65536 + iz + 0.5;
  if (gk[i] !== k || gNow - gt[i] > 1) { gk[i] = k; gt[i] = gNow + (i % 7) * 0.05; gy[i] = groundAt(w, ix * CELL, iz * CELL, y); }
  return gy[i];
}
function high(w, x, z, y) {
  const fx = x / CELL, fz = z / CELL, ix = Math.floor(fx), iz = Math.floor(fz), a = cell(w, ix, iz, y), b = cell(w, ix + 1, iz, y), c = cell(w, ix, iz + 1, y), d = cell(w, ix + 1, iz + 1, y);
  const u = fx - ix, v = fz - iz, m = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v, top = Math.max(a, b, c, d);
  return top - Math.min(a, b, c, d) > 0.25 ? (m + top) / 2 : m;   // 石段・縁は上の段へ寄せる（埋まらない）
}
// 12/28 F91（司令塔『石垣の下でカメラが地に近い時に画面を覆うのは崩れ』）：カメラが本人に近い間は帯を細く・薄くする（?f91yaji=1・既定切）
const F91YAJI = typeof location !== 'undefined' && /[?&]f91yaji=1(&|$)/.test(location.search);
const MAE = typeof location === 'undefined' || !/[?&]k1228mae=0(&|$)/.test(location.search);
const K1886E = typeof location === 'undefined' || !/[?&]k1886e?=0(&|$)/.test(location.search);   // ?k1886e=0 は矢印の絵だけ前
const S = { f: 1, m: null, scene: null, t: 0, ux: 0, uz: 0, key: null };
function make(scene) {
  if (S.m && S.scene === scene) return S.m;
  yajiriDrop();
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.beginPath(); c.moveTo(128, 14); c.lineTo(242, 146); c.lineTo(242, 236); c.lineTo(128, 104); c.lineTo(14, 236); c.lineTo(14, 146); c.closePath();
  const g = c.createLinearGradient(0, 14, 0, 236); g.addColorStop(0, AWA); g.addColorStop(1, KIN);
  c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = SUMI;
  // K1886 乙19：塗りは今の薄さ（半分）のまま、墨の縁だけを濃く太く上に引く。板の濃さは 1 にする（形・数・描く回数は同じ。?k1886=0 で前）
  if (K1886E) { c.globalAlpha = K1756C1 ? 0.55 : 1; c.fillStyle = g; c.fill(); c.globalAlpha = 1; c.lineWidth = 22; c.stroke(); }
  else { c.stroke(); c.fillStyle = g; c.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 4;
  // 夜は墨の縁が地面に沈むので、塗りを薄めない金の絵に差し替える（板・形は同じ）
  let night = null;
  if (K1886E && K1756C1) { const n2 = document.createElement('canvas'); n2.width = n2.height = 256; const d = n2.getContext('2d'); d.fillStyle = '#ffd468'; d.lineJoin = 'round'; d.lineWidth = 22; d.strokeStyle = SUMI; d.beginPath(); d.moveTo(128, 14); d.lineTo(242, 146); d.lineTo(242, 236); d.lineTo(128, 104); d.lineTo(14, 236); d.lineTo(14, 146); d.closePath(); d.fill(); d.stroke(); night = new THREE.CanvasTexture(n2); night.colorSpace = THREE.SRGBColorSpace; night.wrapT = THREE.RepeatWrapping; night.anisotropy = 4; }
  const geo = new THREE.BufferGeometry(), n = (ROWS + 1) * (COLS + 1), uv = new Float32Array(n * 2), col = new Float32Array(n * 4).fill(1), idx = [];
  for (let r = 0, i = 0; r <= ROWS; r++) for (let q = 0; q <= COLS; q++, i++) {
    const k = r / ROWS; uv[i * 2] = q / COLS; uv[i * 2 + 1] = k * N;
    col[i * 4 + 3] = k < 0.84 ? Math.min(1, k * 1.25) : Math.max(0, (1 - k) / 0.16);   // 足元で消え入り、先ほど濃く、先の端で消える
    if (r < ROWS && q < COLS) { const a = i, b = i + 1, d = i + COLS + 1, e = d + 1; idx.push(a, d, b, b, d, e); }
  }
  const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3); pos.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pos); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.name = 'k1510'; m.renderOrder = 2; m.visible = false; m.frustumCulled = false; scene.add(m);
  S.m = m; S.scene = scene; S.key = null; S.day = tex; S.night = night; return m;
}
export function yajiriDrop() { const m = S.m; if (m) { m.parent?.remove(m); m.geometry.dispose(); S.day?.dispose(); S.night?.dispose(); m.material.dispose(); } S.m = null; S.scene = null; S.key = null; gk.fill(0); }
// K1820k（12/29）：板は初めて矢印を出す時に作っていたので、描き方二つ（裏・表）が戦の中で組まれていた。支度で先に作り（隠したまま）、k1360 の先組みに拾わせる
export function yajiriPrep(scene) { if (K1510 && scene) make(scene); }
export function yajiriHide() { if (S.m) S.m.visible = false; S.key = null; }
// ux・uz＝本人から行き先への向き（長さ 1）、d＝離れ
export function yajiriTick(rt, dt, want, ux, uz, d) {
  const m = make(rt.scene), me = rt.player.u.pos, h = dt || 0.016;
  if (S.key === null) { S.ux = ux; S.uz = uz; S.key = 1; }   // 出た時はすぐ正しい向き。道の角で行き先が替わった時は素早く回る
  else { const a = Math.atan2(S.ux * uz - S.uz * ux, S.ux * ux + S.uz * uz) * Math.min(1, h * 12), cs = Math.cos(a), sn = Math.sin(a), x = S.ux * cs - S.uz * sn; S.uz = S.ux * sn + S.uz * cs; S.ux = x; const l = Math.hypot(S.ux, S.uz) || 1; S.ux /= l; S.uz /= l; }
  // 行き先が近ければ帯を縮めず手前へ寄せる（行き先を通り越して指さない）
  let wk = W; if (F91YAJI) { const cp = rt.camera?.position, dc = cp ? Math.hypot(cp.x - me.x, cp.y - me.y, cp.z - me.z) : 9, f = Math.max(0.3, Math.min(1, (dc - 3) / 6)); S.f += (f - S.f) * Math.min(1, h * 6); wk = W * S.f; m.material.opacity = 0.3 + 0.7 * S.f; }
  if (K1756C1) { wk *= 0.55; m.material.opacity = (F91YAJI ? m.material.opacity : 1) * (K1886E ? 1 : 0.5); }   // 12/28 K1756 C1（文句表 45 戦「黄色い矢印が地面に大きく出る」）：幅を半ば・透かす（?k1756c1=1）
  const from = Math.min(NEAR, d - 0.6 - LEN), P = m.geometry.attributes.position, A = P.array, w = rt.world, fx = S.ux, fz = S.uz;
  // 12/28 あいみ（稲生⑤「矢印がなく、どこに行けばいいかわからない」）：行き先が横や後ろの時、帯が本人とカメラの間へ伸びて画面の下へ出ていた。
  //   向きはそのまま、置き場だけをカメラの前へずらす（真横で 3.5m・真後ろで 7m）。?k1228mae=0 で前
  let sx = 0, sz = 0;
  if (MAE && rt.camera) {
    const ce = rt.camera.matrixWorld.elements, cl = Math.hypot(ce[8], ce[10]) || 1, cx = -ce[8] / cl, cz = -ce[10] / cl, back = (1 - (cx * fx + cz * fz)) * 3.5;
    S.back = S.back === undefined ? back : S.back + (back - S.back) * Math.min(1, h * 8); sx = cx * S.back; sz = cz * S.back;
  }
  gNow += h; if (gNow > 1e4) { gNow = 0; gk.fill(0); }
  for (let r = 0, i = 0; r <= ROWS; r++) { const f = from + LEN * r / ROWS;
    for (let q = 0; q <= COLS; q++, i += 3) { const s = (q / COLS - 0.5) * wk, x = sx + f * fx - s * fz, z = sz + f * fz + s * fx; A[i] = x; A[i + 1] = high(w, me.x + x, me.z + z, me.y) - me.y + UP; A[i + 2] = z; } }
  P.needsUpdate = true; m.position.set(me.x, me.y, me.z);
  if (!document.body.classList.contains('rm')) S.t = (S.t + h * 0.75) % 1;   // 「動きを減らす」では止める
  if (S.night) m.material.map = w.timeKey === 'night' ? S.night : S.day;
  m.material.map.offset.y = -S.t; m.visible = true;
}
