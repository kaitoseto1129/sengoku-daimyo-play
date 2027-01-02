// K786（kaito 12/06 docs/kaito_corpse_1206.md・受入条件23項）：戦死体の欠損（首・腕・脚）。App Store 向け（27章 APP_STORE_PROFILE）の範囲だけ。
//   7章「前もって作る型」：動いている時に形を切らない。①元の部位を隠す（7-2 の「骨の Scale を0」＝その骨と子の骨の行列を継ぎ目の一点へ縮める）
//   ②断面のふた（低ポリ・暗い血色・材質一つ）③切れた部位の形を Pool から ④短い血しぶき ⑤今の倒れの動き（Ragdoll は使わない）。
//   陣笠は体の形でなく別の笠（倒れ際に地へ落ちる今の作り）なので、切れた頭は笠無し。形は今の足軽の形（K697 ashigaru.glb）から Blender で切り出した物（tools/k786_gore.py → src/bin/k786_gore.bin）。0 から組まない。
//   起きるのは、刃の斬り（袈裟・逆袈裟・横・薙ぎ）が甲冑の無い所に入り、相手が崩れている・重い一撃の時だけ（9章）。槍の突き・弓・鉄砲・馬・打撃では起きない（6章）。
//   見えない所（30m の外）・本人・馬上・名のある将・血「控えめ／なし」では起きない（28章）。数は全戦死の首 2%・手足 6% まで（3章の目安）。
//   点・ボーナス・カメラの寄り・スローは無い（4章）。?k786=0 で前のまま（比べる時だけ）。
import * as THREE from 'three';
import { GLTFLoader } from './glb_loader.js';
import { assetBytes } from './bin_assets.js';
import { S } from './settings.js';
import { K697, k697Material } from './k697_body.js';

export const K786_ON = !(typeof location !== 'undefined' && /[?&]k786=0\b/.test(location.search));
// 確かめだけ：?k786force=1 で崩れ・割合・間の決まりを外し、近い刃の斬りの死を全部欠損にする（写真を撮る時だけ。遊びでは使わない）
const FORCE = typeof location !== 'undefined' && /[?&]k786force=1\b/.test(location.search);
export const K786_PROFILE = 'APP_STORE';   // 27章：iOS は App Store の作りだけ（HIGH_GORE は入れない）
const BLADE = new Set(['kesa', 'gyaku', 'yoko', 'sweep']);
const SHARE = { head: 0.02, limb: 0.06 };   // 全戦死に対する上限（3章：首 1〜3%・手足 5〜8%）
const POOL_N = { head: 3, arm: 4, leg: 4 };
const NEAR = 30;                            // カメラから 30m の内だけ（9章 DistanceFromCamera）

const G = { ready: false, loading: null, geo: {}, cutMat: null, skinMat: null, pool: { head: [], arm: [], leg: [] }, live: [] };

export function k786Load() {
  if (!K786_ON) return null;
  return G.loading || (G.loading = (async () => {
    const buf = await assetBytes('k786_gore');
    const g = await new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      let k = null;
      for (let p = o; p && !k; p = p.parent) k = (/k786_(head|arm|leg|cap)/.exec(p.name) || [])[1] || null;
      if (!k) return;
      const cut = /cut/.test(o.material?.name || '');
      if (cut) G.cutMat = o.material;
      if (k === 'cap') { G.geo.cap = o.geometry; return; }
      (G.geo[k] || (G.geo[k] = [])).push({ geo: o.geometry, cut });
    });
    if (G.cutMat) { G.cutMat.color.setRGB(0.085, 0.012, 0.01); G.cutMat.roughness = 0.45; G.cutMat.metalness = 0; }
    G.ready = !!(G.geo.cap && G.geo.head && G.geo.arm && G.geo.leg && G.cutMat);
  })().catch((e) => { G.err = String(e && e.message || e).slice(0, 200); }));
}
if (K786_ON && typeof window !== 'undefined') setTimeout(() => k786Load(), 0);

function skinMat() {
  if (G.skinMat) return G.skinMat;
  let map = null;
  K697.src?.traverse((o) => { if (!map && o.isSkinnedMesh && o.material?.map) map = o.material.map; });
  G.skinMat = new THREE.MeshStandardMaterial({ map, color: map ? 0xffffff : 0x8a7560, roughness: 0.85, metalness: 0 });
  G.skinMat.name = 'k786_skin';
  return G.skinMat;
}

