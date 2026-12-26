// ======================================================================
// 第二次木津川口：本人が自分で狙って撃つ大筒（kaito 12/26「自分で大砲を撃った感じが全く分からない」）
//   ①大筒の近くに寄ると、筒の上に大筒の絵の印が出る（字でなく絵）。
//   ②撃つ釦を押すと狙いに入る：海に狙いの輪と、筒先から輪までの弾の通り道（点の弧）が出る。動かす操作（指・WASD）で輪を動かす。
//   ③もう一度押すと撃つ：弾は弧を描いて狙った所へ飛ぶ。落ちた所に船があれば命中（燃えて傾き沈む）。
//     外れた・船が動いて届かなかった時は、その海に水柱が立つ。
//   ④近くにいる間はいつでも撃てる（玉込めの間だけ待つ）。撃てば筒が跳ね、煙・音・視点の揺れが出る。
//   ?try=1 か ?kzaim=1 で入る（?kzaim=0 で前の自動の狙い）。形と材質は戦の始めに一度だけ作って使い回す。
// ======================================================================
import * as THREE from 'three';

const Q = globalThis.location?.search || '';
export const KZ_AIM = !/[?&]kzaim=0(&|$)/.test(Q) && /[?&](try|kzaim)=1(&|$)/.test(Q);

const DOTS = 18;            // 弧の点の数
const NEAR_ICON = 10;       // 印を出す近さ（m）
const MIN_D = 12, MAX_D = 85;   // 狙える遠さ（筒から）
const AIM_SPEED = 26;       // 輪の動く速さ（m/秒）
const RELOAD = 6;           // 狙って撃つ時の玉込め（秒）

function iconTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(20,16,12,0.72)'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
  g.lineWidth = 6; g.strokeStyle = '#f2d48a'; g.stroke();
  // 筒（斜めの太い筒）と車輪
  g.save(); g.translate(60, 70); g.rotate(-0.42);
  g.fillStyle = '#f2d48a'; g.fillRect(-34, -11, 66, 22);
  g.fillRect(28, -15, 10, 30);
  g.restore();
  g.beginPath(); g.arc(50, 88, 14, 0, Math.PI * 2); g.fillStyle = '#f2d48a'; g.fill();
  g.beginPath(); g.arc(50, 88, 5, 0, Math.PI * 2); g.fillStyle = '#2a221a'; g.fill();
  // 筒先の火
  g.beginPath(); g.arc(98, 40, 9, 0, Math.PI * 2); g.fillStyle = '#ff8a2a'; g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function aimInit(rt, guns) {
  const F = rt.flags;
  if (!KZ_AIM || F.kzAimFx) return;
  const iconMat = new THREE.SpriteMaterial({ map: iconTexture(), depthTest: false, transparent: true });
  const icons = guns.map(() => { const s = new THREE.Sprite(iconMat.clone()); s.scale.set(0.9, 0.9, 1); s.renderOrder = 20; s.visible = false; rt.scene.add(s); return s; });
  // 狙いの輪：携帯でも見える太さの平たい輪（塗りは外の縁だけ）
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.3, 3.1, 40), new THREE.MeshBasicMaterial({ color: 0xff6a2a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.renderOrder = 19; ring.visible = false;
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), ring.material);
  ring.add(dot);   // 輪の真ん中の点（輪と同じ向き）
  rt.scene.add(ring);
  // 弾の通り道：点を並べた弧（一つの InstancedMesh）
  const arc = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9, depthWrite: false }), DOTS);
  arc.renderOrder = 19; arc.visible = false; arc.frustumCulled = false; rt.scene.add(arc);
  F.kzAimFx = { icons, ring, arc, mtx: new THREE.Matrix4(), v: new THREE.Vector3() };
  F.kzAim = null;    // { i, x, z, t0, idle }
}

// 弧の上の点（k=0 筒先 → k=1 狙い）。高さは遠いほど高く
export function arcPoint(out, a, b, k) {
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  out.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * (1.5 + d * 0.16), a.z + (b.z - a.z) * k);
  return out;
}
export const flightTime = (d) => 0.7 + d / 70;

function clampAim(A, c) {
  // 西の海だけ・筒から MIN_D〜MAX_D
  let dx = A.x - c.x, dz = A.z - c.z;
  if (dx > -MIN_D * 0.6) dx = -MIN_D * 0.6;
  let d = Math.hypot(dx, dz);
  if (d < MIN_D) { dx *= MIN_D / d; dz *= MIN_D / d; d = MIN_D; }
  if (d > MAX_D) { dx *= MAX_D / d; dz *= MAX_D / d; }
  A.x = c.x + dx; A.z = c.z + dz;
}

