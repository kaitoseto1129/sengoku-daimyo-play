// 12/28 T7 K1713（kaito 12/27 21:50「囲む側なら、囲んでいる的の城・砦がちゃんと見えるようにしないと攻城戦の感じが伝わらない」）・既定で入・?t7mieru=0 で前。紙 docs/specs/t7_mieru_1228.md
//   カメラの奥の切れ目（150m）と霧（80〜95m）の先にある城を、一枚の軽い形（遠見の城）で見せる。形は戦の始めに一度だけ、その戦に建っている物の帳から起こす：
//   塀・柵＝army.structs、櫓・御殿・天守＝SOLIDS の四角、山＝W.heightAt。戦ごとの数は無し。毎コマの仕事は「向いているか」を見るだけ。
//   霧の内（本物が見える近さ）では点描で抜けて本物に渡す。兵・当たり・地面には触らない。奥行きは切れ目の手前に縮めて留めるので、手前の兵・丘・木の後ろに必ず入る。
import { t7def } from './t7_flag.js';
import * as THREE from 'three';
import { introLayout } from './intro_map.js';
import { SOLIDS } from './props.js';

export const T7MIERU = t7def('t7mieru');   // 12/29 K1794：既定で入・?t7mieru=0 で前
const VS = `attribute vec3 color; attribute float aB; varying vec3 vC; varying float vB; varying float vD; varying float vY;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0); vC = color; vB = aB; vD = length(mv.xyz); vY = position.y;
  gl_Position = projectionMatrix * mv;
  float C = 0.94 * projectionMatrix[3][2] / (projectionMatrix[2][2] + 1.0), vz = max(-mv.z, 0.01);
  if (vz > C) { float n0 = (projectionMatrix[2][2] * -C + projectionMatrix[3][2]) / C; gl_Position.z = (n0 + (0.999999 - n0) * (1.0 - C / vz)) * gl_Position.w; }
}`;
const FS = `uniform vec3 fogC; uniform float fogFar; uniform float base; uniform float dim; varying vec3 vC; varying float vB; varying float vD; varying float vY;
void main() {
  float near = vB > 0.5 ? smoothstep(0.6, 0.75, vD / fogFar) : smoothstep(0.98, 1.0, vD / fogFar);
  if (near < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) + 0.004) discard;
  float haze = clamp(0.1 + vD / 1100.0, 0.18, 0.46);
  if (vB < 0.5) haze = mix(1.0, haze + 0.06, smoothstep(0.0, 9.0, vY - base) * smoothstep(1.0, 1.35, vD / fogFar));
  gl_FragColor = vec4(mix(vC * dim, fogC, haze), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SUN = new THREE.Vector3(0.45, 0.8, 0.35).normalize();
const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };

function build(rt) {
  const W = rt.world, L = introLayout(rt, { paper: true, castles: true }), pos = [], col = [], kind = [], out = [];
  const c0 = new THREE.Color(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
  const tri = (a, b, c, hex, k) => {
    e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); n.crossVectors(e1, e2).normalize();
    if (k < 0.5 && n.y < 0) n.negate();
    c0.set(hex).multiplyScalar(0.62 + 0.5 * Math.max(0, n.dot(SUN)));
    for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); col.push(c0.r, c0.g, c0.b); kind.push(k); }
  };
  const quad = (a, b, c, d, hex, k) => { tri(a, b, c, hex, k); tri(a, c, d, hex, k); };
  // 向きのある箱（下の幅 w×d・上の幅 w2×d2。屋根は上を細くする）
  const prism = (x, z, y0, y1, w, d, w2, d2, c, s, hex) => {
    const P = (lx, lz, y) => [x + lx * c + lz * s, y, z - lx * s + lz * c], q = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
    const lo = q.map(([i, j]) => P(i * w / 2, j * d / 2, y0)), hi = q.map(([i, j]) => P(i * w2 / 2, j * d2 / 2, y1));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(lo[i], lo[j], hi[j], hi[i], hex, 1); }
    quad(hi[0], hi[1], hi[2], hi[3], hex, 1);
  };
  const ROOF = 0x24272b, WHITE = 0xc4bca8, WOOD = 0x5a4a3a, STONE = 0x86837a;
  const tower = (x, z, w, d, c, s, tiers) => {
    let y = W.heightAt(x, z), ww = Math.max(w, 4), dd = Math.max(d, 4); prism(x, z, y - 1, y + 0.8, ww + 0.8, dd + 0.8, ww + 0.2, dd + 0.2, c, s, STONE); y += 0.8;
    for (let t = 0; t < tiers; t++) { const h = t ? 2.6 : 3.1; prism(x, z, y, y + h, ww, dd, ww, dd, c, s, WHITE); prism(x, z, y + h, y + h + (t === tiers - 1 ? 1.9 : 0.8), ww + 1.8, dd + 1.8, t === tiers - 1 ? ww * 0.45 : ww * 0.8, t === tiers - 1 ? 0.3 : dd * 0.8, c, s, ROOF); y += h + 0.7; ww *= 0.78; dd *= 0.78; }
  };
  const structs = (rt.army?.structs || []).filter((s) => s.seg && s.alive !== false && !/道|逆茂木|竹束/.test(s.name || '')), tens = (rt.sites || []).filter((s) => /tenshu/.test(s.kind || s.k || s.type || ''));
  for (const C of L.castles) {
    const from = pos.length, R = Math.max(45, ...C.polys.flat().map((a) => Math.hypot(a[0] - C.x, a[1] - C.z))), inside = (x, z) => C.polys.length ? C.polys.some((p) => inPoly(p, x, z)) || C.polys.some((p) => p.some((a) => Math.hypot(a[0] - x, a[1] - z) < 7)) : Math.hypot(x - C.x, z - C.z) < 60;
    let hi = 0, walls = 0;
    const tomi = rt._t7tomi && Math.hypot(rt._t7tomi.x - C.x, rt._t7tomi.z - C.z) < 70 ? rt._t7tomi : { hei: [], ya: [] };   // 戦が足す、遠見だけの形（鳥取の山頂）
    for (const s of [...structs, ...tomi.hei]) {
      const [ax, az, bx, bz] = s.seg, mx = (ax + bx) / 2, mz = (az + bz) / 2, len = Math.hypot(bx - ax, bz - az); if (len < 1 || !(inside(mx, mz) || tomi.hei.includes(s))) continue;
      const c = (bx - ax) / len, sn = -(bz - az) / len, y = Math.min(W.heightAt(ax, az), W.heightAt(bx, bz)), saku = /柵|板|木戸|冠木/.test(s.name || ''), h = Math.min(4, Math.max(1.8, s.h || 2.3)); walls++;
      if (/櫓門/.test(s.name || '')) { tower(mx, mz, len + 2, 5, c, sn, 2); continue; }
      prism(mx, mz, y - 1.2, y + h, len, 0.6, len, 0.5, c, sn, saku ? WOOD : WHITE); if (!saku) prism(mx, mz, y + h, y + h + 0.5, len, 1.4, len, 0.2, c, sn, ROOF);
    }
    const put = [];
    for (const s of [...tomi.ya, ...(rt._t7ie || []), ...SOLIDS]) {
      if (s.k !== 'r' || Math.min(s.hw, s.hd) < 1.3 || Math.max(s.hw, s.hd) > 20 || !(inside(s.x, s.z) || tomi.ya.includes(s)) || put.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < 3)) continue;
      put.push(s); const w = s.hw * 2, d = s.hd * 2, y = W.heightAt(s.x, s.z);
      if (tens.some((t) => Math.hypot(t.x - s.x, t.z - s.z) < 8)) tower(s.x, s.z, w, d, s.c, s.s, 3);
      else if (!s.ie && Math.max(w, d) < 9.5 && Math.max(w, d) < Math.min(w, d) * 1.7) tower(s.x, s.z, w, d, s.c, s.s, 2);
      else { prism(s.x, s.z, y - 1, y + 2.8, w, d, w, d, s.c, s.s, WHITE); prism(s.x, s.z, y + 2.8, y + 5.6, w + 2, d + 2, w > d ? w * 0.7 : 0.3, w > d ? 0.3 : d * 0.7, s.c, s.s, ROOF); }
    }
    if (!walls && !put.length) { pos.length = from; col.length = from; kind.length = from / 3; continue; }
    // 山：城の外へ 70m まで。格子は 40×40。端は地の高さなので霧の帯に消える
    const X = R + 70, N = 40, H = [], half = (W.half || 200) - 1; let lo = 1e9;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const x = Math.max(-half, Math.min(half, C.x - X + 2 * X * i / N)), z = Math.max(-half, Math.min(half, C.z - X + 2 * X * j / N)), y = W.heightAt(x, z) - 0.7; H.push([x, y, z]); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = H[i * (N + 1) + j], b = H[i * (N + 1) + j + 1], c = H[(i + 1) * (N + 1) + j + 1], d = H[(i + 1) * (N + 1) + j]; if (Math.max(a[1], b[1], c[1], d[1]) < lo + 3 || a[0] === d[0] || a[2] === b[2]) continue; quad(a, b, c, d, (i * 7 + j * 13) % 3 ? 0x4c5a38 : 0x5a6440, 0); }
    const g = new THREE.BufferGeometry(), k = pos.splice(from), kc = col.splice(from), kk = kind.splice(from / 3);
    g.setAttribute('position', new THREE.Float32BufferAttribute(k, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(kc, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(kk, 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, uniforms: { fogC: { value: new THREE.Color() }, fogFar: { value: 90 }, base: { value: lo }, dim: { value: 1 } } }));
    m.name = '遠見の城'; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; m.userData = { x: C.x, z: C.z, side: C.side, R, walls, put: put.length };
    rt.scene.add(m); out.push(m);
  }
  return out;
}
const f = new THREE.Vector3();
export function mieruTick(rt, camera, intro) {
  let M = rt._t7mieru;
  if (M === undefined) { M = []; try { const t = performance.now(); M = build(rt); M.ms = performance.now() - t; } catch (e) { console.warn('遠見の城を作れない', e); } rt._t7mieru = M; }
  if (!M.length) return;
  const fog = rt.scene.fog, far = fog ? Math.floor(fog.far) : 90, p = camera.position; camera.getWorldDirection(f);
  for (const m of M) {
    const S = m.geometry.boundingSphere, dx = S.center.x - p.x, dz = S.center.z - p.z, d = Math.hypot(dx, dz);
    // 札の間（遠くまで本物を描く）・城の端まで霧の内・後ろにある時は描かない
    m.visible = !intro && d + S.radius > far * 0.6 && dx * f.x + dz * f.z > -S.radius;
    if (!m.visible) continue;
    const U = m.material.uniforms; U.fogFar.value = Math.max(40, far); if (fog) { const c = fog.color; U.fogC.value.copy(c); U.dim.value = Math.min(1, Math.max(0.08, (c.r * 0.3 + c.g * 0.59 + c.b * 0.11) * 2.6)); }
  }
}
