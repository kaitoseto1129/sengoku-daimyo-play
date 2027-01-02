// 束01 続き（kaito 12/18 城攻めの本 docs/kaito_refs_all/shiro_seme_1218/ の五枚）：寄せ道具を Blender の形で見せ、本の通りに寄せる。?yose3d=0 で前の通り。
//   形：assets/yose/yose.glb（tools/yose_blender.py が Blender で作る・同じ bytes を src/bin/yose.bin に）。材質は頂点の色の一つだけ。
//   ① 竹束（弾除け用竹束）・車竹束：戦の竹束（rt.flags.tabas）の形を Blender の束へ替える（当たり・押す・陰はそのまま）
//   ② 丸太（破城槌）：hajo.js の丸太の形を替える（RAM_LOOK）
//   ③ 梯子・投げ橋：寄せ手の槍・刀の組が塀に取り付いたら、二人が梯子を担いで来て掛け、足もとの者から登る（siege_ladder.js の carryLadder・autoUse・押し倒し）。
//      掛けた梯子は Blender の梯子に、塀の天端から内へ渡す板は投げ橋（端のかぎ爪を塀に引っ掛ける）に替える。一つの戦に三本（携帯は二本）まで
//   ④ 組上げ井楼・走り櫓：寄せ手の側の塀から二十二〜三十 m に一基ずつ立て、上に寄せ手の鉄砲衆（本物の兵・wallShooters）を据えて塀の内へ撃ち下ろす
//   ⑤ 掻楯：寄せ手が寄せる面の塀の天端に、板の楯を二枚一組で並べる（間から城方の射手が撃つ・一つの InstancedMesh）
// 毎コマの new はしない（調べるのは一秒に一度）。描かずの流し（norender）では形を読まず、③だけが動く。
import * as THREE from 'three';
import { assetBytes } from './bin_assets.js';
import { GLTFLoader } from './glb_loader.js';
import { FL } from './floors.js';
import { carryLadder, ladderAlive } from './siege_ladder.js';
import { RAM_LOOK, makeRam } from './hajo.js';
import { wallShooters } from './wall_volley.js';
import { solidRect } from './props.js';
const F81ITA = () => (typeof location !== 'undefined' && /[?&]f81ita=1(&|$)/.test(location.search)) || !!globalThis.__apx?.f81ita;   // 12/26 F81：寄せ道具の板の明るさの下限（下の loadYose の MAT・既定は切）
// 材質に下限を足す（前の onBeforeCompile と鍵はつないだまま）。同じコマの前後の道具（_f81_ita_ab.js）も、描いている寄せ道具の材質（写しを含む）にこれを掛ける
export function f81itaApply(m) {
  if (!m || m.userData.f81ita) return false;
  const prior = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = function (sh, r) { if (prior) prior.call(this, sh, r); if (F81ITA()) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = max(outgoingLight, diffuseColor.rgb / max(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), 0.02) * 0.03);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => key() + (F81ITA() ? '|f81ita' : '');
  m.userData.f81ita = true; m.needsUpdate = true; return true;
}

export const YOSE3D_OFF = typeof location !== 'undefined' && /[?&]yose3d=0\b/.test(location.search);
const noDraw = () => typeof window !== 'undefined' && !window.__yoseForce && (window.__norender === true || (typeof location !== 'undefined' && /[?&]norender/.test(location.search)));
let LIB = null, loading = null, MAT = null;
const GEO = {};

function toFloat(a) {
  if (a.array instanceof Float32Array && !a.normalized) return a;
  const out = new Float32Array(a.count * a.itemSize), get = [a.getX, a.getY, a.getZ, a.getW];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = get[k].call(a, i);
  return new THREE.BufferAttribute(out, a.itemSize);
}
function loadYose() {
  if (loading || YOSE3D_OFF || noDraw()) return loading;
  loading = (async () => {
    const buf = await assetBytes('yose');
    const gl = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
    gl.scene.updateMatrixWorld(true);
    MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
    // 12/26 F81（1.11 黒い三角・?f81ita=1／globalThis.__apx.f81ita・既定は切）：寄せ道具（掻楯・竹束・梯子）の板は頂点の色が暗く（明るさ 0.01〜0.23）、
    //   城の内から見る日の裏の面が三色とも 16 未満の真っ黒の板の列に写った（今川 牛久保 i12 10 秒・柵の上に並ぶ黒い板・23,494 画素）。
    //   照らしの後に、その面の色合い（一番強い色を 1 にした色）×0.03（linear・三色とも 16 を少し越える暗さ）を明るさの下限に置く。真っ黒に近い面だけが上がる
//   （色に比例する 45% の下限や焦げ茶 0.05 の下限は、竹束・櫓の日陰の陰影まで揃えて、のっぺり浮いた＝根来・砦の試しの写真）。日向・日陰の陰影・形・描く回数は同じ
    if (F81ITA()) f81itaApply(MAT);
    const lib = {};
    gl.scene.traverse((o) => {
      if (!o.isMesh) return;
      const g = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'color']) if (o.geometry.attributes[k]) g.setAttribute(k, toFloat(o.geometry.attributes[k]));
      if (g.attributes.color && g.attributes.color.itemSize === 4) {   // 四つの色（a つき）は三つへ
        const c = g.attributes.color, a = new Float32Array(c.count * 3);
        for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i); }
        g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      }
      if (o.geometry.index) g.setIndex(o.geometry.index.clone());
      g.applyMatrix4(o.matrixWorld);
      // 竹束の光らせ（taketaba.js の tabaHighlight）が絵のある材質に替えても黒くならないよう、絵の真ん中を指す uv を持たせる
      const uv = new Float32Array(g.attributes.position.count * 2).fill(0.5); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.computeBoundingSphere();
      lib[o.name] = g;
    });
    // 竹束：Blender の前（横木）は +Z。taketaba.js の竹束の前は -Z なので半回し
    for (const k of ['taketaba', 'taketaba_kuruma']) if (lib[k]) { lib[k] = lib[k].clone().rotateY(Math.PI); lib[k].computeBoundingSphere(); }
    // 投げ橋：真ん中を原点に、かぎ爪を -Z（塀の天端の側）へ（siege_feel.js の板と同じ置き方で替えられる）
    if (lib.nagebashi) { const g = lib.nagebashi.clone().rotateY(Math.PI); g.translate(0, 0, 2.1); g.computeBoundingSphere(); lib.nagebashi = g; }
    LIB = lib;
    if (lib.maruta) { RAM_LOOK.geo = lib.maruta; RAM_LOOK.mat = MAT; }
    return LIB;
  })().catch((e) => { console.warn('寄せ道具の形を読めませんでした', e); LIB = null; return null; });
  return loading;
}

