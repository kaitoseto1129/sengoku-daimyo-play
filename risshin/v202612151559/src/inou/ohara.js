// ======================================================================
// 稲生 向き直りの段（rally）：造酒丞と森が土田の大原を突き伏せ、揉み合って首を取ろうとする所へ柴田勢が押し返して来る
//   （docs/direction/inou.md 6章 7・8章「見せ場」）
//   『信長公記』：「織田造酒丞・森三左衛門両人して、土田の大原をつき伏せ、ねり倒し、頸を取らんとする処へ、柴田権六…かゝり来る」→ 大音声。
//   前は造酒丞と森が旗本の列に並ぶだけで、大原は場に居なかった。
//   向き直りの段で信長の旗本が本人の 60m 内へ着いた時（遅れれば押し返しの始め二十秒の内）、本人の 40m 内・造酒丞と森のどちらからも 45m 内に信勝方の名の無い兵がいれば一度だけ：
//   その兵を土田の大原として、二人が左右から駆け寄り槍を突き入れる→大原が倒れる（K708 の当たりの道）→二人が屈んで揉み合い「首を取れ」
//   →柴田方の侍「大原殿を討たすな！」で柴田の列が一歩押し返す→二人は首を取らず放して立つ→本体の大音声へ続く。
//   向き直りの内に起きた時は、この間（多くて二十秒）だけ本体の大音声の始まりを待たせる（F.oharaBusy）。居合わせない時は起きない。?k_ohara=0 で前（起きない）。
// 入れ方：b_inou_1109.js の update で tickOhara(rt, dt) を毎コマ。rally の turn が F.oharaBusy の間は待つ。
// ======================================================================
const OFF = typeof location !== 'undefined' && /[?&]k_ohara=0(&|$)/.test(location.search);
const NEAR = 70, SEEN = 40, REACH = 45;

const alive = (u) => u && u.alive && !u.gone;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function hold(u, on) {
  u.noTarget = on; u.invuln = on;
  if (on) { u.target = null; u.atk = null; u.moveTo = null; u.swing = null; u.bind = null; }
}
function lerpTo(rt, u, fr, to, k) {
  k = Math.max(0, Math.min(1, k));
  u.pos.x = fr.x + (to.x - fr.x) * k; u.pos.z = fr.z + (to.z - fr.z) * k;
  u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
  u.heading = Math.atan2(to.x - fr.x, to.z - fr.z);
  u.moving = k < 1 ? 1 : 0;
  return k >= 1;
}
const face = (u, p) => { if (alive(u) && p) u.heading = Math.atan2(p.x - u.pos.x, p.z - u.pos.z); };
const plain = (u) => alive(u) && !u.isPlayer && !u.name && !u.isOfficer && !u.isTaisho && !u.dying && !u.downed && !u.mounted && !u.fleeing && !u.woundOut && !u.invuln && !u.mustLive && !u.isStandard && !u.stdHeld &&
  u.type !== 'busho' && u.type !== 'gun' && u.type !== 'bow' && u !== u.group?.leader;

// 大原（柴田方）を、造酒丞と森の真ん中に近い所から選ぶ
function pickOhara(rt, F, mid, P, z, m) {
  let best = null, bs = 1e9;
  const me = rt.player.u.team;
  for (const g of rt.army.groups) {
    if (!g || !g.units || g.team === me || g === F.shibaG || g.routed || g.people || g.isRunner) continue;
    for (const u of g.units) {
      if (!plain(u)) continue;
      const d = dist(u.pos, mid);
      if (d > REACH || dist(u.pos, z.pos) > REACH || dist(u.pos, m.pos) > REACH || dist(u.pos, P) > SEEN) continue;   // 本人に見える所の兵を、旗本から駆け寄れる内で
      const s = d + dist(u.pos, P) * 0.3;
      if (s < bs) { bs = s; best = u; }
    }
  }
  return best;
}

