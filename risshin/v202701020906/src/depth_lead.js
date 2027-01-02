// 12/31 K1996（kaito「完璧にして」・docs/specs/kacchu_sanpen_1231.md）：陣立ての表（def.depth）の備の大将を、名の付いた武将として場に立てる共通の手。
//   陣立ての備（bind の無い at の備）は、大将の名を札と幟にだけ使い、本物の兵に替わる時（wake の輪）も名の将を立てていなかった
//   （関ヶ原の黒田長政・細川忠興＝布陣図 docs/fujin/k06_sekigahara.md の「本物（黒田・細川・加藤）」なのに体が無い。全戦の陣立てで 24 備）。
//   やり方＝足さずに替える：備の軽い兵が本人の近くで本物へ替わる時（battle_army_kit.js wakeGroup）、最初の一人を その備の大将（名の武将）にする。
//   兵の数は一人も増えない（本物の上限いっぱいで回る関ヶ原でも立つ）。具足は武将の表と 3D の形のまま（コードで形を組まない）。
//   名の付いた兵は遠くへ戻す手（recycle）の外なので、近づいた後に消えない。同じ名が場に居る・出す備えにある・一度立てた時は替えない（rt.flags._dr31）。
//   陣立ての備が空の入れ物（noFake・関ヶ原の黒田・細川の本陣）で替える兵が居ない時は、depthLeadTick が備の真ん中に将と供二人を一度だけ立てる。
//   その前に、遠く（90m 先）・画面の外・斬り合っていない名の無い兵を同じ数だけ眠らせて枠を空ける（real_focus.js sleepFarFor・数は組の覚えに残り近づけば起きる）＝本物の兵の数は増えない。
//   見えている所には立てない（霧の奥か画面の外の間だけ＝kaito 12/22「急に現れる」）。一秒に一人まで。本人の 170m 内の備だけ（陣立ての表で lead: true の備は遠くても・先に）。
//   入れる：?dr31=1（既定は切＝前のまま。重さの審査で draw call が増えたため。docs/specs/kacchu_sanpen_1231.md）。戦ごとに def.depthLead === false。
import * as THREE from 'three';
import { GENERALS } from './units_data.js';
import { ST } from './army_depth.js';
import { realFromLight } from './depth_reserve.js';
import { sleepFarFor } from './real_focus.js';
import { realCapOf } from './device_tier.js';
import { FLAT } from './flat_rule.js';

export const DR31 = typeof location !== 'undefined' && /[?&]dr31=1(&|$)/.test(location.search);   // 12/31 既定は切（重さの審査の問い3：関ヶ原で draw call 55→65。実機で 30fps を確かめるまで ?dr31=1 の時だけ）

// army_depth_view.js：陣立ての備を軽い大軍にした時、その軍に大将の名を結ぶ
export function drTag(A, s) {
  if (DR31 && A && s && s.taisho && GENERALS[s.taisho] && !(s.o && (s.o.bind || s.o.real === false)) && s.layer !== 'konida') A._drLead = s.taisho;
}

// battle_army_kit.js wakeGroup：その軍の兵を本物へ替える時、まだ立っていない大将の名を一度だけ返す
export function drWakeName(rt, A) {
  const nm = A && A._drLead;
  if (!DR31 || !nm || !rt?.army || rt.def?.depthLead === false) return null;
  const U = rt.flags._dr31 || (rt.flags._dr31 = new Set()), R = rt.army;
  if (U.has(nm) || R.units.some((u) => u.name === nm) || (R.reserveUnits || []).some((u) => u.name === nm)) return null;
  U.add(nm);
  return nm;
}

const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere(new THREE.Vector3(), 6);
function seen(rt, x, z) {
  const cam = rt.camera; if (!cam || !cam.projectionMatrix) return false;
  const c = cam.position; if (Math.hypot(x - c.x, z - c.z) > Math.max(90, FLAT.far || 92) + 20) return false;
  cam.updateMatrixWorld(); _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
  _sp.center.set(x, (rt.world?.heightAt?.(x, z) ?? 0) + 1.5, z);
  return _fr.intersectsSphere(_sp);
}

