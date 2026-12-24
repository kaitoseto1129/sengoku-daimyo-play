// K665・K666：塀（土塀・柵・板塀・多聞・石垣）の線と門（冠木門・薬医門・櫓門）の柱の位置を記録し、
// prototype/tools/k666_gaps.mjs が「門の柱と塀の端の隙間」を数える。globalThis.__K666 の時は道具のために全部を残す
// 遊ぶ時も、戦の組み立ての間だけ globalThis.__K665 に集め、組み終えた所で gate_fill.js が門の脇の隙間を埋めて捨てる
// meta：石垣の継ぎ目を同じ作りで継ぐための、呼んだ時の world と引数（gate_fill.js。遊ぶ時の記録だけに持つ）
export function probeWall(kind, pts, baseY = null, meta = null) {
  if (!pts || pts.length < 2) return;
  const q = pts.map((p) => [p[0], p[1]]);
  if (globalThis.__K665) globalThis.__K665.walls.push({ kind, baseY, pts: q, meta });
  if (globalThis.__K666) globalThis.__K666.walls.push({ kind, baseY, pts: q });
  f19kumi('walls', { kind, pts: q });
}
// half：門の柱（脇の台）の外の端までの半幅。rot：門の向き（柱は x ± cos(rot)・z ∓ sin(rot) の側）
// top：冠木の上の端の世界の高さ（冠木門だけ・12/19 F17 ?f17hari=2。無ければ null）
export function probeGate(kind, x, z, half, rot, top = null) {
  for (const P of [globalThis.__K665, globalThis.__K666]) if (P) P.gates.push({ kind, x, z, half, rot });
  f19kumi('gates', { kind, x, z, half, rot, top });
}
// 12/19 F19（?f17maru=1 の時だけ・camnear_mask.js が globalThis.__F19KUMI を置く）：門と、横木のある柵（柵・腰柵）の置き場を戦の間も残す。
//   戦の組み立てごとの入れ物（globalThis.__K665）が替わったら前の戦の分を捨てる。旗が無ければ何もしない
function f19kumi(key, o) {
  // 12/24 F76：実行時の口（道具が戦の組み立ての前に globalThis.__apx.f17maru を置いた時・0 でも）も集める。既定の遊び（__apx に f17maru が無い）は前の通り何もしない
  const K = globalThis.__F19KUMI || (globalThis.__apx && globalThis.__apx.f17maru !== undefined ? globalThis.__F19KUMI_APX : null); if (!K) return;
  const tok = globalThis.__K665 || globalThis.__K666 || null;
  if (tok !== K.tok) { K.tok = tok; K.gates.length = 0; K.walls.length = 0; }
  if (key === 'walls' && !/palisade|koshisaku/.test(o.kind)) return;
  K[key].push(o);
}

