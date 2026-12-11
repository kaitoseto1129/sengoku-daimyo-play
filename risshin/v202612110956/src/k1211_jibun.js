// kaito 12/11 実機（docs/status/kaito_play_1211.md 17・1・7）「任務が自分は何もしていないのに勝手に終わる」・K780「任務は本人がやらないと進まない」
//   段を toStep(rt, n) で進める戦（徳川編の上田・岐阜・鴫野・樫井・八尾若江・天下返し・杭瀬川）で、段の刻限・味方の手・静けさの抜け道が
//   立つだけの本人の段を次々に済ませていた（docs/status/k780_idle.md：上田 5段・天下返し 5段・岐阜 3段・八尾若江 3段）。
//   段を進める前に、本人がその段で何かしたか（一人でも討った・その段の行き先の印に着いた）を見る。していなければ進めずに預かり、
//   した時にその場で進める（数・道・兵は変えない）。戦の途中の保存からの作り直し（resumingCp）と、勝ち負けの締めは止めない。
//   ?k1211_17=0 で前の通り。
const OFF = typeof location !== 'undefined' && /[?&]k1211_17=0\b/.test(location.search);
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function pinOf(rt) {
  try {
    const g = rt.def.goalSignTarget?.(rt) || rt.def.missionPin?.(rt);
    return g && Number.isFinite(g.x) ? g : null;
  } catch (e) { return null; }
}

// def：戦の定義（toStep と update を持つ）。o.stepOf(rt)：今の段（既定 rt.flags.step）。o.need：段で討つ数（既定 1）。
// o.spot(rt, step)：印の無い段の行き先（有れば）。o.free(rt, step)：本人の手が要らない段（話の段・締めの段）なら true。
export function jibunGate(def, o = {}) {
  if (OFF || !def || def._k1211) return def;
  def._k1211 = true;
  const stepOf = o.stepOf || ((rt) => rt.flags?.step || 0);
  const need = o.need ?? 1;
  const S = (rt) => rt._k1211 || (rt._k1211 = { step: null, k0: 0, at: false, pend: null });
  const sync = (rt) => {
    const s = S(rt), n = stepOf(rt);
    if (s.step !== n) { s.step = n; s.k0 = rt.stats?.kills || 0; s.at = false; }
    return s;
  };
  const did = (rt) => {
    const s = sync(rt), n = s.step;
    if (!n || rt.over || rt.flags?.ending || o.free?.(rt, n)) return true;
    return (rt.stats?.kills || 0) - s.k0 >= need || s.at;
  };
  const t0 = def.toStep;
  if (t0) def.toStep = function (rt, n, ...a) {
    if (rt && !rt.resumingCp && rt.player && n > stepOf(rt) && !did(rt)) { S(rt).pend = Math.max(S(rt).pend || 0, n); return; }
    const r = t0.call(this, rt, n, ...a);
    if (rt) { const s = sync(rt); if (s.pend != null && s.pend <= stepOf(rt)) s.pend = null; }
    return r;
  };
  // o.calls：段を進める関数の名（stage2・stage3 …）。toStep の無い戦（天王寺・岡山）は、その呼び出しを同じく預かる
  for (const m of o.calls || []) {
    const f = def[m]; if (typeof f !== 'function') continue;
    def[m] = function (rt, ...a) {
      if (rt && !rt.resumingCp && rt.player && !did(rt)) { S(rt).call = { m, a, step: stepOf(rt) }; return; }
      return f.call(this, rt, ...a);
    };
  }
  const u0 = def.update;
  def.update = function (rt, dt, ...a) {
    const r = u0 ? u0.call(this, rt, dt, ...a) : undefined;
    if (!rt || !rt.player || rt.over) return r;
    const s = sync(rt), P = rt.player.u.pos;
    if (!s.at) {
      const p = pinOf(rt) || o.spot?.(rt, s.step);
      if (p && d2(P, p) <= Math.max(10, (p.r || 0) + 4)) s.at = true;
    }
    if (s.pend != null && s.pend > stepOf(rt) && did(rt)) { const n = s.pend; s.pend = null; this.toStep(rt, n); }
    if (s.call && did(rt)) { const c = s.call; s.call = null; if (c.step == null || c.step === stepOf(rt)) this[c.m](rt, ...c.a); }
    return r;
  };
  return def;
}
