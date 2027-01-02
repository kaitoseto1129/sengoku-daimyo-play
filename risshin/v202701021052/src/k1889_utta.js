// K1889（aimi 12/31「船の上から鉄砲で敵を撃っても当たったのか当たってないのかわからないから、その撃った先を毎回アップにして見せるようにして」）
//   撃った瞬間から、今のカメラ一つのまま視野を絞りながら弾の着く所へ向け、着いた所を一秒ほど画の真ん中に大きく見せて、元の画へ戻す。
//   当たりは撃たれた兵、舟は舷に散る木くず、海は水柱。二つ目の画は描かない（描く回数は増えない）。字・釦は足さない。
//   仕組み：いつものカメラ（player_camera.js）が決めた画を「元の画」として毎コマ控え、その上に重ねて描く。次のコマの頭で元の画へ戻すので、
//   カメラの追い・狙いの向き（yaw・pitch）・照準には触らない＝戻った時の狙いは撃つ前と同じ所。
//   既定で入るのは甲板から撃つ戦だけ（自分の乗る舟 rt.flags.deckShip を立てる戦＝今は第二次木津川口の一つ）。陸の戦は ?k1889=1 で同じ仕組みを試せる。?k1889=0 で前。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { reduceMotion } from './settings.js';
import { projectileCover } from './projectile_cover.js';
import { isNoRender } from './world_common.js';
import { MOCAP, tiltAt, dieClock } from './mocap_data.js';

const Q = globalThis.location?.search || '';
const OFF = /[?&]k1889=0(&|$)/.test(Q), ALL = /[?&]k1889=1(&|$)/.test(Q);
const onDeck = (rt) => !!rt.flags?.deckShip;
export const uttaOn = (rt) => { SEA = !!rt && onDeck(rt); MOCAP.stand = SEA && !OFF; return !OFF && !!rt && !rt.def?.town && !rt.def?.dojo && (ALL || SEA); };

const HOLD = 1.0;          // 着いた所を見せる間（秒）
const T_IN = 0.32;         // 寄る間（向きが大きく違う時は下の速さの上限で延びる）
const T_OUT = 0.45;        // 戻る間
const RATE = 1.9;          // 向きを変える速さの上限（ラジアン/秒＝約 109 度）
const FOV_MIN = 4.5;       // 絞りの下限（度）
const WAIT = 2.2;          // 着くまで待つ上限（秒）

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _hit = { x: 0, y: 0, z: 0, kind: '' };
const ss = (k) => k * k * (3 - 2 * k);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function state(p) {
  return p.k89 || (p.k89 = {
    reel: null, reelOn: false, reelQ: new THREE.Quaternion(), hurt: false,
    on: false, back: false, landed: false, applied: false, still: false, t: 0, e: 0, landT: 0, h: 4.5, yaw0: 0, pitch0: 0, hp0: 0, weapon: '', ball: null, bp: new THREE.Vector3(),
    victim: null, boat: null, boatOff: new THREE.Vector3(), from: new THREE.Vector3(), up: 0.9, fwd: 5, want: new THREE.Vector3(), at: new THREE.Vector3(),
    q: new THREE.Quaternion(), base: { aspect: 1.6, p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50, near: 0.35, vy: 0, matrixWorld: new THREE.Matrix4() }, foeT: 0, foe: false, ov: { p: new THREE.Vector3(), q: new THREE.Quaternion() }, dp: new THREE.Vector3(), fx: '', fxDir: new THREE.Vector3(), dq: new THREE.Quaternion(), p0: new THREE.Vector3(), sp: new THREE.Vector3(), sq: new THREE.Quaternion(), hk: 1, eb: 1, q0: new THREE.Quaternion(), crew: [], crewN: 0, fog: null, fogOn: false, big: 1, splint: null, splintAt: -9, log: null,
  });
}

// 寄せて見せる所（戦の定義の遠い形の決めが、ここの近くだけ近い形にする）
//   army.k89on＝見せている間・army.k89deck＝甲板から撃つ戦（映っている兵・亡骸を遠さで隠さない印。units.js・army_ground.js が読む）
export const uttaCrew = { tick: null };   // 着いた所の舟の乗り手の替え（k1889_norite.js が入れる。ここから crowd_vat.js を読むと読み込みの輪になる）
export const uttaSpot = { x: 1e9, z: 1e9, pad: 0 };
function begin(p, h, want) {
  const S = state(p), u = p.u;
  if (S.applied) uttaRestore(p);
  const cont = S.on;   // 前の一発の画が残っている間の次の一発は、今の画から続ける
  S.on = true; S.back = false; S.landed = false; S.t = 0; S.landT = 0; S.h = h; S.victim = null; S.boat = null; S.ball = null;
  if (!cont) S.e = 0;
  S.yaw0 = p.yaw; S.pitch0 = p.pitch; S.hp0 = u.hp; S.weapon = p.weapon; S.foe = false; S.foeT = 0; S.up = SEA ? 2.4 : 0.9; S.fwd = 5; S.cannon = false; S.fx = ''; S.big = 1;
  S.want.copy(want); if (!cont) S.at.copy(want);
  S.still = reduceMotion(); S.hk = 1;
  if (!cont) { S.sp.copy(p.rt.camera.position); S.sq.copy(p.rt.camera.quaternion); }   // 撃った時の画（動きを減らす設定はこの向きのまま絞る）
  S.log = { t: p.rt.t, kind: 'fly' }; if (p.rt.flags) p.rt.flags._crewLodT = 0;   // 着く所の舟の乗り手は、寄り切る前に近い形にしておく
  uttaSpot.x = want.x; uttaSpot.z = want.z; uttaSpot.pad = 14; p.rt.army.k89on = S.base;   // 傷の割引（uttaHidden）が、寄せる前の目で判じるための控え
  return S;
}

