// 人の処理：腕と武器。外部向けの入口は humans.js。
import { flag1227 } from './motion1227.js';   // 12/28 動きの旗は束の一か所（BUNDLE）を読む
import { F63ONCE, ONCE } from './mat_mul.js';   // 12/25 F63 ?f63once
import * as THREE from 'three';
const K1305A = typeof location === 'undefined' || !/[?&]k1305=0\b/.test(location.search);   // K1293・K1305：遠い人も狙う間は頬付け
import { _tgt, _tgt2, ik2, _pole, _right, _up, _dir, _fwd, rotWorld, clamp01, aimBone } from './humans_pose.js';
import { bowHold, gripHand, fpReach, fpLift, handFrame, _ggw, TEKUBI0, TK_MAGEC } from './humans_grip.js';
import { WORLD, ARMY } from './humans_context.js';
import { SRC, v3 } from './humans_shared.js';
import { WIND_STATE } from './world.js';
import { RIDE } from './units.js';


// 腕：右手は武器の握り、左手は柄の先。鉄砲の込め直し（槊杖で突き固める）、弓を引く、槍を持ち替える
const MZAN = typeof location === 'undefined' || !/[?&]mzan=0/.test(location.search);
const REACH_ALL = typeof location === 'undefined' || !/[?&]reachall=0/.test(location.search);
const MOUNT_GRIP = typeof location === 'undefined' || !/[?&]mountgrip=0/.test(location.search);
const F44BOW_Q = typeof location !== 'undefined' && /[?&]f44bow=1\b/.test(location.search); const F44BOW = () => F44BOW_Q || !!(globalThis.__apx && globalThis.__apx.f44bow);   // 12/24 F72：実行時の口（globalThis.__apx.f44bow）も URL と OR（同じコマの切／入の道具が切り替える・既定の動きは不変）
const GUN_PRIME = typeof location === 'undefined' || !/[?&]gunprime=0/.test(location.search);
const GUN_GROUND = new Set(['lower', 'powder', 'ball', 'ram']);
const K742LH = typeof location === 'undefined' || !/[?&]k742lh=0(&|$)/.test(location.search);   // 12/05 クラウドせ K742：下げた刀の左手が胴に埋まる直し（?k742lh=0 で前）
const WALK1227 = flag1227('walk1227');   // 12/27 歩き方（docs/specs/walk_mocap_1227.md）
const K0102YL = typeof location === 'undefined' || !/[?&]k0102yl=0(&|$)/.test(location.search);   // RS0102-08：止まって待つ立て槍の左手を柄へ（?k0102yl=0 で前）
const KATA1228L = typeof location === 'undefined' || !/[?&]k1228kata=0(&|$)/.test(location.search);
const KG1225 = typeof location === 'undefined' || !/[?&]k1225kg=0(&|$)/.test(location.search);   // 12/25 K1225KG：打ち合う打刀を両手で握る（?k1225kg=0 で前）
const MOUNT_REACH = typeof location === 'undefined' || !/[?&]mountreach=0/.test(location.search);
const F08YARI = typeof location !== 'undefined' && /[?&]f08yari=1(&|$)/.test(location.search);   // 12/19 F08：込め直しの筒の届かない分を筒ごと寄せる（下の GUN_REACH の続き・既定は切）
const K0102KM = typeof location === 'undefined' || !/[?&]k0102km=0(&|$)/.test(location.search);   // RS0102-09 込め直しの左手を届く所へ
const GUN_REACH = typeof location === 'undefined' || !/[?&]gunreach=0/.test(location.search);
// 12/16 武器を使う体の動き（docs/specs/weapon_motion_1216.md）：鉄砲の頬付け・弓の会の頬付けと胴造り。?wm1216=0 で前
const WM1216 = typeof location === 'undefined' || !/[?&]wm1216=0(&|$)/.test(location.search);
// 12/30 kamae（kaito「弓の構え方（足とか体含めて）、鉄砲の構え方、ちゃんとなってる？」・docs/specs/kamae_1230.md）：射法八節の足踏み・砲術の半身は、足と腰から的へ横に立つ。
//   前は腰と足が的へ正対のまま（腰の向き 弓 −2°・鉄砲 5°）、胸だけを 70°・41° ひねっていた。同じ回しの合計のまま、大半を腰（脚ごと）へ移し、背は残りだけ。?kamae1230=1 の時だけ
const KAMAE1230 = typeof location !== 'undefined' && /[?&]kamae1230=1(&|$)/.test(location.search);
// K831（12/08 クラウド）：担いで駆ける槍の腕（右手は柄の握り・左手は柄へ添える）は、二関節の合わせ（ik2）が録った走りの腕振りの向きから
//   一番短い回しで肘を狙うので、腕振りが狙いと逆を向くコマで上腕の捻りが裏返り、駆ける間 8 コマごとに上腕・前腕が 0.8〜1.1 rad 飛んでいた
//   （_k831_probe の本人の記録：4.7m/秒で周期的に飛び、3.6m/秒では飛ばない。走り→歩きの飛びもここから）。合わせる前に、腕の骨を待ちの録った形
//   （下ろした腕・毎コマ同じ）へ駆けの重さだけ寄せてから合わせる（捻りの元が毎コマ同じになる）。届く先・肘の向き・兵の数・画質は変えない。?k831a=0 で前
const K831A = typeof location === 'undefined' || !/[?&]k831a=0(&|$)/.test(location.search);
let armRef = null;
function k831ArmRef() {
  if (armRef !== null) return armRef;
  const c = SRC && SRC.anims && SRC.anims.idle; if (!c) return null;
  const R = {};
  for (const nm of ['LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm']) {
    const t = c.tracks.find((k) => k.name.endsWith(nm + '.quaternion') && !k.name.endsWith('Up' + nm + '.quaternion'));
    if (!t) { armRef = false; return armRef; }
    R[nm] = new THREE.Quaternion(t.values[0], t.values[1], t.values[2], t.values[3]);
  }
  return (armRef = R);
}
function k831Arm(B, sd, k) {
  if (!K831A || k <= 0.01) return;
  const R = k831ArmRef(); if (!R) return;
  const U = B[sd + 'Arm'], F = B[sd + 'ForeArm']; if (!U || !F) return;
  U.quaternion.slerp(R[sd + 'Arm'], k); U.updateMatrix(); F.quaternion.slerp(R[sd + 'ForeArm'], k); F.updateMatrix();
}
const RIGHT_POLE = new THREE.Vector3();
const LEFT_POLE = new THREE.Vector3();
const spearShoulder = new THREE.Vector3();
const spearElbow = new THREE.Vector3();
const spearWrist = new THREE.Vector3();
const spearGrip = new THREE.Vector3();
const _headP = new THREE.Vector3();
function armsPose(h, B, dt, time, w) {
  // K1293・K1305（kaito 12/21「銃で撃つときの体勢がおかしい」）：携帯で二十八m（HUM.lite）より先の人（h.far）は頬付け（cheekLock）と左手の置き直しを省いていたので、
  //   狙う・放つ間の鉄砲（弓の引き分け・会）が顔の前に浮き、両腕を前へ伸ばした開いた手のまま構えていた（設楽原 ?gunpose=aim の十五m で撮った）。
  //   狙う間だけは遠い人も頬付けと左手を合わせる（狙う間の人だけ・?k1305=0 で前）
  const aimFar = K1305A && h.far && h.u && h.u.alive && !h.u.mounted && (w === 'gun' ? h.u.gunPh === 'aim' || h.u.gunPh === 'fire' || h.u.gunPh === 'kiri' : w === 'bow' && (h.u.bowPh === 'draw' || h.u.bowPh === 'kai'));
  const u = h.u;
  const hd = u.hand;
  const closeSpear = w === 'spear' && !u.mounted && (u.isPlayer || h.near || u.focusD <= 15);
  if (u.ramGrip) {
    // 丸太の両手の支えは世界の位置で受け、兵の向きや坂でも木から手が離れない。
    _tgt.copy(u.ramGrip.right); _tgt2.copy(u.ramGrip.left);
    ik2(B.RightArm, B.RightForeArm, B.RightHand, _tgt, _pole.copy(_right).addScaledVector(_up, -1));
    ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt2, _pole.copy(_right).negate().addScaledVector(_up, -1));
    return;
  }
  // 弓：units.js が弓の手と右手の置き所（u.bowR）を動かす時はそれに従う。なければ、引く間は弓を顔の前へ上げる
  const own = u.bowPh !== undefined || u.gunPh !== undefined;
  if (w === 'bow' && !u.mounted && !own) bowHold(h, dt);
  // 12/04 F11（1.11「槍・刀が手から浮く」馬上）：馬上の骨入りの人は本編の形より肩が 0.18m 低い。前は腕の届け先だけを 0.18m 下げていたので、
  //   槍・刀は拳の 0.14〜0.18m 上に浮いていた。得物の束の方を 0.18m 下げて拳の中へ入れる（一人称の本人は gripPose が下げる・弓は前のまま）。
  //   束の位置（units.js が少しずつ動かす値）は書き換えず、行列だけを下げる（位置を書き換えると下げが毎コマ積み重なった）。?mountgrip=0 で前
  // 12/11 F44（1.11 槍の浮きの残り・?f44bow=1 の時だけ。既定は切＝前と同じ）：馬上の弓の休めの姿も、弓の束を 0.18m 下げて左の拳へ入れる。
  //   番える間・残心の戻りは下げを滑らかに抜き差しする（引き・放ちの姿は前のまま＝下げ 0）。docs/status/f44_yari_1211.md
  let bowLow = 0;
  if (F44BOW() && MOUNT_GRIP && u.mounted && w === 'bow' && !u.isPlayer && u.alive && !u.dying) {
    const a = u.atk && u.atk.bow ? u.atk : null;
    if (a) { const e = a.dur - a.t; bowLow = e < 0.8 ? 1 - Math.min(1, e / 0.8 * 1.5) : 0; }
    else if (u.relT > 0) bowLow = Math.max(0, (1 - u.relT / 0.55) - 0.5) * 2;
    else bowLow = u.cheer > 0 ? 0 : 1;
  }
  const mLow = MOUNT_GRIP && u.mounted && (w !== 'bow' || bowLow > 0) && !(u.isPlayer && (u.fpk || 0) > 0.01);
  if (mLow) {
    hd.matrixAutoUpdate = false; hd.updateMatrix(); hd.matrix.elements[13] -= w === 'bow' ? 0.18 * bowLow : 0.18; hd.matrixWorldNeedsUpdate = true; h.mtMat = true;
    // 馬上の刀の振り・止まりで握りが右腕の届く先に出る一コマ（0.15〜0.18m）：行列の中で、届く所まで肩へ寄せる（?mountreach=0 で前）
    if (MOUNT_REACH && w !== 'bow' && hd.parent && u.alive && !u.dying) {
      hd.updateWorldMatrix(true, false);
      B.RightArm.getWorldPosition(spearShoulder); B.RightForeArm.getWorldPosition(spearElbow); B.RightHand.getWorldPosition(spearWrist);
      const reach = (spearShoulder.distanceTo(spearElbow) + spearElbow.distanceTo(spearWrist)) * 0.98;
      spearGrip.setFromMatrixPosition(hd.matrixWorld).sub(spearShoulder);
      if (reach > 0 && spearGrip.lengthSq() > reach * reach) {
        spearGrip.setLength(reach).add(spearShoulder); hd.parent.worldToLocal(spearGrip);
        const me = hd.matrix.elements; me[12] = spearGrip.x; me[13] = spearGrip.y; me[14] = spearGrip.z; hd.matrixWorldNeedsUpdate = true;
      }
    }
  }
  else if (h.mtMat) { hd.matrixAutoUpdate = true; h.mtMat = false; }
  hd.updateWorldMatrix(true, false);
  // 身の回りの槍は、頭越しの構えでも握りを右腕の届く所へ収める。
  // 手だけを槍へ伸ばし切らず、槍ごと寄せてから両腕を合わせる。得物の当たりは変えない。
  if ((closeSpear || WORLD?.def.reachableSpearGrip && w === 'spear' && !u.isPlayer && !u.mounted) &&
      u.alive && !u.dying && !u.downed && !h.far && (closeSpear || u.camD < 18)) {
    B.RightArm.getWorldPosition(spearShoulder);
    B.RightForeArm.getWorldPosition(spearElbow);
    B.RightHand.getWorldPosition(spearWrist);
    const reach = (spearShoulder.distanceTo(spearElbow) + spearElbow.distanceTo(spearWrist)) * 0.9;
    spearGrip.setFromMatrixPosition(hd.matrixWorld).sub(spearShoulder);
    if (reach > 0 && spearGrip.lengthSq() > reach * reach) {
      spearGrip.setLength(reach).add(spearShoulder);
      hd.parent.worldToLocal(spearGrip); hd.position.copy(spearGrip);
      hd.updateWorldMatrix(false, false);
    }
  }
  // 12/04 F11（1.11「刀・鉄砲が手から浮く」）：ほかの得物・遠い槍も、握りが右腕の届く所より先にある時（踏み込んだ振り・低い下段・座りから立つ途中）は、
  //   得物の束を肩の方へ届く所まで寄せてから腕を合わせる（手が届かず得物だけ先に浮かない）。地面へ下ろした込め直しの鉄砲は下で筒の上へ手をずらす。当たりは変えない。?reachall=0 で前
  else if (REACH_ALL && !u.mounted && !u.isPlayer && w !== 'bow' && !(w === 'gun' && u.lh && (!GUN_PRIME || GUN_GROUND.has(u.gunPh))) && u.alive && !u.dying && hd.parent) {
    B.RightArm.getWorldPosition(spearShoulder);
    B.RightForeArm.getWorldPosition(spearElbow);
    B.RightHand.getWorldPosition(spearWrist);
    const reach = (spearShoulder.distanceTo(spearElbow) + spearElbow.distanceTo(spearWrist)) * 0.98;
    spearGrip.setFromMatrixPosition(hd.matrixWorld).sub(spearShoulder);
    if (reach > 0 && spearGrip.lengthSq() > reach * reach) {
      spearGrip.setLength(reach).add(spearShoulder);
      hd.parent.worldToLocal(spearGrip);
      // 火蓋・火縄・構えの鉄砲（左手の置き所 u.lh を本編が出す間）も同じだけ寄せ、左手の置き所も一緒に動かす（?gunprime=0 で前）
      if (w === 'gun' && u.lh) { u.lh[0] += spearGrip.x - hd.position.x; u.lh[1] += spearGrip.y - hd.position.y; u.lh[2] += spearGrip.z - hd.position.z; }
      hd.position.copy(spearGrip);
      hd.updateWorldMatrix(false, false);
      // gripPose の「units.js が置き直していなければ触らない」の見比べに、寄せた後の所を渡す（寄せた分を次のコマに二重にずらさない）
      if (h.gset) { h.gset[0] = hd.position.x; h.gset[1] = hd.position.y; h.gset[2] = hd.position.z; }
    }
  }
  // 12/25 kaito「刀の持ち方とかちゃんとできてる？」K1225KG：打ち合う侍が打刀を片手で横へ振り出し、左手は腰に残っていた（関ヶ原の近景。左手を柄頭へ
  //   届かせる所が胴の外で、K742 が鯉口へ逃がしていた）。戦場の打刀は両手で柄を握る（右手は鍔元・左手は柄頭）。敵が七 m 内か打ち合う間だけ、得物の束（握り）を
  //   胸の前の正中へ寄せ（横は右 0.10m・左 0.04m まで、前は 0.30m 以上）、左手が柄頭へ届くようにする。刃の向きと振りの弧（縦・前後）と当たりは変えない。
  //   名指しの片手斬り（swordHand right）・馬上・一人称・遠い人・歩くだけ（打ち合っていない）は前のまま。?k1225kg=0 で前
  if (KG1225 && w === 'sword' && !u.mounted && !(u.isPlayer && (u.fpk || 0) > 0.5) && !h.far && u.look?.swordHand !== 'right' && u.alive && !u.dying && hd.parent && B.Spine2) {
    const eng = !!(u.atk || u.pAtk || u.swing || u.strikeT > 0 || u.guard || u.guarding > 0 || u.guardFlash > 0 || (u.target && u.target.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 7));
    // 12/28 あいみ：身構える（敵が 30m 内）と刀を上げるのに、両手で握るのは 7m 内だけで、その間は左手が腰へ戻り右手だけで振りかざしていた。切っ先が上を向く間はいつも両手
    const up = KATA1228L && !!u.swp && u.swp[3] < -0.2;
    h.kgK = (h.kgK || 0) + ((eng || up ? 1 : 0) - (h.kgK || 0)) * Math.min(1, dt * 6);
    if (h.kgK > 0.01) {
      B.Spine2.getWorldPosition(spearShoulder); spearGrip.setFromMatrixPosition(hd.matrixWorld);
      spearElbow.subVectors(spearGrip, spearShoulder);
      const lat = spearElbow.dot(_right), fw = spearElbow.dot(_fwd);
      const dl = (Math.min(0.1, Math.max(-0.04, lat)) - lat) * h.kgK, df = (Math.max(0.3, fw) - fw) * h.kgK;
      if (Math.abs(dl) + Math.abs(df) > 0.002) {
        spearGrip.addScaledVector(_right, dl).addScaledVector(_fwd, df);
        hd.parent.worldToLocal(spearGrip); hd.position.copy(spearGrip); hd.updateWorldMatrix(false, false);
        if (h.gset) { h.gset[0] = hd.position.x; h.gset[1] = hd.position.y; h.gset[2] = hd.position.z; }
      }
    }
  }
  // 12/16 kaito「弓を放つ時の体の姿勢とか、鉄砲の構え方とかがちょっとまだ人間から離れてしまってる」（docs/specs/weapon_motion_1216.md）
  if (WM1216 && !u.mounted && !(u.isPlayer && (u.fpk || 0) > 0.01) && (!h.far || aimFar) && u.alive && !u.dying && hd.parent && B.Head && u.wpn && (w === 'gun' || w === 'bow')) cheekLock(h, u, hd, B, w, dt);
  const e = hd.matrixWorld.elements;
  _tgt.set(e[12], e[13], e[14]);
  // 一人称の本人（fpg）：手のひらを柄に合わせて握らせる。馬上の握りは gripPose が武器ごと下げてある
  const fpk = u.isPlayer && SRC.fingers ? (u.fpk || 0) : 0, fpg = fpk > 0.5;
  if (u.mounted && !mLow) _tgt.y -= 0.18 * (u.isPlayer && w !== 'bow' && (u.fpk || 0) > 0.01 ? 1 - u.fpk : 1);
  else if (bowLow > 0 && bowLow < 1) _tgt.y -= 0.18 * (1 - bowLow);   // F44BOW：下げを抜く途中は、残りを腕の届け先で下げる（合わせて 0.18m）   // 馬上の人は本編の形より肩が低いので、握りも下げる
  const dir = _dir.set(e[8], e[9], e[10]).normalize();
  // 10/31 見直し：肘を横へ張りすぎると、腕が胴から離れて宙に浮いて見えた。肘は脇へ寄せて下へ
  RIGHT_POLE.copy(_right).multiplyScalar(0.4).addScaledVector(_up, -1).addScaledVector(_fwd, -0.3);
  LEFT_POLE.copy(_right).multiplyScalar(-0.4).addScaledVector(_up, -1).addScaledVector(_fwd, -0.3);
  // 構えの癖（人ごと）：肘を脇に締める人・横へ張る人、肘を下げる人。馬上と一人称の本人は変えない
  if (!u.mounted && !u.isPlayer) {
    const S = h.hold || (h.hold = { eb: ((h.seed * 23.1) % 1 - 0.5) * 0.5, dn: ((h.seed * 17.9) % 1 - 0.5) * 0.5, sp: ((h.seed * 31.7) % 1 - 0.5) * 0.16 });
    RIGHT_POLE.addScaledVector(_right, S.eb).addScaledVector(_up, -S.dn); LEFT_POLE.addScaledVector(_right, -S.eb * 0.8).addScaledVector(_up, -S.dn);
  }
  if (w === 'spear' && !u.mounted && !fpg) {
    // 手は柄に合わせたまま、重みを受ける肘を下へ、突く肘を後ろへ張る。
    const load = h.atkB ? Math.max(0, h.atkB.W) : 0, thrust = h.atkB ? Math.max(0, h.atkB.L) : 0;
    RIGHT_POLE.addScaledVector(_fwd, -0.22 * load).addScaledVector(_up, 0.16 * thrust);
    LEFT_POLE.addScaledVector(_up, -0.18 * (1 - thrust));
  }
  if (w === 'bow' && own) {
    // 騎射：鞍の上で腰から左へひねり、左の肩を的へ向けて引く（馬の首を越えて射る）
    if (u.mounted) {
      const dr = u.bowPh === 'draw' || u.bowPh === 'kai' || u.bowPh === 'raise' || u.bowPh === 'nock';
      h.kisha = (h.kisha || 0) + ((dr ? 1 : 0) - (h.kisha || 0)) * Math.min(1, dt * 5);
      // K789B：録った騎射（Blender の骨の kisha）が腰から上をひねる間は、この作ったひねりを重ねない（二重にひねらない）
      if (h.kisha > 0.02 && !(h.mcKisha > 0.3)) { rotWorld(B.Spine, _up, 0.22 * h.kisha * (fpg ? 0.5 : 1)); rotWorld(B.Spine1, _up, 0.3 * h.kisha * (fpg ? 0.5 : 1)); rotWorld(B.Spine1, _right, 0.08 * h.kisha); }
    }
    ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt, _pole.copy(_right).multiplyScalar(-0.6).addScaledVector(_up, -1));
    if (u.bowR) {
      _tgt2.copy(u.bowR);
      // 一人称で弓の手を寄せた分（gripPose）だけ、弦を引く右手も寄せる（弓と弦から手が離れない）
      if (h.fpOff && (u.bowPh === 'nock' || u.bowPh === 'draw' || u.bowPh === 'kai' || u.bowPh === 'raise')) { _tgt2.x += h.fpOff.dx; _tgt2.y += h.fpOff.dy; _tgt2.z += h.fpOff.dz; }
      _tgt2.applyMatrix4(hd.parent.matrixWorld);
      const drawn = u.bowPh === 'draw' || u.bowPh === 'kai' || u.bowPh === 'raise';
      // 離れ・残心（12/11 JPjoy・人の動き・弓道の射法八節）：弦を放した右手は引いた線のまま後ろ外へ弾けて開き（大離れ）、両腕が一文字に開いたまま一拍残してから下ろす。?mzan=0 で前
      const zs = MZAN && u.bowPh === 'zanshin' && !u.mounted && !u.isPlayer ? Math.min(1, (u.relT || 0) / 0.55 * 1.7) : 0;
      if (zs > 0) _tgt2.addScaledVector(_fwd, -0.3 * zs).addScaledVector(_right, 0.28 * zs).addScaledVector(_up, 0.04 * zs);
      // 引く腕は肘を肩の高さで後ろへ張る
      ik2(B.RightArm, B.RightForeArm, B.RightHand, _tgt2, drawn || zs > 0.2 ? _pole.copy(_right).multiplyScalar(0.8).addScaledVector(_up, 0.9).addScaledVector(_fwd, -0.9) : RIGHT_POLE);
      // 弦を引く手は指を矢の向き（弓の手の方）へ（指が上を向いて手を振るように見えない）
      if (drawn) straightWrist(B.RightForeArm, B.RightHand, B.RightHandMiddle1, _tgt);
      if (u.bowPh === 'draw' || u.bowPh === 'kai') { rotWorld(B.Neck, _up, -0.3); rotWorld(B.Head, _up, -0.25); }
      // 12/16：胸を的へ横に開いた分（cheekLock の胴造り）だけ、顔を的へ戻す（顔向け・物見）
      //   胸のひねり（-1.55・units の上体の 0.45 の 6 割）と、上の首の -0.55 を打ち消して、顔を的へ真っ直ぐ向ける
      if ((h.kyuK || 0) > 0.01) { const t = h.kyuK, c = 1.55 * t - (u.body ? u.body.rotation.y * 0.6 : 0) + (u.bowPh === 'draw' || u.bowPh === 'kai' ? 0.55 : 0); rotWorld(B.Neck, _up, c * 0.58); rotWorld(B.Head, _up, c * 0.42); }
    }
    return;
  }
  if (w === 'bow') {
    // 体は横を向く（左の肩を的へ）
    if ((h.bowK || 0) > 0.05) rotWorld(B.Spine1, _up, 0.35 * h.bowK);
    ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt, _pole.copy(_right).multiplyScalar(-0.6).addScaledVector(_up, -1));
    // 右手：弦を引く（引くほど頬の横へ）。引かない時は矢を持って下ろす
    const k = h.bowK || 0;
    if (k > 0.05) {
      _tgt2.copy(_tgt).addScaledVector(_fwd, -0.12 - 0.5 * k).addScaledVector(_right, 0.06 + 0.1 * k).addScaledVector(_up, 0.03);
      ik2(B.RightArm, B.RightForeArm, B.RightHand, _tgt2, _pole.copy(_right).addScaledVector(_up, 0.4 * k).addScaledVector(_fwd, -0.6));
      // 顔は的へ
      rotWorld(B.Neck, _up, -0.3 * k); rotWorld(B.Head, _up, -0.25 * k);
    }
    return;
  }
  if (u.look?.standard && w === 'none') {
    ik2(B.RightArm, B.RightForeArm, B.RightHand, _tgt, RIGHT_POLE);
    gripHand(B, 'Right', _tgt, _up, _fwd, 0, RIGHT_POLE);
    return;
  }
  if (!w || w === 'none') return;
  // 一人称の本人は担がず、左手で柄・台木を支えたまま（手が武器から離れて見えない）
  const shouldered = !u.mounted && !fpg && (w === 'spear' ? (h.upK || 0) > 0.5 && !u.spearSupport && !(u.contactBrace > 0.1) : w === 'gun' && hd.rotation.x < -0.4);
  const reload = w === 'gun' && !u.isPlayer && u.cd > 0.6 && !u.atk && (u.moving || 0) < 0.6 && !u.mounted;
  const aimGun = w === 'gun' && (u.gunPh !== undefined ? u.gunPh === 'aim' || u.gunPh === 'fire' : u.atk && u.atk.ranged);
  // 一人称の込め直し（馬上も）：gripPose が筒を体の前へ斜めに下げてある。左手は筒を支え、右手は込め矢を握って突く
  if (fpg && w === 'gun' && (h.fpRl || 0) > 0.5 && u.wpn) {
    const gw = u.wpn, R = gw.userData.ram;
    gw.updateWorldMatrix(false, false);
    // 左手：筒の中ほど（肩から届く所）を下から支える
    fpReach(B, 'Left', _tgt2.set(0, -0.02, 0.55), _tgt3.set(0, -0.02, 0.2), gw);
    ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt2, _pole.copy(_right).multiplyScalar(-0.6).addScaledVector(_up, -0.8).addScaledVector(_fwd, -0.3));
    gripHand(B, 'Left', _tgt2, dir, _gU.set(e[0], e[1], e[2]).normalize(), 0.2, _pole);
    // 右手：突き固める間は込め矢の頭、火薬・弾は筒口の上、ほかは握り
    const ph = u.gunPh;
    if (ph === 'ram' && R) fpReach(B, 'Right', _tgt3.set(0, R.position.y, R.position.z + 0.86), _tgt2.set(0, 0.034, 1.0), gw);
    else if (ph === 'powder' || ph === 'ball') { _tgt3.set(0.02, 0.06, 1.08); gw.localToWorld(_tgt3); }
    else _tgt3.copy(_tgt);
    const rp = _pole.copy(_right).multiplyScalar(0.7).addScaledVector(_up, -0.8).addScaledVector(_fwd, -0.3);
    ik2(B.RightArm, B.RightForeArm, B.RightHand, _tgt3, rp);
    if (ph === 'ram') gripHand(B, 'Right', _tgt3, dir, _gU.set(e[0], e[1], e[2]).normalize(), 0.3, rp);
    if (h.rod) h.rod.visible = false;
    return;
  }
  // 込め直し：units.js が左手の置き所（u.lh：筒先・火皿）を出す時はそれに従う
  if (w === 'gun' && u.lh && !u.mounted) {
    if (h.rod) h.rod.visible = false;
    // 12/04 F11（1.11「鉄砲が手から浮く」）：台尻を地面へ下ろして込める間は、握りが立った腕の届かない低さ（地面から 0.25m）になり、
    //   右手が筒から 0.15〜0.28m 離れて宙で止まっていた。届かない時は、右手を筒の線の上の届く所（握りから筒先の方）へずらして筒を持たせる。?gunreach=0 で前
    if (!fpg && GUN_REACH) {
      B.RightArm.getWorldPosition(spearShoulder); B.RightForeArm.getWorldPosition(spearElbow); B.RightHand.getWorldPosition(spearWrist);
      const reach = (spearShoulder.distanceTo(spearElbow) + spearElbow.distanceTo(spearWrist)) * 0.92;
      spearGrip.copy(_tgt).sub(spearShoulder);
      const g2 = spearGrip.lengthSq();
      if (reach > 0 && g2 > reach * reach) {
        const tc = -spearGrip.dot(dir), d2 = g2 - tc * tc;
        const tt = d2 < reach * reach ? tc - Math.sqrt(reach * reach - d2) : tc;
        if (tt > 0) _tgt.addScaledVector(dir, Math.min(tt, 0.9));
      }
      // 12/19 F08（1.11「槍・鉄砲が手から浮く」・?f08yari=1・既定は切）：歩きながら込め直す間（筒を下ろす段 lower）は台尻を地面へ下げたまま歩くので、
      //   筒の線の上へずらしても握りが届かず、右手が筒から 0.3〜0.46m 離れて宙で止まった（耳川・蒲生・沼尻・三戦で一コマずつ）。まだ届かない分だけ、筒ごと（左手の置き所も一緒に）肩の方へ寄せる
      if ((F08YARI || globalThis.__f08yariAB) && reach > 0 && hd.parent) {   // __f08yariAB：前後写真の道具（_f08_yari_why.js）だけが立てる
        spearGrip.copy(_tgt).sub(spearShoulder); const gl = spearGrip.length();
        if (gl > reach) {
          spearGrip.multiplyScalar(-(gl - reach) / gl);
          hd.getWorldPosition(spearElbow); spearWrist.copy(spearElbow).add(spearGrip); hd.parent.worldToLocal(spearWrist); hd.parent.worldToLocal(spearElbow);
          spearWrist.sub(spearElbow); hd.position.add(spearWrist); u.lh[0] += spearWrist.x; u.lh[1] += spearWrist.y; u.lh[2] += spearWrist.z;
          hd.updateWorldMatrix(false, true); _tgt.add(spearGrip);
          if (h.gset) { h.gset[0] = hd.position.x; h.gset[1] = hd.position.y; h.gset[2] = hd.position.z; }
        }
      }
    }
    ik2(B.RightArm, B.RightForeArm, B.RightHand, _tgt, RIGHT_POLE);
    if (fpg) gripHand(B, 'Right', _tgt, dir, _gU.set(-e[4], -e[5], -e[6]).normalize(), 0.4, RIGHT_POLE);
    _tgt2.set(u.lh[0], u.lh[1], u.lh[2]).applyMatrix4(hd.parent.matrixWorld);
    // RS0102-09（1/02 クラウド 立身の係・docs/specs/rs0102_09_komenaoshi.md）：筒を下ろす間と槊杖で突く間、左手の置き所（火皿は地面から 0.3m・槊杖の頭は 1.6m 超）が腕の届く所の外で、
    //   左手が筒・槊杖から 20〜25cm 離れて宙で動いていた。届かない時は、筒と槊杖の線の上を、置き所に一番近い届く所までずらす（右手の F11 と同じ考え・突く間は筒口より下へは行かない）。?k0102km=0 で前
    if (K0102KM && !fpg && (u.gunPh === 'lower' || u.gunPh === 'ram')) {
      B.LeftArm.getWorldPosition(spearShoulder); B.LeftForeArm.getWorldPosition(spearElbow); B.LeftHand.getWorldPosition(spearWrist);
      const R = (spearShoulder.distanceTo(spearElbow) + spearElbow.distanceTo(spearWrist)) * 0.97 + 0.07;   // 掌は手首の先 7cm
      spearGrip.copy(_tgt2).sub(spearShoulder);
      const g2 = spearGrip.lengthSq();
      if (R > 0 && g2 > R * R) {
        const tc = -spearGrip.dot(dir), d2 = g2 - tc * tc, hf = d2 < R * R ? Math.sqrt(R * R - d2) : 0, rod = u.gunPh === 'ram' && u.wpn?.userData.ram;
        let t = tc > 0 ? tc - hf : tc + hf;
        if (rod) t = Math.max(t, Math.min(0, 1.07 - 0.9 - rod.position.z));   // 1.07＝筒口の 5cm 上・0.9＝槊杖の頭（army_anim.js poseGun）
        _tgt2.addScaledVector(dir, t);
      }
    }
    const cover = u.gunPh === 'cover';
    ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt2, _pole.copy(_right).multiplyScalar(cover ? -1 : -0.5).addScaledVector(_up, cover ? 0.2 : -0.4).addScaledVector(_fwd, -0.5));
    // 一人称：構えた鉄砲の台木を、左手で下から手のひらを上にして支える（手と台木の間に隙間を作らない）
    if (fpg) {
      // 左手の置き所を筒の線の上へ寄せる（units.js の置き所は筒の横にずれることがある）
      _tgt3.copy(_tgt2).sub(_tgt); _tgt3.copy(_tgt).addScaledVector(dir, Math.max(0.2, Math.min(0.45, _tgt3.dot(dir))));
      _tgt3.addScaledVector(_gU.set(e[4], e[5], e[6]).normalize(), -0.012);
      gripHand(B, 'Left', _tgt3, dir, _gU.set(e[0], e[1], e[2]).normalize(), 0.2, _pole);
    }
    rotWorld(B.Neck, _right, 0.22); rotWorld(B.Head, _right, 0.1);
    return;
  }
  if (reload && u.gunPh === undefined) { gunReload(h, B, dt, time, dir); return; }
  if (h.rod) h.rod.visible = false;
  // 右手：握り。鉄砲を構える時は肘を横へ張る
  if (aimGun) rotWorld(B.Spine1, _up, 0.12);
  const rp = aimGun ? _pole.copy(_right).addScaledVector(_up, 0.15).addScaledVector(_fwd, -0.4) : RIGHT_POLE;
  const runK831 = shouldered && w === 'spear' && !h.far ? clamp01(((h.spd || 0) - 2.6) / 1.5) * clamp01(((h.upK || 0) - 0.5) / 0.3) : 0;   // 担ぎの入り切り（upK 0.5）で寄せが一コマで替わらない
  k831Arm(B, 'Right', runK831);
  ik2(B.RightArm, B.RightForeArm, B.RightHand, _tgt, rp);
  // 一人称：柄を拳の中に通して握る（指は柄の刃の側・下へ巻く）
  if (fpg) gripHand(B, 'Right', _tgt, dir, _gU.set(-e[4], -e[5], -e[6]).normalize(), 0.4, rp);
  // 目の前の徒歩の槍も、手首の点ではなく拳の中へ柄を通す。
  // 遠い兵は元の二関節の補正だけに留める。
  // 10/31 見直し：近くの刀・鉄砲も手首の点ではなく拳の中へ柄・台木を通す（手が板のまま柄の外に浮いて見えた）
  const nearSpearGrip = (closeSpear || h.near && !u.mounted && (w === 'sword' || w === 'gun' || w === 'spear') || B.teQ && u.mounted && (w === 'sword' || w === 'spear')) && !h.far;   // T2（?t2te=1）：馬上も手の向きを柄へ合わせる（B.teQ は握りの表を入れた人だけ）
  if (nearSpearGrip && !fpg) gripHand(B, 'Right', _tgt, dir, _gU.set(-e[4], -e[5], -e[6]).normalize(), 0.4, rp);
  if (aimGun) {
    // 頬を台に付けて狙う：首を傾け、顔を下げる
    rotWorld(B.Neck, _right, 0.22); rotWorld(B.Head, _fwd, -0.22);
  }
  // 馬上：左手は手綱（鞍の前）。馬の首の振りに合わせて前後する
  if (u.mounted) { reinPose(h, B, u, fpk, false); return; }
  // 昌恒の片手斬り（伝承）：左手は腰の外で釣り合いを取り、右手だけで刀を振るう。
  // 蔓を実際に掴む姿ではなく、移動できる戦場での復元。既存の作業ベクトルを使う。
  if (w === 'sword' && u.look?.swordHand === 'right' && !u.isPlayer) {
    if (!h.far) {
      B.LeftArm.getWorldPosition(_tgt2);
      _tgt2.addScaledVector(_right, -0.22).addScaledVector(_up, -0.38).addScaledVector(_fwd, -0.12);
      ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt2, LEFT_POLE);
    }
    return;
  }
  // 担いで駆ける時は、左手も柄に添えて抱える（今の世の腕振りにしない）。歩む時は左手を歩みに合わせて振る（録った動きのまま）
  if (shouldered) {
    const runK = clamp01(((h.spd || 0) - 2.6) / 1.5);
    if (w === 'spear' && runK > 0.05 && !h.far) {
      _tgt2.copy(_tgt).addScaledVector(dir, 0.3).addScaledVector(_right, -0.06);
      B.LeftHand.getWorldPosition(_tgt3); _tgt3.lerp(_tgt2, runK);
      k831Arm(B, 'Left', runK * clamp01(((h.upK || 0) - 0.5) / 0.3));
      ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt3, LEFT_POLE);
    } else if (K0102YL && w === 'spear' && !h.far && !u.isPlayer) {
      // RS0102-08（1/02 kaito2 フル三・docs/specs/rs0102_08_yari_hidari.md）：立てた槍で止まって待つ間、左手は録った待ちの形のまま体の横へ開いて浮いていた（柄から 40〜55cm）。
      //   止まっている間だけ、右手の下 0.28m ほどの柄（腹の前・K618 と同じ所）へ左手を添える。歩く間は録った腕振りのまま（walk1227 と同じ考え）・駆ける間は上の K831。?k0102yl=0 で前
      const want = (u.cheer > 0) ? 0 : 1 - clamp01(((h.spd || 0) - 0.3) / 0.5);
      h.ylK = (h.ylK || 0) + (want - (h.ylK || 0)) * Math.min(1, dt * 4);
      if (h.ylK > 0.02) {
        _tgt2.copy(_tgt).addScaledVector(dir, -0.28 - (h.seed - 0.5) * 0.06).addScaledVector(_right, -0.05);
        B.LeftHand.getWorldPosition(_tgt3); _tgt3.lerp(_tgt2, h.ylK);
        ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt3, LEFT_POLE);
      }
    }
    return;
  }
  // 12/27 walk1227：立て槍で歩く間は、左手を柄から離して歩みに振る（両手で柄を胸の前に抱えた姿にしない）。?walk1227=1 の時だけ
  if (WALK1227 && w === 'spear' && !u.isPlayer && !fpg && (h.upK || 0) > 0.8 && (h.spd || 0) > 0.7 && !u.atk && !u.pAtk && !u.swing && !(u.strikeT > 0) && !(u.cheer > 0)) return;
  // 左手：柄の先。待つ間は時々持ち替える（手を柄に沿ってずらし、握り直す）
  let k = w === 'sword' ? -0.13 : w === 'gun' ? (fpg ? 0.2 : 0.36)
    : (fpg || u.mounted ? 0.36 + (h.seed - 0.5) * 0.08 : 0.46 + (h.seed - 0.5) * 0.12), lift = 0;
  if (closeSpear) k = 0.62 + (h.seed - 0.5) * 0.08;
  // 両手の間（人ごと）：槍は手を広く取る人・詰める人。鉄砲は台木を支える所が少しずつ違う。刀は柄頭へ寄せる人・鍔元へ寄せる人
  if (h.hold && !fpg) k += w === 'spear' ? h.hold.sp : w === 'gun' ? h.hold.sp * 0.3 : w === 'sword' ? h.hold.sp * 0.15 : 0;
  // 怯えた者・疲れ切った者は、柄を持つ手が小さく震える
  if (!fpg && !u.isPlayer) { const tr = Math.max(u.group && u.group.morale < 35 ? (35 - u.group.morale) / 35 : 0, clamp01(((h.heavy || 0) - 0.6) / 0.3)); if (tr > 0.05) lift += Math.sin(time * 23 + h.seed * 9) * 0.006 * tr; }
  if (w === 'spear' && !u.atk && !u.pAtk && !u.swing && !(u.strikeT > 0)) {
    const G = h.grip || (h.grip = { k: 0, tk: 0, t: 3 + h.seed * 8, lift: 0 });
    G.t -= dt;
    if (G.t <= 0) { G.t = 5 + Math.random() * 9; G.tk = (Math.random() - 0.4) * 0.28; G.lift = 0.35; }
    G.lift = Math.max(0, G.lift - dt);
    G.k += (G.tk - G.k) * Math.min(1, dt * 3);
    k += G.k; lift += Math.sin(clamp01(G.lift / 0.35) * Math.PI) * 0.06;
  }
  if (h.far && !aimFar) return;   // 遠い人は左手を省く（録った動きのまま）。K1305：狙う間は合わせる
  // 槍をしごく：突き出す間、前の左手は柄の上を滑ってその場に残り、後ろの右手だけが前へ押し出す（両手が一緒に動く棒突きにしない）
  if (w === 'spear' && h.atkB && h.atkB.L > 0.01 && (!closeSpear || u.swing?.kind === 'thrust' || u.swing?.kind === 'charge')) k = Math.max(closeSpear ? 0.18 : 0.1, k - 0.5 * h.atkB.L);
  // 立ち気味の槍で、柄の先へ添える左手が頭より上へ行かないよう、柄の上の握り所を手元へ寄せる（両手を頭上へ上げた崩れた姿にしない）
  if (w === 'spear' && !fpg && !(u.cheer > 0) && dir.y > 0.5 && B.Head) {
    const top = B.Head.getWorldPosition(_headP).y - 0.12 - _tgt.y;
    if (dir.y * k > top) k = Math.max(0.12, top / dir.y);
  }
  // 11/22 K618：立てた槍（突き・振り・鬨でない）は、左手を右手より下の柄へ添える。上の柄へ伸ばすと、左腕が胸の前を横切って右肩の上へ上がり、
  //   胴に刺さって見えた（姉川の足軽・後列の受け）。右手の下 0.3m ほど（腹の前）なら腕は胴の前に収まる
  if (w === 'spear' && !fpg && dir.y > 0.75 && !u.atk && !u.pAtk && !u.swing && !(u.strikeT > 0) && !(u.cheer > 0)) k = Math.min(k, -0.28 - (h.seed - 0.5) * 0.06);
  _tgt2.copy(_tgt).addScaledVector(dir, k).addScaledVector(_right, -0.05).addScaledVector(_up, lift);
  // 12/05 K742 クラウドせ：片手で下げた刀の柄頭へ左手を伸ばすと、左腕が胸を横切って胴の中へ埋まり、腕が一本無いように見えた
  //   （図鑑の侍：左手が胴の芯の右 27cm・胸の前の面より奥）。届く所が胴の内（胸の前 26cm より手前で、芯より右）なら、左手は左の腰の鯉口へ添える。
  //   中段の両手の構え（柄が胸の前 35cm 余り）は変えない
  let k742L = 0;
  if (K742LH && w === 'sword' && !fpg && !u.isPlayer && B.Spine2) {
    B.Spine2.getWorldPosition(v3); v3.subVectors(_tgt2, v3);
    k742L = clamp01((0.26 - v3.dot(_fwd)) / 0.1) * clamp01((v3.dot(_right) + 0.04) / 0.08) * (KG1225 ? 1 - (h.kgK || 0) : 1);   // K1225KG：打ち合う間は両手の柄頭のまま
    if (k742L > 0.01) { B.LeftArm.getWorldPosition(_tgt3); _tgt3.addScaledVector(_right, -0.1).addScaledVector(_up, -0.36).addScaledVector(_fwd, 0.07); _tgt2.lerp(_tgt3, k742L); }
  }
  const calm =!u.atk && !u.target && !(u.strikeT > 0) && (u.moving || 0) < 0.3 && !aimGun && !u.isPlayer;
  // 火縄を袖で庇う：待つ鉄砲足軽は、時々左の袖で火皿と火縄を覆う（風が強いほど、雨の時ほど多く）
  if (w === 'gun') {
    const C = h.cover || (h.cover = { t: 2 + h.seed * 8, on: 0, k: 0 });
    C.t -= dt;
    if (C.t <= 0) { C.on = C.on || !calm ? 0 : 1; const wg = Math.max(0.6, (WIND_STATE.gust ?? 1) + (WORLD && WORLD.rainLevel ? WORLD.rainLevel * 2 : 0)); C.t = C.on ? 2.5 + Math.random() * 3.5 : (7 + Math.random() * 12) / wg; }
    if (!calm) C.on = 0;
    C.k += (C.on - C.k) * Math.min(1, dt * 3);
    if (C.k > 0.02) {
      // 火皿（握りの少し前、右の脇）の上へ左手をかざす。肘を張って袖を垂らし、顔も手元へ
      _tgt3.copy(_tgt).addScaledVector(dir, 0.13).addScaledVector(_right, 0.02).addScaledVector(_up, 0.08).addScaledVector(_fwd, 0.03);
      _tgt2.lerp(_tgt3, C.k);
      _pole.copy(LEFT_POLE).lerp(v3.copy(_right).multiplyScalar(-1).addScaledVector(_up, 0.2).addScaledVector(_fwd, -0.3), C.k);
      ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt2, _pole);
      rotWorld(B.Neck, _right, 0.2 * C.k); rotWorld(B.Head, _up, -0.15 * C.k);
      return;
    }
  }
  // 息が尽きた者：待つ間は前へかがみ、左手を膝について肩で息をする
  const tired = calm ? clamp01(((h.heavy || 0) - 0.6) / 0.25) : 0;
  h.tiredK = (h.tiredK || 0) + (tired - (h.tiredK || 0)) * Math.min(1, dt * 2);
  if (h.tiredK > 0.02 && w !== 'gun') {
    const tk = h.tiredK;
    // 背の丸め（vitals の slump）は腕より先に掛かっている。ここでは首だけ（胸を回すと右手が武器から離れる）
    rotWorld(B.Neck, _right, -0.15 * tk);
    B.LeftLeg.getWorldPosition(_tgt3); _tgt3.addScaledVector(_fwd, 0.07).addScaledVector(_up, 0.06).addScaledVector(_right, 0.02);
    _tgt2.lerp(_tgt3, tk);
    ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt2, _pole.copy(LEFT_POLE).addScaledVector(_fwd, -0.6 * tk));
    return;
  }
  // 柵を揺する：味方の柵のすぐ前で待つ者は、時々左手で横木をつかみ、押し引きして結わえを確かめる
  if (calm && h.near && ARMY && ARMY.structs.length) {
    const F = h.fence || (h.fence = { t: 3 + h.seed * 10, on: 0, k: 0, p: new THREE.Vector3() });
    F.t -= dt;
    if (F.t <= 0) {
      F.t = F.on ? 6 + Math.random() * 14 : 1.6 + Math.random() * 1.6;
      F.on = F.on ? 0 : fenceNear(u, F.p) ? 1 : 0;
    }
    F.k += (F.on - F.k) * Math.min(1, dt * 4);
    if (F.k > 0.02) {
      const sh = Math.sin(time * 9 + h.seed * 5) * 0.035;
      _tgt3.copy(F.p).addScaledVector(_fwd, sh);
      _tgt2.lerp(_tgt3, F.k);
      ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt2, LEFT_POLE);
      rotWorld(B.Neck, _right, 0.1 * F.k);
      return;
    }
  }
  ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt2, LEFT_POLE);
  if (nearSpearGrip && !fpg && k742L < 0.5) {
    _tgt3.copy(_tgt).addScaledVector(dir, k);
    if (w === 'gun') gripHand(B, 'Left', _tgt3.addScaledVector(_gU.set(e[4], e[5], e[6]).normalize(), -0.012), dir, _gU.set(e[0], e[1], e[2]).normalize(), 0.2, LEFT_POLE);
    else gripHand(B, 'Left', _tgt3, dir, _gU.set(-e[4], -e[5], -e[6]).normalize(), 0.4, LEFT_POLE);
  }
  // 一人称：左手も柄を拳の中に通して握る（刀は柄頭の側、槍・鉄砲は前の方）
  if (fpg) {
    // 槍は前の手の中を柄が滑る：左手は胸の前の同じ所に置いたまま、突けば柄だけが前へ出る
    if (w === 'spear') {
      B.LeftArm.getWorldPosition(_tgt3).addScaledVector(_fwd, 0.48).addScaledVector(_up, -0.3).addScaledVector(_right, 0.06);
      k = Math.max(0.18, Math.min(0.9, _tgt3.sub(_tgt).dot(dir)));
      fpShoulderReach(B, 'Left', _tgt3.copy(_tgt).addScaledVector(dir, k));
      ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt3.copy(_tgt).addScaledVector(dir, k), LEFT_POLE);
    }
    _tgt3.copy(_tgt).addScaledVector(dir, k).addScaledVector(_up, lift);
    fpShoulderReach(B, 'Left', _tgt3);
    // 鉄砲の左手は台木の下から手のひらを上に向けて支え、指を右の側へ回す
    if (w === 'gun') gripHand(B, 'Left', _tgt3.addScaledVector(_gU.set(e[4], e[5], e[6]).normalize(), -0.012), dir, _gU.set(e[0], e[1], e[2]).normalize(), 0.2, LEFT_POLE);
    else gripHand(B, 'Left', _tgt3, dir, _gU.set(-e[4], -e[5], -e[6]).normalize(), 0.4, LEFT_POLE);
  }
}
const _gU = new THREE.Vector3();
const _gB = new THREE.Vector3();
// 一人称の本人：柄が胸の右へ離れて、腕を伸ばし切っても握る所へ届かない時は、肩（鎖骨）を前へ出して届かせる
//   （K098 11/14：稲葉山の一人称で、左腕 0.42m に対し槍の前の握り所まで約 0.6m あり、左手が柄の横 8〜10cm に浮いた赤黒い塊に見えた）
//   まず鎖骨を前へ回し（0.5 まで）、なお足りない分は肩の付け根を握り所の方へ寄せる（一人称では肩と二の腕は描かないので見えない）。
//   骨の戻し（h.pose）は向きだけなので、寄せた位置は次のコマの骨の戻しの後（humans_animate.js）で fpShoulderReset が元へ戻す
const _srS = new THREE.Vector3(), _srA = new THREE.Vector3(), _srE = new THREE.Vector3(), _srW = new THREE.Vector3(), _srX = new THREE.Vector3(), _srT = new THREE.Vector3();
function fpShoulderGap(A, E, W, G) {
  A.getWorldPosition(_srA); E.getWorldPosition(_srE); W.getWorldPosition(_srW);
  return _srA.distanceTo(G) - (_srA.distanceTo(_srE) + _srE.distanceTo(_srW)) * 0.9;
}
function fpShoulderReach(B, sd, G) {
  const Sh = B[sd + 'Shoulder'], A = B[sd + 'Arm'], E = B[sd + 'ForeArm'], W = B[sd + 'Hand'];
  if (!Sh || !A || !E || !W) return;
  let gap = fpShoulderGap(A, E, W, G);
  if (gap <= 0.002) return;
  Sh.getWorldPosition(_srS);
  _srX.subVectors(_srA, _srS); const r = _srX.length();
  _srT.subVectors(G, _srS);
  const ax = _srW.crossVectors(_srX, _srT);
  if (r > 1e-3 && ax.lengthSq() > 1e-10) {
    rotWorld(Sh, ax.normalize(), Math.min(_srX.angleTo(_srT), 0.5, gap / r * 1.3));
    gap = fpShoulderGap(A, E, W, G);
  }
  if (gap <= 0.002) return;
  if (!Sh.userData.fpP0) Sh.userData.fpP0 = Sh.position.clone();
  Sh.getWorldPosition(_srS);
  _srS.addScaledVector(_srT.subVectors(G, _srA).normalize(), Math.min(gap, 0.22));
  Sh.parent.updateWorldMatrix(true, false);
  Sh.parent.worldToLocal(_srS);
  Sh.position.copy(_srS); if (F63ONCE) ONCE.moved(Sh);
  Sh.updateMatrix();
  Sh.matrixWorld.multiplyMatrices(Sh.parent.matrixWorld, Sh.matrix); Sh._wst = ++globalThis.__f18wst;   // 12/05 F18：直した印（?f18ik）
}
function fpShoulderReset(B) {
  for (const sd of ['Left', 'Right']) {
    const Sh = B[sd + 'Shoulder'];
    if (Sh && Sh.userData.fpP0) { Sh.position.copy(Sh.userData.fpP0); if (F63ONCE) ONCE.moved(Sh); Sh.updateMatrix(); }
  }
}
// 馬上の手綱の拳：拳を立てて（親指が上、指の付け根は馬の首の前へ）、手綱を小指の下から拳の中へ通す。
// two：右手も空いている時（刀を納めた・武器なし）は両手で左右の手綱を一本ずつ持つ
const _rF = new THREE.Vector3();
const _rA = new THREE.Vector3();
const _rP = new THREE.Vector3();
const _rPole = new THREE.Vector3();
function reinPose(h, B, u, fpk, two) {
  // 手綱の置き所は馬が出す（鞍と一緒に揺れ、首の前後に引かれる）。なければ今の形の馬の首の振りから
  const Hh = u.horse && u.horse.userData.horse;
  if (Hh && Hh.hand) _tgt3.copy(Hh.hand);
  else _tgt3.set(-0.08, 1.02 + RIDE.y, 0.42 + (Hh ? Hh.neck.rotation.x * 0.25 : 0));
  // 駆ける時は、拳が馬の首の振りに合わせて小さく上下する
  const run = clamp01((((Hh && Hh.speed) || 0) - 4) / 6);
  if (run > 0) _tgt3.y += Math.sin((h.clock || 0) * 11 + h.seed * 6) * 0.018 * run;
  // 曲がる時は、拳を曲がる側へ寄せて少し引く（内の手綱を引き、外の手綱を首に当てる）
  const tr = Math.max(-1.2, Math.min(1.2, h.turn || 0));
  _tgt3.x += tr * 0.05; _tgt3.z -= Math.abs(tr) * 0.035;
  // 手綱が張ると拳が前へ引かれ、腕が伸びる（馬が首を伸ばす・下げる時）。緩めば戻る
  if (Hh && Hh.reinTaut) { _tgt3.z += 0.045 * Hh.reinTaut; _tgt3.y -= 0.015 * Hh.reinTaut; }
  // 左の拳は体の左寄り（馬の首が振れても、体の真ん中を越えて右へ出さない。-x が乗り手の左）
  _tgt3.x = Math.max(-0.22, Math.min(-0.03, _tgt3.x));
  // 一人称：拳は画面の下の左寄り（前を塞がない）。持ち上げは少しだけ、左へ寄せる
  if (fpk > 0.01) { const L = fpLift(_tgt3.y, _tgt3.z, 1.62 + RIDE.y - 0.18, fpk, 0.13, 0.12); _tgt3.y += L[0]; _tgt3.z += L[1]; _tgt3.x -= 0.1 * fpk; }
  // 両手：左右の拳を拳ひとつ半ほど離す
  if (two) _tgt3.x -= 0.05;
  _rP.copy(_tgt3);
  _tgt2.copy(_tgt3).applyMatrix4(u.mesh.matrixWorld);
  const rpL = _pole.copy(_right).multiplyScalar(-0.7).addScaledVector(_up, -1);
  ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt2, rpL);
  h.reinTwo = two;
  if (h.far || !B.LeftHandPinky1) return;
  // 拳の向き：人差し指の側（手綱の抜ける側）は上へ、少し乗り手の側へ倒す。指の付け根は前（馬の首）へ、少し内へ
  _rA.copy(_up).addScaledVector(_fwd, -0.35).normalize();
  _rF.copy(_fwd).addScaledVector(_right, 0.3).addScaledVector(_up, -0.15).normalize();
  gripHand(B, 'Left', _tgt2, _rA, _rF, 0.25, rpL);
  if (two && B.RightHandPinky1) {
    _tgt2.copy(_rP); _tgt2.x += 0.11; _tgt2.applyMatrix4(u.mesh.matrixWorld);
    _rPole.copy(_right).multiplyScalar(0.7).addScaledVector(_up, -1);
    ik2(B.RightArm, B.RightForeArm, B.RightHand, _tgt2, _rPole);
    _rF.copy(_fwd).addScaledVector(_right, -0.3).addScaledVector(_up, -0.15).normalize();
    gripHand(B, 'Right', _tgt2, _rA, _rF, 0.25, _rPole);
  }
}
// 手綱の通る所：拳の中（手のひらの真ん中から、指の巻く側へ手綱の太さ）。gripHand が柄の点を置く所と同じ
function fistPoint(B, sd, out) {
  if (!B[sd + 'HandPinky1'] || !B[sd + 'HandMiddle3']) { B[sd + 'Hand'].getWorldPosition(out); return out; }
  const L = handFrame(B, sd, _rF, _rA, out);
  return out.multiplyScalar(L * 0.3).add(_ggw).addScaledVector(_rF, L * 0.8);
}
// 前にある味方の柵（0.5〜1.1m）の、胸の高さの横木の点を p に。無ければ false
const _tgt3 = new THREE.Vector3();
function fenceNear(u, p) {
  const fx = Math.sin(u.heading), fz = Math.cos(u.heading);
  for (const s of ARMY.structs) {
    if (!s.seg || !s.alive || (s.team !== undefined && s.team !== u.team)) continue;
    const [ax, az, bx, bz] = s.seg, vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
    if (L2 < 1e-4) continue;
    const q = Math.max(0, Math.min(1, ((u.pos.x - ax) * vx + (u.pos.z - az) * vz) / L2));
    const cx = ax + vx * q, cz = az + vz * q, dx = cx - u.pos.x, dz = cz - u.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.45 || d > 1.1 || (dx * fx + dz * fz) / d < 0.6) continue;
    // 手は体の少し左（左手）で横木をつかむ
    const lx = -fz, lz = fx;
    p.set(cx + lx * 0.12, (WORLD ? WORLD.heightAt(cx, cz) : u.pos.y) + 1.12, cz + lz * 0.12);
    return true;
  }
  return false;
}

