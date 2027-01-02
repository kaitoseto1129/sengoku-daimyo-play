// ======================================================================
// 設楽原の決戦　鉄砲の壁（docs/shitaragahara_spec_1109.md 10〜16・21・34〜35）
//   一言：「柵の内側に作られた巨大な鉄砲の壁に、武田軍が何度もぶつかって崩れていく戦」。
//   ・近く（本人の 150m 内）は本物の鉄砲組だけ（軽い兵は 150m 内に描かない決まり・world.js FAKE_NEAR）。
//     各口の三組を A・B・C の番にして、二秒半ずつずらして撃たせる（同じ口で音が途切れない）。
//   ・遠く（150m 外）は柵沿いの軽い鉄砲の列（b_shitaragahara.js の三列）が撃っている体で、
//     区画ごとに時をずらして一斉射の音（遠いほど低く続く音は audio.js が距離で替える）と白煙を置く。
//     武田が寄せている区画ほど多く鳴らし、戦線のどこかでいつも鳴っている。
//   ・白煙は一斉射の煙（army.smoke）と、しばらく残る硝煙の名残（world.gunSmoke）。名残は上限があり、前線が少しずつ白くなる。
//   ・斉射の当たりは一人ずつでなく、二〜四人が同時によろめき、うち一、二人が倒れる。
//     一つの寄せを斉射だけで崩し切らない（一隊の四割まで。残りは柵と槍の勝負）。
// 兵は増やさない（本物の鉄砲組の番を回すだけ）。毎コマ new しない（点の入れ物を使い回す）。
// ======================================================================

import { bigVolley, shooters } from './plus.js';
import { scriptedShotBlocked } from '../projectile_cover.js';
import { SH } from './side.js';
import { K708_OFF } from '../k708_real_death.js';   // K661：両軍の側
// 追加改善（docs/shitaragahara_plus_1109.md）：鉄砲兵が討たれると、その口の斉射の当たり・白煙が本当に減る。
//   柵の内へ武田が入った口は射撃をやめ（鉄砲は下がり槍組が前へ）、寄せの近い口で大斉射を十五分に六回まで（plus.js）。

const PT = { x: 0, z: 0 };
const SHOT = { team: 0, type: 'gun', pos: { x: 0, y: 0, z: 0 } };
const alive = shooters;
// kaito 12/05：撃つ鉄砲兵のいない斉射で兵を倒さない（?kteppo0=0 で前の作りに戻す）
// 1/02 kaito2 フル RS0102-30d：武田編 d11（SH.flip）で、柵の一斉射の「倒す者」の候補に本人が入り、命が満ちていても一度で命 0 にされた（下の army.kill）。
//   本人への弾は volleyAtPlayer の本物の傷だけにする。?k0102vp=0 で前（docs/specs/rs0102_30d_ippatsu.md）
const K0102VP = !(typeof location !== 'undefined' && /[?&]k0102vp=0\b/.test(location.search || ''));
const KTEPPO0 = !(typeof location !== 'undefined' && /[?&]kteppo0=0/.test(location.search || ''));

// ctx：{ SB, MOUTHS, ZONES }
export function install(rt, ctx) {
  const F = rt.flags;
  if (F.shWall) return F.shWall;
  const W = F.shWall = { ctx, t: 0, far: 0, near: [0, 0, 0], band: [0, 0, 0], hits: new Map(), on: false };
  // 口ごとの三組（A・B・C）。F.guns は口ごとに三つずつ並ぶ
  W.mouthGuns = ctx.MOUTHS.map((m) => F.guns.filter((q) => Math.abs(q.anchor.z - m.z) < 40));
  W.n0 = W.mouthGuns.map((gs) => gs.reduce((n, q) => n + alive(q), 0) || 1);
  W.inT = ctx.MOUTHS.map(() => -99); W.thin = ctx.MOUTHS.map(() => false);
  return W;
}

// 戦が始まったら鳴らし始める（導入の間は静か）
export function start(rt) { const W = rt.flags.shWall; if (W) W.on = true; }
export function stop(rt) { const W = rt.flags.shWall; if (W) W.on = false; }

