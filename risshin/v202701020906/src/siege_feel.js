// 城攻め共通の手触り。兵は足さず、落ちる石・矢は十二枠を使い回す。
import * as THREE from 'three';
import { FL } from './floors.js';
import { hashigo } from './props.js';
import { placeLadder, startClimb, ladderAlive } from './siege_ladder.js';
import { makeRam } from './hajo.js';
import { S } from './settings.js';
import { noTop } from './ishi_ue.js';
import { inCoverOf, addTaba, placeTaba, patchGunCover } from './taketaba.js';
import { wallVolleyTick, wallFlagRing, autoWallGuns } from './wall_volley.js';
import { siege1227Tick, siege1227Land, s27POut, s27PShot } from './siege1227.js';   // 12/27 城攻めの共通の部品（?siege1227=1 の時だけ働く・docs/specs/siege_common_1227.md）   // P7（K427）塀・櫓の射手の一斉射と塀の全周の幟

let rockGeo, arrowGeo, rockMat, arrowMat, crackGeo, crackMat, bridgeGeo, bridgeMat;
function pool(rt) {
  if (!rockGeo) {
    rockGeo = new THREE.IcosahedronGeometry(0.27, 0);
    arrowGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.95, 4);
    rockMat = new THREE.MeshLambertMaterial({ color: 0x726d62 });
    arrowMat = new THREE.MeshLambertMaterial({ color: 0x65462d });
  }
  // 12/12 F44（全戦のやり直しの数え・稲葉山でやり直し一回に十二枠ずつ増えた）：写しが門を見つける前だと、戻すたびに rt._siegeFeel が消えて枠が作り直され、
  //   前の周の十二枠（落ちかけの石・矢は見えたまま止まり得る）が場面に残った。作る前に、場面に残った前の枠を外す（形・材質は分け合うので返さない）。?f44std=0 で前
  if (!/[?&]f44std=0(&|$)/.test(typeof location === 'undefined' ? '' : location.search)) for (let i = rt.scene.children.length - 1; i >= 0; i--) { const o = rt.scene.children[i]; if (o.userData && o.userData.siegeFall) rt.scene.remove(o); }
  const a = [];
  for (let i = 0; i < (12); i++) {
    const mesh = new THREE.Mesh(rockGeo, rockMat);
    mesh.visible = false; mesh.userData.noFreeze = true; mesh.userData.siegeFall = true; rt.scene.add(mesh);
    a.push({ mesh, active: false, t: 0, dur: 0, x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, source: null, arrow: false });
  }
  return a;
}

// 扉の外の面に細い割れ目を置く。板の形や材質はそのまま使う。
function cracks(s) {
  const leaves = s.mesh && s.mesh.userData.leaves;
  if (!leaves) return [];
  if (!crackGeo) { crackGeo = new THREE.BoxGeometry(0.035, 0.65, 0.008); crackMat = new THREE.MeshBasicMaterial({ color: 0x20160e }); }
  const out = [], width = Math.hypot(s.seg[2] - s.seg[0], s.seg[3] - s.seg[1]) / 2;
  for (let i = 0; i < leaves.length; i++) {
    const leaf = leaves[i], board = leaf.children[0];
    if (!board || !board.geometry) continue;
    if (!board.geometry.boundingBox) board.geometry.computeBoundingBox();
    const box = board.geometry.boundingBox;
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(crackGeo, crackMat);
      m.position.set((i ? -1 : 1) * width * (0.3 + k * 0.18), 0.9 + k * 0.5, box.max.z + 0.015);
      m.rotation.z = k % 2 ? -0.3 : 0.25; m.visible = false;
      leaf.add(m); out.push(m);
    }
  }
  return out;
}

function isGate(s) {
  return s.seg && /門|木戸/.test(s.name || '') && !/郭|曲輪/.test(s.name || '') &&
    (s.gate != null || Math.hypot(s.seg[2] - s.seg[0], s.seg[3] - s.seg[1]) < 10) && s.maxHp <= 1e8 && !s.noTarget;
}