// 切れた部位の形（Pool）。一つの Group に、肌の面と切り口の面（暗い血色）の二つを持つ
function takePiece(kind) {
  const P = G.pool[kind];
  for (const p of P) if (!p.userData.busy) { p.userData.busy = true; return p; }
  if (P.length >= POOL_N[kind]) return null;
  const grp = new THREE.Group(); grp.name = 'k786_' + kind;
  for (const part of G.geo[kind]) {
    const m = new THREE.Mesh(part.geo, part.cut ? G.cutMat : skinMat());
    m.castShadow = true; m.receiveShadow = true;
    grp.add(m);
  }
  grp.userData.busy = true; P.push(grp);
  return grp;
}
function freePiece(p) { p.removeFromParent(); p.userData.busy = false; }

// 隠す骨の行列を継ぎ目の一点へ縮める（7-2 骨の Scale を0）。描き手が Skeleton.update を呼ぶたびに、その人の骨の絵の後で直す
function collapse(sk, h) {
  const u = h.u, C = u && u.k786cut;
  if (h._k786u && h._k786u !== u) cleanHuman(h);
  if (!C || !C.bone) return;
  if (sk._k786for !== C) {
    sk._k786for = C; const idx = [];
    for (let i = 0; i < sk.bones.length; i++) {
      let b = sk.bones[i];
      for (let d = 0; b && d < 9; d++, b = b.parent) if (b === C.bone) { idx.push(i); break; }
    }
    sk._k786idx = idx;
  }
  const e = C.bone.matrixWorld.elements, out = sk.boneMatrices, I = sk._k786idx;
  for (let k = 0; k < I.length; k++) {
    const o = I[k] * 16;
    out.fill(0, o, o + 12); out[o + 12] = e[12]; out[o + 13] = e[13]; out[o + 14] = e[14]; out[o + 15] = 1;
  }
  if (sk.boneTexture) sk.boneTexture.needsUpdate = true;
}
function wrapSkeletons(h) {
  h.root.traverse((o) => {
    if (!o.isSkinnedMesh || !o.skeleton || o.skeleton._k786) return;
    const sk = o.skeleton, base = sk.update;
    sk._k786 = true;
    sk.update = function () { base.call(this); collapse(this, h); };
  });
}
// 使い回しで別の兵に貸した人は、ふたと隠した物を元へ戻す
function cleanHuman(h) {
  if (h._k786cap) { h._k786cap.removeFromParent(); h._k786cap = null; }
  if (h._k786hid) { for (const o of h._k786hid) o.visible = true; h._k786hid = null; }
  h._k786u = null;
}

function army786(army) { return army.k786s || (army.k786s = { kills: 0, intact: 0, head: 0, arm: 0, leg: 0, lastT: -99, blocked: { blood: 0, far: 0, weapon: 0, armor: 0, state: 0, share: 0, who: 0 } }); }

