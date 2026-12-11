// 12/11 改修19（docs/specs/perf_audit_1211.md 23 章）：動く影の選び直しで、兵の形の木を毎回辿らない・入れ物を作らない。
//   兵ごとに「影を落とす部品の一覧」を一度だけ集めて持ち、切り替えはその一覧の castShadow を書くだけ。
//   兵の形に物が足された・外された時（Object3D の add・remove・attach・clear）は、その兵の一覧を捨てて次の切り替えで集め直す。
//   近い順の上位 K 人は、決まった大きさの入れ物（数の配列）で選び、Set や [d2, u] の組を作らない。?apx の oldshsel で前の通り
import * as THREE from 'three';

const P = THREE.Object3D.prototype;
const dirty = (o) => { for (let p = o; p; p = p.parent) if (p._shList) p._shList = null; };   // 人の体の一覧と兵の一覧は入れ子なので、上の全部を捨てる
if (!P.__shListHook) {
  P.__shListHook = true;
  const add = P.add, remove = P.remove;
  P.add = function (...a) { dirty(this); return add.apply(this, a); };
  P.remove = function (...a) { dirty(this); return remove.apply(this, a); };
}

// 兵 u の影の部品の一覧（無ければ集める）。集めるのは形が変わった後の一度だけ
export function shadowList(u) { return shadowListOf(u.mesh); }
export function shadowListOf(root) {
  let list = root._shList;
  if (list) return list;
  list = [];
  root.traverse((o) => { if (o.isMesh) list.push(o); });
  root._shList = list;
  SHL.built++;
  return list;
}
export const SHL = { built: 0 };

// 近い順の上位 cap 人に印（u._shNear = stamp）を付ける。入れ物は使い回す
const D2 = [], UU = [];
let stamp = 0;
export function markNearest(units, focus, fx, fz, sd2, cap) {
  let n = 0;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.isPlayer || !u.alive) continue;
    const dx = u.mesh.position.x - focus.x, dz = u.mesh.position.z - focus.z, d2 = dx * dx + dz * dz;
    if (d2 < sd2 && dx * fx + dz * fz > -4) { D2[n] = d2; UU[n] = u; n++; }
  }
  if (n <= cap) { for (let i = 0; i < n; i++) UU[i] = null; return 0; }
  stamp++;
  // 上位 cap 人を順に選ぶ（cap は 14 人ほど・候補は数十人なので選び出しで足りる）
  for (let k = 0; k < cap; k++) {
    let best = k;
    for (let i = k + 1; i < n; i++) if (D2[i] < D2[best]) best = i;
    if (best !== k) { const d = D2[k]; D2[k] = D2[best]; D2[best] = d; const t = UU[k]; UU[k] = UU[best]; UU[best] = t; }
    UU[k]._shNear = stamp;
  }
  for (let i = 0; i < n; i++) UU[i] = null;
  return stamp;
}
