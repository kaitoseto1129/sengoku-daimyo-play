// K1895（aimi 12/31「春夏秋冬、季節によって雪や桜が降ったり、自分がまるでその世界にいるかのように没頭させるような世界にしたい」・見本の動画は船の城が春夏秋冬で色と降る物を替える）
//   戦の日付（旧暦の月）から季節を決め、舞う物を一つだけ足す：桜の花びら（二・三月）・若葉（四〜六月の昼）・蛍（五・六月の夜）・秋の葉（八〜十月）・風花（十一〜一月）。
//   桜の木は、二・三月の戦の杉と松の一部を雑木に替え、雑木の多くを花の色にする（world_vegetation.js・木の数は増やさない）。史実の雨・雪・嵐の筋書きはそのまま（雨の間と、戦が自分で雪を降らせる時は舞わせない）。
//   重さ：戦ごとに点の束一つ（最多 1000 点・三角でなく点・描く回数 +1）。動きは全部 GPU の中で、毎コマの仕事は数を四つ書くだけ・new 無し。字も札も出さない。
//   ?k1895=0 で前（何も足さない）・?kisetsu=sakura|wakaba|hotaru|momiji|aki|yuki で見比べ
import * as THREE from 'three';

const Q = typeof location === 'undefined' ? '' : location.search || '';
export const K1895 = !/[?&]k1895=0(&|$)/.test(Q);
const FORCE = (/[?&]kisetsu=(sakura|wakaba|hotaru|momiji|aki|yuki)/.exec(Q) || [])[1] || null;
const MON = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
export function tsukiOf(s) {   // 「天正十年（1582）三月二日」→ 3（年の「十年」は拾わない）。無ければ 0
  const m = typeof s === 'string' && /(十[一二]|[一二三四五六七八九十])月/.exec(s);
  return m ? MON.indexOf(m[1]) + 1 : 0;
}

// 世界を作る前に、戦の定義の写し（wdef）へ舞う物と桜の割合を入れる。定義の元は書き換えない。
export function kisetsuWorld(when, wdef, isTown) {
  if (!K1895 || !wdef || wdef.noKisetsu) return wdef;
  const season = isTown ? { 春: 3, 夏: 5, 秋: 9, 冬: 12 }[isTown] : 0, m = season || tsukiOf(when);
  let k = FORCE || (m === 2 || m === 3 ? 'sakura' : m >= 4 && m <= 7 ? 'wakaba' : m === 8 ? 'aki' : m === 9 || m === 10 ? 'momiji' : m ? 'yuki' : null);
  if (!k) return wdef;
  wdef.kisetsu = k; wdef.kisetsuM = m;
  if (k === 'sakura' && !wdef.snow && (FORCE || m === 3 || !(wdef.winter || wdef.autumn))) wdef.sakura = m === 2 ? 0.2 : 0.7;   // 旧暦三月＝四月の半ば：枯れ木の戦（高遠・田野）も花の咲いた木にする
  // K1898（aimi 12/31「雪国の冬だけ積もらせて」）：雪国で冬の戦だけ、平らな所に雪（world_terrain.js の snowGround。道と踏み跡は薄い）。戦が自分で決めた雪はそのまま。雪国でない冬の戦（三方ヶ原・木津川口・大坂の陣ほか）は土のまま。?k1898=0 で前
  const yuki = K1898 && !isTown && k === 'yuki' || K1898 && !isTown && m === 2 ? YUKIGUNI[wdef.battleId] : 0;
  if (yuki && !wdef.snowGround) { wdef.snowGround = yuki; wdef.winter = wdef.winter ?? true; wdef.sakura = 0; wdef.kisetsu = 'yuki'; }
  if (K1898 && !isTown && wdef.snowGround) { wdef.yukiTop = true; wdef.kisetsu = 'yuki'; wdef.sakura = 0; }   // 鳥居峠と大崎も、雪を一番上に塗る。雪の積もる戦に花びらは舞わせない
  return wdef;
}
const K1898 = !/[?&]k1898=0(&|$)/.test(Q);
const YUKIGUNI = { u09_honjo: 0.75, m13_fube: 0.7, m12_gassan1: 0.6, e03_hitotoribashi: 0.65 };   // 越後・出雲の山・陸奥。鳥居峠と大崎は戦の側で前から積もる