// 死に方を決める（5章 DeathType）。欠損でない者は INTACT のまま
function decide(army, t, src) {
  const K = army786(army), B = K.blocked;
  const L = t.lastHit || {};
  if (S.blood !== 'on' || army.hideBlood) { B.blood++; return null; }
  if (t.isPlayer || t.mounted || t.isStruct || t.civ || t.type === 'busho' || t.type === 'dummy' || t.type === 'porter' || (t.name && !t.isSub) || t.isTaisho || t.death?.floor || t.death?.aid || t.dying) { B.who++; return null; }
  if (!(t.camD < NEAR) || !t.human || !t.human.bones) { B.far++; return null; }
  // 切り出した形は陣笠の足軽（K697 ashigaru）の物。首は陣笠の者だけ（兜の侍に足軽の頭を出さない）。小袖の者は出さない
  const H = t.human, jin = (t.look?.hat || '').startsWith('jingasa');
  if (H.k697z || t.look?.kosode) { B.who++; return null; }
  const bk = t._bk && army.time - t._bk.t < 1.5 ? t._bk : null;
  const sw = src?.wpnKind || src?.lookWeapon || src?.weapon;
  if (!BLADE.has(L.wkind) || bk?.spear || sw === 'spear' || src?.type === 'gun' || src?.type === 'bow' || bk && (bk.kind === 'gun' || bk.kind === 'arrow')) { B.weapon++; return null; }
  if (L.res === 'armor') { B.armor++; return null; }
  // 9章 TargetState：崩れた・膝をついた・重い一撃・甲冑の無い者だけ。ふつうに立った者への軽い一撃では起きない
  const unarmored = !!t.look?.kosode || L.res === 'flesh' && (t.look?.tier || 0) < 1 && L.part !== 'torso';
  const broken = (t.stagger > 0) || t.downed || L.kind === 'kneel' || L.kind === 'tumble' || army.time - (t.lastKneelT ?? -99) < 2;
  if (!FORCE && !(L.heavy || (L.severity ?? 0) > 0.7 || broken || unarmored)) { B.state++; return null; }
  if (army.time - K.lastT < (FORCE ? 0.3 : 4)) { B.state++; return null; }
  const part = L.part;
  let type = null, p = 0;
  if (part === 'neck' && jin) { type = 'head'; p = 0.5; }
  else if (part === 'head' && jin) { type = 'head'; p = 0.2; }
  else if (part === 'arm') { type = 'arm'; p = 0.45; }
  else if (part === 'thigh' || part === 'leg') { type = 'leg'; p = 0.35; }
  if (!type) { B.weapon++; return null; }
  const n = Math.max(1, K.kills);
  if (!FORCE && (type === 'head' ? K.head / n >= SHARE.head : (K.arm + K.leg) / n >= SHARE.limb)) { B.share++; return null; }
  if (!FORCE && Math.random() >= p) { B.state++; return null; }
  const side = (L.side || t.fall || 1) > 0 ? 'Right' : 'Left';
  return { type, side };
}

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);

