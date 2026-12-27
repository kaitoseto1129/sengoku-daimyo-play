// 12/26 K1370（重さ・箕作と鳥取の地面）：足もとの切岸を細かく割り直した地面（箕作 17.4万三角）は、昔の間引き（terrain_view.js）で足もとや郭の外側が欠けた事があり、
//   この二戦だけ間引きから外して、画面の外まで毎コマ全部描いていた（箕作で一コマの三角の四分の一・その八割が画面の外）。
//   ここでは「画面に少しでも掛かる升」を必ず残す選び方だけをする：
//     ・裏面・遠さ・粗い形への替えはしない（前の間引きで欠けた訳の三つ）。外すのは、升の箱が画面の枠の外に丸ごと出ている時だけ
//     ・選ぶのは描きの始まる前の一度だけ（world.js が視点を直し終えた後に呼ぶ）。描いている途中に索引を替えない＝新しい面数と古い索引が混ざらない
//     ・一度に枠の外 PAD 歩まで余分に選んでおき、枠がそこを越えるまで詰め直さない（送り直しを減らす）
//   面の順だけが変わり、画面に写る面は同じ。足場・視点の当たりは元の全部の索引（terrainViewIndex）を読む。
//   ?try=1 で入・?k1370g=0 で前（?k1370g=1 なら try 無しでも入）
import * as THREE from 'three';

const Q = typeof location !== 'undefined' ? location.search : '';
export const K1370G = (/[?&]try=1(&|$)/.test(Q) || /[?&]k1370g=1(&|$)/.test(Q)) && !/[?&]k1370g=0(&|$)/.test(Q);
const CELL = 12, PAD = 8;
export const GC_STAT = { picks: 0, packs: 0, sent: 0, all: 0 };
if (typeof window !== 'undefined') window.__k1370g = GC_STAT;

export function groundCells(mesh) {
  if (!K1370G || !mesh?.geometry?.index) return false;
  const geo = mesh.geometry, src = geo.index.array, P = geo.attributes.position;
  const total = geo.index.count;
  if (total < 60000 || total % 3 || !P?.array) return false;
  // 面を真ん中の升へ分け、升の順に並べた写しを一つ作る（升ごとに続きの範囲になる）
  const key = new Int32Array(total / 3), cells = [], at = new Map();
  const v = new THREE.Vector3();
  for (let t = 0; t < key.length; t++) {
    const a = src[t * 3], b = src[t * 3 + 1], c = src[t * 3 + 2];
    const k = Math.floor((P.getX(a) + P.getX(b) + P.getX(c)) / 3 / CELL) * 4096 + Math.floor((P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3 / CELL);
    let i = at.get(k);
    if (i === undefined) { i = cells.length; at.set(k, i); cells.push({ box: new THREE.Box3(), start: 0, count: 0, on: true }); }
    key[t] = i; const e = cells[i]; e.count += 3;
    e.box.expandByPoint(v.fromBufferAttribute(P, a)); e.box.expandByPoint(v.fromBufferAttribute(P, b)); e.box.expandByPoint(v.fromBufferAttribute(P, c));
  }
  let sum = 0;
  for (const e of cells) { e.start = sum; sum += e.count; e.fill = e.start; }
  const sorted = new src.constructor(total);
  for (let t = 0; t < key.length; t++) { const e = cells[key[t]]; sorted[e.fill++] = src[t * 3]; sorted[e.fill++] = src[t * 3 + 1]; sorted[e.fill++] = src[t * 3 + 2]; }
  for (const e of cells) { e.need = e.box.clone().expandByScalar(0.2); e.wide = e.box.clone().expandByScalar(PAD); }
  geo.userData.terrainViewIndex = src;   // 足場・視点の当たりは元の全部の面
  const packed = new THREE.BufferAttribute(sorted.slice(), 1).setUsage(THREE.DynamicDrawUsage);
  packed.keepCpu = true;   // 詰め直すので、送った後も手放さない（main.js の手放し）
  geo.setIndex(packed);
  const PV = new THREE.Matrix4(), last = new THREE.Matrix4(), F = new THREE.Frustum();
  let first = true;
  mesh.userData.groundPick = (camera) => {
    if (mesh.geometry !== geo) { mesh.userData.groundPick = null; return; }   // 形が差し替わったら手を引く
    if (!camera?.projectionMatrix) return;
    PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    if (!first && PV.equals(last)) return;
    last.copy(PV); F.setFromProjectionMatrix(PV); GC_STAT.picks++;
    // 今の枠に掛かる升が全部もう選んであれば、そのまま（余分に選んだ升は枠の外なので画は同じ）
    if (!first) { let ok = true; for (let i = 0; i < cells.length; i++) if (!cells[i].on && F.intersectsBox(cells[i].need)) { ok = false; break; } if (ok) return; }
    first = false;
    let n = 0; const A = packed.array;
    for (let i = 0; i < cells.length; i++) { const e = cells[i]; e.on = F.intersectsBox(e.wide); if (e.on) { A.set(sorted.subarray(e.start, e.start + e.count), n); n += e.count; } }
    packed.clearUpdateRanges(); if (n > 0) packed.addUpdateRange(0, n);
    packed.needsUpdate = true; geo.setDrawRange(0, n);
    GC_STAT.packs++; GC_STAT.sent += n; GC_STAT.all += total;
  };
  return true;
}
