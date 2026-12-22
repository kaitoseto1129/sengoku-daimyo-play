// ======================================================================
// 関ヶ原 石田隊の大筒（kaito 12/09「石田隊は大砲を放つ」・renraku 12/09 夜の関ヶ原の頼み）
//   出所：関原軍記大成・docs/books/sekigahara_neta.md（石田の陣は笹尾山の前に大筒を据え、寄せる黒田・細川の手へ撃ちかけた）。
//   笹尾山の中腹（本陣と麓の柵の間）に大筒を三門据え、開戦（②）から島津の退き口（⑪）の前まで、
//   東軍の一番近い備へ一門ずつ間を置いて撃つ：筒先の火と白い煙の幕・黒い玉が弧を描いて飛び・落ちた所で土が跳ねる。
//   字の説明は出さない。玉は兵を討たない（見せるだけ。戦の釣り合いは変えない）。?k06ozutsu=0 で前（据えず撃たない）。
// 入れ方：b_k06_sekigahara.js の陣立ての後に setup(rt, 置き場, 向き)、update で tick(rt, dt)。
// ======================================================================
import * as THREE from 'three';
const OFF = typeof location !== 'undefined' && /[?&]k06ozutsu=0(&|$)/.test(location.search);
const RANGE = 340;      // この内の東軍の備へ撃つ
const MIN_R = 30;
const FLY = 1.5;        // 玉の飛ぶ秒
const DIRT_N = 10;

let PARTS = null;
function parts() {
  if (PARTS) return PARTS;
  PARTS = {
    barrel: new THREE.CylinderGeometry(0.16, 0.22, 2.1, 10, 1),
    ring: new THREE.CylinderGeometry(0.24, 0.24, 0.12, 10, 1),
    box: new THREE.BoxGeometry(1, 1, 1),
    wheel: new THREE.CylinderGeometry(0.42, 0.42, 0.12, 12, 1),
    ball: new THREE.SphereGeometry(0.2, 8, 6),
    bronze: new THREE.MeshStandardMaterial({ color: 0x3a3226, roughness: 0.55, metalness: 0.6 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 0.9 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x1c1b1a, roughness: 0.5, metalness: 0.4 }),
    dirt: new THREE.MeshStandardMaterial({ color: 0x4b3a29, roughness: 1 }),
    flash: new THREE.MeshBasicMaterial({ color: 0xffc15a, transparent: true, opacity: 0.9, depthWrite: false }),
  };
  return PARTS;
}

// 木の台に据えた大筒一門（筒の先が +z。向きは群ごと回す）
function makeGun() {
  const P = parts(), g = new THREE.Group();
  const bed = new THREE.Mesh(P.box, P.wood); bed.scale.set(0.9, 0.35, 2.0); bed.position.y = 0.45; g.add(bed);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(P.wheel, P.wood); w.rotation.z = Math.PI / 2; w.position.set(s * 0.55, 0.42, -0.35); g.add(w);
  }
  const b = new THREE.Mesh(P.barrel, P.bronze); b.rotation.x = Math.PI / 2 - 0.12; b.position.set(0, 0.85, 0.25); g.add(b);
  for (const z of [-0.55, 0.3, 1.05]) {
    const r = new THREE.Mesh(P.ring, P.bronze); r.rotation.x = b.rotation.x; r.position.set(0, 0.85 + (z - 0.25) * 0.12, z); g.add(r);
  }
  const f = new THREE.Mesh(P.ball, P.flash); f.scale.setScalar(3.2); f.position.set(0, 1.0, 1.55); f.visible = false; g.add(f);
  g.userData.flash = f;
  return g;
}

const alive = (g) => g && !g.routed && g.count > 0;

export function setup(rt, at, face) {
  if (OFF || !at) return;
  const F = rt.flags;
  if (F.ozutsu) return;
  const P = parts();
  const guns = [];
  const sx = Math.cos(face), sz = -Math.sin(face);   // 向きに直角（横並び）
  for (let i = -1; i <= 1; i++) {
    const x = at.x + sx * i * 4.5, z = at.z + sz * i * 4.5;
    const m = makeGun();
    m.position.set(x, rt.world.heightAt(x, z), z);
    m.rotation.y = face;
    rt.scene.add(m);
    guns.push({ m, x, z, fl: -9 });
  }
  const ball = new THREE.Mesh(P.ball, P.iron); ball.visible = false; rt.scene.add(ball);
  const dirt = [];
  for (let i = 0; i < DIRT_N; i++) {
    const m = new THREE.Mesh(P.box, P.dirt); m.visible = false; rt.scene.add(m);
    dirt.push({ m, t: 9, v: new THREE.Vector3() });
  }
  F.ozutsu = { guns, ball, dirt, face, next: 0, k: 0, fly: null };
}