// army.kill の終わりで呼ぶ（倒れの姿が決まった後）
export function k786Kill(army, t, src) {
  if (!K786_ON || t.isStruct || t.type === 'dummy') return;
  const K = army786(army); K.kills++;
  if (!G.ready) { if (!G.loading) k786Load(); K.intact++; return; }
  const d = decide(army, t, src);
  if (!d) { K.intact++; return; }
  const h = t.human, BN = h.bones;
  const cutN = d.type === 'head' ? 'Head' : d.type === 'arm' ? d.side + 'ForeArm' : d.side + 'Leg';
  const parN = d.type === 'head' ? 'Neck' : d.type === 'arm' ? d.side + 'Arm' : d.side + 'UpLeg';
  const bone = BN[cutN], par = BN[parN];
  if (!bone || !par || bone.parent !== par && !(d.type === 'arm' && bone.parent?.parent === par)) { K.intact++; K.blocked.who++; return; }
  if (h._k786u && h._k786u !== t) cleanHuman(h);
  K[d.type]++; K.lastT = army.time;
  t.k786cut = { type: d.type, side: d.side, bone, at: army.time };
  t.deathType = d.type === 'head' ? 'HEAD_SEVERED' : (d.type === 'arm' ? 'ARM_' : 'LEG_') + d.side.toUpperCase();
  h._k786u = t;
  wrapSkeletons(h);
  // 隠す部位に付いた物（兜・面・笠・手の物）を隠す。使い回しの時に戻す
  const hid = h._k786hid = [];
  bone.traverse((o) => { if (o !== bone && !o.isBone && o.visible && !o.isSkinnedMesh) { o.visible = false; hid.push(o); } });
  if (d.type === 'arm') army.dropWeapon?.(t);
  // 首：膝から崩れる（10章）。手足は今の倒れのまま
  if (d.type === 'head' && t.death && !t.death.floor) { t.death.kind = 'crumple'; t.death.fwd = true; }
  // 断面のふた（親の骨に付ける。骨の座標は cm なので、世界の大きさへ割り戻す）
  par.updateWorldMatrix(true, false);
  const ps = _w.setFromMatrixScale(par.matrixWorld).x || 1;
  const e = bone.matrix.elements;
  _v.set(e[12], e[13], e[14]);
  const cap = new THREE.Mesh(G.geo.cap, G.cutMat);
  cap.name = 'k786_cap';
  cap.position.copy(_v);
  cap.quaternion.setFromUnitVectors(_up, _v.clone().normalize());
  const r = (d.type === 'head' ? 0.062 : d.type === 'arm' ? 0.045 : 0.058) / ps;
  cap.scale.set(r, r, r);
  cap.castShadow = false; cap.receiveShadow = true; cap.frustumCulled = false;
  par.add(cap); h._k786cap = cap;
  // 切れた部位の形を Pool から出し、継ぎ目の所から地へ落とす（遠くへ飛ばさない・転がり続けない）
  bone.updateWorldMatrix(true, false);
  const J = new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld);
  const piece = takePiece(d.type);
  let nx = 0, nz = 0;
  if (src?.pos) { nx = t.pos.x - src.pos.x; nz = t.pos.z - src.pos.z; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; }
  if (piece) {
    const sc = K697.height / Math.max(0.5, K697.raw || 1.95) * (t.mesh?.scale?.y || 1);
    piece.scale.set(d.side === 'Left' && d.type !== 'head' ? -sc : sc, sc, sc);
    piece.position.copy(J);
    const yaw = Math.random() * 6.283;
    // 寝かせた向き：頭は横に倒し、脚は脛を横へ、腕はそのまま（T 字の形で横に伸びている）
    const end = new THREE.Quaternion().setFromEuler(new THREE.Euler(d.type === 'leg' ? Math.PI / 2 : d.type === 'head' ? 0.15 : 0, yaw, d.type === 'head' ? (Math.random() < 0.5 ? 1.35 : -1.35) : 0, 'YXZ'));
    const start = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
    piece.quaternion.copy(start);
    const sp = d.type === 'head' ? 0.9 : d.type === 'arm' ? 0.7 : 0.35;
    const rest = d.type === 'head' ? 0.11 * sc : d.type === 'leg' ? 0.07 * sc : 0.05 * sc;
    army.scene.add(piece);
    let vx = nx * sp + (Math.random() - 0.5) * 0.3, vz = nz * sp + (Math.random() - 0.5) * 0.3, vy = d.type === 'head' ? 1.1 : 0.6;
    // 首：体は前へ膝から崩れる。頭はその頭の先（足元から体一つ分ほど前）へ 0.6 秒で落とす（遠くへ飛ばさない）
    if (d.type === 'head') {
      const hd = t.heading || 0, T = 0.6, L = 1.45 * sc / 0.78;
      const lx = t.pos.x + Math.sin(hd) * L + (Math.random() - 0.5) * 0.25, lz = t.pos.z + Math.cos(hd) * L + (Math.random() - 0.5) * 0.25;
      const ly = army.world.heightAt(lx, lz) + rest;
      vx = (lx - J.x) / T; vz = (lz - J.z) / T; vy = (ly - J.y + 4.9 * T * T) / T;
    }
    G.live.push({ piece, t: 0, vx, vz, vy, start, end, rest, landed: false, army, life: 15 + Math.random() * 15, u: t, gush: d.type === 'head' ? [0.15, 0.45] : [0.2], at: J.clone(), nx, nz });
  }
  // 短い血しぶき（18章：首 0.2〜0.8 秒の強い出血の後すぐ弱く・手足は一度の後は滴り）
  army.burst?.(J.x, J.y, J.z, d.type === 'head' ? 9 : 6, 'blood', nx, nz, t.pos.y);
  // まわりの一人か二人が一瞬ひるむ（20章：反応は1〜3人まで・全員が一斉に見ない）。士気は部隊ごとの出来事で少し（21章）
  let n = 0;
  army.forNear?.(t.pos.x, t.pos.z, 6, (o) => {
    if (n >= 2 || o === t || !o.alive || o.gone || o.isPlayer || o.team !== t.team || o.mounted || o.atk || o.swing || o.bind || o.downed || o.fleeing || o.climb || o.perch) return;
    n++; o.pauseT = Math.max(o.pauseT || 0, army.time + 0.6 + Math.random() * 0.5); o.k786Saw = army.time;
    if (t.group?.morale > 40 && !o.group?.noRout) o.confused = Math.max(o.confused || 0, 0.8);
  });
  if (t.group) t.group.morale -= 2;
}

