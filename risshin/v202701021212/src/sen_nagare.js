// 12/07 K793（kaito 12/06「本を全部読んでその戦を学んで、ミッションの中で起きる事を濃く」）
// 戦の流れ帳（docs/sen_nagare/<戦id>.md）の史実の出来事を、戦の段（stages.js の段の番号）に合わせて起こす共通の部品。
// 起こすのは台詞（rt.say）と、遠くの煙の柱（狼煙・火の手）だけ。新しい字の札・ボタン・案内は足さない（Simple）。
// 段に入ってから t 秒で一度だけ。段を先に越えたら、その段の出来事は捨てる（時の順を崩さない）。?nagare1207=0 で前。
import * as THREE from 'three';
import { stageNow } from './stages.js';
import { NAGARE_ODA } from './sen_nagare_oda.js';
import { MEM_TIGHT, reduceMotion } from './settings.js';
import { nagareStepTick } from './nagare.js';   // 豊臣編・徳川編（nagare_data.js・cpStep の段）

export const NAGARE1207 = typeof location === 'undefined' || !/[?&]nagare1207=0(&|$)/.test(location.search);
const TABLE = { ...NAGARE_ODA };
// 束A（docs/specs/chousa_sekkei_1231.md）：調べ物の煙（三木・鳥取の細い炊ぎの煙・木津川口の焔硝の白煙）。k1231 の印の行だけ。?kemu1231=0 で前。
const KEMU1231 = typeof location === 'undefined' || !/[?&]kemu1231=0(&|$)/.test(location.search);

let MAT = null;
function smokeMat() {
  if (MAT) return MAT;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  MAT = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: 0x45413c, transparent: true, opacity: 0.8, depthWrite: false, fog: false });
  return MAT;
}

// 敵の真ん中の向き（生きた敵の兵の重み）。敵が居なければ本人の向き
function foeDir(rt) {
  const P = rt.player?.u?.pos; if (!P) return null;
  let x = 0, z = 0, n = 0;
  const U = rt.army?.units || [];
  for (let i = 0; i < U.length; i += 3) { const u = U[i]; if (u && u.alive && u.team === 1 && !u.isStruct && !u.civ) { x += u.pos.x; z += u.pos.z; n++; } }
  let dx, dz;
  if (n) { dx = x / n - P.x; dz = z / n - P.z; } else { const h = rt.player.u.heading ?? rt.player.u.facing ?? 0; dx = Math.sin(h); dz = Math.cos(h); }
  const L = Math.hypot(dx, dz) || 1;
  return { px: P.x, pz: P.z, dx: dx / L, dz: dz / L };
}

// 煙の柱。o：{ d（敵の向きへの遠さ・負は後ろ）, side（右へ）, fire（火の手の黒い煙）, H }
function smoke(rt, S, o) {
  if (typeof document === 'undefined' || !rt.scene || !rt.world?.heightAt) return;
  if (S.cols.length >= 3) return;   // 重くしない：一つの戦に柱は三本まで
  const D = foeDir(rt); if (!D) return;
  const d = o.d ?? 120, sd = o.side ?? 0;
  const x = D.px + D.dx * d + D.dz * sd, z = D.pz + D.dz * d - D.dx * sd;
  let y0 = 0; try { y0 = rt.world.heightAt(x, z) + 2; } catch (e) { y0 = 0; }
  const N = MEM_TIGHT ? 7 : 10, list = [], base = smokeMat();
  for (let i = 0; i < N; i++) {
    const s = new THREE.Sprite(base.clone());
    s.material.color.set(o.color ?? (o.fire ? 0x2a2420 : 0x4a4640));
    s.renderOrder = 2; s.userData.nagareSmoke = true; rt.scene.add(s); list.push({ s, k: i / N });   // 印：やり直しの後、今の柱でない煙を外す（battle_retry.js F44STD）
  }
  S.cols.push({ x, z, y0, list, t: 0, H: o.H || (o.fire ? 38 : 48), w0: o.fire ? 6 : 4, wk: o.fire ? 16 : 12, a: o.a ?? (o.fire ? 0.8 : 0.72) });
}

function smokeTick(S, dt) {
  const slow = reduceMotion() ? 1e9 : 38;
  for (const n of S.cols) {
    n.t += dt;
    for (const p of n.list) {
      p.k = (p.k + dt / slow) % 1;
      const k = p.k, w = n.w0 + k * n.wk;
      p.s.position.set(n.x + k * k * 12, n.y0 + k * n.H, n.z - k * 4);
      p.s.scale.set(w, w * 1.15, 1);
      p.s.material.opacity = n.a * Math.min(1, k * 8) * (1 - k * 0.65) * Math.min(1, n.t / 6);
    }
  }
}

export function nagareTick(rt, dt) {
  if (!NAGARE1207 || !rt || rt.def?.town || rt.def?.dojo ) return;
  try { nagareStepTick(rt, dt); } catch (e) { /* 豊臣・徳川の出来事が起こせなくても戦は進む */ }
  const list = TABLE[rt.def?.key];
  if (!list) return;
  const F = rt.flags;
  let S = F._nagare;
  if (!S) {
    S = F._nagare = { st: -1, at: 0, done: new Set(), cols: [], log: [] };
    (globalThis.__nagareLog ||= {})[rt.def.key] = S.log;   // 照らし用（戦を閉じると rt の持ち物は外れるので外に置く）
  }
  if (S.cols.length) smokeTick(S, dt);
  if (rt.over || F.ending || F.beforeWar || !rt.player?.u?.alive) return;
  if ((rt.t || 0) < 6) return;
  const sn = stageNow(rt); if (!sn) return;
  if (sn.i !== S.st) { S.st = sn.i; S.at = rt.t; }
  const el = rt.t - S.at;
  for (let j = 0; j < list.length; j++) {
    const e = list[j];
    if (e.s !== sn.i || S.done.has(j) || el < e.t) continue;
    S.done.add(j);
    if (e.when && !e.when(rt)) continue;
    S.log.push([j, Math.round(rt.t)]);   // 照らし（journey）で時刻を読む
    if (e.noro && (!e.noro.k1231 || KEMU1231)) smoke(rt, S, e.noro);
    if (e.line) rt.say(e.who || '使番', e.line, e.dur || 3.4);
  }
}