// 撃つ先：東軍（本人の側）の備のうち、筒の前（向きの ±60°）で一番近い物
function pickAim(rt, S) {
  const me = rt.player?.u; if (!me) return null;
  const o = S.guns[1];
  let best = null, bd = RANGE;
  for (const g of rt.army.groups) {
    if (g.team !== me.team || !alive(g)) continue;
    const c = g.center(), dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz);
    if (d < MIN_R || d >= bd) continue;
    const a = Math.atan2(dx, dz) - S.face, ca = Math.cos(a);
    if (ca < 0.5) continue;
    bd = d; best = { x: c.x, z: c.z };
  }
  return best;
}

function fire(rt, S, aim) {
  const G = S.guns[S.k % S.guns.length]; S.k++;
  const sf = Math.sin(S.face), cf = Math.cos(S.face);
  const mx = G.x + sf * 1.6, mz = G.z + cf * 1.6, my = rt.world.heightAt(G.x, G.z) + 1.0;
  G.fl = rt.t; G.m.userData.flash.visible = true;
  try { for (let i = 0; i < 3; i++) rt.army.smoke(mx + sf * i * 0.8, my, mz + cf * i * 0.8, sf, cf, 1.4); } catch (e) { /* 煙が無くても続く */ }
  try { rt.army.play('volley', { x: G.x, z: G.z }, 1.6); } catch (e) { /* 音が無くても続く */ }
  // 少し散らして落とす（備の真ん中に必ず落ちない）
  const j = Math.sin(rt.t * 7.13) * 6, k = Math.cos(rt.t * 5.31) * 6;
  const tx = aim.x + j, tz = aim.z + k;
  S.fly = { t0: rt.t, a: new THREE.Vector3(mx, my, mz), b: new THREE.Vector3(tx, rt.world.heightAt(tx, tz), tz), arc: 4 + Math.hypot(tx - mx, tz - mz) * 0.05 };
}

function land(rt, S, at) {
  try { rt.army.play('thud', { x: at.x, z: at.z }, 1.4); } catch (e) { /* 同上 */ }
  try { rt.army.smoke(at.x, at.y + 0.6, at.z, 0, 0, 1.0); } catch (e) { /* 同上 */ }
  for (let i = 0; i < S.dirt.length; i++) {
    const d = S.dirt[i], s = Math.sin(i * 12.9898 + rt.t) * 0.5 + 0.5, a = i / S.dirt.length * Math.PI * 2;
    d.t = 0;
    d.m.scale.set(0.15 + s * 0.2, 0.12 + s * 0.15, 0.15 + s * 0.2);
    d.m.position.set(at.x, at.y + 0.2, at.z);
    d.m.rotation.set(s * 3, i, s * 2);
    d.v.set(Math.sin(a) * (1.5 + s * 2.5), 4 + s * 4, Math.cos(a) * (1.5 + s * 2.5));
    d.m.visible = true;
  }
}

export function tick(rt, dt) {
  const S = rt.flags.ozutsu;
  if (!S) return;
  const F = rt.flags;
  for (const G of S.guns) if (G.m.userData.flash.visible && rt.t - G.fl > 0.12) G.m.userData.flash.visible = false;
  // 玉
  if (S.fly) {
    const k = (rt.t - S.fly.t0) / FLY;
    if (k >= 1) { S.ball.visible = false; land(rt, S, S.fly.b); S.fly = null; }
    else { S.ball.visible = true; S.ball.position.lerpVectors(S.fly.a, S.fly.b, k); S.ball.position.y += Math.sin(k * Math.PI) * S.fly.arc; }
  }
  // 土の跳ね
  for (const d of S.dirt) {
    if (d.t > 2) continue;
    d.t += dt;
    if (d.t > 2) { d.m.visible = false; continue; }
    d.v.y -= 9.8 * dt;
    d.m.position.addScaledVector(d.v, dt);
    const h = rt.world.heightAt(d.m.position.x, d.m.position.z);
    if (d.m.position.y < h) { d.m.position.y = h; d.v.set(0, 0, 0); }
  }
  // 撃つのは開戦（②）から島津の退き口（⑪）の前まで。三成が笹尾山を落ちたら止む
  const st = F.step ?? 0, mu = F.mitsuU;
  if (st < 2 || st >= 11 || F.ending || rt.over || !mu || !mu.alive || mu.gone) return;
  if (rt.t < S.next) return;
  const aim = pickAim(rt, S);
  S.next = rt.t + (aim ? 9 + (S.k % 3) * 2.5 : 3);
  if (aim && !S.fly) fire(rt, S, aim);
}