// 12/19 F10（battle_programs.js の ?f10late=1 だけが呼ぶ）：寄せ道具の材質（MAT・読み込み後に一つ）の写しで、一つの形と束の見本を返す。
//   寄せ道具は戦の途中で場に出て、見回りで見通しの抜き（camBlock）が足され、その描き方が戦の中で組まれていた（信貴山 13.3秒・天王寺 22.8秒・鳥取 23.7秒）。元の材質・形は触らない
export async function yose3dProgramSamples() {
  const L = await loadYose(); if (!L || !MAT || !L.kakidate) return [];
  const c = MAT.clone(), g = L.kakidate, out = [];
  for (const inst of [false, true]) {
    const m = inst ? new THREE.InstancedMesh(g, c, 1) : new THREE.Mesh(g, c);
    m.castShadow = true; m.receiveShadow = true; m.userData.camBlock = true; m.userData.yose = true; m.frustumCulled = false;
    out.push(m);
  }
  return out;
}
// 12/20 02 UTC クラウド 天王寺砦の持ち主（重さ・天王寺砦 7.3秒に寄せ道具の頂点色の材質の描き方が二つ戦の中で組まれ 25〜45ms・12/19 21:00 の［未］）：
//   写し（上の yose3dProgramSamples）は鍵が合わず効かなかった。prepReady と同じ三つの形（影を落とすだけ・受けもする・掻楯の束）を、材質 MAT そのもので返し、支度（battle_programs.js）で組む
export async function yose3dRealSamples() {
  const L = await loadYose(); if (!L || !MAT) return [];
  const geo = L.taketaba || L.hashigo || Object.values(L)[0]; if (!geo) return [];
  const a = new THREE.Mesh(geo, MAT); a.castShadow = true; a.userData.camBlock = true;
  const b = new THREE.Mesh(geo, MAT); b.castShadow = true; b.receiveShadow = true; b.userData.camBlock = true;
  const c = new THREE.InstancedMesh(L.kakidate || geo, MAT, 1); c.castShadow = true; c.receiveShadow = true; c.userData.camBlock = true; c.frustumCulled = false;
  return [a, b, c];
}
const segDist = (x, z, s) => {
  const dx = s[2] - s[0], dz = s[3] - s[1], f = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1)));
  const px = s[0] + dx * f, pz = s[1] + dz * f;
  return { d: Math.hypot(x - px, z - pz), x: px, z: pz, f };
};
const isTouch = () => typeof document !== 'undefined' && document.documentElement.classList.contains('touch');
// 城の囲いの線：塀・石垣と、castle_plan の曲輪の縁（〇の郭・〇の丸・本丸）。柵（野戦の馬防柵）は城に数えない
const CASTLE_RE = /塀|石垣|郭|曲輪|丸|土塁|館/;
const wallLike = (s) => s.alive && s.seg && CASTLE_RE.test(s.name || '') && !/門|木戸|櫓|柵|丸太/.test(s.name || '');

// 梯子の形：足もと foot から上 top まで（top を少し越える）
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
function ladderMesh(foot, top) {
  _d.set(top.x - foot.x, top.y - foot.y, top.z - foot.z);
  const len = _d.length() + 0.25;
  const m = new THREE.Mesh(LIB.hashigo, MAT);
  m.quaternion.setFromUnitVectors(_up, _d.normalize());
  m.scale.set(1, len / 5, 1);
  m.position.set(foot.x, foot.y, foot.z);
  m.castShadow = true; m.userData.noFreeze = true; m.userData.yose = true;
  return m;
}

