// 人の処理：足と体の動き。外部向けの入口は humans.js。
import { flag1227 } from './motion1227.js';
import { GAIT } from './k1475.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { isNamed, SRC, v3, m0, v1, HUM } from './humans_shared.js';
import { _tgt2, rotWorld, _right, clamp01, _tgt, _up, _fwd, ik2, _pole, ease, _T, _P, aimBone, chainBegin, chainEnd } from './humans_pose.js';
import { GENERALS, RIDE, DEATH_END, angleDiff } from './units.js';
import { reinPose } from './humans_arms.js';
import { WORLD, ARMY } from './humans_context.js';
import { groundAt } from './floors.js';
import { drawGroundAt } from './render_camera.js';
import { cutReaction } from './army_anim.js';
import { reduceMotion } from './settings.js';
import { setFaceMorph } from './humans_face_geometry.js';
import { syncBones } from './humans_bones.js';
import { stoolWeight } from './sit1227.js';
const K744SP = typeof location === 'undefined' || !/[?&]k744sp=0/.test(location.search);   // K744 侍の足の開き（下の lowerBody）。?k744sp=0 で前
const K744UP = typeof location === 'undefined' || !/[?&]k744up=0/.test(location.search);
const YARI20 = typeof location === 'undefined' || !/[?&]k20yari=0/.test(location.search);   // motion_aaa 20 槍兵の駆け（下の gaitWeight）。?k20yari=0 で前
const AAA25 = typeof location === 'undefined' || !/[?&]aaa25=0/.test(location.search);   // motion_aaa 25 傷の場所でかばう（下の vitals・woundSides）。?aaa25=0 で前
export const AAA34 = typeof location === 'undefined' || !/[?&]aaa34=0/.test(location.search);   // motion_aaa 34 足の拍子を先に（humans_animate・startStep）。?aaa34=0 で前
const AAA29 = typeof location === 'undefined' || !/[?&]aaa29=0/.test(location.search);   // motion_aaa 29 個体差の残り：動き出しの反応（下の gaitHabit・startStep。疲れやすさは TIRE24）。?aaa29=0 で前
// motion_aaa 34・35 足Phase（12/4 クラウドか）：走りと録った担ぎの歩き・走りを、土台の歩きと同じ足の拍子へ合わせる（humans_animate.js legPhase）。?k34=0 で前
export const K34 = typeof location === 'undefined' || !/[?&]k34=0/.test(location.search);
export const TIRE24 = typeof location === 'undefined' || !/[?&]k24tire=0/.test(location.search);   // motion_aaa 24・29 戦い続けた疲れが体に貯まる（人ごとの疲れやすさ・下の vitals と humans_animate の歩幅）。?k24tire=0 で前
export const K89M = typeof location === 'undefined' || !/[?&]k89=0/.test(location.search);   // motion_aaa 8・9 横移動・後退（12/4 クラウドし・lowerBody）。?k89=0 で前
const K705HOHA = typeof location === 'undefined' || !/[?&]k705hoha=0(&|$)/.test(location.search);   // K705 歩き：腰の落としを着く脚で受ける（gaitWeight）
const K744KUBI = typeof location === 'undefined' || !/[?&]k744kubi2=0/.test(location.search);   // K744 武将・侍が待つ間に首を垂れる（下の vitals）。?k744kubi2=0 で前   // K744 侍・武将の胸を起こす歩き（下の gaitHabit）。?k744up=0 で前
const FM51 = typeof location === 'undefined' || !/[?&]fm51=0/.test(location.search);
const V54 = typeof location === 'undefined' || !/[?&]v54=0/.test(location.search);   // motion_aaa 54 揃った隊の持ち直しを近くへ伝わる波に（下の idleLife）。?v54=0 で前
let _rip54 = 0;   // motion_aaa 51 隊の様子で歩く首の癖の大きさを変える（下の vitals）。?fm51=0 で前

// 歩行の高さと細分した描画面が違う時も、足裏は目に見える地面へ据える。
// 板床・坂・橋の高さは残す。近景の既存の足合わせだけで使い、兵の位置は変えない。
function footGround(x, z, y) {
  const floor = groundAt(WORLD, x, z, y);
  if (!WORLD.def.visualFootGround || Math.abs(floor - WORLD.heightAt(x, z)) > .02) return floor;
  const drawn = drawGroundAt(WORLD, x, z);
  return Number.isFinite(drawn) ? drawn : floor;
}


// ---- 名のある武将の立ち姿：戦っていない時は刀を納め、右手に采配。胸を張り、采配を上げる・前を指す・振る ----
// 戦い始めたら（敵を狙う・打ち合う・受ける）、采配を下げて刀を抜く（今の armsPose へ）
let SAIHAI = null;
function saihaiMesh() {
  if (!SAIHAI) {
    const lac = new THREE.MeshStandardMaterial({ color: 0x14110e, roughness: 0.35 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.3, metalness: 0.8 });
    const paper = new THREE.MeshStandardMaterial({ color: 0xece4d0, roughness: 0.9, side: THREE.DoubleSide });
    const hd = new THREE.CylinderGeometry(0.011, 0.013, 0.42, 6); hd.translate(0, 0.13, 0);
    const cap = new THREE.CylinderGeometry(0.016, 0.016, 0.03, 8); cap.translate(0, 0.34, 0);
    // 房：短冊を短く束ねる。正の y 軸を下へ向けるのは cmdPose の共通処理。
    const strips = [];
    for (let i = 0; i < 24; i++) {
      const L = 0.12 * (0.85 + (i % 4) * 0.05);
      const st = new THREE.PlaneGeometry(0.013, L, 1, 3); st.translate(0, L / 2, 0);
      { const p = st.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k); p.setZ(k, 0.08 * y * y / L); } }
      const a = i * 2.39996;
      st.rotateY(a); st.rotateZ(0.06 * Math.cos(a));
      st.translate(0.01 * Math.cos(a), 0, 0.01 * Math.sin(a));
      strips.push(st);
    }
    const tuftG = mergeGeometries(strips);
    SAIHAI = { lac, gold, paper, hd, cap, tuftG };
  }
  const S_ = SAIHAI;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(S_.hd, S_.lac), new THREE.Mesh(S_.cap, S_.gold));
  const tuft = new THREE.Mesh(S_.tuftG, S_.paper); tuft.position.y = 0.34;
  g.add(tuft); g.userData.tuft = tuft;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  return g;
}
const _cq = new THREE.Quaternion();
const _cq2 = new THREE.Quaternion();
const _cm = new THREE.Matrix4();
const _cv = new THREE.Vector3();
const _cv2 = new THREE.Vector3();
const _ch = new THREE.Vector3();
const _cy = new THREE.Vector3(0, 1, 0);
// 采配を仕舞い、刀を戻す（人をやめる時も）
// 11/20 クラウドか（K412 kaito「前夜に棒や槍を持つ者がいる。蘭丸・力丸が采配のような物を持っている」）：u.noWpn（本能寺の前夜）の間は采配も出さず、仕舞う時に刀・槍も戻さない
function cmdOff(h) { if (h.saihai) h.saihai.visible = false; if (h.cmdHid) { h.cmdHid = false; if (h.u.wpn && !h.u.noWpn) h.u.wpn.visible = true; } }
// 12/11 kaito 実機 20「武将は采配を持たず槍か刀で戦う」：名のある武将も采配を出さず、得物（刀・槍）を手に持ったまま（全戦共通・?k1211_20=0 で前）
const K1211_20 = typeof location === 'undefined' || !/[?&]k1211_20=0(&|$)/.test(location.search);
function cmdPose(h, B, dt, time, w, engaged) {
  const u = h.u;
  if (K1211_20) { cmdOff(h); return false; }
  // K450 本能寺：小姓衆は前夜も戦でも采配（棒の先に白い物）を持たない
  // 11/22 クラウド 本能寺の持ち主（K450 の続き）：寝込みを襲われた寺の者（寝間着の小袖 honnoCloth）は名のある近臣も采配を持たない（組を移っても）
  if (u.isPlayer || u.noWpn || u.look?.honnoCloth || h.look?.honnoCloth || /小姓/.test(u.group?.name || '') || w !== 'sword' || !isNamed(h.look) || h.far) { cmdOff(h); return false; }
  // 敵が近い（7m）か、打ち合っている時だけ刀を抜く（遠くの敵を狙っているだけなら采配のまま）
  const tg = lookTarget(u, _tgt2) ? _tgt2 : null, near = !!tg && Math.hypot(tg.x - u.pos.x, tg.z - u.pos.z) < 7;
  const calm = !near && !u.atk && !u.pAtk && !u.swing && !(u.guard || u.guardFlash > 0 || u.guarding > 0) && !(u.stagger > 0.3);
  h.cmdK = (h.cmdK ?? (calm ? 1 : 0)) + ((calm ? 1 : 0) - (h.cmdK ?? 0)) * Math.min(1, dt * 4);
  const on = h.cmdK > 0.5;
  if (!on) { cmdOff(h); return false; }
  u.wpn.visible = false; h.cmdHid = true;
  if (!h.saihai) { h.saihai = saihaiMesh(); h.root.add(h.saihai); }
  h.saihai.visible = true;
  // しぐさ：構え（腰の前）・掲げる（胸の前）・指す（腕を伸ばして前か斜め前）・振る（指して上下に）
  const C = h.cmd || (h.cmd = { t: 1 + h.seed * 3, mode: 0, yaw: 0, cur: new THREE.Vector3(0.05, -0.4, 0.2) });
  C.t -= dt;
  if (C.t <= 0) {
    // 武将ごとの采配の癖（GENERALS の cmd）：bold 大きく振り下ろす・lively 指して振る事が多い・calm 構えて掲げる事が多い
    const gd = (typeof h.look.face === 'string' && GENERALS[h.look.face.slice(2)]) || {};
    const P = gd.cmd === 'bold' ? [0.28, 0.42, 0.62, 0.74] : gd.cmd === 'lively' ? [0.2, 0.32, 0.62, 0.86] : gd.cmd === 'calm' ? [0.5, 0.78, 0.92, 0.97] : [0.36, 0.56, 0.8, 0.92];
    const r = Math.random();
    C.mode = r < P[0] ? 0 : r < P[1] ? 1 : r < P[2] ? 2 : r < P[3] ? 3 : 4;
    C.yaw = (Math.random() - 0.5) * 0.9;
    C.t = C.mode === 0 ? 3 + Math.random() * 4 : C.mode === 3 ? 1.6 : C.mode === 4 ? 1.3 : 2 + Math.random() * 2;
    C.t0 = C.t;
  }
  // 胸を張る（馬上は小さく）。馬上の武将は腰を据えて背を立て、顎を引いて前を見下ろす
  const mk = u.mounted ? 0.4 : 1;
  rotWorld(B.Spine1, _right, -0.05 * mk); rotWorld(B.Spine2, _right, -0.06 * mk);
  if (u.mounted) { rotWorld(B.Spine, _right, -0.05); rotWorld(B.Neck, _right, 0.06); }
  // 右手の置き所（肩からの、体の右・上・前の量）
  let tx = 0.06, ty = -0.4, tz = 0.2;
  if (C.mode === 1) { tx = 0.0; ty = -0.14; tz = 0.34; }
  else if (C.mode === 4) {
    // 号令の振り下ろし：頭の上へ高く掲げ、溜めてから、前へ一気に振り下ろして止める
    const q = 1 - clamp01(C.t / (C.t0 || 1.3));
    tx = 0.05 + Math.sin(C.yaw) * 0.2; tz = q < 0.45 ? 0.15 : 0.5 * Math.cos(C.yaw); ty = q < 0.45 ? 0.42 : q < 0.6 ? 0.42 - (q - 0.45) / 0.15 * 0.5 : -0.08;
    if (q > 0.45 && q < 0.62) rotWorld(B.Spine1, _right, 0.08);
  } else if (C.mode >= 2) {
    tx = Math.sin(C.yaw) * 0.5 + 0.02; tz = Math.cos(C.yaw) * 0.5; ty = 0.06 + (C.mode === 3 ? Math.sin(time * 7) * 0.12 : 0);
  }
  const k = Math.min(1, dt * (C.mode === 4 ? 12 : 3));
  C.cur.x += (tx - C.cur.x) * k; C.cur.y += (ty - C.cur.y) * k; C.cur.z += (tz - C.cur.z) * k;
  B.RightArm.getWorldPosition(_ch);
  _tgt.copy(_ch).addScaledVector(_right, C.cur.x).addScaledVector(_up, C.cur.y).addScaledVector(_fwd, C.cur.z);
  ik2(B.RightArm, B.RightForeArm, B.RightHand, _tgt, _pole.copy(_right).multiplyScalar(0.7).addScaledVector(_up, -1).addScaledVector(_fwd, -0.2));
  // 指す時は、顔もそちらへ
  if (C.mode >= 2) { const a = C.yaw * clamp01(C.cur.y + 0.4); rotWorld(B.Neck, _up, a * 0.35); rotWorld(B.Head, _up, a * 0.3); }
  // 左手：馬上は手綱、徒は太刀の柄に置く
  if (u.mounted) reinPose(h, B, u, u.isPlayer && SRC.fingers ? (u.fpk || 0) : 0, false);
  else if (h.parts.koshi) {
    h.parts.koshi.updateWorldMatrix(true, false);
    _tgt2.set(-0.215, 0.975, 0.3).applyMatrix4(h.parts.koshi.matrixWorld);
    ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt2, _pole.copy(_right).multiplyScalar(-1).addScaledVector(_up, -0.4).addScaledVector(_fwd, -0.3));
  }
  // 采配を右手に：柄は前腕の向きから少し上へ。房は下へ垂れ、振ると遅れてなびく
  B.RightForeArm.getWorldPosition(_cv); B.RightHand.getWorldPosition(_cv2);
  // 構え・掲げる時は柄を前の斜め上へ、指す・振る時は腕の向きの先へ
  const pk = clamp01((C.cur.y + 0.2) / 0.25);
  const dir = _ch.copy(_cv2).sub(_cv).normalize().multiplyScalar(pk).addScaledVector(_fwd, 0.4 * (1 - pk)).addScaledVector(_up, 0.25 + 0.75 * (1 - pk)).addScaledVector(_right, 0.1 * (1 - pk)).normalize();
  const sh = h.saihai;
  _cq.setFromUnitVectors(_cy, dir);
  h.root.updateWorldMatrix(true, false);
  _cm.compose(_cv2.addScaledVector(dir, 0.04), _cq, v3.set(1, 1, 1));
  sh.matrixAutoUpdate = false;
  sh.matrix.copy(m0.copy(h.root.matrixWorld).invert()).multiply(_cm);
  // 房：世界の下へ寄せる（柄の座標で）
  const td = v1.copy(dir).multiplyScalar(0.25).addScaledVector(_up, -1).addScaledVector(_fwd, C.mode === 3 ? Math.cos(time * 7) * 0.3 : 0).normalize();
  _cq2.copy(_cq).invert();
  td.applyQuaternion(_cq2);
  sh.userData.tuft.quaternion.setFromUnitVectors(_cy, td);
  return true;
}

// 倒れた体の接地。調べる関節の表は使い回し、毎コマ配列を作らない。
const K1221KAO = typeof location === 'undefined' || !/[?&]k1221kao=0(&|$)/.test(location.search);
const K1221SHI = typeof location === 'undefined' || !/[?&]k1221shi=0(&|$)/.test(location.search);
const MK1227C = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('mk1227c');   // 文句表の束3：遠い亡骸も胴と手足を地へ合わせる（下の groundLimbs）
const FALL_SUPPORT = [['Hips', 0.16], ['Spine2', 0.2]];
const LIMBS = [['LeftArm', 'LeftForeArm', 0.08], ['LeftForeArm', 'LeftHand', 0.06],
  ['RightArm', 'RightForeArm', 0.08], ['RightForeArm', 'RightHand', 0.06],
  ['LeftUpLeg', 'LeftLeg', 0.08], ['LeftLeg', 'LeftFoot', 0.06],
  ['RightUpLeg', 'RightLeg', 0.08], ['RightLeg', 'RightFoot', 0.06]];
function groundLimbs(h) {
  if (!WORLD) return;
  const B = h.bones;
  // 回廊・上階では下の庭へ手足を引かない。救助中は体を下ろさない。
  const floor = h.u.corpseFloorY ?? (h.u.death?.floor ? h.u.pos.y : undefined);
  // 12/21 遊んだ人の声「死体がリアルでない」（K1265）：深手で倒れて救いを待つ者（death.aid・這っても担がれてもいない間）は地へ下ろさず、
  //   腰が 0.3m 浮いて両腕・片脚を宙へ上げたまま伏せ、宙を泳ぐ亡骸に見えた（姉川で五人を倒して測った：手 0.6〜0.85m・足 0.45〜0.69m）。待つ間は亡骸と同じに下ろす。?k1221shi=0 で前
  const D0 = h.u.death, waitAid = K1221SHI && D0?.aid && !(D0.crawl > 0) && !(D0.carry > 0) && !D0.helper && !(D0.throe > D0.th);
  // 12/27 文句表の束3（docs/specs/monku3_shi_1227.md）：遠い軽い姿（h.far）の亡骸は、胴と手足を地へ合わせる締めが戦ごとの旗（settleFallenBody 6 戦・settleFallenLimbs 12 戦）の戦でしか
  //   効かず、旗の無い戦では録った横倒れ（dieR・dieR2）の終わりの姿のまま腰・胸が 0.5〜1.2m 宙に残った（姉川で数えた）。旗の無い戦も同じ締めに。?try=1 の陰・?mk1227c=0 で前
  const settle = (!h.far || floor !== undefined || MK1227C || WORLD.def.settleFallenLimbs) && (!h.u.death?.aid || waitAid)
    ? ease(0.9, 2.2, h.u.death?.t || 0) : 0;
  // 鳥取は軽い姿も腰と胸で支える。手足だけを下ろして胴が浮くのを防ぐ。
  // 指定のない戦は従来どおり近景だけ。止まった亡骸の姿は既存の処理で使い回す。
  // 根元の倒れと別に骨を下ろすので、兵の位置や当たり、救助の進行には触れない。
  if (settle > 0 && (!h.far || MK1227C || WORLD.def.settleFallenBody)) {
    let shift = -Infinity;
    for (let i = 0; i < FALL_SUPPORT.length; i++) {
      const support = FALL_SUPPORT[i];
      B[support[0]].getWorldPosition(_T);
      shift = Math.max(shift, (floor ?? groundAt(WORLD, _T.x, _T.z, h.u.pos.y)) + support[1] - _T.y);
    }
    if (Math.abs(shift) > 0.005) {
      h.model.getWorldPosition(_T); _T.y += shift * settle;
      h.model.position.copy(h.model.parent.worldToLocal(_T));
      // 手足の座標を読む時に必要な骨の枝だけ更新する。ここで全身を辿り直さない。
      h.model.updateWorldMatrix(true, false);
    }
  }
  // motion_aaa 47 短い物理→姿の固め：近い亡骸だけ、手足の先が地を打った速さで一度小さく跳ね返り、0.6秒ほどで減って寝姿に固まる
  //   （前は地に着いた所でぴたりと止まり、腕が重さの無い板のように見えた）。骨の数・材質は増やさない。?v47=0 で前
  const D47 = V47 && !h.far && h.u.death && !h.u.death.aid ? h.u.death : null;
  let R47 = null, dt47 = 0;
  if (D47) {
    R47 = h.rg47 || (h.rg47 = { t: D47.t || 0, y: new Float32Array(8), a: new Float32Array(8), s: new Float32Array(8).fill(-1) });
    dt47 = Math.max(0, (D47.t || 0) - R47.t); R47.t = D47.t || 0;
  }
  for (let i = 0; i < LIMBS.length; i++) {
    const limb = LIMBS[i], root = B[limb[0]], end = B[limb[1]], lift = limb[2];
    let b47 = 0;
    if (R47) {
      end.getWorldPosition(_T);
      const gy0 = (floor ?? groundAt(WORLD, _T.x, _T.z, h.u.pos.y)) + lift;
      const vy = dt47 > 0.001 ? (_T.y - R47.y[i]) / dt47 : 0;
      R47.y[i] = _T.y;
      // 初めて地を打った時：落ちる速さに応じた跳ね（重い脚は小さく・腕は大きく）
      if (R47.s[i] < 0 && _T.y <= gy0 + 0.01 && (D47.t || 0) > 0.05) {
        R47.s[i] = 0;
        R47.a[i] = vy < -0.6 ? Math.min(i < 4 ? 0.09 : 0.05, -vy * (i < 4 ? 0.022 : 0.012)) * (0.8 + h.seed * 0.4) : 0;
      } else if (R47.s[i] >= 0) R47.s[i] += dt47;
      if (R47.a[i] > 0 && R47.s[i] >= 0 && R47.s[i] < 0.7) {
        const s = R47.s[i];
        b47 = R47.a[i] * Math.abs(Math.sin(s * 14)) * Math.exp(-s * 6.5);
      }
    }
    for (let k = 0; k < 2; k++) {
      end.getWorldPosition(_T);
      const gy = (floor ?? groundAt(WORLD, _T.x, _T.z, h.u.pos.y)) + lift + b47;
      if (_T.y >= gy - 0.005 && (!settle || _T.y <= gy + 0.005)) break;
      _P.copy(_T); _P.y = _T.y > gy ? _T.y + (gy - _T.y) * settle : gy;
      aimBone(root, _T, _P);
    }
  }
}
// 当たった時の反応：envelope は当たってすぐ強く、ゆっくり戻る
// 12/28 あいみ「攻撃受けて、ダメージ受けた時の反応がおかしい」：数＝正面から打たれると頭が敵の方へ 4〜7cm 寄り、背から打たれると後ろへ 7cm 反っていた（逆）。
//   根＝体の根元が鏡（K697 の体）で _right が体の左を指すので、前後の倒れと膝の回しが全部裏返る。打たれた反応の間だけ軸を正す（全体の軸は F92 の受け持ち ?f92jiku=1）。
//   続けて打たれると崩れが 0 へ戻ってからやり直し、頭が跳ねた→同じ向きの続きは前の崩れからつなぐ。本人の崩れは見て分かる大きさに。?k1228hit=0 で前
const HITDIR = typeof location === 'undefined' || !/[?&]k1228hit=0(&|$)/.test(location.search);
function hitReact(h, B, H) {
  const y = h.u.heading, flip = HITDIR && _right.x * Math.cos(y) - _right.z * Math.sin(y) < 0;
  if (flip) _right.negate();
  hitReact0(h, B, H);
  if (flip) _right.negate();
}
function hitReact0(h, B, H) {
  const q = clamp01(H.t / Math.max(0.05, H.dur || 0.4));
  // 当たりごとに崩れの大きさを変える（同じ打たれ方を皆が同じ形でしない）。深手ほど大きい
  if (H.amp === undefined) H.amp = (0.75 + Math.random() * 0.5) * (H.heavy ? 1.3 : 1);
  // 深手でも胸・首・斬られた肩の角度を足し過ぎない。強さは膝の沈みで受ける。
  let e = Math.sin(Math.min(1, q * 2.2) * Math.PI / 2) * (1 - ease(0.3, 1, q)) * Math.min(H.byP ? 1.6 : 1.15, H.amp);
  if (HITDIR) {
    if (h.hitH !== H) { h.hitC = h.hitH && h.hitF === H.from && (ARMY?.time ?? 0) - (h.hitAt || 0) < 0.12 ? h.hitE || 0 : 0; h.hitH = H; h.hitF = H.from; }
    if (h.u.isPlayer) e *= 1.35;
    e = Math.max(e, h.hitC * (1 - ease(0, 0.6, q))); h.hitE = e; h.hitAt = ARMY?.time ?? 0;
  }
  const sd = H.side || (h.seed > 0.5 ? 1 : -1);
  const k = H.kind;
  // 体の崩れ：重い当たりは膝が抜けて腰が落ち、遅れて立て直す（上体だけが揺れる人形にしない）
  if (HUM.fx && !h.far && k !== 'flinch' && k !== 'kneel' && !h.u.mounted) {
    const kn = e * (H.heavy || H.byP ? 0.55 : 0.25);
    const a = sd > 0 ? B.RightLeg : B.LeftLeg, b = sd > 0 ? B.LeftLeg : B.RightLeg;
    rotWorld(a, _right, 0.5 * kn); rotWorld(b, _right, 0.3 * kn);
    rotWorld(B.LeftUpLeg, _right, -0.2 * kn); rotWorld(B.RightUpLeg, _right, -0.2 * kn);
    h.model.position.y -= 0.05 * kn;
  }
  if (HIT45 && !h.far && (k === 'flinch' || k === 'recoil' || k === 'stumble' || k === 'side')) { hitReact45(h, B, H, q, e, sd); }
  else if (k === 'flinch') { rotWorld(B.Spine1, _right, -0.12 * e); rotWorld(B.Neck, _right, -0.25 * e); rotWorld(B.Head, _fwd, 0.15 * sd * e); }
  else if (k === 'recoil') { rotWorld(B.Spine, _right, -0.22 * e); rotWorld(B.Spine2, _right, -0.12 * e); rotWorld(B.Neck, _right, -0.3 * e); rotWorld(B.Spine1, _up, 0.12 * sd * e); }
  else if (k === 'side') { rotWorld(B.Spine, _fwd, 0.3 * sd * e); rotWorld(B.Spine2, _up, 0.25 * sd * e); rotWorld(B.Head, _fwd, 0.2 * sd * e); }
  else if (k === 'kneel' && !h.u.mounted && !h.u.isPlayer) {
    // 当たりで胸が先に跳ね、遅れて片膝が折れる。立ち直る時は足の上へ胸を戻す。
    const down = ease(0.03, 0.24, q) * (1 - ease(0.58, 1, q));
    const rise = Math.sin(ease(0.58, 1, q) * Math.PI) * 0.25;
    const frontU = sd > 0 ? B.LeftUpLeg : B.RightUpLeg, frontL = sd > 0 ? B.LeftLeg : B.RightLeg;
    const rearU = sd > 0 ? B.RightUpLeg : B.LeftUpLeg, rearL = sd > 0 ? B.RightLeg : B.LeftLeg;
    rotWorld(frontU, _right, -0.85 * down); rotWorld(frontL, _right, 1.35 * down);
    rotWorld(rearU, _right, 0.12 * down); rotWorld(rearL, _right, 1.45 * down);
    rotWorld(B.Spine, _right, -0.18 * e * (1 - down) + 0.22 * down + rise);
    rotWorld(B.Spine1, _fwd, 0.12 * sd * down); rotWorld(B.Neck, _right, -0.15 * e);
    h.model.position.y = Math.min(h.model.position.y, -0.31 * down);
  }
  else if (k === 'stumble') {
    rotWorld(B.Spine, _right, 0.2 * e); rotWorld(B.RightUpLeg, _right, 0.35 * e); rotWorld(B.LeftUpLeg, _right, -0.3 * e); rotWorld(B.LeftLeg, _right, 0.5 * e);
    rotWorld(B.LeftArm, _fwd, -0.4 * e);
    h.model.position.y -= 0.06 * e;
  }
  const cut = !h.u.mounted && !h.u.isPlayer ? cutReaction(H, h.u.id) : 0;
  // 肩を引かれて折れる／胸を押し返される／片脚が抜けて横へ崩れる。
  if (cut === 1) {
    rotWorld(B.Spine, _right, 0.3 * e); rotWorld(B.Spine1, _up, 0.22 * sd * e);
    rotWorld(B.Neck, _right, 0.16 * e);
  } else if (cut === 2) {
    rotWorld(B.Spine, _right, -0.2 * e); rotWorld(B.Hips, _fwd, 0.12 * sd * e);
    rotWorld(sd > 0 ? B.LeftUpLeg : B.RightUpLeg, _right, -0.24 * e);
  } else if (cut === 3) {
    rotWorld(B.Spine, _right, 0.16 * e); rotWorld(B.Hips, _fwd, -0.25 * sd * e);
    rotWorld(sd > 0 ? B.RightLeg : B.LeftLeg, _right, 0.42 * e);
    h.model.position.y -= 0.06 * e;
  }
}