// その口の前（柵の東八十メートル内）に寄せて来た武田の本物の兵の数
function foesAt(rt, z, SB, span = 60) {
  let n = 0;
  for (const u of rt.army.units) {
    if (u.team !== SH.tak || !u.alive || u.fleeing || u.gone || u.noTarget || u.woundOut || u.rearWound || u.group?.shWaiting) continue;
    const dx = u.pos.x - SB.x0;
    if (dx > -2 && dx < 80 && Math.abs(u.pos.z - z) < span) n++;
  }
  return n;
}

// 斉射の当たり：二〜四人がよろめき、一、二人が倒れる。一隊の四割までしか斉射では倒さない
// 二の柵より奥（鉄砲の列の中）まで入った武田の兵。虎口の際の斬り合いは数えない
function insideAt(rt, z, SB) {
  let n = 0;
  for (const u of rt.army.units) {
    if (u.team !== SH.tak || !u.alive || u.fleeing || u.gone || u.noTarget || u.woundOut || u.rearWound || u.group?.shWaiting) continue;
    if (u.pos.x < SB.x0 - SB.gap - 1 && u.pos.x > SB.x0 - 40 && Math.abs(u.pos.z - z) < 32) n++;
  }
  return n;
}

function volleyHit(rt, W, z, SB, power = 1) {
  // 予約した着弾が追撃への切替や終戦をまたいでも、柵の斉射を続けない。
  if (!W.on || rt.over || rt.flags.ending) return;
  // kaito 12/05：その口に生きた鉄砲兵がいなければ倒さない・よろめかせない。倒す数も生きた鉄砲兵の数を超えない
  let live = 99;
  if (KTEPPO0) {
    let gi = -1, bd = 1e9;
    W.mouthGuns.forEach((gs, k) => { const mz = rt.flags.shWall.ctx.MOUTHS[k].z, d = Math.abs(mz - z); if (d < bd) { bd = d; gi = k; } });
    if (gi >= 0 && bd < 40) live = W.mouthGuns[gi].reduce((m, q) => m + alive(q), 0);
    if (live <= 0) return;
  }
  // 筋書きの斉射も、通常の玉と同じ竹束・盾・塀で止める。
  // 自陣の柵際を射点とし、共通の判定で相手の手前の遮蔽物を調べる。
  SHOT.team = SH.oda; SHOT.pos.x = SB.x0 + 1.5; SHOT.pos.z = z;
  SHOT.pos.y = rt.world.heightAt(SHOT.pos.x, z);
  const PP = rt.player.u.pos;
  const cand = [];
  for (const u of rt.army.units) {
    if (u.team !== SH.tak || !u.alive || u.fleeing || u.gone || u.noTarget || u.woundOut || u.rearWound || u.group?.shWaiting || u.invuln || u.type === 'busho' || (K0102VP && u.isPlayer)) continue;
    const dx = u.pos.x - SB.x0;
    if (dx < 6 || dx > 70 || Math.abs(u.pos.z - z) > 28) continue;
    // 11/18 クラウド K334：柵の南の端を回りに出た山県の赤備え（騎馬）は、竹広の口の斉射で出端に四騎落ち、回るのが三〜四騎だけで『隊』に見えなかった。
    //   回り込みは大久保の引き付けた一斉射（b_shitaragahara.js k334Volley）で止める。それまでは口の斉射の的にしない
    if (u.group && u.group === rt.flags.south?.cavalry && !rt.flags.k334Shot) continue;
    // 本人の前まで来た寄せ手は味方の斉射で倒さない（K340 本人が斬り合えるように）。武田編 d11（SH.flip）は本人が寄せ手の側なので、隣の味方も倒れる（K743）
    if (!SH.flip && Math.hypot(u.pos.x - PP.x, u.pos.z - PP.z) < 8) continue;
    if (u.gunSpare) continue;   // 12/26 物見の段：本人が一人討つまで兵の鉄砲は物見を撃たない（intro.js・?k1226mo=0 で前）
    if (scriptedShotBlocked(rt.army, SHOT, u)) continue;
    cand.push(u);
    if (cand.length >= 12) break;
  }
  if (SH.flip) volleyAtPlayer(rt, W, z, SB, power);
  if (!cand.length) return;
  const n = Math.min(cand.length, live, Math.max(1, Math.round((2 + Math.floor(Math.random() * 3)) * power * (SH.flip ? 0.6 : 1))));   // youken H4：武田編はよろめく・狙う数も六割
  let killed = 0;
  for (let i = 0; i < n; i++) {
    const u = cand.splice(Math.floor(Math.random() * cand.length), 1)[0];
    const g = u.group, n0 = g ? (W.hits.get(g)?.n0 ?? g.units.length) : 0;
    const rec = g ? (W.hits.get(g) || { n0, k: 0 }) : null;
    if (rec && !W.hits.has(g)) W.hits.set(g, rec);
    u.stagger = Math.max(u.stagger || 0, 0.9 + Math.random() * 0.6);   // 斉射に打たれてよろめく
    // K708 に足す：この「討て」は柵の鉄砲足軽の本物の弾（k708_real_death の狙い澄ました一発）に置き換わる。一斉射で狙う者を二人→四人に（外れれば生きる）
    // youken H4（kaito 12/03「鉄砲が強すぎて味方が全員死ぬ」）：武田編 d11（SH.flip）は一斉射の倒しを前の軽さ（二人まで・一隊の四割まで・五割半）に戻す
    const lite = K708_OFF || SH.flip;
    if (killed < Math.min(lite ? 2 : 4, live) && rec && rec.k < rec.n0 * (lite ? 0.4 : 0.6) && Math.random() < (lite ? 0.55 : 0.8)) { rec.k++; killed++; rt.army.kill(u, null); }
  }
}

