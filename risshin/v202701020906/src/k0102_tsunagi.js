// ?k0102hk=1（1/02 kaito2 O2・既定は切）：繋いだだけの馬（動かない飾り）を、離れている間は一つの形に束ねて描く。
//   根：本能寺の表庭の馬三頭は一頭 11 の部品（胴・首・尾・脚八つ）で、屋敷の奥に居る間も 33 回 描かれていた。
//   元の部品の細かい形・軽い形（units_flags.js lodSwap・境は 30m）を、置き場ごと写して一つずつにし、同じ境で替える＝写る画は同じ。
//   すぐ近く（20m 内）は元の部品のまま描く（影もそのまま）。束の配列は送った後に手放す（gpuOnly＝main.js の仕組み）。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lodSwap } from './units_flags.js';
export const K0102HK = typeof location !== 'undefined' && /[?&]k0102hk=1(&|$)/.test(location.search);
const NEAR = 20, SWAP = 34;   // 20m 内は元の部品・束の細かい形は真ん中から 34m まで（馬の並びは真ん中から 4m 内＝どの部品も前の境 30m より粗くならない）
function bake(hs) {
  for (const h of hs) if (!h.userData.px) return null;   // 本物の馬の形へ替わる前が一頭でも居れば、何も写さずに待つ（前は途中まで写しては捨てるのを毎秒くり返した）
  const geos = [[], []], o = hs[(hs.length / 2) | 0].position, at = new THREE.Matrix4(), M = new THREE.Matrix4().makeTranslation(-o.x, -o.y, -o.z); let mat = null;
  for (const h of hs) {
    h.updateMatrixWorld(true); let ok = true;
    h.traverseVisible((m) => {
      if (!m.isMesh || !ok) return;
      const L = m.userData.lod; if (!L || mat && mat !== m.material) { ok = false; return; }
      mat = m.material; at.multiplyMatrices(M, m.matrixWorld);
      for (let i = 0; i < 2; i++) {
        const g = new THREE.BufferGeometry(), s = L[i];
        for (const k in s.attributes) g.setAttribute(k, k === 'position' || k === 'normal' ? s.attributes[k].clone() : s.attributes[k]);
        if (s.index) g.setIndex(s.index);
        geos[i].push(g.applyMatrix4(at));
      }
    });
    if (!ok) return null;
  }
  const [hi, lo] = geos.map((l) => l.length ? mergeGeometries(l) : null); if (!hi || !lo) return null;
  for (const g of [hi, lo]) { g.computeBoundingSphere(); for (const k in g.attributes) g.attributes[k].gpuOnly = true; }
  const m = new THREE.Mesh(hi, mat); m.name = 'k0102tsunagi'; m.position.copy(o); m.updateMatrix(); m.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false; m.visible = false; m.userData.noFreeze = true;
  lodSwap(m, hi, lo, SWAP); return m;
}
// 毎コマ呼ぶ。S＝{ hs, one, next }。見せない間（S.off）は両方隠す
export function tsunagiTick(rt, S) {
  const c = rt.camera && rt.camera.position; if (!S || !c || S.fail) return;
  if (!S.one) { if (rt.t < S.next) return; S.next = rt.t + 1; if (S.hs.some((h) => h.userData.horse?.real)) return; S.one = bake(S.hs); if (!S.one) { if ((S.try = (S.try || 0) + 1) > 60) S.fail = true; return; } rt.scene.add(S.one); }
  let near = false; for (const h of S.hs) { const p = h.position, x = p.x - c.x, y = p.y - c.y, z = p.z - c.z; if (x * x + y * y + z * z < NEAR * NEAR) { near = true; break; } }
  if (S.near === near) return; S.near = near;
  S.one.visible = !near; for (const h of S.hs) h.visible = near;
}
export function tsunagiOff(S) { if (!S) return; S.fail = true; if (S.one) S.one.visible = false; for (const h of S.hs) h.visible = false; }
