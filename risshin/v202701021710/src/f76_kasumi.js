// 12/28 F76 ?f76kasumi（既定切）：霞の粒（world_haze の綿の板・uHzEnv を持つ透ける粒の束）を縦横半分の板に描いて重ねる。画面へ直に描く道（main.js の drawScene）で働く。
//   ①霞を層 5 へ移して本の描き（画面へ直に）から外す ②半分の板へ透けない物の深さだけを描く（各物の元の材質のまま色だけ書かない＝骨・束・揺れの位置を保つ）
//   ③同じ板へ霞だけを描く（深さで手前の物の後ろは塗らない）④板を画面へ「前掛け済みの色」で重ねる。最後に霞を層 0 へ戻す。
//   霞の色の文は色の変換（トーン・sRGB）を持たないので、板に描いた値をそのまま重ねれば画面へ直に描いた時と同じ色になる。
//   霞の粒の大きさ（uVpH）は元の画面の高さのまま＝粒の形は同じで、塗る画素の数だけ四分の一になる。
//   window.__f76kasumiOff＝true で同じ頁のまま元の描きへ（試しの道具だけ）。
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const LAYER = 5;
const isHaze = (o) => { const m = o.material; return !!(m && !Array.isArray(m) && m.uniforms && m.uniforms.uHzEnv); };
const found = new WeakMap();   // 場 → { list, at }
let frame = 0, rt = null, quad = null;
const _c = new THREE.Color(), _sz = new THREE.Vector2();
function hazeOf(scene) {
  let e = found.get(scene);
  if (!e || frame - e.at > 120) {   // 霞は世界を作る時に出来る。120 コマごとに見直す（作り直し・戦の替わり）
    const list = []; scene.traverse((o) => { if (isHaze(o)) list.push(o); });
    e = { list, at: frame }; found.set(scene, e);
  }
  return e.list;
}
function parts() {
  if (rt) return;
  rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  quad = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { t: { value: rt.texture } }, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv); }',
  }));
}
const CHEAP = new WeakMap(), DEP = {};
function cheapOf(mat) {   // 深さだけを安く描ける材質か（自前の描き方でない・穴あきでない・頂点の文を差し替えていない＝地面の混ぜは色の文だけなので安くしてよい）
  let v = CHEAP.get(mat);
  if (v === undefined) {
    const obc = mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile;
    const ground = obc && mat.customProgramCacheKey && /^ground\|/.test(String(mat.customProgramCacheKey()));
    v = !mat.isShaderMaterial && !(mat.alphaTest > 0) && !mat.alphaMap && (!obc || ground);
    CHEAP.set(mat, v);
  }
  if (!v) return null;
  const k = mat.side; return DEP[k] || (DEP[k] = new THREE.MeshBasicMaterial({ colorWrite: false, side: k }));
}
export function kasumiDraw(renderer, scene, camera) {
  frame++;
  const list = window.__f76kasumiOff ? null : hazeOf(scene);
  if (!list || !list.length) return renderer.render(scene, camera);
  for (const o of list) o.layers.set(LAYER);
  const mask = camera.layers.mask, bg = scene.background, ac = renderer.autoClear, sh = renderer.shadowMap.autoUpdate, rbd = renderer.renderBufferDirect;
  try {
    renderer.render(scene, camera);   // ① 本の描き（霞なし）
    parts();
    renderer.getDrawingBufferSize(_sz); const w = Math.max(1, _sz.x >> 1), h = Math.max(1, _sz.y >> 1);
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    const cc = renderer.getClearColor(_c), ca = renderer.getClearAlpha();
    scene.background = null; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(true, true, false); renderer.setClearColor(cc, ca);
    // ② 透けない物の深さだけ（元の材質で色を書かない）
    renderer.renderBufferDirect = function (c, s, geo, mat, obj, grp) {
      if (s === null) return rbd.apply(this, arguments);
      if (!mat || mat.transparent || mat.depthWrite === false || mat.colorWrite === false) return;
      const d = cheapOf(mat); if (d) return rbd.call(this, c, s, geo, d, obj, grp);   // 頂点の文が元のままの物は安い深さだけの材質で（地面の重い色の文を走らせない）
      mat.colorWrite = false; try { return rbd.apply(this, arguments); } finally { mat.colorWrite = true; }   // 頂点を自前で動かす物・穴あきは元の材質で色だけ書かない
    };
    renderer.render(scene, camera);
    renderer.renderBufferDirect = rbd;
    // ③ 霞だけ
    camera.layers.set(LAYER); renderer.render(scene, camera); camera.layers.mask = mask;
    // ④ 画面へ重ねる
    renderer.setRenderTarget(null); quad.render(renderer);
    window.__f76kasumiN = (window.__f76kasumiN | 0) + 1;
  } finally {
    renderer.renderBufferDirect = rbd; camera.layers.mask = mask; scene.background = bg; renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sh; renderer.setRenderTarget(null);
    for (const o of list) o.layers.set(0);
  }
}
