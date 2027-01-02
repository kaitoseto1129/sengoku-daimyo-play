// 陣太鼓の打ち手（12/09 kaito「太鼓持ちが太鼓鳴らす」renraku ①）
//   本陣の幕（battle_army_kit.js の honjin → props.js の jinCamp）に据えた陣太鼓の脇へ、近くの足軽を一人立たせ、
//   戦の間は撥を振り上げて打つ。音（'jindaiko' の進めの拍子：ドン・ドン・ドドン を二度）はその太鼓の所から鳴らし、
//   腕は同じ拍子で太鼓の面を打つ（腕の当て方は破城槌と同じ u.ramGrip＝世界の位置へ両手を伸ばす・得物は打つ間だけ隠す）。
//   近くに敵が来たら太鼓を離れて戦い、去れば戻る。字や札は出さない。関ヶ原で作り、戦を足す時は ON_IDS に足す。?taikouchi=0 で前。
//   12/10 クラウドせ（kaito「関ヶ原で作り全戦へ」）：本陣の幕（honjin）のある全戦で既定に。毎コマは battle.js から呼ぶ。
//   ?taikouchi=k06 で前の関ヶ原だけ・?taikouchi=0 で全戦切る。
import * as THREE from 'three';
// 12/28 K1756 O2（信貴山の近づく試し kieru_gate ✕「描く印のまま地に沈んだ兵 のべ 15〜21」＝味方 115 番・筒井順慶の旗本の太鼓打ち）：兵の歩み（units.js の _unitStep）が体の絵を
//   置いた後で、ここが太鼓の脇へ歩かせて位置を動かし高さを読み直すので、隊の持ち場へ毎コマ引き戻される太鼓打ちは、位置と体の絵が 1.0〜1.2m 食い違ったままになった
//   （跡：20.52→16.67 _unitStep・16.67→17.73 tickDrums の繰り返し）。動かした後で体の絵も同じ所へ置く。既定で入（kaito 12/29 K1794・?k1756o2=0 で前）
const K1756O2 = (typeof location === 'undefined' || !/[?&]k1756o2=0(&|$)/.test(location.search));
function syncBody(u) { const m = u.mesh; if (!m) return; m.position.set(u.pos.x, u.pos.y, u.pos.z); m.updateMatrix?.(); m.matrixWorldNeedsUpdate = true; }

const OFF = typeof location !== 'undefined' && /[?&]taikouchi=0/.test(location.search);
const ONLY_K06 = typeof location !== 'undefined' && /[?&]taikouchi=k06/.test(location.search);
export const ON_IDS = new Set(['k06_sekigahara']);
// audio.js の jindaiko(…, 'susume') と同じ拍の時刻（秒）
const PAT = [0, 0.5, 0.9, 1.05, 1.8, 2.3, 2.7, 2.85];
const FOE_R = 13;      // この内に敵がいれば太鼓を離れる
const HEAR = 90;       // 本人がこの内にいる時だけ打つ（遠くは battle.js の陣太鼓が鳴る）
const STAND = 0.85;    // 太鼓の胴の中心から打ち手の足もとまで

const on = (rt) => !OFF && (!ONLY_K06 || ON_IDS.has(rt?.def?.key || rt?.def?.id));
const alive = (u) => u && u.alive && !u.gone && !u.downed;

// 太鼓の置き所を覚える（jinCamp と同じ所：幕の右奥・y 回り -0.4）。honjin から呼ぶ
export function noteDrum(rt, cx, cz, o = {}) {
  if (!on(rt)) return;
  const w = o.w || 16, d = o.d || 12, rot = -0.4;
  const x = cx + w / 2 - 2, z = cz - d / 2 + 2.2;
  (rt._jinDaiko || (rt._jinDaiko = [])).push({ x, z, rot, u: null, t: 0, next: 3 + Math.random() * 4, beat: -1, pickT: 0,
    grip: { u: null, right: new THREE.Vector3(), left: new THREE.Vector3(), visible: true } });
}

// 太鼓の世界の位置（l：太鼓の向きでの x・y・z）
function at(D, lx, ly, lz, out) {
  const c = Math.cos(D.rot), s = Math.sin(D.rot);
  out.set(D.x + lx * c + lz * s, ly, D.z - lx * s + lz * c);
  return out;
}

function release(D) {
  const u = D.u, g = D.grip;
  if (u && u.ramGrip === g) { u.ramGrip = null; if (u.wpn) u.wpn.visible = g.visible; }
  g.u = null;
}

function pick(rt, D) {
  let best = null, bd = 22;
  for (const u of rt.army.units) {
    if (!alive(u) || u.isPlayer || u.mounted || u.fleeing || u.name || u.isSub || u.isTaisho || u.stdHeld || u.banner || u.civ ||
        u.type === 'gun' || u.type === 'bow' || u._crouch || u.ramGrip || u._taikoTaken) continue;
    const dd = Math.hypot(u.pos.x - D.x, u.pos.z - D.z);
    if (dd < bd) { bd = dd; best = u; }
  }
  return best;
}

