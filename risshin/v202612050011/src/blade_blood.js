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
