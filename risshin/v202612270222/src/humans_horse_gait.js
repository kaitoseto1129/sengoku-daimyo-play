// 人の処理：馬の足運びを本物の馬の拍子に組み直す（読み込みの時に一度だけ）。外部向けの入口は humans.js。
// 録った馬の動き（henrysteve973 の Horse）は、前脚が地に着いている間が一歩の三割しか無く、着いている間も蹄が滑り、
// 歩幅も本物の半分ほど（そのため速さに合わせると脚がせかせか回る）。そこで脚ごとに次のように組み直す。
//  ・着く拍子と着いている割合（duty）は、馬の歩様の計測（docs/CREDITS.md「馬の歩様」）の値に合わせる
//    常歩：四拍 左後→左前→右後→右前（四分の一ずつ）・duty 0.62／速歩：対角の二拍・duty 0.42／駆歩：三拍（右手前）・0.40／襲歩：四拍・0.30
//  ・脚の曲げ伸ばしの形は録った動きのまま、着いている間と浮いている間の長さだけを伸び縮みさせる（脚ごとの時間の曲げ）
//  ・着いている間、蹄はまっすぐ後ろへ一定の速さで地面を送られる（体が前へ進む分だけ）。浮いている間は録った弧のまま前へ戻る
//  ・蹄を狙いの所へ置くのは、脚の三つの関節を左右の軸だけで回す CCD（前脚：肩・肘・膝、後脚：股・膝・飛節）。蹄の向きは地面に平らに
// 体（背・首・頭・尾）は録った動きのまま。出来た動きは一回りの長さ（m、stride）も返し、速さ ÷ stride の拍子で回すと蹄が滑らない。
import { F63ONCE, ONCE } from './mat_mul.js';   // 12/25 F63 ?f63once
import * as THREE from 'three';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

const LEGS = {
  LF: { x0: 'BN_L_Hand_041_042', hoof: 'BN_L_Toe_042_043', chain: ['BN_l_Forearm_040_041', 'BN_L_UpperArm_039_040', 'BN_L_Clavicle_038_039'], re: /BN_L_(Clavicle|UpperArm|Hand|Toe_042)|BN_l_Forearm/ },
  RF: { x0: 'BN_R_Hand_046_048', hoof: 'BN_R_Toe_047_049', chain: ['BN_R_Forearm_045_047', 'BN_R_UpperArm_044_046', 'BN_R_Clavicle_043_045'], re: /BN_R_(Clavicle|UpperArm|Forearm|Hand|Toe_047)/ },
  LH: { x0: 'BN_L_Foot_054_057', hoof: 'BN_L_Toe_2_055_058', chain: ['BN_L_HorseLink_053_056', 'BN_L_Calf_052_055', 'BN_L_Thing_051_054'], re: /BN_L_(Thing|Calf|HorseLink|Foot|Toe_2)/ },
  RH: { x0: 'BN_R_Foot_00_063', hoof: 'BN_R_Toe_2_059_064', chain: ['BN_R_HorseLink_058_062', 'BN_R_Calf_057_061', 'BN_R_Thing_056_060'], re: /BN_R_(Thing|Calf|HorseLink|Foot|Toe_2)/ },
};
// 歩様（land：一回りの中で蹄が着く所。どの歩様も左後が 0.97 で着くようにそろえ、混ぜても脚がもつれないように）
// stride：一回りで進む長さ（m。肩の高さ 1.3m の在来馬）。lift：浮いた蹄の高さの倍
// 背・首の上下は録った動きのままなので、着く所は録った動きの拍子の近くに置く（体が高い所で脚を着かせない）。
// 速い方の歩様は「短い歩幅（遅め）」と「長い歩幅（速め）」の二つを作り、速さで混ぜる（本物の馬も速くなるほど歩幅を伸ばし、着いている割合が減る）
export const GAIT_SPEC = {
  walk: { land: { LH: 0.97, LF: 0.21, RH: 0.47, RF: 0.71 }, duty: 0.62, stride: 1.2, lift: 1.0 },
  trot: { land: { LH: 0.85, RF: 0.85, RH: 0.35, LF: 0.35 }, duty: 0.42, stride: 1.5, lift: 0.85 },
  trotB: { land: { LH: 0.85, RF: 0.85, RH: 0.35, LF: 0.35 }, duty: 0.34, stride: 2.4, lift: 1.0 },
  canter: { body: 0.6, land: { LH: 0.42, RH: 0.54, LF: 0.63, RF: 0.86 }, duty: 0.36, stride: 3.0, lift: 1.0 },
  canterB: { body: 0.6, land: { LH: 0.42, RH: 0.54, LF: 0.63, RF: 0.86 }, duty: 0.28, stride: 3.8, lift: 1.0 },
  gallop: { body: 0.6, land: { LH: 0.48, RH: 0.6, LF: 0.8, RF: 0.92 }, duty: 0.24, stride: 4.2, lift: 1.0 },
  gallopB: { body: 0.6, land: { LH: 0.48, RH: 0.6, LF: 0.8, RF: 0.92 }, duty: 0.18, stride: 5.8, lift: 1.0 },
};
const CCD_W = [0.25, 0.35, 0.6, 0.8];
let DBG = null;
export function gaitDebug(o) { DBG = o; }
const N = 48;
const _v = new THREE.Vector3(), _j = new THREE.Vector3(), _e = new THREE.Vector3(), _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _aq = new THREE.Quaternion();
const AX = new THREE.Vector3(1, 0, 0);
// K1360（12/25）：下の組み直しは、骨を書いた直後に必ず updateMatrixWorld(true) を通す。世界の行列は新しいので、読む度に根元から作り直す
//   getWorldPosition・getWorldQuaternion をやめて行列から直に読む（出る動きの数は同じ。馬の支度がこの箱で約 0.3 秒）。?k1360b=0 で前
const K1360B = !/[?&]k1360b=0(&|$)/.test(globalThis.location?.search || '');
const _dp = new THREE.Vector3(), _ds = new THREE.Vector3();
const worldPos = (o, v) => (K1360B ? v.setFromMatrixPosition(o.matrixWorld) : o.getWorldPosition(v));
const worldQuat = (o, q) => { if (!K1360B) return o.getWorldQuaternion(q); o.matrixWorld.decompose(_dp, q, _ds); return q; };
function rotAboutX(bone, th) {
  worldQuat(bone.parent, _pq);
  _aq.setFromAxisAngle(AX, th);
  _q.copy(_pq).invert().multiply(_aq).multiply(_pq);
  bone.quaternion.premultiply(_q);
  bone.updateMatrixWorld(true);
}
const wrap = (x) => ((x % 1) + 1) % 1;