// motion_aaa 45 被弾：当たった向き（前・後ろ・左・右）と強さ（軽・中・重）で崩れを分ける。
//   頭は当たりの瞬間に先に跳ね（鞭のように）、胸と腰は一拍遅れて押され、重い当たりほど足が一歩受けに出て腕が釣り合いを取る。
//   甲冑で止まった・受けた当たりは軽（首と胸が小さく跳ねるだけ）。骨を回すだけで、当たり・傷・時計は変えない。?k45hit=0 で前
const HIT45 = !(typeof location !== 'undefined' && /[?&]k45hit=0/.test(location.search));
function hitReact45(h, B, H, q, e, sd) {
  const sev = H.severity ?? (H.heavy ? 0.7 : 0.35);
  const tier = H.res === 'armor' || H.res === 'block' || H.kind === 'flinch' ? 0 : (H.heavy || H.byP || sev >= 0.65) ? 2 : 1;
  const s = tier === 0 ? 0.6 : tier === 1 ? 1 : 1.35;
  // 頭は早く跳ねて早く戻る。胸・腰は e（少し遅れて大きく、ゆっくり戻る）
  const eh = Math.sin(Math.min(1, q * 3.4) * Math.PI / 2) * (1 - ease(0.18, 0.75, q)) * Math.min(1.4, H.amp || 1);
  const step = tier > 0 && !h.u.mounted ? Math.sin(ease(0.08, 0.55, q) * Math.PI) * (tier === 2 ? 1 : 0.55) : 0;
  const from = H.from || (H.kind === 'stumble' ? 'back' : H.kind === 'side' ? (sd > 0 ? 'right' : 'left') : 'front');
  if (from === 'back') {
    // 背を押されて胸が前へ折れ、頭は遅れて後ろへ残る。前の足が一歩前へ受けに出る
    rotWorld(B.Spine, _right, 0.16 * s * e); rotWorld(B.Spine1, _right, 0.08 * s * e);
    rotWorld(B.Neck, _right, -0.24 * s * eh); rotWorld(B.Spine2, _up, 0.08 * sd * e);
    if (step) { rotWorld(sd > 0 ? B.LeftUpLeg : B.RightUpLeg, _right, -0.38 * step); rotWorld(sd > 0 ? B.LeftLeg : B.RightLeg, _right, 0.3 * step); }
  } else if (from === 'left' || from === 'right') {
    // 横から：当たった側から遠ざかるように胴が折れ、頭は遅れて当たった側へ残り、肩が捻られる
    rotWorld(B.Spine, _fwd, 0.22 * sd * s * e); rotWorld(B.Spine2, _up, 0.2 * sd * s * e);
    rotWorld(B.Head, _fwd, -0.14 * sd * s * eh); rotWorld(B.Neck, _right, -0.1 * s * eh);
    if (step) { rotWorld(B.Hips, _fwd, -0.08 * sd * step); rotWorld(sd > 0 ? B.LeftLeg : B.RightLeg, _right, 0.32 * step); }
  } else {
    // 前から：首が先に後ろへ跳ね、胸が押し返され、肩が当たった側へ捻られる。後ろの足が一歩下がって受ける
    rotWorld(B.Neck, _right, -0.28 * s * eh); rotWorld(B.Spine, _right, -0.16 * s * e); rotWorld(B.Spine2, _right, -0.1 * s * e);
    rotWorld(B.Spine1, _up, 0.11 * sd * s * e); rotWorld(B.Head, _fwd, 0.1 * sd * eh);
    if (step) { rotWorld(sd > 0 ? B.RightUpLeg : B.LeftUpLeg, _right, 0.3 * step); rotWorld(sd > 0 ? B.RightLeg : B.LeftLeg, _right, 0.36 * step); }
  }
  // 重い当たりは両の腕が外へ開いて釣り合いを取る（得物の腕は小さく）
  if (tier === 2 && !h.u.mounted) {
    const a = e * 0.3;
    rotWorld(B.LeftArm, _fwd, -a); rotWorld(B.RightArm, _fwd, a * 0.45);
  }
}

// 倒れる途中の骨の形（倒れ切った後は少し残して、寝姿がねじれないよう弱める）
//   crumple：膝から崩れる。背が丸まり、首が落ち、両膝が折れる
//   forward：前へつんのめる。片足が泳いで前へ出て、上体が前へ折れ、手を前へ突こうとする
//   back：後ろへ吹っ飛ぶ。背が反り、首が後ろへ跳ね、腕が宙へ投げ出され、脚が前へ浮く
//   side：横へ崩れる。倒れる側の腰が落ち、体が横へ折れ、反対の腕が泳ぐ
function deathBody(h, B, D) {
  const paceK = Math.max(0, 1 - (D.t || 0) / DEATH_END);
  const t = (D.t || 0) / (1 + ((D.pace || 1) - 1) * paceK);
  const pv = h.dvar || (h.dvar = 0.8 + h.seed * 0.45);
  const hit = h.u.lastHit;
  const force = Math.min(1, (h.deathSpeed || 0) / 6 + (hit && (hit.heavy || hit.wkind === 'gun') ? 0.45 : 0));
  // 勢いがあるほど、胸に遅れて手足が投げ出される。着地後は力を抜いた寝姿へ戻す。
  const fling = Math.sin(ease(0.04, 0.7, t) * Math.PI) * force;
  const on = ease(0, 0.18, t) * (1 - 0.65 * ease(0.8, 1.6, t)) * pv;
  if (on < 0.01) return;
  const sd = D.side || 1;
  rotWorld(B.Hips, _up, 0.12 * sd * fling); rotWorld(B.Spine2, _up, -0.18 * sd * fling);
  rotWorld(B.LeftForeArm, _right, -0.22 * fling); rotWorld(B.RightForeArm, _right, -0.35 * fling);
  if (D.kind === 'crumple') {
    const c = on * ease(0.05, 0.6, t);
    rotWorld(B.Spine, _right, 0.25 * c); rotWorld(B.Spine1, _right, 0.3 * c); rotWorld(B.Neck, _right, 0.45 * c);
    rotWorld(B.LeftLeg, _right, 0.5 * c); rotWorld(B.RightLeg, _right, 0.35 * c);
    rotWorld(B.Spine2, _fwd, (h.seed - 0.5) * 0.4 * c);
  } else if (D.kind === 'forward') {
    // 泳ぐ足：はじめの 0.35 秒で片足が前へ出て、支えきれずに折れる
    const st_ = Math.sin(clamp01(t / 0.45) * Math.PI) * on;
    const fU = sd > 0 ? B.LeftUpLeg : B.RightUpLeg, fL = sd > 0 ? B.LeftLeg : B.RightLeg;
    rotWorld(fU, _right, -(0.7 + 0.25 * force) * st_); rotWorld(fL, _right, 0.6 * st_);
    rotWorld(B.Spine, _right, 0.35 * on); rotWorld(B.Spine1, _right, 0.25 * on);
    rotWorld(B.Neck, _right, -0.3 * on);   // 顔は地面を見まいと上がる
    // 腕は前へ（地に手を突こうとする）
    rotWorld(B.LeftArm, _right, -0.9 * on); rotWorld(B.RightArm, _right, -0.8 * on);
  } else if (D.kind === 'back') {
    const w = on * (1 - ease(0.1, 0.7, t) * 0.4) * (1 + 0.25 * force);
    rotWorld(B.Spine, _right, -0.35 * w); rotWorld(B.Spine1, _right, -0.2 * w); rotWorld(B.Neck, _right, -0.55 * w);
    // 腕は宙へ投げ出される（左右で高さを変える）
    rotWorld(B.LeftArm, _fwd, -1.1 * w); rotWorld(B.RightArm, _fwd, (0.8 + h.seed * 0.5) * w);
    rotWorld(B.LeftArm, _right, -0.4 * w * h.seed);
    // 脚は前へ浮く
    rotWorld(B.LeftUpLeg, _right, -0.45 * w); rotWorld(B.RightUpLeg, _right, -0.25 * w);
  } else if (D.kind === 'unhorse') {
    // 11/13 K059：落ちる間は鞍を挟んでいた脚の形が残り（腿が前・膝が曲がる）、腕は宙をつかむ。
    //   地を打つ頃（army_anim の TL≒0.6 秒）から脚がほどけ、地に着いた側の腕が体の下で支えようとする
    const st_ = (1 - ease(0.45, 0.85, t)) * on, fl = Math.sin(ease(0.05, 0.62, t) * Math.PI) * on;
    rotWorld(B.LeftUpLeg, _right, -0.8 * st_); rotWorld(B.RightUpLeg, _right, -0.75 * st_);
    rotWorld(B.LeftLeg, _right, 0.95 * st_); rotWorld(B.RightLeg, _right, 0.9 * st_);
    rotWorld(B.LeftArm, _fwd, -(0.9 + 0.3 * force) * fl); rotWorld(B.RightArm, _fwd, (0.7 + 0.4 * h.seed) * fl);
    rotWorld(B.Neck, _fwd, 0.35 * sd * fl); rotWorld(B.Spine1, _fwd, 0.25 * sd * fl);
    const br = ease(0.5, 0.75, t) * (1 - ease(0.9, 1.5, t)) * on;
    rotWorld(sd > 0 ? B.RightArm : B.LeftArm, _right, -0.8 * br);
  } else if (D.kind === 'side') {
    rotWorld(B.Spine, _fwd, 0.35 * sd * on); rotWorld(B.Spine1, _fwd, 0.2 * sd * on);
    const dn = sd > 0 ? B.RightLeg : B.LeftLeg, up = sd > 0 ? B.LeftUpLeg : B.RightUpLeg;
    rotWorld(dn, _right, 0.9 * on); rotWorld(up, _fwd, -0.3 * sd * on);
    rotWorld(sd > 0 ? B.LeftArm : B.RightArm, _fwd, -0.9 * sd * on);
    rotWorld(B.Neck, _fwd, -0.3 * sd * on);
  }
}

// 待つ間の暮らし：ときどき重心を片足へ移して長く休め、武器を持ち直し（肩をゆすって握りを確かめる）、首を回す
//   人ごとに間合いと癖が違う（せわしない人・じっとしている人）
// 11/20 K（kaito「隊列の中の突っ立ち」）：待つ間の重心の移し・持ち直し・首回しの間合いを六割に詰める（隊列で並ぶ者が長く動かず棒立ちに見えた）
function idleLife(h, B, dt, wIdle, st) {
  const I = h.idle || (h.idle = { t: 0.5 + h.seed * 3, lean: 0, leanT: 0, grip: -1, neck: -1, rate: 0.6 + ((h.seed * 19.3) % 1) * 0.9 });
  const k = wIdle * (1 - st);
  const g54 = V54 && !h.u.portrait ? h.u.group : null;
  const fg54 = g54 && !g54.routed && !g54.brokenWithdrawalPose && !h.u.confused && (g54.formation === 'line' || g54.formation === 'yari' || g54.formation === 'column')
    && (g54._terrainLoose || 0) + (g54._wob || 0) * 0.5 < 0.5 ? g54 : null;
  const now54 = fg54 ? performance.now() / 1000 : 0;
  I.t -= dt * I.rate;
  if (I.t <= 0) {
    const r = Math.random();
    if (r < 0.45) { I.leanT = I.leanT > 0 ? -1 : I.leanT < 0 ? (Math.random() < 0.5 ? 0 : 1) : (Math.random() < 0.5 ? 1 : -1); I.t = 2.5 + Math.random() * 4; }
    else if (r < 0.8) {
      I.grip = 0; I.t = 2 + Math.random() * 3.5;
      // 揃った隊で自分から持ち直した者は、波の起こり手になる（前の波が3秒以内なら重ねない）
      if (fg54 && (!fg54._rip54 || now54 - fg54._rip54.t > 3)) fg54._rip54 = { x: h.u.pos.x, z: h.u.pos.z, t: now54, id: ++_rip54 };
    }
    else { I.neck = 0; I.t = 2 + Math.random() * 3; }
  }
  // motion_aaa 54（12/4 クラウドわ）：「軍として揃っているが、人間は違う」。揃って立つ隊（横隊・槍衾・縦隊で乱れ無し）では、
  //   一人が持ち直すと4.5m 内の者が距離に応じて遅れて（1m ごとに約0.3秒＋人ごとの揺らぎ）持ち直し、列を波が渡る。
  //   全員同時にも、全くバラバラにもしない。続く者は四人に三人ほど（籤）で、続いた者は新しい波を起こさない。?v54=0 で前
  if (fg54 && fg54._rip54 && I.rip54 !== fg54._rip54.id && I.grip < 0) {
    const R = fg54._rip54, age = now54 - R.t, d = Math.hypot(h.u.pos.x - R.x, h.u.pos.z - R.z);
    if (d > 4.5 || age > 4 || age < 0) I.rip54 = R.id;
    else if (age >= 0.2 + d * 0.3 + ((h.seed * 7.13) % 1) * 0.3) {
      I.rip54 = R.id;
      if (d > 0.3 && ((h.seed * 97.1 + R.id * 0.618) % 1) < 0.75) { I.grip = 0; I.t = Math.max(I.t, 2 + Math.random() * 3); }
    }
  }
  // 胸を張って立つ（本の写真の具足の立ち姿）：待つ間は背を起こし、胸を開き、顎を引かずに前を見る。録った待ちの動きは前かがみで縮こまって見えた（10/28）
  //   侍・武将ほど大きく、足軽は半分。骨を足したり形を変えたりせず、角度だけ
  {
    const tier = h.u.look?.tier ?? (h.u.look?.haori ? 2 : 0);
    const up = k * (tier >= 2 ? 1 : tier >= 1 ? 0.8 : 0.5);
    if (up > 0.01 && !globalThis.__noUpright) {
      rotWorld(B.Spine, _right, -0.07 * up); rotWorld(B.Spine1, _right, -0.06 * up); rotWorld(B.Spine2, _right, -0.05 * up);
      rotWorld(B.Neck, _right, -0.1 * up); rotWorld(B.Head, _right, -0.04 * up);
      // 膝を伸ばして腰を上げる（膝を曲げて屈んだ構えに見せない）
      for (const sd of ['Left', 'Right']) { rotWorld(B[sd + 'Leg'], _right, -0.16 * up); rotWorld(B[sd + 'UpLeg'], _right, 0.08 * up); }
      h.model.position.y += 0.018 * up;
    }
  }
  // 見本は毎回同じ立ち姿（重心の移しや持ち直しの揺れを入れない）
  if (h.u.portrait) return;
  // 片足へ重心：休める足の膝がゆるみ、腰がそちらへ落ち、肩は逆へ傾く
  I.lean += (I.leanT - I.lean) * Math.min(1, dt * 1.2);
  const l = I.lean * k;
  if (Math.abs(l) > 0.01) {
    rotWorld(B.Hips, _fwd, 0.07 * l); rotWorld(B.Spine1, _fwd, -0.06 * l); rotWorld(B.Neck, _fwd, -0.03 * l);
    rotWorld(l > 0 ? B.LeftLeg : B.RightLeg, _right, 0.22 * Math.abs(l)); rotWorld(l > 0 ? B.LeftUpLeg : B.RightUpLeg, _right, -0.06 * Math.abs(l));
    h.model.position.y -= 0.01 * Math.abs(l);
    h.model.position.x += 0.008 * l;
  }
  // 持ち直し：一度沈んで、肩をすくめ、胸をひねって握りを確かめる（0.9 秒）
  if (I.grip >= 0) {
    I.grip += dt;
    const g = Math.sin(clamp01(I.grip / 0.9) * Math.PI) * k;
    rotWorld(B.Spine2, _up, -0.1 * g); rotWorld(B.Spine2, _right, -0.05 * g);
    h.model.position.y += 0.012 * Math.sin(clamp01(I.grip / 0.9) * Math.PI * 2) * k;
    for (const sd of ['Left', 'Right']) {
      const sh = B[sd + 'Shoulder'], ar = B[sd + 'Arm'];
      if (sh && ar) { ar.getWorldPosition(_T); _P.copy(_T); _P.y += 0.025 * g; aimBone(sh, _T, _P); }
    }
    if (I.grip > 0.9) I.grip = -1;
  }
  // 首を回す：凝った首を左右へ倒す
  if (I.neck >= 0) {
    I.neck += dt;
    const n = Math.sin(clamp01(I.neck / 1.6) * Math.PI * 2) * Math.sin(clamp01(I.neck / 1.6) * Math.PI) * k;
    rotWorld(B.Neck, _fwd, 0.22 * n); rotWorld(B.Head, _right, 0.1 * Math.abs(n));
    if (I.neck > 1.6) I.neck = -1;
  }
}

