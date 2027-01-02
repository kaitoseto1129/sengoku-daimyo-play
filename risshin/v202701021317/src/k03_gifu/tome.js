// ======================================================================
// 岐阜城　任務⑥：腹を切ろうとする織田秀信へ、福島正則より先に駆け寄って止める（1/02 競4-2・docs/specs/k0102_gifu_tome.md）
//  ・本丸の門の旗本が崩れた後、すぐ降る場へ入らず、本人が秀信の座まで走る段を一つ挟む（突→競。本人が動く締め）
//  ・本人が先なら本人の声で止まる。福島が先なら今まで通り福島が止める（史料の形）。どちらでも負けにはしない
//  ・兵は足さない。今いる福島の隊と、座の近習だけで行う
// ======================================================================
const NEAR = 4.2;   // 声の届く間（m）
const TEXT = '自害しようとする織田秀信へ、福島正則より先に駆け寄って止めよ';
const live = (g) => !!g && g.units.some((u) => u.alive && !u.gone);

// 秀信と近習は座を動かない（打たれた返しで相手を持つと、秀信が本人へ二十m 歩いて来た）
function calm(H) { for (const u of H.units) { u.invuln = true; u.noTarget = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.cover = null; u.escort = null; } }

// 走る間だけ、まだ立っている布陣の城方（上台所・二の丸の脇の備）に刃を収めさせる（落城と聞いて手を止めた形）。済んだら元へ戻す
function hush(rt, T) {
  const F = rt.flags;
  for (const g of rt.army.groups) if (g.team === 1 && g !== F.hide && !g._tome && !g._fallen && live(g)) {
    g._tome = true; T.hush.push([g, g.peaceful, g.fire]); g.peaceful = true; g.fire = false;
    for (const u of g.units) if (!u.noTarget) { u._tomeNT = true; u.noTarget = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; }
  }
}
function unhush(T) {
  for (const [g, p, f] of T.hush) { g.peaceful = p; g.fire = f; g._tome = false; for (const u of g.units) if (u._tomeNT) { u._tomeNT = false; u.noTarget = false; } }
  T.hush.length = 0;
}

// 始める（始められない時は false ＝今まで通りその場で降る場へ）
export function tomeStart(rt, def) {
  const F = rt.flags, P = rt.player?.u, h = F.hideU;
  if (F.tome || !P?.alive || !h?.alive || h.gone || !live(F.hide)) { F.tomeNo = `本${!!P?.alive} 秀${!!h?.alive}${h?.gone ? '去' : ''} 近習${live(F.hide)}`; return false; }
  const d = Math.hypot(P.pos.x - h.pos.x, P.pos.z - h.pos.z);
  if (d > 120) { F.tomeNo = `遠い ${Math.round(d)}m`; return false; }   // 麓まで下りていた回は今まで通り（走っても間に合わない）
  const seat = h.pos, T = F.tome = { t0: rt.t, lim: Math.min(40, 6 + d / 3.4), by: null, seat, hush: [], ht: 0 };   // 行き先は秀信その人
  // 城方は本丸へ逃げ、秀信と近習は討てない・斬りかからない（降る場と同じ）
  for (const g of F.foes) if (g !== F.hide) def.fall(rt, g);
  const H = F.hide;
  H.order = 'hold'; H.dest = null; H.focus = null; H.aggro = 0; H.seekRange = 0; H.fire = false; H.peaceful = true; H.noAI = true;
  calm(H);
  // 池田長吉の手も本人の後から門の内へ走る（下知を待って門の外に立ち尽くさない）
  if (live(F.naga)) { const g = F.naga; g._gfTo = null; g._gfGo = false; g.focus = null; g.onArrive = (q) => { q.order = 'hold'; }; g.order = 'move'; g.dest = { x: seat.x - 7, z: seat.z - 3 }; g.speed = 4.6; }
  rt.obj('s6', TEXT, 'main');   // ⑤を済にする前に出す（主の札が尽きたと見て早仕舞いしないように）
  rt.objDone('s5');
  rt.marker('hide', () => h.pos, '織田秀信', { person: true, guidePerson: () => h, guideName: '織田秀信' });
  rt.say('織田秀信', '……これまでか。祖父の城を守れなんだ。腹を切る。介錯を', 3.6);
  rt.after(4, () => { if (!T.by) rt.say('池田長吉', '死なせるな！　福島より先に駆け寄って止めよ！', 3); });
  return true;
}

// 毎コマ：本人が寄ったか、福島が先に着いたか。決まったら def.win へ
export function tomeTick(rt, def) {
  const F = rt.flags, T = F.tome, P = rt.player.u;
  if (!T || T.by || F.ending) return;
  if (F.hide) calm(F.hide);
  if (rt.t >= T.ht) { T.ht = rt.t + 1; hush(rt, T); }
  const el = rt.t - T.t0, S = T.seat;
  const d = P.alive ? Math.hypot(P.pos.x - S.x, P.pos.z - S.z) : 99;
  if (!T.fuku && el > 3 && live(F.fuku)) {   // 福島の隊も座へ走る（刻限ちょうどに着く速さ）
    T.fuku = true;
    const g = F.fuku, c = g.center();
    g._gfTo = null; g.onArrive = (q) => { q.order = 'hold'; }; g.focus = null;
    g.order = 'move'; g.dest = { x: S.x - 5, z: S.z + 4 }; g.peaceful = true; g.fire = false; g.aggro = 0;
    g.speed = Math.max(2.5, Math.min(5.5, Math.hypot(c.x - S.x, c.z - S.z) / Math.max(4, T.lim - 3)));
  }
  if (d < NEAR) T.by = 'me';
  else if (el > T.lim) T.by = 'fuku';
  if (!T.by) return;
  unhush(T);
  rt.objDone('s6');
  def.win(rt);
}
// 続きの段（tokugawa_more）が始まると城方は皆逃げの下知を受け、秀信と近習まで本丸から消え、降る場に秀信が居なかった。座の組だけは残し、刃を収めて待たせる
export function seatKeep(rt) {
  const F = rt.flags, H = F.hide;
  if (!H || F.ending || F.tome) return;
  if (F.step >= 5) H.keepOnWin = true;
  if (F.k652m !== 'on' || F._seatT > rt.t) return;
  F._seatT = rt.t + 0.5;
  H.order = 'hold'; H.aggro = 0; H.seekRange = 0; H.fire = false; H.peaceful = true; H.noAI = true; H.noRout = true;
  calm(H);
}
export const tomePin = (rt) => (rt.flags.tome && !rt.flags.tome.by ? rt.flags.tome.seat : null);