// ①②③ の形の替え（読めた後に一秒に一度）
function skin(rt) {
  const sc = rt.scene;
  for (const tb of rt.flags.tabas || []) {
    if (!tb.m || tb.m.userData.yose) continue;
    tb.m.userData.yose = true;
    const geo = tb.van ? LIB.taketaba_kuruma : LIB.taketaba;
    tb.m.traverse((o) => { if (o.isMesh) { o.geometry = geo; o.material = MAT; } });
  }
  for (const l of FL.ladders) {
    if (!l.placed || !(l.hp > 0)) continue;
    if (l.mesh && !l.mesh.userData.yose && l.mesh.parent === sc && l.mesh.geometry && !l.mesh.isInstancedMesh) {
      const old = l.mesh;
      // 前の梯子の形（足もとから掛けた所までを焼き込んだ形）の囲みから、掛けた所の高さと奥行きを取る（城の梯子は天端の縁に掛かる）
      let top = { x: l.topX, y: l.y1, z: l.topZ };
      const bb = old.geometry.boundingBox || (old.geometry.computeBoundingBox(), old.geometry.boundingBox);
      if (bb && old.position.lengthSq() < 1e-6 && old.rotation.y === 0) {
        const hx = l.topX - l.x, hz = l.topZ - l.z, hl = Math.hypot(hx, hz) || 1, ux = hx / hl, uz = hz / hl;
        let reach = 0;
        for (const cx of [bb.min.x, bb.max.x]) for (const cz of [bb.min.z, bb.max.z]) reach = Math.max(reach, (cx - l.x) * ux + (cz - l.z) * uz);
        reach = Math.max(0.4, reach - 0.2);
        top = { x: l.x + ux * reach, y: bb.max.y - 0.25, z: l.z + uz * reach };
      }
      l.mesh = ladderMesh({ x: l.x, y: l.y0, z: l.z }, top);
      sc.remove(old); sc.add(l.mesh);
      if (old.geometry && old.geometry !== LIB.hashigo) old.geometry.dispose();
    }
    const b = l.bridge;
    if (b && b.isMesh && !b.userData.yose) {
      b.userData.yose = true;
      b.geometry = LIB.nagebashi; b.material = MAT;
      b.scale.set(1, 1, b.scale.z / 4.2);
    }
  }
}

// 投げ橋を新しく渡す（③の梯子）：塀の天端（gx,gz,y1）から内の足場（landing）へ
function addBridge(rt, l) {
  const land = l.landing; if (!land || !LIB) return;
  const span = Math.hypot(land.x - l.topX, land.z - l.topZ), dropY = l.y1 - land.y;
  const b = new THREE.Mesh(LIB.nagebashi, MAT);
  b.scale.set(1, 1, Math.hypot(span, dropY) / 4.2);
  b.position.set((l.topX + land.x) / 2, (l.y1 + land.y) / 2 - 0.08, (l.topZ + land.z) / 2);
  b.rotation.order = 'YXZ'; b.rotation.set(Math.atan2(dropY, span), Math.atan2(land.x - l.topX, land.z - l.topZ), 0);
  b.castShadow = true; b.userData.noFreeze = true; b.userData.yose = true;
  rt.scene.add(b); l.bridge = b;
}

