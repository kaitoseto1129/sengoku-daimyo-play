// K1272（kaito 12/21「一般人の服装をもっとリアルに」）：戦場の近くの民（war_people.js の近くの数人）を、
//   手で組んだ人形（筒の胴・綿入れのような小袖・女も子も髷）から、Blender で作った小袖の人の形へ替える。
//   男（百姓・町人・商人・年寄り）と僧＝立つ小袖の男（K697T：腿までの小袖・帯・股引・脚絆・草鞋・髷。僧は剃った頭）
//   女と子＝女の形（K697ZW：踝までの一枚の小袖・垂髪。元服前の子は髷を結わない）
//   形・骨・動き（Idle・Walk・Run）は今ある物をそのまま使い、新しい形は作らない。色は材質の升の色差し（k697ZMaterial）だけ。
//   荷を負う民（岩村などの carryGoods・carryBelongings の百姓と商人）は荷が前の人形の子なので前のまま。?k1272=0 で前
import * as THREE from 'three';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { K697T, K697ZW, loadK697T, loadK697ZW, k697ZMaterial, K0102TAMI, K1538 } from './k697_body.js';
import { kaoWrap } from './k705_kao.js';

export const K1272 = typeof location === 'undefined' || !/[?&]k1272=0/.test(location.search);
const LT = typeof location === 'undefined' || !/[?&]k1272lt=0/.test(location.search);
// 麻・木綿の庶民の色：柿渋・褪せた藍・生成り・鼠・朽葉（洛中洛外図屏風 上杉本・月次風俗図屏風の町と田の人の色を手本に推した）
const KOS = {
  farmer: [0x6b5a44, 0x4d586a, 0x857a62, 0x5e5340], townsman: [0x3f4f66, 0x5c5246, 0x6d6048], merchant: [0x4a4038, 0x38465a, 0x5a5a50],
  elder: [0x6e6a60, 0x5a5048, 0x4c5258], woman: [0x7a4a50, 0x4a5a70, 0x8a7a5a, 0x5f6b50], child: [0x8a6a48, 0x5a6a7a, 0x8a5a50], monk: [0x2c2927, 0x34302c],
};
const OBI_W = [0x5a2e30, 0x2e2a40, 0x4a4028, 0x3a2e22];
const _c = new THREE.Color(), _h = {};
function tint(kind, i) {
  const L = KOS[kind] || KOS.farmer, kos = L[i % L.length];
  if (kind === 'woman' || kind === 'child') return { kos, hak: kos, kata: 0, obi: OBI_W[i % OBI_W.length], bald: false, w: 1, t: 1 };   // t：衿のぎざぎざと衣を抜ける肌の直し（K744）を女の形にも効かせる
  _c.set(kos).getHSL(_h);
  const hak = new THREE.Color().setHSL(_h.h, Math.min(0.2, _h.s), Math.max(0.07, _h.l * 0.6)).getHex();
  return { kos, hak, kata: 0, obi: kind === 'monk' ? 0x2a241e : 0x30251c, bald: kind === 'monk', t: 1 };
}
// ?k0102tami=1（JP106-10）：衣の違い三種（被り物なし・手拭いの頬かむり・菅笠／僧は剃り頭・網代笠・白い頭巾）。人ごとに決まる。形は Blender の物だけ。
//   子は被らない。被り物の形は男が k697_tachi2（?k1538）・女が k697_kosode_w2
const HO = [0xcfc8b4, 0x53617e, 0x8c6c4a];   // 手拭い：晒し・藍・柿渋
export function tamiKaburi(t, kind, i) {
  if (!K0102TAMI || !K1538 || kind === 'child') return t;
  const v = i % 3;
  if (v === 1) { if (kind === 'monk') t.ks = 1; else t.ho = HO[(i / 3 | 0) % HO.length]; }
  else if (v === 2) { if (kind === 'monk') t.ho = HO[0]; else t.ks = 1; }
  return t;
}
const STAND = /(Hips|Spine\d?|Neck|Head|UpLeg|Leg|Foot)$/, ELBOW = /ForeArm$/;
function make(rt, w) {
  const K = w ? K697ZW : K697T;
  if (!K.ready) { if (!K.err) (w ? loadK697ZW : loadK697T)(); return null; }
  if (!K.clips.idle || !K.clips.walk || !K.lod?.length) return null;
  const root = new THREE.Group(), body = skClone(K.src);
  root.add(body); root.userData.k1272 = true; root.visible = false;
  let sm = null; body.traverse((o) => { if (o.isSkinnedMesh) sm = o; });
  if (!sm) return null;
  // 描く回数を増やさない：影の描きには入れず（足もとの陰は war_people の陰の板がある）、画面の外の人は描かない
  sm.castShadow = false; if (K.sphere) { sm.boundingSphere = K.sphere.clone(); sm.boundingSphere.radius *= 1.4; sm.frustumCulled = true; }
  const mixer = new THREE.AnimationMixer(body);
  const idle = mixer.clipAction(K.clips.idle), walk = mixer.clipAction(K.clips.walk), run = K.clips.run ? mixer.clipAction(K.clips.run) : null;
  idle.play(); walk.play(); walk.setEffectiveWeight(0); if (run) { run.play(); run.setEffectiveWeight(0); }
  // 立ち姿の元（骨の立ち姿＝脚と背がまっすぐ）。止まっている間、足軽の構えの待ち（脚を開いて腰を落とす）を民の立ち姿へ寄せるのに使う
  const rest = []; body.traverse((o) => { if (o.isBone && STAND.test(o.name)) rest.push({ b: o, q: o.quaternion.clone(), p: /Hips$/.test(o.name) ? o.position.clone() : null, k: 1 }); else if (o.isBone && ELBOW.test(o.name)) rest.push({ b: o, q: o.quaternion.clone(), p: null, k: 0.75 }); });
  const bone = {}; body.traverse((o) => { if (o.isBone) bone[o.name.replace(/^mixamorig:?/, '')] = o; });
  const arms = [['Left', 1], ['Right', -1]].filter(([n]) => bone[n + 'Arm'] && bone[n + 'ForeArm']).map(([n, sgn]) => ({ arm: bone[n + 'Arm'], fore: bone[n + 'ForeArm'], s: sgn }));
  rt.scene.add(root);
  // 12/26 重さ：動かない人は骨の行列と骨の絵を毎コマ作り直さない（一度描いた後だけ止める。drawn＝今の姿で骨の絵を作った）
  const T = { root, body, sm, mixer, idle, walk, run, K, w, rest, arms, go: 0, fast: 0, x: 0, z: 0, a: null, t0: Math.random() * 3, drawn: false, lx: NaN, lz: NaN, ly: NaN, lr: NaN, ls: NaN };
  const sk = sm.skeleton, up = sk.update.bind(sk);
  sk.update = () => { if (T.drawn && !root.matrixWorldAutoUpdate) return; up(); T.drawn = true; };
  return T;
  return { root, body, sm, mixer, idle, walk, run, K, w, rest, arms, go: 0, fast: 0, x: 0, z: 0, a: null, t0: Math.random() * 3 };
}
// 毎コマ（war_people.js crowdTick の終わり）：近くの人の枠（C.pool）ごとに、前の人形を隠して同じ所・同じ向きへ新しい形を置く
export function tamiSync(rt, C, dt0, cam, still) {
  if (!K1272) return;
  const D = rt.def.civilianCrowd, load = !!(D?.carryGoods || D?.carryBelongings);
  for (let pi = 0; pi < C.pool.length; pi++) {
    const P = C.pool[pi], a = P.a;
    let dt = dt0;
    let T = P.tami;
    if (!a || load && (P.kind === 'farmer' || P.kind === 'merchant')) { if (T) { T.root.visible = false; T.a = null; } continue; }
    if (!T) { T = P.tami = make(rt, P.kind === 'woman' || P.kind === 'child'); if (!T) continue; }
    const m = P.mesh;
    if (T.a !== a) {   // 人が替わった：色を差し替え、歩みを合わせ直す
      if (a.k1272i == null) a.k1272i = C.agents.indexOf(a);
      T.sm.material = k697ZMaterial(tamiKaburi(tint(a.kind, a.k1272i), a.kind, a.k1272i));
      if (K0102TAMI) kaoWrap(T.sm, a.k1272i, true, T.w ? 'w' : a.kind === 'monk' ? 'monk' : undefined);   // 女と子・僧にもそれぞれ三つの顔
      else if (!T.w) kaoWrap(T.sm, a.k1272i, true);   // 男の顔：外で働く人の日焼け・眉・影の中の照り返し（兵と同じ直し）
      T.a = a; T.x = m.position.x; T.z = m.position.z; T.go = 0; T.fast = 0; T.posed = false; T.acc = 0;
      T.mixer.setTime(T.t0 + a.k1272i * 0.37);
      tamiStand(T);   // 動きを止める設定でも、構えの待ちでなく民の立ち姿で止まる
      T.drawn = false; T.root.matrixWorldAutoUpdate = true;
    }
    m.visible = false; T.root.visible = true;
    const s = (m.scale.x || 1) * (T.K.f || 1);
    const ry = m.rotation.y + Math.PI, mp = m.position;
    const moved = mp.x !== T.lx || mp.z !== T.lz || mp.y !== T.ly || ry !== T.lr || s !== T.ls;
    if (moved) { T.lx = mp.x; T.lz = mp.z; T.ly = mp.y; T.lr = ry; T.ls = s; T.drawn = false; T.root.position.copy(mp); T.root.rotation.y = ry; T.root.scale.setScalar(s); }
    T.root.matrixWorldAutoUpdate = !(LT && T.posed && T.drawn && !moved);
    // 近い人は細かい段・少し離れたら中の段（頂点は同じ・面の並びだけ違う）
    const d2 = (cam.x - m.position.x) ** 2 + (cam.z - m.position.z) ** 2, g = T.K.lod[d2 < 64 ? 0 : Math.min(1, T.K.lod.length - 1)];
    if (T.sm.geometry !== g) T.sm.geometry = g;
    if (still || !(dt > 0)) continue;
    const v = Math.hypot(m.position.x - T.x, m.position.z - T.z) / dt; T.x = m.position.x; T.z = m.position.z;
    // 12/26 重さ（関所で一コマ ms が ✕）：立ち止まった人は立ち姿を一度決めたら骨を動かさない（前の人形も立つ間は動かない）。
    //   十m より遠い歩く人は一コマおきに二コマ分を進める。?k1272lt=0 で毎コマ
    if (LT) {
      if (v <= 0.15 && T.go < 0.02) { if (T.posed) continue; T.posed = true; T.go = 0; T.fast = 0; }
      else { T.posed = false; T.root.matrixWorldAutoUpdate = true; if (d2 > 100 && ((T.tick = (T.tick | 0) + 1) + pi) & 1) { T.acc = (T.acc || 0) + dt; continue; } }
      if (T.acc) { dt += T.acc; T.acc = 0; }
    }
    const k = Math.min(1, dt * 6);
    T.go += ((v > 0.15 ? 1 : 0) - T.go) * k; T.fast += ((v > 2.4 ? 1 : 0) - T.fast) * k;
    T.idle.setEffectiveWeight(1 - T.go); T.walk.setEffectiveWeight(T.go * (1 - (T.run ? T.fast : 0))); if (T.run) T.run.setEffectiveWeight(T.go * T.fast);
    // 歩幅を背丈に合わせる（子は小刻み・年寄りはゆっくり）
    T.mixer.timeScale = T.go > 0.5 ? Math.min(1.5, Math.max(0.6, v / (T.fast > 0.5 ? 3.6 : 1.35) / Math.max(0.5, m.scale.x || 1))) : 1;
    T.mixer.update(dt);
    tamiStand(T);
    T.drawn = false; T.root.matrixWorldAutoUpdate = true;
  }
}
// 止まっている民：腰・背・脚を骨の立ち姿へ八割寄せる（歩き出すと動きのまま）。腕は動きのまま下げる
export function tamiStand(T) {
  const k = (1 - T.go) * 0.8; if (k <= 0.01) return;
  for (const r of T.rest) { r.b.quaternion.slerp(r.q, k * r.k); if (r.p) r.b.position.lerp(r.p, k); }
  // 腕：構えの待ちは脇を開く。上腕を体の脇へ下ろす（肩から肘への向きを、真下の少し外・少し前へ回す）
  T.root.updateMatrixWorld(true);
  T.root.getWorldQuaternion(_rq);
  for (const A of T.arms) {
    A.arm.getWorldPosition(_a); A.fore.getWorldPosition(_b); _d.subVectors(_b, _a).normalize();
    _t.set(A.s * 0.13, -1, -0.05).normalize().applyQuaternion(_rq);
    _q.setFromUnitVectors(_d, _t); _id.identity().slerp(_q, Math.min(1, k / 0.8 * 0.9));
    A.arm.getWorldQuaternion(_w); A.arm.parent.getWorldQuaternion(_pq);
    A.arm.quaternion.copy(_pq.invert().multiply(_id.multiply(_w)));
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _t = new THREE.Vector3();
const _q = new THREE.Quaternion(), _id = new THREE.Quaternion(), _w = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _rq = new THREE.Quaternion();
// 近くの人の枠が同じ種類で埋まった時、同じ体（男の形・女の形）の空いた枠を借りる（色と頭は人ごとに差し替わる）
const isW = (kind) => kind === 'woman' || kind === 'child';
export function tamiSlot(rt, C, kind) {
  if (!K1272) return null;
  const w = isW(kind), K = w ? K697ZW : K697T; if (!K.ready) return null;
  const D = rt.def.civilianCrowd, load = !!(D?.carryGoods || D?.carryBelongings);
  if (load && (kind === 'farmer' || kind === 'merchant')) return null;
  for (const P of C.pool) if (!P.a && isW(P.kind) === w && !(load && (P.kind === 'farmer' || P.kind === 'merchant'))) return P;
  return null;
}
export function tamiDispose(rt, C) {
  for (const P of C.pool) {
    const T = P.tami; if (!T) continue;
    T.mixer.stopAllAction(); T.mixer.uncacheRoot(T.body);
    T.sm.skeleton?.dispose?.();
    rt.scene.remove(T.root); P.tami = null;
  }
}
