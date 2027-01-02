import { madoGuard, madoTarget } from './yagura_mado.js';
import { renewGunPowder } from './weapon_reality.js';
import { K1819, k1819Seen, k1819Note, k1819Slot } from './k1819_cap.js';
import { horseGunshot } from './horse_reality.js';
import { gunMisfireChance } from './weather_gameplay.js';
const K1221YA = typeof location === 'undefined' || !/[?&]k1221ya=0(&|$)/.test(location.search);
// Army の手法：鉄砲と弓（撃つ・込め直し・硝煙・矢の飛び・狭間・射界）
// （units.js から分けた。中身は元のまま。外の係は今までどおり units.js から import してよい）
import { RIDE, arrowGeometry, MAT, EMBER_GEO, EMBER_MAT, arrowStub } from './units_model.js';
import { armorFrame } from './armor_wear.js';
import { YUMI } from './yumi.js';
import { rainVolley, updateRain, prepareRain, disposeRain } from './arrow_rain.js';
import { distToSeg, segHit } from './units.js';
import * as THREE from 'three';
const F72ACT = typeof location !== 'undefined' && /[?&]f72act=1(&|$)/.test(location.search);
// 12/27 F72：shotBlocked の下ごしらえ（コマに一度・側ごと）。区画（seg）のある物を元の順のまま並べ、囲みを _b に持つ。区画がコマの中で差し替わった物は _g で気付いて元の調べへ回す
function f72SegList(army, team) {
  const C = army._f72seg || (army._f72seg = { f: -1, src: null, n: -1, t: new Map() });
  if (C.f !== army.frameNo || C.src !== army.structs || C.n !== army.structs.length) { C.f = army.frameNo; C.src = army.structs; C.n = army.structs.length; for (const L of C.t.values()) L.ok = false; }
  let L = C.t.get(team);
  if (!L) { L = []; L._b = []; L._g = []; C.t.set(team, L); }
  if (!L.ok) {
    L.ok = true; L.length = 0; L._b.length = 0; L._g.length = 0;
    for (let i = 0, S = army.structs; i < S.length; i++) { const s = S[i]; const g = s.seg; if (!g || s.team !== team) continue;
      L._b.push(g[0] < g[2] ? g[0] : g[2], g[0] < g[2] ? g[2] : g[0], g[1] < g[3] ? g[1] : g[3], g[1] < g[3] ? g[3] : g[1]); L._g.push(g); L.push(s); }
  }
  return L;
}
import { WIND_STATE } from './world.js';
import { EffectLayers } from './effect_layers.js';
import { S as SET } from './settings.js';
// 12/05 F17（重ね塗り）：硝煙の板の濃さの上限（絵の濃さ 1 のとき）が 1/510 に届かない板は頂点の段で畳み、画素も 1/510 未満は混ぜる前に捨てる（8 ビットの画面で一段も動かない値）。?f17od=0 で前
const F17OD = !/[?&]f17od=0/.test(globalThis.location?.search || '');
const K1756C2 = !/[?&]k1756c2=0(&|$)/.test(globalThis.location?.search || '');   // 12/28 K1756 C2（文句表 1-2-5 白い煙の板 18 戦・岐阜 0 分「白い四角い板が画面の半分」）：画面に大きく写る筒先の煙を薄める（既定切）
const TP1215 = !(typeof location !== 'undefined' && /[?&]teppo1215=0\b/.test(location.search));   // 12/15 鉄砲の飛距離（docs/teppo_real_1215.md）。?teppo1215=0 で前
import { projectileCover, projectileGroundHeight, PLAYER_FENCE_REACH, ownFenceReach } from './projectile_cover.js';
import { impactSound } from './k621_p1.js';
import { lethalBulletPath, lethalNearMiss, lethalAimShake } from './lethal.js';
import { missileNear } from './missile.js';
import { onF44Exit } from './f44_leak.js';
import { uttaRail, uttaHidden } from './k1889_utta.js';
const K808R = !/[?&]k808=0/.test(globalThis.location?.search || '');   // 12/08 動く的への散り
const LOOK26 = !(typeof location !== 'undefined' && /[?&]k26look=0/.test(location.search));

// これより遠い（カメラから）撃ち手の矢弾は、当たりの計算を間引く（要件51 飛び道具：遠くは全部を毎コマの物理にしない）
const FAR_SHOT = 110;
// 順番を保って一枠を戻す。取り除いた物だけの配列は作らない。
function removeAt(list, at) {
  for (let i = at + 1; i < list.length; i++) list[i - 1] = list[i];
  list.length--;
}

const gunMuzzle = new THREE.Vector3();
const arrowWorldRotation = new THREE.Quaternion();
const arrowParentScale = new THREE.Vector3();
const arrowAxisScale = new THREE.Vector3();
const arrowAxisMatrix = new THREE.Matrix4();
const _gDir = new THREE.Vector3();
// 胴の縦横の倍率と、斜めに刺さる矢の軸は一致しない。
// 親の変換と矢の向きから、単位長の三軸だけを測る。親子の行列を二度更新・分解しない。
function fitPinnedArrow(a, parentReady = false) {
  const m = a.mesh, s = a.pinScale;
  if (!m.parent) return;   // 刺さった体が外された直後（11/6 山崎で落ちた）
  if (!parentReady) m.parent.updateWorldMatrix(true, false);
  arrowAxisMatrix.makeRotationFromQuaternion(m.quaternion).premultiply(m.parent.matrixWorld);
  arrowAxisScale.setFromMatrixScale(arrowAxisMatrix);
  if (arrowAxisMatrix.determinant() < 0) arrowAxisScale.x = -arrowAxisScale.x;
  if (Math.abs(arrowAxisScale.x) > 1e-8) m.scale.x = s.x / arrowAxisScale.x;
  if (arrowAxisScale.y > 1e-8) m.scale.y = s.y / arrowAxisScale.y;
  if (arrowAxisScale.z > 1e-8) m.scale.z = s.z / arrowAxisScale.z;
}
// 刺さった矢は、どの戦でも胴・骨・馬の倍率を受け継がず実寸を保つ（稲生などで腰から何十メートルの棒が伸びた。kaito 10/22）。
// 戦の定義で false を書いた時だけ、古い付け方に戻す。
const OCHI = typeof location === 'undefined' || !/[?&]k1228ochi=0(&|$)/.test(location.search);
// 12/28 あいみ（桶狭間）「矢が浮いてたりする、地に投げ出されてるはず」「矢の刺さり方が不自然だからリアルに」：矢は体の枠に付き、鏃の所も具足の表を見ずに決めていたので、
//   屈む・振る体から離れ、鏃が体に届かないまま宙に残った。鏃を具足の表から五 cm ほど入れて背骨（胸）か腰の骨へ付け、体と一緒に動かす。
//   骨の無い遠い兵の矢と、刺さって時の経った矢は、足元へ落として地の傾きに寝かせる。?k1228ochi=0 で前
const _ax0 = new THREE.Vector3(), _ax1 = new THREE.Vector3(), _axP = new THREE.Vector3(), _aDir = new THREE.Vector3();
function boneOf(u, a) {
  const h = u.human, B = h && h.bones;
  if (!B || !B.Hips || !B.Neck || h.far || u.vat?.on || h.model && !h.model.visible) return null;
  B.Hips.getWorldPosition(_ax0); B.Neck.getWorldPosition(_ax1);
  _aDir.copy(a.vel).normalize();
  // 当たった高さの体の芯（腰〜首の間）
  const t = Math.max(0.12, Math.min(0.9, (a.pos.y - _ax0.y) / Math.max(0.1, _ax1.y - _ax0.y)));
  _axP.lerpVectors(_ax0, _ax1, t);
  // 芯から矢の通り道までの横のずれは 9cm まで（脇や袖の外の宙に立てない）
  const px = a.pos.x - _axP.x, py = a.pos.y - _axP.y, pz = a.pos.z - _axP.z, k = px * _aDir.x + py * _aDir.y + pz * _aDir.z;
  let ox = px - _aDir.x * k, oy = py - _aDir.y * k, oz = pz - _aDir.z * k; const o = Math.hypot(ox, oy, oz), m = o > 0.09 ? 0.09 / o : 1;
  const r = 0.17 * Math.sqrt(1 - Math.min(0.09, o) ** 2 / 0.0289) - 0.05;
  a.pos.set(_axP.x + ox * m - _aDir.x * r, _axP.y + oy * m - _aDir.y * r, _axP.z + oz * m - _aDir.z * r);
  a.mesh.position.copy(a.pos); a.mesh.lookAt(a.pos.x + _aDir.x, a.pos.y + _aDir.y, a.pos.z + _aDir.z); a.mesh.updateMatrixWorld(true);
  return t > 0.5 ? B.Spine2 || B.Spine1 || B.Hips : B.Spine || B.Hips;
}
function dropArrow(a, L = 1) {
  a.glanced = true; a.bone = false; a.life = 4;
  a.vel.set(-a.vel.x / L * 0.9 + (Math.random() - 0.5) * 0.8, 0.4, -a.vel.z / L * 0.9 + (Math.random() - 0.5) * 0.8);
}
const pinLife = (d) => d.lifeSizePinnedArrows !== false && d.keepPinnedArrowSize !== false;
// 塀・柵の名の見分け。正規表現の字を回りの中に書くと、通るたびに新しい物を作る（10/31 三木：鉄砲の索敵で毎秒数十 MB の屑。iPhone の落ちの元の一つ）
const RX_FENCE = /柵/, RX_WALL = /塀|壁|門|石垣|櫓/;
const pinAxis = (d) => d.pinnedArrowAxisScale !== false;
const arrowMatrixWorld = THREE.Object3D.prototype.updateMatrixWorld;
// 刺さった矢の「木・塀・部屋がまだあるか」を毎コマ一本ずつ調べる。桶狭間は木の箱が約1.4万・天王寺は塀が約400あり、
//   矢ごとの includes の総なめが熱の元だった（crash_1108）。配列ごとに Set で引く（数・頭・尻が変われば作り直す）
let listSets = new WeakMap();
onF44Exit(() => { listSets = new WeakMap(); });   // 12/19 F44（?f44leak=1 の時だけ呼ばれる）：鍵の配列が戦をまたいで生きると、値の Set（木の箱の {m: InstancedMesh}）→影の閉包→地→前の戦が描く頁で残った（天王寺）。作り直すだけ（次の矢で引き直す・答えは同じ）
const inList = (arr, s) => { if (!arr) return false; let e = listSets.get(arr); const n = arr.length; if (!e || e.n !== n || e.a !== arr[0] || e.z !== arr[n - 1]) listSets.set(arr, e = { n, a: arr[0], z: arr[n - 1], set: new Set(arr) }); return e.set.has(s); };
// 親から子へ行列を更新する途中なら、親の最新の倍率をそのまま使える。
// 描く直前の体格変更にも追従し、矢ごとの祖先の再計算と全矢の再走査を省く。
function pinnedArrowMatrixWorld(force) {
  const a = this.userData.pinnedArrow;
  if (a?.stuck && a.parent === this.parent && a.parent) fitPinnedArrow(a, true);
  arrowMatrixWorld.call(this, force);
}
// 膝つき・身を伏せる姿も、現在の体格に合わせて矢弾の的を下げる。
function targetTop(u, time) {
  const h = u.bodyHeight || 1.72 * (u.mesh?.scale.y || 1);
  if (u.mounted) return u.pos.y + RIDE.y + h;
  const low = u.downed || u.pinT > time ? 0.3 : u.duckT > time ? 0.55 : 1 - Math.min(1, u.idl?.sit || 0) * 0.42;
  return u.pos.y + h * low;
}

// 飛ぶ矢ごとのコールバックと線分の計算を使い回す。人数・矢数・当たり判定の範囲は保つ。
function arrowHitCandidate(o, c) {
  if (!o.alive || o.gone || o.isStruct || o === c.owner) return;
  const q = Math.max(0, Math.min(1, ((o.pos.x - c.x) * c.vx + (o.pos.z - c.z) * c.vz) / c.l2));
  if (q >= c.hq) return;
  const cx = c.x + c.vx * q, cz = c.z + c.vz * q, cy = c.y + c.vy * q;
  const rr = o.mounted ? 0.6 : o.bodyRadius || 0.3;
  const dx = o.pos.x - cx, dz = o.pos.z - cz;
  // 的の筒から外れた候補には、平方根と姿勢の計算をしない。
  if (dx * dx + dz * dz < rr * rr && cy > o.pos.y + 0.05 && cy < targetTop(o, c.time)) {
    c.hit = o; c.hq = q; c.hy = cy;
  }
}

// Army の手法（units.js の class Army に足す）
// 画質「低」の煙：粒ごとの Sprite（一粒一回の描き）をやめ、カメラに向く板を一つの束で描く
// 12/01 K738：煙の粒の様子は始めから全部の欄を数で持つ形にする（{ sp } に後から二十余りの欄を足す形をやめ、どの粒も同じ形に）
class SmokeState {
  constructor(sp) {
    this.sp = sp;
    this.x = 0.5; this.y = 0.5; this.z = 0.5; this.px = 0.5; this.py = 0.5; this.pz = 0.5;
    this.vx = 0.5; this.vy = 0.5; this.vz = 0.5; this.t = 0.5; this.life = 0.5; this.spin = 0.5;
    this.s0 = 0.5; this.s1 = 0.5; this.scale0 = 0.5; this.scale1 = 0.5; this.alpha0 = 0.5; this.alpha1 = 0.5; this.turn0 = 0.5; this.turn1 = 0.5;
  }
}
class SmokeP {
  constructor() { this.isSmokeP = true; this.position = new THREE.Vector3(); this.s = 1; this.scale = { setScalar: (v) => { this.s = v; } }; this.material = { opacity: 0, rotation: 0, color: new THREE.Color() }; }
}
const SMOKE_TEX = { t: null };
const SMOKE_CAP = 140;   // 高の煙の上限（10/28 260→140）（army.smokes の cap）まで一つの束に入る
function smokeBatchOf(army) {
  return particleBatchOf(army, 'smokeBatch', army.smokeTex, SMOKE_CAP, false, true);
}
// 筒先の火も同じ板の作りを使う。加算の火は重ね順に依らず、並べ替えも要らない。
function flashBatchOf(army) {
  return particleBatchOf(army, 'flashBatch', army.flashTex, 512, true);
}
// atlas：煙の絵は 2×2 の四つの塊（tools/gun_smoke_tex.py）。回りの値の十の位で塊を選ぶ（並べ替えても粒ごとに同じ塊）
function particleBatchOf(army, key, texture, cap, additive, atlas = false) {
  if (army[key]) return army[key];
  const base = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3), aS = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3), aC = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
  for (const a of [aP, aS, aC]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aP', aP); g.setAttribute('aS', aS); g.setAttribute('aC', aC);
  g.instanceCount = 0;
  // 12/05 F17（重ね塗り）：硝煙の絵（gun_smoke.png・四こま）は、どのこまも外側の六割余りが濃さ 6/255 未満（濃さの1.7乗で 1/510 未満＝必ず捨てる画素）。
  //   板を、こまの中の濃い所の囲み（＋遠くで絵がぼやける分の余白）まで縮めて塗る。囲みの外は前も捨てていた画素だけなので画は同じ。?f17smk=0 で前
  const shrink = atlas && F17OD && texture === SMOKE_TEX.t && !/[?&]f17smk=0/.test(globalThis.location?.search || '');
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: texture }, uLinger: { value: 1 }, uVpH: { value: 1080 } }]),
    transparent: true, depthWrite: false, fog: true,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    // 11/19 岐阜城の写真：近くの硝煙が灰色の石の塊に見えた→煙は縁を薄く（濃さの1.7乗）・色を明るく・カメラの六m内では薄れて消える
    vertexShader: `attribute vec3 aP; attribute vec3 aS; attribute vec3 aC; varying vec2 vUv; varying vec4 vCol;${atlas && K1756C2 ? ' varying float vBig;' : ''}${atlas && F17OD ? ' uniform float uLinger;' : ''}${shrink ? ' uniform float uVpH;' : ''}
#include <fog_pars_vertex>
void main(){ vUv = uv; vCol = vec4(aC, aS.z); float rot = aS.y;
${atlas ? `  float v = floor((rot + 5.0) / 10.0); rot -= v * 10.0; vUv = (uv + vec2(mod(v, 2.0), floor(v / 2.0))) * 0.5;` : ''}
  vec4 mvPosition = modelViewMatrix * vec4(aP, 1.0); float c = cos(rot), s = sin(rot); vec2 q = position.xy * aS.x;
${shrink ? `  // F17：こまごとの濃い所の囲み（こまの中の 0〜1）。遠くの板ほど絵が粗い段（mip）で読まれてぼやけるので、その分だけ余白を足す
  vec4 bb = v < 0.5 ? vec4(0.1406, 0.25, 0.8516, 0.7266) : v < 1.5 ? vec4(0.2109, 0.1406, 0.7969, 0.7969) : v < 2.5 ? vec4(0.1406, 0.2734, 0.8359, 0.8047) : vec4(0.2422, 0.1562, 0.6953, 0.8516);
  float spx = aS.x * projectionMatrix[1][1] * 0.5 * uVpH / max(-mvPosition.z, 0.01);
  float mg = (exp2(max(0.0, log2(128.0 / max(spx, 0.001))) + 1.0) + 1.0) / 128.0;
  bb = clamp(bb + vec4(-mg, -mg, mg, mg), 0.0, 1.0);
  vec2 uvN = bb.xy + uv * (bb.zw - bb.xy);
  vUv = (uvN + vec2(mod(v, 2.0), floor(v / 2.0))) * 0.5;
  q = (uvN - 0.5) * aS.x;` : ''}
  mvPosition.xy += vec2(c * q.x - s * q.y, s * q.x + c * q.y);
${atlas ? `  vCol.a *= smoothstep(1.2, 6.0, -mvPosition.z);` : ''}
${atlas && K1756C2 ? `  // K1756 C2：岐阜で煙の中へ寄ると、六m より先の七m 半の板が一枚で画面の半分を覆った（古い名残は下で√濃さへ持ち上がる）。
  //   板の見かけの幅（幅÷距離）0.5→1.5 で、持ち上げの後の濃さを三割まで薄める（粒の濃さ＝狙いの散り・見通しは変えない）
  vBig = 1.0 - 0.7 * smoothstep(0.5, 1.5, aS.x / max(-mvPosition.z, 1.0));` : ''}
  gl_Position = projectionMatrix * mvPosition;
${atlas && F17OD ? `  if (mix(vCol.a, sqrt(max(vCol.a, 0.0)) * 0.8, uLinger) < 0.00196) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);   // F17：見えない板は塗らない` : ''}
#include <fog_vertex>
}`,
    // 11/19 K365 k365-cloud-33（司令塔・cloud-10：関ヶ原で撃ち合いの最中に硝煙が写らない）：画面の煙は十五秒ほど前の一斉射の名残で、濃さ0.1〜0.3まで薄れ、
    //   縁を薄くする1.7乗と朝の淡い空気に溶けて見えなかった（同じ一コマで煙あり／なしの差が画素平均0.14）。描く時だけ薄れた名残を持ち上げる（√濃さ×0.8：
    //   0.15→0.31・0.3→0.44・出たての0.6→0.62 はほぼそのまま）。粒の濃さ（狙いの散り・見通しの計算が使う）は変えない
    fragmentShader: `uniform sampler2D map; uniform float uLinger; varying vec2 vUv; varying vec4 vCol;${atlas && K1756C2 ? ' varying float vBig;' : ''}