// 脚：構え（左足を前・腰を落とす）・突きの踏み込み・待つ間の重心の移し替え・鉄砲と弓の構え
function lowerBody(h, B, dt, time, st, wIdle, sp, w) {
  const u = h.u;
  let lf = 0, rf = 0, lk = 0, rk = 0, drop = 0, spread = 0;
  // 構え
  // 前の足は腿を出して膝を曲げ、後ろの足は膝を折って踵を返す（足の裏が地面から浮かないよう腰を落とす）
  // 人ごとに足の出し方・膝の曲げ・腰の落とし・足の開きを変える（皆が同じ形にならないよう）
  const V = h.var || (h.var = { f: 0.75 + ((h.seed * 7.31) % 1) * 0.5, kn: 0.7 + ((h.seed * 3.17) % 1) * 0.6, sp: 0.6 + ((h.seed * 5.73) % 1) * 0.9, lean: ((h.seed * 9.1) % 1) - 0.5, out: ((h.seed * 11.3) % 1) - 0.5 });
  // 接触中は受け・突きの膝も重なる。構えだけを浅くし、片膝まで沈む二重曲げを防ぐ。
  const stance = st * (1 - clamp01(u.contactBrace || 0) * 0.45);
  // 刀は右足を前（剣術の中段）、槍・ほかは左足を前。前の足・後ろの足の形は同じで、左右だけを入れ替える
  const rl = w === 'sword' && !u.mounted;
  const fF = -0.32 * stance * V.f, fK = 0.3 * stance * V.kn, bF = -0.12 * stance * (2 - V.f), bK = 0.2 * stance * V.kn;
  if (rl) { rf += fF; rk += fK; lf += bF; lk += bK; } else { lf += fF; lk += fK; rf += bF; rk += bK; }
  drop += 0.015 * st * (V.kn + V.f) * 0.5; spread += 0.06 * st * V.sp;
  // K744 侍（12/1）：抜き身で待つ侍の腰の落とし（humans_animate.js の h.readyK）。両の腿を前へ・脛を返し（歩きの腰の落としと同じ比＝足は元の所に着く）、足を少し開く
  if (h.readyK > 0.01) { const rk0 = h.readyK * clamp01(wIdle * 1.5) * (0.8 + 0.3 * V.kn); lf -= 0.22 * rk0; rf -= 0.22 * rk0; lk += 0.3 * rk0; rk += 0.3 * rk0; drop += 0.014 * rk0; spread += (K744SP ? 0.1 : 0.19) * rk0; }   // 12/2：開き 0.07 では前後の足が一本の線に重なり、膝が交わって見えた。12/2 クラウドし：下の spread の向きを直した後は 0.19 で足首の横の間 49cm と広すぎ、0.1 で肩幅
  // 半身の構えでは後ろ足にも重みを残し、足首で膝の曲がりを戻して足裏を寝かせる。
  h.model.position.z -= 0.018 * st;
  if (st > 0.05) {
    const fa = (0.32 * V.f - 0.3 * V.kn) * stance, ba = (0.12 * (2 - V.f) - 0.2 * V.kn) * stance;
    rotWorld(B.LeftFoot, _right, rl ? ba : fa); rotWorld(B.RightFoot, _right, rl ? fa : ba);
    // 足先の向き（外へ開く人・まっすぐの人）：前の足はほぼ真っ直ぐ、後ろの足は外へ開く
    if (rl) { rotWorld(B.RightUpLeg, _up, -0.12 * V.out * st); rotWorld(B.LeftUpLeg, _up, 0.25 * (0.6 + V.out) * st); }
    else { rotWorld(B.LeftUpLeg, _up, 0.12 * V.out * st); rotWorld(B.RightUpLeg, _up, -0.25 * (0.6 + V.out) * st); }
  }
  // 横へ開く足と、後から寄せる足を交互に運ぶ。膝を緩めたまま足を交差させない。
  // 骨と歩みの時計を使い回し、接地は後段の共通補正で坂にも合わせる。
  // motion_aaa 8（12/4 クラウドし）：斬り合っていない横移動（humans_animate.js の h.sideFree）も得物を問わず同じ送り足に
  const side = !h.far && !u.isPlayer && (h.closeGait > 0.01 && (w === 'spear' || w === 'sword') || (h.sideFree || 0) > 0.01) && HUM.fx && !reduceMotion()
    && !u.fleeing && !u.hit && !u.dodging && !u.downed && !u.climb && !(u.stagger > 0)
    && !(u.pinT > (ARMY?.time ?? 0))
    ? (h.gaitSide || 0) * clamp01((sp - 0.2) / 0.6) * (1 - (h.mcDirS || 0)) : 0;   // 12/13 録った横歩き（h.mcDirS）の分は作った送り足を重ねない
  // motion_aaa 9 後ずさり（12/4 クラウドし）：前へ歩く背のまま逆回しで下がっていた→腰を落とし両膝を緩め、胸を少し前に残して（後ろへ倒れない）踵から離す。
  //   歩む重さ（1 - wIdle）と後ろ向きの度合い（h.backK）だけで掛ける。?k89=0 で前
  const bk = K89M && !h.far && !u.isPlayer && !u.mounted && !u.fleeing && (h.backK ?? 1) < 0 ? clamp01(-(h.backK ?? 1)) * clamp01(1 - wIdle) * clamp01((sp - 0.2) / 0.5) * (1 - (h.mcDirB || 0)) : 0;   // 12/13 録った後ろ歩きの分は外す
  if (bk > 0.01) { lk += 0.14 * bk; rk += 0.14 * bk; lf -= 0.08 * bk; rf -= 0.08 * bk; drop += 0.022 * bk; rotWorld(B.Spine, _right, 0.07 * bk); }
  if (Math.abs(side) > 0.01) {
    const ph = h.gaitPhase * Math.PI * 2, shift = Math.sin(ph) * side;
    const weight = Math.abs(side), liftL = Math.max(0, Math.cos(ph) * Math.sign(side)) * weight;
    const liftR = Math.max(0, -Math.cos(ph) * Math.sign(side)) * weight;
    spread += 0.14 * weight;
    rotWorld(B.LeftUpLeg, _fwd, shift * 0.12);
    rotWorld(B.RightUpLeg, _fwd, -shift * 0.12);
    lf -= 0.07 * liftL; rf -= 0.07 * liftR;
    lk += 0.12 * liftL + 0.04 * weight; rk += 0.12 * liftR + 0.04 * weight;
    rotWorld(B.Spine, _fwd, -side * 0.045);
    h.model.position.x += side * 0.018;
    drop += 0.01 * weight;
  }
  // 突きの踏み込みは attackBody でまとめ、叩きは両膝で受ける
  if (u.strikeT > 0 && w !== 'spear' && w !== 'sword') { const s = Math.sin((1 - u.strikeT / 0.2) * Math.PI); lf -= 0.3 * s; rf += 0.22 * s; drop += 0.05 * s; }
  if (u.slamT > 0) { const s = Math.sin((1 - u.slamT / 0.26) * Math.PI); lk += 0.3 * s; rk += 0.3 * s; drop += 0.08 * s; }
  // 鉄砲を撃つ・弓を引く：左足を前に開いて立つ
  const aim = (u.atk && (u.atk.ranged || u.atk.bow)) || u.gunPh === 'aim' || u.gunPh === 'kiri' || u.bowPh === 'draw' || u.bowPh === 'kai' ? 1 : 0;
  h.aimK = (h.aimK || 0) + (aim - (h.aimK || 0)) * Math.min(1, dt * 5);
  if ((w === 'gun' || w === 'bow') && sp < 1.2) { lf -= 0.14 * h.aimK; rf += 0.08 * h.aimK; lk += 0.05 * h.aimK; spread += 0.06 * h.aimK; drop += 0.008 * h.aimK; }
  // 待つ間：ゆっくり重心を左右へ移し、力を抜いた脚の膝がゆるむ（棒立ちにしない）
  if (wIdle > 0.2) {
    const V = h.var;
    const sh = Math.sin(time * (0.35 + h.seed * 0.2) + h.seed * 9) * wIdle * (1 - st) + V.lean * 0.6 * wIdle * (1 - st);
    rotWorld(B.Hips, _fwd, 0.045 * sh);
    // 立ち方の癖：足を広めに開く人・閉じる人
    spread += (V.sp - 1) * 0.05 * wIdle * (1 - st);
    rotWorld(B.Spine, _fwd, -0.05 * sh);
    if (sh > 0) { lk += 0.16 * sh; lf -= 0.05 * sh; } else { rk -= 0.16 * sh; rf += 0.05 * sh; }
    drop += Math.abs(sh) * 0.012;
  }
  // 待つ間の身構えと膝つき（units.js の idleFx が決める u.idl.low・u.idl.sit）
  // 敵が近ければ膝を曲げて腰を落とす。陣の中では右の膝を立て、左の膝を地につける
  const I = u.idl;
  if (I && wIdle > 0.2) {
    if (I.low > 0.01 && st < 0.5) { lf -= 0.2 * I.low; lk += 0.2 * I.low; rf += 0.04 * I.low; rk += 0.16 * I.low; drop += 0.02 * I.low; }
    // 鉄砲・槍は左の膝を立てて右の膝を着く（手本 docs/ashigaru_ref_1101 の ref3・4：鉄砲は立てた左膝に左肘を乗せる）。弓は左の膝を着く（ref2）
    // 11/19 kaito「座り方もちゃんと」（本能寺の前夜の茶席）：座の印が seiza の人（u.jinchu.seiza）は正座。両の腿を前へ水平に揃え、膝を深く折って脛を腿の下へ畳み、尻を踵に乗せる。背は立てたまま
    // 12/27 K413（?sit1227=1）：床几に腰掛ける人は膝をつかない（脚は録った腰掛けと stoolLegs が置く）
    if (I.sit > 0.01 && u.jinchu && stoolWeight(h, u)) { /* 床几の腰掛け */ }
    else if (I.sit > 0.01 && (u.jinchu?.seiza || u.jinchu?.agura)) { const s = I.sit; lf -= 1.5 * s; rf -= 1.5 * s; lk += 2.75 * s; rk += 2.75 * s; drop += 0.56 * s; }
    else if (I.sit > 0.01 && (w === 'gun' || w === 'spear')) {
      // 鉄砲は右の踵に腰を落とし、左の腿をほぼ水平に立てて、前へ屈めた胸から左肘を膝へ下ろす（手を下げる深さは army_move.js の idleFx と同じ）
      // 11/12 kaito 天王寺 12「鉄砲を撃つ構えが変」：狙う間も胸を 0.6 まで屈めると頭が胸へ沈み、筒が陣笠の上を通っていた。
      // 手本 ref3 のとおり、狙う間（aimK）は胸を起こして頬を台木に付ける（込め直し・待つ間は前のまま屈める）
      // 11/20 K393（kaito「鉄砲を撃つ時の座り方（膝の付き方）がおかしい」）：右の腿を真下に立てて脛を後ろへ水平に投げ出していたので、
      //   右膝の真上に腰が浮き、尻の下に何も無い「立ち膝」に見えた。手本（ref3・片膝撃ち）のとおり、右の腿を少し前へ倒して膝を地に着け、
      //   脛を深く折って踵を尻の下へ寄せ、腰を右の踵に乗せる
      // 12/23 K1381（kaito「右の鉄砲打ってる人の体勢がおかしい」桶狭間：腰の高さで構え・足が宙で屈む）：右の腿を前へ 0.45 倒し脛を 2.55 折ると、
      //   立てた左の脛（足首まで約 0.5m）より右の膝の届く所が高く、左の足を地に置くと右の膝が地から 17〜25cm 浮いた（焼いた鉄砲の動きの膝の一番低い所・桶狭間）。
      //   坂ではその分だけ脚ごと宙に浮いて見えた（腰 0.56〜0.62m）。立てた左の膝を少し上げて脛を前へ傾け（腿 1.9・膝 1.72）、右の腿をほぼ真下に（0.1）、脛を後ろへ寝かせる（1.9）。
      //   焼いた動きの膝の一番低い所：構え 0.18→0.05〜0.09m・待ち 0.17→0.05m・込め 0.25→0.13〜0.15m（腰 0.45〜0.5m・左の足首 0.06〜0.14m）。?k1381=0 で前
      if (w === 'gun' && K1381) { lf -= 1.9 * I.sit; lk += 1.72 * I.sit; rf -= 0.1 * I.sit; rk += 1.9 * I.sit; drop += 0.5 * I.sit; rotWorld(B.Spine, _right, (0.6 - 0.42 * (h.aimK || 0)) * I.sit); }
      else if (w === 'gun') { lf -= 1.7 * I.sit; lk += 1.7 * I.sit; rf -= 0.45 * I.sit; rk += 2.55 * I.sit; drop += 0.5 * I.sit; rotWorld(B.Spine, _right, (0.6 - 0.42 * (h.aimK || 0)) * I.sit); }
      else { lf -= 1.0 * I.sit; lk += 1.6 * I.sit; rf += 0.15 * I.sit; rk += 1.4 * I.sit; drop += 0.3 * I.sit; rotWorld(B.Spine, _right, 0.12 * I.sit); }
    } else if (I.sit > 0.01) { rf -= 1.0 * I.sit; rk += 1.6 * I.sit; lf += 0.15 * I.sit; lk += 1.4 * I.sit; drop += 0.3 * I.sit; }
  }
  if (lf) rotWorld(B.LeftUpLeg, _right, lf);
  if (rf) rotWorld(B.RightUpLeg, _right, rf);
  // K744 侍（12/2 クラウドし）：兵の根元（u.mesh）の世界の行列は鏡（行列式が負）で、_fwd は前でなく後ろを指す。足を開く分（spread）が
  //   逆に効いて腿を内へ寄せ、構えた侍の両足が一本の線に並び膝が交わっていた（足の横の間 2.6cm→直して量る）。鏡なら向きを返して外へ開く。?k744sp=0 で前
  if (spread) { const sg = K744SP && u.mesh && u.mesh.matrixWorld.determinant() < 0 ? -1 : 1; rotWorld(B.LeftUpLeg, _fwd, -spread * sg); rotWorld(B.RightUpLeg, _fwd, spread * sg); }
  if (lk) rotWorld(B.LeftLeg, _right, lk);
  if (rk) rotWorld(B.RightLeg, _right, rk);
  h.model.position.y -= drop;
}