function rush(rt, e) {
  const s = e.s;
  // 門へ攻めていた近い隊だけを、口の内側へ進める。待機・退却・射手の持ち場は尊重する。
  for (const g of rt.army.groups) {
    if (g.team === s.team || g.routed || !/^(attack|assault)$/.test(g.order)) continue;
    let n = 0, targeted = e.attackers.has(g), cx = 0, cz = 0;
    for (const u of g.units) if (u.alive && !u.isPlayer && !u.fleeing && !u.climb && !u.mounted && u.type !== 'bow' && u.type !== 'gun') {
      if (Math.hypot(u.pos.x - e.x, u.pos.z - e.z) < 14) { n++; cx += u.pos.x; cz += u.pos.z; }
      if (u.target === s) targeted = true;
    }
    if (!n || (!targeted && g.order !== 'assault')) continue;
    const side = ((cx / n - e.x) * e.nx + (cz / n - e.z) * e.nz) < 0 ? -1 : 1;
    const order = g.order, assault = g.assault;
    g.focus = null; g.assault = null; g.order = 'move';
    g.anchor.x = cx / n; g.anchor.z = cz / n;
    g.dest = { x: e.x - e.nx * side * 6, z: e.z - e.nz * side * 6 };
    const dest = g.dest;
    g.onArrive = (q) => { if (q.order !== 'move' || q.dest !== dest) return; q.order = order; q.assault = assault; q.dest = null; };
    for (const u of g.units) if (u.target === s) { u.target = null; u.atk = null; }
  }
}

function drop(rt, state, e) {
  // K432（kaito 11/20 本能寺「兵もいないのに門から岩のような物が流れてくる。消す」）：塀の上に守り手の居ない寺の門などは、門から石と矢を落とさない
  if (rt.def.siegeNoDrops) return;
  let guard = null, victim = null, best = 100;
  // 梯子の途中にも落ちる。着弾点は投げた時に決まり、登り続けたり避けたりできる。
  for (const u of rt.army.units) if (u.alive && u.team !== e.s.team && u.climb && u.climb.ladder && Math.hypot(u.pos.x - e.x, u.pos.z - e.z) < 20) { victim = u; break; }
  const lx = victim ? victim.climb.ladder.topX : e.x, lz = victim ? victim.climb.ladder.topZ : e.z;
  rt.army.forNear(lx, lz, 9, (u) => {
    if (!u.alive || u.isStruct || u.fleeing) return;
    if (u.team === e.s.team) { if (!guard || u.pos.y > guard.pos.y) guard = u; return; }
    if (victim && victim.climb) return;
    const dx = u.pos.x - e.x, dz = u.pos.z - e.z;
    if (dx * e.nx + dz * e.nz < 0.3) return;
    const d = dx * dx + dz * dz;
    if (d < best) { best = d; victim = u; }
  });
  if (!guard || !victim) return;
  const p = state.falls.find((q) => !q.active);
  if (!p) return;
  e.arrow = rt.def.siegeNoStones || !e.arrow;
  if (!e.arrow && noTop(rt, guard, victim)) return;
  p.active = true; p.t = 0; p.source = guard; p.arrow = e.arrow;
  p.side = p.gun = p.wet = p.hashi = p.aimP = false; p.victim = null;
  p.x = lx; p.z = lz; p.y = Math.max(guard.pos.y + 1.6, victim.pos.y + 2.5, rt.world.heightAt(lx, lz) + 4);
  p.tx = victim.pos.x; p.tz = victim.pos.z; p.ty = victim.pos.y + 0.4;
  p.dur = p.arrow ? 0.65 : 1.05;
  p.mesh.geometry = p.arrow ? arrowGeo : rockGeo; p.mesh.material = p.arrow ? arrowMat : rockMat;
  p.mesh.visible = true; p.mesh.rotation.set(0, 0, 0);
  if (!p.arrow && rt.t - state.warnT >= 8) { state.warnT = rt.t; rt.bark('上から石が来るぞ！', true); }
}

// 12/27 siege1227.js が枠を一つ借りて矢・石を飛ばす口（形と材質はここの使い回し）。空きが無ければ null
function launch(state, source, x, y, z, tx, ty, tz, dur, arrow) {
  const F = state.falls; let p = null;
  for (let i = 0; i < F.length; i++) if (!F[i].active) { p = F[i]; break; }
  if (!p) return null;
  p.active = true; p.t = 0; p.source = source; p.arrow = arrow; p.side = p.gun = p.wet = p.hashi = p.aimP = false; p.victim = null;
  p.x = x; p.y = y; p.z = z; p.tx = tx; p.ty = ty; p.tz = tz; p.dur = dur;
  p.mesh.geometry = arrow ? arrowGeo : rockGeo; p.mesh.material = arrow ? arrowMat : rockMat;
  p.mesh.visible = true; p.mesh.rotation.set(0, 0, 0);
  return p;
}

// まとめて描く塀の一枚の箱（世界の座標）。梯子を掛けた時に一度だけ読む
function partBounds(part) {
  const out = new THREE.Box3(), b = new THREE.Box3(), m = new THREE.Matrix4();
  for (const [mesh, id] of part._insts || []) if (mesh?.getBoundingBoxAt?.(id, b) && !b.isEmpty()) { mesh.getMatrixAt(id, m); out.union(b.applyMatrix4(m)); }
  return out;
}

