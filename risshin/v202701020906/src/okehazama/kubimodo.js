// ======================================================================
// 桶狭間：若衆が先手の首を手に戻る（renraku 12/09 kaito「桶狭間も詳細に」・docs/direction/okehazama.md 7章・8章・9章 3:10）
//   『信長公記』首巻：中島から出る前後、前田又左衛門・毛利河内・木下雅楽助・中川金右衛門らが、
//   今川の先手の小勢と競り合い、それぞれ首を手に持って戻った。殿はそこで下知した
//   「あの武者は宵に兵粮つかひて、夜もすがら来り、大高へ兵粮入れ、鷲津・丸根にて手を砕き、辛労して疲れたる武者なり。こなたは新手なり」。
//   前は組頭が雨待ちで「殿が仰せられた」と又聞きで言うだけで、若衆の首も殿の声も画面に無かった。
//   谷を下る途中（march）、家老の轡（kutsuwa.js）が済んだ後に、本人が殿から 50m の内にいる時だけ一度：
//     馬廻の騎馬の若衆三人（前田・木下・中川）が殿の前へ駆け出て雨の奥へ消える → 白布に包んだ首を鞍に結わえて駆け戻る
//     → 殿の脇で名乗り → 殿の下知 → 組頭が又左の勘当を小声で言う。総懸かり（assault）で首は打ち捨てて地に置く（公記「打ち捨てにせよ」）。
//   首そのものは見せない（白布の包みだけ）。任務にしない・字の札は出さない。主君（信長）で遊ぶ時・今川の側（i10）は出さない。
//   ?k_kubimodo=0 で前（起きない）。
// 入れ方：okehazama/index.js の tick で毎コマ tick(rt, dt)。
// ======================================================================
import * as THREE from 'three';
import { SH } from './side.js';
import { umaMuku } from '../uma_muki.js';

const OFF = typeof location !== 'undefined' && /[?&]k_kubimodo=0(&|$)/.test(location.search);
const NEAR = 50, OUT = 26;
const NAMES = ['前田利家', '木下雅楽助', '中川金右衛門'];
const ready = (u) => !!u && u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.downed;

export function on(rt) { return !OFF && !rt.G?.lord && !SH.flip; }

let PARTS = null;
function parts() {
  if (PARTS) return PARTS;
  PARTS = {
    ball: new THREE.SphereGeometry(0.13, 10, 8), knot: new THREE.ConeGeometry(0.06, 0.12, 6),
    cord: new THREE.CylinderGeometry(0.008, 0.008, 0.32, 4),
    cloth: new THREE.MeshLambertMaterial({ color: 0xcfc8b4 }), rope: new THREE.MeshLambertMaterial({ color: 0x3a2e22 }),
  };
  return PARTS;
}
// 首包み：白布の包み＋上の結び目＋鞍へ結わえる紐（六十の三角ほど）。顔は描かない
export function makeBundle() {
  const P = parts(), g = new THREE.Group();
  const b = new THREE.Mesh(P.ball, P.cloth); b.scale.set(1, 1.12, 0.95); g.add(b);
  const k = new THREE.Mesh(P.knot, P.cloth); k.position.y = 0.17; g.add(k);
  const c = new THREE.Mesh(P.cord, P.rope); c.position.y = 0.36; g.add(c);
  return g;
}

function lordOf(rt) { return rt.flags.nob?.units.find((u) => u.name === '織田信長') || null; }

// 鞍の右の四方手に下げる（騎馬の右の脇腹・高さ一m）
function hang(rt, u, o) {
  const h = u.heading || 0, rx = Math.cos(h), rz = -Math.sin(h);
  o.position.set(u.pos.x + rx * 0.42 - Math.sin(h) * 0.15, (u.pos.y || rt.world.heightAt(u.pos.x, u.pos.z)) + 1.0, u.pos.z + rz * 0.42 - Math.cos(h) * 0.15);
  o.rotation.set(0, h, Math.sin(rt.army.time * 6 + o.id) * 0.12);
}