//        数  大きさm 落ちる速さ 揺れ 形 色二つ
const KIND = {
  sakura: { n: 900, s: 0.135, v: 0.62, w: 0.55, f: 0, a: 0xffe0e9, b: 0xf4a9bf },
  wakaba: { n: 40, s: 0.12, v: 0.7, w: 0.6, f: 1, a: 0x7f9a4a, b: 0xa3b35e },
  aki: { n: 170, s: 0.15, v: 0.8, w: 0.6, f: 1, a: 0xb98a3c, b: 0x9c6a34 },
  momiji: { n: 520, s: 0.17, v: 0.78, w: 0.6, f: 2, a: 0xa8301c, b: 0xc9862e },
  yuki: { n: 1000, s: 0.115, v: 0.95, w: 0.45, f: 3, a: 0xf4f7fa, b: 0xdfe6ee },
  hotaru: { n: 240, s: 0.24, v: 0, w: 0.9, f: 4, a: 0xa8e010, b: 0x7fc80c },
};
const VERT = `attribute vec4 rnd; uniform vec3 uBox; uniform vec4 uMove; uniform float uPx, uS, uW, uF; varying vec2 vR; varying float vC; varying float vA;
void main(){
  float t = uMove.w; vec3 sway = vec3(sin(t * (0.9 + rnd.x) + rnd.y * 6.28), 0.35 * sin(t * (1.3 + rnd.z) + rnd.x * 6.28), cos(t * (0.8 + rnd.y) + rnd.z * 6.28)) * uW;
  vec3 p = position * uBox + uMove.xyz * (0.7 + 0.6 * rnd.x) + sway - cameraPosition;
  p = mod(p, uBox) - uBox * 0.5;
  p.y += uF > 3.5 ? 0.3 : 1.6;
  float d = length(p), edge = 1.0 - smoothstep(uBox.x * 0.40, uBox.x * 0.5, max(abs(p.x), abs(p.z)));
  vec4 mv = viewMatrix * vec4(p + cameraPosition, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = d < 2.0 ? 0.0 : clamp(uPx * uS * (0.75 + 0.5 * rnd.w) / max(0.1, -mv.z), 1.0, uPx * 0.036) * edge;   // 目の前の粒は大きくしない（本人と敵を隠さない）
  float a = rnd.z * 6.28 + t * (rnd.w - 0.5) * 3.4; vR = vec2(cos(a), sin(a));
  vC = rnd.y; vA = uF > 3.5 ? smoothstep(0.1, 0.9, sin(t * (0.9 + 0.7 * rnd.x) + rnd.w * 6.28)) : 0.34 + 0.66 * abs(cos(t * (1.6 + 2.0 * rnd.x) + rnd.z * 6.28));
}`;
const FRAG = `uniform vec3 uA, uB; uniform float uF, uLit; varying vec2 vR; varying float vC; varying float vA;
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0; q = vec2(q.x * vR.x - q.y * vR.y, q.x * vR.y + q.y * vR.x); vec3 c = mix(uA, uB, vC);
  if (uF > 2.5) { float r = dot(q, q); if (r > 1.0) discard; float g = uF > 3.5 ? exp(-r * 4.5) * vA : (1.0 - r) * 0.92; gl_FragColor = vec4(c * uLit, g); }
  else {
    q.y /= vA;
    if (uF < 0.5) { float w = 0.62 * (1.0 - 0.45 * q.x * q.x); if (abs(q.y) > w * sqrt(max(0.0, 1.0 - q.x * q.x)) || (q.x > 0.72 && abs(q.y) < (q.x - 0.72) * 0.9)) discard; c *= 0.93 + 0.07 * q.x; }
    else if (uF < 1.5 || vC > 0.62) { if (abs(q.y) > 0.44 * (1.0 - q.x * q.x)) discard; if (abs(q.y) < 0.05) c *= 0.75; }
    else { float r = length(q), a = atan(q.y, q.x); if (r > 0.42 + 0.56 * pow(abs(cos(a * 2.5)), 1.3)) discard; }
    gl_FragColor = vec4(c * uLit * (0.72 + 0.28 * vA), 1.0);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const _sz = new THREE.Vector2();

function make(world, kind) {
  const K = KIND[kind], g = new THREE.BufferGeometry(), pos = new Float32Array(K.n * 3), rnd = new Float32Array(K.n * 4);
  let s = 20261231; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };   // 戦の乱数の並びは動かさない（木や岩の置き場が変わらない）
  for (let i = 0; i < pos.length; i++) pos[i] = R();
  for (let i = 0; i < rnd.length; i++) rnd[i] = R();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 4));
  const soft = K.f > 2.5;
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: soft, depthWrite: !soft, fog: false, blending: kind === 'hotaru' ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: kind !== 'hotaru',
    uniforms: { uBox: { value: kind === 'hotaru' ? new THREE.Vector3(30, 4, 30) : new THREE.Vector3(22, 10, 22) }, uMove: { value: new THREE.Vector4() }, uPx: { value: 500 }, uS: { value: K.s }, uW: { value: K.w }, uF: { value: K.f },
      uA: { value: new THREE.Color(K.a) }, uB: { value: new THREE.Color(K.b) }, uLit: { value: 1 } } });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 2; p.name = 'k1895_' + kind;
  p.onBeforeRender = (r, sc, cam) => { r.getDrawingBufferSize(_sz); m.uniforms.uPx.value = _sz.y * 0.5 * cam.projectionMatrix.elements[5]; };
  world.scene.add(p);
  return { p, u: m.uniforms, v: K.v };
}
// 支度の時に一度（途中で材質を焼かない）
export function kisetsuBuild(world) {
  const d = world.def, k = d && d.kisetsu; if (!k) return;
  const set = world._kisetsu = { day: k === 'hotaru' ? null : make(world, k), night: null };
  if (k === 'hotaru' || (k === 'wakaba' && (d.kisetsuM === 5 || d.kisetsuM === 6))) set.night = make(world, 'hotaru');
}
// 光と空の色を季節へ寄せる（見通しの距離・日の向き・影は変えない。光を決める時に一度だけ。雨・夜はそのまま）
const TINT = {   //  日 割合  空と霞 割合  天頂 割合  照り返し 割合  日の強さ 雲の下限
  sakura: [0xffeede, 0.3, 0xe3e2e8, 0.22, 0x86b4e0, 0.2, 0xf0e6ea, 0.2, 1, 0],
  aki: [0xffcf94, 0.3, 0xdcc4a2, 0.16, 0x7f9ab4, 0.1, 0xe2d0b4, 0.16, 1, 0],
  momiji: [0xffb566, 0.5, 0xe2b184, 0.3, 0x8a97ac, 0.2, 0xe4c39e, 0.3, 1, 0],
  yuki: [0xd8e4ff, 0.6, 0xc2ccd6, 0.45, 0x8d9cab, 0.45, 0xc9d8ec, 0.45, 0.88, 0.62],
};
export function kisetsuLook(def, key, L) {
  const T = def && !def.snow && key !== 'night' && key !== 'storm' && TINT[def.kisetsu]; if (!T) return L;
  const c = new THREE.Color();
  L.sun.lerp(c.setHex(T[0]), T[1]); c.setHex(T[2]); L.sky.lerp(c, T[3]); L.fog.lerp(c, T[3]);
  L.top.lerp(c.setHex(T[4]), T[5]); L.hemiSky.lerp(c.setHex(T[6]), T[7]); L.sunI *= T[8]; if (T[9] && L.cover < T[9]) L.cover = T[9];
  return L;
}
const LIT = { day: 1, morning: 0.95, after: 0.85, dusk: 0.62, storm: 0.6, night: 0.2 };
export function kisetsuTick(world, dt, wind, rain) {
  const K = world._kisetsu; if (!K) return;
  const night = world.timeKey === 'night', dry = rain <= 0.35;   // 小雨の間も花と葉は舞う（本降りの間は出さない）
  for (let i = 0; i < 2; i++) {
    const o = i ? K.night : K.day; if (!o) continue;
    const on = o.p.visible = i ? night && dry : dry && !(world.def.snow && world.def.kisetsu === 'yuki'); if (!on) continue;   // 雪の戦は戦が自分で降らせる
    const M = o.u.uMove.value, w = i ? 0.05 : 0.55 + wind.gust * 0.75;
    M.x = (M.x + wind.dirX * w * dt) % 4800; M.z = (M.z + wind.dirZ * w * dt) % 4800; M.y -= o.v * dt; M.w += dt;
    if (!i) { const L = LIT[world.timeKey] ?? 0.9; o.u.uLit.value += (L - o.u.uLit.value) * Math.min(1, dt); }
  }
}