// ③ 寄せ手の梯子
function ladders(rt, y, walls, wallTeam) {
  const A = rt.army, P = rt.player && rt.player.u;
  for (const j of y.jobs) if (j.phase === 'done' && j.ladder && !j._y3) {
    j._y3 = true; j.ladder.autoUse = true;
    if (LIB) {
      if (j.ladder.mesh && !j.ladder.mesh.userData.yose) { rt.scene.remove(j.ladder.mesh); j.ladder.mesh.geometry?.dispose(); j.ladder.mesh = null; }
      if (!j.ladder.mesh) { j.ladder.mesh = ladderMesh({ x: j.ladder.x, y: j.ladder.y0, z: j.ladder.z }, { x: j.ladder.topX, y: j.ladder.y1, z: j.ladder.topZ }); rt.scene.add(j.ladder.mesh); }
      addBridge(rt, j.ladder);
    }
  }
  const cap = isTouch() ? 2 : 3;
  let have = 0; for (const l of FL.ladders) if (ladderAlive(l) && l.team !== wallTeam) have++;
  const U = rt.world._s27ume, hot = !!(U && U.done && !U.lad);
  if (!hot && have >= cap) return;
  if ((!hot && y.ladN >= cap) || (rt.t || 0) < 25 || !P) return;
  if (noStorm(rt)) return;   // 干殺し・水攻めの戦は寄せ手が梯子で登らない（城攻めの型 KATA）
  if ((y.ladT -= 1) > 0) return;
  y.ladT = 4;
  const ws = walls.filter(wallLike).filter((s) => Math.hypot(s.seg[2] - s.seg[0], s.seg[3] - s.seg[1]) >= 4);
  if (!ws.length) return;
  const gates = [...(rt._siegeFeel.gates || []).map((e) => [e.x, e.z]), ...A.structs.filter((s) => s.alive && s.seg && /門|木戸/.test(s.name || '')).map((s) => [(s.seg[0] + s.seg[2]) / 2, (s.seg[1] + s.seg[3]) / 2])];
  for (let gi = 0, GS = A.groups; gi < GS.length; gi++) {
    const g = GS[gi];
    if (g.team === wallTeam || g.routed || g.civ || g.isPlayerSquad || g.p7 || (g.count ?? 0) < 5 || y.used.has(g)) continue;
    // 塀の七 m 内に取り付いた槍・刀の兵
    let best = null;
    for (const s of ws) {
      let n = 0, x = 0, z = 0;
      for (let ui = 0, US = g.units; ui < US.length; ui++) {
        const u = US[ui];
        if (!u.alive || u.fleeing || u.climb || u._carry || u.mounted || u.isPlayer || u.type === 'gun' || u.type === 'bow' || u.perch) continue;
        if (segDist(u.pos.x, u.pos.z, s.seg).d > 7) continue;
        n++; x += u.pos.x; z += u.pos.z;
      }
      if (n >= 3 && (!best || n > best.n)) best = { s, n, x: x / n, z: z / n };
    }
    // 12/29 K1818：堀を埋め終えた組は、道の先の塀へはしごを掛ける（堀を埋めて塀を越える）
    if (hot && g === U.g && wallLike(U.s)) { best = { s: U.s, n: 3, x: U.inn.x, z: U.inn.z }; U.lad = true; }
    if (!best) continue;
    if (Math.hypot(best.x - P.pos.x, best.z - P.pos.z) > 70) continue;   // 本人の見える所だけ
    const s = best.s, q = segDist(best.x, best.z, s.seg);
    const f = Math.max(0.15, Math.min(0.85, q.f)), gx = s.seg[0] + (s.seg[2] - s.seg[0]) * f, gz = s.seg[1] + (s.seg[3] - s.seg[1]) * f;
    const L = Math.hypot(s.seg[2] - s.seg[0], s.seg[3] - s.seg[1]);
    let nx = -(s.seg[3] - s.seg[1]) / L, nz = (s.seg[2] - s.seg[0]) / L;
    if ((best.x - gx) * nx + (best.z - gz) * nz < 0) { nx = -nx; nz = -nz; }   // 外向き（寄せ手の側）
    if (gates.some(([x, z]) => Math.hypot(x - gx, z - gz) < 7)) continue;
    if (FL.ladders.some((l) => ladderAlive(l) && Math.hypot(l.x - gx, l.z - gz) < 8)) continue;
    const W = rt.world, foot = { x: gx + nx * 1.8, z: gz + nz * 1.8 };
    const y0 = W.heightAt(foot.x, foot.z);
    const top = typeof A.wallTop === 'function' ? A.wallTop(s, gx, gz) : W.heightAt(gx, gz) + 3;
    const topY = top + 0.1;
    if (!(topY - y0 > 1.4 && topY - y0 < 9)) continue;
    const landing = { x: gx - nx * 2.2, z: gz - nz * 2.2 };
    landing.y = W.heightAt(landing.x, landing.z);
    if ((W.walkable && !W.walkable(landing.x, landing.z, landing.y)) || topY - landing.y < 0.6 || topY - landing.y > 6) continue;
    const job = carryLadder(rt, { team: g.team, from: { x: best.x, z: best.z }, to: { foot, topY, topX: gx, topZ: gz, landing }, carriers: 2, group: g, autoKnock: true, hp: 40 });
    y.used.add(g);
    if (!job) continue;
    y.jobs.push(job); y.ladN++;
    if (typeof rt.logEvent === 'function') rt.logEvent('yoseLadder', { team: g.team });
    break;   // 一度に一本
  }
}

