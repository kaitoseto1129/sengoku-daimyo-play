// 12/30 K1714：夜の山の上から見下ろす川。カメラの描く限り（150m）の先にある川（本陣から約 250m）は一度も描かれず、手前も霧（80m）に溶ける。
//   今ある川の水面の形をそのまま使い、霧を掛けない薄い月の照りを一枚重ねる（足す物は描く回数一つだけ・三角は川の分・毎コマの仕事なし）。
//   見せるのは on() の間だけ。済んだら場面から外す
import * as THREE from 'three';
import { t7def } from './t7_flag.js';
// 12/30 K1714（kaito「本陣から城と千代川が見える並びに」）：任務は「西の土塁から、千代川を見よ」と言うのに、そこから見える川は 103 点中 0（山の肩が目の線より 9m 高い。櫓台・幕の口・大手口も 0）。
//   山を削ると草刈りの斬り合いの平らに掛かるので、見る所を川の見える大手の坂の口（49/103。門の真南 24m）へ移す。大手口は通り済みになるので、続く「大手口へ下れ」の段は省く（歩く道はほぼ同じ）。?k6kawa=0 で前
export const K6KAWA = t7def('k6kawa');
// 坂の口（本陣の真ん中から西 3・南 53）から川の方（西南西）へ、幅を開きながら 60m 先まで木と藪を置かない。陣の前の木は伐って見通しを取る（陣城の普請の並）
export const sakaMieru = (dx, dz) => { if (!K6KAWA) return false; const u = -(dx - 3), v = dz - 53 - u * 0.32; return u > 0 && u < 66 && Math.abs(v) < 7 + u * 0.42; };
export function kawaAkari(rt, on) {
  const src = rt.world.def.streams?.[0]?.mesh; if (!src) return;
  const m = new THREE.Mesh(src.geometry, new THREE.MeshBasicMaterial({ color: 0x8fa6c4, fog: false, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
  // 描く限りの先でも切り落とさない（奥行きだけを一番奥へ寄せる。手前の山には正しく隠れる）。初めの一コマから描いて、途中で shader を焼かない
  //   川上・川下の端は霧へ溶かし、瀬の筋で照りをちぎる（一枚の白い板に見せない）
  m.material.onBeforeCompile = (h) => {
    h.vertexShader = 'varying vec3 vK;\n' + h.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vK = position; gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99995);');
    h.fragmentShader = 'varying vec3 vK;\n' + h.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float kn = sin(vK.z * 0.21 + sin(vK.x * 0.9) * 1.3) * sin(vK.x * 0.74 + vK.z * 0.067) * 0.5 + 0.5;
      diffuseColor.a *= (1.0 - smoothstep(60.0, 175.0, abs(vK.z))) * mix(0.35, 1.0, kn);`);
  };
  m.material.customProgramCacheKey = () => 'k6kawa'; m.frustumCulled = false;
  m.name = '千代川の月の照り'; m.position.copy(src.position); m.position.y += 0.4; m.renderOrder = 2; m.raycast = () => {};
  rt.scene.add(m);
  const tick = () => { if (!on()) { rt.scene.remove(m); m.material.dispose(); return; } rt.after(1, tick, true); };
  rt.after(1, tick, true);
}
