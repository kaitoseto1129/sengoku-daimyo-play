// ======================================================================
// 桶狭間：家老衆が殿の馬の轡に取り付いて止める（renraku 12/09 kaito「桶狭間も詳細に」・docs/direction/okehazama.md 1章①・7章・9章 2:30）
//   『信長公記』首巻：善照寺から中島へ移ろうとする信長の馬の轡を、家老衆が「脇は深田、一騎打ちの道なり。無勢の様体、敵方より
//   さだかに相見え候。勿体なき」と取り付いて止めた。信長は振り切って中島へ移った。
//   前は muster.js の頭の書き付けにあるだけで、画面では何も起きず「目指すは義元が首ひとつ」の一言だった。
//   谷を下り始めた所（march）で、本人が殿から 45m の内にいる時だけ一度：
//     家老（馬廻の侍の一人）が駆け寄って馬の口に取り付く → 殿の馬が止まる → 二言の諫め → 殿「放せ」→ 馬を出し、家老はよろけて退く
//     → 殿の下知（公記の「分捕りはするな、打ち捨てにせよ」）。字の札は出さない。任務にもしない。
//   主君（信長）で遊ぶ時は出さない。?k_kutsuwa=0 で前（起きず、前の一言のまま）。
// 入れ方：okehazama/index.js の tick で毎コマ tick(rt, dt)。muster.js は on() の時だけ前の一言を言わない。
// ======================================================================
import { SH } from './side.js';   // K661：今川家編 i10（側を入れ替え）では出さない
const OFF = typeof location !== 'undefined' && /[?&]k_kutsuwa=0(&|$)/.test(location.search);
const NEAR = 45;
const ready = (u) => !!u && u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.downed;

export function on(rt) { return !OFF && !rt.G?.lord && !SH.flip; }

function lordOf(rt) { return rt.flags.nob?.units.find((u) => u.name === '織田信長') || null; }

// 馬廻の名の無い徒の侍で、殿に一番近い者
function pickKaro(g, lord) {
  let best = null, bd = 30;
  for (const u of g?.units || []) {
    if (u === lord || !ready(u) || u.isPlayer || u.mounted || u.name || u.type !== 'samurai') continue;
    const d = Math.hypot(u.pos.x - lord.pos.x, u.pos.z - lord.pos.z);
    if (d < bd) { bd = d; best = u; }
  }
  return best;
}

// 馬の口の前（殿の向きの前 1.5m・やや左）
function bitPoint(lord) {
  const h = lord.heading || 0;
  return { x: lord.pos.x + Math.sin(h) * 1.5 + Math.cos(h) * 0.35, z: lord.pos.z + Math.cos(h) * 1.5 - Math.sin(h) * 0.35 };
}

export function tick(rt, dt) {
  if (!on(rt) || rt.over) return;
  const F = rt.flags;
  const S = F.kutsuwa || (F.kutsuwa = { ph: 0 });
  if (S.ph === 9) return;
  const lord = lordOf(rt), T = rt.army.time;
  if (S.ph === 0) {
    if (rt.phase !== 'march' || F.ending) return;
    const since = rt.t - (F.marchBegan ?? rt.t);
    if (since > 30) { S.ph = 9; return; }   // 間に合わなければ起こさない（殿の一言だけ）
    if (since < 9 || !ready(lord) || !lord.mounted) return;   // 簗田の知らせ（行軍の七秒）の後
    const P = rt.player?.u?.pos;
    if (!P || Math.hypot(P.x - lord.pos.x, P.z - lord.pos.z) > NEAR) return;
    if (rt.army.nearestEnemy?.(rt.player.u, 14, ready)) return;   // 物見と斬り合う最中は待つ
    const k = pickKaro(F.nob, lord);
    if (!k) { S.ph = 9; return; }
    S.k = k; S.t = 0; S.ph = 1; S.from = { x: k.pos.x, z: k.pos.z };
    lord.pinT = T + 9; k.pinT = T + 9;
    k.target = null; k.atk = null; k.swing = null; k.moveTo = null;
    rt.say('家老', 'お待ちあれ、殿！', 1.8);
    return;
  }
  const k = S.k;
  S.t += dt;
  if (!ready(k) || !ready(lord)) { end(rt, S, lord, k); return; }
  if (S.ph === 1) {
    // 駆け寄って馬の口に取り付く（1.1秒）
    const to = bitPoint(lord), q = Math.min(1, S.t / 1.1);
    k.pos.x = S.from.x + (to.x - S.from.x) * q;
    k.pos.z = S.from.z + (to.z - S.from.z) * q;
    k.pos.y = rt.world.heightAt(k.pos.x, k.pos.z);
    k.heading = Math.atan2(lord.pos.x - k.pos.x, lord.pos.z - k.pos.z);
    k.moving = 1.2;
    if (q >= 1) {
      S.ph = 2; S.t = 0; k.moving = 0;
      rt.say('家老', '脇は深田、一騎ずつの道にござる。我らの小勢、敵より丸見えにて候', 3.4);
    }
    return;
  }
  if (S.ph === 2) {
    // 轡を取ったまま見上げて諫める（手を上げて口を押さえる）。殿の馬は止まったまま
    const to = bitPoint(lord);
    k.pos.x = to.x; k.pos.z = to.z; k.pos.y = rt.world.heightAt(to.x, to.z);
    k.heading = Math.atan2(lord.pos.x - k.pos.x, lord.pos.z - k.pos.z);
    k.cheer = 1.2; k.moving = 0;
    lord.moving = 0;
    if (S.t >= 3.6 && !S.said2) { S.said2 = true; rt.say('家老', '勿体なし！　お止まりあれ！', 2.4); }
    if (S.t >= 6.2) {
      S.ph = 3; S.t = 0;
      rt.say('織田信長', '放せ！', 1.6);
      // 殿が馬を出す。家老は振り払われてよろけ、脇へ退く
      const h = lord.heading || 0;
      S.from = { x: k.pos.x, z: k.pos.z };
      S.to = { x: k.pos.x + Math.cos(h) * 1.8, z: k.pos.z - Math.sin(h) * 1.8 };
      k.cheer = 0; k.stagger = 0.7;
      lord.pinT = 0;
    }
    return;
  }
  if (S.ph === 3) {
    const q = Math.min(1, S.t / 0.45);
    k.pos.x = S.from.x + (S.to.x - S.from.x) * q;
    k.pos.z = S.from.z + (S.to.z - S.from.z) * q;
    k.pos.y = rt.world.heightAt(k.pos.x, k.pos.z);
    if (S.t >= 0.5 && !S.down) { S.down = true; k._crouch = true; }
    if (S.t >= 1.8 && !S.said3) {
      S.said3 = true;
      rt.say('織田信長', '懸からば引け、退かば付け入れよ。分捕りはするな、打ち捨てにせよ！', 3.6);
    }
    if (S.t >= 3.2) end(rt, S, lord, k);
  }
}

function end(rt, S, lord, k) {
  S.ph = 9;
  if (lord) lord.pinT = 0;
  if (k) { k.pinT = 0; k.cheer = 0; k._crouch = false; }
}