const _fp = [new THREE.Vector3(), new THREE.Vector3()];
const _fk = new THREE.Vector3();
const _pf = new THREE.Vector3();
const _pfp = new THREE.Vector3();
function plantFeet(h, B, dt) {
  const R = SRC.rest;
  if (!R || !R.LeftFoot || !R.RightFoot) return;
  // 関節の getWorldPosition と逆運動学が必要な親だけを更新する。
  // 人体・甲冑・指を含む全子孫の強制更新を、足合わせの前後に繰り返さない。
  h.root.getWorldScale(_pfp);
  const scaleY = Math.max(0.01, _pfp.y);
  // 腰の踏み込みを足先へそのまま写すと、両足が地面を滑ってしまう。
  // 止まって戦う近い徒歩だけ接地点を覚え、後ろ足を残して前足を踏み直す。
  // 足の目標だけを変え、兵の位置・当たり・攻撃の時計には触れない。
  const u = h.u;
  const hit = u.hit && u.hit.kind !== 'kneel' && !u.hit.tumble ? u.hit : null;
  const lock = !h.far && !u.isPlayer && (!u.hit || hit) && (hit || !(u.stagger > 0)) && !u.fleeing
    && !u.downed && !(h.kneelK > 0.01) && (hit || (h.spd || 0) < 0.25) && !reduceMotion();
  // 胴の伸びに足を直結すると、命中する瞬間も草鞋が滑り、戻しも地面を擦る。
  // 今ある攻撃の時計で「足を運ぶ→接地して打つ→足を上げて戻す」を分ける。
  // 後ろ足は固定。人ごとの歩幅と残心の長さだけを変え、攻撃の拍子は変えない。
  const swing = lock && !hit ? u.swing : null;
  let step = 0, lift = 0;
  // 踏み込む足：刀は右足、槍・ほかは左足（lowerBody の構えの前の足と同じ）
  const lead = (u.wpnKind || u.lookWeapon) === 'sword' && !u.mounted ? 1 : 0;
  if (swing && !swing.ranged && !swing.bow) {
    const hitAt = Math.max(0.08, swing.dur * (swing.at ?? 0.5));
    const landAt = Math.max(0.05, hitAt - 0.025);
    const returnAt = Math.max(hitAt + 0.08 + h.seed * 0.04, swing.dur * 0.7);
    const advance = ease(0, landAt, swing.t);
    const recover = ease(returnAt, swing.dur + 0.26, swing.t);
    const stride = (u.wpnKind || u.lookWeapon) === 'spear' ? 0.14 : 0.1;
    step = (stride + h.seed * 0.06) * advance * (1 - recover);
    // 前足は当たりより先に下ろし、残心の間は足裏を地につけて腰を受ける。
    // 往復とも端で高さと速さがゼロになる弧。毎コマの入れ物は作らない。
    const arc = advance < 1 ? advance : recover;
    lift = 16 * arc * arc * (1 - arc) * (1 - arc) * (0.035 + h.seed * 0.015);
  }
  if (lock) {
    // 一人につき一度だけ確保し、構えを解いても同じ入れ物を使い回す。
    if (!h.combatFeet) h.combatFeet = new Float64Array(4);
    if (!h.combatFeetReady || h.combatHit !== hit || Math.hypot(u.pos.x - h.combatFeetX, u.pos.z - h.combatFeetZ) > (hit ? 0.7 : 0.32)
      || Math.abs(angleDiff(h.combatFeetHeading, u.heading)) > (hit ? 0.35 : 1.1)
      || Math.abs(u.pos.y - h.combatFeetY) > 0.15
      // K744 侍の構え（12/2）：抜き身で待つ侍は止まった最初のコマ（歩きの途中・腰を落とす前）の足を覚えて留め、両足が一本の線に並んで膝が交わった。
      //   腰の落とし（h.readyK）が動いている間は覚え直し、構えが落ち着いた所の足を留める。?k744s=0 で前
      || Math.abs((h.readyK || 0) - (h.combatFeetRK || 0)) > 0.03) {
      B.LeftFoot.getWorldPosition(_fp[0]); B.RightFoot.getWorldPosition(_fp[1]);
      for (let i = 0; i < 2; i++) {
        h.combatFeet[i * 2] = _fp[i].x - (i !== lead ? 0 : _fwd.x * step);
        h.combatFeet[i * 2 + 1] = _fp[i].z - (i !== lead ? 0 : _fwd.z * step);
      }
      // K744 侍の構え（12/2）：抜き身で待つ侍は、録った待ちの腰のねじれ（左の腰が前へ 30°ほど）のまま足を留めると、右足が後ろへ回って
      //   体の真ん中の線に入り、前から見て膝が交わった（左右の足の間 12cm・右膝が体の真ん中）。構えの間は、右足を前・左足を後ろにして
      //   左右へ腰の幅より少し広く開いた所（剣術の中段：前後に一足・左右に拳一つ半）へ足を置く。斬り・突き・被弾の間は今のまま
      const rdy = !hit && !u.atk && !u.swing ? clamp01((h.readyK || 0) - 0.3) / 0.7 : 0;
      if (rdy > 0) {
        const V = h.var || {}, sp = 0.12 + 0.02 * (V.sp || 1), fw = 0.15 + 0.03 * (V.f || 1);
        const ax = Math.sin(u.heading || 0), az = Math.cos(u.heading || 0), lx = az, lz = -ax;   // 前と左（上×前）。兵の根元の行列は鏡の事がある（_fwd が後ろを指す）ので向きから取る
        for (let i = 0; i < 2; i++) {
          const side = i ? -1 : 1, fwd = i === lead ? fw : -fw;
          const tx = u.pos.x + lx * sp * side + ax * fwd, tz = u.pos.z + lz * sp * side + az * fwd;
          h.combatFeet[i * 2] += (tx - h.combatFeet[i * 2]) * rdy; h.combatFeet[i * 2 + 1] += (tz - h.combatFeet[i * 2 + 1]) * rdy;
        }
      }
      h.combatFeetX = u.pos.x; h.combatFeetZ = u.pos.z; h.combatFeetY = u.pos.y;
      h.combatFeetHeading = u.heading; h.combatFeetReady = true; h.combatFeetRK = h.readyK || 0;
      h.pivotStep = 0;
    }
  } else { h.combatFeetReady = false; h.pivotStep = 0; }
  h.combatHit = hit;
  // 向き直るたびに両足の固定を解くと、草鞋が一緒に跳び、腰だけが回る。
  // 片足を地面に残し、もう片足を運んでから支えを交代する。近景の既存の接地枠だけで行う。
  let pivotFoot = -1, pivotLift = 0;
  if (lock && !hit && !u.atk && !u.swing && !u.tech && !(u.slipT > 0)) {
    if (!h.pivotStep && Math.abs(angleDiff(h.combatFeetHeading, u.heading)) > 0.18) {
      h.pivotStep = 1; h.pivotTime = 0;
      h.pivotFirst = angleDiff(h.combatFeetHeading, u.heading) > 0 ? 1 : 0;
    }
    if (h.pivotStep) {
      pivotFoot = h.pivotStep === 1 ? h.pivotFirst : 1 - h.pivotFirst;
      const at = pivotFoot * 2;
      // 一人一つの小さな入れ物を繰り返し使い、毎コマは数値だけを更新する。
      if (!h.pivotFeet) h.pivotFeet = new Float64Array(4);
      if (!h.pivotTime) {
        (pivotFoot ? B.RightFoot : B.LeftFoot).getWorldPosition(_fk);
        h.pivotFeet[0] = h.combatFeet[at]; h.pivotFeet[1] = h.combatFeet[at + 1];
        h.pivotFeet[2] = _fk.x; h.pivotFeet[3] = _fk.z;
      }
      h.pivotTime += dt;
      const q = clamp01(h.pivotTime / (0.18 + h.seed * 0.05)), k = q * q * (3 - 2 * q);
      h.combatFeet[at] = h.pivotFeet[0] + (h.pivotFeet[2] - h.pivotFeet[0]) * k;
      h.combatFeet[at + 1] = h.pivotFeet[1] + (h.pivotFeet[3] - h.pivotFeet[1]) * k;
      pivotLift = 16 * q * q * (1 - q) * (1 - q) * 0.045;
      if (q >= 1) {
        h.pivotTime = 0;
        if (h.pivotStep === 1) h.pivotStep = 2;
        else { h.pivotStep = 0; h.combatFeetHeading = u.heading; }
      }
    }
  } else h.pivotStep = 0;
  let drop = 0;
  // 足先だけを下げても、腰が高いままでは脚が届かず、逆運動学が途中で止まる。
  // 両脚の実際の長さから届く腰の高さを先に求める。左右の目標は共有の入れ物へ。
  for (let i = 0; i < 2; i++) {
    const sd = i ? 'Right' : 'Left', a = B[sd + 'UpLeg'], b = B[sd + 'Leg'], c = B[sd + 'Foot'];
    a.getWorldPosition(_fk); b.getWorldPosition(_pf); c.getWorldPosition(_fp[i]);
    const reach = (_fk.distanceTo(_pf) + _pf.distanceTo(_fp[i])) * 0.97;
    if (lock) {
      _fp[i].x = h.combatFeet[i * 2] + (i !== lead ? 0 : _fwd.x * step);
      _fp[i].z = h.combatFeet[i * 2 + 1] + (i !== lead ? 0 : _fwd.z * step);
      if (hit) {
        // 当たり側の足を先に運び、反対の足は残して腰を支える。
        // 押される実際の位置だけを追う。兵の位置や怯む時間は変えない。
        const q = clamp01(hit.t / Math.max(0.05, hit.dur || 0.4));
        const first = i === ((hit.side || 1) > 0 ? 1 : 0);
        const transfer = first ? ease(0.02, 0.48, q) : ease(0.48, 1, q);
        _fp[i].x += (u.pos.x - h.combatFeetX) * transfer;
        _fp[i].z += (u.pos.z - h.combatFeetZ) * transfer;
        lift = 16 * transfer * transfer * (1 - transfer) * (1 - transfer) * (hit.heavy ? 0.055 : 0.035);
      }
    }
    const dx = _fp[i].x - _fk.x, dz = _fp[i].z - _fk.z, span = Math.hypot(dx, dz);
    // 深い構えに歩きの脚が重なっても、足を届かない遠さへ投げ出さない。
    if (span > reach * 0.7) {
      const k = reach * 0.7 / span;
      _fp[i].x = _fk.x + dx * k; _fp[i].z = _fk.z + dz * k;
    }
    _fp[i].y = footGround(_fp[i].x, _fp[i].z, h.u.pos.y) + R[sd + 'Foot'].y * scaleY;
    if (lock && (hit || i === lead)) _fp[i].y += lift;
    if (i === pivotFoot) _fp[i].y += pivotLift;
    const horizontal = Math.min(span, reach * 0.7);
    drop = Math.max(drop, _fk.y - _fp[i].y - Math.sqrt(Math.max(0, reach * reach - horizontal * horizontal)));
  }
  h.model.position.y -= Math.min(0.28, drop / scaleY);
  for (let i = 0; i < 2; i++) {
    const sd = i ? 'Right' : 'Left', c = B[sd + 'Foot'];
    const yaw = h.gaitYaw || 0;
    ik2(B[sd + 'UpLeg'], B[sd + 'Leg'], c, _fp[i], _pfp.copy(_fwd).multiplyScalar(Math.cos(yaw)).addScaledVector(_right, Math.sin(yaw)).addScaledVector(_up, 0.1));
    // 足首も戻して草鞋を寝かせる。爪先立ちのまま突き・受けを終えない。
    const toe = B[sd + 'ToeBase'];
    if (toe && R[sd + 'ToeBase']) {
      c.getWorldPosition(_pf); toe.getWorldPosition(_fk);
      _pfp.copy(_fk); _pfp.y = _pf.y + (R[sd + 'ToeBase'].y - R[sd + 'Foot'].y) * scaleY;
      aimBone(c, _fk, _pfp);
    }
  }
}
// youken A1/A7・motion_aaa 16（Foot Lock）12/4 クラウドし：歩く・駆ける近い兵（足合わせの十八人だけ）の、地に着いた草鞋の場所を
//   着いた瞬間に覚え、その足が地にある間（一歩の間）は腰が進んでも向きを変えても草鞋をそこへ留める。録った歩きの拍子と兵の速さ・向きの
//   ずれで着いた足が地を擦って滑っていた。足が上がる時は留めた所から録った所へ宙で戻す（離す時に跳ばない）。兵の位置・速さは変えない。?fl=0 で前
const V47 = typeof location === 'undefined' || !/[?&]v47=0/.test(location.search);   // motion_aaa 47 亡骸の手足の跳ね返り（上の groundLimbs）。?v47=0 で前
const FLOCK = typeof location === 'undefined' || !/[?&]fl=0/.test(location.search);
// youken A7・motion_aaa 50（階段）12/4 クラウドさ：城の石段・雁木・寺の石段を上る近い兵（足合わせの十八人だけ）は、宙を運ぶ足が
//   次の段の蹴上げを爪先で突き抜け、段の縁を越えた瞬間に草鞋が段の上へ跳んでいた。運ぶ向きの少し先の段が高ければ、宙の足を
//   その段の高さより少し上へ先に持ち上げ（ばねで滑らかに）、踏み面へ下ろす。兵の位置・速さ・当たりは変えない。?st50=0 で前
const ST50 = typeof location === 'undefined' || !/[?&]st50=0/.test(location.search);
function stepAhead(h, u, x, z, g) {
  let vx = u.vel?.x || 0, vz = u.vel?.z || 0, vs = Math.hypot(vx, vz);
  if (vs < 0.3) { vx = _fwd.x; vz = _fwd.z; vs = Math.hypot(vx, vz) || 1; if ((h.spd || 0) < 0.3) return 0; }
  const r = footGround(x + vx / vs * 0.3, z + vz / vs * 0.3, u.pos.y) - g;
  return r > 0.06 && r < 0.55 ? r : 0;   // 段一つ分だけ（塀・櫓の床の高さは段でない）
}
const _flh = new THREE.Vector3();
function footLock(h, i, p, hip, dt) {
  if (h.flk && i === 0 && (h.clock || 0) - (h.flC || 0) > 0.12) h.flk.fill(0);   // 足合わせの枠から外れていた間の古い留めは捨てる（戻った時に古い所へ足を引かない）
  if (i === 0) h.flC = h.clock || 0;
  const L = h.flk || (h.flk = new Float64Array(10));   // 足ごとに [x, z, 留めの重み, 留めた時間, 印（1 留め・0 空き・-1 上がるまで待つ）]
  // 支え足：もう片足より低く（1.2cm の内）、地から 6cm の内。高さの決まった線でなく左右の比べで決める（足を低く運ぶ歩きでも離せる）
  const o = i * 5, mine = i ? h.flU1 : h.flU0, other = i ? h.flU0 : h.flU1;
  const stance = mine < 0.06 && mine < other + 0.012;
  let st = L[o + 4];
  if (st < 0 && !stance) st = 0;
  if (st === 0 && stance) { L[o] = p.x; L[o + 1] = p.z; L[o + 3] = 0; st = 1; }
  else if (st > 0) {
    L[o + 3] += dt;
    hip.getWorldPosition(_flh);
    // 離すのは足が上がる時が主。地にあるまま限りで離した時は、その足が一度上がるまで留め直さない（着いたまま新しい所へ跳ばない）
    if (!stance) st = 0;
    else if (L[o + 3] > 0.75 || Math.hypot(L[o] - _flh.x, L[o + 1] - _flh.z) > 0.7 || Math.hypot(L[o] - p.x, L[o + 1] - p.z) > 0.32) st = -1;
  }
  L[o + 4] = st;
  // 留めの重みは着く時に速く入り、離す時は宙を運ぶ間（〜0.12秒）に抜く
  L[o + 2] += ((st > 0 ? 1 : 0) - L[o + 2]) * Math.min(1, dt * (st > 0 ? 30 : 9));
  const w = L[o + 2];
  if (w < 0.01) return;
  p.x += (L[o] - p.x) * w; p.z += (L[o + 1] - p.z) * w;
}
function footPlant(h, B, dt) {
  const u = h.u;
  const R = SRC.rest;
  if (!R?.LeftFoot || !R.RightFoot) return;
  h.root.getWorldScale(_pfp);
  const scaleY = Math.max(0.01, _pfp.y);
  const g0 = footGround(u.pos.x, u.pos.z, u.pos.y);
  B.LeftFoot.getWorldPosition(_fp[0]); B.RightFoot.getWorldPosition(_fp[1]);
  const left = footGround(_fp[0].x, _fp[0].z, u.pos.y) - g0;
  const right = footGround(_fp[1].x, _fp[1].z, u.pos.y) - g0;
  // 腰：低い方の足が届くように落とす（ばねで滑らかに）
  const want = Math.max(0, -Math.min(left, right));
  h.fpDrop = (h.fpDrop || 0) + (Math.min(0.25, want) - (h.fpDrop || 0)) * Math.min(1, dt * 10);
  const planted = (h.spd || 0) < 0.3 && !u.hit;
  // 低い方の草鞋が着く拍子に、腰の弾みで数センチ浮く分を吸収する。
  // 駆け足の高い跳躍相は残し、歩幅・兵の速さ・地面には触れない。
  const ankle = R.LeftFoot.y * scaleY;
  const low = Math.min(_fp[0].y - g0 - left - ankle, _fp[1].y - g0 - right - ankle);
  h.flU0 = _fp[0].y - g0 - left - ankle; h.flU1 = _fp[1].y - g0 - right - ankle;   // 左右の足の地からの高さ（下の footLock）
  const settle = !planted && !u.hit && low > 0 && low < 0.22 ? Math.min(0.11, low) * (1 - low / 0.22) : 0;
  h.fpSettle = (h.fpSettle || 0) + (settle - (h.fpSettle || 0)) * Math.min(1, dt * 18);
  const w41 = AAA41 && !u.isPlayer ? clamp01(h.gfW ?? 1) : 1;   // motion_aaa 41：枠へ入る・出る間の合わせの重み
  h.model.position.y -= h.fpSettle * w41 / scaleY;
  // すり足：間合いの内で詰める・下がる時は、草鞋を地から高く上げず滑らせて運ぶ（見た目だけ。歩幅・速さは変えない）
  const suri = !planted && !u.hit && !u.isPlayer && !u.mounted && !u.fleeing && !h.far && !reduceMotion()
    ? clamp01(((h.closeGait || 0) - 0.15) / 0.5) * 0.7 * (1 - clamp01(((h.spd || 0) - 2.2) / 1.2)) : 0;
  if (planted && h.flk) h.flk.fill(0);
  const st50 = ST50 && !planted && !u.hit ? stepAhead(h, u, u.pos.x, u.pos.z, g0) : 0;
  if (!st50 && !(h.st50?.[0] > 0.005 || h.st50?.[1] > 0.005) && !suri && !planted && Math.abs(left) + Math.abs(right) < 0.012 && h.fpDrop < 0.005 && !(FLOCK && !u.isPlayer && (h.spd || 0) > 0.3 && (h.spd || 0) < 2.4)) return;
  h.model.position.y -= h.fpDrop * w41;
  syncBones(h);
  const pv = PV18 && !u.isPlayer ? pelvisRoll(h, B, dt, right - left, w41) : false;
  for (let i = 0; i < 2; i++) {
    const a = i ? B.RightUpLeg : B.LeftUpLeg, b = i ? B.RightLeg : B.LeftLeg, c = i ? B.RightFoot : B.LeftFoot;
    if (pv) _fp[i].copy(_pv18[i]); else c.getWorldPosition(_fp[i]);
    if (w41 < 0.999) _fp41[i].copy(_fp[i]);
    // 足が地面から持ち上がっている分（歩みで上げた足）はそのまま、地面の高さの差だけ動かす
    const ankle = R[i ? 'RightFoot' : 'LeftFoot'].y * scaleY;
    const floor = g0 + (i ? right : left) + ankle;
    _fp[i].y = planted ? floor : Math.max(floor, _fp[i].y + (i ? right : left) + h.fpDrop);
    if (suri > 0.01) _fp[i].y = floor + (_fp[i].y - floor) * (1 - suri);
    if (ST50) {
      const S = h.st50 || (h.st50 = [0, 0]);
      const swing = (i ? h.flU1 : h.flU0) > (i ? h.flU0 : h.flU1) + 0.012;
      const want = st50 && swing ? stepAhead(h, u, _fp[i].x, _fp[i].z, g0 + (i ? right : left)) : 0;
      S[i] += ((want ? want + 0.04 : 0) - S[i]) * Math.min(1, dt * (want ? 16 : 10));
      if (S[i] > 0.005) _fp[i].y = Math.max(_fp[i].y, floor + S[i]);
    }
    if (FLOCK && !planted && !u.isPlayer && (h.spd || 0) < 2.4) footLock(h, i, _fp[i], a, dt);   // 駆け足は支えが短く留めると戻りで跳ぶので歩きだけ
    // 横へ踏み替える時は、膝も草鞋と同じ方向へ。
    const yaw = h.gaitYaw || 0;
    if (w41 < 0.999) _fp[i].lerpVectors(_fp41[i], _fp[i], w41);
    _fk.copy(_fwd).multiplyScalar(Math.cos(yaw)).addScaledVector(_right, Math.sin(yaw)).addScaledVector(_up, 0.1);
    ik2(a, b, c, _fp[i], _fk);
  }
}
const _fp41 = [new THREE.Vector3(), new THREE.Vector3()];
// youken A7・motion_aaa 18（Pelvis 補正）12/4 クラウドす：左右の草鞋の下の地の高さが違う時（坂を横切る・土手・段の縁に片足）、
//   腰を落とすだけで骨盤は水平のまま、低い側の脚だけが伸びて届いていた（足だけを伸ばす形）。左右の股の高さの差を地の差の半分まで
//   傾け（低い側の腰が下がる・上限八度・ばねで滑らか）、胸から上は逆へ戻して上体は鉛直のまま。草鞋の行き先は傾ける前の所を使う
//   （骨盤を回すと脚ごと横へ振れるため）。兵の位置・速さ・当たりは変えない。近い十八人（足合わせの枠）だけ。?pv18=0 で前
const PV18 = typeof location === 'undefined' || !/[?&]pv18=0/.test(location.search);
const _pv18 = [new THREE.Vector3(), new THREE.Vector3()], _pvL = new THREE.Vector3(), _pvR = new THREE.Vector3(), _pvAx = new THREE.Vector3();
function pelvisRoll(h, B, dt, diff, w) {
  // diff：右の草鞋の下の地 − 左の草鞋の下の地（m）
  const want = Math.abs(diff) > 0.015 && Math.abs(diff) < 0.6 ? diff * 0.5 : 0;
  h.pv18 = (h.pv18 || 0) + (want - (h.pv18 || 0)) * Math.min(1, dt * 8);
  const d = h.pv18 * w;
  if (Math.abs(d) < 0.004 || !B.Hips || !B.Spine || !B.LeftUpLeg || !B.RightUpLeg) return false;
  B.LeftFoot.getWorldPosition(_pv18[0]); B.RightFoot.getWorldPosition(_pv18[1]);
  B.LeftUpLeg.getWorldPosition(_pvL); B.RightUpLeg.getWorldPosition(_pvR);
  _pvR.sub(_pvL);   // 左の股から右の股へ
  const span = Math.hypot(_pvR.x, _pvR.z);
  if (span < 0.05) return false;
  const ang = Math.max(-0.14, Math.min(0.14, Math.atan2(d, span)));   // 録った歩きの腰の揺れには足すだけ（消さない）
  // 回す軸＝股の線 × 上（正の角で右の股が上がる）
  _pvAx.set(-_pvR.z, 0, _pvR.x).divideScalar(span);
  rotWorld(B.Hips, _pvAx, ang);
  rotWorld(B.Spine, _pvAx, -ang * 0.9);
  syncBones(h);
  return true;
}

// 足が地面に埋まらない（kaito 11/5 九の6「足が地面に埋まる兵がいる」）：足合わせ（footPlant・plantFeet）は近い十八人だけなので、
//   それより外の兵や、坂・しゃがみ・膝立ちで腰を落とした時に、足首と爪先が土の中へ沈んでいた（金ヶ崎で立つ兵の四人に一人）。
//   このコマの骨の向きから足首・爪先の高さを求め（脚の枝の数個の行列だけ。全身を辿り直さない）、沈んだ分だけ体を持ち上げる。
//   浮いている時は持ち上げをゆっくり戻す。歩幅・兵の位置・当たりには触れない
const SINK_BONES = ['LeftFoot', 'LeftToeBase', 'RightFoot', 'RightToeBase', 'LeftLeg', 'RightLeg'];
const K742SIT = typeof location === 'undefined' || !/[?&]k742sit=0/.test(location.search);   // 12/05 膝つきの膝・足の沈み（noSink）。?k742sit=0 で前
const SINK_SKIP = !(typeof location !== 'undefined' && /[?&]k744sink=0/.test(location.search));
const _skM = new THREE.Matrix4(), _skL = new THREE.Matrix4(), _skChain = [];
function boneWorldY(h, bn) {
  _skChain.length = 0;
  for (let o = bn; o && o !== h.model; o = o.parent) _skChain.push(o);
  _skM.compose(h.model.position, h.model.quaternion, h.model.scale).premultiply(h.model.parent.matrixWorld);
  for (let k = _skChain.length - 1; k >= 0; k--) { const o = _skChain[k]; _skM.multiply(_skL.compose(o.position, o.quaternion, o.scale)); }
  _skChain.length = 0;   // 使い終えた骨を持ち続けない（前の戦の人と戦がたどれた。11/8 docs/crash_1108.md）
  return _skM.elements;
}
const F92HIZA = flag1227('f92hiza');   // 12/28 束の一か所（motion1227.js BUNDLE）：?motion1227=1 でも入る
function noSink(h, B, dt) {
  const u = h.u, R = SRC.rest;
  if (!R || !B.LeftFoot || !B.RightFoot || !h.model.parent) return;
  h.root.getWorldScale(_pfp);
  const scaleY = Math.max(0.01, _pfp.y);
  let low = Infinity;
  // 12/05 K742SIT クラウドせ：膝つき（u.idl.sit・鉄砲は腰を0.5m 落とす）は、沈んだ足が下の「届かない骨は数えない」で外され、着いた膝も数えないので
  //   持ち上げが0のまま、桶狭間の近い膝つきの鉄砲が膝 −0.17m・前の足 −0.29m（腿から下が地に埋まって写った）。膝つきの者は膝も数え、外さず、上限を0.6m に
  const sit = K742SIT && u.idl && u.idl.sit > 0.3 && !u.jinchu;
  for (let i = 0; i < (sit ? 6 : 4); i++) {
    const nm = SINK_BONES[i], bn = B[nm];
    if (!bn || !R[nm]) continue;
    const e = boneWorldY(h, bn);
    // 足首は休みの高さの七割、爪先の付け根は半分まで地面へ近づいてよい（草鞋の厚みと踏み込み）。膝は膝頭の厚み5cm
    const clr = i >= 4 ? 0.05 * scaleY : R[nm].y * scaleY * (i & 1 ? 0.5 : 0.7);
    const d = e[13] - (h.groundFeet ? footGround(e[12], e[14], u.pos.y) : groundAt(WORLD, e[12], e[14], u.pos.y)) - clr;
    // 12/3 K744 クラウドし：持ち上げの上限（0.3m）でも届かない骨は、立っていない縁台・床・段の縁に爪先が掛かっただけ（箕作の撮り場で爪先の下に 0.55m の床→
    //   体ごと 0.3m 浮いて床にも地にも着かず写った）。届かない骨は数えない（?k744sink=0 で前）
    if (d < -0.3 && SINK_SKIP && !sit) continue;
    low = Math.min(low, d);
  }
  if (low === Infinity) return;
  // 沈む分はすぐ持ち上げ、要らなくなった分はゆっくり下ろす（歩みの弾みで体が跳ねないように）
  // 12/28 クラウド F92（K1226r・?f92hiza=1・既定は切）：膝つき（鉄砲の膝台・槍衾）は腰を決まった深さ（0.5m）だけ落とすので、坂や土台の姿の違いで
  //   着く膝も立てた足も地から浮いたまま屈む（設楽原 膝つきの鉄砲 80 人中 69 人が膝 20cm 超・平均 27cm）。持ち上げと同じ一か所で、浮いた分だけ下ろす（一番低い骨が地に着くまで・0.45m まで）
  const was = h.noSink || 0, want = F92HIZA && sit && low > 0.01 ? -Math.min(0.45, low) : Math.min(sit ? 0.6 : 0.3, Math.max(0, -low));
  h.noSink = want > was ? want : was + (want - was) * Math.min(1, dt * 6);
  if (h.noSink > 0.002 || F92HIZA && sit && h.noSink < -0.002) h.model.position.y += h.noSink / scaleY;
}