#include <fog_pars_fragment>
void main(){ vec4 t = texture2D(map, vUv); ${atlas ? 'gl_FragColor = vec4(vCol.rgb * mix(t.rgb, vec3(1.0), 0.3), pow(t.a, 1.7) * mix(vCol.a, sqrt(vCol.a) * 0.8, uLinger)' + (K1756C2 ? ' * vBig' : '') + ');' + (F17OD ? ' if (gl_FragColor.a < 0.00196) discard;' : '') : 'gl_FragColor = vec4(vCol.rgb * t.rgb, t.a * vCol.a);'}
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.name = key;
  const list = [], keys = [], ord = [];
  const farFirst = (a, b) => keys[b] - keys[a];
  const layers = new EffectLayers();
  mesh.onBeforeRender = (r, sc, cam) => {
    if (shrink) mat.uniforms.uVpH.value = r.getContext().drawingBufferHeight;
    const n = Math.min(list.length, cap), ce = cam.matrixWorld.elements;
    // 遠い粒から重ねる（束の中は並べ替えが利かないので、ここで並べる）
    if (!additive) {
      for (let i = 0; i < n; i++) { const p = list[i].position, dx = p.x - ce[12], dy = p.y - ce[13], dz = p.z - ce[14]; keys[i] = dx * dx + dy * dy + dz * dz; ord[i] = i; }
      ord.length = n; ord.sort(farFirst);
    }
    const P = aP.array, S = aS.array, C = aC.array;
    layers.reset();
    for (let k = 0; k < n; k++) {
      const sp = list[additive ? k : ord[k]], m = sp.material;
      const before = layers.count;
      let at = additive ? k : layers.slot(sp.position.x, sp.position.z, keys[ord[k]]);
      let j = at * 3;
      if (at < before) {
        if (layers.merge(P, S, j, sp.position.x, sp.position.y, sp.position.z, sp.s)) {
          S[j + 2] = Math.min(0.75, 1 - (1 - S[j + 2]) * (1 - m.opacity));
          continue;
        }
        at = layers.count++; j = at * 3;
      }
      P[j] = sp.position.x; P[j + 1] = sp.position.y; P[j + 2] = sp.position.z;
      S[j] = sp.s; S[j + 1] = m.rotation; S[j + 2] = m.opacity;
      C[j] = m.color.r; C[j + 1] = m.color.g; C[j + 2] = m.color.b;
    }
    mesh.userData.effectLayers = layers;
    g.instanceCount = additive ? n : layers.count; aP.needsUpdate = aS.needsUpdate = aC.needsUpdate = true;
  };
  army.scene.add(mesh);
  return (army[key] = { mesh, list, cap });
}

