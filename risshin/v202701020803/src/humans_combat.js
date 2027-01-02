// 人の処理：装備の動き。外部向けの入口は humans.js。
import { flag1227, t3Side, t3On } from './motion1227.js';   // 12/28 動きの旗は束の一か所（BUNDLE）を読む
import { crowdSweep, PART_BONE } from './humans_crowd_geometry.js';
import { reduceMotion, MEM_TIGHT } from './settings.js';
import { crowdGeos, memTight, crowdShapes, SRC, isNamed, HUM, restMatrix, m0, XB, m1, kusaPlates } from './humans_shared.js';
import { ARMY, WORLD } from './humans_context.js';
import { disposeShGeo, BODY_SHADOW_CAMERA, shadowGeoOf } from './humans_lod.js';
import { DM } from './humans_armor.js';
import { RIDE, thrustOut } from './units.js';
import { thrustClass, THRUST_FORM } from './weapon_reality.js';
import { fpLift } from './humans_grip.js';
import { _fpA, _fpB, _fpC, _fpE, _fpD, GUN_BUTT } from './humans_arms.js';
import { clamp01, rotWorld, _right, _fwd, _up, ease, chainBegin, chainEnd } from './humans_pose.js';
import { HORO_TOP, HORO_BACK, HORO_BIG } from './units_model.js';
import * as THREE from 'three';
import { WIND_STATE } from './world.js';
import { HR } from './humans_horse_model.js';
import { shPick } from './k1231_sh.js';