// 一歩の重さ：接地で膝が受け、腰が反対へ回り、胸と腕が遅れて戻る。見本の足運びは保つ。
function gaitWeight(h, B, dt, wWalk, wRun, st) {
  const acc = dt > 0 ? (h.spd - (h.pSpd ?? h.spd)) / dt : 0; h.pSpd = h.spd;
  h.accS = (h.accS || 0) + (Math.max(-12, Math.min(12, acc)) - (h.accS || 0)) * (1 - Math.exp(-dt * 8));
  const push = clamp01(h.accS / 7), brake = clamp01(-h.accS / 7);
  const load = Math.max(push, brake) * (1 - (h.u.dodging ? 1 : 0));
  // 駆け出しで膝に力を溜め、止まる時は前足で受けて腰が沈む。
  rotWorld(B.Spine, _right, (0.18 * push - 0.14 * brake) * (1 - st * 0.4));
  rotWorld(B.LeftUpLeg, _right, -0.12 * load); rotWorld(B.RightUpLeg, _right, -0.1 * load);
  rotWorld(B.LeftLeg, _right, 0.12 * load); rotWorld(B.RightLeg, _right, 0.1 * load);
  h.model.position.y -= 0.015 * load;
  if (STOP12 && !h.far) stopSettle(h, B, dt, st);
  if (GUN22 && !h.far) gunBody22(h, B, dt);
  if (START11 && !h.far) startStep(h, B, dt, st);
  if (SLOPE49 && !h.far) slopeGait(h, B, dt, wWalk, wRun, st);
  if (TURN48 && !h.far) turnHeft(h, B, dt, st);
  if (PIVOT15 && !h.far) pivotStep(h, B, dt, st);
  if (h.far || wWalk + wRun < 0.03) return;
  const A = h.act;
  const ph = A.walk.time / Math.max(0.01, A.walk.getClip().duration) * Math.PI * 2;
  // K34：走りは歩きと同じ足の拍子へずらしてあるので、体の揺れも歩きの拍子で読む（走りの録った時刻のままだと一割ずれる）
  const rph = K34 ? ph : A.run.time / Math.max(0.01, A.run.getClip().duration) * Math.PI * 2;
  const sway = Math.sin(ph) * wWalk + Math.sin(rph) * wRun;
  const left = Math.max(0, Math.cos(ph)) * wWalk + Math.max(0, Math.cos(rph)) * wRun;
  const right = Math.max(0, -Math.cos(ph)) * wWalk + Math.max(0, -Math.cos(rph)) * wRun;
  const tired = 1 - clamp01(h.heavy || 0) * 0.3;
  // K705「皆同じ硬い歩き方」：人ごとの歩きの癖を一度だけ決める（腰の揺れ・弾み・前屈み・腕の振り・片足をかばう癖）。
  // 侍と武将は胸を起こして揺れを抑え、足軽は少し前へ屈んで腰で歩く。骨の数と描く回数は増やさない。
  const g = h.gaitK || (h.gaitK = gaitHabit(h));
  const wk = wWalk + wRun * 0.6;
  // 12/4 motion_aaa 20（槍兵が刀兵と同じ Run を使わない）kaito2 毎時二：長柄を持つ徒歩は駆ける間、胸と肩を正面に据えて
  //   腰のひねりを抑え（柄が左右へ振れない）、腰を落として膝で運び、上下の弾みを小さく滑るように進む。前へ少し屈み、目は前。
  //   刀・鉄砲・弓・素手の駆けは今のまま。骨を回すだけ。?k20yari=0 で前
  const yr = YARI20 && !h.u.mounted && (h.u.wpnKind || h.u.lookWeapon) === 'spear' && !h.g75 ? wRun * (1 - st * 0.5) : 0;
  const tw = 1 - 0.5 * yr; h._wRun = wRun;
  rotWorld(B.Hips, _up, sway * 0.055 * tired * g.sway * tw); rotWorld(B.Spine1, _up, -sway * 0.07 * tired * g.sway * tw);
  rotWorld(B.Hips, _fwd, sway * 0.025 * g.sway); rotWorld(B.Spine2, _fwd, -sway * 0.02 * g.sway * tw);
  // 胸は腰と逆へ少しひねり返し、首は頭を前へ保つ（体の中で揺れが受け渡され、棒が回る様にならない）
  rotWorld(B.Spine2, _up, -sway * 0.03 * g.sway * tired * wk * tw);
  if (yr > 0.01) {
    rotWorld(B.LeftUpLeg, _right, -0.13 * yr); rotWorld(B.RightUpLeg, _right, -0.13 * yr);
    rotWorld(B.LeftLeg, _right, 0.22 * yr); rotWorld(B.RightLeg, _right, 0.22 * yr);
    rotWorld(B.Spine1, _right, 0.07 * yr);
    if (B.Head) rotWorld(B.Head, _right, -0.06 * yr);
    h.model.position.y -= 0.035 * yr;
  }
  if (B.Neck) { rotWorld(B.Neck, _up, sway * 0.045 * g.sway * wk); rotWorld(B.Neck, _fwd, sway * 0.015 * wk); }
  // 前屈みの癖と、足を着く度に胸がわずかに前へ預けられる拍子（疲れると深くなる）
  const step = Math.abs(Math.cos(ph)) * wWalk + Math.abs(Math.cos(rph)) * wRun;
  rotWorld(B.Spine1, _right, (g.lean + 0.03 * clamp01(h.heavy || 0)) * wk + (step - 0.6) * 0.03 * g.bounce * (1 - st * 0.5));
  if (B.Head) rotWorld(B.Head, _right, -g.lean * 0.6 * wk);
  rotWorld(B.LeftUpLeg, _right, -0.025 * left); rotWorld(B.LeftLeg, _right, 0.065 * left);
  rotWorld(B.RightUpLeg, _right, -0.025 * right); rotWorld(B.RightLeg, _right, 0.065 * right);
  // 足を着く側へ腰を預け、反対の膝を送り出す。棒立ちの脚と胸を別々に動かさない。
  // 既存の接地の拍子を使い、当たり・移動・攻撃の時計は変えない。
  const support = (left + right) * (1 - st * 0.6);
  const lK = 1 + g.limp, rK = 1 - g.limp;   // かばう足は膝を浅く、支える足は深く受ける
  rotWorld(B.LeftUpLeg, _right, -0.035 * left * tired * lK);
  rotWorld(B.LeftLeg, _right, 0.075 * left * tired * lK);
  rotWorld(B.RightUpLeg, _right, -0.035 * right * tired * rK);
  rotWorld(B.RightLeg, _right, 0.075 * right * tired * rK);
  rotWorld(B.Spine, _right, 0.025 * support);
  h.model.position.y -= 0.012 * support;
  // K744 三（kaito「皆同じ硬い歩き方」）：足軽は腰を落とし膝を曲げたまま運ぶ人が多く（重い具足と長柄・なんばの運び）、侍と武将は膝を伸ばし気味。
  //   人ごとの腰の高さの違いで、同じ速さの隊でも頭の高さと脚の形がそろわない。膝を前へ・脛を返して足は元の所に着く
  if (h.g75) {   // K1475：録った走りは腿が前へ偏り膝が伸び切らない（座って走る形）。腿を後ろへ送り、その分だけ膝を伸ばし、伸びた脚の分だけ腰を上げる
    const k = wRun * (1 - st * 0.5);   // 本人の根元は鏡（_right が左を指す）なので、腿は負で後ろへ
    rotWorld(B.LeftUpLeg, _right, -GAIT.ext * k); rotWorld(B.RightUpLeg, _right, -GAIT.ext * k);
    rotWorld(B.LeftLeg, _right, GAIT.unb * k); rotWorld(B.RightLeg, _right, GAIT.unb * k);
    rotWorld(B.Spine, _right, -GAIT.lean * k); if (B.Head) rotWorld(B.Head, _right, GAIT.lean * 0.7 * k);   // 胸を行く先へ預け、目は前
    h.model.position.y += GAIT.dy * k;
  }
  if (g.crouch > 0.01 && !h.g75) {
    const ck = g.crouch * wk * (1 - st * 0.5);
    // K705（12/19 iMac JPjoy）：腰の落としを両脚に同じだけ足すと、宙を運ぶ脚の膝まで深く折れて踵が尻へ跳ね上がり、歩きが小走り・跳ねる足に見えた。
    //   落とした腰は着いている脚の膝で受け、運ぶ脚は半分ほどに（腰の高さは同じ）。?k705hoha=0 で前
    const sL = K705HOHA && left + right > 0.05 ? left / (left + right) : 0.5, kL = K705HOHA ? 0.45 + 0.9 * sL : 1, kR = K705HOHA ? 0.45 + 0.9 * (1 - sL) : 1;
    rotWorld(B.LeftUpLeg, _right, -0.26 * ck * kL); rotWorld(B.RightUpLeg, _right, -0.26 * ck * kR);
    rotWorld(B.LeftLeg, _right, 0.44 * ck * kL); rotWorld(B.RightLeg, _right, 0.44 * ck * kR);
    rotWorld(B.Spine, _right, 0.08 * ck);
    h.model.position.y -= 0.045 * ck;
  }
  // 歩きながら首を回して辺りを見る（人ごとの間合い・向き。皆が真っすぐ前だけを見て進む人形の列にしない）
  if (B.Head && !reduceMotion()) {
    const lk = Math.sin((h.clock || 0) * g.lookF + g.lookP);
    rotWorld(B.Head, _up, (g.look + Math.sign(lk) * Math.max(0, Math.abs(lk) - 0.7) / 0.3 * 0.35) * wk);
    rotWorld(B.Head, _fwd, g.tilt * wk);
  }
  // 二歩に二度の重心移動。走りの弾みは歩きより大きく、疲れると小さくなる。
  h.model.position.x += sway * (0.012 * wWalk + 0.007 * wRun) * tired * g.sway;
  // 空いた腕は脚と逆に振り、肘は少し遅れる。槍と両手の武器は握り合わせに任せる。
  const w = h.u.wpnKind || h.u.lookWeapon;
  const free = !h.u.wpn || !h.u.wpn.parent || !w || w === 'none';
  const swing = (Math.sin(ph) * 0.045 * wWalk + Math.sin(rph) * 0.07 * wRun) * tired * g.arm;
  if (free && !h.u.look?.standard) rotWorld(B.RightArm, _right, -swing);
  if (free && !h.u.look?.standard) {
    rotWorld(B.LeftArm, _right, swing);
    rotWorld(B.LeftForeArm, _right, -Math.max(0, Math.sin(ph - 0.4)) * 0.035 * wWalk);
  }
  h.model.position.y += ((Math.abs(Math.sin(ph)) - 0.64) * 0.018 * wWalk + (Math.abs(Math.sin(rph)) - 0.64) * (h.g75 ? 0 : 0.032) * wRun * (1 - 0.55 * yr)) * tired * g.bounce;
  // 肩の揺れ：得物を持つ腕も、足と逆の肩が少し前へ出る（腕の振りが無い槍持ちも上体が生きる）
  if (B.LeftShoulder && B.RightShoulder) {
    const sr = Math.sin(ph) * wWalk * 0.03 * g.arm * tired;
    rotWorld(B.LeftShoulder, _up, sr); rotWorld(B.RightShoulder, _up, sr);
  }
}

// 12/4 youken A7・motion_aaa 12（Stop）クラウドわ：駆けていて止まった時に、歩みの絵から構えへ一瞬で戻していた。
//   止まる速さ（歩き・小走り・駆け）に応じて、前の足で一歩踏ん張って膝と腰が沈み、上体が少し前へ流れてから起き、
//   得物を持つ腕は体より遅れて前へ振れてから止まる。骨を回すだけで、足の置き場・当たり・時計は変えない。?k12stop=0 で前
const STOP12 = !(typeof location !== 'undefined' && /[?&]k12stop=0/.test(location.search));
function stopSettle(h, B, dt, st) {
  const u = h.u;
  const busy = u.mounted || u.hit || u.dodging || u.downed || u.fleeing || u.climb || u.atk || u.swing || (u.stagger > 0);
  // 直前の速さの山（一秒に 1.5m/秒ずつ忘れる）
  h.stHi = Math.max(h.spd || 0, (h.stHi || 0) - dt * 1.5);
  if (h.stopT == null) {
    if (!busy && (h.spd || 0) < 0.45 && h.stHi > 1.0) {
      h.stopT = 0; h.stopK = Math.min(1, Math.max(0.25, (h.stHi - 0.7) / 4)); h.stHi = 0;
      h.stopL = ((h.seed || 0.5) * 13.7 + (h.clock || 0)) % 1 < 0.5 ? 1 : -1;   // 前で受ける足（人と時で替わる）
    }
    return;
  }
  h.stopT += dt;
  const D = 0.42 + 0.3 * h.stopK, t = h.stopT / D;
  if (t >= 1 || busy || (h.spd || 0) > 1.2) { h.stopT = null; return; }
  const k = h.stopK * (1 - st * 0.35);
  // ①一歩踏ん張る：前の足を出して膝で受け、後ろ足は伸ばし気味、腰が沈む（頭は t≈0.3 で一番低い）
  const brace = k * Math.sin(Math.PI * Math.min(1, t * 1.5));
  const lf = h.stopL > 0, fU = lf ? B.LeftUpLeg : B.RightUpLeg, fL = lf ? B.LeftLeg : B.RightLeg, bU = lf ? B.RightUpLeg : B.LeftUpLeg;
  rotWorld(fU, _right, -0.3 * brace); rotWorld(fL, _right, 0.34 * brace); rotWorld(bU, _right, 0.12 * brace);
  h.model.position.y -= 0.05 * brace;
  // ②上体は勢いで前へ流れ、少し戻り過ぎてから起きる（減衰する一往復）
  const lean = k * Math.sin(Math.PI * 1.6 * t) * Math.exp(-2.6 * t);
  rotWorld(B.Spine1, _right, 0.17 * lean); rotWorld(B.Spine2, _right, 0.09 * lean);
  if (B.Head) rotWorld(B.Head, _right, -0.12 * lean);   // 目は行く先に残す
  // ③得物は体より遅れて止まる：手の側の腕が一拍遅れて前へ振れ、戻る（48：重い得物ほど大きくゆっくり）
  const w = u.wpnKind || u.lookWeapon;
  if (w && w !== 'none' && t > 0.12) {
    const hf = wpnHeft(u, w), lt = t - 0.12, lag = k * hf.a * Math.sin(Math.PI * 2 * lt * 1.4 * hf.f) * Math.exp(-3.2 * lt * hf.f);
    rotWorld(B.RightArm, _right, -0.14 * lag); rotWorld(B.RightForeArm, _right, -0.08 * lag);
    if (B.LeftArm && hf.two) rotWorld(B.LeftArm, _right, -0.08 * lag);
    if (HEFT48 && hf.a > 1.05) rotWorld(B.Spine2, _right, 0.05 * (hf.a - 1) * lag);   // 重い得物に胸が引かれる
  }
}

// 12/4 youken A7・motion_aaa 48（武器の重量感）クラウドせ：得物の腕の遅れが、長槍・鉄砲・大太刀・打刀・弓で皆同じで、
//   動き出しでは遅れが無かった。得物ごとの重さ（a＝遅れの大きさ・f＝戻る速さ）を決め、止まりの遅れに掛け、
//   動き出しでは得物の腕が一拍後ろへ残ってから追いつき少し前へ行き過ぎる。長柄は柄の長さで重くなる。骨を回すだけ。?k48heft=0 で前
const HEFT48 = !(typeof location !== 'undefined' && /[?&]k48heft=0/.test(location.search));
const HEFT_FLAT = { a: 1, f: 1, two: false };
function wpnHeft(u, w) {
  const two = w === 'spear' || w === 'gun' || w === 'bow';
  if (!HEFT48) return two ? { a: 1, f: 1, two } : HEFT_FLAT;
  const ud = u.wpn?.userData;
  if (u._heftW === w && u._heftU === ud && u._heft) return u._heft;
  let a = 1, f = 1, tw = two;
  if (w === 'spear') {
    const L = ud && Number.isFinite(ud.tip) && Number.isFinite(ud.butt) ? Math.abs(ud.tip - ud.butt) : 3.6;
    a = Math.min(1.55, Math.max(1, 1 + (L - 2.4) * 0.16)); f = 1 / Math.sqrt(a);   // 三間半の長柄は二間の槍よりずっと遅れる
  } else if (w === 'gun') { a = 1.3; f = 0.8; }
  else if (w === 'sword') { if ((ud?.extra || 0) > 0) { a = 1.35; f = 0.78; tw = true; } else { a = 0.8; f = 1.2; } }   // 大太刀は両手で振られる
  else if (w === 'bow') { a = 0.75; f = 1.15; }
  u._heftW = w; u._heftU = ud;
  return (u._heft = { a, f, two: tw });
}
function startHeft(h, B, t, k) {
  const u = h.u, w = u.wpnKind || u.lookWeapon;
  if (!HEFT48 || !w || w === 'none') return;
  const hf = wpnHeft(u, w);
  // 体が先に出て、得物の腕は後ろへ残り（正）、追いついて少し前へ行き過ぎ（負）、収まる
  const lag = k * hf.a * Math.sin(Math.PI * 2 * t * 0.85 * hf.f) * Math.exp(-2.4 * t * hf.f);
  rotWorld(B.RightArm, _right, 0.13 * lag); rotWorld(B.RightForeArm, _right, 0.06 * lag);
  if (B.LeftArm && hf.two) rotWorld(B.LeftArm, _right, 0.07 * lag);
  if (hf.a > 1.05) rotWorld(B.Spine2, _right, -0.04 * (hf.a - 1) * lag);
}

// 12/4 youken A7・motion_aaa 48 の続き（向き替え）クラウドか：止まり・動き出しの遅れ（上の wpnHeft）はあるが、向きを変える時は
//   得物が体と一緒に回っていた。向きの変わりの速さの変わりを、得物の重さ（wpnHeft の a・f）のばねで受け、得物を持つ腕（両手持ちは左腕も）を
//   回る向きの逆へ一拍残してから追い付かせる（長柄・鉄砲・大太刀は大きくゆっくり・打刀と弓は小さく速く）。骨を回すだけ。近い人だけ。?k48turn=0 で前
const TURN48 = HEFT48 && !(typeof location !== 'undefined' && /[?&]k48turn=0/.test(location.search));
function turnHeft(h, B, dt, st) {
  const u = h.u, w = u.wpnKind || u.lookWeapon;
  const W = h.ww || (h.ww = { y: 0, vy: 0, ph: u.heading || 0, om: 0 });
  let dh = (u.heading || 0) - W.ph; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2;
  W.ph = u.heading || 0;
  const om0 = W.om; W.om += ((dt > 0 ? Math.max(-8, Math.min(8, dh / dt)) : 0) - W.om) * (1 - Math.exp(-dt * 10));
  if (!w || w === 'none' || !u.wpn || !u.wpn.parent || u.look?.standard || u.mounted || u.hit || u.downed || u.atk || u.swing || u.climb || u.dodging || (u.stagger > 0) || reduceMotion()) { W.y = W.vy = 0; return; }
  const hf = wpnHeft(u, w), alpha = dt > 0 ? Math.max(-30, Math.min(30, (W.om - om0) / dt)) : 0;
  const wn = 7.5 * hf.f, z = 0.4, fy = -alpha * 0.55 * hf.a;
  for (let n = 0, s2 = Math.min(dt, 0.1) / 2; n < 2; n++) { W.vy += (-wn * wn * W.y - 2 * z * wn * W.vy + fy) * s2; W.y += W.vy * s2; }
  W.y = Math.max(-1, Math.min(1, W.y));
  if (Math.abs(W.y) < 0.004) return;
  const a = 1 - st * 0.3;
  rotWorld(B.RightArm, _up, 0.1 * W.y * a);
  if (hf.two && B.LeftArm) rotWorld(B.LeftArm, _up, 0.08 * W.y * a);
}

// 12/4 youken A7・motion_aaa 15（180度方向転換）クラウドせ：13〜15 で目→首→胸→腰の順は入れたが、九十度より大きく向きを変える間も
//   足は歩みの輪のまま、体ごと回っていた（14 の禁止の形）。大きな向き替えが始まると ①両膝を緩めて腰が沈み（速さは army_move の off>1.3 で落ちる）
//   ②今地に着いている方の足を軸足に決め、体が回る間その腿を回りの逆へねじって足先を地に残す ③もう一方の足を持ち上げ、新しい向きへ振り出して踏み替える
//   ④上体は回る内側へ少し傾く。骨を回すだけで、足の置き場・当たり・時計は変えない。近い人だけ。?k15pivot=0 で前
const PIVOT15 = !(typeof location !== 'undefined' && /[?&]k15pivot=0/.test(location.search));
function pivotStep(h, B, dt, st) {
  const u = h.u;
  const busy = u.isPlayer || u.mounted || u.hit || u.dodging || u.downed || u.fleeing || u.climb || u.atk || u.swing || (u.stagger > 0) || u.perch;
  if (h.pvT == null) {
    if (busy || !Number.isFinite(u._turnH) || !B.LeftUpLeg || !B.RightUpLeg || !B.LeftFoot || !B.RightFoot) return;
    const a = turnLeft(u);
    if (Math.abs(a) < 1.6) return;
    const hd = u.heading || 0;
    h.pvS = a > 0 ? 1 : -1;   // +1＝heading が増す向き＝上の軸（_up）回りの正（体の +x の側＝左へ回る）
    // 軸足＝今低い（地に着いている）足。足の拍子を崩さない（34 足Phase優先）
    h.pvL = B.LeftFoot.matrixWorld.elements[13] <= B.RightFoot.matrixWorld.elements[13] ? 1 : -1;
    h.pvA = Math.min(Math.PI, Math.abs(a)); h.pvH = hd; h.pvT = 0;
    h.pvK = Math.min(1, 0.55 + (h.pvA - 1.6) / 3);
    return;
  }
  h.pvT += dt;
  const D = 0.42 + 0.2 * (h.pvA / Math.PI), t = h.pvT / D;
  if (t >= 1 || busy) { h.pvT = null; return; }
  const k = h.pvK * (1 - st * 0.4) * (reduceMotion() ? 0.5 : 1);
  const lf = h.pvL > 0;
  const pU = lf ? B.LeftUpLeg : B.RightUpLeg, pL = lf ? B.LeftLeg : B.RightLeg;
  const sU = lf ? B.RightUpLeg : B.LeftUpLeg, sL = lf ? B.RightLeg : B.LeftLeg;
  // 体がここまで回った角（始まりからの heading の変わり）
  let turned = (u.heading || 0) - h.pvH; while (turned > Math.PI) turned -= Math.PI * 2; while (turned < -Math.PI) turned += Math.PI * 2;
  const tAbs = Math.min(h.pvA, Math.abs(turned));
  // ①沈む：はじめに両膝を緩め、踏み替えの後に起きる
  const dip = k * Math.sin(Math.PI * Math.min(1, t / 0.8));
  rotWorld(pU, _right, -0.1 * dip); rotWorld(pL, _right, 0.16 * dip);
  rotWorld(sU, _right, -0.05 * dip);
  h.model.position.y -= 0.035 * dip;
  // ②軸足：体の回りの逆へ腿をねじって足先を地に残す（踏み替えが済むほど戻す）
  const hold = Math.min(0.75, tAbs * 0.55) * (1 - Math.max(0, (t - 0.55) / 0.45));
  rotWorld(pU, _up, -h.pvS * hold * k);   // 体の回りの逆へ腿を残す
  // ③踏み替え：もう一方の足を持ち上げ（t 0.15〜0.75）、新しい向きへ振り出して下ろす
  const lift = t < 0.15 ? 0 : k * Math.sin(Math.PI * Math.min(1, (t - 0.15) / 0.6));
  rotWorld(sU, _right, -0.38 * lift); rotWorld(sL, _right, 0.5 * lift);
  rotWorld(sU, _up, h.pvS * 0.35 * lift);   // 回る先へ足先を開く
  // ④上体は内側へ傾き、頭は起こして回る先を見る（向きの順は lookAround）
  const lean = k * Math.sin(Math.PI * Math.min(1, t * 1.2)) * 0.08;
  rotWorld(B.Spine1, _fwd, -h.pvS * lean); if (B.Head) rotWorld(B.Head, _fwd, h.pvS * lean * 0.6);
}

