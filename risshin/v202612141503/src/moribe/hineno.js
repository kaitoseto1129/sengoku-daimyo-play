// ======================================================================
// 森部 森部口：日根野弥次右衛門の一番槍（docs/direction/moribe.md 4章・6章「巳の刻 森部口」）
//   斎藤の先手の侍の一人が日根野弥次右衛門。合図の後、本人の組へ真っ先に突っ込み「一番槍」と名乗る【軍：太閤記・織田軍記】。
//   組が受け止めたら引いて生き残る（のち信長の馬廻になる人なので討たせない）。?k_hineno=0 で前の作り。
// ======================================================================
const OFF = /[?&]k_hineno=0/.test(globalThis.location?.search || '');
const NAME = '日根野弥次右衛門';
const S = (rt) => (rt.flags.hineno ||= {});
const live = (u) => u && u.alive && !u.gone && !u.dying;

export function prepare(rt, C) {
  if (OFF) return;
  const F = rt.flags, V = F.V, v = S(rt);
  if (!V?.units?.length) return;
  // 先手の侍のうち、織田の岸（+z）に一番近い者を日根野にする。
  let h = null;
  for (const u of V.units) if (u.type === 'samurai' && live(u) && (!h || u.pos.z > h.pos.z)) h = u;
  if (!h) return;
  h.name = NAME; v.u = h; v.C = C;
  // 討たせない：とどめの一撃は命を一つ残して止め、その場で引かせる。本人以外の槍は浅く。
  const damage = rt.army.damage;
  rt.army.damage = function (t, amount, src, ...rest) {
    if (t === v.u && !v.out && amount > 0) {
      if (!src?.isPlayer) amount *= 0.3;
      if (amount >= t.hp - 1) { amount = Math.max(0, t.hp - 1); v.want = true; }
    }
    return damage.call(this, t, amount, src, ...rest);
  };
}

function withdraw(rt, v) {
  const u = v.u; v.out = rt.t;
  if (!live(u)) return;
  const L = Math.hypot(-0.2, -1);
  u.fleeing = true; u.fleeT = rt.army.time ?? rt.t; u.routIn = 0;
  u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.watch = null;
  u.moraleFleeDir = { x: -0.2 / L, z: -1 / L };
  u.noTarget = true;   // 味方は追わない（源八「追うな」）。先手の崩れの数にも入れない。
  if (near(rt, u, 30)) rt.say(NAME, 'ここは引く。命あらば、また槍を合わせようぞ！', 3);
  rt.after(2.6, () => { if (!rt.over && !rt.flags.ending && rt.flags.hineno === v) v.C?.orderSpeech?.(rt, '追うな！　日根野は捨て置け。列を戻せ、槍を揃えよ！', 3.5); });
}
function near(rt, u, r) {
  const p = rt.player.u.pos;
  return Math.hypot(u.pos.x - p.x, u.pos.z - p.z) <= r;
}

export function tick(rt) {
  const F = rt.flags, v = F.hineno;
  if (!v?.u || !F.signal || F.ending || rt.over) return;
  const u = v.u;
  if (v.out) {
    // 引いた後は戻って来ない（崩れの立て直しで再び斬り合わない）。遠くへ去ったら見張りを止める。
    if (live(u) && !u.fleeing && !near(rt, u, 90)) { v.u = null; return; }
    if (live(u)) { u.fleeing = true; u.target = null; u.noTarget = true; }
    return;
  }
  if (!live(u)) { v.u = null; return; }
  const p = rt.player.u;
  // 先手が崩れた・深手・突っ込んでから二十秒・合図から五十秒、のどれかで引く。
  if (v.want || u.fleeing || u.hp < (u.maxHp || u.hp) * 0.5 || (v.hitT && rt.t - v.hitT > 20) || rt.t - F.signal > 50) { withdraw(rt, v); return; }
  if (!p?.alive) return;
  const d = Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z);
  // 本人の組へ真っ先に突っ込む（先手の列より前へ出る）。
  if (d < 45) { u.target = p; u.watch = null; }
  if (!v.said && d < 24 && rt.hud.subT <= 0) {
    v.said = true;
    rt.say(NAME, '日根野弥次右衛門、一番槍！　尾張の者ども、参れ！', 3.2);
    rt.after(3.4, () => { if (!rt.over && !F.ending && F.hineno === v && !v.out) v.C?.orderSpeech?.(rt, '一番槍が来るぞ！　槍を揃えて受け止めよ、列を割らせるな！', 3.5); });
  }
  if (!v.hitT && d < 4) v.hitT = rt.t;
}
