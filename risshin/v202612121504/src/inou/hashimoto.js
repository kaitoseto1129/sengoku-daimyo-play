// ======================================================================
// 稲生 押し返しの段（push）：名塚の砦から佐久間大学が打って出て、橋本十蔵と組み打ちで討つ
//   （docs/direction/inou.md 4章・5章「佐久間大学（名塚の砦から）↔ 橋本十蔵 砦の前」・8章「見せ場」・9章「名塚の砦の佐久間大学は動かないでなく、終わり近くに打って出る」）
//   『信長公記』：信勝方の討死の中に橋本十蔵。甫庵：佐久間大学が組み討ちに討つ。
//   前は砦の佐久間大学が最後まで出ず、橋本十蔵は場に居なかった。
//   押し返しが始まって六秒の後（柴田勢が崩れて追うのを止めるまで）、本人の 45m 内に信勝方の名の無い兵がいれば一度だけ：
//   名塚の砦の側（南東）から佐久間大学と砦の手勢四人が駆け出す→その兵を橋本十蔵として名乗り→二人が組み付いて揉み合い
//   →佐久間が組み伏せて討つ「橋本十蔵、討ち取ったり！」→手勢は近くの敵へ。名乗りと台詞の言葉は創作（公記に無い）。
//   手勢は砦の守りで、七百の数（両軍の人数の札）には入れない＝札の数は変わらない。橋本は元からいる兵なので敵の数も跳ばない。
//   ?k_hashimoto=0 で前（起きない）。
// 入れ方：b_inou_1109.js の update で tickHashimoto(rt, dt) を毎コマ。
// ======================================================================
import { allyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';

const OFF = typeof location !== 'undefined' && /[?&]k_hashimoto=0(&|$)/.test(location.search);
const SEEN = 45;                       // 本人から見える内
const FORT = !/[?&]k1211_34=0/.test(globalThis.location?.search || '') ? { x: 58, z: 124 } : { x: 96, z: 116 };        // 名塚の砦（b_inou_1109.js NAZUKA_FORT）
const XW = 74, ZS = 146, ZN = -146;    // b_inou_1109.js の見えない壁
const RUN = 6.2;                       // 佐久間の駆ける速さ（m/秒）

const alive = (u) => u && u.alive && !u.gone;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const face = (u, p) => { if (alive(u) && p) u.heading = Math.atan2(p.x - u.pos.x, p.z - u.pos.z); };
function hold(u, on) {
  u.noTarget = on; u.invuln = on;
  if (on) { u.target = null; u.atk = null; u.moveTo = null; u.swing = null; u.bind = null; }
}
const plain = (u) => alive(u) && !u.isPlayer && !u.name && !u.isOfficer && !u.isTaisho && !u.dying && !u.downed && !u.mounted && !u.fleeing && !u.woundOut && !u.invuln && !u.mustLive && !u.isStandard && !u.stdHeld &&
  !u._oharaHeld && !u._zenHeld && u.type !== 'busho' && u.type !== 'gun' && u.type !== 'bow' && u !== u.group?.leader && u.hp > (u.maxHp || 100) * 0.3;

// 橋本十蔵：本人に見える内の信勝方の兵のうち、砦の側（東・南）に寄った者
function pickHashimoto(rt, F, P) {
  let best = null, bs = 1e9;
  const me = rt.player.u.team;
  for (const g of rt.army.groups) {
    if (!g || !g.units || g.team === me || g === F.shibaG || g === F.hayaBoss || g.routed || g.routing || g.people || g.isRunner || g.order === 'retreat' || g.inouRetiring) continue;
    for (const u of g.units) {
      if (!plain(u)) continue;
      const dp = dist(u.pos, P);
      if (dp > SEEN || dp < 6) continue;
      const s = dp + dist(u.pos, FORT) * 0.5;
      if (s < bs) { bs = s; best = u; }
    }
  }
  return best;
}

// 砦から駆け出す所：橋本から砦へ向かう線の上、橋本から三十m（壁の内に収める）
function sortieAt(e) {
  const d = Math.max(1, dist(e.pos, FORT)), k = Math.min(30, d) / d;
  return {
    x: Math.max(-XW + 4, Math.min(XW - 4, e.pos.x + (FORT.x - e.pos.x) * k)),
    z: Math.max(ZN + 4, Math.min(ZS - 4, e.pos.z + (FORT.z - e.pos.z) * k)),
  };
}

function fell(rt, S) {
  const e = S.e;
  if (!alive(e)) return;
  e.invuln = false; e.noTarget = false; e.mustLive = false; e.hp = 0; e._hashiHeld = false;
  const A = rt.army, src = alive(S.s) ? S.s : null;
  if (src) A._k708R = (A._k708R || 0) + 1;
  try { A.kill(e, src); } catch (err) { /* 討てなくても戦は続く */ } finally { if (src) A._k708R--; }
}

function release(S) {
  if (alive(S.s) && S.s._hashiHeld) { S.s._hashiHeld = false; hold(S.s, false); S.s.invuln = true; }   // 佐久間は筋書きどおり討たれない
  if (alive(S.e) && S.e._hashiHeld) { S.e._hashiHeld = false; hold(S.e, false); }
}

// 追うのを止めた後は手勢も戦を止める（本体の stopChase と同じ形）
function calm(g) {
  if (!g || g._hashiCalm) return;
  g._hashiCalm = true;
  g.noAI = true; g.peaceful = true; g.retreatOnly = true; g.arriveNoncombat = true;
  g.order = 'hold'; g.aggro = 0; g.fire = false; g.anchor = { ...g.center() };
  g.onArrive = null; g.dest = null; g.path = null; g.focus = null;
  for (const u of g.units) { u.noTarget = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.watch = null; u.moveTo = null; }
}

export function tickHashimoto(rt, dt) {
  if (OFF || rt.over) return;
  const F = rt.flags;
  if (!F) return;
  const S = F.hashiItsu || (F.hashiItsu = { ph: 0 });
  if (S.ph === 9) { if (F.ending && S.g) calm(S.g); return; }
  if (S.ph === 0) {
    if (F.ending || F.ph === 'after') { S.ph = 9; return; }
    if (F.ph !== 'push' || !F.pushT || rt.t - F.pushT < 6 || !rt.player?.u) return;
    if (((S.chk = (S.chk || 0) - dt)) > 0) return;
    S.chk = 0.5;
    if (F.oharaBusy) return;
    const P = rt.player.u.pos, e = pickHashimoto(rt, F, P);
    if (!e) return;
    const at = sortieAt(e);
    const LOOK = { armor: 0x24221f, hatColor: 0x121110, lace: 0x5a4630, cloth: 0x4a3a2a, flag: 'oda', flagShape: 2 };
    const g = allyGroup(rt, { name: '佐久間勢', fullStrength: true, anchor: at, facing: Math.atan2(e.pos.x - at.x, e.pos.z - at.z), width: 3, aggro: 0, speed: 4.6,
      noAI: true, noRout: true, order: 'hold', formation: 'line', dmgMult: 0.5, defMult: 1.1 },
    [{ type: 'busho', n: 1, o: { ...LOOK, name: '佐久間大学', invuln: true, keep: true } }, { type: 'ashigaru', n: 4, o: { ...LOOK, flagScale: 1 } }]);
    const s = g?.units?.find((u) => u.name === '佐久間大学');
    if (!s) { S.ph = 9; return; }
    S.g = g; S.s = s; S.e = e; S.ph = 1; S.t = 0;
    for (const u of [s, e]) { hold(u, true); u._hashiHeld = true; }
    // 手勢は橋本の組へ駆ける（着いたら近くの敵と斬り合う）
    const eg = e.group, ec = eg && eg.center ? eg.center() : e.pos;
    g.dest = { x: ec.x, z: ec.z }; g.path = [[ec.x, ec.z]]; g.pathIdx = 0; g.order = 'path';
    g.onArrive = (q) => { if (F.ending) return; q.order = 'attack'; q.aggro = 16; q.seekRange = 26; };
    S.fr = { x: s.pos.x, z: s.pos.z };
    // 組み付く所：橋本の砦の側〇・七m
    const d = Math.max(1, dist(e.pos, at));
    S.to = { x: e.pos.x + (at.x - e.pos.x) / d * 0.7, z: e.pos.z + (at.z - e.pos.z) / d * 0.7 };
    S.walk = Math.max(1.2, dist(S.fr, S.to) / RUN);
    S.eAt = { x: e.pos.x, z: e.pos.z };
    try { sfx('taiko', 0.9); rt.army.play('toki', at, 1.2); } catch (err) { /* 音の無い時も続ける */ }
    rt.say('足軽', '名塚の砦から旗が出たぞ……佐久間大学殿じゃ！', 2.6);
    return;
  }
  S.t += dt;
  const s = S.s, e = S.e;
  if (F.ending || S.t > 22 || !alive(s)) { if (S.ph < 4 && S.ph >= 1) fell(rt, S); release(S); S.ph = 9; if (F.ending && S.g) calm(S.g); return; }
  if (S.ph === 1) {
    // 佐久間が駆け寄る。橋本は向き直って待ち受ける
    const k = Math.min(1, S.t / S.walk);
    s.pos.x = S.fr.x + (S.to.x - S.fr.x) * k; s.pos.z = S.fr.z + (S.to.z - S.fr.z) * k;
    s.pos.y = rt.world.heightAt(s.pos.x, s.pos.z); s.moving = k < 1 ? 1 : 0; face(s, S.eAt);
    if (alive(e)) { e.target = null; e.atk = null; e.moveTo = null; e.moving = 0; face(e, s.pos); }
    if (S.t > 1.2 && !S.say1) { S.say1 = true; rt.say('佐久間大学', '名塚の佐久間大学ぞ！　砦の者ども、続け！', 2.4); }
    if (S.t > S.walk - 1.4 && !S.say2) { S.say2 = true; rt.say('信勝方の侍', '橋本十蔵、これにあり！　来い！', 2); }
    if (k >= 1) { S.ph = 2; S.t2 = S.t; }
    return;
  }
  // 組み付いて揉み合う：二人が押し合って前後に揺れる（〇・三m）
  if (S.ph === 2) {
    const k = S.t - S.t2;
    if (!S.sw0) { S.sw0 = true; try { rt.army.startSwing(e, 'thrust', null); } catch (err) { /* 振りが無くても続く */ } }
    const back = { x: S.to.x - S.eAt.x, z: S.to.z - S.eAt.z }, bl = Math.max(0.01, Math.hypot(back.x, back.z));
    const sway = Math.sin(k * 5.2) * 0.3;
    s.pos.x = S.to.x + back.x / bl * sway; s.pos.z = S.to.z + back.z / bl * sway;
    if (alive(e)) { e.pos.x = S.eAt.x + back.x / bl * sway; e.pos.z = S.eAt.z + back.z / bl * sway; e.pos.y = rt.world.heightAt(e.pos.x, e.pos.z); face(e, s.pos); e.moving = 0; }
    s.pos.y = rt.world.heightAt(s.pos.x, s.pos.z); s.moving = 0; face(s, S.eAt);
    if (k >= 0.6 && !S.cry) { S.cry = true; try { rt.army.play('eshout', S.eAt, 0.9); } catch (err) { /* 同上 */ } }
    if (k >= 2.8) {
      // 組み伏せて、腰の刀で止め
      S.ph = 3; S.t3 = S.t;
      try { rt.army.startSwing(s, 'thrust', null); } catch (err) { /* 同上 */ }
    }
    return;
  }
  if (S.ph === 3) {
    s.moving = 0; face(s, S.eAt);
    if (S.t - S.t3 >= 0.45) {
      fell(rt, S);
      S.ph = 4; S.t4 = S.t;
    }
    return;
  }
  if (S.ph === 4) {
    s.moving = 0; face(s, S.eAt);
    if (S.t - S.t4 >= 0.6 && !S.say3) { S.say3 = true; rt.say('佐久間大学', '橋本十蔵、討ち取ったり！', 2.4); }
    if (S.t - S.t4 >= 3.2) {
      release(S);
      // 佐久間も手勢と一緒に前へ
      if (alive(s) && S.g && !F.ending) { S.g.order = 'attack'; S.g.aggro = 16; S.g.seekRange = 26; }
      S.ph = 9;
    }
  }
}