// 録った動きを一回り測る：脚ごとの地面の高さ・着いている区間・その間の蹄の前後の真ん中
function measure(mixer, act, clip, holder, B) {
  const T = clip.duration, rec = {};
  for (const L in LEGS) rec[L] = { y: [], z: [] };
  for (let i = 0; i < N; i++) {
    act.time = T * i / N; mixer.update(0); holder.updateMatrixWorld(true);
    for (const L in LEGS) { worldPos(B[LEGS[L].hoof], _v); rec[L].y.push(_v.y); rec[L].z.push(_v.z); }
  }
  const out = {};
  for (const L in LEGS) {
    const { y, z } = rec[L], ymin = Math.min(...y), on = y.map((v) => v < ymin + 0.025);
    // いちばん長く続く「着いている」区間（一回りの端をまたいでよい）
    let best = 0, bestA = 0;
    for (let a = 0; a < N; a++) { if (!on[a] || on[(a + N - 1) % N]) continue; let n = 0; while (n < N && on[(a + n) % N]) n++; if (n > best) { best = n; bestA = a; } }
    if (!best) { best = N >> 1; bestA = y.indexOf(ymin); }
    let zc = 0; for (let k = 0; k < best; k++) zc += z[(bestA + k) % N]; zc /= best;
    out[L] = { y, z, ymin, a: bestA / N, d: best / N, zc, zLand: z[bestA], zLift: z[(bestA + best) % N] };
  }
  return out;
}
const sampleArr = (arr, p) => { const f = wrap(p) * N, i = Math.floor(f) % N, t = f - Math.floor(f); return arr[i] * (1 - t) + arr[(i + 1) % N] * t; };

