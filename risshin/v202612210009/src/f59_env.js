// 12/18 F59（1.11 黒い三角・?f59cgt=1 で入・既定は切）：買った城の部品（cgt.js・MeshLambert）は、空の映り込みの環境光（scene.environment）を受けない。
//   隣の手作りの石垣・板（MeshStandard）は受けるので、晴れた戦（日が強く半球光が弱い）では、買った部品の日陰の面だけが真っ黒の板・三角に見えた
//   （伏見 300 秒：塀の台の横面が明るさ 31／同じ台の上の面 160。岐阜 300 秒の石垣・太田城の堰の枠も同じ筋）。
//   Standard が環境光から受ける分（空の色×π）と同じ量を、Lambert の回り込みの光へ足す。形・絵・描く回数・材質の数は同じ（式を一行足すだけ）。
import * as THREE from 'three';

export const F59_CGT = typeof location !== 'undefined' && /[?&]f59cgt=1(&|$)/.test(location.search);
// 空（天頂と地平の間）と地面の照り返しの色。world_sky.js が映り込みを焼く時に同じ値を入れる
export const F59_ENV = { sky: { value: new THREE.Color(0, 0, 0) }, gnd: { value: new THREE.Color(0, 0, 0) } };
export function f59EnvSet(sky, gnd) { F59_ENV.sky.value.copy(sky); F59_ENV.gnd.value.copy(gnd); }
export function f59EnvFill(mt) {
  if (!F59_CGT || !mt || !mt.isMeshLambertMaterial || mt.userData.f59env) return mt;
  mt.userData.f59env = true;
  const prior = mt.onBeforeCompile;
  mt.onBeforeCompile = function (sh, r) {
    if (prior) prior.call(this, sh, r);
    if (sh.uniforms.uF59Sky === F59_ENV.sky || !sh.fragmentShader.includes('#include <lights_fragment_begin>')) return;
    sh.uniforms.uF59Sky = F59_ENV.sky; sh.uniforms.uF59Gnd = F59_ENV.gnd;
    sh.fragmentShader = 'uniform vec3 uF59Sky; uniform vec3 uF59Gnd;\n' + sh.fragmentShader.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
      #if ( NUM_HEMI_LIGHTS > 0 )
        irradiance += PI * mix(uF59Gnd, uF59Sky, 0.5 + 0.5 * dot(normal, hemisphereLights[0].direction));
      #endif`);
  };
  const key = mt.customProgramCacheKey?.bind(mt);
  mt.customProgramCacheKey = () => (key ? key() : '') + '|f59env';
  return mt;
}
