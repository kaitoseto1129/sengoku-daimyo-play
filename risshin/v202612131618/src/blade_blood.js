// K682 要件書12（kaito 11/25 流血・負傷）：刀は深い斬撃の後に刃の三〜七割へ薄く血が残る。数回振ると薄れ、雨ならさらに早く落ちる。
//   本人の刀だけ（兵は粒と衣の染みで足りる・重さを増やさない）。甲冑に当たった時・打撃は付けない（要件書10・7）。?k682blade=0 で前
import * as THREE from 'three';
import { bloodLv } from './units.js';

const ON = typeof location === 'undefined' || !/[?&]k682blade=0(&|$)/.test(location.search);
const WET = new THREE.Color(0x5c0b07), DRY = new THREE.Color(0x3b1a10);

// 刃の三角だけを抜き出して、面の向きへ少し浮かせた薄い皮を作る（拵えの素材の形でも自前の形でも同じ）
function makeSkin(src) {
  const pos = src.attributes.position, nor = src.attributes.normal, idx = src.index;
  if (!pos || !nor) return null;
  // 鍔の先：根元の三十cm の内で太さ（中心からの開き）が二・八cm を超える所の一番先
  let zg = 0.06, zmax = -1;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (z < 0.3 && Math.hypot(x, y) > 0.028 && z > zg) zg = z;
    if (z > zmax) zmax = z;
  }
  const z0 = zg + 0.012;
  if (zmax - z0 < 0.3) return null;
  const P = [], N = [], map = new Map();
  const vert = (i) => {
    let k = map.get(i);
    if (k !== undefined) return k;
    k = P.length / 3;
    const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    P.push(pos.getX(i) + nx * 0.0007, pos.getY(i) + ny * 0.0007, pos.getZ(i) + nz * 0.0007);
    N.push(nx, ny, nz);
    map.set(i, k);
    return k;
  };
  const I = [];
  const tri = (a, b, c) => { if (pos.getZ(a) > z0 && pos.getZ(b) > z0 && pos.getZ(c) > z0) I.push(vert(a), vert(b), vert(c)); };
  if (idx) for (let t = 0; t < idx.count; t += 3) tri(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
  else for (let t = 0; t < pos.count; t += 3) tri(t, t + 1, t + 2);
  if (!I.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I);
  g.userData.z = [z0, zmax];
  return g;
}

// 血の載る所：切っ先の少し手前（物打ち）から根元へ cover の長さ。縞はむらにして、一色の板にしない。
//   刀の素材は刃が長い三角の数枚なので、頂点でなく描く時に刃の長さの位置で濃さを決める
function paint(m, cover) {
  const U = m.userData.u;
  U.a1.value = 0.96; U.a0.value = Math.max(0.02, 0.96 - cover); U.seed.value = Math.random() * 100;
}

function skinMaterial(z) {
  const u = { z0: { value: z[0] }, z1: { value: z[1] }, a0: { value: 0.5 }, a1: { value: 0.96 }, seed: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({
    color: WET.clone(), roughness: 0.28, metalness: 0.15, transparent: true, opacity: 0,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { bbZ0: u.z0, bbZ1: u.z1, bbA0: u.a0, bbA1: u.a1, bbSeed: u.seed });
    sh.vertexShader = 'varying vec3 vBbP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBbP = position;');
    sh.fragmentShader = 'varying vec3 vBbP;\nuniform float bbZ0, bbZ1, bbA0, bbA1, bbSeed;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>',
      `float bbV = (vBbP.z - bbZ0) / (bbZ1 - bbZ0);
       float bbA = smoothstep(bbA0 - 0.07, bbA0, bbV) * (1.0 - smoothstep(bbA1, bbA1 + 0.03, bbV));
       float bbS = 0.5 + 0.5 * sin(vBbP.y * 610.0 + bbSeed + sin(bbV * 13.0 + bbSeed) * 3.0) * sin(vBbP.y * 1530.0 - bbV * 9.0 + bbSeed * 0.3);
       float bbD = 0.5 + 0.5 * sin(bbV * 31.0 + bbSeed * 1.7) * sin(bbV * 73.0 - bbSeed);
       diffuseColor.a *= bbA * smoothstep(0.15, 0.85, bbS * 0.7 + bbD * 0.6);
       #include <alphatest_fragment>`);
  };
  return { mat, u };
}

