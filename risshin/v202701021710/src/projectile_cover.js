import { CollisionGrid } from './collision_grid.js';
// 弾と矢に共通の当たり。線の途中で最初に触れた物だけを返す。
// 升目と結果の入れ物は使い回す。形や材質を飛翔中に作らない。
export function boxEntry(x, y, z, dx, dy, dz, x0, x1, y0, y1, z0, z1) {
  let lo = 0, hi = 1;
  if (Math.abs(dx) < 1e-10) { if (x < x0 || x > x1) return 2; }
  else { const a = (x0 - x) / dx, b = (x1 - x) / dx; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); }
  if (Math.abs(dy) < 1e-10) { if (y < y0 || y > y1) return 2; }
  else { const a = (y0 - y) / dy, b = (y1 - y) / dy; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); }
  if (Math.abs(dz) < 1e-10) { if (z < z0 || z > z1) return 2; }
  else { const a = (z0 - z) / dz, b = (z1 - z) / dz; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); }
  return lo <= hi ? lo : 2;
}
function rectEntry(x, y, z, dx, dy, dz, cx, cz, c, s, hw, hd, bottom, top) {
  const px = x - cx, pz = z - cz;
  return boxEntry(px * c - pz * s, y, px * s + pz * c, dx * c - dz * s, dy, dx * s + dz * c, -hw, hw, bottom, top, -hd, hd);
}
function accept(h, q, object, type, host = null) {
  if (q >= h.q) return;
  h.q = q; h.object = object; h.type = type; h.host = host;
}
const NO_ROOMS = [];
const cellKey = (x, z) => (x + 20000) * 40000 + z + 20000;
export function projectileGroundHeight(W, x, z) {
  const base = W.heightAt(x, z); let top = base;
  if (W.missileEarth) for (const b of W.missileEarth) {
    if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
    const dx = x - b.ax, dz = z - b.az;
    const t = (dx * (b.bx - b.ax) + dz * (b.bz - b.az)) / (b.len2 || 1);
    const u = (dx * b.nx + dz * b.nz + 0.3) / b.w;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) top = Math.max(top, base + b.h * (1 - u * u));
  }
  return top;
}
// 玉と矢を止める竹束・置き盾を足す。o：{ team（その側の玉は通す）, m?（動く形）, x, z, rot, hw（横の半幅）, hd（厚みの半分）, h（高さ）, ry?（m の向きへの足し） }
export function addMissileCover(army, o) { (army.coverMeshes || (army.coverMeshes = [])).push(o); return o; }
// 筋書きの一斉射（飛ぶ玉を作らず army.damage に直に来る玉・矢）も、的の手前 5m の竹束・塀・柵で止める（kaito 十四3）。
//   撃つ者の足元の塀（自分の狭間）は数えない。止めたら当たった所を返す（無ければ null）
export function scriptedShotBlocked(army, src, t) {
  const sx = src.pos.x, sz = src.pos.z, tx = t.pos.x, tz = t.pos.z, L = Math.hypot(tx - sx, tz - sz);
  if (L < 6) return null;
  const k = 5 / L, ty = t.pos.y + 1.2, sy = src.pos.y + 1.46;
  const x0 = tx + (sx - tx) * k, z0 = tz + (sz - tz) * k, y0 = ty + (sy - ty) * k;
  const h = projectileCover(army, x0, y0, z0, tx, ty, tz, src);
  if (h.q > 0.97 || !h.object) return null;   // 地面（object の無い当たり）は数えない
  return { x: x0 + (tx - x0) * h.q, y: y0 + (ty - y0) * h.q, z: z0 + (tz - z0) * h.q, type: h.type };
}
// 弾ごと・塀ごとに正規表現の字を書くと、通るたびに新しい物を作る（10/31 三木の iPhone の落ち）。一度だけ作って使い回す
const RX_WALL = /塀|壁|門|石垣|櫓/, RX_EARTH = /土|石|堤/, RX_FENCE = /柵/;
const K644_OLD = typeof location !== 'undefined' && /[?&]k644old\b/.test(location.search);   // 測り比べ用（前の鉄砲）
// K743 12/07（kaito 11/29「俺全然撃たれないし」武田編 d11 柵の前の岸）：柵の内の鉄砲が本人を狙った弾は、撃ち手から二十m の内の自分の方の柵を杭の間から抜ける。
//   本人を狙う柵の鉄砲は柵から十二m まで選ばれる（army_think K714）のに、自分の柵を抜けるのは手元八m までだった。三重の柵の二・三の柵の後ろの列の弾が
//   前の柵に止まり、柵の前に九十秒立って本人宛て二十九発・当たり一（十九発が撃ち手の柵）。兵どうしの弾と、敵の柵・竹束・塀・地面は今まで通り止まる。?k743=0 で前
export const PLAYER_FENCE_REACH = typeof location !== 'undefined' && /[?&]k743=0\b/.test(location.search) ? 8 : 20;

