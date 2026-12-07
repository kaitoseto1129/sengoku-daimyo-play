// 12/07 K793 戦の流れ帳（docs/sen_nagare/<戦id>.md）の出来事を、段の裏で起こす共通の部品。
//   出来事の表は nagare_data.js（戦の id ごと）。字の札は足さない：使番・将の台詞と、遠くに昇る煙の柱（狼煙・火の手）だけ。
//   一つの出来事＝{ step?: 段（battle_checkpoint の cpStep の値。数ならその段か先の段、字なら同じ字の段）, d?: 段に入ってからの秒, at?: 段を使わない時の始めからの秒, who, say, dur?, smoke?: 'foe'|'mine'|'far', col? }
//   ?nagare1207=0 で前（出来事を起こさない）。
import * as THREE from 'three';
import { MEM_TIGHT, reduceMotion } from './settings.js';
import { cpStep } from './battle_checkpoint.js';
import { NAGARE } from './nagare_data.js';
import { BATTLES } from './state.js';

const ON = typeof location === 'undefined' || !/[?&]nagare1207=0(&|$)/.test(location.search);
let MAT = null;

// 敵（または味方）の生きた兵の真ん中
function center(rt, foe) {
  const me = rt.player?.u; if (!me) return null;
  let x = 0, z = 0, n = 0;
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.isStruct || (u.team === me.team) === foe) continue;
    x += u.pos.x; z += u.pos.z; n++;
  }
  return n ? { x: x / n, z: z / n } : null;
}

// 煙の柱（tennoji/kakoi.js の狼煙と同じ見え方。戦ごとに rt の上に持ち、戦が終われば場ごと消える）
function smoke(rt, kind, col) {
  const P = rt.player?.u?.pos; if (!P || !rt.scene || typeof document === 'undefined') return;
  const c = center(rt, kind !== 'mine') || { x: P.x, z: P.z - 1 };
  let dx = c.x - P.x, dz = c.z - P.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  const far = kind === 'far' ? 170 : Math.min(140, Math.max(70, L + 40));
  const x = P.x + dx * far + dz * 25, z = P.z + dz * far - dx * 25;
  if (!MAT) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    MAT = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: 0x45413c, transparent: true, opacity: 0.8, depthWrite: false, fog: false });
  }
  let y0 = 0; try { y0 = rt.world.heightAt(x, z) + 2; } catch (e) { y0 = 2; }
  const N = MEM_TIGHT ? 8 : 11, list = [];
  for (let i = 0; i < N; i++) { const s = new THREE.Sprite(MAT.clone()); if (col != null) s.material.color.set(col); s.renderOrder = 2; rt.scene.add(s); list.push({ s, k: i / N }); }
  (rt._ngSmoke || (rt._ngSmoke = [])).push({ x, z, y0, list, t: 0 });
}
function smokeTick(rt, dt) {
  for (const n of rt._ngSmoke) {
    n.t += dt;
    for (const p of n.list) {
      p.k = (p.k + dt / (reduceMotion() ? 1e9 : 40)) % 1;
      const k = p.k, w = 4 + k * 13;
      p.s.position.set(n.x + k * k * 14, n.y0 + k * 46, n.z - k * 4);
      p.s.scale.set(w, w * 1.15, 1);
      p.s.material.opacity = 0.74 * Math.min(1, k * 8) * (1 - k * 0.65) * Math.min(1, n.t / 6);
    }
  }
}

// sen_nagare.js の nagareTick から呼ぶ（stages.js の段を持たない豊臣編・徳川編の戦。段は cpStep）
export function nagareStepTick(rt, dt) {
  const id = (BATTLES[rt.index] && BATTLES[rt.index].id) || rt.def?.id;
  if (!ON || !rt.def || rt.def.town || rt.def.dojo || rt.G?.practice) return;
  if (rt._ngSmoke) smokeTick(rt, dt);
  const list = NAGARE[id || rt.def.key]; if (!list || rt.over) return;
  if (rt.prelude && rt.prelude !== 'done') return;
  const S = rt._ng || (rt._ng = { done: new Set(), stepAt: {}, chk: 0 });
  S.chk -= dt; if (S.chk > 0) return; S.chk = 0.5;
  let st = null; try { st = cpStep(rt); } catch (e) { st = null; }
  // 段に初めて入った時刻を覚える（数の段は「その段か先の段」、字の段（p1・p2 など）は同じ字の段）
  if (st != null && S.stepAt[st] === undefined) S.stepAt[st] = rt.t;
  for (let i = 0; i < list.length; i++) {
    if (S.done.has(i)) continue;
    const e = list[i];
    let go;
    if (e.step != null) {
      let t0 = Infinity;
      for (const k in S.stepAt) if (k === String(e.step) || (typeof e.step === 'number' && /^-?\d+$/.test(k) && +k >= e.step)) t0 = Math.min(t0, S.stepAt[k]);
      go = t0 < Infinity && rt.t >= t0 + (e.d || 0);   // その段に来なければ出さない（早すぎる・場違いの知らせを出さない）
    } else go = rt.t >= e.at;
    if (!go) continue;
    S.done.add(i);
    try {
      if (e.smoke) smoke(rt, e.smoke, e.col);
      if (e.say) rt.say(e.who || '使番', e.say, e.dur || 3.4);
    } catch (err) { /* 出来事が起こせなくても戦は進む */ }
  }
}