// 海の面の高さ（水の無い所は null）
let SEA = false;   // 海の戦（水面は高さ 0）。begin で決める
function seaAt(W, x, z) { const h = W.heightAt(x, z), d = W.waterDepthAt ? W.waterDepthAt(x, z) : 0; return d > 0.4 ? h + d : SEA && h < -0.3 ? 0 : null; }

// 筒先から弾の行った所までに舟の胴があるか（形の三角は調べず、舟ごとの胴の箱だけを見る。撃った一発に一度だけ）
function hullOn(rt, a, b) {
  const L = rt.flags?.waterShips; if (!L) return null;
  let best = 1.0001, ship = null;
  for (const s of L) {
    const h = s.userData?.waterHull; if (!h || !s.visible || s === rt.flags.deckShip) continue;
    const r = s.rotation.y, c = Math.cos(r), n = Math.sin(r), X = s.position.x, Z = s.position.z;
    const ax = (a.x - X) * c - (a.z - Z) * n, az = (a.x - X) * n + (a.z - Z) * c, bx = (b.x - X) * c - (b.z - Z) * n, bz = (b.x - X) * n + (b.z - Z) * c;
    const top = s.position.y + (h.hw < 2 ? 1.25 : h.hw < 4 ? 3.2 : 4.6);
    let lo = 0, hi = 1;
    for (let i = 0; i < 3 && lo <= hi; i++) {
      const o = i === 0 ? ax : i === 1 ? az : a.y, e = i === 0 ? bx : i === 1 ? bz : b.y, d = e - o;
      const l = i === 0 ? -h.hw : i === 1 ? -h.length / 2 : -3, g = i === 0 ? h.hw : i === 1 ? h.length / 2 : top;
      if (Math.abs(d) < 1e-6) { if (o < l || o > g) hi = -1; continue; }
      const p0 = (l - o) / d, p1 = (g - o) / d; lo = Math.max(lo, Math.min(p0, p1)); hi = Math.min(hi, Math.max(p0, p1));
    }
    if (lo <= hi && lo > 0 && lo < best) { best = lo; ship = s; }
  }
  if (!ship) return null;
  _hit.x = a.x + (b.x - a.x) * best; _hit.y = a.y + (b.y - a.y) * best; _hit.z = a.z + (b.z - a.z) * best; _hit.kind = 'hull'; _hit.ship = ship;
  return _hit;
}

