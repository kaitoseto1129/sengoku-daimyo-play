// kaito 12/11 実機（docs/status/kaito_play_1211.md 17・1・7）「任務が自分は何もしていないのに勝手に終わる」・K780「任務は本人がやらないと進まない」
//   段を toStep(rt, n) で進める戦（徳川編の上田・岐阜・鴫野・樫井・八尾若江・天下返し・杭瀬川）で、段の刻限・味方の手・静けさの抜け道が
//   立つだけの本人の段を次々に済ませていた（docs/status/k780_idle.md：上田 5段・天下返し 5段・岐阜 3段・八尾若江 3段）。
//   段を進める前に、本人がその段で何かしたか（一人でも討った・その段の行き先の印に着いた）を見る。していなければ進めずに預かり、
//   した時にその場で進める（数・道・兵は変えない）。戦の途中の保存からの作り直し（resumingCp）と、勝ち負けの締めは止めない。
//   ?k1211_17=0 で前の通り。
const OFF = typeof location !== 'undefined' && /[?&]k1211_17=0\b/.test(location.search);
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const K564STEP_OFF = typeof location !== 'undefined' && /[?&]k564step=0(&|$)/.test(location.search);
const NP_OFF = typeof location !== 'undefined' && /[?&]k1211_nopin=0\b/.test(location.search);

function pinOf(rt) {
  try {
    const g = rt.def.goalSignTarget?.(rt) || rt.def.missionPin?.(rt);
    return g && Number.isFinite(g.x) ? g : null;
  } catch (e) { return null; }
}
// 12/11 クラウド 台帳451（act bot --mobile 七本に五本：杭瀬川の④「杭瀬川を西へ渡り、赤坂へ退く」で岸の印に着いても段が進まず、十八分の打ち切りで負け。
//   ②「退く兵を追い川を渡る」・続きの段でも同じ）：杭瀬川は goalSignTarget・missionPin を持たず、印は rt.marker だけで出すので、
//   討つ相手のいない「行き先へ着く段」は着いても「した」にならず行き止まりだった。行き先を返す関数の無い戦は、画面に出ている行き先の印
//   （赤＝討つ相手の印でない物）のうち本人に一番近い物を行き先に数える（?k1211_mk=0 で前）
const MK_OFF = typeof location !== 'undefined' && /[?&]k1211_mk=0\b/.test(location.search);
function markOf(rt, P) {
  if (MK_OFF || !rt.markers) return null;
  let best = null, bd = Infinity;
  for (const m of rt.markers) {
    if (!m || m.red || m.enemy || typeof m.pos !== 'function') continue;
    let q = null; try { q = m.pos(); } catch (e) { q = null; }
    if (!q || !Number.isFinite(q.x) || !Number.isFinite(q.z)) continue;
    const d = d2(P, q); if (d < bd) { bd = d; best = q; }
  }
  return best;
}

