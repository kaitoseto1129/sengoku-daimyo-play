// 戦の後の余韻（kaito 11/1）：勝った後、少しの間、静かになった戦場を歩ける。
// 倒れた兵・倒れた旗はそのまま残し、遠くに煙を立て、太鼓と鬨を止めて烏と風だけにする。
// 兵の判断と攻撃は止め（units.js の aftermath）、遠い兵は描かない（重くしない）。
// 字は出さない。右の丸い印（▶）か Enter で戦の後の画面へ。何もしなくても六秒で進む。
import * as THREE from 'three';
import { setCrowd, setScene, afterBattle } from './audio.js';
import { groundAt } from './floors.js';
import { fallenHorses } from './gap_scene.js';
import { F92SHINU } from './f92.js';

// 11/11 要件46 の続き（クラウドへ）：負傷兵・仲間を探す兵・戻る配下・捨てられた槍と折れた旗。形と材質は使い回す。
let _deb = null;
function debrisParts() {
  if (_deb) return _deb;
  _deb = {
    pole: new THREE.CylinderGeometry(0.022, 0.026, 1.3, 5),
    shaft: new THREE.CylinderGeometry(0.018, 0.02, 3.0, 5),
    tip: new THREE.ConeGeometry(0.03, 0.22, 4),
    tube: new THREE.CylinderGeometry(0.035, 0.035, 0.3, 6),
    cloth: new THREE.PlaneGeometry(0.42, 0.66),
    wood: new THREE.MeshStandardMaterial({ color: 0x3b2c1e, roughness: 0.9 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x8a8c8e, roughness: 0.45, metalness: 0.6 }),
    bamboo: new THREE.MeshStandardMaterial({ color: 0x7d7a3e, roughness: 0.7 }),
    rag: new THREE.MeshStandardMaterial({ color: 0xbdb39c, roughness: 1, side: THREE.DoubleSide }),
    ragDark: new THREE.MeshStandardMaterial({ color: 0x2c2722, roughness: 1, side: THREE.DoubleSide }),
  };
  return _deb;
}
function dropDebris(rt, u, i) {
  const D = debrisParts(), g = new THREE.Group();
  const yaw = (u.id * 2.399) % (Math.PI * 2), ox = Math.sin(yaw) * 0.9, oz = Math.cos(yaw) * 0.9;
  const x = u.pos.x + ox, z = u.pos.z + oz;
  if (i % 2 === 0) {
    // 折れた指物：短い竿と、泥に落ちた布
    const p = new THREE.Mesh(D.pole, D.wood); p.rotation.z = Math.PI / 2; p.position.y = 0.03; g.add(p);
    const c = new THREE.Mesh(D.cloth, (u.id % 3) ? D.rag : D.ragDark); c.rotation.x = -Math.PI / 2 + 0.06; c.rotation.z = 0.4; c.position.set(0.75, 0.025, 0.12); g.add(c);
  } else {
    // 捨てられた槍
    const s = new THREE.Mesh(D.shaft, D.wood); s.rotation.z = Math.PI / 2; s.position.y = 0.03; g.add(s);
    const t = new THREE.Mesh(D.tip, D.iron); t.rotation.z = -Math.PI / 2; t.position.set(1.6, 0.03, 0); g.add(t);
  }
  g.position.set(x, groundAt(rt.world, x, z, u.pos.y), z);
  g.rotation.y = yaw + 1.1;
  rt.scene.add(g);
  return g;
}

const LIMIT = 30, FAR = 70;   // 11/11 要件46：戦後は最低30秒（右下の印で飛ばせる）
// 余韻は六秒（kaito 11/2 P「戦が終わった後の、何もできない待ちの画面が長すぎる。すぐ結果へ」。前は四十五秒）