// ④ 組上げ井楼・走り櫓と、上の鉄砲衆
function towers(rt, y, walls, wallTeam) {
  const A = rt.army, W = rt.world;
  const atk = A.groups.filter((g) => g.team !== wallTeam && !g.civ && !g.routed && (g.count ?? 0) > 0 && !g.p7);
  if (!atk.length) { y.towerWhy = 'atk0'; return; }
  let cx = 0, cz = 0, n = 0;
  for (const g of atk) { const c = g.center?.(); if (!c) continue; const k = g.count || 1; cx += c.x * k; cz += c.z * k; n += k; }
  if (!n) return;
  cx /= n; cz /= n;
  // 本人の見える所に立てる：本人が寄せ手の側にいれば本人を目当てに（始めの陣は城の際のこともある）
  const P = rt.player && rt.player.u;
  if (P && P.team !== wallTeam) { cx = P.pos.x; cz = P.pos.z; }
  const ws = walls.filter((s) => s.alive && s.seg && Math.hypot(s.seg[2] - s.seg[0], s.seg[3] - s.seg[1]) > 3);
  let best = null;
  for (const s of ws) { const q = segDist(cx, cz, s.seg); if (!best || q.d < best.d) best = { ...q, s }; }
  if (!best || best.d < 3) { y.towerWhy = 'near ' + (best ? best.d.toFixed(0) : '-'); return; }
  const nx = (cx - best.x) / best.d, nz = (cz - best.z) / best.d, tx = -nz, tz = nx;
  y.face = { x: best.x, z: best.z, nx, nz, cx, cz };
  const faction = (atk.find((g) => g.faction) || {}).faction;
  const team = atk[0].team;
  for (const [kind, lat, dists, deck, men, slope] of [['seirou', -9, [26, 30, 23, 34, 20, 38], 7.06, 3, 2.2], ['hashiri', 9, [22, 25, 28, 31, 19, 35], 7.3, 4, 0.9]]) {
    if (!LIB[kind]) continue;
    let spot = null;
    for (const d of dists) {
      for (const dl of [0, -5, 5, -10, 10, -16, 16]) {
        const x = best.x + nx * d + tx * (lat + dl), z = best.z + nz * d + tz * (lat + dl);
        const hs = [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6], [0, 0]].map(([a, b]) => W.heightAt(x + a, z + b));
        const lo = Math.min(...hs), hi = Math.max(...hs);
        if (hi - lo > slope) continue;
        if (W.walkable && !W.walkable(x, z, hs[4])) continue;
        if (A.structs.some((s) => s.alive && s.seg && segDist(x, z, s.seg).d < 4)) continue;
        if (y.towers.some((t) => Math.hypot(t.x - x, t.z - z) < 8)) continue;
        spot = { x, z, y: (kind === 'hashiri' ? (lo + hi) / 2 : lo) - 0.08 }; break;
      }
      if (spot) break;
    }
    if (!spot) { y.towerWhy = (y.towerWhy || '') + ' nospot:' + kind; continue; }
    const rot = Math.atan2(-nx, -nz);   // 前（Blender の -Y＝three の +Z）を塀へ
    const m = new THREE.Mesh(LIB[kind], MAT);
    m.position.set(spot.x, spot.y, spot.z); m.rotation.y = rot;
    m.castShadow = true; m.receiveShadow = true; m.userData.noFreeze = true; m.userData.camBlock = true; m.userData.yose = true;
    rt.scene.add(m);
    solidRect(spot.x, spot.z, kind === 'hashiri' ? 3.3 : 3.0, kind === 'hashiri' ? 3.3 : 3.0, rot);
    const t = { kind, x: spot.x, z: spot.z, m };
    y.towers.push(t);
    // 上の床に寄せ手の鉄砲衆（櫓の前の楯の陰・塀を向く）
    const dy = spot.y + deck, fx = Math.sin(rot), fz = Math.cos(rot), sx = Math.cos(rot), sz = -Math.sin(rot);
    const px = spot.x + fx * 0.35, pz = spot.z + fz * 0.35;
    try {
      t.g = wallShooters(rt, { team, faction, n: men, bow: kind === 'seirou' ? 0.34 : 0,
        segs: [[px - sx * 1.05, pz - sz * 1.05, px + sx * 1.05, pz + sz * 1.05]],
        top: () => dy, face: () => rot, name: kind === 'seirou' ? '井楼の鉄砲衆' : '走り櫓の鉄砲衆' });
      if (t.g) { t.g.yoseTower = kind; for (const u of t.g.units) { u.tower = true; u.yoseShield = { x: Math.sin(rot), z: Math.cos(rot) }; } shieldHook(rt); }
    } catch (e) { /* 据えられなくても櫓は立つ */ }
  }
}

// 櫓の上の鉄砲衆は前の楯の陰で撃つ（本「井楼」）：前（五m より先）から来る玉・矢の四つに三つは楯が止める。
//   素のままだと城方の塀の裏の鉄砲に十八〜二十六秒で全員討たれた（小谷 12/19・討たれ七件はみな城方の物見櫓の矢と塀の裏の玉。消えた者は無し）
function shieldHook(rt) {
  const H = rt.army.hooks; if (!H || H._yoseShield) return;
  const prev = H.rescueDamage; H._yoseShield = true;
  H.rescueDamage = (u, a, src) => {
    a = prev ? prev(u, a, src) : a;
    const f = u && u.yoseShield;
    if (!f || !src || !src.pos || a <= 0) return a;
    const dx = src.pos.x - u.pos.x, dz = src.pos.z - u.pos.z, d = Math.hypot(dx, dz) || 1;
    return d > 5 && (dx * f.x + dz * f.z) / d > 0.2 && Math.random() < 0.75 ? 0 : a;
  };
}