// 鉄砲の込め直し：筒を立て、左手で筒を支え、右手で火薬と玉を入れ、槊杖で突き固め、火皿に口薬を盛る
let ROD_GEO = null;
let ROD_MAT = null;
function gunReload(h, B, dt, time, dir) {
  const u = h.u;
  const cdB = Math.max(1.2, u.cdBase || 7);
  const p = clamp01((u.cd - 0.6) / (cdB - 0.6));   // 1 → 0
  // 左手：筒の中ほど
  _tgt2.copy(_tgt).addScaledVector(dir, 0.3).addScaledVector(_right, -0.04);
  ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _tgt2, LEFT_POLE);
  // 槊杖（筒の先から出し入れする細い棒）
  if (!h.rod) {
    if (!ROD_GEO) { ROD_GEO = new THREE.CylinderGeometry(0.0055, 0.0055, 0.95, 4); ROD_GEO.rotateX(Math.PI / 2); ROD_GEO.translate(0, 0, 0.475); ROD_MAT = new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.8 }); }
    h.rod = new THREE.Mesh(ROD_GEO, ROD_MAT); h.rod.castShadow = false;
    u.hand.add(h.rod);
  }
  const ph = (h.seed * 3 + time * 2.6) % 1;
  let reach;   // 右手の置き所：筒の軸に沿った長さ（握りから）
  if (p > 0.72) {
    // 火薬と玉を筒口へ（筒口の上で手を傾ける）
    h.rod.visible = false;
    reach = 1.0 + Math.sin(time * 5 + h.seed * 7) * 0.02;
    _tgt2.copy(_tgt).addScaledVector(dir, reach).addScaledVector(_fwd, 0.06).addScaledVector(_right, 0.02);
  } else if (p > 0.28) {
    // 槊杖で突き固める（上下に三度ほど）
    const stroke = Math.abs(Math.sin(ph * Math.PI)) ;
    const depth = 0.25 + stroke * 0.3;
    h.rod.visible = true;
    h.rod.position.set(0, 0.026, 0.98 - depth);
    reach = 1.2 - depth * 0.4;   // 槊杖を筒口の少し上で握って押し込む（手が笠より上へ行かない）
    _tgt2.copy(_tgt).addScaledVector(dir, reach).addScaledVector(_fwd, 0.015);
  } else {
    // 火皿に口薬を盛り、火蓋を閉じる
    h.rod.visible = false;
    reach = 0.05;
    _tgt2.copy(_tgt).addScaledVector(dir, 0.08).addScaledVector(_right, 0.07).addScaledVector(_fwd, 0.05);
  }
  ik2(B.RightArm, B.RightForeArm, B.RightHand, _tgt2, _pole.copy(_right).addScaledVector(_up, -0.3).addScaledVector(_fwd, -0.3));
  // 手元を見る
  rotWorld(B.Neck, _right, 0.25); rotWorld(B.Head, _right, 0.12);
}