// 退き口（追い討ち）を閉じる時に呼ぶ。勝った戦だけ余韻へ入り、入ったら true。
export function aftermathStart(rt) {
  if (rt.aftermath || rt.tracker.main !== true || rt.result?.down || rt.def.dojo || rt.def.town || rt.def.noAftermath || !rt.player?.u.alive) return false;
  rt.aftermath = rt.army.aftermath = true;
  rt.withdrawal = null;
  rt.endT = LIMIT;
  rt.aftermathSound = { aftermath: true, heat: 0, calm: true, rain: false, hurt: false, march: 0,
    night: rt.world.timeKey === 'dusk' || rt.world.timeKey === 'night', flap: 0, pant: 0.45 };
  const P = rt.player;
  P.lock = null; P.inCombatT = 0; P.cine = null;
  for (const u of rt.army.units) if (u.alive) {
    u.target = null; u.atk = null; u.swing = null; u.reload = null;
    u.moving = 0; u.charging = false; u.cheer = 0;
    if (!u.isPlayer && !u.mounted && !u.fleeing && (u.type === 'ashigaru' || u.type === 'samurai') && ((u.id | 0) % 3 !== 0)) u._crouch = true;   // 座り込む・膝をつく兵（三人に二人）
    u.hit = null; u.stagger = 0; u.recoil = 0; u.strikeT = 0; u.sweepT = 0;
  }
  aftermathRoles(rt);
  // 戦ごとの余韻の足し（山崎の雨上がりと陣の跡＝t01_yamazaki/after_quiet.js）
  try { rt.def.onAftermath?.(rt); } catch (e) { /* 足し無しで進む */ }
  // 飛んでいる矢は外す（刺さった矢は残す）。
  for (let i = rt.army.arrows.length - 1; i >= 0; i--) {
    const a = rt.army.arrows[i];
    if (!a.stuck) { (a.parent || rt.scene).remove(a.mesh); rt.army.arrows.splice(i, 1); }
  }
  // 遠い兵は描かない。倒れた者（alive でない）は残す。
  const p = P.u.pos;
  rt._afterHidden = [];
  for (const u of rt.army.units) {
    if (!u.alive || u.isPlayer || !u.mesh || !u.mesh.visible) continue;
    if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > FAR) { u.mesh.visible = false; rt._afterHidden.push(u); }
  }
  // 立ち上る煙：敵の来た方の遠くに二、三本（既存の煙の柱を使い回す）。
  if (rt.world.addSmokeColumn) {
    const foe = rt.army.units.find((u) => !u.alive && u.team !== 0) || null;
    const ax = foe ? foe.pos.x - p.x : 0, az = foe ? foe.pos.z - p.z : 1, l = Math.hypot(ax, az) || 1;
    for (let i = 0; i < 3; i++) {
      const a = Math.atan2(ax / l, az / l) + (i - 1) * 0.5, d = 55 + i * 18;
      const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
      rt.world.addSmokeColumn(x, rt.world.heightAt(x, z), z, { size: 0.8 + i * 0.25, black: i === 1 });
    }
  }
  afterBattle(true, null);
  setCrowd(0.04);
  setScene({ approach: 0 });
  // 戦の後の画面へ進む丸い印
  const b = document.createElement('button');
  b.type = 'button'; b.id = 'aftermath-next'; b.textContent = '▶';
  b.setAttribute('aria-label', '戦の後の画面へ');
  b.style.cssText = 'position:fixed;right:calc(20px + env(safe-area-inset-right,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:22;width:56px;height:56px;border-radius:50%;border:2px solid rgba(var(--iro-washi-c,240,232,214),.85);background:rgba(var(--iro-sumi-0-c,12,10,8),.55);color:var(--iro-washi,#f0e8d6);font-size:22px;opacity:0;transition:opacity 1.5s';
  b.onclick = (e) => { e.stopPropagation(); rt.endT = Math.min(rt.endT, 0.01); };
  document.body.appendChild(b);
  rt._afterBtn = b;
  setTimeout(() => { if (rt._afterBtn) rt._afterBtn.style.opacity = '1'; }, 3000);
  return true;
}