// 毎コマ：切れた部位の落ち・血の残り・片付け（見ていない間に Pool へ返す）
export function k786Tick(army, dt) {
  if (F59_HEAP) heapNearSink(army);
  if (!G.live.length) return;
  for (let i = G.live.length - 1; i >= 0; i--) {
    const L = G.live[i], p = L.piece;
    L.t += dt;
    if (L.gush.length && L.t >= L.gush[0]) { L.gush.shift(); army.burst?.(L.at.x, L.at.y - 0.05, L.at.z, 3, 'blood', L.nx, L.nz, L.u.pos.y); }
    if (!L.landed) {
      L.vy -= 9.8 * dt;
      p.position.x += L.vx * dt; p.position.z += L.vz * dt; p.position.y += L.vy * dt;
      const gy = army.world.heightAt(p.position.x, p.position.z) + L.rest;
      const k = Math.min(1, L.t / 0.45);
      p.quaternion.slerpQuaternions(L.start, L.end, k);
      if (p.position.y <= gy && L.vy < 0) {
        p.position.y = gy; p.quaternion.copy(L.end); L.landed = true;
        if (S.blood === 'on' && !army.hideBlood) army.stain?.(p.position.x, p.position.z, 0.22 + Math.random() * 0.12, 90);
      }
    }
    if (L.army !== army) { freePiece(p); G.live.splice(i, 1); continue; }
    const old = L.t > L.life;
    if (old && (L.t > 60 || L.u.gone || !inView(army, p.position))) { freePiece(p); G.live.splice(i, 1); }
  }
}
function inView(army, pos) {
  const f = army._viewFrustum, v = army._groundView;
  if (!f || !v) return false;
  if ((pos.x - v.x) ** 2 + (pos.z - v.z) ** 2 > 60 * 60) return false;
  const s = G._sph || (G._sph = new THREE.Sphere(new THREE.Vector3(), 0.6));
  s.center.copy(pos);
  return f.intersectsSphere(s);
}

// 戦の終わり・作り直し：出ている部位を全部 Pool へ
export function k786Reset() {
  for (const L of G.live) freePiece(L.piece);
  G.live.length = 0;
}
export function k786Stats(army) { const K = army?.k786s; return K ? { ...K, blocked: { ...K.blocked }, live: G.live.length, pool: Object.fromEntries(Object.entries(G.pool).map(([k, v]) => [k, v.length])), ready: G.ready, err: G.err || null } : { ready: G.ready, err: G.err || null }; }

