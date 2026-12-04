// 11/20 K391（kaito「遠くの地面に旗だけ刺さっている所がたくさんあり、近づくと消える。部隊のいない旗は出さない」）・K460（K285 本物の兵しか映さない）：
//   場に立つ幟（battle.js の noboriFlags）のうち、8m 内（11/30 K470。前は 30m）に生きた兵が一人もいない物は隠す。兵が来れば（備が寄れば）また出す。
//   毎コマ全部は見ず、幟を三十に分けて一コマに一組ずつ見る（一本は約半秒ごと）。?orphanflag=1 で前の見え方（全部出す）。
const OFF = typeof location !== 'undefined' && /[?&]orphanflag=1\b/.test(location.search);
import { Vector3 } from 'three';
import { noboriAll } from './props.js';
// 11/30 K470（kaito「宙に浮く旗・旗だけ立つ所を無くす」）：30m では人のいない所に幟だけ立つ（描かずで 6 戦の見える幟の 4〜7 割が 8m 内に誰もいない）。
//   本能寺（持ち手 4.5m）にならい、8m 内に兵がいる時だけ立てる。境で点いたり消えたりしないよう、消すのは 10m 離れてから。
const R = 8, R_OFF = 10, SLICES = 30, P = new Vector3();
function nearIn(L, x, z, xl, xh, r2) {
  for (let i = 0, n = L.length; i < n; i++) {
    const u = L[i]; if (!u.alive || u.isStruct) continue;
    const p = u.pos, px = p.x; if (px <= xl || px >= xh) continue;
    const dx = px - x, dz = p.z - z; if (dx * dx + dz * dz < r2) return true;
  }
  return false;
}
function oldTick(b) {
  const F = b.noboriFlags, A = b.army;
  if (OFF || !F || !F.length || !A) return;
  const per = Math.ceil(F.length / SLICES), i0 = (b._ofI || 0) % F.length;
  b._ofI = i0 + per;
  const U = A.units, PK = A.parked?.length ? A.parked : null;
  for (let k = 0; k < per; k++) {
    const f = F[(i0 + k) % F.length];
    if (!f || (!f.visible && !f.userData.orphanHid)) continue;   // ほかの所が隠した旗（倒れた・燃えた）には触らない
    f.getWorldPosition(P); const x = P.x, z = P.z;   // 描かない流しでも行列を新しくして測る（舟の旗は動く）
    const r = f.userData.orphanHid ? R : R_OFF, r2 = r * r;
    // 12/01 K738：毎コマの入れ物（lists の配列・for…of）をやめて番号で読み、x の帯（r より半m 広い）の外の兵は先に外す（同じ順・同じ答え）
    const xl = x - r - 0.5, xh = x + r + 0.5;
    const near = nearIn(U, x, z, xl, xh, r2) || (PK !== null && nearIn(PK, x, z, xl, xh, r2));
    if (near) { if (f.userData.orphanHid) { f.userData.orphanHid = false; f.visible = true; } }
    else if (f.visible) { f.visible = false; f.userData.orphanHid = true; }
  }
}