// K743（kaito 11/29 武田編 d11「俺全然撃たれないし」）：柵の口の斉射は本人を的にしていなかった（元の戦は本人が柵の内）。
//   武田編では本人が柵の前（柵の東四〜四十m・口の左右二十八m の内）に居れば、その口の斉射を本人も浴びる：
//   竹束・柵の陰でなければ、当たればよろめいて深手（命の四分の一ほど）。斉射の深手だけでは討たれず、命の二割で止まる（倒れかける）。
//   深手の後八秒は当たらない。止めを刺すのは本物の弾と槍（元の作りのまま）
const PSHOT = { team: 0, type: 'gun', pos: { x: 0, y: 0, z: 0 } };
function volleyAtPlayer(rt, W, z, SB, power) {
  const P = rt.player?.u;
  if (!P || !P.alive || P.invuln || P.team !== SH.tak) return;
  const dx = P.pos.x - SB.x0;
  if (dx < 4 || dx > 40 || Math.abs(P.pos.z - z) > 28) return;
  if ((W.pHitT ?? -99) + 8 > rt.t) return;
  PSHOT.team = SH.oda; PSHOT.pos.x = SB.x0 + 1.5; PSHOT.pos.z = P.pos.z; PSHOT.pos.y = rt.world.heightAt(PSHOT.pos.x, P.pos.z);
  if (scriptedShotBlocked(rt.army, PSHOT, P)) return;
  // 近いほど当たる（十m 内で四割・四十m で一割半）。鉄砲衆が討たれて薄い口ほど当たらない
  if (Math.random() > (0.15 + 0.25 * Math.max(0, 1 - (dx - 10) / 30)) * power) return;
  const mx = P.maxHp || 110, dmg = Math.min(mx * (0.22 + Math.random() * 0.06), P.hp - mx * 0.2);
  if (dmg <= 1) return;
  W.pHitT = rt.t; P.stagger = Math.max(P.stagger || 0, 0.6);
  const src = W.mouthGuns.flat().find((q) => q.units?.some((u) => u.alive))?.units.find((u) => u.alive) || null;
  try { rt.army.damage(P, dmg, src, { kind: 'gun', d: dx }); } catch (e) { /* 傷の道が無くても進む */ }
}