// ⑤ 掻楯（塀の天端に二枚一組で並べる）
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
function kakidate(rt, y, walls) {
  if (!y.face || !LIB.kakidate) return;
  const A = rt.army, F = y.face, cap = isTouch() ? 24 : 40, list = [];
  const gates = A.structs.filter((s) => s.alive && s.seg && /門|木戸/.test(s.name || '')).map((s) => [(s.seg[0] + s.seg[2]) / 2, (s.seg[1] + s.seg[3]) / 2]);
  const ws = walls.filter((s) => wallLike(s) && typeof A.wallTop === 'function')
    .map((s) => ({ s, d: segDist(F.x, F.z, s.seg).d })).filter((e) => e.d < 90).sort((a, b) => a.d - b.d);
  for (const { s } of ws) {
    const [ax, az, bx, bz] = s.seg, L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L;
    let nx = -tz, nz = tx;
    if ((F.cx - (ax + bx) / 2) * nx + (F.cz - (az + bz) / 2) * nz < 0) { nx = -nx; nz = -nz; }   // 外向き（寄せ手の側）
    const rot = Math.atan2(nx, nz);
    // 二枚並べて一枚ぶん空ける（間から射る）
    for (let d = 0.7, k = 0; d < L - 0.5 && list.length < cap; d += 0.97, k++) {
      if (k % 3 === 2) continue;
      const x = ax + tx * d, z = az + tz * d;
      if (gates.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < 5)) continue;
      // 塀の内の足場（天端の七十 cm 下・塀の線から四十五 cm 内）に立て、上の八十 cm ほどが塀の上に出る（間から射手が撃つ）
      list.push([x - nx * 0.45, A.wallTop(s, x, z) - 0.7, z - nz * 0.45, rot]);
    }
    if (list.length >= cap) break;
  }
  if (!list.length) return;
  const im = new THREE.InstancedMesh(LIB.kakidate, MAT, list.length);
  list.forEach(([x, yy, z, r], i) => { _q.setFromAxisAngle(_up, r + (((i * 7) % 5) - 2) * 0.02); im.setMatrixAt(i, _m4.compose(_p.set(x, yy, z), _q, _s)); });
  im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
  im.castShadow = true; im.receiveShadow = true; im.userData.noFreeze = true; im.userData.yose = true;
  rt.scene.add(im); y.kaki = im;
}

// 城攻めの型（kaito 12/19 Wikipedia「攻城戦」・docs/specs/ikusa_rules.md 十六）：干殺し・渇え殺し・水攻めの戦は、史実で城へ攀じ登らず
//   囲んで降らせた。井楼・竹束・掻楯（仕寄り）は立てるが、寄せ手が梯子を担いで掛ける・丸太で門を突く所は出さない（力攻めに見せない）。?kata=0 で前
const KATA_OFF = /[?&]kata=0\b/.test(typeof location !== 'undefined' ? location.search : '');
export const KATA = {
  miki: '干殺し', tottori: '渇え殺し', iwamura: '兵糧攻め', nagashima: '兵糧攻め', t12_odawara: '付城と兵糧攻め',
  t04b_ota: '水攻め', t10_oshi: '水攻め',
};
const noStorm = (rt) => !KATA_OFF && !!KATA[rt.def.key || rt.def.id];

// 丸太で城門を突く（本「力攻めの突入」）：門の外三十二メートルの内に着いた寄せ手の槍・刀の組（四人以上）には、必ず丸太を担がせて門を狙わせる。
//   siege_feel は「門を行き先にした組」だけに担がせるため、敵の組を相手に門前まで来た寄せ手（小谷・箕作）では一度も出なかった
function rams(rt, y, sf) {
  const G = sf.gates; if (!G || !G.length || (rt.flags && rt.flags.log) || noStorm(rt)) return;
  const A = rt.army, P = rt.player.u.pos;
  for (let gi = 0; gi < G.length && (sf.ramCount || 0) < 4; gi++) {
    const e = G[gi], s = e.s;
    if (e.ram || e.broken || !s.alive || s.opened || s._ramMesh || (P.x - e.x) ** 2 + (P.z - e.z) ** 2 > 70 * 70) continue;
    let best = null, bd = 32;
    for (let qi = 0, GS = A.groups; qi < GS.length; qi++) { const g = GS[qi];
      if (g.team === s.team || g.routed || g.civ || g.isPlayerSquad || g.yoseTower || g.noAI || (g.count ?? 0) < 4 || !/^(attack|assault|charge|hold)$/.test(g.order)) continue;   // 道を行く組（path・move）は筋書きの道筋のまま（門を通る道なら siege_feel が担がせる）
      const c = g.center?.(); if (!c) continue;
      const ox = c.x - e.x, oz = c.z - e.z, d = Math.hypot(ox, oz);
      if (d >= bd || ox * e.nx + oz * e.nz < -1) continue;
      let foot = 0; for (let ui = 0, US = g.units; ui < US.length; ui++) { const u = US[ui]; if (u.alive && !u.mounted && !u.climb && u.type !== 'gun' && u.type !== 'bow') foot++; }
      if (foot < 4) continue;
      best = g; bd = d;
    }
    if (!best) continue;
    sf.ramCount = (sf.ramCount || 0) + 1;
    e.ram = makeRam(rt, { group: best, gate: { struct: s, get breached() { return !s.alive || s.opened; } }, kind: '破城槌' });
    if (!best.focus || !best.focus.alive) { best.focus = s; if (!/^(attack|assault|charge)$/.test(best.order)) best.order = 'attack'; }
    y.ramN = (y.ramN || 0) + 1; e.ramG = best;
    if (typeof rt.logEvent === 'function') rt.logEvent('yoseRam', { gate: s.name });
  }
}

