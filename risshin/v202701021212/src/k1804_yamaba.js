// K1804（kaito 12/29「侍大将の山場から始める」・紙 docs/specs/k1804_yamaba_1229.md）：終の逆寄せの侍大将を「崩して、決めの一太刀」で討つ山場にする。
//   根：侍大将は二〜三太刀で倒れ、倒れる前でも本人が波の兵を三人討つと波が了っていた（k780_jikan.js の了本）。硬くするだけの手（?k1756l・l2）は効かなかった。
//   作り：本人が当てるたびに構えが減る（頭上の今ある棒 K1406 がそれを写す。新しい棒・字は足さない）。手を休めると戻る。
//     尽きると膝をつき赤い印が出る（OPEN 秒）。その間の本人の一太刀で必ず討てる。逃すと構えが半ば戻る。
//     崩れる前は命が FLOOR より減らない（味方の刃・玉でも）。本人が斬り結ぶ間は、周りの兵を三人討っても波は了らない（k780_jikan.js の hold）。
//     本人が当ててから GIVE 秒で決まらなければ下限を外し、並の斬り合いに戻す（戦を止めない）。
//   兵の数・出し入れ・描く人の形は触らない。?k1804y=0 で前
import { gaugeFrac, gaugeHold } from './k1406_gauge.js';
import { reduceMotion } from './settings.js';
export const YAMABA = typeof location !== 'undefined' && !/[?&]k1804y=0(&|$)/.test(location.search);
const OPEN = 3.2, FLOOR = 0.35, WAIT = 0.6;
export const yamabaMin = (sec, i = 0) => (sec > 0 ? Math.max(8, sec * 0.7) : 9) + Math.min(10, i * 2.5);   // 一番早く崩れる秒（戦が k780LeadSec で長さを決めた時はその七割）。後の波の将ほど崩れにくい＝同じ立ち合いの繰り返しにせず、終わりを一番の山にする
export const yamabaGive = (sec, i = 0) => Math.max(sec || 0, 20) + 25 + Math.min(10, i * 2.5);

export function yamabaStart(L, sec, army, i = 0) {
  const min = yamabaMin(sec, i);
  const D = L._k780D = { t0: null, hits: 0, tk: 0, lastT: 0, open: 0, brk: 0, pend: false, fin: false, gone: false, give: yamabaGive(sec, i) };
  L.poiseVsP = true;   // 崩れるまでは、本人の軽い当たりで振りを止めない
  L._k780cap = (amount, src) => {
    const now = army.time, me = !!src?.isPlayer;
    if (D.gone) return amount;
    if (!me) return Math.min(amount, Math.max(0, L.hp - L.maxHp * (D.t0 == null ? WAIT : FLOOR)));
    if (D.t0 == null) { D.t0 = now; D.lastT = now - 1; }
    D.hits++;
    if (D.open > now && !D.pend) { D.fin = true; D.gone = true; return L.hp + 1; }   // 決めの一太刀
    if (D.open <= now && now - D.lastT > 0.25) {   // 一振りの二重の当たりは一度と数える
      const r = amount / (L.maxHp || 1);
      D.tk = Math.min(1, (now - D.t0 + 2) / min, D.tk + (r < 0.05 ? 0.09 : r > 0.2 ? 0.26 : 0.18));   // 受けられた・甲冑に止まった一撃は浅く
      D.lastT = now;
      if (D.tk >= 0.999) { D.open = now + OPEN; D.brk++; D.pend = true; }   // 姿は次の刻に付ける（この一撃の怯みが後から上書きするため）
    }
    return Math.min(amount, Math.max(0, L.hp - L.maxHp * FLOOR));
  };
  gaugeFrac(L, () => D.gone ? null : D.open > army.time ? 0 : 1 - D.tk);
}

// 返り値 1＝大将を待つ・2＝斬り合いの間（波は了らない）・0＝前の決まり
export function yamabaTick(rt, W, dt) {
  const L = W.lead, D = L?._k780D;
  if (!D || !L.alive || L.gone || L.fleeing) return 0;
  const army = rt.army, now = army.time;
  if (!D.gone && D.t0 != null && now - D.t0 > D.give) D.gone = true;
  const f = D.gone ? 0 : D.t0 == null ? WAIT : FLOOR;
  L.hpFloor = f;
  if (f > 0 && L.hp <= L.maxHp * f) { L.hp = L.maxHp * f; if (L.wounds) L.wounds.bleed = 0; }
  if (D.gone) { L.poiseVsP = false; return 0; }
  if (D.pend) {
    D.pend = false; D.open = now + OPEN;
    L.atk = null; L.swing = null; L.guarding = 0; L.stagger = Math.max(L.stagger || 0, OPEN); L.cd = Math.max(L.cd || 0, OPEN); L.lastKneelT = now;
    // 膝をつき続ける姿は、よろけ（stagger 0.7 より上）で出る（humans_animate.js の kneelK）。hit の印が 'kneel' だとその姿が止まるので 'recoil' にする
    if (!L.mounted) L.hit = L.lastHit = { kind: 'recoil', t: 0, dur: 0.5, amp: 1.3, severity: 0.8, from: 'front', side: 1, part: 'torso', res: 'hit', heavy: true, wkind: 'thrust' };
    army.play('parry', L.pos, 1.3); army.play('hurtGasp', L.pos, 1.2);
    if (rt.game && !reduceMotion()) rt.game.hitstop = Math.max(rt.game.hitstop || 0, 0.1);
    gaugeHold(rt, L, OPEN);
  } else if (D.open && D.open <= now) { D.open = 0; D.tk = 0.45; D.lastT = now; }   // 逃した：構えが戻る
  else if (!D.open && now - D.lastT > 3) D.tk = Math.max(0, D.tk - dt * 0.1);
  if (D.t0 != null) return 2;
  return W.arr == null || rt.t - W.arr < 30 ? 1 : 0;
}
