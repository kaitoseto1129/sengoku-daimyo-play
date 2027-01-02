// 12/29 K1818（kaito「城攻め」＋本の図 shirozeme_1227_06「堀を埋める」・紙 docs/specs/k1818_shiro_1229.md）：⑲ 堀を埋める。?siege1227=1 の時だけ siege1227.js から呼ばれる。
//   寄せ手の槍・刀の者が、後ろに積んだ土俵を一俵ずつ担いで堀端へ走り、手前の岸から堀へ投げ入れる。土俵の道が岸から向こうへ伸び、渡り切ると兵も本人も歩いて渡れる（床 addDeck）。
//   本物の兵が居なければ進まない（撃たれれば遅れる）。兵は足さない・消さない。土俵の形は castle_parts.js の土嚢（donouIM）の使い回し。
//   一つの戦に一筋。埋めるのは UME の表に出所のある戦だけ（干殺し・水攻め・夜討ちの戦には出さない）。
import * as THREE from 'three';
import { FL, addDeck, groundAt } from './floors.js';
import { donouIM } from './castle_parts.js';
import { MEM_TIGHT } from './settings.js';

// 戦の id → 出所。A＝その戦の記録・本に堀を埋めた話がある／B＝その戦の記録には無く、同じ頃の力攻めの型（docs/books/master_shiro.md 41・55 行「仕寄→埋草→突入」）を手本に推した
export const UME = {
  nodafukushima: 'A 信長公記の引き写し（docs/books/sengoku_manga.md 71 行：織田は堀を埋めて土手を築き、井楼を建てる）',
  k05_ueda: 'K1709 kaito「寄せ手は橋・投げ橋・堀埋めでしか渡れない」／B 力攻めの型',
  odani: 'A 本（docs/books/sengoku_manga.md 157 行：外堀を土俵で埋める兵の列）',
};
const ALL = typeof location !== 'undefined' && /[?&]umeall=1(&|$)/.test(location.search);   // 確かめの道具だけ：表に無い戦でも堀の見立てを試す
const OFF = typeof location !== 'undefined' && /[?&]ume=0(&|$)/.test(location.search);        // ?ume=0 で前（堀埋めだけ外す）
const KAKOI = /塀|柵|石垣|土塁|郭|曲輪|丸|切岸|土居/;
const NEED = 40;                       // 渡し切るのに要る俵（一人が一度に一俵）
const W2 = MEM_TIGHT ? 1.7 : 2.1;      // 道の幅の半分
const HANDS = 6, STEP = 0.72, LAY = 0.26;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler();
const _c = new THREE.Color();
// 泥の付いた俵の色（素の藁の色は日向で白く光り、枕の山に見えた）
const doro = (im, i, r) => im.setColorAt(i, _c.setRGB(0.62, 0.55, 0.46).multiplyScalar(0.7 + r * 0.45));
const rnd = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const te = (u) => u.alive && !u.isStruct && !u.isPlayer && !u.gone && !u.fleeing && !u.climb && !u._carry && !u.mounted && !u.name && !u.downed && !u.woundOut && !u.perch && u.type !== 'gun' && u.type !== 'bow' && u.type !== 'porter';

