// 12/28（「城が遠目に薄い水色の建物に見える。もや・霧がかかっているようにリアルに」・手本は朝霧の郡上八幡城の写真）：遠い城の霧
//   ①城の材質（cgt.js castleFog）は、屋根・壁・木の明暗を残し、足もとほど濃い霧に溶ける。霧の色は水色でなく、空の光を含んだ白（霧の色の明るさに揃え、わずかに暖かく）。
//   ②城の麓に、ゆっくり流れる霧の帯を一つの束（描く回数 1）で置く。目から 45m より近い帯は消え、城へ入る時・門前の斬り合いは隠さない。
//   兵・地面の霧、敵の見つけ・描く距離は変えない。?k1228kiri=0 で前
import * as THREE from 'three';
export const KIRI = !(typeof location !== 'undefined' && /[?&]k1228kiri=0(&|$)/.test(location.search));
// 城の中心 x・z・広がり・強さ／麓の高さ・頂の高さ・時
export const KIRI_U = { uKiriC: { value: new THREE.Vector4(0, 0, 1, 0) }, uKiriY: { value: new THREE.Vector3(0, 1, 0) } };
export const KIRI_PARS = 'uniform vec4 uKiriC; uniform vec3 uKiriY;\n';
export const KIRI_FRAG = `
      vec3 kiriP = cameraPosition + vFogOff;
      float kiriD = length(vFogOff);
      float kiriL = dot(fogColor, vec3(0.3, 0.59, 0.11));
      vec3 kiriC = mix(fogColor, kiriL * vec3(1.07, 1.03, 0.96), 0.75);
      float kiriK = min(smoothstep(1.0, max(20.0, floor(fogFar)) * 2.5, vFogDepth) * 0.9, 0.66);
      float kiriN = sin(kiriP.x * 0.11 + uKiriY.z * 0.05) * sin(kiriP.z * 0.09 - uKiriY.z * 0.04) + 0.5 * sin(kiriP.x * 0.27 - kiriP.z * 0.21 + uKiriY.z * 0.07);
      float kiriF = 1.0 - smoothstep(uKiriY.x - 2.0, uKiriY.y + 3.0, kiriP.y + kiriN * 1.6);
      kiriF *= uKiriC.w * (1.0 - smoothstep(uKiriC.z, uKiriC.z * 1.4, distance(kiriP.xz, uKiriC.xy))) * smoothstep(40.0, 95.0, kiriD);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, kiriC, 1.0 - (1.0 - kiriK) * (1.0 - kiriF * 0.8));`;

const N = 14;
// 麓の霧の帯。c＝城の中心、R＝広がり、low・top＝麓と頂の高さ
export function shiroKiri(rt, c, R, low, top) {
  if (!KIRI) return null;
  KIRI_U.uKiriC.value.set(c.x, c.z, R, 1); KIRI_U.uKiriY.value.set(low, Math.max(top, low + 4), 0);
  if (typeof window !== 'undefined' && window.__norender || !rt.scene.fog) return null;
  const q = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry();
  geo.index = q.index; geo.setAttribute('position', q.attributes.position);
  const at = new Float32Array(N * 4), sz = new Float32Array(N * 3), W = rt.world;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + (i % 3) * 0.13, r = R * (0.72 + (i * 0.37 % 1) * 0.42), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r;
    const h = Math.max(7, (top - low) * 0.55) * (0.8 + (i * 0.61 % 1) * 0.5);
    at.set([x, Math.max(low, W.heightAt(x, z)) + h * 0.22, z, i * 1.7], i * 4);
    sz.set([R * (0.75 + (i * 0.29 % 1) * 0.5), h, 0.5 + (i * 0.43 % 1) * 0.3], i * 3);
  }
  geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); geo.setAttribute('aSz', new THREE.InstancedBufferAttribute(sz, 3));
  geo.instanceCount = N;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uT: { value: 0 }, fogC: { value: rt.scene.fog.color } },
    vertexShader: `attribute vec4 aAt; attribute vec3 aSz; uniform float uT; varying vec2 vP; varying float vA, vS;
      void main() {
        vec3 c = aAt.xyz; c.xz += vec2(sin(uT * 0.021 + aAt.w), cos(uT * 0.017 + aAt.w)) * aSz.x * 0.18;
        float d = distance(c, cameraPosition);
        vA = aSz.z * smoothstep(45.0, 95.0, d); vS = aAt.w; vP = position.xy * 2.0;
        vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
        vec3 w = c + r * position.x * aSz.x + vec3(0.0, position.y * aSz.y, 0.0);
        gl_Position = vA < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
    fragmentShader: `uniform float uT; uniform vec3 fogC; varying vec2 vP; varying float vA, vS;
      void main() {
        float n = sin(vP.x * 4.1 + vS + uT * 0.05) * 0.5 + sin(vP.x * 9.3 - vS * 2.0 - uT * 0.04 + vP.y * 3.0) * 0.28;
        float y = vP.y + n * 0.26;
        float a = (1.0 - smoothstep(0.1, 1.0, abs(y) * 1.25)) * (1.0 - smoothstep(0.35, 1.0, abs(vP.x))) * vA;
        if (a < 0.004) discard;
        float l = dot(fogC, vec3(0.3, 0.59, 0.11));
        gl_FragColor = vec4(mix(fogC, l * vec3(1.07, 1.03, 0.96), 0.75) * 1.04, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.name = '城の麓の霧'; m.frustumCulled = false; m.renderOrder = 3; m.userData.noShadow = true;
  m.onBeforeRender = () => { mat.uniforms.uT.value = KIRI_U.uKiriY.value.z = rt.t || 0; };
  rt.scene.add(m);
  return m;
}