function ensure(pl) {
  const S = pl._bladeBlood || (pl._bladeBlood = { lv: 0, age: 0, mesh: null, tried: false });
  if (S.mesh || S.tried || !pl.swordMesh) return S;
  S.tried = true;
  const g = makeSkin(pl.swordMesh.userData.lod?.[0] || pl.swordMesh.geometry);   // 寄りの細かい形（遠い形は三十二面で刃の線が粗い）
  if (!g) return S;
  const { mat, u } = skinMaterial(g.userData.z);
  const m = new THREE.Mesh(g, mat);
  m.userData.u = u;
  m.name = 'bladeBlood'; m.visible = false; m.renderOrder = 2; m.frustumCulled = false;
  pl.swordMesh.add(m);
  S.mesh = m;
  return S;
}

// 刀の深手・討ち取りの一太刀（甲冑でなく肉を斬った時だけ呼ぶ）
export function bladeBloodHit(pl, killed) {
  if (!ON || pl.weapon !== 'sword' || !bloodLv() || pl.rt?.army?.hideBlood) return;
  const S = ensure(pl);
  if (!S.mesh) return;
  const cover = (killed ? 0.5 : 0.3) + Math.random() * 0.2;   // 三〜七割
  paint(S.mesh, Math.max(cover, S.lv > 0.3 ? S.cover || 0 : 0));
  S.cover = cover; S.lv = Math.min(1, Math.max(S.lv, 0.55) + (killed ? 0.45 : 0.3)); S.age = 0;
}

// 振るたびに少し落ちる（数回で薄れる）
export function bladeBloodSwing(pl) {
  const S = pl._bladeBlood;
  if (S && S.lv > 0) S.lv = Math.max(0, S.lv - 0.14);
}

export function bladeBloodTick(pl, dt) {
  const S = pl._bladeBlood;
  if (!S || !S.mesh) return;
  const m = S.mesh, lvB = bloodLv(), hide = !lvB || pl.rt?.army?.hideBlood;
  if (S.lv > 0) {
    const W = pl.rt?.world, rain = Math.min(1, Math.max(W?.rainLevel || 0, (W?.wetness || 0) * 0.6));
    S.lv = Math.max(0, S.lv - dt * (1 / 150 + rain * 0.03));   // 晴れは二分半ほどで乾いて薄れ、雨はずっと早く流れる
    S.age += dt;
  }
  const show = !hide && S.lv > 0.01 && pl.u?.wpn === pl.swordMesh;
  m.visible = show;
  if (!show) return;
  // 濡れた赤 → 乾いた赤茶（艶も落とす）
  const dry = Math.min(1, S.age / 40);
  m.material.color.copy(WET).lerp(DRY, dry);
  m.material.roughness = 0.28 + 0.5 * dry;
  m.material.opacity = Math.min(0.9, S.lv * 0.95) * (lvB === 1 ? 0.6 : 1);
}