// 負傷兵（深手の者は片膝で柄にすがる＝army_anim の woundRest）・倒れた仲間を探して歩み寄り膝をつく兵・
// 生き残った配下が主人公のもとへ戻る・討たれた者のそばの捨てられた槍と折れた指物。字は出さない。
function aftermathRoles(rt) {
  const P = rt.player.u, p = P.pos, team = P.team;
  const near = (u, r) => Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < r;
  const dead = rt.army.units.filter((u) => !u.alive && u.mesh && !u.mounted && near(u, 40))
    .sort((a, b) => Math.hypot(a.pos.x - p.x, a.pos.z - p.z) - Math.hypot(b.pos.x - p.x, b.pos.z - p.z));
  rt._afterDebris = dead.slice(0, 8).map((u, i) => dropDebris(rt, u, i));
  // 11/11 P0-11 の残り：主を落とされた所の二頭まで、伏せた馬を残す（形は一つの InstancedMesh）
  const fell = dead.filter((u) => u.death?.kind === 'unhorse').slice(0, 2)
    .map((u) => { const a = (u.id * 1.7) % (Math.PI * 2); return [u.pos.x + Math.sin(a) * 2.2, u.pos.z + Math.cos(a) * 2.2, a + 1.2]; });
  if (fell.length) { const m = fallenHorses(rt, fell); if (m) rt._afterDebris.push(m); }
  // 座り込んだ近くの兵の三人まで、竹筒の水を飲む（左手を口へ。army_anim が u._drink を読む）
  rt._afterDrink = [];
  for (const u of rt.army.units) {
    if (rt._afterDrink.length >= 3) break;
    if (!u.alive || !u._crouch || u.team !== team || !u.armL || u.isSub || !near(u, 25)) continue;
    const t = new THREE.Mesh(debrisParts().tube, debrisParts().bamboo);
    t.position.set(0, -0.5, 0.04); t.rotation.x = 0.3;
    u.armL.add(t); u._drink = 1 + rt._afterDrink.length * 2.7; rt._afterDrink.push({ u, t });
  }
  rt._afterWalk = [];
  let hurt = 0, seek = 0;
  const taken = new Set();
  if (!F92SHINU) aftermathCarry(rt, dead, taken);   // K786 17：運ぶ組を先に決める（探す兵に亡骸を取られない）
  for (const u of rt.army.units) {
    if (!u.alive || u.isPlayer || u.mounted || u.fleeing || u.team !== team || !u.mesh || !near(u, 45) || u._afterCarryH) continue;
    if (u.isSub) {
      // 配下は主人公のそばへ戻って膝をつく（戻らない者は討たれた者）
      const a = (rt._afterWalk.length * 0.9) - 1.3;
      rt._afterWalk.push({ u, x: p.x + Math.sin(a) * 2.4, z: p.z + Math.cos(a) * 2.4, kneel: true });
      u._crouch = false; continue;
    }
    if (u.name || u.isTaisho || u.stdHeld || u.banner) continue;
    if (!u._crouch && hurt < 8 && u.hp < u.maxHp * 0.7) { u.hp = Math.min(u.hp, u.maxHp * 0.28); hurt++; continue; }
    if (seek < 4 && (u.id | 0) % 3 === 0) {
      const f = dead.find((d) => d.team === team && !taken.has(d) && Math.hypot(d.pos.x - u.pos.x, d.pos.z - u.pos.z) < 22);
      if (f) { taken.add(f); seek++; u._crouch = false; rt._afterWalk.push({ u, x: f.pos.x + (u.pos.x - f.pos.x) * 0.08, z: f.pos.z + (u.pos.z - f.pos.z) * 0.08, kneel: true, d: f }); }
    }
  }
}