// K743（kaito 11/29「設楽原の柵で俺は全然撃たれない」・元の戦＝本人が織田・徳川の側）：柵の前（柵の東二m より先）に出た本人を、
//   武田方の鉄砲が実際に的に選んで撃つ。選ぶ割合は全戦共通の本人狙い（army_think：45m の内・十人に七人・組ごとに二秒余りに一挺）と同じ。
//   描かずの数え：本人を柵の東十五m に三十秒据えると、武田の鉄砲が七〜十挺本人を的にしたのに、本人宛ての弾は一発だった
//   （竹束を抱えて寄せる列の後ろの鉄砲は、前の竹束の味方が射線をふさぎ（allyInLine）、号令待ち（holdFire）の組は四十五歩を測り違えて撃たずにいた）。
//   竹束の脇から放つ一発をここで撃たせる：その鉄砲の筒先の火・煙・音・弾込めは本物の兵の物（新しい形・材質は作らない）。
//   当たりは距離で（十m で五割・四十五m で三割弱＝他の戦の兵の鉄砲の当たりと同じほど）。柵・竹束の陰（scriptedShotBlocked）なら当たらない。
//   傷は兵の弾と同じ強さ（隊の本人への倍も掛ける）。ただし一発で討たれず、命の二割で止まる（倒れかける）。弓は曲射で味方を越えるので本物の矢のまま
const FS = { team: 1, type: 'gun', pos: { x: 0, y: 0, z: 0 } };
export function foeShotsAtPlayer(rt, dt) {
  if (SH.flip || rt.over || rt.flags.ending) return;
  const A = rt.army, P = rt.player?.u, F = rt.flags;
  if (!A || !P || !P.alive || P.invuln || P.noTarget || A.duel) return;
  if ((F.k743T = (F.k743T || 0) - dt) > 0) return;
  F.k743T = 0.5;
  if (P.pos.x - 14 < 2) return;   // 柵の内（SB.x0＝14 の西）では撃たせない＝柵が守る
  const K = F.k743 || (F.k743 = { shots: 0, hits: 0 });
  for (const u of A.units) {
    if (!u.alive || u.gone || u.team === P.team || u.type !== 'gun' || u.sidearm || u.mounted || u.fleeing || u.noTarget || u.civ || u.reload || u.cd > 0 || u.stagger > 0 || u.gunAmmo === 0) continue;
    const g = u.group;
    if (!g || g.routed || g.hidden || g.ambush || g.peaceful || g.shWaiting || g.focusOnly) continue;
    if ((u.id % 10) >= 7) continue;   // 全戦共通：三割の射手は本人を狙わない
    const d = Math.hypot(P.pos.x - u.pos.x, P.pos.z - u.pos.z);
    if (d > 45 || d < 4 || Math.abs(P.pos.y - u.pos.y) > 12) continue;
    // 本物の弾で撃てる者（射線の空いた・号令の出た者）は共通の考えに任せる。竹束の列の後ろ（射線が二秒ふさがれた）か号令待ちの者だけ
    if (!(u.lineBlk > 2 || g.holdFire || g.fire === false)) continue;
    if ((g.playerAimAt ?? -99) + 2.2 > A.time) continue;   // 組ごとに二秒余りに一挺（共通の playerShotAllows と同じ間）
    if (A.hiddenBehind(u, P)) continue;
    g.playerAimAt = A.time;
    u.heading = Math.atan2(P.pos.x - u.pos.x, P.pos.z - u.pos.z);
    if (u.gunAmmo != null) u.gunAmmo--;
    K.shots++;
    const fx = Math.sin(u.heading), fz = Math.cos(u.heading), my = u.pos.y + 1.46;
    try { A.flash(u.pos.x + fx * 1.3, my, u.pos.z + fz * 1.3, 1); A.smoke(u.pos.x + fx * 1.3, my, u.pos.z + fz * 1.3, fx, fz, 0.8); A.play('gun', u.pos, 1.6); } catch (e) { /* 音・煙が無くても進む */ }
    try { A.startReload(u); } catch (e) { u.cd = 14; }
    FS.team = u.team; FS.pos.x = u.pos.x; FS.pos.y = u.pos.y; FS.pos.z = u.pos.z;
    if (scriptedShotBlocked(A, FS, P)) continue;   // 柵・竹束・土塁が受ける
    if (Math.random() > 0.55 - d * 0.006) continue;
    const mx = P.maxHp || 110, pm = g.dmgMultPlayer != null ? g.dmgMultPlayer / (g.dmgMult || 1) : 1;
    const dmg = Math.min((u.dmg || 30) * (g.dmgMult ?? 1) * pm * (0.85 + Math.random() * 0.3), P.hp - mx * 0.2);
    if (dmg <= 1) continue;
    K.hits++;
    P.stagger = Math.max(P.stagger || 0, 0.5);
    try { A.damage(P, dmg, u, { kind: 'gun', d }); } catch (e) { /* 傷の道が無くても進む */ }
    if (!P.alive) return;
  }
}