function ladderHint(rt, state) {
  const P = rt.player.u;
  // 地図の城は既に梯子を掛ける手を持つ。ほかの城は門の横の塀を使う。
  if (rt.def.mapCastle || !P.alive || state.ladders.length >= 2) { rt.uninteract('_siegeLadder'); state.hintWall = null; return; }
  let wall = null, gx = 0, gz = 0, distance = 64;
  for (const e of state.gates) {
    if (!e.s.alive || e.s.opened || e.s.team === P.team || Math.hypot(P.pos.x - e.x, P.pos.z - e.z) > 24) continue;
    for (const s of rt.army.structs) {
      if (!s.alive || s.team !== e.s.team || !s.seg || !/塀|柵|石垣/.test(s.name || '') || state.usedWalls.has(s)) continue;
      const [ax, az, bx, bz] = s.seg, dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
      if (len2 < 25) continue;
      const f = Math.max(0.2, Math.min(0.8, ((P.pos.x - ax) * dx + (P.pos.z - az) * dz) / len2));
      const x = ax + dx * f, z = az + dz * f, d = (x - P.pos.x) ** 2 + (z - P.pos.z) ** 2;
      if (d >= distance || Math.hypot(x - e.x, z - e.z) > 20 || Math.hypot(x - e.x, z - e.z) < 5) continue;
      if (FL.ladders.some((l) => ladderAlive(l) && Math.hypot(l.x - x, l.z - z) < 6)) continue;
      distance = d; wall = s; gx = x; gz = z;
    }
  }
  if (!wall) { rt.uninteract('_siegeLadder'); state.hintWall = null; return; }
  // 長押しの途中で同じ手を登録し直さない。
  if (state.hintWall === wall && Math.hypot(gx - state.hintX, gz - state.hintZ) < 2) return;
  state.hintWall = wall; state.hintX = gx; state.hintZ = gz;
  const dx = wall.seg[2] - wall.seg[0], dz = wall.seg[3] - wall.seg[1], len = Math.hypot(dx, dz);
  let nx = -dz / len, nz = dx / len;
  if ((P.pos.x - gx) * nx + (P.pos.z - gz) * nz < 0) { nx = -nx; nz = -nz; }
  const foot = { x: gx + nx * 2, z: gz + nz * 2 };
  rt.uninteract('_siegeLadder');
  rt.addInteract('_siegeLadder', foot, 'はしごと投げ橋を掛ける', () => {
    if (!wall.alive || state.usedWalls.has(wall)) return;
    const y0 = rt.world.heightAt(foot.x, foot.z), ground = rt.world.heightAt(gx, gz);
    // 12/30 kyou6：まとめて描く塀・柵（props.js の BatchedPart）は Object3D でなく、ここで例外になって戦が落ちた（上田の通し）。その塀は束の中の一枚の箱から天端を読む（読めなければ下の決まりの高さ）
    const bounds = wall.mesh?.isObject3D ? new THREE.Box3().setFromObject(wall.mesh) : wall.mesh?.isBatchedPart ? partBounds(wall.mesh) : null;
    const y1 = Math.max(ground + 2, Math.min(ground + 8, bounds && !bounds.isEmpty() ? bounds.max.y + 0.15 : ground + 3.3));
    const landing = { x: gx - nx * 2, z: gz - nz * 2, y: rt.world.heightAt(gx - nx * 2, gz - nz * 2) };
    const l = placeLadder(rt.world, { foot, topX: gx, topZ: gz, topY: y1, landing, team: P.team, rt, autoKnock: true });
    l.autoUse = true; l.placed = false;
    // 塀の天端から内へ渡す投げ橋。登り終えた兵は landing までこの板に沿って下りる。
    if (!bridgeGeo) { bridgeGeo = new THREE.BoxGeometry(1.1, 0.12, 1); bridgeMat = new THREE.MeshLambertMaterial({ color: 0x776044 }); }
    const bridge = new THREE.Mesh(bridgeGeo, bridgeMat);
    const span = Math.hypot(landing.x - gx, landing.z - gz), dropY = y1 - landing.y;
    bridge.scale.z = Math.hypot(span, dropY);
    bridge.position.set((gx + landing.x) / 2, (y1 + landing.y) / 2 - 0.08, (gz + landing.z) / 2);
    bridge.rotation.order = 'YXZ'; bridge.rotation.set(Math.atan2(dropY, span), Math.atan2(landing.x - gx, landing.z - gz), 0);
    bridge.visible = false; bridge.userData.noFreeze = true; rt.scene.add(bridge);
    l.bridge = bridge;
    const mesh = hashigo({ x: 0, y: 0, z: 0 }, { x: 0, y: y1 - y0, z: -2 });
    mesh.position.set(foot.x, y0, foot.z); mesh.rotation.y = Math.atan2(nx, nz); mesh.rotation.x = S.reduceMotion ? 0 : -1.1; mesh.userData.noFreeze = true;
    rt.scene.add(mesh); l.mesh = mesh;
    state.ladders.push({ l, mesh, bridge, t: 0, player: P }); state.usedWalls.add(wall);
    rt.uninteract('_siegeLadder');
  }, { r: 3, hold: 1.4 });
}