const _p = new THREE.Vector3();
const TAIKO_OLD = typeof location !== 'undefined' && /[?&]k1212taiko=0\b/.test(location.search);
export function tickDrums(rt, dt) {
  const L = rt._jinDaiko;
  if (!L || !L.length || !rt.army || !rt.player?.u) return;
  const F = rt.flags || {}, P = rt.player.u.pos;
  const war = !rt.over && !rt.withdrawal && !F.beforeWar && !F.hush && !rt.aftermath;
  for (const D of L) {
    const far = Math.hypot(P.x - D.x, P.z - D.z) > HEAR + 30;
    if (!war || far) { if (D.u) { release(D); D.u._taikoTaken = false; D.u = null; } continue; }
    if (!alive(D.u)) {
      if (D.u) { release(D); D.u._taikoTaken = false; D.u = null; }
      if ((D.pickT -= dt) > 0) continue;
      D.pickT = 4;
      D.u = pick(rt, D);
      if (!D.u) continue;
      D.u._taikoTaken = true;
    }
    const u = D.u;
    // 近くに敵：太鼓を離れて戦う
    let foe = false;
    rt.army.forNear(u.pos.x, u.pos.z, FOE_R, (o) => { if (!foe && o.alive && o.team !== u.team && !o.civ) foe = true; });
    if (foe || u.fleeing) { release(D); D.beat = -1; continue; }
    // 太鼓の脇の立ち所へ歩いて行き、太鼓へ向く
    at(D, STAND, 0, 0, _p);
    const dx = _p.x - u.pos.x, dz = _p.z - u.pos.z, dd = Math.hypot(dx, dz);
    u.target = null; u.atk = null;
    // 隊の持ち場（hold の anchor）へ毎コマ引き戻されるので、6m の内へ来たら脇に据える
    // 12/12 クラウド 山崎の持ち主（act bot 369秒★「兵が一息で飛んだ」：羽柴の本陣の侍が 6m 先の太鼓の脇へ一コマで据えられた）：
    //   本人の 130m 内（見える所・見張りの飛びの数えと同じ）では 0.6m まで歩かせて据える。遠い時は今までどおり 6m の内で据える。?k1212taiko=0 で前
    const seen = !TAIKO_OLD && Math.hypot(P.x - u.pos.x, P.z - u.pos.z) < 130;
    if (dd > 6 || (seen && dd > 0.6)) {
      release(D); D.beat = -1;
      const k = Math.min(1, (dd > 6 ? 2.6 : 3.2) * dt / dd);
      u.pos.x += dx * k; u.pos.z += dz * k; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
      if (K1756O2) syncBody(u);
      u.heading = Math.atan2(dx, dz); u.moving = 1;
      continue;
    }
    u.pos.x = _p.x; u.pos.z = _p.z; u.pos.y = rt.world.heightAt(_p.x, _p.z); u.moving = 0; u.swing = null;
    if (K1756O2) syncBody(u);
    u.heading = Math.atan2(-Math.cos(D.rot), Math.sin(D.rot));
    // 打つ間：撥の当たる面へ両手を伸ばす（拍の前 0.16 秒で振り上げ、当てて戻す）
    const g = D.grip;
    if (u.ramGrip !== g) { if (u.ramGrip) continue; g.u = u; g.visible = u.wpn ? u.wpn.visible : true; u.ramGrip = g; }
    if (u.wpn) u.wpn.visible = false;
    D.next -= dt;
    if (D.beat < 0 && D.next <= 0) {
      D.beat = 0; D.t = 0;
      if (rt.army.play) rt.army.play('jindaiko', { x: D.x, y: u.pos.y + 1, z: D.z }, 0.9);
    }
    let lift = 1, side = 0;   // lift 1＝振り上げ・0＝面に当たる
    if (D.beat >= 0) {
      D.t += dt;
      let near = 9, idx = 0;
      for (let i = 0; i < PAT.length; i++) { const e = D.t - PAT[i]; if (Math.abs(e) < Math.abs(near)) { near = e; idx = i; } }
      lift = near < 0 ? Math.min(1, -near / 0.16) : Math.min(1, near / 0.22);
      side = idx % 2;
      if (D.t > PAT[PAT.length - 1] + 0.6) { D.beat = -1; D.next = 8 + Math.random() * 6; }
    } else lift = 0.35;
    const y0 = rt.world.heightAt(D.x, D.z);
    // 右手・左手の撥（片方ずつ交互に。休みは両手を胸の前に）
    const hit = (s) => (D.beat < 0 ? 0.35 : (s === side ? lift : 0.75));
    const kr = hit(0), kl = hit(1);
    at(D, 0.3 + 0.28 * kr, y0 + 1.05 + 0.7 * kr, -0.12, g.right);
    at(D, 0.3 + 0.28 * kl, y0 + 1.05 + 0.7 * kl, 0.12, g.left);
  }
}

export function disposeDrums(rt) {
  for (const D of rt._jinDaiko || []) { release(D); if (D.u) D.u._taikoTaken = false; D.u = null; }
  rt._jinDaiko = null;
}
