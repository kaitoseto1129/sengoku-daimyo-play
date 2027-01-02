// K2009（テスター 1/1 桶狭間「この一人称視点では何も見えない気がした」・束9 一人称）：
//   一人称の目の切り取り（humans_armor.js の胴丸の FP_CUT の球と柱）は胴丸の材質にしか掛かっておらず、
//   今の足軽の体（K697 の形・parts.k705＝kacchu2 の材質）には掛からなかった。目の下 0.12〜0.29m に来る自分の黒い胴と肩が
//   画面の下の真ん中を大きな黒い塊で塞いでいた（docs/specs/k2009_ichininsho_0101.md の前の写真）。
//   一人称で描く間だけ、本人の体の材質を「同じ材質＋胴丸と同じ切り取り」の写しへ差し替え、描いた後に戻す。
//   写しは元の材質ごとに一つ（WeakMap）・本人の一体だけ・他の兵の材質と描き方は変えない。?k2009=0 で前
import { FP_CUT, FP_HAND } from './humans_materials.js';

export const K2009 = !(typeof location !== 'undefined' && /[?&]k2009=0(&|$)/.test(location.search));
const FPM = new WeakMap();
// 胴丸（humans_armor.js detailed）と同じ切り取り：目の球・目の下の柱・体の筒（手の 10cm の内は残す）
const CUT = ' if (uFpCut.w > 0.0 && (distance(vFpW, uFpCut.xyz) < uFpCut.w || (length(vFpW.xz - uFpCut.xz) < 0.3 && vFpW.y < uFpCut.y - 0.1 && vFpW.y > uFpCut.y - 1.1) || (length(vFpW.xz - uFpCut.xz) < 0.55 && vFpW.y < uFpCut.y + 0.3 && vFpW.y > uFpCut.y - 1.9 && min(distance(vFpW, uFpHand[0]), distance(vFpW, uFpHand[1])) > 0.10))) discard;';

function fpMat(src) {
  let m = FPM.get(src); if (m) return m;
  const ud = src.userData; src.userData = {};   // 写しの userData は同じ物を指す（JSON の写しは絵・色を壊す）
  try { m = src.clone(); } finally { src.userData = ud; }
  m.userData = ud;
  const ob = src.onBeforeCompile, ck = src.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => {
    ob.call(src, sh, r);
    sh.uniforms.uFpCut = FP_CUT; sh.uniforms.uFpHand = FP_HAND;
    sh.vertexShader = 'varying vec3 vFpW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vFpW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform vec4 uFpCut;\nuniform vec3 uFpHand[2];\nvarying vec3 vFpW;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n' + CUT);
  };
  m.customProgramCacheKey = () => ck.call(src) + '|fp2009';
  FPM.set(src, m);
  return m;
}

// 一人称で描く直前：本人の体（K697 の形）を切り取りの写しへ。戻す組を返す（無ければ null）
export function fpBodyOn(mesh) {
  if (!K2009 || !mesh || !mesh.visible || !mesh.material || Array.isArray(mesh.material)) return null;
  const o = mesh.material; mesh.material = fpMat(o);
  return [mesh, o];
}
export function fpBodyOff(sw) { if (sw && sw[0].material !== sw[1]) sw[0].material = sw[1]; }