// 01/01 iMac JPjoy（K644・設楽原）：兵が「撃てる」と判じる自分の柵の近さ（shotBlocked＝十二m・鉄砲の戦 _gh は四十m）より、弾の抜ける近さ（八m）が短く、
//   三重の柵の後ろの列の弾が前の己の柵に止まっていた（描かずの一本で織田の弾 1088 のうち 246）。兵どうしの弾も同じ近さまで杭の間を抜ける。
//   敵の柵・塀・竹束・地面・人の体では今まで通り止まる。本人の撃つ弾は八m のまま。?k0101saku=0 で前
const SAKU_OLD = typeof location !== 'undefined' && /[?&]k0101saku=0\b/.test(location.search);
export const ownFenceReach = (army, u) => SAKU_OLD || K644_OLD || u?.isPlayer ? 8 : army._gh ? 40 : 12;

// 四角を持たない置き物（升に入らない物）の番号。置き物の配列か数が変われば作り直す
function freeSolids(army) {
  const list = army.solids, F = army._freeSolids;
  if (F && F.list === list && F.n === list.length) return F.ids;
  const ids = [];
  for (let i = 0; i < list.length; i++) if (!Number.isFinite(list[i].x0 + list[i].x1 + list[i].z0 + list[i].z1)) ids.push(i);
  army._freeSolids = { list, n: list.length, ids };
  return ids;
}
// 置き物の当たりで読む値（projectileCover が入る時に書く。中から projectileCover は呼ばない）
const SC = { army: null, list: null, h: null, W: null, owner: null, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, bx0: 0, bx1: 0, bz0: 0, bz1: 0, ox: undefined, oz: undefined, fr: 8 };
const solidAt = (i) => solidHit(SC.list[i]);
function solidHit(o) {
  const { h, W, owner, x, y, z, dx, dy, dz, bx0, bx1, bz0, bz1, ox, oz } = SC;
    if (o.struct && (!o.struct.alive || o.struct.opened)) return;
    if (o.x0 != null && (bx1 < o.x0 - 0.01 || bx0 > o.x1 + 0.01 || bz1 < o.z0 - 0.01 || bz0 > o.z1 + 0.01)) return;
    const auto = !o.missileH && o.naka == null;
    if (auto && (o.k === 'c' || o.k === 's' && o.r > 0.45 || o.noMissile)) return;
    let q = 2;
    const mH = o.missileH || (o.yTop != null ? Math.max(1.2, o.yTop - W.heightAt(o.x ?? o.ax, o.z ?? o.az)) : o.k === 's' ? 2.2 : 2.6);
    if (o.k === 'r') {
      if (rectEntry(x, 0, z, dx, 0, dz, o.x, o.z, o.c, o.s, o.hw, o.hd, -1, 1) >= h.q) return;
      const bottom = W.heightAt(o.x, o.z);
      q = rectEntry(x, y, z, dx, dy, dz, o.x, o.z, o.c, o.s, o.hw, o.hd, bottom, bottom + mH);
    } else if (o.k === 's') {
      const vx = o.bx - o.ax, vz = o.bz - o.az, L = Math.hypot(vx, vz) || 1;
      const cx = (o.ax + o.bx) * .5, cz = (o.az + o.bz) * .5;
      if (rectEntry(x, 0, z, dx, 0, dz, cx, cz, vx / L, -vz / L, L * .5, o.r, -1, 1) >= h.q) return;
      const bottom = o.naka != null ? o.yBot : W.heightAt(cx, cz);
      q = rectEntry(x, y, z, dx, dy, dz, cx, cz, vx / L, -vz / L, L * .5, o.r, bottom, o.naka != null ? o.yTop : bottom + mH);
    }
    if (auto && q < h.q && ox != null && Math.hypot(x + dx * q - ox, z + dz * q - oz) < 2.5) return;
    if (q < h.q && ox != null && !K644_OLD && o.struct && o.struct.team === owner.team && RX_FENCE.test(o.struct.name || '') && Math.hypot(x + dx * q - ox, z + dz * q - oz) < Math.max(12, SC.fr)) return;   // K644：同上（置き物の柵）
    accept(h, q, o.struct || o, o.missileType || 'wood');
}
export function projectileCover(army, x, y, z, ex, ey, ez, owner, fenceReach = 8) {
  const h = army._missileHit || (army._missileHit = { q: 2, object: null, type: 'dust', host: null });
  h.q = 2; h.object = h.host = null; h.type = 'dust';
  const dx = ex - x, dy = ey - y, dz = ez - z, W = army.world;
  // 線の外接四角（弾道の範囲）。遠い物は回す計算の前にここで外す（毎コマ飛ぶ全部の矢が全部の塀を回して調べていた）
  const bx0 = Math.min(x, ex), bx1 = Math.max(x, ex), bz0 = Math.min(z, ez), bz1 = Math.max(z, ez);
  const structs = army.structs;
  for (let si = 0; si < structs.length; si++) {
    const o = structs[si];
    if (!o.alive || o.opened) continue;
    if (o.seg) {
      const a = o.seg, R = Math.hypot(a[2] - a[0], a[3] - a[1]) * 0.5 + (o.thick || 0.12) + 0.01, mx = (a[0] + a[2]) * 0.5, mz = (a[1] + a[3]) * 0.5;
      if (bx1 < mx - R || bx0 > mx + R || bz1 < mz - R || bz0 > mz + R) continue;
    } else if (o.solidR) {
      const r = o.solidR + 0.01;
      if (bx1 < o.x - r || bx0 > o.x + r || bz1 < o.z - r || bz0 > o.z + r) continue;
    }
    const name = o.name || '', height = o.h || (RX_WALL.test(name) ? 3 : 2.1);
    let q = 2;
    if (o.seg) {
      const a = o.seg, vx = a[2] - a[0], vz = a[3] - a[1], L = Math.hypot(vx, vz) || 1;
      const cx = (a[0] + a[2]) * 0.5, cz = (a[1] + a[3]) * 0.5;
      // 飛ぶ筋にない塀の標高は読まない。城や三重の柵でも全ての坂を弾ごとに計算しない。
      if (rectEntry(x, 0, z, dx, 0, dz, cx, cz, vx / L, -vz / L, L * 0.5, o.thick || 0.12, -1, 1) >= h.q) continue;
      const bottom = W.heightAt(cx, cz);
      q = rectEntry(x, y, z, dx, dy, dz, cx, cz, vx / L, -vz / L, L * 0.5, o.thick || 0.12, bottom, bottom + height);
    } else if (o.solidR) {
      const r = o.solidR;
      if (boxEntry(x, 0, z, dx, 0, dz, o.x - r, o.x + r, -1, 1, o.z - r, o.z + r) >= h.q) continue;
      const bottom = W.heightAt(o.x, o.z);
      q = boxEntry(x, y, z, dx, dy, dz, o.x - r, o.x + r, bottom, bottom + height, o.z - r, o.z + r);
    }
    // K644④（11/23 クラウドわ・設楽原）：撃つ者の手元（2.5m の内）の自分の方の柵は、杭の間から撃つとみなして抜ける（下の置き物と同じ決まり・shotBlocked も柵の手元は通す）。
    //   11/23 夜：二の柵・三の柵の後ろ（2.4〜6.8m）から一の柵の杭の間越しに撃つ列も抜ける（手元 2.5m→8m。敵の柵・塀・竹束は今まで通り止める）
    //   前は柵の後ろの鉄砲の弾の六割近く（240秒で 690 発中 395 発）が自分の馬防柵に止まり、武田の寄せに届いていなかった
    if (q < h.q && owner?.pos && o.seg && o.team === owner.team && RX_FENCE.test(name) && Math.hypot(x + dx * q - owner.pos.x, z + dz * q - owner.pos.z) < fenceReach) continue;
    accept(h, q, o, RX_EARTH.test(name) ? 'dust' : 'wood');
  }
  // 高さを書いていない塀・柵・竹束・建物の当たりも、矢玉を止める（十四3・BV kaito 11/6「竹束・塀・柵が本当に防ぎ、刺さる」）。
  //   ただし撃つ者の手元（2.5m の内）の物は狭間・柵の間から撃つとみなして抜ける（守り手は塀の内から撃てる）
  const ox = owner?.pos?.x, oz = owner?.pos?.z;
  // 11/9 重さ：置き物（雑賀で 7000 余り）は 8m の升に分け、線の四角に掛かる升の物だけ調べる（玉ごとに全部を回していた。一コマの約 5%）。
  //   四角を持たない物は毎回調べる。一番近い当たりは回る順に依らない
  if (army.solids?.length) {
    const list = army.solids;
    // 12/1 stall_kick 係 iMac K738：前は玉ごとに loop と升の呼び返しの二つの閉じた関数（x〜oz を抱える入れ物）を作っていた
    //   （設楽原 alloc_prof 30コマ 2MB・一位）。外に置いた solidHit が同じ値を SC から読む。同じ順・同じ答え
    SC.army = army; SC.list = list; SC.h = h; SC.W = W; SC.owner = owner;
    SC.x = x; SC.y = y; SC.z = z; SC.dx = dx; SC.dy = dy; SC.dz = dz;
    SC.bx0 = bx0; SC.bx1 = bx1; SC.bz0 = bz0; SC.bz1 = bz1; SC.ox = ox; SC.oz = oz; SC.fr = fenceReach;
    // 升は兵の当たりと同じ表（army_move の collide がコマごとに動いた物を置き直す）。同じコマなら作り直さない
    const WG = army.solidCollision || (army.solidCollision = new CollisionGrid());
    WG.update(list, army.time, false);
    const ids = freeSolids(army);
    for (let i = 0; i < ids.length; i++) solidHit(list[ids[i]]);
    if (!WG.forBox(bx0 - 0.02, bz0 - 0.02, bx1 + 0.02, bz1 + 0.02, solidAt)) {
      for (let i = 0; i < list.length; i++) { const o = list[i]; if (Number.isFinite(o.x0 + o.x1 + o.z0 + o.z1)) solidHit(o); }
    }
    SC.army = SC.list = SC.h = SC.W = SC.owner = null;
  }
  // 階を分ける板床も矢玉を止める。階段と石落としの穴は床の残りの四角から除かれている。
  const rooms = army.interiorRooms || NO_ROOMS;
  for (let ri = 0; ri < rooms.length; ri++) {
    const I = rooms[ri];
    if (I.disabled || Math.max(x, ex) < I.x - I.R || Math.min(x, ex) > I.x + I.R || Math.max(z, ez) < I.z - I.R || Math.min(z, ez) > I.z + I.R) continue;
    for (let li = 0; li < I.levels.length; li++) {
      const lv = I.levels[li];
      // 指定した堂だけ、描かれた板天井も受け面にする。戸口を塞ぐ箱にはしない。
      if (I.projectileCeiling) {
        const top = lv.y + lv.h;
        if (Math.min(y, ey) <= top + .12 && Math.max(y, ey) >= top) {
          accept(h, rectEntry(x, y, z, dx, dy, dz, I.x, I.z, I.c, I.s,
            lv.w * .5, lv.d * .5, top, top + .12), I, 'wood');
        }
      }
      if (Math.min(y, ey) > lv.y || Math.max(y, ey) < lv.y - .12) continue;
      for (let pi = 0; pi < lv.pieces.length; pi++) {
        const p = lv.pieces[pi];
        const lx = (p[0] + p[1]) * .5, lz = (p[2] + p[3]) * .5;
        const cx = I.x + lx * I.c + lz * I.s, cz = I.z - lx * I.s + lz * I.c;
        accept(h, rectEntry(x, y, z, dx, dy, dz, cx, cz, I.c, I.s, (p[1] - p[0]) * .5, (p[3] - p[2]) * .5, lv.y - .12, lv.y), I, 'wood');
      }
    }
  }
  // 携行する竹束は向きと幅と高さで受ける。味方の束も弾を止める。
  // 11/9 重さ：竹束を持つ兵の一覧はコマに一度だけ作る（矢玉ごとに全員を回していた。雑賀で一コマの約 5%）
  if (army._tatakeFrame !== army.frameNo || !army._tatakeList) {
    army._tatakeFrame = army.frameNo;
    const list = army._tatakeList || (army._tatakeList = []); list.length = 0;
    for (const o of army.units) if (o.tatake) list.push(o);
  }
  const tl = army._tatakeList;
  for (let ti = 0; ti < tl.length; ti++) {
    const o = tl[ti];
    if (!o.alive || !o.tatake || o === owner) continue;
    const c = Math.cos(o.heading), s = Math.sin(o.heading);
    const cx = o.pos.x + c * 0.05 + s * 0.62, cz = o.pos.z - s * 0.05 + c * 0.62;
    // 戦が竹束を大きくした時（mesh の scale）は、その幅と高さで受ける。既定は 1
    const ts = o.tatake.scale;
    const q = rectEntry(x, y, z, dx, dy, dz, cx, cz, c, s, 0.42 * ts.x, 0.09, o.pos.y, o.pos.y + 1.85 * ts.y);
    accept(h, q, o, 'wood', o.tatake);
  }
  // 据えた竹束・置き盾（army.coverMeshes。addMissileCover で足す）も玉と矢を止め、矢はその束に刺さって残る（kaito 十四3・BV）
  //   m があればその形の今の位置と向き（押して動く竹束）、無ければ据えた所のまま
  const cms = army.coverMeshes;
  if (cms) for (let ci = 0; ci < cms.length; ci++) {
    const o = cms[ci];
    const m = o.m;
    if (m && (!m.visible || !m.parent)) continue;
    // 自分の側の竹束越しに撃つ玉と矢は通す（束の隙と上から撃つ。味方の鉄砲が自分の竹束で撃てなくならない）
    if (owner && o.team != null && owner.team === o.team) continue;
    const cx = m ? m.position.x : o.x, cz = m ? m.position.z : o.z, ry = m ? m.rotation.y + (o.ry || 0) : o.rot;
    const c = Math.cos(ry), s = Math.sin(ry);
    if (rectEntry(x, 0, z, dx, 0, dz, cx, cz, c, s, o.hw, o.hd, -1, 1) >= h.q) continue;
    const bottom = m ? m.position.y : (o.y ?? W.heightAt(cx, cz));
    accept(h, rectEntry(x, y, z, dx, dy, dz, cx, cz, c, s, o.hw, o.hd, bottom, bottom + o.h), o, 'wood', m || null);
  }
  // 木の幹・枝を八メートルの升目に登録。矢一本につき森全部は調べない。
  if (army._woodSource !== W.missileWood) {
    army._woodSource = W.missileWood;
    const grid = army._woodGrid = new Map();
    for (const b of W.missileWood || []) {
      for (let ix = Math.floor(b.x0 / 8); ix <= Math.floor(b.x1 / 8); ix++) for (let iz = Math.floor(b.z0 / 8); iz <= Math.floor(b.z1 / 8); iz++) {
        const key = cellKey(ix, iz); let list = grid.get(key);
        if (!list) { list = []; grid.set(key, list); } list.push(b);
      }
    }
  }
  const grid = army._woodGrid, visit = army._missileVisit = (army._missileVisit || 0) + 1;
  if (grid) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 4));
    // 隅をまたぐ線も拾うため、通る升と隣の升を調べる。
    for (let i = 0; i <= steps; i++) {
      const ix = Math.floor((x + dx * i / steps) / 8), iz = Math.floor((z + dz * i / steps) / 8);
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
        const list = grid.get(cellKey(ix + ox, iz + oz)); if (!list) continue;
        for (let bi = 0; bi < list.length; bi++) { const b = list[bi]; if (b._visit === visit) continue; b._visit = visit; accept(h, boxEntry(x, y, z, dx, dy, dz, b.x0, b.x1, b.y0, b.y1, b.z0, b.z1), b, 'wood'); }
      }
    }
  }
  // 土塁・尾根・地面。途中も調べ、丘の裏の兵より先に土へ当てる。
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz)));
  for (let i = 0; i <= n; i++) {
    const q = i / n; if (q > h.q) break;
    if (y + dy * q > projectileGroundHeight(W, x + dx * q, z + dz * q)) continue;
    let lo = Math.max(0, (i - 1) / n), hi = q;
    for (let k = 0; k < 12; k++) { const m = (lo + hi) * 0.5; if (y + dy * m > projectileGroundHeight(W, x + dx * m, z + dz * m)) lo = m; else hi = m; }
    accept(h, hi, null, 'dust'); break;
  }
  return h;
}