// 12/19 11 UTC クラウドさ（重さ全戦共通・鳥取 tottori 26.4秒に寄せ道具の頂点色の材質〔MAT・見通しの抜き付き〕が戦の中で初めて組まれ 118ms・28.4秒にもう一つ 44ms）：
//   形が読めた後、場に出す前に、使う形の種類（影を受けない普通の形・受ける形・掻楯の束）の見本で裏で組んでから出す（main.js __inScenePrep＝火の照りと見通しの抜きも付ける）。
//   組み終えるか六秒経つまで、梯子・櫓・掻楯・形の替えを待つ。?k1219y3p=0 で前
const Y3P_OFF = typeof location !== 'undefined' && /[?&]k1219y3p=0\b/.test(location.search);
// 12/25 F88（?f88tkf=1・既定は前のまま）：この見本の組みは、開戦すぐ（伊賀 0 秒・松川 0.55 秒）に頼み、直後に出来上がりを主の糸で確かめるので、並べて組めない所では
//   その前に裏で頼んだ描き方の組みの列の全部を待って止まっていた（伊賀 1.44 秒・松川 71ms・F88 の d14 の紙）。?f88tkf では組む命令は同じ時に出し、確かめだけ 6 秒後へ回す（12/26 に 2.5→6）。
//   梯子・掻楯を出し始める時（prepOk）は、並べて組めない所の前と同じく、頼んだ後の微小な仕事（then）で立てる＝作る時刻は前と同じ
const F88TKF = typeof location !== 'undefined' && !/[?&]f88tkf=0(&|$)/.test(location.search);   // 12/28 重さの残りの係：関所（日英218戦）を通った後も切だったので既定を入に（?f88tkf=0 で前）
const F88NO = (typeof location !== 'undefined' && (location.search.match(/[?&]f88no=([a-z,]+)/) || [0, ''])[1]) || '';   // 12/26 F88：?f88tkf の部分ごとの切り（確かめの道具だけ）
function prepReady(y) {
  if (Y3P_OFF || y.prepOk) return true;
  if (!y.prep) {
    const f = globalThis.__inScenePrep;
    y.prepT = typeof performance !== 'undefined' ? performance.now() : 0;
    const geo = LIB.taketaba || LIB.hashigo || Object.values(LIB)[0];
    if (!f || !geo) { y.prepOk = true; return true; }
    const a = new THREE.Mesh(geo, MAT); a.castShadow = true; a.userData.camBlock = true;
    const b = new THREE.Mesh(geo, MAT); b.castShadow = true; b.receiveShadow = true; b.userData.camBlock = true;
    const c = new THREE.InstancedMesh(LIB.kakidate || geo, MAT, 1); c.castShadow = true; c.receiveShadow = true; c.userData.camBlock = true;
    let p = null; try { p = F88TKF && !F88NO.includes('y') ? f([a, b, c], 6000) : f([a, b, c]); } catch (e) { p = null; }   // 12/26：小谷で 2.5 秒後の確かめでもまだ列が残り 127ms 止まった（全戦の流し）→ 6 秒後
    if (p && F88TKF && !F88NO.includes('y')) { y.prep = p; Promise.resolve().then(() => { y.prepOk = true; }); return false; }   // 12/26：並べて組めない所の前（確かめがその場で済み、出来た印は then＝次の微小な仕事で立つ）と同じ時に立てる。次の呼びで立てると、戦を止めずに続けて回す道具（gaso_ab）で梯子が前より早く出た（大河内 704 画素）
    if (!p) { y.prepOk = true; return true; }
    y.prep = p; p.then(() => { y.prepOk = true; }, () => { y.prepOk = true; });
  }
  if (typeof performance !== 'undefined' && performance.now() - y.prepT > 6000) y.prepOk = true;
  return y.prepOk;
}

