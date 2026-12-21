// ======================================================================
// 稲生 押し返しの段：造酒丞の下人 禅門が神戸平四郎を斬り倒し、造酒丞が首を取らずに先へ進む（docs/direction/inou.md 4章・6章 9・8章「見せ場」）
//   『信長公記』：「造酒丞下人禅門、かうべ平四郎を切倒し、頸をとれと申候へば、いくらも切倒し置け、先へかゝれと仰せられ」。
//   前は造酒丞の「首は捨て置け」の一言（b_inou_spec.js）だけで、禅門も神戸平四郎も場に居なかった。
//   押し返しの段の始まりから四十秒の内に、本人の 55m 内に信長方の名の無い兵と敵の兵が近く（26m 内）にいる時だけ一度：
//   その味方を禅門、その敵を神戸平四郎として、禅門が駆け寄り名乗り→神戸が向き直る→禅門の一太刀で斬り倒す（K708 の当たりの道）
//   →禅門「首を」→造酒丞「いくらも切倒し置け、先へかかれ」。造酒丞が 60m 内にいれば禅門のそばへ歩み寄って言い、その後は放す。
//   居合わせない時は起きない（字の説明は出さず台詞だけ）。段の進み（shibaBack の数）は一人減るだけで変えない。?k_zenmon=0 で前（起きない）。
// 入れ方：b_inou_1109.js の update で tickZenmon(rt, dt) を毎コマ。
// ======================================================================
const OFF = typeof location !== 'undefined' && /[?&]k_zenmon=0(&|$)/.test(location.search);
const NEAR = 55;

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
const plain = (u) => alive(u) && !u.isPlayer && !u.name && !u.isOfficer && !u.isTaisho && !u.dying && !u.downed && !u.mounted && !u.fleeing && !u.woundOut && !u.invuln && !u.mustLive && !u.isStandard && !u.stdHeld &&
  u.type !== 'busho' && u.type !== 'gun' && u.type !== 'bow' && u !== u.group?.leader;

// 禅門（味方）と神戸平四郎（柴田方）の組を、本人に近い所から選ぶ
function pickPair(rt, F, P) {
  let best = null, bs = 1e9;
  const foes = [], mine = [], me = rt.player.u.team;
  for (const g of rt.army.groups) {
    if (!g.units || g.routed || g.people || g.isRunner) continue;
    const enemy = g.team !== me;
    if (!enemy && g === F.nobuG) continue;
    for (const u of g.units) {
      if (!plain(u) || u.name || enemy && !(u.hp > Math.max(8, (u.maxHp || 100) * 0.15))) continue;   // 弱った敵は傷で抜ける道へ入り、斬り倒しに見えない
      const dp = dist(u.pos, P);
      if (enemy ? dp < NEAR + 15 : dp >= 5 && dp <= NEAR) (enemy ? foes : mine).push(u);
    }
  }
  for (const a of mine) for (const e of foes) {
    const d = dist(a.pos, e.pos);
    if (d < 3 || d > 26) continue;
    const s = d + dist(a.pos, P) * 0.5;
    if (s < bs) { bs = s; best = { a, e }; }
  }
  return best;
}

function cut(rt, S) {
  const e = S.e, a = S.a;
  if (!alive(e)) return;
  e.invuln = false; e.noTarget = false; e.mustLive = false; e.hp = 0;
  const A = rt.army, src = alive(a) ? a : null;
  if (src) A._k708R = (A._k708R || 0) + 1;
  try { A.kill(e, src); } catch (err) { /* 討てなくても戦は続く */ } finally { if (src) A._k708R--; }
}

function release(S) {
  for (const u of [S.a, S.z]) if (alive(u) && u._zenHeld) { u._zenHeld = false; hold(u, false); }
  if (alive(S.z)) S.z.invuln = true;   // 造酒丞は筋書きどおり討たれない
  if (alive(S.e) && S.e._zenHeld) { S.e._zenHeld = false; hold(S.e, false); }
}