function rideTo(rt, u, a, b, k, dt) {
  u.pos.x = a.x + (b.x - a.x) * k; u.pos.z = a.z + (b.z - a.z) * k; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
  if (k < 1) umaMuku(u, Math.atan2(b.x - a.x, b.z - a.z), dt);   // 01/01 K0101UN：折り返しで馬を一コマで 150° 回さない（共通 uma_muki.js・?k0101un=0 で前）
  u.moving = k < 1 ? 1.6 : 0;
}

function hold(u, T) { u.target = null; u.atk = null; u.swing = null; u.moveTo = null; u.pinT = T + 1; }

export function tick(rt, dt) {
  if (!on(rt) || rt.over) return;
  const F = rt.flags;
  const S = F.kubimodo || (F.kubimodo = { ph: 0 });
  if (S.ph === 9) return;
  const lord = lordOf(rt), T = rt.army.time;
  if (S.ph === 0) {
    if (rt.phase !== 'march' || F.ending) return;
    const since = rt.t - (F.marchBegan ?? rt.t);
    if (since > 75) { S.ph = 9; return; }
    const K = F.kutsuwa;
    if (K && K.ph !== 9) return;                      // 家老の轡の最中は待つ
    if (since < (K?.said3 ? 22 : 24) || !ready(lord)) return;
    const P = rt.player?.u?.pos;
    if (!P || Math.hypot(P.x - lord.pos.x, P.z - lord.pos.z) > NEAR) return;
    if (rt.army.nearestEnemy?.(rt.player.u, 14, ready)) return;   // 物見と斬り合う最中は待つ
    const rs = NAMES.map((n) => F.nob?.units.find((u) => u.name === n)).filter((u) => ready(u) && u.mounted);
    if (!rs.length) { S.ph = 9; return; }
    const h = lord.heading || 0, fx = Math.sin(h), fz = Math.cos(h);
    S.rs = rs.map((u, i) => {
      const side = (i - (rs.length - 1) / 2) * 2.6;
      return { u, from: { x: u.pos.x, z: u.pos.z },
        out: { x: lord.pos.x + fx * OUT + fz * side, z: lord.pos.z + fz * OUT - fx * side }, b: null };
    });
    S.ph = 1; S.t = 0;
    for (const r of S.rs) hold(r.u, T);
    rt.say('前田又左衛門', '先手の物見が出ておる。首を取って参る！', 2.4);
    return;
  }
  S.t += dt;
  // 総懸かりで首は打ち捨て（地に置く）。台詞の途中でも抜ける
  if (S.ph < 9 && (rt.phase === 'assault' || F.ending)) { drop(rt, S); return; }
  if (S.ph === 8) { follow(rt); return; }
  if (S.ph === 1) {
    // 殿の前へ駆け出て、雨の奥へ（五秒）
    const k = Math.min(1, S.t / 5);
    for (const r of S.rs) if (ready(r.u)) { hold(r.u, T); rideTo(rt, r.u, r.from, r.out, k, dt); }
    if (k >= 1) { S.ph = 2; S.t = 0; }
    return;
  }
  if (S.ph === 2) {
    // 先の雨の中で競り合う（姿は遠く・刀の音と鬨だけ）。七秒で首を鞍に結わえて戻る
    for (const r of S.rs) if (ready(r.u)) { hold(r.u, T); r.u.moving = 0.4; r.u.cheer = 0.6; }
    if (!S.din) { S.din = true; rt.army.playFar?.('eshout', S.rs[0].out, 0.9); }
    if (S.t >= 7) {
      S.ph = 3; S.t = 0;
      try { for (const r of S.rs) { r.b = makeBundle(); rt.scene.add(r.b); hang(rt, r.u, r.b); } } catch (e) { /* 包みが無くても続く */ }
      for (const r of S.rs) { r.back = { x: r.u.pos.x, z: r.u.pos.z }; r.u.cheer = 0; }
    }
    return;
  }
  if (S.ph === 3) {
    // 殿の脇へ駆け戻る（殿は歩き続けるので、今の殿の右前を追う）
    if (!ready(lord)) { release(rt, S); return; }
    const h = lord.heading || 0, fx = Math.sin(h), fz = Math.cos(h);
    const k = Math.min(1, S.t / 5.5);
    S.rs.forEach((r, i) => {
      if (!ready(r.u)) return;
      hold(r.u, T);
      const side = 2.4 + i * 2.2;
      rideTo(rt, r.u, r.back, { x: lord.pos.x + fx * 2.5 + fz * side, z: lord.pos.z + fz * 2.5 - fx * side }, k, dt);
      if (k >= 1) umaMuku(r.u, Math.atan2(lord.pos.x - r.u.pos.x, lord.pos.z - r.u.pos.z), dt);
      if (r.b) hang(rt, r.u, r.b);
    });
    if (k >= 1) {
      S.ph = 4; S.t = 0; S.stay = S.rs.map((r) => ({ x: r.u.pos.x, z: r.u.pos.z }));
      lord.pinT = T + 9;
      rt.say('前田又左衛門', '前田又左衛門、先手の首一つ、取って参った！', 2.8);
    }
    return;
  }
  if (S.ph === 4) {
    // 殿の脇で止まり、名乗りと殿の下知
    S.rs.forEach((r, i) => {
      if (!ready(r.u)) return;
      hold(r.u, T); r.u.pos.x = S.stay[i].x; r.u.pos.z = S.stay[i].z; r.u.moving = 0;
      if (ready(lord)) umaMuku(r.u, Math.atan2(lord.pos.x - r.u.pos.x, lord.pos.z - r.u.pos.z), dt);
      if (r.b) hang(rt, r.u, r.b);
    });
    if (ready(lord)) { lord.moving = 0; umaMuku(lord, Math.atan2(S.stay[0].x - lord.pos.x, S.stay[0].z - lord.pos.z), dt); }
    if (S.t >= 3 && !S.s2 && S.rs.length > 1) { S.s2 = true; rt.say(S.rs[1].u.name, 'これも先手の首にござる', 2.2); }
    if (S.t >= 5.4 && !S.s3) {
      S.s3 = true;
      rt.say('織田信長', '敵は夜通し歩き、砦攻めで疲れておる。こちらはまだ力があるぞ！', 4);
    }
    if (S.t >= 9.6 && !S.s4) { S.s4 = true; rt.say('組頭 源八', '又左殿じゃ。勘当の身で、許しもなく加わっておられる', 3); }
    if (S.t >= 10) release(rt, S);
  }
}

