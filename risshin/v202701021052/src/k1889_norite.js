// K1889：撃った先を寄せて見せる間の、着いた所の舟の乗り手（k1889_utta.js の寄りに合わせて動く）
import * as THREE from 'three';
import { uttaCrew, uttaSpot } from './k1889_utta.js';
import { isNoRender } from './world_common.js';
import { VAT_GHOST, vatGhostReady, vatGhostVar } from './crowd_vat.js';

// 着いた所の舟の乗り手：いつもは遠くで見る箱の形なので、寄せて見せる間だけ、同じ数・同じ置き場・同じ向きの「見せの兵」（本物の兵の形の束。crowd_vat.js）に替える。
//   貸す兵を一人も控えられない時は箱の形のまま。替えるのは、まだ舟が小さく見える寄り始めと戻り終わり
const CREW_MAX = 48, _cm = new THREE.Matrix4();
// 貸す姿の控え（三人まで・戦に一度ずつ）：その場にいる本物の敵の姿・得物・焼いた動きを写す。元の兵が倒れても見せの兵は消えない・替わらない
function crewLoan(S, rt) {
  const T = S.tpls || (S.tpls = []);
  if (T.length < 3) for (const u of rt.army.units) {
    if (u.team !== 1 || u.isPlayer || u.name || u.mounted || !u.alive || u.dying || u.type === 'bow' || u.type === 'samurai' || !u.mesh || !u.look || !u.wpn || T.some((t) => t.src === u.id || t.look === u.look)) continue;
    const c = u.mesh.scale, k = (c.x + c.z) / 2 || 0.9, t = Object.create(u), M = new THREE.Matrix4().makeScale(-k, c.y || 0.9, k);   // 兵の形は皆 左右の映しで置かれている（units_look.js mirrorMatrix。印を落とすと面が裏返り、白い板に見える）
    Object.defineProperties(t, { src: { value: u.id }, perch: { value: null }, perchVat: { value: null }, death: { value: null }, imp: { value: false }, efuda: { value: null }, duelW: { value: null }, tatake: { value: null }, dragging: { value: null }, climb: { value: null }, naka: { value: 0 }, isStandard: { value: false }, standardFlag: { value: null }, gone: { value: false }, alive: { value: true }, dying: { value: null }, heading: { value: 0 }, pos: { value: { x: 0, y: 0, z: 0 } }, mesh: { value: { matrixWorld: M } }, wpn: { value: u.wpn }, vatL: { value: u.vatL, writable: true }, vatR: { value: u.vatR, writable: true }, vatW: { value: u.vatW, writable: true }, vatWK: { value: u.vatWK, writable: true } });
    T.push(t); if (T.length >= 3) break;
  }
  return T;
}
// 一発目から替えられるよう、撃つ前に控えの姿を焼いておく。舟の敵は「高い所に立つ」印（perch）・「近くは骨の人で描く」印（imp）が付いていて、そのままでは焼いた姿を貸せない＝控えの側だけ印を外す
function crewWarm(S, rt) {
  if ((S.warmT = (S.warmT || 0) + 1) % 30 || isNoRender() || !VAT_GHOST.on) return;
  const T = crewLoan(S, rt); let ok = 0; for (const t of T) if (vatGhostReady(t)) ok++;
  S.warm = T.length > 0 && ok === T.length;
}
function crewOff(S) {
  for (let i = 0; i < S.crewN; i++) { const c = S.crew[i], k = VAT_GHOST.camp.indexOf(c.g); if (k >= 0) VAT_GHOST.camp.splice(k, 1); if (c.m) c.m.visible = true; c.m = null; c.g.tpl = null; }
  S.crewN = 0;
}
function crewAdd(S, rt, ship, R) {
  const m = ship?.userData?.crew; if (!m || !m.visible || !ship.visible || S.crewN + m.count > CREW_MAX) return;
  if (Math.hypot(ship.position.x - uttaSpot.x, ship.position.z - uttaSpot.z) > R) return;
  for (let i = 0; i < m.count; i++) {
    const n = S.crewN++, c = S.crew[n] || (S.crew[n] = { m: null, i: 0, g: { x: 0, y: 0, z: 0, yaw: 0, sp: 0, ph: 0, seed: (n * 7 % 11) / 11, var: vatGhostVar(8101 + n), keep: true, tpl: null } });
    c.m = m; c.i = i; VAT_GHOST.camp.push(c.g);
  }
  m.visible = false;
}
uttaCrew.tick = function (p, S) {
  const rt = p.rt, show = S.on && !(S.back && S.e < 0.06);
  if (!show) { if (S.crewN) crewOff(S); if (!S.warm) crewWarm(S, rt); return; }
  if (!S.crewN && !S.back && S.e < 0.5 && !isNoRender() && VAT_GHOST.on && crewLoan(S, rt).some(vatGhostReady)) {
    const F = rt.flags;   // 着いた所の舟から先に、画に入る隣の舟まで（人数の上限まで）
    for (const R of [16, 36]) {
      for (const b of F.boats || []) crewAdd(S, rt, b.m, R); for (const b of F.far || []) crewAdd(S, rt, b, R); for (const b of F.mass || []) crewAdd(S, rt, b, R); for (const b of F.seaShips || []) crewAdd(S, rt, b.m, R);
    }
  }
  for (let i = 0; i < S.crewN; i++) {
    const c = S.crew[i], g = c.g;
    if (!g.tpl || !vatGhostReady(g.tpl)) {   // 貸す姿が描けない間に抜け落ちないよう、描ける姿へ。一つも無ければ箱の形へ戻す（消さない）
      g.tpl = null; for (let k = 0, n = S.tpls.length; k < n && !g.tpl; k++) if (vatGhostReady(S.tpls[(i + k) % n])) g.tpl = S.tpls[(i + k) % n];
      if (!g.tpl) { crewOff(S); return; }
    }
    if (i === 0 || S.crew[i - 1].m !== c.m) c.m.updateWorldMatrix(true, false);
    c.m.getMatrixAt(c.i, _cm); _cm.premultiply(c.m.matrixWorld); const e = _cm.elements;
    g.x = e[12]; g.y = e[13]; g.z = e[14]; g.yaw = Math.atan2(e[8], e[10]);
  }
};