// 手首をまっすぐに：手の向きを前腕の向きにそろえる
const _sw0 = new THREE.Vector3();
const _sw1 = new THREE.Vector3();
const _sw2 = new THREE.Vector3();
// toward：指をその点の方へ向ける
function straightWrist(fore, hand, mid, toward = null) {
  if (!mid) return;
  fore.getWorldPosition(_sw0); hand.getWorldPosition(_sw1); mid.getWorldPosition(_sw2);
  const L = _sw2.distanceTo(_sw1);
  if (toward) {
    v3.copy(toward).sub(_sw1);
    // 12/31（docs/specs/kyou4_tekubi_1231.md）：弓を打ち起こす間など、前腕が弓の手を向いていない時に指だけ弓へ向けて、手首が 117 度まで折れていた。前腕の向きから人の限り（60 度）までに留める。?tekubi=0 で前
    if (!TEKUBI0 && globalThis.__apx?.tekubi !== 0) {
      _sw0.subVectors(_sw1, _sw0).normalize(); v3.normalize(); const c = _sw0.dot(v3);
      if (c < TK_MAGEC) { v3.addScaledVector(_sw0, -c); if (v3.lengthSq() < 1e-6) v3.copy(_sw0); else v3.normalize().multiplyScalar(Math.sqrt(1 - TK_MAGEC * TK_MAGEC)).addScaledVector(_sw0, TK_MAGEC); }
    }
  } else v3.copy(_sw1).sub(_sw0);
  aimBone(hand, _sw2, v3.setLength(L).add(_sw1));
}
// 骨の入った人の武器の握り（u.hand）を、人の体に合う所へ置き直す（units.js が毎コマ決めた構えの上から）
// ・長柄（槍・薙刀）：構えは右手を右の腰の後ろ、左手を前に（肘を曲げて腰〜胸の高さ）。待つ・歩く時は槍を立てて石突を地面の近くへ
// ・鉄砲の込め直し：台尻を地面に着けて筒を立てる（筒先が胸の高さ。手が笠より上へ行かない）
// 武器は見た目だけ（当たりの計算は units.js の数で行う）なので、人の時だけ置き直してよい
const GUN_BUTT = 0.37;
// 12/21 遊んだ人の声「銃を撃つ時の構えがおかしい」（K1264）：頬付けは台尻の端を頬へ当てるが、今の鉄砲の形の台尻は握りの 0.20m 後ろ（測った形の端）で、
//   0.37 のままでは筒が顔の 17cm 前に浮き、両腕を前へ伸ばし切って持っていた（姉川の膝台・?gunpose=aim で止めて撮った）。頬付けだけ形の端へ。?k1221gun=0 で前
const K1221GUN = typeof location === 'undefined' || !/[?&]k1221gun=0(&|$)/.test(location.search);
const GUN_CHEEK = K1221GUN ? 0.2 : GUN_BUTT;
const _fpA = new THREE.Vector3();
const _fpB = new THREE.Vector3();
const _fpC = new THREE.Vector3();
const _fpD = new THREE.Vector3();
const _fpE = new THREE.Vector3();

