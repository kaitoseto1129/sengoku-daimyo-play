// ======================================================================
// 霧の奥の松明の列（RS0102-03・1/02 クラウド 立身の係・docs/specs/rs0102_03_taimatsu.md）
//   遠くの山すそを行く軍勢の松明を、光の点の一つの束（描く一回）で見せる。灯り（光源）・兵・影・煙は足さない。炎の絵は world_fire.js の遠くの火の物を使い回す。
//   進軍の序の間だけ歩き、序が済むか飛ばした後に consume() が薄めて外す。
// ======================================================================
import * as THREE from 'three';

const FADE = 9;   // 序の後、火が消えていく秒

// path：道の点 [[x, z], …]（歩く向き） n：火の数 gap：間（m） speed：歩み（m/秒） h：火の高さ
export function torchColumn(rt, { path, n = 40, gap = 4, speed = 1.3, h = 2.3, size = 2.6, show = 2.6 }) {
  const W = rt.world, map = W.ensureFarFires().material.map;
  const seg = []; let L = 0;
  for (let i = 1; i < path.length; i++) { const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); seg.push(l); L += l; }
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  // 霧はかけない（かけると火が霧の色の点になる）。戦の霧は後からもう一度 空気の色を重ねるので、火は強め（show）に足して霧の奥でも残す
  const mat = new THREE.PointsMaterial({ map, size, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const mesh = new THREE.Points(geo, mat);
  mesh.name = 'taimatsu_retsu'; mesh.frustumCulled = false; mesh.renderOrder = 2;
  const put = (t, k) => {
    for (let i = 0; i < n; i++) {
      // 間をそろえない（四人・五人ごとに火が一つ、の列）
      let s = (i * gap + Math.sin(i * 5.3) * gap * 0.9 + t * speed) % L; if (s < 0) s += L;
      const e = Math.min(1, s / 12, (L - s) / 12);   // 道の両端で現れ、消える
      let j = 0; while (j < seg.length - 1 && s > seg[j]) { s -= seg[j]; j++; }
      const q = s / seg[j], a = path[j], b = path[j + 1], x = a[0] + (b[0] - a[0]) * q + Math.sin(i * 2.9) * 0.8, z = a[1] + (b[1] - a[1]) * q + Math.cos(i * 4.1) * 0.8;
      pos[i * 3] = x; pos[i * 3 + 1] = W.heightAt(x, z) + h + 0.35 * Math.sin(i * 7.7) + Math.sin(t * 5 + i * 1.7) * 0.06; pos[i * 3 + 2] = z;
      const v = Math.max(0, e) * k * (0.55 + 0.3 * Math.sin(i * 12.7) + 0.15 * Math.sin(t * 9 + i * 2.3));   // 一本ずつ明るさを変え、瞬かせる
      col[i * 3] = v; col[i * 3 + 1] = v * 0.4; col[i * 3 + 2] = v * 0.1;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  put(0, 0);
  let last = 0;
  // 序の間は戦の update が止まるので、描くコマで歩かせる（画面に描く時だけ＝描かない確かめでは仕事 0）
  mesh.onBeforeRender = () => { const P = rt._prologue; if (P) { last = P.t; put(P.t, show * Math.min(1, P.t / 2)); } };
  rt.scene.add(mesh);
  let t0 = null, gone = false;
  return {
    mesh,
    get gone() { return gone; },
    // 戦の update から毎コマ呼ぶ。序が済んだら薄めて外す
    consume() {
      if (gone || rt._prologue) return;
      if (t0 == null) t0 = rt.t;
      const k = last ? 1 - (rt.t - t0) / FADE : 0;
      if (k > 0) { put(last + rt.t - t0, show * k); return; }
      rt.scene.remove(mesh); geo.dispose(); mat.dispose(); gone = true;
    },
  };
}