// 射手の前の竹束。門を実際に攻める味方がいる間だけ寄せ、長槍はその前で戦う。
function coverGuns(rt, state) {
  for (const g of rt.army.groups) {
    if (state.covered.has(g) || g.routed || !/^(move|path|attack|assault|charge|hold)$/.test(g.order)) continue;
    let n = 0, guns = 0, x = 0, z = 0;
    for (const u of g.units) if (u.alive && !u.fleeing && !u.isPlayer && !u.climb) { n++; guns += u.type === 'gun' ? 1 : 0; x += u.pos.x; z += u.pos.z; }
    if (!n || guns < n / 2) continue;
    x /= n; z /= n;
    let gate = null, distance = 45;
    for (const e of state.gates) {
      const d = Math.hypot(e.x - x, e.z - z);
      if (e.s.team === g.team || !e.s.alive || e.s.opened || d < 7 || d >= distance || !e.attackers.size) continue;
      gate = e; distance = d;
    }
    if (!gate) continue;
    state.covered.add(g);
    // 戦固有の竹束を二重に置かない。共有の竹束は低で二つ、ほかでも四つまで。
    if ((rt.flags.tabas || []).some((tb) => tb.team === g.team && Math.hypot(tb.x - x, tb.z - z) < 12)) continue;
    if (state.covers.length >= (4)) continue;
    const h = Math.atan2(gate.x - x, gate.z - z);
    const tb = addTaba(rt, x + Math.sin(h) * 2, z + Math.cos(h) * 2, g.team, { rot: h, fixed: true });
    tb.m.userData.noFreeze = true; tb.m.castShadow = true;
    state.covers.push({ g, gate, tb }); patchGunCover(rt);
  }
}

// 筋書きが放った火だけを建物の炎へ広げる。門突破だけで城主の屋敷を燃やさない。
function castleBlaze(rt, state) {
  const C = rt.flags.castleC || rt.flags.C || rt.flags.castle;
  if (!C || !C.kuruwa || state.blazes >= (2)) return;
  const hon = C.kuruwa.honmaru || C.kuruwa.hon || C.kuruwa.shu;
  if (!hon) return;
  for (const f of rt.world.fires || []) {
    if (state.seenFires.has(f)) continue;
    state.seenFires.add(f);
    if (f.torch || f.nightOnly || f.base - rt.world.heightAt(f.x, f.z) < 1.4 || !hon.test(f.x, f.z)) continue;
    for (const s of rt.army.structs) {
      if (s.fireF || s.seg || !s.mesh || !/御殿|主殿|屋敷|天守|小屋|蔵/.test(s.name || '') || state.burnt.has(s)) continue;
      if (Math.hypot(s.x - f.x, s.z - f.z) > (s.r || 5) + 2) continue;
      state.burnt.add(s); state.blazes++;
      rt.world.addBlaze(s.x, s.z, { w: Math.min(12, (s.r || 4) * 2), h: 4, n: 2 });
      // 自分で足した炎を、次の火元として扱わない。
      for (const fire of rt.world.fires) state.seenFires.add(fire);
      return;
    }
  }
}

