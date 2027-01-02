// ======================================================================
// 比叡山 任務⑤「横川の鐘の綱を切り、早鐘を止めよ」（1/02 競4-2・docs/specs/k0102_hiei_kane.md。?k0102hk=0 で前の「無動寺谷に残る僧兵を退ける」）
//  ・横川の堂を押さえた後、僧兵が鐘楼へ走り、谷の衆を呼ぶ早鐘を突こうとする。本人が鐘の傍で綱を切る（十四秒・寄る僧兵を払いながら）
//  ・切り終えたら、駆け上がって来る二手の僧兵を鐘から払う（済みは共通の決め＝本人が討った数）。寄せは決まり通り 120m 先から来るので、着く前に段が済まないようにした
//  ・先に鐘へ着かれたら鐘が鳴り、無動寺谷の衆が加勢に来る（前の段の組をそのまま使う・来なければその分だけ兵は少ない）。どちらでも負けではない
//  ・鐘楼は今ある横川の鐘楼（hiei1571.js yokawa_shoro）。建物・材質・人は足さない
// ======================================================================
import { fight } from '../b_depth.js';
import { sfx } from '../audio.js';

export const HK = !globalThis.process?.versions?.node && !/[?&]k0102hk=0(&|$)/.test(globalThis.location?.search || '');
export const KANE = '横川の鐘の綱を切り、早鐘を止めよ';
const BELL = { x: -104, z: -215 }, NEAR = 4.6, CUT = 14, CLEAR = 3.2;
const d2 = (p) => Math.hypot(p.x - BELL.x, p.z - BELL.z);
const foe = (u) => u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.woundOut;

// 続きの段の列を組み替える（moreSteps の spec.remake）。谷・鐘楼・横川の三つの斬り合いを、鐘の段一つにまとめる
export function kaneSteps(steps) {
  const of = (t) => steps.findIndex((s) => s._o?.title === t);
  const a = of('無動寺谷の僧兵'), b = of('鐘楼の悪僧'), c = of('横川から回る僧兵');
  if (!HK || a < 0 || b < 0) return steps;
  const A = steps[a]._o, B = steps[b]._o, D = c < 0 ? null : steps[c]._o;
  const k = fight({ ...B, title: '横川の早鐘', sub: '鐘が鳴れば、谷の僧兵が集まる', obj: KANE, later: [], foes: (rt, m) => [...B.foes(rt, m), ...(D ? D.foes(rt, m) : [])],   // 鐘楼の組と、裏の道（横川から回る）組の二手が同時に走って来る
     limit: undefined, max: 240,
    say: [['明智光秀', '僧兵が鐘楼へ走る！　谷の衆を呼ばれる前に、鐘の綱を切れ！', 3.6]], reward: '横川の早鐘を止めた' });
  k.noTask = true; k.noHardCap = true; k.idleAdvance = false;   // 済みは下で決める（本人が綱を切るまで。討った数や時切れでは済まない）
  const start0 = k.start, tick0 = k.tick, end0 = k.end;
  k.start = function (rt, C, m, ctx) {
    k.noTask = true;
    start0.call(this, rt, C, m, ctx);
    for (const g of C.groups) if (g) g.k781solo = true;   // 波をそろえて待つ（wave_gather.js・最長二十四秒）と、着く前に綱が切れて一人も来なかった。すぐ鐘へ走らせる
    for (const g of C.groups) if (g && g.speed > 0 && g.speed < 3.4) g.speed = 3.4;   // 鐘へ走る
    C.cut = 0; C.cutT = null; C.rang = false; C.onBell = 0; C.chkT = 0; C.free = true;
    C.bellPin = { x: BELL.x, z: BELL.z, r: 3, hide: 3, key: 'hiei-kane', always: true };
    rt.marker('kane', () => BELL, '鐘の綱', { h: 4, guideAlways: true });
  };
  k.tick = function (rt, C, m, ctx, el, dt) {
    const fin = tick0.call(this, rt, C, m, ctx, el, dt);
    if (C.cutT != null) return fin;
    const P = rt.player.u;
    C.goal = BELL;
    if (rt.t >= C.chkT) {   // 四分の一秒ごと：鐘へ着いた僧兵と、本人の傍の僧兵を見る
      C.chkT = rt.t + 0.25;
      let at = false, near = false;
      for (const g of C.groups) { if (!g?.count || g.routed) continue;
        for (const u of g.units) if (foe(u)) { if (d2(u.pos) < 5) at = true; if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < CLEAR) near = true; } }
      C.free = !near;
      C.onBell = at && d2(P.pos) > 9 ? C.onBell + 0.25 : 0;
      if (!C.rang && C.onBell >= 2) {   // 本人が鐘を空けた間に二秒取り付かれたら鳴る（一度だけ）
        C.rang = true;
        rt.army.playFar('bellRapid', { x: BELL.x, y: rt.world.heightAt(BELL.x, BELL.z) + 1.1, z: BELL.z }, 0.85);
        C.later.push({ t: 0, foes: A.foes, say: ['足軽', '早鐘じゃ！　無動寺谷の僧兵が登って来るぞ！', 3.2] });
      }
    }
    {
      if (P.alive && d2(P.pos) < NEAR && C.free) {
        if (!C.cut) rt.say('足軽', '綱は太い。切れるまで、ここを離れるな！', 2.8);
        C.cut += dt;
      }
      const pct = Math.min(100, Math.round(C.cut / CUT * 100));
      rt.objProgress('dp', C.cut > 0 ? `鐘の綱 ${pct}%${C.free ? '' : '・寄る僧兵を払え'}` : '');
      if (C.cut < CUT) return false;
      C.cutT = rt.t; k.noTask = false; C.bellPin = null; C.goal = C.at; sfx('taiko', 0.9); rt.unmark('kane');
      rt.say('足軽', '綱が落ちた！　槌で突かれるな、寄る僧兵を払え！', 3);
    }
    return fin;   // 綱が落ちた後は、ほかの斬り合いの段と同じ（本人が決めの人数を討つまで済まない。k1489_task.js）
  };
  k.end = function (rt, C, m, ctx) {
    rt.unmark('kane'); sfx('taiko', 0.9);
    C.timeout = false; end0.call(this, rt, C, m, ctx);
    for (const g of C.groups) if (g?.count && !g.routed) {   // 鐘が止み、集まりかけた僧兵は谷へ散る（消さない・走って去る）
      const q = g.center(), L = Math.hypot(q.x - BELL.x, q.z - BELL.z) || 1;
      g.noRout = false; g.focus = null; g.routed = true; g.order = 'flee'; g.noRally = true; g.fleeSet = true; g.fleeDir = { x: (q.x - BELL.x) / L, z: (q.z - BELL.z) / L }; g.morale = 0;
      rt.army.routStep?.(g, 0);
    }
    rt.say('明智光秀', C.rang ? '鐘は止んだ。坂本の口を固めよ！' : '鐘は鳴らぬ。谷の僧兵は散ったぞ！', 3.2);
  };
  const out = [];
  steps.forEach((s, i) => { if (i === a) out.push(k); else if (i !== b && i !== c) out.push(s); });
  return out.filter((s, i) => s.kind !== 'rest' || out[i + 1]?.kind === 'fight');
}