// ---- K786 11（13章 STAGE_3〜4・14章・15章）：遠くの亡骸の群れ ----
//   片付ける亡骸（数の上限・霧の外・沈めた後＝army_ground.js clearCorpse。どれも見ていない時だけ）を、遠い（30m 先）所では
//   消しっぱなしにせず、7m の升に二体たまったら「亡骸の群れ」（今の足軽の形を Blender で倒れた三人に曲げて焼いた物・tools/k786_heap.py）を一つ置く。
//   群れは一つの InstancedMesh（描く回数 1・形 47KB を一度読むだけ・最大 HEAP_N）。置いた升の周りの落とし物（槍・笠・旗）は見ていない物から片付ける（個別に残さずまとめる）。
//   目の前では置かない・消さない（15章）。いっぱいの時は見ていない一番古い群れを使い回す。?k786heap=0 で前のまま（消しっぱなし）
const HEAP_ON = K786_ON && !(typeof location !== 'undefined' && /[?&]k786heap=0\b/.test(location.search));
const HEAP_MAT = !(typeof location !== 'undefined' && /[?&]k1212hp=0\b/.test(location.search));
const HEAP_N = 32, HEAP_CELL = 7, HEAP_NEAR = 30;
const K1459H = !(typeof location !== 'undefined' && /[?&]k1459h=0\b/.test(location.search));
const _hup = new THREE.Vector3(0, 1, 0), _hn = new THREE.Vector3(), _yq = new THREE.Quaternion();
const H = { geo: null, loading: null, mesh: null, army: null, cells: new Map(), slots: [], next: 0 };
function heapLoad() {
  return H.loading || (H.loading = (async () => {
    const buf = await assetBytes('k786_heap');
    const g = await new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
    g.scene.traverse((o) => { if (o.isMesh && !H.geo) H.geo = o.geometry; });
  })().catch((e) => { H.err = String(e && e.message || e).slice(0, 200); }));
}
if (HEAP_ON && typeof window !== 'undefined') setTimeout(() => heapLoad(), 0);
const _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _hq = new THREE.Quaternion(), _he = new THREE.Euler();
function heapMesh(army) {
  if (H.mesh && H.army === army) return H.mesh;
  if (H.mesh) k786HeapReset();
  // 12/12 クラウド 長篠城の持ち主（1.11 見た目の崩れ・15:45〜19:50 の「甲冑の無い肌色の平たい人形」）：群れの形は足軽の体の升（UV）のままなのに、
  //   材質は升の生の絵（skinMat＝肌・青い下地のまま）で、遠くに置いた群れへ近づくと裸の人形が三人寝て見えた。
  //   生きた足軽と同じ材質（k697Material・升ごとに小袖・漆の色へ差し替える）を使う。形・色の値は変えない（選ぶ材質だけ）。?k1212hp=0 で前
  const hp = HEAP_MAT && K697.baseMat ? k697Material(null, null, false, 0, 0) : skinMat();
  const m = new THREE.InstancedMesh(H.geo, hp, HEAP_N);
  m.name = 'k786_heap'; m.count = 0; m.castShadow = false; m.receiveShadow = true;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  army.scene.add(m); H.mesh = m; H.army = army;
  return m;
}
// 12/13 F20（?f20comp・battle_programs.js）：群れの束と同じ形・同じ材質の見本（支度で組んでおく。d15 44〜54秒に 28〜30ms で後組みされていた）。描く物は増やさない
export async function heapProgramSample() {
  if (!HEAP_ON) return null;
  await heapLoad();
  if (!H.geo) return null;
  const hp = HEAP_MAT && K697.baseMat ? k697Material(null, null, false, 0, 0) : skinMat();
  const m = new THREE.InstancedMesh(H.geo, hp, 1);
  m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
  return m;
}
// army_ground.js clearCorpse から：片付ける亡骸を群れの升へ数える
export function k786Heap(army, u) {
  if (!HEAP_ON || !u || u.mounted || u.isPlayer || u.isStruct || u.type === 'dummy' || !u.death || u.death.floor || u.perch || u.climb) return;
  if (!H.geo) { heapLoad(); return; }
  const v = army._groundView || army.playerUnit?.pos, p = army.playerUnit?.pos || v;
  if (!v) return;
  // 12/27 兵の帳（?heichou=1・決まり 4・22）：振り向いた先の亡骸を消しっぱなしにしない。帳の陰だけ army._heapNear＝15m（heichou_army.js・trimCorpses が 15m 内は片付けない）。既定は 30m のまま
  const x = u.pos.x, z = u.pos.z, hn = army._heapNear || HEAP_NEAR;
  if ((x - v.x) ** 2 + (z - v.z) ** 2 < hn * hn || (x - p.x) ** 2 + (z - p.z) ** 2 < hn * hn) return;
  const W = army.world;
  if (W.inWaterAt?.(x, z) || Math.abs(u.pos.y - W.heightAt(x, z)) > 0.6) return;   // 床・石垣・櫓の上の亡骸は群れにしない
  heapCell(army, x, z, u.heading || 0);
}
// 12/28 兵の帳（?heichou=1・決まり 4・22）：体の無いまま帳で倒れた者の亡骸を群れの升へ。目の前に出ないよう、映る所（inView）と近くは false を返す（戦の側が後で渡し直す）
export function k786HeapAt(army, x, z, head) {
  if (!HEAP_ON || !army?.world) return true;
  if (!H.geo) { heapLoad(); return false; }
  const v = army._groundView || army.playerUnit?.pos, p = army.playerUnit?.pos || v;
  if (!v) return false;
  const hn = army._heapNear || HEAP_NEAR;
  if ((x - v.x) ** 2 + (z - v.z) ** 2 < hn * hn || (x - p.x) ** 2 + (z - p.z) ** 2 < hn * hn) return false;
  const W = army.world;
  if (W.inWaterAt?.(x, z)) return true;   // 水の中は残さない（帳の数は残る）
  if (inView(army, _v.set(x, W.heightAt(x, z) + 0.4, z))) return false;
  heapCell(army, x, z, head || 0, true);
  return true;
}
function heapCell(army, x, z, head, fromLedger) {
  const W = army.world;
  if (H.army !== army) { k786HeapReset(); H.army = army; }
  const key = Math.floor(x / HEAP_CELL) * 4096 + Math.floor(z / HEAP_CELL);
  let c = H.cells.get(key);
  if (!c) H.cells.set(key, c = { n: 0, x: 0, z: 0, slot: -1, head: 0 });
  c.n++; c.x += x; c.z += z; c.head += head;
  const K = army786(army); if (fromLedger) K.heapLedger = (K.heapLedger || 0) + 1; else K.heapBodies = (K.heapBodies || 0) + 1;
  if (c.n < 2 || c.slot >= 0) return;
  const m = heapMesh(army);
  let slot = m.count < HEAP_N ? m.count++ : -1;
  if (slot < 0) {
    // いっぱい：見ていない一番古い群れを使い回す（目の前で消さない）
    for (let k = 0; k < HEAP_N && slot < 0; k++) {
      const s = (H.next + k) % HEAP_N, o = H.slots[s];
      if (o && !inView(army, _v.set(o.x, o.y + 0.4, o.z))) { slot = s; H.next = (s + 1) % HEAP_N; if (o.cell) o.cell.slot = -1; }
    }
    if (slot < 0) return;
  }
  const cx = c.x / c.n, cz = c.z / c.n, cy = W.heightAt(cx, cz) - 0.04;
  // 斜面に沿わせる（升の四隅の高さから傾き）
  const gx = W.heightAt(cx + 1, cz) - W.heightAt(cx - 1, cz), gz = W.heightAt(cx, cz + 1) - W.heightAt(cx, cz - 1);
  const sc = K697.height / Math.max(0.5, K697.raw || 1.95);
  // K1459（テスター 12/25 b18・岩村の段7 の宙の茶色い塊）：上の式は傾きの向きが逆（上がる側で形が下がる）うえ、向き（yaw）の内側で傾けていたので、
  //   急な山肌で三人の群れの端が地面から 1〜3m 宙に出た。地面の法線へ寝かせ、向きはその面の上で回す（形・材質・数は同じ）。?k1459h=0 で前
  if (K1459H) {
    const hx = W.heightAt(cx + 1.5, cz) - W.heightAt(cx - 1.5, cz), hz = W.heightAt(cx, cz + 1.5) - W.heightAt(cx, cz - 1.5);
    _hq.setFromUnitVectors(_hup, _hn.set(-hx / 3, 1, -hz / 3).normalize()).multiply(_yq.setFromAxisAngle(_hup, c.head / c.n + key % 7));
  } else _hq.setFromEuler(_he.set(Math.atan(gz / 2), c.head / c.n + key % 7, -Math.atan(gx / 2), 'YXZ'));
  _s.set(sc, sc, sc);
  m.setMatrixAt(slot, _m.compose(_v.set(cx, cy, cz), _hq, _s));
  m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere();
  H.slots[slot] = { x: cx, y: cy, z: cz, cell: c }; c.slot = slot;
  K.heap = (K.heap || 0) + 1;
  // 升の周りの落とし物は、見ていない物から片付ける（群れの形にまとめる）
  const L = army.litter;
  if (L) for (const o of L) {
    if (o.userData.groundFadeAt != null) continue;
    if ((o.position.x - cx) ** 2 + (o.position.z - cz) ** 2 > 3.5 * 3.5 || inView(army, o.position)) continue;
    o.userData.groundFadeAt = army.time; K.heapLitter = (K.heapLitter || 0) + 1;
  }
}
// 12/19 F59（?f59heap=1・既定は切・1.11 見た目の崩れ／黒い三角）：亡骸の群れは遠く（30m 先）に置く粗い形（三人で 1187 頂点）で、
//   本人がそこまで歩くと、肌色と黒の大きな三角の破片が地面に散らばって見える（箕作 300 秒・カメラから 3.9m）。
//   本人かカメラが 20m より近づいたら少しずつ地面へ沈め、12m で土の下へ（亡骸の片付けの「沈める」と同じ見え方）。
//   離れても見えている間は戻さない（目の前で生えない）。見ていない時に 20m より離れたら元の高さへ戻す。形・材質・描く回数は同じ
const F59_HEAP = typeof location !== 'undefined' && /[?&]f59heap=[12](&|$)/.test(location.search);
// 12/19 F59（?f59heap=2・既定は切・司令塔「沈めると『近づくと消える』に見える恐れ」）：沈める代わりに、24m より近い群れだけ近く用の細かい形へ替える。
//   近く用は同じ台本（tools/k786_heap.py・今の足軽の形から Blender で倒れた三人を焼く）を TRIS=4000 で焼いた物（三人で 12000 三角・src/bin/k786_heap_near.bin 344KB）。
//   置き場・向き・材質は同じ。近い群れがある間だけ描く回数が一つ増える。28m より離れたら遠く用へ戻す
const F59_HEAP2 = typeof location !== 'undefined' && /[?&]f59heap=2(&|$)/.test(location.search);
const N2 = { geo: null, loading: null, mesh: null, failAt: -1e9 };
function nearLoad() {
  if (!N2.loading && performance.now() - N2.failAt < 10000) return null;   // 読めなかった時は十秒おいて読み直す（一度の失敗で遠く用のままにしない）
  return N2.loading || (N2.loading = (async () => {
    const buf = await assetBytes('k786_heap_near');
    const g = await new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
    g.scene.traverse((o) => { if (o.isMesh && !N2.geo) N2.geo = o.geometry; });
  })().catch(() => { N2.loading = null; N2.failAt = performance.now(); /* 読めない間は遠く用のまま */ }));
}
function heapNearSwap(army, m) {
  if (!N2.geo) { nearLoad(); return; }
  if (!N2.mesh || N2.mesh.parent !== army.scene || N2.mesh.material !== m.material) {
    if (N2.mesh) { N2.mesh.removeFromParent(); N2.mesh.dispose(); }
    const n = new THREE.InstancedMesh(N2.geo, m.material, HEAP_N);
    n.name = 'k786_heap_near'; n.count = 0; n.castShadow = false; n.receiveShadow = true; n.frustumCulled = false;
    n.instanceMatrix.setUsage(THREE.DynamicDrawUsage); army.scene.add(n); N2.mesh = n;
  }
  const n = N2.mesh, v = army._groundView, p = army.playerUnit?.pos;
  let k = 0, changed = false;
  for (let i = 0; i < m.count; i++) {
    const o = H.slots[i];
    if (!o) continue;
    if (!o.mat) { o.mat = new Float32Array(16); m.getMatrixAt(i, _hm); o.mat.set(_hm.elements); }
    let d2 = Infinity;
    if (v) d2 = Math.min(d2, (o.x - v.x) ** 2 + (o.z - v.z) ** 2);
    if (p) d2 = Math.min(d2, (o.x - p.x) ** 2 + (o.z - p.z) ** 2);
    const near = d2 < (o.near ? 28 * 28 : 24 * 24);
    if (near !== !!o.near) { o.near = near; _hm.fromArray(o.mat); if (near) _hm.elements[13] -= 60; m.setMatrixAt(i, _hm); changed = true; }
    if (near) { _hm.fromArray(o.mat); n.setMatrixAt(k++, _hm); }
  }
  if (changed) m.instanceMatrix.needsUpdate = true;
  if (k !== n.count || changed || k) { n.count = k; n.instanceMatrix.needsUpdate = true; }
  n.visible = k > 0;
}
const _hm = new THREE.Matrix4();
function heapNearSink(army) {
  const m = H.mesh;
  if (!m || H.army !== army || !m.count) return;
  const t = army.time || 0;
  if (t - (H.sinkAt || 0) < 0.1 && t >= (H.sinkAt || 0)) return;
  H.sinkAt = t;
  if (F59_HEAP2) { heapNearSwap(army, m); return; }
  const v = army._groundView, p = army.playerUnit?.pos;
  if (!v && !p) return;
  let changed = false;
  for (let i = 0; i < m.count; i++) {
    const o = H.slots[i];
    if (!o) continue;
    let d2 = Infinity;
    if (v) d2 = Math.min(d2, (o.x - v.x) ** 2 + (o.z - v.z) ** 2);
    if (p) d2 = Math.min(d2, (o.x - p.x) ** 2 + (o.z - p.z) ** 2);
    const want = Math.max(0, Math.min(1, (20 - Math.sqrt(d2)) / 8)), cur = o.sink || 0;
    let next = cur;
    if (want > cur) next = want;
    else if (want < cur && !inView(army, _v.set(o.x, o.y + 0.4, o.z))) next = want;
    if (next === cur) continue;
    o.sink = next;
    m.getMatrixAt(i, _hm); _hm.elements[13] = o.y - next * 0.9; m.setMatrixAt(i, _hm); changed = true;
  }
  if (changed) m.instanceMatrix.needsUpdate = true;
}
export function k786HeapReset() {
  if (N2.mesh) { N2.mesh.removeFromParent(); N2.mesh.dispose(); N2.mesh = null; }
  if (H.mesh) { H.mesh.removeFromParent(); H.mesh.dispose(); H.mesh = null; }
  H.army = null; H.cells.clear(); H.slots.length = 0; H.next = 0;
}
