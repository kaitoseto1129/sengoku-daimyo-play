// ======================================================================
// 真田丸の逸話（renraku 12/09 kaito「本の濃さは特別ミッションにしなくていい。その場に居合わせた時に演出として起きれば『わかってるな』となる」）
//   出所：docs/books/osaka_fuyu.md（矢野隆『戦百景 大坂冬の陣』）の筋 33 行目
//   「静けさの後、信繁が塀の瓦の上に立って嘲り、城兵五千が声を合わせて笑う。怒った前田勢が下知を待たずにまた堀へ」
//   と、人の描き方 70 行目「戦になると『ぬはははは』と笑い、枝や屋根に乗って敵をからかう」。
//   任務にしない。字の説明も出さない。本人が丸の前（塀から七十m 内・柵の外）に居合わせた時だけ一度起きる。?k11itsu=0 で前（起きない）。
//   時：③の西への回り込み〜④の先走りの初め（一度目の攻めが撃ち崩された後の静けさ。④は本の「下知を待たずにまた堀へ」と同じ段）。
//   起きる事：信繁が本陣から塀の裏の武者走りへ上がり、本人の方へ身を乗り出して手を振り上げて嘲る→塀の上の城兵が一斉に手を上げて笑う
//            →前田の足軽が怒る。済めば信繁は本陣の床几へ戻る（討てる所に出し続けない・その間は的にしない）。
// 入れ方：b_k11_sanadamaru.js の update で tick(rt, dt, K)。K は丸の形（C・WALL_R・polar・angOf・MUSHA_H2・PERCH_A）。
// ======================================================================
import { revealName } from '../battle_intel.js';
import { isEn, addEn } from '../i18n.js';

const OFF = typeof location !== 'undefined' && /[?&]k11itsu=0(&|$)/.test(location.search);
const NEAR = 70;        // 塀から本人がこの内
const LEN = 9.5;        // 演出の長さ（秒）
const alive = (u) => u && u.alive && !u.gone && !u.dying && !u.downed && !u.woundOut && !u.evacuatedWound;

const L1 = 'ぬははははっ！　加賀の衆、堀の底の居心地はいかがじゃ。もそっと寄って参られよ！';
const L2 = 'わはははははっ！';
const L3 = 'おのれ……丸ごと笑うておる。もう下知など待てぬわ！';
if (isEn()) addEn([
  [L1, 'Nuhahaha! Men of Kaga, how do you like the bottom of the moat? Come closer, come!'],
  [L2, 'Wahahahaha!'],
  [L3, 'Curse them... the whole fort is laughing at us. No more waiting for orders!'],
]);

function foeNear(rt, P, r) {
  let f = false;
  rt.army.forNear(P.x, P.z, r, (o) => { if (!f && o.alive && !o.gone && o.team === 1 && !o.civ && !o.fleeing && !o.perch && !o.tower) f = true; });
  return f;
}

function start(rt, F, K) {
  const nb = F.nobu?.units?.find((q) => q.name === '真田信繁');
  const P = rt.player?.u;
  if (!alive(nb) || !P || !alive(P)) return;
  const rP = Math.hypot(P.pos.x - K.C.x, P.pos.z - K.C.z);
  if (rP < K.FENCE_R - 2 || rP > K.WALL_R + NEAR) return;   // 柵の外の寄せ手の側に居る時だけ
  if (foeNear(rt, P.pos, 7)) return;                          // 斬り合いの最中は起こさない（静けさの間）
  const a = Math.max(-K.PERCH_A + 0.1, Math.min(K.PERCH_A - 0.1, K.angOf(P.pos.x, P.pos.z)));
  const q = K.polar(a, K.WALL_R - 3.4);
  const y = rt.world.heightAt(q.x, q.z) + K.MUSHA_H2;
  F.k11Itsu = {
    t: 0, ph: 1, nb,
    save: { x: nb.pos.x, y: nb.pos.y, z: nb.pos.z, anchorPos: nb.anchorPos, perch: nb.perch, noTarget: nb.noTarget, crouch: nb._crouch, heading: nb.heading },
    spot: { x: q.x, y, z: q.z },
  };
  nb.anchorPos = { x: q.x, z: q.z };
  nb.perch = { x: q.x, y, z: q.z };
  nb.noTarget = true; nb._crouch = false;
  nb.pos.set(q.x, y, q.z); nb.warpedOnce = true;
  if (nb.mesh) nb.mesh.position.set(q.x, y, q.z);
  revealName(rt, '真田信繁');
}

function restore(F) {
  const S = F.k11Itsu, nb = S.nb, s = S.save;
  S.ph = 9;
  if (!nb) return;
  nb.anchorPos = s.anchorPos; nb.perch = s.perch; nb.noTarget = s.noTarget; nb._crouch = s.crouch; nb.cheer = 0;
  if (nb.alive) { nb.pos.set(s.x, s.y, s.z); nb.heading = s.heading; nb.warpedOnce = true; if (nb.mesh) nb.mesh.position.set(s.x, s.y, s.z); }
}

function step(rt, dt, F, K) {
  const S = F.k11Itsu;
  if (!S || S.ph === 9) return;
  S.t += dt;
  const nb = S.nb, P = rt.player?.u;
  if (!nb?.alive || F.ending || rt.over || S.t > LEN + 2) { restore(F); return; }
  // 武者走りの上で本人の方へ身を乗り出す
  nb.moveTo = null; nb.target = null; nb.atk = null; nb.moving = 0;
  if (P) nb.heading = Math.atan2(P.pos.x - nb.pos.x, P.pos.z - nb.pos.z);
  if (S.ph === 1 && S.t >= 0.5) {
    S.ph = 2; nb.cheer = 3.2;
    rt.say('真田信繁', L1, 3.6);
  } else if (S.ph === 2 && S.t >= 3.9) {
    S.ph = 3;
    // 塀の上の城兵が声を合わせて笑う（撃ち手の手を上げる。少しずつずらして波のように）
    let k = 0;
    for (const u of K.wallUnits(F)) if (alive(u) && !u.fleeing && Math.hypot(u.pos.x - nb.pos.x, u.pos.z - nb.pos.z) < 40) { u.cheer = 2.2 + (k++ % 5) * 0.15; }
    rt.say('塀の上の声', L2, 2.4);
  } else if (S.ph === 3 && S.t >= 6.6) {
    S.ph = 4;
    rt.say('足軽', L3, 2.8);
  } else if (S.ph === 4 && S.t >= LEN) {
    restore(F);
  }
}

export function tick(rt, dt, K) {
  if (OFF || !rt.player?.u || rt.ended || rt.aftermath) return;
  const F = rt.flags;
  const win = F.step === 3 || (F.step === 4 && rt.t - (F.rushStart ?? rt.t) < 40);
  if (win && !F.k11Itsu && (F._k11ItsuT || 0) <= rt.t) { F._k11ItsuT = rt.t + 0.5; start(rt, F, K); }
  step(rt, dt, F, K);
}
