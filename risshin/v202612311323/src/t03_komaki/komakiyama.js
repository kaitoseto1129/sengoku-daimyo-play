// 12/29 K1756-101（文句「『対陣』が画面に無い。小牧山・金扇の馬印・土塁の線が一枚にも無い」）：
//   小牧山（戦場の南南西・砦から二百二十 m）は霧の果て（昼 178m・夜 80m）と描く奥（150m）の外で、一度も描かれていなかった。
//   真田丸の遠い大坂城（b_k11_sanadamaru.js farCastle）と同じく、深さを空の手前へ詰めた一枚の遠景として置く（手前の物には必ず隠れる）。
//   山の形は戦の地形（heightAt）をそのまま写し、林・削った土塁の線・家康の本陣の金扇を頂点の色で一枚に焼く。兵は足さない。描く回数は昼 2・夜 3。
//   手本：小牧山の段々の土塁と堀（小牧市・史跡小牧山）、家康の金扇の大馬印（長久手合戦図屏風）。?k1756b=0 で前
import * as THREE from 'three';

const FAR_Z = '#include <project_vertex>\n  gl_Position.z = gl_Position.w * (0.99998 + 0.0000018 * clamp((-mvPosition.z - 60.0) / 540.0, 0.0, 1.0));';
const NEAR_Z = '#include <project_vertex>\n  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99997);';   // 扇：近ければ本当の深さ、描く奥（150m）の外なら空の手前
const pinFar = (mat, key, Z = FAR_Z) => { mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', Z); }; mat.customProgramCacheKey = () => key; return mat; };

export function komakiyama(rt, C, HON, k) {
  const W = rt.world, R = 92 * k, NR = 26, NA = 72, pos = [], col = [], idx = [];
  const haze = new THREE.Color(0xb9bdbb), c = new THREE.Color(), L = new THREE.Vector3(-0.35, 0.8, 0.5).normalize();
  const base = W.heightAt(C.x + R, C.z), wob = (x, z) => Math.sin(x * 0.31 + z * 0.17) * Math.cos(z * 0.27 - x * 0.11);
  const top = W.heightAt(C.x, C.z) - base;
  // 段々の土塁：山の高さの三つの所で林を切り、削った土の帯を見せる
  const band = (h) => [0.2, 0.46, 0.74].some((q) => Math.abs((h - base) / top - q) < 0.035);
  const H = (x, z, g) => (band(g) ? g + 0.4 : g + ((g - base) / top > 0.06 ? 3.2 + 2.2 * wob(x, z) + 1.3 * wob(x * 2.7, z * 2.3) : 0));
  for (let i = 0; i <= NR; i++) for (let j = 0; j < NA; j++) {
    const r = R * i / NR, a = j / NA * Math.PI * 2, x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r, g = W.heightAt(x, z), y = H(x, z, g);
    const e = 3, nx = H(x - e, z, W.heightAt(x - e, z)) - H(x + e, z, W.heightAt(x + e, z)), nz = H(x, z - e, W.heightAt(x, z - e)) - H(x, z + e, W.heightAt(x, z + e)), nl = Math.hypot(nx, 2 * e, nz);
    const lit = 0.55 + 0.5 * Math.max(0, (nx * L.x + 2 * e * L.y + nz * L.z) / nl);
    c.setHex(band(g) ? 0xa58a62 : (g - base) / top > 0.06 ? 0x3f4a30 : 0x7c7a55).multiplyScalar(lit * (0.92 + 0.12 * wob(x * 1.9, z * 1.6))).lerp(haze, 0.4);
    pos.push(x, y, z); col.push(c.r, c.g, c.b);
    if (i < NR) { const p = i * NA + j, q = i * NA + (j + 1) % NA; idx.push(p, q, p + NA, q, q + NA, p + NA); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  const mat = pinFar(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }), 't03の小牧山');
  const m = new THREE.Mesh(geo, mat); m.name = '小牧山（遠景）'; m.renderOrder = -0.5; m.frustumCulled = false; m.userData.noBatch = true; m.userData.camBlock = false; m.castShadow = m.receiveShadow = false;
  rt.scene.add(m);
  // 家康の本陣（山の麓）：竿と金の扇の大馬印。砦の側（北）から見て正面になる向き。地の霞に埋もれないよう、この一枚だけ本当の深さで描く
  const fpos = [], fcol = [], fidx = [];
  { const x = HON.x + 38, z = HON.z - 10, s = 3.2, pole = 8, y0 = W.heightAt(x, z), v = (px, py, hex) => { fpos.push(x + px, y0 + py, z); c.setHex(hex); fcol.push(c.r, c.g, c.b); };
    v(-0.3, 0, 0x2b221a); v(0.3, 0, 0x2b221a); v(0.3, pole, 0x2b221a); v(-0.3, pole, 0x2b221a); fidx.push(0, 1, 2, 0, 2, 3); v(0, pole - 1, 0x8a6414);
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.14 + 0.72 * i / 10); v(Math.cos(a) * s, pole - 1 + Math.sin(a) * s, i % 2 ? 0xffcc3e : 0xe0a020); if (i) fidx.push(4, 4 + i, 5 + i); } }
  const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3)); fgeo.setAttribute('color', new THREE.Float32BufferAttribute(fcol, 3)); fgeo.setIndex(fidx);
  const fmat = pinFar(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }), 't03の金扇', NEAR_Z);
  const fan = new THREE.Mesh(fgeo, fmat); fan.name = '家康の金扇（遠景）'; fan.frustumCulled = false; fan.userData.noBatch = true; fan.userData.camBlock = false; rt.scene.add(fan);
  // 夜：陣の篝。山の段と麓に二十六
  const fp = []; for (let i = 0; i < 26; i++) { const a = i * 2.399, r = R * (i < 14 ? 0.62 + 0.12 * ((i * 7) % 5) / 5 : 0.16 + 0.36 * ((i * 5) % 7) / 7), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r; fp.push(x, H(x, z, W.heightAt(x, z)) + 1.2, z); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
  const fires = new THREE.Points(fg, pinFar(new THREE.PointsMaterial({ color: 0xffa24a, size: 3.2, sizeAttenuation: true, fog: false }), 't03の小牧山の篝'));
  fires.name = '小牧山の篝（遠景）'; fires.renderOrder = -0.4; fires.frustumCulled = false; fires.visible = false; fires.userData.noBatch = true; rt.scene.add(fires);
  return { m, fires, mat, fmat, t: -9 };
}
const _hz = new THREE.Color(), _gy = new THREE.Color();
// 昼・夕・夜の霧の色に合わせて明るさを変える（一秒に一度・作り直しはしない）
export function komakiyamaTick(rt, K) {
  if (!K || rt.t - K.t < 1) return;
  K.t = rt.t; const f = rt.scene?.fog?.color; if (!f) return;
  _hz.copy(f); K.fog = f.getHexString(); const l = Math.max(_hz.r, _hz.g, _hz.b), night = l < 0.12;
  K.mat.color.copy(_hz).multiplyScalar(1 / 0.5).lerp(_gy.setRGB(l * 1.8, l * 1.8, l * 1.8), 0.6);
  K.mat.color.r = Math.min(1, K.mat.color.r); K.mat.color.g = Math.min(1, K.mat.color.g); K.mat.color.b = Math.min(1, K.mat.color.b);
  K.fmat.color.copy(K.mat.color);
  K.fires.visible = night;
}