export function tick(rt, dt) {
  const F = rt.flags, W = F.shWall;
  if (!W || !W.on || rt.over || F.ending) return;
  const { SB, MOUTHS, ZONES } = W.ctx, P = rt.player.u.pos;
  W.t += dt;
  // ---- 近い口：三組を A→B→C の番で、二秒半ずつずらして撃たせる（寄せが来ている口だけ） ----
  for (let i = 0; i < MOUTHS.length; i++) {
    const m = MOUTHS[i];
    if ((W.near[i] -= dt) > 0) continue;
    const foes = foesAt(rt, m.z, SB);
    if (!foes) {
      // 寄せ手が去った口は射撃を終える。前の番の「放て」を残さない。
      for (const q of W.mouthGuns[i]) { q.fire = false; q.holdFire = true; }
      W.near[i] = 1.5;
      continue;
    }
    W.near[i] = 2.4 + Math.random() * 0.6;
    const gs = W.mouthGuns[i].filter((q) => alive(q) > 0);
    if (!gs.length) continue;
    // 柵の内へ入られた口は撃たない。鉄砲は下がり、槍組と本人が守る
    if (insideAt(rt, m.z, SB) >= 3) {
      for (const q of gs) { q.fire = false; q.holdFire = true; }
      if (rt.t - W.inT[i] > 75 && Math.abs(P.z - m.z) < 80) { W.inT[i] = rt.t; rt.say('鉄砲頭', '敵が柵の内へ入った！　鉄砲は下がれ、槍組前へ！', 3); }
      W.near[i] = 1.5;
      continue;
    }
    // 鉄砲兵の残り。討たれた分だけ当たりと白煙が減る
    const cur = gs.reduce((n, q) => n + alive(q), 0);
    W.n0[i] = Math.max(W.n0[i], cur);   // 後から並んだ組も元の数に入れる
    // kaito 12/05「鉄砲隊がそこにいないのに、煙だけ出て敵が死んだことになってる」：生きた鉄砲兵が一人もいない口は、音・煙・倒しを一切出さない
    //   （前は power の下限 0.25 で、鉄砲衆を討ち尽くした口でも斉射が鳴り、柵の前の武田兵が倒れていた）。?kteppo0=0 で前に戻る
    if (cur === 0 && KTEPPO0) { for (const q of gs) { q.fire = false; q.holdFire = true; } W.near[i] = 0; continue; }
    const power = Math.max(KTEPPO0 ? 0.05 : 0.25, Math.min(1, cur / W.n0[i]));
    if (!W.thin[i] && power < 0.6) { W.thin[i] = true; rt.say('前田利家', '鉄砲衆が討たれた。この口の鉄砲が薄うなったぞ！', 3.2); }
    // 大斉射の見せ場（十五分に六回まで・七十秒は空ける）
    if ((W.big || 0) < 6 && rt.t - (W.bigT ?? -999) > 70 && foes >= 6) {
      W.near[i] = 9;
      bigVolley(rt, W, gs, m.z, SB, power, (z, pw) => volleyHit(rt, W, z, SB, pw));
      continue;
    }
    const g = gs[W.band[i]++ % gs.length];
    // この番の組だけ構えを解いて撃たせ、ほかの組は込めて待つ
    for (const q of gs) { q.fire = q === g; q.holdFire = q !== g; }
    // K714（12/1 iMac JPjoy・武田編 d11）：本人が口の前（柵の東四〜七十m・口の左右四十m）に居る間は、その口の三組とも構えを解く。
    //   番の組だけ撃たせると、本人を狙った鉄砲（army_think の K714）が構えの二秒半を待つ間に番が替わって筒を下ろし、
    //   本人宛ての本物の弾が0発だった（描かずの数え：柵から三十m に二十秒立って 0発・ほかの的へは 218発）
    if (SH.flip && rt.player?.u?.alive && rt.player.u.team === SH.tak) {
      const pdx = P.x - SB.x0;
      if (pdx > 4 && pdx < 70 && Math.abs(P.z - m.z) < 40) for (const q of gs) { q.fire = true; q.holdFire = false; }
    }
    const c = g.center();
    PT.x = SB.x0 + 2; PT.z = c.z;
    try { rt.army.play('volley', PT, 0.6 + 0.6 * power); } catch (e) { /* 音が無くても進む */ }
    for (let k = power < 0.6 ? 0 : -1; k <= (power < 0.4 ? 0 : 1); k++) {
      try { rt.army.smoke(SB.x0 + 1.5, rt.world.heightAt(SB.x0 + 1.5, c.z + k * 4) + 1.5, c.z + k * 4, 1, 0); } catch (e) { /* なし */ }
    }
    try { rt.world.gunSmoke?.(SB.x0 + 4, c.z); } catch (e) { /* なし */ }
    const cz = c.z;
    rt.after(0.15 + Math.random() * 0.15, () => volleyHit(rt, W, cz, SB, power));   // 撃ってから少し遅れて倒れる
  }
  // ---- 遠い区画：軽い鉄砲の列の一斉射（本人から 150m 外の柵だけ）。寄せの来ている区画ほど多く ----
  if ((W.far -= dt) > 0) return;
  let best = null, bw = 0;
  for (let k = 0; k < 6; k++) {
    const z = SB.z0 + 20 + Math.random() * (SB.z1 - SB.z0 - 40);
    if (Math.abs(z - P.z) < 150 && Math.abs(P.x - SB.x0) < 150) continue;
    if (MOUTHS.some((m) => Math.abs(m.z - z) < 30)) continue;   // 本物の組の前は本物に任せる
    // 寄せの無い区画へ架空の斉射を重ねない。波の間の静けさも残す。
    const foes = foesAt(rt, z, SB, 80);
    if (!foes) continue;
    const w = 1 + foes * 0.5 + Math.random();
    if (w > bw) { bw = w; best = z; }
  }
  W.far = best == null ? 0.8 : Math.max(0.7, 2.2 - bw * 0.25) + Math.random() * 0.8;
  if (best == null) return;
  PT.x = SB.x0 + 2; PT.z = best;
  try { rt.army.play('volley', PT, 0.9); } catch (e) { /* なし */ }
  try { rt.world.gunSmoke?.(SB.x0 + 3, best); } catch (e) { /* なし */ }
  if (Math.random() < 0.5) try { rt.army.smoke(SB.x0 + 1.5, rt.world.heightAt(SB.x0 + 1.5, best) + 1.5, best, 1, 0, 0.6); } catch (e) { /* なし */ }
  // kaito 12/05：遠い区画の斉射は撃つ本物の兵がいない「体」なので、音と煙だけにして兵は倒さない（倒すのは本物の弾と口の斉射だけ）
  if (!KTEPPO0) volleyHit(rt, W, best, SB);
}
