// 矢の雨：弓組の一斉射ちで、数十本の矢が高く上がり、上からばらけて降る（kaito 10/14）
// 飛ぶ矢も刺さった矢も InstancedMesh 一つずつ。降る前に地面へ暗い影が濃くなり、上を見れば黒い群れが見える。
// 下にいる者には敵味方とも当たる（痛手と怯み。盾・甲冑で防ぐ。重なると危ない）。兵への当たりは一度の雨で八人まで。
import * as THREE from 'three';
import { K1819, k1819Note, k1819Slot } from './k1819_cap.js';
import { arrowGeometry, MAT } from './units_model.js';
import { K621YA } from './k621_p1.js';
import { projectileCover, projectileGroundHeight } from './projectile_cover.js';
import { localClear } from './army_local_way.js';
import { lethalNearMiss } from './lethal.js';
import { missileNear, missileShielded } from './missile.js';
import { f72Inst } from './f72_rows.js';   // 12/19 F72（?f72rows=1 の時だけ）：数だけ書いた写しの束は、その数までだけ GPU へ送る

// 12/22 P12 遊んだ人の声「矢が刺さりすぎてどこに矢があるか分からない」（K1265 の矢の雨の側）：雨で地面に残す矢を二百→六十本、残る割合を 35→15% に。?k1221ya=0 で前
const K1221YA = typeof location === 'undefined' || !/[?&]k1221ya=0(&|$)/.test(location.search);
const FLY_MAX = 240, STUCK_MAX = K1221YA ? 60 : 200, G = 9.8;   // 11/8 critic60 姉川 39：地に突き立った矢が何十本も黒い線になって残った。残す数を減らす
const Z = new THREE.Vector3(0, 0, 1), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
let SHADOW_TEX = null, SHADOW_GEO = null;
const F54_DRAPE = !(typeof location !== 'undefined' && /[?&]f54tri=0/.test(location.search));   // 12/12 F54 続き：矢の雨の影を地面の起伏に沿わせる
// 12/19 クラウド F74（1.11 黒い三角・九つの家の二本目・?f74tri=1・既定は切）：降る前の影（黒の 0.8）が、倒れた兵の指物や槍の日の影に重なると、
//   影の中が真っ黒（三色とも 10 前後）の矢じり形の三角になった（蒲生 s10 300 秒ほか、九つの家の 16 戦）。影の色を暗い土の色にし、濃さを 0.55 までにする
//   （明るい地面は 150→90 前後に暗くなり知らせは残る。日の影は黒にならず、影の外と同じ濃さの比になる）。形・数・描く回数は同じ。
const F74_ON = () => (typeof location !== 'undefined' && /[?&]f74tri=1/.test(location.search)) || !!globalThis.__apx?.f74tri;   // 12/24：実行時の口（globalThis.__apx.f74tri）も OR。影の色は作る時・濃さは毎コマ読む
// 12/20 F59（?f59haze=1・既定は切）：降る前の影（透ける物の列の renderOrder 2）より先に描かれた透ける物（硝煙・土煙の束〔smokeBatch・Points〕・霞の幕・火・兵の束）の上に、
//   影が後から重なると、地面の深さの画素（煙の後ろが地面）だけが暗くなり、兵の深さの画素（煙に包まれた兵）は暗くならない。煙の明るさのまま残った兵が
//   影の中に淡い灰色の人形として浮いた（iPhone 今福 404 秒・人形 133＝影なしと同じ、まわりの地面 118→61）。火の明かりも影で暗く沈んだ。
//   影を地面の跡（-1.2〜-1）の後・ほかの透ける物（0 から）の前に描き、煙・火・兵は影を描いた地面の上へ同じに重ねる。形・数・描く回数は同じ
const F59_HAZE = typeof location !== 'undefined' && /[?&]f59haze=1(&|$)/.test(location.search);
// 12/27 F86 ?f86wa（既定は切）：近い所に落ちる斉射の危ない所の輪（半透けの暗い縞）が二重三重に重なり、真っ黒の弧の帯に見えた（花沢 d05）。
//   前の輪の中に中心がある輪は重ねて出さない（当たり・逃げ道の案内は変えない）
const F86WA = () => (typeof location !== 'undefined' && /[?&]f86wa=1(&|$)/.test(location.search)) || !!globalThis.__f86wa;
const F54_TRI = !(typeof location !== 'undefined' && /[?&]f54tri=0/.test(location.search)), F54_UP = new THREE.Vector3(0, 1, 0), F54_N = new THREE.Vector3();   // 12/12 F54：矢の雨の影を坂に寝かせる
function shadowTex() {
  if (SHADOW_TEX) return SHADOW_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  SHADOW_TEX = new THREE.CanvasTexture(c);
  return SHADOW_TEX;
}