// ---- 槍（要件書12「槍は穂先と柄の根元へ少し」・要件書4「刺さる時は穂先に小飛沫・刀より少」）----
//   穂の先から根元へ cover の長さに血、穂の下の口金・千段巻へ少しの垂れ。肉を突いた時だけ（甲冑・打撃は無し）。?k682blade=0 で前
//   本人の槍は近いので、しなる節（flex の b＝穂の付いた先の節）と、しならない一本の形（full）の両方に皮を付け、出ている方だけ見せる
function spearSkin(src, zA) {
  const pos = src.attributes.position, nor = src.attributes.normal, idx = src.index;
  if (!pos || !nor) return null;
  const P = [], N = [], map = new Map(), I = [];
  const vert = (i) => {
    let k = map.get(i);
    if (k !== undefined) return k;
    k = P.length / 3;
    const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    P.push(pos.getX(i) + nx * 0.0008, pos.getY(i) + ny * 0.0008, pos.getZ(i) + nz * 0.0008);
    N.push(nx, ny, nz);
    map.set(i, k);
    return k;
  };
  const tri = (a, b, c) => { if (pos.getZ(a) > zA && pos.getZ(b) > zA && pos.getZ(c) > zA) I.push(vert(a), vert(b), vert(c)); };
  if (idx) for (let t = 0; t < idx.count; t += 3) tri(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
  else for (let t = 0; t < pos.count; t += 3) tri(t, t + 1, t + 2);
  if (!I.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I);
  return g;
}

const COLL = 0.24;   // 穂の下へ垂れる長さ（口金・千段巻の辺り）
function spearMaterial(U) {
  const mat = new THREE.MeshStandardMaterial({
    color: WET.clone(), roughness: 0.28, metalness: 0.15, transparent: true, opacity: 0,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { sbZH: U.zH, sbZT: U.zT, sbA0: U.a0, sbC: U.coll, sbSeed: U.seed });
    sh.vertexShader = 'varying vec3 vSbP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSbP = position;');
    sh.fragmentShader = 'varying vec3 vSbP;\nuniform float sbZH, sbZT, sbA0, sbC, sbSeed;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>',
      `float sbV = (vSbP.z - sbZH) / (sbZT - sbZH);
       float sbAng = atan(vSbP.y, vSbP.x);
       // 穂：先から a0 まで。縁はむらに切れ、鎬の筋に沿って濃淡
       float sbEdge = sbA0 + 0.06 * sin(sbAng * 3.0 + sbSeed) + 0.04 * sin(vSbP.y * 900.0 + sbSeed);
       float sbHead = step(0.0, sbV) * smoothstep(sbEdge - 0.06, sbEdge + 0.02, sbV);
       // 濃淡は長い向きにゆるい拭き跡（細かい格子にしない）
       float sbS = 0.55 + 0.35 * sin(sbV * 6.0 + sbSeed) * cos(sbV * 13.0 - sbSeed * 0.5) + 0.12 * sin(vSbP.x * 260.0 + sbV * 4.0 + sbSeed);
       // 穂の下：口金へ数本の垂れ、下へ行くほど細く薄く
       float sbD = clamp(-(vSbP.z - sbZH) / ${COLL.toFixed(2)}, 0.0, 1.0);
       float sbW = 0.5 + 0.5 * sin(sbAng * 6.0 + sbSeed * 2.1 + sin(sbAng * 11.0 - sbSeed) * 1.2);
       float sbDrip = (1.0 - step(0.0, sbV)) * sbC * max(pow(1.0 - sbD, 1.2) * smoothstep(0.35 + 0.4 * sbD, 0.6 + 0.3 * sbD, sbW), 0.4 * (1.0 - smoothstep(0.0, 0.2, sbD)));
       sbHead *= 0.45 + 0.55 * smoothstep(0.2, 0.8, sbS);
       diffuseColor.a *= max(sbHead, sbDrip);
       #include <alphatest_fragment>`);
  };
  return mat;
}

// 12/12 F20（?f20comp=1・既定は切）：槍の血の描き方を支度で組むための見本（形は位置と向きだけ・材質は同じ組み方）。d15 開戦後 25秒に初めて組まれ 56ms（この箱）だった
export function spearBloodProgramSample() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  const U = { zH: { value: 0 }, zT: { value: 1 }, a0: { value: 0.5 }, coll: { value: 0.5 }, seed: { value: 0 } };
  const m = new THREE.Mesh(g, spearMaterial(U));
  m.name = 'spearBlood'; m.renderOrder = 2; m.frustumCulled = false; m.castShadow = false;
  return m;
}
function ensureSpear(pl) {
  const w = pl.spearMesh;
  let S = pl._spearBlood;
  if (S && S.host === w) return S;
  if (S) for (const m of S.meshes) m.parent?.remove(m);
  S = pl._spearBlood = { host: w, lv: 0, age: 0, meshes: [], full: null, seg: null, U: null };
  const sp = w?.userData.spec, F = w?.userData.flex;
  if (!sp || !F) return S;
  const zt = sp.L - sp.grip, zh = zt - sp.hoL;
  const mk = (geo, dz) => {
    const g = spearSkin(geo, zh - COLL + dz);
    if (!g) return null;
    const U = { zH: { value: zh + dz }, zT: { value: zt + dz }, a0: S.U ? S.U.a0 : { value: 0.5 }, coll: S.U ? S.U.coll : { value: 0.5 }, seed: S.U ? S.U.seed : { value: 0 } };
    if (!S.U) S.U = U;
    const m = new THREE.Mesh(g, spearMaterial(U));
    m.name = 'spearBlood'; m.visible = false; m.renderOrder = 2; m.frustumCulled = false; m.castShadow = false;
    S.meshes.push(m);
    return m;
  };
  S.full = mk(F.G.full, 0);
  if (S.full) w.add(S.full);
  S.seg = mk(F.G.s2, -F.G.j2);
  if (S.seg) F.b.add(S.seg);
  return S;
}

