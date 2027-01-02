// ======================================================================
// 逆寄せの三波目「敵の荷駄に火を放て」（1/02 客10・docs/specs/k0102_hitsuke.md・?k0102hf=1 の時だけ）
//  新手の脇に着いた兵糧の俵の山へ回り込む。新手のうち四人が焼かせまいと駆け戻るので、払って四秒で火を付ける → 俵が燃え、新手が浮き足立つ → 前の「侍大将を討て」へ戻る
//  野の戦だけ（HF_IDS）。城の中・山寺・船の戦には敵の荷駄が無いので「深手の味方を連れ帰れ」のまま
//  足す物は俵の山二つ（一つの形・描く回数は二）と、火矢と同じ火一つ。画面の外にだけ置く（目の前に湧かせない）。六十秒で燃え落ち、二十五秒で火が消える（柵の火と同じ流れ）
// ======================================================================
import * as THREE from 'three';
import { tawara } from './props.js';
import { inFrameSpot } from './spawn_sight.js';
import { nkRun, nkFree } from './nukegake.js';

const HF_IDS = new Set('inou okehazama moribe anegawa mikatagahara shitaragahara tedorigawa tennoji tano t01_yamazaki t02_shizugatake t03_komaki t03b_nagakute t06_hetsugi k04_kuisegawa k06_sekigahara k12_kashii k13_domyoji k14_yao_wakae k15_tennoji_okayama'.split(' '));
export const hfField = (id) => HF_IDS.has(id);
const DS = [62, 50, 74, 40], NEAR = 4.2, HOLD = 4, CLEAR = 3.4, MAX_T = 80;
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// 置く所：本人から 40〜74m・画面の枠の外・平らで、本人から歩いて届く所。新手の来る側を先に見る。無ければ null（一秒後にまた見る）
export function hfSpot(rt, from) {
  const P = rt.player.u.pos, W = rt.world, half = W?.half || 1e9, lim = Math.min(rt.def?.moveLim || 1e9, half - 4) - 8, a0 = Math.atan2(from.z - P.z, from.x - P.x), y0 = P.y;
  const q = { x: 0, z: 0, y: 0 };
  for (const k of DS) for (let i = 0; i < 12; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8;   // 新手の側の半分と少しまで（真後ろには置かない）
    q.x = P.x + Math.cos(a) * k; q.z = P.z + Math.sin(a) * k;
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || W.walkable?.(q.x, q.z) === false) continue;
    const h = W.heightAt(q.x, q.z); if (Math.abs(h - y0) > 8) continue;
    let ok = true;
    for (let j = 0; j < 6 && ok; j++) { const x = q.x + Math.cos(j * 1.047) * 2.6, z = q.z + Math.sin(j * 1.047) * 2.6; if (Math.abs(W.heightAt(x, z) - h) > 0.7 || W.walkable?.(x, z) === false) ok = false; }
    for (let j = 1; j < 14 && ok; j++) if (W.walkable?.(q.x + (P.x - q.x) * j / 14, q.z + (P.z - q.z) * j / 14) === false) ok = false;
    if (!ok || inFrameSpot(rt, q.x, q.z, 4)) continue;
    q.y = h; if (rt.army.wallBetween?.(P, -1, q, false)) continue;
    return { x: q.x, z: q.z, rot: a + Math.PI / 2 };
  }
  return null;
}
export function hfStart(rt, at, g, lead) {
  // 守り：荷駄に近い名無しの徒四人が駆け戻る（足さない。今いる新手から分ける）
  const us = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.downed && u !== lead && !u.name && !u.mounted && !u.isStandard && u.type !== 'bow' && u.type !== 'gun' && !u.noTarget);
  us.sort((a, b) => d2(a.pos, at) - d2(b.pos, at)); us.length = Math.min(4, Math.max(0, us.length - 3));
  const gs = us.length ? nkRun(rt, g, us, { x: at.x, z: at.z }, rt.player.u.pos) : [];
  const mesh = new THREE.Group(); mesh.add(tawara(rt.world, at.x, at.z, at.rot, 6, { solid: false }), tawara(rt.world, at.x + Math.cos(at.rot) * 2.1, at.z - Math.sin(at.rot) * 2.1, at.rot + 0.1, 6, { solid: false }));
  rt.scene.add(mesh);
  return { x: at.x, z: at.z, mesh, us: us.slice(), gs, held: 0, chk: 0, free: false, t: 0, done: false, ok: false, fire: null };
}
// 毎コマ。火が付く（か、時が尽きる）と true
// 守りの兵：荷駄の 6m 内に着くか本人が 7m 内に来たら、走るのをやめて斬り合う
const guards = (T, P, all) => { for (let i = 0; i < T.us.length; i++) { const u = T.us[i], q = T.gs[i]; if (q && q.order === 'path' && (all || d2(u.pos, T) < 6 || d2(u.pos, P) < 7)) nkFree(u, q); } };
export function hfTick(rt, T, dt) {
  if (T.done) return true;
  const pu = rt.player.u; T.t += dt;
  if (rt.t >= T.chk) {
    T.chk = rt.t + 0.25; guards(T, pu.pos, false); T.free = pu.alive && d2(pu.pos, T) < NEAR;
    if (T.free) { const e = rt.army.nearestEnemy(pu, CLEAR, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !o.woundOut && !o.downed); if (e) T.free = false; }
  }
  if (T.free) T.held += dt;
  if (T.held >= HOLD) {
    T.ok = T.done = true; guards(T, pu.pos, true);
    // 火矢で柵に火が付くのと同じ口（材質の写し・焦げ・火・煙）。六十秒で燃え落ちる。当たりの物の並び structs には入れない＝兵は狙わない
    const s = T.fire = { alive: true, hp: 100, maxHp: 100, burn: 2, x: T.x, z: T.z, r: 4, w: 3.4, d: 2, mesh: T.mesh, team: 1, name: '敵の荷駄' };
    rt.army.igniteStruct(s, T);
    return true;
  }
  if (T.t > MAX_T) { T.done = true; guards(T, pu.pos, true); return true; }
  return false;
}