// 狙いの間は、動かす操作を輪へ回す（player.js が呼ぶ）。足は止める
export function aimHold(rt, ix, iz, dt) {
  const F = rt.flags, A = F.kzAim;
  if (!KZ_AIM || !A) return false;
  const p = rt.player, yaw = p.yaw || 0;
  const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
  A.x += (fx * iz + rx * ix) * AIM_SPEED * dt;
  A.z += (fz * iz + rz * ix) * AIM_SPEED * dt;
  clampAim(A, F.guns[A.i]);
  A.idle = 0;
  return true;
}

// 撃つ釦：狙いの外なら狙いに入り、狙いの中なら撃つ。返す値＝撃った時 true
export function aimPress(rt, i, startAt, shoot) {
  const F = rt.flags, c = F.guns[i];
  if (!F.kzAim || F.kzAim.i !== i) {
    const t = startAt;   // 寄る船の行き先を先読みした所（無ければ筒の西四十m）
    F.kzAim = { i, x: t ? t.x : c.x - 40, z: t ? t.z : c.z, t0: rt.t, idle: 0 };
    clampAim(F.kzAim, c);
    rt.player.yaw = Math.atan2(F.kzAim.x - c.x, F.kzAim.z - c.z);   // 視点を筒先の向きへ
    return false;
  }
  if (rt.t < c.cd) { rt.bark('玉込め中'); return false; }
  const A = F.kzAim;
  shoot({ x: A.x, z: A.z });
  F.kzAim = null;
  return true;
}

// 毎コマ：印・輪・弧を置き、離れたら狙いを解く
export function aimTick(rt, dt, canFire, deckY) {
  const F = rt.flags, X = F.kzAimFx;
  if (!X) return;
  const p = rt.player?.u?.pos, on = !!p && canFire;
  for (let i = 0; i < F.guns.length; i++) {
    const c = F.guns[i], s = X.icons[i];
    const near = on && Math.hypot(p.x - c.x, p.z - c.z) < NEAR_ICON;
    s.visible = near && !(F.kzAim && F.kzAim.i === i);
    if (s.visible) {
      s.position.set(c.x - 0.6, deckY + 1.9 + Math.sin(rt.t * 3) * 0.08, c.z);
      s.material.opacity = rt.t < c.cd ? 0.45 : 1;
    }
  }
  const A = F.kzAim;
  if (A) {
    const c = F.guns[A.i];
    A.idle += dt;
    if (!on || Math.hypot(p.x - c.x, p.z - c.z) > 5 || A.idle > 15) F.kzAim = null;
  }
  const show = !!F.kzAim;
  X.ring.visible = X.arc.visible = show;
  if (!show) return;
  const c = F.guns[A.i];
  X.ring.position.set(A.x, 0.35, A.z);
  const ready = rt.t >= c.cd;
  X.ring.material.color.setHex(ready ? 0xff6a2a : 0x9a8f80);
  X.ring.scale.setScalar(1 + Math.sin(rt.t * 5) * 0.06);
  const a = { x: c.x - 1.4, y: deckY + 1.0, z: c.z }, b = { x: A.x, y: 0.4, z: A.z };
  for (let k = 0; k < DOTS; k++) {
    const t = (k + 1) / (DOTS + 1);
    arcPoint(X.v, a, b, t);
    X.mtx.makeScale(0.45 + t * 0.9, 0.45 + t * 0.9, 0.45 + t * 0.9).setPosition(X.v.x, X.v.y, X.v.z);   // 手前（筒先）の点は小さく・先ほど大きく＝画面で同じくらいの太さ
    X.arc.setMatrixAt(k, X.mtx);
  }
  X.arc.instanceMatrix.needsUpdate = true;
}

export const AIM_RELOAD = RELOAD;

// 落ちた所に船があるか（落ちた時の船の位置で見る。動いて逃げた船には当たらない）
export function boatAt(boats, x, z) {
  let best = null, bd = 1e9;
  for (const b of boats) {
    if (!b.alive || b.damageStage || b.passed) continue;
    const r = b.big ? 8 : b.supply ? 6 : 4;
    const d = Math.hypot(b.x - x, b.z - z);
    if (d < r && d < bd) { best = b; bd = d; }
  }
  return best;
}