// K786 17（kaito 12/06 docs/kaito_corpse_1206.md 24章「戦の後：負傷者を運ぶ兵」）：余韻の間、本人の周りの倒れた味方の二人まで、
//   近くの味方の兵が歩み寄って肩へ担ぎ上げ、敵の来た方と反対（後ろの陣）へゆっくり運んで行く。担ぐ姿は戦の中の救い（army_anim の D.carry・
//   humans_animate の担ぎの骨）をそのまま使う。運ばれる者は時々低く呻く（負傷者）。戦の数・討死の数は変えない（決着の後・alive は触らない）。?k786post=0 で前
const POST_ON = typeof location === 'undefined' || !/[?&]k786post=0\b/.test(location.search);
function aftermathCarry(rt, dead, taken) {
  rt._afterCarry = [];
  if (!POST_ON) return;
  const P = rt.player.u, p = P.pos, team = P.team, A = rt.army;
  // 後ろの陣の向き：敵の亡骸と生きた敵の真ん中から本人へ
  let ex = 0, ez = 0, en = 0;
  for (const u of A.units) if (u.team !== team && !u.civ && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 90) { ex += u.pos.x; ez += u.pos.z; en++; }
  let bx = en ? p.x - ex / en : -Math.sin(P.heading || 0), bz = en ? p.z - ez / en : -Math.cos(P.heading || 0);
  const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl;
  const used = new Set((rt._afterWalk || []).map((w) => w.u));
  const cand = dead.filter((d) => d.team === team && !taken.has(d) && d.death && !d.gone && !d.isPlayer && !d.name && !d.k786cut && !d.death.floor && !d.death.post && d.sinkY === undefined
    && d.death.t >= 1.2 && d.type !== 'busho' && d.type !== 'dummy' && Math.hypot(d.pos.x - p.x, d.pos.z - p.z) > 3 && Math.hypot(d.pos.x - p.x, d.pos.z - p.z) < 40
    && Math.abs(d.pos.y - rt.world.heightAt(d.pos.x, d.pos.z)) < 0.35);
  for (const d of cand) {
    if (rt._afterCarry.length >= 2) break;
    let h = null, best = 18;
    for (const o of A.units) {
      if (!o.alive || o.gone || o.isPlayer || o.team !== team || used.has(o) || o.mounted || o.fleeing || (o.name && !o.isSub) || o.isSub || o.isTaisho || o.stdHeld || o.banner || o.dragging || o._drink || o.climb || o.perch || o.type === 'dummy' || o.type === 'porter' || !o.mesh || o.hp < o.maxHp * 0.5) continue;
      const l = Math.hypot(o.pos.x - d.pos.x, o.pos.z - d.pos.z);
      if (l < best && Math.abs(o.pos.y - d.pos.y) < 0.5) { best = l; h = o; }
    }
    if (!h) continue;
    used.add(h); taken.add(d); h._afterCarryH = true;
    rt._afterUsed = used;
    h._crouch = false; h.target = null; h.vel && (h.vel.x = h.vel.z = 0);
    const D = d.death;
    D.post = true; D.mc = null; D.helper = null; D.carry = 0; D.liftT = 0; D.crawl = 0; D.dx = bx; D.dz = bz;
    rt._afterCarry.push({ u: d, h, ph: 0, go: 0, moan: 1 + rt._afterCarry.length * 2.3 });
  }
}
function pickHelper(rt, d) {
  const team = rt.player.u.team, used = rt._afterUsed || new Set();
  let h = null, best = 18;
  for (const o of rt.army.units) {
    if (!o.alive || o.gone || o.isPlayer || o.team !== team || used.has(o) || o.mounted || o.fleeing || o.name || o.isSub || o.isTaisho || o.stdHeld || o.banner || o.dragging || o._drink || o.climb || o.perch || o.type === 'dummy' || o.type === 'porter' || !o.mesh || o.hp < o.maxHp * 0.5) continue;
    const l = Math.hypot(o.pos.x - d.pos.x, o.pos.z - d.pos.z);
    if (l < best && Math.abs(o.pos.y - d.pos.y) < 0.5) { best = l; h = o; }
  }
  if (h) { used.add(h); h._crouch = false; h.target = null; h._afterCarryH = true; }
  return h;
}
function carryTick(rt, dt) {
  const A = rt.army, W = rt.world;
  for (const c of rt._afterCarry || []) {
    const u = c.u, h = c.h, D = u.death;
    if (c.ph === 3 || !D) continue;
    if (!h.alive || h.gone || u.gone) { putDown(c); continue; }
    if (c.ph === 0) {
      // 歩み寄る
      const dx = u.pos.x - h.pos.x, dz = u.pos.z - h.pos.z, l = Math.hypot(dx, dz);
      if (l > 0.75) {
        // 歩み寄れない者（足場・待ちの姿で動かない）は三秒で別の近い味方に替える
        c.wait = (c.wait || 0) + dt;
        if (c.wait > 3 && l > (c.l0 ?? 1e9) - 0.5) { const o = pickHelper(rt, u); c.wait = 0; c.l0 = 1e9; if (o) { c.h = o; } else putDown(c); continue; }
        if (c.wait > 3) { c.wait = 0; c.l0 = l; } else if (c.l0 == null) c.l0 = l;
        const st = Math.min(l - 0.7, 1.15 * dt), x = h.pos.x + dx / l * st, z = h.pos.z + dz / l * st;
        h.heading = Math.atan2(dx, dz); h.pos.set(x, groundAt(W, x, z, h.pos.y), z); h.moving = 1.15 / 2.4;
        if (h.mv) { h.mv.x = dx / l * 1.15; h.mv.z = dz / l * 1.15; }
        continue;
      }
      // 担ぎ上げる（戦の中の救いと同じ姿）
      c.ph = 1; D.aid = true; D.helper = h; h.dragging = u; h.moving = 0; if (h.mv) { h.mv.x = h.mv.z = 0; }
      if (u.human) u.human.still = false;
    }
    if (c.ph === 1) {
      D.liftT += dt; D.carry = Math.min(1, D.liftT / 1.5);
      h.heading = Math.atan2(D.dx, D.dz); h.moving = 0;
      if (D.carry >= 1) c.ph = 2;
    } else if (c.ph === 2) {
      // 後ろの陣へゆっくり運ぶ（二十m で止まって立つ）
      const v = 0.7, st = v * dt, x = h.pos.x + D.dx * st, z = h.pos.z + D.dz * st;
      if (c.go >= 20 || !A.aidWalkable(h, x, z)) { h.moving = 0; if (h.mv) { h.mv.x = h.mv.z = 0; } }
      else {
        c.go += st; h.heading = Math.atan2(D.dx, D.dz); h.moving = v / 2.4;
        if (h.mv) { h.mv.x = D.dx * v; h.mv.z = D.dz * v; }
        h.pos.set(x, groundAt(W, x, z, h.pos.y), z); h.mesh.position.copy(h.pos);
      }
      A.corpseAt(u, -1); u.pos.copy(h.pos); A.corpseAt(u, 1);
    }
    // 担がれた負傷者は時々低く呻く（近い時だけ）
    if ((c.moan -= dt) <= 0) { c.moan = 6 + Math.random() * 6; if (Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 30) A.play?.('umeki', u.pos, 0.4); }
  }
}
function putDown(c) {
  const u = c.u, h = c.h, D = u.death;
  c.ph = 3;
  if (h) h._afterCarryH = false;
  if (h && h.dragging === u) { h.dragging = null; h.moving = 0; if (h.wpn) h.wpn.visible = true; }
  if (D) { D.helper = null; D.aid = false; D.carry = 0; D.post = false; }
}