// 長く使われていない束の形を手放す（開戦後に増える姿の種類ごとの形が、戦の間ずっと積み上がらないように）
let crowdSweepAt = 0;
function resetCrowdSweep() {
  crowdSweepAt = 0; crowdSweep.keys = null; crowdSweep.left = 0; crowdSweep.used = null;
}
function sweepCrowdGeos(now) {
  // 携帯（MEM_TIGHT）も巡回する。前は止めていて、姿の種類ごとの形（crowdGeos・crowdShapes）が戦の間ずっと増え続けた
  //   （10/31 c_leak2：姉川 3 分で 64→217 個・15→60MB。設楽原・三木も同じ）。着ている人（貸出待ちも）の形は残し、GPU からも外さない
  const work = crowdSweep;
  if (!work.keys) {
    if (now - crowdSweepAt < 5000) return;
    crowdSweepAt = work.at = now;
    work.keys = crowdGeos.keys(); work.left = crowdGeos.size;
    // 今だれか（見えていない人も）が着ている形は表に残す（外すと二重に作られる。h.cg）。巡回の初めに一度だけ集める
    const used = work.used || (work.used = new Set()); used.clear();
    if (ARMY) for (const u of ARMY.units) { const h = u.human; if (h && h.cg) for (const g of h.cg) used.add(g); }
    for (const h of humans) if (h.cg) for (const g of h.cg) used.add(g);
  }
  // 五秒ごとの全消去を重ねない。調べる数は三十二、返す数は四つ。半ミリ秒を超えたら次のコマへ。
  // 鍵だけを巡回し、候補の写しや [鍵, 形] の配列を毎回作らない。
  const t0 = performance.now(), idle = MEM_TIGHT ? 45000 : 20000;   // iPhone も 20 秒（8 秒では返した形をすぐ作り直し、そのごみが WebContent を押した。鍵が中身になったので同じ姿は一つ。10/21）
  let scanned = 0, freed = 0;
  while (work.left > 0 && scanned < 32 && freed < 4) {
    const next = work.keys.next();
    if (next.done) { work.left = 0; break; }
    work.left--; scanned++;
    const key = next.value, g = crowdGeos.get(key);
    // 巡回の途中で使われた形と、巡回開始後に作った形は残す。
    if (g?.userData && work.at - (g.userData.use || 0) >= idle) {
      if (work.used.has(g)) { if (memTight() && !MEM_TIGHT) { g.dispose(); disposeShGeo(g); } continue; }   // 着ている人がいる形は表に残し、GPU の分だけ返す（描けば three が送り直す）
      g.dispose(); disposeShGeo(g); crowdGeos.delete(key);
      freed++;
    }
    if (performance.now() - t0 >= 0.5) break;
  }
  if (work.left === 0) {
    work.keys = null; work.used.clear();
    // 形（crowdShapes）は姿の組み合わせごとに増え続けていた（森部 2.5 分で 209 個・62MB。GPU へも同じだけ）。
    //   今どの束の形からも使われず、長く（iPhone 20 秒・ほか 60 秒）使っていない形は手放す（また要れば作り直す）
    if (crowdShapes.size > 24) {
      const live = new Set();
      for (const g of crowdGeos.values()) if (g && g.userData) live.add(g.userData.shapeKey);
      const keep = 60000;   // iPhone も 60 秒（作り直しのごみを減らす。10/21）
      for (const [sk, sh] of crowdShapes) if (!live.has(sk) && now - (sh.use || 0) > keep) crowdShapes.delete(sk);
    }
  }
}
function humanShadowLod(scene, shadow) {
  if (WORLD?.scene !== scene || (shadow && false)) return;
  for (const h of humans) {
    const m = h.body;
    if (shadow) {
      if (!h.root.visible || !h.u?.shOn) continue;   // 選ばれた近くの兵だけ、影の形を軽くする
      if (m.castShadow) { h.bodyScreenGeometry = m.geometry; m.onBeforeRender(null, scene, BODY_SHADOW_CAMERA); }
      // K732⑥（11/30）：K697 の体も影では中の形（3,000 三角）へ。影では onBeforeRender が呼ばれず、画面で選んだ近い形（12,000）のまま影に描いていた
      const k6 = h.parts.k697;
      if (k6 && k6.castShadow && k6.visible && k6.onBeforeRender && !window.__apx?.shfull) k6.onBeforeRender(null, scene, BODY_SHADOW_CAMERA);
      // K744 侍（12/1）：当世具足の形（k705。名のある武将と名の無い侍）も影では中の形（5,000 三角）へ。前は画面で選んだ近い形（18,500）のまま影に描いていた
      const k7 = h.parts.k705;
      if (k7 && k7.castShadow && k7.visible && k7.onBeforeRender && !window.__apx?.shfull) k7.onBeforeRender(null, scene, BODY_SHADOW_CAMERA);
      // 具足・胴丸も影では升でまとめた軽い形（影の画素 2cm に合わせた 3〜4cm の升。輪郭は同じ）。画面用の形は描き終えたら戻す
      //   （影では onBeforeRender が呼ばれず、画面で選んだ細かい形（具足 1 万・胴丸 4 万の三角）をそのまま影にも描いていた。10/21 熱）
      const ar = h.parts.armor;
      if (window.__apx?.shfull) continue;   // x_shfull：試しで切る（前と比べる）
      if (ar && ar.castShadow && ar.visible && h.cg) {
        const base = h.lodFar || h.loanedDomaru ? h.geoFar : h.cg[1];
        let g = base && shadowGeoOf(base);
        if (g && ar.userData.humanBoneMap) g = ar.userData.humanBoneMap(g);
        if (g && g !== ar.geometry) { h.armorScreenGeometry = ar.geometry; ar.geometry = g; }
      }
      const dm = h.parts.domaru;
      if (dm && dm.castShadow && dm.visible && DM) {
        let g = shadowGeoOf(DM.lo);
        // 影の形も、着せた時と同じ骨番号へ。元の番号では手足の影が原点へ伸びる。
        if (dm.userData.humanBoneMap) g = dm.userData.humanBoneMap(g);
        if (g !== dm.geometry) { h.domaruScreenGeometry = dm.geometry; dm.geometry = g; }
      }
    } else {
      if (h.bodyScreenGeometry) { m.geometry = h.bodyScreenGeometry; h.bodyScreenGeometry = null; }
      if (h.armorScreenGeometry) { h.parts.armor.geometry = h.armorScreenGeometry; h.armorScreenGeometry = null; }
      if (h.domaruScreenGeometry) { h.parts.domaru.geometry = h.domaruScreenGeometry; h.domaruScreenGeometry = null; }
    }
  }
}   // 鉄砲の握りから台尻の端まで（units.js の形）
const WALK1227 = flag1227('walk1227');   // 12/27 歩き方（docs/specs/walk_mocap_1227.md）
function gripPose(h, dt) {
  if (window.__apx?.noskin && h.poseReady) return;
  h.skelDirty = true;
  const u = h.u, hd = u.hand, w = u.wpnKind || u.lookWeapon;
  // 一人称の本人（u.fpk：player.js が 0〜1 で渡す）は、馬上でも手を見える所へ寄せる
  const fp = u.isPlayer && (u.fpk || 0) > 0.01;
  if (!hd || !u.alive || !u.wpn || (u.mounted && !fp && !h.fpOff && !(w === 'sword' && (u.swing || h.swd)))) return;
  // units.js がこのコマに構えを置き直していなければ（画面の外など）、前のコマの置き直しのまま（二重にずらさない）
  const G = h.gset;
  if (G && hd.position.x === G[0] && hd.position.y === G[1] && hd.position.z === G[2] && hd.rotation.x === G[3]) return;
  // 前のコマに一人称で寄せた分は、units.js が置き直さなかった成分から引いて戻す（寄せが積み重ならない）
  const F = h.fpOff;
  if (F) { if (hd.position.y === F.ly) hd.position.y -= F.dy; if (hd.position.z === F.lz) hd.position.z -= F.dz; if (hd.position.x === F.lx) hd.position.x -= F.dx; h.fpOff = null; }
  if (!u.mounted && !(w === 'spear' && u.woundRest > 0.01)) gripSet(h, u, hd, w, dt);
  else if (w === 'sword') swordGrip(h, u, hd, dt);
  // 一人称で槍を受けに構える時は、穂先を上げすぎない（前の左手が顔の前へ来て目をふさがない）
  if (fp && w === 'spear' && hd.rotation.x < -0.5) hd.rotation.x += (-0.5 - hd.rotation.x) * u.fpk;
  if (fp) {
    // 一人称：手と武器をいっしょに、目の少し下・少し前へ寄せる（FPS の手のように。三人称の形は変えない）
    // 馬上の人は肩が低い（armsPose で手を 0.18 下げる）。一人称では武器の方を手へ下ろし、手と柄を離さない
    const base = u.mounted ? -0.18 : 0;
    const eyeY = 1.62 + (u.mounted ? RIDE.y - 0.18 : 0);
    // 槍・鉄砲は前の左手が目に近いので、前への寄せは左手の所で測る（寄せすぎて左手が届かなくならない）
    const long = w === 'spear' || w === 'gun';
    const L = long ? fpLift(hd.position.y + base, hd.position.z + 0.22, eyeY - 0.08, u.fpk, 0.28, 0.2) : fpLift(hd.position.y + base, hd.position.z, eyeY, u.fpk);
    // 持ち上げは半分だけ：手と武器は画面の下の端に小さく見せる（前をふさがない。kaito 11/2 V）
    let dy = L[0] * 0.5 + base * u.fpk, dz = L[1], dx = 0;
    // 刀を振りかぶる時は、手を頭の上まで上げずに右の肩の前で止める（籠手が画面の下半分をふさがない）
    const top = hd.position.y + base + dy - 1.28;
    if (w === 'sword' && top > 0) { dy -= top * 0.65 * u.fpk; dx += Math.min(0.3, top * 0.9) * u.fpk; dz += Math.min(0.12, top * 0.4) * u.fpk; }
    // 刀を振る間は、手を目の高さより十分下・腕の長さほど前に保つ（振り下ろす腕の籠手が目の前をふさがず、刃の弧が見える）
    if (w === 'sword' && (u.swing || u.pAtk)) {
      const y1 = hd.position.y + base + dy, z1 = hd.position.z + dz, capY = eyeY - 0.3;
      const capY2 = capY + 0.02;
      if (y1 > capY2) dy -= (y1 - capY2) * u.fpk;
      if (z1 < 0.74) dz += (0.74 - z1) * u.fpk;
      dx += 0.1 * u.fpk;
    }
    // 鉄砲は筒を右へ少し寄せる（支える左の前腕が画面の真ん中をふさがない）
    if (w === 'gun') dx -= 0.1 * u.fpk;
    // 槍は狭い視野の下側へ手と袖を残す（前の左腕で中央をふさがない）
    if (w === 'spear') { dy -= 0.06 * u.fpk; dx -= 0.08 * u.fpk; }
    // 弓は弓手を少し下げ、左へ開く（伸ばした左の籠手が画面の左半分をふさがない）
    if (w === 'bow') { dy -= 0.1 * u.fpk; dx -= 0.14 * u.fpk; }
    // 手は目から離して画面の下の方へ（目の前 0.4m の籠手が黒い塊になって前をふさがない。十五の3・BW）
    if (!u.mounted && !(w === 'sword' && (u.swing || u.pAtk))) { dy -= 0.26 * u.fpk; dz += 0.14 * u.fpk; }
    // 握りが右の肩から腕の長さより遠い時は、肩の方へ引き寄せる（腕が届かず、拳が柄から離れて武器だけ浮いて見えない。馬上で多い）
    const RB = h.bones;
    if (u.mounted && w !== 'bow' && RB && RB.RightArm && RB.RightForeArm && RB.RightHand && hd.parent) {
      hd.parent.updateWorldMatrix(true, false);
      const sp = hd.parent.worldToLocal(RB.RightArm.getWorldPosition(_fpA)), ep = hd.parent.worldToLocal(RB.RightForeArm.getWorldPosition(_fpB)), wp = hd.parent.worldToLocal(RB.RightHand.getWorldPosition(_fpC));
      const reach = (sp.distanceTo(ep) + ep.distanceTo(wp)) * 0.9;
      _fpC.set(hd.position.x + dx - sp.x, hd.position.y + dy - sp.y, hd.position.z + dz - sp.z);
      // 馬上：拳は右の肩から前へ（少し内・少し下）腕を伸ばした所へ（目の真横に来て画面の外へ出ない）
      if (u.mounted && w !== 'bow' && !u.swing && !u.pAtk) {
        // 世界の向きで決める（握りの親の軸は体の前と揃わないことがある）
        const sw = RB.RightArm.getWorldPosition(_fpE), ew = RB.RightForeArm.getWorldPosition(_fpD), rw = sw.distanceTo(ew) + ew.distanceTo(RB.RightHand.getWorldPosition(_fpC));
        const fx = Math.sin(u.heading), fz = Math.cos(u.heading);
        let cx = u.pos.x - sw.x, cz = u.pos.z - sw.z; const cl = Math.hypot(cx, cz) || 1; cx /= cl; cz /= cl;
        _fpD.set(sw.x + fx * rw * 0.85 + cx * 0.12, sw.y - 0.06, sw.z + fz * rw * 0.85 + cz * 0.12);
        hd.parent.worldToLocal(_fpD);
        const tx = _fpD.x, ty = _fpD.y, tz = _fpD.z;
        dx += (tx - (hd.position.x + dx)) * u.fpk; dy += (ty - (hd.position.y + dy)) * u.fpk; dz += (tz - (hd.position.z + dz)) * u.fpk;
        _fpC.set(hd.position.x + dx - sp.x, hd.position.y + dy - sp.y, hd.position.z + dz - sp.z);
      }
      const L = _fpC.length();
      if (L > reach && reach > 0.1) { const k = (1 - reach / L) * u.fpk; dx -= _fpC.x * k; dy -= _fpC.y * k; dz -= _fpC.z * k; }
    }
    // 一人称の込め直し：筒を立てて目の前をふさがないよう、体の前で斜めに下げ、筒口を画面の下の右寄りへ（台尻は腿の上）
    const rl = w === 'gun' && FP_RELOAD.has(u.gunPh);
    h.fpRl = (h.fpRl || 0) + ((rl ? 1 : 0) - (h.fpRl || 0)) * Math.min(1, dt * 6);
    // 一人称で担いだ鉄砲は、筒先を立てずに前へ寝かせる（筒が画面を縦に割って前をふさがない）
    if (w === 'gun' && (u.gunPh === 'carry' || u.gunPh === 'ready') && hd.rotation.x < -0.3) hd.rotation.x += (-0.3 - hd.rotation.x) * u.fpk;
    if (h.fpRl > 0.01 && RB && RB.Head && hd.parent) {
      // 目（頭の骨）から測る：筒口は目の前 0.7m・右へ 0.16m・下へ 0.24m（馬上は目を 0.16m 上げてあるので 0.08m）、筒は 35° ほど立てる
      // 一人称の体は描く間だけ左右に映す（player.js fpHide）ので、画面の右は体の左（-右）の側で置く
      const k = h.fpRl * u.fpk, ang = 0.6, fx = Math.sin(u.heading), fz = Math.cos(u.heading);
      hd.parent.updateWorldMatrix(true, false);
      RB.Head.getWorldPosition(_fpA);
      const dn = u.mounted ? 0.08 : 0.24, ca = Math.cos(ang), sa = Math.sin(ang);
      _fpA.x += fx * 0.7 + fz * 0.16 - fx * ca * 1.02; _fpA.z += fz * 0.7 - fx * 0.16 - fz * ca * 1.02; _fpA.y += 0.075 - dn - sa * 1.02;
      hd.parent.worldToLocal(_fpA);
      dx += (_fpA.x - (hd.position.x + dx)) * k; dy += (_fpA.y - (hd.position.y + dy)) * k; dz += (_fpA.z - (hd.position.z + dz)) * k;
      hd.rotation.x += (-ang - hd.rotation.x) * k;
    }
    hd.position.x += dx; hd.position.y += dy; hd.position.z += dz;
    const off = h.fpOffCache;
    off.dx = dx; off.dy = dy; off.dz = dz;
    off.lx = hd.position.x; off.ly = hd.position.y; off.lz = hd.position.z;
    h.fpOff = off;
  }
  // 技（u.tech）：武器の置き所と向きを、技の型に沿って動かす（腕は armsPose がその握りへ付いて行く）
  if (u.tech && !u.mounted) techHand(u, hd);
  const set = h.gset;
  set[0] = hd.position.x; set[1] = hd.position.y; set[2] = hd.position.z; set[3] = hd.rotation.x;
}
// 一人称で筒を斜めに下げて込める手順（units.js の RELOAD の前半）
const FP_RELOAD = new Set(['lower', 'powder', 'ball', 'ram']);
function gripSet(h, u, hd, w, dt) {
  if (w === 'spear') {
    const g0 = h.grip0 || (h.grip0 = { x: hd.position.x, y: hd.position.y });
    const wp = u.wpn;
    // 待つ・歩く（構えていない）時は槍を立てる
    const still = !(u.spearSupport > 0.01) && !(u.contactBrace > 0.1) && !u.atk && !u.pAtk && !(u.isPlayer && u.target?.alive) && !u.swing && !(u.strikeT > 0) && !(u.cheer > 0) && !(u.guard || u.guardFlash > 0 || u.guarding > 0) && !(u.sweepT > 0);
    // units.js が槍を立てたまま（駆ける・的を見ている）なら、構えの握り（右手を胸の高さへ振り上げ、左手を柄の先へ）にしない。
    //   立てた柄の先へ左手を伸ばすと、両手が頭の上へ上がった崩れた姿になる（稲生の味方の長柄。10/24）
    // 11/22 K618：units.js が槍を立てている（-1.05 より上向き）のに、相手がいる・受けの構えなどで still が外れると、構えの握り（右手を後ろ上へ・左手を柄の上）になり、
    //   左腕が胸の前を横切って右肩の上へ伸び、右手首が 170 度捻れて胴に刺さって見えた（姉川の足軽）。突き・振り・叩きの間でなければ、立て槍の握りにする
    const upright = hd.rotation.x < -1.05 && !u.atk && !u.pAtk && !u.swing && !(u.strikeT > 0) && !(u.cheer > 0) && !(u.sweepT > 0);
    const calm = upright || still && hd.rotation.x < -0.4 && (hd.rotation.x < -1.05 || !u.poseTarget?.alive && ((h.spd || 0) < 2.6 || u.spearRear || u.isPlayer && !u.target) && (!u.target || u.spearRear));   // 11/8 critic60（四4・稲生 f_14・f_18）：本人が相手なしに駆ける時も槍を立てて持ち、後ろ向きに水平に抱えない
    if (h.upK == null || !(h.upK <= 1)) h.upK = calm ? 1 : 0;   // 12/04 1.11：初めのコマに 1+1=2 になり、槍が握り所の倍も先へ出たまま残った（中ほどの兵）
    h.upK += ((calm ? 1 : 0) - h.upK) * Math.min(1, dt * 5);
    const k = h.upK, s = h.seed;
    // 構え：右手は右の腰（体の少し後ろ・腰骨の高さ。槍術の中段は手元を胸へ上げない）、槍は units.js の向きのまま。叩きで振り上げる時は手も上がる
    const raise = Math.max(0, -hd.rotation.x - 0.25) * 0.28;
    const close = u.isPlayer || h.near || u.focusD <= 15;
    // 突き出す時は、右手を柄の線に沿って前へ（穂先の高さのまま一直線に）押し出し、手元を体の真ん中へ絞る
    const ez0 = hd.position.z - 0.18;
    // 踏み込んで腰が沈む分だけ手元も下げる（手が顔の前へ上がらない）
    const sink = h.atkB ? 0.1 * h.atkB.L + 0.05 * h.atkB.W : 0;
    // 二列目の頭越しの構えも、共通のばねでならした高さを一度だけ渡す。
    const ex = 0.2 + (s - 0.5) * 0.03 - Math.max(0, ez0) * 0.12, ey = 1.0 + (s - 0.5) * 0.06 + raise + (u.spLift || 0) + ez0 * Math.sin(-hd.rotation.x) * 0.9 - sink, ez = close ? Math.max(0.22, hd.position.z - 0.16) : hd.position.z - 0.16;
    // 立て槍：右手は胸の右、穂先を少し前へ。歩く・走るほど前へ傾ける
    const mv = Math.min(1, (u.moving || 0) / 1.4);
    // 立てた槍も握り直す：同じ腕の骨と握り合わせを使い、手元を少し上げて戻す
    const regrip = calm && u.idl && u.idl.a === 'regrip' ? Math.sin(clamp01(u.idl.k / u.idl.d) * Math.PI) : 0;
    // 12/27 walk1227：歩く間の立て槍は、右手を胸の右（1.2m）でなく腰の右（肘を下ろして柄を脇に引き付ける）へ。左手は柄から離して歩みに振る（humans_arms.js）。?walk1227=1 の時だけ
    const w27 = WALK1227 && !u.isPlayer && !u.mounted ? clamp01(((h.spd || 0) - 0.3) / 0.8) : 0;
    const ux = 0.23 + 0.02 * w27, uy = 1.2 + (s - 0.5) * 0.04 + regrip * 0.055 - 0.2 * w27, uz = (close ? 0.24 : 0.1) * (1 - 0.6 * w27), urx = -1.47 + 0.06 * s + 0.25 * mv * (1 - 0.6 * w27) + regrip * 0.12 + (u.passCarry || 0);
    // 12/31 K1756-94 田野「味方が同じ姿で大勢並ぶ」：歩く長柄の四割（k1231_sh.js shPick＝焼いた兵は crowd_vat.js の walkSh で同じ者）は柄を肩へ担ぐ斜め（約 46〜52°）で運ぶ。
    //   焼く作り物は u._carrySh。止まる・構えると立て槍へ戻る（w27 と同じ速さの重み）。?k1231sh=0 で前
    const shc = w27 > 0 && (u._carrySh || shPick(u.id)) ? w27 : 0;
    const urxS = shc ? urx + (-0.82 - 0.1 * s - urx) * shc : urx;
    hd.position.set(ex + (ux - ex) * k, ey + (uy - ey) * k, ez + (uz - ez) * k);
    if (k > 0.001) {
      hd.rotation.x += (urxS - hd.rotation.x) * k;
      hd.rotation.y = hd.rotation.y * (1 - k) + (u.passCarry || 0) * .6 * k;
      // 石突が地面の少し上に来るよう、柄の握る所をずらす
      const butt = wp.userData.butt ?? -1.5, sp = Math.sin(-hd.rotation.x);
      const slide = Math.max(-0.3, Math.min(0.9, (0.05 - hd.position.y) / Math.max(0.3, sp) - butt));
      wp.position.z += (slide - wp.position.z) * k;
    }
  } else if (w === 'sword') {
    swordGrip(h, u, hd, dt);
  } else if (w === 'gun' && u.gunPh === undefined && !u.isPlayer && u.cd > 0.6 && !u.atk && (u.moving || 0) < 0.6) {
    // units.js が込め直しの形を出さない時（下の gunReload）：筒を立てて台尻を地面へ
    hd.rotation.x = -1.45;
    hd.position.y = 0.04 + GUN_BUTT * Math.sin(1.45);
  } else if (w === 'gun' && (u.gunPh === 'ready' || u.gunPh === 'kiri')) {
    // 構え：銃を腰の前に引き寄せる（腕を前へ突き出さない）
    hd.position.z -= 0.09; hd.position.x -= 0.02;
    if (u.lh) { u.lh[0] -= 0.02; u.lh[2] -= 0.09; }
  } else if (w === 'gun' && u.lh && (u.gunPh === 'lower' || u.gunPh === 'powder' || u.gunPh === 'ball' || u.gunPh === 'ram')) {
    // 台尻を地面へ：筒を立てたまま下げる。左手の置き所（u.lh）も同じだけ下げる
    const sp = Math.sin(Math.max(0.3, -hd.rotation.x));
    const dy = Math.min(0, 0.04 + GUN_BUTT * sp - hd.position.y);
    hd.position.y += dy;
    u.lh[1] += dy;
  }
}
// 人をやめる時は、握りを units.js の所へ戻す
function gripReset(h) {
  const u = h.u;
  if (h.dg0 && u.hand) { u.hand.position.copy(h.dg0); h.dg0 = null; }
  if (h.mtMat && u.hand) { u.hand.matrixAutoUpdate = true; h.mtMat = false; }   // 馬上で行列だけ下げた得物の束（humans_arms の F11）を元へ
  if (h.grip0 && u.hand) { u.hand.position.x = h.grip0.x; u.hand.position.y = h.grip0.y; h.upK = 0; }
  h.gset[0] = NaN;
}
const KURA_OLD = typeof location !== 'undefined' && /[?&]k1231kura=0/.test(location.search);
const RIDE_LEG = typeof location === 'undefined' || !/[?&]rideleg=0/.test(location.search);
const RIDE_LEGS = ['LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'];
const _legR = new THREE.Vector3(), _legF = new THREE.Vector3();
function rideHuman(h, dt) {
  const u = h.u, B = h.bones;
  const H = u.horse && u.horse.userData.horse;
  const spd = H ? H.speed || 0 : h.spd;
  // 駆ける度合い（0 並足〜1 駆け足・襲歩）。ならして、急に姿が変わらないように
  const named = isNamed(h.look) || u.isPlayer;
  const stand = clamp01((spd - 4.5) / 3.5) * (named ? 1 : 0.8);
  h.stand = (h.stand || 0) + (stand - (h.stand || 0)) * Math.min(1, dt * 3);
  const st = h.stand;
  // 脚（11/1 手本 ref7_kiba）：腰を鞍に落とし、腿は前へ出して馬の腹を挟み、膝を曲げて脛は鐙へ真下に下ろす。
  //   突っ立った棒の脚（腿が縦・膝が伸びる）にしない。駆ける時は膝をもう一段曲げて弾みを吸う
  // K742 騎馬武者（12/1 iMac 家の係）：乗っている間も下には待つ動き（重さを片足へ移す立ち姿）が流れていて、その上に馬上の曲げを足していたので、
  //   左右の足がそろわず、片足が馬の腹の真下（鞍の中心から 2cm）・もう片足が 54cm 後ろへ出た（docs/status/k744/kiba_ashi_*）。脚の四つの骨を立ち姿へ戻してから曲げる。?rideleg=0 で前（脚の向きも前へ）
  if (RIDE_LEG && SRC.restQ) for (const nm of RIDE_LEGS) { const b = B[nm], r = SRC.restQ[nm]; if (b && r) { b.quaternion.copy(r); b.updateMatrix(); } }
  // 脚の曲げの向きは鞍（u.seat）から取る：humans_animate.js の _right・_fwd は兵の根元（u.mesh）から取っていて、乗っている間は鞍とずれ、
  //   「腿を前へ・外へ」が横・後ろへの曲げになった（上体の曲げはその向きで合わせてあるので、そのまま使う）
  let LR = _right, LF = _fwd;
  if (RIDE_LEG && u.seat) {
    const se = u.seat.matrixWorld.elements, mir = u.mesh.matrixWorld.determinant() < 0 ? -1 : 1, sm = u.seat.matrixWorld.determinant() < 0 ? -1 : 1;
    LR = _legR.set(se[0], se[1], se[2]).normalize().multiplyScalar(mir); LF = _legF.set(se[8], se[9], se[10]).normalize().multiplyScalar(sm);
  }
  const thF = -0.92 - 0.12 * st, kn = 1.12 + 0.28 * st;
  chainBegin(2);   // 12/18 F41（?f41bone=1）：rotWorld だけが続く間は、正しいと分かった親の辿りを省く（humans_pose.js）
  rotWorld(B.RightUpLeg, LR, thF); rotWorld(B.LeftUpLeg, LR, thF);
  rotWorld(B.RightUpLeg, LF, 0.55); rotWorld(B.LeftUpLeg, LF, -0.55);
  rotWorld(B.RightLeg, LR, kn); rotWorld(B.LeftLeg, LR, kn);
  // K742：脛の内への戻しは、鞍の向きで曲げると足が馬の腹の内（鞍の中心から 10cm）へ入ったので弱める（足は馬の腹の外、膝の下の鐙へ）
  const shinIn = RIDE_LEG ? 0.2 : 0.55;
  rotWorld(B.RightLeg, LF, -shinIn); rotWorld(B.LeftLeg, LF, shinIn);
  // 鐙に踏ん張る：踵を下げ、足裏を鐙の舌に平らに乗せる
  if (B.RightFoot) { rotWorld(B.RightFoot, LR, -0.3 - 0.1 * st); rotWorld(B.LeftFoot, LR, -0.3 - 0.1 * st); }
  chainEnd();
  // 腰の高さを鞍へ（鞍の上に浮かさず、腰を落として座る）。馬の背の上下・前後の揺れは、乗り手の入れ物（u.seat）が鞍の骨からそのまま受ける
  h.model.position.y = RIDE.y + 0.71 - SRC.rest.Hips.y - 0.05;
  h.model.position.z = 0;
  // 鞍の傾き（竿立ちで前が上がる）：上体は前へ倒して釣り合いを取る
  const se = u.seat ? u.seat.matrix.elements : null;
  const up = se ? Math.asin(Math.max(-1, Math.min(1, se[9]))) : 0;
  // 鞍の上下の弾みを、上体が遅れて受ける（ばね）：駆けると背が波打つ
  const sy = se && Number.isFinite(se[13]) ? se[13] : 0;
  const R = h.rs || (h.rs = { y: sy, v: 0 });
  // 12/31 関所③（消える乗り手）：遠い騎馬は間引いた分をまとめて進める（dt が 0.2〜0.5 秒）。一段で解くとばねが発散して NaN になり、
  //   腰の高さが NaN のまま戻らず、乗り手の体がずっと描かれなかった。1/30 秒以下に刻んで解き、数でない値は鞍の高さから立て直す。?k1231kura=0 で前
  if (KURA_OLD) { R.v += ((sy - R.y) * 160 - R.v * 14) * dt; R.y += R.v * dt; } else {
    if (!(Math.abs(R.y - sy) < 10 && Math.abs(R.v) < 100)) { R.y = sy; R.v = 0; }
    const n = Math.min(8, Math.ceil(dt * 30)), step = n > 0 ? Math.min(dt / n, 1 / 30) : 0;
    for (let i = 0; i < n; i++) { R.v += ((sy - R.y) * 160 - R.v * 14) * step; R.y += R.v * step; }
  }
  const bob = Math.max(-0.25, Math.min(0.25, (sy - R.y) * 6));
  // 鞍の弾みは腰と膝でも受け、胴だけが折れる乗り方を避ける
  const absorb = Math.max(-.06, Math.min(.06, sy - R.y));
  h.model.position.y -= absorb * .45;
  chainBegin(3);   // 12/18 F41（?f41bone=1）：rotWorld だけが続く間は、正しいと分かった親の辿りを省く（humans_pose.js）
  rotWorld(B.RightLeg, LR, bob * .12); rotWorld(B.LeftLeg, LR, bob * .12);
  rotWorld(B.RightUpLeg, LR, -bob * .06); rotWorld(B.LeftUpLeg, LR, -bob * .06);
  chainEnd();
  // 駆ける時：鐙に踏ん張って腰を鞍から少し浮かせ、上体を前へ乗り出す。馬の一完歩ごとに上体が沈んで起きる（揺れに乗る）
  if (st > 0.01) {
    // 拍子：鞍の上下そのものから取る（K043 kaito 11/9「馬と人の動きが合っていない」）。
    //   前は駆け足の時刻＋乗り手ごとのずれで回していたので、襲歩（別の動き）や乗り手によって馬の弾みと逆に沈んでいた。
    //   鞍がゆっくり動く中心（lo）からどれだけ下にいるかで、鞍が沈む時に腰を浮かせ上体をたたむ（馬の背に乗って揺れを吸う）
    R.lo = R.lo === undefined ? sy : R.lo + (sy - R.lo) * Math.min(1, dt * 2.5);
    const hp = sy - R.lo;
    R.amp = Math.max(0.008, (R.amp || 0.02) * Math.exp(-dt * 1.5), Math.abs(hp));
    const pump = reduceMotion() ? 0 : Math.max(-1, Math.min(1, -hp / R.amp));
    h.model.position.y += (0.035 + 0.025 * pump) * st;
    rotWorld(B.Spine, _right, (0.26 + 0.07 * pump) * st);
    rotWorld(B.Spine1, _right, (0.08 + 0.03 * pump) * st);
    // 本人は襲歩で鞍の上に低く伏せる（後ろから背が大きく見える）
    const dive = u.isPlayer ? clamp01((spd - 8) / 3) : 0;
    rotWorld(B.Spine, _right, 0.12 * dive * st);
    // 前へ乗り出しても、首を起こして前を見る
    rotWorld(B.Neck, _right, -(0.26 + 0.07 * pump + 0.12 * dive) * st);
  }
  // 上体：腰から少し前へ（突っ立たない）。速いほど前へ、曲がる時は内へ、止まる時は後ろへ体を残す
  const charge = u.charging ? 0.12 : 0;
  const lean = 0.07 + Math.min(0.08, spd * 0.01) + charge - Math.min(0.2, (h.decel || 0) * 0.25) + Math.max(0, up) * 0.55;
  chainBegin(4);   // 12/18 F41（?f41bone=1）：rotWorld だけが続く間は、正しいと分かった親の辿りを省く（humans_pose.js）
  rotWorld(B.Spine, _right, lean + bob * 0.5);
  rotWorld(B.Spine2, _right, -bob * 0.35);
  rotWorld(B.Spine, _fwd, -(h.turn || 0) * 0.25);
  // 胸が揺れを受けても兜は遅れて戻る。重い具足の上体と視線を分ける。
  rotWorld(B.Neck, _right, -bob * .12);
  // 武将の背筋：並足・止まっている時は腰を据えて背を立て、胸を張る（兵より姿勢が良い）
  if (named && !u.isPlayer) { const k = 1 - st; rotWorld(B.Spine1, _right, -0.05 * k); rotWorld(B.Spine2, _right, -0.04 * k); }
  // 肩を落として肘を張る（重い具足の肩。いかり肩で突っ立った人形にしない）
  if (B.LeftShoulder && B.RightShoulder) { rotWorld(B.LeftShoulder, _fwd, -0.06); rotWorld(B.RightShoulder, _fwd, 0.06); }
  // 首を立てて顎を引く：馬上で首だけ前へ突き出すと、兜の重さで背を丸めた荷物に見える
  if (!u.isPlayer) rotWorld(B.Neck, _right, -0.2 * (1 - 0.5 * st) - lean * 0.5);
  // K697 手順3 の残り・K705③（11/29 クラウド騎馬・kaito の手本 20261007/b8548cd2.jpg＝馬上の信繁は背を立てて顔を上げる）：
  //   K697・K705 の体（MakeHuman の背骨の前への反り）は同じ骨の曲げで、止まった騎馬の腰→頭が前の人形より 18° ほど前へ倒れ（前の人形 0〜5°・K697 17〜29°）、
  //   鞍の上でうずくまって頭が低く見えた。背をその分だけ起こし、顔が上を向かないよう首で同じだけ戻す（駆ける時の乗り出しはこの上に重なる）。?k697ru=0 で前
  //   この骨の曲げでは正が背を起こす向き（腰→頭の線を馬の首の向きで量って確かめた）
  if (h.k697 && !h.k697z && K697_RIDE_UP) { rotWorld(B.Spine, _right, K697_RIDE_UP); rotWorld(B.Neck, _right, -K697_RIDE_UP * 0.8); }
  chainEnd();
  // youken A7・motion_aaa 52・53（12/04 クラウドわ）：乗り手は鞍（u.seat）にそのまま付いていて、馬の背が左右に揺れ・前後にのめると
  //   腰から頭まで一枚の板のように同じだけ傾いていた（上の弾みのばねは上下だけ）。腰は鞍に付いたまま、胸は馬の左右の揺れと
  //   前後ののめりを遅れて受け（重い上体が残る）、頭は胸よりさらに鉛直へ戻す（目の高さを保つ）。向きは世界の軸で量る（鏡の入れ物でも符号が狂わない）。?aaa53=0 で前
  if (AAA53 && u.seat && !reduceMotion()) {
    const sw = u.seat.matrixWorld.elements;
    const su = _r53u.set(sw[4], sw[5], sw[6]).normalize(), sf = _r53f.set(sw[8], sw[9], sw[10]).normalize();
    // 左右：鞍の上を前の軸のまわりで鉛直へ戻す角（鞍の傾きの逆）
    const wp = _r53p.set(0, 1, 0).addScaledVector(sf, -sf.y);
    const roll = wp.lengthSq() > 1e-6 ? Math.atan2(_r53c.crossVectors(su, wp.normalize()).dot(sf), su.dot(wp)) : 0;
    // 前後：鞍の前の向きの上下の角
    const pit = Math.asin(Math.max(-1, Math.min(1, sf.y)));
    const S = h.r53 || (h.r53 = { r: roll, rv: 0, p: pit, pv: 0 });
    const k = Math.min(dt, 0.05);
    S.rv += ((roll - S.r) * 70 - S.rv * 10) * k; S.r += S.rv * k;
    S.pv += ((pit - S.p) * 55 - S.pv * 9) * k; S.p += S.pv * k;
    const cl = (x, m) => Math.max(-m, Math.min(m, x));
    // 胸：揺れの速い所は遅れて受け、ゆっくりした傾き（横の坂）は三割だけ起こす
    const rc = cl((roll - S.r) * 0.6 + roll * 0.3, 0.22), hd = cl(roll * 0.35, 0.18);
    rotWorld(B.Spine1, sf, rc * 0.55); rotWorld(B.Spine2, sf, rc * 0.45);
    rotWorld(B.Neck, sf, hd * 0.5); rotWorld(B.Head, sf, hd * 0.5);
    // のめり：馬の背が前へ沈むと上体は残って起き、持ち上がると遅れて前へ（軸は前と上の外積＝前を上へ回す向き）
    const ax = _r53c.crossVectors(sf, _up0);
    if (ax.lengthSq() > 1e-6) {
      ax.normalize();
      const pc = cl(-(pit - S.p) * 0.55, 0.16);
      rotWorld(B.Spine1, ax, pc * 0.6); rotWorld(B.Spine2, ax, pc * 0.4);
      rotWorld(B.Neck, ax, -pc * 0.3);
    }
  }
}
const AAA53 = typeof location === 'undefined' || !/[?&]aaa53=0/.test(location.search);
const _r53u = new THREE.Vector3(), _r53f = new THREE.Vector3(), _r53p = new THREE.Vector3(), _r53c = new THREE.Vector3(), _up0 = new THREE.Vector3(0, 1, 0);
const K697_RIDE_UP = typeof location !== 'undefined' && /[?&]k697ru=0/.test(location.search) ? 0 : 0.3;
// 突き・振りの体：W 溜め（引いて腰を落とし、後ろ足に乗る）・L 突き出し／振り下ろし（前へ踏み込み、腰を切る）。
// どちらもならして（一コマで跳ばない）骨に重ねる。馬上は踏み込む代わりに鐙に立ち、上から突き・払う
// ---- 槍捌き・刀捌きの技（名前で呼ぶ：startTech(兵, '名前')） ----
// 型は時刻ごとの鍵：[時(0〜1), 手の置き所のずれ x・y・z（m、体の座標）, 武器の向きのずれ rx（負で穂先・切っ先が上）・ry（横へ振る）・rz（刃の傾き）,
//                    （槍の rx は構え（穂先を少し上げた形）からのずれ）胸のひねり tw（正で左へ）, 反り lean（正で前へ折る）, 腰の沈み drop（m）]。鍵の間は滑らかにつなぐ
const TECH = {
  // 二段突きから払い（名は元のまま。頭上で回さない）：腰を落として手元を引き、真っ直ぐ突いて速く繰り込み、
  //   もう一度突き、そのまま穂先を低く右から左へ払って中段へ戻す。突きごとに一瞬とどめる
  yari_mawashi: { dur: 1.5, w: 'spear', keys: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0.1, 0, 0.02, -0.18, -0.08, 0, 0, 0.18, -0.06, 0.06], [0.2, 0, -0.04, 0.32, 0.04, 0, 0, -0.16, 0.16, 0.1], [0.26, 0, -0.04, 0.32, 0.04, 0, 0, -0.16, 0.16, 0.1], [0.36, 0, 0.02, -0.16, -0.06, 0, 0, 0.16, -0.04, 0.07], [0.46, 0, -0.04, 0.34, 0.05, 0, 0, -0.18, 0.18, 0.11], [0.52, 0, -0.04, 0.34, 0.05, 0, 0, -0.18, 0.18, 0.11], [0.62, 0.12, -0.06, 0, 0.6, 0.8, 0, -0.4, 0.08, 0.08], [0.8, -0.18, -0.08, 0.06, 0.66, -1.0, 0, 0.5, 0.18, 0.1], [0.86, -0.18, -0.08, 0.06, 0.66, -1.0, 0, 0.5, 0.18, 0.1], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]] },
  // 払う：穂先を低く、右から左へ大きく薙ぎ払う（足を払う）。腰を落とし、胸を回し切る
  yari_harai: { dur: 0.8, w: 'spear', keys: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0.25, 0.15, -0.05, -0.05, 0.75, 0.9, 0.2, -0.5, 0.1, 0.06], [0.6, -0.2, -0.1, 0.1, 0.8, -1.1, -0.2, 0.6, 0.2, 0.1], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]] },
  // 叩き下ろす：穂先を高く振り上げ（体を反らす）、全身で打ち下ろす（腰を沈め、前へ折る）。打った後は一瞬とどめる
  yari_tataki: { dur: 0.95, w: 'spear', keys: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0.4, 0, 0.45, -0.15, -0.9, 0, 0, 0.1, -0.2, 0], [0.55, 0, -0.05, 0.2, 0.7, 0, 0, -0.05, 0.3, 0.12], [0.75, 0, -0.05, 0.2, 0.66, 0, 0, 0, 0.28, 0.1], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]] },
  // 石突きで突く：槍を回さず、穂先を肩の上へ立てて手元を前下へ押し、石突きで短く鋭く突き込む（詰め寄った敵へ）
  yari_ishizuki: { dur: 0.9, w: 'spear', keys: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0.3, 0, 0.12, -0.14, -0.95, 0, 0, 0.18, -0.04, 0.04], [0.42, 0, -0.08, 0.26, -1.0, 0, 0, -0.12, 0.18, 0.09], [0.52, 0, -0.08, 0.26, -1.0, 0, 0, -0.12, 0.18, 0.09], [0.72, 0, 0.06, -0.06, -0.6, 0, 0, 0.06, 0.02, 0.04], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]] },
  // 刀の連続斬り：袈裟（右上から左下）→ 逆袈裟（左下から右上）→ 横一文字。一太刀ごとに踏み込み、胸を切り返す
  //   振りかぶりは小さく（手を頭の上まで上げない）、一太刀ごとに振り終わりで一呼吸とどめる
  katana_renzan: { dur: 1.3, w: 'sword', keys: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0.12, 0.12, 0.28, -0.06, -1.0, 0.3, -0.6, -0.4, -0.1, 0], [0.3, -0.2, -0.1, 0.25, 0.7, -0.4, 0.6, 0.45, 0.25, 0.1], [0.5, 0.2, 0.3, 0.1, -0.9, 0.5, 0.9, -0.35, 0, 0.05], [0.65, 0.25, 0.1, 0.1, -0.2, 0.9, 1.5, -0.5, 0.05, 0.06], [0.85, -0.25, 0.1, 0.25, -0.2, -0.9, 1.5, 0.55, 0.15, 0.1], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]] },
  // 切り返し：真っ向から斬り下ろし、下で手首を返して刃を上へ向け、下から斬り上げる（間を空けずに）。
  //   刀は回さない：返した刃は斬り上げの後、手首を戻して構えの向きへ（一回りさせない）
  katana_kaeshi: { dur: 0.9, w: 'sword', keys: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0.2, 0, 0.32, -0.06, -1.0, 0, 0, 0, -0.1, 0], [0.4, 0, -0.15, 0.25, 0.8, 0, 0, 0, 0.3, 0.12], [0.52, 0, -0.16, 0.25, 0.82, 0, 2.6, 0, 0.3, 0.12], [0.72, 0.1, 0.32, 0.15, -1.0, 0.2, 2.6, -0.25, -0.1, 0.04], [0.82, 0.1, 0.3, 0.15, -0.95, 0.2, 2.5, -0.25, -0.1, 0.04], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]] },
};
const TECH_OF = { spear: ['yari_mawashi', 'yari_harai', 'yari_tataki', 'yari_ishizuki'], sword: ['katana_renzan', 'katana_kaeshi'] };
const GOU_TECH = { spear: ['yari_mawashi', 'yari_mawashi', 'yari_harai', 'yari_tataki'], sword: ['katana_renzan', 'katana_renzan', 'katana_kaeshi'] };
const TECH_NAMES = Object.keys(TECH);
// 技は籤で選ばない（kaito 12/03 youken A2・docs/specs/motion_aaa.md 42・43）：相手との間・相手の構え・味方の混み・前の技で選ぶ。
//   槍：近すぎる（一・四m 内）→ 石突きで詰め返す／相手が倒れ・膝をつく → 叩き下ろす／相手が受けを固める → 足を払う／
//       味方と肩を並べた槍衾 → 叩き（雑兵物語の「槍は叩け」）／遠い（二・六m 先）→ 二段突きで届かせる。
//   刀：相手が受けを固める → 切り返し（下から）／それ以外は連続斬り。同じ技は続けて出さない（違う手が無い時だけ続ける）。
function pickTech(u, w, gou) {
  const t = u.swing?.target || u.atk?.target || u.target || u.poseTarget;
  const last = u.lastTech;
  const L = gou ? GOU_TECH[w] : TECH_OF[w];
  let k = null;
  if (t && t.pos && u.pos) {
    const d = Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
    const guard = !!(t.guard || t.guardFlash > 0 || t.guarding > 0);
    const low = !!(t.downed || t.kneel > 0.3 || (t.stagger > 0 && !t.mounted));
    if (w === 'spear') {
      if (d < 1.4) k = 'yari_ishizuki';
      else if (low) k = 'yari_tataki';
      else if (guard) k = 'yari_harai';
      else if (u.spearSupport > 0.01 || u.contactBrace > 0.2) k = 'yari_tataki';
      else if (d > 2.6) k = 'yari_mawashi';
    } else if (w === 'sword') k = guard ? 'katana_kaeshi' : 'katana_renzan';
  }
  if (!k || (k === last && L.some((n) => n !== last))) {
    const C = L.filter((n) => n !== last && n !== k);
    k = C.length ? C[Math.floor(Math.random() * C.length)] : (k || L[0]);
  }
  u.lastTech = k;
  return k;
}
// 技を出す（兵 u、技の名前）。返す物：技の長さ（秒。知らない名前・馬上なら 0）。体の動きの形だけで、当たりは呼ぶ側が決める
function startTech(u, name) {
  const T = TECH[name];
  if (!T || !u || !u.alive || u.mounted) return 0;
  u.tech = { k: name, t: 0 };
  return T.dur;
}
function techDur(name) { return TECH[name] ? TECH[name].dur : 0; }
const _tk = new Float32Array(9);
function techAt(u) {
  const T = TECH[u.tech.k], K = T.keys, q = clamp01(u.tech.t / T.dur);
  let i = 0; while (i < K.length - 2 && K[i + 1][0] <= q) i++;
  const a = K[i], b = K[i + 1], f = clamp01((q - a[0]) / Math.max(1e-4, b[0] - a[0])), e = f * f * (3 - 2 * f);
  for (let j = 0; j < 9; j++) _tk[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * e;
  return _tk;
}
function techHand(u, hd) {
  const k = techAt(u);
  hd.position.x += k[0]; hd.position.y += k[1]; hd.position.z += k[2];
  hd.rotation.x += k[3]; hd.rotation.y += k[4]; hd.rotation.z += k[5];
}
function techBody(h, B, u) {
  const k = techAt(u);
  if (k[6]) { rotWorld(B.Spine, _up, k[6] * 0.35); rotWorld(B.Spine1, _up, k[6] * 0.4); rotWorld(B.Neck, _up, -k[6] * 0.5); }
  if (k[7]) { rotWorld(B.Spine, _right, k[7] * 0.5); rotWorld(B.Spine1, _right, k[7] * 0.4); }
  if (k[8]) {
    rotWorld(B.LeftUpLeg, _right, -k[8] * 3); rotWorld(B.LeftLeg, _right, k[8] * 4);
    rotWorld(B.RightUpLeg, _right, k[8] * 1.2); rotWorld(B.RightLeg, _right, k[8] * 3);
    rotWorld(B.LeftUpLeg, _fwd, -k[8] * 1.2); rotWorld(B.RightUpLeg, _fwd, k[8] * 1.2);
    h.model.position.y -= k[8];
  }
}
function atkPhase(u, w, out) {
  let W = 0, L = 0, tw = 0;
  const a = u.atk && !u.atk.ranged ? u.atk : u.pAtk;
  // 溜めはゆっくり（出だしと溜め切りを柔らかく）
  if (a && (a.dur || u.windup)) { W = clamp01(1 - Math.max(0, a.t) / (a.dur || u.windup)); W = W * W * (3 - 2 * W); }
  const sw = u.swing;
  // 1/02 T3：溜めの間に腰と胸を引いておく（前は振り出してから三割の間に逆へ引いていて、刀が走り終わる頃に体が回り出した）
  if (W > 0 && w === 'sword' && a) tw = -t3Side(u, a.kind) * W;
  if (sw && sw.t < sw.dur + 0.3) {
    const p = sw.t / Math.max(0.05, sw.dur);
    if (w === 'spear' && (sw.kind === 'thrust' || sw.kind === 'charge')) {
      const su = !u.mounted && (u.wpn?.userData.spec?.L ?? 9) < 4.2;
      // 突きの型（youken A2・motion_aaa 43・44）：長い突きは腰ごと深く出て体が前へ流れ、遅れて足を戻す。
      //   短い突きは手元だけで出て一足下がる。槍衾は列を崩さず小さく出て揃えて引く
      const tc = sw.kind === 'thrust' ? thrustClass(u, sw) : 'mid', TF = THRUST_FORM[tc];
      L = thrustOut(p, sw.dur, TF[2] || (su ? 0.1 : !u.mounted && (u.isPlayer || u.focusD <= 15) ? 0.14 : 0.26)) * TF[1];
      // 長い突き：伸び切った後も体が前へ流れて残り（腰が先に止まらない）、それから足を戻す
      if (tc === 'long' && p > 0.66) L = Math.max(L, TF[1] * 0.85 * (1 - clamp01((sw.t - sw.dur * 0.66) / 0.2)));
      // 短い突き：突いたら一足下がって間を切る
      if (tc === 'near' && p > 0.6) L -= 0.28 * Math.sin(clamp01((sw.t - sw.dur * 0.6) / 0.3) * Math.PI);
      // 素槍は突いたらすぐ引く：穂先を繰り込むのと一緒に腰も一足ぶん引いて間合いを切り、また構えへ出る
      if (su && p > 0.66 && tc !== 'near') L -= 0.16 * Math.sin(clamp01((sw.t - sw.dur * 0.66) / 0.24) * Math.PI);
    } else if (w === 'spear' && sw.kind === 'hook') {
      // 引き倒し：突きで踏み込み、引く時は腰を落として後ろ足へ体を預ける
      const x = clamp01(p / 0.35), y = clamp01((p - 0.4) / 0.45), r = clamp01((sw.t - sw.dur) / 0.3);
      L = (x * x * (3 - 2 * x) * (1 - y) - 0.3 * y * y * (3 - 2 * y)) * (1 - r * r * (3 - 2 * r));
    } else {
      // 振り抜いたら残心（一呼吸とどめる）、それから中くらいの速さで構えへ
      const q = clamp01(p), r = clamp01((sw.t - sw.dur - 0.08) / 0.22);
      L = p <= 1 ? Math.sin(Math.min(1, q * 1.3) * Math.PI / 2) : 1 - r * r * (3 - 2 * r); const s3 = w === 'sword' ? t3Side(u, sw.kind) : 0;
      if (s3) { const e = Math.min(1, q / 0.55); tw = s3 * (-1 + 2 * e * e * (3 - 2 * e)) * (1 - r * r * (3 - 2 * r)); }   // 1/02 T3：引いた所から、刀と同じ向きへ振り抜く
      else tw = (sw.side || 1) * (q < 0.3 ? -q / 0.3 : -1 + 2 * Math.min(1, (q - 0.3) / 0.6)) * (1 - r * r * (3 - 2 * r)); }
    W = 0;
  } else if (u.strikeT > 0 && u.isPlayer) L = Math.sin((1 - u.strikeT / 0.2) * Math.PI);
  if (u.sweepT > 0) { L = Math.max(L, Math.sin((1 - u.sweepT / 0.35) * Math.PI) * 0.7); tw = Math.sin((1 - u.sweepT / 0.35) * Math.PI * 2) * 0.8; }
  out.wantW = W; out.wantL = L; out.wantTw = tw;
}
// 刀の扱い：刃筋・残心・鎬の受け・馬上の片手斬り（units.js の手の置き所と向きに、ずれを足す）
//   振る間：刃（刀の下の側）を振る向きへ向ける。袈裟は刀を斜めに寝かせ、真っ向は立てたまま（刃筋が通る）
//   振り抜いた後：切っ先を少し下げて一呼吸とどめる（残心）
//   受け：刀を斜めに立て、刃でなく鎬（刀の側面の稜）を相手の太刀へ当てる
//   馬上：片手で、体の横へ大きく斬り下ろす。振り抜きで手首を返す
function swordGrip(h, u, hd, dt) {
  const S = h.swd || (h.swd = { roll: 0, guard: 0, zan: 0, t: 0 });
  const sw = u.swing;
  let roll = 0, zan = 0, pitch = 0, side = 0;
  if (sw) {
    const p = sw.t / Math.max(0.05, sw.dur), sd = t3Side(u, sw.kind) ? 0 : sw.side || 0;   // 1/02 T3：型の姿（army_anim.js SWK）が刃の向きを持っているので、くじの傾き（±32〜46 度）は足さない
    // 袈裟・逆袈裟（side が左右）は刀を寝かせ、真っ向（0）は立てる。振り出しから振り抜きへ、手首を返して刃筋を合わせる
    roll = sd * (0.55 + 0.25 * Math.min(1, p));
    if (p > 1) zan = Math.min(1, (p - 1) * 3) * (1 - clamp01((sw.t - sw.dur - 0.35) / 0.25));
    if (u.mounted) { side = (sd || 1) * 0.22 * Math.sin(Math.min(1, p) * Math.PI); pitch = 0.3 * Math.sin(clamp01(p) * Math.PI); }
  }
  const g = u.guard || u.guardFlash > 0 || u.guarding > 0 ? 1 : 0;
  const k = Math.min(1, dt * 14);
  S.roll += (roll - S.roll) * k; S.zan += (zan - S.zan) * k; S.guard += (g - S.guard) * Math.min(1, dt * 12);
  hd.rotation.z += S.roll;
  // 残心：切っ先を少し下げ、腕を伸ばしたまま
  hd.rotation.x += 0.28 * S.zan; hd.position.z += 0.05 * S.zan;
  // 鎬で受ける：刀を斜めに立て、刃を外へ、鎬を相手へ（手は胸の前、少し上）
  if (S.guard > 0.01 && !sw) {
    const gk = S.guard, sd = h.seed > 0.5 ? 1 : -1;
    hd.rotation.x += (-1.05 - hd.rotation.x) * gk; hd.rotation.z += (0.75 * sd - hd.rotation.z) * gk;
    hd.position.y += 0.14 * gk; hd.position.x -= 0.06 * gk; hd.position.z += 0.06 * gk;
  }
  // 馬上の片手斬り：体の横へ手を出し、振り抜きで手首を返す
  if (u.mounted && sw) { hd.position.x += side; hd.rotation.x += pitch; hd.rotation.z += side * 1.8; }
  if (!sw && S.guard < 0.01 && Math.abs(S.roll) < 0.01 && S.zan < 0.01 && u.mounted) h.swd = null;
}
// 速さを持ったばね（army_anim.js の spr2 と同じ）：目当てへ行き過ぎずに寄せ、速さが一コマで跳ばない
function spr2(s, k, to, w, dt) {
  const vk = 'v' + k, y = s[k] - to, v = s[vk] || 0, e = Math.exp(-w * dt), c = (v + w * y) * dt;
  s[k] = to + (y + c) * e; s[vk] = (v - w * c) * e;
}
const F92FURI = flag1227('f92furi');
const _rt3 = new THREE.Vector3();
function attackBody(h, B, u, w, dt) {
  const A = h.atkB || (h.atkB = { W: 0, L: 0, t: 0, R: 0 });
  atkPhase(u, w, A);
  let W = A.wantW; const L = A.wantL, tw = A.wantTw;
  // 振り出す間は、溜めの形を打ちの伸びと入れ替えて解く（溜めが一コマで消えて体が跳ねない）
  if (u.swing && u.swing.t < u.swing.dur) W = Math.min(A.W, 1 - L);
  // 速さを持ったばねで寄せる（溜め→踏み込み→戻り→次の踏み込みで、腰と足が一コマで跳ばない）
  spr2(A, 'W', W, 30, dt); spr2(A, 'L', L, 34, dt); spr2(A, 't', tw, w === 'spear' ? 22 : 26, dt);
  // 腰で斬る：腰のひねりは胸より速いばねで先に切れ、胸と腕が遅れて付いて来る（腕だけで振らない）
  if (A.tH === undefined) A.tH = A.t;
  spr2(A, 'tH', tw, 40, dt);
  // 受け止められた一撃は、その当たりの時計で腰を引き、後ろ足へ重さを戻す。
  // 手の止まりに体が追い越さない。近い徒歩だけ、既存の骨とばねを使う。
  const sw = u.swing;
  let resist = 0;
  if (HUM.fx && !h.far && !u.isPlayer && !u.mounted && !u.hit && !u.downed && !reduceMotion()
    && sw?.done && (sw.res === 'block' || sw.res === 'armor')) {
    const age = Math.max(0, sw.t - sw.dur * (sw.at || 0));
    resist = ease(0, 0.07, age) * (1 - ease(0.1, 0.32, age)) * (sw.res === 'block' ? 1 : 0.55);
  }
  if (A.R === undefined) A.R = 0;
  if (resist > 0 || A.R > 0.001 || Math.abs(A.vR || 0) > 0.001) spr2(A, 'R', resist, 32, dt);
  else A.R = 0;
  const r0 = !h.far && !u.isPlayer && !u.mounted && !u.hit && !u.downed && !reduceMotion() ? Math.max(0, A.R) : 0;
  // 録った斬り・突きが腰と脚を受け持つ分だけ、作った溜めと踏み込みを弱める（二重に沈まない）
  const mk = 1 - 0.65 * (h.mcAtk || 0);
  const w0 = Math.max(0, A.W) * mk, l0 = Math.max(-0.35, A.L * (1 - 0.7 * r0)) * mk, t0 = A.t * mk;
  if (w0 < 0.01 && Math.abs(l0) < 0.01 && Math.abs(t0) < 0.01 && r0 < 0.01) return;
  if (u.mounted) {
    // 馬上：溜めでは上体を引き、突き・振りでは鐙に立って腰を浮かせ、上から前へ体を預ける
    // 勝家ら豪傑は馬上でも鐙を踏み、胸を大きく返す。技の速さ・間合い・威力は変えず姿だけに差を出す。
    const gou = !u.isPlayer && (u.look?.style === 'gouketsu' || u.look?.style === 'gouketsu_thrust'), power = gou ? 1.5 : 1;
    h.model.position.y += (0.1 * l0 - 0.02 * w0) * power;
    rotWorld(B.RightLeg, _right, -0.45 * l0 * power); rotWorld(B.LeftLeg, _right, -0.45 * l0 * power);
    rotWorld(B.Spine, _right, (0.22 * l0 - 0.1 * w0) * power);
    rotWorld(B.Spine1, _up, ((w === 'spear' ? 0.25 * w0 - 0.2 * l0 : 0) - t0 * 0.3) * power);
    return;
  }
  const sp = w === 'spear';
  // 1/02 T3：K697 の体は根元が鏡で _right が体の左を指し、「前へ踏み込む・前へ屈む」回しが逆（後ろ反り・足の前後が逆）に出ていた。槍の突き・叩きの回しだけ、向きから作る本当の右で回す（左足−右足の前後 突き -5→+27cm・叩き -22→+33cm）。刀は録り（Rapa）の足さばきが主で、返すと逆袈裟の足が交差した（-15→-40cm）ので前のまま。体全体の軸 ?f92jiku=1 は前屈みが増えるので触らない
  const RT = sp && t3On(u) && _right.x * Math.cos(u.heading) - _right.z * Math.sin(u.heading) < 0 ? _rt3.copy(_right).negate() : _right;
  // 長島の勝家・利家と手取川の利家。槍を回す代わりに、足を据えた突きの溜めと腰の返しを強くする。
  // 骨の姿だけを動かし、当たり判定・踏み込みの移動量・速さには触れない。
  if (sp && !u.isPlayer && (u.look?.style === 'gouketsu_thrust' || u.look?.spearThrust && u.look.style === 'gouketsu')) {
    h.model.position.y -= 0.035 * (w0 + Math.abs(l0));
    rotWorld(B.RightLeg, RT, 0.12 * w0);
    rotWorld(B.Hips, _up, 0.08 * w0 - 0.1 * l0);
    rotWorld(B.Spine1, _up, 0.1 * w0 - 0.09 * l0);
  }
  // 溜め：腰を落とし、上体を少し引いて後ろ（右）足に乗る。槍は右の肩を引いて胸を開く
  h.model.position.y -= 0.025 * w0 + 0.03 * Math.abs(l0);
  h.model.position.z -= 0.045 * w0;
  // 刀は右足が前なので、溜めで乗る後ろ足・踏み込む前足を左右入れ替える（剣術の中段・右足の踏み込み）
  const rl = w === 'sword', FU = rl ? B.RightUpLeg : B.LeftUpLeg, FL = rl ? B.RightLeg : B.LeftLeg, BU = rl ? B.LeftUpLeg : B.RightUpLeg, BL = rl ? B.LeftLeg : B.RightLeg;
  rotWorld(BU, RT, -0.14 * w0); rotWorld(BL, RT, 0.18 * w0);
  rotWorld(B.Spine, RT, -0.08 * w0 + (sp ? 0.12 : 0.07) * l0);   // 背は立てたまま、腰ごと前へ出る（頭から突っ込まない）
  if (sp) {
    // 長い柄を後ろ足と腰で支え、腰から押して胸が遅れてついて来る。
    rotWorld(B.Hips, _up, 0.12 * w0 - 0.2 * l0);
    rotWorld(B.Spine1, _up, 0.22 * w0 - 0.18 * l0);
    rotWorld(B.Spine2, RT, 0.035 * w0 + 0.04 * Math.abs(l0));
    rotWorld(B.Neck, _up, -0.18 * w0 + 0.2 * l0);
  }
  // 侍の素槍：腰を一段落とし、前の膝を深く折って真っ直ぐ突く（上体は前へ倒さず、腰ごと出る）
  if (sp && (u.wpn?.userData.spec?.L ?? 9) < 4.2) {
    const d = Math.max(0, l0);
    h.model.position.y -= 0.02 * d;
    rotWorld(B.LeftUpLeg, RT, -0.1 * d); rotWorld(B.LeftLeg, RT, 0.1 * d);
    rotWorld(B.Spine, RT, -0.05 * d);
  }
  // 突き出し・振り下ろし：後ろ足で地を押して前へ踏み込む（前の左足は膝を曲げ、後ろの右足は伸びる）
  h.model.position.z += (sp ? 0.22 : 0.12) * l0;
  const fu = RT !== _right && u.swing && (u.swing.kind === 'thrust' || u.swing.kind === 'charge') ? 0.66 : 0.36;   // 突きの前足は腰より前へ（0.36 では腰の真下より後ろ -3cm に残り前へ倒れて見えた → +16cm）
  rotWorld(FU, RT, -fu * l0); rotWorld(FL, RT, 0.3 * l0);
  rotWorld(BU, RT, 0.3 * l0); rotWorld(BL, RT, -0.18 * Math.max(0, l0) * clamp01(h.stance || 0));
  rotWorld(rl ? B.LeftFoot : B.RightFoot, RT, 0.12 * Math.max(0, l0));
  if (r0 > 0.01) {
    h.model.position.z -= 0.085 * r0; h.model.position.y -= 0.015 * r0;
    rotWorld(BU, RT, -0.1 * r0); rotWorld(BL, RT, 0.14 * r0);
    rotWorld(B.Spine, RT, -0.1 * r0); rotWorld(B.Spine1, _up, 0.1 * r0);
    rotWorld(B.Neck, _up, -0.08 * r0);
  }
  // 刀：肩から腰を回して振る（腰が先、胸が後から付いて来る）
  if (!sp && (Math.abs(t0) > 0.01 || Math.abs(A.tH) > 0.01)) {
    // 12/28 クラウド F92（K1226f・?f92furi=1・既定は切）：刀の振りで胸が回らない型（天王寺 振り 248 のうち胸の回り 10 度未満 75＝三割）。
    //   腰と肩の回しはここ一か所。録り（Rapa cut）が掛かる間は mk（1−0.65×録りの重み）で 0.6 倍に弱めていたうえ、量も腰 0.22・胸 0.28 rad と小さい。
    //   旗の時は、回しだけ録りの弱めを 0.3 に留め、量を腰 0.34・胸 0.46 rad に（首は顔が相手を向いたままになるよう同じだけ戻す）。溜め・踏み込み・当たり・時計は変えない
    //   1/02 T3：型の向きの録りは自分で胸を 60〜90 度回すので、掛かる間は足さない（両方だと 110 度回った）。突きの録りは回りが小さいので半分足す
    if ((F92FURI && !u.isPlayer || t3Side(u, (u.swing || u.atk || u.pAtk)?.kind)) && !u.mounted) {
      const k3 = (u.swing || u.atk)?.kind, mT = (1 - (t3Side(u, k3) ? (k3 === 'tsuki' ? 0.5 : 1) : 0.3) * (h.mcAtk || 0)) * (u.isPlayer ? 0.7 : 1), tH2 = A.tH * mT, t2 = A.t * mT;
      rotWorld(B.Hips, _up, -tH2 * 0.34); rotWorld(B.Spine1, _up, -t2 * 0.32); rotWorld(B.Spine2, _up, -t2 * 0.14); rotWorld(B.Neck, _up, tH2 * 0.34 + t2 * 0.2);
    } else {
    const tH = A.tH * mk;
    rotWorld(B.Hips, _up, -tH * 0.22); rotWorld(B.Spine1, _up, -t0 * 0.2); rotWorld(B.Spine2, _up, -t0 * 0.08); rotWorld(B.Neck, _up, tH * 0.22 + t0 * 0.08);
    }
  }
  // 長柄の叩き：溜めで伸び上がって背を反らし、打ち下ろしで腰を落として胸から柄へ重さを乗せる（腕だけで振り下ろさない）
  if (sp && ((u.atk && u.atk.kind === 'slam') || (u.pAtk && u.pAtk.kind === 'slam') || (u.swing && u.swing.kind === 'slam'))) {
    const d = Math.max(0, l0);
    h.model.position.y += 0.09 * w0 - 0.05 * d;
    rotWorld(B.Spine, RT, -0.1 * w0 + 0.1 * d); rotWorld(B.Spine2, RT, -0.06 * w0 + 0.08 * d);
  }
}
// 受け：腰を落として備え、当たりを後ろ足で受け、胸から遅れて構えに戻る。
function guardBody(h, B, u, dt) {
  // 手元の備えと同じ量で胸と後ろ膝を引く。実際の防御・被弾の反応を優先する。
  const cover = !h.far && !u.hit && !u.atk && !u.swing ? (u.contactCover || 0) : 0;
  const wanted = u.guard || u.guardFlash > 0 || u.guarding > 0 ? 1 : cover * 0.75;
  h.guardK = (h.guardK || 0) + (wanted - (h.guardK || 0)) * (1 - Math.exp(-dt * (wanted ? 12 : 5)));
  const g = h.guardK * (1 - clamp01(h.atkB ? h.atkB.L : 0));
  const hit = u.hit;
  const recoil = hit && hit.res === 'block' ? Math.sin(ease(0, 0.22, hit.t / Math.max(0.05, hit.dur || 0.4)) * Math.PI / 2) * (1 - ease(0.22, 1, hit.t / Math.max(0.05, hit.dur || 0.4))) : 0;
  if (g + recoil < 0.01) return;
  // 当たりを受ける後ろ足：刀は右足が前なので左足、ほかは右足
  const rl = (u.wpnKind || u.lookWeapon) === 'sword' && !u.mounted;
  rotWorld(rl ? B.LeftUpLeg : B.RightUpLeg, _right, -0.16 * g - 0.08 * recoil);
  rotWorld(rl ? B.LeftLeg : B.RightLeg, _right, 0.15 * g + 0.1 * recoil);
  rotWorld(rl ? B.RightUpLeg : B.LeftUpLeg, _right, -0.06 * g);
  rotWorld(rl ? B.RightLeg : B.LeftLeg, _right, 0.08 * g);
  rotWorld(B.Spine, _right, -0.06 * g - 0.1 * recoil);
  rotWorld(B.Spine2, _right, 0.025 * g - 0.05 * recoil);
  rotWorld(B.Neck, _right, 0.05 * g);
  h.model.position.y -= 0.015 * g + 0.012 * recoil;
  h.model.position.z -= 0.035 * recoil;
  if (cover > 0.01) {
    rotWorld(B.Spine1, _up, (u.id % 2 ? 0.1 : -0.1) * cover);
    rotWorld(B.Neck, _up, (u.id % 2 ? -0.08 : 0.08) * cover);
  }
}

// 草摺・袖の揺れ（ばね）
// 支点（体の座標）：草摺は腰、袖は肩、陣羽織は肩の下、母衣は背の上
const PIVOT = { hips: [0, 0.9, 0.0], sodeP: [0.2, 1.43, 0], sodeN: [-0.2, 1.43, 0], haori: [0, 1.42, -0.1], back: [0, HORO_TOP, HORO_BACK], pole: [0, 1.1, -0.21] };
const SWAY_K = { hips: 0.5, sodeP: 0.8, sodeN: 0.8, haori: 0.9, back: 1.1, pole: 0.45 };
const _pv3 = new THREE.Matrix4();
const _pr = new THREE.Matrix4();
const _sm = new THREE.Matrix4();
const _hgM = new THREE.Matrix4();
const HANG_K = 0.85;
// K744（12/3 クラウドし）：指物の竿は胸の骨（Spine2）にだけ付き、胸が前・横へ曲がるとそのまま倒れた。弓足軽は体が立っているのに竿が約35°前へ倒れ、
//   旗が頭の上へ突き出た（docs/status/k744/kbs/shi2_sao_mae.jpg）。本物の指物は腰の受筒と背の合当理の二所で留まる＝竿の向きは腰と胸の間。
//   腰の上の向きへ胸の曲がりを三割五分だけ混ぜた向きへ、竿を支点のまわりに戻す。?k744pole=0 で前
const K744POLE = typeof location === 'undefined' || !/[?&]k744pole=0/.test(location.search);
const POLE_CHEST = 0.35;
// K742（12/5 クラウドせ）：K697 の体（侍・武将・足軽）は背の上が腰より前へ倒れて立つので、腰寄りの竿は背から浮き、侍の横から腰で 8〜10cm・
//   肩で 18〜23cm 離れて竿だけが体の後ろに立って見えた（図鑑 k744_zukan nana の侍）。侍の体は胸の曲がりを七割混ぜ、竿を 6.5cm 前（背の側）へ寄せる。?sashifit=0 で前
const SASHI_FIT = typeof location === 'undefined' || !/[?&]sashifit=0/.test(location.search);
//   足軽（槍・鉄砲・弓）は槍を構える立ちで胸が後ろへ反る時があり、寄せると竿が背へ6cm 埋まったので、具足の侍・騎馬・武将だけ
const sashiFit = (h) => SASHI_FIT && h.k697 && h.u && (h.u.type === 'samurai' || h.u.type === 'cavalry' || h.u.type === 'busho');
const POLE_CHEST_K697 = 0.7, _pfFit = new THREE.Matrix4().makeTranslation(0, 0, 0.065);
const _pfA = new THREE.Matrix4(), _pfB = new THREE.Matrix4(), _pfX = new THREE.Matrix4(), _pfQ = new THREE.Quaternion(), _pfC = new THREE.Vector3(), _pfH = new THREE.Vector3(), _pfU = new THREE.Vector3(0, 1, 0);
function poleUpright(h) {
  const sp = h.bones && h.bones.Spine2, hp = h.bones && h.bones.Hips;
  if (!sp || !hp || !h.model) return false;
  _pfB.copy(h.model.matrixWorld).invert();
  _pfA.copy(_pfB).multiply(sp.matrixWorld).multiply(restInverse('Spine2'));   // 胸の立ち姿からの回り（体の座標）
  _pfC.set(0, 1, 0).transformDirection(_pfA);
  _pfX.copy(_pfB).multiply(hp.matrixWorld).multiply(restInverse('Hips'));
  _pfH.set(0, 1, 0).transformDirection(_pfX).lerp(_pfC, sashiFit(h) ? POLE_CHEST_K697 : POLE_CHEST).normalize();
  _pfH.transformDirection(_pfA.invert());   // 胸の座標へ
  if (!(_pfH.y > 0.5)) return false;
  _pfX.makeRotationFromQuaternion(_pfQ.setFromUnitVectors(_pfU, _pfH));
  return true;
}
function sway(h, dt) {
  const u = h.u;
  // 上下の弾み（歩み・駆け足・馬の背）と、前後の速さの変わり、曲がる速さ。高さは世界の座標で（馬上は鞍の揺れも入る）
  const yNow = h.model.matrixWorld.elements[13];
  const s = h.sw || (h.sw = { a: 0, va: 0, b: 0, vb: 0, py: yNow, ps: 0 });
  const vy = dt > 0 ? (yNow - s.py) / dt : 0; s.py = yNow;
  const acc = dt > 0 ? (h.spd - s.ps) / dt : 0; s.ps = h.spd;
  // 目標の角度へばねで寄る（遅れて揺れる）。弾みが大きいほど大きく
  // 風：体の前後・左右に分けて、垂れた布（陣羽織・草摺・袖）を風下へ押し、突風で細かく震わせる
  const wg = Math.max(0.25, Math.min(1.8, WIND_STATE.gust ?? 1)), wr = WIND_STATE.dirX * _right.x + WIND_STATE.dirZ * _right.z, wf = WIND_STATE.dirX * _fwd.x + WIND_STATE.dirZ * _fwd.z;
  const wfl = Math.sin((h.clock || 0) * 3.3 + h.seed * 7) * 0.6 + Math.sin((h.clock || 0) * 5.9 + h.seed * 3) * 0.4;
  // 突き戻しの重心も同じばねへ渡し、止まって戦う兵の草摺・袖が腰から遅れて戻る。
  const contactCloth = reduceMotion() || !u.alive || u.mounted ? 0 : (u.contactDrive || 0) * 0.075 - (u.contactLoad || 0) * 0.045;
  const want = Math.max(-0.4, Math.min(0.4, -vy * 0.07 - acc * 0.02 + Math.min(0.25, h.spd * 0.025) + wf * 0.035 * wg + wfl * 0.012 * wg + contactCloth));
  const k = Math.min(dt, 1 / 30);
  // 11/5 kaito BL4：本人は動くほど甲冑が揺れて見えた。袖・草摺の揺れを四割に抑え、胴と一体に見せる。
  const selfK = u.isPlayer ? 0.4 : 1;
  s.va += ((want * selfK - s.a) * 90 - s.va * 8) * k; s.a += s.va * k;
  // 横から受けた力も袖と草摺へ遅れて伝える。風だけで同時に揺れる板にしない。
  const receiveSide = !reduceMotion() && u.alive && !u.mounted
    ? (u.contactParrySide || 0) * 0.065 + (u.contactStop || 0) * (u.id % 2 ? 0.035 : -0.035) : 0;
  const wantB = Math.max(-0.3, Math.min(0.3, (h.turn || 0) * 0.12 + wr * 0.07 * wg * (1 + 0.35 * wfl) + Math.sin(h.runPh || 0) * 0.09 * (u.mounted || !u.alive ? 0 : h.runW || 0) + receiveSide));
  s.vb += ((wantB * selfK - s.b) * 60 - s.vb * 7) * k; s.b += s.vb * k;
  // 母衣のふくらみ：止まるとしぼんで垂れ、駆けると風をはらんで後ろへなびく（0..1。ふくらむのは速く、しぼむのはゆっくり）
  const infW = Math.max(0, Math.min(1, (h.spd - 1.2) / 5.5));
  s.inf = (s.inf ?? infW) + (infW - (s.inf ?? infW)) * Math.min(1, k * (infW > (s.inf ?? 0) ? 3 : 1.2));
  // 陣羽織は胸の骨に付くので、胸が前へ屈むと裾が板のように後ろへ跳ね上がる。胸の傾き（立ち姿から）の分だけ裾を戻し、下へ垂らす
  let hang = 0;
  if (h.parts.haori || h.parts.back || (h.xb && (h.xb.swHaori || h.xb.swBack))) {
    const sp = h.bones && h.bones.Spine2;
    if (sp) {
      const e = _hgM.copy(h.model.matrixWorld).invert().multiply(sp.matrixWorld).elements, r = restMatrix('Spine2').elements;
      hang = Math.max(-0.7, Math.min(0.7, Math.atan2(e[6], e[5]) - Math.atan2(r[6], r[5]))) * HANG_K;
    }
  }
  for (const key in PIVOT) {
    // 岩村で横へ落とした竿は、背の形と二重に出さない。
    if (key === 'pole' && (u.iwaFlagRig || u.tennojiFlagRig)) {
      if (h.xb?.swPole) h.xb.swPole.matrix.makeScale(0, 0, 0);
      if (h.parts.pole) h.parts.pole.visible = false;
      continue;
    }
    // 足軽の御貸具足の小さな袖は二の腕の骨に付く（humans_dress.js layParts）。腕と一緒に動くので、胸の支点では揺らさない
    if ((key === 'sodeP' || key === 'sodeN') && h.look && h.look.lacquer != null && !(h.look.tier > 0) && !h.look.sohei) continue;
    const [x, y, z] = PIVOT[key], K = SWAY_K[key];
    // 前へ出る向きの揺れは袖・草摺は小さく、後ろへなびく物（陣羽織・母衣）は大きく
    let ax = key === 'haori' || key === 'back' ? -Math.abs(s.a) * K - 0.02 - (key === 'back' ? s.inf * 0.35 : 0) : s.a * K;
    // 桶狭間の竹籠は背に沿わせる。駆けても裾を後ろへ大きく跳ね上げない。
    const ovalHoro = key === 'back' && (h.look.longHoro || HORO_BIG && h.look.horo);   // 12/06 大きな丸い母衣も背に沿わせて小さく揺らす
    if (ovalHoro) ax = Math.max(-0.06, -Math.abs(s.a) * 0.15 - 0.01);
    // 背に結んだ布も胸の傾きを戻し、馬上で前屈しても裾は下へ垂らす。
    if (key === 'back' && !ovalHoro) ax = hang - Math.min(0.16, Math.abs(s.a) * 0.4 + s.inf * 0.08);
    // 胴を包む短い上着は胸に沿わせる。背だけを大きく跳ね上げるマントの動きにしない。
    if (key === 'haori') ax = reduceMotion() ? 0 : Math.max(-0.035, -Math.abs(s.a) * 0.12);
    // 倒れた陣羽織は根元の傾きにも沿わせ、裾が空へ張り出すのを抑える。
    const fallenCloth = !u.alive && !u.mounted && key === 'haori';
    if (fallenCloth) ax = hang - Math.sin(u.mesh.rotation.x) * 0.18;
    // 指物の竿：駆けると風を受けて後ろへしなり、風上を向けば押し返される（馬上は大きく）
    if (key === 'pole') ax += -Math.min(0.3, h.spd * 0.03) * (u.mounted ? 1 : 0.4) + wf * 0.05 * wg + (u.mounted && h.spd > 6 ? Math.sin((h.clock || 0) * 14.5 + h.seed * 5) * Math.min(0.05, (h.spd - 6) * 0.01) : 0);   // 駆ける馬上では、蹄の拍子で竿が細かく震える
    // 指物をそろえる戦では、受筒から上の竿だけは真っ直ぐに保つ。
    const straightPole = key === 'pole' && u.look.straightFlag;
    _pr.makeRotationFromEuler(_eu.set(straightPole ? 0 : ax, 0, fallenCloth ? -Math.sin(u.mesh.rotation.z) * 0.18 : straightPole || key === 'haori' && h.look.nanban && reduceMotion() ? 0 : s.b * (ovalHoro ? 0.2 : key === 'back' ? 1 : 0.5)));
    // 吊った袖は腕が押した分だけ外へ開く。胸と一体の箱のまま腕を貫かせない。
    // 骨の既存の行列を読み、肩の支点・形・材質は共用する。
    if (!h.far && u.alive && (key === 'sodeP' || key === 'sodeN')) {
      const positive = key === 'sodeP', left = (SRC.rest.LeftArm.x > 0) === positive;
      const shoulder = h.bones[left ? 'LeftArm' : 'RightArm']?.matrixWorld.elements;
      const elbow = h.bones[left ? 'LeftForeArm' : 'RightForeArm']?.matrixWorld.elements;
      if (shoulder && elbow) {
        const dx = elbow[12] - shoulder[12], dy = elbow[13] - shoulder[13], dz = elbow[14] - shoulder[14];
        const len = Math.max(.01, Math.hypot(dx, dy, dz));
        const out = Math.max(0, (dx * _right.x + dy * _right.y + dz * _right.z) * (positive ? 1 : -1) / len);
        const forward = (dx * _fwd.x + dy * _fwd.y + dz * _fwd.z) / len;
        _pr.multiply(m0.makeRotationZ((positive ? 1 : -1) * Math.min(.3, out * .4)));   // 袖は肩から垂れる。腕に押されて横へ跳ね上がる板にしない（11/1）
        _pr.multiply(m0.makeRotationX(Math.max(-.3, Math.min(.3, forward * .35))));
      }
    }
    if (u.tennojiGrounded && (!u.alive || u.dying) && (key === 'sodeP' || key === 'sodeN')) _pr.makeRotationFromEuler(_eu.set(-.1, 0, key === 'sodeP' ? -.18 : .18));
    if (key === 'back') {
      // 竹の輪の寸法は保ち、布のたるみだけ小さく揺らす。風船のような膨張を避ける。
      const f = s.inf;
      const flap = reduceMotion() ? 0 : (0.004 + f * 0.006) * wg * wfl;
      _pr.multiply(m0.makeScale(1 + flap * 0.3, 1, 0.98 + 0.02 * f + flap));
    }
    if (h.xb) {
      // まとめた形：揺れる部品の骨を回す（体の座標の支点のまわり → 親の骨の座標へ）
      const bn = h.xb[PART_BONE[key]], par = XB[PART_BONE[key]];
      const Rm = restMatrix(par), Ri = restInverse(par);
      _sm.copy(SRC.fitT).multiply(_pv3.makeTranslation(x, y, z)).multiply(_pr).multiply(m1.makeTranslation(-x, -y, -z)).multiply(SRC.fitTi);
      bn.matrix.copy(Ri).multiply(_sm).multiply(Rm);
      continue;
    }
    const p = h.parts[key];
    if (!p) continue;
    const m0_ = p.userData.m0 || (p.userData.m0 = p.matrix.clone());
    p.matrix.copy(m0_).multiply(_pv3.makeTranslation(x, y, z)).multiply(_pr).multiply(m1.makeTranslation(-x, -y, -z));
  }
  // 竿の骨を持たない体（K697 の足軽・雑兵・弓・鉄砲）は旗の入れ物が胸の骨に直に付く。その入れ物の行列で同じく戻す
  const fh = h.flagHolder;
  if (fh && K744POLE && h.bones && fh.parent && (fh.parent === h.bones.Spine2 || fh.parent.name === 'sock:Spine2')) {
    const Ri = restInverse('Spine2');
    if (u.alive && !u.iwaFlagRig && !u.tennojiFlagRig && poleUpright(h)) {
      // 支点（背の竿の受け）を体の座標で回す（fitT の縦横の伸びで回りを歪めない）
      const [x, y, z] = PIVOT.pole; _pfC.set(x, y, z).applyMatrix4(SRC.fitT);
      _sm.makeTranslation(_pfC.x, _pfC.y, _pfC.z).multiply(_pfX).multiply(m1.makeTranslation(-_pfC.x, -_pfC.y, -_pfC.z));
      fh.matrix.copy(Ri).multiply(_sm);
      if (sashiFit(h)) fh.matrix.multiply(_pfFit);
    } else fh.matrix.copy(Ri);
  }
  if (((h.xb && h.xb.swK0) || h.kzMesh) && !h.look.sohei) kusazuri(h, s, k, vy);
}
// 草摺の板：一枚ずつ、腰の上の縁を支点に外へ開く角度をばねで動かす
// 膝がその板の裾より外へ出れば（歩み・踏み込み・膝つき）板は押し開かれ、体の弾みと向きの変わりで遅れて揺れる
const _kA = new THREE.Vector3();
const _kH = new THREE.Vector3();
const _kN = new THREE.Vector3();
const _kT = new THREE.Vector3();
const _kL = new THREE.Vector3(), _kR = new THREE.Vector3(), KNEE2 = [_kL, _kR];
function kusazuri(h, s, k, vy) {
  const B = h.bones, KP = kusaPlates(h.look);
  const P = h.kz || (h.kz = { a: new Float32Array(KP.np), v: new Float32Array(KP.np) });
  B.Hips.getWorldPosition(_kH);
  // 11/17 K365：膝の位置は板ごとに変わらない。板の数×二回、骨の親を辿って求め直していたのを、先に一度だけ求める（答えは同じ）
  if (k > 0) { B.LeftLeg.getWorldPosition(_kL).sub(_kH); B.RightLeg.getWorldPosition(_kR).sub(_kH); }
  const R0 = 0.21, R1 = 0.25, L = 0.27;
  for (let i = 0; i < KP.np; i++) {
    const c = KP.c(i), sc = Math.sin(c), cc = Math.cos(c);
    _kN.copy(_right).multiplyScalar(sc).addScaledVector(_fwd, cc);
    let push = 0;
    if (k > 0) for (const kA of KNEE2) {
      const d = kA.dot(_kN), drop = Math.max(0.1, -kA.y);
      // 膝が板の裾より外なら、その分だけ開く（膝の高さまでの板の長さで角度に）
      push = Math.max(push, Math.atan2(Math.max(0, d - R1 * 0.8), Math.min(L, drop)));
    }
    // 体の弾みと前後の揺れ（全体の揺れ s.a の前後の成分）、板ごとに少しずつ違う
    const want = Math.min(0.9, push * 1.1) + s.a * 0.5 * cc - vy * 0.02 * (0.7 + 0.3 * ((i * 0.37 + h.seed) % 1));
    P.v[i] += ((want - P.a[i]) * 140 - P.v[i] * 10) * k; P.a[i] += P.v[i] * k;
    const a = Math.max(-0.25, Math.min(1.0, P.a[i]));
    const px = sc * R0, pz = cc * R0 * 0.86, py = 0.9;
    _kT.set(cc, 0, -sc);
    _pr.makeRotationAxis(_kT, -a);
    // 本人・武将（部品の形）：板の形を腰の部品の中で回す
    if (h.kzMesh) { const pm = h.kzMesh[i]; if (pm) pm.matrix.copy(_pv3.makeTranslation(px, py, pz)).multiply(_pr).multiply(m1.makeTranslation(-px, -py, -pz)); continue; }
    const bn = h.xb['swK' + i];
    const Rm = restMatrix('Hips'), Ri = restInverse('Hips');
    _sm.copy(SRC.fitT).multiply(_pv3.makeTranslation(px, py, pz)).multiply(_pr).multiply(m1.makeTranslation(-px, -py, -pz)).multiply(SRC.fitTi);
    bn.matrix.copy(Ri).multiply(_sm).multiply(Rm);
  }
}
const _eu = new THREE.Euler();
const restInvs = {};
function restInverse(nm) { return restInvs[nm] || (restInvs[nm] = restMatrix(nm).clone().invert()); }

// ---------------- 近い者を選んで入れ替える ----------------
const humans = new Set();
// 選び直す入れ物は、人と馬で分けて使い回す。
const humanCandidates = [];
const humanWanted = new Map();
const humanNear = [];
// 上限付きの入れ物を支度の時に作り、兵ごとの候補を毎コマ作らない。
const humanCandidatePool = Array.from({ length: 512 }, () => ({ u: null, d: 0, dist: 0, vis: false, required: false }));
const humanNearPool = Array.from({ length: 250 }, () => ({ h: null, dist: 0 }));
const humanQuality = {};
const humanQualityValues = {};
// 距離・画面判定・並べ替えだけ隔コマにする。倒れた兵と増援は軽い照合で毎コマ拾う。
const humanUnitRefs = [];
const humanUnitStates = [];

export { resetCrowdSweep, sweepCrowdGeos, humanShadowLod, gripPose, gripReset, rideHuman, TECH, TECH_OF, GOU_TECH, TECH_NAMES, pickTech, startTech, techDur, techBody, attackBody, guardBody, sway, restInverse, humans, humanCandidates, humanWanted, humanNear, humanCandidatePool, humanNearPool, humanQuality, humanQualityValues, humanUnitRefs, humanUnitStates };