// 体の上下を k 倍に（録った駆歩は腰が一回りに 17cm も沈み、兎のように跳ねて見えた。本物の駆歩の背の上下は 10cm ほど）
function calmBody(src, k) {
  const tracks = src.tracks.map((tr) => {
    if (tr.name !== 'BN_Spine_00_02_02.position') return tr;
    const v = tr.values.slice(), n = v.length / 3, m = [0, 0, 0];
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) m[a] += v[i * 3 + a] / n;
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) v[i * 3 + a] = m[a] + (v[i * 3 + a] - m[a]) * k;
    return new tr.constructor(tr.name, tr.times, v);
  });
  return new THREE.AnimationClip(src.name, src.duration, tracks);
}
// src を spec の拍子へ組み直した AnimationClip を返す
export function plantClip(...a) { const it = plantClipSteps(...a); let s = it.next(); while (!s.done) s = it.next(); return s.value; }
// K1360：八分の一ずつの区切りで組む形（humans_horse_model.js が札の間に使う。出来る動きは同じ）
export function* plantClipSteps(scene, HS, HX, src, name, spec) {
  if (spec.body && spec.body !== 1) src = calmBody(src, spec.body);
  const sc = skClone(scene), holder = new THREE.Group();
  holder.scale.setScalar(HS); holder.position.x = HX; holder.add(sc);
  const B = {}; sc.traverse((o) => { if (o.isBone) B[o.name] = o; });
  const mixer = new THREE.AnimationMixer(sc), act = mixer.clipAction(src); act.play();
  const M = measure(mixer, act, src, holder, B);
  yield;
  const T = src.duration;
  // 脚の骨の動きは脚ごとに時間を曲げて読む（区切りごとの補間の道具）
  const legTr = [];
  for (const tr of src.tracks) { const bn = tr.name.split('.')[0]; const L = Object.keys(LEGS).find((k) => LEGS[k].re.test(bn)); if (L) legTr.push({ tr, L, bone: B[bn], prop: tr.name.split('.')[1], it: tr.createInterpolant() }); }
  const outV = legTr.map((x) => new Float32Array((N + 1) * x.tr.getValueSize()));
  const times = new Float32Array(N + 1); for (let i = 0; i <= N; i++) times[i] = T * i / N;
  // 着いた真ん中の蹄の向き（世界の向き）
  const toeRest = {};
  for (const L in LEGS) { act.time = wrap(M[L].a + M[L].d / 2) * T; mixer.update(0); holder.updateMatrixWorld(true); toeRest[L] = worldQuat(B[LEGS[L].hoof], new THREE.Quaternion()); }
  for (let i = 0; i <= N; i++) {
    if (i % 12 === 11) yield;
    const p = i / N;
    act.time = T * (i % N) / N; mixer.update(0);
    // 脚ごとの元の時刻と狙いの蹄の所
    const goal = {}, ps = {};
    for (const L in LEGS) {
      const m = M[L], u = wrap(p - spec.land[L]), d = spec.duty, S = d * spec.stride;
      if (u < d) {
        const s = u / d; ps[L] = m.a + s * m.d;
        goal[L] = { z: m.zc + S / 2 - s * S, y: m.ymin, st: Math.sin(Math.PI * s) };
      } else {
        const s = (u - d) / (1 - d); ps[L] = m.a + m.d + s * (1 - m.d);
        const zs = sampleArr(m.z, ps[L]), den = m.zLand - m.zLift;
        const f = Math.abs(den) > 1e-3 ? Math.max(-0.25, Math.min(1.25, (zs - m.zLift) / den)) : s;
        // 浮く所の真ん中ほど元の弧に任せ、端では狙いの着く所・離れる所へ寄せる
        goal[L] = { z: (m.zc - S / 2) + f * S, y: m.ymin + (sampleArr(m.y, ps[L]) - m.ymin) * spec.lift, st: 0 };
      }
    }
    for (const x of legTr) {
      const v = x.it.evaluate(wrap(ps[x.L]) * T);
      if (x.prop === 'quaternion') x.bone.quaternion.fromArray(v); else if (x.prop === 'position') { x.bone.position.fromArray(v); if (F63ONCE) ONCE.moved(x.bone); } else if (x.prop === 'scale') { x.bone.scale.fromArray(v); if (F63ONCE) ONCE.moved(x.bone); }
    }
    holder.updateMatrixWorld(true);
    for (const L in LEGS) {
      const g = goal[L], hoof = B[LEGS[L].hoof], chain = [LEGS[L].x0, ...LEGS[L].chain].map((n) => B[n]);
      for (let it = 0; it < 14; it++) {
        worldPos(hoof, _e);
        if (Math.hypot(_e.y - g.y, _e.z - g.z) < 0.003) break;
        for (let c = 0; c < chain.length; c++) {
          const bn = chain[c]; worldPos(bn, _j); worldPos(hoof, _e);
          let da = Math.atan2(g.y - _j.y, g.z - _j.z) - Math.atan2(_e.y - _j.y, _e.z - _j.z);
          while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          // 先の関節ほど控えめに（球節・膝・飛節だけが折れ曲がって不自然にならないよう、肩と股にも分ける）
          const w = CCD_W[c];
          rotAboutX(bn, Math.max(-0.25, Math.min(0.25, -da * w)));
        }
      }
      if (DBG) { hoof.getWorldPosition(_e); (DBG[name + L] ||= []).push([i, +g.st.toFixed(2), +(_e.y - g.y).toFixed(3), +(_e.z - g.z).toFixed(3)]); }
      // 蹄の向き：着いている間は地面に平らに（元の動きの着いた真ん中の向き）
      const toe = hoof;
      if (g.st > 0) {
        worldQuat(toe.parent, _pq);
        _q.copy(_pq).invert().multiply(toeRest[L]);
        toe.quaternion.slerp(_q, Math.min(1, g.st * 1.6));
        toe.updateMatrixWorld(true);
      }
    }
    legTr.forEach((x, k) => {
      const n = x.tr.getValueSize();
      if (x.prop === 'quaternion') x.bone.quaternion.toArray(outV[k], i * n);
      else if (x.prop === 'position') x.bone.position.toArray(outV[k], i * n);
      else x.bone.scale.toArray(outV[k], i * n);
    });
  }
  const tracks = src.tracks.map((tr) => { const k = legTr.findIndex((x) => x.tr === tr); return k < 0 ? tr : new tr.constructor(tr.name, times, outV[k]); });
  mixer.stopAllAction(); mixer.uncacheRoot(sc);
  const clip = new THREE.AnimationClip(name, T, tracks);
  // anchor：左後が着く所（どの歩様も一回りの同じ所で左後が着くように、回す時にずらす）
  clip.userData = { stride: spec.stride, anchor: spec.land.LH };
  return clip;
}