export const ArmyRanged = {

  // 初弾でまとめて作らず、開戦前に弾と命中結果の入れ物を支度する。
  prepareBullets() {
    if (this.bullets) return;
    this.bullets = Array.from({ length: 256 }, () => {
      const rec = { res: null }, incoming = { x: 0, z: 0 };
      return { live: false, result: { u: null, t: null, victim: null, res: null, armor: false, blocked: false }, opts: { kind: 'gun', d: 0, y: 0, incoming, out: rec } };
    });
  },

  // ---------------- 鉄砲 ----------------
  // 引き金を落とす直前：火皿の口薬が燃え、小さな煙が上がる
  panFlash(u, near) {
    if (!near || gunMisfireChance(this.world, this.rain, u) >= 1) return;
    const fx = Math.sin(u.heading), fz = Math.cos(u.heading), rx = Math.cos(u.heading), rz = -Math.sin(u.heading);
    const x = u.pos.x + fx * 0.35 + rx * 0.14, y = u.pos.y + (u.mounted ? RIDE.y : 0) + 1.5, z = u.pos.z + fz * 0.35 + rz * 0.14;
    this.spark(x, y, z, 3);
    this.flash(x, y, z, 0.38);
    this.smoke(x, y, z, 0, 0, 0.35);
    this.play('hizara', u.pos, 0.8);
  },
  // 号令待ちの鉄砲組（holdFire）も、味方側は五十五歩の内へ敵が寄れば引き付けて撃つ（史実の「引き付けて放て」。11/8 kaito 樫井「味方の鉄砲があまり撃たない」）
  gunHold(g, u, t) {
    if (!g.holdFire) return false;
    if (!t || t.isStruct || u.team !== (this.playerUnit ? this.playerUnit.team : 0)) return true;
    return Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z) > 55;
  },
  // 撃った数・当てた数・倒した数の数え（確かめ用。docs/teppo_1108.md）。dg は構えの判断ごとの「撃てなかった訳」
  gStat(u) {
    const gs = this.gunStats || (this.gunStats = [0, 1].map(() => ({ shots: 0, hits: 0, kills: 0, dg: { n: 0, cd: 0, hold: 0, nofire: 0, wb: 0, ally: 0, notReady: 0 } })));
    if (typeof window !== 'undefined') window.__gunStats = gs;
    return gs[u.team ? 1 : 0];
  },
  // 放つ。当たるかは弾の散り（遠いほど広がる）と的の大きさ、柵・塀の陰で決まる。雨では火縄が湿って撃てないことが多い
  fireGun(u, t, launch = null, aim = null) {
    this.lastGun = { u, reason: 'invalid' };
    if (!u.alive || u.gone || !t || t.isStruct || t.alive === false || t.gone || t.noTarget && !(this.duel && this.duel.foe === t) && !(t.aimOk && u.isPlayer)) return false;   // aimOk：本人だけが狙える控えの兵（設楽原 K560）
    if (u._interiorGuard) { const m = madoTarget(this, u, t); if (!m) { this.lastGun.reason = 'mado'; return false; } if (m !== t) { t = m; aim = null; } }   // K1756-118：櫓の中の射手は窓から見える相手へ（yagura_mado.js）
    if (t.gunSpare && !u.isPlayer) return false;   // 12/26 設楽原の持ち主：筋書きが「本人が先に討つまで兵の鉄砲は撃たない」とした的（gunSpare。立てる戦だけ・他の戦は前のまま）
    const targetPos = aim || t.pos;
    if (t.team === u.team && !(u.isPlayer && t.mounted && t.horse && !t.isPlayer && !t.invuln) || (u.mounted && !u.isPlayer) || Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z) > (TP1215 ? 220 : u.isPlayer ? 110 : 100)) return false;   // 12/15 kaito「鉄砲の飛距離を増やして」：本人も兵も二百二十m まで放てる（当たりは遠いほど散りで減る）   // 12/04 K552：本人の照準は百十歩まで合うのに、百歩の外は撃てなかった
    if (!u.isPlayer) {
      if (u.gunAmmo === undefined) u.gunAmmo = 60;   // K645③（kaito「鉄砲隊はずっと撃ち続けてほしい」）：兵の弾は二十→六十（込め二十秒で二十発は七分で尽き、長い戦の後半に鉄砲が黙った）
      if (u.gunAmmo <= 0) return false;
      // 筒先までの道を確かめてから弾を使う。
    }
    const fx = Math.sin(u.heading), fz = Math.cos(u.heading), rx = Math.cos(u.heading), rz = -Math.sin(u.heading);
    let my = u.pos.y + (u.mounted ? RIDE.y : 0) + 1.46 * (u.mesh?.scale.y || 1);
    const muzzle = u.naka ? .3 : 1.3;
    let mx = u.pos.x + fx * muzzle + rx * 0.1, mz = u.pos.z + fz * muzzle + rz * 0.1;
    if (u.wpn?.parent) { u.wpn.updateWorldMatrix(true, false); gunMuzzle.set(0, 0.034, 1.02).applyMatrix4(u.wpn.matrixWorld); mx = gunMuzzle.x; my = gunMuzzle.y; mz = gunMuzzle.z; }
    // 筒先が壁の向こうへ出ても、体から筒先までに壁があれば撃ち抜けない。
    //   11/18 cloud-31：狭間に付いた者は筒を穴から出して撃つ（体から筒先の線が自分の塀を横切るのは当たり前。長島の城の鉄砲が撃たずに込め直していた）
    // 12/04 K361⑥（kaito「櫓の上から外を見て鉄砲で狙い撃ちでき」・k365-cloud-15）：本人が櫓の上の部屋にいる時は、体から筒先の線が櫓の窓の板を横切るのは当たり前
    //   （狭間と同じく窓から筒を出して撃つ）。天王寺砦の物見櫓の上で、20m 先の門徒へ向いて放つと『筒先が塞がっている』で撃てなかった
    const mado = madoGuard(u);   // 窓は madoTarget が確かめ済み
    if (!mado && !(this.atLoop && this.atLoop(u)) && !(u.isPlayer && (u._towerTop || u.deckHull && uttaRail(u.deckHull, mx, mz))) && projectileCover(this, u.pos.x, my, u.pos.z, mx, my, mz, u).q <= 1) { this.lastGun.reason = 'muzzle'; return false; }
    if (!u.isPlayer) u.gunAmmo--;
    this.gStat(u).shots++;
    if (Math.random() < gunMisfireChance(this.world, this.rain, u)) { this.lastGun.reason = 'wet'; this.play('click', u.pos, 1); if (this.hooks.onGunMisfire) this.hooks.onGunMisfire(u); return false; }
    const near = !u.offscreen && u.camD < 90;
    // 筒先の火は距離で膨らませない（140m まで描く）
    if (!u.offscreen && u.camD < 140) this.flash(mx, my, mz, 1);
    if (near) this.spark(mx + fx * 0.15, my, mz + fz * 0.15, 6, fx, fz);
    // 遠い撃ち手の硝煙は大きく（どこから撃ったかが煙で分かるように）
    this.smoke(mx, my, mz, fx, fz, u.camD > 50 ? 1.35 : 1);
    // 距離のこもりと遅れは、戦の音の経路で一度だけ付ける
    // 本人の一発は必ず鳴らす（周りの鉄砲の間引きに入れない。11/7 kaito 鴫野「撃っても音が何も聞こえない」）
    this.play(u.isPlayer ? 'playerGun' : u.group?.gunReportSound || 'gun', u.pos, 1.6);
    // 11/13 kaito「戦の中にいるように・振動」：近くの銃声は弱い一打（18m 内・自分の鉄砲は player_ranged の 'gun'）。携帯の haptic が無ければ何もしない
    if (!u.isPlayer && typeof window !== 'undefined') { const g = window.__game, me = g?.battle?.player?.u; if (g?.haptic && me) { const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (d < 18 && !(this._hgT > this.time)) { this._hgT = this.time + 0.12; g.haptic('gunNear', 1 - d / 18); } } }
    u.gunShotAt = this.time;
    u.fireT = 0.45;
    // 設楽原の帯状の硝煙も、実際に火を吹いた筒先から出す。数値だけを使い回す。
    if (this.world.def.id === 'shitaragahara' && SET.quality === 'high') {
      u.shMuzzleX = mx; u.shMuzzleY = my; u.shMuzzleZ = mz; u.shMuzzleHeading = u.heading;
    }
    horseGunshot(this, u.pos, u.team);
    // 12/4 youken A7・motion_aaa 26・28「LookAt＝鉄砲の音の方を見る・近くは頻繁・遠くは無し」クラウドし：前は斬り合っていない兵の首は
    //   籤の見回しだけで、すぐ横で鉄砲が鳴っても誰も振り向かなかった。カメラの近く（40m 内）で鳴った一発だけ、16m 内の斬り合っていない兵の
    //   四割ほどが、目→首→胸の順（lookAround）で音の方へ振り向く（一人四秒に一度まで・遠くの兵は調べない）。?k26look=0 で前
    if (LOOK26 && !u.offscreen && u.camD < 40 && !(this._k26T > this.time)) {
      this._k26T = this.time + 0.08;
      const sx = u.pos.x, sz = u.pos.z;
      this.forNear(sx, sz, 16, (o) => {
        if (o === u || !o.alive || o.isPlayer || o.mounted || o.fleeing || o.atk || o.swing || o.hit || o.downed || o.evLookCd > this.time || Math.random() >= 0.4) return;
        if (o.target && o.target.alive && o.target.pos && this.distTo(o, o.target) < 3) return;
        o.evLookX = sx; o.evLookZ = sz; o.evLookLeft = 0.9 + Math.random() * 0.6; o.evLookCd = this.time + 4;
      });
    }
    this.lastGun = null;
    const d = Math.hypot(targetPos.x - u.pos.x, targetPos.z - u.pos.z);
    // 高い所からは狙いやすく、低い所からは狙いにくい（見下ろす・見上げる）。有効射程も高さぶん伸び縮みする
    const elev = u.pos.y - targetPos.y;
    // 弾の散り（標準偏差 m）と、的の半分の幅・高さ（立った人・馬上の人）
    let sig = (0.22 + d * 0.017) * 0.85 * (elev > 0 ? Math.max(0.75, 1 - Math.min(elev, 14) * 0.018) : 1 + Math.min(-elev, 14) * 0.025);
    // 有効射程はおよそ50m、届くのは100mほど（史実の目安）。50mを越えた分だけ、さらに弾が散る（高い所はこの境が少し遠くなる）
    const over = Math.max(0, d - (50 + Math.max(-12, Math.min(18, elev * 1.3))));
    if (over > 0) sig *= 1 + over / 50 * 1.5;
    // 11/19 kaito「自分が鉄砲を撃っても、射撃の精度が低い」：本人の照準で撃つ一発（launch）は兵の散りでなく、狙いの合った筒の散りにする。
    //   五十歩で〇・二m、一町（百歩）で〇・四七m ほど（止まった的なら五十歩で八割強、一町で四割強）。敵の鉄砲の散りは変えない
    if (launch && u.isPlayer) sig = (0.025 + d * 0.0012) * (elev > 0 ? Math.max(0.75, 1 - Math.min(elev, 14) * 0.018) : 1 + Math.min(-elev, 14) * 0.025) * (1 + over / 50 * 0.3);
    // 撃ち手の前に硝煙が溜まっていると的が見えにくく、弾が散る（凪の日の一斉射撃の後）
    if (this.smokes && this.smokes.length) {
      const mx2 = u.pos.x + (targetPos.x - u.pos.x) * Math.min(1, 6 / Math.max(6, d)), mz2 = u.pos.z + (targetPos.z - u.pos.z) * Math.min(1, 6 / Math.max(6, d));
      let dens = 0;
      for (const o of this.smokes) { const p = o.sp.position; if (Math.abs(p.x - mx2) < 5 && Math.abs(p.z - mz2) < 5) dens += o.sp.material.opacity; }
      sig *= 1 + Math.min(0.5, dens * 0.04);
    }
    // 動く撃ち手の照準は揺れる。本人も兵も同じ散りを使う。
    sig *= 1 + Math.min(2, Math.hypot(u.vel.x, u.vel.z) / 2);
    // 12/24 クラウドし（K718 摺上原「向かい風で伊達の射撃が乱れる」）：戦が隊に g.gunSpread を立てた時だけ、兵の弾の散りをその倍に（無ければ何もしない）
    if (!u.isPlayer && u.group?.gunSpread) sig *= u.group.gunSpread;
    // 12/08 kaito 12/04「鉄砲は全部当たらない：遠い・動く騎馬には外れが多く」：兵の鉄砲は、的が駆けるほど散る（駆ける騎馬＝秒八〜十m で散り二〜二・五倍・歩く兵は一割ほど）。本人の照準は変えない。?k808=0 で前
    if (!u.isPlayer && t.vel && K808R) sig *= 1 + Math.min(1.5, Math.hypot(t.vel.x, t.vel.z) / 6.5);
    // K639 ④（kaito 11/22「鉄砲が煙だけで当たらず敵が倒れない。軍勢がいるのだからもっと倒れる」）：兵の鉄砲は七十歩の内で散りを七割に（当たりが約一・五倍）。本人の照準の散りは変えない
    if (!u.isPlayer && d < 70) sig *= 0.7;
    // K708：筋書きが『この者を撃て』と決めた一発は狙い澄ます（弾は本当に飛び、柵・塀・人の体に当たれば止まる）
    const k708sure = !!u._k708Sure;
    if (k708sure) { u._k708Sure = false; sig = Math.min(sig, 0.06); }
    else if (!u.isPlayer && d < 100 && !K652T_OLD) sig *= 0.85;   // K652③：七十〜百m も兵の散りを少し細く（家の編の鉄砲は四分で当たり三〜九・外れが多かった。倒れるのは当たった弾だけ＝K644 の一発で倒す）
    if (launch && launch.snap && u.isPlayer && d <= 110) sig = Math.min(sig, 0.04);   // K434→12/04 K552・K559：狙えば遠くの敵（百十歩まで）でもほぼ必中   // K434：狙えば 30m 内はほぼ必中
    // K384（kaito 11/19「自分の鉄砲の精度が低い。もっと当たるように」）：狙いの吸い付いた一発は遠くても細く（七十五歩で横〇・一m 弱）、怖さの揺れも足さない
    else if (launch && launch.snap && u.isPlayer) sig = Math.min(sig, 0.04 + (d - 30) * 0.001) * (TP1215 ? 1 + Math.max(0, d - 110) / 12 : 1);   // 12/15：百十m の外の狙いは急に散る（百五十m で〇・七m・二百m で一・七m＝ほぼ当たらない）
    else if (u.isPlayer && this.lethal) sig *= lethalAimShake(this);   // 怖さで照準が少し揺れる（lethal.js）
    let sideBias = 0, heightBias = 0;
    if (launch && u.isPlayer) {
      // 筒先から照準の向きへ飛ぶ弾。遠いほど落ち、旗と同じ風下へ流れる。
      // 11/19 kaito「鉄砲の精度が低い」：照準の向き（launch）は rangedVelocity が肩越しの決まった筒先（u.aimFrom）から組む。
      //   ずれは同じ所から量る（筒の形の筒先から量ると、狙いが合っていても横へ〇・五〜一m 外れていた）
      const of = u.aimFrom && u.aimFrom.t === this.time ? u.aimFrom : null, ox = of ? of.x : mx, oz = of ? of.z : mz, oy = of ? of.y : my;
      const dx = t.pos.x - ox, dz = t.pos.z - oz, hd = Math.hypot(dx, dz) || 1;
      const along = (launch.x * dx + launch.z * dz) / hd;
      const flight = hd / Math.max(1, along), tt = flight * flight;
      // K384：狙いの吸い付いた一発（snap）は、撃ち手が風と弾の落ちを見込んで狙った物とする（遠い的で胸を狙うと足元の地面に落ちていた）
      const wk = launch.snap ? 0 : 1, wx = WIND_STATE.dirX * WIND_STATE.gust * 0.08 * wk, wz = WIND_STATE.dirZ * WIND_STATE.gust * 0.08 * wk;
      sideBias = ((launch.x * flight + wx * tt * 0.5 - dx) * dz - (launch.z * flight + wz * tt * 0.5 - dz) * dx) / hd;
      heightBias = oy + launch.y * flight - (t.pos.y + (t.mounted ? RIDE.y : 0) + 1.2);
    }
    // 弾の散りを一度だけ決め、その筋に最初に入る体で止める。誤射を扱う戦は味方にも当たる。
    const radius = Math.sqrt(-2 * Math.log(Math.max(1e-6, Math.random()))) * sig;
    const theta = Math.random() * Math.PI * 2;
    // K1756-118：筋書きは向きを変えたその場で撃たせるので、筒の形はまだ前の向きにあり、弾が横の壁の側から出る。窓の守りの弾は確かめた線から出す（火と煙は筒先のまま）
    if (mado) { mx = u.pos.x + fx * .3 + rx * .1; my = u.pos.y + 1.46; mz = u.pos.z + fz * .3 + rz * .1; }
    const dx = targetPos.x - mx, dz = targetPos.z - mz, hd = Math.hypot(dx, dz) || 1;
    const lateral = sideBias + radius * Math.cos(theta);
    const bx = targetPos.x + dz / hd * lateral, bz = targetPos.z - dx / hd * lateral;
    // 『雑兵物語』（K056）：騎馬を撃つ鉄砲足軽の十人に七人は、乗り手でなく的の大きい馬の胴を狙う（当たれば馬が倒れ乗り手が落ちる）
    const horseAim = t.mounted && !u.isPlayer && !t.isPlayer && u.id % 10 < 7 && !k708sure;   // K708：討つと決めた一発は乗り手を狙う
    const by = targetPos.y + (horseAim ? 0.45 : (t.mounted ? RIDE.y : 0) + 1.2) + heightBias + radius * Math.sin(theta);
    // 弾は見える筋を描かず、有限の入れ物で飛ばす。全員に同じ落下を通す。
    const ball = this.bullets.find(b => !b.live);
    if (!ball) return true; // 戦う兵の上限を越える追加射撃は描画も当たりも増やさない。
    const vy = by - my + (launch && !launch.snap ? 0 : 4.9 * (hd / 160) ** 2);
    const len = Math.hypot(bx - mx, vy, bz - mz) || 1;
    ball.live = true; ball.u = u; ball.t = t; ball.x = ball.ox = mx; ball.y = my; ball.z = ball.oz = mz;
    ball.vx = (bx - mx) / len * 160; ball.vy = vy / len * 160; ball.vz = (bz - mz) / len * 160;
    ball.distance = 0; ball.whiz = false; ball.acc = 0; ball.deck = (u.isPlayer && u.deckHull) || null;   // K1889
    // 12/04 K361⑥（k365-cloud-15）：櫓の上の部屋から撃つ本人の弾は、窓の板（櫓そのもの）に当たって止まっていた（天王寺砦の物見櫓・39m 先の門徒へ q=0.05 wood）。
    //   窓から筒を出して撃つ形にして、弾の出だしを一・六m 先（板の外）から始める
    if (u.isPlayer && u._towerTop) { const k = 1.6 / 160; ball.x += ball.vx * k; ball.y += ball.vy * k; ball.z += ball.vz * k; ball.ox = ball.x; ball.oz = ball.z; }
    // 要件51：カメラから遠い撃ち手の弾（本人を狙わない物）は、当たりの線を数コマまとめて引く（弾は描かないので見た目は同じ）
    ball.far = !u.isPlayer && !t.isPlayer && (u.camD ?? 0) > FAR_SHOT;
    ball.dmg = u.dmg * (u.group?.dmgMult ?? 1) * (0.85 + Math.random() * 0.3);
    // 11/8 critic60 稲葉山：画面に映らない撃ち手の弾は本人へ浅く当てる（どこから撃たれたか分からないまま倒さない）
    // 狙いと命中先は違うことがある。流れ弾も本人への軽減を保ち、兵への傷は弱めない。
    ball.playerDamageScale = (this.k89on ? uttaHidden(this.k89on, u) : u.offscreen || u.camD > 90) ? 0.35 : 1;   // K1889：撃った先を寄せて見せる間は、寄せる前の目で判じる
    // 11/17 クラウド k06：隊の本人への倍（g.dmgMultPlayer・槍だけ効いていた）を鉄砲の弾にも効かせる
    // 11/18 今福の持ち主：刃だけに効かせたい戦は g.dmgMultPlayerMelee を立てる（守兵の組の鉄砲が 0.55/0.19 で一発35になっていた）
    const pg = u.group; if (pg && pg.dmgMultPlayer != null && !pg.dmgMultPlayerMelee) ball.playerDamageScale *= pg.dmgMultPlayer / (pg.dmgMult || 1);
    // 12/05 クラウド k02 持ち主：刃は変えず、本人に当たる弾だけを戦が和らげる時は g.gunMultPlayer（無ければ何もしない）
    if (pg && pg.gunMultPlayer != null) ball.playerDamageScale *= pg.gunMultPlayer;
    this.lastGun = { u, t, flying: true };
    if (t.isPlayer && this.hooks.onGunAtPlayer) this.hooks.onGunAtPlayer(u);
    return true;
  },
  updateBullets(dt) {
    if (this._salvoQ?.length) this.stepSalvo();   // 筋書きの一斉射（scriptSalvo）の撃ち手を、ばらけた刻で放つ
    if (!this.bullets || this.aftermath) return;
    for (const b of this.bullets) {
      if (!b.live) continue;
      let remaining = dt;
      if (b.far) { b.acc += dt; if (b.acc < 0.08) continue; remaining = b.acc; b.acc = 0; }
      while (remaining > 0 && b.live) {
        const step = Math.min(remaining, b.far ? 0.16 : 0.05, ((TP1215 ? 240 : 100) - b.distance) / 160);   // 12/15：弾は二百四十m まで飛ぶ（秒百六十m・遠い的ほど着くまで遅れる）
        // 射程の端では丸め誤差で残りが極小になり、距離も残り時間も変わらず回り続けることがある。
        if (step <= 1e-10) { b.live = false; if (this.lethal) lethalBulletPath(this, b.ox, b.oz, b.x, b.z, b.u.team, null); if (this.missile) missileNear(this, b.x, b.z, b.u.team, 'gun', 3, b.u); if (b.u.onGunResult) { const r = b.result; r.u = b.u; r.victim = null; r.res = null; r.blocked = false; r.x = b.x; r.y = b.y; r.z = b.z; b.u.onGunResult(r); } break; }
        remaining -= step;
        const dx = b.vx * step, dz = b.vz * step, dy = b.vy * step - 4.9 * step * step;
        const cover = projectileCover(this, b.x, b.y, b.z, b.x + dx, b.y + dy, b.z + dz, b.u, b.t?.isPlayer ? PLAYER_FENCE_REACH : ownFenceReach(this, b.u));   // K743：本人を狙った弾は二十m 内の自分の柵を抜ける
        if (b.deck && cover.q <= 1 && uttaRail(b.deck, b.x + dx * cover.q, b.z + dz * cover.q)) cover.q = 2;   // K1889：自分の船べりは狭間から筒を出して撃つ（本人の一発だけ）
        let first = Math.min(1, cover.q), victim = null, hitY = 0;
        const l2 = dx * dx + dz * dz || 1;
        const candidates = this.bulletCandidates;
        candidates.length = 0;
        this.forNear(b.x + dx * 0.5, b.z + dz * 0.5,
          Math.hypot(dx, dz) * 0.5 + this.maxBodyRadius, collectBulletCandidate, candidates);
        // 並べ替えずに最初の体を選ぶ。同じ位置だけ、元の兵の並びの後ろを優先する。
        for (const o of candidates) {
          if (o === b.u || !o.alive || o.gone || o.isStruct) continue;
          if (b.deck && o.team === b.u.team && !o.mounted) continue;   // K1889：甲板の味方の肩の間を抜く（目の前の味方の背で弾が止まっていた）
          // 体の円へ入る点を求める。中心を通る点だけでは壁の直前の体を見落とす。
          const px = o.pos.x - b.x, pz = o.pos.z - b.z, q = (px * dx + pz * dz) / l2;
          const radius = o.mounted ? 0.6 : o.bodyRadius || 0.3;
          const lateral2 = Math.max(0, px * px + pz * pz - q * q * l2);
          if (lateral2 > radius * radius) continue;
          let entry = Math.max(0, q - Math.sqrt((radius * radius - lateral2) / l2));
          let exit = q + Math.sqrt((radius * radius - lateral2) / l2);
          const bottom = o.pos.y + 0.05, top = targetTop(o, this.time);
          if (Math.abs(dy) < 1e-10) { if (b.y < bottom || b.y > top) continue; }
          else {
            const qa = (bottom - b.y) / dy, qb = (top - b.y) / dy;
            entry = Math.max(entry, Math.min(qa, qb)); exit = Math.min(exit, Math.max(qa, qb));
          }
          if (exit < 0 || entry > exit || entry > first) continue;
          if (entry === first && victim && o.gridOrder < victim.gridOrder) continue;
          const y = b.y + dy * entry;
          victim = o; first = entry; hitY = y;
        }
        const P = this.playerUnit;
        if (!b.whiz && P?.alive && P.team !== b.u.team && victim !== P) {
          const q = Math.max(0, Math.min(first, ((P.pos.x - b.x) * dx + (P.pos.z - b.z) * dz) / l2));
          const dm = Math.hypot(b.x + dx * q - P.pos.x, b.y + dy * q - (targetTop(P, this.time) - 0.15), b.z + dz * q - P.pos.z);
          // 耳のそばを抜ける弾の唸りは四歩半の内まで（BV kaito 11/6「鉄砲の音をもっと」）
          if (dm < 4.5) { b.whiz = true; this.play('whiz', P.pos, 1.5 - dm * 0.25); }
        }
        if (victim || cover.q <= 1) {
          b.live = false;
          if (this.lethal) lethalBulletPath(this, b.ox, b.oz, b.x + dx * first, b.z + dz * first, b.u.team, victim);
          if (this.missile) missileNear(this, b.x + dx * first, b.z + dz * first, b.u.team, 'gun', 3, b.u);
          const r = b.result; r.u = b.u; r.t = b.t; r.victim = victim; r.res = null; r.armor = false; r.blocked = !victim; r.x = b.x + dx * first; r.y = b.y + dy * first; r.z = b.z + dz * first;
          const horse = b.u.isPlayer && victim?.team === b.u.team && victim.mounted && victim.horse && !victim.isPlayer && !victim.invuln && hitY < victim.pos.y + RIDE.y;
          if (victim && (victim.team !== b.u.team || horse || this.world.def.friendlyProjectiles)) {
            const distance = b.distance + Math.hypot(dx, dz) * first;
            let dmg = b.dmg * Math.max(0.6, 1 - Math.max(0, distance - 50) / 125)
              * (victim.isPlayer ? b.playerDamageScale : 1);
            const opts = b.opts;
            // 11/20 クラウド k365-cloud-07（根来 act 0/2：大門の外の備の鉄砲に、背を向けて退く所を三秒に四発続けて撃たれ倒れた）：
            //   戦が def.playerGunGap（秒）を決めた時だけ、本人が鉄砲を受けた直後のその間に来た次の弾はかすり（三割）にする＝回復の間。敵の数・狙い・強さは変えない
            if (victim.isPlayer && (this.world.def.playerGunGap || (this._gh ? 1.5 : 0))) { if (this.time - (this._pGunAt ?? -99) < (this.world.def.playerGunGap || 1.5)) dmg *= 0.3; else this._pGunAt = this.time; }
            opts.d = distance; opts.y = hitY; opts.incoming.x = dx; opts.incoming.z = dz; opts.out.res = null; opts.out.horse = null;
            // youken H4：撃ち手の組に g.gunNoOneShot が立っていれば、この「一発で倒す」と army_combat の手足の一発を外す（胴は深手・頭は倒れる・既定は無し）
            // K644（kaito 11/23「本質は鉄砲隊の弾が本当に敵に当たって敵が死ぬ事」）：百m の内で兵（本人・名のある者・大将でない敵）に当たった弾は、その一発で倒す
            if (!K644_OLD && !b.u.group?.gunNoOneShot && !victim.group?.gunGuard && !victim.isPlayer && !victim.name && !victim.isTaisho && !victim.invuln && !b.u.isPlayer && victim.team !== b.u.team && distance <= 100 && victim.hp > 0) dmg = Math.max(dmg, victim.hp * 1.05 + 1);
            // 12/04 クラウド17（K551・K559 kaito 11/20「命中率100%・撃てば必ず死ぬ・武将だけは一度起き上がってよい」）：本人の弾が敵に当たれば、兵は一発で倒す。
            //   名のある将・大将は一発目は深手（命の六割）で倒れ込み、二発目で倒す（K644 は本人の弾を外していた）。動けない印（invuln）の者は今まで通り
            else if (b.u.isPlayer && victim.team !== b.u.team && !victim.isPlayer && !victim.invuln && victim.hp > 0 && !horse) {
              if (!victim.name && !victim.isTaisho) dmg = Math.max(dmg, victim.hp * 1.05 + 1);
              else if (victim._pGunOnce) dmg = Math.max(dmg, victim.hp * 1.05 + 1);
              else { victim._pGunOnce = true; dmg = Math.max(dmg, Math.min(victim.hp - 1, victim.maxHp * 0.6)); }
            }
            // 12/11 クラウドし：戦が組に g.gunGuard（数）を立てた時だけ、その組の兵は一発で倒れず、弾の傷をその数で割る（稲葉山の駆け上がる寄せ手・既定は無し）
            // 12/23 クラウド 鴫野の持ち主：本人の弾は割らない（K551「本人の弾が当たれば兵は一発で倒す」・gunGuard は味方の筒が本人の相手を先に倒すのを防ぐ口）。?gg551=old で前
            if (victim.group?.gunGuard && !victim.isPlayer && (!b.u.isPlayer || GG551_OLD)) dmg /= victim.group.gunGuard;
            // K708：本物の弾の当たりの道（ここで倒れた兵だけが本物の倒れ）
            this._k708R = (this._k708R || 0) + 1;
            try {
            if (horse) { this.horseDamage(victim, dmg, b.u, 'gun'); opts.out.res = 'hit'; }
            else {
              const wasAlive = victim.alive, gs = this.gStat(b.u);
              opts.raw = dmg; this.damage(victim, dmg, b.u, opts);
              if (gs && victim.team !== b.u.team) { if (opts.out.res === 'hit') gs.hits++; if (wasAlive && !victim.alive) gs.kills++; }
            }
            } finally { this._k708R--; }
            r.res = opts.out.res; r.armor = r.res === 'armor';
            if (r.res === 'hit' || r.res === 'armor') this.gunImpact(victim, b.u);
          } else if (!victim) this.projectileImpact(b.x + dx * first, b.y + dy * first, b.z + dz * first, cover.type, b.vx / 160, b.vz / 160);
          else r.blocked = true; // 味方の体でも弾は止まる。
          this.lastGun = r;
          if (b.u.onGunResult) b.u.onGunResult(r);
          break;
        }
        b.x += dx; b.y += dy; b.z += dz; b.vy -= 9.8 * step;
        b.vx += WIND_STATE.dirX * WIND_STATE.gust * 0.08 * step; b.vz += WIND_STATE.dirZ * WIND_STATE.gust * 0.08 * step;
        b.distance += 160 * step;
      }
    }
  },
  // 当たった場所で土煙・木屑。粒は既存の使い回す入れ物に出す。
  projectileImpact(x, y, z, type, nx = 0, nz = 0) {
    const P = this.playerUnit;
    if (P && Math.hypot(P.pos.x - x, P.pos.z - z) > 90) return;
    this.burst(x, y, z, 4, type, nx, nz);
    const pos = this._impactPos || (this._impactPos = { x: 0, y: 0, z: 0 });
    pos.x = x; pos.y = y; pos.z = z;
    this.play(impactSound(type, this._impactArrow), pos, 0.45);
  },
  // 被弾した列が一瞬詰まる。周りは身を伏せるだけで、弾の当たらない者の体力は減らさない。
  gunImpact(t, u) {
    if (t.isPlayer || t.isStruct) return;
    if (t.alive) t.stagger = Math.max(t.stagger || 0, 0.65);
    if (t.camD > 90 || t._gunShockAt > this.time - 2) return;
    t._gunShockAt = this.time;
    this.forNear(t.pos.x, t.pos.z, 3, (o) => {
      if (o === t || !o.alive || o.team !== t.team || o.team === u.team || o.isPlayer || o.isStruct || o.mounted || o.invuln || o.fleeing || o._gunShockAt > this.time - 2) return;
      o._gunShockAt = this.time;
      o.duckT = this.time + 0.7 + (o.id % 4) * 0.12;
      o.stagger = Math.max(o.stagger || 0, 0.25 + (o.id % 3) * 0.08);
    });
  },
  // 11/18 cloud-31：筋書きの「放て」（一斉射の音・札）に本物の発砲を揃える。組 g の込め終えた鉄砲兵が max 挺まで、
  //   foes（組の並び）の一番近い兵へ向いて〇・三秒の内にばらけて撃つ（火・硝煙・弾）。不発も込め直す。撃った数を返す
  scriptSalvo(g, foes, max = 6, range = 90) {
    if (!g || g.routed || !g.count) return 0;
    let n = 0;
    for (const u of g.units) {
      if (n >= max) break;
      if (!u.alive || u.type !== 'gun' || u.fleeing || u.sidearm || u.mounted || u.reload || u.atk || u.swing || u.cd > 0 || u.stagger > 0 || (u.gunAmmo ?? 20) <= 0) continue;
      let t = null, best = range;
      for (const f of foes) if (f && !f.routed && f.count) for (const o of f.units) {
        if (!o.alive || o.noTarget || o.isStruct || o.isPlayer) continue;   // 筋書きの一斉射で本人は狙わない（避けようのない傷にしない）
        const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
        if (d < best) { best = d; t = o; }
      }
      if (!t) continue;
      n++;
      const at = this.time + Math.random() * 0.3;
      const go = () => {
        if (this.time < at) return false;
        if (u.alive && !u.reload && !u.atk && t.alive) {
          u.heading = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
          const ammo = u.gunAmmo ?? 20;
          if (this.fireGun(u, t) || (u.gunAmmo ?? 20) < ammo) this.startReload(u);
        }
        return true;
      };
      (this._salvoQ || (this._salvoQ = [])).push(go);
    }
    return n;
  },
  // 11/18 cloud-31：筋書きの「火矢じゃ！」に本物の飛ぶ矢を添える。team の弓兵（at から八〜range 歩）が n 本まで at へ射込む（fire なら火の付いた矢）
  scriptArrows(team, at, n = 4, fire = true, range = 80) {
    const tgt = { isStruct: true, x: at.x, z: at.z, alive: true, team: team === 0 ? 1 : 0 };
    let k = 0;
    for (const u of this.units) {
      if (k >= n) break;
      if (!u.alive || u.team !== team || u.type !== 'bow' || u.sidearm || u.fleeing || u.isPlayer || u.mounted || u.atk) continue;
      const d = Math.hypot(u.pos.x - at.x, u.pos.z - at.z);
      if (d > range || d < 8) continue;
      const g = u.group, was = g && g.fireArrows;
      if (g && fire) g.fireArrows = true;
      u.heading = Math.atan2(at.x - u.pos.x, at.z - u.pos.z);
      if (this.shoot(u, tgt)) k++;
      if (g) g.fireArrows = was;
    }
    return k;
  },
  stepSalvo() { const q = this._salvoQ; if (q && q.length) for (let i = q.length - 1; i >= 0; i--) if (q[i]()) q.splice(i, 1); },
  // 込め直し：筒を立てて火薬と弾を落とし、込め矢で突き固め、火皿に口薬を盛って火蓋を閉じ、火縄を挟み直す
  startReload(u) {
    renewGunPowder(u);
    // 不発でも口薬と火縄を整える。熟練の足軽で二十秒ほど（11/8 kaito「鉄砲の意味が感じられない」で 20〜30 秒から詰めた）
    // K708 に足す（kaito 11/26「その分もっと鉄砲とかが打たれるように」）：十五〜二十二秒→十二〜十八秒（込めの手順の六つの間は同じ割合のまま縮む）
    // 12/05 kaito「撃つ頻度を上げる」：兵の込めを十二〜十八秒→九〜十三秒（本人はそのまま）
    const dur = K708V_OLD ? 15 + Math.random() * 7 : u.isPlayer || TEPPO1205_OLD ? 12 + Math.random() * 6 : 9 + Math.random() * 4;
    u.cd = dur;
    const r = u.reloadPose || (u.reloadPose = { t: 0, dur: 0 });
    r.t = 0; r.dur = dur; u.reload = r;
  },
  // a・b の間の地面が高く盛り上がって射線をさえぎるか（丘・尾根の向こうは狙えない）。数点だけ確かめる（毎回全員ではないので軽い）
  terrainBlocks(a, b) {
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    if (L < 0.5 || !this.world || !this.world.heightAt) return false;
    const ay = a.y + 1.5, by = b.y + 1.0;
    const n = Math.min(6, Math.max(3, Math.round(L / 12)));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const gy = this.world.heightAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t);
      if (gy > ay + (by - ay) * t - 0.4) return true;
    }
    return false;
  },
  // a から b への射線を、b の方の柵・塀がさえぎるか（的がそのすぐ後ろにいれば陰になる）。1 ならさえぎる物なし
  coverBetween(a, b, team) {
    if (this.terrainBlocks(a, b)) return 0;
    let k = 1;
    const L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    for (const s of this.structs) {
      if (!s.alive || s.opened || !s.seg) continue;
      const q = segHit(a.x, a.z, b.x, b.z, s.seg);
      if (q < 0) continue;
      const x = a.x + (b.x - a.x) * q, z = a.z + (b.z - a.z) * q;
      const y = a.y + 1.46 + (b.y - a.y) * q;
      const top = this.world.heightAt(x, z) + (s.h || (RX_WALL.test(s.name || '') ? 3 : 2.1));
      if (y < top) k *= RX_FENCE.test(s.name || '') ? 0.6 : 0;
    }
    // 竹束：的のすぐ前（3.5m 内）で、撃つ線の上 0.6m 内に竹束を持つ者が立っていれば、弾はほとんど通らない
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    let shield = false;
    this.forNear(b.x, b.z, 3.6, (o) => {
      if (shield || !o.alive || !o.tatake || o.team === team || o.fleeing) return;
      const along = (o.pos.x - a.x) * ux + (o.pos.z - a.z) * uz, lat = Math.abs((o.pos.x - a.x) * uz - (o.pos.z - a.z) * ux);
      if (along < L - 0.2 && along > L - 3.5 && lat < 0.6) shield = true;
      // 持つ本人：竹束を撃つ者の方へ向けていれば守られる
      else if (Math.abs(along - L) < 0.2 && lat < 0.2 && -(Math.sin(o.heading) * ux + Math.cos(o.heading) * uz) > 0.5) shield = true;
    });
    if (shield) k *= 0.3;
    return k;
  },

  prepareFlashTexture() {
    if (!this.flashTex) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      // 11/19 cloud-31：火縄銃の発射の写真（昼でも筒先に白い芯と橙の炎が噴く）に寄せ、芯の外を濃い橙に。淡い黄白の丸は昼の空や白煙に溶けて撃ったのが分からなかった
      gr.addColorStop(0, 'rgba(255,248,215,1)'); gr.addColorStop(0.18, 'rgba(255,200,95,.95)'); gr.addColorStop(0.45, 'rgba(255,135,35,.62)'); gr.addColorStop(1, 'rgba(225,75,20,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      this.flashTex = new THREE.CanvasTexture(c);
      this.flashes = [];
    }
  },

  // 閃光：筒先のごく短い橙の光
  flash(x, y, z, s = 1) {
    if (SET.reduceMotion) return;
    this.prepareFlashTexture();
    // 火の粒は使い終わった物を使い回す（撃つたびに材質を作って捨てない）
    const B = flashBatchOf(this);   // 全画質で筒先の火を一つの束に（高でも一発ずつ描いていた）
    // 上限を越えた火も消さず、元の画像札へ戻す。画質を切り替えても控えを混ぜない。
    const batched = B && B.list.length < B.cap;
    const poolKey = batched ? 'flashBatchPool' : 'flashPool';
    const fp = this[poolKey] || (this[poolKey] = []);
    const sp = fp.pop() || (batched ? new SmokeP() : new THREE.Sprite(new THREE.SpriteMaterial({ map: this.flashTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    sp.material.rotation = Math.random() * 6.28; sp.material.opacity = 1;
    sp.position.set(x, y, z);
    // 夕暮れ・朝・雨の暗い中では、筒先の火が大きく長く見える
    const tk = this.world && this.world.timeKey, dim = tk === 'dusk' || tk === 'storm' || tk === 'morning';
    // 11/17 K365（鉄砲と弓の撃ち合いの質・874×402 の写真）：携帯の三十コマでは0.07秒の火は二コマで、撃ったのが目で拾えなかった。
    //   火の大きさを少し上げ、0.11秒（暗い時0.15秒）残す。粒の数と束は同じ（重さは変わらない）。
    sp.scale.setScalar(1.2 * s * (dim ? 1.4 : 1));   // 11/19 cloud-31：0.7→1.2（昼の近くの写真で 0.7 の火は白煙と空に溶けて見えなかった。筒先の炎は半間ほど噴く）
    if (batched) { B.list.push(sp); B.mesh.visible = true; } else this.scene.add(sp);
    const state = sp.flashState || (sp.flashState = { sp, poolKey });
    state.t = 0; state.life = dim ? 0.15 : 0.11;
    this.flashes.push(state);
  },

  // 煙の粒を scene へ入れる・外す。画質「低」の粒は、一つの板の束（SmokeBatch）に入れる（粒ごとに描く回数が一回ずつ増えない）
  smokeIn(sp) { if (sp.isSmokeP) { const B = smokeBatchOf(this); B.list.push(sp); B.mesh.visible = true; } else this.scene.add(sp); },
  smokeOut(sp) { if (sp.isSmokeP) { const L = smokeBatchOf(this).list, i = L.indexOf(sp); if (i >= 0) { L[i] = L[L.length - 1]; L.pop(); } } else this.scene.remove(sp); },

  prepareSmokeTexture() {
    if (!this.smokeTex) {
      // 本物の白煙の絵（tools/gun_smoke_tex.py で焼いた 2×2 の塊。明るさ＝上から差す日の当たり・濃さ＝芯が濃く縁は渦でちぎれる）。
      //   絵は遊ぶ間ずっと一つ（戦ごとに読み直さない）。届くまでは透明（丸い札を見せない）
      if (!SMOKE_TEX.t) { SMOKE_TEX.t = new THREE.TextureLoader().load(new URL('../assets/tex/gun_smoke.png', import.meta.url).href); SMOKE_TEX.t.colorSpace = THREE.NoColorSpace; }
      this.smokeTex = SMOKE_TEX.t;
      this.smokes = [];
    }
  },

  // 出陣前に絵・束・粒を支度する。空の束も見えるままにし、戦の前の絵の組み立てに含める。
  prepareRangedFx() {
    prepareRain(this);
    this.prepareFlashTexture();
    this.prepareSmokeTexture();
    const fire = flashBatchOf(this), smoke = smokeBatchOf(this);
    const fp = this.flashBatchPool || (this.flashBatchPool = []);
    const sp = this.smokePool || (this.smokePool = []);
    while (fp.length + fire.list.length < fire.cap) {
      const p = new SmokeP(); p.flashState = { sp: p, poolKey: 'flashBatchPool' }; fp.push(p);
    }
    while (sp.length + smoke.list.length < smoke.cap) {
      const p = new SmokeP(); p.smokeState = new SmokeState(p); sp.push(p);
    }
  },

  disposeRangedFx() {
    disposeRain(this);
    for (const batch of [this.flashBatch, this.smokeBatch]) {
      if (!batch) continue;
      this.scene.remove(batch.mesh);
      batch.mesh.geometry.dispose(); batch.mesh.material.dispose();
    }
    this.flashTex?.dispose(); this.smokeTex = null;   // 煙の絵は次の戦でも使う（返さない）
  },

  // 硝煙：筒先から前へどっと吹き出し、すぐ勢いを失って、風に流されながら大きく広がって薄れる（数挺撃てばしばらく視界が曇る）
  smoke(x, y, z, fx = 0, fz = 0, amt = 1) {
    this.prepareSmokeTexture();
    const scale = Math.max(0.25, Math.min(1, this.world?.def.gunSmokeScale ?? 1));
    // 10/28 飛躍（煙と埃）：鉄砲の白煙を戻す。粒は一つの束で、上限を半分ほどに
    // 硝煙の色は少し灰に寄せる（白く光りすぎないように）
    const tint = this.world && this.world.timeKey === 'dusk' ? 0xc4b4a2 : this.world && this.world.timeKey === 'storm' ? 0x90948f : 0xf4f2ee;   // 11/5 写真の白煙は日なたで真っ白（絵の陰の明るさで下側は灰になる）   // 10/29 kaito：撃った所に白煙が見えるよう、白く（灰のままでは霞の空に溶けて見えない）
    // 煙は自ら光らない：その時の霞の明るさに沈める（夕暮れ・夜に白い綿が光らない）
    const fc = this.world && this.world.scene && this.world.scene.fog && this.world.scene.fog.color;
    let amb = fc ? Math.max(0.22, Math.min(1, (fc.r * 0.3 + fc.g * 0.59 + fc.b * 0.11) * 1.75)) : 1;
    // 11/21 cloud-31（司令塔・本能寺の夜の一斉射が写らない）：夜は霞が暗く、煙が暗い灰に沈んで見えなかった。
    //   夜の煙は筒先の火と篝火・燃える堂の照り返しを受けた、橙がかった白にする（暗さに合わせて明るさの下限を上げる）
    const nightSmoke = amb < 0.45;
    if (nightSmoke) amb = 0.55 + amb * 0.3;
    // 一斉射撃（0.4 秒に六発より多い）では、一発ごとの粒を減らして大きくし、隊の前に一枚の煙の壁を作る（古い煙がいきなり消えないように）
    if (amt >= 0.5) { if (this.time - (this._smkT ?? -9) > 0.4) { this._smkT = this.time; this._smkN = 0; } this._smkN++; }
    const vol = amt >= 0.5 && this._smkN > 6;
    // 画質「低」（携帯）は粒を減らして一粒を大きく（煙の板一枚が描く回数一回。重なった煙の塗りも減る）
    const lowQ = false;
    // 板の束でも名残を残す。画面内の部品を探す方法では携帯の煙を拾えない
    if (amt >= 0.5 && this.world) this.world.gunSmoke(x, z);
    const cap = SET.reduceMotion ? 40 : lowQ ? 120 : 140;
    // 11/20 cloud-10 の頼み（関ヶ原で煙の粒が上限に張り付き、新しい一発ごとにまだ濃い煙が消えていた）：
    //   粒が六割を超えたら一発の粒を減らして大きく、八割五分を超えたら近くのまだ若い煙の塊を少し大きく長くして足さない（煙の幕は残し、入れ替わりで消えない）
    const fill = amt >= 0.5 ? this.smokes.length / cap : 0;
    if (fill > 0.85 && !SET.reduceMotion) {
      for (const o of this.smokes) if (o.s1 > 2 && o.t < o.life * 0.5 && Math.abs(o.x - x) < 3 && Math.abs(o.z - z) < 3) { if (o.life < 30) { o.life += 3; o.s1 = Math.min(o.s1 * 1.08, 14); } return; }
    }
    const n = SET.reduceMotion ? 1 : lowQ ? (amt < 0.5 ? 1 : vol ? 2 : 3) : amt < 0.5 ? 1 : fill > 0.85 ? 1 : vol || fill > 0.6 ? 2 : 5;
    const big = (lowQ && amt >= 0.5 ? 1.25 : 1) * (n === 1 && amt >= 0.5 && !SET.reduceMotion ? 1.3 : !vol && n === 2 && amt >= 0.5 ? 1.45 : 1);
    for (let k = 0; k < n; k++) {
      // 煙の粒は使い終わった物を使い回す（一斉射撃のたびに何十も材質を作って捨てない）
      const sPool = this.smokePool || (this.smokePool = []);
      // 新しい板を作る前に枠を空け、上限に達した板もその場で使い回す
      while (this.smokes.length >= cap) {
        // 薄い粒から戻す。長く残る白煙を、次の一斉射でまとめて消さない。
        let at = 0, faint = Infinity;
        for (let i = 0; i < this.smokes.length; i++) {
          const o = this.smokes[i]; let left = (1 - o.t / o.life) * (o.s1 > 2 ? 1 : 0.3);
          if (K1819 && !k1819Seen(this, o.x, o.y, o.z, o.s0 + o.s1)) left -= 2;   // 映っていない煙から
          if (left < faint) { faint = left; at = i; }
        }
        // 映っている煙しか無く、一番薄い物もまだ濃い時は、消さずに新しい粒を足さない
        if (K1819 && faint > 0.12) { const C = globalThis.__k1819c; if (C) C.煙_置かない = (C.煙_置かない || 0) + 1; return; }
        const o = this.smokes[at]; if ((1 - o.t / o.life) * (o.s1 > 2 ? 1 : 0.3) > 0.12) k1819Note(this, '煙', o.x, o.y, o.z, o.s0 + o.s1); this.smokeOut(o.sp); sPool.push(o.sp); removeAt(this.smokes, at);
      }
      const sp = sPool.pop() || new SmokeP();   // 全画質で煙を一つの束に（一粒ずつの絵札で描く回数が数十になっていた）
      sp.material.opacity = 0.44; sp.material.color.set(nightSmoke ? 0xffd9b0 : tint).multiplyScalar(amb); sp.material.rotation = ((Math.random() * 4) | 0) * 10 + (Math.random() - 0.5) * 0.5;   // 十の位＝塊の絵・端数＝傾き（日の当たる上を上に保つ）
      sp.position.set(x + (Math.random() - 0.5) * 0.2, y + (Math.random() - 0.3) * 0.2, z + (Math.random() - 0.5) * 0.2);
      sp.scale.setScalar(0.3 * amt);
      this.smokeIn(sp);
      // 前の粒ほど速く遠くへ（筒先からの噴き出し）。火皿の煙は上へ
      const burst = amt < 0.5 ? 0.3 : 2 + (k / n) * 9 * (0.7 + Math.random() * 0.5);
      // 凪（風が弱い）ほど煙は長く残って隊の前に溜まる。風が強ければ早く流れて薄れる
      const calm = 1 + 0.9 * Math.max(0, Math.min(1, 1.15 - (WIND_STATE.gust ?? 1)));
      const o = sp.smokeState || (sp.smokeState = new SmokeState(sp));
      o.x = o.px = sp.position.x; o.y = o.py = sp.position.y; o.z = o.pz = sp.position.z;
      o.t = 0; o.life = amt < 0.5 ? 2.5 : ((vol ? 15 : 11) + Math.random() * 5) * calm;
      o.vx = fx * burst + (Math.random() - 0.5) * 0.6; o.vz = fz * burst + (Math.random() - 0.5) * 0.6;
      o.vy = amt < 0.5 ? 0.5 : 0.08 + Math.random() * 0.18; o.spin = (Math.random() - 0.5) * 0.05;
      // 11/8 critic60 山中 42・信貴山 27：濃い白の丸い塊（綿の玉）に見えた。初めを薄く、広がりを大きくして薄い幕へ
      o.s0 = 0.3 * amt; o.s1 = amt < 0.5 ? 0.9 : (6.4 + Math.random() * 2) * (vol ? 1.45 : 1) * big;
      if (SET.reduceMotion) { sp.scale.setScalar(o.s0 + o.s1 * 0.65); sp.material.opacity = 0.5; }
      o.life *= scale; o.s0 *= scale; o.s1 *= scale;
      sp.scale.setScalar(sp.s * scale); sp.material.opacity *= scale;
      o.scale0 = o.scale1 = sp.s; o.alpha0 = o.alpha1 = sp.material.opacity;
      o.turn0 = o.turn1 = sp.material.rotation;
      this.smokes.push(o);
    }
  },

  updateSmoke(dt) {
    if (this.flashes) for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.t += dt;
      if (f.t >= f.life) {
        if (f.sp.isSmokeP) {
          const L = this.flashBatch.list, at = L.indexOf(f.sp);
          if (at >= 0) { L[at] = L[L.length - 1]; L.pop(); }
        } else this.scene.remove(f.sp);
        this[f.poolKey].push(f.sp); removeAt(this.flashes, i); continue;
      }
      f.sp.material.opacity = SET.reduceMotion ? 0 : 1 - f.t / f.life;
    }
    if (this.flashBatch && !this.flashBatch.list.length) this.flashBatch.mesh.visible = false;
    if (this.sndQ && this.sndQ.length) {
      for (let i = this.sndQ.length - 1; i >= 0; i--) {
        const q = this.sndQ[i];
        if (this.time >= q.at) {
          removeAt(this.sndQ, i); this.play(q.name, q.pos, q.vol);
          q.name = ''; this.sndPool.push(q);
        }
      }
      const excess = this.sndQ.length - 60;
      if (excess > 0) {
        for (let i = 0; i < excess; i++) { const q = this.sndQ[i]; q.name = ''; this.sndPool.push(q); }
        for (let i = excess; i < this.sndQ.length; i++) this.sndQ[i - excess] = this.sndQ[i];
        this.sndQ.length = 60;
      }
    }
    if (!this.smokes) return;
    // 粒の運動は毎秒十五回。描画用の位置は前後の計算結果から補間する。
    this.smokeAcc = (this.smokeAcc || 0) + dt;
    const tick = 1 / 15;
    while (this.smokeAcc >= tick) {
      this.smokeAcc -= tick;
      this.stepSmoke(tick);
    }
    const blend = this.smokeAcc / tick;
    for (let i = 0, L = this.smokes; i < L.length; i++) {
      const s = L[i];
      s.sp.position.set(s.px + (s.x - s.px) * blend, s.py + (s.y - s.py) * blend, s.pz + (s.z - s.pz) * blend);
      s.sp.scale.setScalar(s.scale0 + (s.scale1 - s.scale0) * blend);
      s.sp.material.opacity = s.alpha0 + (s.alpha1 - s.alpha0) * blend;
      s.sp.material.rotation = s.turn0 + (s.turn1 - s.turn0) * blend;
    }
    if (this.smokeBatch && !this.smokeBatch.list.length) this.smokeBatch.mesh.visible = false;
  },

  stepSmoke(dt) {
    const scale = Math.max(0.25, Math.min(1, this.world?.def.gunSmokeScale ?? 1));
    // 風：煙は野の風（旗・草と同じ向き）で流れる。突風の時は速く、凪では隊の前に溜まる
    const ws = 0.9 * Math.max(0.3, Math.min(1.8, WIND_STATE.gust ?? 1));
    const wx = WIND_STATE.dirX * ws, wz = WIND_STATE.dirZ * ws;
    // 12/01 K738：刻みの長さで決まる値（引きの減り二つ・カメラ）は粒ごとでなく一度だけ求める（同じ値）
    const drag = Math.exp(-dt * 3.2), riseDrag = Math.exp(-dt * 0.45);
    const cm = this.world && this.world.camRef, cp = cm && cm.position;
    for (let i = this.smokes.length - 1; i >= 0; i--) {
      const s = this.smokes[i];
      s.px = s.x; s.py = s.y; s.pz = s.z;
      s.scale0 = s.scale1; s.alpha0 = s.alpha1; s.turn0 = s.turn1;
      s.t += dt;
      const k = s.t / s.life;
      if (k >= 1) { this.smokeOut(s.sp); (this.smokePool || (this.smokePool = [])).push(s.sp); removeAt(this.smokes, i); continue; }
      // 吹き出した直後にすぐ膨らみ、そのあとゆっくり広がる（11/5 長篠の演武の写真：撃った瞬間に人の背ほどの白い塊が筒先に出る）
      s.scale1 = SET.reduceMotion ? s.s0 + s.s1 * 0.65 : s.s0 + Math.min(1, s.t * 3) * s.s1 * 0.28 + Math.sqrt(k) * s.s1 * 0.72;
      s.vx *= drag; s.vz *= drag;
      const wk = Math.min(1, s.t * 0.8);
      if (!SET.reduceMotion) { s.x += (s.vx + wx * wk) * dt; s.z += (s.vz + wz * wk) * dt; }
      // 硝煙は重く、昇る勢いはすぐ衰えて、人の背の少し上に溜まって横へ広がる
      s.vy *= riseDrag;
      if (!SET.reduceMotion) s.y += (s.vy + 0.12 * Math.min(1, s.t * 0.3)) * dt;
      if (!SET.reduceMotion) s.turn1 += s.spin * dt;
      // 上へ流れて薄れる灰色の煙。近いカメラでは消す（白い板が顔の前を覆わない）
      let nearK = 1;
      if (cp) { const ddx = s.x - cp.x, ddy = s.y - cp.y, ddz = s.z - cp.z; nearK = Math.max(0, Math.min(1, (Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz) - 2.5) / 5)); }   // 11/17 K365：横 9m で撃った六挺の煙が薄れて写らなかった。消すのは顔の前（七歩半の内）だけに
      // 10/29 kaito（鉄砲の煙を入れる）：撃った直後は濃い白煙、流れながら長くかけて薄れる（はじめの三割はあまり薄れない）
      s.alpha1 = 0.62 * scale * nearK * (SET.reduceMotion ? 1 : Math.min(1, s.t * 10)) * (k < 0.3 ? 1 - k * 0.5 : 0.85 * Math.pow((1 - k) / 0.7, 1.4));
    }
    if (this.smokeBatch && !this.smokeBatch.list.length) this.smokeBatch.mesh.visible = false;
  },

  // 矢の形と移動用の入れ物は出陣前に支度する。上限を超す矢も省かず、空いた物を戻す。
  makeArrow() {
    const mesh = new THREE.Mesh(arrowGeometry(), MAT);
    const ember = new THREE.Mesh(EMBER_GEO, EMBER_MAT);
    ember.scale.setScalar(4); ember.position.set(0, 0, -0.1);
    const vel = new THREE.Vector3(), hitResult = { res: null, horse: null };
    return { mesh, ember, pos: mesh.position, prev: new THREE.Vector3(), chk: new THREE.Vector3(), acc: 0, vel, pinScale: new THREE.Vector3(),
      hitResult, hitOptions: { kind: 'arrow', y: 0, incoming: vel, out: hitResult } };
  },

  prepareArrows() {
    if (this.arrowPool) return;
    this.arrowPool = [];
    for (let i = 0; i < 256; i++) this.arrowPool.push(this.makeArrow());
  },

  releaseArrow(i) {
    const a = this.arrows[i];
    a.mesh.updateMatrixWorld = arrowMatrixWorld;
    a.mesh.userData.pinnedArrow = null;
    a.mesh.removeFromParent();
    a.ember.removeFromParent();
    a.owner = a.host = a.parent = a.support = null;
    a.hitResult.res = a.hitResult.horse = null;
    removeAt(this.arrows, i);
    // 長い戦でも控えを際限なく増やさない。共有の形・材質は解放しない。
    if (this.arrowPool.length < 256) this.arrowPool.push(a);
  },

  // ---------------- 弓矢 ----------------
  // 射る：遠い的・柵の陰の的へは高く射上げる（曲射）。風を少し見越すが、読み切れずに流される
  shoot(u, t, launch = null, aim = null) {
    if (!u.alive || u.gone || !t || t.alive === false || t.gone || t.opened || t.team === u.team || t.noTarget && !(this.duel && this.duel.foe === t)) return false;
    if (!u.isPlayer) {
      if (u.arrowAmmo === undefined) u.arrowAmmo = 24;
      if (u.arrowAmmo <= 0) return false;
    }
    if (u._interiorGuard) { const m = madoTarget(this, u, t); if (!m) return false; if (m !== t) { t = m; aim = null; } }   // K1756-118：同上（弓）
    // 火矢（g.fireArrows）：柵・門・小屋を的にした時は、その真ん中の少し上へ射込む
    let fireA = false;
    if (t.isStruct) { const q = this.targetPoint(t, u); fireA = !!(u.group && u.group.fireArrows); t = { pos: { x: q.x, y: this.world.heightAt(q.x, q.z) + 0.4, z: q.z }, isStruct: true }; }
    const targetPos = aim || t.pos;
    const fx = Math.sin(u.heading), fz = Math.cos(u.heading), rxv = Math.cos(u.heading), rzv = -Math.sin(u.heading);
    const muzzle = u.naka ? .3 : .6;
    const sx = u.pos.x + fx * muzzle - rxv * 0.12, sy = u.pos.y + (u.mounted ? RIDE.y : 0) + 1.5, sz = u.pos.z + fz * muzzle - rzv * 0.12;
    if (projectileCover(this, u.pos.x, sy, u.pos.z, sx, sy, sz, u).q <= 1) return false;
    const d = Math.hypot(targetPos.x - sx, targetPos.z - sz);
    // 足軽の弓は 14m より遠ければ曲射（空へ射上げ、上から降らせる）。直に飛ぶのは近い狙い射ちだけ（kaito 10/14）
    const lob = !u.naka && (d > (u.isPlayer ? 24 : 14) || this.coverBetween(u.pos, targetPos, u.team) < 1 || !!this.shotBlocked(u, targetPos));
    // 曲射は高く射上げ、柵や前の味方を越えて上から落とす
    // 初速を一定に保つ。遠い的へ無限に強い矢を作らない。敵の曲射は 57 度ほどで上がる速さにする（上から降る）
    const dy0 = targetPos.y + (t.mounted ? RIDE.y : 0) + 1.15 - sy, th = 1.0, den = 2 * Math.cos(th) ** 2 * (d * Math.tan(th) - dy0);
    const speed = lob && !u.isPlayer && den > 0 ? Math.min(40, Math.max(14, Math.sqrt(9.8 * d * d / den) * 1.03)) : 36, dy = targetPos.y + (t.mounted ? RIDE.y : 0) + 1.15 - sy;
    const disc = speed ** 4 - 9.8 * (9.8 * d * d + 2 * dy * speed * speed);
    if (!launch && (d > 100 || disc < 0)) return false;
    const angle = Math.atan((speed * speed + (lob ? 1 : -1) * Math.sqrt(Math.max(0, disc))) / (9.8 * Math.max(0.1, d)));
    const T = Math.max(0.1, d / (speed * Math.cos(angle)));
    // 曲射は的を外しやすい。高い所からは見下ろして狙いやすい
    const elevB = u.pos.y - targetPos.y;
    const spread = (0.8 + d * 0.035) * (1 + (this.rain || 0) * 0.8) * (lob ? 1.4 : 1) * (elevB > 0 ? Math.max(0.8, 1 - Math.min(elevB, 14) * 0.012) : 1)
      * (t.isPlayer && u.lobAim ? u.lobAim : 1);   // 11/18 長篠城の持ち主：戦が狙い射ちの弓に立てる散りの倍（既定は掛けない）
    const W = this.windAcc();
    let tx = targetPos.x + (aim ? 0 : t.vel?.x || 0) * T * 0.6 + (Math.random() - 0.5) * spread;
    let tz = targetPos.z + (aim ? 0 : t.vel?.z || 0) * T * 0.6 + (Math.random() - 0.5) * spread;
    // 風の見越し（七割ほど）
    const wk = t.isPlayer && u.lobAim ? 1 : 0.7;   // 狙い射ちの弓（u.lobAim）は風を見越し切る
    tx -= W.x * T * T * 0.5 * wk; tz -= W.z * T * T * 0.5 * wk;
    const ty = targetPos.y + (t.mounted ? RIDE.y : 0) + 1.15;
    const g = 9.8;
    const aimedD = Math.hypot(tx - sx, tz - sz), aimedY = ty - sy;
    const aimedDisc = speed ** 4 - g * (g * aimedD * aimedD + 2 * aimedY * speed * speed);
    if (!(launch && u.isPlayer) && aimedDisc < 0) return false;
    const aimedAngle = Math.atan((speed * speed + (lob ? 1 : -1) * Math.sqrt(Math.max(0, aimedDisc))) / (g * Math.max(0.1, aimedD)));
    if (!(launch && u.isPlayer) && aimedD < 0.1) return false;
    const flightT = aimedD / Math.max(0.01, speed * Math.cos(aimedAngle));
    const a = this.arrowPool.pop() || this.makeArrow(), vel = a.vel;
    if (launch && u.isPlayer) vel.copy(launch);
    else vel.set((tx - sx) / flightT, speed * Math.sin(aimedAngle), (tz - sz) / flightT);
    // カメラの近くで射た矢・本人へ飛ぶ矢は本物の矢の形（src/yumi.js。同時に YUMI.arrowMax 本まで）
    let real = YUMI.ready && (u.camD < YUMI.arrowNear || t.isPlayer);
    if (real) { let n = 0; for (const o of this.arrows) if (o.real) n++; real = n < YUMI.arrowMax; }
    if (!u.isPlayer) u.arrowAmmo--;
    const mesh = a.mesh;
    mesh.geometry = real ? YUMI.ya : arrowGeometry(); mesh.material = real ? YUMI.arrowMat : MAT;
    mesh.scale.set(1, 1, 1); mesh.visible = true;
    mesh.position.set(sx, sy, sz);
    mesh.lookAt(sx + vel.x, sy + vel.y, sz + vel.z);
    this.scene.add(mesh);
    // 火矢は鏃の後ろに火のついた油布（橙の小さな火）
    if (fireA) mesh.add(a.ember);
    a.prev.copy(mesh.position); a.chk.copy(mesh.position); a.acc = 0;
    a.team = u.team; a.owner = u; a.playerWind = !!(launch && u.isPlayer);
    a.life = a.playerWind ? 8 : flightT + 2; a.dmg = u.dmg * (u.group?.dmgMult ?? 1);
    a.fire = fireA; a.real = real;
    a.k19w = 0; a.stuck = a.bone = a.groundPinned = a.glanced = a.notified = a.whist = a.ducked = false;
    a.parent = a.host = a.support = null; a.snapT = 0;
    this.arrows.push(a);
    this.play('string', u.pos, 0.8);
    // 組の一斉射ちの初めの一本で、矢の雨（数十本の束）も上げる
    const g0 = u.group;
    if (lob && !u.isPlayer && !fireA && g0 && g0.bowT > this.time - 3 && g0._rainAt !== g0.bowT) { g0._rainAt = g0.bowT; rainVolley(this, g0, u, targetPos, d); }
    if (t.isPlayer && this.hooks.onArrowAtPlayer) this.hooks.onArrowAtPlayer(u);
    this.play('arrow', u.pos, 0.9);
    return true;
  },
  // 風で矢が流される力（m/秒²）
  windAcc(player = false) {
    const w = player ? (this._playerWind || (this._playerWind = { x: 0, z: 0 })) : (this._arrowWind || (this._arrowWind = { x: 0, z: 0 }));
    if (player) { w.x = WIND_STATE.dirX * WIND_STATE.gust * 0.6; w.z = WIND_STATE.dirZ * WIND_STATE.gust * 0.6; }
    else { w.x = WIND_STATE.dirX * (WIND_STATE.gust ?? 1) * 0.6; w.z = WIND_STATE.dirZ * (WIND_STATE.gust ?? 1) * 0.6; }
    return w;
  },

  // 刺さった矢を残す（地面・柵・人。しばらくして消す）
  pinArrow(a, life, parent, support = null) {
    // 刺さる相手の無い矢は止めない。地面は実際の面に近い時だけ残す。
    const ground = !parent && !support;
    if (!a.stuck) a.mesh.scale.set(1, 1, 1);   // 飛ぶ間だけ太らせた柄（下の updateArrows）を、刺さる時は実寸へ戻す
    // 鳥取では地面の矢を残さず、羽だけの白い山形が足元に浮くのを防ぐ。
    if (ground && this.world.def.noGroundArrows) { a.life = 0; return false; }
    const gy = ground ? projectileGroundHeight(this.world, a.pos.x, a.pos.z) : 0;
    // 川底に届いた矢を水面から突き出したまま残さない。橋・塀・人への矢は残す。
    if (ground && this.world.waterFootDepthAt(a.pos.x, a.pos.z, gy) > 0.02) { a.life = 0; return false; }
    if (ground && Math.abs(a.pos.y - gy) > .3) {
      a.vel.set(0, -1, 0); a.life = 4; return false;
    }
    if (ground) {
      a.pos.y = gy;
      let laid = false;
      if ((MK1228Y || OCHI && a.glanced) && Math.hypot(a.vel.x, a.vel.y, a.vel.z) < 12) {
        const h = Math.random() * Math.PI * 2, dx = Math.sin(h) * 0.45, dz = Math.cos(h) * 0.45, x = a.pos.x, z = a.pos.z;
        const g1 = projectileGroundHeight(this.world, x + dx, z + dz), g0 = projectileGroundHeight(this.world, x - dx, z - dz);
        if (Math.abs(g1 - g0) < 0.6 && Math.abs(g1 - gy) < 0.25) {   // 段差・崖の縁は前のまま
          a.pos.set(x + dx, g1 + 0.02, z + dz);
          a.mesh.lookAt(x + dx * 3, g1 + 0.02 + (g1 - g0), z + dz * 3);
          laid = true;
        }
      }
      if (laid) { /* 寝かせた */ }
      else if (this.world.def.plantedArrows) {
        // 共通の羽付きの矢を使う。水平に滑った矢も、鏃を下へ向けて浅く刺す。
        a.real = false; a.mesh.geometry = arrowGeometry(); a.mesh.material = MAT;
        a.mesh.scale.set(1.6, 1.6, 1);
        a.mesh.lookAt(a.pos.x + a.vel.x, a.pos.y - Math.max(6, Math.abs(a.vel.y)), a.pos.z + a.vel.z);
        a.pos.y -= .08;
      } else {
        // 11/6 共通：地面の矢を人の背ほどの棒にせず、一本ずつ違う深さで土へ入れる。寝た矢は少し起こして鏃を土へ。
        const m = a.mesh;
        {
        m.lookAt(a.pos.x + a.vel.x, a.pos.y - Math.max(Math.abs(a.vel.y), 0.5 * Math.hypot(a.vel.x, a.vel.z)), a.pos.z + a.vel.z);
        m.rotateZ(Math.random() * Math.PI * 2);
        _gDir.set(0, 0, 1).applyQuaternion(m.quaternion);
        // 地面から 0.3m より下は「宙・埋まり」として片付けられるので、縦の沈みは 0.25m まで。
        // 束11（12/18 PC の声「矢が深く刺さりすぎ」）：0.15〜0.45m（九十cm の矢の半ばまで）埋めていた。土に立つ矢は鏃と少しの柄（6〜20cm）だけ。?t11=0 で前
        const dep = T11A ? Math.min(0.06 + Math.random() * 0.14, 0.2 / Math.max(0.1, -_gDir.y)) : Math.min(0.15 + Math.random() * 0.3, 0.25 / Math.max(0.1, -_gDir.y));
        a.pos.addScaledVector(_gDir, dep);
        }
      }
    }
    a.stuck = true; a.life = life; a.support = support; a.groundPinned = ground;
    if (parent) {
      const m = a.mesh;
      if (pinLife(this.world.def)) {
        // 骨のある兵へ付けても、飛んできた矢の実寸を保つ。
        // 入れ物は矢の再使用時にも使い、毎コマは作らない。
        m.getWorldScale(a.pinScale);
        // 位置と向きだけの変換では、胴や馬の縮尺で矢まで長くなる。
        // 刺さる時だけ世界の変換を保って付け替える。道具の一時行列は使い回される。
        parent.attach(m);
        if (pinAxis(this.world.def)) fitPinnedArrow(a);
      } else {
        parent.updateMatrixWorld(true);
        parent.getWorldQuaternion(arrowWorldRotation);
        m.quaternion.premultiply(arrowWorldRotation.invert());
        parent.worldToLocal(m.position);
        parent.add(m);
      }
      a.parent = parent;
      if (pinLife(this.world.def) && this.world.def.pinnedArrowRenderScale !== false && pinAxis(this.world.def)) {
        m.userData.pinnedArrow = a;
        m.updateMatrixWorld = pinnedArrowMatrixWorld;
      }
      // 一人に残す矢は四本まで
      let count = 0, oldest = null;
      for (const o of this.arrows) if (o.parent === parent && o.life > 0) { count++; if (!oldest) oldest = o; }
      if (count > (K1221YA ? 2 : 4)) oldest.life = 0;   // 12/21 遊んだ人の声「矢が刺さりすぎて、どこに矢があるか分からない」（K1265）：一人に残すのは二本まで
    }
    return true;
  },

  // 地面に刺さった矢は、一つの軽い形（InstancedMesh、六百本まで）に写して、戦が終わるまで残す（一本ずつ描かない）
  bakeArrow(a) {
    if (!a.groundPinned || Math.abs(a.pos.y - projectileGroundHeight(this.world, a.pos.x, a.pos.z)) > .3) { a.life = 0; return; }
    // 本物の矢は別の束（二百本まで）に写す
    // 11/8 critic60（BL5・八1・山崎）：白い魚の骨のような矢が梯子の列に並んだ。地面に残すのは新しい百二十本（本物は八十本）までにして、古い物から片付ける
    const R = a.real ? 'gArrowsR' : 'gArrows', N = K1221YA ? (a.real ? 24 : 36) : a.real ? 80 : 120;   // 12/21 K1265：地面に残す矢を三割に（飛んでくる矢が残った矢に紛れた）
    if (!this[R]) {
      const im = a.real ? new THREE.InstancedMesh(YUMI.ya, YUMI.arrowMat, K1819 ? N * 2 : N) : new THREE.InstancedMesh(arrowGeometry(), MAT, K1819 ? N * 2 : N);
      if (K1819) im.userData.k19soft = N;
      im.count = 0; im.frustumCulled = false; im.castShadow = false; im.userData.groundArrows = true;   // 12/12 F44：やり直しの掃きの印（battle_retry.js）
      this.scene.add(im);
      this[R] = im; this[R + 'I'] = 0;
    }
    const im = this[R], m = a.mesh;
    m.updateMatrix();
    if (K1819) {
      const i = k1819Slot(this, im, N, '地の矢', 1);
      if (i < 0) { a.k19w = this.time + 1; a.life = Math.max(a.life, 5); return; }   // 枠が映っている矢で一杯：この矢は一本のまま残し、一秒ごとに束の空きを見る
      im.setMatrixAt(i, m.matrix); im.instanceMatrix.needsUpdate = true;
      a.k19w = 0; a.life = 0; return;
    }
    if (im.count >= N) { const e = im.instanceMatrix.array, j = this[R + 'I'] * 16; k1819Note(this, '地の矢', e[j + 12], e[j + 13], e[j + 14], 1); }
    im.setMatrixAt(this[R + 'I'], m.matrix);
    this[R + 'I'] = (this[R + 'I'] + 1) % N;
    im.count = Math.min(N, im.count + 1);
    im.instanceMatrix.needsUpdate = true;
    a.life = 0;   // 一本ずつの形は次のコマで片付く
  },

  updateArrows(dt) {
    updateRain(this, dt);
    const W = this.windAcc(), PW = this.windAcc(true), P0 = this.playerUnit;
    const c0 = this._arrowP0 || (this._arrowP0 = new THREE.Vector3());
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      // 「直前から再開」の写しは何コマかに分けて取るので、飛ぶ矢の持ち主が欠けて戻る事がある（11/9 手取川で止まった）。その矢は捨てる
      if (!a || (!a.stuck && !a.owner)) { try { if (a) this.releaseArrow(i); else this.arrows.splice(i, 1); } catch (e) { this.arrows.splice(i, 1); } continue; }
      a.life -= dt;
      if (a.stuck) {
        if (a.k19w && this.time > a.k19w) this.bakeArrow(a);
        if (a.parent && a.mesh.updateMatrixWorld !== pinnedArrowMatrixWorld
          && (pinLife(this.world.def)) && a.pinScale) {
          // 近い骨入りの体と遠い体を替えても、親の倍率を矢へ重ねない。
          if (pinAxis(this.world.def)) fitPinnedArrow(a);
          else {
            a.parent.getWorldScale(arrowParentScale);
            a.mesh.scale.copy(a.pinScale).divide(arrowParentScale);
          }
        }
        let attached = !a.parent;
        if (a.parent) for (let p = a.parent; p; p = p.parent) if (p === this.scene) { attached = true; break; }
        const s = a.support;
        const lost = !attached || a.host?.gone || s && (s.alive === false || s.opened || s.gone || s.disabled
          || s.k && !inList(this.solids, s)
          || s.levels && !inList(this.interiorRooms, s)
          || s.y0 != null && s.y1 != null && !inList(this.world.missileWood, s));
        const invalid = !a.parent && !s && (!a.groundPinned || Math.abs(a.pos.y - projectileGroundHeight(this.world, a.pos.x, a.pos.z)) > .3);
        const fall = OCHI && a.bone && a.life <= 0;   // 時が経った矢は消さずに抜け落とす
        if (lost || invalid || fall) {
          // 親の局所座標をそのまま原点へ置かず、最後の世界座標から落とす。
          if (a.parent) {
            a.mesh.getWorldPosition(a.prev); a.mesh.getWorldQuaternion(arrowWorldRotation);
            if (pinLife(this.world.def)) this.scene.attach(a.mesh);
            else this.scene.add(a.mesh);
            a.pos.copy(a.prev); a.mesh.quaternion.copy(arrowWorldRotation);
          }
          a.parent = null; a.host = null; a.support = null; a.snapT = 0;
          a.stuck = false; a.groundPinned = false; a.vel.set(0, -1, 0); a.life = 4; if (OCHI) { a.glanced = true; a.bone = false; }
          if (a.pos.y < projectileGroundHeight(this.world, a.pos.x, a.pos.z) - .3) a.life = 0;
        }
      }
      // 倒れた者に刺さった矢は、体が残る間は残す（体を片付ける時に一緒に消す）
      if (a.host && !a.host.isStruct && a.host.alive === false && !a.host.gone && a.life > 0 && a.life < 1e8) a.life = 1e9;
      if (a.life <= 0) { this.releaseArrow(i); continue; }
      // 浅手の者は、肩や腕に刺さった矢の柄を折って戦い続ける（刺さって 2.5〜5 秒後、手の空いた時に。短い折れ口だけ残る）
      if (a.stuck && a.snapT && this.time > a.snapT && a.host) {
        const h = a.host;
        if (!h.alive || h.fleeing) a.snapT = 0;
        else if (!h.atk && !h.swing && !(h.stagger > 0)) {
          a.snapT = 0;
          a.mesh.geometry = arrowStub(); a.mesh.material = MAT;
          if (!h.hit) h.hit = { kind: 'flinch', t: 0, dur: 0.35, from: 'front', side: 1, part: 'arm', res: 'hit' };
          if (h.camD < 25) this.play('wood', h.pos, 0.25);
        }
      }
      if (a.stuck) continue;
      const wind = a.playerWind ? PW : W;
      a.prev.copy(a.pos);
      if (a.acc === 0) a.chk.copy(a.pos);   // 前のコマで当たりを見た（か毎コマ見る）矢は、ここから線を引く
      // 半コマ分の加速度も入れ、遠矢の山なりをコマの長さで崩さない。
      a.pos.addScaledVector(a.vel, dt);
      a.pos.x += wind.x * dt * dt * 0.5; a.pos.z += wind.z * dt * dt * 0.5;
      a.pos.y -= 4.9 * dt * dt;
      a.vel.y -= 9.8 * dt;
      a.vel.x += wind.x * dt; a.vel.z += wind.z * dt;
      // 11/15 K313（全戦の流し・木津川）：刺さった矢が「直前から再開」の後に落ちて飛ぶ矢へ戻ると、持ち主の無い矢が飛ぶ側へ来て落ちていた。捨てる
      if (!a.owner) { try { this.releaseArrow(i); } catch (e) { this.arrows.splice(i, 1); } continue; }
      // 要件51：カメラから遠い撃ち手の矢は、地面・人・塀の当たりを数コマまとめて一本の線で見る（動きは毎コマ。本人の近く60歩では毎コマ）
      const far = !a.real && !a.playerWind && !a.fire && !a.glanced && !a.owner.isPlayer && (a.owner.camD ?? 0) > FAR_SHOT
        && !(P0 && Math.abs(a.pos.x - P0.pos.x) + Math.abs(a.pos.z - P0.pos.z) < 60);
      if (far) { a.acc += dt; if (a.acc < 0.06) continue; }
      a.acc = 0;
      a.mesh.lookAt(a.pos.x + a.vel.x, a.pos.y + a.vel.y, a.pos.z + a.vel.z);
      // 11/17 K365（撃ち合いの質・874×402 の写真）：柄は太さ9mm で、二十歩より先では携帯の画面で一画素に満たず、射た矢が一本も見えなかった。
      //   飛ぶ間だけ、カメラからの遠さに合わせて柄の太さ（長さは変えない）を上げ、画面で細い線として見えるようにする（形・数は同じ）。
      // 12/16 kaito 姉川の写真（空から巨大な槍が一本刺さる）：カメラの目の前（2.5m 内）を飛ぶ矢は画面いっぱいの棒に見えるので、その間だけ描かない（当たり・数は同じ）
      { const cm = this.world?.camRef; if (cm) { const dc = Math.hypot(a.pos.x - cm.position.x, a.pos.y - cm.position.y, a.pos.z - cm.position.z), k = Math.min(3.5, Math.max(1, dc / 9)); if (dc < 2.5) a.mesh.scale.set(1e-4, 1e-4, 1e-4); else a.mesh.scale.set(k, k, 1); } }
      const p0 = c0.copy(a.chk), p1 = a.pos;
      // 前のコマからの線で、地面・木・盾も人より先に拾う。
      const cover = projectileCover(this, p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, a.owner);
      const wq = cover.q, wall = cover.object;
      // 人：矢の通り道（前のコマからの線）に一番近い所で、体の筒に入ったか
      const c = this._arrowHitWork || (this._arrowHitWork = {});
      c.hit = null; c.hq = 2; c.hy = 0; c.owner = a.owner; c.time = this.time;
      c.x = p0.x; c.y = p0.y; c.z = p0.z;
      c.vx = p1.x - p0.x; c.vy = p1.y - p0.y; c.vz = p1.z - p0.z;
      c.l2 = c.vx * c.vx + c.vz * c.vz || 1e-6;
      if (!a.glanced) this.forNear((p0.x + p1.x) * 0.5, (p0.z + p1.z) * 0.5, Math.hypot(c.vx, c.vz) * 0.5 + 0.7, arrowHitCandidate, c);
      const { hit, hq, hy } = c;
      // 体の筒に入った矢は当たる。陣形や暗さで当たった矢を消さない。
      if (hit && hq <= wq) {
        a.pos.set(p0.x + (p1.x - p0.x) * hq, hy, p0.z + (p1.z - p0.z) * hq);
        if (hit.team === a.team && !this.world.def.friendlyProjectiles) { a.glanced = true; a.vel.multiplyScalar(0.15); a.vel.y = -1; continue; }
        const rec = a.hitResult;
        rec.res = null; rec.horse = null; a.hitOptions.y = hy;
        // K708 に足す：兵（名のある者・大将・本人でない敵）の体に刺さった兵の矢は、半ばはその一本で倒れる（首・胸・腹に立った矢。残りは手傷のまま戦う）
        let adm = a.dmg;
        // 12/05 クラウド 山崎の持ち主（act bot --mobile 651・667秒 倒れ★★＝段5 で阿閉の隊の弓が五〜十m から六連）：矢は群の本人への倍（dmgMultPlayer）が効かず、
        //   命が減った時の弱めが弓にだけ届かなかった。world に arrowGroupMult を立てた戦だけ、本人に立つ矢に群の本人への倍を掛ける（軽くする向きだけ。立てない戦は今まで通り）
        if (hit.isPlayer && this.world.def.arrowGroupMult) { const pg = a.owner.group; if (pg && pg.dmgMultPlayer != null) adm *= Math.min(1, pg.dmgMultPlayer / (pg.dmgMult || 1)); }
        if (!K708V_OLD && !a.owner.isPlayer && hit.team !== a.team && !hit.isPlayer && !hit.name && !hit.isTaisho && !hit.invuln && !hit.isStruct && hit.hp > 0 && Math.random() < 0.55) adm = Math.max(adm, hit.hp * 1.05 + 1);
        this._k708R = (this._k708R || 0) + 1; a.hitOptions.raw = adm; try { this.damage(hit, adm, a.owner, a.hitOptions); } finally { this._k708R--; }   // K708：本物の矢の当たり
        if (a.owner.isPlayer && !a.notified) { a.notified = true; this.hooks.onPlayerArrow?.(hit, rec.res); }
        if (rec.res === 'armor') {
          // 甲冑に弾かれて落ちる（小札に当たる高く短い音）
          a.glanced = true;
          if (hit.camD < 40) this.play('kin', a.pos, 0.35);
          a.vel.set(-a.vel.x * 0.15 + (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, -a.vel.z * 0.15 + (Math.random() - 0.5) * 3);
          a.pos.addScaledVector(a.vel, 0.02);
        } else if (rec.res !== 'hit') { this.releaseArrow(i); }
        else {
          // 刺さったまま残る（倒れれば体と一緒に）
          const L = Math.hypot(a.vel.x, a.vel.y, a.vel.z) || 1;
          // 12/18 kaito「刺さった矢が深すぎて見えない」：当たりの点は体の真ん中の線なので、鏃を 12cm 奥へ進めると胴の裏まで抜けて柄が胴に隠れた。
          //   真ん中の手前 7cm（胴の表から 7cm ほど入った所）で止め、柄と羽根を見せる（馬は今のまま）。?k1218arrow=0 で前
          a.pos.addScaledVector(a.vel, (K1218ARROW && !rec.horse ? -0.07 : 0.12) / L);
          const parent = rec.horse || armorFrame(hit);
          const bone = OCHI && !rec.horse ? boneOf(hit, a) : null;
          if (bone) this.pinArrow(a, hit.isPlayer ? 9 : 40, bone);
          else if (OCHI && !rec.horse) dropArrow(a, L);
          else if (!parent) { a.vel.set(0, -1, 0); a.life = 4; }
          else this.pinArrow(a, 50, parent);
          a.host = (OCHI ? bone : parent) && !rec.horse ? hit : null; a.bone = !!bone;
          if ((!OCHI || bone) && !rec.horse && !hit.isPlayer && hit.alive && hit.hp > hit.maxHp * 0.45 && !hit.mounted && Math.random() < 0.6) a.snapT = this.time + 2.5 + Math.random() * 2.5;
          if (hit.camD < 40) this.play('thunk', hit.pos, 0.35);   // 刺さる鈍い音
        }
        continue;
      }
      if (wq <= 1) {
        // 当たりの中から出た矢には刺さる面がない。その場で空中に固定しない。
        if (wq <= 1e-6) { this.releaseArrow(i); continue; }
        const L = Math.hypot(a.vel.x, a.vel.y, a.vel.z) || 1;
        a.pos.set(p0.x + (p1.x - p0.x) * wq, p0.y + (p1.y - p0.y) * wq, p0.z + (p1.z - p0.z) * wq);
        this._impactArrow = true;   // K621 P1①：土に落ちた矢は「トッ」（弾の土の音と分ける）
        this.projectileImpact(a.pos.x, a.pos.y, a.pos.z, cover.type, -a.vel.x / L, -a.vel.z / L);
        this._impactArrow = false;
        if (a.owner.isPlayer && !a.notified) { a.notified = true; this.hooks.onPlayerArrow?.(null, 'cover'); }
        a.pos.addScaledVector(a.vel, (T11A ? 0.045 : 0.08) / L);   // 束11：板や木へは鏃の長さほど（4.5cm）
        // 板塀や木には、当たった物を記録する。壊れれば次のコマで落ちる。
        const pinned = this.pinArrow(a, 40, cover.host, wall);
        if (cover.host) a.host = wall;
        if (pinned && !wall) this.bakeArrow(a);
        if (a.fire && wall?.isStruct) this.igniteStruct(wall, a.pos);
        continue;
      }
      const gy = this.world.heightAt(a.pos.x, a.pos.z);
      // 自分の近く（6m）をかすめて落ちる矢は、その所で風切りが鳴る（射た所の音だけでは、矢の雨の怖さが伝わらない）
      const P = this.playerUnit;
      if (!a.whist && P && a.team !== P.team && Math.abs(a.pos.x - P.pos.x) + Math.abs(a.pos.z - P.pos.z) < 13 && Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z) < 9) { a.whist = true; this.play('arrow', a.pos, 1.4); }   // 弓のヒュンを九歩の内まで（BV 11/6）
      // 降ってくる矢の下の者は身をすくめる（一本ごとに毎コマは見ず、落ちる手前の一度だけ）
      if (!a.ducked && a.vel.y < -4 && a.pos.y - gy < 6) {
        a.ducked = true;
        this.forNear(a.pos.x, a.pos.z, 4, (o) => { if (o.alive && o.team !== a.team && !o.isPlayer && !o.mounted && !o.atk && !o.swing) o.duckT = this.time + 1 + Math.random() * 0.8; });
        if (this.lethal) lethalNearMiss(this, a.pos.x, a.pos.z, a.team, 'arrow', 3);
        if (this.missile) missileNear(this, a.pos.x, a.pos.z, a.team, 'arrow', 3, a.owner);
      }

    }
    // 残る矢は新しい百二十本まで（山崎の見直し：梯子のような矢の列を残さない）。
    let n = 0;
    for (let i = this.arrows.length - 1; i >= 0; i--) if (this.arrows[i].stuck && ++n > 120) { const a = this.arrows[i]; if (a.parent) a.mesh.getWorldPosition(a.prev); else a.prev.copy(a.pos); if (K1819 && n <= 200 && k1819Seen(this, a.prev.x, a.prev.y, a.prev.z, 1)) continue; k1819Note(this, '刺さった矢', a.prev.x, a.prev.y, a.prev.z, 1); this.releaseArrow(i); }
  },
  // 持ち場と配列の順は違うことがある。一コマに隊ごと一度だけ表を詰め、使い回す。
  gunSlots(g) {
    const slots = g._gunSlots || (g._gunSlots = []);
    if (g._gunSlotsAt !== this.time) {
      g._gunSlotsAt = this.time; slots.length = 0;
      for (const u of g.units) slots[u.slot] = u;
    }
    return slots;
  },
  // 鉄砲の段の入れ替わり：撃った者は後ろへ下がって込め直し、次の者が前に出る
  gunRotate(u) {
    const g = u.group;
    u.salvoAt = null;
    if (!g || !g.isGun || !g.front) return;
    const { cols, R } = g.layout(g.initial);
    if (R <= 1 || u.slot >= g.initial) return;
    const s = g.gunSlot(u.slot, g.initial, cols);
    if (s.row === 0) {
      let k = (s.k + 1) % s.cnt;
      for (let i = 0; i < s.cnt; i++) {
        const next = this.gunSlots(g)[s.col + k * cols];
        if (next && next.alive && next.type === 'gun' && !next.sidearm && !next.fleeing && !next.woundOut && !next.rearWound && !next.noTarget && next.gunAmmo !== 0) break;
        k = (k + 1) % s.cnt;
      }
      g.front[s.col] = k;
    }
  },
  // 鉄砲の段で、今この者が撃つ番か（前の段にいて、持ち場に着いている）
  gunMayFire(u) {
    const g = u.group;
    if (!g || !g.isGun || !g.front || u.slot >= g.initial) return true;
    if (!(g.order === 'hold' || g.order === 'yari' || g.order === 'follow' || g.order === 'move')) return true;
    const { cols, R } = g.layout(g.initial);
    if (R <= 1) return true;
    return g.gunSlot(u.slot, g.initial, cols).row === 0;
  },

  // 鉄砲の段で持ち場を守っている隊か
  gunGated(g) {
    if (!g.isGun || !g.front || g.gunRanks() <= 1) return false;
    return g.order === 'hold' || g.order === 'yari' || g.order === 'follow' || g.order === 'move';
  },

  // 弾が届く先まで味方を調べる。的より奥の味方にも、外れ弾が届く。
  allyInLine(u, t, d, aim = null) {
    const tp = aim || t.pos;
    // 11/5 kaito BQ「鉄砲隊が構えるだけで撃たない」：的の奥の遠い味方（乱戦の向こう側）までは見ない。的の少し先まで
    // 12/05 クラウドか（kaito 12/04「鉄砲隊が目の前にいても撃っていない」）：三方ヶ原・姉川で届く敵がいるのに撃たない秒の六〜九割が
    //   この「味方の陰」だった。外れの幅を五十m で一・八m と広く見て、的の八m 奥まで見ていた→五十m で一m・的の三m 奥まで（?kkage=old で前）
    // 12/05 クラウドせ（同 kaito「平地の戦でも鉄砲で前線を崩す」）：兵の鉄砲は、的のそば八m の内で斬り合う味方（前線）を射線の邪魔に数えず、前線の敵を撃つ（味方へ当たっても傷は無い・?teppo1205=0 で前）
    const L = Math.min(100, d + (KAGE_OLD ? 8 : 3)), near5 = !TEPPO1205_OLD && !u.isPlayer ? Math.max(d * 0.55, d - 8) : 1e9;
    if (d <= 0.8) return false;
    const fx = (tp.x - u.pos.x) / d, fz = (tp.z - u.pos.z) / d;
    const c = this.cell, M0 = KAGE_OLD ? 0.55 : 0.42, MK = KAGE_OLD ? 0.025 : 0.012, margin = M0 + L * MK;
    const endX = u.pos.x + fx * L, endZ = u.pos.z + fz * L;
    const x0 = Math.floor((Math.min(u.pos.x, endX) - margin) / c), x1 = Math.floor((Math.max(u.pos.x, endX) + margin) / c);
    const z0 = Math.floor((Math.min(u.pos.z, endZ) - margin) / c), z1 = Math.floor((Math.max(u.pos.z, endZ) + margin) / c);
    const half = c * Math.SQRT1_2;
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const cx = (i + 0.5) * c - u.pos.x, cz = (j + 0.5) * c - u.pos.z;
      const alongCell = cx * fx + cz * fz;
      // 外れ弾も百メートルまで調べるが、射線から離れた升は読まない。
      if (alongCell < -half || alongCell > L + half || Math.abs(cx * fz - cz * fx) > margin + half) continue;
      const cq = this.gridCell(i, j);
      if (cq < 0) continue;
      for (let k = this.gStart[cq], end = this.gStart[cq + 1]; k < end; k++) {
        const o = this.gList[k];
        if (o === u || !o.alive || o.team !== u.team) continue;
        const ox = o.pos.x - u.pos.x, oz = o.pos.z - u.pos.z;
        const along = ox * fx + oz * fz;
        if (along < 0.8 || along > L || along > near5) continue;
        const y = u.pos.y + 1.46 + ((tp.y ?? u.pos.y) + (t.mounted ? RIDE.y : 0) + 1.2 - u.pos.y - 1.46) * along / d;
        if (y < o.pos.y - 0.3 || y > o.pos.y + (o.mounted ? RIDE.y + 1.72 : 1.72) + 0.3) continue;
        if (Math.abs(ox * fz - oz * fx) < M0 + along * MK) return true;
      }
    }
    return false;
  },

  // ---------------- 狭間・柵ごしに撃つ ----------------
  // 塀・柵の上の高さ
  wallTop(s, x, z) { return this.world.heightAt(x, z) + (s.h || (RX_WALL.test(s.name || '') ? 3 : 2.1)); },
  // u から tp へ撃つ線を、自分の方の塀・柵がさえぎるか（さえぎる物を返す。無ければ null）
  // 狭間の後ろに立つ者はその穴から、柵のすぐ後ろ（筒先が柵の外へ出る所）の者は柵の隙間から、櫓や石垣の上の者は塀の上越しに撃てる
  shotBlocked(u, tp) {
    const eye = u.pos.y + (u.mounted ? RIDE.y : 0) + 1.46;
    const L = Math.hypot(tp.x - u.pos.x, tp.z - u.pos.z) || 1;
    // K733（設楽原の柵の区画が多い）：撃つ線の囲みと区画の囲みが離れていれば交わらない（segHit と同じ答え・先に落とすだけ）
    const lx0 = Math.min(u.pos.x, tp.x), lx1 = Math.max(u.pos.x, tp.x), lz0 = Math.min(u.pos.z, tp.z), lz1 = Math.max(u.pos.z, tp.z);
    // 12/27 F72 ?f72act=1（既定切）：撃つ者ごとに全部の塀・柵（設楽原は千余り）を回して味方の側と囲みを調べていた。コマに一度、側ごとに
    //   「区画のある物」と囲みの四つの数を同じ順で並べ、囲みの外れを先に落とす。生き死に・開きは今まで通り一つずつ今の値で見る（答えと順は同じ）
    const SS = F72ACT ? f72SegList(this, u.team) : this.structs;
    for (let is = 0; is < SS.length; is++) { const s = SS[is];   // K738：番号で読む（撃つ者ごとに呼ぶ・同じ順）
      if (F72ACT) { const B = SS._b, k = is * 4; if (B[k + 1] < lx0 || B[k] > lx1 || B[k + 3] < lz0 || B[k + 2] > lz1 || s.seg !== SS._g[is]) { if (s.seg === SS._g[is]) continue; } }
      if (!s.alive || s.opened || !s.seg || s.team !== u.team) continue;
      const g = s.seg;
      if ((g[0] < g[2] ? g[2] : g[0]) < lx0 || (g[0] < g[2] ? g[0] : g[2]) > lx1 || (g[1] < g[3] ? g[3] : g[1]) < lz0 || (g[1] < g[3] ? g[1] : g[3]) > lz1) continue;
      const q = segHit(u.pos.x, u.pos.z, tp.x, tp.z, s.seg);
      if (q < 0) continue;
      const cx = u.pos.x + (tp.x - u.pos.x) * q, cz = u.pos.z + (tp.z - u.pos.z) * q;
      if (RX_FENCE.test(s.name || '') && q * L < (K644_OLD ? 1.1 : this._gh ? 40 : 12)) continue;
      if (this._gh && /杭/.test(s.name || '')) continue;   // 12/08 K826：鉄砲の戦では、自分の側の柵は四十m の内なら杭の間から撃つ・低い杭は越して撃つ   // K644：自分の側の柵は十二m の内なら杭の間から撃つ（二の柵・三の柵の鉄砲が一の柵に塞がれて撃てなかった）
      const lineY = eye + ((tp.y ?? u.pos.y) + 1.2 - eye) * q;
      if (lineY > this.wallTop(s, cx, cz) + 0.25) continue;
      const m = u.sama;
      // 狭間の穴を抜ける線（穴の正面から 55 度まで。斜めに撃つと、塀を越す所は穴の真ん中から少しずれる）
      if (m && m.s === s && this.atLoop(u) && this.samaAims(m, u.loopSide, tp, u.range) && Math.hypot(cx - m.x, cz - m.z) < 0.5 && Math.abs(lineY - eye) < 0.5) continue;
      return s;
    }
    return null;
  },
  // o が u から見て、敵方の塀の向こうに隠れているか（狭間に付いた者・塀より高い所の者は見える。柵は透けて見える）
  hiddenBehind(u, o) {
    if (o.isStruct) return false;
    // 11/9 重さ：柵でない塀の一覧はコマに一度だけ作る（敵探しの候補ごとに全部の塀の名を正規表現で調べていた。高遠で一コマの約 2.5%）
    if (this._hbFrame !== this.frameNo || this._hbSrc !== this.structs || this._hbN !== this.structs.length) {
      this._hbFrame = this.frameNo; this._hbSrc = this.structs; this._hbN = this.structs.length;
      const w = this._hbWalls || (this._hbWalls = []); w.length = 0;
      for (const s of this.structs) if (s.seg && !RX_FENCE.test(s.name || '')) w.push(s);
    }
    const lx0 = Math.min(u.pos.x, o.pos.x), lx1 = Math.max(u.pos.x, o.pos.x), lz0 = Math.min(u.pos.z, o.pos.z), lz1 = Math.max(u.pos.z, o.pos.z);
    for (let iw = 0, HW = this._hbWalls; iw < HW.length; iw++) { const s = HW[iw];   // K738：番号で読む（敵探しの候補ごとに呼ぶ・同じ順）
      if (!s.alive || s.opened || s.team === u.team || s.team !== o.team) continue;
      const g = s.seg;
      if (Math.max(g[0], g[2]) < lx0 || Math.min(g[0], g[2]) > lx1 || Math.max(g[1], g[3]) < lz0 || Math.min(g[1], g[3]) > lz1) continue;
      const q = segHit(u.pos.x, u.pos.z, o.pos.x, o.pos.z, s.seg);
      if (q < 0) continue;
      const cx = u.pos.x + (o.pos.x - u.pos.x) * q, cz = u.pos.z + (o.pos.z - u.pos.z) * q;
      const eye = u.pos.y + (u.mounted ? RIDE.y : 0) + 1.46;
      const targetY = o.pos.y + (o.mounted ? RIDE.y : 0) + 1.5;
      const lineY = eye + (targetY - eye) * q;
      const m = o.sama;
      if (m && m.s === s && this.atLoop(o) && this.samaAims(m, o.loopSide, u.pos, Infinity) && Math.hypot(cx - m.x, cz - m.z) < 0.5 && Math.abs(lineY - targetY) < 0.5) continue;
      if (lineY > this.wallTop(s, cx, cz)) continue;
      return true;
    }
    return false;
  },
  // 狭間・柵ぎわの持ち場に着いているか
  atLoop(u) { if (u.loopWall && (!u.loopWall.alive || u.loopWall.opened)) this.freeSama(u); return !!u.loopP && Math.hypot(u.loopP.x - u.pos.x, u.loopP.z - u.pos.z) < 0.55; },
  // 塀の区画の狭間（bhelp の attachSama や wallLine の sama で決まる。無ければ 1.5m ごと＝塀の形の穴と同じ割り方）
  samasOf(s) {
    if (s.sama) return s.sama;
    s.sama = [];
    // 狭間のあるのは城の塀だけ（寺の築地塀・柵・門には無い）
    if (!(s.samaStep || s.name === '塀') || s.gate !== undefined || s.port) return s.sama;
    const [ax, az, bx, bz] = s.seg, L = Math.hypot(bx - ax, bz - az) || 1;
    const n = Math.max(1, Math.round(L / (s.samaStep || 1.5)));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      s.sama.push({ s, x: ax + (bx - ax) * t, z: az + (bz - az) * t, kind: s.samaStep ? null : i % 2 ? 'bow' : 'gun', nx: -(bz - az) / L, nz: (bx - ax) / L, by: null });
    }
    return s.sama;
  },
  // 狭間 m から tp を狙えるか（穴の正面から 55 度まで・届く所）。side は兵の立つ側
  samaAims(m, side, tp, range) {
    const dx = tp.x - m.x, dz = tp.z - m.z, d = Math.hypot(dx, dz) || 1;
    return -(dx * m.nx + dz * m.nz) * side / d > 0.57 && d <= range + 1;
  },
  freeSama(u) {
    if (u.sama && u.sama.by === u) u.sama.by = null;
    u.sama = null; u.loopP = null; u.loopWall = null;
  },
  // 撃つ持ち場：柵なら、撃つ線が柵を越す所のすぐ後ろ。塀なら、近くの空いた狭間の真後ろ（一人ずつ）
  loopPost(u, tp, wb) {
    if (!wb.alive || wb.opened) { this.freeSama(u); return null; }
    if (RX_FENCE.test(wb.name || '')) {
      const [ax, az, bx, bz] = wb.seg, dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, L = Math.sqrt(l2);
      const q = segHit(u.pos.x, u.pos.z, tp.x, tp.z, wb.seg);
      const t = q < 0 ? 0.5 : Math.max(0.08, Math.min(0.92, (((u.pos.x + (tp.x - u.pos.x) * q) - ax) * dx + ((u.pos.z + (tp.z - u.pos.z) * q) - az) * dz) / l2));
      const nx = -dz / L, nz = dx / L;
      const sd = (u.pos.x - ax) * nx + (u.pos.z - az) * nz > 0 ? 1 : -1;
      const nearest = Math.max(0, Math.min(1, ((u.pos.x - ax) * dx + (u.pos.z - az) * dz) / l2));
      let bestX = 0, bestZ = 0, bd = 49, found = false;
      // 射線の交点と、近い区画の左右を少数だけ調べる。候補の入れ物は作らない。
      for (let i = 0; i < 5; i++) {
        const f = i === 0 ? t : Math.max(0, Math.min(1, nearest + (i - 2.5) * 1.5 / L));
        const x = ax + dx * f + nx * sd * 0.65, z = az + dz * f + nz * sd * 0.65;
        const d2 = (x - u.pos.x) ** 2 + (z - u.pos.z) ** 2;
        if (d2 >= bd || !this.world.walkable(x, z)) continue;
        const point = u._loopCandidate || (u._loopCandidate = { x: 0, z: 0 });
        point.x = x; point.z = z;
        if (this.wallBetween(u.pos, -1, point)) continue;
        const crossing = segHit(x, z, tp.x, tp.z, wb.seg);
        if (crossing < 0 || crossing * Math.hypot(tp.x - x, tp.z - z) >= 1.1) continue;
        bd = d2; bestX = x; bestZ = z; found = true;
      }
      if (!found) { this.freeSama(u); return null; }
      if (u.sama) this.freeSama(u);
      const point = u._loopPoint || (u._loopPoint = { x: 0, z: 0 });
      point.x = bestX; point.z = bestZ; u.loopP = point; u.loopWall = wb; u.loopT = this.time;
      return u.loopP;
    }
    let m = u.sama;
    if (m && !(!m.s.opened && m.s.alive && m.by === u && this.samaAims(m, u.loopSide, tp, u.range))) { this.freeSama(u); m = null; }
    if (!m && !(u.samaSeekT > this.time)) {
      u.samaSeekT = this.time + 0.4 + Math.random() * 0.3;
      let best = null, bd = 196, bs = 1;
      for (const s of this.structs) {
        if (!s.alive || s.opened || !s.seg || s.team !== u.team || distToSeg(u.pos.x, u.pos.z, s.seg) > 14) continue;
        for (const c of this.samasOf(s)) {
          if (c.by && c.by !== u && c.by.alive && c.by.sama === c) continue;
          const side = (u.pos.x - c.x) * c.nx + (u.pos.z - c.z) * c.nz > 0 ? 1 : -1;
          if (!this.samaAims(c, side, tp, u.range)) continue;
          // 鉄砲は鉄砲狭間、弓は矢狭間を先に選ぶ
          const k = (c.x - u.pos.x) ** 2 + (c.z - u.pos.z) ** 2 + (c.kind && c.kind !== u.type ? 16 : 0);
          if (k < bd) { bd = k; best = c; bs = side; }
        }
      }
      if (best) {
        if (u.sama) this.freeSama(u);
        best.by = u; u.sama = best; u.loopSide = bs;
        const point = u._loopPoint || (u._loopPoint = { x: 0, z: 0 });
        point.x = best.x + best.nx * bs * 0.64; point.z = best.z + best.nz * bs * 0.64; u.loopP = point; u.loopWall = best.s;
      }
      m = best;
    }
    if (!m) return null;
    u.loopT = this.time;
    return u.loopP;
  },

  // 前の段にいる鉄砲か
  gunFront(u) {
    const g = u.group;
    if (g.salvoOnly && u.salvoAt !== g.salvoAt) return false;
    const { cols } = g.layout(g.initial);
    return u.slot >= g.initial || g.gunSlot(u.slot, g.initial, cols).row === 0;
  }
};