// 若衆を馬廻へ返す。首包みは鞍に下げたまま総懸かりまで付いてゆく
function release(rt, S) {
  S.ph = 8;
  const lord = lordOf(rt);
  if (lord) lord.pinT = 0;
  for (const r of S.rs || []) if (r.u) { r.u.pinT = 0; r.u.cheer = 0; }
  S.follow = true;
}

// 毎コマ（ph 8 の間）：包みを鞍に付けて動かす
function follow(rt) {
  const S = rt.flags.kubimodo;
  if (!S || S.ph !== 8) return;
  for (const r of S.rs) if (r.b) { if (ready(r.u)) hang(rt, r.u, r.b); else { r.b.parent?.remove(r.b); r.b = null; } }
}

// 総懸かり：「打ち捨てにせよ」。首包みはその場の地に置く
function drop(rt, S) {
  S.ph = 9;
  const lord = lordOf(rt);
  if (lord) lord.pinT = 0;
  for (const r of S.rs || []) {
    if (r.u) { r.u.pinT = 0; r.u.cheer = 0; }
    if (!r.b) continue;
    const x = r.b.position.x, z = r.b.position.z;
    r.b.position.set(x, rt.world.heightAt(x, z) + 0.13, z);
    r.b.rotation.set(0, r.b.rotation.y, 0);
    r.b.children[2] && (r.b.children[2].visible = false);
  }
}