// 余韻の間、毎コマ。Enter でも進む。歩む者だけ少しずつ動かす（判断は止めたまま）。
export function aftermathInput(rt, input, dt = 1 / 60) {
  if (input.pressed && input.pressed('Enter')) rt.endT = Math.min(rt.endT, 0.01);
  carryTick(rt, dt);
  for (const w of rt._afterWalk || []) {
    const u = w.u;
    if (!u.alive || w.done) continue;
    const dx = w.x - u.pos.x, dz = w.z - u.pos.z, l = Math.hypot(dx, dz);
    if (l < 0.35 || l > 60) {
      w.done = true; u.moving = 0; if (u.mv) { u.mv.x = 0; u.mv.z = 0; }
      if (w.d) u.heading = Math.atan2(w.d.pos.x - u.pos.x, w.d.pos.z - u.pos.z);
      if (w.kneel) u._crouch = true;
      continue;
    }
    const v = 1.05 + ((u.id * 0.618) % 1) * 0.3, st = Math.min(l, v * dt);
    u.pos.x += dx / l * st; u.pos.z += dz / l * st;
    u.pos.y = groundAt(rt.world, u.pos.x, u.pos.z, u.pos.y);
    u.heading = Math.atan2(dx, dz); u.moving = v / 2.4;
    if (u.mv) { u.mv.x = dx / l * v; u.mv.z = dz / l * v; }
  }
}

export function aftermathDispose(rt) {
  rt._afterBtn?.remove(); rt._afterBtn = null;
  for (const u of rt._afterHidden || []) if (u.mesh) u.mesh.visible = true;
  for (const u of rt.army?.units || []) if (u._crouch && u.alive) u._crouch = false;
  rt._afterHidden = null;
  for (const c of rt._afterCarry || []) putDown(c);
  rt._afterCarry = null;
  for (const g of rt._afterDebris || []) { g.parent?.remove(g); if (g.isInstancedMesh) g.geometry.dispose(); }
  for (const d of rt._afterDrink || []) { d.t.parent?.remove(d.t); d.u._drink = 0; }
  rt._afterDrink = null;
  rt._afterDebris = null; rt._afterWalk = null;
}