// 城攻めの共通：城に近づく攻め手へ、塀・櫓から矢・鉄砲・石が降る。守り手が近くにいる塀だけが撃つ。
function volley(rt, state, dt) {
  if ((state.volleyT = (state.volleyT || 0) - dt) > 0 || !state.falls) return;
  state.volleyT = 1.4 + Math.random() * 0.8;
  const A = rt.army, team = state.gates[0].s.team;
  if (!state.walls || (state.wallT = (state.wallT || 0) - 1.4) <= 0) {
    state.wallT = 12;
    state.walls = A.structs.filter((s) => s.alive && s.team === team && s.seg && /塀|柵|石垣|櫓|門/.test(s.name || '') && !/郭|曲輪/.test(s.name || ''));
  }
  const P = rt.player.u;
  let shots = 0, pOut = s27POut(rt, state);   // 12/29 K1818：旗の時は、本人へ矢玉を入れる間の決まり（siege1227.js）に入れる
  for (const s of state.walls) {
    if (shots >= 2) break;
    if (!s.alive) continue;
    const [ax, az, bx, bz] = s.seg, dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1;
    const f = Math.max(0, Math.min(1, ((P.pos.x - ax) * dx + (P.pos.z - az) * dz) / len2));
    const wx = ax + dx * f, wz = az + dz * f;
    if (Math.hypot(P.pos.x - wx, P.pos.z - wz) > 70) continue;
    let guard = null, victim = null, best = 26 * 26;
    A.forNear(wx, wz, 26, (u) => {
      if (!u.alive || u.isStruct || u.fleeing || u.invuln || u.noTarget) return;
      const ux = u.pos.x - wx, uz = u.pos.z - wz, d = ux * ux + uz * uz;
      if (u.team === team) { if (d < 64 && (!guard || u.pos.y > guard.pos.y)) guard = u; return; }
      if (d < 16 || d >= best || (pOut && u.isPlayer) || Math.random() < 0.35) return;
      // 11/20 クラウドす（kaito_now 2 本能寺：南の通りの光秀の備十八人が始まり七秒に塀の上の石と矢でまとめて倒れ、通りが空になっていた）：
      //   def.volleyHoldSafe の戦では、持ち場で待つ（hold）備は撃たない（寄せて来る組だけを撃つ）
      if (rt.def.volleyHoldSafe && u.group && u.group.order === 'hold' && !u.isPlayer) return;
      best = d; victim = u;
    });
    if (!guard || !victim) continue;
    const p = state.falls.find((q) => !q.active);
    if (!p) return;
    const near = best < 100, gun = !near && (guard.type === 'gun' || Math.random() < 0.3);
    // K432 の残り（11/20 クラウドわ）：drop を止めた後も、この塀と門の撃ち合いが十m 内の寄せ手へ石を投げ、寺の門から岩が流れて見えた（直した後の写真で t218 に石二つ）。
    //   def.siegeNoDrops の戦（塀の上に守りの無い寺など）は石を投げず、遠い相手への矢と鉄砲だけ
    if (near && (rt.def.siegeNoDrops || noTop(rt, guard, victim))) continue;
    p.active = true; p.t = 0; p.source = guard; p.arrow = !near;
    p.side = p.gun = p.wet = p.hashi = p.aimP = false; p.victim = null;   // 12/29 K1818：使い回す枠に横矢の印（鉄砲 14・水 1.5 倍・竹束の陰が効かない）が残り、ここの矢の傷が 9→21 になっていた
    if (victim.isPlayer) { p.aimP = true; s27PShot(rt, state, victim); pOut = s27POut(rt, state); }
    p.x = wx; p.z = wz; p.y = Math.max(guard.pos.y + 1.6, rt.world.heightAt(wx, wz) + 3.5);
    p.tx = victim.pos.x; p.tz = victim.pos.z; p.ty = victim.pos.y + 0.4;
    p.dur = gun ? 0.3 : near ? 0.9 : 0.6;
    p.mesh.geometry = p.arrow ? arrowGeo : rockGeo; p.mesh.material = p.arrow ? arrowMat : rockMat;
    p.mesh.visible = true; p.mesh.rotation.set(0, 0, 0);
    if (gun) { A.play('gun', guard.pos, 1.2); A.smoke(wx, p.y, wz, 0, 0, 0.5); }
    shots++;
  }
}

