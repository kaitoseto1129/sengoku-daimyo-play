// gate_auto.js … K747（kaito 12/05「城で門が開けられたり閉められないのはおかしい」・武田編 高遠 d14 で城兵の側を遊んで）
//   自分の側の城の門の前に立つと「門を開ける／門を閉める」の札が出る（kaito 10/2 の gate_use.js と同じ遊び）を、全部の城の戦に付ける。
//   今までは志賀（b_shiga.js）だけが gate_use.js を付けていて、ほかの城の戦（側を入れ替えた写しを含む）には札が無かった。
//   門＝扉の葉を持つ構え（castle_parts.js の kido・kabukiGate・yaguraGate・ironGate・masugata の二つの門・props.js の tobira を mesh に持つ struct）。
//   どちらの側の門か：siege_gate.js の makeGate に載った門はその guardTeam（側を入れ替えた戦は戦の側が入れ替えた値）、載っていない門は struct.team。
//   決まりは gate_use.js のまま：破れた門（hp 0・倒れた）は札を出さない・門の口に敵が立てば閉まらない・開いた門は兵が素通り（army_move の collide）。
//   戦が自分で門の札（gate_use.js・本能寺の 'gate' など）を出している門は、二重にしない（3m の内に別の札がある門は外す）。def.gateAuto === false で付けない。
//   札の id は 'gateuseA…'（hud.js が 'gateuse' で始まる札を字の無い門の絵の釦にする・K360。playbot も同じ札を押す）。?gateauto=0 で前（付けない）。
import { gateOf } from './siege_gate.js';

const ON = typeof location === 'undefined' || !/[?&]gateauto=0/.test(location.search || '');
const PERIOD = 0.25;

function gateMid(s) { return { x: (s.seg[0] + s.seg[2]) / 2, z: (s.seg[1] + s.seg[3]) / 2 }; }
function isDoorGate(s) { return !!(s && s.isStruct && s.seg && s.mesh && s.mesh.userData && s.mesh.userData.leaves); }

// 門の口（扉の幅の内・前後 1.6m）に、その門の側でない兵が立っているか
function blocked(rt, s, team) {
  const c = gateMid(s);
  let foe = false;
  rt.army.forNear(c.x, c.z, 1.6, (u) => { if (u.alive && !u.isStruct && u.team !== team) foe = true; });
  return foe;
}

export function gateSide(s) { const G = gateOf(s); return G ? G.guardTeam : s.team; }

function openGate(rt, s) {
  if (!s.alive || s.hp <= 0 || s.opened) return false;
  const G = gateOf(s);
  if (G) { if (G.breached || G.opened) return false; G._openNow(false); return true; }
  s.opened = true;
  if (s.mesh.userData.open) s.mesh.userData.open();
  if (rt.bark) rt.bark(`${s.name || '門'}を開けた`);
  return true;
}

function closeGateUse(rt, s) {
  if (!s.alive || s.hp <= 0 || !s.opened) return false;
  const G = gateOf(s);
  if (G && G.breached) return false;
  if (blocked(rt, s, gateSide(s))) { if (rt.bark) rt.bark('口に敵がいて、門が閉まらない', true); return false; }
  if (G) {
    if (!G.close()) return false;
    const m = !G.gateObj.door && G.gateObj.mesh;   // kido() は扉を mesh で返す（gate_use.js と同じ戻し）
    if (m && m.userData.leaves) { m.userData.leaves.forEach((pv) => pv.rotation.set(0, 0, 0)); if (m.children[2]) m.children[2].visible = true; }
  } else {
    s.opened = false;
    const door = s.mesh, bar = door.children && door.children[2];
    door.visible = true;
    for (const pv of door.userData.leaves) pv.rotation.set(0, 0, 0);
    if (bar) bar.visible = true;
  }
  if (rt.bark) rt.bark(`${s.name || '門'}を閉めた`);
  return true;
}

// 毎コマ（battle.js の update から）。四分の一秒ごとに、自分の側の門の札を付け直す
export function gateAutoTick(rt, dt) {
  if (!ON || !rt || !rt.army || !rt.army.structs) return;
  const A = rt.gateAuto || (rt.gateAuto = { t: 0, L: new Map() });
  A.t -= dt; if (A.t > 0) return; A.t = PERIOD;
  const P = rt.player && rt.player.u;
  const off = rt.over || !P || rt.def?.gateAuto === false || rt.def?.town || rt.def?.dojo;
  for (const s of rt.army.structs) {
    if (!isDoorGate(s)) continue;
    let q = A.L.get(s);
    if (!q) {
      q = { id: 'gateuseA' + A.L.size + '_' + (s.name || ''), key: '', s };
      A.L.set(s, q);
    }
    const c = gateMid(s);
    // 戦が自分で付けた門の札（gate_use.js の 'gateuse…'・本能寺の 'gate' ほか）が 3m の内にあれば、この門には付けない
    let own = !!gateOf(s)?._gu;   // gate_use.js を戦の側で付けた門
    if (!own && !q.key) for (const it of rt.interacts) { if (String(it.id).startsWith('gateuseA')) continue; const p = typeof it.pos === 'function' ? null : it.pos; if (p && Math.hypot(p.x - c.x, p.z - c.z) < 3 && /門|木戸|閂/.test(String(it.label))) { own = true; break; } }
    const mine = !off && !own && gateSide(s) === P.team;
    const gone = !s.alive || s.hp <= 0 || gateOf(s)?.breached;
    const want = !mine || gone ? '' : s.opened ? '門を閉める' : '門を開ける';
    if (want === q.key) continue;
    if (q.key) rt.uninteract(q.id);
    q.key = want;
    if (!want) continue;
    rt.addInteract(q.id, c, want, () => (s.opened ? closeGateUse(rt, s) : openGate(rt, s)), { r: 4, prio: 1 });
  }
}

// 確かめの道具（K747 の表）：自分の側の門と、札が付いた門の数
export function gateAutoCount(rt) {
  const out = { doors: 0, mine: 0, card: 0, names: [] };
  if (!rt?.army?.structs) return out;
  const P = rt.player && rt.player.u;
  for (const s of rt.army.structs) {
    if (!isDoorGate(s)) continue;
    out.doors++;
    if (P && gateSide(s) === P.team) {
      out.mine++;
      const q = rt.gateAuto?.L.get(s);
      const G = gateOf(s), has = !!(q && q.key) || !!(G && G._gu);
      if (has) out.card++;
      out.names.push((s.name || '門') + (has ? '' : '✕') + (s.opened ? '（開）' : ''));
    }
  }
  return out;
}
