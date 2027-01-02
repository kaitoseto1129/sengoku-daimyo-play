// ======================================================================
// K1756-68（12/29・文句「本丸も牢も有岡城の姿も見えない。城の戦に見えない」）：夜の東の空に、本丸と天主の影と篝火を出す。
// 根：本丸は攻め口から約650m 東（実寸）。石垣も三重の天主も建ててあるが、カメラの描く限り（far）は 150m で、遠見の城（t7_mieru.js）も実寸なので町の屋根に紛れて見えない。
// far を伸ばすと戦場の全部が重くなる。遠い城の影だけ、目からの向きを変えずに描く限りの内へ寄せて描く（一枚＋灯の点一枚・毎コマの処理なし）。
// 遠い時は二倍余りに見せ（kaito K150「後ろに本城を大きく」）、二百m より近づくほど実寸へ戻し、本物が見える百三十mで消す。
// 形は建ててある本丸（castles/arioka.js の縄張り・天主は北西の三重の望楼型）の輪郭。?k1756mw=0 で前
// ======================================================================
import * as THREE from 'three';
import { MAWARI } from '../pin_mawari.js';
import { HON_W, HON_E, HON_N, HON_Z } from '../castles/arioka.js';

const HEAD = '#include <common>\nvarying float vKage;\nuniform float uFar;\nuniform vec3 uShiro;';
// 城の根元を軸に大きくし、目からの向きのまま far の内（0.9 倍）へ寄せる
const PROJ = `
  vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
  float dS = distance(cameraPosition.xz, uShiro.xz);
  wp = uShiro + (wp - uShiro) * mix(1.0, 2.0, smoothstep(200.0, 480.0, dS));
  vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
  float dV = length(mvPosition.xyz), vz0 = max(-mvPosition.z, 0.01) * mix(1.0, 0.55, smoothstep(200.0, 480.0, dS));
  mvPosition.xyz *= min(1.0, uFar * 0.9 / max(dV, 1.0));
  vKage = smoothstep(130.0, 170.0, dS);
  gl_Position = projectionMatrix * mvPosition;
  float C = 0.94 * projectionMatrix[3][2] / (projectionMatrix[2][2] + 1.0), n0 = (projectionMatrix[2][2] * -C + projectionMatrix[3][2]) / C;
  if (vz0 > C) gl_Position.z = (n0 + (0.999999 - n0) * (1.0 - C / vz0)) * gl_Position.w;`;   // 前後は遠見の城（t7_mieru.js）と同じ式＝手前の家・火・丘の後ろに入る

function patch(mat, U) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', HEAD).replace('#include <project_vertex>', PROJ);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKage;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (vKage < 0.02) discard;\ngl_FragColor.a *= vKage;');
  };
  mat.customProgramCacheKey = () => 'ariShiroKage';
  return mat;
}

export function shiroKage(rt) {
  if (!MAWARI) return null;
  const W = rt.world, y0 = W.heightAt((HON_W + HON_E) / 2, (HON_N + HON_Z) / 2);
  const pos = [], col = [];
  const quad = (a, b, c, d, k) => { for (const p of [a, b, c, a, c, d]) { pos.push(...p); col.push(...k); } };
  // 裾が広く上が狭い箱（石垣・壁・屋根を同じ形で）。k＝色
  const frus = (x, z, y, h, w0, d0, w1, d1, k) => {
    const B = [[-w0, -d0], [w0, -d0], [w0, d0], [-w0, d0]].map(([a, b]) => [x + a / 2, y0 + y, z + b / 2]);
    const T = [[-w1, -d1], [w1, -d1], [w1, d1], [-w1, d1]].map(([a, b]) => [x + a / 2, y0 + y + h, z + b / 2]);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(B[i], T[i], T[j], B[j], k); }
    quad(T[0], T[3], T[2], T[1], k);
  };
  const ISHI = [0.010, 0.012, 0.018], KABE = [0.032, 0.034, 0.042], YANE = [0.004, 0.005, 0.008];
  const cx = (HON_W + HON_E) / 2, cz = (HON_N + HON_Z) / 2, w = HON_E - HON_W, d = HON_Z - HON_N;
  frus(cx, cz, -4, 9, w + 6, d + 6, w, d, ISHI);                 // 主郭の野面積みの石垣
  const yagura = (x, z, s, y) => { frus(x, z, y, 3.4, s, s, s, s, KABE); frus(x, z, y + 3.4, 2, s + 2.4, s + 2.4, s * .35, s * .2, YANE); };
  yagura(HON_E - 4, HON_Z - 4, 7, 5);
  for (const [x, z, a, b] of [[cx, HON_N, w, 1], [cx, HON_Z, w, 1], [HON_W, cz, 1, d]]) {   // 石垣の上の塀
    frus(x, z, 5, 2.2, a, b, a, b, KABE); frus(x, z, 7.2, .7, a + 1.4, b + 1.4, a + .1, b + .1, YANE);
  }
  yagura(HON_W + 3, HON_Z - 4, 7, 5); yagura(HON_W + 3, cz + 8, 6, 5);
  // 天主：北西の高み・三重の望楼型（寸法は建ててある物と同じ組み：底 9・三重）
  const tx = HON_W + 20, tz = HON_N + 20;
  frus(tx, tz, 4, 4, 15, 14, 12, 11, ISHI);
  frus(tx, tz, 8, 3.6, 11, 10, 11, 10, KABE); frus(tx, tz, 11.6, 2.2, 14, 13, 8, 7, YANE);
  frus(tx, tz, 13.4, 3, 8, 7, 8, 7, KABE); frus(tx, tz, 16.4, 2, 10.6, 9.6, 5.4, 4.8, YANE);
  frus(tx, tz, 18.2, 2.6, 5, 4.4, 5, 4.4, KABE); frus(tx, tz, 20.8, 2.4, 7.6, 7, 3.4, .3, YANE);

  const U = { uFar: { value: 150 }, uShiro: { value: new THREE.Vector3(cx, y0, cz) } };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const kage = new THREE.Mesh(geo, patch(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide }), U));

  // 石垣の上・櫓・天主の灯（篝火と窓明かり）
  const lamp = [];
  for (let i = 0; i < 9; i++) lamp.push(HON_W - 6, y0 + 7 + (i % 3) * .5, HON_N + 14 + i * (d - 24) / 8);
  lamp.push(tx - 6, y0 + 10, tz - 2.5, tx - 6, y0 + 10, tz + 2.5, tx - 4.4, y0 + 15, tz, tx - 3, y0 + 19.6, tz, HON_W - 6, y0 + 7.8, HON_Z - 4, HON_W - 6, y0 + 7.8, cz + 8);
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,214,140,1)'); gr.addColorStop(.18, 'rgba(255,160,70,.8)'); gr.addColorStop(.5, 'rgba(230,100,30,.2)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lamp, 3));
  const hi = new THREE.Points(lg, patch(new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), color: 0xff9c48, size: 5, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), U));
  kage.name = '有岡城の遠い影'; hi.name = '有岡城の遠い灯';
  // カメラの描く限りは戦の途中でも変わる（重さの調え）。描く直前にその時の値を渡す
  kage.onBeforeRender = hi.onBeforeRender = (r, s, cam) => { if (cam.far) U.uFar.value = cam.far; };
  for (const o of [kage, hi]) { o.frustumCulled = false; o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = false; rt.scene.add(o); }
  kage.renderOrder = 1; hi.renderOrder = 2;   // 奥行きは書かない＝手前の火・煙・兵を隠さない（面は東の奥から順に積んである）
  return { kage, hi };
}