// battle.js が depthRealTick の隣で呼ぶ。一秒に一度だけ見る
export function depthLeadTick(rt, enemyGroup, allyGroup) {
  const V = rt.flags.depth;
  if (!DR31 || !V || !rt.def || rt.def.depthLead === false || rt.def.town || rt.def.dojo) return;
  const me = rt.player?.u; if (!me?.alive) return;
  const L = rt.flags._dLead || (rt.flags._dLead = { t: 0, m: new Map() });
  if ((rt.t || 0) < L.t) return;
  L.t = (rt.t || 0) + 1;
  const U = rt.flags._dr31 || (rt.flags._dr31 = new Set()), A = rt.army;
  // 陣立ての表で lead: true の備（布陣図が「本物」と書く大将）を先に見る。遠くても立てる（戦の始めの、本物の枠に空きのある内に）
  for (const pass of [1, 0]) for (const D of [V.A, V.B]) {
    if (!D || !D.sonae) continue;
    const team = D.team === 1 ? 1 : 0;
    for (const s of D.sonae) {
      if (pass === 1 && !s.o?.lead) continue;
      if (pass === 0 && s.o?.lead) continue;
      const nm = s.taisho;
      if (!nm || !GENERALS[nm] || !s.o || s.o.bind || s.o.real === false || s.layer === 'konida') continue;
      const g = L.m.get(s);
      if (g) {   // 立てた将は備の持ち場へ付いて歩く
        if (g.count > 0 && !g.routed && Math.hypot((g.anchor?.x ?? s.x) - s.x, (g.anchor?.z ?? s.z) - s.z) > 15) { g.order = 'move'; g.dest = { x: s.x, z: s.z }; g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: s.x, z: s.z }; q.dest = null; q.onArrive = null; }; }
        continue;
      }
      // 替える兵の居る備（空でない軽い大軍）は wake に任せる
      const vg = V.vis?.get(s)?.g; if (vg?.army && !vg.army.empty) continue;
      if (U.has(nm) || s.state === ST.AWAY || s.state === ST.ROUTING || s.gone || s.men <= 0) continue;
      if ((!s.o.lead && Math.hypot(s.x - me.pos.x, s.z - me.pos.z) > 170) || seen(rt, s.x, s.z)) continue;
      if (A.units.some((u) => u.name === nm) || (A.reserveUnits || []).some((u) => u.name === nm)) { U.add(nm); continue; }
      let live = 0; for (const u of A.units) if (u.alive && !u.gone) live++;
      const over = Math.min(3, live + 3 - realCapOf(rt.def));   // 立てる三人ぶんだけ（戦がもう上限を越えていても、眠らせるのは三人まで＝差し引き 0）
      if (over > 0 && sleepFarFor(rt, over, 90, { attackOk: true }) < over) return;   // K794 と同じ：140m 先・画面の外の斬り合いの組も眠らせてよい   // 眠らせて空けられない時は立てない（次の秒にまた見る）
      U.add(nm);
      let n = null;
      try {
        n = realFromLight(rt, { x: s.x, z: s.z, w: 6, count: 40, facing: D.facing, team, look: { flag: s.flag || D.flag, armor: s.armor || D.armor }, min: 2 },
          enemyGroup, allyGroup, 0.05, 2, nm + 'の旗本', [nm]);
      } catch (e) { n = null; }
      if (n) { n.anchor = { x: s.x, z: s.z }; L.m.set(s, n); } else U.delete(nm);
      if (pass === 0) return;   // 一秒に一人まで（重さ）。lead の備（関ヶ原は二つ）は同じコマで続けて立てる＝本物の枠が空いているのは始めの一コマだけ（次の秒に前線の組が埋める）
    }
  }
}