// 12/4 youken A7・motion_aaa 11（Start）クラウドし：立ち止まっていた人が、構えから急に歩み・駆けの輪へ入っていた。
//   止まって半秒より長く立っていた人が動き出す時、①行く方へ上体が先に傾き（前・後ろ・横・斜めは動く向きを体の前後と左右に分けて混ぜる）
//   ②支える足に重みを乗せて腰が沈み ③行く方の側の足（前と後ろは人と時で替わる足）が一歩目を踏み出し、押す足は伸びる。
//   骨を回すだけで、足の置き場・当たり・時計は変えない。?k11start=0 で前
const START11 = !(typeof location !== 'undefined' && /[?&]k11start=0/.test(location.search));
function startStep(h, B, dt, st) {
  const u = h.u, sp = h.spd || 0;
  const busy = u.mounted || u.hit || u.dodging || u.downed || u.fleeing || u.climb || u.atk || u.swing || (u.stagger > 0) || u.slipT > 0;
  if (h.startT == null) {
    const was = h.stillT || 0;
    h.stillT = busy ? 0 : sp < 0.25 ? was + dt : sp < 0.5 ? was : 0;   // 動き出した拍子に忘れる（下の判定は前の値で見る）
    if (busy || was < 0.5 || sp < 0.5 || h.stopT != null) return;
    // 動く向きを体の前後（fn）と左右（sn）に分ける（_right・_fwd は humans_animate がこの人の体の軸に合わせてある）
    const mv = u.mv, mx = mv ? mv.x : 0, mz = mv ? mv.z : 0, ml = Math.hypot(mx, mz);
    let fn = 1, sn = 0;
    if (ml > 0.05) { fn = (mx * _fwd.x + mz * _fwd.z) / ml; sn = (mx * _right.x + mz * _right.z) / ml; }
    h.stillT = 0; h.startT = 0; h.startFn = fn; h.startSn = sn;
    h.startK = Math.min(1, Math.max(0.35, ml / 3.2));
    // 一歩目の足：横へは行く側の足、前と後ろは人と時で替わる
    let lead = ((h.seed || 0.5) * 7.9 + (h.clock || 0) * 0.37) % 1 < 0.5 ? 1 : -1;
    if (Math.abs(sn) > 0.45 && B.LeftUpLeg && B.RightUpLeg) {
      const L = B.LeftUpLeg.matrixWorld.elements, R = B.RightUpLeg.matrixWorld.elements;
      const lx = (L[12] - R[12]) * _right.x + (L[14] - R[14]) * _right.z;   // 左の脚が体の +x 側にあるか
      lead = (lx >= 0) === (sn > 0) ? 1 : -1;
    }
    if (AAA34 && h.lead34) lead = h.lead34;   // motion_aaa 34：録った歩みが先に上げる足と同じ足で一歩目を踏む
    h.startL = lead;
    return;
  }
  h.startT += dt;
  const D = (0.38 + 0.16 * h.startK) * (AAA29 ? (h.gaitK || (h.gaitK = gaitHabit(h))).react : 1), t = h.startT / D;   // motion_aaa 29：人ごとに一歩目の速さが違う
  if (t >= 1 || busy || sp < 0.2 || h.stopT != null) { h.startT = null; return; }
  const k = h.startK * (1 - st * 0.4), fn = h.startFn, sn = h.startSn;
  const lf = h.startL > 0;
  const lU = lf ? B.LeftUpLeg : B.RightUpLeg, lL = lf ? B.LeftLeg : B.RightLeg, pU = lf ? B.RightUpLeg : B.LeftUpLeg, pL = lf ? B.RightLeg : B.LeftLeg;
  // ①上体が先に行く方へ傾き、踏み出した後に起きる（頭は少し残して目を行く先へ）
  const lean = k * Math.sin(Math.PI * Math.min(1, t * 1.25)) * (1 - 0.35 * t);
  const fl = fn > 0 ? fn : fn * 0.6;   // 後ろへは浅く
  rotWorld(B.Spine1, _right, 0.13 * fl * lean); rotWorld(B.Spine2, _right, 0.06 * fl * lean);
  rotWorld(B.Spine1, _fwd, -0.09 * sn * lean);
  if (B.Head) { rotWorld(B.Head, _right, -0.08 * fl * lean); rotWorld(B.Head, _fwd, 0.05 * sn * lean); }
  // ②重みを支える足へ：はじめの三割で両膝を緩めて腰が沈む
  const dip = k * Math.sin(Math.PI * Math.min(1, t / 0.45));
  rotWorld(pU, _right, -0.08 * dip); rotWorld(pL, _right, 0.12 * dip);
  h.model.position.y -= 0.03 * dip;
  // ③一歩目：踏み出す足の腿が行く方へ上がり膝が曲がる。押す足は後ろへ伸びる
  const stp = t < 0.2 ? 0 : k * Math.sin(Math.PI * Math.min(1, (t - 0.2) / 0.7));
  const sgnF = fn >= 0 ? 1 : -1, af = Math.abs(fn);
  rotWorld(lU, _right, (-0.32 * sgnF + (sgnF < 0 ? 0.1 : 0)) * af * stp); rotWorld(lL, _right, 0.36 * stp * Math.max(af, 0.5));
  rotWorld(pU, _right, 0.14 * sgnF * af * stp);
  if (Math.abs(sn) > 0.05) rotWorld(lU, _fwd, 0.16 * sn * stp);   // 横へは腿を外へ開く
  startHeft(h, B, t, k * Math.max(0.3, fn));   // 48：得物は体より遅れて出る（後ろへは浅く）
}

// 12/4 youken A7・motion_aaa 22（鉄砲兵）クラウドす：近い鉄砲足軽が撃つ時、筒だけが手の中で跳ね、体は棒立ちのままだった（army_anim の poseGun は手の位置だけ）。
//   ①狙う（aim・kiri）：上体を少し前へ預け、頬を台尻へ寄せて頭を右へ傾け、目は筒の線へ落とす
//   ②放つ（fire）：反動を肩で受け、上体が後ろへ押され・頭が一瞬はね、後ろ（右）の膝が沈んで受け、すぐ前へ戻す
//   足は humans_animate の plantGun で地に留める（狙い・放ちの間に足が滑らない）。骨を回すだけで、弾・時計・当たりは変えない。?k22gun=0 で前
export const AAA41 = typeof location === 'undefined' || !/[?&]aaa41=0/.test(location.search);   // motion_aaa 41 足合わせの枠の出入りを重みで滑らかに（footPlant・humans_animate の gfW）。?aaa41=0 で前
export const K1381 = typeof location === 'undefined' || !/[?&]k1381=0(&|$)/.test(location.search);   // 12/23 鉄砲の膝つきの脚（右の膝を地へ）。?k1381=0 で前
export const GUN22 = !(typeof location !== 'undefined' && /[?&]k22gun=0/.test(location.search));
function gunBody22(h, B, dt) {
  const u = h.u;
  const w = u.wpnKind || u.lookWeapon;
  const ph = w === 'gun' && !u.mounted && !u.fleeing && !u.downed && !u.climb && !(u.idl?.sit > 0.3) ? u.gunPh : null;
  const aiming = (ph === 'aim' || ph === 'kiri' || ph === 'fire') && (h.spd || 0) < 1.2 && !u.isPlayer;
  h.g22 = (h.g22 || 0) + ((aiming ? 1 : 0) - (h.g22 || 0)) * Math.min(1, dt * 5);
  const a = h.g22;
  if (a > 0.02) {
    rotWorld(B.Spine1, _right, 0.05 * a); rotWorld(B.Spine2, _right, 0.03 * a);
    if (B.Neck) rotWorld(B.Neck, _right, 0.08 * a);
    if (B.Head) rotWorld(B.Head, _fwd, 0.13 * a);          // 頬付け：頭を台尻の側（右）へ傾ける
  }
  if (ph === 'fire' && !u.isPlayer) {
    const k = clamp01(u.gunK || 0);
    // 一瞬で押され（k≈0.12 で山）、0.45 秒で戻る
    const e = Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - k) * (reduceMotion() ? 0.5 : 1);
    rotWorld(B.Spine, _right, -0.07 * e); rotWorld(B.Spine1, _right, -0.08 * e); rotWorld(B.Spine2, _right, -0.05 * e);
    if (B.Head) rotWorld(B.Head, _right, -0.14 * e);       // 頭がはねる（目は閉じ気味に筒から外れる）
    if (B.RightShoulder) rotWorld(B.RightShoulder, _right, -0.12 * e);   // 右肩が台尻に押されて下がる
    if (B.RightUpLeg && B.RightLeg) { rotWorld(B.RightUpLeg, _right, 0.06 * e); rotWorld(B.RightLeg, _right, 0.12 * e); }
    h.model.position.y -= 0.018 * e;
  }
}

// 12/4 youken A7・motion_aaa 49（坂道）クラウドか：前は体ごと坂に沿って傾け、上りで反り下りで前へ倒れていた（army_anim の B060）。
//   人は坂でも体を鉛直に保ち、上りは胸を前へ倒して膝を高く上げ・腰を少し落とし、下りは重心を後ろへ残して膝で受け・歩幅を詰める。
//   向きの前後一・四m の地面の差で坂を測り（近い人だけ・ゆっくり均す）、骨を回すだけ。足の置き場・当たり・時計は変えない。?k49slope=0 で前
const SLOPE49 = !(typeof location !== 'undefined' && /[?&]k49slope=0/.test(location.search));
function slopeGait(h, B, dt, wWalk, wRun, st) {
  const u = h.u;
  let want = 0;
  if (WORLD && !u.mounted && !u.climb && !u.downed && (u.moving || 0) > 0.15) {
    const sx = Math.sin(u.heading || 0) * 0.7, sz = Math.cos(u.heading || 0) * 0.7;
    // 後ろへ下がる時は進む向きで測る（向きは前・足は後ろ）
    const back = u.vel && (u.vel.x * sx + u.vel.z * sz) < -0.05 ? -1 : 1;
    const a = groundAt(WORLD, u.pos.x + sx, u.pos.z + sz, u.pos.y), b = groundAt(WORLD, u.pos.x - sx, u.pos.z - sz, u.pos.y);
    if (Number.isFinite(a) && Number.isFinite(b)) want = Math.max(-0.9, Math.min(0.9, (a - b) / 1.4)) * back;
  }
  h.slopeS = (h.slopeS || 0) + (want - (h.slopeS || 0)) * Math.min(1, dt * 4);
  const s = h.slopeS, mv = Math.min(1, wWalk + wRun * 1.2) * (1 - st * 0.5);
  if (Math.abs(s) < 0.06 || mv < 0.03) return;
  const up = Math.max(0, s - 0.06) * mv, dn = Math.max(0, -s - 0.06) * mv;
  // 上り：胸を前へ（駆けるほど深く）・腰を少し折り・膝を高く上げ・頭は行く先を見る
  if (up > 0) {
    const k = up * (1 + wRun * 0.4);
    rotWorld(B.Spine, _right, 0.22 * k); rotWorld(B.Spine1, _right, 0.2 * k); rotWorld(B.Spine2, _right, 0.1 * k);
    if (B.Head) rotWorld(B.Head, _right, -0.28 * k);
    rotWorld(B.LeftUpLeg, _right, -0.2 * k); rotWorld(B.RightUpLeg, _right, -0.2 * k);
    rotWorld(B.LeftLeg, _right, 0.18 * k); rotWorld(B.RightLeg, _right, 0.18 * k);
    h.model.position.y -= 0.03 * Math.min(1, k);
  }
  // 下り：重心を後ろへ残し（胸を少し起こす）、膝を曲げて受け、腰を落とす。腕は少し前へ出て釣り合いを取る
  if (dn > 0) {
    const k = dn * (1 + wRun * 0.5);
    rotWorld(B.Spine, _right, -0.1 * k); rotWorld(B.Spine1, _right, -0.07 * k);
    if (B.Head) rotWorld(B.Head, _right, 0.12 * k);
    rotWorld(B.LeftUpLeg, _right, -0.14 * k); rotWorld(B.RightUpLeg, _right, -0.14 * k);
    rotWorld(B.LeftLeg, _right, 0.26 * k); rotWorld(B.RightLeg, _right, 0.26 * k);
    h.model.position.y -= 0.05 * Math.min(1, k);
    const w = u.wpnKind || u.lookWeapon;
    if ((!w || w === 'none') && B.LeftArm) rotWorld(B.LeftArm, _right, -0.12 * k);
  }
}

// 人ごとの歩きの癖（seed から一度だけ）。値の幅は録った歩みを壊さない小ささに留める。
function gaitHabit(h) {
  const s = h.seed || 0.5, r = (k) => ((s * k) % 1 + 1) % 1;
  const u = h.u || {};
  // 12/3 クラウドさ K744：u.isGeneral はどこでも立たない印で、武将・侍も足軽の腰を落とした前屈み（crouch 0.25〜1・lean 〜0.08）で歩いていた
  //   （図鑑の武将の徒の列が皆猫背）。武将・侍・騎馬武者・名のある者を起こす側へ
  const upright = u.isGeneral || u.isOfficer || u.isPlayer || (K744UP && (u.name || u.type === 'busho' || u.type === 'samurai' || u.type === 'cavalry')) ? 1 : 0;
  return {
    up: upright,
    sway: (0.7 + r(31.7) * 0.65) * (upright ? 0.8 : 1),
    bounce: 0.7 + r(47.3) * 0.7,
    arm: 0.6 + r(59.9) * 0.9,
    lean: upright ? -0.02 + r(71.1) * 0.03 : 0.0 + r(71.1) * 0.08,
    limp: r(83.3) < 0.2 ? (r(97.7) - 0.5) * 0.5 : 0,
    // K744 三：腰の落とし（足軽は 0.25〜1、侍・武将は 0〜0.25）・首の向きの癖（左右へ ±0.12）と傾げ・辺りを見る間合い
    crouch: upright ? r(13.9) * 0.25 : 0.25 + r(13.9) * 0.75,
    look: (r(23.3) - 0.5) * 0.24, tilt: (r(29.1) - 0.5) * 0.12,
    lookF: 0.25 + r(37.9) * 0.35, lookP: r(41.3) * 6.28,
    // motion_aaa 29：動き出しの反応（一歩目の長さ 0.88〜1.14 倍）。疲れやすさは vitals の TIRE24
    react: AAA29 ? 0.88 + r(67.1) * 0.26 : 1,
  };
}

// 息・疲れ・傷：胸が息で上下し、駆けた後や疲れた者は肩で息をして背を丸める。深手の者は片足をかばって歩き、背を丸める
// （units.js の u.fat＝疲れ 0..1、u.hp の減り。駆けた後の息の荒さは h.exert に貯める）
function vitals(h, B, dt, time, sp, wIdle, wWalk, wRun, st) {
  const u = h.u;
  h.exert = clamp01((h.exert || 0) + dt * (wRun > 0.3 ? 1 / 10 : sp > 1.2 ? 1 / 60 : -1 / 25));
  const hurt = u.maxHp > 0 ? clamp01((1 - u.hp / u.maxHp) / 0.75) : 0;
  const wl = AAA25 && !h.far ? woundSides(h, u) : null;
  // motion_aaa 24・29（12/4 クラウドか）：h.exert は十秒ほどの息の荒さだけで、普通の兵の u.fat は貯まらず、斬り合い続けた兵も一息で元の姿へ戻っていた。
  //   斬り合い・駆けで長い疲れ u.tire24 を貯め（人ごとの疲れやすさ 0.7〜1.3 倍）、止まって休むとゆっくり抜ける。見た目だけ（u.fat・戦の強さは触らない）
  if (TIRE24 && !u.isPlayer && !u.mounted) {
    const fight = u.atk || u.swing || u.hit ? 1 : (u.contactLoad || 0) > 0.2 || u.contactBrace > 0.2 ? 0.5 : 0;
    const prone = 0.7 + ((h.seed * 23.9) % 1) * 0.6;
    const gain = (fight / 75 + wRun / 110 + (sp > 1.2 ? 1 / 400 : 0)) * prone;
    const rest = fight ? 0 : sp < 0.3 ? 1 / 70 : sp < 1.4 ? 1 / 200 : 0;
    u.tire24 = clamp01((u.tire24 || 0) + dt * (gain - rest * (1.6 - prone * 0.6)));
  }
  const heavy = Math.max(u.fat || 0, h.exert * 0.9, hurt, wl ? wl.torso * 0.8 : 0, TIRE24 ? (u.tire24 || 0) * 0.9 : 0);
  h.heavy = (h.heavy || 0) + (heavy - (h.heavy || 0)) * Math.min(1, dt * 1.5);
  const hv = h.heavy;
  // 息の拍子：落ち着いていれば四秒に一度ほど、荒いと一秒に一度。拍子を少しずつ進める（速さが変わっても跳ばない）
  h.brPh = (h.brPh ?? h.seed * 6.28) + dt * Math.PI * 2 * (0.24 + h.seed * 0.06 + hv * 0.75);
  const br = reduceMotion() ? 0 : Math.sin(h.brPh), still = 1 - wRun * 0.8;
  // 待つ兵の吸う息で腰もわずかに動く。胸と同じ拍子を使い、隣とは開始時をずらす。
  h.model.position.y += br * 0.0015 * wIdle * (1 - st);
  // 胸を張って吸う（背骨の上を少し起こす）
  rotWorld(B.Spine2, _right, -br * (0.012 + hv * 0.035) * still);
  // 肩で息をする：吸う時に両肩が上がる。疲れた者は肩が落ち、腕がだらりと下がる
  const lift = (0.003 + hv * 0.022) * Math.max(0, br) * still - Math.max(0, hv - 0.3) * 0.055 * (1 - wRun * 0.5);
  if (Math.abs(lift) > 0.0005 && !h.far && (h.u.isPlayer || h.near !== false)) for (let side = 0; side < 2; side++) {
    const sd = side === 0 ? 'Left' : 'Right';
    const sh = B[sd + 'Shoulder'], ar = B[sd + 'Arm'];
    if (!sh || !ar) continue;
    ar.getWorldPosition(_T); _P.copy(_T); _P.y += lift;
    aimBone(sh, _T, _P);
  }
  // ひどく疲れた者は、待つ間に背を丸めて頭を垂れる
  const slump = Math.max(0, hv - 0.45) * wIdle * (1 - st);
  // K744（12/3 クラウドせ）：見本の待ち（mhbody の Idle）は立ち姿より腰を 8cm 落とし、胸の上を 24°・首を 20° 前へ垂れた猫背（骨を量った）。
  //   武将・侍（gaitHabit の upright）は待つ間も頭を垂れて足元を見る形で写った（図鑑の武将・侍・docs/status/k744/kbs/se_kubi_*）。待つ間だけ胸の上と首を起こして前を見る。足軽はそのまま
  if (K744KUBI && wIdle > 0.05 && !u.mounted && !h.far && !(u.idl && u.idl.sit > 0.01) && !u.jinchu) {
    const g = h.gaitK || (h.gaitK = gaitHabit(h));
    const up = g.up * wIdle * (1 - st) * (1 - (h.mc ? h.mc.ka || 0 : 0)) * (1 - Math.min(1, slump * 3));
    if (up > 0.01) { rotWorld(B.Spine2, _right, 0.14 * up); rotWorld(B.Neck, _right, 0.2 * up); }   // この骨の _right の正が起こす向き（負で試すと首が 57°→80° と更に垂れた）
  }
  if (slump > 0.01) { rotWorld(B.Spine1, _right, 0.28 * slump); rotWorld(B.Spine, _right, 0.3 * Math.max(0, hv - 0.65) * wIdle * (1 - st)); rotWorld(B.Neck, _right, 0.25 * slump); h.model.position.y -= 0.02 * slump; }
  // 歩き方の癖（皆が同じ録った動きで歩くと、同じ人形が並んで見える）：前かがみの人・胸を張る人、腰を左右に振る人、首を前へ出す人
  const mv = wWalk + wRun;
  if (mv > 0.05 && !h.far) {
    const V = h.var;
    // 背筋を伸ばし、首を前へ出さない（11/3 kaito「変なポーズ」）：前かがみの癖は小さく、首は起こす方へ。走りは踵から（足首を起こす）
    chainBegin(5);   // 12/18 F41（?f41bone=1）：rotWorld だけが続く間は、正しいと分かった親の辿りを省く（humans_pose.js）
    rotWorld(B.Spine, _right, Math.min(0.03, (V?.lean || 0) * 0.14) * mv - 0.03 * wWalk + wRun * 0.04 * (h.seed - 0.3));
    rotWorld(B.Neck, _right, Math.min(0, ((h.seed * 13.7) % 1 - 0.4) * 0.12) * mv - 0.1 * mv);
    // 11/19：歩く時の首の癖（少し傾ける人・少し横を見る人。±4°・±5°）。皆の頭が同じ向きで揃って進む人形の列に見せない。走りと遠い兵には掛けない
    // motion_aaa 51（12/4 クラウドせ）：隊の様子で首の癖の大きさを変える。揃って進む隊（行軍・横隊・槍衾・縦隊で乱れ無し）は首振りを小さく（0.35）、
    //   乱れた隊（地形で崩れ・揺らぎ・混乱）は大きく（最大1.7）。崩れて逃げる隊は army_anim の振り返りが受け持つ。?fm51=0 で前
    const fg = FM51 ? u.group : null;
    const fLoose = fg ? Math.min(1, (fg._terrainLoose || 0) + (fg._wob || 0) * 0.5 + (u.confused ? 1 : 0)) : 0;
    const fFormed = fg && !fg.routed && !fg.brokenWithdrawalPose && (fg.marching || fg.formation === 'line' || fg.formation === 'yari' || fg.formation === 'column') && !u.target ? 1 - fLoose : 0;
    const nq = fg ? 1 - 0.65 * fFormed + 0.7 * fLoose : 1;
    rotWorld(B.Neck, _fwd, (((h.seed * 31.7) % 1) - 0.5) * 0.14 * wWalk * nq); rotWorld(B.Neck, _up, (((h.seed * 57.3) % 1) - 0.5) * 0.18 * wWalk * nq);
    rotWorld(B.LeftFoot, _right, -0.28 * wRun - 0.06 * wWalk); rotWorld(B.RightFoot, _right, -0.28 * wRun - 0.06 * wWalk);
    const A = h.act, ph = (A.walk.time / Math.max(0.01, A.walk.getClip().duration)) * Math.PI * 2;
    rotWorld(B.Hips, _fwd, Math.sin(ph) * 0.05 * (V?.out || 0) * wWalk);
    // 疲れて歩く者は、頭が前へ落ち、背が丸まる
    if (hv > 0.35) { const tk = (hv - 0.35) * wWalk; rotWorld(B.Spine1, _right, 0.18 * tk); rotWorld(B.Neck, _right, 0.2 * tk); }
    // 走る：人ごとに違う前傾、腕の振りと逆に胸がひねれ、一歩ごとに体が弾んで具足が跳ねる（sway が上下の速さで揺らす）
    if (wRun > 0.05) {
      const R_ = A.run, rph = (R_.time / Math.max(0.01, R_.getClip().duration)) * Math.PI * 2;
      h.runPh = rph;
      rotWorld(B.Spine, _right, wRun * (0.08 + (V?.f || 1) * 0.06 + hv * 0.06));
      rotWorld(B.Spine2, _up, Math.sin(rph) * 0.08 * wRun);
      rotWorld(B.Neck, _right, -wRun * 0.2);
    }
    chainEnd();
  }
  h.runW = mv > 0.05 && !h.far ? wRun : 0;
  // 深手（残りの力が三割ほどより下）：片足をかばう。歩む拍子のうち痛む足で踏む間、腰が沈み、体が痛む足の側へ傾く
  const hurtW = u.maxHp ? clamp01((0.35 - u.hp / u.maxHp) / 0.2) : 0;
  h.hurt = (h.hurt || 0) + (hurtW - (h.hurt || 0)) * Math.min(1, dt * 2);
  if (wl) woundGait(h, B, wl, wIdle, wWalk, wRun, st);
  else if (h.hurt > 0.02) {
    const hk = h.hurt;
    const sd = h.seed > 0.5 ? 1 : -1;
    const A = h.act, ph = A.walk.getClip().duration > 0 ? (A.walk.time / A.walk.getClip().duration) * Math.PI * 2 : 0;
    const step = Math.max(0, Math.sin(ph) * sd) * wWalk;
    h.model.position.y -= 0.045 * hk * step;
    rotWorld(B.Spine, _fwd, 0.1 * sd * hk * step);
    rotWorld(B.Spine1, _right, 0.12 * hk);
  }
}