// 危険な側だけを縞で囲み、外周の太い破線で安全な外側と区別する。
// 中央は空けたまま、五組で形と材質を使い回す。
function dangerGeometry() {
  const vertices = [], colors = [];
  const dark = new THREE.Color(0x0d0b09), light = new THREE.Color(0x3a3127);   // 11/2：黄と黒の縞は道の柄が崩れた絵に見えた（稲生）。矢の群れの影の濃淡に
  const band = (a, b, inner, outer, color, skew = 0) => {
    const ax = Math.sin(a) * inner, az = Math.cos(a) * inner;
    const bx = Math.sin(a + skew) * outer, bz = Math.cos(a + skew) * outer;
    const cx = Math.sin(b + skew) * outer, cz = Math.cos(b + skew) * outer;
    const dx = Math.sin(b) * inner, dz = Math.cos(b) * inner;
    vertices.push(ax, 0, az, bx, 0, bz, cx, 0, cz, ax, 0, az, cx, 0, cz, dx, 0, dz);
    for (let i = 0; i < 6; i++) colors.push(color.r, color.g, color.b);
  };
  for (let i = 0; i < 96; i++) {
    const a = i * Math.PI / 48, b = (i + 1) * Math.PI / 48;
    band(a, b, .85, .93, i % 2 ? light : dark, .035);
    if (i % 6 < 4) {
      band(a, b, .94, .955, dark);
      band(a, b, .985, 1, dark);
      band(a, b, .955, .985, light);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

function drapeCue(army, mesh, x, z, radius, angle = 0) {
  const pos = mesh.geometry.attributes.position, flat = mesh.userData.flat;
  const sin = Math.sin(angle), cos = Math.cos(angle);
  for (let i = 0; i < pos.count; i++) {
    const a = flat[i * 3] * radius, b = flat[i * 3 + 2] * radius;
    const wx = x + a * cos + b * sin, wz = z - a * sin + b * cos;
    pos.setXYZ(i, wx, army.world.heightAt(wx, wz) + .16, wz);
  }
  pos.needsUpdate = true;
}

function state(army) {
  if (army._rain) return army._rain;
  const fly = new THREE.InstancedMesh(arrowGeometry(), MAT, FLY_MAX);
  fly.count = 0; fly.frustumCulled = false; fly.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const stuck = new THREE.InstancedMesh(arrowGeometry(), MAT, K1819 ? STUCK_MAX * 2 : STUCK_MAX);
  if (K1819) stuck.userData.k19soft = STUCK_MAX;
  stuck.count = 0; stuck.frustumCulled = false;
  // 矢の本体だけを描く。空や兵に重なる拡大した黒い棒は足さない。
  const natural = !!army.world.def.naturalArrowRain;
  // 落ちる所の点々（一本ごとの落ちる先に、降るにつれ濃く大きくなる黒い点）
  if (!SHADOW_GEO) { SHADOW_GEO = new THREE.PlaneGeometry(1, 1); SHADOW_GEO.rotateX(-Math.PI / 2); }
  const dots = new THREE.InstancedMesh(SHADOW_GEO, new THREE.MeshBasicMaterial({ map: shadowTex(), color: 0x000000, transparent: true, opacity: natural ? 0.2 : 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), FLY_MAX);
  dots.count = 0; dots.frustumCulled = false; dots.instanceMatrix.setUsage(THREE.DynamicDrawUsage); dots.renderOrder = 2;
  army.scene.add(fly); army.scene.add(stuck); army.scene.add(dots);
  // 斜面の縞が地面に埋もれないようにする。兵との前後関係は保つ。
  const cueMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthTest: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
  const ringGeo = dangerGeometry();
  const rings = Array.from({ length: 5 }, () => {
    const mesh = new THREE.Mesh(ringGeo.clone(), cueMat);
    mesh.userData.flat = ringGeo.attributes.position.array;
    mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 3; army.scene.add(mesh); return mesh;
  });
  ringGeo.dispose();
  // 同時に降る五組分を支度する。斉射のたびに影の形・材質を作って捨てない。
  const shadows = Array.from({ length: 5 }, () => {
    const mat = new THREE.MeshBasicMaterial({ map: shadowTex(), color: F74_ON() ? 0x2e2519 : 0x000000, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    // 12/12 F54 続き：影は地面の起伏に沿わせる網（10×10 升）にする。平らな板は曲がった坂で地面に半分埋まり、交わりの線が角ばった黒い多角形と明るい穴に見えた（花倉 i01・岩剣 s09）
    const geo = F54_DRAPE ? new THREE.PlaneGeometry(1, 1, 10, 10).rotateX(-Math.PI / 2) : SHADOW_GEO;
    if (F54_DRAPE) { geo.userData.flat = geo.attributes.position.array.slice(); geo.attributes.position.setUsage(THREE.DynamicDrawUsage); }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false; mesh.renderOrder = F59_HAZE ? -0.9 : 2; army.scene.add(mesh); return mesh;
  });
  for (const o of [fly, stuck, dots, ...rings, ...shadows]) o.userData.rainPart = true;   // やり直しの後、今の束でない物を外す印（battle_retry.js F44STD）
  return (army._rain = { fly, stuck, dots, rings, shadows, shadowPool: shadows.slice(), cueAt: 0, list: [], stuckN: 0, volleys: [] });
}

// 空の束も場面へ置き、開戦前の絵の組み立てに含める。矢も危険の印もまだ出さない。
export function prepareRain(army) {
  if (!army.world.def.noArrowRain) state(army);
}

export function disposeRain(army) {
  const R = army._rain;
  if (!R) return;
  for (const mesh of [R.fly, R.stuck, R.dots, ...R.rings, ...R.shadows]) {
    mesh.removeFromParent();
    mesh.dispose?.();
  }
  R.dots.material.dispose();
  for (const ring of R.rings) ring.geometry.dispose();
  R.rings[0].material.dispose();
  for (const shadow of R.shadows) { shadow.material.dispose(); if (shadow.geometry !== SHADOW_GEO) shadow.geometry.dispose(); }
  // 矢の形・材質と影の画像・平面は戦をまたいで共有する。
  army._rain = null; army.rainEscape = null;
}

// 指定した戦では、本人に当たらない味方の斉射で持ち場を離れさせない。
// 矢の本体と被害の判定は変えず、ほかの戦の案内も従来どおりにする。
function rainWarnsPlayer(army, volley) {
  return !army.world.def.enemyArrowWarnings || volley.team !== army.playerUnit?.team;
}

// 案内だけで使う危険判定。
export function rainDanger(army) {
  const p = army.playerUnit;
  if (!p?.alive || army.aftermath || !army._rain) return false;
  for (const v of army._rain.volleys) {
    if (!rainWarnsPlayer(army, v)) continue;
    if (v.t < v.T + .6 && Math.hypot(p.pos.x - v.x, p.pos.z - v.z) < v.r + 4) return true;
  }
  return false;
}

// 安全性は通常の逃げ先と同じ。見える候補がなければ元の退路を残す。
export function visibleRainEscape(army, visible) {
  if (!army._rain || !army.rainEscape) return;
  const fallback = army.rainEscape;
  rainGuide(army, army._rain, visible);
  if (!army.rainEscape) army.rainEscape = fallback;
}

// 落下範囲の外まで歩ける道を探す。重なった斉射・川・塀へは案内しない。
function rainGuide(army, R, visible = null) {
  const P = army.playerUnit, C = P?.pos;
  army.rainEscape = null;
  for (let i = 0; i < R.rings.length; i++) {
    const V = R.volleys[i], ring = R.rings[i];
    ring.visible = army.world.def.arrowRainGroundCue !== false && !!V && rainWarnsPlayer(army, V) && V.t < V.T + 0.6;
    if (ring.visible && F86WA()) for (let j = 0; j < i; j++) { const U = R.volleys[j]; if (R.rings[j].visible && U && Math.hypot(V.x - U.x, V.z - U.z) < Math.max(V.r, U.r) + 1) { ring.visible = false; break; } }
    if (ring.visible && ring.userData.volley !== V) {
      drapeCue(army, ring, V.x, V.z, V.r + 1, Math.PI / 4); ring.userData.volley = V;
    }
  }
  if (!C || !P.alive || army.aftermath) { for (const ring of R.rings) ring.visible = false; return; }
  // 警告が出るふちの外側にも、同じ安全な逃げ先を示す。当たりは変えない。
  const danger = rainDanger(army);
  if (!danger) return;
  let best = Infinity, bestX = 0, bestZ = 0;
  const point = R.testPoint || (R.testPoint = { x: 0, y: 0, z: 0 });
  const edge = R.escapeEdge || (R.escapeEdge = { x: 0, y: 0, z: 0 });
  const allowed = army.hooks.rainEscapePointAllowed;
  // 12/12 クラウド 長篠城の持ち主（全アカウント最優先・重さ）：籠城の斉射で visibleRainEscape が〇・五秒ごとに 13〜20ms。
  // 兵の輪の調べを、探しの届く所（本人から四十二m）の兵だけに先に絞る。見えるかの安い調べを重い safe の前に置く。通る・通らないは前と同じ
  const near = R.nearUnits || (R.nearUnits = []); near.length = 0;
  for (const u of army.units) {
    if (u === P || !u.alive || u.gone || u.isStruct) continue;
    if (Math.abs(u.pos.x - C.x) < 42 && Math.abs(u.pos.z - C.z) < 42) near.push(u);
  }
  const safe = (x, z, y) => {
    point.x = x; point.y = y; point.z = z;
    if (allowed && !allowed(point)) return false;
    if (Math.abs(y - C.y) > .6) return false;
    // 11/28 クラウド k02 持ち主（K564・河田の渡河で一回 約38ms が〇・五秒ごと）：安い調べ（降る輪・兵の輪）を先に、床と川越しの調べ（localClear・縁・一m ごと）を後に。通る・通らないは前と同じ
    if (R.volleys.some(V => rainWarnsPlayer(army, V) && V.t < V.T + .6 && Math.hypot(x - V.x, z - V.z) < V.r + 3.8)) return false;
    for (let k = 0; k < near.length; k++) {
      const u = near[k];
      if (Math.abs(u.pos.y - y) < 3 && Math.hypot(x - u.pos.x, z - u.pos.z) < (u.mounted || u.type === 'cavalry' ? 4 : 3)) return false;
    }
    if (!localClear(army, C, point)) return false;
    // 輪の中心だけでなく周囲の足場も空け、家の壁や崖へ輪を貼らない。
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      edge.x = x + Math.cos(angle) * 1.65; edge.z = z + Math.sin(angle) * 1.65;
      edge.y = army.world.heightAt(edge.x, edge.z);
      if (allowed && !allowed(edge)) return false;
      if (Math.abs(edge.y - y) > .3 || !localClear(army, point, edge)) return false;
    }
    // 岸の曲がりで、乾いた終点までの近道が川を横切らないようにする。
    if (allowed) {
      const steps = Math.max(1, Math.ceil(Math.hypot(x - C.x, z - C.z)));
      for (let i = 1; i < steps; i++) {
        edge.x = C.x + (x - C.x) * i / steps; edge.z = C.z + (z - C.z) * i / steps;
        edge.y = army.world.heightAt(edge.x, edge.z);
        if (!allowed(edge)) return false;
      }
    }
    return true;
  };
  // 安全な間は同じ輪を保ち、歩くたびに逃げ先を遠ざけない。
  const previous = R.cue;
  const prevY = previous && Number.isFinite(previous.posX) ? army.world.heightAt(previous.posX, previous.posZ) : 0;
  if (previous) { point.x = previous.posX; point.y = prevY; point.z = previous.posZ; }
  if (previous && Number.isFinite(previous.posX) && (!visible || visible(point)) && safe(previous.posX, previous.posZ, prevY)) {
    const dx = previous.posX - C.x, dz = previous.posZ - C.z, distance = Math.hypot(dx, dz);
    previous.x = dx / (distance || 1); previous.z = dz / (distance || 1); previous.distance = distance;
    army.rainEscape = previous; return;
  }
  for (let i = 0; i < 24; i++) {
    const dx = Math.sin(i * Math.PI / 12), dz = Math.cos(i * Math.PI / 12);
    for (let d = 2; d <= 36; d += 2) {
      if (d >= best) break;
      const x = C.x + dx * d, z = C.z + dz * d, y = army.world.heightAt(x, z);
      point.x = x; point.y = y; point.z = z;
      if (!army.world.walkable(x, z, y) || Math.abs(y - C.y) > d * 0.5 || army.wallBetween(C, -1, point)) break;
      if (d < 5 || visible && !visible(point) || !safe(x, z, y)) continue;
      if (d < best) { best = d; bestX = dx; bestZ = dz; }
      break;
    }
  }
  if (best === Infinity) return;
  const cue = R.cue || (R.cue = { x: 0, z: 0 }); cue.x = bestX; cue.z = bestZ; cue.distance = best; cue.posX = C.x + bestX * best; cue.posZ = C.z + bestZ * best; army.rainEscape = cue;
}

// 一斉射ち一度に一つの雨。from は射た組、to は落ちる所の真ん中、d は届く距離
export function rainVolley(army, g, u, to, d) {
  const P = army.playerUnit;
  // 本人の近く（または見える所）でだけ降らせる。遠い戦の矢の雨は本物の矢だけで足りる。
  if (!P || army.world.def.noArrowRain || Math.hypot(to.x - P.pos.x, to.z - P.pos.z) > 70 && !(u.camD < 60)) return;
  const R = state(army);
  if (R.volleys.length > 4) return;
  const bows = [];
  for (const o of g.units || []) if (o.alive && !o.gone && o.type === 'bow') bows.push(o);
  if (!bows.length) bows.push(u);
  // 降る矢は射手の数に合わせる（一人一本。数人の弓から何十本も降らせない。kaito 10/22）。多く見せたい戦だけ arrowRainPerBow で増やす。
  const perBow = army.world.def.arrowRainPerBow ?? 1;
  const count = Math.max(1, Math.round(bows.length * perBow));
  const n = Math.min(FLY_MAX - R.list.length, 80, count);
  if (n < 1) return;
  const spread = 3.5 + d * 0.06;
  const th = 1.0;   // 射上げ 57 度ほど
  const T0 = 2 * Math.sqrt(G * Math.max(8, d) / Math.sin(2 * th)) * Math.sin(th) / G;
  const V = { x: to.x, z: to.z, y: to.y, r: spread, t: 0, T: T0, team: u.team, owner: u, sounded: false, ducked: false, warned: false, shadow: null, hits: 0 };
  // 地面の影（降る所に、だんだん濃くなる）
  const sh = R.shadowPool.pop();
  sh.visible = army.world.def.arrowRainAreaShadow !== false; sh.material.opacity = 0;
  sh.scale.set(spread * 2.4, 1, spread * 2.4); sh.position.set(to.x, army.world.heightAt(to.x, to.z) + 0.15, to.z); sh.renderOrder = 2;
  // 12/12 クラウド F54（1.11 黒い三角）：この影は差し渡し十m ほどの水平な一枚の板で、真ん中の高さに置くだけだった。急な坂（岩村の山腹など）では
  //   山側の半分が土に埋まり、谷側の半分が宙に浮いた暗い板（角ばった黒い面）になって兵の足元に突き出ていた。坂の傾きに寝かせる。?f54tri=0 で前
  const fl = sh.geometry.userData.flat;
  if (fl) {
    // 地面に沿わせる：板の行列は使わず、網の頂点を世界の位置に置く（斉射の時に一度だけ・121 点の高さを読む）
    const W = army.world, P2 = sh.geometry.attributes.position, A = P2.array, size = spread * 2.4;
    sh.position.set(0, 0, 0); sh.scale.set(1, 1, 1); sh.quaternion.identity();
    for (let i = 0; i < P2.count; i++) { const x = to.x + fl[i * 3] * size, z = to.z + fl[i * 3 + 2] * size; A[i * 3] = x; A[i * 3 + 1] = W.heightAt(x, z) + 0.15; A[i * 3 + 2] = z; }
    P2.needsUpdate = true; sh.geometry.computeBoundingSphere();
  } else if (F54_TRI) {
    const W = army.world, r = spread * 1.2;
    F54_N.set(-(W.heightAt(to.x + r, to.z) - W.heightAt(to.x - r, to.z)) / (2 * r), 1, -(W.heightAt(to.x, to.z + r) - W.heightAt(to.x, to.z - r)) / (2 * r)).normalize();
    sh.quaternion.setFromUnitVectors(F54_UP, F54_N);
  }
  V.shadow = sh;
  R.volleys.push(V);
  R.cueAt = 0; // 警告を出した最初の更新で逃げ先も探す。
  for (let i = 0; i < n; i++) {
    const b = bows[(Math.random() * bows.length) | 0];
    const sx = b.pos.x + (Math.random() - 0.5) * 1.2, sz = b.pos.z + (Math.random() - 0.5) * 1.2, sy = b.pos.y + 1.5;
    const a = Math.random() * Math.PI * 2, rr = spread * Math.sqrt(Math.random());
    const lx = to.x + Math.cos(a) * rr, lz = to.z + Math.sin(a) * rr, ly = army.world.heightAt(lx, lz);
    const T = T0 * (0.92 + Math.random() * 0.16), delay = Math.random() * 0.35;
    R.list.push({ x: sx, y: sy, z: sz, vx: (lx - sx) / T, vy: (ly - sy + 0.5 * G * T * T) / T, vz: (lz - sz) / T, delay, V, lx, ly, lz, T, t: 0 });
  }
  // 放った時の「ブワッ」（数十の弦と矢羽が一度に空を切る）
  army.playFar('arrowLaunch', u.pos, 1.3);
  army.hooks.onArrowRain?.(V, Math.hypot(to.x - P.pos.x, to.z - P.pos.z) < spread + 4);
}

// 落ちる矢が兵の体の筒（上から入る）に入ったか。射た側の者・本人は除く（本人は別に見る）
function rainHit(army, a) {
  const V = a.V;
  if (V.hits >= 8) return null;
  let hit = null;
  army.forNear(a.x, a.z, 0.7, (o) => {
    if (hit || !o.alive || o.gone || o.isStruct || o.isPlayer || o === V.owner) return;
    if (o.team === V.team && !army.world.def.friendlyProjectiles) return;
    const rr = o.mounted ? 0.55 : o.bodyRadius || 0.3;
    if (Math.hypot(o.pos.x - a.x, o.pos.z - a.z) < rr && a.y > o.pos.y && a.y < o.pos.y + (o.mounted ? 2.6 : 1.7) && !missileShielded(army, o)) hit = o;   // 柵・森・竹束の陰（missile.js）
  });
  return hit;
}

// K621 P1①：矢の雨が土へ落ちる音。一斉射ごとに本人の 25m 内の六本まで（同じ音の間引きは units.play と sfx の側）。?k621ya=0 で前（無音）
function groundThud(army, a) {
  const P = army.playerUnit, V = a.V;
  if (!K621YA || !P || (V.thuds | 0) >= 6 || Math.abs(a.x - P.pos.x) > 25 || Math.abs(a.z - P.pos.z) > 25) return;
  V.thuds = (V.thuds | 0) + 1;
  army.play('arrowGround', a, 0.45);
}

const T11A = !(typeof location !== 'undefined' && /[?&]t11=0\b/.test(location.search));
function stick(army, R, a) {
  // 11/6 共通：地面の矢が同じ角度・同じ長さで等間隔に並ぶ（稲生・山崎・姉川）。
  // 半分ほどは土へ潜るか折れて見えなくなる。残る矢も向き・深さ・ねじれを一本ずつ変える。
  if (Math.random() < (K1221YA ? 0.85 : 0.65)) return;
  const i = K1819 ? k1819Slot(army, R.stuck, STUCK_MAX, '雨の矢', 1) : R.stuckN % STUCK_MAX;
  if (i < 0) return;
  if (!K1819 && R.stuckN >= STUCK_MAX) { const e = R.stuck.instanceMatrix.array, j = i * 16; k1819Note(army, '雨の矢', e[j + 12], e[j + 13], e[j + 14], 1); }
  R.stuckN++;
  _d.set(a.vx + (Math.random() - 0.5) * 0.5 * Math.abs(a.vy), a.vy, a.vz + (Math.random() - 0.5) * 0.5 * Math.abs(a.vy)).normalize();
  if (_d.y > -0.45) { _d.y = -0.45; _d.normalize(); }
  _q.setFromUnitVectors(Z, _d);
  _q2.setFromAxisAngle(Z, Math.random() * Math.PI * 2);
  _q.multiply(_q2);
  // 束11（12/18 PC の声「矢が深く刺さりすぎ」）：0.2〜0.55m（矢の六割まで）埋めていた。上から降った矢も土へは 6〜20cm。?t11=0 で前
  const dep = T11A ? 0.06 + Math.random() * 0.14 : 0.2 + Math.random() * 0.35;
  _p.set(a.x + _d.x * dep, a.y + _d.y * dep, a.z + _d.z * dep);
  _m.compose(_p, _q, _s);
  R.stuck.setMatrixAt(i, _m);
  if (!K1819) R.stuck.count = Math.min(STUCK_MAX, R.stuckN);
  R.stuck.instanceMatrix.needsUpdate = true;
}

export function updateRain(army, dt) {
  const R = army._rain;
  if (!R) return;
  const P = army.playerUnit, def = army.world.def;
  R.cueAt -= dt;
  if (R.cueAt <= 0) { R.cueAt = 0.25; rainGuide(army, R); }
  for (let i = R.volleys.length - 1; i >= 0; i--) {
    const V = R.volleys[i];
    V.t += dt;
    const k = Math.min(1, V.t / V.T);
    V.shadow.material.opacity = (def.naturalArrowRain ? 0.18 : F74_ON() ? 0.55 : 0.8) * k * k * (V.t > V.T + 0.5 ? Math.max(0, 1 - (V.t - V.T - 0.5) * 2) : 1);
    // 落ちる一秒前：空を切る音と、下の者のすくみ
    if (!V.sounded && V.t > V.T - 1.1) {
      V.sounded = true;
      army.play('arrowRain', V, 1.2);
      army.forNear(V.x, V.z, V.r + 2, (o) => { if (o.alive && o.team !== V.team && !o.isPlayer && !o.mounted && !o.atk && !o.swing) o.duckT = army.time + 1 + Math.random() * 0.8; });
      if (army.lethal) lethalNearMiss(army, V.x, V.z, V.team, 'volley', V.r + 2);
      if (army.missile) missileNear(army, V.x, V.z, V.team, 'volley', V.r + 2, V.owner);
    }
    if (V.t > V.T + 1.2) { V.shadow.visible = false; R.shadowPool.push(V.shadow); R.volleys.splice(i, 1); }
  }
  let n = 0;
  const top = P ? P.pos.y + (P.mounted ? 2.6 : 1.75) : 0;
  for (let i = 0; i < R.list.length; i++) {
    const a = R.list[i];
    if (a.delay > 0) a.delay -= dt;
    else {
    const px = a.x, py = a.y, pz = a.z;
    a.x += a.vx * dt; a.z += a.vz * dt; a.y += a.vy * dt - 4.9 * dt * dt; a.vy -= G * dt;
    let done = false, o2 = null;
    a.t += dt;
    if (a.vy < 0) {
      const gy = projectileGroundHeight(army.world, a.x, a.z);
      // 本人：体の筒（半径 0.35m）に上から入ったら当たる
      if (P && P.alive && a.V.team !== P.team && Math.abs(a.x - P.pos.x) < 0.6 && Math.abs(a.z - P.pos.z) < 0.6 && Math.hypot(a.x - P.pos.x, a.z - P.pos.z) < (P.mounted ? 0.55 : 0.35) && a.y < top && a.y > P.pos.y) {
        const o = a.V.owner;
        if (o) army.damage(P, (o.dmg || 9) * (o.group?.dmgMult ?? 1), o, { kind: 'arrow', y: a.y, incoming: _p.set(a.vx, a.vy, a.vz).clone() });
        army.play('thunk', P.pos, 0.5);
        done = true;
      } else if (a.y - gy < 2.4 && (o2 = rainHit(army, a))) {
        const o = a.V.owner, rec = { res: null };
        a.V.hits++;
        // K708 に足す：上から降る矢が兵（名のある者・大将・本人でない敵）に刺されば、四割はその一本で倒れる（肩・首へ落ちる矢）
        let rd = (o?.dmg || 9) * (o?.group?.dmgMult ?? 1);
        if (!/[?&]k708v=0\b/.test(location.search) && o && !o.isPlayer && o2.team !== o.team && !o2.isPlayer && !o2.name && !o2.isTaisho && !o2.invuln && !o2.isStruct && o2.hp > 0 && Math.random() < 0.4) rd = Math.max(rd, o2.hp * 1.05 + 1);
        army._k708R = (army._k708R || 0) + 1; try { army.damage(o2, rd, o || null, { kind: 'arrow', raw: rd, y: a.y, incoming: new THREE.Vector3(a.vx, a.vy, a.vz), out: rec }); } finally { army._k708R--; }   // K708：本物の矢の雨の当たり
        if (o2.camD < 40) army.play(rec.res === 'armor' ? 'kin' : 'thunk', o2.pos, 0.35);
        done = true;
      } else if (a.y - gy < 4) {
        // 盾・柵・家の屋根：落ちる最後の一筋だけ見る
        const c = projectileCover(army, px, py, pz, a.x, a.y, a.z, a.V.owner);
        if (c.q <= 1) {
          a.x = px + (a.x - px) * c.q; a.y = py + (a.y - py) * c.q; a.z = pz + (a.z - pz) * c.q;
          // 土への線判定でも、地面の矢を残さない指定を守る。木に当たった矢は従来どおり。
          if (!c.host && !c.object?.isStruct && (c.object || !def.noGroundArrows)) stick(army, R, a);
          if (c.type === 'dust') groundThud(army, a);
          done = true;
        } else if (a.y <= gy) {
          a.y = gy;
          if (!def.noGroundArrows) stick(army, R, a);
          groundThud(army, a);
          done = true;
        }
      }
    }
    // 11/14 K105「矢が空中に止まる」：地面の高さが取れない所・落ちる先より上で見失った矢は、着く時を過ぎたら片付ける（宙に残さない）。
    if (done || !(a.y === a.y) || a.t > a.T + 2.5) continue;
    }
    R.list[n++] = a;
    // 11/5 kaito BL5「矢が空中に止まる」：放つ前に待つ矢（delay）は、放つ所に止まったまま描かれていた。飛ぶまで描かない。
    if (a.delay > 0) { _m.makeScale(0, 0, 0); R.fly.setMatrixAt(n - 1, _m); R.dots.setMatrixAt(n - 1, _m); continue; }
    _d.set(a.vx, a.vy, a.vz).normalize();
    _q.setFromUnitVectors(Z, _d);
    _p.set(a.x, a.y, a.z);
    _m.compose(_p, _q, _s);
    // 12/16 kaito 姉川の写真（空から巨大な槍が一本刺さる）：カメラの目の前（2.5m 内）を落ちる矢は画面いっぱいの棒に見えるので描かない（数・当たりは同じ）
    { const cm = army.world?.camRef; if (cm && (a.x - cm.position.x) ** 2 + (a.y - cm.position.y) ** 2 + (a.z - cm.position.z) ** 2 < 6.25) _m.makeScale(0, 0, 0); }
    R.fly.setMatrixAt(n - 1, _m);
    // 落ちる先の点：降るにつれ濃く（大きく）なる
    const k = Math.min(1, a.t / a.T), ds = def.naturalArrowRain ? 0.06 + 0.16 * k * k : 0.15 + 0.85 * k * k;
    _p.set(a.lx, a.ly + 0.12, a.lz); _q.identity(); _s.set(ds, 1, ds);
    _m.compose(_p, _q, _s); _s.set(1, 1, 1);
    R.dots.setMatrixAt(n - 1, _m);
  }
  R.list.length = n;
  R.fly.count = R.dots.count = n;
  // 12/12 クラウド 小田原の持ち主（重さ）：矢・落ちる先の点・刺さった矢の束は数0でも毎コマ3回描かれていた。数0の時は隠す（開戦前の下ごしらえの後なので絵の作りは済んでいる）。?apx の zero0 で前
  { const z0 = !!window.__apx?.zero0; R.fly.visible = R.dots.visible = n > 0 || z0; R.stuck.visible = R.stuck.count > 0 || z0; }
  R.fly.instanceMatrix.needsUpdate = true; f72Inst(R.fly.instanceMatrix, n);
  R.dots.instanceMatrix.needsUpdate = true; f72Inst(R.dots.instanceMatrix, n);
}
