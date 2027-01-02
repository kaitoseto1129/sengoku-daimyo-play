// 1/02 立身の係 競4-2：⑥「森勢の列と五条川の渡しへ出る」＝歩くだけの段が四つ続く（④〜⑦）→ 中で起きている徳川の物見との戦いを任務にし、
//   物見を払うと、後ろで数えていた物見の頭が河原を西（小牧山の方）へ逃げる。本人が追って討つ（逃げられても戦は進む）。
//   紙 docs/specs/k0102_kmk_monomi.md・?k0102mk=0 で前
import { wideOf } from '../field_wide.js';
import { enemyGroup } from '../bhelp.js';
const WD = wideOf('t03_komaki');
export const K0102MK = !/[?&]k0102mk=0(&|$)/.test(globalThis.location?.search || '');
export const MK_TXT = ['列を見つけた徳川の物見を払う', '逃げる物見の頭を追い、小牧山へ知らせる前に討つ', '五条川の渡しを押し渡る'];
const WAIT = [126 * WD, 20 * WD];   // 渡しの手前の河原（物見の後ろで列を数える所）
const NB = [[116, 20], [100, 20], [84, 22], [66, 28], [40, 40], [16, 70]].map(([x, z]) => [x * WD, z * WD]);   // 北の河原を西へ
const SB = [[116, 46], [100, 46], [84, 50], [62, 62], [40, 84], [20, 110]].map(([x, z]) => [x * WD, z * WD]);   // まだ川を渡っていなければ南の河原を西へ
const MAX_T = 45, FAR = 48;
const up = (u) => !!u && u.alive && !u.gone && !u.woundOut && !u.downed && !u.dying;

// 物見と一緒に道から来る（後から足さない）。at＝物見の置き場
export function mkSpawn(rt, K, at) {
  if (!K0102MK) return;
  const F = rt.flags;
  const g = enemyGroup(rt, { faction: 'tokugawa', name: '徳川の物見の頭', anchor: { x: at.x, z: at.z + 5 }, facing: Math.PI, width: 2, formation: 'line', morale: 100, dmgMult: 0.35,
    order: 'hold', seekRange: 0, aggro: 0, speed: 3.4, noRout: true, noGuard: true, capKeep: 1, capKeepWait: true }, K.dressT([{ type: 'samurai', n: 1 }]));
  const u = g.units[0];
  if (!u) { F.mk = null; return; }
  g.noAI = g.noAIFirm = g.noEngage = g.retreatOnly = true; g.retreatReach = 0; g.retreatPlayerReach = 1.8;
  g.order = 'path'; g.path = [WAIT]; g.pathIdx = 0; g.onArrive = (q) => { q.path = null; q.order = 'hold'; };
  u.invuln = true;   // 物見と斬り合う間に流れ矢で先に倒れない
  K.pushWave(g);
  F.mk = { g, u, ph: 0, t: 0 };
  rt.obj('main', MK_TXT[0], 'main');
}
// 物見を払った時。逃げ始めたら true
export function mkRun(rt) {
  const M = rt.flags.mk;
  if (!M || M.ph || !up(M.u)) return false;
  const { g, u } = M, P = rt.player.u.pos;
  M.ph = 1; M.t = 0;
  const pts = (u.pos.z > 33 * WD ? SB : NB).filter((p) => p[0] < u.pos.x - 4);
  g.path = pts.length ? pts : [[u.pos.x - 40, u.pos.z]]; g.pathIdx = 0; g.order = 'path'; g.onArrive = (q) => { q.path = null; q.order = 'hold'; };
  g.speed = 4.4;
  rt.obj('main', MK_TXT[1], 'main');
  rt.say('足軽', '物見の頭が逃げる！　小牧山へ知らせる気じゃ！', 2.8);
  M.d0 = Math.round(Math.hypot(u.pos.x - P.x, u.pos.z - P.z));
  return true;
}
export const mkBusy = (F) => !!F.mk && F.mk.ph === 1;
export function mkTick(rt, dt) {
  const M = rt.flags.mk;
  if (!M || M.ph !== 1) return;
  const { g, u } = M, P = rt.player.u.pos;
  M.t += dt;
  const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
  g.speed = M.t < 5 ? 4.4 : d < 14 ? 3.5 : 3;   // 六秒目から息が切れる（本人が走れば追い付く）
  const slain = !up(u);
  if (!slain) u.invuln = d > 6;   // 追い付くのは本人：六 m より遠い間は味方の刃で倒れない（前は 39 m 先で味方に二秒で討たれた）
  if (!slain && M.t < MAX_T && !(M.t > 8 && d > FAR)) return;
  M.ph = 2; M.ok = slain;
  rt.obj('main', MK_TXT[2], 'main');
  if (slain) {
    rt.award?.((t) => t.side.push('逃げる物見の頭を討った'), '逃げる物見の頭を討った');
    rt.say('足軽', '物見の頭を討ったぞ！', 2.4);
    rt.after(3, () => { if (!rt.over && !rt.flags.ending) rt.say('森長可', 'でかした。……じゃが、列を見た者があれ一人とは限らぬ。急ぎ川を越えるぞ', 3.4); });
  } else {
    g.speed = 4.4; u.invuln = true;
    rt.say('足軽', '逃げられた……！', 2.2);
    rt.after(3, () => { if (!rt.over && !rt.flags.ending) rt.say('森長可', '構わぬ。知られる前に岡崎へ着けばよい。川を越えるぞ', 3.2); });
  }
}
// 逃げ切った者は、遠くの闇へ出てから帰す
export function mkSweep(rt) {
  const M = rt.flags.mk;
  if (!M || M.ph !== 2 || M.ok || M.swept || !up(M.u)) return;
  const P = rt.player.u.pos;
  const dx = M.u.pos.x - P.x, dz = M.u.pos.z - P.z, d = Math.hypot(dx, dz), y = rt.player.yaw || 0;
  if (d < 80 && !(d > 45 && dx * Math.sin(y) + dz * Math.cos(y) < 0)) return;   // 背の後ろ四十五 m か、前でも八十 m の先
  M.swept = true; try { rt.army.despawn(M.u); } catch (e) { /* そのまま */ }
}
export function mkPin(rt, PIN) {
  const M = rt.flags.mk;
  if (!mkBusy(rt.flags) || !up(M.u)) return null;
  PIN.x = M.u.pos.x; PIN.z = M.u.pos.z; PIN.r = 3; PIN.label = '逃げる物見の頭';
  return PIN;
}