export function tickZenmon(rt, dt) {
  if (OFF || rt.over) return;
  const F = rt.flags;
  if (!F) return;
  const S = F.zenItsu || (F.zenItsu = { ph: 0 });
  if (S.ph === 9) return;
  if (S.ph === 0) {
    if (F.ph !== 'push' || !F.pushT || !rt.player?.u) return;
    const t = rt.t - F.pushT;
    if (t < 3) return;
    if (t > 40 || F.ending || F.shibaBackT && rt.t - F.shibaBackT > 8) { S.ph = 9; return; }
    if (((S.chk = (S.chk || 0) - dt)) > 0) return;
    S.chk = 0.5;
    const P = rt.player.u.pos, pr = pickPair(rt, F, P);
    if (!pr) return;
    S.a = pr.a; S.e = pr.e; S.ph = 1; S.t = 0;
    for (const u of [S.a, S.e]) { hold(u, true); u._zenHeld = true; }
    const ang = Math.atan2(S.a.pos.x - S.e.pos.x, S.a.pos.z - S.e.pos.z);
    S.fr = { x: S.a.pos.x, z: S.a.pos.z }; S.to = { x: S.e.pos.x + Math.sin(ang) * 1.5, z: S.e.pos.z + Math.cos(ang) * 1.5 };
    S.walk = Math.max(0.8, dist(S.fr, S.to) / 5.5);
    // 造酒丞：60m 内にいれば禅門の後ろへ歩み寄る（居なければ声だけ）
    const z = F.nobuG?.units?.find((u) => u.name === '織田造酒丞');
    if (alive(z) && !z._oharaHeld && dist(z.pos, S.to) < 60) {   // 12/10 クラウドわ：大原の場面（ohara.js）で押さえている間は使わない
      S.z = z; hold(z, true); z._zenHeld = true;
      S.zFr = { x: z.pos.x, z: z.pos.z }; S.zTo = { x: S.to.x + Math.sin(ang) * 3, z: S.to.z + Math.cos(ang) * 3 };
      S.zDur = Math.max(1.5, dist(S.zFr, S.zTo) / 5);
    }
    rt.say('禅門', '神戸平四郎、そこを動くな！', 2.4);
    return;
  }
  S.t += dt;
  const a = S.a, e = S.e, z = S.z;
  if (F.ending || S.t > 16 || !alive(a)) { release(S); if (S.ph < 3) cut(rt, S); S.ph = 9; return; }
  if (z && alive(z) && S.ph < 4) {
    const zIn = lerpTo(rt, z, S.zFr, S.zTo, S.t / S.zDur);
    if (zIn && alive(a)) z.heading = Math.atan2(a.pos.x - z.pos.x, a.pos.z - z.pos.z);
  }
  if (alive(e) && S.ph < 3) {
    e.target = null; e.atk = null; e.moveTo = null;
    e.heading = Math.atan2(a.pos.x - e.pos.x, a.pos.z - e.pos.z); e.moving = 0;
  }
  if (S.ph === 1) {
    // 禅門が駆け寄る
    if (lerpTo(rt, a, S.fr, S.to, S.t / S.walk)) { S.ph = 2; S.t2 = S.t; }
    if (alive(e)) a.heading = Math.atan2(e.pos.x - a.pos.x, e.pos.z - a.pos.z);
    return;
  }
  if (S.ph === 2) {
    a.moving = 0;
    if (alive(e)) a.heading = Math.atan2(e.pos.x - a.pos.x, e.pos.z - a.pos.z);
    const k = S.t - S.t2;
    if (k >= 0.4 && !S.sw1 && alive(e)) { S.sw1 = true; rt.say('神戸平四郎', '下人ばらが！', 1.6); try { rt.army.startSwing(e, 'thrust', null); } catch (err) { /* 振りが無くても続く */ } }
    if (k >= 1.3 && !S.sw2) { S.sw2 = true; try { rt.army.startSwing(a, 'slash', null); } catch (err) { /* 同上 */ } }
    if (k >= 1.8) {
      cut(rt, S);
      if (e?._zenHeld) e._zenHeld = false;
      S.ph = 3; S.t3 = S.t;
      try { rt.army.play('eshout', a.pos, 1.2); } catch (err) { /* 音の無い時も続ける */ }
    }
    return;
  }
  // 斬った後は禅門をその場に留める（組の動きで流されると台詞が離れる）
  a.pos.x = S.to.x; a.pos.z = S.to.z; a.pos.y = rt.world.heightAt(a.pos.x, a.pos.z); a.moving = 0;
  if (S.ph === 3 && S.t - S.t3 >= 0.8) {
    S.ph = 4; S.t4 = S.t;
    rt.say('禅門', '造酒丞様、神戸平四郎を斬り倒しました！　首を！', 2.8);
    if (z && alive(z)) z.heading = Math.atan2(a.pos.x - z.pos.x, a.pos.z - z.pos.z);
    return;
  }
  if (S.ph === 4 && S.t - S.t4 >= 3) {
    S.ph = 5; S.t5 = S.t;
    rt.say('織田造酒丞', 'いくらも切倒し置け！　首は捨て置き、先へかかれ！', 3.2);
    return;
  }
  if (S.ph === 5 && S.t - S.t5 >= 2.2) {
    // 二人は柴田の方へ駆け出す（放して元の組の動きへ戻す）
    release(S);
    S.ph = 9;
  }
}