export { armsPose, fpShoulderReset, _rF, _rA, reinPose, fistPoint, ROD_GEO, ROD_MAT, straightWrist, GUN_BUTT, _fpA, _fpB, _fpC, _fpD, _fpE };

// 12/16 kaito「弓を放つ時の体の姿勢・鉄砲の構え方が人間から離れている」（docs/specs/weapon_motion_1216.md・手本は射法八節と火縄銃の頬付け）
//   ①鉄砲：狙う間（火蓋を切る〜放つ）は半身になり（左の肩を的へ約 40°）、台尻の端を右の頬へ当てる（頬付け・肩付けにしない）。前は膝つき・坂で手の下げと体の下げが合わず、
//     筒が頬より 20cm 余り低い胸の前に来て、両腕を前へ突き出していた（天王寺の膝台：頭の骨 116cm・台尻 92cm）。
//   ②弓：引き分け〜会は、胸を的へ横に開き（左の肩を的へ。胸の向きを約 70° 右へ）、矢筈を右の頬・口の高さへ付ける（口割り・頬付け）。
//     前は肩が的に正対し、矢筈が頭の骨より 17cm 低い肩の高さ・頭の後ろ 29cm で、胸の前で押して見えた。
//   得物ごと動かし、左手の置き所（u.lh）・右手の行き先（u.bowR）も同じだけ動かす（手が得物から離れない）。筒・弓の向き・狙い・当たり・時計は変えない。
//   近い徒歩の兵と三人称の本人（一人称・馬上・遠い人は前のまま）。頭の骨から毎コマ測るので、立ち・膝つき・坂のどれでも頬へ来る（同じ所へ寄せるだけで積もらない）
const _ck = new THREE.Vector3(), _ck2 = new THREE.Vector3();
function cheekLock(h, u, hd, B, w, dt) {
  const gun = w === 'gun';
  let want = 0;
  if (gun) want = u.gunPh === 'aim' || u.gunPh === 'fire' ? 1 : u.gunPh === 'kiri' ? 0.7 : 0;
  else if (u.bowR) want = u.bowPh === 'kai' ? 1 : u.bowPh === 'draw' ? clamp01((u.bowDraw || 0) * 1.4) : 0;
  h.ckK = (h.ckK || 0) + (want - (h.ckK || 0)) * Math.min(1, dt * 9);
  // 弓の胴造り：打起しから胸を開き始め、引き分け・会で横、残心は開いたまま一拍、休めで戻す
  if (!gun) {
    const kw = u.bowPh === 'draw' || u.bowPh === 'kai' ? 1 : u.bowPh === 'raise' ? 0.6 : u.bowPh === 'zanshin' ? 0.8 : 0;
    h.kyuK = (h.kyuK || 0) + (kw - (h.kyuK || 0)) * Math.min(1, dt * (kw ? 6 : 3));
    // rotWorld の上回りの正は胸を左へ向ける（右の肩が前へ出る）。会は胸を右へ向けて左の肩を的へ（測った胸の向き：前 +3° → 約 -70°）
    if (h.kyuK > 0.01 && B.Spine && B.Spine1 && B.Spine2) {
      const t = h.kyuK;
      if (KAMAE1230 && !globalThis.__kamaeOff && B.Hips) { rotWorld(B.Hips, _up, -1.2 * t); rotWorld(B.Spine, _up, -0.13 * t); rotWorld(B.Spine1, _up, -0.12 * t); rotWorld(B.Spine2, _up, -0.1 * t); }   // 合計 −1.55 のうち 1.2 を腰（足踏み）へ
      else { rotWorld(B.Spine, _up, -0.5 * t); rotWorld(B.Spine1, _up, -0.55 * t); rotWorld(B.Spine2, _up, -0.5 * t); }
    }
  }
  const k = h.ckK;
  if (k < 0.01) return;
  // 鉄砲の半身（立放・膝台）：狙う間は胸を右へ開いて左の肩を的へ出し（約 40°）、左手が筒の下へ届く。顔は的へ戻す（首と頭で打ち消す）
  if (gun && KAMAE1230 && !globalThis.__kamaeOff && B.Hips && B.Spine && B.Neck) { rotWorld(B.Hips, _up, -0.55 * k); rotWorld(B.Spine, _up, -0.08 * k); rotWorld(B.Spine1, _up, -0.07 * k); rotWorld(B.Neck, _up, 0.4 * k); rotWorld(B.Head, _up, 0.3 * k); }   // 合計 −0.70 のうち 0.55 を腰（足から半身）へ
  else if (gun && B.Spine && B.Spine1 && B.Spine2 && B.Neck) { rotWorld(B.Spine, _up, -0.22 * k); rotWorld(B.Spine1, _up, -0.25 * k); rotWorld(B.Spine2, _up, -0.23 * k); rotWorld(B.Neck, _up, 0.4 * k); rotWorld(B.Head, _up, 0.3 * k); }
  hd.updateWorldMatrix(false, true);
  // 頬：頭の骨（首の上）から右へ・前へ・少し上。鉄砲は台木の上の縁、弓は矢筈の所
  B.Head.getWorldPosition(_ck);
  _ck.addScaledVector(_right, gun ? 0.07 : 0.06).addScaledVector(_fwd, gun ? 0.06 : 0.08); _ck.y += gun ? 0.03 : 0.02;
  if (gun) { _ck2.set(0, 0.03, -GUN_CHEEK); u.wpn.localToWorld(_ck2); }
  else _ck2.copy(u.bowR).applyMatrix4(hd.parent.matrixWorld);
  hd.parent.worldToLocal(_ck); hd.parent.worldToLocal(_ck2);
  _ck.sub(_ck2).multiplyScalar(k);
  if (_ck.lengthSq() > 0.36) _ck.setLength(0.6);   // 体の向きが飛んだコマでも、得物を大きく跳ばさない
  hd.position.add(_ck);
  if (u.lh) { u.lh[0] += _ck.x; u.lh[1] += _ck.y; u.lh[2] += _ck.z; }
  if (!gun) u.bowR.add(_ck);
  hd.updateWorldMatrix(false, true);
  if (h.gset) { h.gset[0] = hd.position.x; h.gset[1] = hd.position.y; h.gset[2] = hd.position.z; }
}