// 12/26 司令塔（kaito の動画の見直し）：船が沈んだら、乗っていた兵の数を敵の数から引き、水に落ちた兵が少し泳いで沈む所を見せる。
//   乗り手の数＝小早 十四・兵糧船 二十・関船（大将船）三十（舟に乗ったままの本物の兵と、まだ乗り込みに出ていない控え b.remaining の多い方）。
//   泳ぐのは舟に乗っていた本物の兵のうち五人まで（形は戦の兵そのもの・新しく作らない）。残りと泳ぎ終えた者は水の下で外す（討ち取りには数えない）。
const SWIM_MAX = 5, SWIM_T = 5.5, SINK_T = 2.5;
export function sinkCrew(rt, b, spawn) {
  const F = rt.flags;
  if (!KZ_AIM || b.kzCrewSunk) return;
  b.kzCrewSunk = true;
  const base = b.big ? 30 : b.supply ? 20 : 14;
  const aboard = [];
  for (const u of b.group?.units || []) if (u.alive && !u.gone && !u.isStruct && u.shipBoat === b) aboard.push(u);
  const men = Math.max(base, aboard.length + (b.remaining || 0));
  // 舟に乗ったままの本物の兵が少ない時（沖の舟の漕ぎ手は形だけ）は、漕ぎ手の形を三人減らし、同じ数の本物の毛利の兵を舷から落とす
  if (aboard.length < 5 && spawn) {
    const crew = b.m?.userData?.crew, n = Math.min(5, crew ? crew.count : 5);
    if (crew) crew.count = Math.max(0, crew.count - n);
    try { for (const u of spawn(rt, n, b.x, b.z)) { u.shipBoat = b; u.pos.set(b.x + (Math.random() - 0.5) * 2, 0.9, b.z + (Math.random() - 0.5) * 4); aboard.push(u); } } catch (e) { /* 出せなくても数は引く */ }
  }
  F.kzSunkMen = (F.kzSunkMen || 0) + men;
  b.remaining = 0; if (b.group) b.group.reserveCount = 0;
  const S = F.kzSwim || (F.kzSwim = []);
  aboard.forEach((u, k) => {
    if (k >= SWIM_MAX) { drown(rt, u); return; }
    // 舟の舷から外へ跳んで落ちる。向きは舟の中心から外へ・少しずつ散らす
    const a = Math.atan2(u.pos.x - b.x, u.pos.z - b.z) + (k - 1.5) * 0.9;
    u.shipBoat = null; u.shipPost = null; u.perch = null; u.target = null; u.atk = null; u.swing = null; u.noTarget = true; u.invuln = true; u.kzSwimming = true;
    S.push({ u, t0: rt.t + k * 0.25, x: b.x + Math.sin(a) * 3.2, z: b.z + Math.cos(a) * 3.2, vx: Math.sin(a) * 0.55, vz: Math.cos(a) * 0.55, y0: u.pos.y });
  });
  F.kzSwimN = (F.kzSwimN || 0) + Math.min(SWIM_MAX, aboard.length);
  if (F.kzWatch) F.kzWatch.until = Math.max(F.kzWatch.until, rt.t + SWIM_T + SINK_T + 0.5);   // 落ちた兵が泳いで沈むまで同じ構図で見せる
}
function drown(rt, u) {
  const A = rt.army, was = A._despawnNow; A._despawnNow = true;
  try { A.despawn(u); } catch (e) { /* 外せなくても戦は進む */ } finally { A._despawnNow = was; }
}
// 毎コマ（兵の動きの後）：泳ぐ兵を水面に置き、少し泳がせてから沈め、沈み切ったら外す
export function swimTick(rt) {
  const S = rt.flags.kzSwim; if (!S || !S.length) return;
  for (let i = S.length - 1; i >= 0; i--) {
    const s = S[i], u = s.u, age = rt.t - s.t0;
    if (!u.alive || u.gone) { rt.flags.kzSwimLost = (rt.flags.kzSwimLost || 0) + 1; S.splice(i, 1); continue; }
    if (age < 0) continue;
    const fall = Math.min(1, age / 0.5);   // 半秒で舷から水面へ落ちる
    const swim = Math.max(0, Math.min(age, SWIM_T) - 0.5);
    u.pos.x = s.x + s.vx * swim; u.pos.z = s.z + s.vz * swim;
    const surf = -0.75 + Math.sin(age * 4 + i) * 0.06 - (age > SWIM_T ? (age - SWIM_T) * 0.7 : 0);
    u.pos.y = s.y0 + (surf - s.y0) * fall;
    u.target = null; u.atk = null; u.swing = null; u.moving = 1;
    if (u.mesh) { u.mesh.position.copy(u.pos); u.mesh.rotation.order = 'YXZ'; u.mesh.rotation.x = -0.6 * fall; u.mesh.rotation.y = Math.atan2(s.vx, s.vz); }
    if (age > SWIM_T + SINK_T) { if (u.mesh) u.mesh.rotation.x = 0; drown(rt, u); S.splice(i, 1); }
  }
}