function near(walls, x, z) {
  let b = null, bd = 1e9;
  for (const s of walls) {
    if (!s.alive || !s.seg) continue;
    const ax = s.seg[0], az = s.seg[1], dx = s.seg[2] - ax, dz = s.seg[3] - az, f = Math.max(0.1, Math.min(0.9, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const px = ax + dx * f, pz = az + dz * f, d = Math.hypot(x - px, z - pz);
    if (d < bd) { bd = d; b = { s, x: px, z: pz, d }; }
  }
  return b;
}
// 堀の見立て：塀の点 q から寄せ手 c へ向かう線の上で、初めの窪みの手前の岸・向こうの岸・底を測る
const PROF = new Float32Array(80);
export function lane(rt, q, c, gates) {
  const W = rt.world, d = Math.hypot(c.x - q.x, c.z - q.z) || 1, nx = (c.x - q.x) / d, nz = (c.z - q.z) / d;
  // 堀は戦ごとに作り方が違う（空堀の印・水堀・川筋・地形の式）ので、地面の高さの窪みそのもので見る
  const H = (r) => W.heightAt(q.x + nx * r, q.z + nz * r), N = Math.floor(Math.min(d + 14, 34) * 2), h = PROF;
  for (let k = 0; k <= N; k++) h[k] = H(k / 2);
  let a = -1, lk = 0, rk = 0;
  for (let k = 3; k < N - 1 && a < 0; k++) {
    if (h[k] > h[k - 1] || h[k] > h[k + 1]) continue;
    lk = rk = k;
    for (let j = k; j >= Math.max(0, k - 18) && h[j] >= h[lk] - 0.15; j--) if (h[j] > h[lk] + 0.04) lk = j;
    for (let j = k; j <= Math.min(N, k + 18) && h[j] >= h[rk] - 0.15; j++) if (h[j] > h[rk] + 0.04) rk = j;
    if (Math.min(h[lk], h[rk]) - h[k] >= 0.9) a = k;
  }
  if (a < 0) return 'なし';
  const bed = h[a], y = Math.min(h[lk], h[rk]) - 0.06;
  let o = a / 2, i = a / 2;   // 手前の岸・向こうの岸：道の面が地面に当たる所
  while (o < rk / 2 && H(o) < y) o += 0.25;
  while (i > lk / 2 && H(i) < y) i -= 0.25;
  const L = o - i;
  if (y - bed > 5) return '深い ' + (y - bed).toFixed(1);
  if (L < 2 || L > 16) return '幅 ' + L.toFixed(1);
  const P = (r) => ({ x: q.x + nx * r, z: q.z + nz * r }), out = P(o), inn = P(i), pile = P(o + 7), mid = P((o + i) / 2);
  if (W.walkable && !W.walkable(pile.x, pile.z, W.heightAt(pile.x, pile.z))) return '積む所';
  if (Math.abs(W.heightAt(pile.x, pile.z) - H(o)) > 2.5) return '坂';
  if (gates.some((e) => Math.hypot(e.x - mid.x, e.z - mid.z) < 9)) return '門';
  if (FL.decks.some((k) => Math.hypot(k.cx - mid.x, k.cz - mid.z) < 7 && Math.abs(k.y - y) < 2)) return '橋';
  for (const t of (rt._y3 && rt._y3.towers) || []) if (Math.hypot(t.x - pile.x, t.z - pile.z) < 5.5 || Math.hypot(t.x - out.x, t.z - out.z) < 5.5) return '井楼';
  return { nx, nz, out, inn, pile, L, y, bed, s: q.s, wall: { x: q.x, z: q.z } };
}
function build(rt, U) {
  const W = rt.world, rot = Math.atan2(-U.nx, -U.nz), layers = Math.max(1, Math.min(9, Math.ceil((U.y - U.bed) / LAY))), list = [];
  // 俵：上の面は一面に、下の段は両脇だけ（中は土の芯）。下の段ほど先へ・外へ出る＝投げ込んだ山の裾
  for (let l = 0; l < layers; l++) for (let f = 0; f < U.L; f += STEP) for (let k = -W2 + 0.2; k <= W2; k += 0.44) {
    if (l > 0 && Math.abs(k) < W2 - 0.4) continue;
    const r = rnd(f * 3 + l, k * 7), lat = k + (l ? Math.sign(k) * l * 0.1 : 0), g = f + STEP / 2 + (r - 0.5) * 0.2;
    const x = U.out.x - U.nx * g + U.nz * lat, z = U.out.z - U.nz * g - U.nx * lat, y = U.y - 0.13 - l * LAY + (l ? 0 : (r - 0.5) * 0.08);
    if (W.heightAt(x, z) > y + 0.16) continue;
    list.push({ x, z, y, r, key: g - l * 0.3 });
  }
  list.sort((a, b) => a.key - b.key);
  U.im = donouIM(Math.max(1, list.length));
  list.forEach((q, i) => {
    _e.set((q.r - 0.5) * 0.2, rot + Math.PI / 2 + (q.r - 0.5) * 0.5, (rnd(q.x, q.z) - 0.5) * 0.16);
    U.im.setMatrixAt(i, _m.compose(_p.set(q.x, q.y, q.z), _q.setFromEuler(_e), _s)); doro(U.im, i, q.r);
  });
  U.keys = list.map((q) => q.key); U.im.computeBoundingSphere(); U.im.count = 0; U.im.name = '堀を埋めた土俵';
  U.core = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x5f4d35 }));
  U.core.rotation.y = rot; U.core.visible = false; U.core.receiveShadow = true;
  // 積んだ俵の山と、担ぐ俵（一つの束）
  U.hold = donouIM(HANDS + 14); U.hold.name = '担ぐ土俵'; U.hold.frustumCulled = false;
  for (let i = 0; i < 14; i++) {
    const l = i < 7 ? 0 : i < 12 ? 1 : 2, n = [7, 5, 2][l], k = i - [0, 7, 12][l], lat = (k - (n - 1) / 2) * 0.46 + 1.2, x = U.pile.x + U.nx * 0.8 + U.nz * lat, z = U.pile.z + U.nz * 0.8 - U.nx * lat;
    _e.set(0, rot + Math.PI / 2 + (rnd(i, 3) - 0.5) * 0.2, 0);
    U.hold.setMatrixAt(HANDS + i, _m.compose(_p.set(x, W.heightAt(x, z) + 0.17 + l * 0.33, z), _q.setFromEuler(_e), _s));
  }
  for (let i = 0; i < HANDS + 14; i++) doro(U.hold, i, rnd(i, 5));
  for (let i = 0; i < HANDS; i++) U.hold.setMatrixAt(i, _m.makeScale(0, 0, 0));
  for (const m of [U.im, U.core, U.hold]) { m.userData.noFreeze = true; m.userData.noBatch = true; rt.scene.add(m); }
  // 床：升目には初めに端から端まで載せ、長さは埋まった所まで（grow）
  const cx = (U.out.x + U.inn.x) / 2, cz = (U.out.z + U.inn.z) / 2, id = addDeck({ x0: -W2, x1: W2, z0: -U.L / 2, z1: U.L / 2, rot, cx, cz, y: U.y, name: '埋めた堀', pad: 0.3 });
  U.deck = FL.decks[id]; grow(rt, U);
}
function grow(rt, U) {
  const f = Math.min(1, U.n / NEED), len = U.L * f;
  U.p = f;
  let c = U.im.count; while (c < U.keys.length && U.keys[c] <= len + (f >= 1 ? 9 : 0)) c++;
  U.im.count = c;
  const d = U.deck, h = len / 2; d.z0 = -h; d.z1 = h; d.cx = U.out.x - U.nx * h; d.cz = U.out.z - U.nz * h; d.pad = f > 0 ? 0.3 : -9;
  const cl = Math.max(0, len - (f >= 1 ? 0 : 0.8)), H = U.y - U.bed + 0.4;
  U.core.visible = cl > 0.3; U.core.scale.set(W2 * 2 - 0.5, H, Math.max(0.01, cl)); U.core.position.set(U.out.x - U.nx * cl / 2, U.y - 0.2 - H / 2, U.out.z - U.nz * cl / 2);
  // 伸びた先の堀の底に居た者は、土に埋もれないよう先へ押し出す（渡り切った時は道の上へ上がる）
  if (len > 0) rt.army.forNear(U.out.x - U.nx * len, U.out.z - U.nz * len, 3.5, (u) => {
    if (!u.alive || u.isStruct || u.climb || u.pos.y > U.y - 0.9) return;
    const dx = U.out.x - u.pos.x, dz = U.out.z - u.pos.z, a = dx * U.nx + dz * U.nz, l = Math.abs(dx * U.nz - dz * U.nx);
    if (a < 0 || a > len + 0.3 || l > W2 + 0.3) return;
    if (f >= 1) u.pos.y = U.y; else { u.pos.x -= U.nx * (len + 0.4 - a); u.pos.z -= U.nz * (len + 0.4 - a); }
  });
}
function finish(rt, U) {
  U.done = true;
  for (const h of U.hands) if (h) { h.u._carry = null; } U.hands.length = 0;
  for (let i = 0; i < HANDS; i++) U.hold.setMatrixAt(i, _m.makeScale(0, 0, 0)); U.hold.instanceMatrix.needsUpdate = true;
  // 埋めた道の上は堀の底に数えない（足が遅くならない）
  const D = rt.world.def, base = D.horiAt;
  if (base) D.horiAt = (x, z) => { const dx = U.out.x - x, dz = U.out.z - z, a = dx * U.nx + dz * U.nz; return a > -0.3 && a < U.L + 0.3 && Math.abs(dx * U.nz - dz * U.nx) < W2 ? null : base(x, z); };
  if (typeof rt.logEvent === 'function') rt.logEvent('umeDone', { t: Math.round(rt.t) });
}
export const umeKey = (rt) => rt.def.key || rt.def.id || rt.def.battleKey;
// 毎コマ siege1227Tick から。S＝state.s27・team＝守り手の側
export function umeTick(rt, dt, S, team, gates) {
  if (OFF) return;
  const st = S.ume || (S.ume = { t: 4, list: rt.world._s27ume ? [rt.world._s27ume] : [], why: '' });
  const U = st.list[0]; let walls;
  if (!U) {
    if ((st.t -= dt) > 0 || rt.t < 8) return;
    st.t = 3;
    if (!ALL && !UME[umeKey(rt)] && !UME[rt.def.battleKey]) { st.t = 1e9; st.why = '出所なし'; return; }
    walls = rt.army.structs.filter((s) => s.alive && s.seg && s.team === team && KAKOI.test(s.name || '') && !/門|木戸|櫓|逆茂木/.test(s.name || ''));   // 堀の内の囲い：柵の砦（野田福島）も
    if (!walls.length) { st.why = '塀なし'; return; }
    const P = rt.player.u.pos;
    for (const g of rt.army.groups) {
      if (g.team === team || g.routed || g.civ || g.isPlayerSquad || g.yoseTower || g.p7 || (g.count ?? 0) < 6) continue;
      let n = 0, x = 0, z = 0; for (const u of g.units) if (te(u)) { n++; x += u.pos.x; z += u.pos.z; }
      if (n < 5) continue;
      x /= n; z /= n;
      if (Math.hypot(x - P.x, z - P.z) > 85) continue;
      const q = near(walls, x, z); if (!q || q.d < 5 || q.d > 48) { st.why = '遠さ ' + (q ? q.d.toFixed(0) : '-'); continue; }
      const l = lane(rt, q, { x, z }, gates || []);
      if (typeof l === 'string') { st.why = l; continue; }
      if (Math.hypot(l.pile.x - x, l.pile.z - z) > 22) { st.why = '組が遠い'; continue; }   // 担ぐ者が居ない所に俵だけ積まない
      const N = { ...l, g, gt: g.team, n: 0, p: 0, hands: [], t0: rt.t, done: false };
      build(rt, N); st.list.push(N); rt.world._s27ume = N;
      break;
    }
    return;
  }
  if (U.done) return;
  // 担ぎ手をそろえる（一秒に一度）：道の口から 26m の内の手の空いた槍・刀の者
  if ((U.ht = (U.ht || 0) - dt) <= 0) {
    U.ht = 1;
    for (let i = 0; i < HANDS; i++) {
      const h = U.hands[i];
      if (h && (!h.u.alive || h.u.gone || h.u.fleeing || h.u.climb || h.u.downed || h.u._carry !== U)) { if (h.u._carry === U) h.u._carry = null; U.hands[i] = null; }
    }
    let need = 0; for (let i = 0; i < HANDS; i++) if (!U.hands[i]) need++;
    if (need) rt.army.forNear(U.pile.x, U.pile.z, 26, (u) => {
      if (!need || u.team !== U.gt || !te(u) || (u.group && u.group.isPlayerSquad)) return;
      for (let i = 0; i < HANDS; i++) if (!U.hands[i]) { u._carry = U; u.atk = null; u.target = null; U.hands[i] = { u, has: false, w: i * 0.4 }; need--; break; }
    });
  }
  const W = rt.world, len = U.L * U.p;
  for (let i = 0; i < HANDS; i++) {
    const h = U.hands[i];
    if (!h || !h.u.alive || h.u._carry !== U) { U.hold.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
    const u = h.u, lat = (i / (HANDS - 1) - 0.5) * W2 * 1.5, k = h.has ? -Math.max(0, len - 0.6) : 7;   // 行き先：俵の山か、埋まった道の先
    const tx = U.out.x + U.nx * k + U.nz * lat, tz = U.out.z + U.nz * k - U.nx * lat, dx = tx - u.pos.x, dz = tz - u.pos.z, d = Math.hypot(dx, dz);
    if (u.mv) { u.mv.x = 0; u.mv.z = 0; }
    u.target = null; u.atk = null;
    if (h.w > 0) h.w -= dt;
    else if (d < 0.5 || (h.st > 3 && d < 5)) {   // 物に押されて三秒近づけない者は、五 m の内ならそこで拾う・投げる
      h.st = 0; h.bd = 1e9;
      if (h.has) { h.has = false; h.w = 0.5; U.n++; grow(rt, U); if (U.n >= NEED) { finish(rt, U); return; } } else { h.has = true; h.w = 0.7; }
    } else if (!(u.stagger > 0)) {
      if (d < (h.bd ?? 1e9) - 0.3) { h.bd = d; h.st = 0; } else h.st = (h.st || 0) + dt;
      const sp = Math.min(d, (h.has ? 2.1 : 3.4) * dt);
      u.pos.x += dx / d * sp; u.pos.z += dz / d * sp; u.pos.y = groundAt(W, u.pos.x, u.pos.z, u.pos.y); u.heading = Math.atan2(dx, dz);
    }
    if (h.has) { const c = Math.cos(u.heading), s = Math.sin(u.heading); _e.set(0, u.heading + Math.PI / 2, 0); _m.compose(_p.set(u.pos.x + c * 0.2, u.pos.y + 1.5, u.pos.z - s * 0.2), _q.setFromEuler(_e), _s); } else _m.makeScale(0, 0, 0);
    U.hold.setMatrixAt(i, _m);
  }
  U.hold.instanceMatrix.needsUpdate = true;
}
