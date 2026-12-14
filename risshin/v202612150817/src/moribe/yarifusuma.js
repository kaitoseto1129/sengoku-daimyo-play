// ======================================================================
// 森部 巳〜午の刻：真円の陣と槍衾（docs/direction/moribe.md 6章「真円の陣」「槍衾」・7章 号令）
//   斎藤の本備は「尾張勢は千に過ぎず、あますな」と深田を一手になって寄せる【軍：甫庵・織田軍記】。
//   織田は引き付けて槍衾を作る。組頭源八「槍を揃えよ。まだ突くな、引き付けよ」→ 寄せ切った所で「叩け、叩け」。
//   声だけ（字の札は足さない）。兵の動き・任務の進みは変えない。?k_yarifusuma=0 で前の作り。
// ======================================================================
const OFF = /[?&]k_yarifusuma=0/.test(globalThis.location?.search || '');
const live = (u) => u && u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && !u.noTarget;
const S = (rt) => (rt.flags.yarifusuma ||= {});

// 本人に一番近い、斎藤の本備（長井・日比野の槍列）の生きた兵
function nearestMain(rt) {
  const F = rt.flags, p = rt.player.u.pos;
  let best = null, bd = Infinity;
  for (const g of [F.M, F.N]) for (const u of g?.units || []) {
    if (!live(u)) continue;
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    if (d < bd) { bd = d; best = u; }
  }
  return best ? { u: best, d: bd } : null;
}
function nagai(rt) {
  const F = rt.flags;
  for (const g of [F.HM, F.HN, F.M, F.N]) for (const u of g?.units || []) if (u.name === '長井甲斐守' && live(u)) return u;
  return null;
}

export function tick(rt, C) {
  if (OFF) return;
  const F = rt.flags;
  if (!F.signal || F.ending || rt.over || !rt.player?.u?.alive) return;
  if (F.stage !== 'contact' && F.stage !== 'hold') return;
  const v = S(rt);
  if (v.done) return;
  const busy = rt.hud.subT > 0 || rt.hud.subQ?.length;
  const n = nearestMain(rt);
  if (!n) { if (F.stage === 'hold') v.done = true; return; }
  // ① 本備が寄せ始めたら、長井の大音声（遠くの鬨と一緒に）。本人が見渡せる 160m 内の時だけ。
  if (!v.nagai && rt.t - F.signal >= 6 && n.d < 160 && n.d > 30 && !busy) {
    v.nagai = rt.t;
    const g = n.u.group;
    if (g?.center) rt.army.playFar?.('toki', g.center(), 0.7);
    const who = nagai(rt);
    rt.say(who ? '長井甲斐守' : '斎藤の物頭', '尾張勢は千に過ぎず！　あますな、深田を越えて押し包め！', 3.5);
    return;
  }
  // ② 槍列が 60m 内へ来たら、源八が引き付けを命じる（まだ突くな）。
  if (!v.matsu && v.nagai && rt.t - v.nagai >= 4 && n.d <= 60 && n.d > 14 && !busy) {
    v.matsu = rt.t;
    C?.orderSpeech?.(rt, '槍を揃えよ。まだ突くな、引き付けよ！', 3.5);
    return;
  }
  // ③ 寄せ切った所で槍衾（長柄は上から叩く）。言い遅れたら言わずに終える。
  if (v.matsu && !v.tatake && rt.t - v.matsu >= 12 && (n.d <= 16 || F.stage === 'hold' && rt.t - v.matsu >= 20)) {
    v.tatake = rt.t;
    if (!busy || rt.t - v.matsu < 40) C?.orderSpeech?.(rt, '今じゃ！　叩け、叩け！　槍衾で押せ、列を崩すな！', 3.5);
    else { v.tatake = 0; return; }
    v.done = true;
  }
}