// 水柱：渡河などの水しぶき（world_ground.js spray・sprayP）と同じ粒の束から、細く高い柱と外へ開く飛沫を上げる（粒の数・描く回数は増えない）
//   前は大筒の水柱の形を借りていて、寄ると白い箱に見えた
function splashAt(p, S, x, y, z, big = 1) {
  const P = p.rt.world.sprayP;
  if (P) for (let k = 0, N = Math.min(220, P.life.length); k < N; k++) {
    const i = P.i = (P.i + 1) % P.life.length, c = k % 3 !== 0, a = Math.random() * 6.283, r = (c ? 0.09 : 0.26) * big * Math.sqrt(Math.random()), o = (c ? 0.2 : 1.4) * Math.random() * big;
    P.pos[i * 3] = x + Math.cos(a) * r; P.pos[i * 3 + 1] = y + 0.02; P.pos[i * 3 + 2] = z + Math.sin(a) * r;
    P.vel[i * 3] = Math.cos(a) * o; P.vel[i * 3 + 1] = (c ? 0.8 + Math.random() * 5.4 : 0.8 + Math.random() * 3) * Math.sqrt(big); P.vel[i * 3 + 2] = Math.sin(a) * o;
    P.life[i] = P.max[i] = Math.min(1.15, P.vel[i * 3 + 1] / 4.5 + 0.12);
  }
  p.rt.world.waveRing?.(x, y + 0.03, z);
  p.rt.army.play?.('wade', { x, z }, 0.9);
}
// 舷に散る木片（十六本を一つの形に束ね、水柱の材質を使い回す＝新しい shader を焼かない。見せる間だけ一つ描く）
function splintGeo() {
  const parts = [], c = new THREE.Color(), d = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion();
  for (let i = 0; i < 16; i++) {
    const L = 0.16 + (i * 7 % 5) * 0.06, g = new THREE.BoxGeometry(0.03 + (i % 3) * 0.012, 0.022, L), a = i * 2.4;
    d.set(Math.cos(a) * 0.8, 0.35 + (i * 5 % 7) * 0.12, Math.sin(a) * 0.8 ).normalize(); g.applyQuaternion(q.setFromUnitVectors(up, d));
    const r = 0.3 + (i * 3 % 5) * 0.09; g.translate(d.x * r, d.y * r, d.z * r);
    c.setHex(i % 4 ? 0xb98f5c : 0x6b4a2c); const n = g.attributes.position.count, k = new Float32Array(n * 3); for (let j = 0; j < n; j++) { k[j * 3] = c.r; k[j * 3 + 1] = c.g; k[j * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(k, 3)); parts.push(g);
  }
  const m = mergeGeometries(parts, false); for (const g of parts) g.dispose(); return m;
}
function splintTick(p, S) {
  const m = S.splint; if (!m) return;
  const t = p.rt.t - S.splintAt, k = t / 0.85;
  m.visible = k >= 0 && k < 1; if (!m.visible) return;
  const s = 0.45 + 1.1 * (1 - (1 - k) ** 3), o = m.userData; m.scale.setScalar(s * Math.min(1, (1 - k) * 4));
  m.position.set(o.x - o.dx * k * 0.6, o.y + k * 0.5 - k * k * 1.5, o.z - o.dz * k * 0.6);
  if (S.boat) { m.position.x += S.boat.position.x - o.sx; m.position.z += S.boat.position.z - o.sz; }   // 舟と一緒に進む（前は舟だけが先へ動き、木くずが海の上に残った）
}
// 着いた所の木くず・水柱は、画が寄り切る所に合わせて出す（寄る間に散り終えて見えないのを防ぐ。待つのは長くて四分の一秒ほど）
function showFx(p, S) {
  const k = S.fx, w = S.want, D = S.fxDir, army = p.rt.army; S.fx = '';
  if (k === 'sea') splashAt(p, S, w.x, D.y, w.z, S.big);
  else if (k === 'hit') {   // 撃たれた所の土けむりと血しぶき（血は設定に従う）
    const v = S.victim;
    if (S.hurt && v?.alive && !v.mounted && !v.isPlayer) {   // 傷だけの一発：よろけは着いた瞬間に始まり、画が寄る前に終わっていた。寄った頭から大きくのけぞらせる
      S.hurt = false; const h = v.hit || v.lastHit;
      if (h) { v.hit = v.lastHit = { ...h, kind: 'stumble', t: 0, dur: 0.8, from: 'front', heavy: true }; v.stagger = Math.max(v.stagger || 0, 0.8); }
      S.reel = v;
    }
    army.play?.('bulletHit', p.u.pos, 0.9);   // 当たった音は寄った頭に一度、手もとで聞こえる大きさで
    army.fxFar = true; army.burst(w.x, w.y + 0.15, w.z, 12, 'dust', D.x, D.z, -9, true); army.killSpray = S.log.d > 40; army.burst(w.x, w.y + 0.15, w.z, S.log.d > 40 ? 18 : 34, 'blood', -D.x * 0.6, -D.z * 0.6, -9, false); army.killSpray = false; army.fxFar = false;
  } else {
    const src = p.rt.flags?.cannonSplash?.mesh;
    if (!S.splint && src) { S.splint = new THREE.Mesh(splintGeo(), src.material); S.splint.visible = false; p.rt.scene.add(S.splint); }
    if (S.splint) { const o = S.splint.userData; o.x = w.x - D.x * 0.25; o.y = w.y; o.z = w.z - D.z * 0.25; o.dx = D.x; o.dz = D.z; if (S.boat) { o.sx = S.boat.position.x; o.sz = S.boat.position.z; } S.splintAt = p.rt.t; }
    chips(army, w.x, w.y, w.z, D.x, D.z); army.play?.('thunk', { x: w.x, y: w.y, z: w.z }, 0.8); }
}
function chips(army, x, y, z, dx, dz) {
  army.fxFar = true;   // 遠い舟でも粒を出す（寄せて見せる一発だけ）
  army.burst(x, y, z, 26, 'wood', -dx * 1.4, -dz * 1.4, -9, false); army.burst(x, y, z, 10, 'dust', -dx, -dz, -9, true);
  army.fxFar = false;
}

function land(p, S, kind, x, y, z, victim = null, ship = null) {
  S.landed = true; S.landT = 0; S.victim = victim; S.ball = null; S.want.set(x, y, z);
  if (ship) { S.boat = ship; S.boatOff.set(x - ship.position.x, y - ship.position.y, z - ship.position.z); }
  S.log.kind = kind; S.log.land = p.rt.t; S.log.d = Math.hypot(x - p.u.pos.x, z - p.u.pos.z);
}

// 鉄砲を放った（player_ranged.js fireShot）。t＝狙った相手か地面
export function uttaFire(p, t) {
  const rt = p.rt; if (!uttaOn(rt)) return;
  const ball = rt.army.bullets?.find((b) => b.live && b.u === p.u); if (!ball) return;
  // 弾の行く先：狙った相手か、弾の道が水面・地面へ着く所
  if (t?.alive) _a.set(t.pos.x, t.pos.y + 1.1, t.pos.z);
  else {
    const g = 9.8, y0 = ball.y - (seaAt(rt.world, ball.x + ball.vx * 0.3, ball.z + ball.vz * 0.3) ?? t?.pos?.y ?? 0), T = Math.min(1.5, (ball.vy + Math.sqrt(Math.max(0, ball.vy * ball.vy + 2 * g * Math.max(0, y0)))) / g);
    _a.set(ball.x + ball.vx * T, Math.max(ball.y + ball.vy * T - 4.9 * T * T, 0), ball.z + ball.vz * T);
  }
  const S = begin(p, 4.4, _a);
  S.ball = ball; S.from.set(ball.x, ball.y, ball.z); S.bp.copy(S.from);
}
// 弾が何かに当たった・尽きた（player_ranged.js gunResult）
export function uttaLand(p, L) {
  const S = p.k89; if (!S?.on || S.landed || S.back || !S.ball) return;
  const b = S.ball, v = L.victim;
  if (v && (L.res === 'hit' || L.res === 'armor')) { land(p, S, L.res, v.pos.x, v.pos.y + 1.1, v.pos.z, v);
    S.fx = 'hit'; const dx = v.pos.x - S.from.x, dz = v.pos.z - S.from.z, d = Math.hypot(dx, dz) || 1; S.fxDir.set(dx / d, 0, dz / d);
    if (!S.still) v._k89hold = p.rt.army.time + Math.min(0.55, (1 - S.e) * T_IN + 0.1);
    if (!v.alive) pickFall(p.rt, v);
    S.hurt = v.alive;
    return; }
  _b.set(L.x ?? b.x, L.y ?? b.y, L.z ?? b.z);
  settle(p, S, _b, L.blocked ? 'block' : 'end', v);
}
// 討った一発：立った所から始まり一秒の内に寝る倒れを選ぶ。録った倒れには一コマ目から寝ている物（dieF5・dieF6・dieK4・dieK6・dieK7・dieK22・dieB10）があり、
//   それに当たると、立っていた兵が一コマで舟べりの陰へ落ちて「当たって倒れた」が見えなかった
const FALLS = ['dieB2', 'dieF', 'dieB9', 'dieR', 'dieB4', 'dieFm'], _fall = new Map();
function lieAt(n) {   // 寝るまでの秒。立って始まらない物は 9
  let v = _fall.get(n); if (v !== undefined) return v;
  if (!n || !MOCAP.tilt[n]) return 9;
  const at = (t) => tiltAt(n, dieClock(n, t), _q2); v = 9;
  if (at(0) < 0.55 && at(0.1) < 0.6) for (let t = 0; t < 2.2; t += 1 / 30) if (at(t) > 1.3) { v = t; break; }
  _fall.set(n, v); return v;
}
function pickFall(rt, v) {
  const D = v.death; if (!D || D.mc !== undefined || D.kind === 'unhorse' || v.mounted || D.aid || !MOCAP.ready) return;
  const M = v.vatOn && v.vatR?.mc; let lie = 9;
  if (M) {   // 束で描く兵：焼いてある四つの倒れの内から、一番早く寝る物
    let k = '';
    for (const n in M) { const c = lieAt(M[n]); if (c < lie) { lie = c; k = n; } }
    if (!k) return;
    D.kind = k === 'dieB' ? 'back' : k === 'dieF' ? 'forward' : k === 'dieK' ? 'crumple' : 'side'; D.fwd = k === 'dieF';
  } else {
    let n = ''; for (let i = 0; i < FALLS.length && !n; i++) { const c = FALLS[(v.id + i) % FALLS.length]; if (lieAt(c) < 1.2) n = c; }
    if (!n) return;
    lie = lieAt(n); D.mc = n; D.kind = /^die[BT]/.test(n) ? 'back' : n === 'dieR' ? 'side' : 'forward'; D.fwd = D.kind === 'forward';
  }
  D.cutTw = false; D.pace = clamp(0.8 / lie, 0.5, 1);   // 見せる一秒の内に寝る速さ
  // 舟の長い方へ倒れる（横へ倒れると体が舟べりの板を突き抜ける）
  for (const s of rt.flags?.waterShips || []) {
    const h = s.userData?.waterHull; if (!h || !s.visible) continue;
    const y = s.rotation.y, c = Math.cos(y), n = Math.sin(y), X = v.pos.x - s.position.x, Z = v.pos.z - s.position.z;
    if (Math.abs(X * c - Z * n) > h.hw + 0.6 || Math.abs(X * n + Z * c) > h.length / 2 + 0.6) continue;
    const t = y + (D.kind === 'side' ? Math.PI / 2 : 0) - v.heading; D.tw = t - Math.PI * Math.round(t / Math.PI);
    const lx = X * c - Z * n, m = Math.max(0, h.hw - 0.95), q = clamp(lx, -m, m) - lx; D.sx = q * c; D.sz = -q * n; D.k89d = true; break;
  }
}
// 外れた一発の着いた所を決める：手前の舟の胴 → 海 → 当たった所
function settle(p, S, end, kind, v = null) {
  const rt = p.rt, h = hullOn(rt, S.from, end), dx = end.x - S.from.x, dz = end.z - S.from.z, d = Math.hypot(dx, dz) || 1;
  if (h) { land(p, S, 'hull', h.x, h.y, h.z, null, h.ship); S.fx = 'wood'; S.fxDir.set(dx / d, 0, dz / d); return; }
  const sea = seaAt(rt.world, end.x, end.z);
  if (sea != null && end.y <= sea + 0.3) { land(p, S, 'sea', end.x, sea + 0.8, end.z); S.fx = 'sea'; S.fxDir.set(0, sea, 0); return; }
  land(p, S, kind, end.x, end.y, end.z, v);
}
// 弾を一コマずつ見て、水面を越えた所で海へ落ちたとする
function follow(p, S) {
  const b = S.ball; if (!b || S.landed) return;
  if (!b.live) return;
  const sea = seaAt(p.rt.world, b.x, b.z);
  if (sea != null && b.y < sea) { const k = clamp((S.bp.y - sea) / Math.max(0.01, S.bp.y - b.y), 0, 1); _b.set(S.bp.x + (b.x - S.bp.x) * k, sea, S.bp.z + (b.z - S.bp.z) * k); settle(p, S, _b, 'sea'); return; }
  S.bp.set(b.x, b.y, b.z);
}
// 大筒を放った（戦の定義）。at＝玉の落ちる所・T＝着くまでの秒・boat＝当たる舟（外れなら無し）
export function uttaCannon(rt, gun, y, at, T, boat = null) {
  const p = rt.player; if (!uttaOn(rt) || !p?.u?.alive) return;
  _a.set(at.x, 1.2, at.z);
  const S = begin(p, boat ? (boat.big ? 15 : 8.5) : 7.5, _a);
  S.from.set(gun.x, y, gun.z); S.up = 2.2; S.fwd = 3; S.cannon = true;
  S.fall = rt.t + T; S.fallBoat = boat;
}

// 狙って撃った大筒の玉が舟に当たった（落ちた時に決まる）。舟の沈む様を真ん中に
export function uttaCannonHit(rt, b) {
  const S = rt.player?.k89; if (!S?.on || S.back || !b?.m || S.ball) return;
  S.boat = b.m; S.boatOff.set(0, 1.4 - b.m.position.y, 0); S.h = b.big ? 15 : 8.5; S.log.kind = 'boat';
}

// 戻すべき時：斬り掛かられた・走り出した・見回した・次の一発や別の得物・狙いに入った
const _foe = { u: null, hit: false };
function foeAt(o, s) { if (!s.hit && o.alive && o.team !== s.u.team && !o.isStruct && (o.atk || o.swing) && (o.target === s.u || o.atk?.target === s.u)) s.hit = true; }
function broken(p, S, dt) {
  const u = p.u, rt = p.rt;
  if (u.hp < S.hp0 - 0.5) return 'hit';
  if (Math.hypot(u.vel.x, u.vel.z) > 4) return 'run';
  if (Math.abs(p.yaw - S.yaw0) + Math.abs(p.pitch - S.pitch0) > 0.05) return 'look';
  if (p.weapon !== S.weapon || p.shot || u.swing || p.pending || p.draw > 0 || p.knockT > 0 || p.dodgeT > 0) return 'act';
  if (p.aiming && p.gunLoaded && S.t > 0.4) return 'aim';
  if (rt.flags?.kzAim) return 'cannon';
  S.foeT -= dt;
  if (S.foeT <= 0) { S.foeT = 0.12; _foe.u = u; _foe.hit = false; rt.army.forNear(u.pos.x, u.pos.z, 3.2, foeAt, _foe); _foe.u = null; if (_foe.hit) return 'foe'; }
  return '';
}

// 重ねた画を外して、いつものカメラの画へ戻す（カメラの追い・狙いの計算の前）
export function uttaRestore(p) {
  const S = p.k89; if (!S?.applied) return;
  const c = p.rt.camera, B = S.base;
  S.applied = false;
  c.position.copy(B.p); c.quaternion.copy(B.q); c.fov = B.fov; c.near = B.near; if (c.view?.enabled) c.view.offsetY = B.vy; c.updateProjectionMatrix(); c.updateMatrixWorld();
  p._f15Ap = p._k2Ap = p._f58Ap = null;   // 描く直前のよけは重ねた画に掛かった物。元の画からは引かない
}
// 狙いの計算の間だけ元の画で考えさせ、終えたら重ねた画へ戻す（兵の見える・見えないは重ねた画で決めるため）
export function uttaPeel(p, fn) {
  const S = p.k89; if (!S?.applied) return fn();
  const c = p.rt.camera; _q.copy(c.quaternion); const px = c.position.x, py = c.position.y, pz = c.position.z, f = c.fov, n = c.near, vy = c.view?.enabled ? c.view.offsetY : 0;
  const B = S.base, qx = _q.x, qy = _q.y, qz = _q.z, qw = _q.w;
  c.position.copy(B.p); c.quaternion.copy(B.q); c.fov = B.fov; c.near = B.near; if (c.view?.enabled) c.view.offsetY = B.vy; c.updateProjectionMatrix(); c.updateMatrixWorld();
  try { return fn(); } finally {
    if (S.applied) { c.position.set(px, py, pz); c.quaternion.set(qx, qy, qz, qw); c.fov = f; c.near = n; if (c.view?.enabled) c.view.offsetY = vy; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  }
}

// いつものカメラが決まった後に重ねる（player_camera.js updateCamera の終わり）
// 傷だけの一発：寄った頭から、弾の行く向きへ体ごとのけぞって戻る（足もとは動かさない・0.8 秒）。描く間だけ傾け、描き終えたら元の向きへ戻す（兵の処理の向きには残さない）
function reel(S, on) {
  const v = S.reel; if (!v) return;
  const m = v.mesh, q = S.reelQ;
  if (S.reelOn) { m.quaternion.copy(q); m.updateMatrixWorld(true); S.reelOn = false; }
  if (!on) return;
  if (!m || v.gone || !v.alive || !S.on || S.landT > 0.8) { S.reel = null; return; }
  const t = S.landT, k = t < 0.18 ? ss(t / 0.18) : 1 - ss((t - 0.18) / 0.62), D = S.fxDir;
  q.copy(m.quaternion); m.quaternion.premultiply(_q2.setFromAxisAngle(_c.set(D.z, 0, -D.x), 0.36 * k)); m.updateMatrixWorld(true); S.reelOn = true;
}
export function uttaCamera(p, dt, camera) {
  const S = p.k89 || (SEA && uttaCrew.tick && !OFF && onDeck(p.rt) ? state(p) : null); if (!S) return;
  splintTick(p, S); uttaCrew.tick?.(p, S);
  if (!S.on) return;
  const rt = p.rt, u = p.u, g = rt.game;
  if (!u.alive || rt.over || rt._rts?.on || g?.photo || g?.deployment || dt >= 0.5) { S.on = false; rt.army.k89on = false; uttaSpot.x = uttaSpot.z = 1e9; uttaSpot.pad = 0; return; }
  S.t += dt;
  // 着いた所
  if (S.cannon && !S.landed && rt.t >= S.fall) { S.cannon = false; const b = S.fallBoat; S.fallBoat = null; land(p, S, b ? 'boat' : 'sea', b ? b.x : S.want.x, b ? 1.4 : 1.2, b ? b.z : S.want.z); if (b?.m) { S.boat = b.m; S.boatOff.set(0, 1.4 - b.m.position.y, 0); } else { S.fx = 'sea'; S.big = 2.2; S.fxDir.set(0, 0, 0); } }
  else follow(p, S);
  if (!S.back) {
    const why = broken(p, S, dt);
    if (why) { S.back = true; S.log.why = why; } else if (!S.landed && S.t > WAIT) { S.back = true; S.log.why = 'wait'; }
  }
  if (S.victim) { const v = S.victim; if (v.gone || !v.mesh) S.victim = null; else S.want.set(v.pos.x, v.pos.y + (v.alive ? 1.05 : Math.max(0.45, 1.05 - S.landT * 1.2)), v.pos.z); }
  else if (S.boat) S.want.copy(S.boat.position).add(S.boatOff);
  if (S.fx && (S.e > 0.8 || S.back)) showFx(p, S);
  // 元の画を控える
  const B = S.base; B.p.copy(camera.position); B.q.copy(camera.quaternion); B.fov = camera.fov; B.aspect = camera.aspect; B.near = camera.near; B.vy = camera.view?.enabled ? camera.view.offsetY : 0; camera.updateMatrixWorld(); B.matrixWorld.copy(camera.matrixWorld); S.fog = p.rt.scene.fog; B.fog = S.fog?.far || 0;
  if (S.e === 0) S.q.copy(B.q);
  S.at.lerp(S.want, 1 - Math.exp(-dt * (S.landed ? 24 : 14)));
  // 目の置き場：筒先の少し前・上（手前の味方の笠と、筒先の煙を越える）。壁があればその手前
  const d0 = Math.hypot(S.at.x - S.from.x, S.at.z - S.from.z) || 1, f = Math.min(S.fwd, d0 * 0.3), eye = _a.set(S.from.x + (S.at.x - S.from.x) / d0 * f, S.from.y + S.up, S.from.z + (S.at.z - S.from.z) / d0 * f);
  // 目：手前の頭を越えるよう、少し上へ弧を描いて出る。行き：先に向き、次に目を前へ。戻り：先に目を元の所へ、次に向き（一緒に戻すと、味方の体の中から甲板を見下ろす画が挟まる）
  const ep = S.still ? 0 : ss(clamp((S.e - 0.35) / 0.65, 0, 1));
  _b.lerpVectors(B.p, eye, ep); _b.y += Math.sin(ep * Math.PI) * 0.5;
  // 帆柱・壁があればその手前（いつものカメラの所からでなく筒先の上から測る＝見せる間に本人の後ろのカメラが動いても画が跳ばない）
  if (ep > 0 && p.camBlockHit) { _c.set(S.from.x, S.from.y + 0.4, S.from.z); const h = p.camBlockHit(_c, _b), k = h === null ? 1 : Math.max(0, h - 0.1); S.hk += clamp(k - S.hk, -dt * 4, dt * 2); if (S.hk < 1) _b.lerpVectors(_c, _b, S.hk); }
  // 向き（目の決まった所から）
  if (S.still) _b.copy(S.sp);
  _m.lookAt(_b, S.at, _UP); _q.setFromRotationMatrix(_m);
  const gap = (S.still ? S.sq : B.q).angleTo(_q);
  if (S.still) {   // 動きを減らす設定：撃った時の目と向きのまま動かさず、着いた所が画に残る分だけ絞る
    S.e = clamp(S.e + (S.back ? -dt / Math.max(T_OUT, S.sq.angleTo(B.q) * 1.5 / RATE) : dt / T_IN), 0, 1);
    if (!S.back) S.eb = Math.max(S.e, 1e-3);
    const r = S.back ? 1 - ss(clamp(S.e / S.eb, 0, 1)) : 0;   // 戻りは、撃った時の画から今の画へなめらかに（一コマで跳ばない）
    const half = Math.max(Math.atan(S.h / 2 / d0), gap * 1.35) * 360 / Math.PI, fov = Math.min(B.fov, Math.max(FOV_MIN, half));
    apply(S, camera, _b.lerpVectors(S.sp, B.p, r), _q.slerpQuaternions(S.sq, B.q, r), lerpFov(B.fov, fov, ss(S.e)), B.near, 1 - ss(S.e));
  } else {
    S.e = clamp(S.e + (S.back ? -dt / Math.max(T_OUT, gap / RATE) : dt / Math.max(T_IN, gap * 1.5 / RATE)), 0, 1);
    const e = ss(clamp(S.e / 0.65, 0, 1)), ez = ss(clamp((S.e - 0.15) / 0.85, 0, 1));
    _q2.copy(_q); _q.slerpQuaternions(B.q, _q2, e);
    // 速さの上限（本人が見回して元の画が動く分は足す）
    const left = S.q.angleTo(_q), most = RATE * dt * (S.back && S.log.why === 'look' ? 3 : 1);
    if (left > most) S.q.rotateTowards(_q, most); else S.q.copy(_q);
    const off = S.q.angleTo(_q);
    if (S.back && S.e === 0 && off > 0.004) S.e = 0.0001;   // 向きが元へ戻り切るまで終えない（跳ばない）
    // 絞り：向きが合ってから寄る（大きく振る間は広いまま＝酔わない）
    const dist = Math.max(2, _b.distanceTo(S.at)), aim = Math.max(FOV_MIN, Math.min(B.fov * 0.8, 2 * Math.atan(S.h / 2 / dist) * 180 / Math.PI));
    const z = ez * clamp(1 - off / 0.45, 0, 1) * clamp(1.6 - gap * (1 - e) / 0.35, 0, 1);
    apply(S, camera, _b, S.q, lerpFov(B.fov, aim, z), ep > 0.15 ? Math.max(0.35, B.near) : B.near, 1 - e);
    S.log.rate = Math.max(S.log.rate || 0, left > most ? most / Math.max(1e-4, dt) : left / Math.max(1e-4, dt));
  }
  if (S.landed && !S.back && S.e > 0.98 && (S.landT > 0 || S.at.distanceTo(S.want) < S.h * 0.1)) {   // 着いた所が画の真ん中に収まってから数える
    S.landT += dt; S.log.hold = S.landT; if (S.landT >= HOLD) { S.back = true; S.log.why = 'done'; } }
  if (S.back && S.e <= 0) { uttaRestore(p); S.on = false; S.victim = S.boat = S.ball = S.fallBoat = null; S.cannon = false; uttaSpot.x = uttaSpot.z = 1e9; uttaSpot.pad = 0; p.rt.army.k89on = false; }
}
const lerpFov = (a, b, k) => Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * k);
// vk＝画の枠ずらし（player_camera.js centerSelf。体を画の真ん中寄りへ置く）を残す割合。寄せる間は外し、着いた所を真ん中に
function apply(S, c, p, q, fov, near, vk) {
  if (c.view?.enabled) c.view.offsetY = S.base.vy * vk;
  c.position.copy(p); c.quaternion.copy(q); c.fov = fov; c.near = near; c.updateProjectionMatrix(); c.updateMatrixWorld(); S.applied = true; S.ov.p.copy(p); S.ov.q.copy(q);
}
// 霞：この戦の船は船だけの霞（150〜360m）、兵は場面の霞（見通し約 126m）で描くので、寄ると撃たれた兵だけ白く浮いた。寄りの深さだけ場面の見通しを船の側へ伸ばす
//   伸ばすのは描く間だけ（player_view.js が描く前に on・描いた後に off）。兵を描く・休ませる遠さの判じ（units.js）は場面の見通しを読むので、いつもの値のまま見せる
//   小数の部分は雲の影の濃さなので残す（world_update.js）
const FOG_SEE = 420;
export function uttaFog(p, on) {
  if (p.k89) reel(p.k89, on);
  const S = p.k89, G = S?.fog; if (!G) return;
  if (!on) { if (S.fogOn) { S.fogOn = false; G.far = S.base.fog; } return; }
  const B = S.base.fog, f = Math.floor(B); if (S.fogOn || !S.applied || !SEA || !B || f >= FOG_SEE) return;
  S.fogOn = true; G.far = Math.floor(f + (FOG_SEE - f) * ss(clamp(S.e * 1.4, 0, 1))) + (B - f);
}
// 描く直前のよけ（player_view.js allyFade の頭。味方の体・得物の柄からカメラを離す）は、本人までの距離で向きを直すので、絞った画では着いた所が画の外へ出る。
//   重ねていない時は掛かったよけを控え（段 0 で前・段 1 で後）、重ねている間は撃つ前のよけを寄りの深さだけ薄めて足す（1 を返す＝いつものよけは飛ばす）
const _I = new THREE.Quaternion();
export function uttaDodge(p, cam, step) {
  if (!cam || cam !== p.rt.camera || !p.k89) return null;
  const S = p.k89;
  if (step === 1) { S.dp.subVectors(cam.position, S.p0); S.dq.copy(S.q0).invert().premultiply(cam.quaternion); return 0; }
  if (!S.applied) { S.p0.copy(cam.position); S.q0.copy(cam.quaternion); return 0; }
  const k = S.still ? 0 : 1 - ss(clamp(S.e / 0.65, 0, 1));
  cam.position.copy(S.ov.p).addScaledVector(S.dp, k); cam.quaternion.copy(S.ov.q).premultiply(_q.slerpQuaternions(_I, S.dq, k)); cam.updateMatrixWorld();
  return 1;
}
// 寄せる前の目（B＝army.k89on）から見て、兵 u が画の外か 90m より遠いか。敵の弾は「画の外か遠い敵は本人に 0.35 倍」（army_ranged.js）。
//   寄せた画の目で判じると、同じ敵の弾の効きが寄せる間だけ変わる（見せ方で強さを変えない）
export function uttaHidden(B, u) {
  _c.set(u.pos.x, u.pos.y + 1, u.pos.z).sub(B.p); if (Math.hypot(_c.x, _c.z) > 90) return true;
  if (isNoRender()) return false;   // 描かずの通しは画の外を見ない（いつもの判じと同じ）
  const ty = Math.tan(B.fov * Math.PI / 360), tx = ty * B.aspect; _c.applyQuaternion(_q.copy(B.q).invert());
  return -_c.z < -3.4 || Math.abs(_c.x) > -_c.z * tx + 3.4 * Math.hypot(1, tx) || Math.abs(_c.y) > -_c.z * ty + 3.4 * Math.hypot(1, ty);
}
// 自分の船べりか（船は原点に据えたまま海の方が動く）。army_ranged.js の本人の弾
export const uttaHull = (rt) => (uttaOn(rt) && SEA ? rt.flags.deckShip.userData.waterHull : null);
export const uttaRail = (h, x, z) => { const a = Math.abs(x) - h.hw, b = Math.abs(z) - h.length / 2; return a < 0.6 && b < 0.6 && (a > -0.35 || b > -0.35); };
// 構えて覗く間、狙いの先を手前の味方の体か船べりが塞ぐ時だけ、背を伸ばして笠の上から見る（player_camera.js eyePos）
const _ln = { u: null, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, hit: false };
function lineAt(o, s) {
  if (s.hit || o === s.u || !o.alive || o.gone || o.team !== s.u.team || o.isStruct) return;
  const px = o.pos.x - s.x, pz = o.pos.z - s.z, q = px * s.dx + pz * s.dz; if (q < 0.15 || q > 11) return;
  if (Math.abs(px * s.dz - pz * s.dx) > 0.42) return;
  const y = s.y + s.dy * q - o.pos.y; if (y > 0 && y < 1.95) s.hit = true;
}
export function uttaEye(p, eye, dir, dt) {
  const rt = p.rt; if (!uttaOn(rt) || !SEA) return 0;
  rt.army.k89deck = true;
  const S = state(p), on = p.weapon === 'gun' && (p.gunViewK || 0) > 0.05 && (p.aiming || p.shot || S.on);
  S.eyeT = (S.eyeT || 0) - dt;
  if (!on) S.eyeWant = 0;
  else if (S.eyeT <= 0 && !S.on) {
    // 元の目の高さで塞がっていれば 0.55m、それでも笠が掛かれば 0.3m ずつ足す（0.85m＝背伸びして笠の上から見る高さまで）
    S.eyeT = 0.15; const h = Math.hypot(dir.x, dir.z) || 1, s = _ln, had = S.eyeWant || 0; let up = 0;
    for (let k = 0; k < 3; k++) {
      s.u = p.u; s.x = eye.x; s.y = eye.y + up; s.z = eye.z; s.dx = dir.x / h; s.dy = dir.y / h; s.dz = dir.z / h; s.hit = false;
      rt.army.forNear(eye.x + s.dx * 5.5, eye.z + s.dz * 5.5, 6, lineAt, s); s.u = null;
      if (!s.hit) s.hit = projectileCover(rt.army, eye.x, s.y, eye.z, eye.x + s.dx * 5, s.y + s.dy * 5, eye.z + s.dz * 5, p.u).q <= 1;
      if (!s.hit) break;
      if (k === 2) { up = 0.55; break; }   // 屋形の壁のように、伸びても越えられない物
      up = k ? 0.85 : 0.55;
    }
    if (up >= had) { S.eyeWant = up; S.eyeHold = rt.t + 1; } else if (!(S.eyeHold > rt.t)) S.eyeWant = up;
  }
  S.eyeUp = (S.eyeUp || 0) + ((S.eyeWant || 0) - (S.eyeUp || 0)) * Math.min(1, dt * 6);
  return S.eyeUp;
}
// 頬に当てた筒の絵（k1553_hinawa.js）は元の画の所に置く（寄せた画の真ん前に大きく出さない）
export const uttaGunCam = (p, cam) => (p.k89?.applied && !p.k89.still ? p.k89.base : cam);