const K1218ARROW = !(typeof location !== 'undefined' && /[?&]k1218arrow=0\b/.test(location.search));
// 12/27 文句の束3 の残り（kaito2・docs/specs/monku_taba3y_ya_1227.md）：地に刺さった矢が「縦にまっすぐ何十本も立つ・竹ひごの林」。
//   根＝体・柵から外れた矢と具足に弾かれた矢は真下の速さ (0,-1,0) で落ち、射られた矢と同じ「土へ刺す」道を通って真っ直ぐ立つ。
//   勢いの無い矢（12m/s 未満・射た矢は 30m/s 以上）は刺さず、地の傾きに沿って寝かせる。?try=1 か ?mk1228y=1 の時だけ（?mk1228y=0 で前）
const MK1228Y = typeof location !== 'undefined' && /[?&](try|mk1228y)=1(&|$)/.test(location.search) && !/[?&]mk1228y=0(&|$)/.test(location.search);
const T11A = !(typeof location !== 'undefined' && /[?&]t11=0\b/.test(location.search));
const K708V_OLD = typeof location !== 'undefined' && /[?&]k708v=0\b/.test(location.search);   // 測り比べ用（K708 に足す の前の込め直し・矢）
const K652T_OLD = typeof location !== 'undefined' && /[?&]k652told\b/.test(location.search);   // 測り比べ用
const K644_OLD = typeof location !== 'undefined' && /[?&]k644old\b/.test(location.search);   // 測り比べ用（前の鉄砲）
const GG551_OLD = typeof location !== 'undefined' && /[?&]gg551=old\b/.test(location.search);   // 本人の弾も gunGuard で割る前の形
const TEPPO1205_OLD = typeof location !== 'undefined' && /[?&]teppo1205=0\b/.test(location.search);   // 測り比べ用（12/05 の前の込め）
const KAGE_OLD = typeof location !== 'undefined' && /[?&]kkage=old\b/.test(location.search);   // 測り比べ用（12/05 前の「味方の陰」の幅）
function collectBulletCandidate(u, list) { list.push(u); }