// motion_aaa 24・25（12/4 クラウドさ）：前は深手でも傷の場所を見ず、かばう足を人の籤（seed）で決め、腕・胴の傷は体に出なかった。
//   wounds.js の sites（部位×左右の傷の深さ）から、脚・腕・胴の傷と左右を読む。毎コマ入れ物を作らない（h._wl を使い回す）
function woundSides(h, u) {
  const w = u.wounds;
  if (!w || !u.alive || u.mounted) return null;
  const s = w.sites, b = w.broken, m = (i) => Math.max(s[i] || 0, (b[i] || 0) * 1.5), k = (x) => clamp01(x / 0.3);
  const legL = Math.max(m(10), m(12)), legR = Math.max(m(11), m(13)), armL = Math.max(m(6), m(8)), armR = Math.max(m(7), m(9));
  const o = h._wl || (h._wl = { leg: 0, legR: false, arm: 0, armR: false, torso: 0 });
  o.leg = Math.max(k(Math.max(legL, legR)), legL + legR > 0.01 ? h.hurt || 0 : 0); o.legR = legR > legL;
  o.arm = k(Math.max(armL, armR)); o.armR = armR > armL;
  o.torso = k(Math.max(m(4), m(5)));
  if (o.leg < 0.03 && o.arm < 0.03 && o.torso < 0.03) {
    if (!((h.hurt || 0) > 0.02)) return null;
    o.leg = h.hurt; o.legR = h.seed > 0.5;   // 傷の場所が無い深手（失血など）は前と同じく人ごとの足をかばう
  }
  return o;
}
// 脚：痛む足で踏む間は膝を突っ張って短く踏み、腰が沈んで体が痛む足の上へ傾き、良い足で受ける間は膝を深く曲げて重さを受ける。
//   待つ間は良い足に立ち、痛む足の膝を緩めて浮かせ気味に。腕：痛む側の肩が落ち、胸がその腕をかばって少し寄る。胴：前へ屈む（息は heavy で荒くなる）
function woundGait(h, B, wl, wIdle, wWalk, wRun, st) {
  const free = 1 - st * 0.5;
  if (wl.leg > 0.02 && B.LeftFoot && B.RightFoot && B.Hips) {
    const R = wl.legR, A = h.act, d = A.walk.getClip().duration;
    const c = d > 0 ? Math.cos(A.walk.time / d * Math.PI * 2) : 0;   // lowerBody と同じ：cos>0 が左足で受ける間
    const mvW = wWalk + wRun * 0.6;
    const onHurt = Math.max(0, R ? -c : c) * mvW, onGood = Math.max(0, R ? c : -c) * mvW;
    const k = wl.leg * free;
    // 痛む足の向き（体の横の軸の上の符号）を足の位置から取る。骨の左右の取り違いを避ける
    (R ? B.RightFoot : B.LeftFoot).getWorldPosition(_T); B.Hips.getWorldPosition(_P);
    const sx = Math.sign((_T.x - _P.x) * _right.x + (_T.y - _P.y) * _right.y + (_T.z - _P.z) * _right.z) || 1;
    const hurtUp = R ? B.RightUpLeg : B.LeftUpLeg, hurtLeg = R ? B.RightLeg : B.LeftLeg, goodLeg = R ? B.LeftLeg : B.RightLeg;
    h.model.position.y -= 0.05 * k * onHurt;
    rotWorld(B.Spine, _fwd, -sx * 0.12 * k * onHurt + sx * 0.05 * k * wIdle);   // 歩く間は痛む足の上へ、待つ間は良い足の上へ
    if (hurtLeg) rotWorld(hurtLeg, _right, -0.05 * k * onHurt + 0.16 * k * wIdle);
    if (hurtUp) rotWorld(hurtUp, _right, -0.08 * k * wIdle);
    if (goodLeg) rotWorld(goodLeg, _right, 0.09 * k * onGood);
    rotWorld(B.Spine1, _right, 0.06 * k * (mvW + wIdle));
  }
  if (wl.arm > 0.02 && !h.far) {
    const sd = wl.armR ? 'Right' : 'Left', sh = B[sd + 'Shoulder'], ar = B[sd + 'Arm'];
    if (sh && ar) { ar.getWorldPosition(_T); _P.copy(_T); _P.y -= 0.035 * wl.arm * free; aimBone(sh, _T, _P); }
  }
  if (wl.torso > 0.02) rotWorld(B.Spine1, _right, 0.14 * wl.torso * free);
}

// 表情：突く・振る・駆けてかかる時は叫び、打たれると顔をしかめ、敵と向き合う間は眉を寄せる。討たれた者は口が緩む
//   人ごとに表情の大きさが違い、叫びは一息ごとに開け閉めする
function faceExpr(h, u, dt, engaged) {
  const E = h.expr, K = h.exK || (h.exK = 0.7 + ((h.seed * 41.3) % 1) * 0.5);
  let open = 0, pain = 0, anger = 0;
  if (!u.alive) { open = K1221KAO ? 0.12 : 0.35; pain = K1221KAO ? 0.05 : 0.15; }
  else {
    const atk = (u.strikeT > 0) || (u.slamT > 0) || !!u.swing || (engaged && (h.spd || 0) > 3);
    h.shoutT = atk ? 0.9 : Math.max(0, (h.shoutT || 0) - dt);
    // 12/21 遊んだ人の声「顔がリアルでなく怖い」（K1266）：敵と向き合う間ずっと怒り顔（0.5 以上）で、打つ度に口を開き切って歯を剥き、皆が同じ形相に見えた。
    //   叫ぶ口は半分ほど・怒りは押し合う時だけ強く・亡骸の口は少し開くだけに（顔の形・絵は同じ）。?k1221kao=0 で前
    if (h.shoutT > 0) open = K1221KAO ? 0.35 + 0.15 * Math.sin((h.clock || 0) * 9 + h.seed * 5) : 0.75 + 0.25 * Math.sin((h.clock || 0) * 9 + h.seed * 5);
    if (u.hit) { const q = clamp01(u.hit.t / Math.max(0.05, u.hit.dur || 0.4)); pain = Math.max(pain, (1 - q) * (u.hit.heavy ? 1 : 0.7)); open = Math.max(open, (1 - q) * 0.4); }
    if (h.hurt > 0.05) pain = Math.max(pain, h.hurt * 0.6);
    // 全員を同じ怒り顔に固定せず、受ける拍子の緊張を頬と眉へ渡す。
    if (engaged) anger = K1221KAO ? Math.min(0.7, 0.12 + h.seed * 0.18 + (u.contactLoad || 0) * 0.4) : Math.min(1, 0.5 + h.seed * 0.25 + (u.contactLoad || 0) * 0.2);
    if (engaged && WORLD?.def.infantryWeight && !u.isPlayer && !u.mounted) {
      // 目前の打撃を受ける兵は、叫ぶ・歯を食いしばる・息を詰める顔へ分ける。
      // 既存の顔の差分だけを使い、個体ごとの絵や材質を増やさない。
      const strain = clamp01((u.contactLoad || 0) + (u.contactBrace || 0) * .4);
      const fear = clamp01((55 - (u.group?.morale ?? 100)) / 55);
      open *= .25 + h.seed * .65;
      open = Math.max(open, strain * (.06 + h.seed * .2) + fear * .18);
      pain = Math.max(pain, strain * (.12 + (1 - h.seed) * .28) + fear * .25);
      anger *= .65 + h.seed * .3;
    }
    if ((h.heavy || 0) > 0.5) { pain = Math.max(pain, (h.heavy - 0.5) * 0.6); open = Math.max(open, (h.heavy - 0.5) * 0.5 * (0.5 + 0.5 * Math.sin(h.brPh || 0))); }
  }
  // 本能寺の小姓は、歯を食いしばる・息を吐く・声を上げる顔に分ける。
  if (u.honnoExpression != null) {
    const v = u.honnoExpression;
    open *= v === 0 ? 0.12 : v === 1 ? 0.3 : v === 2 ? 0.5 : 0.7;
    if (!u.alive) { open = 0.025 + v * 0.035; pain = 0.08 + v * 0.025; }
    else if (engaged) anger *= 0.65 + v * 0.1;
  }
  // 山中城は大口を開け続けず、息と食いしばりを中心にする。
  if (WORLD?.def.restrainedFaces) { open = Math.min(0.28, open * 0.3); anger *= 0.7; }
  const k = Math.min(1, dt * 10);
  E.x += (open * K - E.x) * k; E.y += (pain * K - E.y) * k; E.z += (anger * K - E.z) * Math.min(1, dt * 4);
  // まばたき：人ごとに間を散らし（2〜6秒）、0.14秒で閉じて開く。打たれた時は目をつむり、苦しむ顔は目を細める。討たれた者は半ば閉じる
  let bl = 0;
  if (!u.alive) bl = 0.6;
  else {
    h.blT = (h.blT ?? (1 + h.seed * 4)) - dt;
    if (h.blT < 0) { h.blT = 2 + ((h.seed * 7.7 + (h.clock || 0) * 0.37) % 1) * 4; h.blP = 0; }
    if (h.blP != null) { h.blP += dt / 0.14; bl = h.blP >= 1 ? (h.blP = null, 0) : Math.sin(h.blP * Math.PI); }
    if (u.hit) bl = Math.max(bl, 1 - clamp01(u.hit.t / Math.max(0.05, u.hit.dur || 0.4)));
    bl = Math.max(bl, E.y * 0.4);
  }
  E.w = bl;
  setFaceMorph(h);
}

// 兵は pos、建物は x・z または線分で場所を持つ。近い線分の点を見て、入れ物は使い回す。
function lookTarget(u, out) {
  // 振り終わるまでは実際に打っている相手を見る。後列も構えた槍と視線をそろえる。
  const t = u.swing?.target || u.atk?.target || u.target || u.poseTarget;
  if (!t || t.alive === false || t.gone || t.opened || t.team === u.team) return false;
  let x, z;
  if (t.isStruct) {
    if (t.seg) {
      const s = t.seg, dx = s[2] - s[0], dz = s[3] - s[1];
      const k = Math.max(0, Math.min(1, ((u.pos.x - s[0]) * dx + (u.pos.z - s[1]) * dz) / (dx * dx + dz * dz || 1)));
      x = s[0] + dx * k; z = s[1] + dz * k;
    } else { x = t.x; z = t.z; }
  } else if (t.pos) { x = t.pos.x; z = t.pos.z; }
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  out.x = x; out.z = z;
  return true;
}