// 肉を突いた一突き（甲冑・受けは呼ばない）。討ち取りは深く、穂の多くと柄の根元まで
export function spearBloodHit(pl, killed, deep) {
  if (!ON || pl.weapon !== 'spear' || !bloodLv() || pl.rt?.army?.hideBlood) return;
  const S = ensureSpear(pl);
  if (!S.U) return;
  const cover = (killed ? 0.6 : deep ? 0.45 : 0.3) + Math.random() * 0.25;   // 穂の先から三〜八割五分
  S.U.a0.value = Math.max(0.05, 1 - Math.max(cover, S.lv > 0.3 ? S.cover || 0 : 0));
  S.U.coll.value = Math.max(killed ? 0.9 : deep ? 0.55 : 0.2, S.lv > 0.3 ? S.U.coll.value : 0);
  S.U.seed.value = Math.random() * 100;
  S.cover = cover; S.lv = Math.min(1, Math.max(S.lv, 0.5) + (killed ? 0.4 : 0.25)); S.age = 0;
}

export function spearBloodSwing(pl) {
  const S = pl._spearBlood;
  if (S && S.lv > 0) S.lv = Math.max(0, S.lv - 0.12);
}

export function spearBloodTick(pl, dt) {
  const S = pl._spearBlood;
  if (!S || !S.U) return;
  const lvB = bloodLv(), hide = !lvB || pl.rt?.army?.hideBlood || S.host !== pl.spearMesh;
  if (S.lv > 0) {
    const W = pl.rt?.world, rain = Math.min(1, Math.max(W?.rainLevel || 0, (W?.wetness || 0) * 0.6));
    S.lv = Math.max(0, S.lv - dt * (1 / 150 + rain * 0.03));
    S.age += dt;
  }
  const show = !hide && S.lv > 0.01 && pl.u?.wpn === S.host;
  const on = !!S.host.userData.flex?.on;
  if (S.full) S.full.visible = show && !on;
  if (S.seg) S.seg.visible = show && on;
  if (!show) return;
  const dry = Math.min(1, S.age / 40);
  for (const m of S.meshes) {
    m.material.color.copy(WET).lerp(DRY, dry);
    m.material.roughness = 0.28 + 0.5 * dry;
    m.material.opacity = Math.min(0.9, S.lv * 0.95) * (lvB === 1 ? 0.6 : 1);
  }
}

// K682 要件書22（kaito 11/25 流血「画面へ血を付けない。ごく近い斬撃の時だけ画面の端に一瞬小さく」）：
//   本人の刀が肉を深く斬った・討ち取った時、その刃の当たりがカメラから三・六m 内の時だけ、当たった側の画面の端へ小さな暗い赤の点を
//   〇・三五秒で消す。八秒に一度まで・血を消す設定と「動きを減らす」では出さない・押せる所は塞がない。?k682edge=0 で前
const EDGE_ON = typeof document !== 'undefined' && !/[?&]k682edge=0(&|$)/.test(location.search);
let edgeEl = null, edgeT = -1e9;
const _ev = new THREE.Vector3();
export function screenEdgeBlood(pl, x, y, z, motionOff) {
  if (!EDGE_ON || motionOff || !bloodLv()) return;
  const cam = pl.rt && pl.rt.camera;
  if (!cam) return;
  const now = performance.now();
  if (now - edgeT < 8000) return;
  _ev.set(x, y, z);
  if (_ev.distanceTo(cam.position) > 3.6) return;
  _ev.project(cam);
  if (_ev.z > 1 || Math.abs(_ev.x) > 1.2) return;
  edgeT = now;
  if (!edgeEl) {
    edgeEl = document.createElement('div');
    edgeEl.style.cssText = 'position:fixed;width:13vmin;height:16vmin;pointer-events:none;z-index:5;opacity:0;transition:opacity .3s ease-out;';
    document.body.appendChild(edgeEl);
  }
  const right = _ev.x >= 0, top = 28 + Math.round(Math.random() * 14);
  const sx = right ? 'right:0;left:auto;' : 'left:0;right:auto;', ax = right ? '100%' : '0%';
  edgeEl.style.cssText += sx + 'top:' + top + '%;';
  edgeEl.style.background = `radial-gradient(ellipse 34% 22% at ${ax} 46%, rgba(70,6,4,.62), rgba(70,6,4,0) 100%),` +
    `radial-gradient(circle at ${right ? '78%' : '22%'} 30%, rgba(80,8,5,.55) 0 3%, rgba(80,8,5,0) 4%),` +
    `radial-gradient(circle at ${right ? '66%' : '34%'} 62%, rgba(80,8,5,.5) 0 2%, rgba(80,8,5,0) 3%)`;
  edgeEl.style.transition = 'none'; edgeEl.style.opacity = String(bloodLv() === 1 ? 0.55 : 0.9);
  void edgeEl.offsetWidth;
  edgeEl.style.transition = 'opacity .35s ease-out'; edgeEl.style.opacity = '0';
}
