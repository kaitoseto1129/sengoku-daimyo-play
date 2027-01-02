// ======================================================================
// 長島 任務③「舟着場へ下り、門徒の舟の綱を切れ」（1/02 競4-2・docs/specs/k0102_naga_tsuna.md。?k0102ng=0 で前の「旗を立てよ」）
//  ・舟着場を取った後、岸に繋がれた門徒の小舟三艘の綱を、本人が一本ずつ切る（一本六秒・傍に敵が居る間は進まない）
//  ・切れた舟は今までと同じ道で川下へ流れる（b_nagashima.js の advSlides）。三艘とも流れたら舟着場に織田の旗が立ち、九鬼の船が進む
//  ・舟を取り返しに来るのは、前の舟着場の段で後から来ていた「横付けした舟の門徒」。兵は足さない
//  ・舟を断って川を塞ぐのは『信長公記』巻七の囲み（九鬼らの大船で水路を塞ぐ）に沿う。綱を切るのは遊びの補い
// ======================================================================
import * as THREE from 'three';
import { fight } from '../b_depth.js';
import { sfx } from '../audio.js';

export const NG = !globalThis.process?.versions?.node && !/[?&]k0102ng=0(&|$)/.test(globalThis.location?.search || '');
export const TSUNA = '舟着場へ下り、門徒の舟の綱を切れ';
// 岸の杭の所と、そこに繋ぐ舟の所（舟は分流の深み x -62 のあたり）
export const KUI = [{ x: -57.5, z: -79.5 }, { x: -57.5, z: -87.5 }, { x: -57, z: -95.5 }];
export const BOATS = [[-63, -80.5, .1], [-62.6, -88.5, -.1], [-63, -96.5, .05]];
const CUT = 6, NEAR = 4.6, NEAR2 = 9, CLEAR = 3.2;
const foe = (u) => u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.woundOut;

// 杭三本（一つの形）と綱三本。材質は杭の木と藁縄の二つ
export function ropes(rt, boats) {
  const F = rt.flags, W = rt.world;
  if (F.ngTsuna) return F.ngTsuna;
  const mat = new THREE.MeshLambertMaterial({ color: 0x6b5638 });
  const nawa = new THREE.MeshLambertMaterial({ color: 0xc2a468 });
  const kui = new THREE.InstancedMesh(new THREE.CylinderGeometry(.09, .11, 1.5, 6), mat, KUI.length), M = new THREE.Matrix4();
  const list = KUI.map((k, i) => {
    const y = W.heightAt(k.x, k.z);
    kui.setMatrixAt(i, M.makeTranslation(k.x - .5, y + .6, k.z));
    // 綱は少したるむ管（杭の頭 → 舟の舳先の縁）
    const b = boats[i].position, a = new THREE.Vector3(k.x - .5, y + 1.25, k.z), e = new THREE.Vector3(b.x + .7, b.y + .55, b.z);
    const mid = a.clone().add(e).multiplyScalar(.5); mid.y -= .15;
    const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, e), 8, .055, 5), nawa);
    rt.scene.add(rope);
    return rope;
  });
  kui.instanceMatrix.needsUpdate = true; rt.scene.add(kui);
  return (F.ngTsuna = list);
}

export function tsuna(o) {
  const k = fight({ at: KUI[0], title: '門徒の舟', sub: '舟を流せば、もう砦から逃げ出せぬ', obj: TSUNA, max: 200, foes: o.foes, noRefill: true,
    say: [['組頭', '岸の舟の綱を切れ！　三艘とも流してしまえ', 3.2], ['足軽', '門徒が舟を取り返しに来るぞ！', 2.8]] });
  k.noTask = true; k.noHardCap = true; k.idleAdvance = false; k.limit = Infinity; k.killAll = false;   // 済みは本人が綱を三本切る事だけ
  const start0 = k.start, tick0 = k.tick, end0 = k.end;
  const aim = (rt, C) => { C.at = KUI[C.i]; C.goal = KUI[C.i]; };
  k.start = function (rt, C, m, ctx) {
    C.i = 0; C.i0 = rt.t; C.cut = 0; C.chkT = 0; C.free = true;
    start0.call(this, rt, C, m, ctx);
    for (const g of C.groups) if (g) { g.k781solo = true; if (g.speed > 0 && g.speed < 3.4) g.speed = 3.4; }   // 波をそろえて待たず、すぐ舟へ走る
    aim(rt, C);
    rt.marker('dp', () => KUI[Math.min(C.i, 2)], '舟の綱', { h: 2.4 });
  };
  k.tick = function (rt, C, m, ctx, el, dt) {
    tick0.call(this, rt, C, m, ctx, el, dt);
    if (C.i >= KUI.length) return true;
    aim(rt, C);
    const P = rt.player.u, q = KUI[C.i];
    if (rt.t >= C.chkT) {
      C.chkT = rt.t + .25; C.free = true;
      for (const g of C.groups) if (g?.count && !g.routed) for (const u of g.units) if (foe(u) && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < CLEAR) C.free = false;
    }
    if (P.alive && !P.downed && C.free && Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < (rt.t - C.i0 > 60 ? NEAR2 : NEAR)) C.cut += dt;   // 一本に六十秒かかる時（杭の傍が兵で塞がる）は九m まで緩める
    rt.objProgress('dp', `舟の綱 ${C.i}／3${C.free ? '' : '・寄る門徒を払え'}`);
    if (C.cut < CUT) return false;
    C.cut = 0;
    o.onCut(rt, C.i); sfx('taiko', .7);
    C.i++; C.i0 = rt.t;
    rt.say('足軽', C.i < 3 ? '切れた！　舟が流れて行く。次じゃ！' : '三艘とも流れた！', 2.4);
    return C.i >= KUI.length;
  };
  k.end = function (rt, C, m, ctx) { C.timeout = false; end0.call(this, rt, C, m, ctx); o.done?.(rt, C); };
  return k;
}