// 12/23 クラウド kinome 持ち主（重さ＝全アカウント最優先）：①で Blender の束に替えた竹束は形も材質も全束で同じなのに一本ずつ別の網で、
//   見える束の数だけ描く回数が増えていた（木ノ芽峠 40秒の数え：竹束十本で一コマ十回）。根来の taba_inst.js と同じく、毎コマ元の網の行列を
//   形ごとの束（InstancedMesh・竹束と車竹束の二つまで）へ写して一回ずつで描く。元の網は描く層を外すだけ（当たり・玉止め・カメラの当たり・
//   押す・刺さった矢の子は今のまま）。光る束（材質が替わる）・見えない束は元の網で描く。根来・天王寺の束が入った戦は触らない。?k1223ytb=0 で前。
const YTB_OFF = typeof location !== 'undefined' && /[?&]k1223ytb=0\b/.test(location.search);
const YTB_LAYER = 7;   // 本のカメラが見ない層
const _yv = new THREE.Vector3();
const _ytbMeshes = [];
function tabaInst(rt) {
  const F = rt.flags, tabas = F && F.tabas;
  if (!LIB || !MAT || !tabas || !tabas.length || F._ngTabaInst || F._k15TabaBatch || noDraw()) return;
  const st = rt._ytb || (rt._ytb = { ims: new Map() });
  const cnt = new Map();
  for (const tb of tabas) {
    const m = tb.m;
    if (!m || !m.userData.yose) continue;
    _ytbMeshes.length = 0;
    if (m.isMesh) _ytbMeshes.push(m); else if (m.isLOD) { for (const lv of m.levels) _ytbMeshes.push(lv.object); } else continue;
    let shown = m.visible && !!m.parent;
    for (let x = m.parent; shown && x && x !== rt.scene; x = x.parent) if (!x.visible) shown = false;
    for (const o of _ytbMeshes) {
      if (!o.isMesh) continue;
      const geo = o.geometry;
      const own = !shown || !o.visible || o.material !== MAT || (geo !== LIB.taketaba && geo !== LIB.taketaba_kuruma);
      if (own) { if (o.layers.mask !== 1) o.layers.set(0); continue; }
      if (o.layers.mask === 1) o.layers.set(YTB_LAYER);
      let e = st.ims.get(geo);
      if (!e || e.cap <= (cnt.get(geo) || 0)) {
        const cap = Math.max(8, tabas.length * 2);
        const im = new THREE.InstancedMesh(geo, MAT, cap);
        im.count = 0; im.matrixAutoUpdate = false; im.castShadow = o.castShadow; im.receiveShadow = o.receiveShadow;
        im.userData.noFreeze = true; im.userData.noBatch = true; im.userData.yoseTabaInst = true;
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        im.boundingSphere = new THREE.Sphere();
        if (e) { for (let i = 0; i < (cnt.get(geo) || 0); i++) { e.im.getMatrixAt(i, _m4); im.setMatrixAt(i, _m4); } e.im.removeFromParent(); e.im.dispose(); }
        rt.scene.add(im);
        e = { im, cap, min: new THREE.Vector3(), max: new THREE.Vector3() };
        st.ims.set(geo, e);
        if (!st.clean && rt.cleanupTasks) { st.clean = true; rt.cleanupTasks.add(() => { for (const x of st.ims.values()) { x.im.removeFromParent(); x.im.dispose(); } st.ims.clear(); }); }
      }
      const n = cnt.get(geo) || 0;
      e.im.setMatrixAt(n, o.matrixWorld);
      _yv.setFromMatrixPosition(o.matrixWorld);
      if (!n) { e.min.copy(_yv); e.max.copy(_yv); } else { e.min.min(_yv); e.max.max(_yv); }
      cnt.set(geo, n + 1);
    }
  }
  for (const [geo, e] of st.ims) {
    const n = cnt.get(geo) || 0;
    e.im.count = n; e.im.instanceMatrix.needsUpdate = true;
    if (n) {
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      e.im.boundingSphere.center.addVectors(e.min, e.max).multiplyScalar(0.5);
      e.im.boundingSphere.radius = e.min.distanceTo(e.max) * 0.5 + geo.boundingSphere.radius * 1.5 + 0.5;
    }
  }
}

const OFF = new Set(((typeof location !== 'undefined' && location.search.match(/[?&]yose3dOff=([a-z,]+)/)) || [0, ''])[1].split(','));   // 確かめ用：部品ごとに切る（ram,lad,skin,tow,kaki）
export function yose3dTick(rt, dt, sf) {
  if (YOSE3D_OFF || rt.def.dojo || rt.def.town || rt.def.noSiegeYose) return;
  const y = rt._y3 || (rt._y3 = { t: 0.5, scanT: 0, ladT: 0, ladN: 0, jobs: [], used: new Set(), towers: [], towerDone: false, kaki: null, face: null, team: null, walls: [] });
  if (!YTB_OFF) tabaInst(rt);
  if ((y.t -= dt) > 0) return;
  y.t = 1;
  // 城方と囲いの線（十秒に一度）：門の持ち主か、囲いの線の多い方。囲いの線が三つ未満なら城攻めでない（野戦の竹束は替えない）
  if ((y.scanT -= 1) <= 0) {
    y.scanT = 10;
    const A = rt.army;
    let team = sf.p7team ?? (sf.gates && sf.gates[0] ? sf.gates[0].s.team : null);
    if (team == null) { const n = [0, 0]; for (const s of A.structs) if (wallLike(s) && (s.team === 0 || s.team === 1)) n[s.team]++; team = Math.max(n[0], n[1]) >= 3 ? (n[1] >= n[0] ? 1 : 0) : null; }
    y.team = team;
    y.walls = team == null ? [] : A.structs.filter((s) => s.alive && s.seg && s.team === team && (wallLike(s) || /門|木戸|櫓/.test(s.name || '')));
    y.castle = y.walls.filter(wallLike).length >= 3;
    // 12/29 K1818 ?siege1227=1：柵・土塁の砦（野田福島・墨俣ほか）も、siege1227.js の見立ての線（s27.fort）で井楼・走り櫓・掻楯を出す。s27 は旗の時だけ在る
    const s27 = sf.s27;
    if (!y.castle && s27 && s27.walls && s27.walls.length >= 4) { y.team = team = s27.team; y.walls = s27.walls.filter((s) => s.alive && s.seg); y.castle = y.fort = y.walls.length >= 4; if (y.castle && y.scanF == null) { y.scanF = 1; y.towerDone = false; } }
  }
  if (!OFF.has('ram')) rams(rt, y, sf);
  if (!y.castle) return;
  if (!LIB) loadYose();
  if (LIB && !prepReady(y)) return;
  if (!OFF.has('lad')) ladders(rt, y, y.walls, y.team);
  if (!LIB) return;
  if (!OFF.has('skin')) skin(rt);
  if (!y.towerDone && (rt.t || 0) > 3) { y.towerDone = true; if (!OFF.has('tow')) towers(rt, y, y.walls, y.team); if (!OFF.has('kaki')) kakidate(rt, y, y.walls); }
}