const LOOK27 = !(typeof location !== 'undefined' && /[?&]k27look=0/.test(location.search));
const ROUT51 = !(typeof location !== 'undefined' && /[?&]r51=0/.test(location.search));
const TURN15 = !(typeof location !== 'undefined' && /[?&]k15turn=0/.test(location.search));
// 回る先までの残りの角（左右・-π〜π）
function turnLeft(u) { let a = u._turnH - u.heading; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
// K1863（12/30）：作った兜の飾りの、頭の横への張り出し（兜の座標・m）。兜ごとに一度だけ量る
const KBFURI = !(typeof location !== 'undefined' && /[?&]kbfuri=0/.test(location.search));
const _kbB = new THREE.Box3(), KB_HIRO = 0.2;
function kbHaba(m) {
  if (m.userData.kbHaba !== undefined) return m.userData.kbHaba;
  let w = 0;
  for (const c of m.children) { const g = c.geometry; if (!g || c.userData.kbTiny) continue; if (!g.boundingBox) g.computeBoundingBox(); _kbB.copy(g.boundingBox).applyMatrix4(c.matrix); w = Math.max(w, -_kbB.min.x, _kbB.max.x); }
  return (m.userData.kbHaba = w);
}
// 見回す：首と頭を、ばねで狙いの向きへ
function lookAround(h, B, dt, engaged, wIdle) {
  const u = h.u;
  // 手取川の敗走では、実際に追手を確かめる拍を首と頭へ渡す。
  // 胸は戦の側で回しているので、ここでは重ねず、無関係な見回しも混ぜない。
  // 逃げるのをやめた後も、肩越しの視線が戻るまでは同じ補間を使う。
  if ((u.fleeing || Math.abs(u.tedoLookAngle || 0) > 0.001) && u.tedoLookYaw !== undefined) {
    rotWorld(B.Neck, _up, u.tedoLookYaw * 0.45);
    rotWorld(B.Head, _up, u.tedoLookYaw * 0.55);
    // 逃げる前の見回しを残さず、正面へ戻ってから次の相手を見る。
    if (h.lk) { h.lk.yaw = h.lk.pitch = h.lk.ty = h.lk.tp = h.lk.hy = h.lk.ny = h.lk.cy = h.lk.by = 0; h.lk.t = 0.3; }
    return;
  }
  const tg = lookTarget(u, _tgt2) ? _tgt2 : null;
  const L = h.lk || (h.lk = { yaw: 0, pitch: 0, ty: 0, tp: 0, t: 1 + h.seed * 4 });
  L.t -= dt;
  if (u.fallenLookLeft > 0 && Number.isFinite(u.fallenLookX) && Number.isFinite(u.fallenLookZ) && !u.fleeing && !u.atk && !u.swing && !(engaged && tg && Math.hypot(tg.x - u.pos.x, tg.z - u.pos.z) < 2.5)) {
    let a = Math.atan2(u.fallenLookX - u.pos.x, u.fallenLookZ - u.pos.z) - u.heading;
    while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
    L.ty = Math.max(-0.9, Math.min(0.9, a)); L.tp = 0.12; L.t = 0;
  } else if (u.evLookLeft > 0 && Number.isFinite(u.evLookX) && Number.isFinite(u.evLookZ) && !u.fleeing && !u.atk && !u.swing && !(engaged && tg && Math.hypot(tg.x - u.pos.x, tg.z - u.pos.z) < 3)) {
    // motion_aaa 26：近くで鳴った鉄砲の方へ振り向く（army_ranged.js fireGun が evLook を置く）。高さは水平のまま
    let a = Math.atan2(u.evLookX - u.pos.x, u.evLookZ - u.pos.z) - u.heading;
    while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
    L.ty = Math.max(-1.1, Math.min(1.1, a)); L.tp = -0.03; L.t = Math.max(L.t, 0.4);
  } else if (engaged && tg) {
    // 敵の方へ（体の向きからのずれ）
    const tx = tg.x - u.pos.x, tz = tg.z - u.pos.z;
    let a = Math.atan2(tx, tz) - u.heading; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
    L.ty = Math.max(-0.9, Math.min(0.9, a));
    const foe = u.swing?.target || u.atk?.target || u.target || u.poseTarget;
    const dy = foe?.pos ? foe.pos.y + (foe.mounted ? RIDE.y : 0) - u.pos.y - (u.mounted ? RIDE.y : 0) : 0;
    L.tp = Math.max(-0.35, Math.min(0.35, -Math.atan2(dy, Math.max(1, Math.hypot(tx, tz)))));
  } else if (TURN15 && !u.isPlayer && !u.mounted && !u.fleeing && !u.atk && !u.swing && !u.hit && !(u.stagger > 0) && Number.isFinite(u._turnH) &&
    Math.abs(turnLeft(u)) > 0.3) {
    // 12/4 youken A7・motion_aaa 13〜15「向きを変える＝身体の動き」クラウドせ：前は体（u.heading）だけが回り、頭も胸も体と一緒に回る
    //   人形の回り方だった。回る先（army_think.js turn の u._turnH）が体の向きから三十度より離れている間は、目（頭）が先に回る先を見て、
    //   首・胸・腰が lookAround の遅れのばねで順に追う（大きな向き替えでは一度まばたく）。体が向き終われば狙いは正面へ戻る。?k15turn=0 で前
    L.ty = Math.max(-0.9, Math.min(0.9, turnLeft(u) * 0.85)); L.tp = 0.04; L.t = Math.max(L.t, 0.6);
  } else if (!u.isPlayer && !u.mounted && !u.fleeing && !u.atk && !u.swing && !u.hit && !(u.stagger > 0) && wIdle > 0.8 && u.idl && u.idl.a) {
    // 軽い兵と同じしぐさを首の骨へ。別々の見回しが重なって打ち消さないように
    L.ty = u.idl.hy; L.tp = u.idl.hp; L.t = 0.5;
  } else if (ROUT51 && u.fleeing && !u.isPlayer && !u.mounted && !u.hit && !u.downed) {
    // 12/4 youken A7・motion_aaa 51 ROUTING「後ろを振り返る」クラウドさ：前は逃げる兵が横の籤の見回し（±0.75）だけで、
    //   追手を一度も確かめずに前だけ見て走っていた。逃げる間は1.2〜2.6秒ごとに肩越しに真後ろ近くまで振り返り（0.45〜0.75秒）、
    //   前へ向き直って走る。振り返る肩は人ごとに始め、多くは前と反対の肩から。?r51=0 で前
    if (L.t <= 0) {
      L.rb = !L.rb;
      if (L.rb) { L.rs = Math.random() < 0.65 ? -(L.rs ?? (h.seed > 0.5 ? -1 : 1)) : (L.rs ?? (h.seed > 0.5 ? 1 : -1)); L.ty = L.rs * (1.35 + h.seed * 0.3); L.tp = 0.06; L.t = 0.45 + Math.random() * 0.3; }
      else { L.ty = 0; L.tp = 0.1; L.t = 1.2 + Math.random() * 1.4; }
    }
  } else if (L.t <= 0) {
    // 時々、横や後ろの様子を見る。隊の崩れかけは落ち着きなく
    const nerv = (u.group && u.group.morale < 40 ? 2 : 1) * (0.7 + ((h.seed * 29.1) % 1) * 0.7);
    L.t = (1.5 + Math.random() * 4) / nerv;
    L.ty = Math.random() < 0.45 ? 0 : (Math.random() - 0.5) * 1.5 * Math.min(1, wIdle + 0.3);
    L.tp = (Math.random() - 0.6) * 0.25;
  }
  // K1863：横へ大きく張り出す飾り（大水牛・一の谷など）は、左へ大きく向く時と仰ぐ時だけ、角の先が立てた自分の槍を通っていた
  //   （向きを決めて測った：左 0.6 以上か、仰いで左を向くと当たる。水平で 0.45 までなら 0。0.4 で止めると、息の揺れでまだ擦ったので 0.25）。本人だけ、狙いをその手前で止める。?kbfuri=0 で前
  if (KBFURI && u.isPlayer && u.look?.myKb && h.parts?.kabuto && kbHaba(h.parts.kabuto) > KB_HIRO) { L.ty = Math.max(-0.6, Math.min(0.25, L.ty)); L.tp = Math.max(0, L.tp); }
  const k = Math.min(1, dt * 3.5);
  // 12/4 youken A7・motion_aaa 27「目→首→胸→身体の順に追従」クラウドわ：前は首・頭・胸が同じばね（L.yaw）で同時に回り、
  //   頭だけが向く間も胸が同じ速さで付いてくる人形の回り方だった。頭は速く（目の役）、首・胸・腰の順に遅れて追う。
  //   大きく向きを変える時は一度まばたきする（人は大きな目移りでまばたく）。?k27look=0 で前
  if (LOOK27) {
    const big = Math.abs(L.ty - (L.ly ?? L.ty)) > 0.5; L.ly = L.ty;
    if (big && h.blP == null && !reduceMotion()) h.blP = 0;
    const kh = Math.min(1, dt * 9), kn = Math.min(1, dt * 5), kc = Math.min(1, dt * 2.4), kb = Math.min(1, dt * 1.4);
    L.hy = (L.hy || 0) + (L.ty - (L.hy || 0)) * kh;
    L.ny = (L.ny || 0) + (L.ty - (L.ny || 0)) * kn;
    L.cy = (L.cy || 0) + (L.ty - (L.cy || 0)) * kc;
    L.by = (L.by || 0) + (L.ty - (L.by || 0)) * kb;
    L.yaw = L.ny; L.pitch += (L.tp - L.pitch) * Math.min(1, dt * 6);
    if (Math.abs(L.hy) + Math.abs(L.ny) + Math.abs(L.cy) + Math.abs(L.pitch) < 0.01) return;
    rotWorld(B.Spine2, _up, L.cy * 0.15);
    if (Math.abs(L.by) > 0.45) { const ex = (Math.abs(L.by) - 0.45) * Math.sign(L.by); rotWorld(B.Spine1, _up, ex * 0.3); rotWorld(B.Spine, _up, ex * 0.15); }
    rotWorld(B.Neck, _up, L.ny * 0.35);
    // 頭は首の遅れを埋める分だけ先に回る（行き着く角は前と同じ 0.35＋0.45）
    rotWorld(B.Head, _up, L.ny * 0.45 + (L.hy - L.ny) * 0.8);
    rotWorld(B.Head, _right, L.pitch);
    return;
  }
  L.yaw += (L.ty - L.yaw) * k; L.pitch += (L.tp - L.pitch) * k;
  if (Math.abs(L.yaw) + Math.abs(L.pitch) < 0.01) return;
  rotWorld(B.Spine2, _up, L.yaw * 0.15);
  // 大きく振り返る時は、胸と腰もついて回る（首だけが回る人形にしない）
  if (Math.abs(L.yaw) > 0.45) { const ex = (Math.abs(L.yaw) - 0.45) * Math.sign(L.yaw); rotWorld(B.Spine1, _up, ex * 0.3); rotWorld(B.Spine, _up, ex * 0.15); }
  rotWorld(B.Neck, _up, L.yaw * 0.35);
  rotWorld(B.Head, _up, L.yaw * 0.45);
  rotWorld(B.Head, _right, L.pitch);
}

// 11/20 K443（kaito「座り方がまだおかしい」茶会・能・控え）：座った人（u.jinchu で standing でない）の脚と手を、角度の足し算でなく
//   地面からの高さで置く。前は角度だけ足して、膝が床から 0.15〜0.2m 浮き、足首が尻の真下で宙に、手は腰の後ろへ垂れていた。
//   正座：股の付け根を床から 0.28m、膝を床に着け（0.07m）、脛を床に寝かせて足の甲を床に、踵の上に尻。手は腿の上。
//   胡坐（u.jinchu.agura。上様）：尻を床に（股 0.15m）、膝を外へ開いて低く、足首を反対の膝の下へ組む。手は膝の上。
//   骨の長さは毎回その人の骨から測る（人ごとの背丈の違いでも膝が床に着く）
const _sf = new THREE.Vector3(), _sl = new THREE.Vector3(), _sa = new THREE.Vector3(), _sb = new THREE.Vector3(), _sk = new THREE.Vector3(), _st = new THREE.Vector3(), _sc = new THREE.Vector3();
const K413 = !(typeof location !== 'undefined' && /[?&]k413=0(&|$)/.test(location.search)), _k413y = new THREE.Vector3(0, 1, 0);
// 12/24 直し2：?try=1 の時だけ効かせる（globalThis.__k71off('k413')）
let k413v; const k413On = () => (k413v ??= typeof location !== 'undefined' && /[?&]k413=1(&|$)/.test(location.search) || K413 && !(globalThis.__k71off?.('k413') ?? true));   // 1/02 雲O3：この直しだけを ?k413=1 で見られるように（既定は切のまま）
function sitWeight(u) {
  const j = u.jinchu;
  if (!j || j.standing || !(j.seiza || j.agura) || !u.alive || u.mounted) return 0;   // 座の印が正座・胡坐の人だけ（陣中の片膝はそのまま）
  const s = u.idl ? u.idl.sit : 1;
  return s > 0.02 ? Math.min(1, s) : 0;
}
// 12/27 K413（?sit1227=1）：床几に腰掛ける人。腰（両の股の付け根の真ん中）を床几の座面の上（革の沈みと草摺の厚みで座面＋0.06m）へ、
//   足首を地面へ（二つの骨の IK・膝は前へ、少し外へ開く）、足の甲を地へ寝かせる。脚の形と揺れは録った腰掛け（sitStool）のまま
const _st2 = new THREE.Vector3(), _sp2 = new THREE.Vector3();
function stoolLegs(h, B, s) {
  const u = h.u, seat = h.stool, par = h.model.parent;
  if (!seat || !B.LeftUpLeg || !B.RightUpLeg || !B.LeftFoot || !B.RightFoot || !par) return false;
  h.root.getWorldScale(_pfp);
  const sc = Math.max(0.01, _pfp.y);
  B.LeftUpLeg.getWorldPosition(_sa); B.RightUpLeg.getWorldPosition(_sb);
  _sc.copy(_sa).add(_sb).multiplyScalar(0.5);
  _sf.set(Math.sin(u.heading), 0, Math.cos(u.heading));
  // 腰の狙い：座面の真ん中から少し後ろ（腿の裏が座面に乗る）
  _st2.set(seat.x, seat.y + 0.56 * sc, seat.z).addScaledVector(_sf, -0.04 * sc);
  _st2.lerp(_sc, 1 - s);
  par.updateWorldMatrix(true, false);
  _sp2.copy(_st2); par.worldToLocal(_sp2); _sk.copy(_sc); par.worldToLocal(_sk);
  h.model.position.add(_sp2.sub(_sk));
  h.noSink = 0;
  const gy = seat.y, R = SRC.rest;
  B.LeftUpLeg.getWorldPosition(_sa); B.RightUpLeg.getWorldPosition(_sb); _sc.copy(_sa).add(_sb).multiplyScalar(0.5);
  for (const sd of ['Left', 'Right']) {
    const up = B[sd + 'UpLeg'], kn = B[sd + 'Leg'], ft = B[sd + 'Foot'], toe = B[sd + 'ToeBase'];
    up.getWorldPosition(_sa); ft.getWorldPosition(_sb);
    _sl.copy(_sa).sub(_sc); _sl.y = 0; if (_sl.lengthSq() < 1e-6) continue; _sl.normalize();
    // 足首：録った前後の置き場のまま、少し外へ（膝を開く床几の座り）・高さは地面＋足首の高さ
    _st.copy(_sb).addScaledVector(_sl, 0.06 * sc);
    _st.y = Math.max(gy, groundAt(WORLD, _st.x, _st.z, gy)) + (R && R[sd + 'Foot'] ? R[sd + 'Foot'].y * 0.8 : 0.08) * sc;
    _st.lerp(_sb, 1 - s);
    _pole.copy(_sf).addScaledVector(_sl, 0.45).normalize(); _pole.y = 0.15;
    ik2(up, kn, ft, _st, _pole);
    if (toe) {
      ft.getWorldPosition(_sb); toe.getWorldPosition(_sk);
      const L = _sb.distanceTo(_sk);
      _st.copy(_sb).addScaledVector(_sf, L * 0.95).addScaledVector(_sl, L * 0.15); _st.y = Math.max(gy, groundAt(WORLD, _st.x, _st.z, gy)) + 0.03 * sc;
      _st.lerp(_sk, 1 - s);
      aimBone(ft, _sk, _st);
    }
  }
  return true;
}
// 12/28 クラウド F92（K1226r・?f92hiza=1・既定は切）：膝つき（鉄砲の膝台・槍衾・弓の片膝）の脚を地に置く。
//   前は lowerBody が土台の脚の形（待ちの録り＋鉄砲の録り）の上へ決まった角度を足し、腰を決まった深さだけ落としていたので、土台の形や坂で着く膝が地から 25〜34cm 浮き、
//   足が地より下がった分を noSink が体ごと 31〜42cm 持ち上げて宙で屈み、背が後ろへ 15〜30 度反った（設楽原 60 秒）。座り（sitLegs）と同じ置き方で、土台の形に依らず置く：
//   着く膝（鉄砲・槍は右、ほかは左）を地面＋7cm・脛を後ろへ寝かせ、立てる足を前の地面へ（二つの骨の IK・膝は前へ）、腰はその上。背が後ろへ反っていれば腰から起こす
function kneelLegs(h, B, wIdle) {
  const u = h.u, I = u.idl, j = u.jinchu;
  if (!F92HIZA || !I || !(I.sit > 0.01) || !(wIdle > 0.2) || !u.alive || u.mounted || j && (j.seiza || j.agura) || h.stool) return false;
  if (!B.LeftUpLeg || !B.RightUpLeg || !B.LeftLeg || !B.RightLeg || !B.LeftFoot || !B.RightFoot || !h.model.parent || !WORLD) return false;
  const s = Math.min(1, I.sit), w = u.wpnKind || u.lookWeapon, rear = w === 'gun' || w === 'spear' ? 'Right' : 'Left', front = rear === 'Right' ? 'Left' : 'Right';
  h.root.getWorldScale(_pfp);
  const sc = Math.max(0.01, _pfp.y), gy0 = u.pos.y, G = (v) => groundAt(WORLD, v.x, v.z, gy0);
  _sf.set(Math.sin(u.heading), 0, Math.cos(u.heading));
  B.LeftUpLeg.getWorldPosition(_sa); B.RightUpLeg.getWorldPosition(_sb);
  _sc.copy(_sa).add(_sb).multiplyScalar(0.5);
  // 腰の高さ：着く膝の真上より少し前（腿が後ろへ 15 度ほど傾く）
  const ru = B[rear + 'UpLeg'], rk = B[rear + 'Leg'], rf = B[rear + 'Foot'];
  ru.getWorldPosition(_sa); rk.getWorldPosition(_sk); rf.getWorldPosition(_sb);
  const a = _sa.distanceTo(_sk), b = _sk.distanceTo(_sb);
  const hipY = G(_sc) + 0.07 * sc + a * 0.96;
  h.model.position.y += (hipY - _sc.y) * s / sc;
  h.noSink = 0;
  const dy = (hipY - _sc.y) * s; _sa.y += dy; _sk.y += dy; _sb.y += dy; _sc.y += dy;
  // 着く脚：膝を腰の少し後ろの地面へ、脛を真後ろへ寝かせる（足首は地面＋8cm）
  _sl.copy(_sa).sub(_sc); _sl.y = 0; if (_sl.lengthSq() > 1e-6) _sl.normalize();
  _st.copy(_sa).addScaledVector(_sf, -0.1 * sc); _st.y = G(_st) + 0.07 * sc;
  _st.sub(_sa).setLength(a).add(_sa); _st.lerp(_sk, 1 - s);
  aimBone(ru, _sk, _st);
  rk.getWorldPosition(_sk); rf.getWorldPosition(_sb);
  _st.copy(_sk).addScaledVector(_sf, -b); _st.y = G(_st) + 0.08 * sc; _st.sub(_sk).setLength(b).add(_sk); _st.lerp(_sb, 1 - s);
  aimBone(rk, _sb, _st);
  const rt = B[rear + 'ToeBase'];
  if (rt) { rf.getWorldPosition(_sb); rt.getWorldPosition(_sk); const L = _sb.distanceTo(_sk); _st.copy(_sb).addScaledVector(_sf, -L * 0.5); _st.y = _sb.y - L * 0.85; _st.lerp(_sk, 1 - s); aimBone(rf, _sk, _st); }   // 爪先を立てる
  // 立てる脚：足首を腰の前の地面へ（少し外へ）、膝は前・上へ
  const fu = B[front + 'UpLeg'], fk = B[front + 'Leg'], ff = B[front + 'Foot'], ft = B[front + 'ToeBase'], R = SRC.rest;
  fu.getWorldPosition(_sa); ff.getWorldPosition(_sb);
  _sl.copy(_sa).sub(_sc); _sl.y = 0; if (_sl.lengthSq() > 1e-6) _sl.normalize();
  _st.copy(_sa).addScaledVector(_sf, 0.36 * sc).addScaledVector(_sl, 0.05 * sc);
  _st.y = G(_st) + (R && R[front + 'Foot'] ? R[front + 'Foot'].y * 0.85 : 0.09) * sc;
  _st.lerp(_sb, 1 - s);
  _pole.copy(_sf).addScaledVector(_sl, 0.25); _pole.y = 0.9; _pole.normalize();
  ik2(fu, fk, ff, _st, _pole);
  if (ft) { ff.getWorldPosition(_sb); ft.getWorldPosition(_sk); const L = _sb.distanceTo(_sk); _st.copy(_sb).addScaledVector(_sf, L * 0.96).addScaledVector(_sl, L * 0.12); _st.y = G(_st) + 0.03 * sc; _st.lerp(_sk, 1 - s); aimBone(ff, _sk, _st); }
  // 背：K697 の体は兵の根元が鏡（行列式が負）で、_right は体の左を指す＝「_right まわりに＋で前へ屈む」つもりの回しが全部 後ろへ反る
  //   （lowerBody の膝つきの「胸を前へ 0.6」が後ろへ 34 度・狙う首の「顔を下げる」が空を向く＝K1226r の首）。向き（heading）から作った本当の右の軸で、
  //   腰→首の線を決めた前かがみ（込め・待ち 0.3・狙う 0.1 rad）へ合わせ直す
  if (B.Hips && B.Neck && B.Spine) {
    B.Hips.getWorldPosition(_sa); B.Neck.getWorldPosition(_sb); _sb.sub(_sa);
    const fwdLean = Math.atan2(_sb.x * _sf.x + _sb.z * _sf.z, _sb.y), gp = u.gunPh, aim = w === 'gun' && (gp === 'aim' || gp === 'kiri' || gp === 'fire') || w === 'bow';
    const want = aim ? 0.1 : w === 'gun' ? 0.3 : 0.14, d = Math.max(-0.9, Math.min(0.9, want - fwdLean)) * s;
    if (Math.abs(d) > 0.01) rotWorld(B.Spine, _sl.set(_sf.z, 0, -_sf.x), d);
  }
  return true;
}
function sitLegs(h, B) {
  const u = h.u, s = sitWeight(u);
  if (!s && u.jinchu && !u.jinchu.standing) { const w = stoolWeight(h, u); if (w) return stoolLegs(h, B, w); }
  if (!s || !B.LeftUpLeg || !B.LeftLeg || !B.LeftFoot || !B.RightFoot || !h.model.parent) return false;
  const agura = !!u.jinchu.agura, gy = u.pos.y;
  h.root.getWorldScale(_pfp);
  const scaleY = Math.max(0.01, _pfp.y);
  // 腰の高さ：両の股の付け根の高さをそろえて置く
  B.LeftUpLeg.getWorldPosition(_sa); B.RightUpLeg.getWorldPosition(_sb);
  // 12/23 K413（kaito「座り方と待ち方が変」・12/12 目見「脚が前に投げ出され正座にも胡坐にも見えない」）：立ち待ちの動きは腰が向きから 45° ほど回っている。
  //   膝は向きの前へ置くので、腰と膝がねじれ、胡坐は片膝が前・片膝が真横、正座は胴だけ横を向いた。座る間は腰の骨を向きへ回し戻してから脚を置く。?k413=0 で前
  if (k413On() && B.Hips) {
    const ax = _sa.x - _sb.x, az = _sa.z - _sb.z, dx = Math.cos(u.heading), dz = -Math.sin(u.heading);
    const th = Math.atan2(az * dx - ax * dz, ax * dx + az * dz);
    if (Math.abs(th) > 0.02) { rotWorld(B.Hips, _k413y, th * s); B.LeftUpLeg.getWorldPosition(_sa); B.RightUpLeg.getWorldPosition(_sb); }
  }
  const hipY = gy + (agura ? 0.15 : 0.28) * scaleY;
  h.model.position.y += (hipY - (_sa.y + _sb.y) / 2) * s / scaleY;
  h.noSink = 0;
  _sf.set(Math.sin(u.heading), 0, Math.cos(u.heading));
  _sc.copy(_sa).add(_sb).multiplyScalar(0.5);
  for (const sd of ['Left', 'Right']) {
    const up = B[sd + 'UpLeg'], kn = B[sd + 'Leg'], ft = B[sd + 'Foot'], toe = B[sd + 'ToeBase'];
    up.getWorldPosition(_sa); kn.getWorldPosition(_sk); ft.getWorldPosition(_sb);
    const a = _sa.distanceTo(_sk), b = _sk.distanceTo(_sb);
    // 外向き（体の中から股の付け根へ）
    _sl.copy(_sa).sub(_sc); _sl.y = 0; if (_sl.lengthSq() < 1e-6) continue; _sl.normalize();
    if (!agura) {
      // 膝は床に着く高さ（膝の太さと袴の分）で、腿の長さだけ前。少し内へ寄せて両膝の間を拳一つ
      const ky = gy + 0.075 * scaleY, dy = Math.max(0, _sa.y - ky), fw = Math.sqrt(Math.max(0, a * a - dy * dy));
      _st.copy(_sa).addScaledVector(_sf, fw).addScaledVector(_sl, -0.02 * scaleY); _st.y = ky;
    } else {
      // 膝は外へ開き、少し前・低く（床から 0.13m）
      const ky = gy + 0.13 * scaleY, dy = Math.max(0, _sa.y - ky), hz = Math.sqrt(Math.max(0, a * a - dy * dy));
      _st.copy(_sa).addScaledVector(_sl, hz * 0.72).addScaledVector(_sf, hz * 0.69); _st.y = ky;
    }
    _st.lerp(_sk, 1 - s);
    aimBone(up, _sk, _st);
    kn.getWorldPosition(_sk); ft.getWorldPosition(_sb);
    if (!agura) {
      // 脛は床に寝かせて真後ろへ（足首は床から 0.08m）
      _st.copy(_sk).addScaledVector(_sf, -b); _st.y = gy + 0.08 * scaleY;
    } else {
      // 足首は体の前を横切って反対の膝の下へ（左を前・右を奥にして脛が重ならない）
      _st.copy(_sc).addScaledVector(_sl, -0.16 * scaleY).addScaledVector(_sf, (sd === 'Left' ? 0.24 : 0.16) * scaleY); _st.y = gy + (sd === 'Left' ? 0.09 : 0.06) * scaleY;
      _st.sub(_sk).setLength(b).add(_sk);
    }
    _st.lerp(_sb, 1 - s);
    aimBone(kn, _sb, _st);
    if (toe) {
      // 足の甲を床へ：正座は爪先を真後ろへ寝かせ、胡坐は脛の向きのまま横へ
      ft.getWorldPosition(_sb); toe.getWorldPosition(_sk);
      const L = _sb.distanceTo(_sk);
      if (!agura) _st.copy(_sb).addScaledVector(_sf, -L);
      else { _st.copy(_sb).sub(B[sd + 'Leg'].getWorldPosition(_sa)); _st.y = 0; _st.setLength(L).add(_sb); }
      _st.y = gy + 0.035 * scaleY;
      _st.lerp(_sk, 1 - s);
      aimBone(ft, _sk, _st);
    }
  }
  // 背は立てたまま、胸を少しだけ前へ預ける（手が腿に届く。胡坐は少し深く）
  rotWorld(B.Spine1, _right, (agura ? 0.16 : 0.12) * s); rotWorld(B.Spine2, _right, (agura ? 0.06 : 0.04) * s);
  // K413：腰を回し戻すと、立ち待ちの動きが腰と逆へひねっていた胴が残る（肩が 27° 横を向く）。肩の線も向きへ戻す
  if (k413On() && B.LeftArm && B.RightArm && (B.Spine || B.Spine1)) {
    B.LeftArm.getWorldPosition(_sa); B.RightArm.getWorldPosition(_sb);
    const ax = _sa.x - _sb.x, az = _sa.z - _sb.z, dx = Math.cos(u.heading), dz = -Math.sin(u.heading);
    const th = Math.atan2(az * dx - ax * dz, ax * dx + az * dz);
    if (Math.abs(th) > 0.02) rotWorld(B.Spine || B.Spine1, _k413y, th * s);
  }
  return true;
}
// 1/02 O2（自動の目 本能寺「袴の袋」の追い）：袴を着た人の手は、腿の骨から 0.1m の決め打ちでは袴の中に沈む（手の点の 52〜87%・深さ 12〜13cm）。袴の上の高さへ上げ、指先の下げを緩める。具足の人は前のまま。?k0102te=1 で入・既定は切
const K0102TE = typeof location !== 'undefined' && /[?&]k0102te=1(&|$)/.test(location.search);
// 座った人の手：正座は両手を腿の上（膝寄り）に、胡坐は膝の上に置く。肘は少し外・後ろへ
function sitHands(h, B) {
  const u = h.u, s = sitWeight(u);
  if (!s || !B.LeftArm || !B.LeftForeArm || !B.LeftHand) return;
  const agura = !!u.jinchu.agura, te = K0102TE && h.k697z;
  h.root.getWorldScale(_pfp);
  const sc = Math.max(0.01, _pfp.y);
  _sf.set(Math.sin(u.heading), 0, Math.cos(u.heading));
  B.LeftUpLeg.getWorldPosition(_sa); B.RightUpLeg.getWorldPosition(_sb); _sc.copy(_sa).add(_sb).multiplyScalar(0.5);
  for (const sd of ['Left', 'Right']) {
    const ar = B[sd + 'Arm'], fa = B[sd + 'ForeArm'], hd = B[sd + 'Hand'], mid = B[sd + 'HandMiddle1'];
    B[sd + 'UpLeg'].getWorldPosition(_sa); B[sd + 'Leg'].getWorldPosition(_sk);
    _sl.copy(_sa).sub(_sc); _sl.y = 0; if (_sl.lengthSq() < 1e-6) continue; _sl.normalize();
    // 腿の上（付け根から膝へ四割、胡坐は八割）に、腿と袴の厚みだけ上げる（この体は腕が短く、背を立てたまま届くのは腿の半ばの手前まで）
    _st.copy(_sa).lerp(_sk, agura ? 0.8 : 0.42); _st.y += (te ? (agura ? 0.15 : 0.18) : 0.1) * sc;
    hd.getWorldPosition(_sb); _st.lerp(_sb, 1 - s);
    _pole.copy(_sl).addScaledVector(_sf, -0.6); _pole.y = -0.3; _pole.normalize();
    ik2(ar, fa, hd, _st, _pole);
    if (mid) {
      // 掌を伏せ、指先を膝の方へ
      hd.getWorldPosition(_sb); mid.getWorldPosition(_sk);
      const L = _sb.distanceTo(_sk);
      _st.copy(_sb).addScaledVector(_sf, L * 0.9).addScaledVector(_sl, -L * 0.15); _st.y = _sb.y - L * (te ? 0.12 : 0.35);
      _st.lerp(_sk, 1 - s);
      aimBone(hd, _sk, _st);
    }
  }
}

export { sitWeight, kneelLegs, sitLegs, sitHands, SAIHAI, cmdOff, cmdPose, groundLimbs, hitReact, deathBody, idleLife, lowerBody, plantFeet, footPlant, noSink, gaitWeight, vitals, faceExpr, lookAround };