// kaito 12/11（kaito_play_1211.md 30・31「味方は大将ばかりで兵が少なくかわいそう」「味方は前にいて一緒に戦う」）：
//   本人の三十五m 内に戦える敵が八人以上いて、同じ輪の内の味方がその七割に満たない時、百六十m 内の手の空いた味方の組（名のある大将の本陣・
//   据えた組・崩れた組・本人の組は除く）を一つずつ本人の斬り合いの六m 後ろへ寄せる（三秒に一度・一度寄せた組は二十秒は替えない）。兵の数と強さは変えない。
//   ?k1211_30=0 で前
const W_OFF = typeof location !== 'undefined' && /[?&]k1211_30=0\b/.test(location.search);
export function allyWith(rt, dt, o = {}) {
  if (W_OFF || !rt?.player?.u?.alive || rt.over || rt.flags?.ending) return;
  const S = rt._k1211w || (rt._k1211w = { t: 0 });
  if ((S.t += dt) < 3) return;
  S.t = 0;
  const P = rt.player.u, R = o.r || 35;
  let a = 0, e = 0;
  rt.army.forNear(P.pos.x, P.pos.z, R, (u) => {
    if (!u.alive || u.gone || u.isStruct || u.isPlayer || u.civ || u.fleeing || u.woundOut) return;
    if (u.team === P.team) a++; else if (!u.noTarget && !u.surrender) e++;
  });
  if (e < (o.min || 8) || a >= e * 0.7) return;
  const cand = [];
  for (const g of rt.army.groups) {
    if (g.team !== P.team || g.isPlayerSquad || g.routed || g.fixed || g.stay || g.marchDeco || g.noAI || g._k1211Keep || (g.count || 0) < 4) continue;
    if (g._k1211At != null && rt.t - g._k1211At < 20) continue;
    if (o.skip?.(g)) continue;
    if (g.units.some((u) => u.alive && (u.isTaisho || u.lord || u.seated))) continue;
    const c = g.center?.(); if (!c) continue;
    const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
    if (d < R - 5 || d > (o.far || 160)) continue;
    cand.push([d, g]);
  }
  cand.sort((x, y) => x[0] - y[0]);
  // 本人の真上へ寄せると、狭い山道で本人の退き道をふさいだ（岐阜 act bot 3本に2本が四百秒前後で倒れた）。組の来る側へ六m 下げた所へ、一度に一組
  for (const [d, g] of cand.slice(0, 1)) {
    g._k1211At = rt.t;
    const c = g.center(), k = 6 / Math.max(1, d);
    g.onArrive = null; g.dest = null; g.path = null; g.order = 'attack';
    g.anchor = { x: P.pos.x + (c.x - P.pos.x) * k, z: P.pos.z + (c.z - P.pos.z) * k }; g.seekRange = Math.max(g.seekRange || 0, 26); g.aggro = Math.max(g.aggro || 0, 16);
  }
}

