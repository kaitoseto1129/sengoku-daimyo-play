// 12/29 T8（K1819 kaito「死体・矢・血の跡・煙は、放っておくとどんどん増える」「これ処理してね」・紙 docs/specs/k1819_kazu_1229.md）
//   積もる物の数の上限は前から有るが、上限に着いた後は「一番古い物」を画面に映っていても入れ替えていた（目の前で血の跡や矢が消える）。
//   どれを外すかの選び方をここ一か所に置く：映っていない物（画面の外・霧の奥）を古い順に。全部が映っている時は外さない。
//   通る所：army_fx.js stain・army_ranged.js bakeArrow／updateArrows／gunPuff・arrow_rain.js stick・lethal_story.js addSpear。?k1819=0 で前の外し方
import * as THREE from 'three';
export const K1819 = typeof location === 'undefined' || !/[?&]k1819=0(&|$)/.test(location.search);
const _s = new THREE.Sphere(new THREE.Vector3(), 1);
// 映っているか。視野が分からない間は「映っている」と読む（外さない側に倒す）
export function k1819Seen(army, x, y, z, r = 1) {
  const F = army._viewFrustum, V = army._groundView;
  if (!F || !V) return true;
  const far = (army.world?.scene?.fog?.far ?? army.scene?.fog?.far ?? 300) + r;
  if ((x - V.x) ** 2 + (z - V.z) ** 2 > far * far) return false;
  _s.center.set(x, y, z); _s.radius = r;
  return F.intersectsSphere(_s);
}
// 道具（k1819_pre_ev.js）だけが globalThis.__k1819c を立てる：映っているのに外した数を種類ごとに数える
export function k1819Note(army, kind, x, y, z, r) {
  const C = globalThis.__k1819c;
  if (C) { const k = k1819Seen(army, x, y, z, r) ? kind + '_映る' : kind + '_映らない'; C[k] = (C[k] || 0) + 1; }
}
// 束（InstancedMesh）の空き番：soft まで足し、着いたら映っていない一番古い番を返す。全部が映っていれば束の枠（soft より大きく作る）まで足す。それも無ければ -1（新しい方を置かない）
export function k1819Slot(army, im, soft, kind, r) {
  const at = im.userData.k19at || (im.userData.k19at = []), A = im.instanceMatrix.array, cap = im.instanceMatrix.count;
  im.userData.k19n = (im.userData.k19n || 0) + 1;
  let i = -1;
  if (im.count < soft) i = im.count++;
  else {
    let old = Infinity;
    for (let k = 0; k < im.count; k++) if ((at[k] || 0) < old && !k1819Seen(army, A[k * 16 + 12], A[k * 16 + 13], A[k * 16 + 14], r)) { old = at[k] || 0; i = k; }
    if (i >= 0) k1819Note(army, kind, A[i * 16 + 12], A[i * 16 + 13], A[i * 16 + 14], r);
    else if (im.count < cap) i = im.count++;
    else { const C = globalThis.__k1819c; if (C) C[kind + '_待たせた'] = (C[kind + '_置かない'] || 0) + 1; return -1; }
  }
  at[i] = im.userData.k19n;
  return i;
}
// 枠の外まで足した分を、映らなくなった物から一つずつ戻す（半秒ごと・army_ground.js groundTick の見回りから）
function trim(army, im, soft, r) {
  if (!im || im.count <= soft) return;
  const at = im.userData.k19at || [], A = im.instanceMatrix.array;
  for (let k = im.count - 1; k >= 0 && im.count > soft; k--) {
    if (k1819Seen(army, A[k * 16 + 12], A[k * 16 + 13], A[k * 16 + 14], r)) continue;
    const z = --im.count;
    if (k !== z) { A.copyWithin(k * 16, z * 16, z * 16 + 16); at[k] = at[z]; }
    im.instanceMatrix.needsUpdate = true;
  }
}
export function k1819Tick(army) {
  if (!K1819) return;
  for (const im of [army.gArrows, army.gArrowsR, army._rain?.stuck]) if (im?.userData.k19soft) trim(army, im, im.userData.k19soft, 1);
}