// 道筋の pathIdx から先のどれかの点が門の九m 内か（前の slice(pathIdx).some と同じ答え）
function pathNearGate(path, from, gx, gz) {
  for (let i = from < 0 ? Math.max(0, path.length + from) : from; i < path.length; i++) { const q = path[i]; if (Math.hypot(q[0] - gx, q[1] - gz) <= 9) return true; }
  return false;
}
// 12/12 F20：この戦で破城槌が出得るか（門がある・攻城の決まりを切っていない）。支度の見本（battle_programs.js ?f20comp）が読む
export function siegeMayRam(rt) { return !(rt.def?.dojo || rt.def?.town || rt.def?.noSiegeFeel) && !!rt.army?.structs?.some((s) => s.alive && isGate(s)); }
export function siegeFeelTick(rt, dt) {
  if (rt.over || rt.def.dojo || rt.def.town || rt.def.noSiegeFeel || !rt.player.u) return;
  const A = rt.army;
  const state = rt._siegeFeel || (rt._siegeFeel = { scanT: 0, gates: [], known: new Set(), falls: null, ladders: [], usedWalls: new Set(), warnT: -99, covers: [], covered: new Set(), seenFires: new Set(rt.world.fires || []), burnt: new Set(), blazes: 0, ramCount: 0 });
  if ((state.scanT -= dt) <= 0) {
    state.scanT = 1;
    for (const s of A.structs) if (s.alive && isGate(s) && !state.known.has(s)) {
      state.known.add(s);
      const dx = s.seg[2] - s.seg[0], dz = s.seg[3] - s.seg[1], len = Math.hypot(dx, dz) || 1;
      const x = (s.seg[0] + s.seg[2]) / 2, z = (s.seg[1] + s.seg[3]) / 2;
      let nx = s.nx ?? -dz / len, nz = s.nz ?? dx / len;
      // 向きを持たない古い門は、近い門兵のいる側を内とする。
      if (s.nx == null) {
        let nearest = 100, side = 0;
        A.forNear(x, z, 10, (u) => {
          if (!u.alive || u.isStruct || u.team !== s.team) return;
          const ux = u.pos.x - x, uz = u.pos.z - z, d = ux * ux + uz * uz, dot = ux * nx + uz * nz;
          if (d < nearest && Math.abs(dot) > 0.5) { nearest = d; side = dot; }
        });
        if (side > 0) { nx = -nx; nz = -nz; }
      }
      state.gates.push({ s, x, z, nx, nz, hp: s.hp, shake: 0, dropT: 4, broken: false, ram: null, cracks: cracks(s), attackers: new Set() });
    }
    if (state.gates.length) {
      if (!state.falls) state.falls = pool(rt);
      ladderHint(rt, state);
      coverGuns(rt, state);
      castleBlaze(rt, state);
    }
  }
  // 12/01 K738 stall_kick 係 Mac（志賀 alloc_prof TRACE=next の一位 siegeFeelTick・30コマ 477KB）：門ごと毎コマの for…of・道の slice＋some・兵の filter を番号読みに（同じ順・同じ答え）
  for (let gi = 0, GT = state.gates; gi < GT.length; gi++) { const e = GT[gi];
    const s = e.s;
    if ((!s.alive || s.opened) && !e.broken) { e.broken = true; if (e.ram) state.ramCount--; rush(rt, e); }
    if (e.ram) e.ram.tick(dt);
    if (!s.alive || s.opened) continue;
    // 打っていた隊は破れる前に覚える（破れたコマで兵の標的が外れるため）。
    if (e.dropT <= dt || !e.ram) for (let ui = 0, US = A.units; ui < US.length; ui++) { const u = US[ui]; if (u.alive && u.target === s && u.group) e.attackers.add(u.group); }
    if (s.hp < e.hp) e.shake = 0.32;
    e.hp = s.hp;
    const wear = s.hp / s.maxHp, level = wear < 0.25 ? 3 : wear < 0.5 ? 2 : wear < 0.75 ? 1 : 0;
    for (let i = 0; i < e.cracks.length; i++) e.cracks[i].visible = i % 3 < level;
    if (e.shake > 0) {
      e.shake = Math.max(0, e.shake - dt);
      const leaves = s.mesh && s.mesh.userData.leaves;
      if (leaves && !S.reduceMotion) for (let i = 0; i < leaves.length; i++) {
        leaves[i].rotation.y = (i ? -1 : 1) * (0.03 * (s.wearLv || 0) + Math.sin(e.shake * 55) * e.shake * 0.22);
      }
    }
    if (Math.hypot(e.x - rt.player.u.pos.x, e.z - rt.player.u.pos.z) > 70) continue;
    if (state.ramCount < (4) && !s._ramMesh && !e.ram && !(rt.flags && rt.flags.log)) {
      let group = null;
      A.forNear(e.x, e.z, 5, (u) => {
        if (!group && u.alive && !u.isStruct && !u.isPlayer && !u.climb && u.team !== s.team && u.target === s && u.group && !u.group.routed && u.group.count >= 3 && u.type !== 'gun' && u.type !== 'bow' && !u.mounted
          && /^(attack|assault|charge)$/.test(u.group.order)) group = u.group;
      });
      // 門を破る槌は攻め手が担いで持ってくる（十一3・kaito 11/5 BS「門を破るには大きな槌を持ってくる」）。
      //   門の外の四十五メートルの内で、門を行き先にして寄せる槍・刀の組を見つけたら、門に着く前から担がせる（門前で湧かせない）
      if (!group) for (let qi = 0, GS = A.groups; qi < GS.length; qi++) { const g = GS[qi];
        if (g.team === s.team || g.routed || g.civ || g.isPlayerSquad || (g.count ?? 0) < 4 || !/^(move|path|attack|assault|charge)$/.test(g.order)) continue;
        // 行き先（dest）か、残りの道筋（path）のどれかが門の前九メートルの内
        const toGate = (g.dest && Math.hypot(g.dest.x - e.x, g.dest.z - e.z) <= 9) ||
          (g.order === 'path' && g.path && pathNearGate(g.path, g.pathIdx || 0, e.x, e.z));
        if (!toGate) continue;
        const c = g.center?.(); if (!c) continue;
        const ox = c.x - e.x, oz = c.z - e.z, d = Math.hypot(ox, oz);
        if (d > 45 || d < 6 || ox * e.nx + oz * e.nz < 0) continue;   // 門の外（nx,nz の向き。石を落とす相手と同じ側）から寄せる組だけ
        let foot = 0; for (let ui = 0, US = g.units; ui < US.length; ui++) { const u = US[ui]; if (u.alive && !u.mounted && u.type !== 'gun' && u.type !== 'bow') foot++; }
        if (foot < 4) continue;
        group = g; break;
      }
      if (group) { state.ramCount++; e.ram = makeRam(rt, { group, gate: { struct: s, get breached() { return !s.alive || s.opened; } }, kind: '破城槌' }); }
    }
    if ((e.dropT -= dt) <= 0) { e.dropT = 6; drop(rt, state, e); }
  }
  if (state.gates.length && !rt.flags.noVolley) volley(rt, state, dt);
  // P7（K427・11/20）：塀・櫓の射手の一斉射と、塀の全周の攻め手の幟（wall_volley.js）。柵（野戦の馬防柵）は城と寺の塀に数えない
  //   破れない門（大手門の扉 hp 1e9 など）の城も入れる：門が無ければ、塀の数の多い方を守り手とする
  if ((state.p7wT = (state.p7wT || 0) - dt) <= 0) {
    state.p7wT = 12;
    const wallOf = (s) => s.alive && s.seg && /塀|石垣|櫓|門/.test(s.name || '') && !/郭|曲輪|柵/.test(s.name || '');
    let team = state.gates.length ? state.gates[0].s.team : null;
    if (team == null) { let n0 = 0, n1 = 0; for (const s of A.structs) if (wallOf(s)) { if (s.team === 0) n0++; else if (s.team === 1) n1++; } team = Math.max(n0, n1) >= 4 ? (n1 >= n0 ? 1 : 0) : null; }
    state.p7team = team;
    state.p7walls = team == null ? [] : A.structs.filter((s) => wallOf(s) && s.team === team);
  }
  if (state.p7walls && state.p7walls.length) {
    const team = state.p7team;
    wallVolleyTick(rt, dt, state.p7walls);
    if (!state.p7ring && !rt.def.noWallFlagRing && state.p7walls.length >= 6) {
      state.p7ring = true;
      const foe = A.groups.find((g) => g.team !== team && !g.civ && g.faction && g.count);
      if (foe) wallFlagRing(rt, state.p7walls, foe.faction, [...state.gates, ...state.p7walls.filter((s) => /門/.test(s.name || '')).map((s) => ({ x: (s.seg[0] + s.seg[2]) / 2, z: (s.seg[1] + s.seg[3]) / 2 }))]);
    }
  }
  // K499 12/09 kaito2 毎時二：柵の砦（賤ヶ岳）など塀の無い所に戦が据えた撃ち手（wallShooters の until・follow 付き）も、構え→放ちの号令と役目の後の片付けを回す
  //   （塀が無いと号令が一度も出ず、p7 の弓は番えないまま・段が過ぎても撃ち手が残っていた。_szg_fortshot.mjs で段2.3 の弓0本）
  else if (rt._p7Until && rt._p7Until.length) wallVolleyTick(rt, dt, []);
  // K826（12/07 kaito「城攻めは鉄砲と矢が敵味方で無数に撃ち合う。今は敵から鉄砲が来ない」）：城方の塀・曲輪の縄の裏に本物の鉄砲衆を据える（wall_volley.js ④）
  autoWallGuns(rt, dt, state.p7team ?? null, state.gates);
  for (let ci = 0, CV = state.covers; ci < CV.length; ci++) { const c = CV[ci];
    if (c.g.routed || !c.g.count || !c.gate.s.alive || c.gate.s.opened || !/^(move|path|attack|assault|charge)$/.test(c.g.order)) continue;
    let n = 0, x = 0, z = 0, lead = 0;
    const CU = c.g.units;
    for (let ui = 0; ui < CU.length; ui++) { const u = CU[ui]; if (u.alive && !u.fleeing && !u.climb) { n++; x += u.pos.x; z += u.pos.z; } }
    if (!n) continue;
    x /= n; z /= n;
    const h = Math.atan2(c.gate.x - x, c.gate.z - z), nx = Math.sin(h), nz = Math.cos(h);
    for (let ui = 0; ui < CU.length; ui++) { const u = CU[ui]; if (u.alive && !u.fleeing && !u.climb) lead = Math.max(lead, (u.pos.x - x) * nx + (u.pos.z - z) * nz); }
    const k = Math.min(1, dt * 2);
    c.tb.x += (x + nx * (Math.min(6, lead) + 1.2) - c.tb.x) * k;
    c.tb.z += (z + nz * (Math.min(6, lead) + 1.2) - c.tb.z) * k;
    c.tb.rot = h; placeTaba(rt, c.tb);
  }
  for (let li = 0, LD = state.ladders; li < LD.length; li++) { const q = LD[li]; if (!(q.t < 1)) continue;
    q.t = Math.min(1, q.t + dt);
    q.mesh.rotation.x = S.reduceMotion ? 0 : -(1 - q.t) * 1.1;
    if (q.t === 1) { q.l.placed = true; q.bridge.visible = true; if (q.player.alive && Math.hypot(q.player.pos.x - q.l.x, q.player.pos.z - q.l.z) < 3) startClimb(q.player, q.l); }
  }
  if (siege1227Tick(rt, dt, state, launch) && !state.falls) state.falls = pool(rt);
  if (!state.falls) return;
  for (let fi = 0, FL = state.falls; fi < FL.length; fi++) { const p = FL[fi];
    if (!p.active) continue;
    p.t += dt;
    const f = Math.min(1, p.t / p.dur), fall = f * f;
    p.mesh.position.set(p.x + (p.tx - p.x) * f, p.y + (p.ty - p.y) * fall, p.z + (p.tz - p.z) * f);
    if (!p.arrow) p.mesh.rotation.x += dt * 5;
    if (f < 1) continue;
    p.active = false; p.mesh.visible = false;
    if (p.victim) { const hs = p.hashi; siege1227Land(rt, p); if (!hs) A.play('knock', p.mesh.position, 0.7); continue; }
    A.forNear(p.tx, p.tz, p.arrow ? 0.65 : 1.1, (u) => {
      if (!u.alive || u.isStruct || u.team === p.source.team || u.invuln || Math.abs(u.pos.y - p.ty) > 1.8) return;
      if (u.isPlayer && p.arrow && !p.aimP) { if (s27POut(rt, state)) return; s27PShot(rt, state, u); }   // 12/29 K1818：味方を狙った矢の流れ弾も、本人へは同じ間に入れる（旗の時だけ）
      const covered = !p.side && (u.tatake || (u.isPlayer && rt.flags.carry) || inCoverOf(rt, u.pos.x, u.pos.z, u.team));
      // 11/18 クラウド（鳶ヶ巣山）：組の受け（defMult）は斬り合いだけに効き、門の上の石と矢では割られず、守兵十人が木戸へ寄る槍組四十人を十秒で倒していた
      // 11/28 クラウド一宮：落とす者の組の倍（dmgMult・本人へは dmgMultPlayer）も掛ける。弱めた守り（一宮の取り返しの 0.05）の石が素の 18 で本人に入っていた。強める方には掛けない（ほかの戦の重さを変えない）
      const sg = p.source && p.source.group, sm = sg ? Math.min(1, (u.isPlayer && sg.dmgMultPlayer != null ? sg.dmgMultPlayer : sg.dmgMult) ?? 1) : 1;
      // 12/11 クラウドさ：戦が組に g.dropGuard（数）を立てた時だけ、門の上の石と矢の傷をさらに割る（高遠の②で竹束の後ろから寄せる大手の三組・既定は無し）
      A.damage(u, (p.arrow ? (p.gun ? 14 : 9) : 18) * (p.wet ? 1.5 : 1) * sm * (covered ? 0.3 : 1) / ((u.group && u.group.defMult) || 1) / ((u.group && u.group.dropGuard) || 1), p.source, { kind: p.arrow ? 'arrow' : 'slam' });
    });
    if (!p.arrow) A.play('knock', p.mesh.position, 0.7);
  }
}