// 12/04 youken K2（kaito 12/03 三度目「旗を地面に刺さない。絶対に。旗は必ず人（旗持ち・指物）とセット。地面に立っている旗は全部消すか、人に持たせる」）：
//   上の 8m の決まり（K391・K470）では、兵のそばなら地に刺さった幟がそのまま立っていた。場の幟の全部（props.js の noboriAll＝置き幟・幟の林・備の幟・城の幟）を見て、
//   ①9m 内の同じ家（look.flag が幟の家と同じ）の兵一人に持たせる（その兵の右手の脇に竿を立て、歩けば付いて動く・一人一本）
//   ②持つ兵がいない幟は隠す。持ち手が討たれる・逃げる・本人になると下ろし、また次の兵を探す。
//   兵を足さない（本物の兵が持つ）・描くのは今の束のまま。?k2flag=0 で前の 8m の決まり、?orphanflag=1 で全部出す（比べる時だけ）。
const K2OLD = typeof location !== 'undefined' && /[?&]k2flag=0\b/.test(location.search);
const SEARCH = 9, SIDE = 0.32, LIFT = 0.25;
const sameHouse = (k, lf) => !!k && !!lf && (k === lf || lf.endsWith('_' + k) || k.endsWith('_' + lf));
function canHold(u, kind) {
  return u.alive && !u.gone && !u.isStruct && !u.isPlayer && u.type !== 'player' && !u.mounted && !u.fleeing && !u._k2Flag
    && u.look && sameHouse(kind, u.look.flag) && (!u.mesh || u.mesh.visible !== false) && !(u.group && (u.group.hidden || u.group.routed));
}
function inScene(o, sc) { for (let p = o; p; p = p.parent) { if (p === sc) return true; if (!p.visible) return false; } return false; }
function hide(f) { if (f.visible) { f.visible = false; f.userData.orphanHid = true; } }
function release(grp, f) { const u = grp.userData.k2Holder; if (u && u._k2Flag === grp) u._k2Flag = null; grp.userData.k2Holder = null; hide(f); }
let _best = null, _bd = 0, _kind = '', _fx = 0, _fz = 0;
function visit(u) {
  if (!canHold(u, _kind)) return;
  const dx = u.pos.x - _fx, dz = u.pos.z - _fz, d = dx * dx + dz * dz;
  if (d < _bd) { _bd = d; _best = u; }
}
function follow(grp, u, sc) {
  if (grp.parent !== sc) sc.attach(grp);
  const h = u.heading ?? u.mesh?.rotation.y ?? 0, x = u.pos.x + Math.cos(h) * SIDE, z = u.pos.z - Math.sin(h) * SIDE, y = u.pos.y + LIFT;
  const p = grp.position;
  if (Math.abs(p.x - x) + Math.abs(p.z - z) + Math.abs(p.y - y) < 0.02) return;
  p.set(x, y, z); grp.rotation.set(0, h + Math.PI * 0.5, 0);
  grp.updateMatrixWorld(true);
}
export function orphanFlagTick(b) {
  if (OFF) return;
  if (K2OLD) return oldTick(b);
  const A = b.army, sc = b.scene, F = noboriAll();
  if (!A || !sc || !F.length) return;
  const per = Math.ceil(F.length / SLICES), i0 = (b._k2I || 0) % F.length;
  b._k2I = i0 + per;
  for (let i = 0, n = F.length; i < n; i++) {
    const f = F[i], grp = f && f.parent;
    if (!grp) continue;
    const u = grp.userData.k2Holder;
    if (u) {
      // 持ち手が倒れた・逃げた・本人になった・ほかの所が幟を下ろした（倒れた・燃えた・備の幟を下げた）→ 下ろす
      if (!u.alive || u.gone || u.fleeing || u.isPlayer || u.mounted || !grp.visible || (!f.visible && !f.userData.orphanHid) || grp.parent && !inScene(grp.parent, sc)) { release(grp, f); continue; }
      if (!f.visible) { f.visible = true; f.userData.orphanHid = false; }
      follow(grp, u, sc);
      continue;
    }
    if (!f.visible && !f.userData.orphanHid) continue;   // ほかの所が隠した旗（倒れた・燃えた）には触らない
    // 持ち手のいない幟は、探す番が来るまで隠しておく（地に刺さったまま一コマも見せない）
    const mine = ((i - i0 + n) % n) < per;
    if (!mine) { if (!f.userData.k2Seen) hide(f); continue; }
    f.userData.k2Seen = true;
    if (!inScene(grp, sc)) { hide(f); continue; }
    f.getWorldPosition(P); _fx = P.x; _fz = P.z; _kind = grp.userData.kind; _best = null; _bd = SEARCH * SEARCH;
    if (_kind) A.forNear(_fx, _fz, SEARCH, visit);
    if (_best) { _best._k2Flag = grp; grp.userData.k2Holder = _best; f.visible = true; f.userData.orphanHid = false; follow(grp, _best, sc); }
    else hide(f);
  }
}
// check.mjs の見張り（flag_guard.mjs）と描かずの数えが読む：場に見えている幟のうち、持ち手のいない物の数
export function unheldFlagCount(sc) {
  let n = 0;
  for (const f of noboriAll()) { const g = f && f.parent; if (g && f.visible && inScene(g, sc) && !g.userData.k2Holder) n++; }
  return n;
}