// o.fight(rt, step)：討つ段（kaito 12/06・12/25）。立つ・着く・味方が敵を崩しただけでは済まさず、この段で本人が討つ（need）・当てる（o.ok）・刃を六秒振る、のどれか。
//   o.gone(rt, step)＝討つ相手がもう居らず本人がその場に居る時は、刃を一度でも振ったか、戦で一人でも討った本人がこの段で十歩歩いていれば済む（行き止まりにしない）。
// def.needCue(rt, step, held, key)：共通の知らせ（need_cue.js）。本人が務めていない間だけ呼ぶ。held＝戦の側が段を進めようとして預かり中。戦の側が needMe(rt, key, …) を呼ぶ。
// def：戦の定義（toStep と update を持つ）。o.stepOf(rt)：今の段（既定 rt.flags.step）。o.need：段で討つ数（既定 1）。
// o.hand：討つ段で、敵に当てた（rt.playerHitN）・弓鉄砲を使った、も「した」に数える。
// o.spot(rt, step)：印の無い段の行き先（有れば）。o.did(rt, step)：刃を六秒振った時に、そのうえ満たすべき事（場に着いた等）。o.ok(rt, step)：戦の側の「本人が場で務めた」印（有れば足す）。o.withAllies：本人の斬り合いへ味方を寄せる（allyWith）。o.clearOnly：着いただけでは済まさず、着いて近くの敵が尽きた時に済ませる。o.free(rt, step)：本人の手が要らない段（話の段・締めの段）なら true。
export function jibunGate(def, o = {}) {
  if (OFF || !def || def._k1211) return def;
  def._k1211 = true;
  const stepOf = o.stepOf || ((rt) => rt.flags?.step || 0);
  const need = o.need ?? 1;
  const S = (rt) => rt._k1211 || (rt._k1211 = { step: null, k0: 0, at: false, pend: null });
  const sync = (rt) => {
    const s = S(rt), n = stepOf(rt);
    if (s.step !== n) { s.step = n; s.k0 = rt.stats?.kills || 0; s.at = false; s.act = 0; s.clear = 0; s.p0 = null; s.q = null; s.moved = false; s.h0 = rt.playerHitN || 0; s.shot = false; }
    return s;
  };
  const did = (rt) => {
    const s = sync(rt), n = s.step;
    if (!n || rt.over || rt.flags?.ending || o.free?.(rt, n) || rt.ncWalked === 'jg' + n) return true;   // ncWalked：知らせの印まで自分の足で歩いた（need_cue.js）
    if (o.fight?.(rt, n)) return (rt.stats?.kills || 0) - s.k0 >= need || (s.act || 0) >= 6 && (!o.did || o.did(rt, n)) || !!o.ok?.(rt, n)
      // o.hand：敵に一撃を当てた・弓鉄砲を使った、も本人の手に数える（戦の側が選ぶ）
      || !!o.hand && ((rt.playerHitN || 0) > s.h0 || s.shot)
      || !!o.gone?.(rt, n) && ((s.act || 0) > 0 || !!s.moved && (rt.stats?.kills || 0) > 0);
    return (rt.stats?.kills || 0) - s.k0 >= need || s.at && !o.clearOnly || s.at && (s.clear || 0) >= 10 || (s.act || 0) >= 6 && (!o.did || o.did(rt, n)) || !!o.ok?.(rt, n);
  };
  def.k1211Did = did;   // 段の関数を後から包む部品（k15/okayamaguchi.js の岡山口の段）が同じ物差しを読む
  const t0 = def.toStep;
  // 12/12 クラウド F10（K564 落ちない・天下返しが 474秒に例外）：預かりの後に残った予約が、戦の段の数（def.resumeSteps）を越えた段へ進めようとしても進めない
  //   （場所の表に無い段で行き先の印が落ちた。元の予約の書き方は b_k16_secret.js・b_k03_gifu.js で直した。ここは全戦の守り）。?k564step=0 で前
  const maxN = K564STEP_OFF ? Infinity : typeof def.resumeSteps === 'number' ? def.resumeSteps : Array.isArray(def.resumeSteps) ? Math.max(0, ...def.resumeSteps.map((r) => +(r && r[0]) || 0)) || Infinity : Infinity;
  if (t0) def.toStep = function (rt, n, ...a) {
    if (n > maxN) return;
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
    const s = sync(rt), P = rt.player.u.pos, U = rt.player.u;
    // 段の中で本人が刃を振った秒（斬り合ったが討ち切れない時も、六秒振れば「した」）
    if (U.swing || U.atk) s.act = (s.act || 0) + dt;
    if (rt.player.shot || rt.player.draw > 0) s.shot = true;
    // 行き先に着いた後、四十五m 内に戦える敵が十秒いなければ（味方が先に討ち散らした）、段の務めは果たした事にする（行き止まりにしない）
    if (s.at && (s.cT = (s.cT || 0) + dt) >= 0.5) { const st = s.cT; s.cT = 0; s.clear = rt.army.nearestEnemy?.(U, 45, (e) => !e.fleeing && !e.noTarget) ? 0 : (s.clear || 0) + st; }
    const fight = !!o.fight?.(rt, s.step);
    if (fight) { if (!s.q) s.q = { x: P.x, z: P.z }; else if (d2(P, s.q) >= 10) s.moved = true; }
    if (!s.at && !fight) {
      const p = pinOf(rt) || o.spot?.(rt, s.step) || markOf(rt, P);
      if (p && d2(P, p) <= Math.max(10, (p.r || 0) + 4)) s.at = true;
      // 12/11 クラウド inspiring（描かずの旅の bot：天王寺・岡山の②「大野治房の兵を押し返す」で味方が先に討ち散らし、行き先の印も無く、段が預かりのまま六百秒止まった）：
      //   戦の側が段を進めようとして預かりになっていて、行き先がどこにも無く、本人がこの段で十歩は動いていて、四十五m 内に戦える敵がいなければ、着いた事に数える（行き止まりにしない。立ったままの本人は進めない）。?k1211_nopin=0 で前
      else if (!NP_OFF && !p && (s.pend != null || s.call)) {
        if (!s.p0) s.p0 = { x: P.x, z: P.z };
        else if (d2(P, s.p0) >= 10 && !rt.army.nearestEnemy?.(U, 45, (e) => !e.fleeing && !e.noTarget)) s.at = true;
      }
    }
    if (def.needCue && !did(rt)) def.needCue(rt, s.step, s.pend != null || !!s.call, 'jg' + s.step);
    if (o.withAllies) allyWith(rt, dt, o.withAllies === true ? {} : o.withAllies);
    if (s.pend != null && s.pend > stepOf(rt) && did(rt)) { const n = s.pend; s.pend = null; this.toStep(rt, n); }
    if (s.call && did(rt)) { const c = s.call; s.call = null; if (c.step == null || c.step === stepOf(rt)) this[c.m](rt, ...c.a); }
    return r;
  };
  return def;
}