function fell(rt, S) {
  const e = S.e;
  if (!alive(e)) return;
  e.invuln = false; e.noTarget = false; e.mustLive = false; e.hp = 0;
  const A = rt.army, src = alive(S.z) ? S.z : alive(S.m) ? S.m : null;
  if (src) A._k708R = (A._k708R || 0) + 1;
  try { A.kill(e, src); } catch (err) { /* 討てなくても戦は続く */ } finally { if (src) A._k708R--; }
}

function release(F, S) {
  for (const u of [S.z, S.m]) if (alive(u) && u._oharaHeld) { u._oharaHeld = false; hold(u, false); u.invuln = true; }   // 二人は筋書きどおり討たれない
  if (alive(S.e) && S.e._oharaHeld) { S.e._oharaHeld = false; hold(S.e, false); }
  F.oharaBusy = false;
}

export function tickOhara(rt, dt) {
  if (OFF || rt.over) return;
  const F = rt.flags;
  if (!F) return;
  const S = F.oharaItsu || (F.oharaItsu = { ph: 0 });
  if (S.ph === 9) return;
  if (S.ph === 0) {
    // 向き直りの間（大音声の前）に旗本が着けばその時。着くのが遅れた時は、押し返しの始め二十秒の揉み合いの中で
    const inRally = F.ph === 'rally' && F.rallyT && !F.onjoT, inPush = F.ph === 'push' && F.pushT && rt.t - F.pushT < 20;
    if (F.ending || F.ph === 'push' && !inPush || F.ph === 'after') { S.ph = 9; return; }
    if (!(inRally || inPush) || !rt.player?.u) return;
    S.inRally = inRally;
    if (((S.chk = (S.chk || 0) - dt)) > 0) return;
    S.chk = 0.5;
    const units = F.nobuG?.units || [];
    const z = units.find((u) => u.name === '織田造酒丞'), m = units.find((u) => u.name === '森可成');
    if (!alive(z) || !alive(m)) { S.ph = 9; return; }
    if (z._zenHeld || m._zenHeld) return;   // 禅門の場面の最中は待つ
    const P = rt.player.u.pos;
    if (dist(z.pos, P) > NEAR || dist(m.pos, P) > NEAR) return;
    const mid = { x: (z.pos.x + m.pos.x) / 2, z: (z.pos.z + m.pos.z) / 2 };
    const e = pickOhara(rt, F, mid, P, z, m);
    if (!e) return;
    S.z = z; S.m = m; S.e = e; S.ph = 1; S.t = 0;
    F.oharaBusy = inRally;
    for (const u of [z, m, e]) { hold(u, true); u._oharaHeld = true; }
    // 二人は大原の左右（本人の側）から寄る
    const ang = Math.atan2(P.x - e.pos.x, P.z - e.pos.z);
    S.zFr = { x: z.pos.x, z: z.pos.z }; S.mFr = { x: m.pos.x, z: m.pos.z };
    S.zTo = { x: e.pos.x + Math.sin(ang + 0.6) * 1.7, z: e.pos.z + Math.cos(ang + 0.6) * 1.7 };
    S.mTo = { x: e.pos.x + Math.sin(ang - 0.6) * 1.7, z: e.pos.z + Math.cos(ang - 0.6) * 1.7 };
    S.walk = Math.max(0.9, Math.max(dist(S.zFr, S.zTo), dist(S.mFr, S.mTo)) / 7);
    S.eAt = { x: e.pos.x, z: e.pos.z };
    rt.say('織田造酒丞', '三左、あれは土田の大原ぞ！', 2.2);
    return;
  }
  S.t += dt;
  const z = S.z, m = S.m, e = S.e;
  if (F.ending || S.t > 20 || F.ph !== 'rally' && F.ph !== 'push') { if (S.ph < 3) fell(rt, S); release(F, S); S.ph = 9; return; }
  if (S.ph === 1) {
    // 二人が左右から駆け寄る。大原は向き直って槍を構える
    const a = lerpTo(rt, z, S.zFr, S.zTo, S.t / S.walk), b = lerpTo(rt, m, S.mFr, S.mTo, S.t / S.walk);
    if (alive(e)) { e.target = null; e.atk = null; e.moveTo = null; e.moving = 0; face(e, z.pos); }
    if (S.t > 0.5 && !S.say1) { S.say1 = true; rt.say('森可成', '突け、突け！', 1.6); }
    if (a && b) { S.ph = 2; S.t2 = S.t; face(z, S.eAt); face(m, S.eAt); }
    return;
  }
  if (S.ph === 2) {
    z.moving = 0; m.moving = 0; face(z, S.eAt); face(m, S.eAt);
    const k = S.t - S.t2;
    if (k >= 0.3 && !S.sw0 && alive(e)) { S.sw0 = true; try { rt.army.startSwing(e, 'thrust', null); } catch (err) { /* 振りが無くても続く */ } }
    if (k >= 1.0 && !S.sw1) { S.sw1 = true; try { rt.army.startSwing(z, 'thrust', null); } catch (err) { /* 同上 */ } }
    if (k >= 1.3 && !S.sw2) { S.sw2 = true; try { rt.army.startSwing(m, 'thrust', null); } catch (err) { /* 同上 */ } }
    if (k >= 1.8) {
      fell(rt, S);
      if (e?._oharaHeld) e._oharaHeld = false;
      S.ph = 3; S.t3 = S.t;
      try { rt.army.play('eshout', S.eAt, 1.1); } catch (err) { /* 音の無い時も続ける */ }
    }
    return;
  }
  // 突き伏せた後：二人は倒れた大原の上に屈んで揉み合う（その場に留める）
  for (const [u, to] of [[z, S.zTo], [m, S.mTo]]) if (alive(u)) {
    u.pos.x = to.x; u.pos.z = to.z; u.pos.y = rt.world.heightAt(to.x, to.z); u.moving = 0; face(u, S.eAt);
  }
  if (S.ph === 3 && S.t - S.t3 >= 0.5) {
    S.ph = 4; S.t4 = S.t;
    rt.say('織田造酒丞', '押さえよ、首を取れ！', 2);
    return;
  }
  if (S.ph === 4 && S.t - S.t4 >= 2.2) {
    S.ph = 5; S.t5 = S.t;
    rt.say('柴田方の侍', '大原殿を討たすな！　押し返せ！', 2.6);
    try { rt.army.play('toki', S.eAt, 1.2); } catch (err) { /* 同上 */ }
    // 柴田の一番近い列が一歩押し返して来る（公記「かゝり来る」）。本体の大音声でたじろぐ
    //   向き直りの間だけ（押し返しの段では列はもう斬り合っているので動かさない）
    const lines = S.inRally ? (F.shibaLines || []).filter((g) => g && g.units && g.units.some(alive) && dist(g.center(), S.eAt) < 40) : [];
    if (lines.length) {
      const g = lines.reduce((a, b) => (dist(a.center(), S.eAt) <= dist(b.center(), S.eAt) ? a : b));
      const c = g.center(), d = Math.max(1, dist(c, S.eAt)), step = Math.min(6, Math.max(0, d - 6));
      const to = { x: c.x + (S.eAt.x - c.x) / d * step, z: c.z + (S.eAt.z - c.z) / d * step };
      // 斬り合いには戻さず（大音声の前）、整った列のまま一歩寄せるだけ
      g.dest = to; g.path = [[to.x, to.z]]; g.pathIdx = 0; g.order = 'path'; g.speed = 2.6;
      g.onArrive = (q) => { q.order = 'hold'; q.path = null; q.aggro = 0; };
    }
    return;
  }
  if (S.ph === 5 && S.t - S.t5 >= 2.4) {
    rt.say('森可成', '造酒丞殿、首は後じゃ！　槍を揃えて殿の前を固めよ！', 2.6);
    release(F, S);
    S.ph = 9;
  }
}
